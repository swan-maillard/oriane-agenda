# Accessibilité

Le niveau visé est celui que le RGAA 4.1 exige en France (WCAG 2.1 AA). Les critères et leur
glossaire sont copiés dans [`docs/references/rgaa-4.1/`](../references/rgaa-4.1/) ; les règles
d'Apple, de Material 3 et du DSFR qui les complètent, dans [`docs/references/`](../references/).
Une règle plus stricte qu'AA (cibles de 44 px, AAA) ne s'applique jamais au détriment du rendu.

## Contrôles automatiques

- `eslint-plugin-vuejs-accessibility` dans le lint, règles recommandées.
- axe dans le parcours des pages (Playwright) : chaque route échoue sur une violation sérieuse ou
  critique.

## Règles

- **Éléments sémantiques** (`button`, `a`, `input`, `label`, `nav`, `main`, `dialog`) plutôt que
  `div role="…"`. Un seul `h1` par écran ; chaque route a un titre d'onglet ; un lien « Aller au
  contenu » ; après une navigation, le focus va au titre de l'écran.
- **Clavier partout** : ordre du DOM = ordre visuel ; focus visible (anneau de 2 px en `outline`,
  contraste 3:1 contre le fond) ; jamais `outline: none` sans remplaçant. Un panneau replié est en
  `visibility: hidden` pour que ses contrôles sortent de l'ordre de tabulation.
- **Glisser-déposer** (WCAG 2.5.1, RGAA 13.10) : chaque déplacement a un équivalent à un seul
  point, par le bouton de report ou le menu de la case (« Déplacer vers… ») ; au clavier, une case
  se déplace aussi par raccourci, annoncé à l'écran.
- **Fenêtres** : `role="dialog"`, `aria-modal`, titre relié, focus piégé puis rendu à
  l'élément qui l'a ouverte, Échap ferme, défilement du fond verrouillé.
- **Blocs repliables** : le déclencheur porte `aria-expanded` et `aria-controls`.
- **Messages** : le bandeau « Annuler » est une région `role="status"` (polie), une erreur
  bloquante `role="alert"`. Le bandeau reste au moins 8 s et ne se ferme pas tant qu'il a le
  focus ou le survol (RGAA 13.1).
- **Couleur jamais seule** : priorité, statut, retard et échéance portent une icône ou un texte
  (nom accessible) en plus de la couleur, dans les trois modes de coloration.
- **Contraste** : texte ≥ 4,5:1, grand texte et contrôles ≥ 3:1, mesurés sur les fonds pastel
  réels. Le texte principal `#51464A` sur crème fait 9:1 ; un texte secondaire ne descend pas sous
  4,5:1.
- **Cibles** : 24 × 24 px au moins ; une petite icône a une zone de clic élargie invisible.
- **Formulaires** (DSFR, RGAA 11) : un `label` visible par champ, l'obligatoire signalé dans le
  libellé, l'erreur reliée au champ par `aria-describedby`, le bouton d'envoi toujours actif.
- **Zoom et espacement** : utilisable à 200 % et à 320 px de large ; l'espacement de texte de
  WCAG 1.4.12 ne casse rien.
- **Mouvement réduit** : `prefers-reduced-motion` coupe les transitions.
- **Contraste élevé de Windows** (`forced-colors`) : un état montré par un fond prend une couleur
  système.

## À vérifier à la main

NVDA sur Windows (le poste de l'utilisatrice) : annonce des cases, du glisser-déposer au clavier
et du bandeau « Annuler ».
