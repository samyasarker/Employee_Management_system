import React, { useEffect, useState } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import { tokenStorage } from './api/client';
import { getCurrentUser, logoutUser } from './api/ems';

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        setCheckingAuth(false);
        return;
      }

      try {
        const me = await getCurrentUser();
        setUser(me);
      } catch {
        tokenStorage.clear();
        setUser(null);
      } finally {
        setCheckingAuth(false);
      }
    };

    restoreSession();

    const handleForcedLogout = () => {
      setUser(null);
    };
    window.addEventListener('auth:logout', handleForcedLogout);
    return () => window.removeEventListener('auth:logout', handleForcedLogout);
  }, []);

  const handleLogout = async () => {
    try {
      await logoutUser(tokenStorage.getRefreshToken());
    } catch {
      // Clear local session even if server logout fails
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  };

  if (checkingAuth) {
    return (
      <div className="login-wrapper">
        <p className="subtitle">Loading...</p>
      </div>
    );
  }

  return (
    <div>
      {user ? (
        <Dashboard user={user} onLogout={handleLogout} />
      ) : (
        <Login onLoginSuccess={setUser} />
      )}
    </div>
  );
}

export default App;
