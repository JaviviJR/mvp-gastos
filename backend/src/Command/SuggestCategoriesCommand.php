<?php

namespace App\Command;

use App\Category\CategorySuggester;
use App\Category\CategorySuggestion;
use App\Category\SuggestionFailedException;
use App\Entity\User;
use App\Repository\CategoryRepository;
use App\Repository\MovementRepository;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\Console\Attribute\Argument;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Attribute\Option;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;

/**
 * Prueba el modelo real con movimientos sin categoría de un usuario. Solo lee: no guarda nada.
 */
#[AsCommand(name: 'app:suggest-categories', description: 'Pide a la IA categorías para movimientos sin categoría (no guarda nada)')]
final readonly class SuggestCategoriesCommand
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private MovementRepository $movements,
        private CategoryRepository $categories,
        private CategorySuggester $suggester,
        private LoggerInterface $logger,
    ) {
    }

    public function __invoke(
        #[Argument('Nombre de usuario')]
        string $username,
        SymfonyStyle $io,
        #[Option('Máximo de descripciones distintas a enviar')]
        int $limit = CategorySuggester::MAX_DESCRIPTIONS,
    ): int {
        if ($limit < 1) {
            $io->error('El límite debe ser 1 o más.');

            return Command::INVALID;
        }

        $user = $this->entityManager->getRepository(User::class)->findOneBy(['username' => $username]);
        if (null === $user) {
            $this->logger->warning('User not found', ['username' => $username]);
            $io->error(\sprintf('El usuario "%s" no existe.', $username));

            return Command::FAILURE;
        }

        $descriptions = $this->movements->findUncategorizedDescriptions($user, $limit);
        if ([] === $descriptions) {
            $io->success('No hay movimientos sin categoría.');

            return Command::SUCCESS;
        }

        $start = microtime(true);
        try {
            $suggestions = $this->suggester->suggest($descriptions, $this->categories->findBy(['user' => $user], ['name' => 'ASC']));
        } catch (SuggestionFailedException $e) {
            $io->error(\sprintf('La IA no ha podido sugerir categorías: %s', $e->getPrevious()?->getMessage() ?? $e->getMessage()));

            return Command::FAILURE;
        }
        $seconds = microtime(true) - $start;

        $io->table(['Descripción', 'Propuesta'], array_map(
            static fn (string $description): array => [$description, self::describe($suggestions[$description] ?? null)],
            $descriptions,
        ));
        $io->writeln(\sprintf('%d descripciones en %.1f s.', \count($descriptions), $seconds));

        return Command::SUCCESS;
    }

    private static function describe(?CategorySuggestion $suggestion): string
    {
        return match (true) {
            null === $suggestion => '—',
            $suggestion->isNew() => \sprintf('Nueva: %s (%s)', $suggestion->newName, $suggestion->newIcon?->value),
            default => (string) $suggestion->category?->getName(),
        };
    }
}
