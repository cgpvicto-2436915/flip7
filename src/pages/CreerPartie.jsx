
import { useEffect, useState } from "react";
import { useNavigate, Link, useLocation } from "react-router";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import BoutonDeconnexion from "../components/BoutonDeconnexion";

function CreerPartie() {
  const { utilisateur } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [joueursDisponibles, setJoueursDisponibles] = useState([]);
  const [joueursSelectionnes, setJoueursSelectionnes] = useState([]);

  const [version, setVersion] = useState(location.state?.version || "classique");
  const [nomJoueur, setNomJoueur] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(true);
  const [creationEnCours, setCreationEnCours] = useState(false);

  // Filtrer les joueurs selon le texte recherché
  const joueursFiltres = joueursDisponibles.filter((joueur) =>
    joueur.nom.toLowerCase().includes(nomJoueur.trim().toLowerCase())
  );

  // Vérifier si le nom existe déjà
  const joueurExiste = joueursDisponibles.some(
    (joueur) =>
      joueur.nom.toLowerCase() === nomJoueur.trim().toLowerCase()
  );

  // Charger les joueurs enregistrés
  useEffect(() => {
    async function chargerJoueurs() {
      if (!utilisateur) return;

      const { data, error } = await supabase
        .from("joueurs")
        .select("id, nom")
        .eq("maitre_id", utilisateur.id)
        .order("nom", { ascending: true });

      if (error) {
        setErreur("Impossible de charger les joueurs.");
        console.error(error);
      } else {
        setJoueursDisponibles(data || []);
        if (location.state?.joueurs) setJoueursSelectionnes((data || []).filter(j => location.state.joueurs.includes(j.id)));
      }

      setChargement(false);
    }

    chargerJoueurs();
  }, [utilisateur]);

  // Sélectionner ou désélectionner un joueur
  function selectionnerJoueur(joueur) {
    const dejaSelectionne = joueursSelectionnes.some(
      (j) => j.id === joueur.id
    );

    if (dejaSelectionne) {
      setJoueursSelectionnes(
        joueursSelectionnes.filter((j) => j.id !== joueur.id)
      );
    } else {
      setJoueursSelectionnes([...joueursSelectionnes, joueur]);
    }

    setErreur("");
  }

  // Ajouter un nouveau joueur dans Supabase
  async function ajouterJoueur() {
    const nom = nomJoueur.trim();

    if (!nom) {
      setErreur("Veuillez entrer un nom.");
      return;
    }

    if (nom.length > 50) {
      setErreur("Le nom ne peut pas dépasser 50 caractères.");
      return;
    }

    const existe = joueursDisponibles.some(
      (joueur) => joueur.nom.toLowerCase() === nom.toLowerCase()
    );

    if (existe) {
      setErreur("Ce joueur existe déjà dans ta liste.");
      return;
    }

    setErreur("");

    const { data, error } = await supabase
      .from("joueurs")
      .insert({
        nom,
        maitre_id: utilisateur.id,
      })
      .select("id, nom")
      .single();

    if (error) {
      setErreur("Impossible d'ajouter le joueur.");
      console.error(error);
      return;
    }

    setJoueursDisponibles(
      [...joueursDisponibles, data].sort((a, b) =>
        a.nom.localeCompare(b.nom)
      )
    );

    // Sélectionner automatiquement le nouveau joueur
    setJoueursSelectionnes([...joueursSelectionnes, data]);

    // Vider le champ de recherche
    setNomJoueur("");
  }

  // Générer un code de partie
  function genererCode() {
    const caracteres = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    return Array.from(
      { length: 6 },
      () => caracteres[Math.floor(Math.random() * caracteres.length)]
    ).join("");
  }

  // Démarrer la partie
  async function demarrerPartie() {
    if (joueursSelectionnes.length < 2) {
      setErreur("Il faut au moins 2 joueurs pour commencer.");
      return;
    }

    setCreationEnCours(true);
    setErreur("");

    let partie = null;

    // Générer un code unique pour ce maître
    for (let tentative = 0; tentative < 5; tentative++) {
      const code = genererCode();

      const { data, error } = await supabase
        .from("parties")
        .insert({
          maitre_id: utilisateur.id,
          code,
          statut: "en_cours",
          version,
        })
        .select("id, code")
        .single();

      if (!error) {
        partie = data;
        break;
      }

      if (error.code !== "23505") {
        console.error(error);
        setErreur("Impossible de créer la partie.");
        setCreationEnCours(false);
        return;
      }
    }

    if (!partie) {
      setErreur("Impossible de générer un code unique. Réessaie.");
      setCreationEnCours(false);
      return;
    }

    // Associer les joueurs à la partie
    const joueursPartie = joueursSelectionnes.map((joueur, index) => ({
      partie_id: partie.id,
      joueur_id: joueur.id,
      maitre_id: utilisateur.id,
      ordre: index + 1,
    }));

    const { data: associations, error: erreurJoueurs } = await supabase
      .from("parties_joueurs")
      .insert(joueursPartie)
      .select("id, joueur_id");

    if (erreurJoueurs) {
      console.error(erreurJoueurs);

      await supabase.from("parties").delete().eq("id", partie.id);

      setErreur("Impossible d'ajouter les joueurs à la partie.");
      setCreationEnCours(false);
      return;
    }

    // Créer la première manche
    const { data: manche, error: erreurManche } = await supabase
      .from("manches")
      .insert({
        partie_id: partie.id,
        numero: 1,
      })
      .select("id")
      .single();

    if (erreurManche) {
      console.error(erreurManche);

      await supabase.from("parties").delete().eq("id", partie.id);

      setErreur("Impossible de créer la première manche.");
      setCreationEnCours(false);
      return;
    }

    // Rediriger vers la partie
    navigate("/partie", {
      state: {
        joueurs: joueursSelectionnes.map((joueur) => joueur.nom),
        partieId: partie.id,
        code: partie.code,
        mancheId: manche.id,
        partiesJoueurs: associations,
      },
    });
  }

  return (
    <main className="creation">
      <header className="entete">
        <Link to="/" className="logo">
          <span className="logo-icone">7</span>
          <span>
            Flip<span className="logo-violet">7</span>
          </span>
        </Link>

        <BoutonDeconnexion />
      </header>

      <section className="creation-contenu">
        <Link to="/" className="retour-accueil">
          ← Retour à l'accueil
        </Link>

        <h1>{location.state?.joueurs ? "Rejouer avec les mêmes joueurs" : "Créer une partie"}</h1>
        <section className="my-5 rounded-2xl border border-primary/20 bg-white p-4"><h2 className="mb-3 text-lg font-bold text-text-main">Version du jeu</h2><div className="grid grid-cols-2 gap-3">{[{id:'classique',label:'Flip 7 classique'},{id:'vengeance',label:'Flip 7 Vengeance'}].map(v=><button key={v.id} type="button" aria-pressed={version===v.id} onClick={()=>setVersion(v.id)} className={`rounded-xl border-2 px-3 py-4 text-base font-bold transition-colors ${version===v.id?'border-primary bg-primary-light text-primary':'border-gray-200 bg-white text-gray-600 hover:border-primary'}`}>{v.label}</button>)}</div></section>

        <p>
          Sélectionne les joueurs qui participeront à cette partie.
        </p>

        {/* Recherche et ajout de joueurs */}
        <section className="formulaire-joueur">
          <label htmlFor="nomJoueur">
            
          </label>

          <div className="ajout-joueur">
            <input
              id="nomJoueur"
              type="text"
              placeholder="Rechercher ou ajouter un joueur..."
              maxLength={50}
              value={nomJoueur}
              onChange={(e) => {
                setNomJoueur(e.target.value);
                setErreur("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();

                  if (nomJoueur.trim() && !joueurExiste) {
                    ajouterJoueur();
                  }
                }
              }}
            />

            <button
              type="button"
              onClick={ajouterJoueur}
              disabled={!nomJoueur.trim() || joueurExiste}
            >
              Ajouter
            </button>
          </div>
        </section>

        {/* Messages d'erreur */}
        {erreur && (
          <p className="message-erreur">{erreur}</p>
        )}

        {/* Bouton démarrer avant la liste */}
        <button
          className="bouton-demarrer bouton-demarrer-fixe"
          onClick={demarrerPartie}
          disabled={joueursSelectionnes.length < 2 || creationEnCours}
        >
          {creationEnCours
            ? "Création de la partie..."
            : "Démarrer la partie →"}
        </button>

        {joueursSelectionnes.length < 2 && (
          <p className="indication-joueurs">
            Sélectionne au moins 2 joueurs pour commencer.
          </p>
        )}

        {/* Liste des joueurs */}
        <section className="liste-joueurs">
          <h2>
            Mes joueurs ({joueursSelectionnes.length} sélectionnés)
          </h2>

          {chargement && (
            <p>Chargement des joueurs...</p>
          )}

          {!chargement && joueursDisponibles.length === 0 && (
            <p className="liste-vide">
              Aucun joueur enregistré. Ajoute ton premier joueur ci-dessus.
            </p>
          )}

          {!chargement && joueursFiltres.length > 0 && (
            <ul className="selection-joueurs">
              {joueursFiltres.map((joueur) => {
                const selectionne = joueursSelectionnes.some(
                  (j) => j.id === joueur.id
                );

                return (
                  <li
                    key={joueur.id}
                    className={selectionne ? "joueur-selectionne" : ""}
                  >
                    <label>
                      <input
                        type="checkbox"
                        checked={selectionne}
                        onChange={() => selectionnerJoueur(joueur)}
                      />

                      <span>{joueur.nom}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          {!chargement &&
            joueursDisponibles.length > 0 &&
            joueursFiltres.length === 0 && (
              <p className="liste-vide">
                Aucun joueur trouvé. Tu peux l'ajouter avec le bouton Ajouter.
              </p>
            )}
        </section>
      </section>
    </main>
  );
}

export default CreerPartie;
