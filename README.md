# Lutin

Générateur de petits mots de lutins (et d'autres personnages) à imprimer : le parent écrit le message ou pioche une idée, choisit les lutins qui signent, le thème et le format, puis imprime sur papier blanc (A4, A5, A6, étiquettes) ou enregistre une image. Il fait aussi des invitations, des modèles à remplir (ordonnance, étiquettes, carte) et des rappels d'agenda.

- Tout se passe dans le navigateur : aucun serveur, aucun compte, aucun cookie, aucun prénom d'enfant demandé.
- Site statique sans étape de build (HTML, CSS, JavaScript natif en modules). GitHub Pages le sert tel quel.

## S'y retrouver

- **En haut, toujours visible** : ce qu'on fabrique. *Un mot des lutins* · *Une invitation* · *Boîte à idées* (idée du soir, SOS « j'ai oublié ») · *Boîte à outils* (lettres, modèles, rappels). Le bouton « ? » ouvre « Où trouver quoi ? ».
- **Sous l'aperçu**, les mêmes cinq onglets pour tout : *Contenu* · *Thème* · *Style* · *Décor* · *Format*. Deux pastilles montrent le thème et le format en cours.
- **Chaque document garde son propre look** (thème, police, couleurs, cadre, format) ; tous les thèmes et tous les formats marchent partout.

## Lancer en local

```
python -m http.server 8793 --bind 127.0.0.1
```

Puis ouvrir http://127.0.0.1:8793/. Les modules JavaScript ne se chargent pas en ouvrant `index.html` directement depuis le disque.

## Organisation

| Dossier / fichier | Rôle |
|---|---|
| `js/layout.js` | Mise en page du texte : retours à la ligne entre les mots seulement, taille automatique |
| `js/render.js` | Construction de la scène (texte, couleurs, cadre, décor) et dessin à n'importe quelle échelle |
| `js/sheet.js` | Sorties pleine résolution : feuille A4 à imprimer, image PNG à 300 dpi |
| `js/decor.js`, `js/decor-icons.js` | Cadres et dessins au trait (icônes Lucide converties) |
| `js/fonts.js` | Polices intégrées et polices importées (gardées dans le navigateur) |
| `js/palettes.js`, `js/universes.js` | Jeux de couleurs et thèmes (simple configuration) |
| `js/formats.js` | Formats de feuille (A4, A5, A6, étiquette), valables pour tous les documents |
| `js/looks.js` | Un look par document : thème + style + format, retenus séparément |
| `js/state.js` | État de l'app (gardé dans le navigateur), changement de document, anciennes sauvegardes |
| `js/nav.js` | Barre du haut, pastilles thème et format, carte « Où trouver quoi ? » |
| `js/ui.js` | Les cinq onglets : contenu du mot et de l'invitation, style, décor, format |
| `js/theme-ui.js` | Onglet Thème : une vignette dessinée avec le vrai rendu de chaque thème |
| `js/ideas-ui.js`, `js/tools-ui.js`, `js/box-ui.js` | Boîte à idées, boîte à outils et leurs pièces communes |
| `js/toolbox-fr.js`, `js/toolbox.js` | Contenu des boîtes : idées, excuses, lettres, exemples (textes à variantes), rappels agenda, saison |
| `js/forms.js` | Modèles à champs : ordonnance, étiquette, carte de rétablissement |
| `js/invitation.js` | Invitation d'anniversaire : champs → blocs de texte (rien n'est mémorisé) |
| `js/dom.js`, `js/ui-icons.js` | Petites briques d'interface (onglets, blocs, pictogrammes Lucide) |
| `js/templates.js` | Textes à variantes (un ou plusieurs lutins, un ou plusieurs enfants) |
| `js/strings-fr.js` | Textes de l'interface (l'anglais viendra dans un fichier jumeau) |
| `js/theme.js` | Mode jour (« Papier crème ») / nuit (« Nuit de Noël ») : suit l'appareil, bouton pour forcer |
| `fonts/` | Polices woff2 (sous-ensemble latin) et leurs licences |
| `tools/` | Scripts de récupération des polices et des icônes |
| `dev/tests.html` | Vérifications de la logique et de tous les thèmes sur tous les documents (ouvrir dans un navigateur : « ALL OK ») |
| `dev/matrix.html` | Planche : chaque thème sur chaque document, pour tout relire d'un coup |
| `dev/gallery.html` | Planche de rendus pour comparer les combinaisons |

Le rendu repose sur un seul calcul de mise en page à 300 dpi : l'aperçu, l'impression et l'image sont la même scène dessinée à des échelles différentes, donc les retours à la ligne sont identiques partout.
