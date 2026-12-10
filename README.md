# Mes Heures — APAD & Batisteel

Petite app web (sans serveur, sans compte) pour noter mes heures par la voix, les classer par secteur et préparer la facturation (25 €/h).

## Mettre l'app en ligne sur GitHub Pages
1. Sur github.com : **New repository** → nom par ex. `mes-heures` → *Create*.
2. **Add file → Upload files** → glisser **tous les fichiers de ce dossier** (index.html, app.js, parser.js, seed-apad.js, style.css, sw.js, manifest.webmanifest, icônes) → *Commit*.
3. **Settings → Pages** → *Source : Deploy from a branch* → branche `main`, dossier `/ (root)` → *Save*.
4. Après 1 minute l'app est sur `https://<ton-pseudo>.github.io/mes-heures/`.
5. Sur le téléphone : ouvrir le lien → *Ajouter à l'écran d'accueil* → elle s'ouvre comme une vraie app.

## Première utilisation
L'historique APAD n'est **pas** dans ce dépôt (pour qu'il reste privé).
Sur chaque appareil, une seule fois : **Réglages → Restaurer une sauvegarde** → choisir le fichier
`mes-heures-sauvegarde-historique-APAD.json` (gardé hors de GitHub).

## Utilisation
- **Saisie** : choisis APAD ou Batisteel en haut, appuie sur le micro et dis par ex.
  « 2 heures de PV Casier, une heure et demie de réseaux sociaux, puis 45 minutes de mails ».
  L'app découpe, met la durée et classe chaque tâche. Tu vérifies puis *Enregistrer*.
  - « hier… » → la date passe à hier ; « pour Batisteel… » → bascule sur Batisteel.
  - « J'ai travaillé 6 heures en tout : PV Casu, devis Élisabeth et recherche Thaïlande » → 6 h réparties à parts égales (à ajuster).
  - Plages horaires comprises : « de 8h à 9h30 ».
- **Journal** : toutes les tâches du mois, filtrables par secteur ; touche une ligne pour la modifier/supprimer.
- **Mois** : total, montant, répartition par secteur + **texte à copier-coller** (par secteur, avec tâches, ou par jour) et export CSV pour Excel.
- **Année** : heures et € par mois, tableau secteurs × mois, et APAD + Batisteel côte à côte.
- **Facturation** : la carte en haut de la Saisie montre ce qui est déjà facturable **au 19 du mois** et une projection fin de mois.
  Dans Réglages tu peux changer le jour (19), le tarif (avec date de changement), et choisir une période « du 20 au 19 » au lieu du mois civil.
- **Réglages → Secteurs** : ajouter / renommer / supprimer des secteurs et leurs mots-clés (utiles pour le classement automatique). L'app apprend aussi de tes saisies.

## Données
Tout est stocké **dans le navigateur** de l'appareil (rien n'est envoyé ailleurs, sauf l'audio de la dictée qui passe par le service de reconnaissance vocale de Google/Apple).
Les données ne se synchronisent pas entre téléphone et ordinateur : utilise *Télécharger une sauvegarde* / *Restaurer*.
Fais une sauvegarde régulièrement.

La dictée fonctionne dans Chrome (Android/PC) et Safari (iPhone/Mac). Sinon, le micro du clavier du téléphone marche aussi dans la zone de texte.
