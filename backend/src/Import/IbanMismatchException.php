<?php

declare(strict_types=1);

namespace App\Import;

/**
 * El extracto es de una cuenta distinta a la del usuario. El mensaje es para el usuario.
 */
final class IbanMismatchException extends \RuntimeException
{
    public function __construct(string $fileIban, string $accountIban)
    {
        parent::__construct(\sprintf(
            'El fichero es de otra cuenta (…%s). Solo puedes importar extractos de tu cuenta …%s.',
            substr($fileIban, -4),
            substr($accountIban, -4),
        ));
    }
}
