import { createContext, useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('sams_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('sams_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('sams_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('sams_token');
    localStorage.removeItem('sams_user');
    setToken(null);
    setUser(null);
  }, []);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('sams_token', nextToken);
    localStorage.setItem('sams_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      if (!token) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const res = await authService.getMe();
        if (isMounted && res?.data?.user) {
          setUser(res.data.user);
          localStorage.setItem('sams_user', JSON.stringify(res.data.user));
        }
      } catch {
        if (isMounted) {
          clearSession();
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    verifySession();

    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);

    return () => {
      isMounted = false;
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [token, clearSession]);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    const { token: newToken, user: loggedUser } = res.data;
    persistSession(newToken, loggedUser);
    return res;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    const { token: newToken, user: createdUser } = res.data;
    persistSession(newToken, createdUser);
    return res;
  };

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
