(function() {
  const PROFILE_KEY = 'ecocollect_profile_v1';

  function loadProfile(email) {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return {};
      const data = JSON.parse(raw);
      return data[email] || {};
    } catch {
      return {};
    }
  }

  function saveProfile(email, profile) {
    const raw = localStorage.getItem(PROFILE_KEY);
    const data = raw ? JSON.parse(raw) : {};
    data[email] = profile;
    localStorage.setItem(PROFILE_KEY, JSON.stringify(data));
  }

  async function getCurrentLocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('La géolocalisation n\'est pas supportée par ce navigateur'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        (error) => {
          let message = 'Erreur de géolocalisation';
          switch(error.code) {
            case error.PERMISSION_DENIED:
              message = 'Accès à la localisation refusé. Veuillez autoriser l\'accès dans les paramètres de votre navigateur.';
              break;
            case error.POSITION_UNAVAILABLE:
              message = 'Position non disponible';
              break;
            case error.TIMEOUT:
              message = 'Délai d\'attente dépassé';
              break;
          }
          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    });
  }

  async function reverseGeocode(lat, lng) {
    try {
      // Utilisation de l'API Nominatim (OpenStreetMap) pour le géocodage inverse
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1&accept-language=fr`
      );
      
      if (!response.ok) {
        throw new Error('Erreur lors du géocodage');
      }
      
      const data = await response.json();
      
      if (data && data.display_name) {
        return data.display_name;
      } else {
        throw new Error('Adresse non trouvée');
      }
    } catch (error) {
      console.error('Erreur de géocodage:', error);
      throw error;
    }
  }

  async function locateUser() {
    const locateBtn = document.getElementById('locateBtn');
    const locationStatus = document.getElementById('locationStatus');
    const locationMessage = document.getElementById('locationMessage');
    const addressInput = document.getElementById('address');

    try {
      // Afficher l'état de chargement
      locateBtn.disabled = true;
      locateBtn.classList.add('loading');
      locationStatus.classList.remove('hidden');
      locationStatus.className = 'alert info';
      locationMessage.textContent = 'Localisation en cours...';

      // Obtenir la position
      const position = await getCurrentLocation();
      
      // Mettre à jour le message
      locationMessage.textContent = 'Récupération de l\'adresse...';
      
      // Convertir les coordonnées en adresse
      const address = await reverseGeocode(position.latitude, position.longitude);
      
      // Remplir le champ adresse
      addressInput.value = address;
      
      // Afficher le succès
      locationStatus.className = 'alert success';
      locationMessage.textContent = `Position trouvée avec une précision de ${Math.round(position.accuracy)}m`;
      
      // Masquer le message après 3 secondes
      setTimeout(() => {
        locationStatus.classList.add('hidden');
      }, 3000);

    } catch (error) {
      console.error('Erreur de localisation:', error);
      
      // Afficher l'erreur
      locationStatus.className = 'alert error';
      locationMessage.textContent = error.message;
      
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

  async function init() {
    const session = await Auth.getSession();
    if (!session) { window.location.href = './login.html'; return; }

    const signOutBtn = document.getElementById('signOutBtn');
    signOutBtn.addEventListener('click', async () => { await Auth.signOut(); window.location.href = './login.html'; });

    document.getElementById('email').value = session.email;
    document.getElementById('role').value = session.role;

    const p = loadProfile(session.email);
    document.getElementById('name').value = p.name || '';
    document.getElementById('phone').value = p.phone || '';
    document.getElementById('address').value = p.address || '';

    const form = document.getElementById('settingsForm');
    const saved = document.getElementById('saved');
    const resetBtn = document.getElementById('resetBtn');
    const locateBtn = document.getElementById('locateBtn');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const profile = {
        name: document.getElementById('name').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        address: document.getElementById('address').value.trim(),
      };
      saveProfile(session.email, profile);
      saved.classList.remove('hidden');
      setTimeout(() => saved.classList.add('hidden'), 2000);
    });

    resetBtn.addEventListener('click', () => {
      document.getElementById('name').value = '';
      document.getElementById('phone').value = '';
      document.getElementById('address').value = '';
    });

    locateBtn.addEventListener('click', locateUser);
  }

  init();
})();
