<?php
// backend/get_poubelles.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
// Require any authenticated user (citoyen or ramasseur)
require_auth();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_response(['error' => 'METHOD_NOT_ALLOWED'], 405);
    exit;
}

$stmt = $pdo->query('SELECT 
  id, 
  latitude AS lat, 
  longitude AS lng, 
  etat AS status, 
  date_maj AS lastUpdated, 
  date_ramassage AS nextCollection,
  adresse
FROM poubelles ORDER BY id');
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
json_response($rows);
