# Ventes Asso

Application mobile (PWA) pour suivre des ventes en ligne (Vinted, Leboncoin…) réalisées pour une association, et calculer la part à lui reverser.

- **Stock en ligne** : chaque article est enregistré dès sa mise en ligne (plateforme, catégorie, prix affiché, date, session)
- **Deux statuts simples** : En vente → Vendu (bouton rapide), avec retrait / remise en vente et annulation possible
- **Frais à ma charge** (boost, port offert, emballage) et calcul du net
- **Sessions** nommées sur des périodes libres : chaque article est rattaché à une session, et la page Articles se filtre par session
- **Pourcentage** reversé choisi pour chaque session, calculé sur le prix de vente ou sur le net après frais
- **Statistiques** : évolution par mois ou par session, par catégorie ou par plateforme, délai moyen de vente, stock en ligne
- **Bilan PDF** à envoyer à l'association (et export CSV pour Excel), suivi « reversé / à reverser »
- Fonctionne **hors ligne**, s'installe sur l'écran d'accueil, mode sombre automatique

Les données restent **uniquement sur le téléphone** (stockage local du navigateur). Pensez à exporter une sauvegarde de temps en temps depuis *Réglages → Sauvegarde*.

## Mise en ligne avec GitHub Pages

1. Créez un dépôt sur GitHub (par exemple `ventes-asso`) et poussez-y le contenu de ce dossier :
   ```bash
   git init
   git add .
   git commit -m "Première version de Ventes Asso"
   git branch -M main
   git remote add origin https://github.com/<votre-compte>/ventes-asso.git
   git push -u origin main
   ```
2. Sur GitHub : **Settings → Pages → Build and deployment**, source **Deploy from a branch**, branche `main`, dossier `/ (root)`, puis **Save**.
3. Après une à deux minutes, l'appli est disponible sur `https://<votre-compte>.github.io/ventes-asso/`.

## Ajouter l'appli à l'écran d'accueil

- **iPhone** : ouvrez l'adresse dans **Safari** → bouton Partager → **Sur l'écran d'accueil**.
- **Android** : ouvrez l'adresse dans **Chrome** → menu ⋮ → **Installer l'application**.

L'appli s'ouvre alors en plein écran, comme une application native.

## Mettre à jour l'appli

Après une modification, changez la valeur de `CACHE` dans `sw.js` (par ex. `ventes-asso-v2.0.1`), puis poussez sur GitHub. Le téléphone récupère la nouvelle version à la prochaine ouverture avec du réseau. Les données enregistrées ne sont pas touchées.

> Sur iPhone, l'appli installée sur l'écran d'accueil a son propre stockage, séparé de Safari : les ventes saisies dans Safari n'apparaissent pas dans l'appli installée (et inversement). Utilisez toujours l'icône de l'écran d'accueil.

## Structure

```
index.html              page unique de l'application
css/app.css             styles (thème clair / sombre)
js/app.js               logique : articles, sessions, statistiques, bilans
js/vendor/              jsPDF + AutoTable (génération du PDF, hors ligne)
manifest.webmanifest    métadonnées d'installation
sw.js                   service worker (cache hors ligne)
icons/                  icônes de l'application
```

Aucune compilation ni dépendance à installer : ce sont des fichiers statiques.

## Tester sur un ordinateur

```bash
python3 -m http.server 8000
```
puis ouvrez http://localhost:8000.
