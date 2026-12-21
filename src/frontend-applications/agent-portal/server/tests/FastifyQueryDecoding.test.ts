/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import * as chai from 'chai';
import Fastify, { FastifyInstance } from 'fastify';
import { RedirectUtil } from '../api/RedirectUtil';

const expect = chai.expect;

/**
 * Pins the framework contract that the KIX-17681 redirect validation relies on:
 * Fastify decodes query parameters EXACTLY ONCE.
 *
 * The second `decodeURIComponent` that was removed from the login routes only
 * made sense under the assumption that `req.query` still holds percent-encoded
 * values. That assumption is wrong - and it was previously "proven" by a unit
 * test mock that fed `encodeURIComponent()` output directly into `req.query`,
 * bypassing the parser. The mock encoded the assumption, the production code
 * compensated for it, and the two confirmed each other.
 *
 * This spec runs a real Fastify instance so a query parser change or a Fastify
 * upgrade fails loudly here instead of silently corrupting every deep link that
 * carries encoded characters.
 */
describe('Fastify query decoding contract (basis of KIX-17681)', () => {

    let fastify: FastifyInstance;

    before(async () => {
        fastify = Fastify({ logger: false });
        fastify.get('/probe', async (req) => ({
            redirectUrl: (req.query as any).redirectUrl,
            authmethod: (req.query as any).authmethod
        }));
        await fastify.ready();
    });

    after(async () => {
        await fastify.close();
    });

    async function probe(queryString: string): Promise<any> {
        const response = await fastify.inject({ method: 'GET', url: `/probe?${queryString}` });
        expect(response.statusCode, `probe request must succeed for ${queryString}`).to.equal(200);
        return JSON.parse(response.payload);
    }

    it('Should decode a single-encoded path exactly once', async () => {
        // what FastifyAuthentication.verifyToken produces for /tickets/3
        const result = await probe('redirectUrl=%2Ftickets%2F3');

        expect(result.redirectUrl).to.equal('/tickets/3');
    });

    it('Should decode a double-encoded value once and not twice', async () => {
        // `%252F%252Fevil.com` is the smuggling payload reported in KIX-17681.
        // A second decodeURIComponent would turn it into the protocol-relative
        // `//evil.com`, which the browser resolves to a foreign host.
        const result = await probe('redirectUrl=%252F%252Fevil.com');

        expect(result.redirectUrl).to.equal('%2F%2Fevil.com');
        expect(result.redirectUrl).to.not.equal('//evil.com');
    });

    it('Should keep encoded ampersands intact so deep links survive', async () => {
        // encodeURIComponent('/search?query=a%26b') - a search for the literal "a&b".
        // The removed second decode turned this into '/search?query=a&b', splitting
        // the search term and adding a phantom parameter.
        const result = await probe('redirectUrl=%2Fsearch%3Fquery%3Da%2526b');

        expect(result.redirectUrl).to.equal('/search?query=a%26b');
    });

    it('Should hand over raw JSON decoded, matching the OIDC authmethod contract', async () => {
        // login-component sends `authmethod=${JSON.stringify(method)}` WITHOUT
        // encodeURIComponent and OpenIdRouterHandler parses it WITHOUT
        // decodeURIComponent. That only works because Fastify decodes once -
        // independent production evidence for this contract.
        const result = await probe('authmethod=%7B%22name%22%3A%22oidc%22%7D');

        expect(result.authmethod).to.equal('{"name":"oidc"}');
        expect(JSON.parse(result.authmethod)).to.deep.equal({ name: 'oidc' });
    });

    it('Should not produce a 5xx for a malformed percent sequence', async () => {
        const response = await fastify.inject({ method: 'GET', url: '/probe?redirectUrl=%GG' });

        // The parser may tolerate it (200) or reject it (400); it must not crash.
        // The exact decoded value is an implementation detail and not asserted.
        expect(response.statusCode, 'malformed encoding must not crash the route').to.be.below(500);

        if (response.statusCode === 200) {
            const result = JSON.parse(response.payload);
            // whatever survives must never become an external redirect
            expect(RedirectUtil.sanitize(result.redirectUrl)).to.equal('/');
        }
    });

    describe('combined with RedirectUtil.sanitize()', () => {

        it('Should accept the decoded deep link as same-origin', async () => {
            const { redirectUrl } = await probe('redirectUrl=%2Fsearch%3Fquery%3Da%2526b');

            expect(RedirectUtil.sanitize(redirectUrl)).to.equal('/search?query=a%26b');
        });

        it('Should accept an encoded JSON payload inside the query', async () => {
            // encodeURIComponent('/graph?graphOptions=%5B%7B%22id%22%3A1%7D%5D')
            const { redirectUrl } = await probe(
                'redirectUrl=%2Fgraph%3FgraphOptions%3D%255B%257B%2522id%2522%253A1%257D%255D'
            );

            expect(redirectUrl).to.equal('/graph?graphOptions=%5B%7B%22id%22%3A1%7D%5D');
            expect(RedirectUtil.sanitize(redirectUrl)).to.equal(redirectUrl);
        });

        it('Should reject the decoded smuggling payload', async () => {
            const { redirectUrl } = await probe('redirectUrl=%252F%252Fevil.com');

            expect(RedirectUtil.sanitize(redirectUrl)).to.equal('/');
        });

        it('Should reject an absolute external URL', async () => {
            const { redirectUrl } = await probe('redirectUrl=https%3A%2F%2Fexample.org');

            expect(redirectUrl).to.equal('https://example.org');
            expect(RedirectUtil.sanitize(redirectUrl)).to.equal('/');
        });
    });
});
