(async function() {
  Loading.show('Chargement de la messagerie...');

  const chatMessages = document.getElementById('chatMessages');
  const messageInput = document.getElementById('messageInput');
  const sendBtn = document.getElementById('sendBtn');
  const signOutBtn = document.getElementById('signOutBtn');
  const dashboardLink = document.getElementById('dashboardLink');

  const API_BASE = 'http://127.0.0.1:8000';
  let refreshInterval;

  const session = await Auth.getSession();
  if (!session) {
    window.location.href = './login.html';
    return;
  }

  // Afficher le lien dashboard si admin
  if (session.role === 'admin') {
    dashboardLink.style.display = 'inline-block';
  }

  signOutBtn.addEventListener('click', async () => {
    await Auth.signOut();
    window.location.href = './login.html';
  });

  // Charger les messages
  async function loadMessages() {
    try {
      const response = await fetch(`${API_BASE}/backend/get_chat_messages.php`, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Erreur lors du chargement des messages');
      }

      const messages = await response.json();
      renderMessages(messages);
    } catch (error) {
      console.error('Erreur:', error);
      chatMessages.innerHTML = '<div class="alert error">Erreur lors du chargement des messages</div>';
    }
  }

  // Afficher les messages
  function renderMessages(messages) {
    if (messages.length === 0) {
      chatMessages.innerHTML = `
        <div class="empty-state">
          <p>📭 Aucun message pour le moment</p>
          <p style="font-size:14px;">Envoyez un message pour démarrer la conversation</p>
        </div>
      `;
      return;
    }

    chatMessages.innerHTML = '';
    
    // Inverser l'ordre pour afficher du plus ancien au plus récent
    messages.reverse().forEach(msg => {
      const messageEl = document.createElement('div');
      const isSent = msg.sender_email === session.email;
      messageEl.className = `message ${isSent ? 'sent' : 'received'}`;
      
      const time = new Date(msg.created_at).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      });
      
      const date = new Date(msg.created_at).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short'
      });
      
      messageEl.innerHTML = `
        ${!isSent ? `<div class="message-sender">${msg.sender_role === 'ramasseur' || msg.sender_role === 'admin' ? '🚛 Services de collecte' : '👤 ' + msg.sender_email}</div>` : ''}
        <div class="message-bubble">${escapeHtml(msg.message)}</div>
        <div class="message-time">${date} à ${time}</div>
      `;
      
      chatMessages.appendChild(messageEl);
    });

    // Scroll vers le bas
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // Échapper le HTML pour éviter les injections XSS
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Envoyer un message
  async function sendMessage() {
    const message = messageInput.value.trim();
    
    if (!message) {
      return;
    }

    sendBtn.disabled = true;
    messageInput.disabled = true;

    try {
      const response = await fetch(`${API_BASE}/backend/send_chat_message.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          message: message,
          recipient_role: session.role === 'admin' ? 'citizen' : 'admin'
        })
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || 'Erreur lors de l\'envoi');
      }

      messageInput.value = '';
      await loadMessages();
    } catch (error) {
      console.error('Erreur d\'envoi:', error);
      if (error.message === 'Failed to fetch') {
        alert('❌ Erreur de connexion au serveur.\n\nVérifiez que :\n1. Le serveur PHP est démarré sur http://127.0.0.1:8000\n2. Votre connexion réseau fonctionne\n3. Utilisez http://127.0.0.1:8000/test_connection.html pour tester');
      } else {
        alert('❌ Erreur: ' + error.message);
      }
    } finally {
      sendBtn.disabled = false;
      messageInput.disabled = false;
      messageInput.focus();
    }
  }

  // Événements
  sendBtn.addEventListener('click', sendMessage);
  
  messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // Rafraîchir les messages toutes les 5 secondes
  refreshInterval = setInterval(loadMessages, 5000);

  // Nettoyer l'intervalle lors de la fermeture
  window.addEventListener('beforeunload', () => {
    if (refreshInterval) {
      clearInterval(refreshInterval);
    }
  });

  // Charger les messages au démarrage
  await loadMessages();
  Loading.hide();
  messageInput.focus();
})();
