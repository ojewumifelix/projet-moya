<?php
// backend/db.php
// PDO connection to SQLite and schema initialization

declare(strict_types=1);

$DB_PATH = __DIR__ . DIRECTORY_SEPARATOR . 'ecocollect.sqlite';

try {
    $pdo = new PDO('sqlite:' . $DB_PATH);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec('PRAGMA foreign_keys = ON');

    // Create tables if not exist (per user spec)
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS utilisateurs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nom TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            role TEXT NOT NULL CHECK(role IN ("citoyen", "ramasseur")),
            mot_de_passe TEXT NOT NULL
        )'
    );

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS poubelles (
            id TEXT PRIMARY KEY,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            adresse TEXT,
            etat TEXT NOT NULL CHECK(etat IN ("empty", "almost_full", "full", "reported_full")),
            date_maj TEXT NOT NULL,
            date_ramassage TEXT NOT NULL
        )'
    );

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            user_email TEXT NOT NULL,
            message TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            message_type TEXT NOT NULL DEFAULT "general",
            status TEXT NOT NULL DEFAULT "pending" CHECK(status IN ("pending", "in_progress", "resolved", "dismissed")),
            created_at TEXT NOT NULL,
            updated_at TEXT
        )'
    );

    // Indexes
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_utilisateurs_email ON utilisateurs(email)');
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_poubelles_etat ON poubelles(etat)');
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_poubelles_adresse ON poubelles(adresse)');

    // Seed default utilisateurs if table empty
    $stmt = $pdo->query('SELECT COUNT(*) FROM utilisateurs');
    $count = (int)$stmt->fetchColumn();
    if ($count === 0) {
        $insert = $pdo->prepare('INSERT INTO utilisateurs (nom, email, role, mot_de_passe) VALUES (?, ?, ?, ?)');
        $insert->execute(['Admin Ramasseur', 'admin@ecocollect.com', 'ramasseur', password_hash('password', PASSWORD_DEFAULT)]);
        $insert->execute(['Citoyen Test', 'citizen@ecocollect.com', 'citoyen', password_hash('password', PASSWORD_DEFAULT)]);
    }

    // Seed default bins if empty
    $stmt = $pdo->query('SELECT COUNT(*) FROM poubelles');
    $count = (int)$stmt->fetchColumn();
    if ($count === 0) {
        $now = time();
        $bins = [
            ['bin-001', 5.3600, -4.0083, 'Plateau, Abidjan', 'empty', $now - 24*3600, $now + 6*24*3600],
            ['bin-002', 5.3650, -4.0100, 'Marcory, Abidjan', 'almost_full', $now, $now + 2*24*3600],
            ['bin-003', 5.3550, -4.0050, 'Cocody, Abidjan', 'full', $now - 2*24*3600, $now + 1*24*3600],
            ['bin-004', 5.3700, -4.0120, 'Adjamé, Abidjan', 'empty', $now - 24*3600, $now + 5*24*3600],
            ['bin-005', 5.3500, -4.0150, 'Yopougon, Abidjan', 'almost_full', $now, $now + 3*24*3600],
            ['bin-006', 5.3750, -4.0000, 'Koumassi, Abidjan', 'reported_full', $now - 3*24*3600, $now],
            ['bin-007', 5.3650, -4.0050, 'Riviera, Abidjan', 'empty', $now - 2*24*3600, $now + 7*24*3600],
            ['bin-008', 5.3600, -4.0030, 'Angré, Abidjan', 'full', $now - 24*3600, $now + 1*24*3600],
        ];
        $ins = $pdo->prepare('INSERT INTO poubelles (id, latitude, longitude, adresse, etat, date_maj, date_ramassage) VALUES (?, ?, ?, ?, ?, ?, ?)');
        foreach ($bins as $b) {
            [$id, $lat, $lng, $addr, $etat, $lu, $nc] = $b;
            $ins->execute([$id, $lat, $lng, $addr, $etat, gmdate('c', $lu), gmdate('c', $nc)]);
        }
    }
} catch (Throwable $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'DB_ERROR', 'message' => $e->getMessage()]);
    exit;
}
