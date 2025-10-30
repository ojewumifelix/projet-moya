// Simple in-memory bins store with localStorage persistence
(function() {
  const STORAGE_KEY = 'ecocollect_bins_v1';
  const API_BASE = 'http://127.0.0.1:8000';

  const defaultBins = [
    { id: 'bin-001', lat: 48.8584, lng: 2.2945, status: 'empty', lastUpdated: new Date(Date.now()-24*3600*1000).toISOString(), nextCollection: new Date(Date.now()+6*24*3600*1000).toISOString() },
    { id: 'bin-002', lat: 48.8606, lng: 2.3376, status: 'almost_full', lastUpdated: new Date().toISOString(), nextCollection: new Date(Date.now()+2*24*3600*1000).toISOString() },
    { id: 'bin-003', lat: 48.8530, lng: 2.3499, status: 'full', lastUpdated: new Date(Date.now()-2*24*3600*1000).toISOString(), nextCollection: new Date(Date.now()+1*24*3600*1000).toISOString() },
    { id: 'bin-004', lat: 48.8738, lng: 2.3522, status: 'empty', lastUpdated: new Date(Date.now()-24*3600*1000).toISOString(), nextCollection: new Date(Date.now()+5*24*3600*1000).toISOString() },
    { id: 'bin-005', lat: 48.8462, lng: 2.3762, status: 'almost_full', lastUpdated: new Date().toISOString(), nextCollection: new Date(Date.now()+3*24*3600*1000).toISOString() },
    { id: 'bin-006', lat: 48.8656, lng: 2.3212, status: 'reported_full', lastUpdated: new Date(Date.now()-3*24*3600*1000).toISOString(), nextCollection: new Date().toISOString() },
    { id: 'bin-007', lat: 48.8566, lng: 2.3522, status: 'empty', lastUpdated: new Date(Date.now()-2*24*3600*1000).toISOString(), nextCollection: new Date(Date.now()+7*24*3600*1000).toISOString() },
    { id: 'bin-008', lat: 48.8625, lng: 2.3458, status: 'full', lastUpdated: new Date(Date.now()-24*3600*1000).toISOString(), nextCollection: new Date(Date.now()+1*24*3600*1000).toISOString() },
  ];

  function loadBins() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultBins.slice();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return defaultBins.slice();
      return parsed;
    } catch {
      return defaultBins.slice();
    }
  }

  function saveBins(bins) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bins));
  }

  let bins = loadBins();

  window.DataAPI = {
    async getBins() {
      try {
        const res = await fetch(API_BASE + '/backend/get_poubelles.php', { credentials: 'include' });
        if (!res.ok) throw new Error('API_ERROR');
        const data = await res.json();
        // Align local cache
        bins = data.map(x => ({
          id: x.id,
          lat: x.lat,
          lng: x.lng,
          status: x.status,
          lastUpdated: x.lastUpdated,
          nextCollection: x.nextCollection
        }));
        saveBins(bins);
        return bins.slice();
      } catch {
        return bins.slice();
      }
    },
    async getBinById(id) {
      const list = await this.getBins();
      return list.find(b => b.id === id);
    },
    async updateBin(id, updates) {
      try {
        const res = await fetch(API_BASE + '/backend/update_poubelle.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ id, ...updates })
        });
        if (!res.ok) throw new Error('API_ERROR');
        const updated = await res.json();
        bins = (await this.getBins()); // refresh local cache from API
        return updated;
      } catch {
        // Fallback local
        bins = bins.map(b => b.id === id ? { ...b, ...updates, lastUpdated: new Date().toISOString() } : b);
        saveBins(bins);
        const updated = bins.find(b => b.id === id);
        if (!updated) throw new Error('Bin not found');
        return updated;
      }
    },
    async updateBinCollectionDate(id, newDate) {
      try {
        const res = await fetch(API_BASE + '/backend/set_ramassage.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ id, nextCollection: newDate })
        });
        if (!res.ok) throw new Error('API_ERROR');
        const updated = await res.json();
        bins = (await this.getBins());
        return updated;
      } catch {
        bins = bins.map(b => b.id === id ? { ...b, nextCollection: newDate, lastUpdated: new Date().toISOString() } : b);
        saveBins(bins);
        const updated = bins.find(b => b.id === id);
        if (!updated) throw new Error('Bin not found');
        return updated;
      }
    },
    async addBin(newBin) {
      try {
        const res = await fetch(API_BASE + '/backend/add_poubelle.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(newBin)
        });
        if (!res.ok) throw new Error('API_ERROR');
        const created = await res.json();
        bins = (await this.getBins());
        return created;
      } catch {
        const exists = bins.find(b => b.id === newBin.id);
        if (exists) throw new Error('ID already exists');
        const local = { ...newBin, status: newBin.status || 'empty', lastUpdated: new Date().toISOString(), nextCollection: newBin.nextCollection || new Date(Date.now()+3*24*3600*1000).toISOString() };
        bins = bins.concat([local]);
        saveBins(bins);
        return local;
      }
    },
    async deleteBin(id) {
      try {
        const res = await fetch(API_BASE + '/backend/delete_poubelle.php?id=' + encodeURIComponent(id), {
          method: 'DELETE',
          credentials: 'include'
        });
        if (!res.ok) throw new Error('API_ERROR');
        await this.getBins();
        return true;
      } catch {
        const before = bins.length;
        bins = bins.filter(b => b.id !== id);
        if (bins.length === before) throw new Error('Bin not found');
        saveBins(bins);
        return true;
      }
    }
  };
})();
