import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  loginRessources,
  registerRessources,
  setTokenRessources,
} from "@/lib/api/ressources_api";
import { tt } from '@/i18n/translate';

const CLE_STOCKAGE = "rh_manager.ressources.token";

interface AuthRessourcesValue {
  token: string | null;
  connecte: boolean;
  connexion: (email: string, password: string) => Promise<void>;
  inscription: (email: string, password: string, nom: string) => Promise<void>;
  deconnexion: () => void;
}

const AuthRessourcesContext = createContext<AuthRessourcesValue | null>(null);

export function AuthRessourcesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [token, setToken] = useState<string | null>(() =>
    typeof window === "undefined" ? null : localStorage.getItem(CLE_STOCKAGE),
  );

  // Synchronise le module API avec le token courant.
  useEffect(() => {
    setTokenRessources(token);
    if (token) localStorage.setItem(CLE_STOCKAGE, token);
    else localStorage.removeItem(CLE_STOCKAGE);
  }, [token]);

  const connexion = useCallback(async (email: string, password: string) => {
    const r = await loginRessources({ email, password });
    setToken(r.access_token);
  }, []);

  const inscription = useCallback(
    async (email: string, password: string, nom: string) => {
      const r = await registerRessources({ email, password, nom });
      setToken(r.access_token);
    },
    [],
  );

  const deconnexion = useCallback(() => setToken(null), []);

  const value = useMemo(
    () => ({ token, connecte: !!token, connexion, inscription, deconnexion }),
    [token, connexion, inscription, deconnexion],
  );

  return (
    <AuthRessourcesContext.Provider value={value}>
      {children}
    </AuthRessourcesContext.Provider>
  );
}

export function useAuthRessources(): AuthRessourcesValue {
  const ctx = useContext(AuthRessourcesContext);
  if (!ctx) {
    throw new Error(
      tt("useAuthRessources doit être utilisé dans <AuthRessourcesProvider>"),
    );
  }
  return ctx;
}