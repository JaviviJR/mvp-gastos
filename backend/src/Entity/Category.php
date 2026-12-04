<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\CategoryRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: CategoryRepository::class)]
#[ORM\UniqueConstraint(name: 'uniq_category_user_name', fields: ['user', 'name'])]
class Category
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    public function __construct(
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false)]
        private User $user,
        #[ORM\Column(length: 100)]
        private string $name,
        #[ORM\Column(length: 20, enumType: CategoryColor::class)]
        private CategoryColor $color,
        #[ORM\Column(length: 30, enumType: CategoryIcon::class)]
        private CategoryIcon $icon,
    ) {
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getUser(): User
    {
        return $this->user;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function getColor(): CategoryColor
    {
        return $this->color;
    }

    public function getIcon(): CategoryIcon
    {
        return $this->icon;
    }

    public function update(string $name, CategoryColor $color, CategoryIcon $icon): void
    {
        $this->name = $name;
        $this->color = $color;
        $this->icon = $icon;
    }
}
