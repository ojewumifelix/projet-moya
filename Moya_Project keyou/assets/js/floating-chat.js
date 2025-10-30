// Système de chat flottant pour communication citoyen-admin
(async function() {
  const API_BASE = 'http://127.0.0.1:8000';
  let isOpen = false;
  let refreshInterval;
  
  // Vérifier si l'utilisateur est connecté
  const session = await Auth.getSession();
  if (!session) return; // Ne pas afficher le chat si non connecté
  
  // Créer le widget de chat flottant
  const chatWidget = document.createElement('div');
  chatWidget.id = 'floatingChat';
  chatWidget.innerHTML = `
    <style>
      #floatingChat {
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 9999;
        font-family: 'PT Sans', sans-serif;
      }
      
      #chatButton {
        width: 60px;
        height: 60px;
        border-radius: 50%;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border: none;
        color: white;
        font-size: 28px;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.2s;
        position: relative;
      }
      
      #chatButton:hover {
        transform: scale(1.1);
      }
      
      #chatButton .badge {
        position: absolute;
        top: -5px;
        right: -5px;
        background: #ef4444;
        color: white;
        font-size: 12px;
        padding: 3px 7px;
        border-radius: 12px;
        font-weight: bold;
        display: none;
      }
      
      #chatButton.has-unread .badge {
        display: block;
        animation: pulse 2s infinite;
      }
      
      @keyframes pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.1); }
      }
      
      #chatWindow {
        position: fixed;
        bottom: 90px;
        right: 20px;
        width: 380px;
        max-width: calc(100vw - 40px);
        height: 500px;
        max-height: calc(100vh - 120px);
        background: white;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.2);
        display: none;
        flex-direction: column;
        overflow: hidden;
      }
      
      #chatWindow.open {
        display: flex;
        animation: slideUp 0.3s ease-out;
      }
      
      @keyframes slideUp {
        from {
          opacity: 0;
          transform: translateY(20px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      
      #chatWindowHeader {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      
      #chatWindowHeader h3 {
        margin: 0;
        font-size: 18px;
      }
      
      #chatWindowHeader button {
        background: none;
        border: none;
        color: white;
        font-size: 24px;
        cursor: pointer;
        padding: 0;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      
      #chatWindowMessages {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        background: #f9fafb;
      }
      
      .chat-message {
        margin-bottom: 12px;
        display: flex;
        flex-direction: column;
      }
      
      .chat-message.sent {
        align-items: flex-end;
      }
      
      .chat-message.received {
        align-items: flex-start;
      }
      
      .chat-message-sender {
        font-size: 11px;
        color: #666;
        margin-bottom: 4px;
        padding: 0 8px;
      }
      
      .chat-message-bubble {
        max-width: 75%;
        padding: 10px 14px;
        border-radius: 16px;
        word-wrap: break-word;
        font-size: 14px;
        line-height: 1.4;
      }
      
      .chat-message.sent .chat-message-bubble {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border-bottom-right-radius: 4px;
      }
      
      .chat-message.received .chat-message-bubble {
        background: white;
        color: #333;
        border: 1px solid #e5e7eb;
        border-bottom-left-radius: 4px;
      }
      
      .chat-message-time {
        font-size: 10px;
        color: #999;
        margin-top: 4px;
        padding: 0 8px;
      }
      
      #chatWindowInput {
        padding: 16px;
        border-top: 1px solid #e5e7eb;
        background: white;
        display: flex;
        gap: 8px;
      }
      
      #chatWindowInput input {
        flex: 1;
        padding: 10px 14px;
        border: 1px solid #e5e7eb;
        border-radius: 20px;
        font-size: 14px;
        outline: none;
        font-family: 'PT Sans', sans-serif;
      }
      
      #chatWindowInput input:focus {
        border-color: #667eea;
      }
      
      #chatWindowInput button {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border: none;
        color: white;
        padding: 10px 20px;
        border-radius: 20px;
        cursor: pointer;
        font-size: 14px;
        font-weight: bold;
        transition: opacity 0.2s;
      }
      
      #chatWindowInput button:hover {
        opacity: 0.9;
      }
      
      #chatWindowInput button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      
      .chat-empty {
        text-align: center;
        color: #999;
        padding: 40px 20px;
      }
      
      @media (max-width: 480px) {
        #chatWindow {
          width: calc(100vw - 40px);
          height: calc(100vh - 120px);
        }
      }
    </style>
    
    <button id="chatButton" title="Discuter avec les services de collecte">
      💬
      <span class="badge">0</span>
    </button>
    
    <div id="chatWindow">
      <div id="chatWindowHeader">
        <h3>💬 Support</h3>
        <button id="closeChatBtn">×</button>
      </div>
      <div id="chatWindowMessages"></div>
      <div id="chatWindowInput">
        <input type="text" id="chatInput" placeholder="Votre message..." />
        <button id="sendChatBtn">Envoyer</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(chatWidget);
  
  // Éléments
  const chatButton = document.getElementById('chatButton');
  const chatWindow = document.getElementById('chatWindow');
  const closeChatBtn = document.getElementById('closeChatBtn');
  const chatInput = document.getElementById('chatInput');
  const sendChatBtn = document.getElementById('sendChatBtn');
  const chatMessages = document.getElementById('chatWindowMessages');
  const badge = chatButton.querySelector('.badge');
  
  // Ouvrir/Fermer le chat
  chatButton.addEventListener('click', () => {
    isOpen = !isOpen;
    if (isOpen) {
      chatWindow.classList.add('open');
      loadMessages();
      if (refreshInterval) clearInterval(refreshInterval);
      refreshInterval = setInterval(loadMessages, 5000);
      chatInput.focus();
    } else {
      chatWindow.classList.remove('open');
      if (refreshInterval) clearInterval(refreshInterval);
    }
  });
  
  closeChatBtn.addEventListener('click', () => {
    isOpen = false;
    chatWindow.classList.remove('open');
    if (refreshInterval) clearInterval(refreshInterval);
  });
  
  // Charger les messages
  async function loadMessages() {
    try {
      const response = await fetch(`${API_BASE}/backend/get_chat_messages.php`, {
        credentials: 'include'
      });
      
      if (!response.ok) return;
      
      const messages = await response.json();
      renderMessages(messages);
      
      // Marquer les messages comme lus si le chat est ouvert
      if (isOpen && messages.length > 0) {
        updateUnreadCount();
      }
    } catch (error) {
      console.error('Erreur chargement messages:', error);
    }
  }
  
  // Afficher les messages
  function renderMessages(messages) {
    if (messages.length === 0) {
      chatMessages.innerHTML = '<div class="chat-empty">📭 Aucun message<br><small>Envoyez un message pour démarrer</small></div>';
      return;
    }
    
    chatMessages.innerHTML = '';
    messages.reverse().forEach(msg => {
      const messageDiv = document.createElement('div');
      const isSent = msg.sender_email === session.email;
      messageDiv.className = `chat-message ${isSent ? 'sent' : 'received'}`;
      
      const time = new Date(msg.created_at).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      });
      
      messageDiv.innerHTML = `
        ${!isSent ? `<div class="chat-message-sender">${msg.sender_role === 'ramasseur' || msg.sender_role === 'admin' ? '🚛 Services de collecte' : '👤 ' + msg.sender_email}</div>` : ''}
        <div class="chat-message-bubble">${escapeHtml(msg.message)}</div>
        <div class="chat-message-time">${time}</div>
      `;
      
      chatMessages.appendChild(messageDiv);
    });
    
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
  
  // Envoyer un message
  async function sendMessage() {
    const message = chatInput.value.trim();
    if (!message) return;
    
    sendChatBtn.disabled = true;
    chatInput.disabled = true;
    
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
        throw new Error('Erreur lors de l\'envoi');
      }
      
      chatInput.value = '';
      await loadMessages();
    } catch (error) {
      alert('❌ Erreur: ' + error.message);
    } finally {
      sendChatBtn.disabled = false;
      chatInput.disabled = false;
      chatInput.focus();
    }
  }
  
  sendChatBtn.addEventListener('click', sendMessage);
  chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      sendMessage();
    }
  });
  
  // Mettre à jour le compteur de messages non lus
  async function updateUnreadCount() {
    try {
      const response = await fetch(`${API_BASE}/backend/get_unread_count.php`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.count > 0) {
          badge.textContent = data.count > 99 ? '99+' : data.count;
          chatButton.classList.add('has-unread');
        } else {
          chatButton.classList.remove('has-unread');
        }
      }
    } catch (error) {
      console.error('Erreur compteur:', error);
    }
  }
  
  // Échapper le HTML
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
  
  // Mettre à jour le badge toutes les 10 secondes
  updateUnreadCount();
  setInterval(updateUnreadCount, 10000);
  
  // Nettoyer à la fermeture
  window.addEventListener('beforeunload', () => {
    if (refreshInterval) clearInterval(refreshInterval);
  });
})();
