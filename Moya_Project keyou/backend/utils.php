<?php
// backend/utils.php

declare(strict_types=1);

function start_session_if_needed(): void {
    if (session_status() !== PHP_SESSION_ACTIVE) {
        // Secure session options for dev
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }
}

function cors(): void {
    // Allow multiple origins for development
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    
    // Allow localhost and 127.0.0.1 on common development ports
    if (preg_match('/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/', $origin)) {
        header('Access-Control-Allow-Origin: ' . $origin);
    } else {
        // Fallback to default
        header('Access-Control-Allow-Origin: http://localhost:3000');
    }
    
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, POST, PATCH, OPTIONS, DELETE');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Allow-Credentials: true');

    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function json_response($data, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

function read_json(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

/**
 * @param string|array|null $role One role or list of roles required. Null means any authenticated user.
 */
function require_auth($role = null): array {
    start_session_if_needed();
    $u = $_SESSION['user'] ?? null;
    if (!$u) {
        json_response(['error' => 'UNAUTHORIZED', 'message' => 'Login required'], 401);
        exit;
    }
    if ($role) {
        $roles = is_array($role) ? $role : [$role];
        if (!in_array(($u['role'] ?? null), $roles, true)) {
            json_response(['error' => 'FORBIDDEN', 'message' => 'Insufficient role'], 403);
            exit;
        }
    }
    return $u;
}

function require_method(array $methods): void {
    if (!in_array($_SERVER['REQUEST_METHOD'], $methods, true)) {
        json_response(['error' => 'METHOD_NOT_ALLOWED'], 405);
        exit;
    }
}

// Validation helpers
function is_valid_email(string $email): bool {
    return (bool)filter_var($email, FILTER_VALIDATE_EMAIL);
}

function is_iso_datetime(string $s): bool {
    // Accepts formats like 2025-10-25T08:00:00Z
    $d = date_create($s);
    return $d !== false;
}

// Logging helper
function log_error(string $message, array $context = []): void {
    $line = $message . (empty($context) ? '' : (' | ' . json_encode($context)));
    error_log('[EcoCollect] ' . $line);
}
