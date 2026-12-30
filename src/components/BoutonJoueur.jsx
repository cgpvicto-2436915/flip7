export default function BoutonJoueur({ joueur, selectionne = false, confirme = false, modifie = false, disabled = false, compact = false, onClick }) {
  const progression = Math.max(0, Math.min(100, joueur.total / 2));
  const style = `relative isolate flex w-full items-center overflow-hidden rounded-xl border-2 px-4 py-4 sm:px-5 text-left text-text-main transition-colors ${confirme ? 'border-green-500 bg-green-50' : 'border-transparent bg-primary-light'} ${selectionne ? 'border-primary' : ''} ${disabled ? 'opacity-60' : ''}`;
  if (compact) return <div className={`relative isolate flex w-full items-center overflow-hidden rounded-lg border px-3 py-2 text-text-main ${confirme ? 'border-green-500 bg-green-50' : 'border-transparent bg-primary-light'}`}>
    <span aria-hidden="true" className={`absolute inset-y-0 left-0 -z-10 ${confirme ? 'bg-green-200/70' : 'bg-primary/20'}`} style={{width: `${progression}%`}} />
    <span className="min-w-0 flex-1 flex flex-col">
      <span className="break-words text-2xl sm:text-3xl font-bold leading-tight">{joueur.nom}</span>
      <span className="text-lg sm:text-xl font-medium leading-tight">{Math.max(0, 200 - joueur.total)} pts restants</span>
    </span>
    <span className="ml-2 whitespace-nowrap text-4xl sm:text-5xl font-bold tabular-nums">{joueur.total}<span className="text-lg sm:text-xl font-normal"> / 200</span></span>
  </div>;
  const statut = confirme ? 'Cartes confirmées' : modifie ? 'Modifications en attente' : 'Cartes à entrer';
  const contenu = <><span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-0 -z-10 transition-[width] duration-300 ${confirme ? 'bg-green-200/70' : 'bg-primary/20'}`} style={{ width: `${progression}%` }} /><span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-xl font-medium">{joueur.nom}</span><span className="text-sm text-gray-600">{Math.max(0, 200 - joueur.total)} pts restants</span><span className={`mt-1 text-sm font-bold ${confirme ? 'text-green-800' : modifie ? 'text-amber-700' : 'text-gray-600'}`}>{confirme ? '✓ ' : modifie ? '✎ ' : '○ '}{statut}</span></span><span className="ml-2 whitespace-nowrap"><span className="text-3xl font-semibold tabular-nums">{joueur.total}</span><span className="text-sm text-gray-600"> / 200</span></span></>;
  return onClick ? <button type="button" className={style} aria-expanded={selectionne} onClick={onClick} disabled={disabled}>{contenu}</button> : <div className={style}>{contenu}</div>;
}
