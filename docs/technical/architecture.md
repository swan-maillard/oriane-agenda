# Architecture

Une application de bureau Tauri 2 pour Windows, installée par utilisateur : l'interface Vue
calcule avec les règles du domaine et garde tout dans un fichier JSON sur l'ordinateur. Seule la
partie Rust touche Internet, pour télécharger les mises à jour depuis GitHub Releases. Le
pourquoi : [fichier local](../decisions/2026-12-10-desktop-app-local-file.md),
[mises à jour](../decisions/2026-12-10-auto-updates.md), [Tauri](../decisions/2026-12-10-tauri.md).

```
desktop/ (Tauri, Rust)                    ── commandes ──  app/ (Vue, Pinia, WebView2)
  lit et écrit le fichier, copies, dossiers                   packages/domain (TS)
  %APPDATA%\Agenda d'Oriane\agenda.json
  Documents\Agenda d'Oriane\Sauvegardes\agenda-AAAA-MM-JJ.json
```

## Les briques

| Brique | Rôle | Où |
|---|---|---|
| `packages/domain` | toutes les règles métier, en fonctions pures testées | TypeScript, sans Vue |
| `app/` | l'interface ; tout l'état en mémoire (Pinia), chargé au démarrage ; verrou par code PIN | Vue 3.5, Vite, Pinia |
| `desktop/` | la fenêtre et des commandes étroites : lire, écrire, copier, lister, ouvrir un dossier, mettre à jour ([détail](desktop.md)) | Tauri 2, Rust |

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

- Code PIN de 4 à 8 chiffres et code de secours, hachés dans le fichier
  ([le verrou](data-layer.md#le-verrou)) ; verrouillage au démarrage et après 15 minutes
  d'inactivité (réglable, désactivable).
- Le fichier n'est pas chiffré (décision de la propriétaire) : le PIN protège l'application.
- La page n'a que les commandes de l'application, aucun réseau, aucune navigation hors d'elle ;
  les mises à jour, signées, passent par Rust seulement ([détail](desktop.md#sécurité)).
- Un fichier d'une version plus ancienne est copié tel quel
  (`agenda-avant-mise-a-jour-AAAA-MM-JJ-HHmm.json`, jamais effacé) avant d'être converti.

## Ce qui casse facilement

Chaque brique a sa liste : [domaine](domain.md#ce-qui-casse-facilement),
[données](data-layer.md#ce-qui-casse-facilement), [bureau](desktop.md#ce-qui-casse-facilement).
Le format du fichier porte un `version` : un changement de forme ajoute une conversion
(`app/src/data/file.ts`).
