<?php
// backend/get_chat_messages.php - Récupérer les messages de chat

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
require_method(['GET']);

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
    
    // Récupérer les messages pertinents pour l'utilisateur
    // Si admin/ramasseur : tous les messages
    // Si citoyen : seulement ses propres messages et les réponses des admins
    
    if ($user['role'] === 'ramasseur' || $user['role'] === 'admin') {
        // Admin voit tous les messages
        $stmt = $pdo->query(
            'SELECT * FROM chat_messages 
             ORDER BY created_at DESC 
             LIMIT 100'
        );
    } else {
        // Citoyen voit ses messages et les réponses des admins
        $stmt = $pdo->prepare(
            'SELECT * FROM chat_messages 
             WHERE sender_id = ? OR (recipient_role = ? AND sender_role IN ("ramasseur", "admin"))
             ORDER BY created_at DESC 
             LIMIT 100'
        );
        $stmt->execute([$user['id'], 'citizen']);
    }
    
    $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Marquer les messages reçus comme lus
    if ($user['role'] === 'ramasseur' || $user['role'] === 'admin') {
        $pdo->exec(
            'UPDATE chat_messages 
             SET is_read = 1 
             WHERE recipient_role = "admin" AND is_read = 0'
        );
    } else {
        $stmt = $pdo->prepare(
            'UPDATE chat_messages 
             SET is_read = 1 
             WHERE sender_id != ? AND recipient_role = "citizen" AND is_read = 0'
        );
        $stmt->execute([$user['id']]);
    }
    
    json_response($messages);
} catch (Throwable $e) {
    json_response([
        'error' => 'DB_ERROR', 
        'message' => 'Erreur lors de la récupération des messages: ' . $e->getMessage()
    ], 500);
    exit;
}
?>
