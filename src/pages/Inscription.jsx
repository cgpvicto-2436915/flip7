import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { supabase } from "../lib/supabase";

function Inscription() {
  const [nom, setNom] = useState("");
  const [courriel, setCourriel] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(false);

  const navigate = useNavigate();

  async function inscrire(e) {
    e.preventDefault();
    setErreur("");
    setMessage("");
    setChargement(true);

    const { data, error } = await supabase.auth.signUp({
      email: courriel,
      password: motDePasse,
      options: {
        data: { nom },
      },
    });

    setChargement(false);

    if (error) {
      setErreur(error.message);
      return;
    }

    if (data.session) {
      navigate("/");
    } else {
      setMessage("Compte créé! Vérifie tes courriels pour confirmer ton inscription.");
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-carte">
        <div className="auth-logo">F7</div>

        <h1>Créer un compte</h1>
        <p className="auth-description">
          Crée ton compte pour organiser tes parties de Flip 7.
        </p>

        <form className="auth-form" onSubmit={inscrire}>
          <div className="auth-champ">
            <label htmlFor="nom">Nom</label>
            <input
              id="nom"
              type="text"
              placeholder="Ton nom"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              required
            />
          </div>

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
              placeholder="Minimum 6 caractères"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              minLength={6}
              required
            />
          </div>

          {erreur && <p className="auth-erreur">{erreur}</p>}
          {message && <p className="auth-message">{message}</p>}

          <button
            className="auth-bouton"
            type="submit"
            disabled={chargement}
          >
            {chargement ? "Création du compte..." : "Créer mon compte"}
          </button>
        </form>

        <p className="auth-pied">
          Tu as déjà un compte? <Link to="/connexion">Se connecter</Link>
        </p>
      </div>
    </main>
  );
}

export default Inscription;