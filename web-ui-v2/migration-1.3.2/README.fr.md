<!-- SPDX-License-Identifier: Apache-2.0 -->

# Déployer MeshCentral 1.3.2 sur mc.sdic.ch

Cette migration prépare le commit officiel `f606944569b0a49ac09978e0ddc31375608d9dc2`
avec la surcouche `5059e99d`. Elle part d’un paquet actif MeshCentral 1.3.1
qui sert déjà l’interface historique à `/` et la console 2026 à `/v2`.
La révision préparée figure dans `.meshcentral-migration.json`.

## Mettre à jour les scripts et préparer le paquet

Le ZIP incrémental se superpose au dossier qui contient déjà
`MeshCentral-Migration-109d029d.zip` et le complément
`MeshCentral-Migration-109d029d-Sonde-HTTPS.zip` extraits.
Il réutilise le moteur commun, le correctif de résolution de modules et
la sonde du lot précédent.

```sh
unzip -o /home/sdic/MeshCentral-Migration-f6069445.zip -d /home/sdic/migration-109d029d
cd /home/sdic/migration-109d029d/web-ui-v2/migration-1.3.2
sh ./update.sh --check
sh ./update.sh --prepare
```

Le script reprend les valeurs du déploiement précédent. `MC_APP` vaut
`/opt/meshcentral/node_modules/meshcentral`, `MC_DATA` vaut
`/opt/meshcentral/meshcentral-data`, `MC_SERVICE` vaut
`meshcentral.service` et `MC_LOT` vaut `/home/sdic`. Indique avec
`MC_LOT` le parent du dossier `web-ui-v2` de la surcouche `5059e99d`
si elle se trouve ailleurs. Le script utilise Node.js 22.21.1 ou ultérieur,
Git, tar et npm. `MC_NODE` permet de sélectionner le Node du service.

La préparation reconstruit les gabarits depuis la source officielle et
crée `.meshcentral-ready-f6069445` à côté du paquet en service. Elle laisse
le service en fonctionnement. Si l’installation utilise le traducteur
MeshCentral, indique `MC_LANGS=fr` dès la première préparation et
réutilise son `NODE_PATH` habituel au besoin.

### Verrou npm

Le verrou officiel 1.3.2 est ajusté avant `npm ci` pour conserver trois
entrées héritées de `109d029d` dont les nouvelles versions ne satisfont
pas la règle Apache-2.0 ou MIT.

| Entrée | Version conservée | Version upstream écartée |
| --- | --- | --- |
| `express → qs` | `6.15.3` | `6.15.4` (BSD-3-Clause) |
| `body-parser → qs` | `6.16.1` | `6.16.2` (BSD-3-Clause) |
| `graceful-fs` | `4.2.11` | `4.2.12` (BlueOak-1.0.0) |

Les versions upstream `brace-expansion@5.1.0`, `encodeurl@2.0.3`,
`object-inspect@1.14.0` et `ws@7.5.14` sont retenues sous MIT, leur
licence publiée. L’audit de production du paquet préparé relève cinq
entrées modérées, aucune haute ou critique. L’archive contient les scripts
et correctifs du projet sous Apache-2.0. Les sources et dépendances
officielles sont téléchargées par le script de préparation.

## Basculer en fenêtre de maintenance

Le domaine actif doit conserver `"webUiV2": true` dans `domains[""]`.
Depuis le serveur, vérifie les deux mires et la chaîne TLS avant la
bascule.

```sh
sh ./update.sh --probe
sh ./update.sh --activate
```

Après la sauvegarde des données et le redémarrage de l’unité, le script
vérifie à nouveau les deux mires. Un échec persistant rétablit le paquet
précédent et relance le service. Si la base est externe, sauvegarde-la avec
son propre outil avant la bascule.

Avec un compte restreint, vérifie la connexion à [la console 2026](https://mc.sdic.ch/v2/),
le filtre, la fiche et le retour à la liste, puis le passage à
[l’interface historique](https://mc.sdic.ch/) dans la même session.
Vérifie ensuite la reconnexion d’agents Windows et Linux représentatifs.

## Revenir au paquet 1.3.1

Le paquet précédent est conservé sous
`/opt/meshcentral/node_modules/.meshcentral-before-f6069445`.

```sh
sh ./update.sh --rollback
```

Le retour arrière de code conserve les données courantes.
La sauvegarde antérieure se trouve sous `/opt/meshcentral/migration-backups/`.

## Correctif de largeur de la console serveur

Le lot incrémental corrige le bouton « Clear » coupé au bord droit dans
« My Server → Console » sur `/v2`. Sur une installation active 1.3.2
`f6069445`, extrais le ZIP dans un dossier distinct et applique la feuille
de style.

```sh
unzip -o /home/sdic/MeshCentral-Web-V2-Console-Clear-f6069445.zip -d /home/sdic/console-clear
cd /home/sdic/console-clear/web-ui-v2/migration-1.3.2
node ./console-width.cjs --check
node ./console-width.cjs --apply
```

Le script vérifie la révision et les empreintes, puis actualise la feuille
servie et son empreinte de migration. Il s’applique sans redémarrage.
Recharge `/v2` avec Ctrl+F5 pour récupérer la feuille corrigée. Si tu
reconstruis le paquet à partir du ZIP de migration 1.3.2 d’origine,
réapplique ce correctif après la bascule.

Le complément `MeshCentral-Web-V2-Console-Clear-131-132.zip` se
superpose au dossier `/home/sdic/console-clear`. Il reconnaît aussi un
paquet 1.3.1 avec la même surcouche. Quand le marqueur ne suit pas la
feuille, le script vérifie la surcouche serveur, les contrôles du
gabarit et l’empreinte de la feuille. Il actualise l’empreinte de
migration seulement si elle est déjà présente dans le marqueur.
