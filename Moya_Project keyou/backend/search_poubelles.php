<?php
// backend/search_poubelles.php

declare(strict_types=1);
require __DIR__ . '/utils.php';
require __DIR__ . '/db.php';

cors();
// Any authenticated user can search
require_auth();
require_method(['GET']);

$etat = isset($_GET['etat']) ? trim((string)$_GET['etat']) : '';
$q = isset($_GET['q']) ? trim((string)$_GET['q']) : '';
$page = max(1, (int)($_GET['page'] ?? 1));
$pageSize = min(100, max(1, (int)($_GET['pageSize'] ?? 20)));
$offset = ($page - 1) * $pageSize;

$where = [];
$params = [];
$allowed = ['empty','almost_full','full','reported_full'];
if ($etat !== '' && in_array($etat, $allowed, true)) {
  $where[] = 'etat = ?';
  $params[] = $etat;
}
if ($q !== '') {
  $where[] = 'adresse LIKE ?';
  $params[] = '%' . $q . '%';
}
$wsql = empty($where) ? '' : ('WHERE ' . implode(' AND ', $where));

$totalStmt = $pdo->prepare('SELECT COUNT(*) FROM poubelles ' . $wsql);
$totalStmt->execute($params);
$total = (int)$totalStmt->fetchColumn();

$listSql = 'SELECT id, latitude AS lat, longitude AS lng, etat AS status, date_maj AS lastUpdated, date_ramassage AS nextCollection, adresse
            FROM poubelles ' . $wsql . ' ORDER BY id LIMIT ? OFFSET ?';
$listStmt = $pdo->prepare($listSql);
// Bind dynamic params first
$idx = 1;
foreach ($params as $p) {
  $listStmt->bindValue($idx++, $p, is_int($p) || is_float($p) ? PDO::PARAM_INT : PDO::PARAM_STR);
}
$listStmt->bindValue($idx++, $pageSize, PDO::PARAM_INT);
$listStmt->bindValue($idx++, $offset, PDO::PARAM_INT);
$listStmt->execute();
$rows = $listStmt->fetchAll(PDO::FETCH_ASSOC);

json_response(['items' => $rows, 'total' => $total, 'page' => $page, 'pageSize' => $pageSize]);
