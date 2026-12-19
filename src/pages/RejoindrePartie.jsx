
import { useState } from "react";
import { Link, useNavigate } from "react-router";

function RejoindrePartie() {
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState("");
  const navigate = useNavigate();

  function rejoindre(e) {
    e.preventDefault();

    const codeNormalise = code.trim().toUpperCase();

    if (codeNormalise.length !== 6) {
      setErreur("Le code doit contenir 6 caractères.");
      return;
    }

    navigate(`/suivi/${codeNormalise}`);
  }

  return (
    <main className="rejoindre-partie">
      <Link to="/" className="logo">
        <span className="logo-icone">7</span>
        <span>
          Flip<span className="logo-violet">7</span>
        </span>
      </Link>

      <section className="rejoindre-contenu">
        <span className="surtitre">MODE SPECTATEUR</span>

        <h1>Suivre une partie</h1>

        <p>
          Entre le code à 6 caractères fourni par le maître du jeu
          pour consulter les scores en direct.
        </p>

        <form onSubmit={rejoindre}>
          <label htmlFor="code-partie">Code de la partie</label>

          <input
            id="code-partie"
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              setErreur("");
            }}
            placeholder="Ex. ABC123"
            maxLength={6}
            autoComplete="off"
          />

          {erreur && <p className="auth-erreur">{erreur}</p>}

          <button type="submit" className="bouton-demarrer">
            Suivre la partie
          </button>
        </form>
      </section>
    </main>
  );
}

export default RejoindrePartie;
