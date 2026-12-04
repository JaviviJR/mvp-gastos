<?php

declare(strict_types=1);

namespace App\Tests\Entity;

use App\Entity\Account;
use App\Entity\Category;
use App\Entity\CategoryColor;
use App\Entity\CategoryIcon;
use App\Entity\Import;
use App\Entity\Movement;
use App\Entity\User;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;

/**
 * Cada test acaba en la violación de unicidad: tras el error, PostgreSQL deja la
 * transacción abortada y DAMA la deshace al terminar el test.
 */
final class UniqueConstraintsTest extends KernelTestCase
{
    private EntityManagerInterface $entityManager;

    protected function setUp(): void
    {
        $this->entityManager = static::getContainer()->get(EntityManagerInterface::class);
    }

    public function testDuplicateMovementInSameAccountIsRejected(): void
    {
        [$account, $import] = $this->createAccountWithImport($this->createUser('ana'));
        $this->entityManager->persist($this->createMovement($account, $import));
        $this->entityManager->flush();

        $this->expectException(UniqueConstraintViolationException::class);

        $this->entityManager->persist($this->createMovement($account, $import));
        $this->entityManager->flush();
    }

    public function testSameMovementInAnotherAccountIsAllowed(): void
    {
        [$account, $import] = $this->createAccountWithImport($this->createUser('ana'));
        [$otherAccount, $otherImport] = $this->createAccountWithImport($this->createUser('luis'));

        $this->entityManager->persist($this->createMovement($account, $import));
        $this->entityManager->persist($this->createMovement($otherAccount, $otherImport));
        $this->entityManager->flush();

        self::assertSame(2, $this->entityManager->getRepository(Movement::class)->count());
    }

    public function testRepeatedCategoryNameForSameUserIsRejected(): void
    {
        $user = $this->createUser('ana');
        $this->entityManager->persist($this->supermarket($user));
        $this->entityManager->flush();

        $this->expectException(UniqueConstraintViolationException::class);

        $this->entityManager->persist($this->supermarket($user));
        $this->entityManager->flush();
    }

    public function testSameCategoryNameForDifferentUsersIsAllowed(): void
    {
        $this->entityManager->persist($this->supermarket($this->createUser('ana')));
        $this->entityManager->persist($this->supermarket($this->createUser('luis')));
        $this->entityManager->flush();

        self::assertSame(2, $this->entityManager->getRepository(Category::class)->count());
    }

    private function createUser(string $username): User
    {
        $user = new User($username);
        $user->setPassword('hash');
        $this->entityManager->persist($user);

        return $user;
    }

    /**
     * @return array{Account, Import}
     */
    private function createAccountWithImport(User $user): array
    {
        $account = new Account($user, 'ES9121000418450200051332', 'EUR');
        $import = new Import(
            $account,
            new \DateTimeImmutable('2026-11-30 10:00'),
            'extracto.xlsx',
            new \DateTimeImmutable('2026-11-01'),
            new \DateTimeImmutable('2026-11-30'),
            1,
            0,
            0,
        );
        $this->entityManager->persist($account);
        $this->entityManager->persist($import);

        return [$account, $import];
    }

    private function createMovement(Account $account, Import $import): Movement
    {
        return new Movement(
            $account,
            $import,
            new \DateTimeImmutable('2026-11-10'),
            new \DateTimeImmutable('2026-11-10'),
            'MERCADONA VALENCIA',
            '-45.30',
            '1234.56',
            'EUR',
        );
    }

    private function supermarket(User $user): Category
    {
        return new Category($user, 'Supermercado', CategoryColor::Verde, CategoryIcon::ShoppingCart);
    }
}
