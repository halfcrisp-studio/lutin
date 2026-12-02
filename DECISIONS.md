# Décisions

Questions ouvertes : voir [A_TRANCHER.md](A_TRANCHER.md).

## Produit
- Générateur web de messages de lutins imprimables, gratuit, pour toute la francophonie ; version anglaise (américaine, feuille US Letter) faite le 02/12, voir « Ajouts du 02/12 ».
- Aucun prénom d'enfant demandé ni stocké ; tout se passe dans le navigateur ; zéro cookie et zéro mesure d'audience. Les noms des lutins favoris restent dans le stockage local du navigateur.
- V1 sans banque de messages : le parent écrit son texte. Un seul texte d'exemple au premier lancement. Signature automatique « Signé A », « Signé A et B », « Signé A, B et C ».
- Le moteur de modèles à variantes (signataires 1/N, destinataires 1/N) est prêt (`js/templates.js`) mais pas branché ; règle d'écriture prévue : éviter les accords selon le genre du lutin.
- Univers : Lutins de Noël d'abord ; les cinq autres existent déjà sous forme de configuration (palette, police, décor, cadre), avec des noms génériques, sans marque ni personnage protégé.
- Formats : ils s'adaptent à chaque fonction (règle du 26/11, élargie le 01/12 : tous les formats pour tous les documents, voir « Organisation de l'app »). Mots des lutins : A4, A5 et A6 (A6 ajouté le 01/12 à la demande du joueur, la règle « jamais plus petit que A5 » est levée). Invitations : carte A6 (4 par feuille), A5 ou A4. L'impression part toujours sur une feuille A4 (US Letter en anglais) découpée en cases, avec l'option « Remplir la feuille » et des traits de coupe.

## Organisation de l'app (01/12)
Demandée par le joueur : « tout n'est pas bien rangé, on n'est pas top en UI/UX » ; tous les thèmes disponibles pour tous les formats ; la boîte à outils et la boîte à idées bien claires. Pris comme validé le 02/12 (le « ok » du joueur, à corriger si ce n'était pas le sens) : un look par document, les noms des boutons et des boîtes, Neige et Givre en Cinzel Decorative. Reste à regarder sur un vrai téléphone (voir [TESTS.md](TESTS.md)).
- **En haut, toujours visible** (la barre reste en place quand on descend) : *Un mot des lutins · Une invitation · Boîte à idées · Boîte à outils* : deux choses à fabriquer, deux boîtes. Sur téléphone, noms courts avec pictogramme (Un mot, Invitation, Idées, Outils). Le bouton « ? » ouvre « Où trouver quoi ? » : la carte de l'app, chaque ligne est un raccourci.
- **Boîte à idées** : Idée du soir (53 idées, filtres, « Une autre idée », « Marquer comme faite »), SOS « j'ai oublié », et le 02/12 le plan des 24 soirs avec les courses et Mes idées. Du 1er au 24 décembre, un bandeau donne le jour (« Jour 12 sur 24 · 12 nuits avant Noël ») et propose la lettre d'arrivée (le 1er) ou de départ (le 24).
- **Boîte à outils** : Lettres des grands moments, Modèles (22 le 02/12, présentés en tuiles par groupes : le catalogue va grandir) et Rappels agenda. Dans Rappels, l'aperçu montre l'idée du soir, c'est elle que le rappel annonce.
- **Sous l'aperçu, les mêmes cinq onglets partout** : Contenu · Thème · Style · Décor · Format (barre collante, tout reste visible sur téléphone). Seul « Contenu » change selon ce qu'on fabrique. Deux pastilles sous l'aperçu montrent le thème et le format en cours ; un toucher ouvre l'onglet.
- **Thème** : une vignette par thème, dessinée avec la vraie police, les vraies couleurs, le cadre et les dessins (familles : Noël, Fêtes, Aventures, Héros et magie, Petites attentions). La grille de puces qui occupait le haut de la page disparaît. Deux boutons : « Rétablir les réglages du thème » et « Appliquer à tous mes documents ».
- **Chaque document garde son propre look** (thème, police, couleurs, cadre, décor, mise en page) : le mot (avec les idées, les lettres et les rappels), l'invitation, l'ordonnance, les étiquettes, la carte de rétablissement. En passer à un autre restitue le sien. La première fois, un document part de son look habituel : invitation = style de la fête, A6 ×4 ; ordonnance = Médecins et Infirmiers ; carte = Bon rétablissement, A5 ; étiquettes = le look en cours, 10 par feuille. Le texte, les lutins qui signent et la collection sont communs à tous.
- **Tous les thèmes et tous les formats partout** : plus aucun thème n'est imposé en changeant d'onglet. Un modèle peut *suggérer* son thème (« Le thème Médecins et Infirmiers va bien avec ce modèle » + « Appliquer »), jamais l'imposer. A4, A5, A6 et Étiquette sont proposés pour tous les documents (une étiquette peut devenir un panneau de porte en A4, un mot un petit billet, 10 par feuille). Vérifié par `dev/tests.html` : chaque thème tient sur chaque document dans son format habituel, et tout se dessine dans tous les formats et les deux sens.
- **Six thèmes ajoutés (provisoires, noms à valider)**, sans nouvelle icône : Père Noël, Neige et Givre, Pain d'épices (Noël) ; Licornes, Super-héros (Héros et magie) ; Bon rétablissement (nouvelle famille « Petites attentions » : le look de la carte devient un thème comme les autres, utilisable partout).
- Anciennes sauvegardes : l'idée du soir et le SOS (autrefois dans la boîte à outils) arrivent dans la boîte à idées ; le thème et le format en cours deviennent ceux du document ouvert.
- Interface : pictogrammes Lucide (ISC), onglets avec rôles et flèches du clavier, ponctuation française insécable (« ! » ne commence jamais une ligne), aperçu un peu plus petit sur téléphone pour que les onglets restent en vue.
- Remplace : le thème imposé en ouvrant « Modèles » (01/12), le passage automatique Noël ↔ fête en changeant de choix en haut (26/11), « en revenant d'une invitation en carte A6, le mot repart en A4 » (01/12, chaque document garde maintenant son format) et les listes de formats par type de document.

## Ajouts du 02/12 (les 12 propositions du 01/12, toutes faites)
Demandé le 02/12 : « Fais toutes les propositions d'ajout et ok ». Je prends ce « ok » comme l'accord sur les trois points ouverts de la réorganisation du 01/12 (à corriger si ce n'était pas le sens) : **chaque document garde son look** (plutôt qu'un thème commun ; le bouton « Appliquer à tous mes documents » reste), les **noms des boutons et des boîtes**, **Neige et Givre en police Cinzel Decorative**. Tout est provisoire côté textes et noms de thèmes (à relire, voir [A_TRANCHER.md](A_TRANCHER.md)).
- **Plan des 24 soirs et liste de courses** (boîte à idées > Plan) : 24 cases, « ce soir » en évidence, une idée par soir (choisie ou tirée au sort). « Remplir les soirs vides » ne touche ni aux soirs déjà choisis ni aux idées déjà faites ; l'option « Soirs de semaine : idées rapides, sans ménage » réserve aux soirs de semaine les idées de 10 minutes au plus et de ménage léger. Chaque idée porte ce qu'il faut acheter (`needs`, produits de base exclus) ; la liste de courses additionne les soirs à venir non faits, avec cases à cocher (gardées). Le plan et la liste ont chacun leur modèle à imprimer. Rien sur les enfants, tout reste dans le navigateur.
- **17 modèles à remplir** (13 nouveaux, rangés par groupes Lutin, Noël, Jeux, Plans, Pratique dans un catalogue en tuiles avec recherche) : billet d'arrivée et avis de recherche (avec photo), certificat d'adoption, panneaux (5 boutons : « Ne me touche pas ! », « Zone lutin »…), bons du lutin (10 par feuille), diplôme, lettre au Père Noël et liste de Noël (lignes pour écrire), réponse du Père Noël, menu, marque-places, chasse au trésor, plan, courses, plus l'ordonnance, les étiquettes et la carte de rétablissement du 01/12. Un modèle peut *suggérer* son thème, jamais l'imposer ; un modèle sans thème proposé (étiquettes, panneaux, chasse) prend le look des mots des lutins, pas celui du modèle précédent.
- **Mes idées et favoris** : ses propres bêtises (titre, comment faire, mot, durée, ménage, matériel, achats ; 60 au plus) rejoignent « Une autre idée », le plan et la recherche ; un cœur marque les préférées, avec un filtre.
- **Recherche** dans la boîte à idées : sans tenir compte des accents ni des majuscules (titre, description, mot, achats).
- **Installable et hors-ligne** : manifeste (nom « Lutin », « Elf Notes » en anglais), icônes (192, 512, 512 adaptable, Apple), service worker « réseau d'abord, copie en secours » : en ligne on a toujours la dernière version, sans réseau la copie (environ 85 fichiers, polices comprises). `tools/build_sw.py` écrit la liste et une version qui change avec le contenu ; `dev/tests.html` vérifie qu'aucun fichier ne manque. Le bouton « ? » dit comment installer.
- **Plusieurs mots d'un coup** : « Imprimer les 7 prochains soirs » (cartes A6, 4 par feuille, d'après le plan), « Imprimer les 4 lettres du mois » ; un ensemble (bons, marque-places, chasse) s'imprime en une fois, une feuille de plus quand il en faut ; l'image PNG donne une image par feuille. Les feuilles sont dessinées plus petites quand il y en a beaucoup (mémoire des téléphones).
- **Partage par lien** : thème, format et, si on laisse la case cochée, les textes, compressés dans l'adresse après le `#` : rien ne passe par un serveur. Celui qui reçoit le lien voit de quoi il s'agit (le texte est cité) et choisit d'ouvrir ou non ; chaque champ est vérifié (liens abîmés ou piégés testés). Un lien d'une langue s'ouvre dans l'autre.
- **Photo du lutin** : choisie une fois, réduite, gardée dans la base locale du navigateur (jamais envoyée, jamais dans un lien), dessinée dans un cadre arrondi sur le billet, l'avis de recherche et le mot.
- **Aperçu plein écran et historique** : toucher l'aperçu l'ouvre en grand (avec la pagination d'un ensemble). L'historique des derniers documents est **allumé au départ** depuis la deuxième série (voir plus bas), 100 au plus ; le parent peut l'éteindre et tout effacer ; il garde du texte, donc il ne part jamais dans un lien.
- **Neuf thèmes** (provisoires) : Halloween, Pâques, Galette des rois, Saint-Valentin, Rentrée (famille « Saisons »), Cirque, Gourmandises (Fêtes), Petite Souris, Jardin fleuri (Petites attentions) : 34 thèmes en tout. Palettes lisibles (pas de pastel clair sur blanc), 37 nouveaux dessins (129 en tout).
- **Chasse au trésor** : une carte par indice (A6, 4 par feuille, à découper) et une carte finale facultative ; trois départs prêts (Noël, Pâques, Pirates).
- **Version anglaise** : l'interface et le contenu (idées, excuses, lettres, exemples des modèles) en anglais américain, nom provisoire « Elf Notes », feuille **US Letter** à la place de l'A4 (Letter, demi-feuille, quart de feuille, étiquette 2 x 4 in, 10 par feuille). L'elfe parle à la première personne. Langue : `?lang=`, sinon le choix du bouton FR/EN (gardé), sinon la langue du navigateur (français pour un navigateur français, anglais pour tous les autres). Un format d'une autre langue devient son jumeau (A4 ↔ Letter, A5 ↔ demi-feuille, A6 ↔ quart de feuille, étiquette ↔ 2 x 4 in). Confidentialité et Crédits existent dans les deux langues ; la mention légale reste en français (droit français) avec une ligne en anglais.
- **Sauvegarde** : l'état se sauve aussi quand la page se ferme ou passe en arrière-plan (avant, le dernier geste pouvait se perdre dans les 300 ms d'attente, par exemple en touchant « EN » juste après un réglage).
- **Contrôles** : `dev/tests.html` (aussi `?lang=en`) vérifie en plus que le français et l'anglais ont les mêmes clés et les mêmes idées (identifiants, durées, achats), que chaque message s'affiche proprement pour un ou plusieurs lutins et enfants, et que l'elfe ne parle jamais de lui à la troisième personne ; parcours automatisés sur téléphone et bureau en français et en anglais, impression vérifiée sur un vrai PDF (A4 et Letter, une page, pas de page blanche).

## Deuxième série du 02/12 (après le bilan)
Le joueur a répondu au bilan : « ok » à la plupart des recos, une question sur l'historique, une sélection d'ajouts, une question sur l'affiliation.
- **Choix confirmés** : soirs de semaine du plan gardés ; bouton jour/nuit gardé ; **cadre sucre d'orge activé pour Lutins de Noël** (rayures rouges et vertes) ; pastels gardés ; rappels (aperçu de l'idée du soir) gardés ; noms et réglages des 9 nouveaux thèmes gardés ; anglais : rien à décider pour l'instant.
- **Historique allumé au départ** (le joueur : « c'est cool de garder des souvenirs de ce qu'on a fait », il téléchargeait chaque page) : 100 entrées (une saison de mots et de modèles), le texte et le style des mots (pas d'image), jamais dans un lien de partage, éteignable et effaçable ; la page de confidentialité le dit. Remplace « éteint au départ, 20 entrées ».
- **Mot codé** (groupe Jeux) : le message s'écrit normalement dans la fiche, le code se choisit parmi cinq : alphabet décalé de 3, alphabet à l'envers (A devient Z), mots à l'envers, lettres mélangées (première et dernière restent, toujours le même mélange pour un mot), écriture miroir (toute la carte retournée, cadre et dessins compris). Les deux alphabets ajoutent une carte-clé (le code se lit « lettre vue = vraie lettre » ; les accents sont retirés). L'indice écrit sur la carte suit le code, sauf si on le change. `js/cipher.js`. Un champ « à choix » (liste d'options à la place d'un texte) est né pour ça : il sert aussi au coloriage.
- **Coloriage** (groupe Jeux) : un grand dessin au trait pris parmi ceux du thème choisi (il change avec le thème), contour épais (environ 2,5 mm sur A4) en gris foncé, titre en lettres creuses, pas de dessins dans les coins ; A4 par défaut.
- **Banderole de lettres** (nouveau groupe Fêtes) : une lettre par carte, A6, 4 par feuille ; les espaces ne font pas de carte, 48 cartes au plus ; quatre idées de départ (Joyeux Noël, Joyeux anniversaire, Bienvenue Lutin, Bravo).
- **Album du lutin** : cinquième onglet de la boîte à idées. Une photo par nuit (1 à 24), choisie ou prise le matin d'après (la nuit d'hier est proposée), avec une légende facultative. Les photos sont réduites (1000 px, JPEG) et gardées dans la base locale du navigateur : jamais envoyées, jamais dans un lien, jamais dans l'historique. L'aperçu de l'onglet est l'**affiche des 24 nuits** (grille 4 x 6, ou 6 x 4 en travers, un numéro par case, cases vides en pointillés, titre « Les 24 nuits de » suivi des lutins, « Noël 2026 »), qui a son propre look ; le modèle **Cartes souvenirs** fait une carte par photo (date, légende ou idée du plan, A6 par 4). En mémoire, les photos sont dessinées à 700 px au plus.
- **Affiliation** : question posée, pas de décision ; les conditions à vérifier sont dans [A_TRANCHER.md](A_TRANCHER.md) (point 5). Aucun lien dans l'appli.
- **Parcours** : `dev/e2e/flows7.js` (mot codé, coloriage, banderole, album, cadre, anglais) et le contrôle de débordement passent aussi sur les nouveaux écrans ; `dev/tests.html` vérifie le chiffrement (les clés décodent), les modèles, l'affiche, les cartes, l'effet miroir (pixel par pixel) et les photos.
- **Mise en ligne** (02/12, accord du joueur) : tout le travail du 01/12 et du 02/12 est fusionné dans `main`, donc sur le site et sur le NAS.

## Jeux du lutin (02/12)
Choisis par le joueur en QCM le 02/12 (« mots mêlés et labyrinthe », « plus de codes », « calendrier à colorier », « rébus »), plus bingo, « Tu préfères… ? » et blagues, annoncés dans le même lot. Textes provisoires, à relire.
- **Mots mêlés** : la grille est faite avec les mots du parent (16 au plus, sans accents ni espaces dans la grille), trois niveaux (facile : de gauche à droite et de haut en bas ; moyen : plus la diagonale ; difficile : dans tous les sens), la liste des mots sous la grille, et la solution en option sur une 2e feuille (mots surlignés).
- **Labyrinthe** : trois tailles, un seul chemin possible, départ marqué de traces de pas en haut à gauche, arrivée en bas à droite avec un dessin du thème au choix (un cadeau, un coffre au trésor…), solution en option sur une 2e feuille.
- **« Nouvelle grille »** (mots mêlés, labyrinthe, bingo) : une autre grille à chaque toucher ; tant qu'on n'y touche pas, l'aperçu, l'impression et l'image montrent la même.
- **Calendrier à colorier** : 24 cases numérotées avec un dessin du thème, en lettres creuses, A4.
- **Rébus** : le parent écrit son message ; les mots connus (sapin, cadeau, étoile, chaussette… environ 70 par langue, au singulier ou au pluriel, « l'étoile » compris) deviennent des dessins dans le texte. La liste des mots est sous les champs.
- **Bingo du lutin** : une carte par joueur (3 × 3 ou 4 × 4, jamais deux fois le même dessin sur une carte, dessins du thème complétés par des dessins de Noël), et une dernière feuille avec tous les dessins à découper et à tirer au sort.
- **Tu préfères… ?** (16 questions) et **Blagues du lutin** (14 blagues : la question jusqu'au « ? », la réponse en dessous ; en anglais, de vraies blagues anglaises, pas des traductions) : une carte par ligne, 4 par feuille.
- **Mot codé** : quatre codes de plus. **A = 1, B = 2…** et **Morse** (points et traits, une barre entre les mots), chacun avec sa carte-clé ; le **code des pirates** (chaque lettre est un petit dessin, le chiffre « pigpen » : deux grilles et deux croix, avec ou sans point) avec sa carte-clé dessinée ; **voyelles mangées** (les voyelles deviennent des blancs à remplir).
- Moteur : le texte peut contenir des dessins (rébus, code des pirates) avec des lignes plus hautes ; nouvelles zones dessinées : grille de lettres, labyrinthe, cases à dessins. `dev/tests.html` vérifie que chaque mot se lit dans la grille dans les sens permis, que le labyrinthe n'a qu'un chemin et que la solution ne traverse aucun mur, que chaque code se relit avec sa carte-clé, le rébus (pluriels, élisions) et les cartes de bingo.

## Mises en scène (02/12)
Demandé par le joueur : « regarde les thèmes des messages que les parents écrivent le plus pour les lutins » (exemples donnés : affiche « musée du caca », « le sol est de la lave »). Pas de classement public par téléchargements : j'ai retenu ce qui revient d'une liste à l'autre (sites français, site officiel de l'Elf on the Shelf, recueils d'imprimés américains). Textes provisoires, à relire (voir [A_TRANCHER.md](A_TRANCHER.md)).
- **Nouveau groupe de modèles « Mises en scène »**, deux modèles : **Affiche de scène** (titre, sous-titre, lignes, bas de l'affiche, signée par les lutins ; A4 portrait) et **Petits cartons** (un carton par ligne, 10 par feuille ; « Nom : détail » écrit le nom en gros et le détail en petit dessous, en français comme en anglais « Name: detail »). Les deux prennent le thème en cours, comme les autres modèles sans thème proposé.
- **13 affiches prêtes** : musée du caca, le sol est de la lave, spa, bar à chocolat, cinéma, prison, photomaton, stand des bisous, piscine à balles, salon de coiffure, hôpital des doudous, camping, concert. **5 jeux de cartons** : étiquettes du musée du caca (Père Noël, renne, bonhomme de neige, licorne, Grincheux, lutin, dragon, pingouin), tickets de cinéma, billets du Pôle Nord (les prix du bar à chocolat se paient en câlins, bisous, sourires, chansons), tickets du spa, tickets bisou. Et une **étiquette « Crottes de renne »** (10 par feuille, pour le sachet).
- **12 idées de plus dans la boîte à idées** (65 en tout), chacune avec ce qu'il faut acheter : le musée du caca, le sol est de la lave, le spa, le bar à chocolat chaud, le photomaton, le stand des bisous, la piscine à balles, le salon de coiffure, l'hôpital des doudous, le camping dans le salon, les crottes de renne, le concert.
- **« À imprimer pour cette idée »** : une idée qui a ses imprimés (les 12 nouvelles, plus le cinéma et la prison des peluches qui existaient) montre un bouton par imprimé, dans l'idée du soir et dans le soir choisi du plan ; un toucher ouvre le modèle déjà rempli (l'affiche du musée, ses étiquettes ; l'hôpital ouvre aussi l'ordonnance, la prison l'avis de recherche).
- Écartés pour l'instant : les accessoires minuscules (porte de lutin, mini-livres) vont dans le lot « Accessoires taille lutin » ; bingo, « Tu préfères… ? » et cartes de blagues dans le lot « Jeux » (tous deux choisis le 02/12).
- `dev/tests.html` vérifie que chaque idée ouvre un modèle et une présélection qui existent dans les deux langues, qu'une présélection ne remplit que des champs de son modèle, et le découpage « Nom : détail ». Vérifié à l'œil : les 13 affiches et les cartons, en français (Lutins de Noël) et en anglais (Père Noël, US Letter), aucun débordement dans les 34 thèmes.

## Style
- Polices libres hébergées sur le site (aucun appel à Google Fonts) : bulles, rondes à épaisseur réglable, fines et manuscrites, lecture facile, classiques, thèmes ; plus l'import de sa propre police (gardée dans le navigateur).
- Alloy Ink n'est pas intégrée au site (26/11). L'import de police reste ouvert à toute police du parent.
- Couleurs : noir, une couleur, mes couleurs, et des jeux de couleurs indépendants des univers (sapin, arc-en-ciel, licorne, super-héros…). Contraste d'au moins 3:1 sur blanc pour chaque couleur ; une couleur choisie trop claire est assombrie automatiquement.
- Couleur par lettre ou par mot, jamais deux fois la même à la suite ; bouton « Mélanger ».
- Lettres pleines ou en contour à colorier (contour réservé aux polices épaisses).
- Options : MAJUSCULES, effet écrit à la main.
- Cadre (oui/non, 4 styles) et habillage (oui/non, 13 jeux de dessins, 3 placements), au trait, sans aplats ; les dessins viennent des icônes Lucide (ISC), la toile d'araignée est dessinée par le code.

## Validé le 26/11
- Domaine : choisi plus tard ; le site reste sur halfcrisp-studio.github.io/lutin en attendant.
- Noms des univers gardés : Lutins de Noël, Journée Grognon, Académie de Magie, Idoles contre les Ombres, Chiots Sauveteurs, Héros Araignée.
- Réglages par défaut gardés : couleur par lettre, effet main, habillage « Sapins » dans les coins, sans cadre, taille automatique.
- Texte d'exemple gardé (« Coucou les enfants ! … », signé « Lutin Farceur »).
- Contact des mentions légales : page Issues du dépôt. Code : tous droits réservés.
- Apparence (planche du 26/11) : mode clair = style A « Papier crème » (fond papier, rouge Noël, titre Fredoka) ; mode sombre = style B « Nuit de Noël » (bleu nuit étoilé, touches dorées, titre Mountains of Christmas, feuille qui brille). Le site suit le réglage de l'appareil ; les cartes de réglages restent blanches dans les deux modes. Les pages légales suivent aussi les deux modes.

## Demandé le 26/11 (2e série)
- Lutins : on entre toute sa collection une fois, puis on touche ceux qui signent ; l'ordre de la signature suit l'ordre des touchers. Un lutin ajouté signe tout de suite. Les anciennes sauvegardes (noms + favoris) deviennent la collection.
- Cadre sucre d'orge : rayures en biais dans une bande ; couleur au choix (« comme le texte » = les deux premières couleurs du jeu, ex. rouge et vert pour Sapin) ; en mode contour, les rayures se colorient. Une couleur de cadre peut être choisie pour tous les styles de cadre.
- Journée Grognon : uniquement des verts (palette, cadre, dessins).
- Choisir un univers règle tout d'un coup : police, couleurs, cadre (oui/non, style, couleur), habillage (oui/non, dessins, placement).
- Polices des univers : Titan One (Lutins), Freckle Face (Grincheux), Henny Penny (Magie), Bungee (Idoles), Titan One (Chiots), Bangers (Héros Araignée). Toutes ont les accents français ; Henny Penny n'a pas « … » (remplacé par trois points).

## Demandé le 26/11 (3e série)
- Tri des polices : les thèmes en tête de liste (les préférées) ; Titan One remplace Luckiest Guy (quasi identiques) ; plus de polices rondes (Fredoka reste seulement pour les titres de l'interface) ; manuscrites gardées : Patrick Hand et Shadows Into Light ; Great Vibes retirée (illisible). Restent 15 polices.
- « Utiliser ma propre police » est rangé dans un petit volet replié en bas de « Style du texte » (on cliquait dessus par erreur).
- Palettes plus variées, rangées par familles : Simples, Festives, Pastels (Pastel, Macarons, Guimauve), Vives (+ Océan, Forêt, Tropical, Citrouille, Chocolat), Univers. Les pastels gardent leur couleur claire et sont bordés d'un trait plus foncé de la même teinte (contraste du trait ≥ 3:1) ; dessins et cadre prennent ces teintes foncées, les rayures du sucre d'orge restent pastel.

## Demandé le 26/11 (4e série)
- Académie de Magie : livres et grimoires dans le décor (livre ouvert, grimoire, parchemin, plume, fiole, baguette).
- Journée Grognon : bonnet de Père Noël, chaussette de Noël et hotte, en vert (icônes IconOven, MIT ; la hotte est leur sac en toile sans le motif central).
- Lutins de Noël : nouveau décor « Lutins » (sapin décoré, hotte, cadeau, étoile) ; l'ancien « Sapins » reste au choix.
- Nouveaux univers : Princesses et Fées (police Princess Sofia, palette pastel Princesse, couronnes, châteaux, baguettes, cadre festif) et Policiers et Voleurs (police Special Elite, palette Police, gyrophare, empreinte, masque, loupe, clé, voiture, cadre sucre d'orge bleu et rouge).

## Demandé le 26/11 (5e série)
- Noms : « Jour du Grincheux » (au lieu de Journée Grognon), « École de Magie » (au lieu d'Académie de Magie).
- Dessins ajoutés : menottes (Policiers et Voleurs), chouette (École de Magie, icône Lucide Lab, ISC), gamelle (Chiots Sauveteurs).
- Princesses et Fées : Princess Sofia retirée (trop chargée, peu lisible) ; police « royale et lisible » : Yeseva One (Cherry Swash essayée puis retirée).

## Feuille de route (26/11)
- Prochain : l'invitation d'anniversaire (gardée parmi les pistes).
- V1.1 : la chasse au trésor (indices numérotés, planche à découper).
- Ensuite : printables pour les lutins, sur la même planche à découper (proposition, à valider dans A_TRANCHER.md).

## Invitation d'anniversaire (26/11)
- En haut des réglages, « Je crée » : un mot des lutins ou une invitation d'anniversaire. L'invitation remplace les sections Lutins et Message par ses champs : titre, prénom, âge, petit mot, date, horaire, lieu, réponse.
- Les champs de l'invitation ne sont jamais mémorisés (exemple au départ, effacé à la fermeture de la page).
- Phrase automatique : « Camille fête ses 7 ans ! » (cas sans âge, 1 an, sans prénom). Les nombres restent collés à leur mot (« 7 ans », « 12 décembre ») et les groupes de chiffres du téléphone restent ensemble.
- Date, horaire, lieu et réponse ont une petite icône au trait devant.
- Nouvel univers Anniversaire (Chewy, arc-en-ciel, ballons, gâteau, cotillons, cadre festif), choisi automatiquement en passant à l'invitation depuis un univers de Noël.
- Carte A6 par défaut, 4 par feuille ; l'image PNG donne une seule carte (à envoyer par message).

## Demandé le 27/11
- « Je crée » est tout en haut de la page, au-dessus de l'aperçu.
- Nouveaux univers, valables pour les mots et les invitations : Pirates (Pirata One), Dinosaures (Sniglet), Espace (Orbitron), Sirènes (Pacifico), Dragons et Chevaliers (Almendra). Les univers sont rangés par familles : Noël, Fêtes, Aventures, Héros et magie.
- Invitations à thème (« La fête ») : Anniversaire, Soirée pyjama, Fête déguisée, Boum. Chaque fête a son univers (style), son titre et son petit mot d'exemple (gardés si le parent les a déjà changés) et sa phrase quand il n'y a pas d'âge (« Camille t'invite à sa soirée pyjama ! »).
- Dessins ajoutés : coffre, drapeau pirate, ancre, tête de mort, boussole, palmier, carte ; dinosaure, œuf de dino, volcan ; fusée, planète, soucoupe, astronaute ; coquillages, étoile de mer, poisson, vagues ; dragon, épée ; oreiller, nounours, lit ; boule disco, disque (IconOven, Lucide Lab, IconMind, UIX Icons : licences MIT ou ISC).
- Polices : Orbitron n'a pas « » (remplacés par "), Henny Penny n'a pas « … » (remplacé par ...).

## Demandé le 01/12
- Nouvel univers « Médecins et Infirmiers » (famille Aventures, à côté de Policiers et Voleurs) : police Patrick Hand, palette Hôpital (bleu, turquoise, vert, rose ; pas de rouge, pour ne pas imiter l'emblème de la Croix-Rouge), cadre simple, dessins dans les coins (stéthoscope, coiffe d'infirmière, pansement, thermomètre, cœur, trousse, ambulance, seringue, nounours ; Lucide ISC et IconOven MIT).
- Format A6 (4 par feuille) pour les mots des lutins et la boîte à outils. En revenant d'une invitation en carte A6, le mot repart en A4.
- Boîte à outils, nouvel onglet « Modèles » (entre Lettres et Rappels) : des modèles à champs, que le parent change ligne par ligne (« il faut que je puisse customiser l'ordonnance »). Les champs ne sont jamais mémorisés (ils peuvent contenir un prénom) ; un champ pas encore touché montre l'exemple, accordé à un ou plusieurs lutins et enfants ; « Revenir à l'exemple » remet tout.
  - Ordonnance du Docteur Lutin : titre, sous-titre (« Cabinet médical du Pôle Nord »), pour qui, diagnostic (l'esprit de Noël, très contagieux), traitement (un remède par ligne), mot de la fin (« Effet secondaire : des étoiles plein les yeux »), signée par les lutins. Ouvrir l'onglet ou choisir l'ordonnance met l'univers Médecins et Infirmiers.
  - Étiquette (sac, trousse, cahier, livre, boîte à goûter, cadeau) : ligne du haut (remplie d'un toucher : « Ce sac appartient à », « Pour »…), prénom en grand, ligne du bas facultative ; sans signature. Garde l'univers en cours (tous les habillages marchent). Format Étiquette, 10 par feuille (105 x 59,4 mm, paysage, « Remplir la feuille » activé), ou carte A6.
  - Carte de rétablissement (demandée le 01/12) : titre (« Bon rétablissement ! »), pour qui, petit mot, « De la part de » (à droite) ; sans signature des lutins, pour que l'enfant puisse l'offrir à quelqu'un. A5 par défaut (A6 et A4 possibles). La choisir met la police Chewy, l'arc-en-ciel, un cadre pointillé et le décor « Bon rétablissement » (cœur, fleur, nounours, pansement, soleil, arc-en-ciel).
  - Un petit mot final (« à », « de ») reste collé au mot d'avant.
- « Policiers et Voleurs » devient « Police » ; nouvel univers « Voleurs » : lettres jaunes bordées de noir et lettres noires (police Bungee), cadre rayé jaune et noir façon ruban « attention », dessins noirs (masque, diamant, sac de butin, lampe torche, cadenas ouvert, clé, pas). Le masque quitte le décor Police (remplacé par l'insigne).

## Boîte à outils du lutin (27/11, passe avant la chasse au trésor)
- 3e choix de « Je crée » : « La boîte à outils du lutin », en quatre onglets. Les textes sont proposés puis relus par le joueur.
- Idée du soir : 53 bêtises et mises en scène, filtres temps (2/10/30 min), ménage (aucun/un peu), matériel ; tirage « Une autre idée » ; « Marquer comme faite » (gardé dans le navigateur) et « Cacher les idées déjà faites ».
- SOS « j'ai oublié » : 12 idées en 30 secondes sans rien, 8 excuses du lutin.
- Lettres : arrivée (avec la règle « ne me touche pas »), lutin touché (cannelle magique), départ en vacances, départ du 24.
- Rappels : un fichier calendrier avec un rappel « Pense au lutin ! » chaque soir jusqu'au 24 décembre (20, 21 ou 22 h), rien n'est envoyé.
- Chaque texte a ses formes un ou plusieurs lutins (lutins cochés) et un ou plusieurs enfants (« Le mot s'adresse à »), sans accord selon le genre. « Modifier le mot » ouvre l'éditeur de mot avec le texte.

## Technique
- Site statique sans build (Node absent du PC) : HTML, CSS, modules JavaScript natifs.
- Un seul calcul de mise en page à 300 dpi : aperçu, impression et PNG sont la même scène, donc les mêmes retours à la ligne. Les mots ne sont jamais coupés ; la ponctuation française espacée reste collée à son mot ; un nom de lutin n'est jamais coupé.
- Impression : feuille A4 portrait (US Letter en anglais : `@page` et taille posées au démarrage par `js/main.js`) sans marge, pas d'URL ni de date imprimées, cadre à au moins 7 mm du bord, un cheveu plus petite que le papier pour qu'aucune page blanche ne suive. Le PNG porte une résolution de 300 dpi.
- Impression et partage de l'image sont lancés directement par le toucher sur le bouton (exigence des téléphones).
- Hébergement : GitHub Pages, dépôt public `halfcrisp-studio/lutin`, publié depuis la branche `main`.
