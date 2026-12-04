<?php

namespace App\Entity;

/**
 * Origen de la categoría de un movimiento.
 */
enum CategorySource: string
{
    case Manual = 'manual';
    case Ai = 'ai';
    case AutoImport = 'auto_import';
}
