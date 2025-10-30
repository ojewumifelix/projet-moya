<?php
// backend/utilisateurs_get.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
require_auth('ramasseur');

require_method(['GET']);

$id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($id <= 0) { json_response(['error' => 'INVALID_INPUT'], 400); exit; }

$stmt = $pdo->prepare('SELECT id, nom, email, role FROM utilisateurs WHERE id = ?');
$stmt->execute([$id]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$user) { json_response(['error' => 'NOT_FOUND'], 404); exit; }
json_response($user);
