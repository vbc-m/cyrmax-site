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
const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target); // une seule fois suffit
      }
    });
  }, { threshold: 0.15 });

  revealItems.forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 80}ms`; // léger décalage en cascade
    observer.observe(el);
  });
} else {
  revealItems.forEach((el) => el.classList.add("is-visible"));
}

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
