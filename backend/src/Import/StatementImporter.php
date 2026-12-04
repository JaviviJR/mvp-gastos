<?php

declare(strict_types=1);

namespace App\Import;

use App\Entity\Account;
use App\Entity\Category;
use App\Entity\CategorySource;
use App\Entity\Import;
use App\Entity\Movement;
use App\Entity\User;
use App\Repository\MovementRepository;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;

/**
 * Guarda los movimientos de un extracto en la cuenta del usuario descartando los duplicados.
 * Cada movimiento nuevo recibe la categoría del movimiento más reciente del usuario con la misma descripción.
 */
final class StatementImporter
{
    public function __construct(
        private readonly StatementReader $reader,
        private readonly EntityManagerInterface $em,
        private readonly MovementRepository $movements,
        private readonly LoggerInterface $logger,
    ) {
    }

    public function import(User $user, string $path, string $filename): ImportResult
    {
        try {
            $statement = $this->reader->read($path);
        } catch (InvalidStatementException $e) {
            $this->logger->warning('Invalid statement file', ['userId' => $user->getId(), 'reason' => $e->getMessage()]);
            throw $e;
        }

        $account = $this->findOrCreateAccount($user, $statement);
        $newRows = $this->withoutDuplicates($account, $statement->rows);
        $duplicateCount = \count($statement->rows) - \count($newRows);
        // Se consulta antes de guardar los nuevos: solo cuentan los movimientos que ya tenía el usuario.
        $categories = $this->movements->latestCategoryByDescription(
            $user,
            array_values(array_unique(array_map(static fn (StatementRow $row): string => $row->description, $newRows))),
        );

        $import = new Import(
            $account,
            new \DateTimeImmutable(),
            $filename,
            $statement->periodFrom,
            $statement->periodTo,
            \count($newRows),
            $this->countAutoCategorized($newRows, $categories),
            $duplicateCount,
        );
        $this->em->persist($import);
        $this->createMovements($import, $newRows, $categories);
        $this->em->flush();

        $this->logger->info('Import finished', [
            'userId' => $user->getId(),
            'importId' => $import->getId(),
            'new' => \count($newRows),
            'autoCategorized' => $import->getAutoCategorizedCount(),
            'duplicates' => $duplicateCount,
            'pending' => $statement->pendingCount,
        ]);

        return new ImportResult($import, $statement->pendingCount, $statement->rows[0]->balance);
    }

    /**
     * @param list<StatementRow>      $rows
     * @param array<string, Category> $categories descripción → categoría que se le pone
     */
    private function createMovements(Import $import, array $rows, array $categories): void
    {
        foreach ($rows as $row) {
            $movement = new Movement(
                $import->getAccount(),
                $import,
                $row->bookingDate,
                $row->valueDate,
                $row->description,
                $row->amount,
                $row->balance,
                $row->currency,
            );
            if (isset($categories[$row->description])) {
                $movement->categorize($categories[$row->description], CategorySource::AutoImport);
            }
            $this->em->persist($movement);
        }
    }

    /**
     * @param list<StatementRow>      $rows
     * @param array<string, Category> $categories
     */
    private function countAutoCategorized(array $rows, array $categories): int
    {
        return \count(array_filter($rows, static fn (StatementRow $row): bool => isset($categories[$row->description])));
    }

    /**
     * En el MVP hay una cuenta por usuario: se crea con el primer extracto y
     * los siguientes tienen que ser de la misma.
     */
    private function findOrCreateAccount(User $user, Statement $statement): Account
    {
        $account = $this->em->getRepository(Account::class)->findOneBy(['user' => $user]);

        if (null === $account) {
            $account = new Account($user, $statement->iban, $statement->rows[0]->currency);
            $this->em->persist($account);
            $this->logger->info('Account created', ['userId' => $user->getId(), 'ibanLast4' => substr($statement->iban, -4)]);

            return $account;
        }

        if ($account->getIban() !== $statement->iban) {
            $this->logger->warning('Statement IBAN does not match the account', [
                'userId' => $user->getId(),
                'fileIbanLast4' => substr($statement->iban, -4),
                'accountIbanLast4' => substr($account->getIban(), -4),
            ]);
            throw new IbanMismatchException($statement->iban, $account->getIban());
        }

        return $account;
    }

    /**
     * Quita las filas que ya están guardadas en la cuenta o repetidas en el propio fichero.
     *
     * @param list<StatementRow> $rows
     *
     * @return list<StatementRow>
     */
    private function withoutDuplicates(Account $account, array $rows): array
    {
        $seen = array_fill_keys($this->existingKeys($account, $rows), true);
        $newRows = [];

        foreach ($rows as $row) {
            $key = $row->duplicateKey();
            if (!isset($seen[$key])) {
                $seen[$key] = true;
                $newRows[] = $row;
            }
        }

        return $newRows;
    }

    /**
     * Claves de duplicado de los movimientos guardados entre la primera y la última fecha contable del fichero.
     *
     * @param list<StatementRow> $rows
     *
     * @return list<string>
     */
    private function existingKeys(Account $account, array $rows): array
    {
        if (null === $account->getId()) {
            return [];
        }

        $dates = array_map(static fn (StatementRow $row): string => $row->bookingDate->format('Y-m-d'), $rows);

        /** @var list<Movement> $movements */
        $movements = $this->em->createQueryBuilder()
            ->select('m')
            ->from(Movement::class, 'm')
            ->where('m.account = :account')
            ->andWhere('m.bookingDate BETWEEN :from AND :to')
            ->setParameter('account', $account)
            ->setParameter('from', min($dates))
            ->setParameter('to', max($dates))
            ->getQuery()
            ->getResult();

        return array_map(
            static fn (Movement $m): string => (new StatementRow(
                $m->getBookingDate(),
                $m->getValueDate(),
                $m->getDescription(),
                $m->getAmount(),
                $m->getBalance(),
                $m->getCurrency(),
            ))->duplicateKey(),
            $movements,
        );
    }
}
