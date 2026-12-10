<?php

namespace App\Category;

/**
 * La IA no ha podido dar sugerencias (red, timeout, error de la plataforma o respuesta inválida).
 */
final class SuggestionFailedException extends \RuntimeException
{
}
