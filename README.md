# Cyrmax Properties — site vitrine

Site statique (HTML / CSS / JavaScript, sans framework ni WordPress) de l'agence
immobilière Cyrmax Properties, Rue du Damier 15, 1000 Bruxelles.

## Structure

```
index.html          page d'accueil (toutes les sections)
css/style.css       styles — les couleurs et polices sont en haut, dans :root
js/main.js          menu mobile, animations, carte au clic, formulaire
assets/favicon.svg  pictogramme du logo (icône d'onglet)
assets/logo-cyrmax.webp  logo d'origine (référence)
```

## Voir le site en local

Ouvrir `index.html` dans le navigateur suffit. Pour un rendu identique à la mise
en ligne (chemins, polices), lancer un petit serveur local depuis le dossier :

```powershell
python -m http.server 8000
```

puis ouvrir http://localhost:8000 (Ctrl+C pour arrêter).

## Mettre en ligne sur GitHub Pages

1. Créer un dépôt vide sur github.com (ex. `cyrmax-site`), sans README.
2. Dans le dossier du site :

```powershell
git init
git add .
git commit -m "Première version du site"
git branch -M main
git remote add origin https://github.com/<compte>/cyrmax-site.git
git push -u origin main
```

3. Sur GitHub : **Settings → Pages → Source : Deploy from a branch → main / (root)**.
   Le site sera en ligne sur `https://<compte>.github.io/cyrmax-site/` après une minute.
4. Plus tard, nom de domaine : **Settings → Pages → Custom domain**, puis créer chez le
   registrar les enregistrements DNS indiqués par GitHub. Cocher « Enforce HTTPS ».

Ensuite, chaque modification = `git add .` → `git commit -m "…"` → `git push`.

## À compléter avant la mise en ligne

Les éléments manquants sont repérés dans le code par `TODO` et à l'écran par un
fond hachuré orange (classe `.todo`).

- [ ] Email pro (Google Workspace) — section contact
- [x] Horaires : « Sur rendez-vous »
- [ ] Numéro d'entreprise (BCE) — pied de page
- [ ] Avis : section désactivée (balise <template> dans index.html), à réactiver avec de vrais avis Google
- [ ] Formulaire : créer un compte sur formspree.io, remplacer `VOTRE_ID` dans `index.html`
- [ ] Faire valider la liste des services par l'agence
- [ ] Page « Mentions légales & vie privée » (RGPD, assurance RC pro de l'agent IPI)
- [ ] `og:image` + `og:url` quand le domaine sera choisi
- [ ] Photos réelles (agence, quartier) si souhaité
