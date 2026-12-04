<?php

declare(strict_types=1);

namespace App\Import;

/**
 * Contenido útil de un extracto: cuenta, periodo, movimientos y pendientes ignorados.
 */
final readonly class Statement
{
    /**
     * @param non-empty-list<StatementRow> $rows del más reciente al más antiguo, como en el fichero
     */
    public function __construct(
        public string $iban,
        public \DateTimeImmutable $periodFrom,
        public \DateTimeImmutable $periodTo,
        public int $pendingCount,
        public array $rows,
    ) {
    }
}
