<!-- SPDX-License-Identifier: Apache-2.0 -->

# Recette de la console et des appareils

## Parcours de référence

La console Bootstrap de MeshCentral ouvre « My Devices » après connexion sur
une session neuve. Le filtre textuel et le filtre d’état réduisent les appareils
affichés. Le nom d’un appareil ouvre sa fiche « General ». Le bouton Retour
revient à la vue précédente et conserve le filtre si cette vue est la liste.
Les variantes Colonnes et Liste, les groupes, les tris, les sélections et les
actions disponibles dépendent des réglages et des données de la session.

Le lot s’applique au gabarit Bootstrap `default3`, sélectionnable sur l’instance
de test avec `?sitestyle=3`. La navigation conserve les modes latéral et empilé
de MeshCentral. Le lot utilise les composants, les icônes et les polices système
déjà présents. Impeccable a servi de référence de conception. Les ajouts
sont sous Apache-2.0. [Impeccable](https://github.com/pbakaus/impeccable)

## Critères réutilisables

Préparer un compte opérateur sur une instance isolée avec au moins deux appareils
fictifs aux noms distincts, dont un est hors ligne. Pour la couverture des droits,
préparer aussi un compte limité à un sous-ensemble des appareils et des actions.

| Étape | Résultat observable |
| --- | --- |
| Ouvrir la console authentifiée | La liste apparaît et la navigation signale la section courante. Les rubriques reflètent les droits du compte. |
| Saisir une partie d’un nom puis combiner avec le filtre d’état | Les résultats correspondent aux deux filtres. Les préfixes et opérateurs de recherche existants, par exemple `g:`, `t:`, `and` et `!`, gardent leur sens. |
| Rechercher un nom absent puis effacer la recherche | Le message d’absence de résultat propose une action utilisable au clavier. Effacer le texte rend la main au champ et conserve le filtre d’état. |
| Activer le nom d’un appareil | « General » identifie l’appareil et son groupe. Le statut hors ligne est lisible en texte. Un appareil local sans agent garde le traitement des appareils locaux. |
| Comparer les commandes avec le compte limité | Les appareils accessibles, les sous-onglets et les actions d’édition ou d’assistance suivent les droits existants. Ouvrir « General » laisse les actions d’assistance en attente d’une commande explicite. |
| Utiliser Retour | La liste affiche le même filtre et le même type de vue. Le focus revient au champ de recherche de la vue. |
| Parcourir à 1 280 px puis à 520 px | La navigation, la liste et la fiche restent dans la largeur disponible. Les noms et leur focus sont visibles dans le tableau. Si des colonnes supplémentaires dépassent, le défilement reste dans le tableau. Les onglets d’appareil restent accessibles. |
| Répéter les activations au clavier | Tab et Maj+Tab suivent l’ordre des commandes. Entrée ouvre le lien d’un appareil. Entrée et Espace activent les boutons natifs. Le focus reste visible. |
| Mesurer les couleurs rendues | Le texte courant retouché atteint 4,5:1 et le contour de focus mesuré atteint 3:1 contre la surface adjacente. |

## Interfaces à conserver pour la phase Rust

- `go()`, `gotoDevice()` et `goBack()` pilotent la présentation et reprennent
  les identifiants d’appareil et de groupe, la vue courante et la pile de retour.
- `onDeviceSearchChanged()` synchronise le texte de recherche entre les modes de
  liste. `onSearchInputChanged()` calcule les résultats affichés et la requête
  `nodes` conserve sa forme pour le filtrage côté serveur.
- `GetMeshRights()` et `GetNodeRights()` alimentent les conditions d’affichage à
  partir de la session et des données du serveur. Les vérifications du serveur
  restent l’autorité pour chaque commande.
- L’ouverture de la fiche réutilise les requêtes existantes d’alimentation de la
  vue, dont `powertimeline`, `lastconnect`, `getsysinfo`, `getNotes` et
  `deviceShares`. Les commandes d’assistance gardent leurs points d’entrée et
  les règles de consentement de MeshCentral.

## Base technique

Révision locale `67aff175f6d1093b1a81f8e9230607854d3fbaa6` sur `master`.
Le dépôt officiel est `upstream` et sa branche par défaut est `master`.
Le dossier Git en lecture seule a bloqué le fetch et la création de
`codex/web-navigation-devices`. Les changements sont dans le workspace.

## Vérification du lot

- Sous Windows, `git diff --check` et
  `node translate/translate.js check views/default3.handlebars` ont abouti.
  Le traducteur a relevé 2 730 chaînes.
- Edge en mode sans interface, avec un profil temporaire, a exécuté la recette
  sur MeshCentral 1.3.1 en local. Le jeu de test contient trois appareils fictifs
  dans deux groupes. La navigation principale au clavier, la recherche par nom,
  l’ouverture de la fiche par Entrée, le retour par Espace, la conservation du
  filtre et son effacement au clavier ont abouti.
- Le rendu en Colonnes et la fiche ont été inspectés à 1 280 et 520 px. Les
  textes échantillonnés en thème clair ont obtenu de 6,41:1 à 14,02:1.
  Le focus du champ de recherche a obtenu 5,66:1. En thème sombre, sur la liste,
  le nom et le statut d’appareil ont obtenu 9,88:1 et 9,33:1.

### Complément avec un compte restreint

- Une passe Edge sur l’instance locale a couvert le mode Liste et le thème
  sombre à 1 280 et 520 px. Le compte sans droits d’administration du site
  avait le droit de consulter l’inventaire d’un seul groupe sur les deux
  groupes fictifs. Seuls ses deux appareils apparaissaient. L’onglet Details
  était accessible. Les onglets Desktop, Terminal, Files et Console ainsi que
  le renommage et les actions d’administration de l’appareil étaient masqués.
- Le filtre Offline s’est combiné avec `g:Offline and Lyon`. La recherche
  visant le groupe hors périmètre a affiché le résultat vide. L’effacement au
  clavier a conservé le filtre d’état. Entrée a ouvert la fiche de l’appareil
  et Espace a ramené à la liste en conservant le mode, les deux filtres et le
  focus dans la recherche.
- À 520 px, la première colonne comprimait le lien de l’appareil jusqu’à
  masquer son nom. La correction réserve la place du nom et réduit les
  marges décoratives. La reprise ciblée a confirmé que les deux noms
  fictifs restaient lisibles, que le focus du lien était visible et que les
  colonnes supplémentaires défilaient à l’intérieur de la liste.
- En thème sombre, les textes échantillonnés dans la liste et la fiche ont
  obtenu au moins 7,43:1. Le contour de focus de Retour a obtenu 12,75:1.

### Contraste de l’en-tête du tableau de puissance

Le contrôle ciblé dans Edge, à 1 280 et 520 px, a mesuré un contraste de
1,78:1 avant correction et de 11:1 après correction pour les deux libellés
et l’icône de téléchargement en thème sombre. La comparaison des styles
calculés a confirmé le même rendu des lignes du tableau avec et sans le
correctif, ainsi que le même rendu de l’en-tête en thème clair.

## Console 2026 et accès par URL

Avant ce lot, ouvrir une fiche remplaçait la liste et plaçait les onglets
d’appareil dans la barre supérieure. La console Bootstrap affiche maintenant
la fiche à côté de la liste à partir de 1 120 px en mode Colonnes ou Liste,
sur un écran de bureau. Les onglets Général, Événements et Détails utilisent
leurs panneaux MeshCentral existants. Le bouton « Open full page » agrandit
la fiche. Sur mobile, la fiche occupe d’emblée la largeur de la console.
Les outils de session et les liens directs continuent d’ouvrir leur panneau
dédié. La navigation de bureau affiche les libellés et le tableau distingue
la sélection et la connectivité.

Ajouter `"webUiV2": true` à l’objet du domaine existant dans
`meshcentral-data/config.json`, généralement `domains[""]`, puis redémarrer
MeshCentral. L’option est illustrée dans `sample-config-advanced.json`.

- Sur le même domaine, `/` ouvre par défaut la console historique et
  `/v2` ouvre la console Bootstrap. `/v2/` redirige vers `/v2`.
  Les liens existants avec `?sitestyle=3` restent valides.
- Les deux adresses utilisent les mêmes comptes, listes d’appareils, droits,
  cookies de session et préférences. Les ressources et `control.ashx`
  restent à la racine du domaine. Le proxy doit transmettre `/v2` à
  l’instance MeshCentral existante.
- Les domaines qui laissent l’option désactivée continuent à sélectionner
  leur interface selon leurs réglages habituels. Un domaine à chemin qui
  porte déjà l’identifiant `v2` garde ce chemin.

### Critères complémentaires

| Étape | Résultat observable |
| --- | --- |
| Ouvrir `/v2/` sans session et se connecter | L’adresse devient `/v2` et le formulaire utilise l’authentification du domaine. |
| Filtrer la liste sur un écran large et ouvrir un appareil au clavier | La liste reste visible et filtrable, la sélection est signalée et le focus atteint le titre de la fiche. |
| Changer d’onglet avec un compte restreint | Les onglets autorisés restent accessibles dans la fiche latérale et les outils réservés suivent les droits existants. |
| Agrandir la fiche puis revenir | La liste retrouve le mode, le filtre de texte, le filtre d’état et le focus de recherche. |
| Alterner entre `/v2` et `/` | La session du même compte, ses droits et ses filtres sont repris par les deux interfaces. |
| Ouvrir la fiche sur mobile et revenir | La fiche prend la largeur de l’écran et le retour restitue la liste filtrée. |

### Résultat de la recette 2026

- Sur MeshCentral 1.3.1 en local, Edge a affiché le formulaire de connexion
  après redirection de `/v2/` vers `/v2`. À 1 280 px, le compte restreint
  a ouvert la fiche latérale au clavier, affiné les résultats pendant que
  la fiche était ouverte, puis utilisé les onglets Détails et Événements.
  Les onglets d’assistance réservés étaient masqués. L’agrandissement et le
  retour ont préservé le mode Liste, les deux filtres et le focus.
- Le premier passage vers la console historique a révélé une erreur de
  syntaxe JavaScript dans un message de compatibilité. Après correction,
  la reprise ciblée a validé les deux bascules d’interface avec le même
  compte et les mêmes filtres. Le domaine témoin à chemin sans l’option a
  répondu 404 à sa route `v2`.
- En émulation tactile à 390 px, la fiche et la barre d’onglets ont occupé
  les 390 px disponibles. Le retour a réaffiché les résultats avec les
  filtres conservés. Le contraste du texte échantillonné sur la navigation,
  la sélection et l’état a dépassé 4,5:1.
- La syntaxe de `webserver.js`, le JSON des deux fichiers de configuration,
  le contrôle de traduction des deux gabarits et `git diff --check` ont été
  vérifiés sous Windows. La recette concerne l’instance locale et son
  authentification intégrée.

### Recette du lot préparé depuis upstream

Sur `7d52d950` sous Windows, le lot `web-ui-v2` a modifié uniquement
`webserver.js` parmi les sources upstream. Il a généré
`default3-v2.handlebars` à part, ainsi que ses variantes française et
minifiées avec le traducteur MeshCentral. Le contrôle de préparation a
accepté la base propre et la copie déjà préparée.

Dans Edge, la première tentative s’est arrêtée avant l’ouverture du
navigateur pendant la signature initiale des agents de l’instance de test.
La recette relancée après le premier démarrage a vérifié le parcours
avec le compte restreint et l’authentification MeshCentral intégrée.

- `/v2/` redirige vers `/v2` et présente le formulaire de connexion.
  Le domaine témoin sans `webUiV2` renvoie 404 sur sa route `v2`.
- À 1 280 px en mode Liste, le clavier ouvre la fiche latérale et place
  le focus sur son titre. Les filtres restent modifiables et les onglets
  réservés suivent les droits existants. L’agrandissement et le retour
  préservent le mode, les filtres et le focus.
- Les boutons de bascule entre les deux adresses retrouvent le même compte
  et les mêmes filtres. À 390 px en émulation tactile, la fiche occupe
  toute la largeur et son bouton de retour restaure la liste filtrée.
- Les contrastes mesurés étaient de 8,32:1 pour la navigation active,
  7,44:1 pour l’appareil sélectionné et 6,41:1 pour l’état de la fiche.
  La recette n’a relevé aucune exception JavaScript.

### Paquet npm officiel 1.3.1

Le ZIP de correction accompagne le premier lot `web-ui-v2`. Sur le paquet
officiel `meshcentral@1.3.1`, le contrôle d’origine échouait sur le contexte
de la colonne Connectivité. Le correctif utilise le contexte commun aux
deux gabarits et sélectionne un patch serveur adapté au paquet npm.

- Le contrôle de préparation a accepté le paquet npm intact, sa copie
  préparée et la branche du fork sur `7d52d950`. Le paquet d’origine a été
  vérifié avec la somme d’intégrité publiée par npm.
- Le contrôle de syntaxe serveur et la génération des variantes minifiée
  et française ont abouti. Parmi les fichiers du paquet npm, seul
  `webserver.js` a été modifié. La console 2026 est générée séparément.
- Dans Edge sous Windows, le compte restreint s’est connecté depuis `/v2`
  et a retrouvé la même session et les mêmes filtres après bascule vers `/`
  puis retour. La fiche latérale s’est ouverte au clavier à 1 280 px.
  À 390 px, la fiche et ses onglets occupaient toute la largeur. La recette
  n’a relevé aucune exception JavaScript.

L’authentification de cette recette était celle intégrée à MeshCentral.

### Activation sur mc.sdic.ch

Le 24 novembre 2026, le contrôle de préparation et l’installation du lot
npm ont abouti. La première tentative d’accès à `/v2` a renvoyé 404 car
`webUiV2` figurait dans `settings`. Après déplacement de l’option
`"webUiV2": true` dans `domains[""]` et redémarrage de MeshCentral,
l’exploitant a confirmé la redirection `307` de `/v2/` vers `/v2` et
l’accès à la console 2026. La recette détaillée avec le compte restreint
correspond à l’instance de test locale décrite ci-dessus.

### Réapplication depuis Git

Le lot réuni a été appliqué avec `git am` sur une copie de `7d52d950`.
Le contrôle de préparation depuis un checkout Windows en CRLF a accepté
cette révision et le paquet npm officiel 1.3.1. La lecture des patchs
convertit leurs fins de ligne en LF avant de les transmettre à Git.

### En-tête, pied de page et actions de groupe sur `/v2`

Le 25 novembre 2026, la reprise part du commit `d1de8ab3` du fork.
Les modifications de présentation sont dans le patch du gabarit Bootstrap
et sa feuille de style. Les commandes groupe utilisent les filtres de
droits et les dialogues déjà présents dans MeshCentral.

| Étape de la recette | Résultat attendu |
| --- | --- |
| Ouvrir `/v2` avec un compte restreint | L’en-tête contient le nom du serveur et le menu du compte. La vérification d’adresse e-mail apparaît dans l’en-tête lorsque le compte la permet. |
| Sélectionner, replier puis rouvrir un groupe | Le nom donne accès à la fiche du groupe et le chevron indique l’état du groupe au clavier. Le compteur suit la liste affichée. |
| Comparer un groupe modifiable à un groupe en lecture seule | Le menu du premier expose les actions permises par son type et ses paramètres. Le second n’affiche aucune commande d’ajout. Les boutons ouvrent les dialogues MeshCentral. |
| Passer en thème sombre puis ouvrir la liste sur mobile | Les couleurs restent lisibles. À 390 px, le menu compact est utilisable et le lien légal est accessible depuis le compte. |
| Consulter `/` depuis la même session | L’interface historique s’ouvre avec le même compte. |

- `prepare.cjs --check` a accepté la base upstream `7d52d950` et le paquet
  npm officiel `meshcentral@1.3.1`. La génération du gabarit minifié et de
  sa version française a abouti avec le traducteur MeshCentral.
- La recette Edge sur npm 1.3.1 a utilisé un compte sans droit
  d’administration du site, avec droit d’ajout sur un seul groupe. En
  mode Liste à 1 280 px, le clavier a replié le groupe, ouvert le menu
  d’actions et restauré le focus avec Échap. Les dialogues d’ajout et
  d’invitation se sont ouverts. Aucune commande d’ajout n’était affichée
  dans le groupe en lecture seule.
- La reprise ciblée après correction de l’ouverture du menu du compte a
  validé l’accès au clavier, le pied de page personnalisé, le menu mobile
  sur le rendu français minifié et la bascule vers `/` avec la même session.
  Le contraste mesuré du compte, du lien légal et du bouton de groupe
  était compris entre 8,32:1 et 14,02:1 en clair, et entre 9,44:1 et
  13,55:1 en sombre. Aucune exception JavaScript n’a été relevée.

### Mire de connexion et actions près du compteur sur `/v2`

Le 25 novembre 2026, la reprise part du commit `263b94e2`. Les actions
autorisées suivent le compteur dans les en-têtes de groupe, y compris
lorsque le groupe est vide. La mire `/v2` utilise une feuille de style
dédiée sur les gabarits de connexion MeshCentral existants.

- La préparation a accepté la base `7d52d950` et le paquet npm officiel
  1.3.1. Sur une copie npm qui servait déjà `/v2`, elle a ajouté le patch
  de connexion. Le contrôle est aussi passé après installation. Les
  variantes minifiée et française de `default3-v2` ont été générées.
- Dans Edge sur npm 1.3.1, le formulaire a été validé au clavier à
  1 280 px en clair et à 390 px en sombre sur le rendu français minifié.
  Un mot de passe erroné a affiché une erreur lisible. La reprise ciblée
  après correction du contraste du champ minifié a validé le formulaire,
  la saisie d’un code TOTP réel du compte synthétique et l’ouverture de
  la console. Le contraste mesuré des champs et du bouton a atteint au
  moins 8,32:1, et le message d’erreur a mesuré 7,05:1.
- Le bouton de groupe était à 8 px du compteur dans le groupe rempli
  sur les deux largeurs, et dans le groupe vide au bureau. Le menu a
  fonctionné au clavier et au toucher. Le groupe en lecture seule
  n’affichait aucune action d’ajout. La mire de `/` avait sa présentation
  habituelle et la session ouverte sur `/v2` y restait active.
- La recette concerne l’authentification MeshCentral intégrée avec TOTP.
  Aucune exception JavaScript n’a été relevée sur le parcours testé.

### Libellés français, connexion de l’agent et alimentation

Le lot part de `73ccbd0f`. Sur `/v2`, le filtre et les actions utilisent
les traductions MeshCentral. En français, le compteur affiche `0 appareil`,
`1 appareil` et `2 appareils`. Les cartes et la fiche présentent la
connexion de l’agent séparément de l’alimentation. La colonne Connectivité
de la liste affiche les moyens d’accès à l’appareil.

- `prepare.cjs --check` a accepté la base `7d52d950`, le commit upstream
  `d0215d8b` et le paquet officiel npm 1.3.1. Sur la copie npm déjà équipée
  de la première mire, le patch de mise à niveau a été appliqué et le
  contrôle est passé après installation. Le gabarit français minifié a
  été généré avec le traducteur MeshCentral.
- La recette Edge sur npm 1.3.1 a validé le formulaire français à 390 px
  en sombre. « Nom d’utilisateur » et « Mot de passe » restent visibles
  après saisie et sont associés à leurs champs. La navigation au clavier,
  le code TOTP de test et la bascule vers `/` avec la même session ont
  abouti. Le contraste du libellé mesuré a été de 13,55:1.
- À 1 280 px, le filtre, les compteurs et les actions de groupe étaient
  en français. Le compte restreint ne voyait aucune action d’ajout dans
  le groupe en lecture seule. Des états synthétiques appliqués au jeu
  de données dans le navigateur ont confirmé les cas agent connecté et
  appareil allumé, agent déconnecté et appareil allumé, puis alimentation
  inconnue. Les vérifications de la carte, de la liste et de la fiche ont
  abouti sur le parcours final sans exception JavaScript.

### Dialogues et invitation par lien sur `/v2`

Base du lot `61e00d10`. Le dialogue partagé de la console avait un
bandeau bleu et des boutons génériques. Dans « Inviter », la copie
du lien se faisait via une petite icône sans accès clavier. Le lot
réutilise la modale Bootstrap, les traductions et les actions de MeshCentral.

Critères réutilisables pour la phase Rust

- Depuis un groupe autorisé, le menu ouvre « Inviter ». Un groupe
  en lecture seule ne présente aucune action d’invitation.
- Le dialogue est nommé par son titre. Les libellés restent visibles et
  sont associés à leurs champs. La description signale que le lien est public.
- Un changement d’expiration affiche le nouveau lien et sa durée. Le bouton
  « Copier » place l’URL active dans le presse-papiers et répond au clavier.
- Le focus est visible pendant la navigation. Échap et les boutons de
  fermeture ferment le dialogue. Le dialogue suivant garde son propre libellé.
- Lorsque l’invitation par courriel est disponible, « Envoyer » suit la
  validation de l’adresse. Le passage à ce mode masque le résultat par lien.
- Les champs et actions restent lisibles en clair au bureau et en sombre
  à largeur étroite. L’interface historique à `/` garde sa présentation
  et la session est conservée lors du passage d’une interface à l’autre.

Résultats sur le compte de recette restreint

- `prepare.cjs --check` est passé sur la base `7d52d950`, sur upstream
  `d0215d8b` et sur npm officiel 1.3.1. La préparation sur une copie npm
  déjà équipée a abouti et le gabarit français minifié a été régénéré.
- La recette Edge a confirmé la mise à jour de l’expiration de 1 heure à
  1 jour, la copie au clavier de l’URL active, la fermeture par Échap et
  l’absence d’action dans le groupe en lecture seule. Le dialogue « Ajouter
  un agent » a retrouvé son bouton d’origine après la fermeture d’« Inviter ».
- La reprise ciblée après correction de la croix et de la bordure des champs
  a validé le rendu à 1 280 px en clair et à 390 px en sombre, en français
  minifié. Les contrastes des textes mesurés atteignent au moins 6,41:1 en
  clair et 7,10:1 en sombre. La bordure du champ mesuré atteint 4,25:1 en
  clair et 5,90:1 en sombre. Le retour à `/` conserve la session et ne
  charge pas l’habillage `/v2`. Aucune exception JavaScript n’a été relevée.
- Le formulaire de courriel et la validation de l’adresse ont été vérifiés
  avec la fonction activée côté navigateur dans le jeu de recette. L’envoi
  SMTP réel reste à valider sur une instance de test équipée.

### Sélection, confirmations et copie sur `/v2`

Base du lot `68451128`. L’action groupée était un bouton grisé dans la
barre des filtres. La sélection survivait au filtrage sans indication
des appareils masqués. Le choix d’une opération d’alimentation pouvait la
déclencher immédiatement. La copie d’un lien se faisait sans retour visuel.

Critères réutilisables pour la phase Rust

- En mode Liste ou Cartes, la barre d’actions apparaît dès la première
  sélection et disparaît dès que la sélection est vidée. En mode Liste,
  les lignes cochées sont surlignées. Le compteur indique combien
  d’appareils sélectionnés sont hors de la vue actuelle.
- Le menu conserve les opérations permises par les droits MeshCentral.
  Les confirmations de suppression groupée, de désinstallation et
  d’alimentation identifient l’opération et les appareils sélectionnés.
  La suppression et la désinstallation exigent toujours leur case de
  confirmation. Une annulation conserve la sélection et rend le focus à
  « Actions ». Après exécution, le focus revient à « Tout sélectionner ».
- La copie annonce son succès après écriture dans le presse-papiers.
  En cas d’échec, le lien reste disponible pour une copie manuelle.
  Pendant la régénération du lien, le bouton est désactivé et l’ancienne
  adresse n’est plus utilisable. Une réponse tardive ne remplace pas
  le lien demandé le plus récemment.

Résultats de la recette

- Préparation compatible avec `7d52d950`, upstream `d0215d8b` et le
  paquet npm officiel 1.3.1. Mise à jour appliquée sur l’installation
  npm de test et variante française minifiée régénérée.
- Dans Edge à 1 280 px en clair, le compte restreint a sélectionné des
  lignes au clavier. Le compteur a indiqué l’appareil masqué par le filtre.
  Le groupe en lecture seule ne proposait que l’export. La suppression
  groupée exigeait sa case de confirmation et Échap rendait le focus à
  « Actions ». Le test a intercepté le redémarrage, vérifié son destinataire
  et constaté que la sélection se vidait après confirmation.
- À 390 px en sombre, le dialogue de désinstallation a affiché l’appareil
  et attendu la case de confirmation. Le contraste du bouton actif a
  mesuré 9,04:1. La copie réelle et son échec simulé ont affiché le bon
  retour. Une réponse de génération retardée a été ignorée. Le retour à `/`
  a conservé la session et aucune exception JavaScript n’a été relevée.
- Les opérations d’alimentation, de suppression et de désinstallation
  ont été contrôlées côté navigateur, avec interception avant le serveur.

### Fiche appareil et retour à la liste sur `/v2`

Base du lot `2df0197a`. La fiche affichait l’état dans un bloc séparé
des attributs et les actions après les attributs. Le bouton de retour
plaçait le focus sur le filtre, même si l’appareil était encore visible.

Critères réutilisables pour la phase Rust

- Le nom et le groupe identifient l’appareil. La connectivité de l’agent,
  l’alimentation et le dernier contact sont affichés séparément. Une date
  manquante est signalée comme indisponible. Un retour `lastconnect`
  enrichit la fiche du seul appareil correspondant.
- Les actions de la fiche précèdent les attributs. MeshCentral continue
  à déterminer les actions et onglets disponibles pour le compte.
- La fiche reste latérale à grande largeur et occupe la zone de contenu
  à largeur mobile. Elle s’ouvre depuis une ligne, puis « Retour à la
  liste » restaure cette ligne, la position et le focus. Le texte du
  filtre, le filtre d’état et le tri sont conservés.
- Si la ligne n’est plus visible, le retour place le focus sur le filtre
  en vigueur pour permettre de poursuivre la recherche.

Résultats de la recette

- `prepare.cjs --check` a accepté `7d52d950`, upstream `d0215d8b` et le
  paquet npm officiel 1.3.1. La variante française minifiée a été
  régénérée et servie par l’instance npm existante de recette.
- À 1 280 px en clair, le compte restreint a ouvert le volet au clavier.
  La fiche a affiché un dernier contact lu par npm 1.3.1 depuis les
  données de test, un agent déconnecté et un appareil allumé. Les actions
  de la fiche ont précédé les attributs. Tabulation inverse et Entrée ont
  ramené le focus et la position sur la ligne, avec le même filtre, le
  même état et le même tri. En masquant la ligne avec le filtre du volet,
  le retour a placé le focus sur la recherche en vigueur.
- À 390 px en mode mobile émulé, en français et en sombre, l’ouverture
  et le retour tactiles ont fonctionné sur un groupe en lecture seule.
  Le retour a retrouvé la ligne à 1 px de sa position visuelle initiale.
  L’action de gestion et les onglets Bureau, Terminal, Fichiers et Console
  n’étaient pas proposés. Les contrastes mesurés du résumé et du retour
  atteignent au moins 7,25:1. Le passage à `/` a préservé la session.
- Les reprises ont ciblé la stabilité du défilement et le libellé mobile.
  Aucune exception JavaScript n’a été relevée sur le parcours validé.

### Migration de sécurité vers upstream 109d029d

La base officielle `109d029ded08606495a9c712102525a026269633` a été
fusionnée avec le lot `5059e99d`. La préparation conserve le legacy à
`/` et sert la fiche modernisée à `/v2` sur la même session.

- L’ascendance Git a confirmé les correctifs de permissions `cdc9582a`
  et `5ee4afeb`, de partage `396e423b` et `d0215d8b`,
  d’authentification `75ebec8a` et `26305f81`, d’échappement de
  gabarits `d6e19aa7` et `846c03ad`, et de compression `0775600f`.
- Sous Windows avec Node 24.14.1, une copie installée au chemin
  `node_modules/meshcentral` a démarré avec ses données NeDB **de test**.
  Une correction ciblée de la résolution de manifeste npm a permis de
  charger `otplib` 13.4.1 dans le paquet préparé, en gardant la
  vérification de la version.
- La recette Edge a confirmé les mires distinctes, la connexion par
  mot de passe et TOTP avec `force2factor`, le passage de `/v2` à `/`
  et le retour à `/v2` avec la même session. Dans un groupe en lecture
  seule, les commandes et onglets de contrôle sont restés masqués.
  Le filtre et le focus ont été retrouvés après la fiche au clavier.
  Le test est passé avec `minify=1` en utilisant le repli upstream.
  Aucune exception JavaScript n’a été relevée.
- Le script a préparé la copie française de `/` et `/v2` depuis la
  source corrigée. Les empreintes des fichiers de l’installation active
  de test sont restées identiques. La bascule des dossiers et les
  retours arrière ont été testés avec un service simulé, y compris sur
  échec du démarrage et de la sauvegarde.
- La bascule systemd sur Linux, le profil de production et la reconnexion
  d’agents réels restent à vérifier. Le verrou upstream réduit l’audit aux
  alertes résiduelles détaillées dans le manifeste de livraison.

### Sonde HTTPS de bascule et audit du verrou npm

Le point de départ est la livraison `7a76e55d` sur upstream `109d029d`.
Le script antérieur validait l’état du processus systemd avant de terminer
la bascule.

Critères d’acceptation

- `--probe` vérifie les deux mires en HTTPS, sans session, et accepte
  la redirection canonique de `/v2` vers `/v2/`. Le certificat doit
  être reconnu. La page historique est attendue à `/` et la mire 2026
  à `/v2`.
- Avant activation, la sonde confirme que le service en place répond aux
  deux routes. Après le démarrage, un échec persistant de la sonde entraîne
  le retour au paquet précédent, son redémarrage et sa vérification.
  Les données actives restent en place.

Résultats des contrôles

- La commande `--probe` a reconnu les deux vraies mires de la copie
  MeshCentral 1.3.1 préparée depuis `109d029d`, derrière un relais HTTPS
  local. Le test HTTP est indépendant de la recette Edge précédente.
- Sous Windows avec Node 24.14.1, le scénario HTTPS local a accepté le
  certificat de test explicitement approuvé et refusé ce même certificat
  sans son autorité. La recette a couvert le 307 canonique, le 503, le
  HTML de la mauvaise interface, la redirection hors origine, un contenu
  non HTML, la limite de taille et la récupération après un échec
  temporaire.
- Avec systemd simulé et renommage réel des dossiers de test, la bascule
  a réussi lorsque les deux mires répondaient. L’échec sur `/v2` après
  démarrage a rétabli le paquet précédent et conservé la copie prête
  ainsi que les données de test.
- `npm audit --omit=dev --package-lock-only` a relevé cinq entrées
  modérées, aucune haute ou critique. Une résolution isolée a ramené le
  résultat à zéro avec `node-forge@1.4.4`, `qs@6.17.1`,
  `glob@14.0.6` et `minimatch@11.0.9`, en conservant
  `express-handlebars@8.0.5`. L’entrée `express-handlebars` de l’audit
  remonte de ses dépendances. La solution proposée par npm,
  `express-handlebars@9.0.6`, est sous BSD-3-Clause.
- La copie `qs@6.16.1` déjà présente sous `body-parser` ne satisfait pas
  la plage `~6.15.1` d’Express 4.22.2.
- Les textes livrés avec les paquets correctifs confirment BSD-3-Clause
  ou GPL-2.0 pour `node-forge`, BSD-3-Clause pour `qs` et
  BlueOak-1.0.0 pour `glob` et `minimatch`. Le verrou de déploiement
  conserve donc les cinq alertes. L’archive de cette livraison contient
  les scripts et la documentation du projet sous Apache-2.0.

Le retour arrière avec systemd et la sonde depuis le serveur cible
restent à vérifier sur Linux.

### Passage à MeshCentral 1.3.2 sur upstream f6069445

La copie de recette part du lot 1.3.1 et de ses données NeDB de test.
La source officielle `f606944569b0a49ac09978e0ddc31375608d9dc2` est
préparée avec la surcouche `5059e99d` et la sonde du lot précédent.

Critères d’acceptation

- Le paquet préparé indique 1.3.2 et sa révision officielle. La
  préparation conserve le paquet actif et les données. Après bascule,
  `/` sert le legacy et `/v2` sert la console 2026. La sonde HTTPS
  vérifie les deux mires avec la validation du certificat.
- Sur une même session avec MFA, la liste et la fiche restent accessibles
  selon les droits du compte. Le compte en lecture seule conserve le
  filtre et le focus en revenant à la liste. Il peut repasser sur le
  legacy et revenir sur `/v2` sans se reconnecter.
- Un échec après démarrage permet de retrouver le paquet 1.3.1 et la
  copie prête 1.3.2. Le retour arrière de code conserve les données.

Résultats des contrôles

- Sous Windows avec Node 24.14.1, `--check` et `--prepare` ont accepté
  1.3.2. `npm ci` a installé le verrou du lot. Les empreintes du manifeste,
  du verrou, de la configuration active et de la base de test sont restées
  identiques pendant la préparation. La commande de contrôle 1.3.1 reste
  utilisable depuis le dossier de la livraison historique.
- Une instance 1.3.2 démarrée au chemin actif `node_modules/meshcentral`
  a passé la sonde sur les deux mires derrière un relais HTTPS local
  avec l’autorité de test. En une recette Edge, un compte en lecture seule
  a passé l’authentification par mot de passe et TOTP, le filtre, la fiche
  et le retour au clavier. Les actions de contrôle sont restées masquées
  et le passage entre `/` et `/v2` a conservé la session. Le repli
  upstream avec `minify=1` a fonctionné. Aucune exception JavaScript
  n’a été relevée sur ce parcours.
- Des renommages de dossiers réels avec service simulé ont validé
  l’activation, le retour automatique après une sonde en échec et le
  retour manuel vers 1.3.1. Les empreintes de la configuration et des
  données de test sont restées stables au cours des bascules.
- L’audit du verrou de production déployable relève cinq entrées
  modérées, aucune haute ou critique. Les quatre mises à jour de
  dépendances MIT de la référence officielle sont intégrées. Les deux
  entrées `qs` et l’entrée `graceful-fs` conservent leur version de
  `109d029d` pour appliquer la règle de licence.

La bascule systemd et la reconnexion d’agents réels restent à vérifier
sur le serveur Linux. Le déploiement 1.3.2 n’a pas été exécuté sur la
production.

### Largeur de la console serveur sur `/v2`

Dans « My Server → Console », la sortie était dimensionnée sur la
largeur de la fenêtre. À 1 520 px, le tableau dépassait la colonne
et le bouton « Clear » dépassait son bord droit de 46 px.

- Dans Edge sur la copie 1.3.2, le bouton était entièrement visible à
  1 520 px en clair et à 768 px en sombre. Une longue ligne de sortie
  n’a pas élargi le tableau. La tabulation a atteint « Clear » et le
  clic a effacé le texte. Contrastes mesurés à 4,50:1 et 4,96:1.
- Le contrôle du paquet, l’application en service et sa réexécution
  sans modification supplémentaire ont réussi sur la copie. Le retour
  à la racine a conservé la session et l’interface historique.
- Le test clavier a aussi relevé que le raccourci global de la console
  intercepte Entrée sur le bouton. Le correctif porte sur la largeur.
- L’installateur a été vérifié sur des fichiers du paquet 1.3.2 avec
  puis sans marqueur de migration. Dans le second cas, il reconnaît la
  surcouche, le gabarit et la feuille attendus. Il refuse un gabarit,
  une feuille ou un marqueur incompatibles avant d’écrire la feuille.
- Sur une copie 1.3.1, la recette Edge a confirmé l’application en
  service, la visibilité de « Clear » à 1 520 px et à 768 px,
  l’effacement au clic et le retour au legacy avec la même session.
  Le test du paquet 1.3.1 avec le marqueur de `109d029d` confirme que
  sa liste d’empreintes est préservée.

### Mise à jour upstream ab429b86

La préparation 1.3.2 part du code officiel
`ab429b865061bcaad3a9f7be030ddb224a935fea`. L’adaptation de la
surcouche réutilise les options d’agents du gabarit officiel et
conserve sa nouvelle fonction de notification. Le style du bouton
« Clear » fait partie de la copie préparée.

- Les contrôles de la surcouche passent sur `ab429b86`, `f6069445`
  et le paquet npm officiel 1.3.1. La préparation à partir de 1.3.1
  a produit la copie prévue sans modifier les empreintes du paquet
  actif et des données de test.
- Dans Edge sur la copie 1.3.2, la sonde HTTPS a reconnu les deux mires.
  Un compte restreint a passé l’authentification MFA, filtré la liste,
  ouvert la fiche et retrouvé le filtre et le focus au clavier. Le
  passage à `/` et le retour à `/v2` ont conservé la session. Le repli
  avec `minify=1` et le nouveau dialogue Bootstrap ont fonctionné sans
  exception JavaScript.
- La vue générée contient l’option iOS du sélecteur d’invitation et
  reprend la fonction de notification officielle. Le contrôle de
  largeur de la console figure dans le CSS servi.
- La bascule et les retours arrière automatique et manuel ont été
  vérifiés par renommage réel des répertoires avec service simulé.
  La version 1.3.1 et les données de recette ont été retrouvées.
- La dépendance directe `ws` est passée de 8.21.1 à 8.23.1 sous MIT
  pour GHSA-37g9-w4hg-h9qr. Le verrou conserve la branche 7 de `ws`
  à 7.5.14. L’audit de production relève quatre entrées modérées,
  aucune haute ou critique.

La bascule systemd, la reconnexion des agents réels et les parcours
d’invitation et de partage sur appareil iOS restent à vérifier.

Le contrôle initial fixait une empreinte calculée sur un verrou avec
des fins de ligne CRLF. Le refus du verrou en LF a été reproduit avec
Git configuré sans conversion de fins de ligne. Après normalisation,
`--prepare` et `--check` passent sur la copie en LF, le paquet existant
en CRLF passe aussi `--check`, et un changement de version dans le
verrou reste refusé. La copie en LF installe `ws@8.23.1`.

Le retour terrain a montré un refus de connexion HTTPS pendant la
bascule et la vérification du retour arrière. Les deux mires étaient
de nouveau accessibles après cette tentative. Sur un serveur HTTPS
local ouvert après 7,8 secondes, le contrôle précédent échoue tandis
que le délai corrigé accepte le service dès qu’il répond. Un refus
persistant échoue à l’échéance. Une interface incorrecte déclenche
toujours le retour arrière, dont le redémarrage différé a été vérifié
avec un service simulé.

### Alignement sur upstream 968eb83d

La copie MeshCentral 1.3.2 reprend les neuf commits upstream du
8 décembre 2026 jusqu’à `968eb83d30d4a82d22b7bdaea854ee7024b5b0a7`.
La surcouche adapte son branchement dans la sélection du style. Le
nouveau choix upstream reste accessible sur le legacy. La route
`/v2` garde sa vue et ne modifie pas la préférence de style en
réponse à un paramètre `sitestyle`.

- `--check` et `--prepare` passent depuis la copie `ab429b86`.
  La préparation télécharge la référence officielle, installe le
  verrou npm et revalide les gabarits. Le contrôle de la surcouche
  passe aussi avec le gabarit `ab429b86`.
- La recette Edge sur Windows a vérifié la sonde HTTPS des deux mires,
  le MFA, le filtre, la fiche et le retour au clavier avec un compte
  restreint. La session passe entre les deux interfaces et la
  préférence moderne enregistrée ne remplace pas le legacy à la
  racine. Un second dialogue s’ouvre après une fermeture à vide, à
  540 pixels de large. Aucune exception JavaScript n’a été relevée.
- Le renommage réel des paquets avec service simulé a vérifié la
  bascule, le retour après échec de la sonde et le retour manuel vers
  `ab429b86`. Les données de test ont conservé leurs empreintes pendant
  les opérations de bascule.
- Le verrou ne résout aucune nouvelle archive npm par rapport à la
  livraison précédente. Il conserve `ws@8.23.1` sous MIT et reprend
  la suppression de l’ancien `yauzl`. `node-forge@1.4.4` est écarté
  selon la règle de licence et la version héritée 1.4.1 est conservée.
  L’audit npm de production remonte quatre entrées modérées, aucune
  haute ni critique.

La bascule systemd, la reconnexion des agents réels et les usages
des plugins et des bases SQL restent à valider sur l’installation
concernée. La procédure de [déploiement](../web-ui-v2/migration-968eb83d/README.fr.md)
utilise le fichier de configuration actif.

### Alignement sur upstream 4fb0109f

Le 15 décembre 2026, la dernière publication officielle et npm est
toujours en version 1.3.2. La branche amont contient 22 commits depuis
`968eb83d`. La migration cible `4fb0109f035861bf67bd78917d93a5f25d71e640`
et reprend les vérifications de permissions des invitations, du
Bureau et du registre.

- Les deux mires passent la sonde HTTPS sur une copie de recette.
  Edge a vérifié le MFA, la session commune entre `/` et `/v2`,
  puis le filtre, la fiche et le retour au clavier avec un compte
  restreint. Le compteur de filtrage et le compteur de sélection
  réagissent dans la console SDIC. Les dialogues ont été vérifiés
  à 540 pixels et aucun test n’a relevé d’exception JavaScript.
- La préparation a installé le nouveau verrou npm et a vérifié les
  fichiers du lot. Les nouvelles archives `express@4.22.3`,
  `ws@8.23.2` et `ws@7.5.15` ont une licence MIT vérifiée.
  `node-forge@1.4.1`, `graceful-fs@4.2.11` et `qs@6.16.1`
  appartiennent au graphe de la livraison précédente. L’audit
  de production relève trois entrées modérées, aucune haute ni critique.
- La bascule et les retours automatique après échec de la sonde
  et manuel vers `968eb83d` passent avec renommage des paquets
  et service simulé. Les données de recette sont conservées.

La [procédure de déploiement](../web-ui-v2/migration-4fb0109f/README.fr.md)
prévoit la bascule systemd et la vérification des agents sur le serveur.

### Passage à MeshCentral 1.3.3

Le tag officiel `a5a5cbde9fcdfc02b49b5dab7219dbe79a96c9df` est
la base du lot du 23 décembre 2026. Il ajoute 50 commits à
`4fb0109f`. La console SDIC conserve le routage et la préparation
de la vue du lot précédent.

- La préparation du paquet 1.3.3 et les deux mires HTTPS ont passé
  sur une copie. Dans Edge, un compte restreint a validé le MFA,
  la session commune entre `/` et `/v2`, les compteurs de recherche
  et de sélection, puis le retour au clavier après ouverture de
  la fiche. Les dialogues s’ouvrent à largeur étroite et aucune
  exception JavaScript n’a été relevée.
- La bascule et les retours vers `4fb0109f` ont passé avec un
  service simulé. Les empreintes de la configuration et de la
  base de recette sont restées identiques pendant les bascules.
- Le graphe npm est identique à celui du lot `4fb0109f`.
  L’audit de production relève trois alertes modérées, aucune haute
  ni critique. Le ZIP inclut le correctif de verrou et le
  préparateur pour pouvoir partir du lot `968eb83d`.

La [procédure de déploiement](../web-ui-v2/migration-a5a5cbde/README.fr.md)
couvre l’activation et le retour du paquet. La reconnexion des agents
réels et l’affichage du bandeau sur Windows restent à valider sur site.
