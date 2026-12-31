
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { supabase } from "../lib/supabase";
import BoutonJoueur from "../components/BoutonJoueur";
import { calculerScore } from "../utils/calculerScore";

function SuiviPartie() {
  const { code } = useParams();

  const [partie, setPartie] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [afficherFin, setAfficherFin] = useState(false);
  const [veille, setVeille] = useState("inactive");

  // Maintenir l'écran allumé
  useEffect(() => {
    if (!partie || partie.statut === "terminee") return;

    let actif = true;
    let verrou = null;

    if (!("wakeLock" in navigator)) {
      setVeille("indisponible");
      return;
    }

    async function activer() {
      if (!actif || document.visibilityState !== "visible" || verrou) return;

      try {
        const nouveau = await navigator.wakeLock.request("screen");

        if (!actif || document.visibilityState !== "visible") {
          await nouveau.release();
          return;
        }

        verrou = nouveau;

        nouveau.addEventListener("release", () => {
          if (verrou === nouveau) verrou = null;
          if (actif) setVeille("inactive");
        });

        setVeille("active");
      } catch {
        if (actif) setVeille("inactive");
      }
    }

    function visibilite() {
      if (document.visibilityState === "visible") activer();
    }

    activer();
    document.addEventListener("visibilitychange", visibilite);

    return () => {
      actif = false;
      document.removeEventListener("visibilitychange", visibilite);
      verrou?.release();
    };
  }, [Boolean(partie && partie.statut !== "terminee")]);

  // Charger et actualiser la partie
  useEffect(() => {
    let actif = true;

    async function chargerPartie() {
      const { data, error } = await supabase.rpc("suivre_partie", {
        p_code: code,
      });

      if (!actif) return;

      if (error || !data) {
        console.error(error);
        setErreur("Partie introuvable. Vérifie le code.");
        setPartie(null);
      } else {
        setPartie(data);
        setErreur("");
      }

      setChargement(false);
    }

    chargerPartie();

    const intervalle = setInterval(chargerPartie, 2000);

    return () => {
      actif = false;
      clearInterval(intervalle);
    };
  }, [code]);

  // Afficher automatiquement la fin de partie
  useEffect(() => {
    if (partie?.statut === "terminee") {
      setAfficherFin(true);
    }
  }, [partie?.statut]);

  // Chargement
  if (chargement) {
    return (
      <main className="suivi-partie suivi-page-entree">
        <div className="suivi-chargement">
          <div className="suivi-spinner" />
          <p>Chargement de la partie...</p>
        </div>
      </main>
    );
  }

  // Erreur
  if (erreur || !partie) {
    return (
      <main className="suivi-partie suivi-page-entree">
        <h1>Impossible de rejoindre la partie</h1>
        <p className="auth-erreur">{erreur}</p>
        <Link to="/rejoindre-partie">Réessayer</Link>
      </main>
    );
  }

  const manches = partie.manches || [];
  const joueurs = partie.joueurs || [];
  const cartes = partie.cartes || [];
  const confirmations = partie.confirmations || [];

  const mancheActuelle = manches[manches.length - 1];

  // Calcul du classement
  const classement = joueurs
    .map((joueur) => {
      let total = 0;
      let scoreManche = 0;

      manches.forEach((manche) => {
        const cartesManche = cartes.filter(
          (carte) =>
            carte.partie_joueur_id === joueur.id &&
            carte.manche_id === manche.id
        );
        const score = calculerScore(
          cartesManche,
          partie.version || "classique"
        ).score;

        total += score;

        if (manche.id === mancheActuelle?.id) {
          scoreManche = score;
        }
      });

      const confirmation = confirmations.find(
        (c) =>
          c.manche_id === mancheActuelle?.id &&
          c.partie_joueur_id === joueur.id &&
          c.confirme
      );

      return {
        ...joueur,
        total,
        scoreManche,
        restant: Math.max(0, 200 - total),
        confirme: Boolean(confirmation),
      };
    })
    .sort((a, b) => b.total - a.total);

  return (
    <main
      className={`suivi-partie suivi-page-entree ${
        partie.version === "vengeance" ? "theme-vengeance" : ""
      }`}
    >
      {/* Fenêtre de fin de partie */}
      {partie.statut === "terminee" && afficherFin && (
        <div className="fenetre-fin-overlay">
          <section className="fenetre-fin-contenu suivi-fin-anime">

            <div className="fin-animation">🏆</div>

            <span className="fin-surtitre">
              PARTIE TERMINÉE
            </span>

            <h1>Bravo {classement[0]?.nom} !</h1>

            <p className="fin-message">
              La partie est terminée. Voici le classement final !
            </p>

            <div className="fin-gagnant">
              <span>🥇 Grand gagnant</span>

              <h2>{classement[0]?.nom}</h2>

              <strong>
                {classement[0]?.total} points
              </strong>
            </div>

            <div className="fin-podium">
              {classement.slice(0, 3).map((joueur, index) => (
                <div
                  className="fin-podium-joueur"
                  key={joueur.id}
                  style={{
                    animationDelay: `${index * 150}ms`,
                  }}
                >
                  <span>
                    {["🥇", "🥈", "🥉"][index]}
                  </span>

                  <strong>{joueur.nom}</strong>

                  <small>{joueur.total} pts</small>
                </div>
              ))}
            </div>

            <button
              className="bouton-demarrer"
              onClick={() => setAfficherFin(false)}
            >
              Voir le classement final
            </button>

          </section>
        </div>
      )}

      {/* En-tête */}
      <header className="suivi-entete">
        <Link to="/" className="logo">
          <span className="logo-icone">7</span>
          <span>
            Flip<span className="logo-violet">7</span>
          </span>
        </Link>

        <span className="badge-spectateur">
          Spectateur
        </span>
      </header>

      {/* Présentation */}
      <section className="suivi-presentation">
        <span className="surtitre">
          SUIVI DE PARTIE{" "}
          {partie.version === "vengeance" && "• VENGEANCE"}
        </span>

        <h1>Partie {partie.code}</h1>

        <p>
          {partie.statut === "terminee"
            ? "Cette partie est terminée."
            : `Manche ${mancheActuelle?.numero || 1}`}
        </p>
      </section>

      {/* Classement */}
      <section className="suivi-compact-classement">
        <div className="flex items-center justify-between">
          <h2>Classement</h2>

          <span className="text-lg text-gray-600">
            Objectif : 200 pts
          </span>
        </div>

        <div
          className="suivi-liste-anime"
          aria-live="polite"
          aria-relevant="additions text"
        >
{classement.map((joueur, index) => {
  const objectifDepasse = joueur.total > 200;

  return (
    <div
      key={joueur.id}
      className={`suivi-joueur-anime ${
        objectifDepasse ? "joueur-objectif-depasse" : ""
      }`}
      style={{ animationDelay: `${index * 70}ms` }}
    >
      {objectifDepasse && (
        <>
          <div className="banniere-objectif">
            🏆 OBJECTIF DÉPASSÉ !
          </div>

          <div className="confettis-joueur" aria-hidden="true">
            {Array.from({ length: 20 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
        </>
      )}

      <BoutonJoueur
        joueur={joueur}
        confirme={joueur.confirme}
        compact
      />
    </div>
  );
})}
        </div>
      </section>

      {/* Actualisation */}
      <p className="suivi-actualisation">
        <span className="suivi-point-actif suivi-point-anime" />
        Actualisation automatique
      </p>

      {partie.statut !== "terminee" && (
        <p className="text-sm text-gray-600">
          {veille === "active"
            ? "☀ Écran maintenu allumé"
            : "Le maintien de l’écran allumé n’est pas actif."}
        </p>
      )}
    </main>
  );
}

export default SuiviPartie;
