<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\User;
use App\Summary\SummaryCalculator;
use App\Summary\SummaryPeriod;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapQueryString;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

final class SummaryController extends AbstractController
{
    /**
     * Totales de ingresos y gastos del usuario por mes y por categoría. Un rango no válido responde 422.
     * Contrato: docs/api/summary.md.
     *
     * @see https://symfony.com/doc/8.1/controller.html#mapping-the-whole-query-string
     */
    #[Route('/api/summary', name: 'api_summary', methods: ['GET'])]
    public function summary(
        #[CurrentUser] User $user,
        SummaryCalculator $calculator,
        #[MapQueryString(validationFailedStatusCode: Response::HTTP_UNPROCESSABLE_ENTITY)] SummaryPeriod $period = new SummaryPeriod(),
    ): JsonResponse {
        return $this->json($calculator->calculate($user, $period));
    }
}
