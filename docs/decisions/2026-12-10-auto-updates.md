# Mises à jour automatiques depuis GitHub Releases

Remplacée en partie par [Tauri 2](2026-12-10-tauri.md) : mises à jour signées par
`tauri-plugin-updater`, installées par « Redémarrer » seulement, plus à la fermeture.

**Contexte** — Remplacer à la main un `.exe` portable à chaque version est une corvée pour Oriane
et laisse traîner d'anciennes versions. Les mises à jour doivent arriver seules, sans rien
interrompre, sur un poste géré sans droits d'administrateur.

**Décision** — Décision de la propriétaire :

- L'application est livrée en installateur NSIS par utilisateur (`oneClick`, sans droits
  d'administrateur, dans `%LOCALAPPDATA%\Programs`) : `electron-updater` ne sait pas mettre à jour
  un `.exe` portable. Les données restent dans `%APPDATA%\Agenda d'Oriane\`, comme avant.
- Les versions sont publiées en GitHub Releases du dépôt `swan-maillard/oriane-agenda`, rendu
  public par la propriétaire à la première publication.
- Internet sert seulement à cela : le processus principal vérifie 30 s après l'ouverture puis
  toutes les 6 h, télécharge en arrière-plan, et seuls les hôtes de GitHub Releases sont permis.
  L'interface reste sans réseau.
- Une version prête s'annonce par une pastille discrète « Nouvelle version prête » avec
  « Redémarrer » ; sinon elle s'installe quand Oriane quitte l'agenda. Ni fenêtre, ni
  notification, ni son ; hors connexion ou en cas d'erreur, rien ne s'affiche.
- Avant qu'une nouvelle version convertisse un fichier plus ancien, il est copié tel quel dans le
  dossier de sauvegarde (`agenda-avant-mise-a-jour-….json`, jamais effacé).

Écarté : signature de code (coût, pas d'autorité de l'établissement) ; serveur de mises à jour
à soi ; mise à jour manuelle seule.

**Conséquences** — Sans signature, SmartScreen avertit au premier lancement de l'installateur ;
l'intégrité d'une mise à jour repose sur le sha512 de `latest.yml`, servi par GitHub en `https`.
Publier demande un jeton GitHub (`GH_TOKEN`) au moment de la publication seulement. Si le réseau
de l'établissement bloque GitHub, l'agenda marche comme avant et l'installateur se télécharge à la
main depuis la page des versions.
