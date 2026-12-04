<?php

declare(strict_types=1);

namespace App\Category;

use App\Entity\Category;
use App\Entity\User;
use App\Repository\CategoryRepository;
use App\Repository\MovementRepository;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;

/**
 * Alta, edición y borrado de las categorías de un usuario.
 */
final class CategoryManager
{
    public function __construct(
        private readonly CategoryRepository $categories,
        private readonly MovementRepository $movements,
        private readonly EntityManagerInterface $em,
        private readonly LoggerInterface $logger,
    ) {
    }

    public function create(User $user, CategoryData $data): Category
    {
        $name = $this->uniqueName($user, $data->name);
        $category = new Category($user, $name, $data->color, $data->icon);
        $this->em->persist($category);
        $this->em->flush();

        $this->logger->info('Category created', ['userId' => $user->getId(), 'categoryId' => $category->getId()]);

        return $category;
    }

    public function update(Category $category, CategoryData $data): void
    {
        $name = $this->uniqueName($category->getUser(), $data->name, $category);
        $category->update($name, $data->color, $data->icon);
        $this->em->flush();

        $this->logger->info('Category updated', ['userId' => $category->getUser()->getId(), 'categoryId' => $category->getId()]);
    }

    /**
     * Sus movimientos quedan sin categoría y sin origen.
     */
    public function delete(Category $category): void
    {
        // Tras borrarla, Doctrine deja su id a null: se guarda antes para el log.
        $context = ['userId' => $category->getUser()->getId(), 'categoryId' => $category->getId()];

        // https://www.doctrine-project.org/projects/doctrine-orm/en/3.8/reference/transactions-and-concurrency.html#approach-2-explicitly
        $context['uncategorized'] = $this->em->wrapInTransaction(function () use ($category): int {
            $uncategorized = $this->movements->uncategorizeByCategory($category);
            $this->em->remove($category);
            $this->em->flush();

            return $uncategorized;
        });

        $this->logger->info('Category deleted', $context);
    }

    private function uniqueName(User $user, string $name, ?Category $except = null): string
    {
        $name = trim($name);
        if ($this->categories->existsForUser($user, $name, $except)) {
            $this->logger->warning('Duplicate category name', ['userId' => $user->getId()]);
            throw new DuplicateCategoryNameException();
        }

        return $name;
    }
}
