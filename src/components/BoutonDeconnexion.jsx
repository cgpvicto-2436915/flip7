import { useNavigate } from "react-router";
import { supabase } from "../lib/supabase";

function BoutonDeconnexion() {
  const navigate = useNavigate();

  async function deconnecter() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Erreur de déconnexion :", error.message);
      return;
    }

    navigate("/connexion");
  }

  return (
    <button
      className="bouton-deconnexion"
      onClick={deconnecter}
    >
      Se déconnecter
    </button>
  );
}

export default BoutonDeconnexion;