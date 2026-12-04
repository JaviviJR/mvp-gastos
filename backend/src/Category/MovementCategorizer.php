<?php

declare(strict_types=1);

namespace App\Category;

use App\Entity\Category;
use App\Entity\CategorySource;
use App\Entity\Movement;
use App\Repository\MovementRepository;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;

/**
 * Categoriza a mano un movimiento y, si se pide, los demás del usuario con la misma descripción.
 */
final class MovementCategorizer
{
    public function __construct(
        private readonly MovementRepository $movements,
        private readonly EntityManagerInterface $em,
        private readonly LoggerInterface $logger,
    ) {
    }

    /**
     * @param ?Category $category null para dejarlo sin categoría
     *
     * @return int movimientos actualizados, contando el propio
     */
    public function categorize(Movement $movement, ?Category $category, bool $applyToSame): int
    {
        if ($applyToSame) {
            $user = $movement->getAccount()->getUser();
            $source = null === $category ? null : CategorySource::Manual;
            $updated = $this->movements->categorizeByDescription($user, $movement->getDescription(), $category, $source);
            // El UPDATE de DQL no toca las entidades ya cargadas.
            $this->em->refresh($movement);
        } else {
            $movement->categorize($category, CategorySource::Manual);
            $this->em->flush();
            $updated = 1;
        }

        $this->logger->info('Movement categorized', [
            'userId' => $movement->getAccount()->getUser()->getId(),
            'movementId' => $movement->getId(),
            'categoryId' => $category?->getId(),
            'updated' => $updated,
        ]);

        return $updated;
    }
}
