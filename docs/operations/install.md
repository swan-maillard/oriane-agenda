# Installer et mettre à jour l'Agenda

L'agenda s'installe pour vous seule, sans droits d'administrateur, avec le fichier
`Agenda-Oriane-Setup-<version>.exe`. Il marche sans Internet ; il s'en sert seulement pour
télécharger ses nouvelles versions.

## Installer

1. Téléchargez `Agenda-Oriane-Setup-<version>.exe` sur la page des versions :
   <https://github.com/swan-maillard/oriane-agenda/releases> (la plus récente, en haut).
2. Double-cliquez sur le fichier. L'agenda s'installe en quelques secondes, sans question, et
   s'ouvre. Un raccourci est créé sur le bureau et dans le menu Démarrer.
3. Si Windows affiche « Windows a protégé votre ordinateur » : cliquez sur « Informations
   complémentaires », puis sur « Exécuter quand même ». Cela arrive parce que le fichier n'est
   pas signé. Vérifiez qu'il vient bien de la page des versions ci-dessus.
4. Si Windows ou l'antivirus bloque le fichier sans proposer de continuer, c'est souvent une
   règle de votre établissement : demandez à votre service informatique d'autoriser
   `Agenda-Oriane-Setup-<version>.exe`.

Vous utilisiez l'ancien fichier `Agenda-Oriane.exe` ? Fermez-le, installez la nouvelle version :
elle retrouve vos données. Vous pouvez ensuite supprimer l'ancien fichier et son raccourci.

## Les mises à jour

- L'agenda regarde s'il existe une nouvelle version peu après l'ouverture, puis toutes les six
  heures, et la télécharge sans rien vous demander.
- Quand elle est prête, « Nouvelle version prête » apparaît en haut de l'écran. Cliquez sur
  « Redémarrer » : votre travail est enregistré, l'agenda se ferme, s'installe et se rouvre.
- Vous pouvez aussi l'ignorer : la nouvelle version s'installe la prochaine fois que vous
  quittez l'agenda.
- Sans Internet, ou si votre établissement bloque GitHub, rien ne s'affiche et l'agenda marche
  comme avant. Pour mettre à jour à la main, téléchargez le dernier
  `Agenda-Oriane-Setup-<version>.exe` sur la page des versions et lancez-le, agenda fermé.
- Ce qui change à chaque version : [Nouveautés](../functional/whats-new.md).

## Où sont vos données

- Vos données : `%APPDATA%\Agenda d'Oriane\agenda.json` (collez ce chemin dans la barre
  d'adresse de l'Explorateur). Elles restent là pendant une mise à jour, et même si vous
  désinstallez l'agenda.
- Les copies de sécurité : `Documents\Agenda d'Oriane\Sauvegardes`, une par jour, les 14
  dernières. Vous pouvez choisir un autre dossier, même un lecteur réseau, dans les Paramètres.
  Avant qu'une nouvelle version convertisse vos données, une copie
  `agenda-avant-mise-a-jour-….json` y est faite et gardée.
- Les données ne sont pas chiffrées : le code PIN protège l'ouverture de l'agenda, pas le
  fichier.

## Changer d'ordinateur

1. Sur l'ancien ordinateur, copiez le dossier des sauvegardes (ou le dernier fichier
   `agenda-….json`) sur une clé USB.
2. Sur le nouvel ordinateur, installez l'agenda et lancez-le.
3. Dans les Paramètres, ouvrez les sauvegardes, choisissez « Importer un fichier » et
   sélectionnez la copie.
