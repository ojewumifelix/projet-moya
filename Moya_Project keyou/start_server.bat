@echo off
echo ========================================
echo   EcoCollect - Demarrage du serveur
echo ========================================
echo.
echo Configuration du système de messagerie...
php setup_messages.php
echo.
echo Demarrage du serveur PHP sur le port 8000...
echo.
echo Le frontend sera accessible a: http://127.0.0.1:8000/A/
echo Le backend sera accessible a: http://127.0.0.1:8000/backend/
echo Test de connexion: http://127.0.0.1:8000/test_connection.html
echo.
echo Appuyez sur Ctrl+C pour arreter le serveur
echo.
cd /d "%~dp0"
php -S 127.0.0.1:8000 router.php
pause
