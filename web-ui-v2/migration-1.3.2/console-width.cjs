// SPDX-License-Identifier: Apache-2.0
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const revisions = new Map([
    ['1.3.1', '109d029ded08606495a9c712102525a026269633'],
    ['1.3.2', 'f606944569b0a49ac09978e0ddc31375608d9dc2']
]);
const correctedHash = '4398d169f237cdb8ce358ccabfee9810a207c09d2c32ef38e328b48e0f3e6e55';
const overlayServerHash = '7cce19278168c3919c6ec0f08a07c59c0771483b6993100e537f47a61a7b6d6a';
const knownHashes = [
    '49bff07611a73c346ea808a7988ae5b684082873fb33b34b2da219ec61f67b9c',
    '209ed305fe39a509d84022694348798133ce946ef5029a2599fa216351358d88',
    correctedHash
];
const asset = 'public/styles/console-v2-devices.css';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function readJson(file) {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function readMarker(file) {
    try { return readJson(file); }
    catch (error) {
        if (error.code === 'ENOENT') return undefined;
        throw error;
    }
}

function readText(file) {
    return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
}

function verifyOverlay(app) {
    const server = readText(path.join(app, 'web-ui-v2/server.cjs'));
    const webserver = readText(path.join(app, 'webserver.js'));
    const view = readText(path.join(app, 'views/default3-v2.handlebars'));
    const controls = ['consoleTable', 'p15agentConsoleText', 'id_p15consoleClear'];
    if (hash(server) !== overlayServerHash || !webserver.includes('webUiV2.registerRoutes(') ||
        !view.includes('styles/console-v2-devices.css') ||
        !controls.every(id => new RegExp('\\bid=["\']?' + id + '(?=["\'\\s>])').test(view))) {
        throw Error('La console /v2 installée ne correspond pas au gabarit attendu.');
    }
}

function replace(file, bytes) {
    const { mode, uid, gid } = fs.statSync(file);
    const directory = fs.mkdtempSync(path.join(path.dirname(file), '.console-width-'));
    const temporary = path.join(directory, 'file');
    try {
        fs.writeFileSync(temporary, bytes, { mode: mode & 0o777 });
        if (process.getuid?.() === 0) fs.chownSync(temporary, uid, gid);
        fs.chmodSync(temporary, mode & 0o777);
        fs.renameSync(temporary, file);
    } finally {
        if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
        fs.rmdirSync(directory);
    }
}

function update(app, apply) {
    const pkg = readJson(path.join(app, 'package.json'));
    const expectedUpstream = revisions.get(pkg.version);
    if (pkg.name !== 'meshcentral' || !expectedUpstream) {
        throw Error('Paquet MeshCentral 1.3.1 ou 1.3.2 attendu dans ' + app + '. Version lue : ' + pkg.version);
    }
    const markerFile = path.join(app, '.meshcentral-migration.json');
    const marker = readMarker(markerFile);
    if (marker !== undefined && marker?.upstream !== expectedUpstream) {
        throw Error('Révision ' + expectedUpstream.slice(0, 8) + ' attendue dans le marqueur de migration.');
    }
    const recorded = marker?.files?.[asset];
    if (recorded === undefined) verifyOverlay(app);

    const cssFile = path.join(app, asset);
    const installed = hash(fs.readFileSync(cssFile));
    if (!knownHashes.includes(installed) || (recorded !== undefined && !knownHashes.includes(recorded))) {
        throw Error('La feuille CSS installée ou son empreinte diffère du lot attendu.');
    }
    const css = readText(path.join(__dirname, '..', 'console-v2-devices.css'));
    if (hash(css) !== correctedHash) throw Error('Empreinte de la feuille CSS du correctif invalide.');
    if (apply) {
        if (installed !== correctedHash) replace(cssFile, css);
        if (recorded !== undefined && recorded !== correctedHash) {
            marker.files[asset] = correctedHash;
            replace(markerFile, JSON.stringify(marker, null, 2) + '\n');
        }
    }
    console.log(apply || (installed === correctedHash && (recorded === undefined || recorded === correctedHash))
        ? 'Correctif de largeur de la console /v2 en place.'
        : 'Correctif de largeur de la console /v2 applicable.');
}

function main() {
    const [mode, extra] = process.argv.slice(2);
    if (extra || !['--check', '--apply'].includes(mode)) throw Error('Usage : node console-width.cjs --check|--apply');
    const app = path.resolve(process.env.MC_APP || '/opt/meshcentral/node_modules/meshcentral');
    if (mode === '--check') return update(app, false);

    const lock = path.join(path.dirname(app), '.meshcentral-migration.lock');
    fs.mkdirSync(lock);
    try { update(app, true); }
    finally { fs.rmdirSync(lock); }
}

try { main(); }
catch (error) { console.error(error.message); process.exitCode = 1; }
