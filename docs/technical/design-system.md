# Système de design

Le seul document qui parle d'apparence. Tokens dans `app/src/styles/tokens/`, composants dans
`app/src/components/ui/` (briques) et `app/src/components/shell/` (cadre de l'application). Le
catalogue vivant est la page `/design-system` (développement seulement) : chaque composant dans
ses états, la palette avec ses contrastes mesurés, une semaine de cases dans les trois modes.

## Principes

- **Papeterie pastel** : fond crème, menu crème rosée, rose tendre pour l'action principale,
  pastels mats pour les cases. Jamais de blanc pur, de vert foncé, de kaki ni de grand aplat
  sombre.
- **Disponible sans être affiché** : une case montre titre, coche, repères utiles ; le reste est
  dans la fiche, un menu `…` ou une section repliée.
- **Léger** : bordures d'un pixel dans la teinte du fond (`--line-*`), ombres presque invisibles,
  coins généreux. Pas de contour noir, pas de tableau rigide.
- **Jamais la couleur seule** : chaque état porte une icône et un texte (visible ou nom
  accessible).
- **Lisible toute la journée** : corps de 15 px, rien sous 12 px, chiffres tabulaires.

## Tokens

Aucune couleur brute hors de `styles/tokens/` (le contrôle des conventions l'interdit). Les
composants n'utilisent que les propriétés ci-dessous.

### Couleurs (contraste mesuré, WCAG 2.1)

| Token | Valeur | Rôle | Mesure |
|---|---|---|---|
| `--color-background` | #FFFDF5 | fond général | texte 8,87:1 |
| `--color-sidebar` | #FBF3EE | menu, fenêtres | texte 8,24:1 |
| `--color-primary` | #F6CFE0 | boutons principaux, page courante | texte 6,42:1 |
| `--color-primary-hover` / `-pressed` | #F2C0D6 / #ECB2CB | survol, appui | texte 5,72 / 5,07:1 |
| `--color-text` | #51464A | texte | ≥ 6,42:1 sur tout fond |
| `--color-text-muted` | #66585E | texte secondaire | ≥ 4,78:1 sur chaque pastel, 6,60:1 sur crème |
| `--color-border-control` | #9C8590 | bord des champs, cases à cocher | 3,34:1 crème, 3,10:1 menu |
| `--color-focus` | #A8467A | anneau de focus (2 px, `outline`) | ≥ 3,90:1 sur tout fond |
| `--color-hairline` | #EFE3DC | séparateurs décoratifs | — |
| `--color-surface-raised` | #FFFEFA | champs, menus, bandeau | — |
| `--color-danger-line` | #EBA7AE | contour rouge pastel (date limite dépassée) | décoratif, l'icône porte le sens |
| `--color-danger-ink` | #B4505A | icône d'alerte, bord d'erreur | 4,87:1 crème, ≥ 3,52:1 pastels |
| `--color-danger-soft` | #FBE4E6 | fond « Enregistrement impossible », bouton de suppression | texte 7,46:1 |
| `--color-hover` / `-pressed` | texte à 6 % / 10 % | voile de survol et d'appui | — |

Pastels de la palette (§11.2) en `--pastel-<clé>`, avec deux dérivés de même teinte :
`--ink-<clé>` (icônes, coche, pastille : ≥ 3:1 sur son pastel et sur crème) et `--line-<clé>`
(bord de case, ~1,25:1, décoratif). Le rose tendre a aussi `--ink-primary` (#B24D78), couleur
des liens : 4,79:1 sur crème, 4,55:1 sur le menu latéral.

| Clé | Pastel | Encre | Encre / pastel | Texte secondaire / pastel |
|---|---|---|---|---|
| `rose-petale` | #FCE3EB | #BF6381 | 3,26 | 5,55 |
| `rose-bonbon` | #F9D5E4 | #BB5881 | 3,25 | 5,02 |
| `lilas` | #EEE3FC | #946EC4 | 3,22 | 5,45 |
| `bleu-ciel` | #DDEFFC | #4C89B6 | 3,21 | 5,71 |
| `bleu-glacier` | #E1F5F8 | #40919E | 3,23 | 5,96 |
| `vert-menthe` | #DFF5E5 | #3D9656 | 3,22 | 5,87 |
| `vert-pomme` | #ECF5D6 | #5A9440 | 3,24 | 5,96 |
| `jaune-vanille` | #FFF3C9 | #A8741C | 3,65 | 6,06 |
| `orange-abricot` | #FFE5D0 | #B66F3A | 3,26 | 5,56 |

Le texte principal fait au moins 7,32:1 sur chaque pastel. Les encres jaune et vert pomme tirent
vers l'ambre et le vert frais pour ne jamais paraître kaki.

### Autres tokens

- Espacement `--space-1` à `--space-12` (pas de 4 px).
- Rayons `--radius-sm` 8, `-md` 12, `-lg` 16 (cases), `-xl` 24 (fenêtres), `-pill`.
- Ombres `--shadow-card`, `--shadow-raised`, `--shadow-overlay`, toutes à 8 % d'opacité.
- Texte `--font-size-xs` 12 · `sm` 13 · `md` 15 (corps) · `lg` 17 · `xl` 22 (titre de page) ;
  graisses `--font-weight-regular` 450, `-medium` 600, `-bold` 700.
- Couches `--z-sticky` < `--z-sidebar` < `--z-popover` < `--z-dialog` < `--z-toast`. Infobulles,
  menus et calendriers passent au-dessus de tout par la couche supérieure du navigateur
  (`popover="manual"`), sans `z-index` à régler.
- Mouvement `--duration-fast` 120 ms, `--duration-base` 200 ms ; `prefers-reduced-motion` les met
  à 0.
- Gabarits `--control-height` 40 px, `--control-height-sm` 32 px, `--target-min` 24 px,
  `--checkbox-size` 22 px, `--sidebar-width`, `--topbar-height`, `--page-max-width` 1200 px
  (largeur utile des pages de liste).
- Points de rupture (variables Sass, `@use '@/styles/tokens/breakpoints' as bp`) :
  `bp.$phone-narrow` 360 px (contrôles segmentés resserrés), `bp.$sheet` 600 px (fenêtre →
  feuille du bas, bouton « Nouvelle tâche » flottant), `bp.$sidebar-drawer` 900 px (menu →
  tiroir ; repris en JS dans `AppShell`).

### Police

Nunito (variable, `@fontsource-variable/nunito`, licence OFL), incluse dans l'application :
aucune requête externe. Humaniste arrondie, douce sans être enfantine, grande hauteur d'x lisible
à 13–15 px, accents français complets, chiffres tabulaires (`tabular-nums` sur `body`).

### Densité

`density-compact` sur `<html>` (ou un conteneur) change les tokens `--density-*` ;
`useAppearance()` (dans `App.vue`) la pose depuis le réglage `density`. Aucun composant ne lit la
classe : il consomme les tokens.

| Token | Normale | Compacte | Rôle |
|---|---|---|---|
| `--density-card-padding-y` / `-x` | `space-2` / `space-3` | `space-1` / `space-2` | marge intérieure de `TaskCard` |
| `--density-card-gap` | `space-2` | 6 px | coche ↔ corps |
| `--density-card-radius` | `radius-lg` | `radius-sm` | arrondi de la case |
| `--density-card-font-size` | `font-size-md` | `font-size-sm` | titre |
| `--density-card-title-lines` | `none` | 2 | lignes du titre avant « … » (jamais coupé en normale) |
| `--density-card-flow` | `column` | `row` | méta sous le titre, ou à sa droite |
| `--density-card-meta-wrap` | `wrap` | `nowrap` | la méta passe à la ligne ou non |
| `--density-card-meta-height` | 0 | `target-min` | hauteur de la méta, centrée sur la première ligne du titre à sa droite |
| `--density-stack-gap` | `space-2` | 6 px | écart entre cases d'une pile ou d'une ligne |
| `--density-badge-pad` | `space-2` | `space-1` | `DueBadge` |
| `--density-row-pad` | `space-2` | `space-1` | en-têtes de jour du planning |

Deux utilitaires globaux : `.compact-hidden` (visible en normale, lu seulement en compacte : la
pastille de catégorie, le libellé « Suivi », le texte long de `DueBadge`) et `.compact-only` (la
forme courte, « 14 déc. », visible en compacte seulement ; une case de moins de 13rem
n'en garde que l'icône).

## Modes de coloration

`styles/palette.ts` : `colorKeyFor(mode, tâche)` donne la clé de palette (catégorie → couleur de la
catégorie, papier `neutre` (blanc cassé, filet fin) sans catégorie, hors palette ; priorité →
urgente rose bonbon, modérée jaune vanille, faible vert menthe ; statut → à faire bleu ciel, suivi
lilas, terminée vert menthe), et `paletteStyle(clé)` pose `--tone-bg`, `--tone-line`, `--tone-ink`
sur l'élément. `TaskCard` et `ChipTag` lisent ces trois propriétés. Dans le planning en mode
catégorie, la case cache sa pastille de catégorie (`showCategory: false`) : le nom reste dans le nom
accessible et l'infobulle du titre ; les listes la montrent toujours, sauf quand le groupe la
nomme.

## Composants

### Briques (`components/ui/`)

| Composant | Quand l'utiliser |
|---|---|
| `AppButton` | toute action avec un libellé : `primary` (une par écran), `secondary`, `ghost`, `danger` ; `loading` met `aria-busy`, jamais `disabled` ; `to` en fait un lien (`RouterLink`) à l'allure de bouton, pour une navigation |
| `IconButton` | action d'icône seule ; `label` obligatoire (nom accessible et infobulle) ; `tooltip` : `below`, `end` ou `none` |
| `TooltipLayer` | l'infobulle unique de l'application, montée dans `App.vue` : tout élément portant `data-tooltip="texte"` (et `data-tooltip-side="end"` au besoin) l'obtient |
| `TextField` | texte, e-mail, code PIN (bouton Afficher/Masquer la saisie, `inputmode`), `autocomplete` |
| `TextArea`, `SelectField` | texte long, liste courte |
| `CheckboxField` | case à cocher avec libellé (« Rester connectée ») |
| `DateField` | date `YYYY-MM-DD` ; le calendrier s'ouvre au premier clic ; `dayInfo(date)` marque fériés, congés ; `hideLabel` garde le libellé pour les lecteurs d'écran seulement ; `display` remplace le texte du bouton (la période du planning ; le libellé caché la reprend) ; `clearable: false` retire le « × » d'une date toujours remplie |
| `SegmentedControl` | choix exclusif court : statut, priorité, demi-journée ; jamais sur deux lignes : sous 360 px les options se resserrent, et au-delà de sa largeur la piste défile de côté sans barre visible |
| `ChipTag` | nom de catégorie avec sa couleur |
| `CategoryChips` (`components/task/`) | choix de la catégorie d'une tâche en pastilles colorées, « Aucune » d'abord ; `radiogroup` comme `SegmentedControl`, la coche dit le choix ; au-delà de 8 catégories, `SelectField` |
| `PriorityMark`, `StatusIcon` | icône et nom accessible ; `showLabel` pour l'afficher |
| `DueBadge` | `overdue`, `today`, `soon`, `late-planned`, avec icône et texte ; passe à la ligne dans une case étroite |
| `CheckboxRound` | coche de fin de tâche, zone de 38 px |
| `DisclosureSection` | bloc repliable, compteur facultatif |
| `PopoverMenu` | petit menu d'actions secondaires (`items`, émet `select`) ; une entrée `danger` passe en dernier, après un trait |
| `useFloating`, `placeFloating` | tout panneau flottant ancré à un bouton (classe `.ui-floating`, `popover="manual"`) : placé depuis le rectangle du bouton, retourné et décalé pour rester dans la fenêtre, fermé quand son bouton sort de l'écran |
| `DialogSheet` | fenêtre modale ; feuille du bas sous 600 px ; `side` : panneau à droite au-dessus (filtres) ; `side size="lg"` : panneau large de 36 rem (fiche de la tâche) ; `focusTitle` : s'ouvre sur le titre plutôt que sur le premier champ |
| `ConfirmDialog` | confirmation d'une action destructive : titre, texte en contenu, « Annuler » et bouton `danger` |
| `ToastRegion` + `useToasts().push()` | bandeau « Annuler » après une action réversible |
| `EmptyState`, `CounterBadge`, `SearchField`, `FilterButton`, `SkeletonBlock` | état vide, compteur, recherche, filtres (point si actifs), chargement |
| `TaskCard` | une tâche dans une liste ou une demi-journée ; voir ses options ci-dessous |
| `useProgressiveList(liste)` (`composables/`) | toute liste de cartes qui peut dépasser quelques dizaines : les 30 premières tout de suite, 60 de plus après chaque image jusqu'à la liste entière (ordre, clavier et lecteur d'écran identiques une fois finie) |
| `CategoryTiles` (`components/categories/`) | cases de catégorie (nom, tâches actives) en grille ; `v-model` : la clé choisie (`aria-pressed`, coche et contour) ; « Sans catégorie » sur fond crème ; `readonly` : cases à regarder, sans bouton ni choix (Paramètres) |
| `TaskGroupSection`, `PriorityGroupList` (`components/lists/`) | groupe titré de cartes avec compteur ; `empty` : phrase d'un groupe vide qui reste affiché ; `columns` : cartes côte à côte (30 rem au moins, même hauteur par rangée ; Suivis) ; les groupes de priorité passent en trois colonnes qui défilent chacune dès 1056 px de contenu (chaque carte garde ses actions rapides), poignées visibles au survol |
| `ColorSwatchPicker` (`components/categories/`) | choix d'une des neuf couleurs : boutons ronds en `radiogroup`, coche et nom de la couleur choisie |

`TaskCard` (et `ListTaskCard`, qui le remplit depuis une tâche) : la marque de priorité, à droite
du titre, n'existe que pour urgente et faible. `carriedFrom` (« mardi ») affiche « En retard ·
prévue mardi » (icône et texte, jamais la couleur seule) ; les listes le posent pour toute tâche
active dont la date prévue est passée, à la place de la date. Options d'une page qui dit déjà
l'information : `hidePriority` (groupe de priorité), `showCategory: false` (groupe ou tuile de
catégorie), `hideFollowChip` (page Suivis), `plainDone` (sans texte barré, page des terminées),
`completedLabel` (`ListTaskCard` : `showCompletedAt`, « Terminée à 9 h 30 »). Aucun bouton à
libellé sur la carte : les actions passent par le survol et le menu. `note` ajoute une ligne
grise sous les détails (suivis : `followNote`). Coche, titre, méta et actions partagent le
centre de la première ligne (`--task-card-line`, 24 px au moins) : une carte d'une ligne a la
même marge au-dessus et au-dessous, quelle que soit sa méta ; un titre sur deux lignes garde la
coche et la méta sur la première.

### Cadre (`components/shell/`)

- `AppShell` : lien « Aller au contenu », menu, barre du haut, `main#contenu`, bandeau ; raccourci
  `n` pour « + Nouvelle tâche » (hors champ de saisie et hors fenêtre).
- `AppSidebar` : les neuf rubriques de `navigation.ts` ; réductible (icônes et infobulles), tiroir
  sous 900 px ; `navBadges` ajoute un `CounterBadge` (tous les suivis actifs ; fond
  `--color-danger-soft` et infobulle « 3 suivis, dont 1 en retard » s'il y en a en retard ; dans
  le nom accessible aussi) ; pied avec « Verrouiller », icône et libellé comme une rubrique
  (retour au code PIN).
- `UNFILTERED_PATHS` (`navigation.ts`) : pages où `TopBar` cache « Filtres ».
- `TopBar` : titre `h1` de la route, emplacement des contrôles de page (`PageControls`),
  recherche, filtres, « Nouvelle tâche », état « Enregistrement impossible ».
- `useShellPrefs()` (menu réduit ; localStorage), `shellStatus` (état que
  la couche de données et le verrou pilotent : `saveFailed`, `lock`,
  `search`, `filtersOpen`, `filtersActive`), `useNewTask()` (`open`, `request()`).

## Accessibilité par composant

- **DateField** : bouton `aria-haspopup="dialog"` ; grille `role="grid"` nommée par le mois ;
  flèches ±1 jour / ±1 semaine, Début/Fin de semaine, Page préc./suiv. ±1 mois (Maj : ±1 an),
  Entrée choisit, Échap ferme et rend le focus ; aujourd'hui `aria-current="date"`, jour choisi
  `aria-pressed`, férié et congé dans le nom accessible.
- **SegmentedControl** : `radiogroup` à focus itinérant, flèches et Début/Fin choisissent.
- **PopoverMenu** : bouton de menu (`aria-haspopup`, `aria-expanded`), flèches, Début/Fin, une
  lettre va à l'entrée suivante qui commence par elle, Échap rend le focus au bouton, Tab, un clic
  dehors ou le défilement qui cache le bouton ferment.
- **Infobulle** : au survol de la souris (400 ms) ou au focus clavier, jamais au toucher ; Échap,
  un clic ou le défilement la cachent ; elle ne couvre jamais son contrôle ; `aria-hidden`, le nom
  accessible reste sur le contrôle.
- **DialogSheet** : `role="dialog"`, `aria-modal`, titre relié, focus sur le premier champ (sur le
  titre avec `focusTitle`), Tab
  piégé, Échap, fond `inert` et défilement verrouillé, focus rendu à l'ouvreur.
- **ToastRegion** : `role="status"` toujours présent ; 8 s au moins, pause au survol et au
  focus ; ne prend jamais le focus.
- **TaskCard** : le titre est un bouton qui couvre la case (ouvrir la fiche) ; titre entier en
  normale, coupé à 2 lignes en compacte (entier au focus) ; coche « Terminer : <titre> » ;
  « Priorité modérée » reste lue sans marque visible ; actions rapides (Reporter, Suivre ou
  Relance effectuée ; Rouvrir sur une tâche terminée ; « … ») posées sur le coin haut droit au
  survol ou au focus, sur un fondu de la couleur de la case, toujours présentes dans le menu
  « Actions : <titre> » ; au repos la méta touche le bord droit, et les actions la couvrent au
  survol, sans décalage ; sous 8rem de contenu (requête de conteneur) et sur écran tactile seul
  le menu reste, à une place réservée. Ces actions ne se montent qu'au premier survol ou focus
  de la carte (tout de suite sur écran tactile) ; d'ici là, des boutons nus de mêmes noms et
  même ordre tiennent leur place, et le focus qui en atteint un passe au vrai bouton.
- **Menu** : page courante `aria-current="page"`, en gras sur pastille rose ; tiroir modal (Tab
  piégé, Échap), reste de la page `inert`.
- **Après une navigation**, le focus va au `h1` (`tabindex="-1"`, sans anneau : un titre, un
  `main` focalisés par script n'en montrent pas) ; le titre d'onglet est « <Page> · Agenda ».
- **Contraste élevé Windows** : chaque état porté par un fond reçoit un contour système.

## Pièges CSS

- Jamais `100vh` : `100dvh` (barre d'adresse mobile).
- Une section repliée est en `visibility: hidden` (ses contrôles sortent de la tabulation) ; la
  hauteur s'anime par `grid-template-rows: 0fr → 1fr`. Son contenu porte `contain: paint` :
  sans lui, une section repliée dans une autre allonge la page au-delà du cadre, et la barre du
  haut et le menu partent avec le défilement.
- Le document est la seule zone de défilement : barre du haut et menu sont `sticky` dans le
  cadre, dont `main` grandit avec la page (`flex: 1 0 auto`). Une nouvelle page s'ouvre en haut,
  Précédent rend la position quittée (`scrollBehavior` du routeur). Au-dessus de 600 px, la
  gouttière de la barre de défilement reste réservée : une fenêtre qui verrouille le défilement ne
  décale pas la page.
- `TaskCard` porte `content-visibility: auto` : une carte hors de l'écran n'est ni mise en page
  ni peinte. Ce confinement coupe ce qui déborde de la carte, sauf la marge du contour de focus
  (`overflow-clip-margin`) : rien d'autre ne doit dépasser d'une carte.
- Un panneau flottant dans un conteneur qui défile serait coupé : il passe toujours par
  `useFloating`, jamais en `position: absolute`.
- Les points de rupture ne peuvent pas être des propriétés CSS : variables Sass.
- La pseudo-zone de clic élargie (`::before`, inset négatif) demande `position: relative` sur
  l'hôte.
- Le contour de focus d'un bouton étiré (`TaskCard`) est dessiné sur son `::after`.
- Un texte se coupe entre les mots : `overflow-wrap: break-word`, jamais `anywhere` ni
  `word-break: break-all` (ils réduisent la largeur minimale à une lettre et coupent les mots dans
  une colonne étroite).
- Une rangée de ressource (lien, message type) passe à la ligne en entier : le titre prend la
  largeur, `ItemActions` (« Copier » en emplacement, puis `…`, qui porte aussi l'épingle) se range
  dessous, à droite. Liens et messages ont le même cadre (marges, hauteur, ligne de détail
  grise) ; l'en-tête de chaque liste a son `CounterBadge`, comme les groupes des listes.
- La fiche d'une tâche aligne coche, boutons et `…` sur une ligne ; l'état d'enregistrement prend
  la place qui reste et ne pousse jamais les boutons à la ligne.
- La semaine du planning : deux grilles aux mêmes colonnes (en-têtes collants sous la barre du
  haut, rangées dessous) ; noms des moments sur 6,5 rem ; un jour à venir fait au moins 9 rem
  (`1fr`), un jour passé de la semaine 5,5 rem (`0.4fr`, en-tête court, sans « + », zone de dépôt
  gardée) ; sous ces largeurs les rangées défilent de côté, en-têtes suivant le défilement, noms
  des moments fixés à gauche. À l'ouverture, aujourd'hui est amené dans la vue. Chaque moment
  occupe, en compact seulement, une rangée de grille par case (plus une pour « + ») et ses
  cellules sont des `subgrid` (`SlotList` `layout="aligned"`) : la n-ième case de chaque jour
  partage sa rangée, donc sa hauteur ; le repère de dépôt y est posé en absolu sur la rangée
  visée. En densité normale, chaque jour empile ses cases à leur hauteur (`layout="stack"`).
- Dans la liste (`layout="wrap"`), en compact, les cases d'une même ligne s'étirent à la plus
  haute.
- Groupe « En retard » (`LateList`) au-dessus des moments, dans les trois vues, seulement s'il y
  a des tâches reportées ; ce n'est pas une zone de dépôt. Il se titre lui-même (icône `History`
  en `--color-danger-ink`, « En retard », `CounterBadge`) dans un cadre fin
  `--color-danger-line` (`radius-md`), sans fond, cases resserrées (`space-1`). En semaine, il
  n'occupe que la colonne du jour qui le porte, sur une seule rangée de grille (pas de `subgrid`)
  : les autres jours et la colonne des noms restent vides, sans filet. En jour et en liste, il
  prend toute la largeur (`grid-column: 1 / -1`). Ses cartes ne disent que « Prévue mardi »
  (`PlannedCard` `in-late-group`, passé à `showDate`), le titre du groupe dit déjà « En retard ».
  `SlotToggle` d'un moment vide est un simple libellé : la rangée reste ouverte avec son « + ».
- « À planifier » (`UnplannedPanel`) : aussi haut que la semaine, sa boîte collante (hauteur de
  la fenêtre au plus) a son propre défilement et sa zone de dépôt la remplit ; en-tête
  collant ; ouvert par le bouton « À planifier » de `PlanningToolbar` (`aria-expanded`, compteur,
  rose quand ouvert) ; état gardé dans `useShellPrefs()` (`unplannedSide`, `unplannedSection`).
  Une `SlotList` vide garde sa zone de dépôt (cadre pointillé, emplacement `empty`) ; survolée
  pendant un glisser, elle prend le voile de survol et un liseré `--color-border-control`.
- Les écrans du verrou (`LockFrame`) sont centrés dans la fenêtre (`align-content: safe center`) :
  plus hauts qu'elle, ils partent du haut et la page défile.

## Vue Mois, recherche, filtres

- `components/calendar/` : la vue Mois du planning (`PlanningPage`, même barre que la semaine).
  `MonthGrid` (`role="grid"` nommé par le mois, focus itinérant, flèches, Début/Fin, Page
  préc./suiv. changent de mois), `MonthDayCell` (lien `monthDayLink` vers le jour, avec
  « Retour au mois » ; bord au survol ; nom du
  férié en petit à côté du numéro ; week-end et jours hors du mois sans fond, colonnes non
  travaillées à 60 % ; un congé est une bande lilas continue, déborde de la moitié de l'écart
  entre cellules, nommée dans sa première cellule de la rangée, sans en sortir ; une pastille
  est la carte du planning en petit : `--tone-bg`, bord `--tone-line` (pointillé pour une
  occurrence à venir, `--color-danger-line` et horloge en retard), `PriorityMark` urgente ou
  faible, `StatusIcon` du suivi, « ×n » pour les occurrences d'une récurrence le même jour, son
  titre en infobulle ; le compact resserre cases et pastilles ; le nom complet reste dans le
  libellé caché de chaque jour ;
  sous 900 px les tâches deviennent des points et la bande un filet), `MonthAgenda` (liste du
  mois sous 600 px, mêmes pastilles ; un congé y tient une ligne avec ses dates),
  `monthModel.ts` (`buildMonth` : tâches prévues non terminées seulement, avec `off` par jour et
  pastilles `priority`, `count`, `late`, `postponed`, `restColumns` et `columnWidths`,
  `offPeriods` : plages de congé reliées par-dessus week-ends et fériés ; purs).
- `components/search/` : `HighlightedText` (`<mark>`), `SearchResultItem`, `highlight.ts`
  (insensible à la casse et aux accents), `groups.ts` (À faire, Suivi, Terminées, Corbeille).
- `components/filters/` : `FiltersPanel` (monté dans `AppShell`, s'ouvre par
  `shellStatus.filtersOpen`), `FilterCheckGroup`, `FilterDateRange`.
- `useFiltersStore()` : `filters`, `count`, `active`, `apply`, `reset`, `toggle` ; allume
  `shellStatus.filtersActive`. La recherche (`/recherche?q=`) applique ces filtres.
