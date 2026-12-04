<?php

declare(strict_types=1);

namespace App\Entity;

/**
 * Color de una categoría: uno de la paleta `cat-*` del diseño (docs/design/Gastos/README.md, Color).
 */
enum CategoryColor: string
{
    case Naranja = 'naranja';
    case Ambar = 'ambar';
    case Rojo = 'rojo';
    case Rosa = 'rosa';
    case Morado = 'morado';
    case Azul = 'azul';
    case Turquesa = 'turquesa';
    case Verde = 'verde';
    case Marron = 'marron';
}
