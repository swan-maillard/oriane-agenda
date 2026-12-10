# Code PIN et sauvegardes

## Le code PIN

- Au premier lancement, vous choisissez un code PIN de 4 à 8 chiffres, saisi deux fois.
- L'agenda montre ensuite un **code de secours** (quatre groupes de quatre caractères), une seule
  fois. Notez-le et gardez-le hors de l'ordinateur.
- À chaque ouverture, l'agenda demande le code PIN. Rien de vos données ne s'affiche avant.
- Après 5 codes faux, il faut attendre 30 secondes ; chaque nouvelle erreur double l'attente,
  jusqu'à 15 minutes. L'attente reste valable si vous fermez l'agenda.
- **Code PIN oublié ?** : le code de secours permet d'en choisir un nouveau. Un nouveau code de
  secours est alors montré ; l'ancien ne sert plus.
- L'agenda se verrouille après 15 minutes sans utilisation, et quand il revient après être resté
  caché aussi longtemps. Le délai se règle dans Paramètres (ou « Jamais »). « Verrouiller », en bas
  du menu, le verrouille tout de suite.

## L'enregistrement

Chaque changement est enregistré tout seul dans le fichier de l'agenda, sur l'ordinateur. Si
l'écriture échoue, « Enregistrement impossible » s'affiche en haut ; l'agenda réessaie seul.
Si la copie du jour échoue, « Copie du jour impossible » s'affiche aussi en haut, avec un lien
vers les Paramètres.

## Les sauvegardes

- Une copie du fichier est faite chaque jour à l'ouverture, dans le dossier de sauvegarde ; les
  14 plus récentes sont gardées. La copie faite avant une restauration, celle faite avant qu'une
  nouvelle version de l'agenda convertisse vos données (`agenda-avant-mise-a-jour-….json`) et un
  fichier illisible mis de côté ne sont jamais effacés.
- Paramètres, « Sécurité et données » : date de la dernière sauvegarde, « Sauvegarder
  maintenant », changer ou ouvrir le dossier, restaurer une copie ou un fichier. Une copie sur
  l'ordinateur ne résiste pas à sa perte : mieux vaut un lecteur réseau ou une clé USB.
- Restaurer remplace tout l'agenda par la copie. L'état d'avant est d'abord copié lui aussi.
  Le code PIN actuel reste le même.
- Si le fichier de l'agenda devient illisible, l'agenda ne l'écrase pas : il propose de restaurer
  une copie ou de repartir d'un agenda vide (le fichier illisible est alors mis de côté dans le
  dossier de sauvegarde).
