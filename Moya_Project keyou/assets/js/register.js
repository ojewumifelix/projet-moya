(function() {
  const API_BASE = 'http://127.0.0.1:8000';

  const form = document.getElementById('registerForm');
  const isAdmin = document.getElementById('isAdmin');
  const adminKeyWrap = document.getElementById('adminKeyWrap');
  const errorBox = document.getElementById('error');

  isAdmin.addEventListener('change', () => {
    adminKeyWrap.style.display = isAdmin.checked ? 'block' : 'none';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('hidden');
    const nom = document.getElementById('nom').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const adminKey = document.getElementById('adminKey').value.trim();

    const payload = {
      nom,
      email,
      mot_de_passe: password,
      role: isAdmin.checked ? 'ramasseur' : 'citoyen',
      admin_key: isAdmin.checked ? adminKey : ''
    };

    try {
      const res = await fetch(API_BASE + '/backend/register.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const errorMessage = err.message || err.error || 'Erreur lors de l\'inscription';
        throw new Error(errorMessage);
      }
      const user = await res.json();
      // Auto-login client session mapping
      const mappedRole = user.role === 'ramasseur' ? 'admin' : (user.role === 'citoyen' ? 'citizen' : user.role);
      const session = { email: user.email, role: mappedRole };
      try { localStorage.setItem('ecocollect_session_v1', JSON.stringify(session)); } catch {}
      window.location.href = mappedRole === 'admin' ? './dashboard.html' : './map.html';
    } catch (e) {
      console.error('Erreur d\'inscription:', e);
      let errorMessage = 'Erreur d\'inscription. Vérifiez que le serveur backend est démarré.';
      if (e.message) {
        if (e.message.includes('Failed to fetch') || e.message.includes('NetworkError')) {
          errorMessage = 'Impossible de contacter le serveur. Assurez-vous que le serveur PHP est démarré sur le port 8000.';
        } else {
          errorMessage = e.message;
        }
      }
      errorBox.textContent = errorMessage;
      errorBox.classList.remove('hidden');
    }
  });
})();
