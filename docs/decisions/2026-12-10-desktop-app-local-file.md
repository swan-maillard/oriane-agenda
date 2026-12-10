# Une application de bureau, un fichier de données sur l'ordinateur de travail

Remplacée en partie : Electron par [Tauri 2](2026-12-10-tauri.md), le `.exe` portable hors ligne
par [les mises à jour automatiques](2026-12-10-auto-updates.md).

**Contexte** — L'agenda sert au travail et ne doit vivre que sur l'ordinateur de travail
d'Oriane (Windows), sans lien avec Internet. Un serveur, une base MySQL ou un hébergement
ajouteraient des outils à installer et à maintenir sans rien apporter à une seule utilisatrice
sur un seul poste.

**Décision** — Décision de la propriétaire : une application de bureau Electron : un seul `.exe`
portable pour Windows, lancé sans installation ni droits d'administrateur, avec l'interface Vue et
les règles de `packages/domain`. Les données sont un seul fichier JSON dans le dossier de
l'application, réécrit en entier à chaque changement (écriture dans un fichier temporaire puis
renommage). Un code PIN protège l'ouverture et verrouille après inactivité ; un code de secours,
montré une fois, permet de le remplacer. Une copie du fichier est faite chaque jour dans un dossier
de sauvegarde visible (par défaut `Documents\Agenda d'Oriane\Sauvegardes`, modifiable), les 14
dernières gardées ; restaurer, c'est choisir une copie.

Écarté : serveur, API, MySQL, hébergement OVH, comptes, e-mail et mot de passe ; chiffrement
des données (§2.6, dernière phrase) ; sauvegarde distante automatique (§2.6, §12.2) — le dossier
de sauvegarde peut être un lecteur réseau de l'établissement.

**Conséquences** — Rien ne quitte l'ordinateur ; changer d'ordinateur, c'est installer l'application
et restaurer une copie. Le PIN protège l'accès à l'application, pas le fichier. Electron plutôt que
Tauri : rien à installer pour construire (Node suffit) ; le poids du `.exe` (~80 Mo) n'a pas
d'importance ici.