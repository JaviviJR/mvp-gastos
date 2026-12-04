<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Category;
use App\Entity\Movement;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Category>
 */
class CategoryRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Category::class);
    }

    /**
     * Categorías del usuario por nombre, cada una con su número de movimientos.
     *
     * @see https://www.doctrine-project.org/projects/doctrine-orm/en/3.8/reference/dql-doctrine-query-language.html#joins
     *
     * @return list<array{category: Category, movementCount: int}>
     */
    public function findForUserWithMovementCount(User $user): array
    {
        $rows = $this->createQueryBuilder('c')
            ->select('c AS category', 'COUNT(m.id) AS movementCount')
            ->leftJoin(Movement::class, 'm', 'WITH', 'm.category = c')
            ->where('c.user = :user')
            ->setParameter('user', $user)
            ->groupBy('c.id')
            ->orderBy('c.name', 'ASC')
            ->getQuery()
            ->getResult();

        return array_map(
            static fn (array $row): array => ['category' => $row['category'], 'movementCount' => (int) $row['movementCount']],
            $rows,
        );
    }

    public function findOneForUser(int $id, User $user): ?Category
    {
        return $this->findOneBy(['id' => $id, 'user' => $user]);
    }

    public function existsForUser(User $user, string $name, ?Category $except = null): bool
    {
        $category = $this->findOneBy(['user' => $user, 'name' => $name]);

        return null !== $category && $category !== $except;
    }
}
