
export function calculerScore(cartes) {
  const cartesNumeriques = cartes.filter(
    (carte) => carte.type === "nombre"
  );

  const totalNumerique = cartesNumeriques.reduce(
    (total, carte) => total + carte.valeur,
    0
  );

  const multiplicateur = cartes.some(
    (carte) => carte.type === "multiplicateur"
  ) ? 2 : 1;

  const totalBonus = cartes
    .filter((carte) => carte.type === "bonus")
    .reduce(
      (total, carte) => total + carte.valeur,
      0
    );

  const nombresUniques = new Set(
    cartesNumeriques.map((carte) => carte.valeur)
  );

  const flip7 = nombresUniques.size >= 7;

  const score =
    totalNumerique * multiplicateur +
    totalBonus +
    (flip7 ? 15 : 0);

  return {
    score,
    flip7
  };
}
