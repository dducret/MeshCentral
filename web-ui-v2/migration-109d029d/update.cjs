// SPDX-License-Identifier: Apache-2.0
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const { healthOrigin, probeRoutes, waitForRoutes } = require('./health.cjs');

const initialManifest = require('./migration.json');
const gitUrl = 'https://github.com/Ylianst/MeshCentral.git';
const releaseMarker = '.meshcentral-migration.json';
const verifiedFiles = ['package-lock.json', 'meshcentral.js', 'meshuser.js', 'meshdevicefile.js', 'webserver.js',
    'views/default.handlebars', 'views/default-mobile.handlebars', 'views/default3.handlebars', 'views/default3-v2.handlebars'];

function releaseFor(args) {
    let directory = __dirname;
    let manifest = initialManifest;
    if (args[0] === '--manifest') {
        if (!args[1]) throw Error('Indiquer le fichier de migration.');
        const file = path.resolve(args[1]);
        directory = path.dirname(file);
        manifest = { ...initialManifest, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
        args.splice(0, 2);
    }
    return {
        ...manifest, directory, revision: manifest.upstream.slice(0, 8),
        sourceVersions: manifest.sourceVersions || [manifest.sourceVersion || '1.3.1'],
        targetVersion: manifest.targetVersion || '1.3.1',
        lockPatches: manifest.lockPatches || (manifest.lockPatch ? [manifest.lockPatch] : []),
        files: [...verifiedFiles, ...(manifest.additionalVerifiedFiles || [])]
    };
}

function run(command, args, options = {}) {
    const result = spawnSync(command, args, {
        cwd: options.cwd, env: options.env, encoding: 'utf8', windowsHide: true,
        stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit'
    });
    if (result.error) throw result.error;
    if (result.status !== 0) throw Error(command + ' (' + args[0] + ') a échoué' + (result.stderr ? ' : ' + result.stderr.trim() : '.'));
    return options.capture ? result.stdout.trim() : undefined;
}

function npm(args, cwd) {
    const bin = path.dirname(process.execPath);
    const bundled = ['../lib/node_modules/npm/bin/npm-cli.js', 'node_modules/npm/bin/npm-cli.js']
        .map(file => path.resolve(bin, file)).find(file => fs.existsSync(file));
    if (bundled) return run(process.execPath, [bundled, ...args], { cwd });
    return run('npm', args, { cwd });
}

function sha(data) { return createHash('sha256').update(data).digest('hex'); }

function textHash(file) {
    return sha(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
}

function fileHashes(root, files) {
    return Object.fromEntries(files.map(file => [file, sha(fs.readFileSync(path.join(root, file)))]));
}

function checkNode() {
    const [major, minor, patch] = process.versions.node.split('.').map(Number);
    if (major < 22 || (major === 22 && (minor < 21 || (minor === 21 && patch < 1)))) {
        throw Error('Node.js >= 22.21.1 requis. Utiliser MC_NODE pour indiquer le Node du service.');
    }
}

function locations(release) {
    const app = path.resolve(process.env.MC_APP || '/opt/meshcentral/node_modules/meshcentral');
    const modules = path.dirname(app);
    if (path.basename(app) !== 'meshcentral' || path.basename(modules) !== 'node_modules') {
        throw Error('MC_APP doit pointer vers le dossier node_modules/meshcentral du service.');
    }
    const root = path.dirname(modules);
    return {
        app, modules,
        data: path.resolve(process.env.MC_DATA || path.join(root, 'meshcentral-data')),
        lot: path.resolve(process.env.MC_LOT || '/home/sdic'),
        staged: path.join(modules, '.meshcentral-ready-' + release.revision),
        previous: path.join(modules, '.meshcentral-before-' + release.revision),
        snapshots: path.join(root, 'migration-backups'),
        lock: path.join(modules, '.meshcentral-migration.lock')
    };
}

function verifyPackage(app, versions) {
    if (!fs.lstatSync(app).isDirectory()) throw Error('Le paquet MeshCentral doit être un répertoire réel.');
    const info = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8'));
    if (info.name !== 'meshcentral' || !versions.includes(info.version)) {
        throw Error('Installation MeshCentral ' + versions.join(' ou ') + ' attendue : ' + app);
    }
}

function checkInstallation(at, versions) {
    verifyPackage(at.app, versions);
    if (!fs.statSync(path.join(at.data, 'config.json')).isFile()) throw Error('Indiquer le répertoire de données actif avec MC_DATA.');
}

function verifyOverlay(root, release) {
    const source = path.join(root, 'web-ui-v2');
    for (const file of release.overlayFiles) {
        const name = path.join(source, file.path);
        if (!fs.existsSync(name) || textHash(name) !== file.sha256) {
            throw Error('Source de la surcouche différente : ' + name + '. Indiquer avec MC_LOT une copie du lot ' + release.overlay.slice(0, 8) + '.');
        }
    }
    return path.join(source, 'prepare.cjs');
}

function verifyPrepared(app, release) {
    verifyPackage(app, [release.targetVersion]);
    const marker = JSON.parse(fs.readFileSync(path.join(app, releaseMarker), 'utf8'));
    const files = fileHashes(app, release.files);
    if (marker.upstream !== release.upstream || marker.overlay !== release.overlay ||
        JSON.stringify(marker.files) !== JSON.stringify(files)) {
        throw Error('La copie préparée a changé. Repartir d’une préparation vérifiée.');
    }
    verifyLock(app, release);
}

function verifyLock(app, release) {
    if (release.lockSha256 && textHash(path.join(app, 'package-lock.json')) !== release.lockSha256) {
        throw Error('Le verrou npm préparé diffère du lot attendu.');
    }
}

function requestedLanguages() {
    const languages = [...new Set((process.env.MC_LANGS || '').split(',').map(x => x.trim()).filter(Boolean))];
    if (languages.some(x => !/^[a-z0-9-]+$/.test(x))) throw Error('MC_LANGS attend des codes comme fr ou fr,de.');
    return languages;
}

function translate(app, languages) {
    if (!languages.length) return;
    const tool = path.join(app, 'translate', 'translate.js');
    const dictionary = path.join(app, 'translate', 'translate.json');
    const pages = ['default', 'default-mobile', 'default3', 'default3-v2', 'login', 'login2', 'login-mobile'];
    const start = 'require(process.argv[1]).startEx(process.argv).catch(e => { console.error(e.message); process.exitCode=1; });';
    for (const lang of languages) {
        const files = pages.map(page => path.join(app, 'views', page + '.handlebars'));
        run(process.execPath, ['-e', start, tool, 'translate', lang, dictionary, ...files, '--subdir:translations']);
        for (const page of pages) {
            const file = path.join(app, 'views', 'translations', page + '_' + lang + '.handlebars');
            if (!fs.existsSync(file)) throw Error('Traduction attendue : ' + file);
        }
    }
}

function applyPatch(app, patch) {
    const options = { cwd: app, env: { ...process.env, GIT_CEILING_DIRECTORIES: path.dirname(app) } };
    run('git', ['apply', '--check', patch], options);
    run('git', ['apply', patch], options);
}

function prepare(at, overlay, languages, release) {
    if (fs.existsSync(at.previous)) throw Error('Une bascule existe déjà. Utiliser la procédure de retour arrière au besoin.');
    if (fs.existsSync(at.staged)) {
        verifyPrepared(at.staged, release);
        console.log('Copie prête : ' + at.staged);
        return;
    }
    const work = fs.mkdtempSync(path.join(at.modules, '.meshcentral-prepare-'));
    try {
        const repo = path.join(work, 'source');
        const app = path.join(work, 'runtime');
        const archive = path.join(work, 'source.tar');
        fs.mkdirSync(app);
        run('git', ['init', '--quiet', repo]);
        run('git', ['-C', repo, 'fetch', '--no-tags', '--depth=1', gitUrl, release.upstream]);
        const fetched = run('git', ['-C', repo, 'rev-parse', 'FETCH_HEAD'], { capture: true });
        if (fetched !== release.upstream) throw Error('La révision officielle récupérée diffère de la révision attendue.');
        run('git', ['-C', repo, 'archive', '--format=tar', '--output=' + archive, fetched]);
        run('tar', ['-xf', archive, '-C', app]);
        verifyPackage(app, [release.targetVersion]);

        run(process.execPath, [overlay, app, '--check']);
        for (const patch of release.lockPatches) applyPatch(app, path.join(release.directory, patch));
        verifyLock(app, release);
        npm(['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], app);
        applyPatch(app, path.join(__dirname, 'node-module-resolution.patch'));
        run(process.execPath, [overlay, app]);
        translate(app, languages);
        run(process.execPath, ['--check', path.join(app, 'meshcentral.js')]);
        run(process.execPath, ['--check', path.join(app, 'webserver.js')]);
        run(process.execPath, [overlay, app, '--check']);
        fs.writeFileSync(path.join(app, releaseMarker), JSON.stringify({
            upstream: fetched, overlay: release.overlay, languages, files: fileHashes(app, release.files)
        }, null, 2) + '\n');

        fs.chmodSync(app, fs.statSync(at.app).mode & 0o777);
        fs.renameSync(app, at.staged);
        console.log('Copie prête : ' + at.staged);
    } finally {
        fs.rmSync(work, { recursive: true, force: true });
    }
}

function systemd(app) {
    const service = process.env.MC_SERVICE || 'meshcentral.service';
    if (!/^[a-zA-Z0-9_][a-zA-Z0-9_.@:-]*$/.test(service)) throw Error('Nom d’unité systemd invalide.');
    const startCommand = run('systemctl', ['show', '--property=ExecStart', '--value', service], { capture: true });
    if (!startCommand.includes(path.join(app, 'meshcentral'))) {
        throw Error('ExecStart ne pointe pas vers le paquet ciblé. Vérifier MC_SERVICE et MC_APP.');
    }
    return {
        stop: () => run('systemctl', ['stop', service]),
        start: () => run('systemctl', ['start', service]),
        async wait() {
            let stable = 0;
            let pid;
            for (let attempt = 0; attempt < 45; attempt++) {
                const status = run('systemctl', ['show', '--property=ActiveState,MainPID', service], { capture: true });
                const current = /^MainPID=(\d+)$/m.exec(status)?.[1];
                if (/^ActiveState=active$/m.test(status) && current && current !== '0') {
                    stable = current === pid ? stable + 1 : 1;
                    if (stable >= 5) return;
                } else { stable = 0; }
                pid = current;
                await delay(1000);
            }
            throw Error('Le service MeshCentral ne reste pas actif.');
        }
    };
}

function snapshot(at, revision) {
    fs.mkdirSync(at.snapshots, { recursive: true, mode: 0o700 });
    const data = fs.realpathSync(at.data);
    const target = fs.realpathSync(at.snapshots);
    const relative = path.relative(data, target);
    if (relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))) {
        throw Error('Le répertoire de sauvegarde doit être extérieur aux données MeshCentral.');
    }
    const backup = fs.mkdtempSync(path.join(target, revision + '-'));
    run('cp', ['-a', data, path.join(backup, 'data')]);
    console.log('Sauvegarde locale des données : ' + backup);
}

async function swapRelease({ app, candidate, saved, service, saveData, verify }) {
    if (!fs.lstatSync(candidate).isDirectory() || fs.existsSync(saved)) throw Error('Emplacements de bascule indisponibles.');
    service.stop();
    let savedActive = false;
    let promoted = false;
    try {
        saveData();
        fs.renameSync(app, saved);
        savedActive = true;
        fs.renameSync(candidate, app);
        promoted = true;
        service.start();
        await service.wait();
        if (verify) await verify();
    } catch (error) {
        let filesRestored = false;
        try {
            if (promoted) {
                service.stop();
                fs.renameSync(app, candidate);
            }
            if (savedActive) fs.renameSync(saved, app);
            filesRestored = true;
            service.start();
            await service.wait();
            if (verify) await verify();
        } catch (rollbackError) {
            if (filesRestored) {
                throw Error(error.message + ' Paquet précédent remis en place. Vérification du service en échec : ' + rollbackError.message);
            }
            throw Error(error.message + ' Restauration automatique incomplète : ' + rollbackError.message + ' Code précédent : ' + saved);
        }
        throw Error(error.message + ' Le code précédent a été remis en service.');
    }
}

async function main() {
    const args = process.argv.slice(2);
    const release = releaseFor(args);
    const mode = args[0] || '--check';
    if (args.length > 1 || !['--check', '--probe', '--prepare', '--activate', '--rollback'].includes(mode)) {
        throw Error('Usage : sh update.sh [--check|--probe|--prepare|--activate|--rollback]');
    }
    checkNode();
    if (mode === '--probe') {
        await probeRoutes(healthOrigin());
        console.log('Sonde HTTPS OK sur / et /v2.');
        return;
    }
    const at = locations(release);
    checkInstallation(mode === '--rollback' ? { ...at, app: at.previous } : at, release.sourceVersions);
    if (mode === '--check') {
        verifyOverlay(at.lot, release);
        run('git', ['--version']);
        run('tar', ['--version'], { capture: true });
        npm(['--version'], at.modules);
        if (fs.existsSync(at.staged)) verifyPrepared(at.staged, release);
        console.log('Contrôle OK pour ' + release.revision + '. Paquet : ' + at.app + '. Données : ' + at.data);
        return;
    }

    fs.mkdirSync(at.lock);
    try {
        if (mode === '--prepare') {
            prepare(at, verifyOverlay(at.lot, release), requestedLanguages(), release);
            return;
        }
        if (process.platform !== 'linux') throw Error('La bascule du service systemd s’exécute sur le serveur Linux.');
        const activating = mode === '--activate';
        const origin = healthOrigin();
        if (activating) {
            verifyPrepared(at.staged, release);
            await probeRoutes(origin);
        }
        await swapRelease({
            app: at.app, candidate: activating ? at.staged : at.previous,
            saved: activating ? at.previous : at.staged,
            service: systemd(at.app), saveData: () => snapshot(at, release.revision), verify: () => waitForRoutes(origin)
        });
        console.log('Sonde HTTPS OK sur / et /v2.');
        console.log(activating ? 'Code ' + release.revision + ' actif. Code précédent : ' + at.previous : 'Ancien code MeshCentral remis en service.');
    } finally {
        fs.rmdirSync(at.lock);
    }
}

module.exports = { swapRelease };
if (require.main === module) {
    main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
