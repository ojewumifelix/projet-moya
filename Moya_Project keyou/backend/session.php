<?php
// backend/session.php

declare(strict_types=1);
require __DIR__ . '/utils.php';

cors();
start_session_if_needed();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_response(['error' => 'METHOD_NOT_ALLOWED'], 405);
    exit;
}

$user = $_SESSION['user'] ?? null;
if (!$user) {
    json_response(null);
    exit;
}
json_response($user);
