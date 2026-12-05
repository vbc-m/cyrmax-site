/* ==========================================================
   Pages de partage des biens
   ----------------------------------------------------------
   Lancé par GitHub Actions à chaque mise en ligne (.github/workflows/deploy.yml).
   Pour chaque bien disponible de data/biens.json, crée :
     biens/<identifiant>/index.html  → balises Open Graph (titre, prix, photo)
                                       lues par WhatsApp, Facebook, Messenger…
                                       puis renvoi du visiteur vers la carte du bien
     biens/<identifiant>/apercu.jpg  → image 1200 × 630 (photo + bandeau Cyrmax)

   Pourquoi : WhatsApp ne lance pas le JavaScript du site, il lit seulement le HTML
   de l'adresse partagée. Une page par bien lui donne la bonne photo et le bon titre.

   En local :  npm install  puis  npm run pages-biens -- <dossier de sortie>
   (par défaut le dossier courant, donc biens/ est créé à côté de index.html).
   ========================================================== */

import { readFile, mkdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SITE = "https://cyrmax.brussels";
const RACINE = process.cwd();                        // dossier du dépôt
const SORTIE = path.resolve(process.argv[2] ?? "."); // dossier publié

const STATUTS = {
  "a-vendre": "À vendre",
  "a-louer": "À louer",
  "sous-option": "Sous option",
};
const euros = new Intl.NumberFormat("fr-BE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

// Mêmes règles que js/main.js (garder les deux identiques)
function estLocation(bien) {
  if (bien.statut === "a-louer" || bien.statut === "loue") return true;
  if (bien.statut === "sous-option") return bien.prix > 0 && bien.prix < 10000;
  return false;
}
function slugBien(bien) {
  return `${bien.titre} ${bien.commune ?? ""}`
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Échappe les caractères spéciaux avant de les placer dans du HTML ou du SVG
const esc = (texte) => String(texte ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function prixTexte(bien) {
  if (!bien.prix) return "Prix sur demande";
  return euros.format(bien.prix).replace(/ | /g, " ") + (estLocation(bien) ? " / mois" : "");
}

function resume(bien) {
  return [
    bien.type && bien.chambres > 0 ? `${bien.type} ${bien.chambres} ch.` : bien.type,
    bien.surface ? `${bien.surface} m²` : null,
    bien.commune,
    prixTexte(bien),
  ].filter(Boolean).join(" · ");
}

/* Image d'aperçu : photo recadrée en 1200 × 630 + bandeau en bas.
   Le texte est dessiné en SVG puis posé sur la photo par sharp. */
async function creerApercu(bien, destination) {
  const photo = (bien.photos ?? []).find(Boolean);
  const largeur = 1200, hauteur = 630, bandeau = 110;

  let base;
  if (photo) {
    base = sharp(path.join(RACINE, decodeURI(photo).replace(/^\//, "")))
      .rotate() // respecte l'orientation des photos de téléphone
      .resize(largeur, hauteur, { fit: "cover", position: "attention" }); // cadre sur la zone la plus intéressante
  } else {
    base = sharp({ create: { width: largeur, height: hauteur, channels: 3, background: "#E8DFD1" } });
  }

  const statut = STATUTS[bien.statut] ?? "À vendre";
  const ligne1 = [bien.type, bien.commune].filter(Boolean).join(" · ");
  const svg = `
  <svg width="${largeur}" height="${hauteur}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="${hauteur - bandeau}" width="${largeur}" height="${bandeau}" fill="#1C1B19"/>
    <rect x="0" y="${hauteur - bandeau}" width="${largeur}" height="6" fill="#C8441F"/>
    <rect x="40" y="36" rx="26" ry="26" width="${statut.length * 19 + 56}" height="52" fill="#C8441F"/>
    <text x="68" y="71" font-family="DejaVu Sans, Arial, sans-serif" font-size="26" font-weight="700"
          letter-spacing="2" fill="#fff">${esc(statut.toUpperCase())}</text>
    <text x="40" y="${hauteur - 62}" font-family="DejaVu Sans, Arial, sans-serif" font-size="24"
          fill="#E8DFD1">${esc(ligne1)}</text>
    <text x="40" y="${hauteur - 24}" font-family="DejaVu Sans, Arial, sans-serif" font-size="34"
          font-weight="700" fill="#fff">${esc(prixTexte(bien))}</text>
    <text x="${largeur - 40}" y="${hauteur - 42}" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif"
          font-size="26" font-weight="700" fill="#C8441F">cyrmax.brussels</text>
  </svg>`;

  await base
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .jpeg({ quality: 78, mozjpeg: true }) // JPEG : le format le mieux accepté par WhatsApp
    .toFile(destination);
}

function pageHtml(bien, slug, image) {
  const url = `${SITE}/biens/${slug}/`;
  const cible = `/?bien=${slug}#biens`;
  const titre = `${bien.titre} — ${prixTexte(bien)}`;
  const description = `${resume(bien)}. Cyrmax Properties, agence immobilière à Bruxelles.`;
  return `<!DOCTYPE html>
<html lang="fr-BE">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(titre)} | Cyrmax Properties</title>
  <meta name="description" content="${esc(description)}">
  <!-- Page technique pour les aperçus de partage : pas dans Google -->
  <meta name="robots" content="noindex, follow">
  <link rel="canonical" href="${SITE}/">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Cyrmax Properties">
  <meta property="og:locale" content="fr_BE">
  <meta property="og:title" content="${esc(titre)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(bien.titre)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">

  <!-- Le visiteur est envoyé tout de suite vers la carte du bien sur la page d'accueil -->
  <script>location.replace(${JSON.stringify(cible)});</script>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center;
           background: #F4EFE7; color: #1C1B19; font: 17px/1.5 system-ui, sans-serif; text-align: center; }
    a { color: #C8441F; font-weight: 700; }
  </style>
</head>
<body>
  <p>${esc(bien.titre)}<br><a href="${cible}">Voir le bien sur cyrmax.brussels →</a></p>
</body>
</html>
`;
}

const { biens = [] } = JSON.parse(await readFile(path.join(RACINE, "data/biens.json"), "utf8"));
const aPublier = biens.filter((b) => b && b.titre && b.publie !== false && STATUTS[b.statut]);

// On repart de zéro : les biens vendus ou supprimés n'ont plus de page
const dossierBiens = path.join(SORTIE, "biens");
await rm(dossierBiens, { recursive: true, force: true });

const vus = new Set();
for (const bien of aPublier) {
  const slug = slugBien(bien);
  if (!slug || vus.has(slug)) { console.warn(`Ignoré (identifiant vide ou en double) : ${bien.titre}`); continue; }
  vus.add(slug);
  const dossier = path.join(dossierBiens, slug);
  await mkdir(dossier, { recursive: true });
  // Si la photo est illisible, on garde l'image d'aperçu générale du site
  let image = `${SITE}/biens/${slug}/apercu.jpg`;
  try {
    await creerApercu(bien, path.join(dossier, "apercu.jpg"));
  } catch (err) {
    console.warn(`Image d'aperçu impossible pour « ${bien.titre} » : ${err.message}`);
    image = `${SITE}/assets/og-image.png`;
  }
  await writeFile(path.join(dossier, "index.html"), pageHtml(bien, slug, image));
  console.log(`✓ /biens/${slug}/`);
}
console.log(`${vus.size} page(s) de partage créée(s).`);
