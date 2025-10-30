<?php
// Système de stockage alternatif utilisant des fichiers JSON
// Remplace la base de données SQLite quand elle n'est pas disponible

class DataStorage {
    private $dataDir;
    
    public function __construct() {
        $this->dataDir = __DIR__ . '/data/';
        if (!file_exists($this->dataDir)) {
            mkdir($this->dataDir, 0777, true);
        }
    }
    
    private function getFilePath($table) {
        return $this->dataDir . $table . '.json';
    }
    
    private function readData($table) {
        $file = $this->getFilePath($table);
        if (!file_exists($file)) {
            return [];
        }
        $content = file_get_contents($file);
        return json_decode($content, true) ?: [];
    }
    
    private function writeData($table, $data) {
        $file = $this->getFilePath($table);
        return file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT));
    }
    
    public function insert($table, $data) {
        $items = $this->readData($table);
        
        // Générer un ID unique
        $data['id'] = $table === 'messages' ? (count($items) + 1) : uniqid();
        
        // Ajouter la date de création
        if ($table === 'messages') {
            $data['created_at'] = date('c');
        }
        
        $items[] = $data;
        $this->writeData($table, $items);
        return $data['id'];
    }
    
    public function select($table, $where = []) {
        $items = $this->readData($table);
        
        if (empty($where)) {
            return $items;
        }
        
        return array_filter($items, function($item) use ($where) {
            foreach ($where as $key => $value) {
                if (!isset($item[$key]) || $item[$key] !== $value) {
                    return false;
                }
            }
            return true;
        });
    }
    
    public function update($table, $id, $data) {
        $items = $this->readData($table);
        
        foreach ($items as &$item) {
            if ($item['id'] == $id) {
                $item = array_merge($item, $data);
                $item['updated_at'] = date('c');
                break;
            }
        }
        
        $this->writeData($table, $items);
        return true;
    }
    
    public function delete($table, $id) {
        $items = $this->readData($table);
        $items = array_filter($items, function($item) use ($id) {
            return $item['id'] != $id;
        });
        
        $this->writeData($table, array_values($items));
        return true;
    }
}

// Initialiser le stockage avec des données de test
function initializeDataStorage() {
    $storage = new DataStorage();
    
    // Vérifier si les données existent déjà
    $users = $storage->select('utilisateurs');
    if (empty($users)) {
        // Créer des utilisateurs de test
        $storage->insert('utilisateurs', [
            'nom' => 'Admin Test',
            'email' => 'admin@ecocollect.com',
            'role' => 'ramasseur',
            'mot_de_passe' => password_hash('password', PASSWORD_DEFAULT)
        ]);
        
        $storage->insert('utilisateurs', [
            'nom' => 'Citoyen Test',
            'email' => 'citizen@ecocollect.com',
            'role' => 'citoyen',
            'mot_de_passe' => password_hash('password', PASSWORD_DEFAULT)
        ]);
    }
    
    // Créer des poubelles de test
    $bins = $storage->select('poubelles');
    if (empty($bins)) {
        $testBins = [
            ['id' => 'bin-001', 'latitude' => 5.3600, 'longitude' => -4.0083, 'adresse' => 'Plateau, Abidjan', 'etat' => 'empty'],
            ['id' => 'bin-002', 'latitude' => 5.3650, 'longitude' => -4.0100, 'adresse' => 'Marcory, Abidjan', 'etat' => 'almost_full'],
            ['id' => 'bin-003', 'latitude' => 5.3550, 'longitude' => -4.0050, 'adresse' => 'Cocody, Abidjan', 'etat' => 'full']
        ];
        
        foreach ($testBins as $bin) {
            $bin['date_maj'] = date('c');
            $bin['date_ramassage'] = date('c', time() + 24*3600);
            $storage->insert('poubelles', $bin);
        }
    }
    
    // Créer des messages de test
    $messages = $storage->select('messages');
    if (empty($messages)) {
        $storage->insert('messages', [
            'user_id' => 2,
            'user_email' => 'citizen@ecocollect.com',
            'message' => 'Poubelle pleine au Plateau, Abidjan',
            'latitude' => 5.3600,
            'longitude' => -4.0083,
            'message_type' => 'bin_full',
            'status' => 'pending'
        ]);
        
        $storage->insert('messages', [
            'user_id' => 2,
            'user_email' => 'citizen@ecocollect.com',
            'message' => 'Poubelle cassée à Marcory',
            'latitude' => 5.3650,
            'longitude' => -4.0100,
            'message_type' => 'bin_broken',
            'status' => 'pending'
        ]);
    }
    
    return $storage;
}
?>
