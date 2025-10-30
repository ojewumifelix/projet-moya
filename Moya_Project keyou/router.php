<?php
// Router simple pour le serveur PHP intégré

// Récupérer l'URI demandée
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$filepath = __DIR__ . $uri;

// Rediriger la racine vers /A/index.html
if ($uri === '/') {
    header('Location: /A/index.html');
    exit;
}

// Si le fichier existe, laisser PHP le servir
if (is_file($filepath)) {
    return false;
}

// Si c'est un dossier, chercher index.html
if (is_dir($filepath)) {
    $indexPath = rtrim($filepath, '/') . '/index.html';
    if (is_file($indexPath)) {
        return false;
    }
}

// Sinon, retourner false pour laisser PHP gérer
return false;
?>
