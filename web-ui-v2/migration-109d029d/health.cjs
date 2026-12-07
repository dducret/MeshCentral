// SPDX-License-Identifier: Apache-2.0
'use strict';

const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');

const meshScript = /<script\b[^>]*\ssrc\s*=\s*["']?[^"'<>\s]*\/common-0\.0\.1(?:-min)?\.js(?=["'\s?>])/i;
const consoleStylesheet = /<link\b[^>]*\shref\s*=\s*["']?[^"'<>\s]*\/console-v2-(?:login|devices)\.css(?=["'\s?>])/i;
const maxHtmlBytes = 2 * 1024 * 1024;
const probeTimeoutMs = 5000;
const startupWaitMs = 90000;
const startupCodes = new Set(['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_SOCKET']);
const startupStatuses = new Set([502, 503, 504]);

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

async function checkRoute(origin, route, versioned, timeoutMs) {
    const paths = versioned ? ['/v2', '/v2/'] : ['/'];
    let url = new URL(route, origin);
    const nonce = randomUUID();
    const signal = AbortSignal.timeout(timeoutMs);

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
            const error = Error('Page HTML MeshCentral attendue, HTTP reçu : ' + response.status + '.');
            error.status = response.status;
            throw error;
        }
        const html = await readHtml(response);
        if (!meshScript.test(html) || consoleStylesheet.test(html) !== versioned) {
            throw Error('L’interface MeshCentral attendue est absente.');
        }
        return;
    }
}

async function probeRoutes(origin, timeoutMs = probeTimeoutMs) {
    const routes = ['/', '/v2'];
    const results = await Promise.allSettled(routes.map((route, index) => checkRoute(origin, route, index === 1, timeoutMs)));
    const failures = results.flatMap((result, index) => result.status === 'rejected' ? [{ route: routes[index], error: result.reason }] : []);
    if (failures.length) {
        const details = failures.map(({ route, error }) => route + ' — ' + (error.cause?.code || error.message));
        throw new AggregateError(failures.map(({ error }) => error), 'Sonde HTTPS en échec. ' + details.join(' | '));
    }
}

function isStartupFailure(error) {
    const cause = error.cause || error;
    if (cause instanceof AggregateError) return cause.errors.length > 0 && cause.errors.every(isStartupFailure);
    return error.name === 'TimeoutError' || startupCodes.has(cause.code) || startupStatuses.has(error.status);
}

async function waitForRoutes(origin, waitMs = startupWaitMs) {
    const deadline = performance.now() + waitMs;
    let invalidResponses = 0;
    for (;;) {
        const timeout = Math.max(1, Math.min(probeTimeoutMs, Math.ceil(deadline - performance.now())));
        try { return await probeRoutes(origin, timeout); }
        catch (error) {
            invalidResponses = error.errors?.every(isStartupFailure) ? 0 : invalidResponses + 1;
            const remaining = deadline - performance.now();
            if (remaining <= 0 || invalidResponses >= 4) throw error;
            await delay(Math.min(2000, remaining));
        }
    }
}

module.exports = { healthOrigin, probeRoutes, waitForRoutes };
