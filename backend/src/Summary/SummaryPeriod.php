<?php

declare(strict_types=1);

namespace App\Summary;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * Rango de fechas de GET /api/summary, leído del query string. Las dos fechas son opcionales.
 * Se validan igual que los filtros de fecha de los movimientos.
 *
 * @see https://symfony.com/doc/8.1/controller.html#mapping-the-whole-query-string
 * @see https://symfony.com/doc/8.1/validation.html#getters
 */
final readonly class SummaryPeriod
{
    public function __construct(
        /** fecha contable desde (incluida), Y-m-d */
        #[Assert\Date]
        public ?string $from = null,
        /** fecha contable hasta (incluida), Y-m-d */
        #[Assert\Date]
        public ?string $to = null,
    ) {
    }

    /**
     * Las fechas Y-m-d se ordenan igual como texto que como fecha.
     */
    #[Assert\IsTrue(message: 'La fecha desde no puede ser posterior a la fecha hasta.')]
    public function isOrdered(): bool
    {
        return null === $this->from || null === $this->to || '' === $this->from || '' === $this->to || $this->from <= $this->to;
    }
}
