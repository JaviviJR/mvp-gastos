<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\MovementRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * Movimiento bancario leído del Excel. Dentro de una cuenta, dos movimientos con
 * las mismas fechas, descripción, importe y saldo son el mismo (duplicado).
 */
#[ORM\Entity(repositoryClass: MovementRepository::class)]
#[ORM\UniqueConstraint(
    name: 'uniq_movement_duplicate',
    fields: ['account', 'bookingDate', 'valueDate', 'description', 'amount', 'balance'],
)]
class Movement
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\ManyToOne]
    private ?Category $category = null;

    #[ORM\Column(length: 20, nullable: true, enumType: CategorySource::class)]
    private ?CategorySource $categorySource = null;

    /**
     * @param numeric-string $amount  negativo si es gasto
     * @param numeric-string $balance saldo tras el movimiento
     */
    public function __construct(
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false)]
        private Account $account,
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false)]
        private Import $import,
        #[ORM\Column(type: Types::DATE_IMMUTABLE)]
        private \DateTimeImmutable $bookingDate,
        #[ORM\Column(type: Types::DATE_IMMUTABLE)]
        private \DateTimeImmutable $valueDate,
        #[ORM\Column(type: Types::TEXT)]
        private string $description,
        #[ORM\Column(type: Types::DECIMAL, precision: 12, scale: 2)]
        private string $amount,
        #[ORM\Column(type: Types::DECIMAL, precision: 12, scale: 2)]
        private string $balance,
        #[ORM\Column(length: 3)]
        private string $currency,
    ) {
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getAccount(): Account
    {
        return $this->account;
    }

    public function getImport(): Import
    {
        return $this->import;
    }

    public function getBookingDate(): \DateTimeImmutable
    {
        return $this->bookingDate;
    }

    public function getValueDate(): \DateTimeImmutable
    {
        return $this->valueDate;
    }

    public function getDescription(): string
    {
        return $this->description;
    }

    public function getAmount(): string
    {
        return $this->amount;
    }

    public function getBalance(): string
    {
        return $this->balance;
    }

    public function getCurrency(): string
    {
        return $this->currency;
    }

    public function getCategory(): ?Category
    {
        return $this->category;
    }

    public function getCategorySource(): ?CategorySource
    {
        return $this->categorySource;
    }

    /**
     * Sin categoría tampoco hay origen.
     */
    public function categorize(?Category $category, CategorySource $source): void
    {
        $this->category = $category;
        $this->categorySource = null === $category ? null : $source;
    }
}
