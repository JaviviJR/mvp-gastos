<?php

$finder = new PhpCsFixer\Finder()
    ->in(__DIR__)
    ->exclude('var')
    ->notPath([
        'config/bundles.php',
        'config/reference.php',
    ])
;

// Mismo esquema que el repositorio de Symfony. El orden importa: @Symfony:risky va
// después de @PHP8x5Migration:risky para que su `declare_strict_types` (remove) prevalezca.
return new PhpCsFixer\Config()
    ->setRiskyAllowed(true)
    ->setParallelConfig(PhpCsFixer\Runner\Parallel\ParallelConfigFactory::detect())
    ->setRules([
        '@PHP8x5Migration' => true,
        '@PHP8x5Migration:risky' => true,
        '@PHPUnit11x0Migration:risky' => true,
        '@Symfony' => true,
        '@Symfony:risky' => true,
        'php_unit_attributes' => true,
        'method_argument_space' => ['on_multiline' => 'ensure_fully_multiline'],
        'array_indentation' => true,
        'trailing_comma_in_multiline' => true,
    ])
    ->setFinder($finder)
;
