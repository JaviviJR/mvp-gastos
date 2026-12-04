<?php

declare(strict_types=1);

namespace App\Tests\Import;

use App\Import\InvalidStatementException;
use App\Import\StatementReader;
use App\Import\StatementRow;
use PHPUnit\Framework\TestCase;
use Psr\Log\NullLogger;

final class StatementReaderTest extends TestCase
{
    private const string FIXTURES = __DIR__.'/../fixtures/';

    public function testReadsIbanPeriodAndPendingCount(): void
    {
        $statement = $this->reader()->read(self::FIXTURES.'movimientos.xlsx');

        self::assertSame('ES9121000418450200051332', $statement->iban);
        self::assertSame('2026-10-01', $statement->periodFrom->format('Y-m-d'));
        self::assertSame('2026-10-31', $statement->periodTo->format('Y-m-d'));
        self::assertSame(2, $statement->pendingCount);
    }

    public function testReadsMovementsWithDecimalAmounts(): void
    {
        $rows = $this->reader()->read(self::FIXTURES.'movimientos.xlsx')->rows;

        self::assertSame([
            ['2026-10-30', '2026-10-29', 'SUPERMERCADO LUNA', '-45.30', '1830.25', 'EUR'],
            ['2026-10-28', '2026-10-28', 'NOMINA ACME SL', '1500.00', '1875.55', 'EUR'],
            ['2026-10-15', '2026-10-14', 'GASOLINERA NORTE', '-60.15', '375.55', 'EUR'],
            ['2026-10-10', '2026-10-10', 'RECIBO LUZ', '-72.40', '435.70', 'EUR'],
            ['2026-10-05', '2026-10-04', 'SUPERMERCADO LUNA', '-18.90', '508.10', 'EUR'],
            ['2026-10-01', '2026-10-01', 'TRANSFERENCIA RECIBIDA', '250.00', '527.00', 'EUR'],
        ], array_map(static fn (StatementRow $row): array => [
            $row->bookingDate->format('Y-m-d'),
            $row->valueDate->format('Y-m-d'),
            $row->description,
            $row->amount,
            $row->balance,
            $row->currency,
        ], $rows));
    }

    public function testFileWithoutPendingSectionHasZeroPending(): void
    {
        $statement = $this->reader()->read(self::FIXTURES.'movimientos-solapado.xlsx');

        self::assertSame(0, $statement->pendingCount);
        self::assertCount(5, $statement->rows);
    }

    public function testNonExcelFileIsRejected(): void
    {
        $this->expectException(InvalidStatementException::class);
        $this->expectExceptionMessage('No es un extracto del banco');

        $this->reader()->read(self::FIXTURES.'no-es-excel.xlsx');
    }

    private function reader(): StatementReader
    {
        return new StatementReader(new NullLogger());
    }
}
