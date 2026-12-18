# Lutin

Générateur de petits mots de lutins à imprimer (le site ne parle que des lutins depuis le 02/12) : le parent écrit le message ou pioche une idée, choisit les lutins qui signent, le thème et le format, puis imprime sur papier blanc (A4, A5, A6, étiquettes) ou enregistre une image. Il fait aussi des invitations, 40 modèles à remplir (lettre de l'enfant au lutin, mini-lettre du lutin avec son enveloppe, bandeau de sécurité, liste à remplir, tableau des scores, carte de restaurant, billet d'arrivée, certificat d'adoption, avis de recherche, panneaux, bons, diplôme, ordonnance, lettre et réponse du Père Noël, menu, marque-places, chasse au trésor, mot codé, coloriage, banderole de lettres, étiquettes, dalles de lave à découper, taches et crottes à coller au mur, carte…), un plan des soirs (de l'arrivée du lutin au 24 décembre) avec sa liste de courses, un album photo des nuits (affiche et cartes souvenirs) et des rappels d'agenda. Il existe aussi en anglais (feuille US Letter).

- Tout se passe dans le navigateur : aucun serveur, aucun compte, aucun cookie, aucun prénom d'enfant demandé.
- Site statique sans étape de build (HTML, CSS, JavaScript natif en modules). GitHub Pages le sert tel quel.
- Installable sur l'écran d'accueil du téléphone et utilisable sans réseau (service worker).

## S'y retrouver

- **En haut, toujours visible**, deux entrées : *Créer* (on choisit d'abord le document dans « Changer de document » : le mot des lutins, l'invitation, l'ordonnance, le ticket, les jeux… ; le mot peut partir d'un texte tout prêt, les lettres des grands moments) et *Idées* (idée du soir, SOS « j'ai oublié », plan des 24 soirs et courses, album photo, mes idées, rappels agenda).
- **Sous l'aperçu**, les mêmes cinq onglets pour tout : *Contenu* · *Thème* · *Style* · *Décor* · *Format*. Des pastilles montrent le thème et le format en cours, avec *Agrandir*, *Partager* et *Historique*.
- **Chaque document garde son propre look** (thème, police, couleurs, cadre, format) ; les 60 thèmes (dont médecins, police, pirates, fast-food, la grande course, cuisine, cache-cache, invasion de canards, espions, ballons, bébés lutins, le sol c’est de la lave, alerte toxique, caca et prout, cinéma, camping, spa, coiffure, bataille de boules de neige, aviateurs et parachutistes, manèges et fête foraine, cow-boys du Far West, urgence catastrophe, chambre forte et ses lasers, les bogies, le grand ménage, le bureau du Père Noël, valises et voyages, cadeaux) et tous les formats marchent partout.
- **Les kits clé en main** : chaque thème a une idée de mise en scène avec ses papiers prêts à imprimer (affiche, cartons, tickets, bandeau, diplôme…), chacun s’ouvre déjà rempli et propose le thème de l’idée en un toucher (61 idées avec au moins trois papiers).
- **Les ensembles** (10 bons du lutin, marque-places, indices d'une chasse au trésor, les 7 prochains soirs, les 4 lettres du mois) se parcourent carte par carte sous l'aperçu et s'impriment en une fois, plusieurs cartes par feuille.

## Lancer en local

```
python -m http.server 8793 --bind 127.0.0.1
```

Puis ouvrir http://127.0.0.1:8793/ (ajouter `?lang=en` pour voir la version anglaise). Les modules JavaScript ne se chargent pas en ouvrant `index.html` directement depuis le disque.

**Avant chaque commit qui touche un fichier de l'appli** : `python tools/build_sw.py` met à jour la liste des fichiers et la version de `sw.js` (la copie hors-ligne). `dev/tests.html` vérifie qu'aucun fichier n'y manque.

## Organisation

| Dossier / fichier | Rôle |
|---|---|
| `js/layout.js` | Mise en page du texte : retours à la ligne entre les mots seulement, taille automatique, lignes pour écrire, place pour une photo |
| `js/render.js` | Construction de la scène (texte, couleurs, cadre, décor, photo) et dessin à n'importe quelle échelle |
| `js/sheet.js`, `js/output.js` | Sorties pleine résolution : feuilles à imprimer (A4, ou US Letter en anglais), plusieurs feuilles, image PNG à 300 dpi |
| `js/document.js` | Du réglage au document : un ou plusieurs états à dessiner (ensembles, lots) |
| `js/decor.js`, `js/decor-icons.js` | Cadres et dessins au trait (icônes Lucide, IconOven… converties) |
| `js/fonts.js` | Polices intégrées et polices importées (gardées dans le navigateur) |
| `js/palettes.js`, `js/universes.js` | Jeux de couleurs et thèmes (simple configuration) |
| `js/formats.js` | Formats de feuille (A4, A5, A6, étiquette et leurs jumeaux US), valables pour tous les documents |
| `js/looks.js` | Un look par document : thème + style + format, retenus séparément |
| `js/state.js` | État de l'app (gardé dans le navigateur), changement de document, anciennes sauvegardes |
| `js/nav.js`, `js/nav-icons.js` | Barre du haut, pastilles, carte « Où trouver quoi ? », pagination des ensembles |
| `js/ui.js` | Les cinq onglets : contenu du mot et de l'invitation, style, décor, format |
| `js/theme-ui.js` | Onglet Thème : une vignette dessinée avec le vrai rendu de chaque thème |
| `js/ideas-ui.js`, `js/plan-ui.js`, `js/mine-ui.js`, `js/idea-parts.js` | Boîte à idées : idée du soir, SOS, plan des 24 soirs et courses, mes idées, recherche, favoris |
| `js/tools-ui.js`, `js/box-ui.js` | Boîte à outils (lettres, catalogue de modèles, rappels) et pièces communes |
| `js/toolbox.js`, `js/plan.js` | Logique des boîtes : recherche, filtres, rappels agenda ; plan, remplissage intelligent, liste de courses |
| `js/season.js`, `js/season-archive.js` | La saison : date d'arrivée du lutin, soirs rangés par leur jour, année du décembre ; nouvelle saison (l'ancienne est rangée sur l'appareil) et saisons passées à rouvrir |
| `js/toolbox-fr.js`, `js/toolbox-en.js`, `js/content.js` | Contenu des boîtes dans chaque langue (idées, excuses, lettres, exemples des modèles) ; `content.js` choisit selon la langue |
| `js/forms.js` | Les 51 modèles à champs (champs, choix, lignes pour écrire, photo, dessin à colorier, grille de photos, jeux, ensembles, groupes) |
| `js/puzzles.js`, `js/glyphs.js` | Jeux faits par l'appli (mots mêlés, labyrinthe) et lettres du code des pirates |
| `js/cipher.js` | Les codes du mot codé : alphabet décalé ou à l'envers (avec leur clé), mots à l'envers, lettres mélangées |
| `js/invitation.js` | Invitation des lutins (petit-déjeuner du Pôle Nord, cinéma…) : champs → blocs de texte (rien n'est mémorisé) |
| `js/photos.js`, `js/photo-ui.js` | Photo du lutin : gardée dans la base locale du navigateur, jamais envoyée |
| `js/album.js`, `js/album-ui.js` | Album des nuits : une photo par matin (base locale du navigateur, jamais envoyée), onglet Album de la boîte à idées |
| `js/share.js`, `js/dialogs.js` | Partage par lien (tout dans l'adresse, après le `#`), historique facultatif, aperçu plein écran |
| `js/pwa.js`, `sw.js`, `manifest*.webmanifest`, `icons/` | Installation, copie hors-ligne, icônes |
| `js/i18n.js`, `js/strings-fr.js`, `js/strings-en.js` | Langue (adresse `?lang=`, choix gardé, langue du navigateur) et textes de l'interface |
| `js/dom.js`, `js/ui-icons.js` | Petites briques d'interface (onglets, blocs, pictogrammes Lucide) |
| `js/templates.js` | Textes à variantes (un ou plusieurs lutins, un ou plusieurs enfants) |
| `js/theme.js` | Mode jour (« Papier crème ») / nuit (« Nuit de Noël ») : suit l'appareil, bouton pour forcer |
| `js/page-lang.js`, `css/page.css`, `confidentialite.html`, `credits.html`, `mentions-legales.html` | Pages de texte, en français et en anglais (la mention légale reste en français) |
| `fonts/` | Polices woff2 (sous-ensemble latin) et leurs licences |
| `tools/` | Scripts de récupération des polices et des icônes, génération de la copie hors-ligne (`build_sw.py`), icône de l'appli |
| `dev/tests.html` | Vérifications de la logique, des textes (français et anglais ont les mêmes clés) et de tous les thèmes sur tous les documents (ouvrir dans un navigateur : « ALL OK » ; ajouter `?lang=en` pour la version anglaise) |
| `dev/e2e/` | Parcours automatisés (Playwright, pour les séances de travail sur une machine qui a Node) : navigation, impression sur un vrai PDF, anglais, hors-ligne, débordements ; voir son README |
| `dev/matrix.html` | Planche : chaque thème sur chaque document, pour tout relire d'un coup |
| `dev/gallery.html` | Planche de rendus pour comparer les combinaisons |

Le rendu repose sur un seul calcul de mise en page à 300 dpi : l'aperçu, l'impression et l'image sont la même scène dessinée à des échelles différentes, donc les retours à la ligne sont identiques partout.
