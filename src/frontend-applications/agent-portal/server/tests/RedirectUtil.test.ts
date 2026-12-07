/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import * as chai from 'chai';
import { RedirectUtil } from '../api/RedirectUtil';
import { APIUtil } from '../api/APIUtil';
import { APIHeader } from '../api/APIHeader';

const expect = chai.expect;

/** A protocol-relative result would resolve to a foreign host in the browser. */
const PROTOCOL_RELATIVE = /^\/\//;

describe('RedirectUtil', () => {

    describe('sanitize() - allowed same-origin targets', () => {

        const allowed: Array<[unknown, string]> = [
            ['/', '/'],
            ['/tickets/3', '/tickets/3'],
            ['/foo?a=b&c=d', '/foo?a=b&c=d'],
            ['/search#anchor', '/search#anchor'],
            // encoded slashes stay a same-origin path and are not decoded again
            ['/%2F%2Fevil.com', '/%2F%2Fevil.com'],
            // a dot inside a segment name is not a dot segment
            ['/file.txt', '/file.txt'],
            ['/v1.2/api', '/v1.2/api'],
            ['/.hidden', '/.hidden'],
            // unicode is legitimate path content
            ['/ticket?name=Übungsdatei', '/ticket?name=Übungsdatei']
        ];

        allowed.forEach(([input, expected]) => {
            it(`Should keep '${String(input)}'`, () => {
                expect(RedirectUtil.sanitize(input)).to.equal(expected);
            });
        });

        it('Should prefix a valid baseRoute', () => {
            expect(RedirectUtil.sanitize('/tickets/3', '/kix')).to.equal('/kix/tickets/3');
        });

        it('Should treat an empty baseRoute as no prefix', () => {
            expect(RedirectUtil.sanitize('/tickets/3', '')).to.equal('/tickets/3');
        });
    });

    describe('sanitize() - CWE-601 payloads must fall back to "/"', () => {

        const rejected: unknown[] = [
            'https://example.org',
            'http://example.org/x',
            '//example.org',
            '/\\example.org',
            'javascript:alert(1)',
            'data:text/html,<script>alert(1)</script>',
            '/\t/evil.com',
            '/\n/evil.com',
            '/ /evil.com',
            '/\u0000evil.com',
            // NBSP (U+00A0) is JS whitespace and stripped by browsers before navigation
            '/tickets/\u00A03',
            '/../http://evil.com',
            '/./admin',
            '/tickets/..',
            '/foo/../../bar',
            '%2F%2Fevil.com',
            'example.org',
            '',
            undefined,
            null,
            42,
            ['/tickets/3'],
            { toString: () => '/tickets/3' }
        ];

        rejected.forEach((input) => {
            it(`Should reject ${JSON.stringify(String(input))}`, () => {
                expect(RedirectUtil.sanitize(input)).to.equal('/');
            });
        });
    });

    describe('sanitize() - baseRoute hardening (kix-base-route header)', () => {

        it('Should drop an absolute baseRoute from the request header', () => {
            expect(RedirectUtil.sanitize('/', 'https://evil.com')).to.equal('/');
        });

        it('Should drop a protocol-relative baseRoute', () => {
            expect(RedirectUtil.sanitize('/tickets/3', '//evil.com')).to.equal('/tickets/3');
        });

        it('Should drop a baseRoute containing dot segments', () => {
            expect(RedirectUtil.sanitize('/', '/../x')).to.equal('/');
        });

        it('Should drop a non-string baseRoute', () => {
            expect(RedirectUtil.sanitize('/', 0)).to.equal('/');
        });

        it('Should keep a valid baseRoute and reject a hostile target', () => {
            expect(RedirectUtil.sanitize('https://example.org', '/kix')).to.equal('/kix/');
        });

        /**
         * A baseRoute of exactly '/' passes isSafeRelative(), but concatenating it
         * with a target that also starts with '/' yields '//' - a protocol-relative
         * URL that the browser resolves to a FOREIGN host ('//tickets/3' -> "tickets").
         * That would re-open CWE-601 through the client controlled header.
         */
        it('Should never return a protocol-relative URL when baseRoute is "/"', () => {
            const result = RedirectUtil.sanitize('/tickets/3', '/');

            expect(result).to.not.match(PROTOCOL_RELATIVE);
            expect(result).to.equal('/tickets/3');
        });

        it('Should collapse "/" + "/" into the portal root instead of "//"', () => {
            const result = RedirectUtil.sanitize('/', '/');

            expect(result).to.not.match(PROTOCOL_RELATIVE);
            expect(result).to.equal('/');
        });

        it('Should strip a trailing slash from the validated baseRoute', () => {
            expect(RedirectUtil.sanitize('/tickets/3', '/kix/')).to.equal('/kix/tickets/3');
        });

        it('Should strip multiple trailing slashes from the baseRoute', () => {
            const result = RedirectUtil.sanitize('/tickets/3', '/kix///');

            expect(result).to.equal('/kix/tickets/3');
            expect(result).to.not.contain('//');
        });

        it('Should never produce a double slash for any validated baseRoute', () => {
            ['/kix', '/kix/', '/', '//', '/a/b/'].forEach((base) => {
                expect(RedirectUtil.sanitize('/tickets/3', base)).to.not.match(PROTOCOL_RELATIVE);
            });
        });
    });

    /**
     * Pins the composition used by the POST /session login handler:
     * APIUtil.getRequestData() reads `baseRoute` from the client controlled
     * `kix-base-route` header and RedirectUtil.sanitize() consumes it. Tested
     * without a Fastify instance because every existing Fastify integration spec
     * in this repo is commented out.
     */
    describe('sanitize() composed with APIUtil.getRequestData() (login handler chain)', () => {

        function requestDataWith(baseRoute: unknown, redirectUrl: unknown): string {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent-portal',
                    [APIHeader.KIX_HEADER_BASE_ROUTE]: baseRoute
                },
                cookies: {}
            };
            const { baseRoute: resolvedBaseRoute } = APIUtil.getRequestData(req);
            return RedirectUtil.sanitize(redirectUrl, resolvedBaseRoute);
        }

        it('Should not let a hostile base route header prefix the target', () => {
            expect(requestDataWith('https://evil.com', '/')).to.equal('/');
        });

        it('Should not let a protocol-relative base route header prefix the target', () => {
            expect(requestDataWith('//evil.com', '/tickets/3')).to.equal('/tickets/3');
        });

        it('Should keep a legitimate base route prefix', () => {
            expect(requestDataWith('/kix', '/tickets/3')).to.equal('/kix/tickets/3');
        });

        it('Should reject a hostile body target even with a legitimate base route', () => {
            expect(requestDataWith('/kix', 'https://example.org')).to.equal('/kix/');
        });

        it('Should reject both hostile values at once', () => {
            expect(requestDataWith('https://evil.com', 'https://example.org')).to.equal('/');
        });

        it('Should fall back to the root without a base route header', () => {
            expect(requestDataWith(undefined, '/../http://evil.com')).to.equal('/');
        });

        it('Should reject a repeated query parameter array as body value', () => {
            expect(requestDataWith('/kix', ['/tickets/3', '/evil'])).to.equal('/kix/');
        });

        /**
         * '/' is a legitimate relative header value on its own, so isSafeRelative
         * accepts it - the protocol-relative URL only arises from the concatenation.
         */
        it('Should not let a base route header of "/" turn the target protocol-relative', () => {
            const result = requestDataWith('/', '/tickets/3');

            expect(result).to.not.match(PROTOCOL_RELATIVE);
            expect(result).to.equal('/tickets/3');
        });

        it('Should normalize a trailing slash coming from the header', () => {
            expect(requestDataWith('/kix/', '/tickets/3')).to.equal('/kix/tickets/3');
        });
    });

    describe('isSafeRelative()', () => {

        it('Should report the trust decision without transforming the value', () => {
            expect(RedirectUtil.isSafeRelative('/tickets/3')).to.be.true;
            expect(RedirectUtil.isSafeRelative('//evil.com')).to.be.false;
            expect(RedirectUtil.isSafeRelative(undefined)).to.be.false;
        });

        it('Should accept "/" itself as a safe relative value', () => {
            expect(RedirectUtil.isSafeRelative('/')).to.be.true;
        });
    });

    describe('sanitizeCallbackUrl() - OIDC returnUrl', () => {

        const req = { headers: { host: 'kix.example.com' } };
        const reqWithPort = { headers: { host: 'kix.example.com:8443' } };
        const FALLBACK = '/auth';

        it('Should accept a same-origin callback', () => {
            expect(RedirectUtil.sanitizeCallbackUrl('https://kix.example.com/auth', req, FALLBACK))
                .to.equal('https://kix.example.com/auth');
        });

        it('Should preserve query parameters of a same-origin callback', () => {
            expect(RedirectUtil.sanitizeCallbackUrl('https://kix.example.com/auth?x=1', req, FALLBACK))
                .to.equal('https://kix.example.com/auth?x=1');
        });

        it('Should normalize dot segments away', () => {
            expect(RedirectUtil.sanitizeCallbackUrl('https://kix.example.com/auth/../evil', req, FALLBACK))
                .to.equal('https://kix.example.com/evil');
        });

        it('Should drop a fragment', () => {
            expect(RedirectUtil.sanitizeCallbackUrl('https://kix.example.com/auth#frag', req, FALLBACK))
                .to.equal('https://kix.example.com/auth');
        });

        it('Should require the port to match exactly', () => {
            expect(RedirectUtil.sanitizeCallbackUrl('https://kix.example.com:8443/auth', reqWithPort, FALLBACK))
                .to.equal('https://kix.example.com:8443/auth');
            expect(RedirectUtil.sanitizeCallbackUrl('https://kix.example.com/auth', reqWithPort, FALLBACK))
                .to.equal(FALLBACK);
        });

        const rejected: unknown[] = [
            'https://evil.com/auth',
            'https://kix.example.com.evil.com/auth',
            'https://evil.com/kix.example.com',
            'http://kix.example.com@evil.com/auth',
            'javascript:alert(1)',
            'data:text/html,base64',
            '//kix.example.com/auth',
            'not a url',
            '',
            undefined,
            null,
            42,
            ['https://kix.example.com/auth']
        ];

        rejected.forEach((input) => {
            it(`Should reject ${JSON.stringify(String(input))}`, () => {
                expect(RedirectUtil.sanitizeCallbackUrl(input, req, FALLBACK)).to.equal(FALLBACK);
            });
        });

        it('Should fall back when the request carries no host header', () => {
            expect(RedirectUtil.sanitizeCallbackUrl('https://kix.example.com/auth', { headers: {} }, FALLBACK))
                .to.equal(FALLBACK);
        });

        it('Should fall back when req is missing entirely', () => {
            expect(RedirectUtil.sanitizeCallbackUrl('https://kix.example.com/auth', undefined, FALLBACK))
                .to.equal(FALLBACK);
        });
    });
});
