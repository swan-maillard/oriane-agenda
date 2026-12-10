# Architecture

Une application de bureau Electron pour Windows, installée par utilisateur : l'interface Vue
calcule avec les règles du domaine et garde tout dans un fichier JSON sur l'ordinateur. Seul le
processus principal touche Internet, pour télécharger les mises à jour depuis GitHub Releases. Le
pourquoi : [fichier local](../decisions/2026-12-10-desktop-app-local-file.md),
[mises à jour](../decisions/2026-12-10-auto-updates.md).

```
desktop/ (Electron, processus principal)  ── IPC étroit ──  app/ (Vue, Pinia)
  lit et écrit le fichier, copies, dossiers                   packages/domain (TS)
  %APPDATA%\Agenda d'Oriane\agenda.json
  Documents\Agenda d'Oriane\Sauvegardes\agenda-AAAA-MM-JJ.json
```

## Les briques

| Brique | Rôle | Où |
|---|---|---|
| `packages/domain` | toutes les règles métier, en fonctions pures testées | TypeScript, sans Vue |
| `app/` | l'interface ; tout l'état en mémoire (Pinia), chargé au démarrage ; verrou par code PIN | Vue 3.5, Vite, Pinia |
| `desktop/` | la fenêtre, et une petite API exposée par `preload` : lire, écrire, copier, lister, ouvrir un dossier ([détail](desktop.md)) | Electron |

Dans un navigateur (développement, tests de bout en bout), le même stockage passe par
`localStorage` ; dans les tests unitaires, par la mémoire.

## Le flux des données

1. **Démarrage** : le fichier est lu en entier dans Pinia, puis l'écran de code PIN s'affiche.
   Les occurrences de récurrence échues sont créées. S'il n'y a pas de copie du jour, une copie
   est faite.
2. **Une action** : le domaine calcule la tâche et ses événements, Pinia l'applique, le fichier
   est réécrit (300 ms après le dernier changement, puis à la fermeture). Écriture dans
   `agenda.json.tmp` puis renommage : une coupure ne laisse jamais un fichier à moitié écrit ;
   la version précédente reste dans `agenda.json.bak`.
3. **Lecture, recherche, bilan** : sur l'état en mémoire, avec les sélecteurs du domaine.
4. **Annuler** : l'état d'avant revient, les événements de l'action sont marqués `undone`.

## Sécurité

- Code PIN de 4 à 8 chiffres, haché (PBKDF2-SHA-256 avec sel) dans le fichier ; verrouillage
  au démarrage et après 15 minutes d'inactivité (réglable, désactivable).
- Code de secours montré une fois à la création du PIN, haché de même ; il remplace un PIN
  oublié.
- Le fichier n'est pas chiffré (décision de la propriétaire) : le PIN protège l'application.
- La fenêtre n'a ni Node ni accès réseau : `contextIsolation`, `sandbox`, aucune navigation hors
  de l'application ; les liens externes s'ouvrent dans le navigateur.
- Mises à jour : `electron-updater`, dans le processus principal seulement, sur sa propre session
  qui n'accepte que `https` vers `github.com`, `objects.githubusercontent.com` et
  `release-assets.githubusercontent.com`. L'installateur téléchargé est vérifié par son sha512
  (`latest.yml`) ; il n'est pas signé.
- Un fichier d'une version plus ancienne est copié tel quel
  (`agenda-avant-mise-a-jour-AAAA-MM-JJ-HHmm.json`, jamais effacé) avant d'être converti.

## Ce qui casse facilement

- Le fuseau : une date de calendrier n'est jamais un instant ; « aujourd'hui » vient de
  `todayIn()` du domaine.
- Les occurrences : leur id est un UUID v5 ; un autre calcul crée des doublons.
- L'écriture : toujours par fichier temporaire puis renommage ; une écriture à la fermeture
  doit finir avant que la fenêtre se ferme.
- Le format du fichier porte un `version` : un changement de forme ajoute une migration.
