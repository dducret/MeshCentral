// SPDX-License-Identifier: Apache-2.0
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function readPatch(name) {
    return fs.readFileSync(path.join(__dirname, name + '.patch'), 'utf8').replace(/\r\n/g, '\n');
}

function applyPatch(directory, input, ...options) {
    const env = { ...process.env, GIT_CEILING_DIRECTORIES: path.dirname(directory) };
    const result = spawnSync('git', ['apply', ...options, '-'], { cwd: directory, env, input, encoding: 'utf8' });
    if (result.error) throw result.error;
    return result;
}

function requireSuccess(result, message) {
    if (result.status !== 0) throw Error(message + '\n' + result.stderr.trim());
}

function consolePatch(template) {
    // Keep the upstream options, including agent types added in later releases.
    const field = /^([ \t]*x \+= )addHtmlFormFloating\("Agents", ('<select id=d2agentType .+)$/m.exec(template);
    if (!field) throw Error('Le champ des agents pour les invitations a changé.');
    return readPatch('console-view')
        .replace(/^-[ \t]*x \+= addHtmlFormFloating\("Agents", '<select id=d2agentType .+$/m, () => '-' + field[0])
        .replace(/^\+[ \t]*x \+= invitationField\('d2agentType', "Agents", '<select id=d2agentType .+$/m,
            () => '+' + field[1] + "invitationField('d2agentType', \"Agents\", " + field[2]);
}

function generateView(source) {
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'meshcentral-web-v2-'));
    const views = path.join(scratch, 'views');
    const template = path.join(views, 'default3.handlebars');
    try {
        fs.mkdirSync(views);
        const original = fs.readFileSync(source, 'utf8').replace(/\r\n/g, '\n');
        // Keep the upstream counter markup while replacing the My Devices toolbar.
        const counterBlock = /^([ \t]+)<span id="p1(?:selected|search)countspan"[^\n]*\n[^\n]*\n\1<\/span>\n/gm;
        const counters = original.match(counterBlock) || [];
        if ((original.includes('id="p1selectedcountspan"') || original.includes('id="p1searchcountspan"')) &&
            counters.length !== 2) {
            throw Error('Les compteurs de la liste des appareils ont changé.');
        }
        fs.writeFileSync(template, original.replace(counterBlock, ''));
        requireSuccess(applyPatch(scratch, consolePatch(original)), 'Le gabarit Bootstrap a changé. Revoir console-view.patch.');
        if (!counters.length) return fs.readFileSync(template);

        const rendered = fs.readFileSync(template, 'utf8');
        const selectAllButton = /^[ \t]*<input type=button [^\n]* id=SelectAllButton [^\n]*\n/m;
        if (!selectAllButton.test(rendered)) throw Error('Le bouton de sélection de la liste des appareils a changé.');
        return Buffer.from(rendered.replace(selectAllButton, match => match + counters.join('')));
    } finally {
        if (fs.existsSync(template)) fs.unlinkSync(template);
        if (fs.existsSync(views)) fs.rmdirSync(views);
        fs.rmdirSync(scratch);
    }
}

function selectServerPatch(app, patches) {
    const failures = [];
    for (const name of patches) {
        const input = readPatch(name);
        const check = applyPatch(app, input, '--check', '--ignore-space-change');
        if (check.status === 0) return { input, applied: false };
        const reverse = applyPatch(app, input, '--check', '--reverse', '--ignore-space-change');
        if (reverse.status === 0) return { input, applied: true };
        failures.push(name + '.patch\n' + check.stderr.trim());
    }
    throw Error('Les points d’intégration serveur ont changé.\n' + failures.join('\n'));
}

function prepare(app, checkOnly) {
    const project = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8'));
    if (project.name !== 'meshcentral') throw Error('Indiquer la racine de MeshCentral.');
    const views = path.join(app, 'views');
    const view = generateView(path.join(views, 'default3.handlebars'));
    const serverPatches = [
        selectServerPatch(app, ['webserver', 'webserver-968eb83d', 'webserver-npm-1.3.1']),
        selectServerPatch(app, ['webserver-login', 'webserver-login-upgrade'])
    ];

    const assets = [
        ['server.cjs', 'web-ui-v2/server.cjs'],
        ['legacy-switch.js', 'public/scripts/console-v2-legacy-switch.js'],
        ['console-v2-devices.css', 'public/styles/console-v2-devices.css'],
        ['console-v2-login.css', 'public/styles/console-v2-login.css'],
        ['console-v2-login-labels.js', 'public/scripts/console-v2-login-labels.js']
    ].map(([source, target]) => [path.join(app, target), fs.readFileSync(path.join(__dirname, source))]);
    const target = path.join(views, 'default3-v2.handlebars');
    const translations = path.join(views, 'translations');
    const variants = fs.existsSync(path.join(views, 'default3-v2-min.handlebars')) ||
        (fs.existsSync(translations) && fs.readdirSync(translations).some(name => /^default3-v2(?:-min)?_.*\.handlebars$/.test(name)));
    if (variants && (!fs.existsSync(target) || !fs.readFileSync(target).equals(view))) {
        throw Error('Des variantes 2026 existent. Régénérer le lot dans une préparation propre pour éviter de les resservir.');
    }

    if (checkOnly) return;
    for (const [file, contents] of assets) {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, contents);
    }
    fs.writeFileSync(target, view);
    for (const patch of serverPatches) {
        if (!patch.applied) requireSuccess(applyPatch(app, patch.input, '--ignore-space-change'), 'Échec de l’application du patch serveur.');
    }
}

try {
    const [directory, option, extra] = process.argv.slice(2);
    if (!directory || (option && option !== '--check') || extra) throw Error('Usage: node prepare.cjs <racine MeshCentral> [--check]');
    prepare(path.resolve(directory), option === '--check');
    console.log(option === '--check' ? 'Points d’intégration et gabarit compatibles.' : 'Console 2026 préparée.');
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
