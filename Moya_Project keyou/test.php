<?php
// Test de débogage
$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
$filepath = __DIR__ . $uri;

echo "URI demandée: " . $uri . "\n";
echo "Chemin complet: " . $filepath . "\n";
echo "Fichier existe: " . (file_exists($filepath) ? "OUI" : "NON") . "\n";
echo "Est un dossier: " . (is_dir($filepath) ? "OUI" : "NON") . "\n";
echo "__DIR__: " . __DIR__ . "\n";

if (file_exists($filepath)) {
    echo "\nContenu du dossier parent:\n";
    $dir = dirname($filepath);
    if (is_dir($dir)) {
        foreach (scandir($dir) as $file) {
            echo "  - $file\n";
        }
    }
}
?>
