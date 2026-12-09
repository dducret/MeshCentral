<!-- SPDX-License-Identifier: Apache-2.0 -->

# Aligner MeshCentral sur 968eb83d

Ce lot incrémental part de MeshCentral 1.3.2 préparé depuis `ab429b86`.
Il prépare les neuf commits officiels jusqu’à
`968eb83d30d4a82d22b7bdaea854ee7024b5b0a7`. La console 2026 s’ouvre
sur `/v2` et l’interface classique sur `/`. Les deux routes utilisent
le même service, la même session et les mêmes données.

La sélection de style explicite reste accessible sur la route
historique. Un paramètre `sitestyle` envoyé à `/v2` ne change pas
l’interface de cette route ni la préférence enregistrée.

Le verrou conserve `ws@8.23.1` sous MIT et les autres dépendances
déjà présentes, à l’exception des modules retirés par l’amont.
La montée de `node-forge` à 1.4.4 est écartée car sa licence
BSD-3-Clause ou GPL-2.0 sort de la règle Apache-2.0 ou MIT. La version
héritée 1.4.1 est conservée et les dépendances npm ne figurent pas dans
l’archive. L’audit npm de production du 9 décembre 2026 relève quatre
entrées modérées, aucune haute ni critique.
[Licence de Forge 1.4.4](https://github.com/digitalbazaar/forge/blob/v1.4.4/LICENSE)

## Préparer la copie sur mc.sdic.ch

Copie le ZIP dans `/home/sdic`. Le lot réutilise le dossier de
préparation `migration-ab429b86` avec ses correctifs du verrou et de
démarrage. Prépare un dossier distinct pour conserver les anciens lots.

```sh
lot=/home/sdic/migration-968eb83d
mkdir -p "$lot/web-ui-v2" &&
cp -a /home/sdic/migration-ab429b86/web-ui-v2/. "$lot/web-ui-v2/" &&
unzip -o /home/sdic/MeshCentral-Migration-968eb83d.zip -d "$lot" &&
cd "$lot/web-ui-v2/migration-968eb83d" &&
sh ./update.sh --check &&
sh ./update.sh --prepare
```

Le contrôle utilise Git, tar, npm et Node.js 22.21.1 ou ultérieur.
Le paquet devient prêt dans
`/opt/meshcentral/node_modules/.meshcentral-ready-968eb83d`.
Le script affiche l’emplacement du paquet et du dossier de données
qu’il a retenus. `MC_NODE` peut indiquer le Node du service.

## Activer en fenêtre de maintenance

Si l’instance utilise une base externe, effectue sa sauvegarde avec
son outil habituel. Lance ensuite depuis le même dossier :

```sh
sh ./update.sh --activate &&
sh ./update.sh --probe
```

La bascule sauvegarde les données locales, redémarre le service et
contrôle les deux mires HTTPS. Le délai HTTPS en cas de démarrage lent
reste de 90 secondes. Confirme la reconnexion des agents et la
connexion sur les deux routes avec un compte autorisé.

Si la sonde échoue après la bascule, le script tente de remettre en
place le paquet précédent. Pour effectuer ce retour manuellement :

```sh
sh ./update.sh --rollback
```

Le retrait éventuel du dernier lot de bandeau relève du réglage déjà
appliqué sur le serveur. La migration du paquet réutilise le fichier
`config.json` actuellement actif.
