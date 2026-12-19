import { useEffect, useState } from "react";
import { Link } from "react-router";
import "../App.css";

import BoutonDeconnexion from "../components/BoutonDeconnexion";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

function Accueil() {
  const { utilisateur } = useAuth();

  const [parties, setParties] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  const nom = utilisateur?.user_metadata?.nom || "Maître du jeu";

  useEffect(() => {
    async function chargerParties() {
      if (!utilisateur) return;

      const { data, error } = await supabase
        .from("parties")
        .select("id, code, statut, cree_le")
        .eq("maitre_id", utilisateur.id)
        .order("cree_le", { ascending: false })
        .limit(5);

      if (error) {
        setErreur("Impossible de charger les parties.");
        console.error(error);
      } else {
        setParties(data || []);
      }

      setChargement(false);
    }

    chargerParties();
  }, [utilisateur]);

  return (
    <main className="accueil">
      <header className="entete">
        <Link to="/" className="logo">
          <span className="logo-icone">7</span>
          <span>
            Flip<span className="logo-violet">7</span>
          </span>
        </Link>

        {utilisateur && <BoutonDeconnexion />}
      </header>

      <section className="presentation">
        <span className="surtitre">
          ESPACE DU MAÎTRE DU JEU
        </span>

        <h1>
          Bonjour,
          <br />
          <span>{nom} !</span>
        </h1>

        <p>
          Prêt pour une nouvelle partie? Gère tes joueurs,
          démarre une partie et garde un œil sur tes scores.
        </p>
      </section>

      <section className="actions">
        <Link
          to="/creer-partie"
          className="carte-action principale"
        >
          <span className="icone-action">＋</span>

          <span className="texte-action">
            <strong>Créer une partie</strong>
            <small>Démarrer une nouvelle partie</small>
          </span>

          <span className="fleche">→</span>
        </Link>

        <Link
          to="/joueurs"
          className="carte-action secondaire"
        >
          <span className="icone-action">♙</span>

          <span className="texte-action">
            <strong>Mes joueurs</strong>
            <small>Gérer ma liste de joueurs</small>
          </span>

          <span className="fleche">→</span>
        </Link>

        <Link
          to="/rejoindre-partie"
          className="carte-action secondaire"
        >
          <span className="icone-action">👁</span>

          <span className="texte-action">
            <strong>Suivre une partie</strong>
            <small>Rejoindre avec un code</small>
          </span>

          <span className="fleche">→</span>
        </Link>
      </section>

      <section className="parties-recentes">
        <div className="parties-titre">
          <h2>Mes parties récentes</h2>
          <span>{parties.length} partie(s)</span>
        </div>

        {chargement && <p>Chargement des parties...</p>}

        {erreur && <p className="auth-erreur">{erreur}</p>}

        {!chargement && !erreur && parties.length === 0 && (
          <div className="aucune-partie">
            <p>Tu n'as pas encore créé de partie.</p>
            <small>Ta première partie apparaîtra ici!</small>
          </div>
        )}

        {!chargement && parties.length > 0 && (
          <div className="liste-parties">
            {parties.map((partie) => (
              <Link
                to={`/partie/${partie.id}`}
                className="element-partie"
                key={partie.id}
                style={{ textDecoration: "none" }}
              >
                <div>
                  <strong>Partie {partie.code}</strong>
                  <small>
                    {new Date(partie.cree_le).toLocaleDateString("fr-CA")}
                  </small>
                </div>

                <span
                  className={
                    partie.statut === "en_cours"
                      ? "statut-partie en-cours"
                      : "statut-partie terminee"
                  }
                >
                  {partie.statut === "en_cours" ? "En cours" : "Terminée"}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <footer>
        <p>Flip 7 Score Tracker · Une partie à la fois.</p>
      </footer>
    </main>
  );
}

export default Accueil;