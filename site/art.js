/* Illustrationen der Vorschau (eigene SVG-Zeichnungen, keine Herstellerfotos: Bildrechte ungeklärt, Punkt L11).
   Die Farbe der Produktabbildung folgt der gewählten Variante. */
window.AW = window.AW || {};
{
let n = 0;
const uid = () => 'a' + (++n);
function shade(hex, p) {
  const h = hex.replace('#', ''); const v = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16);
  const f = c => Math.max(0, Math.min(255, Math.round(p < 0 ? c * (1 + p) : c + (255 - c) * p)));
  return '#' + [v >> 16 & 255, v >> 8 & 255, v & 255].map(f).map(x => x.toString(16).padStart(2, '0')).join('');
}
AW.shade = shade;
const BG = { blanket: ['#fff6ec', '#f3dcc4'], underbed: ['#fff6ec', '#f1d9c2'], foot: ['#fff6ec', '#f3dcc4'], fan: ['#eef6fb', '#cfe3ef'], panel: ['#eef6fb', '#d3e4ef'], oil: ['#eef6fb', '#cfe0ec'], dehum: ['#eefaf8', '#cde8e4'], pallet: ['#fbf4e6', '#ead8b4'] };

AW.art = function (type, hex, opts) {
  opts = opts || {};
  const c = hex || '#0094c6', id = uid();
  const hi = shade(c, .28), lo = shade(c, -.28), dk = '#1b2a3d';
  const g = `url(#g${id})`, gv = `url(#v${id})`;
  const shadow = (cx, w, y = 340) => `<ellipse cx="${cx}" cy="${y}" rx="${w}" ry="${w / 9}" fill="#0a1a2e" opacity=".16" filter="url(#b${id})"/>`;
  const S = {
    blanket: `${shadow(200, 150)}
      <path d="M62 300c0-20 14-34 34-34h208c20 0 34 14 34 34v18c0 12-10 22-22 22H84c-12 0-22-10-22-22z" fill="${lo}"/>
      <rect x="62" y="150" width="276" height="160" rx="30" fill="${g}"/>
      <rect x="62" y="150" width="276" height="160" rx="30" fill="url(#k${id})" opacity=".22"/>
      <path d="M62 200h276M62 258h276" stroke="${hi}" stroke-width="7" opacity=".8"/>
      <rect x="80" y="112" width="240" height="64" rx="26" fill="${gv}"/>
      <path d="M100 130h200" stroke="#fff" stroke-width="5" opacity=".25" stroke-linecap="round"/>
      <path d="M326 282c34 0 36 34 10 46" fill="none" stroke="${dk}" stroke-width="5" stroke-linecap="round"/>
      <rect x="306" y="322" width="50" height="28" rx="9" fill="${dk}"/><circle cx="321" cy="336" r="4.5" fill="#ffb347"/><rect x="330" y="332" width="18" height="8" rx="3" fill="#3b4c63"/>`,
    underbed: `${shadow(200, 160, 330)}
      <rect x="44" y="200" width="312" height="96" rx="18" fill="#eef2f6"/><rect x="44" y="200" width="312" height="22" rx="11" fill="#fff"/>
      <rect x="44" y="270" width="312" height="26" rx="8" fill="#c7d2de"/>
      <rect x="62" y="176" width="276" height="40" rx="14" fill="${g}"/>
      <path d="M80 196q16-16 32 0t32 0 32 0 32 0 32 0 32 0 32 0 32 0" fill="none" stroke="#ff8a3c" stroke-width="5" stroke-linecap="round"/>
      <rect x="70" y="150" width="80" height="34" rx="14" fill="#fff" stroke="#dbe3ea" stroke-width="2"/>
      <rect x="44" y="296" width="20" height="36" rx="5" fill="${dk}"/><rect x="336" y="296" width="20" height="36" rx="5" fill="${dk}"/>
      <path d="M338 196c30 0 30 46 2 56" fill="none" stroke="${dk}" stroke-width="5"/><rect x="322" y="248" width="40" height="24" rx="8" fill="${dk}"/><circle cx="335" cy="260" r="4" fill="#ffb347"/>`,
    foot: `${shadow(200, 120)}
      <path d="M100 318c-24 0-36-22-28-56l20-96c8-34 36-52 74-52h68c38 0 66 18 74 52l20 96c8 34-4 56-28 56z" fill="${g}"/>
      <path d="M100 318c-24 0-36-22-28-56l20-96c8-34 36-52 74-52h68c38 0 66 18 74 52l20 96c8 34-4 56-28 56z" fill="url(#k${id})" opacity=".18"/>
      <ellipse cx="200" cy="138" rx="78" ry="24" fill="${lo}"/><ellipse cx="200" cy="134" rx="66" ry="16" fill="#0a1a2e" opacity=".35"/>
      <path d="M100 262h200" stroke="${hi}" stroke-width="7"/>
      <path d="M300 292c40 0 42 40 12 52" fill="none" stroke="${dk}" stroke-width="5" stroke-linecap="round"/><rect x="294" y="336" width="42" height="22" rx="8" fill="${dk}"/>`,
    fan: `${shadow(200, 100)}
      <rect x="116" y="96" width="168" height="232" rx="40" fill="${g}"/>
      <rect x="116" y="96" width="168" height="232" rx="40" fill="none" stroke="#0a1a2e" stroke-opacity=".12" stroke-width="3"/>
      <rect x="132" y="108" width="40" height="200" rx="20" fill="#fff" opacity=".18"/>
      <circle cx="200" cy="196" r="64" fill="#0a1a2e" opacity=".14"/>
      ${[0, 1, 2, 3, 4].map(i => `<circle cx="200" cy="196" r="${16 + i * 11}" fill="none" stroke="#0a1a2e" stroke-opacity=".38" stroke-width="3"/>`).join('')}
      <circle cx="200" cy="196" r="10" fill="#ff8a3c"/>
      <rect x="160" y="282" width="80" height="18" rx="9" fill="#0a1a2e" opacity=".3"/><circle cx="178" cy="291" r="4" fill="#ffb347"/>
      <path d="M302 150q22 22 0 44t0 44M326 138q24 28 0 56t0 56" fill="none" stroke="#ff8a3c" stroke-width="6" stroke-linecap="round" opacity=".75"/>`,
    panel: `<rect x="0" y="0" width="400" height="300" fill="#fff" opacity=".35"/><rect x="0" y="300" width="400" height="100" fill="#0a1a2e" opacity=".05"/>
      <rect x="86" y="96" width="228" height="156" rx="10" fill="#0a1a2e" opacity=".14" transform="translate(8 10)"/>
      <rect x="86" y="96" width="228" height="156" rx="10" fill="${g}"/>
      <path d="M86 106l120 0-120 90z" fill="#fff" opacity=".14"/>
      <rect x="86" y="96" width="228" height="156" rx="10" fill="none" stroke="#0a1a2e" stroke-opacity=".12" stroke-width="3"/>
      <path d="M118 286q22-14 44 0t44 0 44 0 44 0" fill="none" stroke="#ff8a3c" stroke-width="6" stroke-linecap="round" opacity=".85"/>
      <path d="M118 312q22-14 44 0t44 0 44 0 44 0" fill="none" stroke="#ff8a3c" stroke-width="6" stroke-linecap="round" opacity=".5"/>`,
    oil: `${shadow(200, 140)}
      ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${96 + i * 26}" y="104" width="22" height="200" rx="11" fill="${g}"/><rect x="${100 + i * 26}" y="112" width="5" height="180" rx="2.5" fill="#fff" opacity=".35"/>`).join('')}
      <rect x="88" y="294" width="224" height="16" rx="7" fill="${lo}"/>
      <circle cx="110" cy="324" r="12" fill="${dk}"/><circle cx="290" cy="324" r="12" fill="${dk}"/>
      <rect x="292" y="116" width="46" height="46" rx="10" fill="${dk}"/><circle cx="315" cy="139" r="10" fill="#ffb347"/><circle cx="315" cy="139" r="4" fill="${dk}"/>`,
    dehum: `${shadow(200, 100)}
      <rect x="118" y="84" width="164" height="252" rx="30" fill="${g}"/>
      <rect x="132" y="96" width="34" height="226" rx="17" fill="#fff" opacity=".2"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="144" y="${106 + i * 12}" width="112" height="5" rx="2.5" fill="#0a1a2e" opacity=".3"/>`).join('')}
      <rect x="134" y="226" width="132" height="94" rx="14" fill="#0094c6" opacity=".16" stroke="#0a1a2e" stroke-opacity=".2" stroke-width="3"/>
      <rect x="138" y="280" width="124" height="36" rx="10" fill="#0094c6" opacity=".35"/>
      <path d="M200 240c-12 18-16 25-16 34a16 16 0 0 0 32 0c0-9-4-16-16-34z" fill="#0094c6"/>
      <circle cx="252" cy="190" r="6" fill="#22c55e"/>`,
    pallet: `${shadow(200, 160, 352)}
      <rect x="62" y="304" width="276" height="16" rx="3" fill="#b8925c"/><rect x="62" y="330" width="276" height="12" rx="3" fill="#a17d4b"/>
      ${[0, 1, 2].map(k => `<rect x="${74 + k * 116}" y="318" width="28" height="14" fill="#8b6a40"/>`).join('')}
      ${[0, 1, 2, 3].map(r => [0, 1, 2].map(k => { const x = 70 + k * 86 + (r % 2 ? 10 : 0), y = 252 - r * 48; return `<rect x="${x}" y="${y}" width="84" height="48" rx="14" fill="${g}" stroke="${lo}" stroke-width="2"/><rect x="${x + 6}" y="${y + 6}" width="72" height="12" rx="6" fill="#fff" opacity=".2"/><rect x="${x + 24}" y="${y + 20}" width="36" height="14" rx="3" fill="#fff" opacity=".75"/>`; }).join('')).join('')}
      <path d="M66 100h268" stroke="#fff" stroke-width="2" opacity=".0"/>`
  };
  const [b1, b2] = BG[type] || ['#fff', '#e9f0f6'];
  const t = opts.tag === false ? '' : `<text x="386" y="390" text-anchor="end" font-size="12" fill="#0a1a2e" fill-opacity=".4" font-family="system-ui,sans-serif">Illustration</text>`;
  return `<svg viewBox="0 0 400 400" role="img" aria-label="${opts.label || 'Illustration'}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
    <linearGradient id="v${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset="1" stop-color="${c}"/></linearGradient>
    <pattern id="k${id}" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 11h22M11 0v22" stroke="#fff" stroke-width="2"/></pattern>
    <radialGradient id="r${id}" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/></radialGradient>
    <filter id="b${id}" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="6"/></filter></defs>
    <rect width="400" height="400" fill="url(#r${id})"/>${S[type] || ''}${t}</svg>`;
};

/* ---------- Szenen (Atmosphäre) ---------- */
const snow = (k, w, h, s) => Array.from({ length: k }, (_, i) => { const x = (i * 97 + s * 31) % w, y = (i * 53 + s * 17) % h; return `<circle cx="${x}" cy="${y}" r="${1.2 + (i % 3) * .8}" fill="#fff" opacity="${.5 + (i % 4) * .12}"/>`; }).join('');
const win = (x, y, w, h, id, moon) => `<g><rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${h + 20}" rx="8" fill="#e8dccb"/>
  <svg x="${x}" y="${y}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="url(#sky${id})"/>${moon ? `<circle cx="${w * .72}" cy="${h * .28}" r="${w * .09}" fill="#fff6d8"/>` : ''}
  <path d="M0 ${h * .78}q${w * .25} -${h * .14} ${w * .5} 0t${w * .5} 0V${h}H0z" fill="#dfe9f2"/>${snow(26, w, h * .8, x)}</svg>
  <path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="#e8dccb" stroke-width="8"/></g>`;
const defs = id => `<defs><linearGradient id="sky${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1f3a"/><stop offset="1" stop-color="#2a4a75"/></linearGradient>
  <radialGradient id="glow${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb35c" stop-opacity=".75"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
  <linearGradient id="wall${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e3cf"/><stop offset="1" stop-color="#e9d2b5"/></linearGradient>
  <linearGradient id="floor${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b88a5c"/><stop offset="1" stop-color="#8f6640"/></linearGradient>
  <filter id="sf${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter></defs>`;
const room = id => `<rect width="600" height="400" fill="url(#wall${id})"/><rect y="300" width="600" height="100" fill="url(#floor${id})"/>
  ${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${i * 100} 300l-30 100" stroke="#7a5534" stroke-opacity=".25" stroke-width="2"/>`).join('')}
  <rect y="294" width="600" height="10" fill="#d9c2a3"/>`;
const lamp = (x, id) => `<circle cx="${x}" cy="120" r="120" fill="url(#glow${id})"/><path d="M${x} 130v170" stroke="#2b2b2b" stroke-width="5"/><ellipse cx="${x}" cy="300" rx="26" ry="6" fill="#2b2b2b"/>
  <path d="M${x - 38} 130l14-56h48l14 56z" fill="#f7d9a8"/><path d="M${x - 38} 130h76" stroke="#e7b874" stroke-width="4"/>`;
const plant = x => `<rect x="${x - 22}" y="256" width="44" height="46" rx="8" fill="#c56a3a"/>${[[-30, -70], [-8, -90], [16, -80], [34, -56], [-40, -40]].map(([dx, dy]) => `<path d="M${x} 258q${dx / 2} ${dy / 2} ${dx} ${dy}q${-dx / 6} ${-dy / 3} ${-dx} ${-dy}z" fill="#3f7d55"/>`).join('')}`;

AW.scene = function (kind, label) {
  const id = uid();
  const W = { living: () => `${room(id)}${win(360, 60, 180, 160, id, true)}${lamp(90, id)}
      <ellipse cx="300" cy="372" rx="210" ry="24" fill="#a43d2b" opacity=".55"/>
      <g filter="url(#sf${id})" opacity=".25"><ellipse cx="300" cy="350" rx="170" ry="14" fill="#000"/></g>
      <path d="M150 340v-90c0-26 18-40 44-40h212c26 0 44 14 44 40v90z" fill="#3c5f88"/>
      <rect x="132" y="262" width="336" height="66" rx="22" fill="#4a72a1"/><rect x="132" y="262" width="60" height="70" rx="22" fill="#3c5f88"/><rect x="408" y="262" width="60" height="70" rx="22" fill="#3c5f88"/>
      <path d="M220 230h150c16 0 24 10 24 22v70H210v-74c0-12 0-18 10-18z" fill="#c2410c"/>
      <path d="M210 262h184M210 292h184" stroke="#fb923c" stroke-width="5" opacity=".7"/><path d="M394 250v80" stroke="#9a3412" stroke-width="3"/>
      <rect x="230" y="232" width="56" height="38" rx="12" fill="#f4e6d2" transform="rotate(-8 258 251)"/>
      <rect x="148" y="328" width="12" height="20" fill="#2b3e57"/><rect x="440" y="328" width="12" height="20" fill="#2b3e57"/>
      ${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${488 + i * 13}" y="236" width="11" height="96" rx="5.5" fill="#f6f8fa" stroke="#c9d3dd"/>`).join('')}<rect x="484" y="328" width="98" height="9" rx="4" fill="#9fb0c2"/>
      <path d="M505 222q10 10 0 20M535 216q10 12 0 24M565 222q10 10 0 20" fill="none" stroke="#fb923c" stroke-width="3.5" stroke-linecap="round"/>${plant(40)}`,
    bedroom: () => `${room(id)}${win(70, 50, 150, 140, id, true)}
      <rect x="250" y="120" width="300" height="120" rx="16" fill="#8a6a4f"/>
      <rect x="230" y="240" width="350" height="80" rx="14" fill="#f4f6f8"/><rect x="230" y="300" width="350" height="22" rx="6" fill="#cfd8e2"/>
      <rect x="248" y="226" width="100" height="40" rx="16" fill="#fff" stroke="#d8dee5" stroke-width="2"/>
      <path d="M360 262q18-14 36 0t36 0 36 0 36 0 36 0" fill="none" stroke="#ff8a3c" stroke-width="5" stroke-linecap="round" opacity=".9"/>
      <path d="M340 244h236v60c-60 10-170 10-236 0z" fill="#5b7fa8"/><path d="M340 244h236" stroke="#7fa3c9" stroke-width="6"/>
      <rect x="236" y="320" width="16" height="30" fill="#6b5039"/><rect x="558" y="320" width="16" height="30" fill="#6b5039"/>
      <circle cx="160" cy="210" r="110" fill="url(#glow${id})"/><rect x="120" y="250" width="80" height="60" rx="6" fill="#8a6a4f"/><rect x="146" y="214" width="28" height="36" rx="4" fill="#3b3b3b"/><path d="M134 214l10-34h32l10 34z" fill="#f7d9a8"/>`,
    office: () => `${room(id)}${win(400, 50, 160, 140, id, false)}
      <rect x="60" y="190" width="300" height="14" rx="4" fill="#6b5039"/><rect x="76" y="204" width="12" height="96" fill="#6b5039"/><rect x="332" y="204" width="12" height="96" fill="#6b5039"/>
      <rect x="150" y="128" width="120" height="62" rx="6" fill="#1f2c3d"/><rect x="156" y="134" width="108" height="50" rx="3" fill="#3d6a9a"/><path d="M140 190h140" stroke="#9aa7b5" stroke-width="5" stroke-linecap="round"/>
      <rect x="90" y="160" width="34" height="30" rx="6" fill="#c2410c"/><path d="M98 156q6-10 0-18M112 156q6-10 0-18" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.5"/>
      <path d="M200 300l10-70h70l10 70" fill="#2f4766"/><rect x="196" y="214" width="98" height="22" rx="10" fill="#3c5f88"/>
      <path d="M150 300c-12 0-18-10-14-26l8-38c4-14 14-22 32-22h20c16 0 26 8 30 22l8 38c4 16-2 26-14 26z" fill="#a8774e"/><ellipse cx="183" cy="220" rx="30" ry="9" fill="#6e4a2d"/>
      <rect x="300" y="236" width="50" height="64" rx="14" fill="#ecebe7" stroke="#c9ccd1" stroke-width="2"/>${[0, 1, 2].map(i => `<circle cx="325" cy="262" r="${6 + i * 6}" fill="none" stroke="#8b97a6" stroke-width="2"/>`).join('')}
      <path d="M356 250q10 10 0 20t0 20" fill="none" stroke="#fb923c" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="320" cy="240" r="90" fill="url(#glow${id})" opacity=".5"/>${plant(520)}`,
    damp: () => `<rect width="600" height="400" fill="#e6eef0"/><rect y="300" width="600" height="100" fill="#b7c4c9"/>
      ${Array.from({ length: 12 }, (_, i) => `<path d="M0 ${i * 26}h600" stroke="#cfdadf" stroke-width="2"/>`).join('')}
      ${win(70, 60, 170, 150, id, false)}${Array.from({ length: 14 }, (_, i) => `<path d="M${84 + (i * 37) % 150} ${80 + (i * 29) % 120}c-3 6-4 8-4 10a4 4 0 0 0 8 0c0-2-1-4-4-10z" fill="#9fd3e8" opacity=".9"/>`).join('')}
      <rect x="300" y="180" width="200" height="120" rx="10" fill="#fff" stroke="#c9d6dc" stroke-width="3"/><path d="M320 200h160M320 230h160M320 260h160" stroke="#9db7c4" stroke-width="3" stroke-dasharray="10 8"/>
      <g transform="translate(470 170)"><ellipse cx="45" cy="134" rx="50" ry="8" fill="#000" opacity=".12"/><rect x="0" y="0" width="90" height="132" rx="18" fill="#f2f5f7" stroke="#c9d3da" stroke-width="2"/>${[0, 1, 2, 3].map(i => `<rect x="14" y="${12 + i * 9}" width="62" height="4" rx="2" fill="#8fa1ad"/>`).join('')}<rect x="10" y="74" width="70" height="48" rx="10" fill="#0094c6" opacity=".25"/><circle cx="72" cy="60" r="4" fill="#22c55e"/></g>`,
    stove: () => `${room(id)}<rect x="0" y="0" width="600" height="300" fill="#2a1d16" opacity=".12"/>
      <circle cx="250" cy="200" r="190" fill="url(#glow${id})"/>
      <rect x="190" y="90" width="120" height="210" rx="14" fill="#2b2f36"/><rect x="236" y="20" width="28" height="70" fill="#2b2f36"/>
      <rect x="206" y="150" width="88" height="80" rx="10" fill="#111"/><path d="M224 226c0-26 14-30 14-52 10 12 8 22 16 28 4-12 0-20 4-30 14 16 20 30 20 54z" fill="#ff8a1c"/><path d="M236 226c0-14 8-18 8-30 6 8 6 12 10 18 4-6 2-10 4-16 8 10 10 18 10 28z" fill="#ffd36b"/>
      <rect x="198" y="242" width="104" height="10" rx="5" fill="#4a505a"/>
      <rect x="360" y="300" width="200" height="10" fill="#b8925c"/>${[0, 1, 2].map(r => [0, 1, 2].map(k => `<rect x="${364 + k * 64 + (r % 2 ? 8 : 0)}" y="${262 - r * 38}" width="62" height="38" rx="10" fill="#e2c48e" stroke="#b8925c" stroke-width="2"/><rect x="${382 + k * 64 + (r % 2 ? 8 : 0)}" y="${274 - r * 38}" width="26" height="11" rx="2" fill="#fff" opacity=".7"/>`).join('')).join('')}
      <rect x="70" y="250" width="70" height="50" rx="8" fill="#8a6a4f"/><path d="M80 250c0-14 10-20 25-20s25 6 25 20" fill="#c9a46a"/>`
  };
  return `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label || 'Illustration'}" xmlns="http://www.w3.org/2000/svg">${defs(id)}${(W[kind] || W.living)()}</svg>`;
};

AW.heroArt = () => AW.scene('living', 'Illustration: Wohnzimmer am Winterabend mit Sofa, Heizdecke, Ölradiator und verschneitem Fenster');

AW.logo = function () {
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2d35"/><stop offset="1" stop-color="#111318"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#lg)"/><path d="M20 8c4 6 9 9 9 16a9 9 0 0 1-18 0c0-4 2-7 5-9 0 3 1 5 3 6 1-5-1-9 1-13z" fill="#e8452c"/><path d="M20 22c2 3 4 4 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z" fill="#ffb347"/></svg>`;
};
}
