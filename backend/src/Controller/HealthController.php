<?php

declare(strict_types=1);

namespace App\Controller;

use App\Service\DatabaseHealthChecker;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

final class HealthController
{
    #[Route('/api/health', name: 'api_health', methods: ['GET'])]
    public function __invoke(DatabaseHealthChecker $databaseHealthChecker): JsonResponse
    {
        return new JsonResponse([
            'status' => 'ok',
            'db' => $databaseHealthChecker->isAvailable(),
        ]);
    }
}
