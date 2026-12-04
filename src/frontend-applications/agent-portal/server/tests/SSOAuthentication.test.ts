/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import * as chai from 'chai';
import chaiAsPromised from 'chai-as-promised';
import { doSSOLogin } from '../routes/SSOAuthentication';
import { UserType } from '../../modules/user/model/UserType';
import { AuthenticationService } from '../../../../server/services/AuthenticationService';
import { IncomingHttpHeaders } from 'http';
import { MFAToken } from '../../modules/multifactor-authentication/model/MFAToken';
import { FastifyRequest } from 'fastify';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('SSO Authentication', () => {

    describe('Request with empty cookies and headers (initial site call)', () => {
        let originalDeleteSessionCookie;

        before(() => {
            originalDeleteSessionCookie = AuthenticationService.deleteSessionCookie;

            AuthenticationService.deleteSessionCookie = (request: FastifyRequest, application: string): void => {
                expect(request).not.undefined;
                expect(application).equals('agent-portal');
            }
        });

        const request = {
            cookies: {},
            headers: {}
        };

        const reply = {
            cookie: (name: string, value: any, options: any) => {
                expect(name).equals('agent-portal-authNegotiationDone');
                expect(value).true;
                expect(options.httpOnly).true;
                expect(options.path).equals('/');
            },
            header: (name: string, value: string) => {
                expect(name).equals('WWW-Authenticate');
                expect(value).equals('Negotiate');
            },
            status: (code: number) => {
                expect(code).equals(401);
            },
            type: (contentType: string) => {
                expect(contentType).equals('text/html; charset=utf-8');
            },
            send: (content: string) => {
                expect(typeof content === 'string').true;
            }
        }

        it('Should redirect to auth page and start negotiation process.', async () => {
            const ssoSuccess = await doSSOLogin(request as any, reply as any, true, '', UserType.AGENT, 'agent-portal');
            expect(ssoSuccess).true;
        })

        after(() => {
            AuthenticationService.deleteSessionCookie = originalDeleteSessionCookie;
        })

    });

    describe('Request with authNegotiationDone cookie but without authorization', () => {
        const request = {
            cookies: {
                'agent-portal-authNegotiationDone': true
            },
            headers: {}
        };

        const reply = {
            cookie: (name: string, value: any, options: any) => {
                expect(name).equals('agent-portal-authNoSSO');
                expect(value).true;
                expect(options.httpOnly).true;
                expect(options.path).equals('/');
            },
            clearCookie: (name: string) => {
                expect(name).equals('agent-portal-authNegotiationDone');
            }
        }

        it('Should return false -> Login Page should be loaded.', async () => {
            const ssoSuccess = await doSSOLogin(request as any, reply as any, true, '', UserType.AGENT, 'agent-portal');
            expect(ssoSuccess).false;
        })

    });

    describe('Request with authNoSSO cookie but without authorization', () => {
        const request = {
            cookies: {
                'agent-portal-authNoSSO': true
            },
            headers: {}
        };

        const reply = {
            cookie: (name: string, value: any, options: any) => {
                expect(name).equals('agent-portal-authNoSSO');
                expect(value).true;
                expect(options.httpOnly).true;
                expect(options.path).equals('/');
            }
        }

        it('Should return false -> Login Page should be loaded.', async () => {
            const ssoSuccess = await doSSOLogin(request as any, reply as any, true, '', UserType.AGENT, 'agent-portal');
            expect(ssoSuccess).false;
        })

    });

    describe('Request with Negotiate authorization header', () => {
        let originalLogin;
        let originalSetSessionCookie;

        before(() => {
            originalLogin = AuthenticationService.getInstance().login;
            originalSetSessionCookie = AuthenticationService.setSessionCookie;

            AuthenticationService.getInstance().login = async (
                login: string, password: string, userType: UserType,
                negotiateToken: string, mfaToken: MFAToken,
                clientRequestId: string, headers: IncomingHttpHeaders, fakeLogin?: boolean,
                additionalData?: any
            ): Promise<string> => {
                expect(login).equals('');
                expect(password).null;
                expect(userType).equals(UserType.AGENT);
                expect(negotiateToken).equals('negotiationToken');
                expect(mfaToken).null;
                expect(clientRequestId).null;
                expect(headers).null;
                expect(fakeLogin).false;
                expect(additionalData).undefined;
                return '1234567890';
            }

            AuthenticationService.setSessionCookie = (request: FastifyRequest, application: string, token: string): void => {
                expect(request).not.undefined;
                expect(application).equals('agent-portal');
                expect(token).equals('1234567890');
            }
        });

        /**
         * Fastify decodes query parameters once before the handler runs, so the mocked
         * query has to carry the ALREADY DECODED value. For the request
         * `?redirectUrl=%2Ftickets%2F3` that value is `/tickets/3`.
         *
         * Feeding an encoded value here would model a framework that does not decode and
         * would silently re-require the removed second `decodeURIComponent`.
         */
        function createNegotiateRequest(redirectUrl?: unknown): any {
            return {
                cookies: {},
                headers: {
                    authorization: 'Negotiate negotiationToken'
                },
                query: redirectUrl === undefined ? {} : { redirectUrl }
            };
        }

        /** Records the redirect target instead of asserting inside the callback. */
        function createNegotiateReply(): { redirects: string[]; reply: any } {
            const redirects: string[] = [];
            return {
                redirects,
                reply: {
                    clearCookie: (name: string) => {
                        expect(name).equals('agent-portal-authNegotiationDone');
                    },
                    redirect: (route: string) => {
                        redirects.push(route);
                    }
                }
            };
        }

        it('Should return true and redirect to redirectUrl.', async () => {
            const { redirects, reply } = createNegotiateReply();

            const ssoSuccess = await doSSOLogin(
                createNegotiateRequest('/tickets/3'), reply, true, '', UserType.AGENT, 'agent-portal'
            );

            expect(ssoSuccess).true;
            expect(redirects).to.deep.equal(['/tickets/3']);
        });

        it('Should prefix the base route for a legitimate redirectUrl.', async () => {
            const { redirects, reply } = createNegotiateReply();

            const ssoSuccess = await doSSOLogin(
                createNegotiateRequest('/tickets/3'), reply, true, '/kix', UserType.AGENT, 'agent-portal'
            );

            expect(ssoSuccess).true;
            expect(redirects).to.deep.equal(['/kix/tickets/3']);
        });

        /**
         * CWE-601 (KIX-17681): a BASE_ROUTE configured as '/' must not turn the
         * redirect protocol-relative at the reply.redirect() sink - '//tickets/3'
         * would navigate the browser to the foreign host "tickets".
         */
        it('Should not emit a protocol-relative redirect for a base route of "/".', async () => {
            const { redirects, reply } = createNegotiateReply();

            const ssoSuccess = await doSSOLogin(
                createNegotiateRequest('/tickets/3'), reply, true, '/', UserType.AGENT, 'agent-portal'
            );

            expect(ssoSuccess).true;
            expect(redirects).to.have.length(1);
            expect(redirects[0]).to.not.match(/^\/\//);
            expect(redirects[0]).to.equal('/tickets/3');
        });

        it('Should not emit a double slash for a base route with a trailing slash.', async () => {
            const { redirects, reply } = createNegotiateReply();

            const ssoSuccess = await doSSOLogin(
                createNegotiateRequest('/tickets/3'), reply, true, '/kix/', UserType.AGENT, 'agent-portal'
            );

            expect(ssoSuccess).true;
            expect(redirects).to.deep.equal(['/kix/tickets/3']);
        });

        it('Should redirect to the portal root when no redirectUrl is given.', async () => {
            const { redirects, reply } = createNegotiateReply();

            const ssoSuccess = await doSSOLogin(
                createNegotiateRequest(), reply, true, '', UserType.AGENT, 'agent-portal'
            );

            expect(ssoSuccess).true;
            expect(redirects).to.deep.equal(['/']);
        });

        // CWE-601 (KIX-17681): an untrusted redirectUrl must never reach the browser.
        const untrustedTargets: unknown[] = [
            'https://example.org',
            '//example.org',
            '/\\example.org',
            '/../http://evil.com',
            '/\t/evil.com',
            // what Fastify hands over for `?redirectUrl=%252F%252Fevil.com`
            '%2F%2Fevil.com',
            // repeated query parameter -> Fastify yields an array
            ['/tickets/3', '/evil']
        ];

        untrustedTargets.forEach((target) => {
            it(`Should fall back to the portal root for the untrusted target '${String(target)}'.`, async () => {
                const { redirects, reply } = createNegotiateReply();

                const ssoSuccess = await doSSOLogin(
                    createNegotiateRequest(target), reply, true, '', UserType.AGENT, 'agent-portal'
                );

                expect(ssoSuccess).true;
                expect(redirects).to.deep.equal(['/']);
                expect(redirects.join()).to.not.contain('evil');
                expect(redirects.join()).to.not.contain('example.org');
            });
        });

        it('Should not let a hostile base route override the redirect target.', async () => {
            const { redirects, reply } = createNegotiateReply();

            const ssoSuccess = await doSSOLogin(
                createNegotiateRequest('/tickets/3'), reply, true, 'https://evil.com', UserType.AGENT, 'agent-portal'
            );

            expect(ssoSuccess).true;
            expect(redirects).to.deep.equal(['/tickets/3']);
        });

        it('Should never emit a protocol-relative redirect for any untrusted input.', async () => {
            const hostileBaseRoutes = ['', '/', 'https://evil.com', '//evil.com', '/kix/'];

            for (const baseRoute of hostileBaseRoutes) {
                for (const target of untrustedTargets) {
                    const { redirects, reply } = createNegotiateReply();

                    await doSSOLogin(
                        createNegotiateRequest(target), reply, true, baseRoute, UserType.AGENT, 'agent-portal'
                    );

                    expect(redirects[0]).to.not.match(/^\/\//);
                }
            }
        });

        after(() => {
            AuthenticationService.getInstance().login = originalLogin;
            AuthenticationService.setSessionCookie = originalSetSessionCookie;
        })

    });
});
