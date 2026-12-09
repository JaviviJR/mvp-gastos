<?php

namespace App\Tests\Category;

use App\Category\CategorySuggester;
use App\Category\SuggestionFailedException;
use App\Entity\Category;
use App\Entity\CategoryColor;
use App\Entity\CategoryIcon;
use App\Entity\User;
use App\Tests\Support\FakeAiPlatform;
use Symfony\AI\Platform\Exception\RuntimeException as PlatformRuntimeException;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpClient\Exception\TransportException;

final class CategorySuggesterTest extends KernelTestCase
{
    private CategorySuggester $suggester;
    private User $user;

    protected function setUp(): void
    {
        FakeAiPlatform::reset();
        $this->suggester = static::getContainer()->get(CategorySuggester::class);
        $this->user = new User('ana');
    }

    public function testSendsDescriptionsAndCategoryNamesWithStructuredOutputOptions(): void
    {
        $this->suggester->suggest(['MERCADONA VALENCIA', 'NETFLIX.COM'], [$this->category('Supermercado'), $this->category('Ocio')]);

        $request = FakeAiPlatform::lastRequest();
        $text = FakeAiPlatform::lastRequestText();
        self::assertSame('qwen3.5:4b', $request['model']);
        self::assertStringContainsString('1. MERCADONA VALENCIA', $text);
        self::assertStringContainsString('2. NETFLIX.COM', $text);
        self::assertStringContainsString('- Supermercado', $text);
        self::assertStringContainsString('- Ocio', $text);
        self::assertFalse($request['options']['think']);
        self::assertSame(0, $request['options']['temperature']);
        self::assertSame('json_schema', $request['options']['response_format']['type']);
        self::assertContains('paw-print', $request['options']['response_format']['json_schema']['schema']['properties']['suggestions']['items']['properties']['icon']['enum']);
    }

    public function testSendsRepeatedDescriptionsOnlyOnce(): void
    {
        $suggestions = $this->suggester->suggest(['BAR PEPE', 'BAR PEPE', 'GASOLINERA'], []);

        self::assertSame(1, FakeAiPlatform::requestCount());
        self::assertSame(1, substr_count(FakeAiPlatform::lastRequestText(), 'BAR PEPE'));
        self::assertStringContainsString('2. GASOLINERA', FakeAiPlatform::lastRequestText());
        self::assertSame(['BAR PEPE', 'GASOLINERA'], array_keys($suggestions));
    }

    public function testMapsExistingNewAndNoSuggestion(): void
    {
        $supermarket = $this->category('Supermercado');
        FakeAiPlatform::respondWith($this->answer([
            ['id' => 1, 'category' => ' supermercado ', 'icon' => null],
            ['id' => 2, 'category' => 'Mascotas', 'icon' => 'paw-print'],
            ['id' => 3, 'category' => null, 'icon' => null],
        ]));

        $suggestions = $this->suggester->suggest(['MERCADONA', 'TIENDANIMAL', 'TRANSF 0042'], [$supermarket]);

        self::assertSame($supermarket, $suggestions['MERCADONA']?->category);
        self::assertFalse($suggestions['MERCADONA']->isNew());
        self::assertTrue($suggestions['TIENDANIMAL']?->isNew());
        self::assertSame('Mascotas', $suggestions['TIENDANIMAL']->newName);
        self::assertSame(CategoryIcon::PawPrint, $suggestions['TIENDANIMAL']->newIcon);
        self::assertNull($suggestions['TRANSF 0042']);
    }

    public function testInventedIconFallsBackAndMissingOrEmptyAnswersGiveNoSuggestion(): void
    {
        FakeAiPlatform::respondWith($this->answer([
            ['id' => 1, 'category' => 'Jardinería', 'icon' => 'flower'],
            ['id' => 2, 'category' => '  ', 'icon' => 'gift'],
            ['id' => 99, 'category' => 'Inventada', 'icon' => null],
        ]));

        $suggestions = $this->suggester->suggest(['LEROY', 'BIZUM', 'CAJERO'], []);

        self::assertSame('Jardinería', $suggestions['LEROY']?->newName);
        self::assertSame(CategoryIcon::Receipt, $suggestions['LEROY']->newIcon);
        self::assertNull($suggestions['BIZUM']);
        self::assertNull($suggestions['CAJERO']);
    }

    public function testDoesNotCallTheAiWithoutDescriptions(): void
    {
        self::assertSame([], $this->suggester->suggest([], [$this->category('Ocio')]));
        self::assertSame(0, FakeAiPlatform::requestCount());
    }

    public function testPlatformErrorThrowsSuggestionFailed(): void
    {
        FakeAiPlatform::respondWith(new PlatformRuntimeException('Ollama is down'));

        $this->expectException(SuggestionFailedException::class);
        $this->suggester->suggest(['MERCADONA'], []);
    }

    public function testNetworkErrorThrowsSuggestionFailed(): void
    {
        FakeAiPlatform::respondWith(new TransportException('Idle timeout reached'));

        $this->expectException(SuggestionFailedException::class);
        $this->suggester->suggest(['MERCADONA'], []);
    }

    public function testNonJsonResponseThrowsSuggestionFailed(): void
    {
        FakeAiPlatform::respondWith('Claro, aquí tienes las categorías');

        $this->expectException(SuggestionFailedException::class);
        $this->suggester->suggest(['MERCADONA'], []);
    }

    public function testResponseNotMatchingTheSchemaThrowsSuggestionFailed(): void
    {
        FakeAiPlatform::respondWith('{"suggestions":[{"id":"1","category":"Ocio"}]}');

        $this->expectException(SuggestionFailedException::class);
        $this->suggester->suggest(['MERCADONA'], []);
    }

    private function category(string $name): Category
    {
        return new Category($this->user, $name, CategoryColor::Verde, CategoryIcon::ShoppingCart);
    }

    /**
     * @param list<array{id: int, category: ?string, icon: ?string}> $suggestions
     */
    private function answer(array $suggestions): string
    {
        return json_encode(['suggestions' => $suggestions], \JSON_THROW_ON_ERROR);
    }
}
