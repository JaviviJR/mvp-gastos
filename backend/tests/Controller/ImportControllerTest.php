<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Entity\Account;
use App\Entity\Category;
use App\Entity\CategorySource;
use App\Entity\Import;
use App\Entity\Movement;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\HttpFoundation\File\UploadedFile;

final class ImportControllerTest extends WebTestCase
{
    use ApiTestHelpers;

    private const string FIXTURES = __DIR__.'/../fixtures/';
    private const string IBAN = 'ES9121000418450200051332';

    private KernelBrowser $client;
    private EntityManagerInterface $em;

    protected function setUp(): void
    {
        $this->client = static::createClient();
        $this->em = static::getContainer()->get(EntityManagerInterface::class);
    }

    public function testFirstImportCreatesAccountAndMovements(): void
    {
        $user = $this->loginAs('ana');

        $this->upload('movimientos.xlsx');

        self::assertResponseStatusCodeSame(201);
        $summary = $this->responseJson();
        self::assertSame([
            'filename' => 'movimientos.xlsx',
            'periodFrom' => '2026-10-01',
            'periodTo' => '2026-10-31',
            'newCount' => 6,
            'autoCategorizedCount' => 0,
            'duplicateCount' => 0,
            'pendingCount' => 2,
            'balance' => '1830.25',
        ], array_diff_key($summary, ['id' => true, 'importedAt' => true]));

        $account = $this->em->getRepository(Account::class)->findOneBy(['user' => $user]);
        self::assertNotNull($account);
        self::assertSame(self::IBAN, $account->getIban());
        self::assertSame('EUR', $account->getCurrency());

        $import = $this->em->getRepository(Import::class)->find($summary['id']);
        self::assertNotNull($import);
        self::assertSame($account->getId(), $import->getAccount()->getId());
        self::assertSame(6, $import->getNewCount());
        self::assertSame(0, $import->getDuplicateCount());
        self::assertSame(6, $this->movementCount($account));
    }

    public function testReimportingSameFileOnlyFindsDuplicates(): void
    {
        $user = $this->loginAs('ana');
        $this->upload('movimientos.xlsx');

        $this->upload('movimientos.xlsx');

        self::assertResponseStatusCodeSame(201);
        $summary = $this->responseJson();
        self::assertSame(0, $summary['newCount']);
        self::assertSame(6, $summary['duplicateCount']);
        self::assertSame(6, $this->movementCount($this->accountOf($user)));
    }

    public function testOverlappingPeriodDiscardsOnlyAlreadyImportedMovements(): void
    {
        $user = $this->loginAs('ana');
        $this->upload('movimientos.xlsx');

        $this->upload('movimientos-solapado.xlsx');

        self::assertResponseStatusCodeSame(201);
        $summary = $this->responseJson();
        self::assertSame(3, $summary['newCount']);
        self::assertSame(2, $summary['duplicateCount']);
        self::assertSame(0, $summary['pendingCount']);
        self::assertSame(9, $this->movementCount($this->accountOf($user)));
    }

    public function testStatementFromAnotherAccountIsRejected(): void
    {
        $user = $this->loginAs('ana');
        $account = new Account($user, 'ES7620770024003102575766', 'EUR');
        $this->em->persist($account);
        $this->em->flush();

        $this->upload('movimientos.xlsx');

        self::assertResponseStatusCodeSame(422);
        self::assertSame(
            ['error' => 'El fichero es de otra cuenta (…1332). Solo puedes importar extractos de tu cuenta …5766.'],
            $this->responseJson(),
        );
        self::assertSame(0, $this->movementCount($account));
        self::assertSame(0, $this->em->getRepository(Import::class)->count([]));
    }

    public function testInvalidFileIsRejectedWithMessage(): void
    {
        $this->loginAs('ana');

        $this->upload('no-es-excel.xlsx');

        self::assertResponseStatusCodeSame(422);
        self::assertStringContainsString('No es un extracto del banco', $this->responseJson()['error']);
        self::assertSame(0, $this->em->getRepository(Account::class)->count([]));
    }

    public function testMissingFileIsRejected(): void
    {
        $this->loginAs('ana');

        $this->client->request('POST', '/api/imports');

        self::assertResponseStatusCodeSame(422);
    }

    public function testImportRequiresSession(): void
    {
        $this->upload('movimientos.xlsx');

        self::assertResponseStatusCodeSame(401);
    }

    public function testEachUserImportsIntoTheirOwnAccount(): void
    {
        $ana = $this->loginAs('ana');
        $this->upload('movimientos.xlsx');

        $bea = $this->loginAs('bea');
        $this->upload('movimientos.xlsx');

        self::assertResponseStatusCodeSame(201);
        self::assertSame(6, $this->responseJson()['newCount']);
        self::assertNotSame($this->accountOf($ana)->getId(), $this->accountOf($bea)->getId());
        self::assertSame(6, $this->movementCount($this->accountOf($bea)));
    }

    public function testNewMovementsTakeTheCategoryOfTheMostRecentWithSameDescription(): void
    {
        $user = $this->loginAs('ana');
        $this->upload('movimientos.xlsx');
        $recent = $this->addCategory($user, 'Supermercado');
        $older = $this->addCategory($user, 'Comida');
        $this->categorizeImported($user, '2026-10-30', 'SUPERMERCADO LUNA', $recent);
        $this->categorizeImported($user, '2026-10-05', 'SUPERMERCADO LUNA', $older);
        $this->em->flush();

        $this->upload('movimientos-solapado.xlsx');

        self::assertResponseStatusCodeSame(201);
        $summary = $this->responseJson();
        self::assertSame(3, $summary['newCount']);
        self::assertSame(1, $summary['autoCategorizedCount']);
        $import = $this->em->getRepository(Import::class)->find($summary['id']);
        self::assertSame(1, $import?->getAutoCategorizedCount());

        $new = $this->importedMovement($user, '2026-11-05', 'SUPERMERCADO LUNA');
        self::assertSame($recent->getId(), $new->getCategory()?->getId());
        self::assertSame(CategorySource::AutoImport, $new->getCategorySource());
        self::assertNull($this->importedMovement($user, '2026-11-12', 'FARMACIA SOL')->getCategory());
        self::assertNull($this->importedMovement($user, '2026-11-02', 'CAFETERIA CENTRAL')->getCategory());
    }

    public function testAutoCategorizationIgnoresOtherUsersMovements(): void
    {
        $bea = $this->loginAs('bea');
        $this->addMovement($this->importFor($bea), '2026-10-30', 'SUPERMERCADO LUNA')
            ->categorize($this->addCategory($bea, 'Supermercado'), CategorySource::Manual);
        $this->em->flush();

        $this->loginAs('ana');
        $this->upload('movimientos-solapado.xlsx');

        self::assertResponseStatusCodeSame(201);
        self::assertSame(0, $this->responseJson()['autoCategorizedCount']);
    }

    public function testHistoryListsOnlyTheUsersImportsMostRecentFirst(): void
    {
        $this->loginAs('bea');
        $this->upload('movimientos.xlsx');
        $ana = $this->loginAs('ana');
        $this->upload('movimientos.xlsx');
        $this->upload('movimientos-solapado.xlsx');

        $this->client->request('GET', '/api/imports');

        self::assertResponseIsSuccessful();
        $items = $this->responseJson()['items'];
        self::assertCount(2, $items);
        $account = $this->accountOf($ana);
        $imports = $this->em->getRepository(Import::class)->findBy(['account' => $account], ['id' => 'DESC']);
        self::assertSame([$imports[0]->getId(), $imports[1]->getId()], array_column($items, 'id'));
        self::assertSame([
            'filename' => 'movimientos-solapado.xlsx',
            'periodFrom' => '2026-10-16',
            'periodTo' => '2026-11-15',
            'newCount' => 3,
            'autoCategorizedCount' => 0,
            'duplicateCount' => 2,
        ], array_diff_key($items[0], ['id' => true, 'importedAt' => true]));
        self::assertSame(
            $imports[0]->getImportedAt()->format(\DATE_ATOM),
            $items[0]['importedAt'],
        );
    }

    public function testHistoryIsEmptyWithoutImports(): void
    {
        $this->loginAs('ana');

        $this->client->request('GET', '/api/imports');

        self::assertResponseIsSuccessful();
        self::assertSame(['items' => []], $this->responseJson());
    }

    public function testHistoryRequiresSession(): void
    {
        $this->client->request('GET', '/api/imports');

        self::assertResponseStatusCodeSame(401);
    }

    private function upload(string $fixture): void
    {
        // Copia temporal: el fichero subido se puede mover o borrar durante la petición.
        $path = tempnam(sys_get_temp_dir(), 'import');
        copy(self::FIXTURES.$fixture, $path);

        $this->client->request('POST', '/api/imports', files: [
            'file' => new UploadedFile($path, $fixture, test: true),
        ]);
    }

    private function accountOf(User $user): Account
    {
        $account = $this->em->getRepository(Account::class)->findOneBy(['user' => $user]);
        self::assertNotNull($account);

        return $account;
    }

    private function movementCount(Account $account): int
    {
        return $this->em->getRepository(Movement::class)->count(['account' => $account]);
    }

    private function importedMovement(User $user, string $bookingDate, string $description): Movement
    {
        $movement = $this->em->getRepository(Movement::class)->findOneBy([
            'account' => $this->accountOf($user),
            'bookingDate' => new \DateTimeImmutable($bookingDate),
            'description' => $description,
        ]);
        self::assertNotNull($movement);

        return $movement;
    }

    private function categorizeImported(User $user, string $bookingDate, string $description, Category $category): void
    {
        $this->importedMovement($user, $bookingDate, $description)->categorize($category, CategorySource::Manual);
    }
}
