import { calculerScore } from "../utils/calculerScore";

function SelectionCartes({ cartes, onCartesChange }) {
  const cartesNumeriques = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const cartesBonus = [2, 4, 6, 8, 10];
  function estSelectionnee(type, valeur) {
    return cartes.some(carte => carte.type === type && (type === "multiplicateur" || carte.valeur === valeur));
  }
  function ajouterCarte(carte) {
    if (estSelectionnee(carte.type, carte.valeur)) {
      onCartesChange(cartes.filter(c => !(c.type === carte.type && (c.type === "multiplicateur" || c.valeur === carte.valeur))));
      return;
    }
    if (carte.type === "nombre" && cartes.filter(c => c.type === "nombre").length >= 7) return;
    onCartesChange([...cartes, carte]);
  }
  const resultat = calculerScore(cartes);
  const options = [...cartesNumeriques.map(valeur => ({type:'nombre', valeur, label:valeur})), ...cartesBonus.map(valeur => ({type:'bonus', valeur, label:`+${valeur}`})), {type:'multiplicateur', label:'×2'}];
  return <section className="mt-3 rounded-xl border border-primary/30 bg-primary-light/40 p-3">
    <div className="grid grid-cols-5 gap-2">
      {options.map(carte => {
        const active = estSelectionnee(carte.type, carte.valeur);
        const limite = carte.type === 'nombre' && !active && cartes.filter(c => c.type === 'nombre').length >= 7;
        return <button key={`${carte.type}-${carte.valeur}`} type="button" aria-pressed={active} disabled={limite} onClick={() => ajouterCarte(carte)} className={`flex min-h-14 items-center justify-center rounded-lg border text-2xl font-semibold transition-colors ${active ? 'border-primary bg-primary text-white' : 'border-primary/20 bg-white text-text-main'} disabled:opacity-40`}>{carte.label}</button>;
      })}
    </div>
    <button type="button" aria-pressed={cartes.length === 0} onClick={() => onCartesChange([])} className={`mt-2 w-full rounded-lg border p-3 text-lg font-semibold ${cartes.length === 0 ? 'border-primary bg-primary text-white' : 'border-primary/30 bg-white text-primary'}`}>Zéro carte</button>
    <div className="mt-3 flex items-center justify-between text-lg"><span>Score de la manche : <strong className="text-primary">{resultat.score} pts</strong></span>{resultat.flip7 && <span className="rounded-full bg-primary px-2 py-1 text-sm font-bold text-white">FLIP 7 +15</span>}</div>
  </section>;
}
export default SelectionCartes;
