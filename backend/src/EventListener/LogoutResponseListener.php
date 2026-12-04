<?php

declare(strict_types=1);

namespace App\EventListener;

use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Http\Event\LogoutEvent;

/**
 * La API responde 204 al cerrar sesión en lugar de la redirección por defecto.
 *
 * @see https://symfony.com/doc/current/security.html#customizing-logout
 */
final class LogoutResponseListener
{
    #[AsEventListener]
    public function onLogout(LogoutEvent $event): void
    {
        $event->setResponse(new Response(status: Response::HTTP_NO_CONTENT));
    }
}
