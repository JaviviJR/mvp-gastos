<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Entity\Category;
use App\Entity\CategorySource;
use App\Entity\Movement;
use Doctrine\ORM\EntityManagerInterface;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class SummaryControllerTest extends WebTestCase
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
        $this->client->request('GET', '/api/summary');

        self::assertResponseStatusCodeSame(401);
    }

    public function testTotalsByMonthAndCategoryWithKnownData(): void
    {
        $ana = $this->loginAs('ana');
        $import = $this->importFor($ana);
        $super = $this->addCategory($ana, 'Supermercado');
        $hogar = $this->addCategory($ana, 'Hogar');
        $nomina = $this->addCategory($ana, 'Nómina');
        $this->categorized($this->addMovement($import, '2026-10-02', 'MERCADONA', '-32.30'), $super);
        $this->categorized($this->addMovement($import, '2026-10-20', 'CARREFOUR', '-10.15'), $super);
        $this->categorized($this->addMovement($import, '2026-10-05', 'ALQUILER', '-850.00'), $hogar);
        $this->categorized($this->addMovement($import, '2026-10-01', 'NOMINA OCT', '2150.00'), $nomina);
        $this->categorized($this->addMovement($import, '2026-11-03', 'MERCADONA NOV', '-0.10'), $super);
        $this->categorized($this->addMovement($import, '2026-11-04', 'DEVOLUCION', '0.20'), $super);
        $this->em->flush();

        $this->client->request('GET', '/api/summary?from=2026-10-01&to=2026-11-30');

        self::assertResponseIsSuccessful();
        self::assertSame([
            'from' => '2026-10-01',
            'to' => '2026-11-30',
            'totals' => ['income' => '2150.20', 'expense' => '892.55', 'net' => '1257.65'],
            'months' => [
                [
                    'month' => '2026-10',
                    'income' => '2150.00', 'expense' => '892.45', 'net' => '1257.55',
                    'categories' => [
                        ['categoryId' => $hogar->getId(), 'income' => '0.00', 'expense' => '850.00', 'net' => '-850.00'],
                        ['categoryId' => $super->getId(), 'income' => '0.00', 'expense' => '42.45', 'net' => '-42.45'],
                        ['categoryId' => $nomina->getId(), 'income' => '2150.00', 'expense' => '0.00', 'net' => '2150.00'],
                    ],
                ],
                [
                    'month' => '2026-11',
                    'income' => '0.20', 'expense' => '0.10', 'net' => '0.10',
                    'categories' => [
                        ['categoryId' => $super->getId(), 'income' => '0.20', 'expense' => '0.10', 'net' => '0.10'],
                    ],
                ],
            ],
            'categories' => [
                [
                    'category' => ['id' => $hogar->getId(), 'name' => 'Hogar', 'color' => 'verde', 'icon' => 'shopping-cart'],
                    'income' => '0.00', 'expense' => '850.00', 'net' => '-850.00',
                ],
                [
                    'category' => ['id' => $super->getId(), 'name' => 'Supermercado', 'color' => 'verde', 'icon' => 'shopping-cart'],
                    'income' => '0.20', 'expense' => '42.55', 'net' => '-42.35',
                ],
                [
                    'category' => ['id' => $nomina->getId(), 'name' => 'Nómina', 'color' => 'verde', 'icon' => 'shopping-cart'],
                    'income' => '2150.00', 'expense' => '0.00', 'net' => '2150.00',
                ],
            ],
        ], $this->responseJson());
    }

    public function testUncategorizedIsAGroupAndAlwaysTheLast(): void
    {
        $ana = $this->loginAs('ana');
        $import = $this->importFor($ana);
        $ocio = $this->addCategory($ana, 'Ocio');
        $this->addMovement($import, '2026-10-02', 'SIN CATEGORIA 1', '-500.00');
        $this->addMovement($import, '2026-10-03', 'SIN CATEGORIA 2', '-25.50');
        $this->categorized($this->addMovement($import, '2026-10-04', 'CINE', '-9.00'), $ocio);
        $this->em->flush();

        $this->client->request('GET', '/api/summary');

        $summary = $this->responseJson();
        self::assertSame([$ocio->getId(), null], array_column($summary['months'][0]['categories'], 'categoryId'));
        self::assertSame('525.50', $summary['months'][0]['categories'][1]['expense']);
        self::assertNull($summary['categories'][1]['category']);
        self::assertSame('525.50', $summary['categories'][1]['expense']);
    }

    public function testDateRangeIncludesBothEnds(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-09-30', 'ANTES', '-1.00');
        $this->addMovement($import, '2026-10-01', 'PRIMER DIA', '-2.00');
        $this->addMovement($import, '2026-10-31', 'ULTIMO DIA', '-3.00');
        $this->addMovement($import, '2026-11-01', 'DESPUES', '-4.00');
        $this->em->flush();

        $this->client->request('GET', '/api/summary?from=2026-10-01&to=2026-10-31');

        $summary = $this->responseJson();
        self::assertSame('5.00', $summary['totals']['expense']);
        self::assertSame(['2026-10'], array_column($summary['months'], 'month'));
    }

    public function testMonthsWithoutMovementsInsideTheDataAreZeroAndTheEndsAreTrimmed(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2026-08-10', 'AGOSTO', '-1.00');
        $this->addMovement($import, '2026-10-10', 'OCTUBRE', '-2.00');
        $this->em->flush();

        $this->client->request('GET', '/api/summary?from=2026-01-01&to=2026-12-31');

        $summary = $this->responseJson();
        self::assertSame(['2026-08', '2026-09', '2026-10'], array_column($summary['months'], 'month'));
        self::assertSame(
            ['month' => '2026-09', 'income' => '0.00', 'expense' => '0.00', 'net' => '0.00', 'categories' => []],
            $summary['months'][1],
        );
    }

    public function testWithoutRangeCoversFromTheFirstToTheLastMovement(): void
    {
        $import = $this->importFor($this->loginAs('ana'));
        $this->addMovement($import, '2025-12-15', 'DICIEMBRE', '-1.00');
        $this->addMovement($import, '2026-01-20', 'ENERO', '-2.00');
        $this->em->flush();

        $this->client->request('GET', '/api/summary');
        $summary = $this->responseJson();
        self::assertSame(['2025-12-15', '2026-01-20'], [$summary['from'], $summary['to']]);
        self::assertSame(['2025-12', '2026-01'], array_column($summary['months'], 'month'));

        $this->client->request('GET', '/api/summary?from=2026-01-01');
        $summary = $this->responseJson();
        self::assertSame(['2026-01-01', '2026-01-20'], [$summary['from'], $summary['to']]);
        self::assertSame('2.00', $summary['totals']['expense']);
    }

    public function testUserWithoutMovementsGetsAnEmptySummary(): void
    {
        $this->loginAs('ana');

        $this->client->request('GET', '/api/summary');

        self::assertResponseIsSuccessful();
        self::assertSame([
            'from' => null,
            'to' => null,
            'totals' => ['income' => '0.00', 'expense' => '0.00', 'net' => '0.00'],
            'months' => [],
            'categories' => [],
        ], $this->responseJson());
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function invalidRanges(): iterable
    {
        yield 'fecha sin formato Y-m-d' => ['from=01/10/2026'];
        yield 'fecha que no existe' => ['to=2026-02-30'];
        yield 'desde posterior a hasta' => ['from=2026-11-01&to=2026-10-31'];
    }

    #[DataProvider('invalidRanges')]
    public function testInvalidRangeIsRejected(string $query): void
    {
        $this->loginAs('ana');

        $this->client->request('GET', "/api/summary?$query");

        self::assertResponseStatusCodeSame(422);
    }

    public function testOnlyCountsMovementsAndCategoriesOfTheUser(): void
    {
        $bea = $this->loginAs('bea');
        $beaImport = $this->importFor($bea);
        $this->categorized($this->addMovement($beaImport, '2026-10-01', 'NETFLIX', '-12.99'), $this->addCategory($bea, 'Suscripciones'));
        $this->addMovement($beaImport, '2026-10-02', 'BEA SIN CATEGORIA', '-7.00');
        $this->addMovement($beaImport, '2026-12-01', 'BEA DICIEMBRE', '-3.00');
        $ana = $this->loginAs('ana');
        $this->addMovement($this->importFor($ana), '2026-10-05', 'MERCADONA', '-20.00');
        $this->em->flush();

        $this->client->request('GET', '/api/summary');

        $summary = $this->responseJson();
        self::assertSame(['2026-10-05', '2026-10-05'], [$summary['from'], $summary['to']]);
        self::assertSame('20.00', $summary['totals']['expense']);
        self::assertSame([null], array_column($summary['categories'], 'category'));
        self::assertSame('20.00', $summary['categories'][0]['expense']);
    }

    private function categorized(Movement $movement, Category $category): void
    {
        $movement->categorize($category, CategorySource::Manual);
    }
}
