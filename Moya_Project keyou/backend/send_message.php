<?php
// backend/send_message.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/data_storage.php';

cors();
require_method(['POST']);

$body = read_json();
$message = trim((string)($body['message'] ?? ''));
$latitude = (float)($body['latitude'] ?? 0);
$longitude = (float)($body['longitude'] ?? 0);
$message_type = trim((string)($body['type'] ?? 'general'));

if ($message === '') {
    json_response(['error' => 'INVALID_INPUT', 'message' => 'Le message ne peut pas être vide'], 400);
    exit;
}

if ($latitude === 0 || $longitude === 0) {
    json_response(['error' => 'INVALID_INPUT', 'message' => 'Coordonnées GPS requises'], 400);
    exit;
}

// Vérifier que l'utilisateur est connecté
$user = require_auth();

try {
    $storage = initializeDataStorage();
    
    $messageId = $storage->insert('messages', [
        'user_id' => $user['id'],
        'user_email' => $user['email'],
        'message' => $message,
        'latitude' => $latitude,
        'longitude' => $longitude,
        'message_type' => $message_type,
        'status' => 'pending'
    ]);
    
    json_response(['success' => true, 'message' => 'Message envoyé avec succès', 'id' => $messageId], 201);
} catch (Throwable $e) {
    json_response(['error' => 'STORAGE_ERROR', 'message' => 'Erreur lors de l\'envoi du message: ' . $e->getMessage()], 500);
    exit;
}
