<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Entity\CategorySource;
use App\Entity\Movement;
use Doctrine\ORM\EntityManagerInterface;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class MovementControllerTest extends WebTestCase
{
    use ApiTestHelpers;

    private KernelBrowser $client;
    private EntityManagerInterface $em;

    protected function setUp(): void
    {
        $this->client = static::createClient();
        $this->em = static::getContainer()->get(EntityManagerInterface::class);
    }

    public function testListRequiresSession(): void
    {
        $this->client->request('GET', '/api/movements');

        self::assertResponseStatusCodeSame(401);
    }

    public function testListsMovementsWithTheirData(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-10-05', 'COMPRA SUPERMERCADO', '-32.30', '1830.25', valueDate: '2026-10-03');
        $this->em->flush();

        $this->client->request('GET', '/api/movements');

        self::assertResponseIsSuccessful();
        $page = $this->responseJson();
        self::assertSame(['page' => 1, 'perPage' => 50, 'total' => 1], array_diff_key($page, ['items' => true]));
        self::assertSame([
            'bookingDate' => '2026-10-05',
            'valueDate' => '2026-10-03',
            'description' => 'COMPRA SUPERMERCADO',
            'amount' => '-32.30',
            'balance' => '1830.25',
            'currency' => 'EUR',
            'category' => null,
            'sameDescriptionCount' => 0,
        ], array_diff_key($page['items'][0], ['id' => true]));
    }

    public function testOrdersByBookingDateDescendingKeepingFileOrderWithinADay(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        // Como en el Excel: del más reciente al más antiguo.
        $this->addMovement($import, '2026-10-02', 'C', '-1.00', '97.00');
        $this->addMovement($import, '2026-10-02', 'B', '-1.00', '98.00');
        $this->addMovement($import, '2026-10-01', 'A', '-1.00', '99.00');
        $this->em->flush();
        // Uno más reciente guardado después.
        $this->addMovement($import, '2026-10-03', 'D', '-1.00', '96.00');
        $this->em->flush();

        $this->client->request('GET', '/api/movements');

        self::assertSame(['D', 'C', 'B', 'A'], array_column($this->responseJson()['items'], 'description'));
    }

    public function testPaginatesFiftyPerPage(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        for ($i = 1; $i <= 51; ++$i) {
            $this->addMovement($import, '2026-10-01', "MOVIMIENTO $i", '-1.00', (string) (100 - $i).'.00');
        }
        $this->em->flush();

        $this->client->request('GET', '/api/movements');
        $first = $this->responseJson();
        $this->client->request('GET', '/api/movements?page=2');
        $second = $this->responseJson();

        self::assertCount(50, $first['items']);
        self::assertSame(51, $first['total']);
        self::assertSame('MOVIMIENTO 1', $first['items'][0]['description']);
        self::assertSame(2, $second['page']);
        self::assertSame(['MOVIMIENTO 51'], array_column($second['items'], 'description'));
    }

    public function testPageBeyondTheLastIsEmpty(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-10-01', 'UNO', '-1.00', '99.00');
        $this->em->flush();

        $this->client->request('GET', '/api/movements?page=3');

        self::assertResponseIsSuccessful();
        self::assertSame([], $this->responseJson()['items']);
        self::assertSame(1, $this->responseJson()['total']);
    }

    public function testInvalidPageIsNotFound(): void
    {
        $this->loginAs('ana');

        $this->client->request('GET', '/api/movements?page=0');

        self::assertResponseStatusCodeSame(404);
    }

    public function testUserDoesNotSeeMovementsOfAnotherUser(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-10-01', 'DE ANA', '-1.00', '99.00');
        $this->em->flush();

        $this->loginAs('bea');
        $this->client->request('GET', '/api/movements');

        self::assertSame(['items' => [], 'page' => 1, 'perPage' => 50, 'total' => 0], $this->responseJson());
    }

    public function testListCountsOtherMovementsWithTheSameDescription(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-10-02', 'NETFLIX', balance: '98.00');
        $this->addMovement($import, '2026-10-01', 'NETFLIX', balance: '99.00');
        $this->addMovement($import, '2026-10-01', 'MERCADONA', balance: '100.00');
        $this->em->flush();

        $this->client->request('GET', '/api/movements');

        self::assertSame([1, 1, 0], array_column($this->responseJson()['items'], 'sameDescriptionCount'));
    }

    public function testFiltersByBookingDateRangeIncludingBothEnds(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-11-01', 'DESPUES', balance: '96.00');
        $this->addMovement($import, '2026-10-31', 'HASTA', balance: '97.00');
        $this->addMovement($import, '2026-10-01', 'DESDE', balance: '98.00', valueDate: '2026-09-28');
        $this->addMovement($import, '2026-09-30', 'ANTES', balance: '99.00');
        $this->em->flush();

        self::assertSame(['HASTA', 'DESDE'], $this->listDescriptions('from=2026-10-01&to=2026-10-31'));
        self::assertSame(['DESPUES', 'HASTA', 'DESDE'], $this->listDescriptions('from=2026-10-01'));
        self::assertSame(['DESDE', 'ANTES'], $this->listDescriptions('to=2026-10-01'));
    }

    public function testFiltersByTextInTheDescriptionIgnoringCase(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-10-03', 'COMPRA MERCADONA VALENCIA', balance: '97.00');
        $this->addMovement($import, '2026-10-02', 'Recibo Mercadona', balance: '98.00');
        $this->addMovement($import, '2026-10-01', 'NETFLIX', balance: '99.00');
        $this->em->flush();

        self::assertSame(['COMPRA MERCADONA VALENCIA', 'Recibo Mercadona'], $this->listDescriptions('q=mercaDONA'));
    }

    public function testTextFilterSearchesWildcardsLiterally(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-10-02', 'DESCUENTO 10% SOCIO', balance: '98.00');
        $this->addMovement($import, '2026-10-01', 'DESCUENTO 100 SOCIO', balance: '99.00');
        $this->em->flush();

        self::assertSame(['DESCUENTO 10% SOCIO'], $this->listDescriptions('q='.rawurlencode('10%')));
        self::assertSame([], $this->listDescriptions('q=DESCUENTO_1'));
    }

    public function testFiltersByAmountWithoutSign(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-10-04', 'GASTO 50', '-50.00', '96.00');
        $this->addMovement($import, '2026-10-03', 'INGRESO 20', '20.00', '97.00');
        $this->addMovement($import, '2026-10-02', 'GASTO 19.99', '-19.99', '98.00');
        $this->addMovement($import, '2026-10-01', 'GASTO 50.01', '-50.01', '99.00');
        $this->em->flush();

        self::assertSame(['GASTO 50', 'INGRESO 20'], $this->listDescriptions('min=20&max=50'));
        self::assertSame(['GASTO 50', 'GASTO 50.01'], $this->listDescriptions('min=50'));
        self::assertSame(['INGRESO 20', 'GASTO 19.99'], $this->listDescriptions('max=20.00'));
    }

    public function testFiltersExpensesAndIncome(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-10-02', 'NOMINA', '2100.00', '98.00');
        $this->addMovement($import, '2026-10-01', 'MERCADONA', '-32.30', '99.00');
        $this->em->flush();

        self::assertSame(['MERCADONA'], $this->listDescriptions('type=expense'));
        self::assertSame(['NOMINA'], $this->listDescriptions('type=income'));
    }

    public function testFiltersByCategoryAndUncategorized(): void
    {
        $user = $this->loginAs('ana');
        $import = $this->importFor($user);
        $netflix = $this->addMovement($import, '2026-10-03', 'NETFLIX', balance: '97.00');
        $mercadona = $this->addMovement($import, '2026-10-02', 'MERCADONA', balance: '98.00');
        $this->addMovement($import, '2026-10-01', 'BIZUM', balance: '99.00');
        $subscriptions = $this->addCategory($user, 'Suscripciones');
        $groceries = $this->addCategory($user, 'Supermercado');
        $netflix->categorize($subscriptions, CategorySource::Manual);
        $mercadona->categorize($groceries, CategorySource::Manual);
        $this->em->flush();

        self::assertSame(['NETFLIX'], $this->listDescriptions("category={$subscriptions->getId()}"));
        self::assertSame(['BIZUM'], $this->listDescriptions('category=none'));
    }

    public function testCombinesFiltersAndCountsOnlyTheMatchingMovements(): void
    {
        $user = $this->loginAs('ana');
        $import = $this->importFor($user);
        for ($i = 1; $i <= 52; ++$i) {
            $this->addMovement($import, '2026-10-02', "COMPRA $i", '-10.00', (string) (200 - $i).'.00');
        }
        $this->addMovement($import, '2026-10-02', 'COMPRA GRANDE', '-500.00', '100.00');
        $this->addMovement($import, '2026-09-30', 'COMPRA ANTIGUA', '-10.00', '99.00');
        $categorized = $this->addMovement($import, '2026-10-01', 'COMPRA CATEGORIZADA', '-10.00', '98.00');
        $categorized->categorize($this->addCategory($user, 'Compras'), CategorySource::Manual);
        $this->em->flush();

        $query = 'q=compra&from=2026-10-01&max=100&type=expense&category=none';
        $this->client->request('GET', "/api/movements?$query");
        $first = $this->responseJson();
        $this->client->request('GET', "/api/movements?page=2&$query");
        $second = $this->responseJson();

        self::assertSame(52, $first['total']);
        self::assertCount(50, $first['items']);
        self::assertSame(['COMPRA 51', 'COMPRA 52'], array_column($second['items'], 'description'));
    }

    public function testEmptyFiltersAreIgnored(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-10-01', 'UNO');
        $this->em->flush();

        self::assertSame(['UNO'], $this->listDescriptions('q=&from=&to=&min=&max=&category=&type='));
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function invalidFilters(): iterable
    {
        yield 'fecha sin formato Y-m-d' => ['from=01/10/2026'];
        yield 'fecha que no existe' => ['to=2026-02-30'];
        yield 'importe con coma' => ['min=10,50'];
        yield 'importe negativo' => ['max=-5'];
        yield 'categoría que no es un id' => ['category=abc'];
        yield 'tipo desconocido' => ['type=all'];
    }

    #[DataProvider('invalidFilters')]
    public function testInvalidFilterIsRejected(string $query): void
    {
        $this->loginAs('ana');

        $this->client->request('GET', "/api/movements?$query");

        self::assertResponseStatusCodeSame(422);
    }

    public function testFiltersNeverReturnMovementsOfAnotherUser(): void
    {
        $bea = $this->loginAs('bea');
        $beaMovement = $this->addMovement($this->importFor($bea), '2026-10-01', 'NETFLIX', '-12.99');
        $beaCategory = $this->addCategory($bea, 'Suscripciones');
        $beaMovement->categorize($beaCategory, CategorySource::Manual);
        $this->addMovement($beaMovement->getImport(), '2026-10-01', 'NETFLIX SIN CATEGORIA', '-12.99', '90.00');
        $ana = $this->loginAs('ana');
        $this->addMovement($this->importFor($ana), '2026-10-01', 'MERCADONA');
        $this->em->flush();

        self::assertSame([], $this->listDescriptions("category={$beaCategory->getId()}"));
        self::assertSame(['MERCADONA'], $this->listDescriptions('category=none'));
        self::assertSame([], $this->listDescriptions('q=netflix&from=2026-10-01&to=2026-10-01&min=12&type=expense'));
    }

    public function testCategorizeRequiresSession(): void
    {
        $this->sendJson('PATCH', '/api/movements/1/category', ['categoryId' => null]);

        self::assertResponseStatusCodeSame(401);
    }

    public function testCategorizesAndPropagatesToTheSameDescription(): void
    {
        $user = $this->loginAs('ana');
        $import = $this->importFor($user);
        $movement = $this->addMovement($import, '2026-10-03', 'NETFLIX', balance: '97.00');
        $same = $this->addMovement($import, '2026-10-02', 'NETFLIX', balance: '98.00');
        $other = $this->addMovement($import, '2026-10-01', 'MERCADONA', balance: '99.00');
        $category = $this->addCategory($user, 'Suscripciones');
        $this->em->flush();

        $this->sendJson('PATCH', "/api/movements/{$movement->getId()}/category", ['categoryId' => $category->getId()]);

        self::assertResponseIsSuccessful();
        $body = $this->responseJson();
        self::assertSame(2, $body['updated']);
        self::assertSame(
            ['id' => $category->getId(), 'name' => 'Suscripciones', 'color' => 'verde', 'icon' => 'shopping-cart'],
            $body['movement']['category'],
        );
        self::assertSame(1, $body['movement']['sameDescriptionCount']);
        $this->em->clear();
        self::assertSame(CategorySource::Manual, $this->reload($same)->getCategorySource());
        self::assertSame($category->getId(), $this->reload($same)->getCategory()?->getId());
        self::assertNull($this->reload($other)->getCategory());
    }

    public function testCategorizesOnlyThatMovementWhenNotApplyingToTheSame(): void
    {
        $user = $this->loginAs('ana');
        $import = $this->importFor($user);
        $movement = $this->addMovement($import, '2026-10-03', 'NETFLIX', balance: '97.00');
        $same = $this->addMovement($import, '2026-10-02', 'NETFLIX', balance: '98.00');
        $category = $this->addCategory($user, 'Suscripciones');
        $this->em->flush();

        $this->sendJson('PATCH', "/api/movements/{$movement->getId()}/category", [
            'categoryId' => $category->getId(),
            'applyToSame' => false,
        ]);

        self::assertSame(1, $this->responseJson()['updated']);
        $this->em->clear();
        self::assertSame(CategorySource::Manual, $this->reload($movement)->getCategorySource());
        self::assertNull($this->reload($same)->getCategory());
    }

    public function testChangesTheCategory(): void
    {
        $user = $this->loginAs('ana');
        $movement = $this->addMovement($this->importFor($user), '2026-10-01', 'BIZUM');
        $before = $this->addCategory($user, 'Regalos');
        $after = $this->addCategory($user, 'Ocio');
        $movement->categorize($before, CategorySource::AutoImport);
        $this->em->flush();

        $this->sendJson('PATCH', "/api/movements/{$movement->getId()}/category", ['categoryId' => $after->getId()]);

        self::assertSame('Ocio', $this->responseJson()['movement']['category']['name']);
        $this->em->clear();
        self::assertSame(CategorySource::Manual, $this->reload($movement)->getCategorySource());
    }

    public function testRemovesTheCategoryAndItsSource(): void
    {
        $user = $this->loginAs('ana');
        $import = $this->importFor($user);
        $movement = $this->addMovement($import, '2026-10-02', 'NETFLIX', balance: '98.00');
        $same = $this->addMovement($import, '2026-10-01', 'NETFLIX', balance: '99.00');
        $category = $this->addCategory($user, 'Suscripciones');
        $movement->categorize($category, CategorySource::Manual);
        $same->categorize($category, CategorySource::Manual);
        $this->em->flush();

        $this->sendJson('PATCH', "/api/movements/{$movement->getId()}/category", ['categoryId' => null]);

        self::assertSame(2, $this->responseJson()['updated']);
        self::assertNull($this->responseJson()['movement']['category']);
        $this->em->clear();
        self::assertNull($this->reload($same)->getCategory());
        self::assertNull($this->reload($same)->getCategorySource());
    }

    public function testPropagationDoesNotTouchMovementsOfAnotherUser(): void
    {
        $bea = $this->loginAs('bea');
        $beaMovement = $this->addMovement($this->importFor($bea), '2026-10-01', 'NETFLIX');
        $ana = $this->loginAs('ana');
        $movement = $this->addMovement($this->importFor($ana), '2026-10-01', 'NETFLIX');
        $category = $this->addCategory($ana, 'Suscripciones');
        $this->em->flush();

        $this->sendJson('PATCH', "/api/movements/{$movement->getId()}/category", ['categoryId' => $category->getId()]);

        self::assertSame(1, $this->responseJson()['updated']);
        $this->em->clear();
        self::assertNull($this->reload($beaMovement)->getCategory());
    }

    public function testCannotCategorizeAMovementOfAnotherUser(): void
    {
        $bea = $this->loginAs('bea');
        $beaMovement = $this->addMovement($this->importFor($bea), '2026-10-01', 'NETFLIX');
        $this->em->flush();
        $this->loginAs('ana');

        $this->sendJson('PATCH', "/api/movements/{$beaMovement->getId()}/category", ['categoryId' => null]);

        self::assertResponseStatusCodeSame(404);
    }

    public function testCannotUseACategoryOfAnotherUser(): void
    {
        $beaCategory = $this->addCategory($this->loginAs('bea'), 'Suscripciones');
        $ana = $this->loginAs('ana');
        $movement = $this->addMovement($this->importFor($ana), '2026-10-01', 'NETFLIX');
        $this->em->flush();

        $this->sendJson('PATCH', "/api/movements/{$movement->getId()}/category", ['categoryId' => $beaCategory->getId()]);

        self::assertResponseStatusCodeSame(404);
        $this->em->clear();
        self::assertNull($this->reload($movement)->getCategory());
    }

    /**
     * @return list<string> descripciones de la primera página con esos filtros
     */
    private function listDescriptions(string $query): array
    {
        $this->client->request('GET', "/api/movements?$query");
        self::assertResponseIsSuccessful();

        return array_column($this->responseJson()['items'], 'description');
    }

    private function reload(Movement $movement): Movement
    {
        return $this->em->find(Movement::class, $movement->getId()) ?? self::fail('Movement not found');
    }
}
