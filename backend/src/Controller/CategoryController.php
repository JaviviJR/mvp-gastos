<?php

declare(strict_types=1);

namespace App\Controller;

use App\Category\CategoryData;
use App\Category\CategoryManager;
use App\Category\DuplicateCategoryNameException;
use App\Entity\Category;
use App\Entity\User;
use App\Repository\CategoryRepository;
use App\Repository\MovementRepository;
use Psr\Log\LoggerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

/**
 * Categorías del usuario. Una categoría de otro usuario responde 404, como si no existiera.
 *
 * @see https://symfony.com/doc/current/controller.html#mapping-request-payload
 */
final class CategoryController extends AbstractController
{
    public function __construct(
        private readonly CategoryRepository $categories,
        private readonly CategoryManager $manager,
        private readonly LoggerInterface $logger,
    ) {
    }

    #[Route('/api/categories', name: 'api_categories_list', methods: ['GET'])]
    public function list(#[CurrentUser] User $user, MovementRepository $movements): JsonResponse
    {
        $items = array_map(
            fn (array $row): array => $this->item($row['category']) + ['movementCount' => $row['movementCount']],
            $this->categories->findForUserWithMovementCount($user),
        );

        return $this->json(['items' => $items, 'uncategorizedCount' => $movements->countUncategorized($user)]);
    }

    #[Route('/api/categories', name: 'api_categories_create', methods: ['POST'])]
    public function create(#[CurrentUser] User $user, #[MapRequestPayload] CategoryData $data): JsonResponse
    {
        try {
            $category = $this->manager->create($user, $data);
        } catch (DuplicateCategoryNameException $e) {
            return $this->json(['error' => $e->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        return $this->json($this->item($category), Response::HTTP_CREATED);
    }

    #[Route('/api/categories/{id<\d+>}', name: 'api_categories_update', methods: ['PATCH'])]
    public function update(#[CurrentUser] User $user, int $id, #[MapRequestPayload] CategoryData $data): JsonResponse
    {
        $category = $this->findOr404($user, $id);
        try {
            $this->manager->update($category, $data);
        } catch (DuplicateCategoryNameException $e) {
            return $this->json(['error' => $e->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        return $this->json($this->item($category));
    }

    #[Route('/api/categories/{id<\d+>}', name: 'api_categories_delete', methods: ['DELETE'])]
    public function delete(#[CurrentUser] User $user, int $id): Response
    {
        $this->manager->delete($this->findOr404($user, $id));

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    private function findOr404(User $user, int $id): Category
    {
        $category = $this->categories->findOneForUser($id, $user);
        if (null === $category) {
            $this->logger->warning('Category not found for user', ['userId' => $user->getId(), 'categoryId' => $id]);
            throw $this->createNotFoundException();
        }

        return $category;
    }

    /**
     * @return array{id: ?int, name: string, color: string, icon: string}
     */
    private function item(Category $category): array
    {
        return [
            'id' => $category->getId(),
            'name' => $category->getName(),
            'color' => $category->getColor()->value,
            'icon' => $category->getIcon()->value,
        ];
    }
}
