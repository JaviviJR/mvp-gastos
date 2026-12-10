<?php

namespace App\Category;

use App\Entity\Category;
use App\Entity\CategoryIcon;

/**
 * Propuesta de la IA para una descripción: una categoría existente del usuario
 * o una nueva (nombre + icono). No se guarda: el usuario la confirma después.
 */
final readonly class CategorySuggestion
{
    private function __construct(
        public ?Category $category,
        public ?string $newName,
        public ?CategoryIcon $newIcon,
    ) {
    }

    public static function existing(Category $category): self
    {
        return new self($category, null, null);
    }

    public static function new(string $name, CategoryIcon $icon): self
    {
        return new self(null, $name, $icon);
    }

    public function isNew(): bool
    {
        return null === $this->category;
    }
}
