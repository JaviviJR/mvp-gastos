<?php

declare(strict_types=1);

namespace App\Movement;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * Filtros de GET /api/movements, leídos del query string. Todos son opcionales.
 *
 * Los importes van como texto para no pasar por float.
 *
 * @see https://symfony.com/doc/8.1/controller.html#mapping-the-whole-query-string
 */
final readonly class MovementFilter
{
    public const string UNCATEGORIZED = 'none';

    public function __construct(
        /** texto que debe contener la descripción, sin distinguir mayúsculas */
        #[Assert\Length(max: 255)]
        public ?string $q = null,
        /** fecha contable desde (incluida), Y-m-d */
        #[Assert\Date]
        public ?string $from = null,
        /** fecha contable hasta (incluida), Y-m-d */
        #[Assert\Date]
        public ?string $to = null,
        /** importe mínimo sin signo */
        #[Assert\Regex('/^\d{1,10}(\.\d{1,2})?$/')]
        public ?string $min = null,
        /** importe máximo sin signo */
        #[Assert\Regex('/^\d{1,10}(\.\d{1,2})?$/')]
        public ?string $max = null,
        /** id de una categoría del usuario o «none» para los movimientos sin categoría */
        #[Assert\Regex('/^(\d{1,9}|none)$/')]
        public ?string $category = null,
        /** «expense» (importe negativo) o «income» (positivo) */
        #[Assert\Regex('/^(expense|income)$/')]
        public ?string $type = null,
    ) {
    }

    public function uncategorized(): bool
    {
        return self::UNCATEGORIZED === $this->category;
    }

    public function categoryId(): ?int
    {
        return null !== $this->category && ctype_digit($this->category) ? (int) $this->category : null;
    }

    /**
     * Nombres de los filtros que vienen informados, para los logs (sin sus valores).
     *
     * @return list<string>
     */
    public function activeNames(): array
    {
        return array_keys(array_filter(get_object_vars($this), static fn (?string $v): bool => null !== $v && '' !== $v));
    }
}
