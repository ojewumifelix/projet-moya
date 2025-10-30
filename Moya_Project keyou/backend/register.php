<?php
// backend/register.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
require_method(['POST']);

$body = read_json();
$nom = trim((string)($body['nom'] ?? ''));
$email = trim((string)($body['email'] ?? ''));
$mot_de_passe = (string)($body['mot_de_passe'] ?? '');
 $requested_role = (string)($body['role'] ?? 'citoyen');
 $admin_key = (string)($body['admin_key'] ?? '');

if ($nom === '' || $email === '' || $mot_de_passe === '') {
    json_response(['error' => 'INVALID_INPUT', 'message' => 'Missing required fields'], 400);
    exit;
}

if (!is_valid_email($email)) {
    json_response(['error' => 'INVALID_EMAIL'], 400);
    exit;
}

if (strlen($mot_de_passe) < 6) {
    json_response(['error' => 'WEAK_PASSWORD', 'message' => 'Password must be at least 6 characters'], 400);
    exit;
}

$role = 'citoyen';
if ($requested_role === 'ramasseur') {
    $expected = getenv('ADMIN_REG_KEY') ?: 'ADMIN123';
    if ($admin_key === '' || $admin_key !== $expected) {
        json_response(['error' => 'FORBIDDEN', 'message' => 'Admin key invalid'], 403);
        exit;
    }
    $role = 'ramasseur';
}

try {
    $stmt = $pdo->prepare('INSERT INTO utilisateurs (nom, email, role, mot_de_passe) VALUES (?, ?, ?, ?)');
    $stmt->execute([$nom, $email, $role, password_hash($mot_de_passe, PASSWORD_DEFAULT)]);
} catch (Throwable $e) {
    // Check if it's a duplicate email error
    if (strpos($e->getMessage(), 'UNIQUE') !== false || strpos($e->getMessage(), 'constraint') !== false) {
        json_response(['error' => 'CONFLICT', 'message' => 'Cet email est déjà utilisé'], 409);
    } else {
        json_response(['error' => 'DB_ERROR', 'message' => 'Erreur lors de la création du compte: ' . $e->getMessage()], 500);
    }
    exit;
}

$get = $pdo->prepare('SELECT id, nom, email, role FROM utilisateurs WHERE email = ?');
$get->execute([$email]);
$user = $get->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    json_response(['error' => 'SERVER_ERROR', 'message' => 'Failed to retrieve user'], 500);
    exit;
}

start_session_if_needed();
$_SESSION['user'] = $user;

json_response($user, 201);
exit;
