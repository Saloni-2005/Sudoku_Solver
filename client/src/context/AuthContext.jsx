import { createContext, useContext, useEffect, useState } from 'react';
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/authService';

// AuthContext shares the logged-in user state and auth actions across all pages.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if the user already has a valid HttpOnly cookie when the app loads
  useEffect(() => {
    async function checkAuthStatus() {
      try {
        const data = await getCurrentUser();
        setUser(data.user);
      } catch (error) {
        // 401 simply means the visitor is not logged in yet
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    checkAuthStatus();
  }, []);

  async function register(formData) {
    const data = await registerUser(formData);
    setUser(data.user);
    return data;
  }

  async function login(credentials) {
    const data = await loginUser(credentials);
    setUser(data.user);
    return data;
  }

  async function logout() {
    await logoutUser();
    setUser(null);
  }

  const value = {
    user,
    loading,
    register,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
