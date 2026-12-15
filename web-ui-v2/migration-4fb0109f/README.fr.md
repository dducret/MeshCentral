<!-- SPDX-License-Identifier: Apache-2.0 -->

# Aligner MeshCentral sur 4fb0109f

Ce lot incrémental part de l’installation 1.3.2 préparée depuis
`968eb83d`. Il intègre les 22 commits officiels jusqu’à
`4fb0109f035861bf67bd78917d93a5f25d71e640`. L’interface classique
s’ouvre à `/` et la console SDIC à `/v2`. Les deux routes utilisent
le même service, les mêmes données et la même session après connexion.

L’amont corrige des contrôles de permissions pour les invitations,
le Bureau et le registre. Il ajoute des compteurs de résultats et de
sélection dans la liste d’appareils. La console SDIC place ces
compteurs près de son bouton de sélection.

Le verrou adopte `express@4.22.3`, `ws@8.23.2` et `ws@7.5.15`
sous MIT. Les versions héritées de `node-forge`, de `graceful-fs`
et de `qs` sont reprises. La version héritée `qs@6.16.1` est
partagée par Express et body-parser, qui demandent la même plage.
L’audit npm de production du 15 décembre 2026 relève trois alertes
modérées, aucune haute ni critique.

## Préparer la copie sur mc.sdic.ch

Copie le ZIP dans `/home/sdic`. Utilise le dossier préparé lors
de l’alignement précédent comme base du nouveau lot.

```sh
lot=/home/sdic/migration-4fb0109f
mkdir -p "$lot/web-ui-v2" &&
cp -a /home/sdic/migration-968eb83d/web-ui-v2/. "$lot/web-ui-v2/" &&
unzip -o /home/sdic/MeshCentral-Migration-4fb0109f.zip -d "$lot" &&
cd "$lot/web-ui-v2/migration-4fb0109f" &&
sh ./update.sh --check &&
sh ./update.sh --prepare
```

La préparation utilise Git, tar, npm et Node.js 22.21.1 ou ultérieur.
Elle produit `/opt/meshcentral/node_modules/.meshcentral-ready-4fb0109f`.
`MC_NODE` peut indiquer le Node du service.

## Activer en fenêtre de maintenance

Si l’instance utilise une base externe, sauvegarde-la avec son outil
habituel. Depuis le dossier du lot, lance ensuite les deux commandes.

```sh
sh ./update.sh --activate &&
sh ./update.sh --probe
```

La bascule sauvegarde les données locales, redémarre le service et
lance la sonde des deux mires HTTPS. Connecte-toi ensuite aux deux
interfaces et confirme la reconnexion des agents.

En cas d’échec après bascule, le script tente de remettre en service
le paquet précédent. La commande manuelle utilise le même contrôle.

```sh
sh ./update.sh --rollback
```
