
import { useLocation, useParams, Link } from "react-router";
import { useEffect, useState } from "react";
import SelectionCartes from "../components/SelectionCartes";
import { calculerScore } from "../utils/calculerScore";
import { supabase } from "../lib/supabase";

function Partie() {
  const location = useLocation();
  const { id } = useParams();

  // Priorité à l'identifiant dans l'URL
  const partieId = id || location.state?.partieId;

  const [code, setCode] = useState("");

  const [joueurs, setJoueurs] = useState([]);
  const [manches, setManches] = useState([]);
  const [manche, setManche] = useState(1);

  const [joueurSelectionne, setJoueurSelectionne] = useState(null);

  // Cartes enregistrées dans Supabase
  const [cartesEnregistrees, setCartesEnregistrees] = useState({});

  // Cartes temporaires modifiables
  const [cartesTemporaires, setCartesTemporaires] = useState({});

  const [joueursConfirmes, setJoueursConfirmes] = useState({});

  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");
  const [partieTerminee, setPartieTerminee] = useState(false);

  // Charger les données de la partie
  useEffect(() => {
    async function chargerPartie() {
      setChargement(true);
      setErreur("");

      if (!partieId) {
        setErreur("Aucune partie sélectionnée.");
        setChargement(false);
        return;
      }

      const { data: partie, error: erreurPartie } = await supabase
        .from("parties")
        .select("id, code, statut")
        .eq("id", partieId)
        .single();

      if (erreurPartie || !partie) {
        console.error(erreurPartie);
        setErreur("Impossible de trouver cette partie.");
        setChargement(false);
        return;
      }

      setCode(partie.code);
      setPartieTerminee(partie.statut === "terminee");

      const { data: associations, error: erreurJoueurs } =
        await supabase
          .from("parties_joueurs")
          .select("id, ordre, joueur:joueurs(id, nom)")
          .eq("partie_id", partieId)
          .order("ordre");

      if (erreurJoueurs) {
        console.error(erreurJoueurs);
        setErreur("Impossible de charger les joueurs.");
        setChargement(false);
        return;
      }

      const listeJoueurs = associations.map((association) => ({
        id: association.id,
        joueurId: association.joueur.id,
        nom: association.joueur.nom,
        ordre: association.ordre,
      }));

      const [
        resultatManches,
        resultatCartes,
        resultatConfirmations,
      ] = await Promise.all([
        supabase
          .from("manches")
          .select("id, numero")
          .eq("partie_id", partieId)
          .order("numero"),

        supabase
          .from("cartes")
          .select("manche_id, partie_joueur_id, type, valeur")
          .eq("partie_id", partieId),

        supabase
          .from("manches_joueurs")
          .select("manche_id, partie_joueur_id, confirme, zero_carte")
          .eq("partie_id", partieId),
      ]);

      if (
        resultatManches.error ||
        resultatCartes.error ||
        resultatConfirmations.error
      ) {
        console.error(
          resultatManches.error ||
          resultatCartes.error ||
          resultatConfirmations.error
        );

        setErreur("Impossible de charger les données de la partie.");
        setChargement(false);
        return;
      }

      const nouvellesCartes = {};
      const nouvellesConfirmations = {};

      resultatManches.data.forEach((m) => {
        nouvellesCartes[m.numero] = Object.fromEntries(
          listeJoueurs.map((j) => [j.id, []])
        );

        nouvellesConfirmations[m.numero] = {};
      });

      resultatCartes.data.forEach((carte) => {
        const numeroManche = resultatManches.data.find(
          (m) => m.id === carte.manche_id
        )?.numero;

        if (numeroManche) {
          nouvellesCartes[numeroManche][
            carte.partie_joueur_id
          ].push({
            type: carte.type,
            valeur: carte.valeur,
          });
        }
      });

      resultatConfirmations.data.forEach((confirmation) => {
        const numeroManche = resultatManches.data.find(
          (m) => m.id === confirmation.manche_id
        )?.numero;

        if (numeroManche && confirmation.confirme) {
          nouvellesConfirmations[numeroManche][
            confirmation.partie_joueur_id
          ] = confirmation.zero_carte ? "zero" : "cartes";
        }
      });

      setJoueurs(listeJoueurs);
      setManches(resultatManches.data);

      // Ouvrir automatiquement la dernière manche
      if (resultatManches.data.length > 0) {
        setManche(
          resultatManches.data[resultatManches.data.length - 1].numero
        );
      }

      setCartesEnregistrees(nouvellesCartes);

      setCartesTemporaires(
        JSON.parse(JSON.stringify(nouvellesCartes))
      );

      setJoueursConfirmes(nouvellesConfirmations);

      setChargement(false);
    }

    chargerPartie();
  }, [partieId]);

  const cartesJoueurs = cartesTemporaires[manche] || {};
  const cartesSauvegardees = cartesEnregistrees[manche] || {};
  const confirmations = joueursConfirmes[manche] || {};

  const mancheId = manches.find(
    (m) => m.numero === manche
  )?.id;

  // Vérifier si les cartes temporaires ont changé
  function cartesModifiees(joueurId) {
    const temporaires = cartesJoueurs[joueurId] || [];
    const enregistrees = cartesSauvegardees[joueurId] || [];

    return JSON.stringify(temporaires) !== JSON.stringify(enregistrees);
  }

  // Modifier les cartes temporairement
  function modifierCartes(nouvellesCartes) {
    if (!joueurSelectionne || partieTerminee) return;

    setCartesTemporaires((ancien) => ({
      ...ancien,
      [manche]: {
        ...ancien[manche],
        [joueurSelectionne]: nouvellesCartes,
      },
    }));

    setErreur("");
  }

  // Enregistrer les cartes dans Supabase
  async function confirmerCartes() {
    if (!joueurSelectionne || !mancheId || partieTerminee) return;

    setEnregistrement(true);
    setErreur("");

    const cartes = cartesJoueurs[joueurSelectionne] || [];

    // Supprimer les anciennes cartes
    const { error: erreurSuppression } = await supabase
      .from("cartes")
      .delete()
      .eq("manche_id", mancheId)
      .eq("partie_joueur_id", joueurSelectionne);

    if (erreurSuppression) {
      console.error(erreurSuppression);
      setErreur("Impossible de remplacer les anciennes cartes.");
      setEnregistrement(false);
      return;
    }

    // Insérer les nouvelles cartes
    if (cartes.length > 0) {
      const cartesAInserer = cartes.map((carte) => ({
        manche_id: mancheId,
        partie_joueur_id: joueurSelectionne,
        partie_id: partieId,
        type: carte.type,
        valeur: carte.valeur ?? null,
      }));

      const { error } = await supabase
        .from("cartes")
        .insert(cartesAInserer);

      if (error) {
        console.error(error);
        setErreur("Impossible d'enregistrer les cartes.");
        setEnregistrement(false);
        return;
      }
    }

    // Enregistrer la confirmation
    const { error: erreurConfirmation } = await supabase
      .from("manches_joueurs")
      .upsert({
        manche_id: mancheId,
        partie_joueur_id: joueurSelectionne,
        partie_id: partieId,
        confirme: true,
        zero_carte: cartes.length === 0,
      });

    if (erreurConfirmation) {
      console.error(erreurConfirmation);
      setErreur(
        "Les cartes sont enregistrées, mais la confirmation a échoué."
      );
      setEnregistrement(false);
      return;
    }

    // Mettre à jour les données locales après succès
    setCartesEnregistrees((ancien) => ({
      ...ancien,
      [manche]: {
        ...ancien[manche],
        [joueurSelectionne]: [...cartes],
      },
    }));

    setJoueursConfirmes((ancien) => ({
      ...ancien,
      [manche]: {
        ...ancien[manche],
        [joueurSelectionne]: cartes.length === 0 ? "zero" : "cartes",
      },
    }));

    setEnregistrement(false);
    setJoueurSelectionne(null);
  }

  // Calculer le score total avec les cartes enregistrées
  function calculerScoreTotal(joueurId) {
    return Object.values(cartesEnregistrees).reduce(
      (total, mancheCartes) => {
        const cartes = mancheCartes[joueurId] || [];
        return total + calculerScore(cartes).score;
      },
      0
    );
  }

  // Classement des joueurs
  const classement = joueurs
    .map((joueur) => ({
      ...joueur,
      total: calculerScoreTotal(joueur.id),
    }))
    .sort((a, b) => b.total - a.total);

  // Vérifier si un joueur a atteint 200 points
  const objectifAtteint = classement.some(
    (joueur) => joueur.total >= 200
  );

  // Vérifier si tous les joueurs ont confirmé leurs cartes
  const tousLesJoueursOntConfirme = joueurs.every(
    (joueur) =>
      Boolean(confirmations[joueur.id]) &&
      !cartesModifiees(joueur.id)
  );

  // Passer à la manche suivante ou terminer la partie
  async function prochaineManche() {
    if (partieTerminee || enregistrement) return;

    if (!tousLesJoueursOntConfirme) {
      setErreur(
        "Tous les joueurs doivent confirmer leurs cartes et leurs modifications."
      );
      return;
    }

    setErreur("");

    // Si un joueur a atteint 200 points, terminer la partie
    if (objectifAtteint) {
      setEnregistrement(true);

      const { data, error } = await supabase
        .from("parties")
        .update({
          statut: "terminee",
          terminee_le: new Date().toISOString(),
        })
        .eq("id", partieId)
        .select("id")
        .single();

      if (error || !data) {
        console.error(error);
        setErreur("Impossible de terminer la partie.");
        setEnregistrement(false);
        return;
      }

      setPartieTerminee(true);
      setJoueurSelectionne(null);
      setEnregistrement(false);
      return;
    }

    // Sinon, créer la prochaine manche
    const prochaine = manche + 1;

    const mancheExistante = manches.find(
      (m) => m.numero === prochaine
    );

    if (mancheExistante) {
      setManche(prochaine);
      setJoueurSelectionne(null);
      return;
    }

    setEnregistrement(true);

    const { data, error } = await supabase
      .from("manches")
      .insert({
        partie_id: partieId,
        numero: prochaine,
      })
      .select("id, numero")
      .single();

    if (error) {
      console.error(error);
      setErreur("Impossible de créer la prochaine manche.");
      setEnregistrement(false);
      return;
    }

    setManches((ancien) => [...ancien, data]);

    const cartesVides = Object.fromEntries(
      joueurs.map((joueur) => [joueur.id, []])
    );

    setCartesEnregistrees((ancien) => ({
      ...ancien,
      [prochaine]: cartesVides,
    }));

    setCartesTemporaires((ancien) => ({
      ...ancien,
      [prochaine]: cartesVides,
    }));

    setJoueursConfirmes((ancien) => ({
      ...ancien,
      [prochaine]: {},
    }));

    setManche(prochaine);
    setJoueurSelectionne(null);
    setErreur("");
    setEnregistrement(false);
  }

  // Sélectionner un joueur
  function selectionnerJoueur(joueurId) {
    setJoueurSelectionne((actuel) =>
      actuel === joueurId ? null : joueurId
    );

    setErreur("");
  }

  // Fermer la sélection des cartes et revenir à la liste des joueurs
  function retournerAuxJoueurs() {
    if (enregistrement) return;
    setJoueurSelectionne(null);
    setErreur("");
  }

  // Changer de manche
  function changerManche(nouvelleManche) {
    if (nouvelleManche < 1 || enregistrement) return;

    if (!manches.some((m) => m.numero === nouvelleManche)) return;

    setManche(nouvelleManche);
    setJoueurSelectionne(null);
    setErreur("");
  }

  if (chargement) {
    return (
      <main className="partie">
        <p>Chargement de la partie...</p>
      </main>
    );
  }

  if (erreur && joueurs.length === 0) {
    return (
      <main className="partie">
        <p className="message-erreur">{erreur}</p>
        <Link to="/">Retour à l'accueil</Link>
      </main>
    );
  }

  const cartesActuelles = joueurSelectionne
    ? cartesJoueurs[joueurSelectionne] || []
    : [];

  const joueurConfirme = joueurSelectionne
    ? Boolean(confirmations[joueurSelectionne])
    : false;

  const modificationsEnAttente = joueurSelectionne
    ? cartesModifiees(joueurSelectionne)
    : false;

  return (
    <main className="partie">
      <header className="entete-partie">
        <h1>Ma partie de Flip 7</h1>
        <div className="info-partie">
          <span>Code : {code}</span>
          <span>Manche {manche}</span>
        </div>
      </header>
        <Link to="/" className="retour-accueil">
          ← Retour à l'accueil
        </Link>

      {partieTerminee && (
        <section className="fin-partie">
          <h2>🏆 Partie terminée !</h2>

          <p>
            Félicitations à {classement[0]?.nom} !
          </p>

          <strong>
            Score final : {classement[0]?.total} points
          </strong>
        </section>
      )}

      {!partieTerminee && (
        <div className="navigation-manches">
          <button
            onClick={() => changerManche(manche - 1)}
            disabled={manche === 1 || enregistrement}
          >
            ← Manche précédente
          </button>

          <button
            onClick={prochaineManche}
            disabled={
              enregistrement ||
              !tousLesJoueursOntConfirme
            }
          >
            {enregistrement
              ? "Enregistrement..."
              : objectifAtteint
                ? "🏆 Terminer la partie"
                : "Manche suivante →"}
          </button>
        </div>
      )}

      {erreur && <p className="message-erreur">{erreur}</p>}

      {!partieTerminee && !tousLesJoueursOntConfirme && (
        <p className="indication-joueurs">
          Tous les joueurs doivent confirmer leurs cartes avant de continuer.
        </p>
      )}

      {objectifAtteint && !partieTerminee && (
        <p className="auth-message">
          Un joueur a atteint 200 points. Confirmez toutes les cartes pour terminer la partie.
        </p>
      )}

      {!partieTerminee && (
        <section className="selection-joueurs">
          <h2>Choisir un joueur</h2>

          <div className="grille-joueurs">
            {joueurs.map((joueur) => {
              const confirme = Boolean(confirmations[joueur.id]);
              const modifie = cartesModifiees(joueur.id);

              return (
                <button
                  key={joueur.id}
                  className={`bouton-joueur ${
                    joueurSelectionne === joueur.id ? "selectionne" : ""
                  } ${
                    confirme && !modifie ? "cartes-saisies" : ""
                  }`}
                  onClick={() => selectionnerJoueur(joueur.id)}
                  disabled={enregistrement}
                >
                  <span>{joueur.nom}</span>

                  {confirme && !modifie && (
                    <span className="crochet-vert">✓</span>
                  )}

                  {modifie && (
                    <span className="indicateur-modification">*</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {!partieTerminee && joueurSelectionne && (
        <section className="fenetre-selection-cartes">
          <div className="entete-selection-cartes">
            <h2>
              Cartes de {
                joueurs.find((j) => j.id === joueurSelectionne)?.nom
              }
            </h2>

            <button
              type="button"
              className="bouton-retour-joueurs"
              onClick={retournerAuxJoueurs}
              disabled={enregistrement}
            >
              ← Joueurs
            </button>
          </div>

          {joueurConfirme && !modificationsEnAttente && (
            <p className="auth-message">
              Cartes confirmées. Tu peux encore les modifier.
            </p>
          )}

          <SelectionCartes
            key={joueurSelectionne}
            cartes={cartesActuelles}
            onCartesChange={modifierCartes}
          />

          <button
            className="bouton-demarrer bouton-confirmer-cartes"
            onClick={confirmerCartes}
            disabled={
              enregistrement ||
              (!modificationsEnAttente && joueurConfirme)
            }
          >
            {enregistrement
              ? "Enregistrement..."
              : joueurConfirme
                ? "Confirmer les modifications"
                : "Confirmer les cartes"}
          </button>
        </section>
      )}

      <section className="tableau-scores">
        <h2>
          {partieTerminee
            ? "Classement final"
            : "Classement des joueurs"}
        </h2>

        <table>
          <thead>
            <tr>
              <th>Joueur</th>
              <th>Manche {Math.max(1, manche - 1)}</th>
              <th>Manche {manche}</th>
              <th>Total</th>
              <th>Restant</th>
            </tr>
          </thead>

          <tbody>
            {classement.map((joueur, index) => {
              const manchePrecedente = Math.max(1, manche - 1);

              const scorePrecedent = calculerScore(
                cartesEnregistrees[manchePrecedente]?.[joueur.id] || []
              ).score;

              const scoreActuel = calculerScore(
                cartesEnregistrees[manche]?.[joueur.id] || []
              ).score;

              return (
                <tr key={joueur.id}>
                  <td>
                    {partieTerminee && index === 0 ? "🏆 " : ""}
                    {joueur.nom}
                  </td>
                  <td>{scorePrecedent}</td>
                  <td>{scoreActuel}</td>
                  <td>
                    <strong>{joueur.total}</strong>
                  </td>
                  <td>{Math.max(0, 200 - joueur.total)} pts</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </main>
  );
}

export default Partie;
