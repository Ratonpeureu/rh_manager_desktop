import React, { createContext, useContext } from 'react';
interface User {
  prenom: string;
  nom: string;
  email: string;
  email_interne?: string;
}
interface AuthContextType {
  slug: string;
  user: User | null;
  logout: () => void;
}
const AuthContext = createContext<AuthContextType | null>(null);
export function AuthProvider({ children }: {children: React.ReactNode;}) {
  const value = {
    slug: 'demo',
    user: {
      prenom: 'Fatou',
      nom: 'Diop',
      email: 'fatou.diop.perso@gmail.com',
      email_interne: 'fatou.diop@entreprise.sn'
    },
    logout: () => console.log('Logout clicked in demo')
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}