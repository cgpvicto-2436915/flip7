
import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    let evenementAuthentificationRecu = false;
    let actif = true;

    // Écouter les changements avant de récupérer la session
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nouvelleSession) => {
      evenementAuthentificationRecu = true;

      if (actif) {
        setSession(nouvelleSession);
        setChargement(false);
      }
    });

    // Récupérer la session initiale
    async function chargerSession() {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error("Erreur de récupération de session :", error);
      }

      // Ne pas écraser une session plus récente reçue par l'écouteur
      if (actif && !evenementAuthentificationRecu) {
        setSession(data?.session ?? null);
        setChargement(false);
      }
    }

    chargerSession();

    return () => {
      actif = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        utilisateur: session?.user ?? null,
        chargement,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
