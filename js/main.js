/* ==========================================================
   Cyrmax Properties — scripts
   Chargé avec "defer" : le HTML est déjà lu quand ce code s'exécute.
   ========================================================== */

document.documentElement.classList.add("js");

/* ---------- 1. Menu mobile ---------- */
const navToggle = document.querySelector(".nav-toggle");
const nav = document.querySelector("#menu");

function setMenu(open) {
  navToggle.setAttribute("aria-expanded", String(open)); // pour les lecteurs d'écran
  nav.classList.toggle("is-open", open);
  document.body.style.overflow = open ? "hidden" : "";     // bloque le défilement derrière le menu
}

navToggle.addEventListener("click", () => {
  setMenu(navToggle.getAttribute("aria-expanded") !== "true");
});

// Fermer le menu quand on clique sur un lien ou qu'on appuie sur Échap
nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setMenu(false);
});

/* ---------- 2. Filet sous l'en-tête après défilement ---------- */
const header = document.querySelector(".site-header");
const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- 3. Apparition des blocs au défilement ----------
   IntersectionObserver prévient quand un élément entre à l'écran,
   sans recalculer à chaque pixel de défilement (plus performant). */
const revealObserver = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target); // une seule fois suffit
        }
      });
    }, { threshold: 0.15 })
  : null;

// Fonction réutilisée pour les fiches de biens, ajoutées plus tard par le JS
function observeReveal(items) {
  items.forEach((el, i) => {
    if (!revealObserver) return el.classList.add("is-visible");
    el.style.transitionDelay = `${(i % 4) * 80}ms`; // léger décalage en cascade
    revealObserver.observe(el);
  });
}
observeReveal(document.querySelectorAll(".reveal"));

/* ---------- 4. Formulaire de contact (via Formspree) ---------- */
const form = document.querySelector("#contact-form");
const statusEl = document.querySelector("#form-status");

function showStatus(message, type) {
  statusEl.textContent = message;
  statusEl.className = `form-status is-${type}`;
}

// form vaut null tant que le formulaire est rangé dans <template> : ?. évite l'erreur
form?.addEventListener("submit", async (e) => {
  e.preventDefault(); // on envoie nous-mêmes, sans recharger la page

  // Validation : checkValidity() utilise les attributs required / type="email" du HTML
  const fields = form.querySelectorAll("input, select, textarea");
  fields.forEach((f) => f.classList.toggle("is-invalid", !f.checkValidity()));
  if (!form.checkValidity()) {
    showStatus("Merci de remplir les champs obligatoires et d'accepter l'utilisation de vos données.", "error");
    form.querySelector(":invalid")?.focus();
    return;
  }

  if (form.action.includes("VOTRE_ID")) { // garde-fou si l'identifiant Formspree manque
    showStatus("Le formulaire n'est pas encore connecté. Appelez-nous au +32 472 21 73 05.", "error");
    return;
  }

  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  showStatus("Envoi en cours…", "success");

  try {
    const response = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    form.reset();
    showStatus("Merci ! Votre message est bien parti. Nous vous répondons rapidement.", "success");
  } catch (err) {
    showStatus("Oups, l'envoi a échoué. Réessayez ou appelez-nous au +32 472 21 73 05.", "error");
  } finally {
    button.disabled = false;
  }
});

/* ---------- 5. Année automatique dans le pied de page ---------- */
document.querySelector("#year").textContent = new Date().getFullYear();

/* ---------- 5b. Messages de fin d'année dans le bandeau qui défile ----------
   Ajoutés automatiquement du 15 décembre au 10 janvier, puis retirés : rien à
   faire chaque année. L'année des vœux suit (décembre 2026 → « vœux 2027 »).
   Pour voir le rendu à une autre période, ajouter ?fetes à l'adresse. */
(function messagesFetes() {
  const auj = new Date();
  const mois = auj.getMonth() + 1; // getMonth() compte de 0 (janvier) à 11
  const jour = auj.getDate();
  const periode = (mois === 12 && jour >= 15) || (mois === 1 && jour <= 10);
  if (!periode && !new URLSearchParams(location.search).has("fetes")) return;

  const annee = mois === 12 ? auj.getFullYear() + 1 : auj.getFullYear();
  const track = document.querySelector(".ticker-track");
  if (!track) return;
  const avant = track.children.length;
  const message = (texte) => el("span", "ticker-fete", texte);
  // On repère les mots par leur texte : chaque répétition du bandeau reçoit les messages
  [...track.children].forEach((span) => {
    const mot = span.textContent.trim();
    if (mot === "Un regard nouveau") span.after(message("Belles fêtes de fin d'année"));
    if (mot === "Gestion") span.after(message(`Meilleurs vœux ${annee}`));
  });
  // Plus de texte = bande plus longue : on allonge la durée pour garder la même vitesse
  const duree = parseFloat(getComputedStyle(track).animationDuration) || 40;
  track.style.animationDuration = `${duree * track.children.length / avant}s`;
})();

/* ---------- 6. Nos biens (données : data/biens.json, modifiées via /admin) ---------- */
const IMMOWEB_AGENCE = "https://www.immoweb.be/fr/agence/cyrmax-properties-sprl/1666301";
const STATUTS = {
  "a-vendre":    { label: "À vendre",    ordre: 0 },
  "a-louer":     { label: "À louer",     ordre: 0 },
  "sous-option": { label: "Sous option", ordre: 1, classe: "is-option" },
  "vendu":       { label: "Vendu",       ordre: 2, classe: "is-done" },
  "loue":        { label: "Loué",        ordre: 2, classe: "is-done" },
};
const euros = new Intl.NumberFormat("fr-BE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

// Petit utilitaire : crée un élément. textContent (et non innerHTML)
// empêche qu'un texte saisi dans l'admin soit interprété comme du code.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

// Location ou vente ? « Sous option » ne le dit pas : un montant sous 10 000 €
// ne peut être qu'un loyer mensuel, au-delà c'est un prix de vente.
function estLocation(bien) {
  if (bien.statut === "a-louer" || bien.statut === "loue") return true;
  if (bien.statut === "sous-option") return bien.prix > 0 && bien.prix < 10000;
  return false;
}
const estTermine = (bien) => bien.statut === "vendu" || bien.statut === "loue";

// Identifiant lisible pour les liens partagés : « Appartement panoramique » → appartement-panoramique-schaerbeek
// (même règle dans scripts/generer-pages-biens.mjs : garder les deux identiques)
function slugBien(bien) {
  return `${bien.titre} ${bien.commune ?? ""}`
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // retire les accents
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function carteBien(bien) {
  const statut = STATUTS[bien.statut] ?? STATUTS["a-vendre"];
  const location = estLocation(bien);
  const photos = (bien.photos ?? []).filter(Boolean).slice(0, 5);

  const card = el("article", "bien reveal");
  card.id = `bien-${slugBien(bien)}`;

  // Photos
  const media = el("div", "bien-media");
  const strip = el("div", "bien-photos");
  strip.tabIndex = 0; // défilable au clavier
  strip.setAttribute("aria-label", `Photos : ${bien.titre}`);
  photos.forEach((src, i) => {
    const img = el("img");
    img.src = src;
    img.alt = `${bien.titre} — photo ${i + 1} sur ${photos.length}`;
    img.loading = "lazy";
    img.decoding = "async";
    strip.append(img);
  });
  media.append(strip, el("span", `bien-statut ${statut.classe ?? ""}`, statut.label));
  if (bien.publie === false) media.append(el("span", "bien-statut is-preview", "Aperçu"));

  if (photos.length > 1) {
    const count = el("span", "bien-count", `1 / ${photos.length}`);
    const prev = el("button", "bien-nav bien-prev", "←");
    const next = el("button", "bien-nav bien-next", "→");
    prev.type = next.type = "button";
    prev.setAttribute("aria-label", "Photo précédente");
    next.setAttribute("aria-label", "Photo suivante");
    const update = () => {
      // clientWidth vaut 0 tant que la carte n'est pas dans la page : on part alors de la photo 1
      const i = strip.clientWidth ? Math.round(strip.scrollLeft / strip.clientWidth) : 0;
      count.textContent = `${i + 1} / ${photos.length}`;
      prev.disabled = i === 0;
      next.disabled = i === photos.length - 1;
    };
    prev.addEventListener("click", () => strip.scrollBy({ left: -strip.clientWidth }));
    next.addEventListener("click", () => strip.scrollBy({ left: strip.clientWidth }));
    strip.addEventListener("scroll", update, { passive: true });
    media.append(prev, next, count);
    update();
  }

  // Texte
  const body = el("div", "bien-body");
  body.append(el("p", "bien-lieu", [bien.type, bien.commune].filter(Boolean).join(" · ")));
  body.append(el("h3", null, bien.titre));

  const prix = el("p", "bien-prix");
  if (bien.prix) {
    prix.textContent = euros.format(bien.prix);
    if (location) prix.append(" ", el("small", null, "/ mois"));
  } else {
    prix.textContent = "Prix sur demande";
  }
  body.append(prix);

  const infos = el("ul", "bien-infos");
  const ajoute = (valeur, unite) => {
    if (valeur == null || valeur === "") return;
    const li = el("li");
    li.append(el("strong", null, String(valeur)), el("span", null, unite));
    infos.append(li);
  };
  // 0 chambre (studio) : on n'affiche rien plutôt que « 0 chambre »
  if (bien.chambres > 0) ajoute(bien.chambres, bien.chambres > 1 ? "chambres" : "chambre");
  ajoute(bien.surface, "m²");
  if (bien.peb) { const li = el("li"); li.append(el("span", null, "PEB"), el("strong", null, bien.peb)); infos.append(li); }
  if (infos.children.length) body.append(infos);

  // Actions : annonce Immoweb + partager
  const actions = el("div", "bien-actions");
  const lien = el("a", "link-arrow");
  lien.href = bien.lien_immoweb || IMMOWEB_AGENCE;
  lien.target = "_blank";
  lien.rel = "noopener";
  lien.append("Voir l'annonce ", el("span", null, "↗"));
  lien.lastChild.setAttribute("aria-hidden", "true");
  lien.setAttribute("aria-label", `Voir l'annonce Immoweb : ${bien.titre}`);

  const partage = el("button", "bien-share");
  partage.type = "button";
  partage.setAttribute("aria-label", `Partager : ${bien.titre}`);
  // Icône « partager » (SVG fixe écrit ici, aucun texte de l'admin dedans)
  partage.innerHTML = '<span class="bien-share-icone"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg></span><span class="bien-share-texte">Partager</span>';
  partage.addEventListener("click", () => partager(bien, partage));

  actions.append(lien, partage);
  body.append(actions);

  card.append(media, body);
  return card;
}

/* Partage : menu natif du téléphone (WhatsApp, SMS…) grâce à la Web Share API ;
   sinon (certains navigateurs d'ordinateur), le lien est copié. */
async function partager(bien, bouton) {
  // Page de partage créée à la mise en ligne (scripts/generer-pages-biens.mjs) :
  // elle donne à WhatsApp la photo et le prix, puis renvoie vers la carte du bien.
  const url = `${location.origin}/biens/${slugBien(bien)}/`;
  const resume = [
    bien.type && bien.chambres > 0 ? `${bien.type} ${bien.chambres} ch.` : bien.type,
    bien.commune,
    bien.prix ? euros.format(bien.prix) + (estLocation(bien) ? " / mois" : "") : null,
  ].filter(Boolean).join(" · ");
  const texte = `${bien.titre} — ${resume}`;

  if (navigator.share) {
    try {
      await navigator.share({ title: bien.titre, text: texte, url });
      return;
    } catch (err) {
      if (err.name === "AbortError") return; // la personne a fermé le menu : rien à faire
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    const label = bouton.querySelector(".bien-share-texte");
    label.textContent = "Lien copié ✓";
    bouton.classList.add("is-copied");
    setTimeout(() => {
      label.textContent = "Partager";
      bouton.classList.remove("is-copied");
    }, 2200);
  } catch {
    window.prompt("Copiez ce lien :", url); // dernier recours
  }
}

// Vignette compacte pour un bien vendu ou loué
function vignetteRealisation(bien) {
  const statut = STATUTS[bien.statut];
  const li = el("li", "realisation");
  const photos = (bien.photos ?? []).filter(Boolean);
  // S'il y a des photos, toute la vignette devient un bouton qui ouvre la visionneuse
  const conteneur = photos.length ? el("button", "realisation-ouvrir") : li;
  if (photos.length) {
    conteneur.type = "button";
    conteneur.setAttribute("aria-label", `Voir les photos : ${bien.type ?? bien.titre}, ${bien.commune ?? ""}`);
    conteneur.addEventListener("click", () => ouvrirVisionneuse(bien, photos));
    li.append(conteneur);
    const img = el("img");
    img.src = photos[0];
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    conteneur.append(img);
  }
  conteneur.append(el("span", "realisation-statut", statut.label));
  // Indice « 5 photos » : montre qu'il y a plus à voir
  if (photos.length > 1) conteneur.append(el("span", "realisation-nb", `${photos.length} photos`));
  const legende = el("span", "realisation-legende");
  legende.append(el("strong", null, bien.type ?? bien.titre), el("span", null, bien.commune ?? ""));
  conteneur.append(legende);
  return li;
}

/* Visionneuse des réalisations (<dialog id="visionneuse"> dans index.html).
   Les photos sont posées côte à côte dans une « piste » qui défile avec
   scroll-snap : le glissement au doigt est donc celui du navigateur.
   Les flèches (boutons ou clavier) font défiler la piste d'une photo. */
const visio = document.querySelector("#visionneuse");
const visioPiste = document.querySelector("#visio-piste");

function ouvrirVisionneuse(bien, photos) {
  visioPiste.replaceChildren(...photos.map((src, i) => {
    const slide = el("div", "visio-slide");
    const img = el("img");
    img.src = src;
    img.alt = `${bien.titre} — photo ${i + 1} sur ${photos.length}`;
    img.decoding = "async";
    slide.append(img);
    return slide;
  }));
  document.querySelector("#visio-titre").textContent =
    [STATUTS[bien.statut]?.label, bien.type ?? bien.titre, bien.commune].filter(Boolean).join(" · ");
  visio.classList.toggle("is-single", photos.length < 2); // une seule photo : pas de flèches
  visio.showModal();
  visioPiste.scrollLeft = 0;
  majVisio();
}

// Numéro de la photo affichée, déduit de la position de défilement
function indexVisio() {
  return visioPiste.clientWidth ? Math.round(visioPiste.scrollLeft / visioPiste.clientWidth) : 0;
}
function majVisio() {
  const total = visioPiste.children.length;
  const i = indexVisio();
  document.querySelector("#visio-compteur").textContent = total > 1 ? `${i + 1} / ${total}` : "";
  visio.querySelector(".visio-prec").disabled = i <= 0;
  visio.querySelector(".visio-suiv").disabled = i >= total - 1;
}
function allerVisio(sens) {
  visioPiste.scrollBy({ left: sens * visioPiste.clientWidth, behavior: "smooth" });
}

if (visio) {
  visioPiste.addEventListener("scroll", majVisio, { passive: true });
  visio.querySelector(".visio-prec").addEventListener("click", () => allerVisio(-1));
  visio.querySelector(".visio-suiv").addEventListener("click", () => allerVisio(1));
  visio.querySelector(".visio-fermer").addEventListener("click", () => visio.close());
  visio.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") allerVisio(-1);
    if (e.key === "ArrowRight") allerVisio(1);
  });
  // Toucher le fond sombre (pas la photo ni un bouton) ferme la visionneuse
  visio.addEventListener("click", (e) => {
    if (e.target === visio || e.target.classList.contains("visio-slide")) visio.close();
  });
}

async function afficherBiens() {
  const liste = document.querySelector("#biens-liste");
  if (!liste) return;
  const params = new URLSearchParams(location.search);
  const apercu = params.has("apercu");

  let biens;
  try {
    const response = await fetch("data/biens.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    ({ biens = [] } = await response.json());
  } catch (err) {
    console.warn("Biens non chargés :", err); // le message de repli reste affiché
    return;
  }

  const visibles = biens.filter((b) => b && b.titre && (apercu || b.publie !== false));
  const actifs = visibles
    .filter((b) => !estTermine(b))
    // disponibles d'abord, « sous option » ensuite (sort garde l'ordre de l'admin à égalité)
    .sort((a, b) => (STATUTS[a.statut]?.ordre ?? 0) - (STATUTS[b.statut]?.ordre ?? 0));
  const termines = visibles.filter(estTermine);

  // --- Réalisations (vendus / loués) ---
  if (termines.length) {
    document.querySelector("#realisations-liste").replaceChildren(...termines.map(vignetteRealisation));
    document.querySelector("#realisations").hidden = false;
  }
  if (!actifs.length) return; // on garde le message de repli vers Immoweb

  // --- Biens disponibles : filtres + « voir plus » ---
  const cartes = new Map(actifs.map((b) => [b, carteBien(b)])); // chaque carte est créée une seule fois
  const nbVente = actifs.filter((b) => !estLocation(b)).length;
  const nbLocation = actifs.length - nbVente;
  const etat = { filtre: "tous", toutAfficher: false };
  const limite = () => (window.matchMedia("(max-width: 560px)").matches ? 3 : 6);

  const zoneFiltres = document.querySelector("#biens-filtres");
  const boutonPlus = document.querySelector("#biens-plus");

  function afficher() {
    const choisis = actifs.filter((b) =>
      etat.filtre === "tous" || (etat.filtre === "location") === estLocation(b));
    const montres = etat.toutAfficher ? choisis : choisis.slice(0, limite());
    const elements = montres.map((b) => cartes.get(b));
    liste.replaceChildren(...elements);
    observeReveal(elements.filter((c) => !c.classList.contains("is-visible")));

    const reste = choisis.length - montres.length;
    boutonPlus.parentElement.hidden = reste <= 0;
    boutonPlus.textContent = `Voir ${reste > 1 ? `les ${reste} autres biens` : "l'autre bien"}`;
  }

  // Les filtres n'ont de sens que s'il y a des biens à vendre ET à louer
  if (nbVente && nbLocation) {
    const options = [
      ["tous", "Tous", actifs.length],
      ["vente", "À vendre", nbVente],
      ["location", "À louer", nbLocation],
    ];
    options.forEach(([valeur, texte, nombre]) => {
      const b = el("button", "filtre");
      b.type = "button";
      b.dataset.filtre = valeur;
      b.setAttribute("aria-pressed", String(valeur === etat.filtre)); // annonce l'état « enfoncé »
      b.append(texte, " ", el("span", "filtre-nb", String(nombre)));
      b.addEventListener("click", () => {
        etat.filtre = valeur;
        etat.toutAfficher = false;
        zoneFiltres.querySelectorAll(".filtre").forEach((f) =>
          f.setAttribute("aria-pressed", String(f === b)));
        afficher();
      });
      zoneFiltres.append(b);
    });
    zoneFiltres.hidden = false;
  }

  boutonPlus.addEventListener("click", () => {
    const premierNouveau = liste.children.length;
    etat.toutAfficher = true;
    afficher();
    liste.children[premierNouveau]?.querySelector(".bien-photos")?.focus({ preventScroll: true });
  });

  // Lien partagé (?bien=…) : on affiche tout et on met la carte en évidence
  const cible = params.get("bien");
  const bienCible = cible && actifs.find((b) => slugBien(b) === cible);
  if (bienCible) etat.toutAfficher = true;
  afficher();
  if (bienCible) {
    const carte = cartes.get(bienCible);
    carte.classList.add("is-visible", "is-highlight");
    requestAnimationFrame(() => carte.scrollIntoView({ block: "center" }));
  }
}
afficherBiens();
