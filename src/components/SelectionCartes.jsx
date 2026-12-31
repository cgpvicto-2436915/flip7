
import { calculerScore } from "../utils/calculerScore";

const mots = ["ZÉRO", "UN", "DEUX", "TROIS", "QUATRE", "CINQ", "SIX", "SEPT", "HUIT", "NEUF", "DIX", "ONZE", "DOUZE", "TREIZE"];

const couleurs = [
  "#e6b43d", "#e45d49", "#ed873c", "#e5b73d",
  "#83b64b", "#40a77d", "#35a8b8", "#4a82c4",
  "#6960b5", "#a65aaf", "#d65c8b", "#e06b55",
  "#e6953b", "#d4a52f"
];

// Noms des images Vengeance
function obtenirNomImageVengeance(carte) {
  if (carte.type === "zero_special") return "numero_0";

  if (carte.type === "treize_special") {
    return "numero_13_special";
  }

  if (carte.type === "division") {
    return "malus_division2";
  }

  if (carte.type === "malus") {
    return `malus_moins${Math.abs(carte.valeur)}`;
  }

  return `numero_${carte.valeur}`;
}

// Affichage des cartes
function VisuelCarte({ carte, version }) {
  const nom =
    version === "vengeance"
      ? obtenirNomImageVengeance(carte)
      : obtenirNomImage(carte);

  const dossier =
    version === "vengeance" ? "vengeance" : "classique";

  const extension = version === "vengeance" ? "png" : "jpg";

  return (
    <img
      src={`/cartes/${dossier}/${nom}.${extension}`}
      alt={`Carte ${carte.label ?? carte.valeur}`}
      className="aspect-[5/7] w-full rounded-lg object-contain"
      loading="lazy"
      onError={(e) => {
        console.error("Image introuvable :", e.currentTarget.src);
      }}
    />
  );
}

// Noms des images classiques
function obtenirNomImage(carte) {
  if (carte.type === "multiplicateur") return "x2";
  if (carte.type === "bonus") return `plus${carte.valeur}`;

  return String(carte.valeur);
}

function SelectionCartes({
  cartes,
  onCartesChange,
  version = "classique"
}) {
  const vengeance = version === "vengeance";

  const cartesNumeriques = vengeance
    ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
    : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  const cartesBonus = [2, 4, 6, 8, 10];

  // Vérifie si une carte est sélectionnée
  function estSelectionnee(carte) {
    return cartes.some(
      c =>
        c.type === carte.type &&
        (
          carte.id
            ? c.id === carte.id
            : (
                carte.type === "multiplicateur" ||
                c.valeur === carte.valeur
              )
        )
    );
  }

  // Ajoute ou retire une carte
  function ajouterCarte(carte) {
    // Le 0 spécial remplace un éventuel 0 normal
    if (
      vengeance &&
      carte.type === "zero_special" &&
      !estSelectionnee(carte)
    ) {
      onCartesChange([
        ...cartes.filter(
          c => !(c.type === "nombre" && c.valeur === 0)
        ),
        carte
      ]);
      return;
    }

    // Retire une carte déjà sélectionnée
    if (estSelectionnee(carte)) {
      onCartesChange(
        cartes.filter(
          c =>
            !(
              c.type === carte.type &&
              (
                carte.id
                  ? c.id === carte.id
                  : (
                      c.type === "multiplicateur" ||
                      c.valeur === carte.valeur
                    )
              )
            )
        )
      );
      return;
    }

    // Maximum de 7 cartes numériques
    if (
      ["nombre", "zero_special", "treize_special"].includes(carte.type) &&
      cartes.filter(
        c =>
          ["nombre", "zero_special", "treize_special"].includes(c.type)
      ).length >= 7
    ) {
      return;
    }

    onCartesChange([...cartes, carte]);
  }

  const resultat = calculerScore(cartes, version);

  // Liste des cartes disponibles
  const options = vengeance
    ? [
        { type: "zero_special", valeur: 0, label: "0" },

        ...cartesNumeriques.map(valeur => ({
          type: "nombre",
          valeur,
          label: valeur
        })),

        { type: "treize_special", valeur: 13, label: "13" },

        ...[2, 4, 6, 8, 10].map(valeur => ({
          type: "malus",
          valeur,
          label: `−${valeur}`
        })),

        { type: "division", valeur: 2, label: "÷2" }
      ]
    : [
        ...cartesNumeriques.map(valeur => ({
          type: "nombre",
          valeur,
          label: valeur
        })),

        ...cartesBonus.map(valeur => ({
          type: "bonus",
          valeur,
          label: `+${valeur}`
        })),

        { type: "multiplicateur", label: "×2" }
      ];

  // Organisation des sections
  const groupes = vengeance
    ? [
        {
          titre: "Cartes numériques",
          cartes: options.filter(c =>
            ["nombre", "zero_special", "treize_special"].includes(c.type)
          )
        },
        {
          titre: "Cartes spéciales",
          cartes: options.filter(c =>
            !["nombre", "zero_special", "treize_special"].includes(c.type)
          )
        }
      ]
    : [
        {
          titre: "Cartes numériques",
          cartes: options.filter(c => c.type === "nombre")
        },
        {
          titre: "Cartes bonus",
          cartes: options.filter(c => c.type !== "nombre")
        }
      ];

  return (
    <section className="mt-3 rounded-xl border border-primary/30 bg-primary-light/40 p-3">

      {groupes.map(groupe => (
        <div key={groupe.titre} className="mb-4">

          <h4 className="mb-2 text-lg font-bold text-text-main">
            {groupe.titre}
          </h4>

          <div className="grid grid-cols-5 gap-2">

            {groupe.cartes.map(carte => {
              const active = estSelectionnee(carte);

              const estNumerique = [
                "nombre",
                "zero_special",
                "treize_special"
              ].includes(carte.type);

              const limite =
                estNumerique &&
                !active &&
                cartes.filter(c =>
                  ["nombre", "zero_special", "treize_special"].includes(c.type)
                ).length >= 7;

              const treizeSansNormal =
                carte.type === "treize_special" &&
                !cartes.some(
                  c => c.type === "nombre" && c.valeur === 13
                );

              return (
                <button
                  key={carte.id ?? `${carte.type}-${carte.valeur}`}
                  type="button"
                  aria-pressed={active}
                  disabled={limite}
                  onClick={() => ajouterCarte(carte)}
                  aria-label={`Carte ${carte.label}`}
                  className={`relative rounded-lg border-2 p-0.5 transition-all ${
                    active
                      ? "border-primary bg-primary ring-2 ring-primary ring-offset-2"
                      : "border-transparent hover:border-primary/40"
                  } disabled:opacity-35`}
                >
                  <VisuelCarte carte={carte} version={version} />

                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-primary text-base font-bold text-white shadow"
                    >
                      ✓
                    </span>
                  )}
                </button>
              );
            })}

          </div>
        </div>
      ))}

      <button
        type="button"
        aria-pressed={cartes.length === 0}
        onClick={() => onCartesChange([])}
        className={`mt-2 w-full rounded-lg border p-3 text-lg font-semibold ${
          cartes.length === 0
            ? "border-primary bg-primary text-white"
            : "border-primary/30 bg-white text-primary"
        }`}
      >
        Zéro carte
      </button>

      <div className="mt-3 flex items-center justify-between text-lg">
        <span>
          Score de la manche :
          <strong className="text-primary">
            {" "}{resultat.score} pts
          </strong>
        </span>

        {resultat.flip7 && (
          <span className="rounded-full bg-primary px-2 py-1 text-sm font-bold text-white">
            FLIP 7 +15
          </span>
        )}
      </div>

    </section>
  );
}

export default SelectionCartes;
