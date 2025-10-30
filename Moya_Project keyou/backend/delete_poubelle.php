<?php
// backend/delete_poubelle.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
// Only ramasseur can delete bins
require_auth('ramasseur');
require_method(['DELETE']);

$id = isset($_GET['id']) ? (string)$_GET['id'] : '';
if ($id === '') { json_response(['error' => 'INVALID_INPUT'], 400); exit; }

$stmt = $pdo->prepare('DELETE FROM poubelles WHERE id = ?');
$stmt->execute([$id]);
if ($stmt->rowCount() === 0) { json_response(['error' => 'NOT_FOUND'], 404); exit; }
json_response(['success' => true]);
