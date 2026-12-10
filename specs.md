# CAHIER DES CHARGES FONCTIONNEL
## Application personnelle d'organisation et de suivi professionnel

Version 1.0

---

## 1. Résumé

L'application est un outil personnel d'organisation professionnelle destiné à une gestionnaire universitaire. Elle permet de planifier les tâches à réaliser, de suivre les démarches nécessitant des vérifications ou des relances, d'anticiper les prochaines semaines et de conserver un historique des tâches réalisées.

Elle doit constituer une mémoire de travail permettant de ne pas oublier les dossiers en suspens, sans imposer de consigner l'intégralité des actions effectuées quotidiennement.

Son principal objectif est de rendre l'organisation du travail simple, rapide, visuelle et rassurante, grâce à une interface épurée et à plusieurs modes de consultation complémentaires.

L'application doit fonctionner hors connexion et être installée sur l'ordinateur de l'utilisatrice.

---

## 2. Contexte d'utilisation

### 2.1. Contexte professionnel

L'utilisatrice exerce des fonctions de gestion administrative au sein d'un établissement universitaire.

Son activité comprend notamment :

- Le traitement des demandes complexes des étudiants.
- Le suivi des dossiers administratifs.
- Les échanges avec les enseignants.
- La récupération de documents, de notes ou d'informations.
- La mise à jour de tableaux de suivi.
- Les relances auprès de différents interlocuteurs.
- La gestion de demandes urgentes.
- La réalisation de tâches récurrentes pendant certaines périodes de l'année universitaire.
- L'organisation du travail sur plusieurs jours ou semaines.

L'utilisatrice traite quotidiennement de nombreux courriels. L'application n'a pas vocation à enregistrer chacun de ces échanges, mais uniquement les tâches qu'elle souhaite planifier, les situations nécessitant un suivi et les actions qu'elle ne souhaite pas oublier.

### 2.2. Appareils

La première version est destinée exclusivement à un ordinateur professionnel.

L'application doit être installée directement sur l'ordinateur et ne doit pas nécessiter l'ouverture d'un site Internet.

Une version mobile pourra être envisagée ultérieurement.

### 2.3. Fréquence d'utilisation

L'application est destinée à être utilisée quotidiennement, potentiellement pendant toute la journée de travail.

Les principales utilisations sont :

- Le matin : consulter les tâches de la journée.
- Pendant la journée : ajouter, terminer, déplacer ou transformer des tâches en suivis.
- En fin de journée : vérifier les tâches restantes et anticiper le lendemain.
- Le vendredi après-midi : consulter le bilan hebdomadaire.
- Ponctuellement : consulter les semaines à venir, les suivis, les priorités et les anciennes tâches.

### 2.4. Fonctionnement hors connexion

Toutes les fonctionnalités principales doivent être utilisables sans connexion Internet.

Aucune connexion permanente ne doit être nécessaire pour :

- Créer ou modifier une tâche.
- Consulter les différentes vues.
- Effectuer une recherche.
- Consulter les ressources enregistrées.
- Consulter les bilans.
- Programmer des tâches récurrentes.
- Enregistrer les modifications.

Une connexion Internet pourra uniquement être nécessaire pour ouvrir certains liens externes ou effectuer une sauvegarde sur un espace de stockage professionnel distant.

Aucune synchronisation avec une messagerie ou un calendrier extérieur n'est demandée.

### 2.5. Utilisatrice et accès

L'application est destinée à une seule utilisatrice.

Aucune fonctionnalité collaborative n'est nécessaire : pas de partage de tâches, d'attribution à des collègues, de gestion d'équipe ou de comptes multiples.

L'accès est protégé par un code PIN personnel.

Aucun compte en ligne n'est nécessaire.

### 2.6. Conservation et protection des données

Toutes les modifications doivent être enregistrées automatiquement.

L'application doit prévoir :

- Des sauvegardes locales automatiques.
- Une sauvegarde manuelle à la demande.
- Une sauvegarde automatique sur un espace de stockage professionnel autorisé, lorsque celui-ci est disponible.
- La restauration des données après une panne.
- Le transfert des données vers un nouvel ordinateur.
- L'indication de la date et de l'heure de la dernière sauvegarde réussie.
- Une indication discrète en cas d'échec de sauvegarde.

La sauvegarde doit comprendre l'ensemble des tâches, des historiques, des catégories, des ressources, des récurrences, des bilans et des paramètres personnels.

Si la connexion Internet est indisponible, l'utilisation de l'application doit se poursuivre normalement. La sauvegarde distante pourra reprendre lorsque la connexion sera rétablie.

L'application étant destinée à un usage professionnel, les données doivent être protégées contre les accès non autorisés. Le code PIN ne doit pas constituer l'unique mesure de protection des données.

L'installation de l'application et l'emplacement des sauvegardes devront être compatibles avec les règles informatiques et de confidentialité de l'établissement employeur.

---

## 3. Ce qu'est une tâche

### 3.1. Définition

Une tâche représente une action que l'utilisatrice souhaite réaliser, une démarche qu'elle doit poursuivre ou une situation qu'elle souhaite vérifier ultérieurement.

Une tâche peut être ponctuelle, récurrente, planifiée ou non encore planifiée.

Une même tâche doit pouvoir évoluer au fil du temps sans qu'il soit nécessaire d'en créer une nouvelle à chaque étape.

### 3.2. Informations composant une tâche

| Information | Description | Obligatoire | Exemple |
|---|---|---|---|
| Nom | Intitulé court et identifiable | Oui | Relancer les enseignants |
| Statut | À faire, Suivi ou Terminée | Oui, automatique par défaut | Suivi |
| Priorité | Urgente, Modérée ou Faible | Oui, modérée par défaut | Urgente |
| Catégorie | Thème auquel appartient la tâche | Non | Examens et notes |
| Date de création | Date à laquelle la tâche a été enregistrée | Automatique | 10 décembre |
| Date prévue | Date à laquelle l'utilisatrice souhaite réaliser ou vérifier la tâche | Facultative pour une tâche à faire ; obligatoire pour un suivi | 21 décembre |
| Moment de la journée | Matin, Après-midi ou Sans horaire | Non | Matin |
| Date limite | Date impérative avant laquelle la tâche doit être terminée | Non | 23 décembre |
| Date de réalisation | Date à laquelle la tâche est terminée | Automatique | 22 décembre |
| Description | Informations complémentaires en texte libre | Non | Relancer uniquement les enseignants manquants |
| Commentaires | Précisions ajoutées au cours du traitement de la tâche | Non | Trois enseignants n'ont pas répondu |
| Historique | Trace des changements et actions effectués | Automatique | Relance effectuée le 21 décembre |
| Récurrence | Règles de répétition éventuelle de la tâche | Non | Tous les lundis |
| Sous-tâches | Petites étapes pouvant être cochées individuellement | Non | Vérifier les pièces du dossier |

Les sous-tâches constituent une fonctionnalité secondaire. Elles ne doivent jamais rendre la création d'une tâche ordinaire plus complexe.

Il n'est pas demandé de créer un répertoire de personnes ni un carnet d'adresses.

Les noms utiles pourront être inscrits dans le titre, la description ou les commentaires de la tâche et retrouvés par la recherche.

### 3.3. Création rapide

Le bouton « + Nouvelle tâche » doit être accessible depuis les principaux écrans.

La fenêtre de création doit être courte, visuellement légère et utiliser les couleurs générales de l'application plutôt qu'un grand fond blanc.

Elle doit présenter directement :

- Le nom de la tâche.
- Le statut.
- La date prévue.
- Le moment de la journée.
- La catégorie.
- La priorité.

Les autres informations doivent être accessibles dans une partie repliable intitulée « Informations complémentaires ».

Le nom est le seul champ devant obligatoirement être renseigné manuellement pour créer une tâche ordinaire.

Par défaut :

- Statut : À faire.
- Priorité : Modérée.
- Moment : Sans horaire.
- Catégorie : aucune.
- Date : aucune, sauf lorsque la création est effectuée depuis une journée précise.

Un clic sur le champ de date doit ouvrir immédiatement un calendrier permettant de sélectionner une date en cliquant dessus.

La saisie manuelle d'une date ne doit pas être imposée.

Chaque journée du planning doit également disposer d'un petit bouton « + ». Une tâche créée depuis ce bouton reçoit automatiquement la date de la journée correspondante.

Si le bouton est situé dans une demi-journée précise, celle-ci est également renseignée automatiquement.

### 3.4. Fiche détaillée

Un clic sur le corps d'une case ouvre la fiche détaillée de la tâche.

Cette fiche doit rester simple et aérée.

Les informations principales sont immédiatement accessibles. Les informations secondaires, les sous-tâches, les paramètres de récurrence et l'historique peuvent être dépliés à la demande.

L'historique est fermé par défaut et peut être consulté dans un espace déroulant.

Les modifications sont enregistrées automatiquement.

### 3.5. Catégories

L'utilisatrice doit pouvoir :

- Créer librement ses catégories.
- Les renommer.
- Modifier leur couleur.
- Les supprimer.
- Réorganiser leur ordre.
- Affecter ou retirer une catégorie à une tâche.
- Consulter toutes les tâches d'une catégorie.

Exemples de catégories :

- Stages et conventions.
- Examens et notes.
- Dossiers étudiants.
- Colloques.
- Formation certifiante.
- DU.
- Gestion administrative.
- Inscriptions.

Ces catégories sont données à titre d'exemple. L'utilisatrice doit pouvoir constituer son propre classement.

Une catégorie principale facultative par tâche est recommandée pour la première version.

La suppression d'une catégorie ne doit jamais entraîner la suppression des tâches qui y sont associées.

---

## 4. Statuts et cycle de vie

### 4.1. Les trois statuts

L'application comporte uniquement trois statuts.

**À faire**

La tâche nécessite encore une action de l'utilisatrice.

Une tâche commencée mais non terminée peut rester dans ce statut.

**Suivi**

La situation nécessite une vérification, une relance ou une réponse ultérieure.

Ce statut comprend notamment :

- Les attentes de réponse.
- Les demandes transmises aux enseignants.
- Les documents en attente de réception.
- Les dossiers à vérifier ultérieurement.
- Les démarches nécessitant plusieurs relances.

Il n'existe pas de statut distinct « En attente de réponse ».

**Terminée**

La tâche est entièrement réalisée ou la situation est considérée comme réglée.

### 4.2. Absence de statut « En cours »

Il n'est pas nécessaire de distinguer les tâches commencées des tâches non commencées.

Une tâche partiellement réalisée reste « À faire » ou passe en « Suivi », selon la nature de l'action restante.

Cette règle permet de limiter le nombre de statuts et de simplifier l'interface.

### 4.3. Transitions possibles

| Statut initial | Nouveau statut | Action déclenchant le changement |
|---|---|---|
| À faire | Suivi | Clic sur « Suivre », puis sélection d'une date |
| À faire | Terminée | Clic sur la case de validation |
| Suivi | À faire | Modification du statut |
| Suivi | Suivi | Relance, vérification ou nouvelle programmation |
| Suivi | Terminée | Clic sur la case de validation |
| Terminée | À faire | Réouverture manuelle |
| Terminée | Suivi | Réouverture manuelle et sélection d'une date |

Aucun changement de statut ne doit être effectué automatiquement à la seule arrivée d'une date.

### 4.4. Transformation en suivi

Depuis une tâche existante, l'utilisatrice doit pouvoir cliquer directement sur une petite icône « Suivre ».

Cette action ouvre une fenêtre courte permettant de choisir :

- La date de vérification.
- Facultativement, le moment de la journée.
- Facultativement, un commentaire.

Une fois la date sélectionnée, la tâche passe au statut Suivi et apparaît dans le planning à cette date.

Elle conserve son nom, sa catégorie, sa priorité et ses informations précédentes.

### 4.5. Relance effectuée

Une tâche en suivi doit disposer d'une action rapide intitulée « Relance effectuée ».

Cette action doit :

1. Enregistrer la relance dans l'historique avec sa date.
2. Permettre l'ajout facultatif d'un commentaire.
3. Demander la sélection d'une nouvelle date de vérification.
4. Maintenir le statut Suivi.
5. Déplacer la tâche vers la nouvelle date choisie.

La tâche ne doit pas être considérée comme terminée du seul fait qu'une relance a été effectuée.

Une action équivalente « Vérification effectuée » est recommandée pour les suivis qui ne nécessitent pas nécessairement de contacter quelqu'un.

### 4.6. Finalisation

Un clic sur la case de validation permet de terminer immédiatement une tâche.

La date de réalisation est enregistrée automatiquement.

La tâche disparaît des tâches actives et rejoint :

- La section repliable des tâches terminées.
- L'écran des tâches terminées.
- Le bilan hebdomadaire correspondant.

Une possibilité d'annulation immédiate doit être proposée.

### 4.7. Historique

L'historique doit enregistrer automatiquement :

- La création de la tâche.
- Les changements de statut.
- Les changements de date prévue.
- Les modifications de date limite.
- Les changements de priorité.
- Les reports manuels.
- Les relances effectuées.
- Les vérifications effectuées.
- Les finalisations.
- Les réouvertures.

L'utilisatrice peut ajouter un commentaire facultatif lors de ces différentes étapes.

L'historique doit être chronologique, consultable et replié par défaut.

Il ne doit pas être affiché dans les cases du planning.

---

## 5. Priorités

### 5.1. Niveaux de priorité

Trois niveaux sont disponibles.

**Urgente**

Tâche nécessitant une attention rapide ou prioritaire.

Exemple : traiter un dossier étudiant dont l'échéance approche.

**Modérée**

Tâche normale nécessitant une réalisation ou un suivi.

Exemple : actualiser un tableau de suivi.

**Faible**

Tâche pouvant être traitée ultérieurement sans conséquence immédiate importante.

Exemple : réorganiser des documents administratifs.

La priorité par défaut est Modérée.

### 5.2. Distinction entre priorité et échéance

La priorité est définie par l'utilisatrice.

L'application ne doit jamais modifier automatiquement une priorité en fonction d'une date.

En revanche, elle doit signaler visuellement :

- Une date limite proche.
- Une date limite prévue aujourd'hui.
- Une date limite dépassée.
- Une date prévue dépassée.

Une tâche de priorité faible peut donc présenter un signalement d'échéance sans devenir automatiquement urgente.

Il est recommandé de considérer une date limite comme proche lorsqu'elle intervient dans les deux prochains jours ouvrés.

### 5.3. Règles de tri

Dans la vue Priorités, les tâches sont regroupées dans cet ordre :

1. Urgentes.
2. Modérées.
3. Faibles.

À l'intérieur de chaque groupe, le classement automatique est le suivant :

1. Tâches dont la date limite est dépassée.
2. Tâches dont la date prévue est dépassée.
3. Tâches ayant les échéances les plus proches.
4. Autres tâches datées, dans l'ordre chronologique.
5. Tâches sans date.

L'utilisatrice doit également pouvoir réorganiser manuellement les tâches à l'intérieur d'un même niveau de priorité par glisser-déposer.

Le classement manuel est conservé jusqu'à ce qu'elle choisisse de revenir au classement automatique.

Le changement d'ordre ne modifie ni la date ni la priorité de la tâche.

---

## 6. Rappels et notifications

### 6.1. Principe général

L'application ne doit pas envoyer de notifications.

Il n'est demandé :

- Aucun courriel de rappel.
- Aucune notification sur téléphone.
- Aucune alerte sonore.
- Aucune notification système sur l'ordinateur.
- Aucune fenêtre surgissante intrusive.

Les rappels sont exclusivement visuels et intégrés à l'application.

### 6.2. Arrivée d'une date prévue

Lorsqu'une date prévue arrive, la tâche apparaît dans la journée correspondante du planning.

Les tâches ordinaires et les suivis sont affichés ensemble.

Une petite icône permet de distinguer les suivis.

### 6.3. Dates distinctes

L'application doit distinguer :

- La date de création.
- La date prévue de réalisation ou de vérification.
- La date limite éventuelle.
- La date effective de réalisation.

Exemple : une demande est envoyée le 10 décembre, sa vérification est prévue le 21 décembre et la date limite de réception est fixée au 23 décembre.

Ces informations ne doivent pas être confondues.

Pour un suivi, la date prévue constitue la date de rappel visuel. Il n'est pas nécessaire d'ajouter un second champ de rappel indépendant.

### 6.4. Tâches non réalisées

Une tâche non terminée à la fin de sa journée prévue doit rester visible lors du prochain jour travaillé.

La date prévue initiale est conservée tant que l'utilisatrice ne décide pas de la modifier.

La tâche est présentée comme reportée visuellement dans la journée suivante, avec une indication discrète de son retard.

Cette apparition automatique ne doit pas créer de doublon.

L'utilisatrice peut ensuite :

- Terminer la tâche.
- La reprogrammer manuellement.
- La transformer en suivi.
- La laisser visible comme tâche en retard.

La même tâche continue d'apparaître au fil des jours travaillés tant qu'elle n'a pas été traitée ou reprogrammée.

### 6.5. Reports manuels

Deux méthodes sont disponibles.

**Glisser-déposer**

L'utilisatrice saisit une case avec la souris et la déplace vers une autre journée ou une autre demi-journée.

La date prévue et le moment de la journée sont automatiquement actualisés.

**Bouton de report**

Une petite icône permet d'ouvrir un calendrier ou de sélectionner une option rapide :

- Cet après-midi.
- Demain ou prochain jour travaillé.
- La semaine prochaine.
- Choisir une date.

Un report manuel doit être enregistré dans l'historique.

Il ne doit jamais modifier automatiquement la date limite.

### 6.6. Jours non travaillés

Les jours travaillés sont, par défaut, du lundi au vendredi.

L'application prend en compte :

- Les samedis.
- Les dimanches.
- Les jours fériés français applicables au lieu de travail.
- Les congés renseignés par l'utilisatrice.
- Les jours d'absence supplémentaires renseignés manuellement.

Les tâches non réalisées sont reportées visuellement au prochain jour travaillé.

Exemple : une tâche non réalisée le vendredi réapparaît le lundi. Si le lundi est férié, elle réapparaît le mardi.

Les congés et absences doivent être configurables depuis les paramètres.

Les dates limites impératives ne doivent jamais être modifiées automatiquement en raison d'un jour non travaillé.

### 6.7. Tâches récurrentes

L'utilisatrice doit pouvoir programmer une tâche qui se répète :

- Tous les jours travaillés.
- Toutes les semaines.
- Toutes les deux semaines.
- Tous les mois.
- Certains jours de la semaine.

La programmation comprend :

- Une date de début.
- Une fréquence.
- Le ou les jours concernés.
- Une date de fin facultative.
- Une demi-journée facultative.

Exemple : mettre à jour le tableau de suivi tous les lundis matin, du 11 janvier au 29 mars.

Chaque occurrence doit être indépendante.

Terminer une occurrence ne termine pas les suivantes.

L'utilisatrice doit pouvoir modifier une seule occurrence ou l'ensemble des occurrences futures.

Elle doit également pouvoir suspendre temporairement une récurrence, notamment pendant ses congés, puis la reprendre sans la recréer.

Les occurrences passées et leur historique doivent être conservés.

Les occurrences futures doivent apparaître dans les plannings correspondants sans nécessiter leur création manuelle.

---

## 7. Écrans

### 7.1. Navigation générale

L'application comporte un menu latéral gauche rétractable.

Le menu comprend :

- Planning.
- Priorités.
- Suivis.
- Catégories.
- Calendrier.
- Tâches terminées.
- Ressources.
- Bilan.
- Paramètres.

Lorsque le menu est réduit, seules les icônes restent visibles afin de libérer de l'espace.

Le bouton « + Nouvelle tâche » doit être facilement accessible depuis les différents écrans.

### 7.2. Écran principal : planning hebdomadaire

Cet écran est affiché par défaut à l'ouverture de l'application.

Il présente la semaine en cours, avec les journées côte à côte.

#### Organisation générale

Les jours travaillés sont présentés sous forme de colonnes.

Les demi-journées sont présentées sous forme de lignes horizontales.

La disposition doit être la suivante :

| Moment | Lundi | Mardi | Mercredi | Jeudi | Vendredi |
|---|---|---|---|---|---|
| Matin | Tâches | Tâches | Tâches | Tâches | Tâches |
| Après-midi | Tâches | Tâches | Tâches | Tâches | Tâches |
| Sans horaire | Tâches | Tâches | Tâches | Tâches | Tâches |

Les indications Matin, Après-midi et Sans horaire sont affichées à gauche du planning, une seule fois pour l'ensemble des colonnes.

Elles ne doivent pas être répétées dans chacune des journées.

La journée actuelle doit être identifiable visuellement.

#### Navigation temporelle

L'utilisatrice doit pouvoir :

- Revenir à la semaine précédente.
- Accéder à la semaine suivante.
- Accéder aux semaines plus éloignées.
- Sélectionner une date depuis un calendrier.
- Revenir directement à aujourd'hui.

Les jours non travaillés ne doivent pas occuper inutilement de place dans le planning.

#### Contenu des cases

Chaque tâche est représentée par une case rectangulaire aux coins arrondis.

Les informations affichées doivent être limitées à l'essentiel :

- Le titre.
- Une petite indication de catégorie si utile.
- Une icône de suivi si nécessaire.
- Un indicateur discret de priorité.
- Une case de validation.
- Un signalement de retard ou d'échéance si nécessaire.

La date ne doit pas être répétée dans chaque case lorsque celle-ci est déjà située sous l'en-tête de la journée correspondante.

La description, l'historique et les autres renseignements ne doivent pas être visibles par défaut.

#### Gestion des journées chargées

Il ne doit pas exister de limite au nombre de tâches affichables dans une journée ou une demi-journée.

Si dix tâches sont programmées le lundi matin :

- Les dix cases doivent pouvoir être affichées.
- Elles se placent les unes sous les autres.
- La hauteur de la ligne Matin augmente automatiquement.
- Les lignes Après-midi et Sans horaire sont repoussées vers le bas.
- Les autres journées restent alignées sur les mêmes demi-journées.
- Les cases ne deviennent pas minuscules.
- Aucune tâche n'est masquée automatiquement.

L'utilisatrice peut faire défiler verticalement le planning.

Les en-têtes des journées restent visibles pendant le défilement.

Pour faciliter l'utilisation du planning, il doit également être possible :

- De replier une demi-journée.
- De déplier une demi-journée.
- D'utiliser un mode compact facultatif.
- De réorganiser manuellement les tâches d'une même demi-journée.
- D'agrandir une journée en cliquant sur son en-tête.

Une demi-journée repliée doit afficher le nombre de tâches qu'elle contient afin de ne pas donner l'impression que celles-ci ont disparu.

#### Actions directes

Depuis une case, l'utilisatrice peut :

- Terminer la tâche.
- La transformer en suivi.
- La reporter.
- La déplacer par glisser-déposer.
- Ouvrir sa fiche détaillée.
- Effectuer une relance si elle est en suivi.

Les actions principales doivent rester facilement accessibles.

Les actions moins fréquentes peuvent être regroupées dans un petit menu contextuel ou apparaître au survol de la souris afin de ne pas surcharger visuellement les cases.

### 7.3. Écran : vue journalière

Un clic sur l'en-tête d'une journée permet de l'agrandir.

Cette vue est particulièrement utile lorsqu'une journée contient beaucoup de tâches.

Elle affiche uniquement la journée sélectionnée, avec :

- Les tâches du matin.
- Les tâches de l'après-midi.
- Les tâches sans horaire.
- Les tâches en retard à reprendre.
- Les suivis prévus ce jour-là.

Les intitulés des demi-journées sont situés à gauche.

Grâce à la largeur disponible, les cases peuvent être disposées côte à côte et revenir automatiquement à la ligne lorsqu'elles sont nombreuses.

Toutes les actions du planning hebdomadaire restent disponibles.

Un bouton permet de revenir facilement à la semaine.

### 7.4. Écran : vue verticale du planning

L'utilisatrice doit pouvoir basculer entre la vue hebdomadaire et une vue verticale.

Dans cette seconde présentation, les journées sont affichées les unes sous les autres.

Exemple :

- Aujourd'hui.
- Demain.
- Mercredi.
- Jeudi.
- Vendredi.
- Jours suivants.

Les cases sont disposées côte à côte à l'intérieur de chaque journée, avec retour automatique à la ligne.

Cette vue reprend l'esprit de l'application existante créée avec Claude.

Les tâches y sont également organisées par demi-journée.

Le changement de vue ne modifie aucune donnée.

### 7.5. Espace « À planifier »

Une tâche ordinaire peut être créée sans date prévue.

Ces tâches sont regroupées dans un espace intitulé « À planifier ».

Cet espace doit être accessible depuis le planning et pouvoir être replié afin de libérer de la place.

Il affiche le nombre de tâches non planifiées.

L'utilisatrice doit pouvoir :

- Créer une tâche sans date.
- Consulter les tâches à planifier.
- Choisir une date depuis un calendrier.
- Faire glisser une tâche vers une journée.
- Faire glisser une tâche vers une demi-journée précise.
- Modifier ou terminer une tâche directement depuis cet espace.

Lorsqu'une tâche est déposée dans le planning, sa date est automatiquement renseignée et elle disparaît de l'espace À planifier.

Une tâche ordinaire planifiée peut également être replacée dans cet espace en supprimant sa date.

Un suivi ne peut pas rester sans date de vérification.

### 7.6. Écran : Priorités

Cet écran rassemble toutes les tâches non terminées, y compris les suivis et les tâches à planifier.

Les tâches sont réparties en trois groupes :

- Urgentes.
- Modérées.
- Faibles.

Chaque groupe affiche le nombre de tâches correspondantes.

Les tâches sont classées selon les règles définies dans la section 5.

L'utilisatrice peut modifier leur ordre manuellement à l'intérieur d'un groupe.

Cet écran doit permettre de retrouver immédiatement les tâches les plus importantes sans avoir à parcourir les semaines du planning.

Les dates prévues doivent être visibles dans cette vue, puisqu'elles ne sont plus indiquées par des colonnes de journées.

### 7.7. Écran : Suivis

Cet écran affiche toutes les tâches ayant le statut Suivi, indépendamment de leur date.

Il doit permettre de connaître l'ensemble des dossiers encore en suspens.

Les suivis sont répartis en trois groupes :

- En retard.
- Cette semaine.
- À venir.

Chaque groupe peut afficher un compteur.

Les tâches sont classées chronologiquement.

Les informations visibles dans les cases restent limitées :

- Nom.
- Date prévue.
- Catégorie si renseignée.
- Priorité si nécessaire.

Les actions suivantes sont directement accessibles :

- Relance effectuée.
- Terminer.
- Reporter.
- Ouvrir la fiche.

L'action Relance effectuée demande une nouvelle date de vérification.

Les attentes de réponse figurent dans cette même vue. Aucun écran supplémentaire n'est nécessaire pour les distinguer.

### 7.8. Écran : Catégories

Cet écran permet de consulter les tâches selon leur thème.

Chaque catégorie est représentée par une case de couleur personnalisable.

Elle affiche son nom et le nombre de tâches actives.

Un clic sur une catégorie permet de consulter les tâches associées, avec possibilité de les trier par date, statut ou priorité.

Les catégories sont modifiables depuis cet écran.

Les tâches sans catégorie restent accessibles dans un groupe « Sans catégorie ».

### 7.9. Écran : Calendrier mensuel

Cet écran offre une vision globale des semaines à venir.

Il présente un calendrier mensuel classique.

Les journées comportant des tâches sont signalées par de petits points colorés ou un compteur discret.

Les informations affichées dans chaque case du calendrier doivent rester limitées afin de ne pas le rendre illisible.

Un clic sur une journée ouvre les tâches correspondantes dans la vue journalière.

Les week-ends, jours fériés et congés doivent être identifiables.

L'utilisatrice peut naviguer entre les mois et revenir au mois actuel.

Aucune synchronisation avec Outlook, Google Agenda ou un autre calendrier extérieur n'est prévue.

### 7.10. Écran : Tâches terminées

Cet écran rassemble toutes les tâches terminées.

Elles sont classées selon leur date effective de réalisation, de la plus récente à la plus ancienne.

L'utilisatrice doit pouvoir :

- Consulter les tâches terminées aujourd'hui.
- Consulter les tâches terminées cette semaine.
- Sélectionner une période personnalisée.
- Rechercher une ancienne tâche.
- Filtrer par catégorie ou priorité.
- Ouvrir une tâche et son historique.
- Rouvrir une tâche.
- Dupliquer une ancienne tâche.
- Supprimer une tâche.

Dans le planning, les tâches terminées ne doivent pas rester parmi les tâches actives.

Elles rejoignent une petite section repliable indiquant, par exemple, « Terminées aujourd'hui (5) ».

Cette section est repliée par défaut.

### 7.11. Recherche et filtres

Une fonction de recherche et une icône de filtre doivent être accessibles depuis les principales vues.

La recherche porte sur :

- Le titre.
- La description.
- Les commentaires.
- Le nom de la catégorie.
- Le contenu textuel de l'historique.

Les filtres disponibles comprennent :

- Le statut.
- La priorité.
- La catégorie.
- La date prévue.
- La date limite.
- La date de réalisation.
- Les tâches en retard.
- Les tâches sans date.
- Une période personnalisée.

Il doit être possible de combiner plusieurs filtres.

Exemple : afficher uniquement les suivis urgents de la catégorie Examens et notes prévus la semaine prochaine.

Le panneau de filtres doit rester fermé par défaut.

Un indicateur discret signale lorsque des filtres sont actifs.

Un bouton permet de réinitialiser tous les filtres.

La recherche générale doit permettre de retrouver une tâche même si celle-ci est prévue plusieurs semaines plus tard ou déjà terminée.

### 7.12. Écran : Ressources

Cet écran constitue une bibliothèque personnelle permettant d'accéder rapidement à des informations fréquemment utilisées dans le cadre professionnel.

Il comporte deux parties.

**Liens utiles**

L'utilisatrice peut enregistrer :

- Le nom du lien.
- Son adresse.
- Sa catégorie facultative.
- Une description facultative.
- Son statut de favori.

Exemples :

- Tableau de suivi des notes.
- Plateforme des conventions de stage.
- Intranet universitaire.
- Formulaires administratifs.

Un clic permet d'ouvrir le lien.

Un autre bouton permet de copier son adresse.

**Messages types**

L'utilisatrice peut enregistrer des modèles de courriels ou de messages.

Chaque message comprend :

- Un titre.
- Le contenu du message.
- Une catégorie facultative.
- Un objet de courriel facultatif.
- Un statut de favori.

Exemples :

- Relance d'un enseignant.
- Demande de pièces complémentaires.
- Réponse à un dossier étudiant incomplet.
- Confirmation de réception d'un document.

Un bouton « Copier » permet de copier intégralement le contenu du message sans avoir à le sélectionner manuellement.

Les messages doivent être repliés par défaut. Leur contenu complet s'affiche lorsqu'ils sont ouverts.

L'utilisatrice peut créer, modifier, supprimer, rechercher, classer et épingler ses ressources favorites.

Cet écran n'est pas une messagerie. Aucun envoi automatique de courriel n'est demandé.

### 7.13. Écran : Bilan hebdomadaire

Cet écran fournit une synthèse simple de la semaine de travail.

Il est composé de quatre grandes cases pastel cliquables.

| Indicateur | Contenu |
|---|---|
| Tâches terminées | Nombre de tâches finalisées pendant la semaine |
| Suivis effectués | Nombre de relances et vérifications enregistrées pendant la semaine |
| Tâches reportées | Nombre de tâches distinctes reprogrammées ou reportées pendant la semaine |
| Tâches en retard | Nombre de tâches non terminées présentant un retard |

Chaque case comporte un chiffre, un intitulé et une petite icône.

Exemple :

- 18 tâches terminées.
- 6 suivis effectués.
- 4 tâches reportées.
- 2 tâches en retard.

Aucune liste détaillée ne doit être affichée par défaut.

Un clic sur une case ouvre uniquement les tâches ou actions correspondant à cet indicateur.

Les chiffres doivent être calculés automatiquement à partir des informations et de l'historique des tâches.

Une même tâche ne doit pas être comptée plusieurs fois dans le compteur des tâches reportées lorsqu'elle a été reportée plusieurs fois dans la semaine.

En revanche, plusieurs relances effectuées sur une même tâche peuvent être comptabilisées comme plusieurs actions de suivi.

Les bilans des semaines précédentes doivent rester consultables.

Le vendredi après-midi, un accès discret au bilan hebdomadaire apparaît sur le planning.

Il ne doit pas prendre la forme d'une notification ou d'une fenêtre surgissante.

Le bilan de la semaine en cours reste accessible à tout moment.

Les tâches réalisées spontanément et non enregistrées dans l'application ne sont pas comptabilisées. Le bilan ne prétend donc pas représenter l'intégralité de l'activité professionnelle de l'utilisatrice.

### 7.14. Écran : Paramètres

L'écran Paramètres permet de gérer :

**Apparence**

- Le mode de coloration des tâches.
- La palette générale.
- Le mode compact ou normal.
- La vue affichée à l'ouverture.

**Organisation du travail**

- Les jours travaillés.
- Les jours fériés.
- Les congés.
- Les absences.
- Les récurrences suspendues.

**Catégories**

- Création.
- Modification.
- Suppression.
- Personnalisation des couleurs.

**Sécurité et données**

- Modification du code PIN.
- Verrouillage de l'application.
- Sauvegarde manuelle.
- Configuration des sauvegardes automatiques.
- Emplacement des sauvegardes autorisées.
- Consultation de la dernière sauvegarde réussie.
- Restauration des données.
- Corbeille.

Les paramètres choisis doivent être conservés après la fermeture de l'application.

---

## 8. Parcours types

### 8.1. Programmer une relance auprès d'enseignants

Le 10 décembre, l'utilisatrice envoie des demandes à plusieurs enseignants.

Elle souhaite vérifier les réponses reçues le lundi 21 décembre.

1. Elle clique sur « Nouvelle tâche ».
2. Elle écrit « Suivi mails enseignants ».
3. Elle sélectionne le statut Suivi.
4. Elle clique sur le champ Date prévue.
5. Le calendrier s'ouvre immédiatement.
6. Elle sélectionne le 21 décembre.
7. Elle choisit éventuellement une catégorie.
8. Elle crée la tâche.

La tâche apparaît dans le planning du 21 décembre et dans la vue Suivis.

Le 21 décembre, elle vérifie son tableau et constate que certains enseignants n'ont pas répondu.

9. Elle relance les enseignants concernés.
10. Elle clique sur « Relance effectuée ».
11. Elle ajoute éventuellement le commentaire « Trois enseignants manquants ».
12. Elle sélectionne une nouvelle date de vérification.

La tâche est déplacée sans perdre son historique.

Lorsque toutes les réponses sont reçues, elle coche la tâche pour la terminer.

### 8.2. Reporter un appel étudiant

Le lundi matin, l'utilisatrice doit appeler un étudiant.

1. Elle crée la tâche « Appeler l'étudiant — dossier de stage ».
2. Elle sélectionne le lundi matin.
3. Elle tente de joindre l'étudiant.
4. Celui-ci ne répond pas.
5. Elle fait glisser la case du matin vers l'après-midi.

La date reste identique, mais le moment de la journée est modifié.

Si l'étudiant ne répond toujours pas dans l'après-midi :

6. Elle fait glisser la tâche vers le mardi matin.

Une fois l'étudiant joint et la démarche terminée, elle coche la case.

La tâche rejoint les tâches terminées du mardi.

### 8.3. Programmer une tâche récurrente

Pendant plusieurs semaines, l'utilisatrice doit actualiser un tableau tous les lundis.

1. Elle crée une tâche « Mettre à jour le tableau de suivi ».
2. Elle ouvre les informations complémentaires.
3. Elle sélectionne une récurrence hebdomadaire.
4. Elle choisit le lundi matin.
5. Elle renseigne une date de début.
6. Elle renseigne éventuellement une date de fin.
7. Elle valide la programmation.

Une occurrence apparaît automatiquement chaque lundi concerné.

Lorsqu'elle termine la tâche d'un lundi, les suivantes restent programmées.

Pendant une période de congés, elle peut suspendre la récurrence sans supprimer son historique.

### 8.4. Gérer une demande urgente

Un étudiant transmet une demande urgente concernant son dossier administratif.

1. L'utilisatrice crée une tâche « Traiter le dossier étudiant n°125 ».
2. Elle sélectionne la priorité Urgente.
3. Elle choisit la date d'aujourd'hui.
4. Elle renseigne éventuellement une date limite.
5. Elle affecte une catégorie.

La tâche apparaît dans le planning et dans la vue Priorités.

Si la résolution nécessite une réponse extérieure :

6. Elle clique sur « Suivre ».
7. Elle choisit une date de vérification.

La tâche passe en suivi tout en conservant sa priorité urgente.

### 8.5. Planifier ultérieurement une tâche

L'utilisatrice souhaite réorganiser un tableau, mais ne sait pas quand elle aura le temps.

1. Elle crée la tâche « Réorganiser le tableau administratif ».
2. Elle laisse la date vide.
3. Elle sélectionne éventuellement une priorité faible.

La tâche apparaît dans l'espace À planifier.

Quelques jours plus tard :

4. Elle ouvre cet espace.
5. Elle fait glisser la case vers le jeudi après-midi.

La date et la demi-journée sont renseignées automatiquement.

La tâche disparaît de l'espace À planifier.

### 8.6. Consulter le bilan du vendredi

Le vendredi après-midi, l'utilisatrice souhaite vérifier l'avancement de sa semaine.

1. Elle ouvre l'écran Bilan.
2. Elle consulte les quatre compteurs.
3. Elle clique sur « Tâches terminées » pour consulter les actions réalisées.
4. Elle revient au bilan.
5. Elle clique sur « Tâches en retard ».
6. Elle examine les dossiers restant à traiter.
7. Elle reprogramme éventuellement certaines tâches pour la semaine suivante.

Les autres listes restent masquées tant qu'elle ne clique pas sur les compteurs correspondants.

---

## 9. Règles et cas particuliers

### 9.1. Tâche sans date

Une tâche ayant le statut À faire peut ne pas avoir de date.

Elle apparaît alors dans l'espace À planifier, ainsi que dans les vues Priorités et Catégories correspondantes.

Elle reste accessible par la recherche.

Elle ne doit pas être considérée comme en retard du seul fait qu'elle n'a pas de date prévue.

Une éventuelle date limite reste néanmoins prise en compte.

### 9.2. Suivi sans date

Une tâche ayant le statut Suivi doit obligatoirement comporter une date de vérification.

Si l'utilisatrice tente de créer un suivi sans date, le calendrier doit s'ouvrir et lui demander de sélectionner une date.

Le passage en suivi n'est validé qu'après cette sélection.

### 9.3. Date prévue dans le passé

Si une tâche est créée avec une date passée, l'application doit permettre cet enregistrement après avoir signalé la situation.

La tâche apparaît parmi les tâches en retard.

Il ne faut pas la déplacer silencieusement vers une autre date.

### 9.4. Date prévue dépassée

Une tâche active dont la date prévue est dépassée est considérée comme en retard de planification.

Elle réapparaît au prochain jour travaillé sans modification automatique de sa date prévue.

Une petite indication permet de connaître sa date d'origine.

### 9.5. Date limite dépassée

Une tâche non terminée dont la date limite est dépassée doit être identifiable par un contour rouge pastel et une petite icône explicite.

Ce signalement doit rester visible quel que soit le mode de coloration sélectionné.

Le dépassement d'une date limite ne modifie pas automatiquement la priorité de la tâche.

### 9.6. Date prévue postérieure à la date limite

Si l'utilisatrice programme une tâche après sa date limite, l'application doit signaler cette incohérence.

Elle peut toutefois confirmer son choix si elle le souhaite.

L'application ne modifie pas silencieusement les dates.

### 9.7. Programmation un jour non travaillé

Si l'utilisatrice sélectionne un week-end, un jour férié ou un jour de congé, l'application doit signaler qu'il s'agit d'un jour non travaillé.

Elle doit proposer le prochain jour travaillé.

Une programmation exceptionnelle sur un jour non travaillé peut être autorisée après confirmation.

### 9.8. Report pendant les congés

Une tâche non terminée ne doit pas être reportée automatiquement sur une journée de congé.

Elle réapparaît au premier jour travaillé suivant.

Sa date limite initiale est conservée.

Si une date limite intervient pendant les congés, l'application doit pouvoir la signaler avant le départ lorsqu'elle est proche.

### 9.9. Tâche récurrente non réalisée

Une occurrence non réalisée ne doit pas être supprimée lorsque l'occurrence suivante arrive.

Les deux occurrences restent indépendantes.

L'ancienne occurrence reste identifiable comme étant en retard.

L'utilisatrice peut terminer, reporter ou supprimer individuellement une occurrence.

### 9.10. Récurrence un jour non travaillé

Lorsqu'une occurrence est prévue pendant un jour non travaillé, l'application doit appliquer la règle définie pour cette récurrence.

La règle recommandée est le report au prochain jour travaillé, sauf suspension programmée.

Si plusieurs occurrences aboutissent au même jour, elles ne doivent pas être fusionnées ou supprimées automatiquement.

L'utilisatrice doit pouvoir les identifier et décider de leur traitement.

### 9.11. Réouverture d'une tâche terminée

L'utilisatrice doit pouvoir rouvrir une tâche terminée.

Elle choisit son nouveau statut et éventuellement une nouvelle date.

Si elle choisit Suivi, la date est obligatoire.

L'historique de la première finalisation est conservé.

La tâche redevient visible dans les vues actives.

### 9.12. Duplication

L'utilisatrice doit pouvoir dupliquer une tâche existante.

La nouvelle tâche reprend :

- Le titre.
- La description.
- La catégorie.
- La priorité.
- Éventuellement les sous-tâches, remises à zéro.

Elle ne reprend pas l'historique ni la date de réalisation de la tâche d'origine.

Son statut initial est À faire.

L'utilisatrice peut choisir une nouvelle date ou la conserver dans l'espace À planifier.

La duplication ne doit pas modifier la tâche d'origine.

### 9.13. Suppression accidentelle

Une tâche supprimée est placée dans une corbeille.

Elle y reste pendant 30 jours.

L'utilisatrice peut la restaurer avec son historique et ses informations.

Une tâche restaurée dont la date est dépassée réapparaît parmi les tâches en retard.

La suppression définitive doit demander une confirmation.

### 9.14. Annulation d'une manipulation

Après les actions susceptibles d'être effectuées par erreur, l'application doit proposer une option temporaire « Annuler ».

Cela concerne notamment :

- La finalisation.
- La suppression.
- Le déplacement.
- Le report.
- Le changement de statut.

L'annulation doit rétablir les informations précédentes.

Une action annulée ne doit pas fausser les statistiques du bilan.

### 9.15. Fermeture de l'application

La fermeture de l'application ne doit pas entraîner de perte des modifications.

Lors de la prochaine ouverture :

- Les données sont restaurées.
- Les paramètres sont conservés.
- Les récurrences sont actualisées.
- Les tâches en retard réapparaissent correctement.
- Les jours non travaillés sont pris en compte.

Le code PIN doit être demandé à l'ouverture si la protection est activée.

### 9.16. Panne ou changement d'ordinateur

L'utilisatrice doit pouvoir réinstaller l'application sur un nouvel ordinateur autorisé et restaurer ses données à partir d'une sauvegarde.

La restauration doit récupérer l'intégralité des informations sauvegardées.

Une restauration susceptible de remplacer des données existantes doit demander une confirmation.

Une sauvegarde locale située sur l'ordinateur ne doit pas être présentée comme suffisante pour protéger les données en cas de perte totale de celui-ci.

### 9.17. Conservation des bilans

Les bilans précédents doivent refléter les actions réellement effectuées pendant les semaines correspondantes.

Une modification ultérieure du titre ou de la catégorie d'une tâche ne doit pas supprimer les anciennes actions de son historique.

La réouverture d'une tâche ne doit pas effacer le fait qu'elle avait été terminée auparavant.

Il est recommandé de calculer les retards des semaines passées selon la situation existant à la fin de la semaine concernée.

### 9.18. Absence de résultats

Lorsqu'aucune tâche ne correspond à une recherche ou à un filtre, l'application doit afficher un message simple.

Exemple : « Aucune tâche ne correspond à ces critères. »

Une journée vide doit rester identifiable comme disponible.

Elle doit permettre la création ou le dépôt d'une nouvelle tâche.

---

## 10. Version 1 / Plus tard

### 10.1. Première version

La première version doit comprendre :

- Application installée sur ordinateur.
- Fonctionnement hors connexion.
- Accès par code PIN.
- Enregistrement automatique.
- Sauvegardes locales.
- Sauvegarde externe sur un espace professionnel autorisé.
- Restauration des données.
- Création et modification rapide des tâches.
- Trois statuts.
- Trois niveaux de priorité.
- Catégories personnalisables.
- Tâches sans date.
- Espace À planifier.
- Dates prévues et dates limites.
- Organisation par demi-journée.
- Gestion des suivis.
- Action Relance effectuée.
- Historique automatique et commentaires.
- Planning hebdomadaire.
- Vue journalière agrandie.
- Vue verticale.
- Calendrier mensuel.
- Glisser-déposer.
- Reports manuels et affichage automatique des tâches en retard.
- Gestion des week-ends et jours fériés.
- Gestion des congés et absences.
- Tâches récurrentes.
- Vue Priorités.
- Vue Suivis.
- Vue Catégories.
- Vue Tâches terminées.
- Recherche et filtres combinables.
- Bibliothèque de liens utiles.
- Bibliothèque de messages types.
- Favoris et copie rapide des ressources.
- Bilan hebdomadaire.
- Consultation des anciens bilans.
- Réouverture et duplication des tâches.
- Corbeille.
- Annulation des actions accidentelles.
- Personnalisation des couleurs.
- Menu latéral rétractable.
- Mode compact facultatif.

### 10.2. Fonctionnalités à envisager ultérieurement

Les fonctionnalités suivantes ne sont pas prioritaires :

- Application mobile.
- Synchronisation entre plusieurs appareils.
- Export des tâches vers Excel.
- Export des bilans vers PDF.
- Archivage avancé.
- Ajout de pièces jointes.
- Gestion plus élaborée des sous-tâches.
- Personnalisation graphique avancée.

L'ajout de ces fonctionnalités ne doit pas être nécessaire au bon fonctionnement de la première version.

Les sous-tâches simples peuvent être intégrées dès la première version si elles ne compliquent pas significativement le développement ou l'interface.

---

## 11. Apparence

### 11.1. Identité visuelle

L'apparence de l'application est une exigence importante du projet.

Elle doit évoquer une jolie papeterie pastel, un carnet d'organisation ou un agenda moderne, plutôt qu'un logiciel administratif traditionnel.

L'interface doit être :

- Douce.
- Lumineuse.
- Fraîche.
- Colorée.
- Épurée.
- Aérée.
- Élégante.
- Immédiatement compréhensible.

L'application doit être agréable à consulter pendant une journée entière de travail.

L'esthétique ne doit cependant jamais se faire au détriment de la lisibilité ou de la rapidité d'utilisation.

### 11.2. Palette principale

La palette retenue est une palette de pastels lumineux.

Les couleurs ne doivent pas être trop grisées, ternes, sombres ou désaturées.

| Usage ou couleur | Référence |
|---|---|
| Fond général — crème lumineuse | #FFFDF5 |
| Menu latéral — crème rosée | #FBF3EE |
| Boutons principaux — rose tendre | #F6CFE0 |
| Rose pétale | #FCE3EB |
| Rose bonbon | #F9D5E4 |
| Lilas léger | #EEE3FC |
| Bleu ciel | #DDEFFC |
| Bleu glacier | #E1F5F8 |
| Vert menthe | #DFF5E5 |
| Vert pomme pâle | #ECF5D6 |
| Jaune vanille | #FFF3C9 |
| Orange abricot | #FFE5D0 |
| Texte principal | #51464A |

Les couleurs doivent être mates, lumineuses et suffisamment distinctes les unes des autres.

Le rose tendre constitue la couleur principale de l'interface.

Le vert est utilisé uniquement dans des nuances pâles et fraîches.

Aucune grande surface de vert foncé, de kaki ou de couleur sombre n'est souhaitée.

Le fond général doit être très clair, légèrement crème, mais pas blanc pur.

Les textes et les icônes doivent présenter un contraste suffisant avec les fonds pastel.

### 11.3. Modes de coloration des tâches

L'utilisatrice doit pouvoir choisir librement entre trois modes dans les paramètres.

**Mode 1 — Couleur par catégorie**

Chaque catégorie dispose d'une couleur personnalisable.

Les tâches appartenant à la même catégorie utilisent la même couleur.

Les statuts et priorités sont indiqués par de petites icônes ou indications discrètes.

**Mode 2 — Couleur par priorité**

Proposition initiale :

- Urgente : rose bonbon.
- Modérée : jaune vanille.
- Faible : vert menthe.

La catégorie peut être indiquée par une petite étiquette.

**Mode 3 — Couleur par statut**

Proposition initiale :

- À faire : bleu ciel.
- Suivi : lilas léger.
- Terminée : vert menthe.

Le changement de mode modifie uniquement l'apparence des tâches.

Il ne modifie ni leur catégorie, ni leur priorité, ni leur statut.

Les indicateurs de retard et de dépassement d'échéance doivent rester compréhensibles dans les trois modes.

La couleur ne doit jamais être le seul moyen d'identifier une information importante.

### 11.4. Forme des éléments

Les tâches sont présentées dans des cases rectangulaires aux coins généreusement arrondis.

Les boutons et fenêtres utilisent également des formes arrondies.

Les bordures doivent être fines et les ombres légères, voire presque imperceptibles.

Il faut éviter :

- Les contours noirs épais.
- Les tableaux administratifs rigides.
- Les couleurs agressives.
- Les ombres prononcées.
- Les grands blocs blancs.
- Les décorations trop nombreuses.
- Les accumulation de textes et de boutons.

Les cases doivent pouvoir s'adapter à leur contenu tout en conservant une taille lisible.

### 11.5. Hiérarchie des informations

L'une des règles fondamentales de l'application est :

**Les informations doivent être disponibles sans être systématiquement affichées.**

Une tâche peut contenir de nombreuses informations, mais sa case doit rester légère.

Par conséquent :

- Les descriptions sont visibles à l'ouverture d'une tâche.
- L'historique est replié par défaut.
- Les filtres sont repliés par défaut.
- Les détails des bilans sont accessibles uniquement par clic.
- Les informations complémentaires de création sont masquées par défaut.
- Les actions secondaires sont regroupées dans de petits menus.
- Les informations déjà présentes dans le contexte de la vue ne sont pas répétées.

### 11.6. Adaptation aux journées chargées

L'interface doit rester exploitable lorsqu'une journée comporte beaucoup de tâches.

La multiplication des tâches ne doit pas entraîner une réduction excessive de la taille des cases ou des textes.

Les espaces du planning s'agrandissent automatiquement.

Le défilement vertical, les en-têtes fixes, les demi-journées rétractables et la vue journalière agrandie doivent permettre de conserver une organisation claire.

### 11.7. Références visuelles

L'application existante créée avec Claude constitue une référence pour :

- La simplicité générale.
- La disposition des tâches sous forme de cases.
- Les coins arrondis.
- Les couleurs douces.
- La séparation des journées.
- Le caractère épuré de l'interface.

Les maquettes élaborées pendant la préparation de ce cahier des charges constituent également des références de disposition.

Elles ne doivent cependant pas être reproduites à l'identique lorsqu'elles présentent des éléments abandonnés ou modifiés au cours des échanges.

La dernière palette lumineuse décrite dans la section 11.2 fait foi pour les couleurs.

Les fonctionnalités et règles écrites dans le présent document priment sur les détails illustratifs des anciennes maquettes.

---

## 12. Questions encore ouvertes

Les fonctionnalités principales ont été définies. Les points suivants concernent essentiellement des arbitrages secondaires ou des conditions matérielles à vérifier.

### 12.1. Autorisation d'installation sur l'ordinateur professionnel

**Question :** l'établissement autorise-t-il l'installation d'une application personnelle de gestion des tâches sur l'ordinateur professionnel ?

**Recommandation :** vérifier ce point avant le développement ou, au minimum, avant la livraison définitive de l'application.

### 12.2. Emplacement de la sauvegarde externe

**Question :** quel espace de stockage professionnel peut recevoir les sauvegardes ?

**Recommandation :** utiliser un espace de stockage sauvegardé et autorisé par l'établissement. Ne pas envoyer automatiquement les données professionnelles vers une adresse de messagerie personnelle.

Une liaison à la messagerie n'est pas indispensable pour assurer la récupération des données après une panne.

### 12.3. Fréquence des sauvegardes

**Question :** à quelle fréquence effectuer les sauvegardes automatiques ?

**Recommandation :** sauvegarde locale quotidienne, sauvegarde externe quotidienne lorsque cela est possible, conservation de plusieurs versions récentes et possibilité de sauvegarder manuellement à tout moment.

L'enregistrement des modifications dans l'application reste immédiat.

### 12.4. Protection et verrouillage

**Question :** après combien de temps d'inactivité l'application doit-elle se verrouiller ?

**Recommandation :** prévoir un verrouillage après 15 minutes d'inactivité, configurable ou désactivable selon les règles de sécurité applicables.

Prévoir également une procédure sécurisée de récupération ou de restauration en cas d'oubli du code PIN.

### 12.5. Catégories multiples

**Question :** une tâche peut-elle appartenir à plusieurs catégories ?

**Recommandation :** limiter la première version à une catégorie principale facultative. Cela rend les couleurs, les tris et les filtres plus simples à comprendre.

### 12.6. Sous-tâches

**Question :** faut-il intégrer les sous-tâches dès la première version ?

**Recommandation :** si leur ajout est simple, prévoir une petite liste d'étapes à cocher dans la fiche détaillée. Reporter les sous-tâches complexes, dotées de leurs propres échéances et récurrences, à une version ultérieure.

### 12.7. Choix du mode de coloration initial

**Question :** quel mode de coloration utiliser lors de la première ouverture ?

**Recommandation :** commencer par les couleurs par catégorie, puis permettre à l'utilisatrice de tester librement les deux autres modes.

### 12.8. Gestion des récurrences pendant les congés

**Question :** faut-il reporter ou ignorer les occurrences prévues pendant une absence ?

**Recommandation :** permettre de choisir, lors de la programmation de la récurrence, entre le report au prochain jour travaillé et la suspension pendant les absences.

Le report constitue le comportement par défaut recommandé.

### 12.9. Récurrences mensuelles

**Question :** que faire lorsqu'une récurrence est programmée le 31 du mois et que le mois concerné ne comporte pas 31 jours ?

**Recommandation :** programmer l'occurrence au dernier jour du mois, puis appliquer les règles relatives aux jours non travaillés.

### 12.10. Calcul du bilan hebdomadaire

**Question :** comment comptabiliser précisément les tâches terminées plusieurs fois après réouverture et les retards des semaines précédentes ?

**Recommandation :**

- Compter une tâche une seule fois parmi les tâches terminées d'une même semaine.
- Compter chaque action de relance ou de vérification effectivement enregistrée.
- Compter une tâche une seule fois parmi les tâches reportées d'une même semaine.
- Calculer les retards de la semaine en cours selon la situation actuelle.
- Calculer les retards des semaines précédentes selon la situation à leur clôture.
- Conserver les événements nécessaires dans l'historique.

### 12.11. Heure d'apparition du bilan du vendredi

**Question :** à partir de quelle heure proposer l'accès au bilan ?

**Recommandation :** à partir de 15 heures, avec possibilité d'ajuster cette heure dans les paramètres.

Si le vendredi n'est pas travaillé, proposer l'accès lors du dernier jour travaillé de la semaine.

### 12.12. Durée de conservation des anciennes tâches

**Question :** faut-il supprimer ou archiver automatiquement les tâches anciennes ?

**Recommandation :** ne prévoir aucune suppression automatique des tâches terminées dans la première version, sous réserve des règles de conservation des données professionnelles applicables.

L'archivage avancé pourra être ajouté ultérieurement.

---

**Exigence générale du projet :**

L'application doit avant tout être rapide, agréable et simple à utiliser. Le nombre de fonctionnalités disponibles ne doit jamais se traduire par une surcharge de l'écran principal.

L'utilisatrice doit pouvoir créer une tâche en quelques secondes, la déplacer naturellement, la transformer facilement en suivi et consulter immédiatement son organisation des prochains jours.

Les informations détaillées doivent rester accessibles à la demande, sans encombrer le quotidien.