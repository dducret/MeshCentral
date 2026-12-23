<!-- SPDX-License-Identifier: Apache-2.0 -->

# Déployer MeshCentral 1.3.3 sur mc.sdic.ch

Le lot cible le tag officiel 1.3.3, commit
`a5a5cbde9fcdfc02b49b5dab7219dbe79a96c9df`. Il s’applique à un
paquet SDIC actif en 1.3.2 avec les interfaces `/` et `/v2`.
Le ZIP inclut les deux fichiers de la surcouche nécessaires quand le
dossier de préparation date de `968eb83d`.
[Publication officielle](https://github.com/Ylianst/MeshCentral/releases/tag/1.3.3)

Le graphe npm reprend celui du lot SDIC `4fb0109f`. Les trois
nouvelles archives par rapport à `968eb83d` sont sous MIT.
Les mises à jour amont de `node-forge`, de `graceful-fs` et de
`qs` qui sortent de la règle Apache-2.0 ou MIT sont écartées.
L’audit npm du 23 décembre 2026 relève trois alertes modérées
dans le graphe hérité, aucune haute ni critique.

## Préparer la copie

Place le ZIP dans `/home/sdic`. La commande choisit le dernier dossier
de préparation disponible. Le lot est préparé dans un dossier distinct.

```sh
base=/home/sdic/migration-968eb83d
if [ -d /home/sdic/migration-4fb0109f/web-ui-v2 ]; then
  base=/home/sdic/migration-4fb0109f
fi
lot=/home/sdic/migration-a5a5cbde
mkdir -p "$lot/web-ui-v2" &&
cp -a "$base/web-ui-v2/." "$lot/web-ui-v2/" &&
unzip -o /home/sdic/MeshCentral-Migration-1.3.3.zip -d "$lot" &&
cd "$lot/web-ui-v2/migration-a5a5cbde" &&
sh ./update.sh --check &&
sh ./update.sh --prepare
```

La préparation utilise Git, tar, npm et Node.js 22.21.1 ou ultérieur.
La copie prête est `/opt/meshcentral/node_modules/.meshcentral-ready-a5a5cbde`.

## Basculer et vérifier

Si l’installation utilise une base externe, sauvegarde-la avec son
outil habituel. Lance ensuite la bascule en fenêtre de maintenance.

```sh
sh ./update.sh --activate &&
sh ./update.sh --probe
```

Le script sauvegarde les données locales et vérifie les deux mires HTTPS
après redémarrage. Vérifie ensuite la connexion sur les deux interfaces
et le retour en ligne des agents. La 1.3.3 améliore le suivi du bandeau
sur la console Windows. Son affichage reste à valider sur un poste
Windows assisté.

Le retour manuel utilise le paquet sauvegardé lors de la bascule.

```sh
sh ./update.sh --rollback
```
