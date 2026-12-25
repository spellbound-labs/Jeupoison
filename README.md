# Shampouik, l'usine à glu

Grand jeu d'aventure 3D pour enfants, dans le navigateur, à trois en même temps sur trois téléphones. Un professeur fou remplit les shampoings de glu rose : il faut traverser six zones d'usine et faire exploser la grande citerne.

## Jouer à trois

1. Ouvrir la page du jeu sur chaque téléphone.
2. Mettre le même code de partie partout, ou toucher « Envoyer » pour partager le lien.
3. Toucher « Jouer ! » et choisir chacun son héros.

On peut rejoindre une partie en cours ou jouer seul. La progression est gardée sur chaque téléphone.

## Lancer en local

Aucune compilation. Il faut seulement un serveur de fichiers :

```
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## Mettre en ligne avec GitHub Pages

Settings > Pages > Deploy from a branch > `main` et `/ (root)` > Save.

## Organisation

| Fichier | Rôle |
|---|---|
| `index.html` | Page, styles et interface |
| `js/game.js` | Accueil, zones, messages, boucle du jeu |
| `js/net.js` | État partagé entre les joueurs |
| `js/direct.js` | Liaison directe entre téléphones (WebRTC) |
| `js/zones.js`, `js/map.js`, `js/decor.js` | Plans, terrain et décors |
| `js/play.js`, `js/puzzles.js`, `js/mini.js` | Vannes, machines, énigmes, épreuves |
| `js/fight.js`, `js/boss.js` | Monstres, armes, boss |
| `js/texts.js`, `js/questions.js` | Textes et questions |
| `voix/` | Voix françaises |

## Réseau

Les téléphones se trouvent grâce au relais public gratuit de PeerJS, puis communiquent directement entre eux. Toute personne qui connaît le code de partie peut la rejoindre. Pour utiliser un autre relais, définir `window.RELAIS` avec les options de PeerJS avant `js/game.js`.

## Crédits

- [three.js](https://threejs.org) (MIT) et [PeerJS](https://peerjs.com) (MIT, `lib/peerjs-LICENSE.txt`).
- Voix de synthèse créées avec les voix françaises de [Piper](https://github.com/rhasspy/piper) (SIWIS, CC BY 4.0 ; UPMC, CC BY-SA 4.0 ; Tom, AGPLv3 ; Miro, voir sa fiche) et [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), puis transformées. Vérifier ces licences avant tout usage commercial.
