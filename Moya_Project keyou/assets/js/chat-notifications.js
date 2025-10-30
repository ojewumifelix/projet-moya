// Système de notifications pour le chat
(function() {
  const API_BASE = 'http://127.0.0.1:8000';
  
  async function updateChatBadge() {
    try {
      const response = await fetch(`${API_BASE}/backend/get_unread_count.php`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        const badge = document.getElementById('chatBadge');
        
        if (badge) {
          if (data.count > 0) {
            badge.textContent = data.count > 99 ? '99+' : data.count;
            badge.style.display = 'block';
          } else {
            badge.style.display = 'none';
          }
        }
      }
    } catch (error) {
      console.error('Erreur lors de la mise à jour du badge:', error);
    }
  }
  
  // Mettre à jour immédiatement
  updateChatBadge();
  
  // Mettre à jour toutes les 10 secondes
  setInterval(updateChatBadge, 10000);
})();
