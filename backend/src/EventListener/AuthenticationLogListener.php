<?php

declare(strict_types=1);

namespace App\EventListener;

use App\Entity\User;
use Psr\Log\LoggerInterface;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\Security\Http\Authenticator\Passport\Badge\UserBadge;
use Symfony\Component\Security\Http\Event\LoginFailureEvent;
use Symfony\Component\Security\Http\Event\LoginSuccessEvent;
use Symfony\Component\Security\Http\Event\LogoutEvent;

/**
 * Registra los inicios y cierres de sesión. Nunca la contraseña ni la cookie.
 *
 * @see https://symfony.com/doc/current/security.html#security-events
 */
final readonly class AuthenticationLogListener
{
    public function __construct(private LoggerInterface $logger)
    {
    }

    #[AsEventListener]
    public function onLoginSuccess(LoginSuccessEvent $event): void
    {
        $this->logger->info('Login succeeded', ['userId' => $this->userId($event->getUser())]);
    }

    #[AsEventListener]
    public function onLoginFailure(LoginFailureEvent $event): void
    {
        $badge = $event->getPassport()?->getBadge(UserBadge::class);
        $username = $badge instanceof UserBadge ? $badge->getUserIdentifier() : null;

        $this->logger->warning('Login failed', ['username' => $username]);
    }

    #[AsEventListener]
    public function onLogout(LogoutEvent $event): void
    {
        $user = $event->getToken()?->getUser();
        if (null !== $user) {
            $this->logger->info('Logout', ['userId' => $this->userId($user)]);
        }
    }

    private function userId(object $user): ?int
    {
        return $user instanceof User ? $user->getId() : null;
    }
}
