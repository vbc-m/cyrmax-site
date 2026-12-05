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

/* Image d'aperçu 1200 × 630 : la photo en plein cadre, une fiche « papier » en bas à gauche
   (même style que le site : bordure encre, ombre décalée, filet brique) et le logo en haut à droite.
   Les textes sont dessinés avec les polices du site, rangées dans scripts/fonts (licence OFL). */
const POLICES = path.join(RACINE, "scripts/fonts");
const COULEURS = { papier: "#F4EFE7", encre: "#1C1B19", encreDouce: "#4A4741", brique: "#C8441F" };

// Transforme un texte en image PNG transparente (moteur Pango de sharp) ; renvoie aussi sa taille
async function texte(contenu, { police, fichier, taille, couleur, espacement = 0 }) {
  const markup = `<span foreground="${couleur}" letter_spacing="${Math.round(espacement * 1024)}">${esc(contenu)}</span>`;
  const { data, info } = await sharp({
    text: { text: markup, font: `${police} ${taille}`, fontfile: path.join(POLICES, fichier), rgba: true, dpi: 72 },
  }).png().toBuffer({ resolveWithObject: true });
  return { input: data, width: info.width, height: info.height };
}

async function creerApercu(bien, destination) {
  const L = 1200, H = 630;
  const photo = (bien.photos ?? []).find(Boolean);

  const base = photo
    ? sharp(path.join(RACINE, decodeURI(photo).replace(/^\//, "")))
        .rotate() // respecte l'orientation des photos de téléphone
        .resize(L, H, { fit: "cover", position: "attention" }) // cadre sur la zone la plus intéressante
    : sharp({ create: { width: L, height: H, channels: 3, background: "#E8DFD1" } });

  // --- Textes de la fiche ---
  const statut = (STATUTS[bien.statut] ?? "À vendre").toUpperCase();
  const kicker = await texte([statut, bien.commune?.toUpperCase()].filter(Boolean).join("  ·  "),
    { police: "Archivo Bold", fichier: "Archivo-Bold.ttf", taille: 19, couleur: COULEURS.brique, espacement: 2.2 });
  const montant = bien.prix ? euros.format(bien.prix).replace(/ | /g, " ") : "Prix sur demande";
  const prix = await texte(montant,
    { police: "Archivo SemiExpanded ExtraBold", fichier: "ArchivoSemiExpanded-ExtraBold.ttf", taille: bien.prix ? 62 : 46, couleur: COULEURS.encre });
  const parMois = bien.prix && estLocation(bien)
    ? await texte("/ mois", { police: "Archivo Medium", fichier: "Archivo-Medium.ttf", taille: 26, couleur: COULEURS.encreDouce })
    : null;
  const details = [
    bien.type,
    bien.chambres > 0 ? `${bien.chambres} ch.` : null,
    bien.surface ? `${bien.surface} m²` : null,
    bien.peb ? `PEB ${bien.peb}` : null,
  ].filter(Boolean).join("  ·  ");
  const ligne = details
    ? await texte(details, { police: "Archivo Medium", fichier: "Archivo-Medium.ttf", taille: 24, couleur: COULEURS.encreDouce })
    : null;

  // --- Dimensions de la fiche, calculées d'après les textes ---
  const pad = 34, filet = 8, ombre = 12;
  const largeurPrix = prix.width + (parMois ? 12 + parMois.width : 0);
  const fw = Math.min(L - 120, Math.max(440, kicker.width, largeurPrix, ligne?.width ?? 0) + pad * 2);
  const fh = filet + pad - 6 + kicker.height + 14 + prix.height + (ligne ? 12 + ligne.height : 0) + pad - 4;
  const fx = 48, fy = H - 48 - ombre - fh;

  // --- Logo en haut à droite : pastille papier avec le pictogramme + cyrmax.brussels ---
  const logo = await sharp(path.join(RACINE, "assets/favicon.svg"), { density: 300 }).resize({ height: 38 }).png().toBuffer({ resolveWithObject: true });
  const site = await texte("cyrmax.brussels", { police: "Archivo Bold", fichier: "Archivo-Bold.ttf", taille: 22, couleur: COULEURS.encre });
  const pillH = 60, pillW = 22 + logo.info.width + 12 + site.width + 26;
  const px = L - 40 - pillW, py = 36;

  const formes = `
  <svg width="${L}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="voile" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.45" stop-color="${COULEURS.encre}" stop-opacity="0"/>
        <stop offset="1" stop-color="${COULEURS.encre}" stop-opacity="0.45"/>
      </linearGradient>
    </defs>
    <rect width="${L}" height="${H}" fill="url(#voile)"/>
    <rect x="${fx + ombre}" y="${fy + ombre}" width="${fw}" height="${fh}" rx="6" fill="${COULEURS.encre}"/>
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="6" fill="${COULEURS.papier}" stroke="${COULEURS.encre}" stroke-width="3"/>
    <path d="M${fx + 1.5} ${fy + filet + 1.5} V${fy + 7.5} Q${fx + 1.5} ${fy + 1.5} ${fx + 7.5} ${fy + 1.5} H${fx + fw - 7.5} Q${fx + fw - 1.5} ${fy + 1.5} ${fx + fw - 1.5} ${fy + 7.5} V${fy + filet + 1.5} Z" fill="${COULEURS.brique}"/>
    <rect x="${px}" y="${py}" width="${pillW}" height="${pillH}" rx="${pillH / 2}" fill="${COULEURS.papier}"/>
  </svg>`;

  // --- Placement des textes dans la fiche ---
  let y = fy + filet + pad - 6;
  const calques = [{ input: Buffer.from(formes), top: 0, left: 0 }];
  calques.push({ input: kicker.input, left: fx + pad, top: y }); y += kicker.height + 14;
  calques.push({ input: prix.input, left: fx + pad, top: y });
  if (parMois) calques.push({ input: parMois.input, left: fx + pad + prix.width + 12, top: y + prix.height - parMois.height - 8 });
  y += prix.height;
  if (ligne) { y += 12; calques.push({ input: ligne.input, left: fx + pad, top: y }); }
  calques.push({ input: logo.data, left: px + 22, top: py + Math.round((pillH - logo.info.height) / 2) });
  calques.push({ input: site.input, left: px + 22 + logo.info.width + 12, top: py + Math.round((pillH - site.height) / 2) });

  await base
    .composite(calques)
    .jpeg({ quality: 80, mozjpeg: true }) // JPEG : le format le mieux accepté par WhatsApp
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
