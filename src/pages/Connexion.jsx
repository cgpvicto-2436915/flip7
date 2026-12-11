
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { supabase } from "../lib/supabase";

function Connexion() {
  const [courriel, setCourriel] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  const navigate = useNavigate();

  async function connecter(e) {
    e.preventDefault();
    setErreur("");
    setChargement(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: courriel,
      password: motDePasse,
    });

    setChargement(false);

    if (error) {
      setErreur("Courriel ou mot de passe incorrect.");
      return;
    }

    navigate("/");
  }

  return (
    <main className="auth-page">
      <div className="auth-carte">
        <div className="auth-logo">F7</div>

        <h1>Bon retour!</h1>

        <p className="auth-description">
          Connecte-toi pour gérer tes parties de Flip 7.
        </p>

        <form className="auth-form" onSubmit={connecter}>
          <div className="auth-champ">
            <label htmlFor="courriel">Adresse courriel</label>
            <input
              id="courriel"
              type="email"
              placeholder="exemple@courriel.com"
              value={courriel}
              onChange={(e) => setCourriel(e.target.value)}
              required
            />
          </div>

          <div className="auth-champ">
            <label htmlFor="motDePasse">Mot de passe</label>
            <input
              id="motDePasse"
              type="password"
              placeholder="Ton mot de passe"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              required
            />
          </div>

          {erreur && <p className="auth-erreur">{erreur}</p>}

          <button
            className="auth-bouton"
            type="submit"
            disabled={chargement}
          >
            {chargement ? "Connexion..." : "Se connecter"}
          </button>
        </form>

        <p className="auth-pied">
          Tu n'as pas de compte?{" "}
          <Link to="/inscription">Créer un compte</Link>
        </p>
      </div>
    </main>
  );
}

export default Connexion;