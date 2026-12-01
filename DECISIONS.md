# Décisions

Questions ouvertes : voir [A_TRANCHER.md](A_TRANCHER.md).

## Produit
- Générateur web de messages de lutins imprimables, gratuit, pour toute la francophonie ; anglais plus tard, quand la version française sera validée (textes déjà séparés dans `js/strings-fr.js`).
- Aucun prénom d'enfant demandé ni stocké ; tout se passe dans le navigateur ; zéro cookie et zéro mesure d'audience. Les noms des lutins favoris restent dans le stockage local du navigateur.
- V1 sans banque de messages : le parent écrit son texte. Un seul texte d'exemple au premier lancement. Signature automatique « Signé A », « Signé A et B », « Signé A, B et C ».
- Le moteur de modèles à variantes (signataires 1/N, destinataires 1/N) est prêt (`js/templates.js`) mais pas branché ; règle d'écriture prévue : éviter les accords selon le genre du lutin.
- Univers : Lutins de Noël d'abord ; les cinq autres existent déjà sous forme de configuration (palette, police, décor, cadre), avec des noms génériques, sans marque ni personnage protégé.
- Formats : ils s'adaptent à chaque fonction (règle du 26/11, élargie le 01/12 : tous les formats pour tous les documents, voir « Organisation de l'app »). Mots des lutins : A4, A5 et A6 (A6 ajouté le 01/12 à la demande du joueur, la règle « jamais plus petit que A5 » est levée). Invitations : carte A6 (4 par feuille), A5 ou A4. L'impression part toujours sur une feuille A4 découpée en cases, avec l'option « Remplir la feuille » et des traits de coupe.

## Organisation de l'app (01/12)
Demandée par le joueur : « tout n'est pas bien rangé, on n'est pas top en UI/UX » ; tous les thèmes disponibles pour tous les formats ; la boîte à outils et la boîte à idées bien claires. Provisoire, à valider sur téléphone (voir [A_TRANCHER.md](A_TRANCHER.md) point 9).
- **En haut, toujours visible** (la barre reste en place quand on descend) : *Un mot des lutins · Une invitation · Boîte à idées · Boîte à outils* : deux choses à fabriquer, deux boîtes. Sur téléphone, noms courts avec pictogramme (Un mot, Invitation, Idées, Outils). Le bouton « ? » ouvre « Où trouver quoi ? » : la carte de l'app, chaque ligne est un raccourci.
- **Boîte à idées** : Idée du soir (53 idées, filtres, « Une autre idée », « Marquer comme faite ») et SOS « j'ai oublié ». Du 1er au 24 décembre, un bandeau donne le jour (« Jour 12 sur 24 · 12 nuits avant Noël ») et propose la lettre d'arrivée (le 1er) ou de départ (le 24).
- **Boîte à outils** : Lettres des grands moments, Modèles (ordonnance, étiquette, carte de rétablissement, présentés en tuiles : le catalogue va grandir) et Rappels agenda. Dans Rappels, l'aperçu montre l'idée du soir, c'est elle que le rappel annonce.
- **Sous l'aperçu, les mêmes cinq onglets partout** : Contenu · Thème · Style · Décor · Format (barre collante, tout reste visible sur téléphone). Seul « Contenu » change selon ce qu'on fabrique. Deux pastilles sous l'aperçu montrent le thème et le format en cours ; un toucher ouvre l'onglet.
- **Thème** : une vignette par thème, dessinée avec la vraie police, les vraies couleurs, le cadre et les dessins (familles : Noël, Fêtes, Aventures, Héros et magie, Petites attentions). La grille de puces qui occupait le haut de la page disparaît. Deux boutons : « Rétablir les réglages du thème » et « Appliquer à tous mes documents ».
- **Chaque document garde son propre look** (thème, police, couleurs, cadre, décor, mise en page) : le mot (avec les idées, les lettres et les rappels), l'invitation, l'ordonnance, les étiquettes, la carte de rétablissement. En passer à un autre restitue le sien. La première fois, un document part de son look habituel : invitation = style de la fête, A6 ×4 ; ordonnance = Médecins et Infirmiers ; carte = Bon rétablissement, A5 ; étiquettes = le look en cours, 10 par feuille. Le texte, les lutins qui signent et la collection sont communs à tous.
- **Tous les thèmes et tous les formats partout** : plus aucun thème n'est imposé en changeant d'onglet. Un modèle peut *suggérer* son thème (« Le thème Médecins et Infirmiers va bien avec ce modèle » + « Appliquer »), jamais l'imposer. A4, A5, A6 et Étiquette sont proposés pour tous les documents (une étiquette peut devenir un panneau de porte en A4, un mot un petit billet, 10 par feuille). Vérifié par `dev/tests.html` : chaque thème tient sur chaque document dans son format habituel, et tout se dessine dans tous les formats et les deux sens.
- **Six thèmes ajoutés (provisoires, noms à valider)**, sans nouvelle icône : Père Noël, Neige et Givre, Pain d'épices (Noël) ; Licornes, Super-héros (Héros et magie) ; Bon rétablissement (nouvelle famille « Petites attentions » : le look de la carte devient un thème comme les autres, utilisable partout).
- Anciennes sauvegardes : l'idée du soir et le SOS (autrefois dans la boîte à outils) arrivent dans la boîte à idées ; le thème et le format en cours deviennent ceux du document ouvert.
- Interface : pictogrammes Lucide (ISC), onglets avec rôles et flèches du clavier, ponctuation française insécable (« ! » ne commence jamais une ligne), aperçu un peu plus petit sur téléphone pour que les onglets restent en vue.
- Remplace : le thème imposé en ouvrant « Modèles » (01/12), le passage automatique Noël ↔ fête en changeant de choix en haut (26/11), « en revenant d'une invitation en carte A6, le mot repart en A4 » (01/12, chaque document garde maintenant son format) et les listes de formats par type de document.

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
- Impression : feuille A4 portrait sans marge (pas d'URL ni de date imprimées), cadre à au moins 7 mm du bord. Le PNG porte une résolution de 300 dpi.
- Impression et partage de l'image sont lancés directement par le toucher sur le bouton (exigence des téléphones).
- Hébergement : GitHub Pages, dépôt public `halfcrisp-studio/lutin`, publié depuis la branche `main`.
