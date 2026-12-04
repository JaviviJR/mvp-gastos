<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\ImportRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * Una subida del Excel del banco, con el periodo cubierto y sus contadores.
 */
#[ORM\Entity(repositoryClass: ImportRepository::class)]
class Import
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    public function __construct(
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false)]
        private Account $account,
        #[ORM\Column]
        private \DateTimeImmutable $importedAt,
        #[ORM\Column]
        private string $filename,
        #[ORM\Column(type: Types::DATE_IMMUTABLE)]
        private \DateTimeImmutable $periodFrom,
        #[ORM\Column(type: Types::DATE_IMMUTABLE)]
        private \DateTimeImmutable $periodTo,
        #[ORM\Column]
        private int $newCount,
        #[ORM\Column]
        private int $autoCategorizedCount,
        #[ORM\Column]
        private int $duplicateCount,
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

    public function getImportedAt(): \DateTimeImmutable
    {
        return $this->importedAt;
    }

    public function getFilename(): string
    {
        return $this->filename;
    }

    public function getPeriodFrom(): \DateTimeImmutable
    {
        return $this->periodFrom;
    }

    public function getPeriodTo(): \DateTimeImmutable
    {
        return $this->periodTo;
    }

    public function getNewCount(): int
    {
        return $this->newCount;
    }

    public function getAutoCategorizedCount(): int
    {
        return $this->autoCategorizedCount;
    }

    public function getDuplicateCount(): int
    {
        return $this->duplicateCount;
    }
}
