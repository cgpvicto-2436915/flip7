export function calculerScore(cartes, version = 'classique') {
  if (version === 'vengeance') {
    const nombres = cartes.filter(c => ['nombre','zero_special','sept_special','treize_special'].includes(c.type));
    const valeurs = nombres.map(c => c.type === 'zero_special' ? 0 : c.type === 'sept_special' ? 7 : c.type === 'treize_special' ? 13 : Number(c.valeur));
    const total = valeurs.reduce((a,b)=>a+b,0);
    const flip7 = nombres.length >= 7;
    const divise = cartes.some(c=>c.type==='division') ? Math.floor(total/2) : total;
    const malus = cartes.filter(c=>c.type==='malus').reduce((a,c)=>a+Number(c.valeur),0);
    return {score: cartes.some(c=>c.type==='zero_special') && !flip7 ? 0 : Math.max(0,divise-malus)+(flip7?15:0), flip7};
  }
  const nombres = cartes.filter(c=>c.type==='nombre');
  const total = nombres.reduce((a,c)=>a+Number(c.valeur),0);
  const bonus = cartes.filter(c=>c.type==='bonus').reduce((a,c)=>a+Number(c.valeur),0);
  const flip7 = new Set(nombres.map(c=>c.valeur)).size >= 7;
  return {score:total*(cartes.some(c=>c.type==='multiplicateur')?2:1)+bonus+(flip7?15:0),flip7};
}
