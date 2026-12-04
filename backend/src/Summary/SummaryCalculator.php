<?php

declare(strict_types=1);

namespace App\Summary;

use App\Entity\Category;
use App\Entity\User;
use App\Repository\CategoryRepository;
use App\Repository\MovementRepository;
use Psr\Log\LoggerInterface;

/**
 * Totales de ingresos y gastos del usuario por mes y por categoría, para GET /api/summary.
 *
 * Los importes se suman con bcmath sobre texto decimal para no pasar por float.
 * Los gastos van en positivo y «net» es ingresos − gastos.
 *
 * @see https://www.php.net/manual/en/book.bc.php
 *
 * @phpstan-type Totals array{income: numeric-string, expense: numeric-string}
 */
final readonly class SummaryCalculator
{
    private const int SCALE = 2;
    private const string ZERO = '0.00';
    /** clave de «sin categoría» al agrupar */
    private const string UNCATEGORIZED = 'none';

    public function __construct(
        private MovementRepository $movements,
        private CategoryRepository $categories,
        private LoggerInterface $logger,
    ) {
    }

    /**
     * Sin «from» o sin «to», el rango empieza o acaba en el primer o el último movimiento del usuario.
     * Los meses van del primero al último con movimientos dentro del rango; los intermedios vacíos, a cero.
     *
     * @return array<string, mixed>
     */
    public function calculate(User $user, SummaryPeriod $period): array
    {
        $from = $this->filled($period->from);
        $to = $this->filled($period->to);
        if (null === $from || null === $to) {
            $range = $this->movements->bookingDateRange($user);
            $from ??= $range[0] ?? null;
            $to ??= $range[1] ?? null;
        }
        $rows = null === $from || null === $to ? [] : $this->movements->sumByMonthAndCategory($user, $from, $to);

        $months = [];
        $byCategory = [];
        $totals = $this->zero();
        foreach ($rows as $row) {
            $key = $row['categoryId'] ?? self::UNCATEGORIZED;
            $months[$row['month']]['categories'][$key] = $this->add($this->zero(), $row);
            $months[$row['month']]['totals'] = $this->add($months[$row['month']]['totals'] ?? $this->zero(), $row);
            $byCategory[$key] = $this->add($byCategory[$key] ?? $this->zero(), $row);
            $totals = $this->add($totals, $row);
        }

        $order = $this->categoryOrder($byCategory);
        $categories = $this->categoriesById($user, $order);

        $this->logger->debug('Summary calculated', [
            'userId' => $user->getId(),
            'from' => $from,
            'to' => $to,
            'months' => \count($months),
        ]);

        return [
            'from' => $from,
            'to' => $to,
            'totals' => $this->amounts($totals),
            'months' => array_map(
                fn (string $month): array => [
                    'month' => $month,
                    ...$this->amounts($months[$month]['totals'] ?? $this->zero()),
                    'categories' => $this->monthCategories($months[$month]['categories'] ?? [], $order),
                ],
                $this->monthsBetween(array_key_first($months), array_key_last($months)),
            ),
            'categories' => array_map(
                fn (int|string $key): array => [
                    'category' => self::UNCATEGORIZED === $key ? null : $this->category($categories[$key]),
                    ...$this->amounts($byCategory[$key]),
                ],
                $order,
            ),
        ];
    }

    private function filled(?string $date): ?string
    {
        return null === $date || '' === $date ? null : $date;
    }

    /**
     * @return Totals
     */
    private function zero(): array
    {
        return ['income' => self::ZERO, 'expense' => self::ZERO];
    }

    /**
     * @param Totals $totals
     * @param Totals $row
     *
     * @return Totals
     */
    private function add(array $totals, array $row): array
    {
        return [
            'income' => bcadd($totals['income'], $row['income'], self::SCALE),
            'expense' => bcadd($totals['expense'], $row['expense'], self::SCALE),
        ];
    }

    /**
     * @param Totals $totals
     *
     * @return array{income: numeric-string, expense: numeric-string, net: numeric-string}
     */
    private function amounts(array $totals): array
    {
        return [...$totals, 'net' => bcsub($totals['income'], $totals['expense'], self::SCALE)];
    }

    /**
     * Claves de categoría de mayor a menor gasto (a igual gasto, por id); «sin categoría», la última.
     *
     * @param array<int|string, Totals> $byCategory
     *
     * @return list<int|string>
     */
    private function categoryOrder(array $byCategory): array
    {
        $keys = array_keys($byCategory);
        usort($keys, static fn (int|string $a, int|string $b): int => match (true) {
            self::UNCATEGORIZED === $a => 1,
            self::UNCATEGORIZED === $b => -1,
            default => bccomp($byCategory[$b]['expense'], $byCategory[$a]['expense'], self::SCALE) ?: $a <=> $b,
        });

        return $keys;
    }

    /**
     * @param list<int|string> $keys
     *
     * @return array<int, Category>
     */
    private function categoriesById(User $user, array $keys): array
    {
        $ids = array_values(array_filter($keys, 'is_int'));
        $categories = [];
        foreach ($this->categories->findBy(['user' => $user, 'id' => $ids]) as $category) {
            $categories[(int) $category->getId()] = $category;
        }

        return $categories;
    }

    /**
     * @param array<int|string, Totals> $totals
     * @param list<int|string>          $order
     *
     * @return list<array<string, mixed>>
     */
    private function monthCategories(array $totals, array $order): array
    {
        $items = [];
        foreach ($order as $key) {
            if (isset($totals[$key])) {
                $items[] = ['categoryId' => self::UNCATEGORIZED === $key ? null : $key, ...$this->amounts($totals[$key])];
            }
        }

        return $items;
    }

    /**
     * Meses Y-m del primero al último, ambos incluidos, también los que no tienen movimientos.
     *
     * @return list<string>
     */
    private function monthsBetween(?string $first, ?string $last): array
    {
        if (null === $first || null === $last) {
            return [];
        }

        $months = [];
        for ($month = new \DateTimeImmutable($first.'-01'); $month->format('Y-m') <= $last; $month = $month->modify('+1 month')) {
            $months[] = $month->format('Y-m');
        }

        return $months;
    }

    /**
     * @return array{id: ?int, name: string, color: string, icon: string}
     */
    private function category(Category $category): array
    {
        return [
            'id' => $category->getId(),
            'name' => $category->getName(),
            'color' => $category->getColor()->value,
            'icon' => $category->getIcon()->value,
        ];
    }
}
