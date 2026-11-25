// SPDX-License-Identifier: Apache-2.0
'use strict';

const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');

const meshScript = /<script\b[^>]*\ssrc\s*=\s*["']?[^"'<>\s]*\/common-0\.0\.1(?:-min)?\.js(?=["'\s?>])/i;
const consoleStylesheet = /<link\b[^>]*\shref\s*=\s*["']?[^"'<>\s]*\/console-v2-(?:login|devices)\.css(?=["'\s?>])/i;
const maxHtmlBytes = 2 * 1024 * 1024;

function healthOrigin(value = process.env.MC_HEALTH_URL || 'https://mc.sdic.ch') {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
        throw Error('MC_HEALTH_URL doit être une origine HTTPS sans chemin ni identifiants.');
    }
    return url.origin;
}

async function readHtml(response) {
    const decoder = new TextDecoder();
    let html = '';
    let bytes = 0;
    for await (const chunk of response.body || []) {
        bytes += chunk.byteLength;
        if (bytes > maxHtmlBytes) throw Error('Le HTML dépasse la taille maximale de la sonde.');
        html += decoder.decode(chunk, { stream: true });
    }
    return html + decoder.decode();
}

async function checkRoute(origin, route, versioned) {
    const paths = versioned ? ['/v2', '/v2/'] : ['/'];
    let url = new URL(route, origin);
    const nonce = randomUUID();
    const signal = AbortSignal.timeout(5000);

    for (let redirects = 0; redirects <= 2; redirects++) {
        url.searchParams.set('_mc_health', nonce);
        const response = await fetch(url, {
            redirect: 'manual',
            signal,
            headers: { 'Cache-Control': 'no-cache, no-store', Accept: 'text/html' }
        });
        if ([301, 302, 303, 307, 308].includes(response.status)) {
            const location = response.headers.get('location');
            await response.body?.cancel();
            if (!location || redirects === 2) throw Error('La redirection vers l’URL canonique n’a pas abouti.');
            const target = new URL(location, url);
            if (target.origin !== origin || target.username || target.password || !paths.includes(target.pathname)) {
                throw Error('Redirection hors du chemin attendu.');
            }
            url = target;
            continue;
        }
        if (response.status !== 200 || !/^text\/html\b/i.test(response.headers.get('content-type') || '')) {
            await response.body?.cancel();
            throw Error('Page HTML MeshCentral attendue, HTTP reçu : ' + response.status + '.');
        }
        const html = await readHtml(response);
        if (!meshScript.test(html) || consoleStylesheet.test(html) !== versioned) {
            throw Error('L’interface MeshCentral attendue est absente.');
        }
        return;
    }
}

async function probeRoutes(origin) {
    const routes = ['/', '/v2'];
    const results = await Promise.allSettled(routes.map((route, index) => checkRoute(origin, route, index === 1)));
    const failures = results.flatMap((result, index) => {
        if (result.status === 'fulfilled') return [];
        const error = result.reason;
        const detail = error.cause?.code || error.message;
        return [routes[index] + ' — ' + detail];
    });
    if (failures.length) throw Error('Sonde HTTPS en échec. ' + failures.join(' | '));
}

async function waitForRoutes(origin) {
    for (let attempt = 0; ; attempt++) {
        try { return await probeRoutes(origin); }
        catch (error) {
            if (attempt >= 3) throw error;
            await delay(2000);
        }
    }
}

module.exports = { healthOrigin, probeRoutes, waitForRoutes };
