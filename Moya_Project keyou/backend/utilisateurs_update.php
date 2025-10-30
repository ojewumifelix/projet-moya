<?php
// backend/utilisateurs_update.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
require_auth('ramasseur');
require_method(['POST','PATCH']);

$body = read_json();
$id = (int)($body['id'] ?? 0);
$nom = array_key_exists('nom', $body) ? trim((string)$body['nom']) : null;
$email = array_key_exists('email', $body) ? trim((string)$body['email']) : null;
$role = array_key_exists('role', $body) ? (string)$body['role'] : null;
$mot_de_passe = array_key_exists('mot_de_passe', $body) ? (string)$body['mot_de_passe'] : null;

if ($id <= 0) { json_response(['error' => 'INVALID_INPUT'], 400); exit; }

$fields = [];
$params = [];
if ($nom !== null && $nom !== '') { $fields[] = 'nom = ?'; $params[] = $nom; }
if ($email !== null && $email !== '') { $fields[] = 'email = ?'; $params[] = $email; }
if ($role !== null) {
    if (!in_array($role, ['citoyen','ramasseur'], true)) { json_response(['error'=>'INVALID_INPUT','message'=>'invalid role'],400); exit; }
    $fields[] = 'role = ?'; $params[] = $role;
}
if ($mot_de_passe !== null && $mot_de_passe !== '') { $fields[] = 'mot_de_passe = ?'; $params[] = password_hash($mot_de_passe, PASSWORD_DEFAULT); }

if (empty($fields)) { json_response(['error'=>'INVALID_INPUT','message'=>'no updates'],400); exit; }
$params[] = $id;

$sql = 'UPDATE utilisateurs SET '.implode(', ', $fields).' WHERE id = ?';
try {
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
} catch (Throwable $e) {
    json_response(['error'=>'CONFLICT','message'=>'email may already exist'],409); exit;
}

$get = $pdo->prepare('SELECT id, nom, email, role FROM utilisateurs WHERE id = ?');
$get->execute([$id]);
$user = $get->fetch(PDO::FETCH_ASSOC);
if (!$user) { json_response(['error'=>'NOT_FOUND'],404); exit; }
json_response($user);
