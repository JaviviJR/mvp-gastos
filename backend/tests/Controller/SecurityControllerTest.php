<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class SecurityControllerTest extends WebTestCase
{
    private KernelBrowser $client;

    protected function setUp(): void
    {
        $this->client = static::createClient();
    }

    public function testLoginWithValidCredentialsStartsSession(): void
    {
        $user = $this->createUser('ana', 's3creta');

        $this->postLogin('ana', 's3creta');

        self::assertResponseIsSuccessful();
        self::assertSame(['id' => $user->getId(), 'username' => 'ana'], $this->responseJson());

        $this->client->request('GET', '/api/me');
        self::assertResponseIsSuccessful();
    }

    public function testLoginWithWrongPasswordIsRejected(): void
    {
        $this->createUser('ana', 's3creta');

        $this->postLogin('ana', 'otra');

        self::assertResponseStatusCodeSame(401);

        $this->client->request('GET', '/api/me');
        self::assertResponseStatusCodeSame(401);
    }

    public function testLoginWithUnknownUserIsRejected(): void
    {
        $this->postLogin('nadie', 's3creta');

        self::assertResponseStatusCodeSame(401);
    }

    public function testMeWithoutSessionReturnsJson401(): void
    {
        $this->client->request('GET', '/api/me');

        self::assertResponseStatusCodeSame(401);
        self::assertResponseHeaderSame('Content-Type', 'application/json');
        self::assertSame(['error' => 'Authentication required.'], $this->responseJson());
    }

    public function testMeReturnsAuthenticatedUser(): void
    {
        $user = $this->createUser('ana', 's3creta');
        $this->client->loginUser($user);

        $this->client->request('GET', '/api/me');

        self::assertResponseIsSuccessful();
        self::assertSame(['id' => $user->getId(), 'username' => 'ana'], $this->responseJson());
    }

    public function testLogoutInvalidatesSession(): void
    {
        $this->createUser('ana', 's3creta');
        $this->postLogin('ana', 's3creta');

        $this->client->request('POST', '/api/logout');
        self::assertResponseStatusCodeSame(204);

        $this->client->request('GET', '/api/me');
        self::assertResponseStatusCodeSame(401);
    }

    private function createUser(string $username, string $plainPassword): User
    {
        $container = static::getContainer();
        $user = new User($username);
        $user->setPassword($container->get(UserPasswordHasherInterface::class)->hashPassword($user, $plainPassword));

        $entityManager = $container->get(EntityManagerInterface::class);
        $entityManager->persist($user);
        $entityManager->flush();

        return $user;
    }

    private function postLogin(string $username, string $password): void
    {
        $this->client->jsonRequest('POST', '/api/login', ['username' => $username, 'password' => $password]);
    }

    /**
     * @return array<mixed>
     */
    private function responseJson(): array
    {
        return json_decode((string) $this->client->getResponse()->getContent(), true, flags: JSON_THROW_ON_ERROR);
    }
}
