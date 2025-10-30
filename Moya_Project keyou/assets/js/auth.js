(function() {
  const SESSION_KEY = 'ecocollect_session_v1';
  const USERS = [
    { email: 'admin@ecocollect.com', password: 'password', role: 'admin' },
    { email: 'citizen@ecocollect.com', password: 'password', role: 'citizen' },
  ];

  const API_BASE = 'http://127.0.0.1:8000';

  function saveSession(session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  window.Auth = {
    signIn(email, password) {
      return (async () => {
        try {
          const res = await fetch(API_BASE + '/backend/login.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email, password })
          });
          if (!res.ok) throw new Error('CredentialsSignin');
          const data = await res.json();
          const mappedRole = data.role === 'ramasseur' ? 'admin' : (data.role === 'citoyen' ? 'citizen' : data.role);
          const session = { email: data.email, role: mappedRole };
          saveSession(session);
          return session;
        } catch (e) {
          const user = USERS.find(u => u.email === email && u.password === password);
          if (!user) throw new Error('CredentialsSignin');
          const session = { email: user.email, role: user.role };
          saveSession(session);
          return session;
        }
      })();
    },
    signOut() {
      return (async () => {
        try {
          await fetch(API_BASE + '/backend/logout.php', { method: 'POST', credentials: 'include' });
        } catch {}
        try { localStorage.removeItem(SESSION_KEY); } catch {}
      })();
    },
    getSession() {
      return (async () => {
        try {
          const res = await fetch(API_BASE + '/backend/session.php', { credentials: 'include' });
          if (res.ok) {
            const data = await res.json();
            if (data && data.email) {
              const mappedRole = data.role === 'ramasseur' ? 'admin' : (data.role === 'citoyen' ? 'citizen' : data.role);
              const session = { email: data.email, role: mappedRole };
              saveSession(session);
              return session;
            }
          }
        } catch {}
        return loadSession();
      })();
    },
    requireRole(roles) {
      const s = loadSession();
      if (!s) return false;
      if (!roles) return true;
      return roles.includes(s.role);
    }
  };
})();
