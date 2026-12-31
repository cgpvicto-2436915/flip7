
import { useLocation, useParams, Link, useNavigate } from "react-router";
import { useEffect, useState } from "react";
import SelectionCartes from "../components/SelectionCartes";
import BoutonJoueur from "../components/BoutonJoueur";
import { calculerScore } from "../utils/calculerScore";
import { supabase } from "../lib/supabase";

function Partie() {
  const location = useLocation();
  const navigate = useNavigate();
  const [version, setVersion] = useState("classique");
  const [ajout, setAjout] = useState(false);
  const [disponibles, setDisponibles] = useState([]);
  const [nouveauNom, setNouveauNom] = useState("");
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

  useEffect(() => {
    if (joueurSelectionne === null) return;
    function fermerAvecEscape(e) {
      if (e.key === "Escape" && !enregistrement) setJoueurSelectionne(null);
    }
    window.addEventListener("keydown", fermerAvecEscape);
    return () => window.removeEventListener("keydown", fermerAvecEscape);
  }, [joueurSelectionne, enregistrement]);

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
        .select("id, code, statut, version")
        .eq("id", partieId)
        .single();

      if (erreurPartie || !partie) {
        console.error(erreurPartie);
        setErreur("Impossible de trouver cette partie.");
        setChargement(false);
        return;
      }

      setCode(partie.code);
      setVersion(partie.version || "classique");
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
        return total + calculerScore(cartes, version).score;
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

  async function ouvrirAjout() {
    if (ajout) { setAjout(false); return; }
    setErreur("");
    const { data, error } = await supabase.from("joueurs").select("id, nom").order("nom");
    if(error) { setErreur("Impossible de charger les joueurs."); return; }
    setDisponibles(data || []); setAjout(true);
  }
  async function ajouterJoueur(id) {
    if(enregistrement || manche !== manches.length) return;
    setEnregistrement(true);
    try {
      const { data: { user }, error: erreurUtilisateur } = await supabase.auth.getUser();
      if (erreurUtilisateur || !user) throw new Error("Tu dois être connecté pour ajouter un joueur.");
      let joueur = disponibles.find(j=>String(j.id)===String(id));
      if(!joueur) {
        if(!nouveauNom.trim()) throw new Error("Entre un nom de joueur.");
        if(disponibles.some(j=>j.nom.toLowerCase()===nouveauNom.trim().toLowerCase())) throw new Error("Ce nom existe déjà. Sélectionne le joueur dans la liste.");
        const {data,error}=await supabase.from("joueurs").insert({nom:nouveauNom.trim(),maitre_id:user.id}).select("id, nom").single();
        if(error) throw error; joueur=data;
      }
      if(joueurs.some(j=>j.joueurId===joueur.id)) throw new Error("Ce joueur participe déjà.");
      const ordre=Math.max(0,...joueurs.map(j=>j.ordre))+1;
      const {data,error}=await supabase.from("parties_joueurs").insert({partie_id:partieId,joueur_id:joueur.id,maitre_id:user.id,ordre}).select("id").single();
      if(error) throw error;
      setJoueurs(old=>[...old,{id:data.id,joueurId:joueur.id,nom:joueur.nom,ordre}]);
      setCartesEnregistrees(old=>({...old,[manche]:{...old[manche],[data.id]:[]}}));
      setCartesTemporaires(old=>({...old,[manche]:{...old[manche],[data.id]:[]}}));
      setNouveauNom(""); setAjout(false); setErreur("");
    } catch(e) { setErreur(e.message || "Impossible d'ajouter le joueur."); }
    finally { setEnregistrement(false); }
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
      <main className={`partie ${version === "vengeance" ? "theme-vengeance" : ""}`}>
        <p>Chargement de la partie...</p>
      </main>
    );
  }

  if (erreur && joueurs.length === 0) {
    return (
      <main className={`partie ${version === "vengeance" ? "theme-vengeance" : ""}`}>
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
    <main className={`partie ${version === "vengeance" ? "theme-vengeance" : ""}`}>
      <header className="entete-partie">
        <h1>Ma partie de Flip 7 {version === "vengeance" && "Vengeance"}</h1>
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
          <button type="button" className="mt-4 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-3 text-lg font-bold text-white shadow-sm transition-colors hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" onClick={() => navigate("/creer-partie", {state:{joueurs:joueurs.map(j=>j.joueurId), version}})}>↻ Rejouer avec les mêmes joueurs</button>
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


      <section className="mt-5 space-y-2">
        <div className="mb-3 flex items-center justify-between">
          <h2>{partieTerminee ? "Classement final" : "Classement"}</h2>
          <span className="text-lg text-gray-600">Objectif : 200 pts</span>
        </div>
        {classement.map(joueur => {
          const confirme = Boolean(confirmations[joueur.id]);
          const modifie = cartesModifiees(joueur.id);
          const selectionne = joueurSelectionne === joueur.id;
          return <div key={joueur.id}>
            <BoutonJoueur joueur={joueur} selectionne={selectionne} confirme={confirme && !modifie} modifie={modifie} disabled={enregistrement} onClick={partieTerminee ? undefined : () => selectionnerJoueur(joueur.id)} />

          </div>;
        })}
        <div className="pt-2">
      {!partieTerminee && manche === manches.length && <section className="my-4 rounded-xl border border-primary/15 bg-white p-3 shadow-sm"><button type="button" onClick={ouvrirAjout} aria-expanded={ajout} className="inline-flex items-center justify-center rounded-lg border border-primary/30 bg-primary-light px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white disabled:opacity-50" disabled={enregistrement}>{ajout ? 'Fermer l’ajout' : '+ Ajouter un joueur'}</button>{ajout && <div className="mt-4 space-y-3"><p className="text-base text-gray-600">Le joueur commence à 0 et doit confirmer ses cartes pour cette manche.</p><label className="block text-sm font-semibold text-text-main" htmlFor="joueur-existant">Joueur existant</label><select id="joueur-existant" value="" onChange={e => e.target.value && ajouterJoueur(e.target.value)} className="w-full rounded-xl border border-gray-300 bg-white p-3 text-base text-text-main focus:border-primary"><option value="">Choisir un joueur</option>{disponibles.filter(d => !joueurs.some(j => j.joueurId === d.id)).map(d => <option key={d.id} value={d.id}>{d.nom}</option>)}</select><label htmlFor="nouveau-joueur" className="block text-sm font-semibold text-text-main">Nouveau joueur</label><input id="nouveau-joueur" className="w-full rounded-xl border border-gray-300 bg-white p-3 text-base text-text-main focus:border-primary" placeholder="Nom du joueur" value={nouveauNom} onChange={e=>setNouveauNom(e.target.value)}/><div className="flex gap-2"><button type="button" disabled={!nouveauNom.trim()} className="flex-1 rounded-xl bg-primary p-3 font-bold text-white disabled:opacity-40" onClick={()=>ajouterJoueur()}>Créer et ajouter</button><button type="button" className="rounded-xl border border-primary px-4 py-3 font-semibold text-primary" onClick={()=>setAjout(false)}>Annuler</button></div></div>}</section>}
        </div>
      </section>
      {!partieTerminee && joueurSelectionne !== null && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/60 p-2 sm:items-center sm:p-4" onClick={retournerAuxJoueurs}>
          <section role="dialog" aria-modal="true" aria-label="Sélection des cartes" className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl font-semibold">Cartes de {classement.find(j => j.id === joueurSelectionne)?.nom}</h3>
              <button type="button" autoFocus className="rounded-lg bg-gray-100 px-3 py-2 text-base font-semibold" onClick={retournerAuxJoueurs} disabled={enregistrement}>Fermer ✕</button>
            </div>
            {joueurConfirme && !modificationsEnAttente && <p className="mt-2 text-base text-green-700">Cartes confirmées. Tu peux encore les modifier.</p>}
            <SelectionCartes version={version} cartes={cartesActuelles} onCartesChange={modifierCartes} />
            <button type="button" className="mt-3 w-full rounded-xl bg-primary p-3 text-lg font-semibold text-white disabled:opacity-50" onClick={confirmerCartes} disabled={enregistrement || (!modificationsEnAttente && joueurConfirme)}>
              {enregistrement ? "Enregistrement..." : joueurConfirme ? "Confirmer les modifications" : "Confirmer les cartes"}
            </button>
          </section>
        </div>
      )}

    </main>
  );
}

export default Partie;
