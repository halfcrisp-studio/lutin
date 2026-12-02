# À trancher

Ce qui demande un œil ou une décision. Le tranché est dans [DECISIONS.md](DECISIONS.md).

## Recentrage sur les lutins (02/12) : choix provisoires à valider
Demandé par le joueur : « le site est exclusivement dédié aux lutins », le reste est mis de côté (peut-être ailleurs plus tard), les invitations restent mais ce sont les lutins qui invitent les enfants. Ce que j'ai choisi, à corriger si besoin :
1. **Thèmes gardés** : Lutins de Noël, Père Noël, Neige et Givre, Pain d'épices, Jour du Grincheux (une seule famille, « Noël »). Mis de côté : les 29 autres (fêtes, aventures, héros et magie, saisons, petites attentions), avec leurs décors et leurs palettes à thème. Les palettes simples, festives, pastel et vives restent (ce sont des couleurs, pas des thèmes), sans « Halloween ».
2. **Invitations des lutins** : six sorties, chacune avec son thème et ses exemples (« Les lutins vous invitent… au petit-déjeuner du Pôle Nord ! ») : petit-déjeuner du Pôle Nord, soirée cinéma, atelier biscuits, décorer le sapin, balade des illuminations, soirée pyjama. Signées par les lutins comme les mots, écrites pour un ou plusieurs lutins et enfants. **Une carte A5** (avant : A6, 4 par feuille), puisqu'on invite ses propres enfants. Plus de prénom ni d'âge : le parent écrit ce qu'il veut dans les champs.
3. **Modèles** : la carte de rétablissement est mise de côté ; les étiquettes deviennent des étiquettes de lutin (« Pour… de la part des lutins », « Crottes de renne », « À ouvrir le 24 décembre ») au lieu des étiquettes d'école ; les chasses de Pâques et des pirates et la banderole « Joyeux anniversaire » sont retirées. L'ordonnance du Docteur Lutin et l'avis de recherche ne proposent plus de thème (ils prennent le look des mots).
4. **Pour reprendre ce qui est mis de côté** : tout est dans l'historique Git, au repère `avant-recentrage-lutins` (le dernier état avec tous les thèmes et les invitations de fête).

## Modèles à identité propre : pilote à valider (02/12)
L'ordonnance et le ticket de cinéma ont leur vrai gabarit (voir DECISIONS.md). À regarder : la direction (document réaliste + touche lutine), les polices (serif pour le cabinet, stylo bleu pour ce que le docteur écrit, machine à écrire pour le tarif), la couleur qui suit le thème. La navigation « Créer + Idées » est faite (voir DECISIONS.md). Ensuite, un gabarit pour chaque autre modèle (billet d'arrivée en carte d'embarquement, certificat d'adoption, avis de recherche, diplôme, bons, menu, lettres au Père Noël…).

## À regarder sur de vrais appareils (jamais testé hors navigateur de test)
Tout a été vérifié en automatique (navigateur sans écran, français et anglais), mais pas sur un iPhone, un Android ni une imprimante : voir [TESTS.md](TESTS.md). À surveiller surtout : l'impression de plusieurs feuilles (les 7 prochains soirs, les bons, la banderole, le bingo), les grilles des mots mêlés et du labyrinthe une fois imprimées, les photos de l'album et leur mémoire avec 24 photos, l'installation sur l'écran d'accueil, et la feuille US Letter. Les parcours automatisés `dev/e2e` (qui demandent Node) n'ont pas été mis à jour pour les jeux ni pour le recentrage : à reprendre lors d'une séance avec Node.

## À relire (textes provisoires)
1. **Textes français** : les modèles (billet, certificat, avis de recherche, panneaux, bons, diplôme, lettre et réponse du Père Noël, menu, marque-places, chasse, mot codé, coloriage, les 13 affiches et les petits cartons des mises en scène, les jeux : mots mêlés, labyrinthe, calendrier, rébus, bingo, « Tu préfères », blagues), les exemples des six invitations, et ce qu'il faut acheter pour chacune des 65 idées (la liste de courses en dépend).
2. **Version anglaise** : traduite sans relecteur de langue maternelle. À faire lire avant d'en parler à des anglophones : le ton de l'elfe, les idées (« Elf got touched » sonne un peu bizarre hors des familles qui connaissent la tradition), les blagues anglaises, « Poster putty », « stuffed animals » ou « lovey ». Le nom **« Elf Notes »** et les prénoms de départ (« Jolly Elf », « Cookie ») sont provisoires, comme « Lutin » pour le français.

## Choix à confirmer
5. **Nom du produit et domaine** : depuis le recentrage du 02/12, le site ne parle plus que des lutins, donc « Lutin » (ou un nom de lutin) redevient possible ; les pistes du 27/11 cherchaient un nom de « boîte à outils » qui dépassait les lutins (Imprimagie, La Fabrique à Surprises, L'Atelier Surprise… marques NON vérifiées ; pris : Tadaam, Tadam, Tadaa). Reco du 26/11 pour le domaine : lutin.fun. À vérifier à la main : https://www.tmdn.org/tmview/ et https://data.inpi.fr/search?q=NOM&type=brands. Les favoris, le plan, les idées, l'historique et les photos de l'album sont liés à l'adresse du site : changer d'adresse les efface.
6. **Affiliation** (question du joueur, 02/12) : le meilleur endroit serait l'album (un lien « commander le livre photo imprimé » vers un service d'impression), ou la liste de courses pour le matériel de bricolage. Rien n'est en place. Avant de le faire : (a) le site se dit aujourd'hui « personnel, non professionnel, sans publicité », ce que des commissions changent (mentions légales, identité de l'éditeur à publier, revenus à déclarer : à vérifier côté droit et impôts) ; (b) il faut le dire clairement (« lien affilié ») et mettre à jour la page de confidentialité (le site de l'enseigne a ses propres cookies, le site de l'appli reste sans cookie) ; (c) les conditions de GitHub Pages interdisent les sites surtout commerciaux : quelques liens sur un outil gratuit passent en général, à relire ; (d) un compte chez un programme d'affiliation, que seul le joueur peut ouvrir. Par défaut : aucun lien.

## Choisi le 02/12, à faire
Le joueur a pris toutes les propositions du 02/12. Fait : les mises en scène et les jeux (voir DECISIONS.md). Reste :
- **Magie** : mot magique à scanner (QR code sur le mot, le message apparaît sur le téléphone), accessoires taille lutin (porte de lutin, panneaux et livres miniatures, empreintes), défis gentils du lutin, gazette du Pôle Nord.
- **Souvenirs et deux parents** : sauvegarde dans un fichier (plan, idées, historique, photos de l'album), plan envoyé à l'autre parent par lien, livre souvenir à plier (une feuille A4 = 8 pages), rapport de mission du lutin (rempli d'après ce qui a été fait dans l'appli).
- Page de relecture des textes : « plus tard ».

## Pistes pour la suite (rien de choisi)
- **Autres codes** : phrase à remettre en ordre (un mot par carte), javanais ou verlan en français et Pig Latin en anglais, carte à trous à poser sur un message.
- Proposées le 02/12 et pas retenues pour l'instant : scénarios des 24 soirs (lutin farceur, gentil, explorateur), écran « Ce soir » avec raccourci sur l'icône, test d'impression et marges, contrôle automatique à chaque envoi.
- Autres langues (l'espagnol et l'allemand : les textes sont déjà séparés par langue dans `js/strings-*.js` et `js/toolbox-*.js`).
