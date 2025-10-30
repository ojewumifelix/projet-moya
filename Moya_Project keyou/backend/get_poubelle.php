<?php
// backend/get_poubelle.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
// Require any authenticated user
require_auth();
require_method(['GET']);

$id = isset($_GET['id']) ? (string)$_GET['id'] : '';
if ($id === '') { json_response(['error' => 'INVALID_INPUT'], 400); exit; }

$stmt = $pdo->prepare('SELECT id, latitude AS lat, longitude AS lng, etat AS status, date_maj AS lastUpdated, date_ramassage AS nextCollection, adresse FROM poubelles WHERE id = ?');
$stmt->execute([$id]);
$row = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$row) { json_response(['error' => 'NOT_FOUND'], 404); exit; }
json_response($row);
