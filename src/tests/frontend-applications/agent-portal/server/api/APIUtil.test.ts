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
import Module from 'module';

import { APIUtil } from '../../../../../frontend-applications/agent-portal/server/api/APIUtil';
import { APIHeader } from '../../../../../frontend-applications/agent-portal/server/api/APIHeader';
import { ConfigurationService } from '../../../../../server/services/ConfigurationService';
import { KIXObjectType } from '../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { SysConfigKey } from '../../../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigKey';
import { SysConfigService } from '../../../../../frontend-applications/agent-portal/modules/sysconfig/server/SysConfigService';
import { ObjectIconLoadingOptions } from '../../../../../frontend-applications/agent-portal/server/model/ObjectIconLoadingOptions';
import { KIXObjectServiceRegistry } from '../../../../../frontend-applications/agent-portal/server/services/KIXObjectServiceRegistry';
import { ObjectResponse } from '../../../../../frontend-applications/agent-portal/server/services/ObjectResponse';
import { TranslationAPIService } from '../../../../../frontend-applications/agent-portal/modules/translation/server/TranslationService';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Server / API / APIUtil', () => {

    const realGetBrowserLanguage = APIUtil.getBrowserLanguage;

    let originalGetBackendAPIToken: any;
    let originalGetServiceInstance: any;
    let originalSysConfigGetInstance: any;
    let originalTranslationGetInstance: any;
    let originalGetUserLanguage: any;
    let originalGetSystemDefaultLanguage: any;
    let originalGetBrowserLanguageProperty: any;

    let backendToken: any;
    let getServiceInstanceCalls: any[];
    let serviceInstance: any;
    let objectLoadCalls: any[];
    let objectLoadImpl: (...args: any[]) => Promise<any>;

    let sysConfigStub: any;
    let sysConfigLoadCalls: any[];
    let sysConfigLoadImpl: (...args: any[]) => Promise<any>;
    let sysConfigOptionValueCalls: any[];
    let sysConfigOptionValueImpl: (...args: any[]) => Promise<any>;

    let translationStub: any;
    let translateCalls: any[];
    let translateImpl: (...args: any[]) => Promise<any>;
    let getUserLanguageCalls: any[];
    let getUserLanguageImpl: (token: any) => Promise<any>;
    let getSystemDefaultLanguageCalls: number;
    let getSystemDefaultLanguageImpl: () => Promise<any>;

    let browserLanguageCalls: any[];
    let browserLanguageImpl: (req: any) => Promise<any>;

    beforeEach(() => {
        backendToken = undefined;

        getServiceInstanceCalls = [];
        objectLoadCalls = [];
        objectLoadImpl = async () => new ObjectResponse<any>();

        serviceInstance = {
            loadObjects: async (...args: any[]) => {
                objectLoadCalls.push(args);
                return objectLoadImpl(...args);
            }
        };

        sysConfigLoadCalls = [];
        sysConfigOptionValueCalls = [];
        sysConfigLoadImpl = async () => new ObjectResponse<any>();
        sysConfigOptionValueImpl = async () => undefined;

        sysConfigStub = {
            loadObjects: async (...args: any[]) => {
                sysConfigLoadCalls.push(args);
                return sysConfigLoadImpl(...args);
            },
            getSysConfigOptionValue: async (...args: any[]) => {
                sysConfigOptionValueCalls.push(args);
                return sysConfigOptionValueImpl(...args);
            }
        };

        translateCalls = [];
        getUserLanguageCalls = [];
        getSystemDefaultLanguageCalls = 0;

        translateImpl = async () => undefined;
        getUserLanguageImpl = async () => undefined;
        getSystemDefaultLanguageImpl = async () => undefined;

        translationStub = {
            translate: async (...args: any[]) => {
                translateCalls.push(args);
                return translateImpl(...args);
            }
        };

        browserLanguageCalls = [];
        browserLanguageImpl = async () => null;

        originalGetBackendAPIToken = ConfigurationService.getBackendAPIToken;
        originalGetServiceInstance = KIXObjectServiceRegistry.getServiceInstance;
        originalSysConfigGetInstance = SysConfigService.getInstance;
        originalTranslationGetInstance = TranslationAPIService.getInstance;
        originalGetUserLanguage = TranslationAPIService.getUserLanguage;
        originalGetSystemDefaultLanguage = TranslationAPIService.getSystemDefaultLanguage;
        originalGetBrowserLanguageProperty = APIUtil.getBrowserLanguage;

        (ConfigurationService as any).getBackendAPIToken = () => backendToken;
        (KIXObjectServiceRegistry as any).getServiceInstance = (...args: any[]) => {
            getServiceInstanceCalls.push(args);
            return serviceInstance;
        };
        (SysConfigService as any).getInstance = () => sysConfigStub;
        (TranslationAPIService as any).getInstance = () => translationStub;
        (TranslationAPIService as any).getUserLanguage = async (token: any) => {
            getUserLanguageCalls.push(token);
            return getUserLanguageImpl(token);
        };
        (TranslationAPIService as any).getSystemDefaultLanguage = async () => {
            getSystemDefaultLanguageCalls++;
            return getSystemDefaultLanguageImpl();
        };
        (APIUtil as any).getBrowserLanguage = async (req: any) => {
            browserLanguageCalls.push(req);
            return browserLanguageImpl(req);
        };
    });

    afterEach(() => {
        (ConfigurationService as any).getBackendAPIToken = originalGetBackendAPIToken;
        (KIXObjectServiceRegistry as any).getServiceInstance = originalGetServiceInstance;
        (SysConfigService as any).getInstance = originalSysConfigGetInstance;
        (TranslationAPIService as any).getInstance = originalTranslationGetInstance;
        (TranslationAPIService as any).getUserLanguage = originalGetUserLanguage;
        (TranslationAPIService as any).getSystemDefaultLanguage = originalGetSystemDefaultLanguage;
        (APIUtil as any).getBrowserLanguage = originalGetBrowserLanguageProperty;
    });

    it('Should expose the fixed API URL prefix', () => {
        expect(APIUtil.URL_PREFIX, 'the API prefix must remain stable for route registration').to.equal('/api/v1');
    });

    describe('getRequestData', () => {

        it('Should use header application and related headers when all are present', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent',
                    [APIHeader.KIX_HEADER_REQUEST_ID]: 'request-1',
                    [APIHeader.KIX_HEADER_RELEVANT_ORG_ID]: 'org-1',
                    [APIHeader.KIX_HEADER_BASE_ROUTE]: 'base-1'
                },
                cookies: {
                    'agent-clientRequestId': 'client-1'
                },
                'agent-session': {
                    get: (key: string) => key === 'session' ? 'token-1' : undefined
                }
            };

            const data = APIUtil.getRequestData(req);

            expect(data.token, 'token must be read from the application session cookie').to.equal('token-1');
            expect(data.clientRequestId, 'client request id must be read from the application cookie').to.equal('client-1');
            expect(data.requestId, 'request id must be taken from the request header').to.equal('request-1');
            expect(data.application, 'application must be taken from the request header').to.equal('agent');
            expect(data.profileRequestId, 'profile request id must combine client request id and request id').to.equal('client-1#request-1');
            expect(data.relevantOrganisationId, 'relevant organisation id must be taken from the request header').to.equal('org-1');
            expect(data.baseRoute, 'base route must be taken from the request header').to.equal('base-1');
        });

        it('Should prefer header application over query application', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent'
                },
                query: {
                    [APIHeader.KIX_APPLICATION]: 'query-app'
                },
                cookies: {
                    'agent-clientRequestId': 'client-1'
                },
                'agent-session': {
                    get: () => 'token-1'
                }
            };

            const data = APIUtil.getRequestData(req);

            expect(data.application, 'header application must win over query application').to.equal('agent');
            expect(data.token, 'token lookup must use the header application').to.equal('token-1');
            expect(data.clientRequestId, 'client request id lookup must use the header application').to.equal('client-1');
        });

        it('Should fall back to query application when header application is missing', () => {
            const req: any = {
                headers: {},
                query: {
                    [APIHeader.KIX_APPLICATION]: 'web'
                },
                cookies: {
                    'undefined-clientRequestId': 'client-from-undefined'
                },
                'web-session': {
                    get: () => 'token-web'
                }
            };

            const data = APIUtil.getRequestData(req);

            expect(data.application, 'application must fall back to the query value').to.equal('web');
            expect(data.token, 'token lookup must use the fallback application').to.equal('token-web');

            // SUSPECTED BUG: clientRequestId is resolved from the header application only, not from the query fallback.
            expect(data.clientRequestId, 'current behaviour resolves clientRequestId from undefined header application').to.equal('client-from-undefined');
            expect(data.profileRequestId, 'profile id must include the unresolved header-based clientRequestId').to.equal('client-from-undefined#undefined');
        });

        it('Should use empty base route when base route header is missing', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent'
                },
                cookies: {}
            };

            const data = APIUtil.getRequestData(req);

            expect(data.baseRoute, 'missing base route header must be normalized to empty string').to.equal('');
        });

        it('Should use empty base route when base route header is empty', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent',
                    [APIHeader.KIX_HEADER_BASE_ROUTE]: ''
                },
                cookies: {}
            };

            const data = APIUtil.getRequestData(req);

            expect(data.baseRoute, 'empty base route header must remain empty string').to.equal('');
        });

        it('Should handle undefined client request id and request id in profile id', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent'
                },
                cookies: {}
            };

            const data = APIUtil.getRequestData(req);

            expect(data.clientRequestId, 'missing cookie must result in undefined client request id').to.be.undefined;
            expect(data.requestId, 'missing header must result in undefined request id').to.be.undefined;
            expect(data.profileRequestId, 'profile id must stringify undefined parts').to.equal('undefined#undefined');
        });

        it('Should return undefined token when session cookie is absent', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent'
                },
                cookies: {}
            };

            const data = APIUtil.getRequestData(req);

            expect(data.token, 'missing session cookie must result in undefined token').to.be.undefined;
        });

        it('Should convert header application with toString while leaving other raw headers unchanged', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 123,
                    [APIHeader.KIX_HEADER_REQUEST_ID]: 456,
                    [APIHeader.KIX_HEADER_RELEVANT_ORG_ID]: 789,
                    [APIHeader.KIX_HEADER_BASE_ROUTE]: 0
                },
                cookies: {
                    '123-clientRequestId': 'client-123'
                },
                '123-session': {
                    get: () => 'token-123'
                }
            };

            const data = APIUtil.getRequestData(req);

            expect(data.application, 'application header must be stringified').to.equal('123');
            expect(data.clientRequestId, 'client request id must use stringified header application').to.equal('client-123');
            expect(data.token, 'token lookup must use stringified application').to.equal('token-123');
            expect(data.requestId, 'request id is not stringified by getRequestData').to.equal(456);
            expect(data.relevantOrganisationId, 'relevant organisation id is not stringified by getRequestData').to.equal(789);
            expect(data.baseRoute, 'falsy base route header must be normalized to empty string').to.equal('');
        });

        it('Should leave relevant organisation id undefined when missing', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent'
                },
                cookies: {}
            };

            const data = APIUtil.getRequestData(req);

            expect(data.relevantOrganisationId, 'missing relevant organisation header must remain undefined').to.be.undefined;
        });

        it('Should return the request data object with a stable set of keys', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent'
                },
                cookies: {}
            };

            const data = APIUtil.getRequestData(req);
            const expectedKeys = [
                'token', 'clientRequestId', 'requestId', 'application',
                'profileRequestId', 'relevantOrganisationId', 'baseRoute'
            ].sort();

            expect(Object.keys(data).sort(), 'the request data shape must stay stable').to.deep.equal(expectedKeys);
        });

    });

    describe('getHeaderValue', () => {

        it('Should return string header unchanged', () => {
            const req: any = { headers: { test: 'value' } };

            expect(APIUtil.getHeaderValue(req, 'test'), 'string header values must be returned unchanged').to.equal('value');
        });

        it('Should stringify numeric header values', () => {
            const req: any = { headers: { test: 5 } };

            expect(APIUtil.getHeaderValue(req, 'test'), 'numeric header values must be converted with toString').to.equal('5');
        });

        it('Should join array header values using toString', () => {
            const req: any = { headers: { test: ['a', 'b'] } };

            expect(APIUtil.getHeaderValue(req, 'test'), 'array header values must be joined by toString').to.equal('a,b');
        });

        it('Should return undefined for missing headers', () => {
            const req: any = { headers: {} };

            expect(APIUtil.getHeaderValue(req, 'missing'), 'missing headers must return undefined').to.be.undefined;
        });

        it('Should return undefined for null header values', () => {
            const req: any = { headers: { test: null } };

            expect(APIUtil.getHeaderValue(req, 'test'), 'null header values must be treated as undefined').to.be.undefined;
        });

        it('Should return empty string header values', () => {
            const req: any = { headers: { test: '' } };

            expect(APIUtil.getHeaderValue(req, 'test'), 'empty string header values must be preserved').to.equal('');
        });

    });

    describe('getQueryValue', () => {

        it('Should return query parameter when present', () => {
            const req: any = { query: { param: 'value' } };

            expect(APIUtil.getQueryValue(req, 'param'), 'existing query parameters must be returned').to.equal('value');
        });

        it('Should return undefined when query object is missing', () => {
            const req: any = {};

            expect(APIUtil.getQueryValue(req, 'param'), 'missing query object must return undefined').to.be.undefined;
        });

        it('Should return undefined when query object is null', () => {
            const req: any = { query: null };

            expect(APIUtil.getQueryValue(req, 'param'), 'null query object must return undefined').to.be.undefined;
        });

        it('Should return undefined for missing query parameter', () => {
            const req: any = { query: {} };

            expect(APIUtil.getQueryValue(req, 'param'), 'missing query parameter must return undefined').to.be.undefined;
        });

        it('Should return falsy query parameter values such as empty string', () => {
            const req: any = { query: { param: '' } };

            expect(APIUtil.getQueryValue(req, 'param'), 'empty string query values must be returned').to.equal('');
        });

        it('Should return array query parameters unchanged', () => {
            const req: any = { query: { param: ['a', 'b'] } };

            expect(APIUtil.getQueryValue(req, 'param'), 'array query values must be returned as-is').to.deep.equal(['a', 'b']);
        });

        it('Should return inherited enumerable query properties', () => {
            const query = Object.create({ inherited: 'x' });
            const req: any = { query };

            expect(APIUtil.getQueryValue(req, 'inherited'), 'bracket access returns inherited enumerable properties').to.equal('x');
        });

    });

    describe('getToken', () => {

        it('Should read session value from the application session cookie', () => {
            const keys: string[] = [];
            const req: any = {
                'agent-session': {
                    get: (key: string) => {
                        keys.push(key);
                        return 'token-1';
                    }
                }
            };

            const token = APIUtil.getToken(req, 'agent');

            expect(token, 'token must be read from the session cookie').to.equal('token-1');
            expect(keys, 'the cookie get method must be asked for the session value').to.deep.equal(['session']);
        });

        it('Should return undefined when application cookie is missing', () => {
            const req: any = {};

            expect(APIUtil.getToken(req, 'agent'), 'missing session cookie must return undefined').to.be.undefined;
        });

        it('Should use undefined-session when application is undefined', () => {
            const req: any = {
                'undefined-session': {
                    get: () => 'token-undefined'
                }
            };

            expect(APIUtil.getToken(req, undefined as any), 'undefined application must build undefined-session key').to.equal('token-undefined');
        });

        it('Should use -session when application is empty string', () => {
            const req: any = {
                '-session': {
                    get: () => 'token-empty'
                }
            };

            expect(APIUtil.getToken(req, ''), 'empty application must build -session key').to.equal('token-empty');
        });

        it('Should return undefined when cookie get returns undefined', () => {
            const req: any = {
                'agent-session': {
                    get: () => undefined
                }
            };

            expect(APIUtil.getToken(req, 'agent'), 'undefined session value must be returned as undefined').to.be.undefined;
        });

        it('Should return non-string values from cookie get unchanged', () => {
            const req: any = {
                'agent-session': {
                    get: () => 42
                }
            };

            expect(APIUtil.getToken(req, 'agent'), 'cookie get return values are not coerced').to.equal(42);
        });

        it('Should throw when cookie object has no get function', () => {
            const req: any = {
                'agent-session': {}
            };

            expect(() => APIUtil.getToken(req, 'agent'), 'calling missing get must throw TypeError').to.throw(TypeError);
        });

        it('Should return undefined when application cookie is null', () => {
            const req: any = {
                'agent-session': null
            };

            expect(APIUtil.getToken(req, 'agent'), 'null cookie object must be handled by optional chaining').to.be.undefined;
        });

    });

    describe('getClientRequestId', () => {

        it('Should return cookie value for header application', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent'
                },
                cookies: {
                    'agent-clientRequestId': 'client-1'
                }
            };

            expect(APIUtil.getClientRequestId(req), 'client request id must be read from application cookie').to.equal('client-1');
        });

        it('Should use undefined-clientRequestId when application header is missing', () => {
            const req: any = {
                headers: {},
                cookies: {
                    'undefined-clientRequestId': 'client-undefined'
                }
            };

            expect(APIUtil.getClientRequestId(req), 'missing application header must use undefined-clientRequestId key').to.equal('client-undefined');
        });

        it('Should return undefined when cookie key is missing', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent'
                },
                cookies: {}
            };

            expect(APIUtil.getClientRequestId(req), 'missing cookie value must return undefined').to.be.undefined;
        });

        it('Should throw when cookies object is missing', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent'
                }
            };

            expect(() => APIUtil.getClientRequestId(req), 'missing cookies object must throw TypeError').to.throw(TypeError);
        });

        it('Should use header toString for application array values', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: ['a', 'b']
                },
                cookies: {
                    'a,b-clientRequestId': 'client-array'
                }
            };

            expect(APIUtil.getClientRequestId(req), 'array application header must be stringified for cookie key').to.equal('client-array');
        });

        it('Should return empty string cookie value', () => {
            const req: any = {
                headers: {
                    [APIHeader.KIX_APPLICATION]: 'agent'
                },
                cookies: {
                    'agent-clientRequestId': ''
                }
            };

            expect(APIUtil.getClientRequestId(req), 'empty cookie values must be preserved').to.equal('');
        });

    });

    describe('getIcon', () => {

        it('Should return null without backend token', async () => {
            backendToken = undefined;

            const result = await APIUtil.getIcon('logo');

            expect(result, 'without backend token no icon can be loaded').to.be.null;
            expect(getServiceInstanceCalls.length, 'service lookup must be skipped without token').to.equal(0);
        });

        it('Should return null when backend token is empty string', async () => {
            backendToken = '';

            const result = await APIUtil.getIcon('logo');

            expect(result, 'empty backend token is falsy and must skip loading').to.be.null;
            expect(getServiceInstanceCalls.length, 'service lookup must be skipped for empty token').to.equal(0);
        });

        it('Should return null when no object icon service is registered', async () => {
            backendToken = 'token';
            serviceInstance = undefined;

            const result = await APIUtil.getIcon('logo');

            expect(result, 'missing service instance must result in null').to.be.null;
            expect(getServiceInstanceCalls.length, 'service registry must be asked once').to.equal(1);
        });

        it('Should return first icon when service returns one', async () => {
            backendToken = 'token';
            const icon = { ID: 'icon-1' };
            objectLoadImpl = async () => ({ objects: [icon] });

            const result = await APIUtil.getIcon('logo');

            expect(result, 'the first loaded icon must be returned').to.equal(icon);
        });

        it('Should return first icon when service returns multiple icons', async () => {
            backendToken = 'token';
            const first = { ID: 'first' };
            const second = { ID: 'second' };
            objectLoadImpl = async () => ({ objects: [first, second] });

            const result = await APIUtil.getIcon('logo');

            expect(result, 'only the first icon is returned').to.equal(first);
        });

        it('Should return null when loaded objects are empty', async () => {
            backendToken = 'token';
            objectLoadImpl = async () => ({ objects: [] });

            const result = await APIUtil.getIcon('logo');

            expect(result, 'empty icon list must result in null').to.be.null;
            expect(objectLoadCalls.length, 'loadObjects must be attempted').to.equal(1);
        });

        it('Should return null when loaded objects are undefined', async () => {
            backendToken = 'token';
            objectLoadImpl = async () => ({ objects: undefined });

            const result = await APIUtil.getIcon('logo');

            expect(result, 'undefined objects must be normalized to empty list and null').to.be.null;
        });

        it('Should return null when object response is null', async () => {
            backendToken = 'token';
            objectLoadImpl = async () => null;

            const result = await APIUtil.getIcon('logo');

            expect(result, 'null response must be normalized to null').to.be.null;
        });

        it('Should return null when loadObjects rejects', async () => {
            backendToken = 'token';
            objectLoadImpl = async () => {
                throw new Error('load failed');
            };

            const result = await APIUtil.getIcon('logo');

            expect(result, 'load errors are caught and mapped to null').to.be.null;
            expect(objectLoadCalls.length, 'loadObjects must be attempted before catch').to.equal(1);
        });

        it('Should call object service with backend token and loading options', async () => {
            backendToken = 'token';
            objectLoadImpl = async () => ({ objects: [{ ID: 'icon' }] });

            await APIUtil.getIcon('logo');

            const args = objectLoadCalls[0];

            expect(args.length, 'loadObjects must receive six arguments').to.equal(6);
            expect(args[0], 'backend token must be forwarded').to.equal('token');
            expect(args[1], 'filter must be empty string').to.equal('');
            expect(args[2], 'object type must be OBJECT_ICON').to.equal(KIXObjectType.OBJECT_ICON);
            expect(args[3], 'object ids must be null').to.be.null;
            expect(args[4], 'query must be null').to.be.null;
            expect(args[5], 'loading options must be an ObjectIconLoadingOptions instance').to.be.instanceOf(ObjectIconLoadingOptions);
        });

        it('Should request the object icon service from the registry', async () => {
            backendToken = 'token';
            serviceInstance = undefined;

            await APIUtil.getIcon('logo');

            expect(getServiceInstanceCalls[0][0], 'registry must be asked for OBJECT_ICON service').to.equal(KIXObjectType.OBJECT_ICON);
        });

        it('Should return null when first loaded icon is null', async () => {
            backendToken = 'token';
            objectLoadImpl = async () => ({ objects: [null] });

            const result = await APIUtil.getIcon('logo');

            expect(result, 'first array entry is returned even when it is null').to.be.null;
        });

        it('Should return undefined when first loaded icon is undefined', async () => {
            backendToken = 'token';
            objectLoadImpl = async () => ({ objects: [undefined] });

            const result = await APIUtil.getIcon('logo');

            // SUSPECTED BUG: a non-empty objects array containing undefined returns undefined instead of null.
            expect(result, 'first array entry is returned even when it is undefined').to.be.undefined;
        });

        it('Should return null when objects property is null', async () => {
            backendToken = 'token';
            objectLoadImpl = async () => ({ objects: null });

            const result = await APIUtil.getIcon('logo');

            expect(result, 'null objects property must be normalized to empty list and null').to.be.null;
        });

    });

    describe('getImprintLink', () => {

        it('Should return empty string when imprint config load rejects', async () => {
            sysConfigLoadImpl = async () => {
                throw new Error('load failed');
            };

            const result = await APIUtil.getImprintLink();

            expect(result, 'load errors are caught and mapped to empty string').to.equal('');
            expect(sysConfigLoadCalls.length, 'imprint load must be attempted once').to.equal(1);
        });

        it('Should return empty string when imprint config response is undefined', async () => {
            sysConfigLoadImpl = async () => undefined;

            const result = await APIUtil.getImprintLink();

            expect(result, 'undefined response must be normalized to empty string').to.equal('');
            expect(sysConfigLoadCalls.length, 'imprint load must be attempted once').to.equal(1);
        });

        it('Should return empty string when imprint config objects are empty', async () => {
            sysConfigLoadImpl = async () => ({ objects: [] });

            const result = await APIUtil.getImprintLink();

            expect(result, 'empty imprint config must result in empty string').to.equal('');
            expect(sysConfigLoadCalls.length, 'only imprint config is loaded when empty').to.equal(1);
        });

        it('Should use configured default language when available', async () => {
            sysConfigLoadImpl = async (...args: any[]) => {
                if (args[3][0] === SysConfigKey.IMPRINT_LINK) {
                    return { objects: [{ Value: { de: 'deLink', en: 'enLink' } }] };
                }
                return { objects: [{ Value: 'de' }] };
            };

            const result = await APIUtil.getImprintLink();

            expect(result, 'imprint link must be resolved for configured default language').to.equal('deLink');
        });

        it('Should fallback to en when default language config objects are empty', async () => {
            sysConfigLoadImpl = async (...args: any[]) => {
                if (args[3][0] === SysConfigKey.IMPRINT_LINK) {
                    return { objects: [{ Value: { de: 'deLink', en: 'enLink' } }] };
                }
                return { objects: [] };
            };

            const result = await APIUtil.getImprintLink();

            expect(result, 'missing default language config must fallback to en').to.equal('enLink');
        });

        it('Should fallback to en when default language config load rejects', async () => {
            sysConfigLoadImpl = async (...args: any[]) => {
                if (args[3][0] === SysConfigKey.IMPRINT_LINK) {
                    return { objects: [{ Value: { en: 'enLink' } }] };
                }
                throw new Error('default language failed');
            };

            const result = await APIUtil.getImprintLink();

            expect(result, 'default language load errors must fallback to en').to.equal('enLink');
        });

        it('Should return undefined when configured language key is missing in imprint data', async () => {
            sysConfigLoadImpl = async (...args: any[]) => {
                if (args[3][0] === SysConfigKey.IMPRINT_LINK) {
                    return { objects: [{ Value: { en: 'enLink' } }] };
                }
                return { objects: [{ Value: 'de' }] };
            };

            const result = await APIUtil.getImprintLink();

            // SUSPECTED BUG: there is no fallback to en when the configured default language key does not exist.
            expect(result, 'missing language key returns undefined instead of falling back').to.be.undefined;
        });

        it('Should use first imprint config object when multiple are returned', async () => {
            sysConfigLoadImpl = async (...args: any[]) => {
                if (args[3][0] === SysConfigKey.IMPRINT_LINK) {
                    return { objects: [{ Value: { en: 'first' } }, { Value: { en: 'second' } }] };
                }
                return { objects: [] };
            };

            const result = await APIUtil.getImprintLink();

            expect(result, 'first imprint config object must be used').to.equal('first');
        });

        it('Should use first default language config object when multiple are returned', async () => {
            sysConfigLoadImpl = async (...args: any[]) => {
                if (args[3][0] === SysConfigKey.IMPRINT_LINK) {
                    return { objects: [{ Value: { de: 'deLink', en: 'enLink' } }] };
                }
                return { objects: [{ Value: 'de' }, { Value: 'en' }] };
            };

            const result = await APIUtil.getImprintLink();

            expect(result, 'first default language config object must be used').to.equal('deLink');
        });

        it('Should request imprint link and default language with backend token', async () => {
            backendToken = 'backend';
            sysConfigLoadImpl = async (...args: any[]) => {
                if (args[3][0] === SysConfigKey.IMPRINT_LINK) {
                    return { objects: [{ Value: { en: 'x' } }] };
                }
                return { objects: [] };
            };

            await APIUtil.getImprintLink();

            expect(sysConfigLoadCalls.length, 'two sysconfig loads must happen').to.equal(2);
            expect(sysConfigLoadCalls[0][0], 'first load must use backend token').to.equal('backend');
            expect(sysConfigLoadCalls[0][2], 'first load must request sysconfig options').to.equal(KIXObjectType.SYS_CONFIG_OPTION);
            expect(sysConfigLoadCalls[0][3], 'first load must request imprint link key').to.deep.equal([SysConfigKey.IMPRINT_LINK]);
            expect(sysConfigLoadCalls[0][4], 'first load must pass undefined loading options').to.be.undefined;
            expect(sysConfigLoadCalls[0][5], 'first load must pass undefined extra parameter').to.be.undefined;
            expect(sysConfigLoadCalls[1][0], 'second load must use backend token').to.equal('backend');
            expect(sysConfigLoadCalls[1][3], 'second load must request default language key').to.deep.equal([SysConfigKey.DEFAULT_LANGUAGE]);
        });

        it('Should not request default language when imprint config is empty', async () => {
            sysConfigLoadImpl = async () => ({ objects: [] });

            await APIUtil.getImprintLink();

            expect(sysConfigLoadCalls.length, 'default language load must be skipped').to.equal(1);
        });

        it('Should return empty string when imprint config response is null', async () => {
            sysConfigLoadImpl = async () => null;

            const result = await APIUtil.getImprintLink();

            expect(result, 'null response must be normalized to empty string').to.equal('');
        });

        it('Should use empty string default language as object key', async () => {
            sysConfigLoadImpl = async (...args: any[]) => {
                if (args[3][0] === SysConfigKey.IMPRINT_LINK) {
                    return { objects: [{ Value: { '': 'emptyLang' } }] };
                }
                return { objects: [{ Value: '' }] };
            };

            const result = await APIUtil.getImprintLink();

            expect(result, 'empty string language key must be honoured').to.equal('emptyLang');
        });

        it('Should return undefined when imprint Value is a string and default language is missing', async () => {
            sysConfigLoadImpl = async (...args: any[]) => {
                if (args[3][0] === SysConfigKey.IMPRINT_LINK) {
                    return { objects: [{ Value: 'plain' }] };
                }
                return { objects: [] };
            };

            const result = await APIUtil.getImprintLink();

            expect(result, 'string Value has no en property and returns undefined').to.be.undefined;
        });

        it('Should reject when imprint Value is undefined and default language is missing', async () => {
            sysConfigLoadImpl = async (...args: any[]) => {
                if (args[3][0] === SysConfigKey.IMPRINT_LINK) {
                    return { objects: [{}] };
                }
                return { objects: [] };
            };

            await expect(
                APIUtil.getImprintLink(),
                'accessing en on undefined Value must reject with TypeError'
            ).to.eventually.be.rejectedWith(TypeError);
        });

        it('Should reject when imprint Value is null and default language is present', async () => {
            sysConfigLoadImpl = async (...args: any[]) => {
                if (args[3][0] === SysConfigKey.IMPRINT_LINK) {
                    return { objects: [{ Value: null }] };
                }
                return { objects: [{ Value: 'de' }] };
            };

            await expect(
                APIUtil.getImprintLink(),
                'accessing language key on null Value must reject with TypeError'
            ).to.eventually.be.rejectedWith(TypeError);
        });

    });

    describe('getPageTitle', () => {

        it('Should translate title with default language en when language is omitted', async () => {
            translateImpl = async (...args: any[]) => args[2] === 'en' ? 'translated' : 'wrong';

            const result = await APIUtil.getPageTitle('title');

            expect(result, 'translation service result must be returned').to.equal('translated');
            expect(translateCalls[0], 'default language en must be passed').to.deep.equal(['title', [], 'en']);
        });

        it('Should use provided language', async () => {
            translateImpl = async (...args: any[]) => args[2];

            const result = await APIUtil.getPageTitle('title', 'de');

            expect(result, 'provided language must be forwarded').to.equal('de');
            expect(translateCalls[0][2], 'provided language must be passed to translation service').to.equal('de');
        });

        it('Should return undefined when translation service returns undefined', async () => {
            translateImpl = async () => undefined;

            const result = await APIUtil.getPageTitle('title');

            expect(result, 'undefined translation result must be returned').to.be.undefined;
        });

        it('Should reject when translation service rejects', async () => {
            translateImpl = async () => {
                throw new Error('translate failed');
            };

            await expect(
                APIUtil.getPageTitle('title'),
                'translation errors must propagate'
            ).to.eventually.be.rejectedWith(Error);
        });

        it('Should pass empty title unchanged', async () => {
            translateImpl = async (...args: any[]) => args[0];

            const result = await APIUtil.getPageTitle('');

            expect(result, 'empty title must be forwarded').to.equal('');
            expect(translateCalls[0][0], 'translation service must receive empty title').to.equal('');
        });

        it('Should pass explicit null language unchanged', async () => {
            translateImpl = async (...args: any[]) => args[2];

            const result = await APIUtil.getPageTitle('title', null as any);

            expect(result, 'null language must be forwarded').to.be.null;
            expect(translateCalls[0][2], 'translation service must receive null language').to.be.null;
        });

    });

    describe('getPageLanguage', () => {

        it('Should return user language when user token resolves a language', async () => {
            getUserLanguageImpl = async () => 'de';
            browserLanguageImpl = async () => 'fr';
            getSystemDefaultLanguageImpl = async () => 'it';

            const result = await APIUtil.getPageLanguage({} as any, 'token');

            expect(result, 'user language has highest priority').to.equal('de');
            expect(browserLanguageCalls.length, 'browser language must not be used').to.equal(0);
            expect(getSystemDefaultLanguageCalls, 'system default language must not be used').to.equal(0);
        });

        it('Should ignore empty user language and use browser language', async () => {
            getUserLanguageImpl = async () => '';
            browserLanguageImpl = async () => 'fr';

            const result = await APIUtil.getPageLanguage({} as any, 'token');

            expect(result, 'empty user language must fall back to browser language').to.equal('fr');
        });

        it('Should ignore null user language and use browser language', async () => {
            getUserLanguageImpl = async () => null;
            browserLanguageImpl = async () => 'fr';

            const result = await APIUtil.getPageLanguage({} as any, 'token');

            expect(result, 'null user language must fall back to browser language').to.equal('fr');
        });

        it('Should ignore undefined user language and use browser language', async () => {
            getUserLanguageImpl = async () => undefined;
            browserLanguageImpl = async () => 'fr';

            const result = await APIUtil.getPageLanguage({} as any, 'token');

            expect(result, 'undefined user language must fall back to browser language').to.equal('fr');
        });

        it('Should not request user language without token', async () => {
            browserLanguageImpl = async () => 'fr';

            const result = await APIUtil.getPageLanguage({} as any);

            expect(result, 'browser language must be used when no token is present').to.equal('fr');
            expect(getUserLanguageCalls.length, 'user language lookup must be skipped without token').to.equal(0);
        });

        it('Should not request user language with empty token', async () => {
            browserLanguageImpl = async () => 'fr';

            const result = await APIUtil.getPageLanguage({} as any, '');

            expect(result, 'browser language must be used for empty token').to.equal('fr');
            expect(getUserLanguageCalls.length, 'user language lookup must be skipped for empty token').to.equal(0);
        });

        it('Should return browser language before system default language', async () => {
            browserLanguageImpl = async () => 'fr';
            getSystemDefaultLanguageImpl = async () => 'it';

            const result = await APIUtil.getPageLanguage({} as any);

            expect(result, 'browser language has priority over system default').to.equal('fr');
            expect(getSystemDefaultLanguageCalls, 'system default must not be requested').to.equal(0);
        });

        it('Should return system default language when browser language is unavailable', async () => {
            browserLanguageImpl = async () => null;
            getSystemDefaultLanguageImpl = async () => 'it';

            const result = await APIUtil.getPageLanguage({} as any);

            expect(result, 'system default language must be used when browser language is null').to.equal('it');
        });

        it('Should return en when no other language is available', async () => {
            browserLanguageImpl = async () => null;
            getSystemDefaultLanguageImpl = async () => null;

            const result = await APIUtil.getPageLanguage({} as any);

            expect(result, 'final fallback must be en').to.equal('en');
        });

        it('Should reject when user language lookup rejects', async () => {
            getUserLanguageImpl = async () => {
                throw new Error('user language failed');
            };

            await expect(
                APIUtil.getPageLanguage({} as any, 'token'),
                'user language errors must propagate'
            ).to.eventually.be.rejectedWith(Error);
        });

        it('Should reject when browser language lookup rejects', async () => {
            browserLanguageImpl = async () => {
                throw new Error('browser language failed');
            };

            await expect(
                APIUtil.getPageLanguage({} as any),
                'browser language errors must propagate'
            ).to.eventually.be.rejectedWith(Error);
        });

        it('Should reject when system default language lookup rejects', async () => {
            browserLanguageImpl = async () => null;
            getSystemDefaultLanguageImpl = async () => {
                throw new Error('default language failed');
            };

            await expect(
                APIUtil.getPageLanguage({} as any),
                'system default language errors must propagate'
            ).to.eventually.be.rejectedWith(Error);
        });

        it('Should ignore empty browser language and use system default', async () => {
            browserLanguageImpl = async () => '';
            getSystemDefaultLanguageImpl = async () => 'it';

            const result = await APIUtil.getPageLanguage({} as any);

            expect(result, 'empty browser language is falsy and must fall back').to.equal('it');
        });

        it('Should ignore empty system default language and return en', async () => {
            browserLanguageImpl = async () => null;
            getSystemDefaultLanguageImpl = async () => '';

            const result = await APIUtil.getPageLanguage({} as any);

            expect(result, 'empty system default language is falsy and must fall back to en').to.equal('en');
        });

    });

    describe('getBrowserLanguage', () => {

        beforeEach(() => {
            (APIUtil as any).getBrowserLanguage = realGetBrowserLanguage;
        });

        const reqWithLanguage = (value: any) => ({ headers: { 'accept-language': value } } as any);

        it('Should return null without backend token', async () => {
            backendToken = undefined;

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en'));

            expect(result, 'without backend token no browser language can be resolved').to.be.null;
            expect(sysConfigOptionValueCalls.length, 'no sysconfig lookup must happen without token').to.equal(0);
        });

        it('Should return null when backend token is empty string', async () => {
            backendToken = '';

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en'));

            expect(result, 'empty backend token is falsy and must skip lookup').to.be.null;
            expect(sysConfigOptionValueCalls.length, 'no sysconfig lookup must happen for empty token').to.equal(0);
        });

        it('Should return null when default languages option is undefined', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => undefined;

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en'));

            expect(result, 'undefined default languages must result in null').to.be.null;
            expect(sysConfigOptionValueCalls.length, 'default languages option must be requested').to.equal(1);
            expect(sysConfigOptionValueCalls[0][0], 'backend token must be passed').to.equal('token');
            expect(sysConfigOptionValueCalls[0][1], 'default used languages key must be requested').to.equal(SysConfigKey.DEFAULT_USED_LANGUAGES);
        });

        it('Should return null when default languages option is null', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => null;

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en'));

            expect(result, 'null default languages must result in null').to.be.null;
        });

        it('Should return null when request is undefined', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ en: true });

            const result = await APIUtil.getBrowserLanguage(undefined as any);

            expect(result, 'undefined request must result in null').to.be.null;
        });

        it('Should return null when accept-language header is missing', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ en: true });

            const result = await APIUtil.getBrowserLanguage({ headers: {} } as any);

            expect(result, 'missing accept-language header must result in null').to.be.null;
        });

        it('Should return null when accept-language header is empty string', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ en: true });

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage(''));

            expect(result, 'empty accept-language header must result in null').to.be.null;
        });

        it('Should return matching language for exact header', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ en: true });

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en'));

            expect(result, 'exact configured language must be returned').to.equal('en');
        });

        it('Should match language prefix from accept-language list', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ en: true });

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en-US,en;q=0.9'));

            expect(result, 'language key must match accept-language prefix').to.equal('en');
        });

        it('Should respect browser priority over configured language order', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ de: true, en: true });

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en,de'));

            expect(result, 'first matching browser language must win').to.equal('en');
        });

        it('Should return configured language when it appears later in accept list', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ de: true });

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en,de;q=0.8'));

            expect(result, 'later accept-language entries must be checked').to.equal('de');
        });

        it('Should return null when no configured language matches', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ de: true });

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en'));

            expect(result, 'no matching configured language must result in null').to.be.null;
        });

        it('Should use configured keys as regular expressions', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ 'en.US': true });

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('enXUS'));

            // SUSPECTED BUG: configured language keys are used as unescaped regular expressions.
            expect(result, 'dot in configured key matches any character').to.equal('en.US');
        });

        it('Should match anchored regex key when exact value is sent', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ '^en$': true });

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en'));

            expect(result, 'anchored regex key must match exact header').to.equal('^en$');
        });

        it('Should not match anchored regex key when header has extra characters', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ '^en$': true });

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en-US'));

            expect(result, 'anchored regex key must not match extended header').to.be.null;
        });

        it('Should iterate array indices instead of array values for array default languages', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ['en'];

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('0'));

            // SUSPECTED BUG: arrays are iterated by index keys, not by their language values.
            expect(result, 'array index is used as match pattern').to.equal('0');
        });

        it('Should include inherited enumerable keys in matching', async () => {
            backendToken = 'token';
            const defaultLangs = Object.create({ inherited: true });
            sysConfigOptionValueImpl = async () => defaultLangs;

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('inherited'));

            expect(result, 'for-in iterates inherited enumerable keys').to.equal('inherited');
        });

        it('Should reject when default languages option lookup rejects', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => {
                throw new Error('option failed');
            };

            await expect(
                APIUtil.getBrowserLanguage(reqWithLanguage('en')),
                'sysconfig option errors must propagate'
            ).to.eventually.be.rejectedWith(Error);
        });

        it('Should return null when default languages object is empty', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({});

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('en'));

            expect(result, 'empty configured languages must result in null').to.be.null;
        });

        it('Should ignore quality values after semicolon', async () => {
            backendToken = 'token';
            sysConfigOptionValueImpl = async () => ({ en: true });

            const result = await APIUtil.getBrowserLanguage(reqWithLanguage('de;q=0.9,en;q=0.8'));

            expect(result, 'language part before semicolon must be matched').to.equal('en');
        });

    });

    describe('getRoutes', () => {

        let originalLoad: any;
        let requested: string[];

        const routeRequests = [
            './admin/Admin',
            './config/Config',
            './config/Form',
            './context/Context',
            './file/File',
            './note/Note',
            './notifications/Notifications',
            './object/Object',
            './search/Search',
            './session/Session',
            './session/MFA',
            './session/PasswordReset',
            './ticket/Ticket',
            './user/User',
            './webform/Webform'
        ];

        beforeEach(() => {
            requested = [];
            originalLoad = (Module as any)._load;

            (Module as any)._load = function (request: string, parent: any, isMain: boolean) {
                const normalized = String(request).replace(/\\/g, '/');
                const matched = routeRequests.find((r) => {
                    const suffix = r.replace(/^\.\//, '');
                    return normalized === r
                        || normalized.endsWith('/' + suffix)
                        || normalized.endsWith(suffix)
                        || normalized.endsWith(suffix + '.js')
                        || normalized.endsWith(suffix + '.ts');
                });

                if (matched) {
                    requested.push(matched);
                    return { route: matched };
                }

                return originalLoad.call(this, request, parent, isMain);
            };
        });

        afterEach(() => {
            (Module as any)._load = originalLoad;
        });

        it('Should return an array with all route modules', () => {
            const routes = APIUtil.getRoutes();

            expect(Array.isArray(routes), 'getRoutes must return an array').to.be.true;
            expect(routes.length, 'all configured route modules must be returned').to.equal(15);
        });

        it('Should load route modules in the configured order', () => {
            APIUtil.getRoutes();

            expect(requested, 'route modules must be required in the configured order').to.deep.equal(routeRequests);
        });

        it('Should return the exports provided by the module loader', () => {
            const routes = APIUtil.getRoutes();

            expect(routes[0], 'first route export must be the stubbed admin module').to.deep.equal({ route: './admin/Admin' });
            expect(routes[14], 'last route export must be the stubbed webform module').to.deep.equal({ route: './webform/Webform' });
        });

        it('Should include the admin route first', () => {
            APIUtil.getRoutes();

            expect(requested[0], 'admin route must be loaded first').to.equal('./admin/Admin');
        });

        it('Should include the webform route last', () => {
            APIUtil.getRoutes();

            expect(requested[requested.length - 1], 'webform route must be loaded last').to.equal('./webform/Webform');
        });

    });

});
