<?php
// backend/get_unread_count.php - Compter les messages non lus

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
    
    // Compter les messages non lus
    if ($user['role'] === 'ramasseur' || $user['role'] === 'admin') {
        // Messages des citoyens non lus par l'admin
        $stmt = $pdo->query(
            'SELECT COUNT(*) as count FROM chat_messages 
             WHERE recipient_role = "admin" AND is_read = 0'
        );
    } else {
        // Messages des admins non lus par le citoyen
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) as count FROM chat_messages 
             WHERE sender_id != ? AND recipient_role = "citizen" AND is_read = 0'
        );
        $stmt->execute([$user['id']]);
    }
    
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    
    json_response(['count' => (int)$result['count']]);
} catch (Throwable $e) {
    json_response([
        'error' => 'DB_ERROR', 
        'message' => 'Erreur lors du comptage: ' . $e->getMessage()
    ], 500);
    exit;
}
?>
