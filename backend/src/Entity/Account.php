<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;

/**
 * Cuenta bancaria. Un usuario puede tener varias (1:N), aunque el MVP usa una.
 */
#[ORM\Entity]
class Account
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    public function __construct(
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false)]
        private User $user,
        #[ORM\Column(length: 34)]
        private string $iban,
        #[ORM\Column(length: 3)]
        private string $currency,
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

    public function getIban(): string
    {
        return $this->iban;
    }

    public function getCurrency(): string
    {
        return $this->currency;
    }
}
