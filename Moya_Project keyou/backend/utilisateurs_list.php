<?php
// backend/utilisateurs_list.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
// Only ramasseur (admin) can list users
require_auth('ramasseur');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_response(['error' => 'METHOD_NOT_ALLOWED'], 405);
    exit;
}

$page = max(1, (int)($_GET['page'] ?? 1));
$pageSize = min(100, max(1, (int)($_GET['pageSize'] ?? 20)));
$offset = ($page - 1) * $pageSize;
$q = trim((string)($_GET['q'] ?? ''));

$where = '';
$params = [];
if ($q !== '') {
    $where = 'WHERE nom LIKE ? OR email LIKE ?';
    $params = ['%' . $q . '%', '%' . $q . '%'];
}

$totalStmt = $pdo->prepare('SELECT COUNT(*) FROM utilisateurs ' . $where);
$totalStmt->execute($params);
$total = (int)$totalStmt->fetchColumn();

$listStmt = $pdo->prepare('SELECT id, nom, email, role FROM utilisateurs ' . $where . ' ORDER BY id DESC LIMIT ? OFFSET ?');
foreach ($params as $i => $p) { $listStmt->bindValue($i+1, $p, PDO::PARAM_STR); }
$listStmt->bindValue(count($params)+1, $pageSize, PDO::PARAM_INT);
$listStmt->bindValue(count($params)+2, $offset, PDO::PARAM_INT);
$listStmt->execute();
$rows = $listStmt->fetchAll(PDO::FETCH_ASSOC);

json_response(['items' => $rows, 'total' => $total, 'page' => $page, 'pageSize' => $pageSize]);
