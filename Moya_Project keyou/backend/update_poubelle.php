<?php
// backend/update_poubelle.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
// Only ramasseur can update bins
require_auth('ramasseur');

if ($_SERVER['REQUEST_METHOD'] !== 'POST' && $_SERVER['REQUEST_METHOD'] !== 'PATCH') {
    json_response(['error' => 'METHOD_NOT_ALLOWED'], 405);
    exit;
}

$body = read_json();
$id = (string)($body['id'] ?? '');
$status = $body['status'] ?? null; // may be null
$lat = isset($body['lat']) ? (float)$body['lat'] : null;
$lng = isset($body['lng']) ? (float)$body['lng'] : null;

if ($id === '') {
    json_response(['error' => 'INVALID_INPUT', 'message' => 'Missing id'], 400);
    exit;
}

// Validate status if provided
$allowed = ['empty', 'almost_full', 'full', 'reported_full'];
if ($status !== null && !in_array($status, $allowed, true)) {
    json_response(['error' => 'INVALID_INPUT', 'message' => 'Invalid status'], 400);
    exit;
}

// Build dynamic update
$fields = [];
$params = [];
if ($status !== null) { $fields[] = 'etat = ?'; $params[] = $status; }
if ($lat !== null) { $fields[] = 'latitude = ?'; $params[] = $lat; }
if ($lng !== null) { $fields[] = 'longitude = ?'; $params[] = $lng; }

if (empty($fields)) {
    json_response(['error' => 'INVALID_INPUT', 'message' => 'No updates provided'], 400);
    exit;
}

// Always update last_updated
$fields[] = 'date_maj = ?';
$params[] = gmdate('c');
$params[] = $id;

$sql = 'UPDATE poubelles SET ' . implode(', ', $fields) . ' WHERE id = ?';
$upd = $pdo->prepare($sql);
$upd->execute($params);

if ($upd->rowCount() === 0) {
    // Check if the bin exists
    $check = $pdo->prepare('SELECT COUNT(*) FROM poubelles WHERE id = ?');
    $check->execute([$id]);
    if ((int)$check->fetchColumn() === 0) {
        json_response(['error' => 'NOT_FOUND'], 404);
        exit;
    }
    // No-op update
}

$stmt = $pdo->prepare('SELECT id, latitude AS lat, longitude AS lng, etat AS status, date_maj AS lastUpdated, date_ramassage AS nextCollection, adresse FROM poubelles WHERE id = ?');
$stmt->execute([$id]);
$bin = $stmt->fetch(PDO::FETCH_ASSOC);
json_response($bin);
