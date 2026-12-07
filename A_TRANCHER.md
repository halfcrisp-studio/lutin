# À trancher

Ce qui demande un œil ou une décision. Le tranché est dans [DECISIONS.md](DECISIONS.md).

## Sept thèmes, découpages et kits (07/12) : choix provisoires à valider
1. **« Thème toi »** : j’ai lu « thème caca » (nom : « Caca et prout »). Dis-moi si c’était autre chose.
2. **Kits à relire** : une quarantaine d’idées nouvelles (et une vingtaine étoffées) avec leurs textes FR et EN (blagues du lutin, affiches, cartons) écrites d’un jet, jamais relues par le joueur ; les rendus ont été regardés en navigateur de test seulement. À imprimer pour de vrai : dalles de lave (taille, tenue au sol), taches et crottes (découpe, collage au mur).
3. **Kit en un clic** : chaque papier d’un kit s’ouvre séparément ; faut-il un bouton « tout imprimer » qui enchaîne les papiers du kit ?
4. **Thème appliqué ou proposé** : un papier ouvert depuis une idée *propose* le thème (un toucher). Faut-il l’appliquer d’office ?
5. **Idées sans kit** : les 51 idées simples (pêche dans l’évier, lait vert…) n’ont toujours pas de papier ; à compléter si tu veux.
6. **Parcours automatisés** `dev/e2e/flows*.js` : ils cherchent encore l’ancienne navigation (`.mode-tools`, `.mode-invite`) et échouent avant les vérifications ; à remettre à jour (seuls `dev/tests.html` et `runtests.js` servent de garde pour l’instant).

## Catalogue rangé en familles (07/12) : choix provisoires à valider
1. **Ce qui est regroupé** (voir DECISIONS.md) : faut-il séparer ou réunir autrement ? Par exemple Bons et défis, le rapport de mission dans les souvenirs, la liste de Noël laissée seule dans Noël plutôt que dans Listes.
2. **Nom de la rangée de choix** : c'est le nom de la famille (« Lettres ») ; les modèles gardent leur nom complet.

## Enveloppe à poster (06/12) : choix provisoires à valider
1. **Rangée dans Noël** (à côté de la lettre au Père Noël, adresse d'exemple « Père Noël, Atelier des jouets, Pôle Nord ») plutôt que dans Pratique.
2. **Intérieur décoré activé par défaut** (2 pages) ; le petit mot est imprimé deux fois, tête-bêche, sur la 2e page.
3. **Expéditeur au dos** (sur le rabat du bas), pas en haut à gauche du devant.
4. **Grand format** : en hauteur au départ (A4 entière, 21 × 29,7 cm) ; tampon « Fragile : lutin à l’intérieur » par défaut ; la classique reste le modèle proposé en premier.

## Saison et date d'arrivée (05/12) : choix provisoires à valider
1. **Dates proposées** : arrivée du 20 novembre au 20 décembre (1er décembre par défaut), départ toujours la nuit du 24. Faut-il permettre un départ le 25 au matin ?
2. **Noms qui suivent le nombre de soirs** : « Plan des 28 soirs », « Affiche des 28 nuits », « Les 28 nuits du lutin », « 28 cases à colorier » quand le lutin arrive le 27 novembre (24 par défaut, comme avant). Le calendrier à colorier suit aussi les soirs (une case par matin) au lieu de rester un calendrier de l'Avent à 24 cases.
3. **Planning imprimé** : la case de chaque soir montre maintenant le jour de la semaine ET la date (« ven. 27 »), puisque le numéro du soir n'est plus forcément la date ; au-delà de 24 soirs, 5 colonnes de cases plus petites.
4. **Nouvelle saison** : proposée une fois par an, à partir du 1er novembre ; « Plus tard » ne la redemande pas avant l'année suivante, mais l'album garde un bandeau « Commencer la saison … ». Les favoris, tes idées, l'historique, la photo du lutin et les looks ne changent pas d'une saison à l'autre.

## Recentrage sur les lutins (02/12) : choix provisoires à valider
Demandé par le joueur : « le site est exclusivement dédié aux lutins », le reste est mis de côté (peut-être ailleurs plus tard), les invitations restent mais ce sont les lutins qui invitent les enfants. Ce que j'ai choisi, à corriger si besoin :
1. **Thèmes** : les 34 thèmes sont remis, avec leurs décors, leurs palettes et la carte de rétablissement ; confirmé par le joueur le 04/12 (« on reste sur les activités des lutins, mais de toutes leurs activités », anniversaire, Pâques et Halloween compris), plus les thèmes Fast-food, La grande course, Cuisine et Cache-cache : 38 thèmes. Les invitations de fête (anniversaire, pyjama, déguisée, boum) restent remplacées par celles des lutins : à trancher, faut-il les remettre ?
2. **Invitations des lutins** : six sorties, chacune avec son thème et ses exemples (« Les lutins vous invitent… au petit-déjeuner du Pôle Nord ! ») : petit-déjeuner du Pôle Nord, soirée cinéma, atelier biscuits, décorer le sapin, balade des illuminations, soirée pyjama. Signées par les lutins comme les mots, écrites pour un ou plusieurs lutins et enfants. **Une carte A5** (avant : A6, 4 par feuille), puisqu'on invite ses propres enfants. Plus de prénom ni d'âge : le parent écrit ce qu'il veut dans les champs.
3. **Modèles** : la carte de rétablissement est mise de côté ; les étiquettes deviennent des étiquettes de lutin (« Pour… de la part des lutins », « Crottes de renne », « À ouvrir le 24 décembre ») au lieu des étiquettes d'école ; les chasses de Pâques et des pirates et la banderole « Joyeux anniversaire » sont retirées. L'ordonnance du Docteur Lutin et l'avis de recherche ne proposent plus de thème (ils prennent le look des mots).
4. **Pour reprendre ce qui est encore mis de côté** (invitations de fête, banderole d'anniversaire, étiquettes d'école) : tout est dans l'historique Git, au repère `avant-recentrage-lutins`.

## Modèles à identité propre : pilote à valider (02/12)
L'ordonnance et le ticket de cinéma ont leur vrai gabarit (voir DECISIONS.md). À regarder : la direction (document réaliste + touche lutine), les polices (serif pour le cabinet, stylo bleu pour ce que le docteur écrit, machine à écrire pour le tarif), la couleur qui suit le thème. La navigation « Créer + Idées » est faite (voir DECISIONS.md). Fait ensuite : billet d'arrivée (carte d'embarquement), certificat d'adoption, diplôme, avis de recherche, bons. Puis la famille Noël (lettre et liste au Père Noël, réponse du Père Noël, menu, marque-places, étiquettes). Puis les panneaux, la chasse, l'affiche et les cartons des mises en scène. Puis le plan, les courses, la banderole et les cartes souvenirs.

## Avis de recherche western (05/12) : choix provisoires à valider
1. **Titre « WANTED » aussi en français** (au lieu de « AVIS DE RECHERCHE », toujours modifiable) ; tampon « Shérif du Pôle Nord ».
2. **Fond beige sur toute la feuille** (le vieux papier) : il consomme de l'encre ; faut-il une option « sans fond » pour imprimer sur du papier kraft ou économiser l'encre ?
3. **Encre brune quel que soit le thème** : seule l'étoile de shérif prend la couleur du thème.

## Lettre au lutin et mini-lettre (05/12) : choix provisoires à valider
Faits après « 2 oui », « 4 ok » (voir DECISIONS.md). Ce que j’ai choisi, à corriger si besoin :
1. **Ma lettre au lutin** : A4 au départ (A5 reste lisible) ; trois débuts de phrase (« Ma question pour toi : », « Ce que j’ai fait de gentil : », « Ce que j’aimerais que tu fasses : »), deux lignes d’écriture chacun ; lignes d’écolier à trois traits (haut, milieu en pointillés, ligne de base) ; cadre à dessin à gauche, « Gros bisous, » et « Signé : » à droite ; titre dans la police du thème ; petit mot en bas « Dépose ta lettre près du lutin ce soir : la réponse arrivera peut-être pendant la nuit ! ».
2. **Réponse à ta lettre** : un texte tout prêt du mot (pas un modèle), rangé après « Le départ » ; un petit rappel sous les champs de la lettre dit où le trouver.
3. **La mini-lettre** : taille de la lettre (9,2 × 12,6 cm, pliée en quatre) et de l’enveloppe ; rabats pliés vers l’arrière ; texte d’exemple ; « De la part de » = les lutins qui signent ; la lettre est signée « Signé … » en écriture attachée ; timbre « PÔLE NORD » et tampon « PAR TRAÎNEAU ». À vérifier sur une vraie feuille : découper, plier, glisser la lettre (TESTS.md).

## À regarder sur de vrais appareils (jamais testé hors navigateur de test)
Tout a été vérifié en automatique (navigateur sans écran, français et anglais), mais pas sur un iPhone, un Android ni une imprimante : voir [TESTS.md](TESTS.md). À surveiller surtout : l'impression de plusieurs feuilles (les 7 prochains soirs, les bons, la banderole, le bingo), les grilles des mots mêlés et du labyrinthe une fois imprimées, les photos de l'album et leur mémoire avec 24 photos, l'installation sur l'écran d'accueil, et la feuille US Letter. Les parcours automatisés `dev/e2e` (qui demandent Node) n'ont pas été mis à jour pour les jeux, le recentrage ni la date d'arrivée (la grille du plan a maintenant 35 cases, dont celles d'avant l'arrivée cachées) : à reprendre lors d'une séance avec Node.

## À relire (textes provisoires)
1. **Textes français** : les modèles (billet, certificat, avis de recherche, panneaux, bons, diplôme, lettre et réponse du Père Noël, menu, marque-places, chasse, mot codé, coloriage, les 13 affiches et les petits cartons des mises en scène, les jeux : mots mêlés, labyrinthe, calendrier, rébus, bingo, « Tu préfères », blagues), les exemples des six invitations, et ce qu'il faut acheter pour chacune des 65 idées (la liste de courses en dépend).
2. **Version anglaise** : traduite sans relecteur de langue maternelle. À faire lire avant d'en parler à des anglophones : le ton de l'elfe, les idées (« Elf got touched » sonne un peu bizarre hors des familles qui connaissent la tradition), les blagues anglaises, « Poster putty », « stuffed animals » ou « lovey ». Le nom **« Elf Notes »** et les prénoms de départ (« Jolly Elf », « Cookie ») sont provisoires, comme « Lutin » pour le français.

## Choix à confirmer
5. **Nom du produit et domaine** : depuis le recentrage du 02/12, le site ne parle plus que des lutins, donc « Lutin » (ou un nom de lutin) redevient possible ; les pistes du 27/11 cherchaient un nom de « boîte à outils » qui dépassait les lutins (Imprimagie, La Fabrique à Surprises, L'Atelier Surprise… marques NON vérifiées ; pris : Tadaam, Tadam, Tadaa). Reco du 26/11 pour le domaine : lutin.fun. À vérifier à la main : https://www.tmdn.org/tmview/ et https://data.inpi.fr/search?q=NOM&type=brands. Les favoris, le plan, les idées, l'historique et les photos de l'album sont liés à l'adresse du site : changer d'adresse les efface.
6. **Affiliation** (question du joueur, 02/12) : le meilleur endroit serait l'album (un lien « commander le livre photo imprimé » vers un service d'impression), ou la liste de courses pour le matériel de bricolage. Rien n'est en place. Avant de le faire : (a) le site se dit aujourd'hui « personnel, non professionnel, sans publicité », ce que des commissions changent (mentions légales, identité de l'éditeur à publier, revenus à déclarer : à vérifier côté droit et impôts) ; (b) il faut le dire clairement (« lien affilié ») et mettre à jour la page de confidentialité (le site de l'enseigne a ses propres cookies, le site de l'appli reste sans cookie) ; (c) les conditions de GitHub Pages interdisent les sites surtout commerciaux : quelques liens sur un outil gratuit passent en général, à relire ; (d) un compte chez un programme d'affiliation, que seul le joueur peut ouvrir. Par défaut : aucun lien.

## Choisi le 02/12 : fait
Toutes les propositions du 02/12 sont faites (voir DECISIONS.md) : mises en scène, jeux, magie (défis gentils, gazette, accessoires taille lutin, mot magique à scanner) et souvenirs (rapport de mission, livre souvenir à plier, sauvegarde, plan envoyé à l’autre parent). Reste la page de relecture des textes, « plus tard ».

## Pistes pour la suite (rien de choisi)
- **Autres codes** : phrase à remettre en ordre (un mot par carte), javanais ou verlan en français et Pig Latin en anglais, carte à trous à poser sur un message.
- Proposées le 02/12 et pas retenues pour l'instant : scénarios des 24 soirs (lutin farceur, gentil, explorateur), écran « Ce soir » avec raccourci sur l'icône, test d'impression et marges, contrôle automatique à chaque envoi.
- Autres langues (l'espagnol et l'allemand : les textes sont déjà séparés par langue dans `js/strings-*.js` et `js/toolbox-*.js`).
