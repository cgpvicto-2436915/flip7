
import { calculerScore } from "../utils/calculerScore";

function SelectionCartes({ cartes, onCartesChange }) {
  const cartesNumeriques = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const cartesBonus = [2, 4, 6, 8, 10];

  // Vérifier si deux cartes sont identiques
  function memeCarte(carteA, carteB) {
    if (carteA.type !== carteB.type) return false;

    // Le multiplicateur n'a pas de valeur
    if (carteA.type === "multiplicateur") return true;

    return carteA.valeur === carteB.valeur;
  }

  function ajouterCarte(carte) {
    const dejaSelectionnee = cartes.some((c) =>
      memeCarte(c, carte)
    );

    if (dejaSelectionnee) {
      onCartesChange(
        cartes.filter((c) => !memeCarte(c, carte))
      );
      return;
    }

    const nombreCartesNumeriques = cartes.filter(
      (c) => c.type === "nombre"
    ).length;

    if (carte.type === "nombre" && nombreCartesNumeriques >= 7) {
      return;
    }

    onCartesChange([...cartes, carte]);
  }

  function estSelectionnee(type, valeur) {
    return cartes.some((carte) => {
      if (carte.type !== type) return false;

      if (type === "multiplicateur") return true;

      return carte.valeur === valeur;
    });
  }

  const resultat = calculerScore(cartes);

  return (
    <section className="selection-cartes">
      <div className="grille-cartes">
        {cartesNumeriques.map((valeur) => (
          <button
            key={`nombre-${valeur}`}
            className={`carte carte-nombre ${
              estSelectionnee("nombre", valeur) ? "selectionnee" : ""
            }`}
            onClick={() => ajouterCarte({ type: "nombre", valeur })}
          >
            {valeur}
          </button>
        ))}

        {cartesBonus.map((valeur) => (
          <button
            key={`bonus-${valeur}`}
            className={`carte carte-bonus ${
              estSelectionnee("bonus", valeur) ? "selectionnee" : ""
            }`}
            onClick={() => ajouterCarte({ type: "bonus", valeur })}
          >
            +{valeur}
          </button>
        ))}

        <button
          className={`carte carte-multiplicateur ${
            estSelectionnee("multiplicateur") ? "selectionnee" : ""
          }`}
          onClick={() => ajouterCarte({ type: "multiplicateur" })}
        >
          x2
        </button>
      </div>

      <div className="resultat-score">
        <div>
          <p>Score total</p>
          <strong>{resultat.score} pts</strong>
        </div>

        {resultat.flip7 && (
          <span className="badge-flip7">FLIP 7 +15</span>
        )}
      </div>
    </section>
  );
}

export default SelectionCartes;
