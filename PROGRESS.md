# AUBE — journal de construction

## État : v1.0.1 livrée (13/12/2026)

### v1.0.1
- Correctif : l'écran « Tourne l'iPad » bloquait l'aperçu dans Claude (panneau plus haut que large). Il ne s'affiche plus que dans l'app installée, quand l'iPad est vraiment en portrait.
- Mise en page étroite : fiche pleine largeur sous 760 px.

### Fichiers
- `index.html` : structure + styles (barre du haut, étiquettes, panneau de droite, écran « tourne l'iPad »)
- `world.js` : moteur de carte (repris de la « Carte d'Aube ») : îles, ponts, déplacement BFS, tri par profondeur, ciel de Paris, éclairage de nuit, armure, personnage barbu
- `app.js` : données (localStorage `aube.v1`), fiches des 7 îles, chronos, objectifs, prochaine action, coffre, bilan, export/import
- `sw.js` : hors ligne (cache `aube-1.0.0`, **changer VERSION à chaque mise à jour**)
- `manifest.webmanifest`, `icons/` : PWA

### Décisions
- Disposition en hexagone pour le paysage : haut Bureau + Sport, milieu Bibliothèque · Place · Cuisine, bas Maison + Coffre ; 8 ponts.
- Rendu net (haute définition) plutôt que pixelisé : plus haut de gamme.
- Ciel : hauteur du soleil calculée pour Paris (lat. 48,857, long. 2,352) ; matin et soir ont des palettes distinctes ; la nuit, LED, lampes, écrans et feux s'allument.
- Toucher une étiquette ou la prochaine action : la fiche s'ouvre tout de suite et le personnage marche en arrière-plan. Toucher la carte : la fiche s'ouvre à l'arrivée.
- Île dorée : sport = séances ≥ objectif ; cuisine = jours en déficit ≥ objectif ; bureau, bibliothèque et maison = tous les chronos qui ont un objectif l'atteignent ; coffre = estimé ≥ objectif de fin de mois ; place = bilans ≥ objectif.
- Armure allumée = île sport dorée.
- Projection : déficit moyen des 7 derniers jours notés (au moins 3), 7 700 kcal ≈ 1 kg ; affiche le poids prévu à la date visée, la date d'arrivée à l'objectif et le déficit nécessaire par jour.
- Chronos : un seul à la fois, conservé si l'app est fermée ; ajustement ± 15 min / + 1 h ; alerte au-delà de 3 h.
- Prochaine action, par priorité : objectifs du dimanche → chrono oublié → pesée le matin → calories le soir → bilan → séance si la semaine devient serrée → chrono le plus en retard sur son rythme.

### Tests faits
- 7 îles atteignables depuis la place ; aucun message d'erreur.
- Lever et coucher du 13/12 : 08:36 et 16:54 (Paris) ; 21/06 : 21:58.
- Parcours complet des fiches avec des données d'exemple : chrono, coffre, bilan, objectifs, île dorée, projection.
- Une capture de contrôle (fin d'après-midi, fiche cuisine).

### Prochaines idées (non faites)
- Historique des semaines passées.
- Rappel de sauvegarde automatique chaque dimanche.
