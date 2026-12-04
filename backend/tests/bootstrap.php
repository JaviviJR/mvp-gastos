<?php

use Symfony\Component\Dotenv\Dotenv;

require dirname(__DIR__).'/vendor/autoload.php';

if (method_exists(Dotenv::class, 'bootEnv')) {
    (new Dotenv())->bootEnv(dirname(__DIR__).'/.env');
}

if ($_SERVER['APP_DEBUG']) {
    umask(0000);
}

// Crea la base de datos de test si no existe y aplica las migraciones pendientes
// (ver "Configuring a Database for Tests" en la doc de Symfony)
$console = escapeshellarg(dirname(__DIR__).'/bin/console');
foreach (['doctrine:database:create --if-not-exists', 'doctrine:migrations:migrate --no-interaction --allow-no-migration'] as $command) {
    passthru(sprintf('php %s %s --env=test --quiet', $console, $command), $exitCode);
    if (0 !== $exitCode) {
        exit($exitCode);
    }
}
