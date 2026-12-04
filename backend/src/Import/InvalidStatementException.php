<?php

declare(strict_types=1);

namespace App\Import;

/**
 * El fichero no es un extracto del banco que sepamos leer. El mensaje es para el usuario.
 */
final class InvalidStatementException extends \RuntimeException
{
}
