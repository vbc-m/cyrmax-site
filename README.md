# Cyrmax Properties — site vitrine

Site statique (HTML / CSS / JavaScript, sans framework ni WordPress) de l'agence
immobilière Cyrmax Properties, Rue du Damier 15, 1000 Bruxelles.

## Structure

```
index.html          page d'accueil (toutes les sections)
css/style.css       styles — les couleurs et polices sont en haut, dans :root
js/main.js          menu mobile, animations, carte au clic, formulaire
vie-privee.html     mentions légales et politique de confidentialité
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

## Image d'aperçu (partages WhatsApp, Facebook, LinkedIn…)

`assets/og-image.png` (1200 × 630 px) est générée à partir de `design/og-image.html`.
Après une modification de ce fichier, la régénérer depuis le dossier du site :

```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --force-device-scale-factor=1 --virtual-time-budget=8000 --window-size=1200,630 "--screenshot=$PWD\assets\og-image.png" "$PWD\design\og-image.html"
```
