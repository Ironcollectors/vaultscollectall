/* VaultsCollectAll — sons du coffre-fort, synthétisés en direct (aucun fichier audio).
   Chargé seulement si le visiteur active le son ; coupé par défaut.
   Les sons suivent la progression de la séquence (clic ou défilement) :
   cliquet du volant, « clac » des tiges, déclic final et carillon, grondement de la porte, ambiance du couloir. */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function bufferBruit(ctx, secondes) {
  const b = ctx.createBuffer(1, Math.round(ctx.sampleRate * secondes), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function impulsion(ctx, secondes, decroissance) {
  const n = Math.round(ctx.sampleRate * secondes);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decroissance); }
  return b;
}

export function creerSon() {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  const maitre = ctx.createGain(); maitre.gain.value = 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
  maitre.connect(comp); comp.connect(ctx.destination);
  const salle = ctx.createConvolver(); salle.buffer = impulsion(ctx, 1.8, 2.6);
  const envoi = ctx.createGain(); envoi.gain.value = 0.32; envoi.connect(salle); salle.connect(maitre);
  const bruit = bufferBruit(ctx, 2);
  const sortie = (noeud, reverb = 0.25) => { noeud.connect(maitre); const g = ctx.createGain(); g.gain.value = reverb; noeud.connect(g); g.connect(envoi); };

  // Déclic métallique court
  const clic = (t, f, g) => {
    const n = ctx.createBufferSource(); n.buffer = bruit;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 9;
    const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.002); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    n.connect(bp); bp.connect(e); sortie(e, 0.3); n.start(t, Math.random() * 1.5); n.stop(t + 0.08);
  };
  // Impact grave (pêne qui bute, porte qui se pose)
  const choc = (t, f, g, duree) => {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(e); sortie(e, 0.2); o.start(t); o.stop(t + duree + 0.05);
  };
  // Carillon doré quand la lueur s'allume
  const carillon = (t) => [880, 1320, 1760, 2640].forEach((f, i) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const e = ctx.createGain(), d = t + i * 0.045;
    e.gain.setValueAtTime(0, d); e.gain.linearRampToValueAtTime(0.055 / (i + 1), d + 0.03); e.gain.exponentialRampToValueAtTime(0.0001, d + 1.9);
    o.connect(e); sortie(e, 0.7); o.start(d); o.stop(d + 2.1);
  });

  // Sons continus : grondement et grincement de la porte, nappe du couloir doré
  const gr = ctx.createBufferSource(); gr.buffer = bruit; gr.loop = true;
  const grFiltre = ctx.createBiquadFilter(); grFiltre.type = 'lowpass'; grFiltre.frequency.value = 140;
  const grG = ctx.createGain(); grG.gain.value = 0;
  gr.connect(grFiltre); grFiltre.connect(grG); sortie(grG, 0.15); gr.start();
  const grince = ctx.createOscillator(); grince.type = 'sawtooth'; grince.frequency.value = 64;
  const grinceFiltre = ctx.createBiquadFilter(); grinceFiltre.type = 'bandpass'; grinceFiltre.frequency.value = 300; grinceFiltre.Q.value = 6;
  const grinceG = ctx.createGain(); grinceG.gain.value = 0;
  grince.connect(grinceFiltre); grinceFiltre.connect(grinceG); sortie(grinceG, 0.3); grince.start();
  const nappeFiltre = ctx.createBiquadFilter(); nappeFiltre.type = 'lowpass'; nappeFiltre.frequency.value = 900;
  const nappeG = ctx.createGain(); nappeG.gain.value = 0;
  [220, 277.18, 329.63, 440].forEach((f) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 10; o.connect(nappeFiltre); o.start(); });
  nappeFiltre.connect(nappeG); sortie(nappeG, 0.8);

  let initialise = false, pPrec = 0, crans = 0, penes = 0, deverrouille = false, ouverte = false;
  const etatDe = (p) => {
    let n = 0; for (let i = 0; i < 16; i++) if (ss(0.11 + i * 0.006, 0.18 + i * 0.006, p) > 0.5) n++;
    return { crans: Math.floor(ss(0.08, 0.26, p) * 5 * Math.PI / (Math.PI / 12)), penes: n };
  };

  function maj(p, dt) {
    const t = ctx.currentTime;
    const e = etatDe(p);
    // Première image : on se cale sur l'état actuel sans rejouer ce qui est déjà passé.
    if (!initialise) { initialise = true; pPrec = p; crans = e.crans; penes = e.penes; deverrouille = p >= 0.265; ouverte = p >= 0.47; return; }
    const vitesse = Math.abs(p - pPrec) / Math.max(dt, 0.001); pPrec = p;
    // Volant : un cliquet tous les 15°
    if (e.crans > crans) { for (let i = 0; i < Math.min(4, e.crans - crans); i++) clic(t + i * 0.016, 2500 + Math.random() * 700, 0.16); }
    crans = e.crans;
    // Tiges : un « clac » par tige qui rentre
    if (e.penes > penes) { for (let i = 0; i < Math.min(6, e.penes - penes); i++) { clic(t + i * 0.035, 1800, 0.24); choc(t + i * 0.035, 115, 0.11, 0.12); } }
    penes = e.penes;
    // Déclic final, lueur et carillon
    if (!deverrouille && p >= 0.265) { deverrouille = true; clic(t, 4200, 0.34); choc(t, 68, 0.5, 0.55); carillon(t + 0.12); }
    if (deverrouille && p < 0.2) deverrouille = false;
    // Porte : grondement et grincement proportionnels à la vitesse d'ouverture
    const force = clamp(vitesse * 6, 0, 1) * (p > 0.26 && p < 0.52 ? 1 : 0);
    grG.gain.setTargetAtTime(force * 0.55, t, 0.09);
    grFiltre.frequency.setTargetAtTime(110 + force * 200, t, 0.1);
    grinceG.gain.setTargetAtTime(force * 0.07, t, 0.12);
    grince.frequency.setTargetAtTime(60 + force * 28 + Math.sin(t * 2.7) * 4, t, 0.12);
    // Fin de course de la porte : choc sourd
    if (!ouverte && p >= 0.47) { ouverte = true; choc(t, 46, 0.6, 1.0); }
    if (ouverte && p < 0.4) ouverte = false;
    // Couloir doré : nappe douce
    nappeG.gain.setTargetAtTime(ss(0.5, 0.62, p) * 0.045, t, 0.5);
  }

  return {
    activer() { if (ctx.state !== 'running') ctx.resume(); maitre.gain.setTargetAtTime(0.75, ctx.currentTime, 0.12); },
    couper() { maitre.gain.setTargetAtTime(0, ctx.currentTime, 0.06); },
    maj,
  };
}
