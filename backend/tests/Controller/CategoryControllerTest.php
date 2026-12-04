<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Entity\Category;
use App\Entity\CategorySource;
use App\Entity\Movement;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class CategoryControllerTest extends WebTestCase
{
    use ApiTestHelpers;

    private KernelBrowser $client;
    private EntityManagerInterface $em;

    protected function setUp(): void
    {
        $this->client = static::createClient();
        $this->em = static::getContainer()->get(EntityManagerInterface::class);
    }

    public function testRequiresSession(): void
    {
        $this->client->request('GET', '/api/categories');

        self::assertResponseStatusCodeSame(401);
    }

    public function testListsCategoriesByNameWithTheirMovementCount(): void
    {
        $user = $this->loginAs('ana');
        $import = $this->importFor($user);
        $subscriptions = $this->addCategory($user, 'Suscripciones');
        $this->addCategory($user, 'Ocio');
        $this->addMovement($import, '2026-10-02', 'NETFLIX', balance: '98.00')->categorize($subscriptions, CategorySource::Manual);
        $this->addMovement($import, '2026-10-01', 'SPOTIFY', balance: '99.00')->categorize($subscriptions, CategorySource::Manual);
        $this->addMovement($import, '2026-10-01', 'MERCADONA', balance: '100.00');
        $this->em->flush();

        $this->client->request('GET', '/api/categories');

        self::assertResponseIsSuccessful();
        $body = $this->responseJson();
        self::assertSame(['Ocio', 'Suscripciones'], array_column($body['items'], 'name'));
        self::assertSame([0, 2], array_column($body['items'], 'movementCount'));
        self::assertSame(['verde', 'shopping-cart'], [$body['items'][0]['color'], $body['items'][0]['icon']]);
        self::assertSame(1, $body['uncategorizedCount']);
    }

    public function testCreatesACategory(): void
    {
        $this->loginAs('ana');

        $this->sendJson('POST', '/api/categories', ['name' => '  Restaurantes ', 'color' => 'naranja', 'icon' => 'utensils']);

        self::assertResponseStatusCodeSame(201);
        $body = $this->responseJson();
        self::assertSame(['name' => 'Restaurantes', 'color' => 'naranja', 'icon' => 'utensils'], array_diff_key($body, ['id' => true]));
        self::assertNotNull($this->em->find(Category::class, $body['id']));
    }

    public function testRepeatedNameIsRejected(): void
    {
        $this->addCategory($this->loginAs('ana'), 'Ocio');
        $this->em->flush();

        $this->sendJson('POST', '/api/categories', ['name' => 'Ocio', 'color' => 'azul', 'icon' => 'gift']);

        self::assertResponseStatusCodeSame(422);
        self::assertSame(['error' => 'Ya tienes una categoría con ese nombre.'], $this->responseJson());
    }

    public function testSameNameAsAnotherUserIsAllowed(): void
    {
        $this->addCategory($this->loginAs('bea'), 'Ocio');
        $this->em->flush();
        $this->loginAs('ana');

        $this->sendJson('POST', '/api/categories', ['name' => 'Ocio', 'color' => 'azul', 'icon' => 'gift']);

        self::assertResponseStatusCodeSame(201);
    }

    /**
     * @return iterable<string, array{array<string, string>}>
     */
    public static function invalidPayloads(): iterable
    {
        yield 'nombre vacío' => [['name' => '  ', 'color' => 'azul', 'icon' => 'gift']];
        yield 'nombre largo' => [['name' => str_repeat('a', 101), 'color' => 'azul', 'icon' => 'gift']];
        yield 'color fuera de la paleta' => [['name' => 'Ocio', 'color' => 'gris', 'icon' => 'gift']];
        yield 'icono fuera de la lista' => [['name' => 'Ocio', 'color' => 'azul', 'icon' => 'rocket']];
    }

    /**
     * @param array<string, string> $payload
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('invalidPayloads')]
    public function testInvalidDataIsRejected(array $payload): void
    {
        $this->loginAs('ana');

        $this->sendJson('POST', '/api/categories', $payload);

        self::assertResponseStatusCodeSame(422);
    }

    public function testUpdatesACategory(): void
    {
        $category = $this->addCategory($this->loginAs('ana'), 'Ocio');
        $this->em->flush();

        $this->sendJson('PATCH', "/api/categories/{$category->getId()}", ['name' => 'Cine', 'color' => 'morado', 'icon' => 'clapperboard']);

        self::assertResponseIsSuccessful();
        self::assertSame(
            ['id' => $category->getId(), 'name' => 'Cine', 'color' => 'morado', 'icon' => 'clapperboard'],
            $this->responseJson(),
        );
    }

    public function testKeepingTheSameNameIsNotADuplicate(): void
    {
        $category = $this->addCategory($this->loginAs('ana'), 'Ocio');
        $this->em->flush();

        $this->sendJson('PATCH', "/api/categories/{$category->getId()}", ['name' => 'Ocio', 'color' => 'rojo', 'icon' => 'gift']);

        self::assertResponseIsSuccessful();
    }

    public function testRenamingToAnExistingNameIsRejected(): void
    {
        $user = $this->loginAs('ana');
        $this->addCategory($user, 'Ocio');
        $category = $this->addCategory($user, 'Cine');
        $this->em->flush();

        $this->sendJson('PATCH', "/api/categories/{$category->getId()}", ['name' => 'Ocio', 'color' => 'rojo', 'icon' => 'gift']);

        self::assertResponseStatusCodeSame(422);
    }

    public function testDeletingLeavesItsMovementsWithoutCategory(): void
    {
        $user = $this->loginAs('ana');
        $category = $this->addCategory($user, 'Suscripciones');
        $movement = $this->addMovement($this->importFor($user), '2026-10-01', 'NETFLIX');
        $movement->categorize($category, CategorySource::Manual);
        $this->em->flush();
        $categoryId = $category->getId();

        $this->client->request('DELETE', "/api/categories/$categoryId");

        self::assertResponseStatusCodeSame(204);
        $this->em->clear();
        self::assertNull($this->em->find(Category::class, $categoryId));
        $reloaded = $this->em->find(Movement::class, $movement->getId());
        self::assertNull($reloaded?->getCategory());
        self::assertNull($reloaded?->getCategorySource());
    }

    public function testCannotTouchACategoryOfAnotherUser(): void
    {
        $category = $this->addCategory($this->loginAs('bea'), 'Ocio');
        $this->em->flush();
        $this->loginAs('ana');

        $this->sendJson('PATCH', "/api/categories/{$category->getId()}", ['name' => 'Mía', 'color' => 'rojo', 'icon' => 'gift']);
        self::assertResponseStatusCodeSame(404);

        $this->client->request('DELETE', "/api/categories/{$category->getId()}");
        self::assertResponseStatusCodeSame(404);

        $this->client->request('GET', '/api/categories');
        self::assertSame([], $this->responseJson()['items']);
    }
}
