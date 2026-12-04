<?php

declare(strict_types=1);

namespace App\Import;

/**
 * Un movimiento ya liquidado tal como viene en el extracto.
 */
final readonly class StatementRow
{
    /**
     * @param numeric-string $amount
     * @param numeric-string $balance
     */
    public function __construct(
        public \DateTimeImmutable $bookingDate,
        public \DateTimeImmutable $valueDate,
        public string $description,
        public string $amount,
        public string $balance,
        public string $currency,
    ) {
    }

    /**
     * Clave del criterio de duplicado del PRD (dentro de una cuenta).
     */
    public function duplicateKey(): string
    {
        return implode('|', [
            $this->bookingDate->format('Y-m-d'),
            $this->valueDate->format('Y-m-d'),
            $this->description,
            $this->amount,
            $this->balance,
        ]);
    }
}
