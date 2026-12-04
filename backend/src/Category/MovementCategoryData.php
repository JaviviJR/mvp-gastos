<?php

declare(strict_types=1);

namespace App\Category;

/**
 * Cuerpo de PATCH /api/movements/{id}/category.
 */
final readonly class MovementCategoryData
{
    public function __construct(
        /** null para dejar el movimiento sin categoría */
        public ?int $categoryId,
        /** aplicarla también a los demás movimientos del usuario con la misma descripción */
        public bool $applyToSame = true,
    ) {
    }
}
