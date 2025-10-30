(async function() {
  // Show loading immediately
  Loading.show('Chargement de la carte...');

  const mapEl = document.getElementById('map');
  const signOutBtn = document.getElementById('signOutBtn');
  const locateBtn = document.getElementById('locateBtn');
  const testBtn = document.getElementById('testBtn');
  const helpBtn = document.getElementById('helpBtn');
  const locationStatus = document.getElementById('locationStatus');
  const locationMessage = document.getElementById('locationMessage');

  const session = await Auth.getSession();
  if (!session) {
    window.location.href = './login.html';
    return;
  }

  signOutBtn.addEventListener('click', async () => {
    await Auth.signOut();
    window.location.href = './login.html';
  });

  Loading.show('Chargement des poubelles...');
  const bins = await DataAPI.getBins();

  const map = L.map(mapEl).setView([5.3600, -4.0083], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  // Variables pour la géolocalisation
  let userMarker = null;
  let watchId = null;

  function colorForStatus(status) {
    if (status === 'empty') return 'green';
    if (status === 'almost_full') return 'orange';
    if (status === 'full') return 'red';
    return 'darkred';
  }

  // Fonction pour obtenir la position actuelle
  async function getCurrentLocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('La géolocalisation n\'est pas supportée par ce navigateur'));
        return;
      }

      // Essayer d'abord avec une précision élevée
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        (error) => {
          console.log('Première tentative échouée:', error);
          
          // Si la première tentative échoue, essayer avec des paramètres plus permissifs
          navigator.geolocation.getCurrentPosition(
            (position) => {
              resolve({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                accuracy: position.coords.accuracy
              });
            },
            (secondError) => {
              console.log('Deuxième tentative échouée:', secondError);
              let message = 'Erreur de géolocalisation';
              switch(secondError.code) {
                case secondError.PERMISSION_DENIED:
                  message = 'Accès à la localisation refusé. Veuillez autoriser l\'accès dans les paramètres de votre navigateur et actualiser la page.';
                  break;
                case secondError.POSITION_UNAVAILABLE:
                  message = 'Position non disponible. Vérifiez que votre GPS est activé et que vous êtes en extérieur.';
                  break;
                case secondError.TIMEOUT:
                  message = 'Délai d\'attente dépassé. Vérifiez votre connexion internet.';
                  break;
                default:
                  message = 'Impossible d\'obtenir votre position. Vérifiez les paramètres de votre navigateur.';
              }
              reject(new Error(message));
            },
            {
              enableHighAccuracy: false,
              timeout: 15000,
              maximumAge: 600000 // 10 minutes
            }
          );
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    });
  }

  // Fonction pour localiser l'utilisateur
  async function locateUser() {
    try {
      // Afficher l'état de chargement
      locateBtn.disabled = true;
      locateBtn.classList.add('loading');
      locationStatus.classList.remove('hidden');
      locationStatus.className = 'alert info';
      locationMessage.textContent = 'Localisation GPS en cours...';

      let position;
      
      try {
        // Essayer d'abord la géolocalisation GPS
        position = await getCurrentLocation();
        position.source = 'GPS';
      } catch (gpsError) {
        console.log('GPS échoué, tentative IP:', gpsError);
        
        // Si le GPS échoue, essayer la géolocalisation IP
        locationMessage.textContent = 'GPS indisponible, tentative via IP...';
        position = await getLocationByIP();
        position.source = 'IP';
      }
      
      // Centrer la carte sur la position de l'utilisateur
      const zoomLevel = position.source === 'GPS' ? 16 : 12; // Zoom moins fort pour IP
      map.setView([position.latitude, position.longitude], zoomLevel);
      
      // Supprimer l'ancien marqueur s'il existe
      if (userMarker) {
        map.removeLayer(userMarker);
      }
      
      // Créer un nouveau marqueur pour l'utilisateur
      const markerColor = position.source === 'GPS' ? '#3b82f6' : '#f59e0b'; // Bleu pour GPS, orange pour IP
      userMarker = L.circleMarker([position.latitude, position.longitude], {
        radius: position.source === 'GPS' ? 10 : 15, // Plus grand pour IP
        color: '#fff',
        weight: 3,
        fillColor: markerColor,
        fillOpacity: 0.8
      }).addTo(map);
      
      // Ajouter un popup avec les informations de position
      const accuracyText = position.source === 'GPS' 
        ? `${Math.round(position.accuracy)}m` 
        : `~${Math.round(position.accuracy/1000)}km`;
      
      userMarker.bindPopup(`
        <strong>Votre position (${position.source})</strong><br>
        Précision: ${accuracyText}<br>
        <small>Lat: ${position.latitude.toFixed(6)}<br>
        Lng: ${position.longitude.toFixed(6)}</small>
      `).openPopup();
      
      // Afficher le succès
      locationStatus.className = 'alert success';
      locationMessage.textContent = `Position trouvée via ${position.source} (précision ${accuracyText})`;
      
      // Masquer le message après 3 secondes
      setTimeout(() => {
        locationStatus.classList.add('hidden');
      }, 3000);

    } catch (error) {
      console.error('Erreur de localisation:', error);
      
      // Afficher l'erreur
      locationStatus.className = 'alert error';
      locationMessage.textContent = `Erreur: ${error.message}. Essayez le bouton "Test GPS" pour plus de détails.`;
      
      // Masquer le message après 5 secondes
      setTimeout(() => {
        locationStatus.classList.add('hidden');
      }, 5000);
    } finally {
      // Réinitialiser le bouton
      locateBtn.disabled = false;
      locateBtn.classList.remove('loading');
    }
  }

  // Ajouter les marqueurs des poubelles
  bins.forEach(bin => {
    const marker = L.circleMarker([bin.lat, bin.lng], {
      radius: 8,
      color: '#fff',
      weight: 2,
      fillColor: colorForStatus(bin.status),
      fillOpacity: 0.9
    }).addTo(map);
    marker.bindPopup(`<strong>${bin.id}</strong><br>Etat: ${bin.status}<br>Prochaine collecte: ${new Date(bin.nextCollection).toLocaleDateString()}`);
  });

  // Hide loading once everything is ready
  Loading.hide();

  // Fonction pour obtenir la position via IP (solution de contournement)
  async function getLocationByIP() {
    try {
      const response = await fetch('https://ipapi.co/json/');
      const data = await response.json();
      
      if (data.latitude && data.longitude) {
        return {
          latitude: data.latitude,
          longitude: data.longitude,
          accuracy: 10000, // Précision approximative pour IP
          source: 'IP'
        };
      }
      throw new Error('Données IP invalides');
    } catch (error) {
      console.error('Erreur géolocalisation IP:', error);
      throw new Error('Impossible d\'obtenir la position via IP');
    }
  }

  // Fonction de diagnostic avancé
  function runAdvancedDiagnostic() {
    locationStatus.classList.remove('hidden');
    locationStatus.className = 'alert info';
    locationMessage.textContent = 'Diagnostic avancé en cours...';
    
    let diagnosticResults = [];
    
    // Vérifier le support de l'API
    if (!navigator.geolocation) {
      diagnosticResults.push('❌ API Geolocation non supportée');
      locationStatus.className = 'alert error';
      locationMessage.textContent = 'API Geolocation non supportée par ce navigateur';
      setTimeout(() => locationStatus.classList.add('hidden'), 5000);
      return;
    }
    
    diagnosticResults.push('✅ API Geolocation supportée');
    
    // Vérifier les permissions
    if (navigator.permissions) {
      navigator.permissions.query({name: 'geolocation'}).then(result => {
        diagnosticResults.push(`🔐 Permission: ${result.state}`);
        if (result.state === 'denied') {
          locationStatus.className = 'alert error';
          locationMessage.textContent = 'Permission de géolocalisation refusée. Veuillez l\'autoriser dans les paramètres du navigateur.';
          setTimeout(() => locationStatus.classList.add('hidden'), 5000);
          return;
        }
      });
    }
    
    // Test avec différents paramètres
    const testConfigs = [
      { name: 'Haute précision', config: { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 } },
      { name: 'Précision normale', config: { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 } },
      { name: 'Cache autorisé', config: { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 } }
    ];
    
    let testIndex = 0;
    
    function runNextTest() {
      if (testIndex >= testConfigs.length) {
        // Tous les tests ont échoué, essayer la géolocalisation IP
        locationStatus.className = 'alert info';
        locationMessage.textContent = 'Tentative de géolocalisation via IP...';
        
        getLocationByIP().then(position => {
          locationStatus.className = 'alert success';
          locationMessage.textContent = `Position trouvée via IP (précision ~${Math.round(position.accuracy/1000)}km)`;
          setTimeout(() => locationStatus.classList.add('hidden'), 5000);
        }).catch(error => {
          locationStatus.className = 'alert error';
          locationMessage.textContent = 'Toutes les méthodes de géolocalisation ont échoué. Vérifiez votre connexion et vos paramètres.';
          setTimeout(() => locationStatus.classList.add('hidden'), 5000);
        });
        return;
      }
      
      const test = testConfigs[testIndex];
      locationMessage.textContent = `Test ${test.name}...`;
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          locationStatus.className = 'alert success';
          locationMessage.textContent = `✅ ${test.name} réussi - Lat: ${position.coords.latitude.toFixed(4)}, Lng: ${position.coords.longitude.toFixed(4)}`;
          setTimeout(() => locationStatus.classList.add('hidden'), 5000);
        },
        (error) => {
          diagnosticResults.push(`❌ ${test.name}: ${error.message}`);
          testIndex++;
          setTimeout(runNextTest, 1000);
        },
        test.config
      );
    }
    
    runNextTest();
  }

  // Fonction de test pour vérifier la géolocalisation
  function testGeolocation() {
    runAdvancedDiagnostic();
  }

  // Fonction d'aide
  function showHelp() {
    locationStatus.classList.remove('hidden');
    locationStatus.className = 'alert info';
    locationMessage.innerHTML = `
      <strong>🔧 Résolution des problèmes de géolocalisation :</strong><br><br>
      <strong>1. Autoriser la localisation :</strong><br>
      • Cliquez sur l'icône de localisation dans la barre d'adresse<br>
      • Sélectionnez "Autoriser" ou "Toujours autoriser"<br><br>
      <strong>2. Vérifier les paramètres :</strong><br>
      • Chrome : Paramètres → Confidentialité → Paramètres du site → Localisation<br>
      • Firefox : Paramètres → Vie privée → Permissions → Localisation<br><br>
      <strong>3. Conditions optimales :</strong><br>
      • Être en extérieur ou près d'une fenêtre<br>
      • Avoir une connexion internet<br>
      • Attendre quelques secondes<br><br>
      <strong>4. Solution de contournement :</strong><br>
      • Si le GPS échoue, l'application utilisera votre adresse IP<br>
      • Moins précis mais fonctionne toujours<br><br>
      <strong>5. Test :</strong><br>
      • Utilisez le bouton "Test GPS" pour diagnostiquer le problème
    `;
    
    // Ne pas masquer automatiquement l'aide
    setTimeout(() => {
      if (locationStatus.className === 'alert info') {
        locationStatus.classList.add('hidden');
      }
    }, 15000); // 15 secondes pour lire l'aide
  }


  // Gérer les paramètres URL pour la localisation directe
  const urlParams = new URLSearchParams(window.location.search);
  const latParam = urlParams.get('lat');
  const lngParam = urlParams.get('lng');
  
  if (latParam && lngParam) {
    const lat = parseFloat(latParam);
    const lng = parseFloat(lngParam);
    if (!isNaN(lat) && !isNaN(lng)) {
      map.setView([lat, lng], 16);
      
      // Ajouter un marqueur à la position spécifiée
      const marker = L.marker([lat, lng]).addTo(map);
      marker.bindPopup(`
        <strong>Position spécifiée</strong><br>
        Lat: ${lat.toFixed(6)}<br>
        Lng: ${lng.toFixed(6)}
      `).openPopup();
    }
  }

  // Ajouter les événements
  locateBtn.addEventListener('click', locateUser);
  testBtn.addEventListener('click', testGeolocation);
  helpBtn.addEventListener('click', showHelp);

  // Fonction pour nettoyer les ressources lors de la fermeture de la page
  window.addEventListener('beforeunload', () => {
    if (watchId) {
      navigator.geolocation.clearWatch(watchId);
    }
  });
})();
