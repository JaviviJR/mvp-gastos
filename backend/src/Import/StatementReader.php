<?php

declare(strict_types=1);

namespace App\Import;

use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Reader\Exception as ReaderException;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use Psr\Log\LoggerInterface;

/**
 * Lee el Excel de movimientos del banco.
 *
 * Formato: el IBAN en A1 ("MOVIMIENTOS DE LA CUENTA ES..."), una sección opcional
 * "MOVIMIENTOS PENDIENTES" que se cuenta pero no se importa, y la sección
 * "MOVIMIENTOS" con el periodo (fila "Fecha") y la tabla que empieza en la
 * cabecera "Fecha contable".
 */
final class StatementReader
{
    private const string NOT_A_STATEMENT = 'No es un extracto del banco. Sube el Excel (.xlsx) que descargas en «Movimientos».';
    private const string DATE_FORMAT = '!d/m/Y';

    public function __construct(private readonly LoggerInterface $logger)
    {
    }

    public function read(string $path): Statement
    {
        $sheet = $this->loadSheet($path);
        $iban = $this->readIban($sheet);

        $section = null;
        $inTable = false;
        $pendingCount = 0;
        $period = null;
        $rows = [];

        for ($row = 2, $last = $sheet->getHighestDataRow(); $row <= $last; ++$row) {
            $first = trim((string) $sheet->getCell([1, $row])->getValue());

            if (str_starts_with($first, 'MOVIMIENTOS PENDIENTES')) {
                $section = 'pending';
            } elseif ('MOVIMIENTOS' === $first) {
                $section = 'movements';
            } elseif ('pending' === $section && $this->isDate($first)) {
                ++$pendingCount;
            } elseif ('movements' === $section && 'Fecha' === $first) {
                $period = $this->parsePeriod((string) $sheet->getCell([2, $row])->getValue());
            } elseif ('movements' === $section && 'Fecha contable' === $first) {
                $inTable = true;
            } elseif ($inTable && '' !== $first) {
                $rows[] = $this->parseRow($sheet, $row);
            }
        }

        if (null === $period || [] === $rows) {
            throw new InvalidStatementException([] === $rows && $inTable ? 'El fichero no contiene movimientos.' : self::NOT_A_STATEMENT);
        }

        $this->logger->debug('Statement read', ['rows' => \count($rows), 'pending' => $pendingCount]);

        return new Statement($iban, $period[0], $period[1], $pendingCount, $rows);
    }

    private function loadSheet(string $path): Worksheet
    {
        $reader = IOFactory::createReader(IOFactory::READER_XLSX);
        // Las fechas del banco vienen como texto, así que no hacen falta los formatos de celda.
        $reader->setReadDataOnly(true);

        try {
            return $reader->load($path)->getActiveSheet();
        } catch (ReaderException) {
            throw new InvalidStatementException(self::NOT_A_STATEMENT);
        }
    }

    private function readIban(Worksheet $sheet): string
    {
        $title = (string) $sheet->getCell('A1')->getValue();
        if (1 !== preg_match('/^MOVIMIENTOS DE LA CUENTA ([A-Z]{2}\d{2}[A-Z0-9]{10,30})$/', trim($title), $matches)) {
            throw new InvalidStatementException(self::NOT_A_STATEMENT);
        }

        return $matches[1];
    }

    /**
     * @return array{\DateTimeImmutable, \DateTimeImmutable}
     */
    private function parsePeriod(string $value): array
    {
        $parts = explode(' - ', trim($value));
        if (2 !== \count($parts)) {
            throw new InvalidStatementException(self::NOT_A_STATEMENT);
        }

        return [$this->parseDate($parts[0]), $this->parseDate($parts[1])];
    }

    private function parseRow(Worksheet $sheet, int $row): StatementRow
    {
        $cell = static fn (int $column): mixed => $sheet->getCell([$column, $row])->getValue();

        return new StatementRow(
            $this->parseDate((string) $cell(1)),
            $this->parseDate((string) $cell(2)),
            trim((string) $cell(3)),
            $this->parseDecimal($cell(4), $row),
            $this->parseDecimal($cell(5), $row),
            trim((string) $cell(6)),
        );
    }

    private function isDate(string $value): bool
    {
        return false !== \DateTimeImmutable::createFromFormat(self::DATE_FORMAT, $value);
    }

    private function parseDate(string $value): \DateTimeImmutable
    {
        $date = \DateTimeImmutable::createFromFormat(self::DATE_FORMAT, trim($value));
        if (false === $date || $date->format('d/m/Y') !== trim($value)) {
            throw new InvalidStatementException(\sprintf('Fecha no válida en el fichero: «%s».', $value));
        }

        return $date;
    }

    /**
     * Excel guarda los importes como float: se redondean a 2 decimales y se pasan a texto.
     *
     * @return numeric-string
     */
    private function parseDecimal(mixed $value, int $row): string
    {
        if (!\is_int($value) && !\is_float($value)) {
            throw new InvalidStatementException(\sprintf('Importe no válido en la fila %d del fichero.', $row));
        }

        return number_format($value, 2, '.', '');
    }
}
