<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Entity\Account;
use App\Entity\Category;
use App\Entity\CategoryColor;
use App\Entity\CategoryIcon;
use App\Entity\Import;
use App\Entity\Movement;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;

/**
 * Datos de prueba y utilidades para los tests de la API.
 *
 * @property KernelBrowser          $client
 * @property EntityManagerInterface $em
 */
trait ApiTestHelpers
{
    private function loginAs(string $username): User
    {
        $user = new User($username);
        $this->em->persist($user);
        $this->em->flush();
        $this->client->loginUser($user);

        return $user;
    }

    private function importFor(User $user): Import
    {
        $account = new Account($user, 'ES9121000418450200051332', 'EUR');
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
    private function addMovement(
        Import $import,
        string $bookingDate,
        string $description,
        string $amount = '-1.00',
        string $balance = '100.00',
        ?string $valueDate = null,
    ): Movement {
        $movement = new Movement(
            $import->getAccount(),
            $import,
            new \DateTimeImmutable($bookingDate),
            new \DateTimeImmutable($valueDate ?? $bookingDate),
            $description,
            $amount,
            $balance,
            'EUR',
        );
        $this->em->persist($movement);

        return $movement;
    }

    private function addCategory(User $user, string $name): Category
    {
        $category = new Category($user, $name, CategoryColor::Verde, CategoryIcon::ShoppingCart);
        $this->em->persist($category);

        return $category;
    }

    /**
     * @param array<string, mixed> $body
     */
    private function sendJson(string $method, string $uri, array $body): void
    {
        $this->client->request($method, $uri, server: ['CONTENT_TYPE' => 'application/json'], content: json_encode($body, \JSON_THROW_ON_ERROR));
    }

    /**
     * @return array<string, mixed>
     */
    private function responseJson(): array
    {
        return json_decode((string) $this->client->getResponse()->getContent(), true, flags: \JSON_THROW_ON_ERROR);
    }
}
