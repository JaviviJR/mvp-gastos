<?php

namespace App\Tests\Command;

use App\Entity\Account;
use App\Entity\Category;
use App\Entity\CategoryColor;
use App\Entity\CategoryIcon;
use App\Entity\CategorySource;
use App\Entity\Import;
use App\Entity\Movement;
use App\Entity\User;
use App\Tests\Support\FakeAiPlatform;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;

final class SuggestCategoriesCommandTest extends KernelTestCase
{
    private const IBAN = 'ES9121000418450200051332';

    private EntityManagerInterface $em;

    protected function setUp(): void
    {
        FakeAiPlatform::reset();
        $this->em = static::getContainer()->get(EntityManagerInterface::class);
    }

    public function testPrintsSuggestionsAndSendsNoAmountsBalanceIbanOrUsername(): void
    {
        $user = new User('maria.lopez');
        $this->em->persist($user);
        $import = $this->importFor($user);
        $supermarket = new Category($user, 'Supermercado', CategoryColor::Verde, CategoryIcon::ShoppingCart);
        $this->em->persist($supermarket);
        $this->addMovement($import, 'MERCADONA VALENCIA', '-1234.56', '9876.54');
        $this->addMovement($import, 'MERCADONA VALENCIA', '-20.00', '9856.54');
        $this->addMovement($import, 'TIENDANIMAL', '-45.99', '9810.55');
        $this->addMovement($import, 'NETFLIX.COM', '-12.99', '9797.56')->categorize($supermarket, CategorySource::Manual);
        $this->em->flush();
        // Misma fecha: se envían por orden alfabético (1 = MERCADONA VALENCIA, 2 = TIENDANIMAL).
        FakeAiPlatform::respondWith('{"suggestions":[{"id":1,"category":"Supermercado","icon":null},{"id":2,"category":"Mascotas","icon":"paw-print"}]}');

        $result = static::runCommand('app:suggest-categories', ['username' => 'maria.lopez']);

        $this->assertCommandIsSuccessful($result);
        $sent = FakeAiPlatform::lastRequestText();
        self::assertStringContainsString('TIENDANIMAL', $sent);
        self::assertSame(1, substr_count($sent, 'MERCADONA VALENCIA'));
        self::assertStringContainsString('- Supermercado', $sent);
        self::assertStringNotContainsString('NETFLIX', $sent);
        foreach (['1234', '9876', '45.99', '9810', self::IBAN, '1332', 'maria', '2026'] as $private) {
            self::assertStringNotContainsString($private, $sent);
        }
        $display = $result->getDisplay();
        self::assertMatchesRegularExpression('/TIENDANIMAL\s+.*Nueva: Mascotas \(paw-print\)/', $display);
        self::assertMatchesRegularExpression('/MERCADONA VALENCIA\s+.*Supermercado/', $display);
    }

    public function testFailsForUnknownUser(): void
    {
        $result = static::runCommand('app:suggest-categories', ['username' => 'nadie']);

        $this->assertCommandFailed($result);
        self::assertSame(0, FakeAiPlatform::requestCount());
    }

    private function importFor(User $user): Import
    {
        $account = new Account($user, self::IBAN, 'EUR');
        $date = new \DateTimeImmutable('2026-10-01');
        $import = new Import($account, new \DateTimeImmutable(), 'movimientos.xlsx', $date, $date, 0, 0, 0);
        $this->em->persist($account);
        $this->em->persist($import);

        return $import;
    }

    /**
     * @param numeric-string $amount
     * @param numeric-string $balance
     */
    private function addMovement(Import $import, string $description, string $amount, string $balance): Movement
    {
        $date = new \DateTimeImmutable('2026-10-15');
        $movement = new Movement($import->getAccount(), $import, $date, $date, $description, $amount, $balance, 'EUR');
        $this->em->persist($movement);

        return $movement;
    }
}
