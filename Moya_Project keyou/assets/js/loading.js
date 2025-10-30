// Loading utility for showing/hiding loading spinner
(function() {
  let loadingOverlay = null;

  function createLoadingOverlay() {
    const overlay = document.createElement('div');
    overlay.className = 'loading-overlay';
    overlay.innerHTML = `
      <div class="loading-spinner"></div>
      <div class="loading-text">Chargement en cours...</div>
    `;
    return overlay;
  }

  window.Loading = {
    show(message = 'Chargement en cours...') {
      if (!loadingOverlay) {
        loadingOverlay = createLoadingOverlay();
        document.body.appendChild(loadingOverlay);
      }
      const textEl = loadingOverlay.querySelector('.loading-text');
      if (textEl) textEl.textContent = message;
      loadingOverlay.classList.remove('hidden');
    },
    
    hide() {
      if (loadingOverlay) {
        loadingOverlay.classList.add('hidden');
      }
    },
    
    remove() {
      if (loadingOverlay) {
        loadingOverlay.remove();
        loadingOverlay = null;
      }
    }
  };
})();
