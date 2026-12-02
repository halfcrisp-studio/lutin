# À trancher

Tout ce qui a été proposé le 01/12 est fait (voir [DECISIONS.md](DECISIONS.md), « Ajouts du 02/12 »). Reste ce qui demande un œil ou une décision.

## À regarder sur de vrais appareils (jamais testé hors navigateur de test)
Tout a été vérifié en automatique (Chromium sans écran, téléphone et bureau, français et anglais, impression sur un vrai PDF), mais pas sur un iPhone, un Android ni une imprimante : voir [TESTS.md](TESTS.md). À surveiller surtout : l'impression de plusieurs feuilles (les 7 prochains soirs, les bons), la photo du lutin choisie depuis l'appareil photo, l'installation sur l'écran d'accueil, et la feuille US Letter sur une imprimante américaine.

## À relire (textes provisoires)
1. **Textes français** : les 13 nouveaux modèles (billet, certificat, avis de recherche, panneaux, bons, diplôme, lettre et réponse du Père Noël, menu, marque-places, chasse…) et ce qu'il faut acheter pour chacune des 53 idées (la liste de courses en dépend). Les chasses de Pâques et des pirates sont des départs à adapter à la maison.
2. **Version anglaise** : traduite sans relecteur de langue maternelle. À faire lire avant d'en parler à des anglophones : le ton de l'elfe, les idées (« Elf got touched » sonne un peu bizarre hors des familles qui connaissent la tradition), « Poster putty », « stuffed animals » ou « lovey ». Le nom **« Elf Notes »** et les prénoms de départ (« Jolly Elf », « Cookie ») sont provisoires, comme « Lutin » pour le français.
3. **Neuf nouveaux thèmes** (noms et réglages provisoires) : Halloween, Pâques, Galette des rois, Saint-Valentin, Rentrée, Cirque, Gourmandises, Petite Souris, Jardin fleuri. Chacun se retire en une ligne dans `js/universes.js`. Pâques et Petite Souris ont été assombris pour rester lisibles.

## Choix à confirmer
4. **Nom du produit et domaine** : le projet dépasse les lutins (27/11), un nouveau nom est à choisir avant d'en parler autour de soi (les favoris, le plan et les idées enregistrés sont liés à l'adresse du site : changer d'adresse les efface). C'est le nom du SITE qui regroupe les outils (pas un nom de personnage). Pistes du 27/11, domaines .fr, .com et .fun libres, marques NON vérifiées : Imprimagie (reco), La Fabrique à Surprises, L'Atelier Surprise, La Surprisothèque, Papeterie Magique, Hop là Surprise, Papier Fête, La Malle à Surprises. Pris : Tadaam, Tadam, Tadaa. À vérifier à la main : https://www.tmdn.org/tmview/ et https://data.inpi.fr/search?q=NOM&type=brands. L'application installée s'appelle encore « Lutin » (« Elf Notes » en anglais).
5. **Historique** : éteint au départ, 20 documents au plus, texte compris (jamais dans un lien de partage). Options : a) garder ainsi ; b) l'allumer par défaut ; c) le retirer.
6. **Plan des 24 soirs, « soirs de semaine »** : l'option réserve la semaine aux idées de 10 minutes au plus et de ménage léger (le week-end est libre). Options : a) garder ; b) rendre la règle réglable.
7. **Bouton jour/nuit** (provisoire) : un bouton rond en haut à droite force le mode clair ou sombre (mémorisé dans le navigateur) ; sans lui, le site suit le réglage de l'appareil. Options : a) garder ; b) retirer et suivre seulement l'appareil.
8. **Réglages de chaque univers** (provisoires) : Lutins sans cadre (le sucre d'orge est prêt si on l'active) ; Grincheux cadre simple vert ; Magie cadre double ; Idoles sans cadre ; Chiots pointillés ; Héros Araignée cadre simple, toiles dans les coins ; Princesses et Fées cadre festif ; Police cadre rayé bleu et rouge ; Voleurs cadre rayé jaune et noir ; Médecins et Infirmiers cadre simple. Reco : activer le cadre sucre d'orge pour Lutins de Noël.
9. **Pastels** (provisoire) : couleur claire + trait plus foncé de la même teinte, pour rester lisible. Options : a) garder ; b) pastels un peu plus soutenus sans trait.
10. **Rappels** : l'aperçu montre l'idée du soir. Alternative : masquer l'aperçu et remplacer « Imprimer » par « Ajouter à mon agenda » sur cet onglet.

## Pistes pour la suite (rien de choisi)
- Accessoires à imprimer à taille de lutin (écharpe, ardoise, panneaux minuscules) ; grille des 24 soirs à afficher pour les parents (le plan existe déjà en modèle).
- Autres langues (l'espagnol et l'allemand : les textes sont déjà séparés par langue dans `js/strings-*.js` et `js/toolbox-*.js`).
- Usage réel (recherche du 26/11) : à Pâques, les parents impriment surtout des indices de chasse aux œufs (en France, ce sont les cloches qui apportent les œufs ; le lapin est plutôt alsacien et anglo-saxon : le modèle français parle des cloches, le modèle anglais du lapin de Pâques). Les mots de la Petite Souris sont plus rares en France, donc un petit mot ou un « certificat de dent » peu coûteux, à tester.

## Tranché
Voir [DECISIONS.md](DECISIONS.md).
