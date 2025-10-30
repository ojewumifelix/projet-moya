<?php
// backend/login.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
start_session_if_needed();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'METHOD_NOT_ALLOWED'], 405);
    exit;
}

$body = read_json();
$email = trim((string)($body['email'] ?? ''));
$password = (string)($body['password'] ?? '');

if ($email === '' || $password === '') {
    json_response(['error' => 'INVALID_INPUT'], 400);
    exit;
}

$stmt = $pdo->prepare('SELECT id, nom, email, role, mot_de_passe FROM utilisateurs WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user || !password_verify($password, $user['mot_de_passe'])) {
    json_response(['error' => 'INVALID_CREDENTIALS'], 401);
    exit;
}

$_SESSION['user'] = ['email' => $user['email'], 'role' => $user['role'], 'nom' => $user['nom'], 'id' => $user['id']];
json_response(['email' => $user['email'], 'role' => $user['role'], 'nom' => $user['nom']]);
