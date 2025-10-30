<?php
// backend/get_messages.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/data_storage.php';

cors();
require_method(['GET']);

// Vérifier que l'utilisateur est connecté et est admin
$user = require_auth(['ramasseur', 'admin']);

try {
    $storage = initializeDataStorage();
    $messages = $storage->select('messages');
    
    // Trier par date de création (plus récent en premier)
    usort($messages, function($a, $b) {
        return strtotime($b['created_at']) - strtotime($a['created_at']);
    });
    
    json_response($messages);
} catch (Throwable $e) {
    json_response(['error' => 'STORAGE_ERROR', 'message' => 'Erreur lors de la récupération des messages: ' . $e->getMessage()], 500);
    exit;
}
