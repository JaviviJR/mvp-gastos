<?php

namespace App\Category;

use App\Entity\Category;
use App\Entity\CategoryIcon;
use Psr\Log\LoggerInterface;
use Symfony\AI\Platform\Exception\ExceptionInterface as PlatformException;
use Symfony\AI\Platform\Message\Message;
use Symfony\AI\Platform\Message\MessageBag;
use Symfony\AI\Platform\PlatformInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Contracts\HttpClient\Exception\ExceptionInterface as HttpClientException;

/**
 * Pide a la IA (Ollama) una categoría para cada descripción, en una sola llamada.
 *
 * Privacidad: solo se envían las descripciones, los nombres de las categorías del
 * usuario y la lista de iconos. Nunca importes, saldos, fechas, IBAN ni datos del usuario.
 *
 * @see https://symfony.com/doc/current/ai/components/platform.html
 * @see https://docs.ollama.com/api/chat
 */
final class CategorySuggester
{
    /** Tope de descripciones por petición (lo aplican quien llama: API y comando). */
    public const int MAX_DESCRIPTIONS = 10;

    private const CategoryIcon DEFAULT_ICON = CategoryIcon::Receipt;
    private const int MAX_NAME_LENGTH = 100;

    public function __construct(
        private readonly PlatformInterface $platform,
        #[Autowire(env: 'OLLAMA_MODEL')]
        private readonly string $model,
        private readonly LoggerInterface $logger,
    ) {
    }

    /**
     * @param list<string>   $descriptions se envían sin repetir
     * @param list<Category> $categories   categorías del usuario
     *
     * @return array<string, ?CategorySuggestion> descripción → propuesta (null si no hay una clara)
     *
     * @throws SuggestionFailedException
     */
    public function suggest(array $descriptions, array $categories): array
    {
        $unique = array_values(array_unique($descriptions));
        if ([] === $unique) {
            return [];
        }

        $answers = $this->ask($unique, $categories);

        $byName = [];
        foreach ($categories as $category) {
            $byName[$this->normalize($category->getName())] = $category;
        }

        $suggestions = [];
        foreach ($unique as $index => $description) {
            $answer = $answers[$index + 1] ?? null;
            $suggestions[$description] = null === $answer ? null : $this->toSuggestion($answer, $byName);
        }

        $this->logCounters($suggestions);

        return $suggestions;
    }

    /**
     * @param list<string>   $descriptions
     * @param list<Category> $categories
     *
     * @return array<int, array{category: ?string, icon: ?string}> id (1..n) → respuesta
     */
    private function ask(array $descriptions, array $categories): array
    {
        $messages = new MessageBag(
            Message::forSystem($this->systemPrompt()),
            Message::ofUser($this->userPrompt($descriptions, $categories)),
        );

        $this->logger->debug('Asking AI for category suggestions', ['descriptions' => \count($descriptions), 'categories' => \count($categories)]);

        try {
            // response_format como array json_schema: documentado en "Array Structures as
            // Output" (Platform). Que el bridge de Ollama 0.15 lo pase al campo "format" de
            // /api/chat, y "think" al nivel superior, solo se ve en su código
            // (vendor/symfony/ai-ollama-platform/OllamaClient.php), no en la documentación.
            $result = $this->platform->invoke($this->model, $messages, [
                'response_format' => $this->responseFormat(),
                'think' => false,
                'temperature' => 0,
            ])->asObject();
        } catch (PlatformException|HttpClientException $e) {
            $this->logger->error('AI suggestion request failed', [
                'exception' => $e::class,
                'error' => $e->getMessage(),
                'descriptions' => \count($descriptions),
            ]);

            throw new SuggestionFailedException('AI suggestion request failed.', previous: $e);
        }

        return $this->parse($result, \count($descriptions));
    }

    /**
     * Comprueba que la respuesta encaja con el esquema y la indexa por id.
     *
     * @return array<int, array{category: ?string, icon: ?string}>
     */
    private function parse(object|array $result, int $sent): array
    {
        $items = \is_array($result) ? ($result['suggestions'] ?? null) : null;
        if (!\is_array($items) || !array_is_list($items)) {
            $this->failInvalid($sent);
        }

        $answers = [];
        foreach ($items as $item) {
            if (!\is_array($item)
                || !\is_int($item['id'] ?? null)
                || !\in_array(get_debug_type($item['category'] ?? null), ['string', 'null'], true)
                || !\in_array(get_debug_type($item['icon'] ?? null), ['string', 'null'], true)
            ) {
                $this->failInvalid($sent);
            }
            // Ids fuera de la lista enviada se ignoran; si se repite uno, vale el primero.
            if ($item['id'] >= 1 && $item['id'] <= $sent) {
                $answers[$item['id']] ??= ['category' => $item['category'] ?? null, 'icon' => $item['icon'] ?? null];
            }
        }

        return $answers;
    }

    private function failInvalid(int $sent): never
    {
        $this->logger->error('AI suggestion response does not match the schema', ['descriptions' => $sent]);

        throw new SuggestionFailedException('AI suggestion response does not match the schema.');
    }

    /**
     * @param array{category: ?string, icon: ?string} $answer
     * @param array<string, Category>                 $byName nombre normalizado → categoría
     */
    private function toSuggestion(array $answer, array $byName): ?CategorySuggestion
    {
        $name = trim((string) $answer['category']);
        if ('' === $name) {
            return null;
        }

        $existing = $byName[$this->normalize($name)] ?? null;
        if (null !== $existing) {
            return CategorySuggestion::existing($existing);
        }

        // Icono inventado o ausente: uno genérico; el usuario puede cambiarlo al revisar.
        $icon = CategoryIcon::tryFrom((string) $answer['icon']) ?? self::DEFAULT_ICON;

        return CategorySuggestion::new(mb_substr($name, 0, self::MAX_NAME_LENGTH), $icon);
    }

    private function normalize(string $name): string
    {
        return mb_strtolower(trim($name));
    }

    /**
     * @param array<string, ?CategorySuggestion> $suggestions
     */
    private function logCounters(array $suggestions): void
    {
        $existing = $new = $none = 0;
        foreach ($suggestions as $suggestion) {
            match (true) {
                null === $suggestion => ++$none,
                $suggestion->isNew() => ++$new,
                default => ++$existing,
            };
        }

        $this->logger->info('Category suggestions received', [
            'descriptions' => \count($suggestions),
            'existing' => $existing,
            'new' => $new,
            'none' => $none,
        ]);
    }

    private function systemPrompt(): string
    {
        $icons = implode(', ', array_map(static fn (CategoryIcon $icon): string => $icon->value, CategoryIcon::cases()));

        return <<<PROMPT
            Clasificas movimientos de una cuenta bancaria personal española en categorías.
            Para cada movimiento, identificado por su número:
            - Si encaja en una de las categorías existentes, devuelve su nombre exacto en "category" y "icon": null.
            - Si no encaja en ninguna pero está claro de qué tipo es, propón en "category" un nombre nuevo, corto y genérico en español (de 1 a 3 palabras, por ejemplo "Mascotas") y elige en "icon" el icono más adecuado de esta lista: {$icons}.
            - Si la descripción no permite saberlo, devuelve "category": null y "icon": null.
            Devuelve una entrada por movimiento con su número en "id". Responde solo con el JSON pedido.
            PROMPT;
    }

    /**
     * @param list<string>   $descriptions
     * @param list<Category> $categories
     */
    private function userPrompt(array $descriptions, array $categories): string
    {
        $categoryLines = array_map(static fn (Category $category): string => '- '.$category->getName(), $categories);
        $movementLines = array_map(static fn (int $i, string $description): string => ($i + 1).'. '.$description, array_keys($descriptions), $descriptions);

        return "Categorías existentes:\n"
            .([] === $categoryLines ? '(ninguna)' : implode("\n", $categoryLines))
            ."\n\nMovimientos:\n"
            .implode("\n", $movementLines);
    }

    /**
     * @return array<string, mixed>
     *
     * @see https://docs.ollama.com/capabilities/structured-outputs
     */
    private function responseFormat(): array
    {
        $icons = array_map(static fn (CategoryIcon $icon): string => $icon->value, CategoryIcon::cases());

        return [
            'type' => 'json_schema',
            'json_schema' => [
                'name' => 'category_suggestions',
                'strict' => true,
                'schema' => [
                    'type' => 'object',
                    'properties' => [
                        'suggestions' => [
                            'type' => 'array',
                            'items' => [
                                'type' => 'object',
                                'properties' => [
                                    'id' => ['type' => 'integer'],
                                    'category' => ['type' => ['string', 'null']],
                                    'icon' => ['type' => ['string', 'null'], 'enum' => [...$icons, null]],
                                ],
                                'required' => ['id', 'category', 'icon'],
                                'additionalProperties' => false,
                            ],
                        ],
                    ],
                    'required' => ['suggestions'],
                    'additionalProperties' => false,
                ],
            ],
        ];
    }
}
