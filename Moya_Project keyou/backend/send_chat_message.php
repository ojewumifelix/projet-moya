<?php
// backend/send_chat_message.php - Envoyer un message de chat

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
require_method(['POST']);

$body = read_json();
$message = trim((string)($body['message'] ?? ''));
$recipient_role = trim((string)($body['recipient_role'] ?? 'admin')); // 'admin' ou 'citizen'

if ($message === '') {
    json_response(['error' => 'INVALID_INPUT', 'message' => 'Le message ne peut pas être vide'], 400);
    exit;
}

// Vérifier que l'utilisateur est connecté
$user = require_auth();

try {
    // Créer la table si elle n'existe pas
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS chat_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_id INTEGER NOT NULL,
            sender_email TEXT NOT NULL,
            sender_role TEXT NOT NULL,
            message TEXT NOT NULL,
            recipient_role TEXT NOT NULL,
            is_read INTEGER DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (sender_id) REFERENCES utilisateurs(id)
        )'
    );
    
    $stmt = $pdo->prepare(
        'INSERT INTO chat_messages (sender_id, sender_email, sender_role, message, recipient_role, created_at) 
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    
    $stmt->execute([
        $user['id'],
        $user['email'],
        $user['role'],
        $message,
        $recipient_role,
        date('c')
    ]);
    
    $messageId = $pdo->lastInsertId();
    
    json_response([
        'success' => true, 
        'message' => 'Message envoyé avec succès',
        'id' => $messageId
    ], 201);
} catch (Throwable $e) {
    json_response([
        'error' => 'DB_ERROR', 
        'message' => 'Erreur lors de l\'envoi du message: ' . $e->getMessage()
    ], 500);
    exit;
}
?>
