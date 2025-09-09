import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/auth';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('auracare_token');
      if (token) {
        // On initial load, fetch user data from the token
        const response = await authService.getCurrentUser();
        if (response && response.data && response.data.user) {
          setUser(response.data.user);
        }
      }
    } catch (error) {
      // If token is invalid or fetching fails, clear it
      localStorage.removeItem('auracare_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials) => {
    try {
      const response = await authService.login(credentials);
      const { user, token } = response.data;

      localStorage.setItem('auracare_token', token);
      setUser(user);

      return response.data; // Return the data object from authService.login
    } catch (error) {
      throw error;
    }
  };

  const register = async (userData) => {
    try {
      const response = await authService.register(userData);
      const { user, token } = response.data;

      localStorage.setItem('auracare_token', token);
      setUser(user);

      return response.data; // Return the data object from authService.register
    } catch (error) {
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('auracare_token');
    setUser(null);
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    checkAuthStatus,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};