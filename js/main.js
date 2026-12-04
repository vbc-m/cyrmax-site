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

function carteBien(bien) {
  const statut = STATUTS[bien.statut] ?? STATUTS["a-vendre"];
  const termine = statut.classe === "is-done";
  const location = bien.statut === "a-louer" || bien.statut === "loue";
  const photos = (bien.photos ?? []).filter(Boolean).slice(0, 5);

  const card = el("article", `bien reveal ${termine ? "is-done" : ""}`);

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

  if (!termine) {
    const prix = el("p", "bien-prix");
    if (bien.prix) {
      prix.textContent = euros.format(bien.prix);
      if (location) prix.append(" ", el("small", null, "/ mois"));
    } else {
      prix.textContent = "Prix sur demande";
    }
    body.append(prix);
  }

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

  if (!termine) {
    const lien = el("a", "link-arrow");
    lien.href = bien.lien_immoweb || IMMOWEB_AGENCE;
    lien.target = "_blank";
    lien.rel = "noopener";
    lien.append("Voir l'annonce sur Immoweb ", el("span", null, "↗"));
    lien.lastChild.setAttribute("aria-hidden", "true");
    body.append(lien);
  }

  card.append(media, body);
  return card;
}

async function afficherBiens() {
  const liste = document.querySelector("#biens-liste");
  if (!liste) return;
  const apercu = new URLSearchParams(location.search).has("apercu");
  try {
    const response = await fetch("data/biens.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { biens = [] } = await response.json();
    const visibles = biens
      .filter((b) => b && b.titre && (apercu || b.publie !== false))
      // biens disponibles d'abord, vendus / loués ensuite (sort garde l'ordre de l'admin à égalité)
      .sort((a, b) => (STATUTS[a.statut]?.ordre ?? 0) - (STATUTS[b.statut]?.ordre ?? 0));
    if (!visibles.length) return; // on garde le message de repli vers Immoweb
    const cartes = visibles.map(carteBien);
    liste.replaceChildren(...cartes);
    observeReveal(cartes);
  } catch (err) {
    console.warn("Biens non chargés :", err); // le message de repli reste affiché
  }
}
afficherBiens();
