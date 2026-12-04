<?php

declare(strict_types=1);

namespace App\Import;

use App\Entity\Import;

/**
 * Resumen de una importación para mostrar al usuario.
 */
final readonly class ImportResult
{
    /**
     * @param numeric-string $balance saldo tras el movimiento más reciente del fichero
     */
    public function __construct(
        public Import $import,
        public int $pendingCount,
        public string $balance,
    ) {
    }
}
