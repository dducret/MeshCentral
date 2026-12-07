<!-- SPDX-License-Identifier: Apache-2.0 -->

# Déployer MeshCentral ab429b86 sur mc.sdic.ch

Le lot prépare la référence officielle `ab429b865061bcaad3a9f7be030ddb224a935fea`
avec la console 2026 à `/v2` et le legacy à `/`. Le paquet est en
version 1.3.2. L’installation peut partir d’un paquet actif 1.3.1 ou
1.3.2 dont les deux interfaces répondent déjà.

## Préparer la copie

Le ZIP réutilise les sources de la surcouche dans `/home/sdic/web-ui-v2`,
les scripts des migrations antérieures et la feuille du correctif
« Clear » déjà extrait dans `/home/sdic/console-clear`.
Copie ces fichiers dans un dossier distinct avant de superposer le ZIP.

```sh
lot=/home/sdic/migration-ab429b86
mkdir -p "$lot/web-ui-v2" &&
cp -a /home/sdic/web-ui-v2/. "$lot/web-ui-v2/" &&
cp -a /home/sdic/migration-109d029d/web-ui-v2/. "$lot/web-ui-v2/" &&
cp /home/sdic/console-clear/web-ui-v2/console-v2-devices.css "$lot/web-ui-v2/" &&
unzip -o /home/sdic/MeshCentral-Migration-ab429b86.zip -d "$lot" &&
cd "$lot/web-ui-v2/migration-ab429b86" &&
MC_LOT="$lot" sh ./update.sh --check &&
MC_LOT="$lot" sh ./update.sh --prepare &&
sh ./update.sh --probe
```

Le script utilise Node.js 22.21.1 ou ultérieur, Git, tar et npm.
Les chemins par défaut correspondent à l’installation précédente sous
`/opt/meshcentral`. La préparation crée
`/opt/meshcentral/node_modules/.meshcentral-ready-ab429b86`. Le verrou
reprend les ajustements de licence du lot précédent et fixe `ws@8.23.1`
sous MIT pour corriger GHSA-37g9-w4hg-h9qr. Au 7 décembre 2026, l’audit
de production du nouveau verrou relève quatre entrées modérées et
aucune haute ou critique.

## Activer en fenêtre de maintenance

```sh
sh ./update.sh --activate
```

L’activation sauvegarde les données, bascule le paquet, puis vérifie les
deux mires en HTTPS. Si la base est externe, fais sa sauvegarde avec son
outil habituel avant la bascule. Une fois les mires validées, contrôle la
connexion, le parcours avec un compte restreint et la reconnexion des agents.

Après le démarrage du processus, la sonde laisse jusqu’à 90 secondes
au service web pour répondre en cas de refus de connexion, de délai
réseau ou de réponse temporaire d’un proxy (502, 503 ou 504). Elle
garde quatre essais pour une réponse persistante qui ne correspond pas
aux mires attendues. Le retour arrière utilise la même attente.

Le paquet précédent est conservé sous
`/opt/meshcentral/node_modules/.meshcentral-before-ab429b86`. En cas
d’échec de démarrage ou de la sonde après la bascule, le script restaure
le paquet précédent. La restauration manuelle du code utilise
`sh ./update.sh --rollback`.
