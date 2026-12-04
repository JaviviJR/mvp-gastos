<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\User;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

/**
 * POST /api/logout no tiene acción: lo resuelve el firewall (ver security.yaml).
 */
final class SecurityController extends AbstractController
{
    /**
     * json_login ya ha autenticado al usuario cuando llega aquí; si no hay
     * usuario es que la petición no traía credenciales en JSON.
     *
     * @see https://symfony.com/doc/current/security.html#json-login
     */
    #[Route('/api/login', name: 'api_login', methods: ['POST'])]
    public function login(#[CurrentUser] ?User $user): JsonResponse
    {
        if (null === $user) {
            return $this->json(['error' => 'Missing credentials.'], Response::HTTP_UNAUTHORIZED);
        }

        return $this->json($this->userData($user));
    }

    #[Route('/api/me', name: 'api_me', methods: ['GET'])]
    public function me(#[CurrentUser] User $user): JsonResponse
    {
        return $this->json($this->userData($user));
    }

    /**
     * @return array{id: int|null, username: string}
     */
    private function userData(User $user): array
    {
        return ['id' => $user->getId(), 'username' => $user->getUsername()];
    }
}
