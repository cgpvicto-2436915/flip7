import { useEffect, useState } from "react";
import { Link } from "react-router";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import BoutonDeconnexion from "../components/BoutonDeconnexion";
import "../App.css";

function Joueurs() {
  const { utilisateur } = useAuth();

  const [joueurs, setJoueurs] = useState([]);
  const [nom, setNom] = useState("");
  const [chargement, setChargement] = useState(true);
  const [ajoutEnCours, setAjoutEnCours] = useState(false);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    chargerJoueurs();
  }, [utilisateur]);

  async function chargerJoueurs() {
    if (!utilisateur) return;

    setChargement(true);
    setErreur("");

    const { data, error } = await supabase
      .from("joueurs")
      .select("id, nom, cree_le")
      .eq("maitre_id", utilisateur.id)
      .order("nom", { ascending: true });

    if (error) {
        setErreur(error.message);
        console.error("Erreur Supabase :", error);
    } else {
      setJoueurs(data || []);
    }

    setChargement(false);
  }

  async function ajouterJoueur(e) {
    e.preventDefault();

    const nomNettoye = nom.trim();

    if (!nomNettoye) {
      setErreur("Entre le nom du joueur.");
      return;
    }

    setErreur("");
    setMessage("");
    setAjoutEnCours(true);

    const { data, error } = await supabase
      .from("joueurs")
      .insert({
        nom: nomNettoye,
        maitre_id: utilisateur.id,
      })
      .select("id, nom, cree_le")
      .single();

    setAjoutEnCours(false);

    if (error) {
      if (error.code === "23505") {
        setErreur("Ce joueur existe déjà dans ta liste.");
      } else {
        setErreur("Une erreur est survenue lors de l'ajout.");
        console.error(error);
      }
      return;
    }

    setJoueurs((anciens) =>
      [...anciens, data].sort((a, b) =>
        a.nom.localeCompare(b.nom)
      )
    );

    setNom("");
    setMessage("Joueur ajouté avec succès!");
  }

  return (
    <main className="page-joueurs">
      <header className="entete">
        <Link to="/" className="logo">
          <span className="logo-icone">7</span>
          <span>
            Flip<span className="logo-violet">7</span>
          </span>
        </Link>

        <BoutonDeconnexion />
      </header>

      <section className="joueurs-contenu">
        <Link to="/" className="retour-accueil">
          ← Retour à l'accueil
        </Link>

        <div className="joueurs-entete">
          <div>
            <span className="surtitre">GESTION DES JOUEURS</span>
            <h1>Mes joueurs</h1>
            <p>
              Ajoute et conserve les joueurs avec lesquels tu joues.
            </p>
          </div>

          <span className="nombre-joueurs">
            {joueurs.length} joueur(s)
          </span>
        </div>

        <form className="form-ajout-joueur" onSubmit={ajouterJoueur}>
          <div className="champ-joueur">
            <label htmlFor="nomJoueur">Nom du joueur</label>
            <input
              id="nomJoueur"
              type="text"
              placeholder="Ex. Félix"
              maxLength={50}
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              required
            />
          </div>

          <button type="submit" disabled={ajoutEnCours}>
            {ajoutEnCours ? "Ajout..." : "+ Ajouter"}
          </button>
        </form>

        {erreur && <p className="auth-erreur">{erreur}</p>}
        {message && <p className="auth-message">{message}</p>}

        <section className="liste-joueurs">
          <h2>Liste de mes joueurs</h2>

          {chargement && <p>Chargement des joueurs...</p>}

          {!chargement && joueurs.length === 0 && (
            <div className="aucun-joueur">
              <p>Aucun joueur pour le moment.</p>
              <small>Ajoute ton premier joueur avec le formulaire ci-dessus.</small>
            </div>
          )}

          {!chargement && joueurs.length > 0 && (
            <div className="grille-joueurs">
              {joueurs.map((joueur) => (
                <div className="carte-joueur" key={joueur.id}>
                  <span className="avatar-joueur">
                    {joueur.nom.charAt(0).toUpperCase()}
                  </span>

                  <strong>{joueur.nom}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </section>

      <footer>
        <p>Flip 7 Score Tracker · Une partie à la fois.</p>
      </footer>
    </main>
  );
}

export default Joueurs;