<?php
// Script pour vérifier et corriger les problèmes de serveur
echo "=== Vérification du serveur EcoCollect ===\n\n";

// Test 1: Vérifier si PHP fonctionne
echo "1. Test de PHP...\n";
if (function_exists('curl_init')) {
    echo "✅ Extension cURL disponible\n";
} else {
    echo "❌ Extension cURL manquante\n";
}

if (class_exists('PDO')) {
    echo "✅ PDO disponible\n";
} else {
    echo "❌ PDO manquant\n";
}

// Test 2: Vérifier les ports
echo "\n2. Vérification des ports...\n";
$ports = [8000, 3000, 8080];
foreach ($ports as $port) {
    $connection = @fsockopen('localhost', $port, $errno, $errstr, 1);
    if (is_resource($connection)) {
        echo "⚠️  Port $port déjà utilisé\n";
        fclose($connection);
    } else {
        echo "✅ Port $port disponible\n";
    }
}

// Test 3: Vérifier les fichiers
echo "\n3. Vérification des fichiers...\n";
$requiredFiles = [
    'backend/db.php',
    'backend/utils.php',
    'backend/send_message.php',
    'backend/get_messages.php',
    'backend/update_message_status.php',
    'A/index.html',
    'A/map.html',
    'A/dashboard.html'
];

foreach ($requiredFiles as $file) {
    if (file_exists($file)) {
        echo "✅ $file\n";
    } else {
        echo "❌ $file manquant\n";
    }
}

// Test 4: Vérifier la base de données
echo "\n4. Vérification de la base de données...\n";
try {
    require __DIR__ . '/backend/db.php';
    echo "✅ Connexion à la base de données réussie\n";
    
    // Vérifier les tables
    $tables = ['utilisateurs', 'poubelles', 'messages'];
    foreach ($tables as $table) {
        $stmt = $pdo->query("SELECT COUNT(*) as count FROM $table");
        $count = $stmt->fetch()['count'];
        echo "📊 Table '$table': $count enregistrements\n";
    }
} catch (Throwable $e) {
    echo "❌ Erreur base de données: " . $e->getMessage() . "\n";
}

// Test 5: Test de démarrage du serveur
echo "\n5. Test de démarrage du serveur...\n";
$testScript = '<?php echo "Test serveur OK"; ?>';
file_put_contents('test_server.php', $testScript);

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, 'http://localhost:8000/test_server.php');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 2);
curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 1);
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($httpCode == 200 && $response == 'Test serveur OK') {
    echo "✅ Serveur accessible sur http://localhost:8000/\n";
} else {
    echo "❌ Serveur non accessible (HTTP: $httpCode)\n";
    echo "💡 Utilisez fix_server.bat pour corriger le problème\n";
}

// Nettoyer le fichier de test
if (file_exists('test_server.php')) {
    unlink('test_server.php');
}

echo "\n=== Diagnostic terminé ===\n";
echo "Solutions recommandées:\n";
echo "1. Utilisez fix_server.bat pour corriger automatiquement\n";
echo "2. Vérifiez qu'aucun autre programme n'utilise le port 8000\n";
echo "3. Redémarrez votre ordinateur si nécessaire\n";
?>
