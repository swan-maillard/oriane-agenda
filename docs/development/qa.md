
# La recette d'une interface

Comment un agent trouve tous les défauts visibles d'une fonctionnalité qui touche l'interface,
pas seulement ceux qu'une capture rend évidents. Une capture regardée d'un coup d'œil laisse
passer la plupart des petits défauts (un texte coupé, deux éléments qui se chevauchent) : la
recette **mesure d'abord, regarde ensuite, et regarde zoomé**, case par case, contre une liste
écrite. Une case n'est faite qu'une fois vue.

Elle se lance avant de replier une branche qui touche l'interface, et à tout moment ;
sa sonde est `scripts/ui/layout-probe.js`.

## 1. La matrice, avant de rien lancer

- **Pages** : chaque route que le changement touche, et ses pages sœurs pour comparer.
- **États** de chaque page : par défaut, chargement, vide, erreur, trop long (un nom, un titre,
  un message), nombreux (30 éléments), chaque fenêtre et panneau ouverts, le focus à chaque étape
  du parcours, les contrôles désactivés et occupés. Un état que l'API ne donne pas facilement est
  simulé dans le client.
- **Tailles** : 320 × 640, 390 × 844, 820 × 1180, 1440 × 900, et 844 × 390 (un téléphone
  couché) ; plus un balayage des largeurs de 320 à 1440 par pas de 8 px pour les états
  principaux : certaines cassures n'existent qu'entre deux largeurs testées.
- La matrice est un tableau dans le plan (`docs/plans/<topic>/`) : une ligne par état, une
  colonne par taille, cochée quand la case est vue.

## 2. Mesurer chaque case

Une sonde dans la page relève ce que le DOM sait : défilement horizontal, texte `undefined` ou
`NaN`, image cassée, contenu hors de l'écran ou de sa boîte, texte coupé, libellé court sur deux
lignes, icône séparée de son libellé, élément seul en fin de rangée, éléments qui se chevauchent
ou se couvrent, barres fixes et leur écart au bord, défilements imbriqués, contrôle inatteignable,
pas de marge latérale sur téléphone, image déformée, texte sous 12 px, lignes trop longues, cibles
trop petites, focus caché. Chaque piste est regardée à l'écran, puis corrigée ou écartée avec sa
raison ; une piste écartée deux fois pour la même raison devient une exclusion de la sonde.

## 3. Regarder, zoomé

1. Faire défiler la page écran par écran et capturer chacun.
2. Sur chaque capture, zoomer sur chaque région : l'en-tête, chaque barre, chaque groupe de
   contrôles, chaque carte, la fin du contenu. Un écran de téléphone se lit toujours zoomé.
3. Lire chaque région contre la liste (§5) et écrire, par région, ce qui ne va pas ou « rien » :
   une région sans verdict n'a pas été vue.
4. Comparer aux pages sœurs à la même taille : largeurs, titres, espacements, boutons.

## 4. Interagir

- Au clavier seul, tout le parcours : après chaque action, où est le focus.
- Chaque transition vue une fois (envoyer, attendre, recevoir, erreur, réessayer, partir,
  revenir), avec le focus, la position de défilement et ce qui est annoncé.
- Un contenu court et un long sous chaque barre fixe : elle touche son bord, le dernier élément la
  dégage.
- Rien de routinier n'interrompt : ni toast ni fenêtre sur une action de tous les jours.
- Une course ne se voit qu'en répétant : un contrôle de focus se lance cinq fois, et la fermeture
  d'une couche se vérifie par un vrai clic (un `click()` de script n'a pas de geste utilisateur).

## 5. La liste

- La page défile de côté ; du contenu dépasse l'écran ou sa carte ; un long mot ou une adresse
  déborde.
- Un texte coupé perd un libellé, un nom ou un titre ; un bouton, un onglet ou un badge passe sur
  deux lignes ; une icône se sépare de son libellé ; une rangée laisse un élément seul.
- Des éléments se chevauchent ; une barre, un dock ou un toast couvre le contenu, le dernier
  élément ou le focus ; du contenu est hors d'atteinte ; deux défilements sur le même axe.
- Une hauteur fausse : un bloc trop court pour servir, un grand vide, un pied de page au milieu.
- Bords et lignes de base mal alignés ; espacements inégaux ou hors de l'échelle des tokens.
- Une action hors de portée du pouce ; une fenêtre décentrée, coupée ou hors de l'écran.
- Une image déformée, coupée, floue ou absente ; un texte sous 12 px, des lignes de plus de 80
  caractères environ sur ordinateur.
- Un libellé ou un ordre qui change avec la largeur.
- Des cibles sous 24 px, ou trop proches ; un focus invisible, caché ou perdu après une action.
- Un état manquant ou faux : survol, pressé, désactivé, occupé, vide, erreur, trop long, nombreux.
- Contraste du texte et des contrôles ; un sens porté par la couleur seule ; plus d'un `h1`.
- Une valeur brute affichée (`undefined`, une accolade, une date non formatée) ; l'espacement de
  texte de WCAG 1.4.12 casse la mise en page.
- Un texte hors du ton et du glossaire, ou un libellé qui ne nomme pas son action : il va à
  l'utilisateur (`docs/technical/writing.md`), jamais tranché seul.
- Dans le code : une hauteur pleine en `100vh`, une barre fixe sans `env(safe-area-inset-*)`, une
  fenêtre sans `overscroll-behavior`.

## 6. Noter, corriger, revoir

- Chaque constat : page, état, taille, la ligne de la liste, attendu et obtenu, la valeur mesurée
  ou la capture zoomée, une gravité (de 4, bloque ou perd du travail, à 0, pas un problème) et
  son état.
- Seul l'agent tranche les bogues, la mise en page, l'accessibilité et la cohérence avec le
  système de design ; un texte affiché, un changement de structure ou une règle produit va à
  l'utilisateur, avec une proposition.
- Un correctif est revu dans sa case et dans les cases voisines : le même état aux autres tailles,
  et le balayage de cet état. Des correctifs dans des fichiers disjoints peuvent aller à des
  agents ; le navigateur n'a qu'un conducteur.

## 7. Ce que la recette ne voit pas

Chrome sur ordinateur n'a ni clavier virtuel, ni barre d'outils mobile, ni zones sûres, ni vrai
toucher, ni lecteur d'écran. Ces cas restent à l'humain : un vrai iPhone et un vrai Android,
VoiceOver ou NVDA, notés dans le plan comme vérifications à la main.

