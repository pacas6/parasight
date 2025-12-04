import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {

  const [user, setUser] = useState(null);
  const [initializing] = useState(false);

  const login = async (email, password) => {
    // Substitua a URL abaixo pelo endpoint real da sua API de login
    const response = await fetch('SEU_ENDPOINT_DE_LOGIN_AQUI', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      throw new Error('Falha no login');
    }

    const data = await response.json();

    const userData = {
      name: data.name || '',
      email: data.email || email,
    };

    setUser(userData);
    return userData;
  };

  const register = async (email, password) => {
    // Placeholder para registro via API, se necessário no futuro
    return Promise.resolve();
  };

  const logout = async () => {
    setUser(null);
    return Promise.resolve();
  };

  const value = { user, initializing, login, register, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
};
