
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

  // Garder l'écran allumé uniquement pendant le suivi d'une partie active.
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

    // Actualiser automatiquement les données
    const intervalle = setInterval(chargerPartie, 2000);

    return () => {
      actif = false;
      clearInterval(intervalle);
    };
  }, [code]);

  useEffect(() => {
  if (partie?.statut === "terminee") {
    setAfficherFin(true);
  }
}, [partie?.statut]);

  if (chargement) {
    return (
      <main className="suivi-partie">
        <p>Chargement de la partie...</p>
      </main>
    );
  }

  if (erreur || !partie) {
    return (
      <main className="suivi-partie">
        <h1>Impossible de rejoindre la partie</h1>
        <p className="auth-erreur">{erreur}</p>
        <Link to="/rejoindre-partie">
          Réessayer
        </Link>
      </main>
    );
  }

  const manches = partie.manches || [];
  const joueurs = partie.joueurs || [];
  const cartes = partie.cartes || [];
  const confirmations = partie.confirmations || [];

  const mancheActuelle = manches[manches.length - 1];

  const classement = joueurs.map((joueur) => {
    let total = 0;
    let scoreManche = 0;

    manches.forEach((manche) => {
      const cartesManche = cartes.filter(
        (carte) =>
          carte.partie_joueur_id === joueur.id &&
          carte.manche_id === manche.id
      );

      const score = calculerScore(cartesManche, partie.version || "classique").score;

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
  }).sort((a, b) => b.total - a.total);

  return (
    <main className={`suivi-partie ${partie.version === "vengeance" ? "theme-vengeance" : ""}`}>


        {partie.statut === "terminee" && afficherFin && (
        <div className="fenetre-fin-overlay">
            <section className="fenetre-fin-contenu">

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
                <div className="fin-podium-joueur" key={joueur.id}>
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

      <section className="suivi-presentation">
        <span className="surtitre">
          SUIVI DE PARTIE {partie.version === "vengeance" && "• VENGEANCE"}
        </span>

        <h1>Partie {partie.code}</h1>

        <p>
          {partie.statut === "terminee"
            ? "Cette partie est terminée."
            : `Manche ${mancheActuelle?.numero || 1}`}
        </p>
      </section>

      <section className="suivi-compact-classement">
        <div className="flex items-center justify-between"><h2>Classement</h2><span className="text-lg text-gray-600">Objectif : 200 pts</span></div>
        {classement.map(joueur => <BoutonJoueur key={joueur.id} joueur={joueur} confirme={joueur.confirme} compact />)}
      </section>

      <p className="suivi-actualisation">
        <span className="suivi-point-actif" />
        Actualisation automatique
      </p>
      {partie.statut !== "terminee" && <p className="text-sm text-gray-600">{veille === "active" ? "☀ Écran maintenu allumé" : "Le maintien de l’écran allumé n’est pas actif."}</p>}
    </main>
  );
}

export default SuiviPartie;
