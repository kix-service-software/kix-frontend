/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

/* tslint:disable */

import * as chai from 'chai';
import chaiAsPromised from 'chai-as-promised';

import { HttpService } from '../../../../../frontend-applications/agent-portal/server/services/HttpService';
import { CacheService } from '../../../../../frontend-applications/agent-portal/server/services/cache';
import { ConfigurationService } from '../../../../../server/services/ConfigurationService';
import { AuthenticationService } from '../../../../../server/services/AuthenticationService';
import { LoggingService } from '../../../../../server/services/LoggingService';
import { RequestCounter } from '../../../../../server/services/RequestCounter';
import { HTTPRequestLogger } from '../../../../../server/services/HTTPRequestLogger';
import { KIXObjectServiceRegistry } from '../../../../../frontend-applications/agent-portal/server/services/KIXObjectServiceRegistry';
import { IdService } from '../../../../../frontend-applications/agent-portal/model/IdService';
import { RequestMethod } from '../../../../../server/model/rest/RequestMethod';
import { KIXObjectType } from '../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { UserType } from '../../../../../frontend-applications/agent-portal/modules/user/model/UserType';
import { PermissionError } from '../../../../../frontend-applications/agent-portal/modules/user/model/PermissionError';
import { SocketAuthenticationError } from '../../../../../server/model/SocketAuthenticationError';
import { Error as KIXError } from '../../../../../server/model/Error';
import { HTTPResponse } from '../../../../../frontend-applications/agent-portal/server/services/HTTPResponse';
import { OptionsResponse } from '../../../../../server/model/rest/OptionsResponse';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Server / Services / HttpService', () => {

    let service: HttpService;
    const originals: any = {};

    let cacheStub: any;
    let cacheStore: Map<string, any>;
    let cacheLog: Array<{ op: string, key: string, prefix?: string, value?: any }>;
    let deleteKeysLog: Array<string | undefined>;
    let deleteKeysShouldThrow: boolean;
    let ignoredPrefixes: string[];

    let authStub: any;
    let authGetBackendTokenResult: any;
    let decodedTokenResult: any;

    let loggingStub: any;
    let errorLogs: any[][];
    let infoLogs: any[][];
    let debugLogs: any[][];
    let isDebugResult: boolean;

    let counterCalls: any[][];

    let startCalls: any[][];
    let stopCalls: any[][];

    let loadObjectsCalls: any[][];
    let loadObjectsResult: any;
    let loadObjectsError: any;

    let generateIdCalls: string[];
    let generatedId: string;

    let axiosCalls: any[];
    let axiosResponse: any;
    let axiosError: any;

    let dateNowOriginal: (() => number) | undefined;

    function roleCacheKey(userId: number | string, userType: string): string {
        return (HttpService as any).roleIdsCacheKey(userId, userType);
    }

    function setRoleCache(userId: number | string, userType: string, roleIds: number[]): void {
        cacheStore.set(`USER_ROLE_IDS;${roleCacheKey(userId, userType)}`, roleIds);
    }

    function setCache(prefix: string, key: string, value: any): void {
        cacheStore.set(`${prefix};${key}`, value);
    }

    function getCache(prefix: string, key: string): any {
        return cacheStore.get(`${prefix};${key}`);
    }

    beforeEach(() => {
        cacheStore = new Map<string, any>();
        cacheLog = [];
        deleteKeysLog = [];
        deleteKeysShouldThrow = false;
        ignoredPrefixes = [];

        cacheStub = {
            adddIgnorePrefixes: (prefixes: string[]) => {
                ignoredPrefixes = prefixes;
            },
            get: async (key: string, prefix?: string) => {
                cacheLog.push({ op: 'get', key, prefix });
                const storeKey = `${prefix};${key}`;
                return cacheStore.has(storeKey) ? cacheStore.get(storeKey) : undefined;
            },
            set: (key: string, value: any, prefix?: string) => {
                cacheLog.push({ op: 'set', key, prefix, value });
                cacheStore.set(`${prefix};${key}`, value);
            },
            deleteKeys: async (prefix?: string) => {
                deleteKeysLog.push(prefix);
                if (deleteKeysShouldThrow) {
                    throw new Error('cache failure');
                }
                return null;
            }
        };

        originals.cacheGetInstance = CacheService.getInstance;
        (CacheService as any).getInstance = () => cacheStub;

        originals.configGetEnvString = ConfigurationService.getEnvString;
        originals.configGetBackendAPIToken = ConfigurationService.getBackendAPIToken;
        (ConfigurationService as any).getEnvString = (name: string) => {
            return name === 'BACKEND_API_URL' ? 'http://api.example' : '';
        };
        (ConfigurationService as any).getBackendAPIToken = () => 'backend-token';

        authGetBackendTokenResult = 'backend-token';
        decodedTokenResult = { UserID: 1, UserType: UserType.AGENT };
        authStub = {
            getBackendToken: () => authGetBackendTokenResult,
            decodeToken: () => decodedTokenResult
        };
        originals.authGetInstance = AuthenticationService.getInstance;
        (AuthenticationService as any).getInstance = () => authStub;

        errorLogs = [];
        infoLogs = [];
        debugLogs = [];
        isDebugResult = false;
        loggingStub = {
            error: (...args: any[]) => {
                errorLogs.push(args);
            },
            info: (...args: any[]) => {
                infoLogs.push(args);
            },
            debug: (...args: any[]) => {
                debugLogs.push(args);
            },
            isDebug: () => isDebugResult
        };
        originals.loggingGetInstance = LoggingService.getInstance;
        (LoggingService as any).getInstance = () => loggingStub;

        counterCalls = [];
        originals.counterGetInstance = RequestCounter.getInstance;
        (RequestCounter as any).getInstance = () => ({
            setPendingHTTPRequestCount: (...args: any[]) => {
                counterCalls.push(args);
            }
        });

        startCalls = [];
        stopCalls = [];
        originals.httpLoggerGetInstance = HTTPRequestLogger.getInstance;
        (HTTPRequestLogger as any).getInstance = () => ({
            start: (...args: any[]) => {
                startCalls.push(args);
                return 'profile-1';
            },
            stop: (...args: any[]) => {
                stopCalls.push(args);
            }
        });

        loadObjectsCalls = [];
        loadObjectsResult = { objects: [] };
        loadObjectsError = undefined;
        originals.registryGetServiceInstance = KIXObjectServiceRegistry.getServiceInstance;
        (KIXObjectServiceRegistry as any).getServiceInstance = (type: string) => {
            if (type === KIXObjectType.ROLE) {
                return {
                    loadObjects: async (...args: any[]) => {
                        loadObjectsCalls.push(args);
                        if (loadObjectsError) {
                            throw loadObjectsError;
                        }
                        return loadObjectsResult;
                    }
                };
            }
            return {};
        };

        generateIdCalls = [];
        generatedId = '123';
        originals.idGenerate = IdService.generateDateBasedId;
        (IdService as any).generateDateBasedId = (prefix: string) => {
            generateIdCalls.push(prefix);
            return `${prefix}${generatedId}`;
        };

        axiosCalls = [];
        axiosError = undefined;
        axiosResponse = { status: 200, data: { ok: true }, headers: {} };

        (HttpService as any).INSTANCE = undefined;
        service = HttpService.getInstance();
        (service as any).requestPromises = new Map<string, Promise<any>>();
        (service as any).apiURL = 'http://api.example';
        (service as any).axios = async (options: any) => {
            axiosCalls.push(options);
            if (axiosError) {
                throw axiosError;
            }
            return axiosResponse;
        };
    });

    afterEach(() => {
        (CacheService as any).getInstance = originals.cacheGetInstance;
        (ConfigurationService as any).getEnvString = originals.configGetEnvString;
        (ConfigurationService as any).getBackendAPIToken = originals.configGetBackendAPIToken;
        (AuthenticationService as any).getInstance = originals.authGetInstance;
        (LoggingService as any).getInstance = originals.loggingGetInstance;
        (RequestCounter as any).getInstance = originals.counterGetInstance;
        (HTTPRequestLogger as any).getInstance = originals.httpLoggerGetInstance;
        (KIXObjectServiceRegistry as any).getServiceInstance = originals.registryGetServiceInstance;
        (IdService as any).generateDateBasedId = originals.idGenerate;

        if (dateNowOriginal) {
            Date.now = dateNowOriginal;
            dateNowOriginal = undefined;
        }

        (HttpService as any).INSTANCE = undefined;
    });

    describe('getInstance', () => {

        it('Should create a configured singleton instance', async () => {
            expect(ignoredPrefixes, 'constructor must register the USER_ROLE_IDS cache ignore prefix').to.deep.equal(['USER_ROLE_IDS']);
            expect((service as any).apiURL, 'api URL must be read from configuration').to.equal('http://api.example');
            expect(service, 'service instance must be created').to.not.equal(undefined);
        });

        it('Should return the same instance on repeated calls', async () => {
            const second = HttpService.getInstance();
            expect(second, 'singleton must be stable').to.equal(service);
        });

    });

    describe('setUserRoleIds', () => {

        it('Should return null when no user is provided', async () => {
            const result = await service.setUserRoleIds(null as any);

            expect(result, 'without a user no role ids can be determined').to.equal(null);
            expect(loadObjectsCalls.length, 'no role service call must be made').to.equal(0);
        });

        it('Should load roles sorted and pass fixed service parameters', async () => {
            const user = { UserID: 1, RoleIDs: [3, 1, 2] } as any;

            await service.setUserRoleIds(user, UserType.AGENT);

            expect(loadObjectsCalls.length, 'roles must be loaded once').to.equal(1);
            expect(loadObjectsCalls[0][0], 'backend API token must be used').to.equal('backend-token');
            expect(loadObjectsCalls[0][1], 'requestor must be HTTPService').to.equal('HTTPService');
            expect(loadObjectsCalls[0][2], 'object type must be ROLE').to.equal(KIXObjectType.ROLE);
            expect(loadObjectsCalls[0][3], 'role ids must be sorted').to.deep.equal([1, 2, 3]);
            expect(loadObjectsCalls[0][4], 'filter must remain null').to.equal(null);
            expect(loadObjectsCalls[0][5], 'sort must remain null').to.equal(null);
            expect(loadObjectsCalls[0][6], 'cache usage must be disabled').to.equal(false);
        });

        it('Should return null and log an error when role loading rejects', async () => {
            loadObjectsError = new Error('role load failed');

            const result = await service.setUserRoleIds({ UserID: 1, RoleIDs: [1] } as any, UserType.AGENT);

            expect(result, 'failed role loading must result in null').to.equal(null);
            expect(errorLogs.length, 'failure must be logged').to.be.greaterThan(0);
            expect(errorLogs[0][0], 'log message must identify role loading failure').to.equal('setUserRoleIds: role load failed');
        });

        it('Should return null when the role response has no objects', async () => {
            loadObjectsResult = {};

            const result = await service.setUserRoleIds({ UserID: 1, RoleIDs: [1] } as any, UserType.AGENT);

            expect(result, 'missing role objects must result in null').to.equal(null);
            expect(cacheStore.size, 'no role ids may be cached').to.equal(0);
        });

        it('Should cache role ids for every UserType when userType is undefined', async () => {
            loadObjectsResult = { objects: [{ ID: 5, UsageContext: 3 }] };

            const result = await service.setUserRoleIds({ UserID: 7, RoleIDs: [1] } as any, undefined);

            expect(result, 'undefined user type must not return type specific roles').to.equal(null);

            const values = Object.values(UserType) as string[];
            values.forEach((ut) => {
                const cached = getCache('USER_ROLE_IDS', roleCacheKey(7, ut));
                expect(cached, `roles must be cached for user type ${ut}`).to.deep.equal([5]);
            });
        });

        it('Should return agent role ids including UsageContext 3 for agents', async () => {
            loadObjectsResult = {
                objects: [
                    { ID: 1, UsageContext: 1 },
                    { ID: 2, UsageContext: 3 },
                    { ID: 3, UsageContext: 2 }
                ]
            };

            const result = await service.setUserRoleIds({ UserID: 8, RoleIDs: [1, 2, 3] } as any, UserType.AGENT);

            expect(result, 'agent roles must include context 1 and 3').to.deep.equal([1, 2]);
        });

        it('Should return null for a userType that is not a UserType value', async () => {
            loadObjectsResult = { objects: [{ ID: 1, UsageContext: 3 }] };

            const result = await service.setUserRoleIds({ UserID: 9, RoleIDs: [1] } as any, 'Unknown' as any);

            expect(result, 'unknown user type must not match any enum value').to.equal(null);
            expect(cacheStore.size, 'unknown user type must not be cached').to.equal(0);
        });

        it('Should reuse a concurrent role request for the same user', async () => {
            loadObjectsResult = { objects: [{ ID: 1, UsageContext: 1 }] };
            const user = { UserID: 10, RoleIDs: [1] } as any;

            const p1 = service.setUserRoleIds(user, UserType.AGENT);
            const p2 = service.setUserRoleIds(user, UserType.AGENT);
            await Promise.all([p1, p2]);

            expect(loadObjectsCalls.length, 'concurrent calls must be deduplicated').to.equal(1);
        });

        it('Should not cache roles when no role matches the requested usage context', async () => {
            loadObjectsResult = { objects: [{ ID: 1, UsageContext: 2 }] };

            const result = await service.setUserRoleIds({ UserID: 11, RoleIDs: [1] } as any, UserType.AGENT);

            expect(result, 'no matching agent roles must return null').to.equal(null);
            expect(cacheStore.size, 'no matching roles must not be cached').to.equal(0);
        });

        it('Should cache roles for all types but return null when userType is null', async () => {
            loadObjectsResult = { objects: [{ ID: 9, UsageContext: 3 }] };

            const result = await service.setUserRoleIds({ UserID: 12, RoleIDs: [1] } as any, null as any);

            expect(result, 'null user type must not return type specific roles').to.equal(null);
            expect(
                getCache('USER_ROLE_IDS', roleCacheKey(12, UserType.AGENT)),
                'roles must still be cached for matching enum values'
            ).to.deep.equal([9]);
        });

    });

    describe('get', () => {

        it('Should return a cached response without issuing a request', async () => {
            // The cache key is built from token, resource and serialized query parameters.
            setCache('prefix', 'token1;resource;{}', { cached: true });

            const result = await service.get('resource', {}, 'token1', 'req', 'prefix', true, true);

            expect(result, 'cached value must be returned').to.deep.equal({ cached: true });
            expect(axiosCalls.length, 'no HTTP request must be issued').to.equal(0);
            expect(counterCalls.length, 'pending counter must not be updated').to.equal(0);
        });

        it('Should return an HTTPResponse with parsed total count headers', async () => {
            axiosResponse = {
                status: 200,
                data: { a: 1 },
                headers: {
                    'x-total-count-ticket': '5',
                    'x-total-count-order': 'not-a-number'
                }
            };

            const result = await service.get('resource', { q: 1 }, 'token1', 'req', '', false, true);

            expect(result, 'GET must be wrapped in HTTPResponse').to.be.instanceOf(HTTPResponse);
            // HTTPResponse exposes responseData and objectCounts, not data/totalCount.
            expect((result as any).responseData, 'response data must be passed through').to.deep.equal({ a: 1 });
            expect((result as any).objectCounts, 'total count headers must be normalized').to.deep.equal({ ticket: 5, order: 0 });
        });

        it('Should cache the response after a successful cached GET', async () => {
            axiosResponse = { status: 200, data: { ok: 1 }, headers: {} };

            await service.get('resource', { a: 1 }, 'token1', 'req', 'prefix', true, true);

            // The cache key is built from token, resource and serialized query parameters.
            const cached = getCache('prefix', 'token1;resource;{"a":1}');
            expect(cached, 'successful response must be cached').to.be.instanceOf(HTTPResponse);
            expect((service as any).requestPromises.size, 'pending promise must be removed').to.equal(0);
        });

        it('Should not read or write cache when useCache is false', async () => {
            await service.get('resource', {}, 'token1', 'req', 'prefix', false, true);

            expect(axiosCalls.length, 'request must be executed').to.equal(1);
            expect(cacheLog.filter((l) => l.op === 'set').length, 'no cache write must occur').to.equal(0);
            expect(counterCalls[0][1], 'pending counter must be marked as HTTP request').to.equal(true);
        });

        it('Should disable caching when buildCacheKey returns null', async () => {
            const result = await service.get('resource', {}, '', 'req', 'prefix', true, false);

            expect(result, 'request must still be executed').to.be.instanceOf(HTTPResponse);
            expect(cacheLog.filter((l) => l.op === 'set').length, 'no cache write must occur for null cache key').to.equal(0);
        });

        it('Should return an existing request promise without issuing a request', async () => {
            // Pending request promises are keyed by cache prefix and full cache key.
            (service as any).requestPromises.set('prefix;token1;resource;{}', Promise.resolve('dedup'));

            const result = await service.get('resource', {}, 'token1', 'req', 'prefix', true, true);

            expect(result, 'existing promise must be reused').to.equal('dedup');
            expect(axiosCalls.length, 'no HTTP request must be issued').to.equal(0);
        });

        it('Should update the pending request counter around a successful GET', async () => {
            await service.get('resource', {}, 'token1', 'req', 'prefix', true, true);

            expect(counterCalls.length, 'counter must be updated before and after request').to.equal(2);
            expect(counterCalls[0][0], 'one request must be pending').to.equal(1);
            expect(counterCalls[0][1], 'pending update must be marked as HTTP request').to.equal(true);
            expect(counterCalls[1][0], 'no request must remain pending').to.equal(0);
        });

        it('Should propagate request errors and remove the pending promise', async () => {
            axiosError = { response: { status: 400, statusText: 'Bad Request', data: { Code: 1, Message: 'bad' } } };

            let thrown: any;
            try {
                await service.get('resource', {}, 'token1', 'req', 'prefix', true, true);
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'request error must be propagated').to.be.instanceOf(KIXError);
            expect((service as any).requestPromises.size, 'pending promise must be removed after error').to.equal(0);
        });

        it('Should not cache the response when the request fails', async () => {
            axiosError = { response: { status: 400, statusText: 'Bad Request', data: { Code: 1, Message: 'bad' } } };

            let thrown: any;
            try {
                await service.get('resource', {}, 'token1', 'req', 'prefix', true, true);
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'error must be thrown').to.be.instanceOf(KIXError);
            expect(cacheLog.filter((l) => l.op === 'set').length, 'failed response must not be cached').to.equal(0);
        });

        it('Should send query parameters and GET method to axios', async () => {
            await service.get('resource', { Foo: 'bar' }, 'token1', 'req', '', false, true);

            expect(axiosCalls[0].method, 'HTTP method must be GET').to.equal(RequestMethod.GET);
            expect(axiosCalls[0].params, 'query parameters must be passed').to.deep.equal({ Foo: 'bar' });
        });

        it('Should use the raw token as cache key when useToken is true', async () => {
            await service.get('resource', {}, 'tokenX', 'req', 'p', true, true);

            // The cache key is built from token, resource and serialized query parameters.
            expect(getCache('p', 'tokenX;resource;{}'), 'token must be used as cache key').to.be.instanceOf(HTTPResponse);
        });

        it('Should ignore a falsy cached object and still issue the request', async () => {
            // The cache key is built from token, resource and serialized query parameters.
            setCache('prefix', 'token1;resource;{}', false);

            await service.get('resource', {}, 'token1', 'req', 'prefix', true, true);

            expect(axiosCalls.length, 'falsy cache value must not short-circuit the request').to.equal(1);
        });

        it('Should return empty total counts when response headers are missing', async () => {
            axiosResponse = { status: 200, data: {}, headers: undefined };

            const result = await service.get('resource', {}, 'token1', 'req', '', false, true);

            // HTTPResponse exposes total counts as objectCounts.
            expect((result as any).objectCounts, 'missing headers must result in empty count object').to.deep.equal({});
        });

        it('Should not share a cache entry between two customers with identical roles', async () => {
            decodedTokenResult = { UserID: 1, UserType: UserType.CUSTOMER };
            await service.get('resource', {}, 'cust-token-a', 'req', 'prefix', true, false);
            expect(axiosCalls.length, 'first customer must trigger a request').to.equal(1);
            expect(getCache('prefix', 'cust-token-a;resource;{}'), 'response must be cached under customer A token').to.be.instanceOf(HTTPResponse);

            decodedTokenResult = { UserID: 2, UserType: UserType.CUSTOMER };
            await service.get('resource', {}, 'cust-token-b', 'req', 'prefix', true, false);

            expect(axiosCalls.length, 'customer B must not reuse customer A cache entry').to.equal(2);
            expect(getCache('prefix', 'cust-token-b;resource;{}'), 'response must be cached under customer B token').to.be.instanceOf(HTTPResponse);
        });

        it('Should serve a cached response for the same customer token without a second request', async () => {
            decodedTokenResult = { UserID: 1, UserType: UserType.CUSTOMER };

            await service.get('resource', {}, 'cust-token', 'req', 'prefix', true, false);
            await service.get('resource', {}, 'cust-token', 'req', 'prefix', true, false);

            expect(axiosCalls.length, 'second call must be served from cache').to.equal(1);
            expect(getCache('prefix', 'cust-token;resource;{}'), 'response must be cached under the customer token').to.be.instanceOf(HTTPResponse);
            expect((service as any).requestPromises.size, 'no pending promise must remain').to.equal(0);
        });

    });

    describe('post', () => {

        it('Should post content and return response data', async () => {
            axiosResponse = { status: 201, data: { created: true }, headers: {} };

            const result = await service.post('resource', { a: 1 }, 'token', 'req', 'prefix');

            expect(result, 'POST must return response data').to.deep.equal({ created: true });
            expect(axiosCalls[0].method, 'HTTP method must be POST').to.equal(RequestMethod.POST);
        });

        it('Should send RelevantOrganisationID as query parameter', async () => {
            await service.post('resource', {}, 'token', 'req', 'prefix', true, 42);

            expect(axiosCalls[0].params, 'relevant organisation must be sent').to.deep.equal({ RelevantOrganisationID: 42 });
        });

        it('Should delete cache keys for the given prefix', async () => {
            await service.post('resource', {}, 'token', 'req', 'prefix');

            expect(deleteKeysLog, 'cache prefix must be deleted').to.deep.equal(['prefix']);
        });

        it('Should pass custom headers and remove content-length for POST', async () => {
            await service.post(
                'resource', { a: 1 }, 'token', 'req', 'prefix', true, undefined,
                { 'content-length': '10', 'X-Extra': 'yes' } as any
            );

            expect(axiosCalls[0].headers['content-length'], 'content-length must be removed').to.equal(undefined);
            expect(axiosCalls[0].headers['X-Extra'], 'custom headers must be preserved').to.equal('yes');
        });

        it('Should propagate errors and skip cache deletion when the request fails', async () => {
            axiosError = { response: { status: 400, statusText: 'Bad Request', data: { Code: 1, Message: 'bad' } } };

            let thrown: any;
            try {
                await service.post('resource', {}, 'token', 'req', 'prefix');
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'request error must be propagated').to.be.instanceOf(KIXError);
            expect(deleteKeysLog.length, 'cache deletion must be skipped on request error').to.equal(0);
        });

        it('Should return undefined when the response has no data', async () => {
            axiosResponse = { status: 200, headers: {} };

            const result = await service.post('resource', {}, 'token', 'req', 'prefix');

            expect(result, 'missing response data must result in undefined').to.equal(undefined);
        });

        it('Should mask password fields in the logged request body', async () => {
            await service.post('resource', { Password: 'secret', note: 'a\nb' }, 'token', 'req', 'prefix');

            const parameter = startCalls[0][2];
            expect(parameter, 'password must be masked').to.include('"Password":"*****"');
            expect(parameter, 'newline escape must be replaced').to.include('\n');
            expect(parameter, 'raw password must not be logged').to.not.include('secret');
        });

        it('Should keep non-password fields in the logged request body', async () => {
            await service.post('resource', { other: 'visible' }, 'token', 'req', 'prefix');

            const parameter = startCalls[0][2];
            expect(parameter, 'non-sensitive fields must remain in log parameter').to.include('"other":"visible"');
        });

        it('Should swallow cache deletion errors after a successful POST', async () => {
            deleteKeysShouldThrow = true;

            const result = await service.post('resource', {}, 'token', 'req', 'prefix');

            expect(result, 'POST must resolve despite cache deletion failure').to.deep.equal({ ok: true });
        });

    });

    describe('patch', () => {

        it('Should patch content and return response data', async () => {
            axiosResponse = { status: 200, data: { patched: true }, headers: {} };

            const result = await service.patch('resource', { a: 1 }, 'token', 'req', 'prefix', 7);

            expect(result, 'PATCH must return response data').to.deep.equal({ patched: true });
            expect(axiosCalls[0].method, 'HTTP method must be PATCH').to.equal(RequestMethod.PATCH);
        });

        it('Should send RelevantOrganisationID as query parameter', async () => {
            await service.patch('resource', {}, 'token', 'req', 'prefix', 7);

            expect(axiosCalls[0].params, 'relevant organisation must be sent').to.deep.equal({ RelevantOrganisationID: 7 });
        });

        it('Should delete cache keys for the given prefix', async () => {
            await service.patch('resource', {}, 'token', 'req', 'prefix', 7);

            expect(deleteKeysLog, 'cache prefix must be deleted').to.deep.equal(['prefix']);
        });

        it('Should propagate cache deletion errors', async () => {
            deleteKeysShouldThrow = true;

            let thrown: any;
            try {
                await service.patch('resource', {}, 'token', 'req', 'prefix', 7);
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'PATCH does not catch cache deletion errors').to.be.instanceOf(Error);
            expect(thrown.message, 'cache error must be propagated').to.equal('cache failure');
        });

        it('Should propagate request errors', async () => {
            axiosError = { response: { status: 400, statusText: 'Bad Request', data: { Code: 1, Message: 'bad' } } };

            let thrown: any;
            try {
                await service.patch('resource', {}, 'token', 'req', 'prefix', 7);
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'request error must be propagated').to.be.instanceOf(KIXError);
        });

        it('Should mask password fields in the logged request body', async () => {
            await service.patch('resource', { UserPw: 'secret' }, 'token', 'req', 'prefix', 7);

            const parameter = startCalls[0][2];
            expect(parameter, 'UserPw must be masked').to.include('"UserPw":"*****"');
            expect(parameter, 'raw password must not be logged').to.not.include('secret');
        });

    });

    describe('delete', () => {

        it('Should delete all resources and return no errors on success', async () => {
            const errors = await service.delete(['one', 'two'], 'token', 'req', 'prefix');

            expect(errors, 'successful deletes must return no errors').to.deep.equal([]);
            expect(axiosCalls.length, 'each resource must be requested').to.equal(2);
            expect(axiosCalls[0].method, 'HTTP method must be DELETE').to.equal(RequestMethod.DELETE);
        });

        it('Should collect errors from failed delete requests', async () => {
            axiosError = { response: { status: 400, statusText: 'Bad Request', data: { Code: 1, Message: 'bad' } } };

            const errors = await service.delete(['one'], 'token', 'req', 'prefix');

            expect(errors.length, 'failed delete must return one error').to.equal(1);
            expect(errors[0], 'error must be normalized as KIX error').to.be.instanceOf(KIXError);
        });

        it('Should continue deleting remaining resources after one failure', async () => {
            (service as any).axios = async (options: any) => {
                axiosCalls.push(options);
                if (options.url.includes('fail')) {
                    throw { response: { status: 400, statusText: 'Bad Request', data: { Code: 1, Message: 'bad' } } };
                }
                return { status: 200, data: {}, headers: {} };
            };

            const errors = await service.delete(['ok', 'fail'], 'token', 'req', 'prefix');

            expect(axiosCalls.length, 'all resources must be attempted').to.equal(2);
            expect(errors.length, 'only failed resource must produce an error').to.equal(1);
        });

        it('Should delete cache keys after all requests', async () => {
            await service.delete(['one'], 'token', 'req', 'prefix');

            expect(deleteKeysLog, 'cache prefix must be deleted').to.deep.equal(['prefix']);
        });

        it('Should not log backend errors when logError is false', async () => {
            axiosError = { response: { status: 500, statusText: 'Server Error', data: {} } };

            await service.delete(['one'], 'token', 'req', 'prefix', false);

            expect(errorLogs.length, 'logError=false must suppress backend error logging').to.equal(0);
        });

        it('Should log backend errors when logError is true', async () => {
            axiosError = { response: { status: 500, statusText: 'Server Error', data: {} } };

            await service.delete(['one'], 'token', 'req', 'prefix', true);

            expect(errorLogs.length, 'logError=true must log backend error').to.equal(1);
            expect(errorLogs[0][0], 'log must contain status and status text').to.equal('(500) Server Error');
        });

        it('Should return no errors and delete cache keys for an empty resource list', async () => {
            const errors = await service.delete([], 'token', 'req', 'prefix');

            expect(errors, 'no resources must return no errors').to.deep.equal([]);
            expect(deleteKeysLog, 'cache deletion must still run').to.deep.equal(['prefix']);
        });

    });

    describe('options', () => {

        it('Should return cached options without issuing a request', async () => {
            setRoleCache(1, UserType.AGENT, [10]);
            setCache('OPTION_COLLECTION', `10${UserType.AGENT}options`, { cached: true });

            const result = await service.options('token', 'options', {}, 'req', true);

            expect(result, 'cached options must be returned').to.deep.equal({ cached: true });
            expect(axiosCalls.length, 'no HTTP request must be issued').to.equal(0);
        });

        it('Should request options and cache an OptionsResponse', async () => {
            setRoleCache(1, UserType.AGENT, [10]);
            axiosResponse = { status: 200, headers: { allow: 'GET' }, data: { opts: [] } };

            const result = await service.options('token', 'options', {}, 'req', true);

            expect(result, 'options must be wrapped in OptionsResponse').to.be.instanceOf(OptionsResponse);
            expect((service as any).requestPromises.size, 'pending promise must be removed').to.equal(0);

            const cached = getCache('OPTION_COLLECTION', `10${UserType.AGENT}options`);
            expect(cached, 'options response must be cached').to.be.instanceOf(OptionsResponse);
        });

        it('Should use OPTION_COLLECTION cache type when collection is true', async () => {
            setRoleCache(1, UserType.AGENT, [10]);

            await service.options('token', 'options', {}, 'req', true);

            const cached = getCache('OPTION_COLLECTION', `10${UserType.AGENT}options`);
            expect(cached, 'collection=true must cache under OPTION_COLLECTION').to.be.instanceOf(OptionsResponse);
        });

        it('Should use OPTIONS cache type when collection is false', async () => {
            setRoleCache(1, UserType.AGENT, [10]);

            await service.options('token', 'options', {}, 'req', false);

            const cached = getCache(String(RequestMethod.OPTIONS), `10${UserType.AGENT}options`);
            expect(cached, 'collection=false must cache under OPTIONS').to.be.instanceOf(OptionsResponse);
        });

        it('Should use OPTION_COLLECTION cache type when collection is null', async () => {
            setRoleCache(1, UserType.AGENT, [10]);

            await service.options('token', 'options', {}, 'req', null as any);

            const cached = getCache('OPTION_COLLECTION', `10${UserType.AGENT}options`);
            expect(cached, 'collection=null must cache under OPTION_COLLECTION').to.be.instanceOf(OptionsResponse);
        });

        it('Should use OPTION_COLLECTION cache type when collection is undefined', async () => {
            setRoleCache(1, UserType.AGENT, [10]);

            await service.options('token', 'options', {}, 'req', undefined as any);

            const cached = getCache('OPTION_COLLECTION', `10${UserType.AGENT}options`);
            expect(cached, 'collection=undefined must cache under OPTION_COLLECTION').to.be.instanceOf(OptionsResponse);
        });

        it('Should generate a cache id and skip caching when no cache id can be built', async () => {
            const result = await service.options('', 'opts', {}, 'req', true);

            expect(result, 'options request must still succeed').to.be.instanceOf(OptionsResponse);
            expect(generateIdCalls, 'date based id must be generated').to.deep.equal(['options-']);
            expect(cacheLog.filter((l) => l.op === 'set').length, 'generated cache id must not be cached').to.equal(0);
        });

        it('Should reuse an existing options request promise', async () => {
            generatedId = '123';
            const raw = { headers: { h: '1' }, data: { d: 1 } };
            (service as any).requestPromises.set('options-123opts', Promise.resolve(raw));

            const result = await service.options('', 'opts', {}, 'req', true);

            expect(result, 'reused promise must produce an OptionsResponse').to.be.instanceOf(OptionsResponse);
            expect(axiosCalls.length, 'no HTTP request must be issued').to.equal(0);
        });

        it('Should remove the options request promise after success', async () => {
            setRoleCache(1, UserType.AGENT, [10]);

            await service.options('token', 'options', {}, 'req', true);

            expect((service as any).requestPromises.size, 'promise must be cleaned up').to.equal(0);
        });

        it('Should propagate options request errors and remove the promise', async () => {
            setRoleCache(1, UserType.AGENT, [10]);
            axiosError = { response: { status: 400, statusText: 'Bad Request', data: { Code: 1, Message: 'bad' } } };

            let thrown: any;
            try {
                await service.options('token', 'options', {}, 'req', true);
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'request error must be propagated').to.be.instanceOf(KIXError);
            expect((service as any).requestPromises.size, 'promise must be removed after error').to.equal(0);
        });

        it('Should send content as request data and use OPTIONS method', async () => {
            setRoleCache(1, UserType.AGENT, [10]);

            await service.options('token', 'options', { a: 1 }, 'req', true);

            expect(axiosCalls[0].method, 'HTTP method must be OPTIONS').to.equal(RequestMethod.OPTIONS);
            expect(axiosCalls[0].data, 'content must be sent as body').to.deep.equal({ a: 1 });
        });

    });

    describe('executeRequest', () => {

        it('Should throw a SocketAuthenticationError when no backend token is available', async () => {
            authGetBackendTokenResult = null;

            let thrown: any;
            try {
                await (service as any).executeRequest('resource', 'token', 'req', { method: RequestMethod.GET });
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'missing backend token must invalidate the request').to.be.instanceOf(SocketAuthenticationError);
            expect(axiosCalls.length, 'no HTTP request must be issued').to.equal(0);
        });

        it('Should set base URL, request URL and default headers', async () => {
            authGetBackendTokenResult = 'backend';
            const options: any = { method: RequestMethod.GET };

            await (service as any).executeRequest('resource', 'token', 'req-1', options);

            expect(options.baseURL, 'base URL must come from service configuration').to.equal('http://api.example');
            expect(options.url, 'request URL must be built from resource').to.equal('http://api.example/resource');
            expect(options.headers['Authorization'], 'backend token must be sent as token auth').to.equal('Token backend');
            expect(options.headers['KIX-Request-ID'], 'client request id must be forwarded').to.equal('req-1');
        });

        it('Should use a deterministic request timestamp when Date.now is frozen', async () => {
            dateNowOriginal = Date.now;
            Date.now = () => 1000;

            try {
                const options: any = { method: RequestMethod.GET };
                await (service as any).executeRequest('resource', 'token', 'req', options);

                expect(options.headers['KIX-Request-Timestamp'], 'timestamp must be seconds since epoch').to.equal(1);
            } finally {
                if (dateNowOriginal) {
                    Date.now = dateNowOriginal;
                    dateNowOriginal = undefined;
                }
            }
        });

        it('Should start the request logger with serialized GET parameters', async () => {
            const options: any = { method: RequestMethod.GET, params: { a: 1 } };

            await (service as any).executeRequest('resource', 'token', 'req', options);

            expect(startCalls[0][0], 'method must be logged').to.equal(RequestMethod.GET);
            expect(startCalls[0][1], 'resource must be logged').to.equal('resource');
            expect(startCalls[0][2], 'GET parameters must be serialized').to.equal(' {"a":1}');
            expect(startCalls[0][3], 'client request id must be logged').to.equal('req');
        });

        it('Should stop the request logger with the raw response', async () => {
            const raw = { status: 200, data: { ok: true }, headers: {} };
            axiosResponse = raw;

            await (service as any).executeRequest('resource', 'token', 'req', { method: RequestMethod.GET });

            expect(stopCalls[0][0], 'profile id must be stopped').to.equal('profile-1');
            expect(stopCalls[0][1], 'raw axios response must be passed to logger').to.equal(raw);
        });

        it('Should wrap GET responses in HTTPResponse', async () => {
            axiosResponse = { status: 200, data: { a: 1 }, headers: {} };

            const result = await (service as any).executeRequest('resource', 'token', 'req', { method: RequestMethod.GET });

            expect(result, 'GET must be normalized to HTTPResponse').to.be.instanceOf(HTTPResponse);
        });

        it('Should return the raw axios response for non-GET requests', async () => {
            const raw = { status: 200, data: { a: 1 }, headers: {} };
            axiosResponse = raw;

            const result = await (service as any).executeRequest(
                'resource', 'token', 'req', { method: RequestMethod.POST, data: { a: 1 } }
            );

            expect(result, 'non-GET must return raw response').to.equal(raw);
        });

        it('Should throw PermissionError for HTTP 403', async () => {
            axiosError = { response: { status: 403, statusText: 'Forbidden', data: { Code: 403, Message: 'no' } } };

            let thrown: any;
            try {
                await (service as any).executeRequest('resource', 'token', 'req', { method: RequestMethod.GET });
            } catch (e) {
                thrown = e;
            }

            expect(thrown, '403 must be mapped to PermissionError').to.be.instanceOf(PermissionError);
        });

        it('Should throw SocketAuthenticationError for HTTP 401', async () => {
            axiosError = { response: { status: 401, statusText: 'Unauthorized', data: {} } };

            let thrown: any;
            try {
                await (service as any).executeRequest('resource', 'token', 'req', { method: RequestMethod.GET });
            } catch (e) {
                thrown = e;
            }

            expect(thrown, '401 must be mapped to socket authentication error').to.be.instanceOf(SocketAuthenticationError);
        });

        it('Should throw a KIX error and log status text for HTTP 500', async () => {
            axiosError = { response: { status: 500, statusText: 'Internal Server Error', data: {} } };

            let thrown: any;
            try {
                await (service as any).executeRequest('resource', 'token', 'req', { method: RequestMethod.GET });
            } catch (e) {
                thrown = e;
            }

            expect(thrown, '500 must be normalized as KIX error').to.be.instanceOf(KIXError);
            expect(errorLogs[0][0], '500 must be logged with status text').to.equal('(500) Internal Server Error');
        });

        it('Should throw a KIX error with backend code and message for other statuses', async () => {
            axiosError = { response: { status: 400, statusText: 'Bad Request', data: { Code: 123, Message: 'Bad thing' } } };

            let thrown: any;
            try {
                await (service as any).executeRequest('resource', 'token', 'req', { method: RequestMethod.GET });
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'backend error must be normalized as KIX error').to.be.instanceOf(KIXError);
            expect(errorLogs[0][0], 'backend code and message must be logged').to.equal('(400) 123 Bad thing');
        });

        it('Should not log backend errors when logError is false', async () => {
            axiosError = { response: { status: 500, statusText: 'Internal Server Error', data: {} } };

            let thrown: any;
            try {
                await (service as any).executeRequest('resource', 'token', 'req', { method: RequestMethod.GET }, false);
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'error must still be thrown').to.be.instanceOf(KIXError);
            expect(errorLogs.length, 'logError=false must suppress logging').to.equal(0);
        });

        it('Should write a debug log when debug logging is enabled', async () => {
            isDebugResult = true;
            axiosError = {
                response: { status: 400, statusText: 'Bad Request', data: {} },
                toJSON: () => ({ debug: true })
            };

            let thrown: any;
            try {
                await (service as any).executeRequest('resource', 'token', 'req', { method: RequestMethod.GET }, true);
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'error must still be thrown').to.be.instanceOf(KIXError);
            expect(debugLogs.length, 'debug logging must occur when enabled').to.equal(1);
        });

        it('Should not write a debug log when debug logging is disabled', async () => {
            isDebugResult = false;
            axiosError = { response: { status: 400, statusText: 'Bad Request', data: {} } };

            let thrown: any;
            try {
                await (service as any).executeRequest('resource', 'token', 'req', { method: RequestMethod.GET }, true);
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'error must still be thrown').to.be.instanceOf(KIXError);
            expect(debugLogs.length, 'debug logging must not occur when disabled').to.equal(0);
        });

        it('Should not write a debug log when logError is false even if debug is enabled', async () => {
            isDebugResult = true;
            axiosError = { response: { status: 400, statusText: 'Bad Request', data: {} } };

            let thrown: any;
            try {
                await (service as any).executeRequest('resource', 'token', 'req', { method: RequestMethod.GET }, false);
            } catch (e) {
                thrown = e;
            }

            expect(thrown, 'error must still be thrown').to.be.instanceOf(KIXError);
            expect(debugLogs.length, 'logError=false must suppress debug logging').to.equal(0);
        });

        it('Should delete content-length headers for POST requests', async () => {
            const headers: any = { 'content-length': '5', 'X-Extra': 'yes' };

            await (service as any).executeRequest(
                'resource', 'token', 'req', { method: RequestMethod.POST, data: {} }, true, headers
            );

            expect(headers['content-length'], 'content-length must be removed').to.equal(undefined);
            expect(headers['X-Extra'], 'other headers must remain').to.equal('yes');
        });

        it('Should use an empty KIX-Request-ID header when clientRequestId is falsy', async () => {
            const options: any = { method: RequestMethod.GET };

            await (service as any).executeRequest('resource', 'token', '', options);

            expect(options.headers['KIX-Request-ID'], 'missing client request id must become empty string').to.equal('');
        });

        it('Should encode the resource and replace triple hashes in the request URL', async () => {
            const options: any = { method: RequestMethod.GET };

            await (service as any).executeRequest('res###/x y', 'token', 'req', options);

            expect(options.url, 'resource must be encoded and hashes escaped').to.equal('http://api.example/res%23%23%23/x%20y');
        });

        it('Should set infinite body limits and an HTTP agent', async () => {
            const options: any = { method: RequestMethod.GET };

            await (service as any).executeRequest('resource', 'token', 'req', options);

            expect(options.maxBodyLength, 'max body length must be unlimited').to.equal(Infinity);
            expect(options.maxContentLength, 'max content length must be unlimited').to.equal(Infinity);
            expect(options.httpAgent, 'an HTTP agent must be attached').to.not.equal(undefined);
        });

    });

    describe('getPreparedBody', () => {

        it('Should mask password-like fields case-insensitively', async () => {
            const result = (service as any).getPreparedBody({ myPassword: 'secret' });

            expect(result.myPassword, 'password-like fields must be masked').to.equal('*****');
        });

        it('Should mask UserPw exactly', async () => {
            const result = (service as any).getPreparedBody({ UserPw: 'secret' });

            expect(result.UserPw, 'UserPw must be masked').to.equal('*****');
        });

        it('Should not mask fields that only partially match UserPw', async () => {
            const result = (service as any).getPreparedBody({ UserPw2: 'visible' });

            expect(result.UserPw2, 'partial UserPw fields must remain unchanged').to.equal('visible');
        });

        it('Should recursively mask nested objects', async () => {
            const result = (service as any).getPreparedBody({ outer: { password: 'secret', other: 'visible' } });

            expect(result.outer.password, 'nested password must be masked').to.equal('*****');
            expect(result.outer.other, 'nested non-password must remain').to.equal('visible');
        });

        it('Should convert arrays to indexed objects while masking', async () => {
            const result = (service as any).getPreparedBody({ list: ['a', 'b'] });

            expect(result.list, 'arrays are traversed as objects').to.deep.equal({ '0': 'a', '1': 'b' });
        });

    });

    describe('buildRequestUrl', () => {

        it('Should prepend the API URL', async () => {
            const url = (service as any).buildRequestUrl('resource');

            expect(url, 'resource must be appended to API URL').to.equal('http://api.example/resource');
        });

        it('Should encode URI characters and replace triple hashes', async () => {
            const url = (service as any).buildRequestUrl('a b###');

            expect(url, 'spaces and triple hashes must be encoded').to.equal('http://api.example/a%20b%23%23%23');
        });

        it('Should handle an empty resource', async () => {
            const url = (service as any).buildRequestUrl('');

            expect(url, 'empty resource must produce trailing slash').to.equal('http://api.example/');
        });

    });

    describe('createError', () => {

        it('Should create and log a 500 error from status text', async () => {
            const error = { response: { status: 500, statusText: 'Server Error' } };

            const result = (service as any).createError(error, true);

            expect(result, '500 must produce KIX error').to.be.instanceOf(KIXError);
            expect(errorLogs[0][0], '500 must be logged with status text').to.equal('(500) Server Error');
        });

        it('Should create a 500 error without logging when logError is false', async () => {
            const error = { response: { status: 500, statusText: 'Server Error' } };

            const result = (service as any).createError(error, false);

            expect(result, '500 must produce KIX error').to.be.instanceOf(KIXError);
            expect(errorLogs.length, 'logError=false must suppress logging').to.equal(0);
        });

        it('Should create an error from backend code and message', async () => {
            const error = { response: { status: 400, statusText: 'Bad Request', data: { Code: 123, Message: 'Bad thing' } } };

            const result = (service as any).createError(error, true);

            expect(result, 'backend error must produce KIX error').to.be.instanceOf(KIXError);
            expect(errorLogs[0][0], 'backend code and message must be logged').to.equal('(400) 123 Bad thing');
        });

        it('Should create an error for a missing response', async () => {
            const result = (service as any).createError({}, true);

            expect(result, 'missing response must still produce KIX error').to.be.instanceOf(KIXError);
            expect(errorLogs[0][0], 'missing response must be logged with undefined values').to.equal('(undefined) undefined undefined');
        });

    });

    describe('buildCacheKey', () => {

        it('Should use the raw token when useToken is true', async () => {
            const key = await (service as any).buildCacheKey('resource', {}, 'token1', true);

            expect(key, 'raw token must be used as cache id').to.equal('token1;resource;{}');
        });

        it('Should sort query parameter keys', async () => {
            const key = await (service as any).buildCacheKey('resource', { b: 1, a: 2 }, 'token1', true);

            expect(key, 'query keys must be sorted before serialization').to.equal('token1;resource;{"a":2,"b":1}');
        });

        it('Should serialize an empty query as an empty object', async () => {
            const key = await (service as any).buildCacheKey('resource', undefined, 'token1', true);

            expect(key, 'missing query must become empty object').to.equal('token1;resource;{}');
        });

        it('Should return null when no cache id can be built', async () => {
            decodedTokenResult = {};

            const key = await (service as any).buildCacheKey('resource', {}, 'token1', false);

            expect(key, 'missing decoded user data must invalidate cache key').to.equal(null);
        });

        it('Should produce the same cache key for customers with useToken true and false', async () => {
            decodedTokenResult = { UserID: 1, UserType: UserType.CUSTOMER };

            const keyWithoutToken = await (service as any).buildCacheKey('resource', {}, 'cust-token', false);
            const keyWithToken = await (service as any).buildCacheKey('resource', {}, 'cust-token', true);

            expect(keyWithoutToken, 'useToken=false must resolve to the raw token for customers').to.equal('cust-token;resource;{}');
            expect(keyWithToken, 'useToken=true must produce the identical key').to.equal(keyWithoutToken);
        });

    });

    describe('buildCacheId', () => {

        it('Should return null for an empty token', async () => {
            const cacheId = await (service as any).buildCacheId('');

            expect(cacheId, 'empty token cannot produce cache id').to.equal(null);
        });

        it('Should return null when the decoded token has no UserID', async () => {
            decodedTokenResult = { UserType: UserType.AGENT };

            const cacheId = await (service as any).buildCacheId('token');

            expect(cacheId, 'missing user id must invalidate cache id').to.equal(null);
        });

        it('Should return null when the decoded token has no UserType', async () => {
            decodedTokenResult = { UserID: 1 };

            const cacheId = await (service as any).buildCacheId('token');

            expect(cacheId, 'missing user type must invalidate cache id').to.equal(null);
        });

        it('Should return cached role ids without loading the user', async () => {
            setRoleCache(1, UserType.AGENT, [10]);

            const cacheId = await (service as any).buildCacheId('token');

            expect(cacheId, 'cached role ids must be used').to.equal(`10${UserType.AGENT}`);
            expect(axiosCalls.length, 'no HTTP request must be issued').to.equal(0);
        });

        it('Should load the user and role ids when no role cache exists', async () => {
            loadObjectsResult = { objects: [{ ID: 10, UsageContext: 1 }] };
            (service as any).getUserByToken = async () => ({ UserID: 1, RoleIDs: [10] });

            const cacheId = await (service as any).buildCacheId('token');

            expect(cacheId, 'loaded role ids must be used').to.equal(`10${UserType.AGENT}`);
            expect(loadObjectsCalls.length, 'roles must be loaded').to.equal(1);
        });

        it('Should return null when no role ids can be determined', async () => {
            loadObjectsResult = { objects: [] };
            (service as any).getUserByToken = async () => ({ UserID: 1, RoleIDs: [10] });

            const cacheId = await (service as any).buildCacheId('token');

            expect(cacheId, 'empty roles must invalidate cache id').to.equal(null);
        });

        it('Should return null when the user cannot be loaded', async () => {
            (service as any).getUserByToken = async () => null;

            const cacheId = await (service as any).buildCacheId('token');

            expect(cacheId, 'missing user must invalidate cache id').to.equal(null);
            expect(loadObjectsCalls.length, 'no role request must be made for missing user').to.equal(0);
        });

        it('Should return the raw token for customers even when role ids are cached', async () => {
            setRoleCache(1, UserType.CUSTOMER, [10]);

            decodedTokenResult = { UserID: 1, UserType: UserType.CUSTOMER };
            const cacheId = await (service as any).buildCacheId('cust-token');
            expect(cacheId, 'customer cache id must be the raw token, not the role based id').to.equal('cust-token');


            decodedTokenResult = { UserID: 2, UserType: UserType.CUSTOMER };
            const cacheId2 = await (service as any).buildCacheId('cust-token-2');
            expect(cacheId2, 'customer cache id must be the raw token, not the role based id').to.equal('cust-token-2');
        });

        it('Should return null when a token has no decoded UserID', async () => {
            decodedTokenResult = { UserType: UserType.AGENT };
            const cacheId = await (service as any).buildCacheId('token');
            expect(cacheId, 'missing user id must invalidate the cache id even for customers').to.equal(null);
        });

        it('Should return null when a token has no decoded UserType', async () => {
            decodedTokenResult = { UserID: 1 };
            const cacheId = await (service as any).buildCacheId('token');
            expect(cacheId, 'missing user type must invalidate the cache id').to.equal(null);
        });

    });

    describe('roleIdsCacheKey', () => {

        it('Should build the role cache key', async () => {
            const key = (HttpService as any).roleIdsCacheKey(1, UserType.AGENT);

            expect(key, 'role cache key must include user id and user type').to.equal(`USER_ROLE_IDS_1_${UserType.AGENT}`);
        });

    });

    describe('getUserByToken', () => {

        it('Should return a cached user without issuing a request', async () => {
            const user = { UserID: 1 };
            setCache(`${KIXObjectType.CURRENT_USER}_1`, 'backend-token', user);

            const result = await service.getUserByToken('token');

            expect(result, 'cached user must be returned').to.equal(user);
            expect(axiosCalls.length, 'no HTTP request must be issued').to.equal(0);
        });

        it('Should request and return the current user', async () => {
            axiosResponse = { status: 200, data: { User: { UserID: 2 } }, headers: {} };

            const result = await service.getUserByToken('token');

            expect(result, 'user from response must be returned').to.deep.equal({ UserID: 2 });
        });

        it('Should cache the loaded user under the backend token', async () => {
            axiosResponse = { status: 200, data: { User: { UserID: 2 } }, headers: {} };

            await service.getUserByToken('token');

            const cached = getCache(`${KIXObjectType.CURRENT_USER}_1`, 'backend-token');
            expect(cached, 'loaded user must be cached').to.deep.equal({ UserID: 2 });
        });

        it('Should request user preferences with fixed headers', async () => {
            axiosResponse = { status: 200, data: { User: { UserID: 2 } }, headers: {} };

            await service.getUserByToken('token');

            expect(axiosCalls[0].url, 'session user route must be requested').to.equal('http://api.example/session/user');
            expect(axiosCalls[0].headers['Authorization'], 'backend token must be used').to.equal('Token backend-token');
            expect(axiosCalls[0].headers['KIX-Request-ID'], 'request id must be empty').to.equal('');
            expect(axiosCalls[0].params.include, 'user includes must be requested').to.equal('Preferences,RoleIDs,Contact,DynamicFields');
        });

        it('Should start and stop the request logger for the user request', async () => {
            axiosResponse = { status: 200, data: { User: { UserID: 2 } }, headers: {} };

            await service.getUserByToken('token');

            expect(startCalls[0][1], 'logger must record session/user route').to.equal('session/user');
            expect(stopCalls.length, 'logger must be stopped').to.equal(1);
        });

        it('Should reuse an existing user request promise', async () => {
            (service as any).requestPromises.set(`${KIXObjectType.CURRENT_USER}-token`, Promise.resolve({ UserID: 99 }));

            const result = await service.getUserByToken('token');

            expect(result.UserID, 'existing promise must be reused').to.equal(99);
            expect(axiosCalls.length, 'no HTTP request must be issued').to.equal(0);
        });

        it('Should return undefined when the response contains no User property', async () => {
            axiosResponse = { status: 200, data: {}, headers: {} };

            const result = await service.getUserByToken('token');

            expect(result, 'missing User property must be returned as undefined').to.equal(undefined);
        });

        it('Should load and cache a user even when no UserID is decoded', async () => {
            decodedTokenResult = { UserType: UserType.AGENT };
            axiosResponse = { status: 200, data: { User: { UserID: 3 } }, headers: {} };

            const result = await service.getUserByToken('token');

            expect(result, 'user must still be loaded').to.deep.equal({ UserID: 3 });
            expect(
                getCache(`${KIXObjectType.CURRENT_USER}_undefined`, 'backend-token'),
                'user must be cached with undefined user id key'
            ).to.deep.equal({ UserID: 3 });
        });

        it('Should remove the user request promise after success', async () => {
            axiosResponse = { status: 200, data: { User: { UserID: 2 } }, headers: {} };

            await service.getUserByToken('token');

            expect((service as any).requestPromises.size, 'pending promise must be removed').to.equal(0);
        });

    });

    describe('getPendingRequestCount', () => {

        it('Should return zero when no requests are pending', async () => {
            expect(service.getPendingRequestCount(), 'fresh service must have no pending requests').to.equal(0);
        });

        it('Should return the number of pending request promises', async () => {
            (service as any).requestPromises.set('one', Promise.resolve());

            expect(service.getPendingRequestCount(), 'pending map size must be exposed').to.equal(1);
        });

    });

});
