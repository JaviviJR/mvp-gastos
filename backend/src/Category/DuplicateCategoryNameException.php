<?php

declare(strict_types=1);

namespace App\Category;

final class DuplicateCategoryNameException extends \RuntimeException
{
    public function __construct()
    {
        parent::__construct('Ya tienes una categoría con ese nombre.');
    }
}
