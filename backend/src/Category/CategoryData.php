<?php

declare(strict_types=1);

namespace App\Category;

use App\Entity\CategoryColor;
use App\Entity\CategoryIcon;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Cuerpo de POST y PATCH /api/categories. Color e icono fuera de su lista dan 422
 * al deserializar el enum.
 *
 * @see https://symfony.com/doc/current/controller.html#mapping-request-payload
 */
final readonly class CategoryData
{
    public function __construct(
        #[Assert\NotBlank(normalizer: 'trim')]
        #[Assert\Length(max: 100)]
        public string $name,
        public CategoryColor $color,
        public CategoryIcon $icon,
    ) {
    }
}
