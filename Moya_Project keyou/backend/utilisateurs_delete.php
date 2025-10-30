<?php
// backend/utilisateurs_delete.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
require_auth('ramasseur');
require_method(['DELETE']);

$id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($id <= 0) { json_response(['error' => 'INVALID_INPUT'], 400); exit; }

$stmt = $pdo->prepare('DELETE FROM utilisateurs WHERE id = ?');
$stmt->execute([$id]);

if ($stmt->rowCount() === 0) { json_response(['error' => 'NOT_FOUND'], 404); exit; }
json_response(['success' => true]);
