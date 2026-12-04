<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261204123524 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Color e icono de las categorías';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE category ADD color VARCHAR(20) NOT NULL');
        $this->addSql('ALTER TABLE category ADD icon VARCHAR(30) NOT NULL');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE category DROP color');
        $this->addSql('ALTER TABLE category DROP icon');
    }
}
