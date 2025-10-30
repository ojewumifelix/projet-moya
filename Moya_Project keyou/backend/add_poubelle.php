<?php
// backend/add_poubelle.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
// Only ramasseur can create bins
require_auth('ramasseur');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'METHOD_NOT_ALLOWED'], 405);
    exit;
}

$body = read_json();
$id = (string)($body['id'] ?? '');
$lat = isset($body['lat']) ? (float)$body['lat'] : null;
$lng = isset($body['lng']) ? (float)$body['lng'] : null;
$status = (string)($body['status'] ?? 'empty');
$nextCollection = (string)($body['nextCollection'] ?? '');
$adresse = isset($body['adresse']) ? (string)$body['adresse'] : null;

$allowed = ['empty', 'almost_full', 'full', 'reported_full'];
if ($id === '' || $lat === null || $lng === null || !in_array($status, $allowed, true)) {
    json_response(['error' => 'INVALID_INPUT'], 400);
    exit;
}

$nowIso = gmdate('c');
if ($nextCollection === '') {
    $nextCollection = gmdate('c', time() + 3*24*3600);
}

try {
    $ins = $pdo->prepare('INSERT INTO poubelles (id, latitude, longitude, adresse, etat, date_maj, date_ramassage) VALUES (?, ?, ?, ?, ?, ?, ?)');
    $ins->execute([$id, $lat, $lng, $adresse, $status, $nowIso, $nextCollection]);
} catch (Throwable $e) {
    json_response(['error' => 'CONFLICT', 'message' => 'ID exists'], 409);
    exit;
}

$stmt = $pdo->prepare('SELECT id, latitude AS lat, longitude AS lng, etat AS status, date_maj AS lastUpdated, date_ramassage AS nextCollection, adresse FROM poubelles WHERE id = ?');
$stmt->execute([$id]);
$bin = $stmt->fetch(PDO::FETCH_ASSOC);
json_response($bin, 201);
