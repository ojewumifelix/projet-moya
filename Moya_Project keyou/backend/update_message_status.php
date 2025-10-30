<?php
// backend/update_message_status.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/data_storage.php';

cors();
require_method(['POST']);

$body = read_json();
$message_id = (int)($body['message_id'] ?? 0);
$status = trim((string)($body['status'] ?? 'pending'));

if ($message_id === 0) {
    json_response(['error' => 'INVALID_INPUT', 'message' => 'ID du message requis'], 400);
    exit;
}

if (!in_array($status, ['pending', 'in_progress', 'resolved', 'dismissed'], true)) {
    json_response(['error' => 'INVALID_INPUT', 'message' => 'Statut invalide'], 400);
    exit;
}

// Vérifier que l'utilisateur est connecté et est admin
$user = require_auth(['ramasseur', 'admin']);

try {
    $storage = initializeDataStorage();
    
    $result = $storage->update('messages', $message_id, ['status' => $status]);
    
    if (!$result) {
        json_response(['error' => 'NOT_FOUND', 'message' => 'Message non trouvé'], 404);
        exit;
    }
    
    json_response(['success' => true, 'message' => 'Statut mis à jour']);
} catch (Throwable $e) {
    json_response(['error' => 'STORAGE_ERROR', 'message' => 'Erreur lors de la mise à jour: ' . $e->getMessage()], 500);
    exit;
}
