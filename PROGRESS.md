# AUBE — journal de construction

## État : v3.0.0 livrée (13/12/2026)

### Principe (v3)
- Thème Ivoire le jour, Graphite à la nuit tombée (suivant le ciel réel, seuil dk > 0,45).
- Haut : Aube + date, prochaine action, réglages ; calendrier + bouton « Ma semaine ».
- Panneau : Objectifs · Sport · Coffre. Toucher le ciel ferme ; toucher une pièce ouvre sa catégorie.
- Objectifs : Jour (anneau, groupes Travail / Apprendre / Corps / Perso, ligne « Ce soir » pas + calories + séance) ou Semaine (objectifs « par semaine » avec points, barres jour par jour).
- Nouvel objectif (feuille) : nom, Ce jour / Chaque jour / Par semaine, nombre de fois, catégorie. Un nombre dans le nom (10 000 pas) le rend chiffré.
- Sport : séance + type, séances par semaine, poids (pesée, courbe, objectif, projection d'après les pesées).
- Coffre : + Revenu / + Dépense, restant automatique (anciennes valeurs Revenus/Charges converties).
- Ma semaine : en grand, jours de sport, objectifs de la semaine, 7 colonnes (séances, objectifs à couleur de catégorie, + par jour, compteur, « Journée libre »), reprendre la semaine d'avant, valider.
- Données : schéma v3 (obj par jour, wobj par semaine, money.items), migration automatique depuis v1/v2.

### Fichiers (tous à la racine)
- `index.html` : structure et styles (argenté métallique, barre du haut, calendrier, panneau)
- `world.js` : carte isométrique (îles, ponts, ciel de Paris, nuit, armure noir et argent aux yeux lumineux, personnage barbu)
- `app.js` : données (localStorage `aube.v1`, schéma v2, migration auto depuis v1), jours, objectifs, semaine, argent, sauvegarde
- `sw.js` : hors ligne (cache `aube-2.0.0`, changer VERSION à chaque mise à jour)
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`

### Règles
- Cocher : aujourd'hui et les jours passés ; jamais un jour futur (on peut quand même y ajouter des objectifs).
- La séance apparaît dans la liste les jours prévus ; les autres jours, question Oui/Non dans « Ce soir ».
- Armure et île du sport allumées quand la séance du jour est faite, éteintes à minuit.
- Îles argentées : bureau = objectifs Travail du jour faits ; bibliothèque = Apprendre ; maison = Perso ; place = pas + calories notés ; coffre = estimé ≥ objectif de fin de mois.
- Projection de poids : tendance des pesées (régression sur 8 semaines), plus de déficit à noter.
- Prochaine action : dimanche ≥ 17 h et semaine pas prête → « Prépare ta semaine » ; ≥ 20 h et soirée non notée → soirée ; sinon premier objectif non coché.
- Supprimés : chronos, objectifs en heures, note du jour, phrase, déficit, onglets.

### v2.1.0
- Toucher un endroit de la carte ouvre sa page : Ma journée (place), Travail (bureau), Apprendre (bibliothèque), Perso (maison), Sport, Ce soir (cuisine), Argent (coffre). Petites étiquettes en verre sur les falaises.
- Le calendrier change le jour de la page ouverte.
- Style « verre liquide » (flou, reflets, bord lumineux) à la place de l'argenté.
- Pièces : plus de baie vitrée dessinée sur les meubles (grands meubles triés par leur case la plus en avant, murs pleins derrière), tableaux sur les murs en béton.
- Carte à 30 images/s au repos (batterie).

### v2.2.0
- Décalage de la carte rétabli, animé (0,55 s).
- Fonds pleins partout ; effet verre gardé seulement sur les objectifs (lignes et cases à cocher). Validation en vert menthe.
- Ma journée : barre de progression (objectifs + pas + calories), objectifs, « Ce soir » (pas, calories, séance si non prévue).
- Cuisine = Poids : poids et déficit du jour, courbe de poids, barres de déficit sur 14 jours, objectif et projection (déficit moyen si ≥ 3 jours notés, sinon tendance des pesées).
- Sport : case « Séance faite » + type (Cardio, Full body, Autre), séances par semaine sur 8 semaines, types sur 30 jours.
- Barres de progression animées sur Ma journée, Travail, Apprendre, Perso ; touche une barre ou un point d'un graphique pour sa valeur.

### v2.3.0 (adapté TDAH)
- Menu fixe de 5 catégories en haut de la page, toujours visible : Aujourd’hui, Sport, Poids, Argent, Semaine. La page ne se ferme plus.
- Aujourd’hui : progression, puis une carte par catégorie (Sport si séance prévue, Travail, Apprendre, Perso) avec son propre « + », puis Ce soir.
- Toucher la carte : bureau, bibliothèque, maison, place → Aujourd’hui ; sport → Sport ; cuisine → Poids ; coffre → Argent. Étiquettes retirées.
- Plus de boutons en haut à droite ; sauvegarde accessible depuis Semaine.
- Titre = la date (« Aujourd’hui », « Hier », « Demain » en petit) ; chaque catégorie s’ouvre en haut de page.

### v2.4.0
- Objectifs mesurables : un nombre dans l'objectif (« 10 000 pas », « Envoyer 3 candidatures », « 1 h sur ANCRAGE ») crée une case à remplir au fur et à mesure (0 / 10 000) avec mini-barre ; coché tout seul quand l'objectif est atteint. « pas » est relié au champ Pas de Ce soir.
- Barres : rouge au début (< 34 %), jaune au milieu, vert à partir de 80 %. Plus de « validé » entouré de vert.
- Boutons sélectionnés (onglets, jour choisi, OK, segments) en verre au lieu de blanc.
- Argent : Revenus, Charges, Restant. Rien d'autre.
- Déficit retiré ; projection de poids d'après les pesées. « Jours de séance » → « Sport ».

### Historique
- v1.0 → v1.2 : carte, fiches par île, chronos, onglets, armure.
- v2.0.0 : refonte calendrier + objectifs du jour (demande du 13/12 16:46).

### Tests v2
Migration v1 → v2, ajout/cochage, demain non cochable, préparation de semaine (jours choisis), soirée, argent, réglages, aucune erreur, capture de la vue du jour.
- v2.1.1 : la carte ne se décale plus quand une page s'ouvre ; bouton discret « Aujourd’hui » dans le calendrier quand on regarde un autre jour ou une autre semaine.
- v2.4.1 : toucher le ciel, la mer ou un pont ferme la page et recentre la carte ; toucher une île, un jour ou la prochaine action la rouvre.
- v2.5.0 : glisser un doigt déplace la vue de la maison, pincer zoome (0,85× à 2,4×, molette sur ordinateur) ; le ciel et la mer restent fixes ; un toucher sans glisser ouvre toujours la pièce.
- v2.5.1 : bouton « Vue de départ » (en bas à gauche, visible seulement après un déplacement, retour animé) ; fond de page et couleur système assortis au bas de la mer selon l'heure (bande en bas de l'iPad).
- v2.5.1 (suite) : correction d'une erreur de lecture de couleur qui rendait le bas de la mer noir ; retour de vue animé selon le temps.
- v2.6.0 : voix d'accueil (fichiers voix-*.mp3 découpés depuis JARVIS.mp3 fourni par l'utilisateur, 8 phrases détectées, 7 utilisées ; la 3e semble être une seconde prise de « Vos objectifs… », non utilisée). Bonjour au hasard (3) en journée, Bonsoir au hasard (3) dès 18 h, au premier toucher après ouverture ou retour après 5 min (iOS interdit le son sans toucher). « Vos objectifs ont bien avancé » une fois par jour dès 2 objectifs faits. Réglages : voix activée/coupée + bouton Écouter par phrase. Les MP3 sont seulement dans le zip, pas dans l'artefact.
- v2.7.0 : fauteuil de la bibliothèque tourné face à l'écran ; l'avatar s'assoit quand on touche un siège (fauteuil, canapé (2 places), chaise du bureau, 2 transats) et se lève dès qu'il repart ; maison : télévision le jour, qui se rétracte pour laisser la cheminée la nuit (bascule animée), flammes limitées au foyer.
- v2.8.0 : vue façon iPhone — glisser = effet élastique puis retour automatique à la vue de base ; zoom avant possible (on peut alors se déplacer), dézoomer revient à la vue de base ; bouton « Vue de départ » retiré. Habitants : elle (brune, peau claire, cheveux longs) qui se promène et s'assoit parfois sur un siège libre ; 3 chats (gris, gris et blanc, tricolore) qui se promènent près d'eux et s'assoient parfois. Tous triés en profondeur avec le décor.
- En attente : refonte du tableau de bord (maquettes PDF envoyées, choix de direction à faire).
- v3.0.1 : plus aucun bouton noir — boutons sélectionnés en dégradé bleu nuit (Graphite, la nuit) et dégradé lever de soleil jaune → orangé → bleu (Ivoire, le jour) ; panneau de nuit teinté bleu nuit.
- v3.0.2 : « Semaine prête » sans coche ; Réglages seuls (onglets masqués), phrases vocales dans un menu déroulant ; « Chaque jour » avec choix des jours (L M M J V S D), seuls les jours à venir sont remplis.

## v3.1.0 (13 déc. 2026)
- Appui long (≈0,5 s) sur un objectif (Objectifs, Ma semaine) : feuille « Modifier l'objectif » (titre, nombre, catégorie, supprimer). La séance n'est pas modifiable.
- Sport : champ poids unique, « Poids » grisé + « kg » (plus de texte « pesée du jour »).
- Barre du haut : « Prochaine action » passe sur 2 lignes au lieu d'être coupé (largeur limitée pour ne pas toucher le logo).
- Ma semaine : bouton « Paramètres » sous « Semaine prête » → 10 couleurs par catégorie (S.colors, appliquées via --cT/--cA/--cC/--cP).
- Cache SW aube-3.1.1 : bleu de jour plus clair (dégradé #7eaaf0 → #3d66ba) à la place du jaune-orangé.

## v3.2.0 (13 déc. 2026)
- Pomodoro : bouton à droite de la marque « Aube », fenêtre en bas à gauche (cercle rouge → jaune → vert, bleu en pause), − réduit en pastille en haut à droite (le minuteur continue), × ferme et remet à zéro. Durées réglables par 5 min (S.pomo, 25/15 par défaut). État dans localStorage `aube.pomo`. La pause démarre seule ; emplacement pHook() prêt pour la phrase JARVIS de fin de session.
- « Prochaine action » supprimé : la marque « Aube + date et heures du soleil » est centrée en haut ; calendrier centré, « Ma semaine » à sa droite.
- Cache SW aube-3.2.0.

## v3.2.1 (13 déc. 2026)
- Disposition du haut : « Aube + date et heures du soleil » revient à gauche ; « Ma semaine » est centré en haut ; « Pomodoro » prend la place de « Ma semaine » à droite du calendrier (calendrier toujours centré). Cache SW aube-3.2.1.

## v3.2.2
- La date et l'heure d'Aube restent visibles même sur un écran étroit (la règle qui les cachait sous 820 px est retirée ; en dessous de 900 px la rangée du haut se répartit sans chevauchement). Cache SW aube-3.2.2.

## v3.2.3
- Marque « Aube » : date + heure actuelle (plus les heures de lever/coucher du soleil), mise à jour toutes les 15 s. Cache SW aube-3.2.3.

## v3.2.4
- « Ma semaine » toujours centré exactement au-dessus du calendrier, quelle que soit la largeur de l'écran (même centre que le calendrier). Cache SW aube-3.2.4.
- (3.2.4) Pomodoro : quand une session de travail tourne, l'avatar va s'asseoir au bureau devant l'ordinateur (W.sitAt(3)) ; il se relève et retourne sur la place pendant la pause, en suspendant ou en fermant.

## v3.3.0 (13 déc. 2026)
- Vol de l'armure : quand toutes les tâches d'une catégorie (Travail, Apprendre, Corps, Perso) sont faites aujourd'hui, une fois par catégorie et par jour (S.flown). L'avatar marche jusqu'à la vitrine de la salle de sport, entre dans l'armure (lumière), l'armure décolle (réacteurs, traînée bleue), fait un tour au-dessus des îles, revient dans la vitrine, l'avatar ressort. Un toucher sur la carte passe l'animation. Plusieurs catégories = vols à la suite. Pendant le vol, goRoom/sitAt sont ignorés ; à la fin, le Pomodoro remet l'avatar au bureau si une session tourne.
- Emplacements prêts pour les voix JARVIS : flyVoice() (« Objectif atteint, Monsieur ») et pHook() (fin de session Pomodoro). Fichiers mp3 attendus le 14/12.
- Cache SW aube-3.3.0.

## v3.3.1
- Vol : grande boucle autour de l'archipel (7 s), corps penché dans le sens du vol (tête en avant), bras qui bougent avec réacteurs dans les mains, réacteurs aux pieds suivent l'inclinaison.
- Casque plus sobre : plus de halo sur toute l'armure, seuls les deux yeux brillent ; filets argent moins lumineux.
- Son de réacteur (WebAudio, bruit filtré : grondement + sifflement) qui monte au décollage, tient pendant le vol, baisse à l'atterrissage ; coupé si la voix est désactivée dans Réglages. Cache SW aube-3.3.1.

## v3.3.2
- Bas de l'écran : la mer se fond vers une couleur unie avant le bas (sans vaguelettes), identique au fond de la page → plus de bande différente sous la carte, même si l'iPad n'étend pas la page jusqu'en bas.
- Haut : la barre d'état (theme-color) prend la couleur du haut du ciel au lieu de celle de la mer ; fond de page = ciel en haut, mer en bas.
- Hauteur de l'écran en mode app installée calculée sans condition de largeur. Cache SW aube-3.3.2.

## v3.3.3
- iPadOS assombrit le haut de l'écran sous la barre d'état : la rangée du haut descend de 16 px (top : safe-area + 26 px), pastille Pomodoro réduite suivie.
- Fond de page et theme-color reviennent à une couleur unie (bas de la mer) : avec un dégradé, l'iPad mettait une bande noire en bas. Cache SW aube-3.3.3.
- (3.3.4) Changement de jour vérifié aussi au retour de l'app au premier plan (visibilitychange, pageshow, focus) : le calendrier passe tout seul à la nouvelle semaine le matin. Cache SW aube-3.3.4.

## v3.4.0 (14 déc. 2026)
- Voix JARVIS (découpées du fichier JARVIS (2).mp3) : voix-pomo-start (« Session de travail lancée, Monsieur ») au lancement d'une session ; voix-pomo-fin puis voix-pomo-pause (« Session de travail terminée, Monsieur » → « Monsieur, il est l'heure de faire une pause ») à la fin du travail ; voix-pomo-pause aussi si on lance une pause soi-même ; voix-armure (« Armure activée, allons faire un tour… ») quand l'avatar part vers l'armure.
- Un seul lecteur audio débloqué au premier toucher (l'iPad bloque sinon les voix déclenchées par un minuteur). Les 4 phrases ajoutées dans Réglages > Écouter les phrases. Cache SW aube-3.4.0 (20 fichiers).

## v3.5.0 (14 déc. 2026)
- Notes du jour (S.notes[jour] = [{id,t,ts,up}]) : bloc « Notes » dans Objectifs > Jour, sous les objectifs ; zone de texte multi-lignes + « Enregistrer la note » ; toucher une note = la modifier ; × puis « Supprimer ? » pour effacer (2 temps, annulé après 3 s). Brouillon conservé si on coche un objectif.
- Petit point bleu sur les jours du calendrier qui ont des notes ; dans Ma semaine, 1re ligne de chaque note dans la colonne du jour (toucher = ouvre ce jour). Notes incluses dans la sauvegarde. Cache SW aube-3.5.0.

## v3.6.0 (14 déc. 2026)
- Notes en texte enrichi : éditeur (contenteditable) avec boutons G / I / S (gras, italique, souligné, execCommand sans perdre la sélection). HTML nettoyé à l'enregistrement (cleanNote : b, i, u, div, br seulement ; aucune balise ni attribut dangereux). Note = {id, t (texte brut), h (HTML), ts, up}. Anciennes notes en texte simple toujours lues.
- Notes enregistrées = cartes arrondies repliées avec la 1re ligne en titre et l'heure ; toucher = ouvrir (texte complet + Modifier / Supprimer en 2 temps).
- Coffre mois par mois (déjà rangé par mois, donc il repart à 0 le 1er) : flèche ‹ pour voir les mois passés (gardés en mémoire), carte « Fin <mois précédent> : restant », bouton « Reprendre les revenus et charges du mois dernier » quand le mois est vide. Cache SW aube-3.6.0.

## v3.6.1
- Notes sans titre : chaque carte arrondie montre directement la note complète (mise en forme), l'heure et une corbeille. Toucher le texte = modifier.
- Suppression en un seul toucher sur la corbeille, avec « Note supprimée · Annuler » pendant 6 s (l'ancienne confirmation en 2 temps ne marchait pas bien sur l'iPad, clavier ouvert). Cache SW aube-3.6.1.
