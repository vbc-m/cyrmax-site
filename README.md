# Cyrmax Properties — site vitrine

Site statique (HTML / CSS / JavaScript, sans framework ni WordPress) de l'agence
immobilière Cyrmax Properties, Rue du Damier 15, 1000 Bruxelles.

## Structure

```
index.html          page d'accueil (toutes les sections)
css/style.css       styles — les couleurs et polices sont en haut, dans :root
js/main.js          menu mobile, animations, formulaire, affichage des biens
vie-privee.html     mentions légales et politique de confidentialité
robots.txt          consignes pour les robots de Google (tout visiter sauf /admin)
sitemap.xml         liste des pages à faire connaître à Google
data/biens.json     liste des biens (modifiée via /admin)
assets/biens/       photos des biens
admin/              interface d'administration (Sveltia CMS) : index.html + config.yml
scripts/generer-pages-biens.mjs  pages de partage des biens (créées à la mise en ligne)
.github/workflows/deploy.yml     mise en ligne automatique (GitHub Actions)
package.json        outil d'images (sharp) utilisé uniquement par la mise en ligne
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
4. Nom de domaine `cyrmax.brussels` : le fichier `CNAME` du dépôt l'indique à GitHub.
   Chez le registrar (là où le domaine a été acheté), créer ces enregistrements DNS :

   | Type  | Nom / hôte | Valeur              |
   |-------|------------|---------------------|
   | A     | @          | 185.199.108.153     |
   | A     | @          | 185.199.109.153     |
   | A     | @          | 185.199.110.153     |
   | A     | @          | 185.199.111.153     |
   | CNAME | www        | vbc-m.github.io     |

   Puis **Settings → Pages → Custom domain** : vérifier que `cyrmax.brussels` est indiqué,
   attendre le contrôle DNS (de quelques minutes à 24 h) et cocher « Enforce HTTPS ».

Ensuite, chaque modification = `git add .` → `git commit -m "…"` → `git push`.

**Depuis décembre 2026**, la mise en ligne passe par GitHub Actions (nécessaire pour créer les
pages de partage des biens) : **Settings → Pages → Source : GitHub Actions**. Chaque push sur `main`
(y compris depuis /admin) lance `.github/workflows/deploy.yml` ; suivi dans l'onglet **Actions**
(pastille verte = en ligne, 1 à 2 minutes). En cas d'échec (pastille rouge), le site reste
sur la version précédente.

## À compléter avant la mise en ligne

Les éléments manquants sont repérés dans le code par `TODO` et à l'écran par un
fond hachuré orange (classe `.todo`).

- [x] Email : osman.cyrmax@gmail.com
- [ ] Adresse du siège dans le pied de page : à mettre à jour si le siège déménage
- [x] Horaires : « Sur rendez-vous »
- [x] Numéro d'entreprise (BCE) : 0831.583.671
- [ ] Avis : section désactivée (balise <template> dans index.html), à réactiver avec de vrais avis Google
- [x] Formulaire branché sur Formspree (`mjyrbjoy`) — passer le destinataire sur osman.cyrmax@gmail.com dans Formspree
- [ ] Faire valider la liste des services par l'agence
- [x] Page « Mentions légales & vie privée » (`vie-privee.html`)
- [x] Assurance RC pro : AXA, police n° 730.390.160
- [ ] Vérifier le mécanisme de transfert Formspree (TODO dans vie-privee.html)
- [x] Image d'aperçu `assets/og-image.png` (source : `design/og-image.html`)
- [ ] Photos réelles (agence, quartier) si souhaité

## Ajouter ou modifier un bien (/admin)

Les biens de la section « Nos biens » sont gérés depuis **https://cyrmax.brussels/admin/**.
Chaque enregistrement crée un commit sur GitHub ; le site est à jour 1 à 2 minutes après.

### Première connexion (une seule fois par navigateur)

L'admin se connecte à GitHub avec un **jeton d'accès** (une sorte de mot de passe
limité, créé sur GitHub). Le bouton « Se connecter avec GitHub » ne fonctionne pas sur
GitHub Pages : utiliser **« Se connecter avec un jeton d'accès »**.

- **Compte propriétaire du dépôt (vbc-m)** — jeton « fine-grained », le plus sûr :
  GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** →
  Generate new token. Repository access : *Only select repositories* → `cyrmax-site`.
  Permissions : **Contents → Read and write**. Choisir une date d'expiration (ex. 1 an).
- **Autre compte (ex. celui d'Osman)** : l'inviter d'abord comme collaborateur
  (dépôt → Settings → Collaborators). Les jetons fine-grained ne marchent que sur les
  dépôts dont on est propriétaire : il faut donc un jeton **classic** avec la case `repo`.

Copier le jeton, le coller dans /admin. Il reste enregistré dans ce navigateur.
Ne jamais l'envoyer par email ni le mettre dans le code. En cas de perte ou de doute :
le supprimer sur GitHub et en créer un nouveau.

### Au quotidien

1. /admin → **Nos biens → Liste des biens** → « Ajouter bien ».
2. Remplir : titre, statut, type, commune, prix (ou loyer mensuel ; vide = « Prix sur demande »),
   chambres, surface, PEB, 1 à 5 photos (la première s'affiche en premier),
   lien de l'annonce Immoweb.
3. **Enregistrer**. Les photos sont automatiquement réduites (1600 px) et converties en WebP.
4. Quand un bien est vendu ou loué : passer le statut à « Vendu » / « Loué ». Il quitte la
   grille et rejoint le bandeau « Nos réalisations » (vignette avec la 1re photo, type et commune).
5. « Afficher sur le site » décoché = bien préparé mais caché. Pour le prévisualiser :
   https://cyrmax.brussels/?apercu=1#biens

### Ce que voit le visiteur

- Filtres **Tous / À vendre / À louer** (affichés seulement s'il y a des biens dans les deux cas).
  Un bien « Sous option » est classé en location si son montant est inférieur à 10 000 €.
- Au départ, 3 biens sur mobile et 6 sur ordinateur, puis un bouton « Voir les … autres biens ».
- Bouton **Partager** sur chaque bien disponible : menu de partage du téléphone (WhatsApp, SMS…),
  ou lien copié sur ordinateur. Le lien partagé est `https://cyrmax.brussels/biens/<titre-commune>/`.
  Changer le titre ou la commune d'un bien change son lien.

### Pages de partage (aperçu WhatsApp avec la photo du bien)

WhatsApp, Facebook ou Messenger ne lancent pas le JavaScript du site : ils lisent seulement le
HTML de l'adresse partagée. À chaque mise en ligne, GitHub Actions crée donc pour chaque bien
disponible une petite page `biens/<titre-commune>/` avec :
- les balises Open Graph (titre, prix, description) ;
- une image `apercu.jpg` de 1200 × 630 : la 1re photo + un bandeau (statut, type, commune, prix) ;
- un renvoi immédiat du visiteur vers la carte du bien sur la page d'accueil.

Ces pages ne sont pas dans le dépôt (dossier `biens/` ignoré par git) : elles sont recréées à chaque
publication, donc toujours à jour, et disparaissent quand un bien est vendu ou supprimé.

Pour les générer en local (test) : `npm install` puis `npm run pages-biens`.
WhatsApp garde les aperçus en mémoire : un lien déjà partagé peut montrer l'ancienne image
pendant un moment.

Le bien d'exemple (photos `assets/biens/exemple-*.svg`) est caché : le supprimer depuis
l'admin une fois le premier vrai bien ajouté. Sans bien publié, la section affiche un
renvoi vers Immoweb.

### Mettre à jour Sveltia CMS

La version est épinglée dans `admin/index.html` (`@sveltia/cms@0.270.0`) pour qu'une mise
à jour ne casse pas l'admin sans prévenir. Pour changer : modifier le numéro, tester /admin
en local, committer. Après chaque modification faite via /admin, faire `git pull` avant de
travailler sur le code en local.

## Image d'aperçu (partages WhatsApp, Facebook, LinkedIn…)

`assets/og-image.png` (1200 × 630 px) est générée à partir de `design/og-image.html`.
Après une modification de ce fichier, la régénérer depuis le dossier du site :

```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --force-device-scale-factor=1 --virtual-time-budget=8000 --window-size=1200,630 "--screenshot=$PWD\assets\og-image.png" "$PWD\design\og-image.html"
```
