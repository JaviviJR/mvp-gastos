<?php

declare(strict_types=1);

namespace App\Controller;

use App\Category\MovementCategorizer;
use App\Category\MovementCategoryData;
use App\Entity\Category;
use App\Entity\Movement;
use App\Entity\User;
use App\Repository\CategoryRepository;
use App\Movement\MovementFilter;
use App\Repository\MovementRepository;
use Psr\Log\LoggerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapQueryParameter;
use Symfony\Component\HttpKernel\Attribute\MapQueryString;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

final class MovementController extends AbstractController
{
    private const int PER_PAGE = 50;

    public function __construct(
        private readonly MovementRepository $movements,
        private readonly LoggerInterface $logger,
    ) {
    }

    /**
     * Movimientos del usuario, filtrados y paginados. Una página que no es un entero ≥ 1
     * responde 404; un filtro no válido, 422.
     *
     * Cada movimiento lleva cuántos otros del usuario tienen su misma descripción,
     * para ofrecer aplicarles la categoría.
     *
     * @see https://symfony.com/doc/current/controller.html#mapping-query-parameters-individually
     * @see https://symfony.com/doc/8.1/controller.html#mapping-the-whole-query-string
     */
    #[Route('/api/movements', name: 'api_movements_list', methods: ['GET'])]
    public function list(
        #[CurrentUser] User $user,
        #[MapQueryParameter(options: ['min_range' => 1])] int $page = 1,
        #[MapQueryString(validationFailedStatusCode: Response::HTTP_UNPROCESSABLE_ENTITY)] MovementFilter $filter = new MovementFilter(),
    ): JsonResponse {
        $paginator = $this->movements->findPageForUser($user, $filter, $page, self::PER_PAGE);
        $total = \count($paginator);
        $items = iterator_to_array($paginator, false);
        $counts = $this->movements->countByDescription(
            $user,
            array_values(array_unique(array_map(static fn (Movement $m): string => $m->getDescription(), $items))),
        );

        $this->logger->debug('Movements listed', [
            'userId' => $user->getId(),
            'page' => $page,
            'filters' => $filter->activeNames(),
            'total' => $total,
        ]);

        return $this->json([
            'items' => array_map(fn (Movement $m): array => $this->item($m, $counts[$m->getDescription()] - 1), $items),
            'page' => $page,
            'perPage' => self::PER_PAGE,
            'total' => $total,
        ]);
    }

    /**
     * Pone o quita (categoryId null) la categoría de un movimiento, con origen manual.
     * Un movimiento o una categoría de otro usuario responden 404.
     *
     * @see https://symfony.com/doc/current/controller.html#mapping-request-payload
     */
    #[Route('/api/movements/{id<\d+>}/category', name: 'api_movements_category', methods: ['PATCH'])]
    public function categorize(
        #[CurrentUser] User $user,
        int $id,
        #[MapRequestPayload] MovementCategoryData $data,
        CategoryRepository $categories,
        MovementCategorizer $categorizer,
    ): JsonResponse {
        $movement = $this->movements->findOneForUser($id, $user)
            ?? throw $this->notFound('Movement not found for user', ['userId' => $user->getId(), 'movementId' => $id]);

        $category = null;
        if (null !== $data->categoryId) {
            $category = $categories->findOneForUser($data->categoryId, $user)
                ?? throw $this->notFound('Category not found for user', ['userId' => $user->getId(), 'categoryId' => $data->categoryId]);
        }

        $updated = $categorizer->categorize($movement, $category, $data->applyToSame);
        $sameCount = $this->movements->countByDescription($user, [$movement->getDescription()]);

        return $this->json([
            'movement' => $this->item($movement, $sameCount[$movement->getDescription()] - 1),
            'updated' => $updated,
        ]);
    }

    /**
     * @param array<string, mixed> $context
     */
    private function notFound(string $message, array $context): \Throwable
    {
        $this->logger->warning($message, $context);

        return $this->createNotFoundException();
    }

    /**
     * @return array<string, mixed>
     */
    private function item(Movement $movement, int $sameDescriptionCount): array
    {
        return [
            'id' => $movement->getId(),
            'bookingDate' => $movement->getBookingDate()->format('Y-m-d'),
            'valueDate' => $movement->getValueDate()->format('Y-m-d'),
            'description' => $movement->getDescription(),
            'amount' => $movement->getAmount(),
            'balance' => $movement->getBalance(),
            'currency' => $movement->getCurrency(),
            'category' => $this->category($movement->getCategory()),
            'sameDescriptionCount' => $sameDescriptionCount,
        ];
    }

    /**
     * @return array{id: ?int, name: string, color: string, icon: string}|null
     */
    private function category(?Category $category): ?array
    {
        return null === $category ? null : [
            'id' => $category->getId(),
            'name' => $category->getName(),
            'color' => $category->getColor()->value,
            'icon' => $category->getIcon()->value,
        ];
    }
}
