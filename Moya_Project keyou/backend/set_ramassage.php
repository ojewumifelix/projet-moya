<?php
// backend/set_ramassage.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
// Only ramasseur should plan collections
require_auth('ramasseur');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'METHOD_NOT_ALLOWED'], 405);
    exit;
}

$body = read_json();
$id = (string)($body['id'] ?? '');
$nextCollection = (string)($body['nextCollection'] ?? '');

if ($id === '' || $nextCollection === '') {
    json_response(['error' => 'INVALID_INPUT'], 400);
    exit;
}

$nowIso = gmdate('c');
$upd = $pdo->prepare('UPDATE poubelles SET date_ramassage = ?, date_maj = ? WHERE id = ?');
$upd->execute([$nextCollection, $nowIso, $id]);

if ($upd->rowCount() === 0) {
    json_response(['error' => 'NOT_FOUND'], 404);
    exit;
}

$stmt = $pdo->prepare('SELECT id, latitude AS lat, longitude AS lng, etat AS status, date_maj AS lastUpdated, date_ramassage AS nextCollection, adresse FROM poubelles WHERE id = ?');
$stmt->execute([$id]);
$bin = $stmt->fetch(PDO::FETCH_ASSOC);
json_response($bin);
