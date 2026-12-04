<?php

declare(strict_types=1);

namespace App\Command;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\Console\Attribute\Argument;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

#[AsCommand(name: 'app:user:create', description: 'Crea un usuario pidiendo su contraseña de forma oculta')]
final readonly class CreateUserCommand
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private UserPasswordHasherInterface $passwordHasher,
        private LoggerInterface $logger,
    ) {
    }

    public function __invoke(#[Argument('Nombre de usuario')] string $username, SymfonyStyle $io): int
    {
        if (null !== $this->entityManager->getRepository(User::class)->findOneBy(['username' => $username])) {
            $this->logger->warning('User already exists', ['username' => $username]);
            $io->error(sprintf('El usuario "%s" ya existe.', $username));

            return Command::FAILURE;
        }

        // Sin terminal interactivo (-n) askHidden devuelve null sin preguntar.
        $plainPassword = $io->askHidden('Contraseña');
        if (null === $plainPassword || '' === trim($plainPassword)) {
            $this->logger->warning('Empty password rejected', ['username' => $username]);
            $io->error('La contraseña no puede estar vacía.');

            return Command::FAILURE;
        }

        $user = new User($username);
        $user->setPassword($this->passwordHasher->hashPassword($user, $plainPassword));

        $this->entityManager->persist($user);
        $this->entityManager->flush();

        $this->logger->info('User created', ['userId' => $user->getId(), 'username' => $username]);

        $io->success(sprintf('Usuario "%s" creado.', $username));

        return Command::SUCCESS;
    }
}
