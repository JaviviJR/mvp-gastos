<?php

declare(strict_types=1);

namespace App\Entity;

/**
 * Icono de una categoría: nombre de Lucide de la lista corta del diseño
 * (docs/design/Gastos/README.md, Iconos de categoría).
 */
enum CategoryIcon: string
{
    case ShoppingCart = 'shopping-cart';
    case Utensils = 'utensils';
    case Coffee = 'coffee';
    case Car = 'car';
    case Fuel = 'fuel';
    case Bus = 'bus';
    case Plane = 'plane';
    case House = 'house';
    case Zap = 'zap';
    case Droplet = 'droplet';
    case Wifi = 'wifi';
    case Smartphone = 'smartphone';
    case Receipt = 'receipt';
    case Repeat = 'repeat';
    case Wrench = 'wrench';
    case Shirt = 'shirt';
    case ShoppingBag = 'shopping-bag';
    case HeartPulse = 'heart-pulse';
    case Pill = 'pill';
    case Dumbbell = 'dumbbell';
    case GraduationCap = 'graduation-cap';
    case Baby = 'baby';
    case PawPrint = 'paw-print';
    case Gift = 'gift';
    case Clapperboard = 'clapperboard';
    case Gamepad2 = 'gamepad-2';
    case Briefcase = 'briefcase';
    case PiggyBank = 'piggy-bank';
    case Landmark = 'landmark';
    case Banknote = 'banknote';
}
