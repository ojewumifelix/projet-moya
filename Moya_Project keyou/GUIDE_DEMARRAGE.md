# Guide de Démarrage - EcoCollect

## 🚀 Démarrage Rapide

### Étape 1: Démarrer le serveur PHP

Double-cliquez sur le fichier `start_server.bat` ou exécutez dans le terminal :

```bash
.\start_server.bat
```

Le serveur démarrera sur **http://localhost:8000**

### Étape 2: Accéder à l'application

Ouvrez votre navigateur et allez à :
- **Test de connexion**: http://127.0.0.1:8000/test_connection.html (pour vérifier que tout fonctionne)
- **Frontend**: http://127.0.0.1:8000/A/
- **Page de connexion**: http://127.0.0.1:8000/A/login.html
- **Carte**: http://127.0.0.1:8000/A/map.html
- **Chat**: http://127.0.0.1:8000/A/chat.html

**Note importante** : Utilisez `127.0.0.1` au lieu de `localhost` pour éviter les problèmes IPv6.

## 🔧 Résolution du problème "Failed to fetch"

Si vous rencontrez l'erreur **"Failed to fetch"** lors de l'envoi de messages, vérifiez :

### 1. Le serveur PHP est démarré
- Vérifiez qu'une fenêtre de terminal est ouverte avec le serveur PHP
- Vous devriez voir : `PHP 8.x Development Server (http://localhost:8000) started`

### 2. Le port 8000 est disponible
- Si le port 8000 est déjà utilisé, fermez l'autre application
- Ou modifiez le port dans `start_server.bat` et tous les fichiers JS

### 3. CORS est correctement configuré
- ✅ **Corrigé** : Le fichier `backend/utils.php` accepte maintenant tous les ports localhost

### 4. Les chemins API sont corrects
- ✅ **Corrigé** : Tous les fichiers JS utilisent maintenant `/backend/` dans les URLs

## 📝 Comptes de test

### Administrateur (Ramasseur)
- **Email**: admin@ecocollect.com
- **Mot de passe**: password

### Citoyen
- **Email**: citizen@ecocollect.com
- **Mot de passe**: password

## 🛠️ Vérification du serveur

Pour vérifier que tout fonctionne :

```bash
php check_server.php
```

## 📱 Fonctionnalités

### Chat / Messagerie
- Envoi de messages entre citoyens et ramasseurs
- Notifications en temps réel
- Historique des conversations

### Carte interactive
- Visualisation des poubelles
- Signalement de poubelles pleines
- Géolocalisation

### Dashboard Admin
- Gestion des poubelles
- Planification des ramassages
- Statistiques

## ⚠️ Problèmes courants

### "Failed to fetch" lors de l'envoi de messages
**Solution** : Assurez-vous que le serveur PHP est démarré sur le port 8000

### "CORS error"
**Solution** : Le problème a été corrigé dans `backend/utils.php`

### "Session expired"
**Solution** : Reconnectez-vous via la page de login

### Le serveur ne démarre pas
**Solution** : 
1. Vérifiez que PHP est installé : `php --version`
2. Vérifiez que le port 8000 est libre
3. Redémarrez votre ordinateur si nécessaire

## 📞 Support

Si vous rencontrez d'autres problèmes, vérifiez :
1. La console du navigateur (F12) pour les erreurs JavaScript
2. Le terminal du serveur PHP pour les erreurs backend
3. Les logs dans `backend/logs/` (si configuré)
