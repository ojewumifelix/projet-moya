(async function() {
  // Show loading immediately
  Loading.show('Chargement du dashboard...');

  const binsGrid = document.getElementById('binsGrid');
  const alerts = document.getElementById('alerts');
  const signOutBtn = document.getElementById('signOutBtn');
  const addBinBtn = document.getElementById('addBinBtn');
  const filterText = document.getElementById('filterText');
  
  // Nouvelles fonctionnalités
  const directLat = document.getElementById('directLat');
  const directLng = document.getElementById('directLng');
  const goToLocationBtn = document.getElementById('goToLocationBtn');
  const getCurrentLocationBtn = document.getElementById('getCurrentLocationBtn');
  const openMapBtn = document.getElementById('openMapBtn');

  const session = await Auth.getSession();
  if (!session || session.role !== 'admin') {
    window.location.href = './login.html';
    return;
  }

  signOutBtn.addEventListener('click', async () => {
    await Auth.signOut();
    window.location.href = './login.html';
  });

  Loading.show('Chargement des poubelles...');
  let bins = await DataAPI.getBins();

  function renderAlerts() {
    alerts.innerHTML = '';
    const reported = bins.filter(b => b.status === 'reported_full' || b.status === 'full');
    if (reported.length > 0) {
      const el = document.createElement('div');
      el.className = 'alert destructive';
      el.textContent = `${reported.length} poubelle(s) nécessite(nt) une intervention immédiate.`;
      alerts.appendChild(el);
    }
  }

  function statusBadge(status) {
    const span = document.createElement('span');
    if (status === 'empty') { span.className = 'badge success'; span.textContent = 'Vide'; }
    else if (status === 'almost_full') { span.className = 'badge warn'; span.textContent = 'Presque pleine'; }
    else if (status === 'full') { span.className = 'badge danger'; span.textContent = 'Pleine'; }
    else { span.className = 'badge danger'; span.textContent = 'Signalée pleine'; }
    return span;
  }

  function renderBinCard(bin) {
    const card = document.createElement('div');
    card.className = 'card';
    card.style.padding = '12px';
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <strong>${bin.id}</strong>
        <div data-badge></div>
      </div>
      <div style="color:#555; font-size:14px; margin-top:8px;">
        <div style="margin-bottom:6px;">
          <strong>Position:</strong> ${bin.lat.toFixed(4)}, ${bin.lng.toFixed(4)}
          <button data-pick-location class="btn small secondary" style="margin-left:8px;">📍 Choisir sur carte</button>
        </div>
        <div>MAJ: ${new Date(bin.lastUpdated).toLocaleString()}</div>
        <div>Prochaine collecte: ${new Date(bin.nextCollection).toLocaleDateString()}</div>
      </div>
      <div style="margin-top:10px;">
        <strong style="font-size:13px;">Actions rapides:</strong>
        <div class="action-buttons" style="margin-top:6px;">
          <button data-action="empty" class="btn small success">✓ Vide</button>
          <button data-action="almost_full" class="btn small warning">⚠ Presque pleine</button>
          <button data-action="full" class="btn small danger">🔴 Pleine</button>
          <button data-schedule class="btn small secondary">📅 Planifier</button>
          <button data-delete class="btn small destructive">🗑 Supprimer</button>
        </div>
      </div>
    `;
    const badgeHolder = card.querySelector('[data-badge]');
    badgeHolder.appendChild(statusBadge(bin.status));
    const deleteBtn = card.querySelector('[data-delete]');
    const pickLocationBtn = card.querySelector('[data-pick-location]');
    const scheduleBtn = card.querySelector('[data-schedule]');
    const actionBtns = card.querySelectorAll('[data-action]');
    
    function updateDynamic() {
      if (bin.status === 'full' || bin.status === 'reported_full') {
        card.style.borderColor = '#ef4444';
      } else if (bin.status === 'almost_full') {
        card.style.borderColor = '#f59e0b';
      } else {
        card.style.borderColor = 'var(--border)';
      }
    }
    updateDynamic();
    
    // Action buttons for status change
    actionBtns.forEach(btn => {
      btn.addEventListener('click', async () => {
        const newStatus = btn.getAttribute('data-action');
        Loading.show('Mise à jour de l\'état...');
        try {
          await DataAPI.updateBin(bin.id, { status: newStatus });
          bins = await DataAPI.getBins();
          const updated = bins.find(b => b.id === bin.id);
          if (updated) {
            bin.status = updated.status;
            badgeHolder.innerHTML = '';
            badgeHolder.appendChild(statusBadge(updated.status));
            updateDynamic();
          }
          renderAlerts();
        } catch (e) {
          alert('Erreur: ' + (e.message || 'inconnue'));
        } finally {
          Loading.hide();
        }
      });
    });
    
    // Schedule collection button
    scheduleBtn.addEventListener('click', async () => {
      const dateStr = prompt('Date de ramassage (YYYY-MM-DD):', new Date(Date.now() + 3*24*3600*1000).toISOString().slice(0,10));
      if (!dateStr) return;
      Loading.show('Planification du ramassage...');
      try {
        await DataAPI.updateBinCollectionDate(bin.id, dateStr);
        bins = await DataAPI.getBins();
        renderAlerts();
        renderList();
      } catch (e) {
        alert('Erreur: ' + (e.message || 'inconnue'));
      } finally {
        Loading.hide();
      }
    });
    
    // Pick location on map
    pickLocationBtn.addEventListener('click', () => {
      showMapPicker(bin.lat, bin.lng, async (lat, lng) => {
        Loading.show('Mise à jour de la position...');
        try {
          await DataAPI.updateBin(bin.id, { lat, lng });
          bins = await DataAPI.getBins();
          renderList();
        } catch (e) {
          alert('Erreur: ' + (e.message || 'inconnue'));
        } finally {
          Loading.hide();
        }
      });
    });
    deleteBtn.addEventListener('click', async () => {
      if (!confirm(`Supprimer la poubelle ${bin.id} ?`)) return;
      try {
        await DataAPI.deleteBin(bin.id);
      } catch (e) {
        alert('Suppression échouée: ' + (e.message || 'inconnue'));
        return;
      }
      bins = await DataAPI.getBins();
      renderAlerts();
      renderList();
    });
    return card;
  }

  function renderList() {
    binsGrid.innerHTML = '';
    const q = (filterText.value || '').toLowerCase();
    bins.filter(b => b.id.toLowerCase().includes(q)).forEach(b => binsGrid.appendChild(renderBinCard(b)));
  }

  filterText.addEventListener('input', renderList);

  addBinBtn.addEventListener('click', async () => {
    const id = prompt('ID de la nouvelle poubelle (ex: bin-009)');
    if (!id) return;
    const current = await DataAPI.getBins();
    if (current.find(b => b.id === id)) { alert('ID déjà existant'); return; }
    
    // Use map picker for new bin location
    showMapPicker(5.3600, -4.0083, async (lat, lng) => {
      Loading.show('Création de la poubelle...');
      try {
        await DataAPI.addBin({ id, lat, lng });
        bins = await DataAPI.getBins();
        renderAlerts();
        renderList();
      } catch (e) {
        alert('Erreur lors de la création: ' + (e.message || 'inconnue'));
      } finally {
        Loading.hide();
      }
    });
  });

  // Map picker modal
  function showMapPicker(initialLat, initialLng, onConfirm) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h3 style="margin:0;">Choisir la position sur la carte</h3>
          <button class="btn secondary" onclick="this.closest('.modal-overlay').remove()">✕</button>
        </div>
        <div class="modal-body">
          <p style="margin:0 0 12px; color:#666;">Cliquez sur la carte pour sélectionner la position de la poubelle.</p>
          <div id="mapPicker"></div>
          <div style="margin-top:12px; font-size:14px; color:#555;">
            <strong>Position sélectionnée:</strong> <span id="selectedCoords">${initialLat.toFixed(4)}, ${initialLng.toFixed(4)}</span>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn secondary" onclick="this.closest('.modal-overlay').remove()">Annuler</button>
          <button id="confirmLocation" class="btn">Confirmer</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    
    // Initialize map
    setTimeout(() => {
      const pickerMap = L.map('mapPicker').setView([initialLat, initialLng], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(pickerMap);
      
      let selectedLat = initialLat;
      let selectedLng = initialLng;
      
      // Add draggable marker
      const marker = L.marker([initialLat, initialLng], { draggable: true }).addTo(pickerMap);
      marker.bindPopup('Déplacez-moi ou cliquez sur la carte').openPopup();
      
      marker.on('dragend', function(e) {
        const pos = marker.getLatLng();
        selectedLat = pos.lat;
        selectedLng = pos.lng;
        document.getElementById('selectedCoords').textContent = `${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}`;
      });
      
      pickerMap.on('click', function(e) {
        selectedLat = e.latlng.lat;
        selectedLng = e.latlng.lng;
        marker.setLatLng(e.latlng);
        document.getElementById('selectedCoords').textContent = `${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`;
      });
      
      document.getElementById('confirmLocation').addEventListener('click', () => {
        modal.remove();
        onConfirm(selectedLat, selectedLng);
      });
    }, 100);
  }

  // Fonctionnalités de localisation directe
  goToLocationBtn.addEventListener('click', () => {
    const lat = parseFloat(directLat.value);
    const lng = parseFloat(directLng.value);
    
    if (isNaN(lat) || isNaN(lng)) {
      alert('Veuillez entrer des coordonnées valides');
      return;
    }
    
    if (lat < -90 || lat > 90) {
      alert('La latitude doit être entre -90 et 90');
      return;
    }
    
    if (lng < -180 || lng > 180) {
      alert('La longitude doit être entre -180 et 180');
      return;
    }
    
    // Ouvrir la carte avec les coordonnées spécifiées
    window.open(`./map.html?lat=${lat}&lng=${lng}`, '_blank');
  });

  getCurrentLocationBtn.addEventListener('click', async () => {
    try {
      if (!navigator.geolocation) {
        alert('La géolocalisation n\'est pas supportée par ce navigateur');
        return;
      }
      
      Loading.show('Obtention de votre position...');
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          directLat.value = position.coords.latitude.toFixed(6);
          directLng.value = position.coords.longitude.toFixed(6);
          Loading.hide();
        },
        (error) => {
          Loading.hide();
          alert('Erreur de géolocalisation: ' + error.message);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } catch (error) {
      Loading.hide();
      alert('Erreur: ' + error.message);
    }
  });

  openMapBtn.addEventListener('click', () => {
    window.open('./map.html', '_blank');
  });


  renderAlerts();
  renderList();
  Loading.hide();
})();
