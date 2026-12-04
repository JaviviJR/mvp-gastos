<?php

declare(strict_types=1);

namespace App\Tests\Command;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class CreateUserCommandTest extends KernelTestCase
{
    public function testCreatesUserWithHashedPassword(): void
    {
        $result = static::runCommand('app:user:create', ['username' => 'ana'], ['s3creta']);

        $this->assertCommandIsSuccessful($result);
        $user = $this->findUser('ana');
        self::assertNotNull($user);
        self::assertNotSame('s3creta', $user->getPassword());
        self::assertTrue(static::getContainer()->get(UserPasswordHasherInterface::class)->isPasswordValid($user, 's3creta'));
    }

    public function testFailsWhenUsernameAlreadyExists(): void
    {
        static::runCommand('app:user:create', ['username' => 'ana'], ['s3creta']);

        $result = static::runCommand('app:user:create', ['username' => 'ana'], ['otra']);

        $this->assertCommandFailed($result);
        self::assertStringContainsString('ya existe', $result->getDisplay());
    }

    public function testFailsWithoutPasswordWhenNotInteractive(): void
    {
        $result = static::runCommand('app:user:create', ['username' => 'ana'], interactive: false);

        $this->assertCommandFailed($result);
        self::assertNull($this->findUser('ana'));
    }

    private function findUser(string $username): ?User
    {
        return static::getContainer()->get(EntityManagerInterface::class)
            ->getRepository(User::class)
            ->findOneBy(['username' => $username]);
    }
}
