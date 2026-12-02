# Parcours automatisés

Ces scripts pilotent le site dans un navigateur sans écran (Playwright, Chromium) : ils touchent partout comme un parent le ferait et vérifient ce qui doit se passer. Ils ne font pas partie du site (rien ne les charge) et demandent Node, que le PC du joueur n'a pas : ils servent aux séances de travail sur une machine qui a Node, avant chaque commit.

```
python -m http.server 8793 --bind 127.0.0.1      # à la racine du dépôt, dans un terminal
node dev/e2e/runtests.js                          # dev/tests.html en français puis en anglais
node dev/e2e/flows.js captures                    # puis flows2 … flows7, exports ; « captures » = dossier des images
LUTIN_LOCALE=en-US node dev/e2e/overflow.js       # langue du navigateur de test (fr-FR par défaut)
```

Chaque script affiche `ok` ou `FAIL` par vérification et se termine par `ALL … OK`. Les libellés cliqués sont les libellés français : lancer avec la langue par défaut (`fr-FR`), sauf `flows6.js` et `flows7.js` (anglais et français, ils règlent eux-mêmes les langues) et `overflow.js` (aucun libellé).

| Script | Ce qu'il vérifie |
|---|---|
| `runtests.js` | `dev/tests.html` dans les deux langues : logique, textes, thèmes × documents × formats |
| `flows.js` | Navigation, un look par document, thèmes et formats partout, mémoire, anciennes sauvegardes |
| `flows2.js` | Catalogue de modèles, ensembles (cartes, pagination, plusieurs feuilles), photo |
| `flows3.js` | Boîte à idées : plan, courses, favoris, mes idées, recherche, lots |
| `flows4.js` | Aperçu plein écran, partage par lien (envoi, réception, liens piégés), historique |
| `flows5.js` | Installation et hors-ligne (service worker, copie, démarrage sans réseau) |
| `flows6.js` | Anglais et US Letter : langue, bouton FR/EN, formats jumeaux, vrai PDF d'impression (taille du papier, une page), lien entre langues, pages de texte |
| `flows7.js` | Mot codé, coloriage, banderole de lettres, album des nuits (photos gardées, affiche, cartes souvenirs, jamais dans un lien), cadre sucre d'orge, et leurs mots anglais |
| `exports.js` | Imprimer et enregistrer l'image depuis chaque écran |
| `overflow.js` | Aucun débordement horizontal de 320 à 1280 px, y compris sur les modèles récents et l'album |

L’adresse du site est `http://127.0.0.1:8793/`, ou celle de la variable `LUTIN_ORIGIN`. `playwright` doit être installé (`npm install playwright`, ou déjà là dans la session).
