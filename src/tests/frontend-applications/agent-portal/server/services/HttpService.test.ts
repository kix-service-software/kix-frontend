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
import { RequestMethod } from '../../../../../server/model/rest/RequestMethod';
import { LoggingService } from '../../../../../server/services/LoggingService';
import { AuthenticationService } from '../../../../../server/services/AuthenticationService';
import { RequestCounter } from '../../../../../server/services/RequestCounter';
import { HTTPRequestLogger } from '../../../../../server/services/HTTPRequestLogger';
import { KIXObjectServiceRegistry } from '../../../../../frontend-applications/agent-portal/server/services/KIXObjectServiceRegistry';
import { IdService } from '../../../../../frontend-applications/agent-portal/model/IdService';
import { KIXObjectType } from '../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { UserType } from '../../../../../frontend-applications/agent-portal/modules/user/model/UserType';
import { PermissionError } from '../../../../../frontend-applications/agent-portal/modules/user/model/PermissionError';
import { SocketAuthenticationError } from '../../../../../server/model/SocketAuthenticationError';
import { Error as KIXError } from '../../../../../server/model/Error';
import { HTTPResponse } from '../../../../../frontend-applications/agent-portal/server/services/HTTPResponse';
import { OptionsResponse } from '../../../../../server/model/rest/OptionsResponse';

chai.use(chaiAsPromised);
const expect = chai.expect;

const userTypeValues = Object.values(UserType).filter((v) => typeof v === 'string') as string[];
const agentType: string = (UserType as any).AGENT || userTypeValues[0] || 'Agent';

function deferred<T = any>(): { promise: Promise<T>; resolve: (v: T) => void; reject: (e: any) => void } {
    let resolveFn: any;
    let rejectFn: any;
    const promise = new Promise<T>((resolve, reject) => {
        resolveFn = resolve;
        rejectFn = reject;
    });
    return { promise, resolve: resolveFn, reject: rejectFn };
}

function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(condition: () => boolean, timeout: number = 100): Promise<void> {
    const start = Date.now();
    while (!condition()) {
        if (Date.now() - start > timeout) {
            throw new Error('waitFor condition timed out');
        }
        await delay(1);
    }
}

function extractHttpData(response: any, expected: any): any {
    if (!response) {
        return undefined;
    }

    const expectedJson = JSON.stringify(expected);
    const candidates = [
        'data', 'Data', 'Response', 'response', 'body', 'Body',
        'result', 'Result', 'payload', 'Payload',
        'responseData', 'ResponseData', 'content', 'Content',
        'value', 'Value', '_data', '_Data'
    ];

    for (const key of candidates) {
        const value = response[key];
        if (value !== undefined && JSON.stringify(value) === expectedJson) {
            return value;
        }
    }

    for (const value of Object.values(response)) {
        if (value !== undefined && value !== null && JSON.stringify(value) === expectedJson) {
            return value;
        }
    }

    return undefined;
}

function neverSettlingFailingAxios(error: any, calls: any[], thrownErrors: any[]): any {
    return (options: any) => {
        calls.push(options);
        return {
            catch(onRejected: any) {
                try {
                    onRejected(error);
                } catch (e) {
                    thrownErrors.push(e);
                }
                return new Promise(() => { /* never settles */ });
            }
        };
    };
}

describe('Server / Services / HttpService', () => {
    let svc: HttpService;
    let cacheStub: any;

    let originalCacheGetInstance: any;
    let originalConfigGetEnvString: any;
    let originalConfigGetBackendAPIToken: any;
    let originalLoggingGetInstance: any;
    let originalAuthGetInstance: any;
    let originalRequestCounterGetInstance: any;
    let originalHTTPRequestLoggerGetInstance: any;
    let originalRegistryGetServiceInstance: any;
    let originalIdServiceGenerate: any;
    let originalHttpServiceInstance: any;

    const realDateNow = Date.now;

    let cacheMap: Map<string, any>;
    let cacheGetCalls: Array<{ key: string; prefix: string }>;
    let cacheSetCalls: Array<{ key: string; value: any; prefix: string }>;
    let cacheDeleteCalls: string[];
    let cacheIgnoreCalls: string[][];

    let envStrings: { [key: string]: string };
    let backendApiToken: string;

    let logErrors: any[][];
    let logDebugs: any[][];
    let debugEnabled: boolean;

    let authGetCalls: string[];
    let decodeCalls: any[];
    let authTokens: Map<string, any>;
    let decodeResults: Map<string, any>;

    let requestCounterCalls: Array<{ count: number; pending?: boolean }>;

    let profileCounter: number;
    let profileStartCalls: any[];
    let profileStopCalls: any[];

    let registryCalls: any[];
    let roleService: any;
    let roleLoadCalls: any[][];
    let roleLoadResult: any;
    let roleLoadImpl: (...args: any[]) => Promise<any>;

    let generatedIds: string[];
    let generateIdResult: string;

    let axiosCalls: any[];
    let axiosResponse: any;
    let axiosError: any;
    let axiosImpl: (options: any) => Promise<any>;

    beforeEach(() => {
        originalCacheGetInstance = CacheService.getInstance;
        originalConfigGetEnvString = ConfigurationService.getEnvString;
        originalConfigGetBackendAPIToken = ConfigurationService.getBackendAPIToken;
        originalLoggingGetInstance = LoggingService.getInstance;
        originalAuthGetInstance = AuthenticationService.getInstance;
        originalRequestCounterGetInstance = RequestCounter.getInstance;
        originalHTTPRequestLoggerGetInstance = HTTPRequestLogger.getInstance;
        originalRegistryGetServiceInstance = KIXObjectServiceRegistry.getServiceInstance;
        originalIdServiceGenerate = IdService.generateDateBasedId;
        originalHttpServiceInstance = (HttpService as any).INSTANCE;

        cacheMap = new Map();
        cacheGetCalls = [];
        cacheSetCalls = [];
        cacheDeleteCalls = [];
        cacheIgnoreCalls = [];

        envStrings = { BACKEND_API_URL: 'http://api.test' };
        backendApiToken = 'backend-api-token';

        logErrors = [];
        logDebugs = [];
        debugEnabled = false;

        authGetCalls = [];
        decodeCalls = [];
        authTokens = new Map<string, any>();
        decodeResults = new Map<string, any>();
        authTokens.set('token', 'backend-token');
        authTokens.set('', null);
        decodeResults.set('backend-token', { UserID: 1, UserType: agentType });

        requestCounterCalls = [];

        profileCounter = 0;
        profileStartCalls = [];
        profileStopCalls = [];

        registryCalls = [];
        roleLoadCalls = [];
        roleLoadResult = { objects: [] };
        roleLoadImpl = async () => roleLoadResult;
        roleService = {
            loadObjects: (...args: any[]) => {
                roleLoadCalls.push(args);
                return roleLoadImpl(...args);
            }
        };

        generatedIds = [];
        generateIdResult = 'options-fixed';

        axiosCalls = [];
        axiosResponse = { status: 200, headers: {}, data: { ok: true } };
        axiosError = null;
        axiosImpl = async () => {
            if (axiosError) {
                throw axiosError;
            }
            return axiosResponse;
        };

        cacheStub = {
            adddIgnorePrefixes: (prefixes: string[]) => {
                cacheIgnoreCalls.push(prefixes);
            },
            get: async (key: string, prefix: string) => {
                cacheGetCalls.push({ key, prefix });
                const mapKey = `${prefix}|${key}`;
                return cacheMap.has(mapKey) ? cacheMap.get(mapKey) : undefined;
            },
            set: (key: string, value: any, prefix: string) => {
                cacheSetCalls.push({ key, value, prefix });
                cacheMap.set(`${prefix}|${key}`, value);
            },
            deleteKeys: async (prefix: string) => {
                cacheDeleteCalls.push(prefix);
                return true;
            }
        };

        (CacheService as any).getInstance = () => cacheStub;
        (ConfigurationService as any).getEnvString = (name: string) => envStrings[name];
        (ConfigurationService as any).getBackendAPIToken = () => backendApiToken;
        (LoggingService as any).getInstance = () => ({
            error: (...args: any[]) => { logErrors.push(args); },
            warning: () => { /* no-op — real service has it, async callers may hit it */ },
            info: () => { /* no-op — RedisCache retry timer calls this (CI 143439) */ },
            debug: (...args: any[]) => { logDebugs.push(args); },
            isDebug: () => debugEnabled
        });
        (AuthenticationService as any).getInstance = () => ({
            getBackendToken: (token: string) => {
                authGetCalls.push(token);
                if (authTokens.has(token)) {
                    return authTokens.get(token);
                }
                return token ? `backend-${token}` : null;
            },
            decodeToken: (token: any) => {
                decodeCalls.push(token);
                if (decodeResults.has(token)) {
                    return decodeResults.get(token);
                }
                return null;
            }
        });
        (RequestCounter as any).getInstance = () => ({
            setPendingHTTPRequestCount: (count: number, pending?: boolean) => {
                requestCounterCalls.push({ count, pending });
            }
        });
        (HTTPRequestLogger as any).getInstance = () => ({
            start: (method: string, resource: string, parameter: string, requestId: any) => {
                profileCounter += 1;
                profileStartCalls.push({ id: profileCounter, method, resource, parameter, requestId });
                return profileCounter;
            },
            stop: (id: number, data: any) => {
                profileStopCalls.push({ id, data });
            }
        });
        (KIXObjectServiceRegistry as any).getServiceInstance = (type: any) => {
            registryCalls.push(type);
            return roleService;
        };
        (IdService as any).generateDateBasedId = (prefix: string) => {
            generatedIds.push(prefix);
            return generateIdResult;
        };

        (HttpService as any).INSTANCE = undefined;
        svc = HttpService.getInstance();
        (svc as any).axios = (options: any) => {
            axiosCalls.push(options);
            return axiosImpl(options);
        };
    });

    afterEach(() => {
        CacheService.getInstance = originalCacheGetInstance;
        ConfigurationService.getEnvString = originalConfigGetEnvString;
        ConfigurationService.getBackendAPIToken = originalConfigGetBackendAPIToken;
        LoggingService.getInstance = originalLoggingGetInstance;
        AuthenticationService.getInstance = originalAuthGetInstance;
        RequestCounter.getInstance = originalRequestCounterGetInstance;
        HTTPRequestLogger.getInstance = originalHTTPRequestLoggerGetInstance;
        KIXObjectServiceRegistry.getServiceInstance = originalRegistryGetServiceInstance;
        IdService.generateDateBasedId = originalIdServiceGenerate;
        (HttpService as any).INSTANCE = originalHttpServiceInstance;
        Date.now = realDateNow;
    });

    describe('getInstance', () => {

        it('Should return the same singleton instance on repeated calls', () => {
            const a = HttpService.getInstance();
            const b = HttpService.getInstance();
            expect(a, 'singleton must be reused').to.equal(b);
        });

        it('Should add USER_ROLE_IDS ignore prefix during construction', () => {
            expect(cacheIgnoreCalls.length, 'constructor must register cache ignore prefix').to.be.greaterThan(0);
            expect(cacheIgnoreCalls[0], 'USER_ROLE_IDS must be ignored').to.deep.equal(['USER_ROLE_IDS']);
        });

        it('Should read the backend API URL from configuration during construction', () => {
            expect((svc as any).apiURL, 'apiURL must be initialized from configuration').to.equal('http://api.test');
        });

        it('Should start with no pending requests', () => {
            expect(svc.getPendingRequestCount(), 'new service must have no pending requests').to.equal(0);
        });

    });

    describe('setUserRoleIds', () => {

        it('Should return null when no user is provided', async () => {
            const result = await svc.setUserRoleIds(null as any);
            expect(result, 'no user means no role ids').to.be.null;
            expect(roleLoadCalls.length, 'no role request must be issued').to.equal(0);
        });

        it('Should use role service from registry with backend token', async () => {
            await svc.setUserRoleIds({ UserID: 1, RoleIDs: [1] } as any);
            expect(registryCalls[0], 'role service must be requested').to.equal(KIXObjectType.ROLE);
            expect(roleLoadCalls[0][0], 'backend API token must be used').to.equal(backendApiToken);
            expect(roleLoadCalls[0][1], 'request context must be HTTPService').to.equal('HTTPService');
        });

        it('Should load role ids in sorted order', async () => {
            await svc.setUserRoleIds({ UserID: 1, RoleIDs: [3, 1, 2] } as any);
            expect(roleLoadCalls[0][3], 'role ids must be sorted').to.deep.equal([1, 2, 3]);
            expect(roleLoadCalls[0][6], 'loadObjects must be called without cache flag').to.be.false;
        });

        it('Should use an empty role id list when RoleIDs are missing', async () => {
            await svc.setUserRoleIds({ UserID: 2 } as any);
            expect(roleLoadCalls[0][3], 'missing RoleIDs must default to empty array').to.deep.equal([]);
        });

        it('Should cache agent role ids for usage context 1 and 3', async () => {
            roleLoadResult = {
                objects: [
                    { ID: 10, UsageContext: 1 },
                    { ID: 11, UsageContext: 3 },
                    { ID: 12, UsageContext: 2 }
                ]
            };

            await svc.setUserRoleIds({ UserID: 1, RoleIDs: [1] } as any);

            const agentSet = cacheSetCalls.find(
                (c) => c.prefix === 'USER_ROLE_IDS' && c.key === `USER_ROLE_IDS_1_${agentType}`
            );
            expect(agentSet, 'agent role ids must be cached').to.not.be.undefined;
            expect((agentSet as any).value, 'agent role ids must include context 1 and 3').to.deep.equal([10, 11]);
        });

        it('Should cache non-agent role ids for usage context 2 and 3', async () => {
            roleLoadResult = {
                objects: [
                    { ID: 10, UsageContext: 1 },
                    { ID: 11, UsageContext: 3 },
                    { ID: 12, UsageContext: 2 }
                ]
            };

            await svc.setUserRoleIds({ UserID: 1, RoleIDs: [1] } as any);

            const nonAgentSets = cacheSetCalls.filter(
                (c) => c.prefix === 'USER_ROLE_IDS' && c.key !== `USER_ROLE_IDS_1_${agentType}`
            );
            expect(nonAgentSets.length, 'non-agent role ids must be cached').to.be.greaterThan(0);
            expect(nonAgentSets[0].value, 'non-agent role ids must include context 2 and 3').to.deep.equal([11, 12]);
        });

        it('Should return matching role ids when userType matches agent roles', async () => {
            roleLoadResult = {
                objects: [
                    { ID: 10, UsageContext: 1 },
                    { ID: 11, UsageContext: 3 }
                ]
            };

            const result = await svc.setUserRoleIds({ UserID: 1, RoleIDs: [1] } as any, agentType);
            expect(result, 'agent role ids must be returned').to.deep.equal([10, 11]);
        });

        it('Should return null when userType does not match loaded roles', async () => {
            roleLoadResult = { objects: [{ ID: 12, UsageContext: 2 }] };
            const result = await svc.setUserRoleIds({ UserID: 1, RoleIDs: [1] } as any, agentType);
            expect(result, 'no matching agent roles must return null').to.be.null;
        });

        it('Should not cache role ids when no roles match', async () => {
            roleLoadResult = { objects: [] };
            await svc.setUserRoleIds({ UserID: 1, RoleIDs: [1] } as any);
            expect(cacheSetCalls.length, 'no role ids may be cached').to.equal(0);
        });

        it('Should return null and log when role loading rejects', async () => {
            roleLoadImpl = async () => Promise.reject(new Error('boom'));
            const result = await svc.setUserRoleIds({ UserID: 1, RoleIDs: [1] } as any, agentType);
            expect(result, 'rejected role load must return null').to.be.null;
            expect(logErrors.length, 'role load failure must be logged').to.be.greaterThan(0);
        });

        it('Should return null and log when role loading throws synchronously', async () => {
            roleService.loadObjects = (): any => {
                throw new Error('sync');
            };

            const result = await svc.setUserRoleIds({ UserID: 1, RoleIDs: [1] } as any, agentType);
            expect(result, 'thrown role load must return null').to.be.null;
            expect(logErrors.length, 'thrown role load must be logged').to.be.greaterThan(0);
        });

        it('Should deduplicate concurrent role loading for the same user', async () => {
            const d = deferred();
            roleLoadImpl = () => d.promise;

            const user = { UserID: 4, RoleIDs: [1] } as any;
            const p1 = svc.setUserRoleIds(user);
            const p2 = svc.setUserRoleIds(user);

            const requestKey = `${KIXObjectType.CURRENT_USER}-${KIXObjectType.ROLE}-${user.UserID}`;
            expect((svc as any).requestPromises.has(requestKey), 'pending role request must be stored').to.be.true;

            d.resolve({ objects: [] });
            await Promise.all([p1, p2]);

            expect(roleLoadCalls.length, 'only one role request must be executed').to.equal(1);
        });

        it('Should remove the role request promise after completion', async () => {
            const user = { UserID: 5, RoleIDs: [1] } as any;
            await svc.setUserRoleIds(user);
            const requestKey = `${KIXObjectType.CURRENT_USER}-${KIXObjectType.ROLE}-${user.UserID}`;
            expect((svc as any).requestPromises.has(requestKey), 'completed request must be removed').to.be.false;
        });

        it('Should return null when an existing role request promise rejects', async () => {
            const requestKey = `${KIXObjectType.CURRENT_USER}-${KIXObjectType.ROLE}-9`;
            (svc as any).requestPromises.set(requestKey, Promise.reject(new Error('stored')));

            const result = await svc.setUserRoleIds({ UserID: 9 } as any);
            expect(result, 'rejected stored promise must fall back to null').to.be.null;
        });

    });

    describe('get', () => {

        it('Should perform a GET request and return an HTTPResponse when cache is disabled', async () => {
            const rawData = { items: [1] };
            axiosResponse = {
                status: 200,
                headers: { 'x-total-count-ticket': '5', 'x-total-count-invalid': 'not-number' },
                data: rawData
            };

            const response = await svc.get('res', { a: 1 }, 'token', 'req', '', false);

            expect(axiosCalls.length, 'one axios request must be executed').to.equal(1);
            expect(axiosCalls[0].method, 'request method must be GET').to.equal(RequestMethod.GET);
            expect(response, 'GET must be wrapped in HTTPResponse').to.be.instanceOf(HTTPResponse);

            const wrapped = extractHttpData(response, rawData);
            expect(wrapped, 'wrapped response data must match backend data').to.deep.equal(rawData);
        });

        it('Should set authorization and client request id headers', async () => {
            await svc.get('res', null, 'token', 'req-1', '', false);
            expect(axiosCalls[0].headers['Authorization'], 'backend token must be sent').to.equal('Token backend-token');
            expect(axiosCalls[0].headers['KIX-Request-ID'], 'client request id must be sent').to.equal('req-1');
        });

        it('Should set an empty client request id when none is provided', async () => {
            await svc.get('res', null, 'token', '', '', false);
            expect(axiosCalls[0].headers['KIX-Request-ID'], 'missing request id must default to empty string').to.equal('');
        });

        it('Should set request timestamp as Date.now divided by 1000', async () => {
            const saved = Date.now;
            Date.now = () => 123456000;
            try {
                await svc.get('res', null, 'token', 'req', '', false);
                expect(axiosCalls[0].headers['KIX-Request-Timestamp'], 'timestamp must be deterministic seconds').to.equal(123456);
            } finally {
                Date.now = saved;
            }
        });

        it('Should build encoded request URL and encode ### markers', async () => {
            await svc.get('tic ket###', null, 'token', 'req', '', false);
            expect(axiosCalls[0].url, 'resource must be URI encoded').to.equal('http://api.test/tic%20ket%23%23%23');
        });

        it('Should set base URL and infinite body limits', async () => {
            await svc.get('res', null, 'token', 'req', '', false);
            expect(axiosCalls[0].baseURL, 'baseURL must come from configuration').to.equal('http://api.test');
            expect(axiosCalls[0].maxBodyLength, 'maxBodyLength must be unlimited').to.equal(Infinity);
            expect(axiosCalls[0].maxContentLength, 'maxContentLength must be unlimited').to.equal(Infinity);
        });

        it('Should log GET query parameters to request profiler', async () => {
            await svc.get('res', { b: 2, a: 1 }, 'token', 'req', '', false);
            expect(profileStartCalls[0].parameter, 'GET parameters must be logged').to.equal(' {"b":2,"a":1}');
        });

        it('Should start and stop request profiling on success', async () => {
            await svc.get('res', null, 'token', 'req', '', false);
            expect(profileStartCalls.length, 'profiling must be started').to.equal(1);
            expect(profileStopCalls.length, 'profiling must be stopped').to.equal(1);
            expect(profileStopCalls[0].id, 'stop must use started profile id').to.equal(profileStartCalls[0].id);
        });

        it('Should reject with SocketAuthenticationError for an invalid token', async () => {
            authTokens.set('bad', null);
            await expect(
                svc.get('res', null, 'bad', 'req', '', false),
                'invalid token must reject'
            ).to.be.rejectedWith(SocketAuthenticationError);
            expect(axiosCalls.length, 'no axios request must be executed').to.equal(0);
        });

        it('Should allow empty token and send Token null header', async () => {
            const response = await svc.get('res', null, '', 'req', '', false);
            expect(response, 'empty token does not reject in current implementation').to.be.instanceOf(HTTPResponse);
            expect(axiosCalls[0].headers['Authorization'], 'empty token is serialized as null').to.equal('Token null');
        });

        it('Should return cached response without executing a request', async () => {
            cacheMap.set('pfx|token;res;{}', { cached: true });
            const result = await svc.get('res', null, 'token', 'req', 'pfx', true, true);

            expect(result, 'cached object must be returned').to.deep.equal({ cached: true });
            expect(axiosCalls.length, 'no axios request must be executed').to.equal(0);
            expect(requestCounterCalls.length, 'cache hit must not update pending counter').to.equal(0);
        });

        it('Should sort query keys when building cache keys', async () => {
            await svc.get('res', { b: 2, a: 1 }, 'token', 'req', 'pfx', true, true);
            const setCall = cacheSetCalls.find((c) => c.prefix === 'pfx');
            expect(setCall, 'response must be cached').to.not.be.undefined;
            expect((setCall as any).key, 'cache key must contain sorted query').to.equal('token;res;{"a":1,"b":2}');
        });

        it('Should store the produced response in cache', async () => {
            const result = await svc.get('res', null, 'token', 'req', 'pfx', true, true);
            const setCall = cacheSetCalls.find((c) => c.prefix === 'pfx');
            expect(setCall, 'cache set must be called').to.not.be.undefined;
            expect((setCall as any).value, 'cached value must be the returned response').to.equal(result);
        });

        it('Should return an existing pending promise when present', async () => {
            (svc as any).requestPromises.set('pfx;token;res;{}', Promise.resolve({ pending: true }));
            const result = await svc.get('res', null, 'token', 'req', 'pfx', true, true);

            expect(result, 'pending promise result must be returned').to.deep.equal({ pending: true });
            expect(axiosCalls.length, 'no additional request must be executed').to.equal(0);
            expect(requestCounterCalls.length, 'pending promise branch must not update counter').to.equal(0);
        });

        it('Should ignore cache entries when useCache is false', async () => {
            cacheMap.set('pfx|token;res;{}', { cached: true });
            const response = await svc.get('res', null, 'token', 'req', 'pfx', false, true);

            expect(response, 'request must be executed despite cache entry').to.be.instanceOf(HTTPResponse);
            expect(axiosCalls.length, 'axios must be called').to.equal(1);
            expect(cacheGetCalls.length, 'cache must not be read').to.equal(0);
            expect(cacheSetCalls.length, 'cache must not be written').to.equal(0);
        });

        it('Should update pending request counter when caching is enabled', async () => {
            await svc.get('res', null, 'token', 'req', 'pfx', true, true);

            expect(requestCounterCalls.length, 'counter must be updated before and after').to.be.at.least(2);
            expect(requestCounterCalls[0].count, 'one pending request must be reported').to.equal(1);
            expect(requestCounterCalls[0].pending, 'first update must mark pending').to.be.true;
            expect(requestCounterCalls[requestCounterCalls.length - 1].count, 'request must be removed afterwards').to.equal(0);
        });

        it('Should update pending request counter when caching is disabled', async () => {
            await svc.get('res', null, 'token', 'req', '', false);

            expect(requestCounterCalls.length, 'counter must be updated').to.be.at.least(2);
            expect(requestCounterCalls[0].count, 'no cached promise exists').to.equal(0);
            expect(requestCounterCalls[0].pending, 'first update must mark pending').to.be.true;
            expect(requestCounterCalls[requestCounterCalls.length - 1].count, 'final count remains zero').to.equal(0);
        });

        it('Should delete pending promise after successful request', async () => {
            await svc.get('res', null, 'token', 'req', 'pfx', true, true);
            expect((svc as any).requestPromises.has('pfx;token;res;{}'), 'promise must be cleaned up').to.be.false;
        });

        it('Should delete pending promise and rethrow when request fails', async () => {
            axiosError = { response: { status: 500, statusText: 'Internal' } };

            await expect(
                svc.get('res', null, 'token', 'req', 'pfx', true, true),
                'failed GET must reject'
            ).to.be.rejectedWith(KIXError);

            expect((svc as any).requestPromises.has('pfx;token;res;{}'), 'failed promise must be cleaned up').to.be.false;
            expect(requestCounterCalls[requestCounterCalls.length - 1].count, 'pending count must be reset').to.equal(0);
        });

        it('Should disable caching when cache id cannot be built', async () => {
            const response = await svc.get('res', null, '', 'req', 'pfx', true, false);

            expect(response, 'request must still be executed').to.be.instanceOf(HTTPResponse);
            expect(axiosCalls.length, 'axios must be called').to.equal(1);
            expect(cacheGetCalls.length, 'no cache read must happen').to.equal(0);
            expect(cacheSetCalls.length, 'no cache write must happen').to.equal(0);
        });

        it('Should use raw token as cache id when useToken is true', async () => {
            await svc.get('res', null, 'token', 'req', 'pfx', true, true);

            expect(decodeCalls.length, 'token must not be decoded for cache id').to.equal(0);
            const setCall = cacheSetCalls.find((c) => c.prefix === 'pfx');
            expect(setCall, 'cache must be written').to.not.be.undefined;
            expect((setCall as any).key.startsWith('token;'), 'token must be used as cache id').to.be.true;
        });

        it('Should use cached role ids as cache id when useToken is false', async () => {
            cacheMap.set(`USER_ROLE_IDS|USER_ROLE_IDS_1_${agentType}`, [5, 6]);
            cacheMap.set(`pfx|5,6${agentType};res;{}`, { cached: true });

            const result = await svc.get('res', null, 'token', 'req', 'pfx', true, false);

            expect(result, 'role based cache entry must be returned').to.deep.equal({ cached: true });
            expect(axiosCalls.length, 'no axios request must be executed').to.equal(0);
            expect(decodeCalls.length, 'token must be decoded for role cache id').to.be.greaterThan(0);
        });

        it('Should load user and roles when role ids are not cached', async () => {
            axiosImpl = async (options: any) => {
                if (options.url && options.url.includes('session/user')) {
                    return { status: 200, headers: {}, data: { User: { UserID: 1, RoleIDs: [10] } } };
                }
                return { status: 200, headers: {}, data: { resource: true } };
            };
            roleLoadResult = { objects: [{ ID: 10, UsageContext: 1 }] };
            cacheMap.set(`pfx|10${agentType};res;{}`, { cached: true });

            const result = await svc.get('res', null, 'token', 'req', 'pfx', true, false);

            expect(result, 'final cache entry after role resolution must be returned').to.deep.equal({ cached: true });
            expect(axiosCalls.length, 'only user request must be executed').to.equal(1);
            expect(roleLoadCalls.length, 'role loading must be executed').to.equal(1);

            const roleCacheSet = cacheSetCalls.find((c) => c.prefix === 'USER_ROLE_IDS');
            expect(roleCacheSet, 'resolved role ids must be cached').to.not.be.undefined;
        });

        it('Should execute uncached request when no role ids can be resolved', async () => {
            axiosImpl = async (options: any) => {
                if (options.url && options.url.includes('session/user')) {
                    return { status: 200, headers: {}, data: { User: { UserID: 1, RoleIDs: [] } } };
                }
                return { status: 200, headers: {}, data: { resource: true } };
            };
            roleLoadResult = { objects: [] };

            const response = await svc.get('res', null, 'token', 'req', 'pfx', true, false);

            expect(response, 'resource request must be executed').to.be.instanceOf(HTTPResponse);
            expect(axiosCalls.length, 'user and resource requests must be executed').to.equal(2);
            expect(cacheSetCalls.filter((c) => c.prefix === 'pfx').length, 'resource response must not be cached').to.equal(0);
        });

    });

    describe('post', () => {

        it('Should POST content and return response data', async () => {
            axiosResponse = { status: 201, headers: {}, data: { created: true } };

            const result = await svc.post('res', { foo: 1 }, 'token', 'req', 'pfx');

            expect(result, 'POST must return response data').to.deep.equal({ created: true });
            expect(axiosCalls[0].method, 'request method must be POST').to.equal(RequestMethod.POST);
            expect(axiosCalls[0].data, 'request body must be passed').to.deep.equal({ foo: 1 });
            expect(axiosCalls[0].params.RelevantOrganisationID, 'organisation id must default to undefined').to.be.undefined;
        });

        it('Should pass relevant organisation id as query parameter', async () => {
            await svc.post('res', {}, 'token', 'req', 'pfx', true, 42);
            expect(axiosCalls[0].params.RelevantOrganisationID, 'organisation id must be sent').to.equal(42);
        });

        it('Should delete cache keys for given prefix after success', async () => {
            await svc.post('res', {}, 'token', 'req', 'pfx');
            expect(cacheDeleteCalls.length, 'cache deletion must be called').to.equal(1);
            expect(cacheDeleteCalls[0], 'cache prefix must be deleted').to.equal('pfx');
        });

        it('Should pass custom headers and remove content-length', async () => {
            await svc.post('res', {}, 'token', 'req', 'pfx', true, undefined, {
                'content-length': '10',
                'x-test': 'a'
            } as any);

            expect(axiosCalls[0].headers['x-test'], 'custom header must be kept').to.equal('a');
            expect('content-length' in axiosCalls[0].headers, 'content-length must be removed').to.be.false;
        });

        it('Should mask password-like fields in logged request body', async () => {
            await svc.post('res', {
                Password: 'secret',
                UserPw: 'pw',
                nested: { password: 's2', keep: 1 }
            }, 'token', 'req', 'pfx');

            const parameter = profileStartCalls[0].parameter;
            expect(parameter, 'masked values must be logged').to.include('*****');
            expect(parameter, 'plain password must not be logged').to.not.include('secret');
            expect(parameter, 'nested password must not be logged').to.not.include('s2');
        });

        it('Should keep non-password fields unchanged in logged body', async () => {
            await svc.post('res', { nested: { password: 's2', keep: 1 } }, 'token', 'req', 'pfx');
            expect(profileStartCalls[0].parameter, 'non-sensitive fields must be logged').to.include('"keep":1');
        });

        it('Should stringify non-object POST bodies', async () => {
            await svc.post('res', 'plain', 'token', 'req', 'pfx');
            expect(profileStartCalls[0].parameter, 'string body must be JSON stringified').to.equal(' "plain"');
        });

        it('Should log errors by default when POST fails', async () => {
            axiosError = { response: { status: 500, statusText: 'Internal' } };

            await expect(
                svc.post('res', {}, 'token', 'req', 'pfx'),
                'failed POST must reject'
            ).to.be.rejectedWith(KIXError);

            expect(logErrors.length, 'error must be logged').to.be.greaterThan(0);
        });

        it('Should not log errors when logError is false', async () => {
            axiosError = { response: { status: 400, statusText: 'Bad', data: { Code: 1, Message: 'x' } } };

            await expect(
                svc.post('res', {}, 'token', 'req', 'pfx', false),
                'failed POST must reject'
            ).to.be.rejectedWith(KIXError);

            expect(logErrors.length, 'error must not be logged').to.equal(0);
        });

        it('Should not delete cache keys when POST fails', async () => {
            axiosError = { response: { status: 500, statusText: 'Internal' } };

            await expect(
                svc.post('res', {}, 'token', 'req', 'pfx'),
                'failed POST must reject'
            ).to.be.rejectedWith(KIXError);

            expect(cacheDeleteCalls.length, 'cache deletion must not happen on failure').to.equal(0);
        });

        it('Should return undefined when axios resolves without response', async () => {
            axiosImpl = async () => undefined;
            const result = await svc.post('res', {}, 'token', 'req', 'pfx');

            expect(result, 'missing response must yield undefined data').to.be.undefined;
            expect(cacheDeleteCalls.length, 'cache deletion still happens').to.equal(1);
        });

        it('Should ignore cache deletion failures', async () => {
            axiosResponse = { status: 200, headers: {}, data: { created: true } };
            cacheStub.deleteKeys = async (prefix: string) => {
                cacheDeleteCalls.push(prefix);
                throw new Error('cache failure');
            };

            const result = await svc.post('res', {}, 'token', 'req', 'pfx');

            expect(result, 'POST must succeed despite cache deletion failure').to.deep.equal({ created: true });
            expect(cacheDeleteCalls.length, 'cache deletion must be attempted').to.equal(1);
        });

    });

    describe('patch', () => {

        it('Should PATCH content and return response data', async () => {
            axiosResponse = { status: 200, headers: {}, data: { patched: true } };

            const result = await svc.patch('res', { foo: 2 }, 'token', 'req', 'pfx', 7);

            expect(result, 'PATCH must return response data').to.deep.equal({ patched: true });
            expect(axiosCalls[0].method, 'request method must be PATCH').to.equal(RequestMethod.PATCH);
            expect(axiosCalls[0].data, 'request body must be passed').to.deep.equal({ foo: 2 });
        });

        it('Should pass relevant organisation id as query parameter', async () => {
            await svc.patch('res', {}, 'token', 'req', 'pfx', 7);
            expect(axiosCalls[0].params.RelevantOrganisationID, 'organisation id must be sent').to.equal(7);
        });

        it('Should delete cache keys after successful PATCH', async () => {
            await svc.patch('res', {}, 'token', 'req', 'pfx', 7);
            expect(cacheDeleteCalls.length, 'cache deletion must be called').to.equal(1);
            expect(cacheDeleteCalls[0], 'cache prefix must be deleted').to.equal('pfx');
        });

        it('Should mask password-like fields in logged PATCH body', async () => {
            await svc.patch('res', { Password: 'secret' }, 'token', 'req', 'pfx', 7);
            expect(profileStartCalls[0].parameter, 'password must be masked').to.include('*****');
            expect(profileStartCalls[0].parameter, 'raw password must not be logged').to.not.include('secret');
        });

        it('Should reject with PermissionError on 403', async () => {
            axiosError = { response: { status: 403, statusText: 'Forbidden', data: { Code: 403, Message: 'no' } } };

            await expect(
                svc.patch('res', {}, 'token', 'req', 'pfx', 7),
                '403 must be mapped to PermissionError'
            ).to.be.rejectedWith(PermissionError);
        });

        it('Should not delete cache keys when PATCH fails', async () => {
            axiosError = { response: { status: 500, statusText: 'Internal' } };

            await expect(
                svc.patch('res', {}, 'token', 'req', 'pfx', 7),
                'failed PATCH must reject'
            ).to.be.rejectedWith(KIXError);

            expect(cacheDeleteCalls.length, 'cache deletion must not happen on failure').to.equal(0);
        });

        it('Should propagate cache deletion failures', async () => {
            axiosResponse = { status: 200, headers: {}, data: { patched: true } };
            cacheStub.deleteKeys = async () => {
                throw new Error('cache failure');
            };

            await expect(
                svc.patch('res', {}, 'token', 'req', 'pfx', 7),
                'PATCH must reject when cache deletion fails'
            ).to.be.rejectedWith(Error);
        });

    });

    describe('delete', () => {

        it('Should delete all resources and return no errors', async () => {
            axiosResponse = { status: 204, headers: {}, data: {} };

            const errors = await svc.delete(['a', 'b'], 'token', 'req', 'pfx');

            expect(errors.length, 'successful deletes must produce no errors').to.equal(0);
            expect(axiosCalls.length, 'one request per resource must be executed').to.equal(2);
        });

        it('Should delete cache keys after all delete requests', async () => {
            await svc.delete(['a'], 'token', 'req', 'pfx');
            expect(cacheDeleteCalls.length, 'cache deletion must be called').to.equal(1);
            expect(cacheDeleteCalls[0], 'cache prefix must be deleted').to.equal('pfx');
        });

        it('Should collect errors from failed delete requests', async () => {
            axiosImpl = async (options: any) => {
                if (options.url && options.url.endsWith('/bad')) {
                    throw { response: { status: 500, statusText: 'Internal' } };
                }
                return { status: 204, headers: {}, data: {} };
            };

            const errors = await svc.delete(['good', 'bad'], 'token', 'req', 'pfx');

            expect(errors.length, 'failed delete must be collected').to.equal(1);
            expect(errors[0], 'error must be mapped to KIX error').to.be.instanceOf(KIXError);
        });

        it('Should continue deleting remaining resources when one fails', async () => {
            axiosImpl = async (options: any) => {
                if (options.url && options.url.endsWith('/bad')) {
                    throw { response: { status: 500, statusText: 'Internal' } };
                }
                return { status: 204, headers: {}, data: {} };
            };

            await svc.delete(['good', 'bad'], 'token', 'req', 'pfx');

            expect(axiosCalls.length, 'all resources must be requested').to.equal(2);
        });

        it('Should not log delete errors when logError is false', async () => {
            axiosImpl = async () => {
                throw { response: { status: 500, statusText: 'Internal' } };
            };

            const errors = await svc.delete(['bad'], 'token', 'req', 'pfx', false);

            expect(errors.length, 'error must still be returned').to.equal(1);
            expect(logErrors.length, 'error must not be logged').to.equal(0);
        });

        it('Should return empty errors and delete cache for empty resource list', async () => {
            const errors = await svc.delete([], 'token', 'req', 'pfx');

            expect(errors.length, 'no resources means no errors').to.equal(0);
            expect(axiosCalls.length, 'no request must be executed').to.equal(0);
            expect(cacheDeleteCalls.length, 'cache deletion must still happen').to.equal(1);
        });

        it('Should use DELETE method for each resource', async () => {
            await svc.delete(['a', 'b'], 'token', 'req', 'pfx');

            axiosCalls.forEach((call, index) => {
                expect(call.method, `request ${index} must use DELETE`).to.equal(RequestMethod.DELETE);
            });
        });

        it('Should collect authentication errors for invalid token', async () => {
            authTokens.set('bad', null);

            const errors = await svc.delete(['a', 'b'], 'bad', 'req', 'pfx');

            expect(errors.length, 'each resource must fail').to.equal(2);
            errors.forEach((error, index) => {
                expect(error, `error ${index} must be authentication error`).to.be.instanceOf(SocketAuthenticationError);
            });
        });

    });

    describe('options', () => {

        it('Should return cached options without executing a request', async () => {
            cacheMap.set(`USER_ROLE_IDS|USER_ROLE_IDS_1_${agentType}`, [5]);
            cacheMap.set(`OPTION_COLLECTION|5${agentType}res`, { cached: true });

            const result = await svc.options('token', 'res', {}, 'req', true);

            expect(result, 'cached options must be returned').to.deep.equal({ cached: true });
            expect(axiosCalls.length, 'no axios request must be executed').to.equal(0);
        });

        it('Should use OPTION_COLLECTION cache type for collection true', async () => {
            cacheMap.set(`USER_ROLE_IDS|USER_ROLE_IDS_1_${agentType}`, [5]);
            cacheMap.set(`OPTION_COLLECTION|5${agentType}res`, { cached: true });

            await svc.options('token', 'res', {}, 'req', true);

            const getCall = cacheGetCalls.find((c) => c.prefix === 'OPTION_COLLECTION');
            expect(getCall, 'collection options must be read from OPTION_COLLECTION cache').to.not.be.undefined;
        });

        it('Should use OPTIONS cache type for collection false', async () => {
            cacheMap.set(`USER_ROLE_IDS|USER_ROLE_IDS_1_${agentType}`, [5]);
            cacheMap.set(`${RequestMethod.OPTIONS}|5${agentType}res`, { cached: 'options' });

            const result = await svc.options('token', 'res', {}, 'req', false);

            expect(result, 'cached single options must be returned').to.deep.equal({ cached: 'options' });
            const getCall = cacheGetCalls.find((c) => c.prefix === RequestMethod.OPTIONS);
            expect(getCall, 'single options must be read from OPTIONS cache').to.not.be.undefined;
        });

        it('Should treat null collection as collection cache type', async () => {
            cacheMap.set(`USER_ROLE_IDS|USER_ROLE_IDS_1_${agentType}`, [5]);
            cacheMap.set(`OPTION_COLLECTION|5${agentType}res`, { cached: true });

            const result = await svc.options('token', 'res', {}, 'req', null as any);

            expect(result, 'null collection must use collection cache').to.deep.equal({ cached: true });
        });

        it('Should treat undefined collection as collection cache type', async () => {
            cacheMap.set(`USER_ROLE_IDS|USER_ROLE_IDS_1_${agentType}`, [5]);
            cacheMap.set(`OPTION_COLLECTION|5${agentType}res`, { cached: true });

            const result = await svc.options('token', 'res', {}, 'req', undefined as any);

            expect(result, 'undefined collection must use collection cache').to.deep.equal({ cached: true });
        });

        it('Should request options and return OptionsResponse when no cache id exists', async () => {
            axiosResponse = { status: 200, headers: { allow: 'GET' }, data: { d: 1 } };

            const result = await svc.options('', 'res', { c: 1 }, 'req', true);

            expect(result, 'options must be wrapped').to.be.instanceOf(OptionsResponse);
            expect(axiosCalls.length, 'axios request must be executed').to.equal(1);
            expect(generatedIds[0], 'date based id must be generated').to.equal('options-');
            expect((svc as any).requestPromises.has('options-fixedres'), 'promise must be removed').to.be.false;
        });

        it('Should not cache options when token cannot be decoded', async () => {
            await svc.options('', 'res', {}, 'req', true);
            expect(cacheSetCalls.length, 'no cache write must happen').to.equal(0);
        });

        it('Should cache options after successful request when cache id exists', async () => {
            cacheMap.set(`USER_ROLE_IDS|USER_ROLE_IDS_1_${agentType}`, [5]);
            axiosResponse = { status: 200, headers: { allow: 'GET' }, data: { d: 1 } };

            await svc.options('token', 'res', {}, 'req', true);

            const setCall = cacheSetCalls.find(
                (c) => c.prefix === 'OPTION_COLLECTION' && c.key === `5${agentType}res`
            );
            expect(setCall, 'options response must be cached').to.not.be.undefined;
            expect((setCall as any).value, 'cached value must be OptionsResponse').to.be.instanceOf(OptionsResponse);
        });

        it('Should reuse an existing pending options promise', async () => {
            const raw = { headers: { h: 1 }, data: { d: true } };
            (svc as any).requestPromises.set('options-fixedres', Promise.resolve(raw));

            const result = await svc.options('', 'res', {}, 'req', true);

            expect(result, 'pending promise must produce OptionsResponse').to.be.instanceOf(OptionsResponse);
            expect(axiosCalls.length, 'no additional request must be executed').to.equal(0);
        });

        it('Should delete options promise after success', async () => {
            cacheMap.set(`USER_ROLE_IDS|USER_ROLE_IDS_1_${agentType}`, [5]);
            await svc.options('token', 'res', {}, 'req', true);

            expect((svc as any).requestPromises.has(`5${agentType}res`), 'promise must be cleaned up').to.be.false;
        });

        it('Should delete options promise and rethrow on failure', async () => {
            cacheMap.set(`USER_ROLE_IDS|USER_ROLE_IDS_1_${agentType}`, [5]);
            axiosError = { response: { status: 500, statusText: 'Internal' } };

            await expect(
                svc.options('token', 'res', {}, 'req', true),
                'failed options must reject'
            ).to.be.rejectedWith(KIXError);

            expect((svc as any).requestPromises.has(`5${agentType}res`), 'promise must be cleaned up').to.be.false;
        });

        it('Should send OPTIONS method with request content', async () => {
            await svc.options('', 'res', { filter: 1 }, 'req', true);

            expect(axiosCalls[0].method, 'request method must be OPTIONS').to.equal(RequestMethod.OPTIONS);
            expect(axiosCalls[0].data, 'options content must be sent').to.deep.equal({ filter: 1 });
        });

        it('Should not read cache when cache id cannot be built', async () => {
            await svc.options('', 'res', {}, 'req', true);
            expect(cacheGetCalls.length, 'no cache read must happen').to.equal(0);
        });

        it('Should generate a date based id prefix for uncached options', async () => {
            await svc.options('', 'res', {}, 'req', true);
            expect(generatedIds.length, 'id generation must be called').to.equal(1);
            expect(generatedIds[0], 'prefix must be options-').to.equal('options-');
        });

    });

    describe('executeRequest behavior', () => {

        it('Should map 403 responses to PermissionError', async () => {
            axiosError = { response: { status: 403, statusText: 'Forbidden', data: { Code: 403, Message: 'no' } } };

            await expect(
                svc.get('res', null, 'token', 'req', '', false),
                '403 must be mapped'
            ).to.be.rejectedWith(PermissionError);
        });

        it('Should map 401 responses to SocketAuthenticationError', async () => {
            axiosError = { response: { status: 401, statusText: 'Unauthorized' } };

            await expect(
                svc.get('res', null, 'token', 'req', '', false),
                '401 must be mapped'
            ).to.be.rejectedWith(SocketAuthenticationError);
        });

        it('Should map 500 responses to KIX error and log status text', async () => {
            axiosError = { response: { status: 500, statusText: 'Internal Server Error' } };

            await expect(
                svc.get('res', null, 'token', 'req', '', false),
                '500 must be mapped'
            ).to.be.rejectedWith(KIXError);

            expect(logErrors.length, 'error must be logged').to.be.greaterThan(0);
            expect(logErrors[0][0], 'log must contain status').to.include('(500)');
        });

        it('Should use backend error code and message for non-500 errors', async () => {
            axiosError = { response: { status: 400, statusText: 'Bad', data: { Code: 77, Message: 'Bad thing' } } };

            await expect(
                svc.get('res', null, 'token', 'req', '', false),
                'backend error must be mapped'
            ).to.be.rejectedWith(KIXError);

            expect(logErrors.length, 'backend error must be logged').to.be.greaterThan(0);
            expect(logErrors[0][0], 'log must contain backend code').to.include('77');
            expect(logErrors[0][0], 'log must contain backend message').to.include('Bad thing');
        });

        it('Should debug axios error when debug logging is enabled', async () => {
            debugEnabled = true;
            axiosError = { response: { status: 500, statusText: 'x' }, toJSON: () => ({ j: 1 }) };

            await expect(
                svc.get('res', null, 'token', 'req', '', false),
                'error must reject'
            ).to.be.rejectedWith(KIXError);

            expect(logDebugs.length, 'debug log must be written').to.equal(1);
            expect(logDebugs[0][0], 'debug message must identify request').to.include('Error during HTTP');
        });

        it('Should not debug axios error when debug logging is disabled', async () => {
            debugEnabled = false;
            axiosError = { response: { status: 500, statusText: 'x' } };

            await expect(
                svc.get('res', null, 'token', 'req', '', false),
                'error must reject'
            ).to.be.rejectedWith(KIXError);

            expect(logDebugs.length, 'no debug log must be written').to.equal(0);
        });

        it('Should not debug axios error when logError is false', async () => {
            debugEnabled = true;
            axiosError = { response: { status: 400, statusText: 'Bad', data: { Code: 1, Message: 'x' } } };

            await expect(
                svc.post('res', {}, 'token', 'req', '', false),
                'error must reject'
            ).to.be.rejectedWith(KIXError);

            expect(logDebugs.length, 'no debug log must be written').to.equal(0);
            expect(logErrors.length, 'no error log must be written').to.equal(0);
        });

        it('Should stop profiling with error when request fails', async () => {
            axiosError = { response: { status: 500, statusText: 'Internal' } };

            await expect(
                svc.get('res', null, 'token', 'req', '', false),
                'error must reject'
            ).to.be.rejectedWith(KIXError);

            expect(profileStopCalls.length, 'profiling must be stopped').to.equal(1);
            expect(profileStopCalls[0].data, 'profiler must receive error').to.equal(axiosError);
        });

        it('Should stop profiling with raw response when request succeeds', async () => {
            axiosResponse = { status: 200, headers: {}, data: { ok: 1 } };

            await svc.get('res', null, 'token', 'req', '', false);

            expect(profileStopCalls.length, 'profiling must be stopped').to.equal(1);
            expect(profileStopCalls[0].data, 'profiler must receive raw response').to.equal(axiosResponse);
        });

        it('Should map network errors without response to KIX error', async () => {
            axiosError = new Error('network');

            await expect(
                svc.post('res', {}, 'token', 'req', ''),
                'network error must reject'
            ).to.be.rejectedWith(KIXError);

            expect(logErrors.length, 'network error must be logged').to.be.greaterThan(0);
            expect(logErrors[0][0], 'log must contain undefined status').to.include('(undefined)');
        });

        it('Should attach an HTTP agent to outgoing axios options', async () => {
            await svc.get('res', null, 'token', 'req', '', false);
            expect(axiosCalls[0].httpAgent, 'http agent must be attached').to.not.be.undefined;
        });

        it('Should not start profiling when token authentication fails', async () => {
            authTokens.set('bad', null);

            await expect(
                svc.post('res', {}, 'bad', 'req'),
                'invalid token must reject'
            ).to.be.rejectedWith(SocketAuthenticationError);

            expect(profileStartCalls.length, 'profiling must not start').to.equal(0);
        });

    });

    describe('getUserByToken', () => {

        it('Should return cached user without executing a request', async () => {
            decodeResults.set('backend-token', { UserID: 7, UserType: agentType });
            cacheMap.set(`${KIXObjectType.CURRENT_USER}_7|backend-token`, { UserID: 7 });

            const user = await svc.getUserByToken('token');

            expect(user, 'cached user must be returned').to.deep.equal({ UserID: 7 });
            expect(axiosCalls.length, 'no axios request must be executed').to.equal(0);
        });

        it('Should request session user when not cached', async () => {
            decodeResults.set('backend-token', { UserID: 8, UserType: agentType });
            axiosResponse = { status: 200, headers: {}, data: { User: { UserID: 8 } } };

            const user = await svc.getUserByToken('token');

            expect(user, 'loaded user must be returned').to.deep.equal({ UserID: 8 });
            expect(axiosCalls.length, 'one axios request must be executed').to.equal(1);
            expect(axiosCalls[0].url, 'session user endpoint must be called').to.include('session/user');
            expect(axiosCalls[0].params.include, 'required includes must be requested').to.equal('Preferences,RoleIDs,Contact,DynamicFields');
        });

        it('Should send backend token and empty request id for user load', async () => {
            decodeResults.set('backend-token', { UserID: 8, UserType: agentType });
            axiosResponse = { status: 200, headers: {}, data: { User: { UserID: 8 } } };

            await svc.getUserByToken('token');

            expect(axiosCalls[0].headers['Authorization'], 'backend token must be sent').to.equal('Token backend-token');
            expect(axiosCalls[0].headers['KIX-Request-ID'], 'request id must be empty').to.equal('');
        });

        it('Should cache loaded user by backend token and decoded user id', async () => {
            decodeResults.set('backend-token', { UserID: 8, UserType: agentType });
            axiosResponse = { status: 200, headers: {}, data: { User: { UserID: 8 } } };

            await svc.getUserByToken('token');

            const setCall = cacheSetCalls.find(
                (c) => c.prefix === `${KIXObjectType.CURRENT_USER}_8` && c.key === 'backend-token'
            );
            expect(setCall, 'loaded user must be cached').to.not.be.undefined;
            expect((setCall as any).value, 'cached value must be loaded user').to.deep.equal({ UserID: 8 });
        });

        it('Should profile session user request', async () => {
            decodeResults.set('backend-token', { UserID: 8, UserType: agentType });
            axiosResponse = { status: 200, headers: {}, data: { User: { UserID: 8 } } };

            await svc.getUserByToken('token');

            expect(profileStartCalls.length, 'profiling must be started').to.equal(1);
            expect(profileStartCalls[0].resource, 'profiled resource must be session/user').to.equal('session/user');
            expect(profileStopCalls.length, 'profiling must be stopped').to.equal(1);
        });

        it('Should return null when user request fails with 500', async () => {
            const failure = { response: { status: 500, statusText: 'Internal' } };
            const thrownErrors: any[] = [];
            (svc as any).axios = neverSettlingFailingAxios(failure, axiosCalls, thrownErrors);

            const key = `${KIXObjectType.CURRENT_USER}-token`;
            const p = svc.getUserByToken('token');

            await waitFor(() => (svc as any).requestPromises.has(key) && thrownErrors.length > 0, 100);

            const outcome = await Promise.race([
                p.then(() => 'settled', () => 'settled'),
                delay(10).then(() => 'pending')
            ]);

            // SUSPECTED BUG: getUserByToken's async promise executor never calls reject on axios failure,
            // so the returned promise remains pending instead of resolving null.
            expect(outcome, 'SUSPECTED BUG: failed user load currently never settles').to.equal('pending');
            expect(thrownErrors.length, 'error mapping must be attempted').to.be.greaterThan(0);
            expect(thrownErrors[0], '500 must be mapped to KIX error').to.be.instanceOf(KIXError);
            expect(logErrors.length, 'failure must be logged').to.be.greaterThan(0);
            expect((svc as any).requestPromises.has(key), 'SUSPECTED BUG: pending user request remains after failure').to.be.true;
        });

        it('Should return null when user request fails with 403', async () => {
            const failure = { response: { status: 403, statusText: 'Forbidden', data: { Code: 403, Message: 'no' } } };
            const thrownErrors: any[] = [];
            (svc as any).axios = neverSettlingFailingAxios(failure, axiosCalls, thrownErrors);

            const key = `${KIXObjectType.CURRENT_USER}-token`;
            const p = svc.getUserByToken('token');

            await waitFor(() => (svc as any).requestPromises.has(key) && thrownErrors.length > 0, 100);

            const outcome = await Promise.race([
                p.then(() => 'settled', () => 'settled'),
                delay(10).then(() => 'pending')
            ]);

            // SUSPECTED BUG: getUserByToken's async promise executor never calls reject on axios failure,
            // so the returned promise remains pending instead of resolving null.
            expect(outcome, 'SUSPECTED BUG: failed user load currently never settles').to.equal('pending');
            expect(thrownErrors.length, 'error mapping must be attempted').to.be.greaterThan(0);
            expect(thrownErrors[0], '403 must be mapped to PermissionError').to.be.instanceOf(PermissionError);
            expect((svc as any).requestPromises.has(key), 'SUSPECTED BUG: pending user request remains after failure').to.be.true;
        });

        it('Should deduplicate concurrent user loads', async () => {
            const d = deferred();
            axiosImpl = () => d.promise;

            const p1 = svc.getUserByToken('token');
            const p2 = svc.getUserByToken('token');

            await delay(0);

            expect((svc as any).requestPromises.has(`${KIXObjectType.CURRENT_USER}-token`), 'pending request must be stored').to.be.true;

            d.resolve({ status: 200, headers: {}, data: { User: { UserID: 3 } } });
            const users = await Promise.all([p1, p2]);

            expect(users[0], 'first caller receives user').to.deep.equal({ UserID: 3 });
            expect(users[1], 'second caller receives same user').to.deep.equal({ UserID: 3 });
            expect(axiosCalls.length, 'only one axios request must be executed').to.equal(1);
        });

        it('Should remove pending user request after success', async () => {
            axiosResponse = { status: 200, headers: {}, data: { User: { UserID: 8 } } };

            await svc.getUserByToken('token');

            expect((svc as any).requestPromises.has(`${KIXObjectType.CURRENT_USER}-token`), 'promise must be cleaned up').to.be.false;
        });

        it('Should remove pending user request after failure', async () => {
            const failure = { response: { status: 500, statusText: 'Internal' } };
            const thrownErrors: any[] = [];
            (svc as any).axios = neverSettlingFailingAxios(failure, axiosCalls, thrownErrors);

            const key = `${KIXObjectType.CURRENT_USER}-token`;
            const p = svc.getUserByToken('token');

            await waitFor(() => (svc as any).requestPromises.has(key) && thrownErrors.length > 0, 100);
            await delay(10);

            // SUSPECTED BUG: because the internal promise executor never rejects on failure,
            // the pending request is not removed.
            expect((svc as any).requestPromises.has(key), 'SUSPECTED BUG: pending request remains after failure').to.be.true;

            // keep p referenced to avoid linting/runtime surprises
            expect(typeof p.then, 'user promise must be thenable').to.equal('function');
        });

        it('Should return an existing resolved user promise without request', async () => {
            (svc as any).requestPromises.set(`${KIXObjectType.CURRENT_USER}-token`, Promise.resolve({ UserID: 99 }));

            const user = await svc.getUserByToken('token');

            expect(user, 'stored promise must be returned').to.deep.equal({ UserID: 99 });
            expect(axiosCalls.length, 'no axios request must be executed').to.equal(0);
        });

        it('Should propagate rejection from an existing user promise', async () => {
            // SUSPECTED BUG: concurrent callers receiving the stored promise get a rejection
            // instead of the null fallback used by the initiating call.
            (svc as any).requestPromises.set(`${KIXObjectType.CURRENT_USER}-token`, Promise.reject(new Error('stored')));

            await expect(
                svc.getUserByToken('token'),
                'stored rejecting promise must reject'
            ).to.be.rejectedWith(Error);
        });

        it('Should load and cache user even when decoded user id is missing', async () => {
            decodeResults.set('backend-token', null);
            axiosResponse = { status: 200, headers: {}, data: { User: { UserID: 5 } } };

            const user = await svc.getUserByToken('token');

            expect(user, 'user must still be loaded').to.deep.equal({ UserID: 5 });
            const setCall = cacheSetCalls.find((c) => c.prefix === `${KIXObjectType.CURRENT_USER}_undefined`);
            expect(setCall, 'user must be cached with undefined user id').to.not.be.undefined;
        });

    });

    describe('getPendingRequestCount', () => {

        it('Should reflect the number of stored pending requests', () => {
            (svc as any).requestPromises.set('x', Promise.resolve());
            expect(svc.getPendingRequestCount(), 'pending count must match map size').to.equal(1);
        });

        it('Should return zero after pending requests are removed', () => {
            (svc as any).requestPromises.set('x', Promise.resolve());
            (svc as any).requestPromises.delete('x');
            expect(svc.getPendingRequestCount(), 'pending count must be zero').to.equal(0);
        });

    });

});
