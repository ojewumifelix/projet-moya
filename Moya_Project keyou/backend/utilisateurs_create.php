<?php
// backend/utilisateurs_create.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
require_auth('ramasseur');
require_method(['POST']);

$body = read_json();
$nom = trim((string)($body['nom'] ?? ''));
$email = trim((string)($body['email'] ?? ''));
$role = (string)($body['role'] ?? '');
$mot_de_passe = (string)($body['mot_de_passe'] ?? '');

if ($nom === '' || $email === '' || $mot_de_passe === '' || !in_array($role, ['citoyen','ramasseur'], true)) {
    json_response(['error' => 'INVALID_INPUT'], 400);
    exit;
}

try {
    $stmt = $pdo->prepare('INSERT INTO utilisateurs (nom, email, role, mot_de_passe) VALUES (?, ?, ?, ?)');
    $stmt->execute([$nom, $email, $role, password_hash($mot_de_passe, PASSWORD_DEFAULT)]);
} catch (Throwable $e) {
    json_response(['error' => 'CONFLICT', 'message' => 'Email already exists'], 409);
    exit;
}

$get = $pdo->prepare('SELECT id, nom, email, role FROM utilisateurs WHERE email = ?');
$get->execute([$email]);
$user = $get->fetch(PDO::FETCH_ASSOC);
json_response($user, 201);
