import React, { createContext, useContext } from 'react';
import { useFetch } from '../lib/useFetch';
interface AppDataContextType {
  pendingForms: any[];
  pendingFormsLoading: boolean;
}
const AppDataContext = createContext<AppDataContextType | null>(null);
export function AppDataProvider({ children }: {children: React.ReactNode;}) {
  const { data: pendingForms, loading: pendingFormsLoading } = useFetch<any[]>(
    '/forms/pending',
    []
  );
  return (
    <AppDataContext.Provider
      value={{
        pendingForms: pendingForms || [],
        pendingFormsLoading
      }}>
      
      {children}
    </AppDataContext.Provider>);

}
export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
}