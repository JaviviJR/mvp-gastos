<?php

namespace App\Tests\Support;

use Symfony\AI\Platform\Model;
use Symfony\AI\Platform\PlatformInterface;
use Symfony\AI\Platform\Test\MockPlatformFactory;
use Symfony\Contracts\EventDispatcher\EventDispatcherInterface;

/**
 * IA simulada para el entorno test (ver when@test en config/services.yaml).
 *
 * Usa el MockPlatformFactory oficial con el event_dispatcher de la app, para que
 * response_format y asObject() se comporten como con Ollama. La respuesta y las
 * peticiones recibidas son estáticas: sobreviven a los reinicios del kernel entre
 * peticiones de los tests funcionales. Llamar a reset() en setUp().
 *
 * @see https://symfony.com/doc/current/ai/components/platform.html
 */
final class FakeAiPlatform
{
    private static string|\Throwable $response = '{"suggestions":[]}';

    /** @var list<array{model: string, input: mixed, options: array<string, mixed>}> */
    private static array $requests = [];

    public static function create(?EventDispatcherInterface $eventDispatcher = null): PlatformInterface
    {
        return MockPlatformFactory::createPlatform(
            static function (Model $model, array|string|object $input, array $options): string {
                self::$requests[] = ['model' => $model->getName(), 'input' => $input, 'options' => $options];
                if (self::$response instanceof \Throwable) {
                    throw self::$response;
                }

                return self::$response;
            },
            eventDispatcher: $eventDispatcher,
        );
    }

    public static function reset(): void
    {
        self::$response = '{"suggestions":[]}';
        self::$requests = [];
    }

    /**
     * Texto (JSON) que devolverá la IA o excepción que lanzará en la próxima petición.
     */
    public static function respondWith(string|\Throwable $response): void
    {
        self::$response = $response;
    }

    public static function requestCount(): int
    {
        return \count(self::$requests);
    }

    /**
     * @return array{model: string, input: mixed, options: array<string, mixed>}
     */
    public static function lastRequest(): array
    {
        return self::$requests[array_key_last(self::$requests)] ?? throw new \LogicException('No AI request was made.');
    }

    /**
     * Todo lo que se envió en la última petición (mensajes y opciones), como texto.
     */
    public static function lastRequestText(): string
    {
        return json_encode(self::lastRequest(), \JSON_UNESCAPED_UNICODE | \JSON_THROW_ON_ERROR);
    }
}
