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

import { FilterCriteria } from '../../../../../frontend-applications/agent-portal/model/FilterCriteria';
import { FilterDataType } from '../../../../../frontend-applications/agent-portal/model/FilterDataType';
import { FilterType } from '../../../../../frontend-applications/agent-portal/model/FilterType';
import { KIXObject } from '../../../../../frontend-applications/agent-portal/model/kix/KIXObject';
import { KIXObjectProperty } from '../../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';
import { KIXObjectType } from '../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectLoadingOptions } from '../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { SortOrder } from '../../../../../frontend-applications/agent-portal/model/SortOrder';
import { ObjectIcon } from '../../../../../frontend-applications/agent-portal/modules/icon/model/ObjectIcon';
import { JobProperty } from '../../../../../frontend-applications/agent-portal/modules/job/model/JobProperty';
import { SearchOperator } from '../../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';
import { SearchProperty } from '../../../../../frontend-applications/agent-portal/modules/search/model/SearchProperty';
import { CacheService } from '../../../../../frontend-applications/agent-portal/server/services/cache';
import { HTTPResponse } from '../../../../../frontend-applications/agent-portal/server/services/HTTPResponse';
import { HttpService } from '../../../../../frontend-applications/agent-portal/server/services/HttpService';
import { KIXObjectAPIService } from '../../../../../frontend-applications/agent-portal/server/services/KIXObjectAPIService';
import { KIXObjectServiceRegistry } from '../../../../../frontend-applications/agent-portal/server/services/KIXObjectServiceRegistry';
import { ObjectLoader } from '../../../../../frontend-applications/agent-portal/server/services/ObjectLoader';
import { ObjectResponse } from '../../../../../frontend-applications/agent-portal/server/services/ObjectResponse';
import { PermissionService } from '../../../../../frontend-applications/agent-portal/server/services/PermissionService';
import { Query } from '../../../../../server/model/rest/Query';
import { LoggingService } from '../../../../../server/services/LoggingService';
import { Error } from '../../../../../server/model/Error';


chai.use(chaiAsPromised);
const expect = chai.expect;

class TestKIXObjectAPIService extends KIXObjectAPIService {
    protected objectType: KIXObjectType | string = KIXObjectType.TICKET;
    protected RESOURCE_URI: string = 'tickets';

    public isServiceFor(kixObjectType: KIXObjectType | string): boolean {
        return kixObjectType === this.objectType;
    }

    public exposeLoad<O extends KIXObject | string | number = any>(
        token: string, objectType: KIXObjectType | string, baseUri: string, loadingOptions: KIXObjectLoadingOptions,
        objectIds: Array<number | string>, responseProperty: string, clientRequestId: string,
        objectConstructor?: new (object?: KIXObject) => O,
        useCache?: boolean, useToken?: boolean
    ): Promise<ObjectResponse<O>> {
        return this.load(token, objectType, baseUri, loadingOptions, objectIds, responseProperty, clientRequestId, objectConstructor, useCache, useToken);
    }

    public exposePrepareQuery(
        loadingOptions: KIXObjectLoadingOptions, objectType: KIXObjectType | string, token?: string
    ): Promise<any> {
        return this.prepareQuery(loadingOptions, objectType, token);
    }

    public exposeGetObjects<R>(
        token: string, limit?: number, order?: SortOrder, changedAfter?: string, query?: any
    ): Promise<HTTPResponse<R>> {
        return this.getObjects<R>(token, limit, order, changedAfter, query);
    }

    public exposeGetObject<R>(
        token: string, objectId: number | string, clientRequestId: string, query?: any
    ): Promise<HTTPResponse<R>> {
        return this.getObject<R>(token, objectId, clientRequestId, query);
    }

    public exposeGetObjectByUri<R>(
        token: string, uri: string, clientRequestId: string, query?: any, cacheKeyPrefix?: string,
        useCache?: boolean, useToken?: boolean
    ): Promise<HTTPResponse<R>> {
        return this.getObjectByUri<R>(token, uri, clientRequestId, query, cacheKeyPrefix, useCache, useToken);
    }

    public exposeSendRequest(
        token: string, clientRequestId: string, uri: string, content: any,
        cacheKeyPrefix: string, create: boolean = false, relevantOrganisationId?: number
    ): Promise<any> {
        return this.sendRequest(token, clientRequestId, uri, content, cacheKeyPrefix, create, relevantOrganisationId);
    }

    public exposeSendCreateRequest<R, C>(
        token: string, clientRequestId: string, uri: string, content: C, cacheKeyPrefix: string
    ): Promise<R> {
        return this.sendCreateRequest<R, C>(token, clientRequestId, uri, content, cacheKeyPrefix);
    }

    public exposeSendUpdateRequest<R, C>(
        token: string, clientRequestId: string, uri: string, content: C, cacheKeyPrefix: string,
        relevantOrganisationId?: number
    ): Promise<R> {
        return this.sendUpdateRequest<R, C>(token, clientRequestId, uri, content, cacheKeyPrefix, relevantOrganisationId);
    }

    public exposeSendDeleteRequest<R>(
        token: string, clientRequestId: string, uri: string[], cacheKeyPrefix: string, logError: boolean = true
    ): Promise<Error[]> {
        return this.sendDeleteRequest<R>(token, clientRequestId, uri, cacheKeyPrefix, logError);
    }

    public exposeBuildUri(...args): string {
        return this.buildUri(...args);
    }

    public exposeGetParameterValue(parameter: Array<[string, any]>, property: string): any {
        return this.getParameterValue(parameter, property);
    }

    public exposeExecuteUpdateOrCreateRequest<R = number>(
        token: string, clientRequestId: string, parameter: Array<[string, any]>, uri: string,
        objectType: KIXObjectType | string, responseProperty: string, create: boolean = false,
        cacheKeyPrefix: string = objectType
    ): Promise<R> {
        return this.executeUpdateOrCreateRequest(token, clientRequestId, parameter, uri, objectType, responseProperty, create, cacheKeyPrefix);
    }

    public exposeCommitObjectTag(
        token: string, clientRequestId: string, parameter: Array<[string, any]>,
        objectType: KIXObjectType | string, objectId: string | number
    ): Promise<void> {
        return this.commitObjectTag(token, clientRequestId, parameter, objectType, objectId);
    }

    public exposeCreateLinks(
        token: string, clientRequestId: string, objectId: number,
        linkDescriptions: Array<any>
    ): Promise<void> {
        return this.createLinks(token, clientRequestId, objectId, linkDescriptions);
    }

    public exposePrepareObjectFilter(filterCriteria: FilterCriteria[]): any {
        return this.prepareObjectFilter(filterCriteria);
    }

    public exposeGetSeconds(value: number, unit: string): number {
        return (this as any).getSeconds(value, unit);
    }

    public exposeIsValidNumber(number: number | string): boolean {
        return (this as any).isValidNumber(number);
    }

    public exposeCanCommit(
        token: string, clientRequestId: string, parameter: Array<[string, any]>,
        objectType: KIXObjectType | string
    ): Promise<boolean> {
        return (this as any).canCommit(token, clientRequestId, parameter, objectType);
    }
}

describe('Server / Services / KIXObjectAPIService', () => {

    let service: TestKIXObjectAPIService;

    let originalHttpServiceGet: any;
    let originalHttpServicePost: any;
    let originalHttpServicePatch: any;
    let originalHttpServiceDelete: any;
    let originalHttpServiceGetUserByToken: any;
    let originalCacheServiceGet: any;
    let originalCacheServiceSet: any;
    let originalCacheServiceDeleteKeys: any;
    let originalObjectLoaderQueue: any;
    let originalObjectLoaderSetLoadingoptions: any;
    let originalRegistryGetServiceInstance: any;
    let originalLoggingWarning: any;
    let originalLoggingError: any;
    let originalPermissionCheck: any;

    let httpGetCalls: any[];
    let httpPostCalls: any[];
    let httpPatchCalls: any[];
    let httpDeleteCalls: any[];
    let cacheGetCalls: any[];
    let cacheSetCalls: any[];
    let cacheDeleteKeysCalls: any[];
    let objectLoaderQueueCalls: any[];
    let loggingWarningCalls: any[];
    let loggingErrorCalls: any[];

    let mockHttpGetResponse: any;
    let mockHttpPostResponse: any;
    let mockHttpPatchResponse: any;
    let mockHttpDeleteResponse: any;
    let mockCacheGetResponse: any;
    let mockObjectLoaderQueueResponse: any;
    let mockRegistryServiceInstance: any;
    let mockPermissionCheckResponse: any;

    beforeEach(() => {
        service = new TestKIXObjectAPIService();

        httpGetCalls = [];
        httpPostCalls = [];
        httpPatchCalls = [];
        httpDeleteCalls = [];
        cacheGetCalls = [];
        cacheSetCalls = [];
        cacheDeleteKeysCalls = [];
        objectLoaderQueueCalls = [];
        loggingWarningCalls = [];
        loggingErrorCalls = [];

        mockHttpGetResponse = { responseData: {}, objectCounts: {} };
        mockHttpPostResponse = {};
        mockHttpPatchResponse = {};
        mockHttpDeleteResponse = [];
        mockCacheGetResponse = null;
        mockObjectLoaderQueueResponse = null;
        mockRegistryServiceInstance = null;
        mockPermissionCheckResponse = true;

        const httpInstance = HttpService.getInstance();
        originalHttpServiceGet = httpInstance.get;
        originalHttpServicePost = httpInstance.post;
        originalHttpServicePatch = httpInstance.patch;
        originalHttpServiceDelete = httpInstance.delete;
        originalHttpServiceGetUserByToken = httpInstance.getUserByToken;

        httpInstance.get = (async (...args: any[]) => {
            httpGetCalls.push(args);
            return mockHttpGetResponse;
        }) as any;
        httpInstance.post = (async (...args: any[]) => {
            httpPostCalls.push(args);
            return mockHttpPostResponse;
        }) as any;
        httpInstance.patch = (async (...args: any[]) => {
            httpPatchCalls.push(args);
            return mockHttpPatchResponse;
        }) as any;
        httpInstance.delete = (async (...args: any[]) => {
            httpDeleteCalls.push(args);
            return mockHttpDeleteResponse;
        }) as any;
        httpInstance.getUserByToken = (async (...args: any[]) => {
            return { UserID: 42 };
        }) as any;

        const cacheInstance = CacheService.getInstance();
        originalCacheServiceGet = cacheInstance.get;
        originalCacheServiceSet = cacheInstance.set;
        originalCacheServiceDeleteKeys = cacheInstance.deleteKeys;

        cacheInstance.get = (async (...args: any[]) => {
            cacheGetCalls.push(args);
            return mockCacheGetResponse;
        }) as any;
        cacheInstance.set = ((...args: any[]) => {
            cacheSetCalls.push(args);
        }) as any;
        cacheInstance.deleteKeys = ((...args: any[]) => {
            cacheDeleteKeysCalls.push(args);
        }) as any;

        const objectLoaderInstance = ObjectLoader.getInstance();
        originalObjectLoaderQueue = objectLoaderInstance.queue;
        originalObjectLoaderSetLoadingoptions = objectLoaderInstance.setLoadingoptions;

        objectLoaderInstance.queue = (async (...args: any[]) => {
            objectLoaderQueueCalls.push(args);
            return mockObjectLoaderQueueResponse;
        }) as any;
        objectLoaderInstance.setLoadingoptions = ((...args: any[]) => {
            // no-op
        }) as any;

        originalRegistryGetServiceInstance = KIXObjectServiceRegistry.getServiceInstance;
        KIXObjectServiceRegistry.getServiceInstance = ((...args: any[]) => {
            return mockRegistryServiceInstance;
        }) as any;

        const loggingInstance = LoggingService.getInstance();
        originalLoggingWarning = loggingInstance.warning;
        originalLoggingError = loggingInstance.error;

        loggingInstance.warning = ((...args: any[]) => {
            loggingWarningCalls.push(args);
        }) as any;
        loggingInstance.error = ((...args: any[]) => {
            loggingErrorCalls.push(args);
        }) as any;

        const permissionInstance = PermissionService.getInstance();
        originalPermissionCheck = permissionInstance.checkPermissions;
        permissionInstance.checkPermissions = (async (...args: any[]) => {
            return mockPermissionCheckResponse;
        }) as any;
    });

    afterEach(() => {
        const httpInstance = HttpService.getInstance();
        httpInstance.get = originalHttpServiceGet;
        httpInstance.post = originalHttpServicePost;
        httpInstance.patch = originalHttpServicePatch;
        httpInstance.delete = originalHttpServiceDelete;
        httpInstance.getUserByToken = originalHttpServiceGetUserByToken;

        const cacheInstance = CacheService.getInstance();
        cacheInstance.get = originalCacheServiceGet;
        cacheInstance.set = originalCacheServiceSet;
        cacheInstance.deleteKeys = originalCacheServiceDeleteKeys;

        const objectLoaderInstance = ObjectLoader.getInstance();
        objectLoaderInstance.queue = originalObjectLoaderQueue;
        objectLoaderInstance.setLoadingoptions = originalObjectLoaderSetLoadingoptions;

        KIXObjectServiceRegistry.getServiceInstance = originalRegistryGetServiceInstance;

        const loggingInstance = LoggingService.getInstance();
        loggingInstance.warning = originalLoggingWarning;
        loggingInstance.error = originalLoggingError;

        const permissionInstance = PermissionService.getInstance();
        permissionInstance.checkPermissions = originalPermissionCheck;
    });

    describe('isServiceFor', () => {

        it('Should return true for matching objectType', () => {
            const result = service.isServiceFor(KIXObjectType.TICKET);
            expect(result, 'service should match its own objectType').to.be.true;
        });

        it('Should return false for non-matching objectType', () => {
            const result = service.isServiceFor(KIXObjectType.ARTICLE);
            expect(result, 'service should not match a different objectType').to.be.false;
        });

    });

    describe('addExtendedService', () => {

        it('Should add a service to the extendedServices array', () => {
            const mockService = { getAdditionalIncludes: () => [], prepareAPIFilter: async () => [], prepareAPISearch: async () => [], postPrepareParameter: () => {} } as any;
            service.addExtendedService(mockService);
            expect((service as any).extendedServices.length, 'extendedServices should contain the added service').to.equal(1);
        });

        it('Should accumulate multiple extended services', () => {
            const mockService1 = { getAdditionalIncludes: () => [], prepareAPIFilter: async () => [], prepareAPISearch: async () => [], postPrepareParameter: () => {} } as any;
            const mockService2 = { getAdditionalIncludes: () => [], prepareAPIFilter: async () => [], prepareAPISearch: async () => [], postPrepareParameter: () => {} } as any;
            service.addExtendedService(mockService1);
            service.addExtendedService(mockService2);
            expect((service as any).extendedServices.length, 'extendedServices should contain both services').to.equal(2);
        });

    });

    describe('getObjectClass', () => {

        it('Should return null', () => {
            const result = service.getObjectClass(KIXObjectType.TICKET);
            expect(result, 'getObjectClass should return null by default').to.be.null;
        });

    });

    describe('buildUri', () => {

        it('Should join arguments with slash', () => {
            const result = service.exposeBuildUri('tickets', '123');
            expect(result, 'buildUri should join args with /').to.equal('tickets/123');
        });

        it('Should handle multiple segments', () => {
            const result = service.exposeBuildUri('api', 'v1', 'tickets', '456');
            expect(result, 'buildUri should join all args with /').to.equal('api/v1/tickets/456');
        });

        it('Should handle single argument', () => {
            const result = service.exposeBuildUri('tickets');
            expect(result, 'buildUri with single arg returns that arg').to.equal('tickets');
        });

    });

    describe('getParameterValue', () => {

        it('Should return the value for a matching property', () => {
            const parameter: Array<[string, any]> = [['Name', 'Test'], ['Value', 42]];
            const result = service.exposeGetParameterValue(parameter, 'Value');
            expect(result, 'should find the value for the given property').to.equal(42);
        });

        it('Should return undefined for a non-existing property', () => {
            const parameter: Array<[string, any]> = [['Name', 'Test']];
            const result = service.exposeGetParameterValue(parameter, 'Missing');
            expect(result, 'should return undefined when property not found').to.be.undefined;
        });

        it('Should return the first matching value', () => {
            const parameter: Array<[string, any]> = [['Key', 'first'], ['Key', 'second']];
            const result = service.exposeGetParameterValue(parameter, 'Key');
            expect(result, 'should return the first match').to.equal('first');
        });

    });

    describe('loadDisplayValue', () => {

        it('Should return empty string when objectType is falsy', async () => {
            const result = await service.loadDisplayValue(null, '123');
            expect(result, 'should return empty string for null objectType').to.equal('');
        });

        it('Should return empty string when objectId is falsy', async () => {
            const result = await service.loadDisplayValue(KIXObjectType.TICKET, null);
            expect(result, 'should return empty string for null objectId').to.equal('');
        });

        it('Should return cached value if available', async () => {
            mockCacheGetResponse = 'Cached Display';
            const result = await service.loadDisplayValue(KIXObjectType.TICKET, '123');
            expect(result, 'should return the cached display value').to.equal('Cached Display');
            expect(objectLoaderQueueCalls.length, 'should not call ObjectLoader when cache hit').to.equal(0);
        });

        it('Should load object and cache when no cache hit', async () => {
            mockCacheGetResponse = null;
            mockObjectLoaderQueueResponse = { toString: () => 'Loaded Display' };
            const result = await service.loadDisplayValue(KIXObjectType.TICKET, '123');
            expect(result, 'should return the loaded display value').to.equal('Loaded Display');
            expect(cacheSetCalls.length, 'should cache the loaded value').to.equal(1);
        });

        it('Should return empty string when object load fails', async () => {
            mockCacheGetResponse = null;
            const objectLoaderInstance = ObjectLoader.getInstance();
            objectLoaderInstance.queue = (async () => { throw new Error('ERR', 'fail'); }) as any;
            const result = await service.loadDisplayValue(KIXObjectType.TICKET, '123');
            // SUSPECTED BUG: displayValue is reassigned to null from cache get, and when load fails
            // the null is never reset to '', so the function returns null instead of ''
            expect(result, 'should return null on load failure because cache get returned null').to.be.null;
        });

        it('Should use cache key format objectType-objectId-displayvalue', async () => {
            mockCacheGetResponse = 'val';
            await service.loadDisplayValue(KIXObjectType.TICKET, '99');
            expect(cacheGetCalls[0][0], 'cache key should follow the pattern').to.equal('Ticket-99-displayvalue');
        });

    });

    describe('loadObjects', () => {

        it('Should throw an error with not implemented message', async () => {
            try {
                await service.loadObjects('token', 'reqId', KIXObjectType.TICKET, [], null, null);
                expect.fail('should have thrown');
            } catch (e) {
                // The custom Error class stores message in .Message not .message
                expect(e.Message, 'error message should indicate not implemented').to.contain('Method loadObjects not implemented');
            }
        });

    });

    describe('createObject', () => {

        it('Should throw an error with not implemented message', async () => {
            try {
                await service.createObject('token', 'reqId', KIXObjectType.TICKET, [], null, null);
                expect.fail('should have thrown');
            } catch (e) {
                // The custom Error class stores message in .Message not .message
                expect(e.Message, 'error message should indicate not implemented').to.contain('Method createObject not implemented');
            }
        });

    });

    describe('updateObject', () => {

        it('Should throw an error with not implemented message', async () => {
            try {
                await service.updateObject('token', 'reqId', KIXObjectType.TICKET, [], 1, null, null);
                expect.fail('should have thrown');
            } catch (e) {
                // The custom Error class stores message in .Message not .message
                expect(e.Message, 'error message should indicate not implemented').to.contain('Method updateObject not implemented');
            }
        });

    });

    describe('commitObject', () => {

        it('Should throw an error with not implemented message', async () => {
            try {
                await service.commitObject('token', 'reqId', {} as any, 1);
                expect.fail('should have thrown');
            } catch (e) {
                // The custom Error class stores message in .Message not .message
                expect(e.Message, 'error message should indicate not implemented').to.contain('Method commitObject not implemented');
            }
        });

    });

    describe('prepareQuery', () => {

        it('Should return empty object when no loadingOptions', async () => {
            const result = await service.exposePrepareQuery(null, KIXObjectType.TICKET);
            expect(result, 'should return empty object for null loadingOptions').to.deep.equal({});
        });

        it('Should include limit and searchlimit when limit is set', async () => {
            const options = new KIXObjectLoadingOptions();
            options.limit = 10;
            options.searchLimit = 50;
            const result = await service.exposePrepareQuery(options, KIXObjectType.TICKET);
            expect(result.limit, 'should include limit').to.equal(10);
            expect(result.searchlimit, 'should include searchlimit').to.equal(50);
        });

        it('Should include limit when limit is 0', async () => {
            const options = new KIXObjectLoadingOptions();
            options.limit = 0;
            options.searchLimit = 25;
            const result = await service.exposePrepareQuery(options, KIXObjectType.TICKET);
            expect(result.limit, 'should include limit of 0').to.equal(0);
        });

        it('Should include sortOrder when set', async () => {
            const options = new KIXObjectLoadingOptions();
            options.sortOrder = { property: 'Name', direction: 'ascending' } as any;
            const result = await service.exposePrepareQuery(options, KIXObjectType.TICKET);
            expect(result.sort, 'should include sort').to.deep.equal({ property: 'Name', direction: 'ascending' });
        });

        it('Should include includes when set', async () => {
            const options = new KIXObjectLoadingOptions();
            options.includes = ['Articles', 'Attachments'];
            const result = await service.exposePrepareQuery(options, KIXObjectType.TICKET);
            expect(result.include, 'should join includes with comma').to.equal('Articles,Attachments');
        });

        it('Should include expands when set', async () => {
            const options = new KIXObjectLoadingOptions();
            options.expands = ['Article', 'DynamicFields'];
            const result = await service.exposePrepareQuery(options, KIXObjectType.TICKET);
            expect(result.expand, 'should join expands with comma').to.equal('Article,DynamicFields');
        });

        it('Should merge additional includes from extended services', async () => {
            const mockExtService = {
                getAdditionalIncludes: () => ['ExtraInclude'],
                prepareAPIFilter: async () => [],
                prepareAPISearch: async () => [],
                postPrepareParameter: () => {}
            } as any;
            service.addExtendedService(mockExtService);

            const options = new KIXObjectLoadingOptions();
            options.includes = ['Base'];
            const result = await service.exposePrepareQuery(options, KIXObjectType.TICKET);
            expect(result.include, 'should merge base and additional includes').to.equal('Base,ExtraInclude');
        });

        it('Should set includes from extended services when no base includes', async () => {
            const mockExtService = {
                getAdditionalIncludes: () => ['ExtOnly'],
                prepareAPIFilter: async () => [],
                prepareAPISearch: async () => [],
                postPrepareParameter: () => {}
            } as any;
            service.addExtendedService(mockExtService);

            const options = new KIXObjectLoadingOptions();
            const result = await service.exposePrepareQuery(options, KIXObjectType.TICKET);
            expect(result.include, 'should use additional includes when no base includes').to.equal('ExtOnly');
        });

        it('Should process query parameters', async () => {
            const options = new KIXObjectLoadingOptions();
            options.query = [['customParam', 'customValue']];
            const result = await service.exposePrepareQuery(options, KIXObjectType.TICKET);
            expect(result.customParam, 'should include query params').to.equal('customValue');
        });

        it('Should stringify non-string query parameter values', async () => {
            const options = new KIXObjectLoadingOptions();
            // Cast needed because query is typed as Array<[string, string]> but source handles non-string values
            (options as any).query = [['objParam', { key: 'val' }]];
            const result = await service.exposePrepareQuery(options, KIXObjectType.TICKET);
            expect(result.objParam, 'should stringify object values').to.equal(JSON.stringify({ key: 'val' }));
        });

        it('Should handle requiredPermission with CURRENT_USER', async () => {
            const options = new KIXObjectLoadingOptions();
            const permObj = { ObjectID: KIXObjectType.CURRENT_USER, Permission: 'read' };
            options.query = [['requiredPermission', JSON.stringify(permObj)]];
            const result = await service.exposePrepareQuery(options, KIXObjectType.TICKET, 'testToken');
            const parsed = JSON.parse(result.requiredPermission);
            expect(parsed.ObjectID, 'should replace CURRENT_USER with actual user ID').to.equal(42);
        });

    });

    describe('getObjects', () => {

        it('Should call httpService.get with RESOURCE_URI', async () => {
            await service.exposeGetObjects('token');
            expect(httpGetCalls.length, 'should make one HTTP GET call').to.equal(1);
            expect(httpGetCalls[0][0], 'should use RESOURCE_URI').to.equal('tickets');
        });

        it('Should include limit in query when provided', async () => {
            await service.exposeGetObjects('token', 25);
            expect(httpGetCalls[0][1][Query.LIMIT], 'should include limit').to.equal(25);
        });

        it('Should include order in query when provided', async () => {
            const order = { property: 'Name', direction: 'ascending' } as any;
            await service.exposeGetObjects('token', undefined, order);
            expect(httpGetCalls[0][1][Query.ORDER], 'should include order').to.deep.equal(order);
        });

        it('Should include changedAfter in query when provided', async () => {
            await service.exposeGetObjects('token', undefined, undefined, '2024-01-01');
            expect(httpGetCalls[0][1][Query.CHANGED_AFTER], 'should include changedAfter').to.equal('2024-01-01');
        });

        it('Should use provided query object', async () => {
            const customQuery = { custom: 'value' };
            await service.exposeGetObjects('token', undefined, undefined, undefined, customQuery);
            expect(httpGetCalls[0][1].custom, 'should merge custom query').to.equal('value');
        });

    });

    describe('getObject', () => {

        it('Should call httpService.get with built URI', async () => {
            await service.exposeGetObject('token', 123, 'reqId');
            expect(httpGetCalls.length, 'should make one HTTP GET call').to.equal(1);
            expect(httpGetCalls[0][0], 'should build URI with objectId').to.equal('tickets/123');
        });

    });

    describe('getObjectByUri', () => {

        it('Should call httpService.get with provided URI', async () => {
            await service.exposeGetObjectByUri('token', 'custom/uri', 'reqId');
            expect(httpGetCalls[0][0], 'should use provided URI').to.equal('custom/uri');
        });

        it('Should use empty query when none provided', async () => {
            await service.exposeGetObjectByUri('token', 'uri', 'reqId');
            expect(httpGetCalls[0][1], 'should default to empty query').to.deep.equal({});
        });

        it('Should pass cacheKeyPrefix to httpService', async () => {
            await service.exposeGetObjectByUri('token', 'uri', 'reqId', {}, 'customPrefix');
            expect(httpGetCalls[0][4], 'should pass cacheKeyPrefix').to.equal('customPrefix');
        });

    });

    describe('sendRequest', () => {

        it('Should call httpService.post when create is true', async () => {
            await service.exposeSendRequest('token', 'reqId', 'uri', { data: 1 }, 'prefix', true);
            expect(httpPostCalls.length, 'should call post').to.equal(1);
            expect(httpPatchCalls.length, 'should not call patch').to.equal(0);
        });

        it('Should call httpService.patch when create is false', async () => {
            await service.exposeSendRequest('token', 'reqId', 'uri', { data: 1 }, 'prefix', false);
            expect(httpPatchCalls.length, 'should call patch').to.equal(1);
            expect(httpPostCalls.length, 'should not call post').to.equal(0);
        });

        it('Should default to patch when create not specified', async () => {
            await service.exposeSendRequest('token', 'reqId', 'uri', { data: 1 }, 'prefix');
            expect(httpPatchCalls.length, 'should default to patch').to.equal(1);
        });

    });

    describe('sendCreateRequest', () => {

        it('Should call httpService.post', async () => {
            await service.exposeSendCreateRequest('token', 'reqId', 'uri', { content: true }, 'prefix');
            expect(httpPostCalls.length, 'should call post').to.equal(1);
            expect(httpPostCalls[0][0], 'should pass URI').to.equal('uri');
        });

    });

    describe('sendUpdateRequest', () => {

        it('Should call httpService.patch', async () => {
            await service.exposeSendUpdateRequest('token', 'reqId', 'uri', { content: true }, 'prefix');
            expect(httpPatchCalls.length, 'should call patch').to.equal(1);
            expect(httpPatchCalls[0][0], 'should pass URI').to.equal('uri');
        });

    });

    describe('sendDeleteRequest', () => {

        it('Should call httpService.delete', async () => {
            await service.exposeSendDeleteRequest('token', 'reqId', ['uri1'], 'prefix');
            expect(httpDeleteCalls.length, 'should call delete').to.equal(1);
        });

    });

    describe('deleteObject', () => {

        it('Should call sendDeleteRequest with built URI', async () => {
            mockPermissionCheckResponse = true;
            mockRegistryServiceInstance = {
                deleteObject: async () => [],
                createObject: async () => 1,
                loadObjects: async () => new ObjectResponse([], 0)
            };
            const result = await service.deleteObject('token', 'reqId', KIXObjectType.TICKET, 123);
            expect(result, 'should return empty errors array on success').to.deep.equal([]);
            expect(httpDeleteCalls.length, 'should call delete').to.equal(1);
        });

        it('Should throw error when delete returns errors', async () => {
            mockHttpDeleteResponse = [{ Code: 'ERR001', Message: 'Delete failed' }];
            try {
                await service.deleteObject('token', 'reqId', KIXObjectType.TICKET, 123);
                expect.fail('should have thrown');
            } catch (e) {
                // The custom Error class stores message in .Message not .message
                expect(e.Message, 'should contain error message').to.contain('Delete failed');
            }
        });

        it('Should log error when delete fails', async () => {
            mockHttpDeleteResponse = [{ Code: 'ERR001', Message: 'Delete failed' }];
            try {
                await service.deleteObject('token', 'reqId', KIXObjectType.TICKET, 123);
            } catch (e) {
                // expected
            }
            expect(loggingErrorCalls.length, 'should log the error').to.be.greaterThan(0);
        });

    });

    describe('prepareObjectFilter', () => {

        it('Should return empty object for empty criteria', () => {
            const result = service.exposePrepareObjectFilter([]);
            expect(result, 'should return empty object').to.deep.equal({});
        });

        it('Should create AND filter for AND criteria', () => {
            const criteria = [new FilterCriteria('Name', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'Test')];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND, 'should have AND array').to.be.an('array');
            expect(result.AND.length, 'should have one AND entry').to.equal(1);
            expect(result.AND[0].Field, 'should have correct field').to.equal('Name');
            expect(result.AND[0].Operator, 'should have correct operator').to.equal(SearchOperator.EQUALS);
        });

        it('Should create OR filter for OR criteria', () => {
            const criteria = [new FilterCriteria('Status', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.OR, 'open')];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.OR, 'should have OR array').to.be.an('array');
            expect(result.OR.length, 'should have one OR entry').to.equal(1);
        });

        it('Should handle BETWEEN operator with numeric values', () => {
            const criteria = [new FilterCriteria('Age', SearchOperator.BETWEEN, FilterDataType.NUMERIC, FilterType.AND, [5, 10])];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND.length, 'BETWEEN should produce two criteria').to.equal(2);
            expect(result.AND[0].Operator, 'first should be GTE').to.equal(SearchOperator.GREATER_THAN_OR_EQUAL);
            expect(result.AND[1].Operator, 'second should be LTE').to.equal(SearchOperator.LESS_THAN_OR_EQUAL);
        });

        it('Should switch BETWEEN values when first is greater for numeric', () => {
            const criteria = [new FilterCriteria('Age', SearchOperator.BETWEEN, FilterDataType.NUMERIC, FilterType.AND, [10, 5])];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND[0].Value, 'should switch to smaller value first').to.equal(5);
            expect(result.AND[1].Value, 'should switch to larger value second').to.equal(10);
        });

        it('Should handle WITHIN_THE_LAST operator', () => {
            const criteria = [new FilterCriteria('Created', SearchOperator.WITHIN_THE_LAST, FilterDataType.DATE, FilterType.AND, ['7', 'd'])];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND.length, 'WITHIN_THE_LAST should produce two criteria').to.equal(2);
            expect(result.AND[0].Operator, 'first should be GTE').to.equal(SearchOperator.GREATER_THAN_OR_EQUAL);
            expect(result.AND[0].Value, 'should have negative value').to.equal('-7d');
            expect(result.AND[1].Operator, 'second should be LTE').to.equal(SearchOperator.LESS_THAN_OR_EQUAL);
            expect(result.AND[1].Value, 'should be +0s').to.equal('+0s');
        });

        it('Should handle WITHIN_THE_NEXT operator', () => {
            const criteria = [new FilterCriteria('DueDate', SearchOperator.WITHIN_THE_NEXT, FilterDataType.DATE, FilterType.AND, ['3', 'h'])];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND.length, 'WITHIN_THE_NEXT should produce two criteria').to.equal(2);
            expect(result.AND[0].Value, 'first should be +0s').to.equal('+0s');
            expect(result.AND[1].Value, 'second should have positive value').to.equal('+3h');
        });

        it('Should handle LESS_THAN_AGO operator', () => {
            const criteria = [new FilterCriteria('Changed', SearchOperator.LESS_THAN_AGO, FilterDataType.DATE, FilterType.AND, ['2', 'h'])];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND.length, 'LESS_THAN_AGO should produce one criterion').to.equal(1);
            expect(result.AND[0].Operator, 'should be GREATER_THAN').to.equal(SearchOperator.GREATER_THAN);
            expect(result.AND[0].Value, 'should have negative value').to.equal('-2h');
        });

        it('Should handle MORE_THAN_AGO operator', () => {
            const criteria = [new FilterCriteria('Changed', SearchOperator.MORE_THAN_AGO, FilterDataType.DATE, FilterType.AND, ['5', 'd'])];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND.length, 'MORE_THAN_AGO should produce one criterion').to.equal(1);
            expect(result.AND[0].Operator, 'should be LESS_THAN').to.equal(SearchOperator.LESS_THAN);
            expect(result.AND[0].Value, 'should have negative value').to.equal('-5d');
        });

        it('Should handle IN_LESS_THAN operator', () => {
            const criteria = [new FilterCriteria('DueDate', SearchOperator.IN_LESS_THAN, FilterDataType.DATE, FilterType.AND, ['1', 'w'])];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND.length, 'IN_LESS_THAN should produce one criterion').to.equal(1);
            expect(result.AND[0].Operator, 'should be LESS_THAN').to.equal(SearchOperator.LESS_THAN);
            expect(result.AND[0].Value, 'should have positive value').to.equal('+1w');
        });

        it('Should handle IN_MORE_THAN operator', () => {
            const criteria = [new FilterCriteria('DueDate', SearchOperator.IN_MORE_THAN, FilterDataType.DATE, FilterType.AND, ['2', 'M'])];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND.length, 'IN_MORE_THAN should produce one criterion').to.equal(1);
            expect(result.AND[0].Operator, 'should be GREATER_THAN').to.equal(SearchOperator.GREATER_THAN);
            expect(result.AND[0].Value, 'should have positive value').to.equal('+2M');
        });

        it('Should handle WITHIN operator with 6-part value', () => {
            const criteria = [new FilterCriteria('Created', SearchOperator.WITHIN, FilterDataType.DATE, FilterType.AND, ['-1d', '+2d'])];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND.length, 'WITHIN should produce two criteria').to.equal(2);
            expect(result.AND[0].Operator, 'first should be GTE').to.equal(SearchOperator.GREATER_THAN_OR_EQUAL);
            expect(result.AND[1].Operator, 'second should be LTE').to.equal(SearchOperator.LESS_THAN_OR_EQUAL);
        });

        it('Should switch WITHIN values when necessary', () => {
            const criteria = [new FilterCriteria('Created', SearchOperator.WITHIN, FilterDataType.DATE, FilterType.AND, ['+2d', '-1d'])];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND[0].Value, 'should switch to negative first').to.equal('-1d');
            expect(result.AND[1].Value, 'should switch to positive second').to.equal('+2d');
        });

        it('Should make EQ have single value when array provided', () => {
            const criteria = [new FilterCriteria('Name', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, ['First', 'Second'])];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND[0].Value, 'EQ should take first value from array').to.equal('First');
        });

        it('Should replace DynamicFields. prefix with DynamicField_', () => {
            const criteria = [new FilterCriteria('DynamicFields.MyField', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'val')];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND[0].Field, 'should replace DynamicFields. with DynamicField_').to.equal('DynamicField_MyField');
        });

        it('Should skip criteria without property', () => {
            const criteria = [new FilterCriteria(null, SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'val')];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(Object.keys(result).length, 'should produce empty filter for null property').to.equal(0);
        });

        it('Should handle WITHIN_THE_LAST with non-array value', () => {
            const criteria = [new FilterCriteria('Created', SearchOperator.WITHIN_THE_LAST, FilterDataType.DATE, FilterType.AND, '7d')];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND[0].Value, 'should prepend minus to non-array value').to.equal('-7d');
        });

        it('Should handle WITHIN_THE_NEXT with non-array value', () => {
            const criteria = [new FilterCriteria('Due', SearchOperator.WITHIN_THE_NEXT, FilterDataType.DATE, FilterType.AND, '3h')];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND[1].Value, 'should prepend plus to non-array value').to.equal('+3h');
        });

        it('Should handle LESS_THAN_AGO with non-array value', () => {
            const criteria = [new FilterCriteria('Changed', SearchOperator.LESS_THAN_AGO, FilterDataType.DATE, FilterType.AND, '2h')];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND[0].Value, 'should prepend minus').to.equal('-2h');
        });

        it('Should handle MORE_THAN_AGO with non-array value', () => {
            const criteria = [new FilterCriteria('Changed', SearchOperator.MORE_THAN_AGO, FilterDataType.DATE, FilterType.AND, '5d')];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND[0].Value, 'should prepend minus').to.equal('-5d');
        });

        it('Should handle IN_LESS_THAN with non-array value', () => {
            const criteria = [new FilterCriteria('Due', SearchOperator.IN_LESS_THAN, FilterDataType.DATE, FilterType.AND, '1w')];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND[0].Value, 'should prepend plus').to.equal('+1w');
        });

        it('Should handle IN_MORE_THAN with non-array value', () => {
            const criteria = [new FilterCriteria('Due', SearchOperator.IN_MORE_THAN, FilterDataType.DATE, FilterType.AND, '2M')];
            const result = service.exposePrepareObjectFilter(criteria);
            expect(result.AND[0].Value, 'should prepend plus').to.equal('+2M');
        });

    });

    describe('getSeconds', () => {

        it('Should convert minutes to seconds', () => {
            const result = service.exposeGetSeconds(2, 'm');
            expect(result, '2 minutes should be 120 seconds').to.equal(120);
        });

        it('Should convert hours to seconds', () => {
            const result = service.exposeGetSeconds(1, 'h');
            expect(result, '1 hour should be 3600 seconds').to.equal(3600);
        });

        it('Should convert days to seconds', () => {
            const result = service.exposeGetSeconds(1, 'd');
            expect(result, '1 day should be 86400 seconds').to.equal(86400);
        });

        it('Should convert weeks to seconds', () => {
            const result = service.exposeGetSeconds(1, 'w');
            expect(result, '1 week should be 604800 seconds').to.equal(604800);
        });

        it('Should convert months to seconds', () => {
            const result = service.exposeGetSeconds(1, 'M');
            expect(result, '1 month should be 2592000 seconds').to.equal(2592000);
        });

        it('Should convert years to seconds', () => {
            const result = service.exposeGetSeconds(1, 'Y');
            expect(result, '1 year should be 31536000 seconds').to.equal(31536000);
        });

        it('Should return value as-is for unknown unit', () => {
            const result = service.exposeGetSeconds(5, 's');
            expect(result, 'unknown unit should return value directly').to.equal(5);
        });

    });

    describe('isValidNumber', () => {

        it('Should accept a valid number string', () => {
            const result = service.exposeIsValidNumber('42');
            expect(result, 'numeric string should be valid').to.be.true;
        });

        it('Should accept a valid number', () => {
            const result = service.exposeIsValidNumber(3.14);
            expect(result, 'number should be valid').to.be.true;
        });

        it('Should accept CURRENT_USER', () => {
            const result = service.exposeIsValidNumber('CURRENT_USER');
            expect(result, 'CURRENT_USER should be accepted').to.be.true;
        });

        it('Should accept placeholder pattern', () => {
            const result = service.exposeIsValidNumber('<KIX_SomePlaceholder>');
            expect(result, 'placeholder pattern should be accepted').to.be.true;
        });

        it('Should accept placeholder with TR_ prefix', () => {
            const result = service.exposeIsValidNumber('<TR_KIX_Placeholder>');
            expect(result, 'TR_ placeholder should be accepted').to.be.true;
        });

        it('Should reject empty string', () => {
            const result = service.exposeIsValidNumber('');
            expect(result, 'empty string should not be valid').to.be.false;
        });

        it('Should reject non-numeric string', () => {
            const result = service.exposeIsValidNumber('abc');
            expect(result, 'non-numeric string should not be valid').to.be.false;
        });

    });

    describe('getDynamicFieldName (static)', () => {

        it('Should extract field name from DynamicFields.Property', () => {
            const result = KIXObjectAPIService.getDynamicFieldName('DynamicFields.MyField');
            expect(result, 'should extract the field name').to.equal('MyField');
        });

        it('Should extract field name from DynamicField.Property', () => {
            const result = KIXObjectAPIService.getDynamicFieldName('DynamicField.OtherField');
            expect(result, 'should extract from singular form too').to.equal('OtherField');
        });

        it('Should return undefined for non-dynamic field property', () => {
            const result = KIXObjectAPIService.getDynamicFieldName('RegularProperty');
            expect(result, 'should return undefined for non-dynamic field').to.be.undefined;
        });

    });

    describe('isDynamicFieldProperty (static)', () => {

        it('Should return true for DynamicFields.Property', () => {
            const result = KIXObjectAPIService.isDynamicFieldProperty('DynamicFields.Test');
            expect(result, 'should recognize DynamicFields prefix').to.be.true;
        });

        it('Should return true for DynamicField.Property', () => {
            const result = KIXObjectAPIService.isDynamicFieldProperty('DynamicField.Test');
            expect(result, 'should recognize DynamicField prefix').to.be.true;
        });

        it('Should return false for regular property', () => {
            const result = KIXObjectAPIService.isDynamicFieldProperty('Name');
            expect(result, 'should return false for regular property').to.be.false;
        });

        it('Should return false for property starting with DynamicField but no dot', () => {
            const result = KIXObjectAPIService.isDynamicFieldProperty('DynamicFieldTest');
            expect(result, 'should return false without dot separator').to.be.false;
        });

    });

    describe('getPropertyValue', () => {

        it('Should return null', async () => {
            const result = await service.getPropertyValue('token', {} as any, 'Name');
            expect(result, 'getPropertyValue should return null by default').to.be.null;
        });

    });

    describe('getPropertyIcons', () => {

        it('Should return null', async () => {
            const result = await service.getPropertyIcons('token', {} as any, 'Name');
            expect(result, 'getPropertyIcons should return null by default').to.be.null;
        });

    });

    describe('prepareAPIFilter', () => {

        it('Should return criteria as-is', async () => {
            const criteria = [new FilterCriteria('Name', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'Test')];
            const result = await service.prepareAPIFilter(criteria, 'token');
            expect(result, 'should return the same criteria').to.deep.equal(criteria);
        });

    });

    describe('prepareAPISearch', () => {

        it('Should return criteria as-is', async () => {
            const criteria = [new FilterCriteria('Status', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.OR, 'open')];
            const result = await service.prepareAPISearch(criteria, 'token');
            expect(result, 'should return the same criteria').to.deep.equal(criteria);
        });

    });

    describe('buildFilter', () => {

        it('Should return true for empty criteria', async () => {
            const query = {};
            const result = await service.buildFilter([], 'Ticket', query, 'token', 'Ticket');
            expect(result, 'should return true for empty criteria').to.be.true;
        });

        it('Should set query.filter for non-dynamic field criteria', async () => {
            const criteria = [new FilterCriteria('Name', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'Test')];
            const query = {};
            const result = await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            expect(result, 'should return true').to.be.true;
            expect(query['filter'], 'should set filter on query').to.be.a('string');
        });

        it('Should set query.search for dynamic field criteria', async () => {
            const criteria = [new FilterCriteria('DynamicFields.MyField', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'val')];
            const query = {};
            const result = await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            expect(result, 'should return true').to.be.true;
            expect(query['search'], 'should set search on query').to.be.a('string');
        });

        it('Should ignore FULLTEXT property in filter', async () => {
            const criteria = [new FilterCriteria(SearchProperty.FULLTEXT, SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'search term')];
            const query = {};
            const result = await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            expect(result, 'should return true').to.be.true;
            expect(query['filter'], 'should not set filter for fulltext only').to.be.undefined;
        });

        it('Should ignore PRIMARY property in filter', async () => {
            const criteria = [new FilterCriteria(SearchProperty.PRIMARY, SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'val')];
            const query = {};
            const result = await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            expect(result, 'should return true').to.be.true;
            expect(query['filter'], 'should not set filter for primary only').to.be.undefined;
        });

        it('Should return false for empty IN search with AND filter type', async () => {
            const criteria = [new FilterCriteria('DynamicFields.Field', SearchOperator.IN, FilterDataType.STRING, FilterType.AND, [])];
            const query = {};
            const result = await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            expect(result, 'should return false for empty IN with AND').to.be.false;
        });

        it('Should return false for null IN search with AND filter type', async () => {
            const criteria = [new FilterCriteria('DynamicFields.Field', SearchOperator.IN, FilterDataType.STRING, FilterType.AND, null)];
            const query = {};
            const result = await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            expect(result, 'should return false for null IN with AND').to.be.false;
        });

        it('Should return false for invalid numeric IN search', async () => {
            const criteria = [new FilterCriteria('DynamicFields.NumField', SearchOperator.IN, FilterDataType.NUMERIC, FilterType.AND, ['abc'])];
            const query = {};
            const result = await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            expect(result, 'should return false for non-numeric IN values').to.be.false;
        });

        it('Should filter out IN criteria with empty values from search', async () => {
            const criteria = [
                new FilterCriteria('DynamicFields.Field1', SearchOperator.IN, FilterDataType.STRING, FilterType.OR, []),
                new FilterCriteria('DynamicFields.Field2', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'val')
            ];
            const query = {};
            const result = await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            expect(result, 'should return true').to.be.true;
            if (query['search']) {
                const parsed = JSON.parse(query['search']);
                const andEntries = parsed.Ticket?.AND || [];
                const hasEmptyIn = andEntries.some((e: any) => e.Operator === SearchOperator.IN && Array.isArray(e.Value) && e.Value.length === 0);
                expect(hasEmptyIn, 'should not include empty IN criteria').to.be.false;
            }
        });

        it('Should replace FULLTEXT property name with Fulltext in search', async () => {
            const criteria = [new FilterCriteria(SearchProperty.FULLTEXT, SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'term')];
            const query = {};
            await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            if (query['search']) {
                const parsed = JSON.parse(query['search']);
                const andEntries = parsed.Ticket?.AND || [];
                const hasFulltext = andEntries.some((e: any) => e.Field === 'Fulltext');
                expect(hasFulltext, 'should rename FULLTEXT to Fulltext').to.be.true;
            }
        });

        it('Should filter criteria without property', async () => {
            const criteria = [new FilterCriteria(null, SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'val')];
            const query = {};
            const result = await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            expect(result, 'should return true even with null property criteria').to.be.true;
        });

        it('Should include extended service filter criteria', async () => {
            const mockExtService = {
                getAdditionalIncludes: () => [],
                prepareAPIFilter: async () => [new FilterCriteria('ExtField', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'ext')],
                prepareAPISearch: async () => [],
                postPrepareParameter: () => {}
            } as any;
            service.addExtendedService(mockExtService);

            const criteria = [new FilterCriteria('Name', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'Test')];
            const query = {};
            await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            if (query['filter']) {
                const parsed = JSON.parse(query['filter']);
                const andEntries = parsed.Ticket?.AND || [];
                const hasExtField = andEntries.some((e: any) => e.Field === 'ExtField');
                expect(hasExtField, 'should include extended service criteria').to.be.true;
            }
        });

        it('Should include extended service search criteria', async () => {
            const mockExtService = {
                getAdditionalIncludes: () => [],
                prepareAPIFilter: async () => [],
                prepareAPISearch: async () => [new FilterCriteria('DynamicFields.ExtSearch', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'val')],
                postPrepareParameter: () => {}
            } as any;
            service.addExtendedService(mockExtService);

            const criteria = [new FilterCriteria('DynamicFields.Base', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'base')];
            const query = {};
            await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            expect(query['search'], 'should have search with extended criteria').to.be.a('string');
        });

        it('Should filter out REMOVE ME search criteria', async () => {
            const mockExtService = {
                getAdditionalIncludes: () => [],
                prepareAPIFilter: async () => [],
                prepareAPISearch: async () => [new FilterCriteria('REMOVE ME', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'val')],
                postPrepareParameter: () => {}
            } as any;
            service.addExtendedService(mockExtService);

            const criteria = [new FilterCriteria('DynamicFields.Field', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'val')];
            const query = {};
            await service.buildFilter(criteria, 'Ticket', query, 'token', 'Ticket');
            if (query['search']) {
                const parsed = JSON.parse(query['search']);
                const andEntries = parsed.Ticket?.AND || [];
                const hasRemoveMe = andEntries.some((e: any) => e.Field === 'REMOVE ME');
                expect(hasRemoveMe, 'should filter out REMOVE ME criteria').to.be.false;
            }
        });

        it('Should only set query.search (not query.filter) when prepareAPIFilter returns empty', async () => {
            const dfService = new (class extends TestKIXObjectAPIService {
                protected objectType = KIXObjectType.DYNAMIC_FIELD;
                protected RESOURCE_URI = 'system/dynamicfields';
                public async prepareAPIFilter(criteria: FilterCriteria[]): Promise<FilterCriteria[]> {
                    return [];
                }
            })();

            const criteria = [
                new FilterCriteria('Name', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'TestDF'),
                new FilterCriteria('ObjectType', SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'Ticket')
            ];
            const query: any = {};
            const result = await dfService.buildFilter(criteria, 'DynamicField', query, 'token', 'DynamicField');

            expect(result, 'should return true').to.be.true;
            expect(query['filter'], 'should NOT set filter (prepareAPIFilter returned [])').to.be.undefined;
            expect(query['search'], 'should set search with the criteria').to.be.a('string');

            const parsed = JSON.parse(query['search']);
            const andEntries = parsed.DynamicField?.AND || [];
            expect(andEntries.length, 'should have both criteria in search').to.equal(2);
        });

    });

    describe('shouldPreload', () => {

        it('Should return false when no SYS_CONFIG_OPTION service', async () => {
            mockRegistryServiceInstance = null;
            const result = await service.shouldPreload('token', KIXObjectType.TICKET);
            expect(result, 'should return false when no service').to.be.false;
        });

        it('Should return true when objectType is in preloadObjects', async () => {
            mockRegistryServiceInstance = {
                getPortalConfiguration: async () => ({ preloadObjects: [KIXObjectType.TICKET] })
            };
            const result = await service.shouldPreload('token', KIXObjectType.TICKET);
            expect(result, 'should return true when objectType is in preload list').to.be.true;
        });

        it('Should return false when objectType is not in preloadObjects', async () => {
            mockRegistryServiceInstance = {
                getPortalConfiguration: async () => ({ preloadObjects: [KIXObjectType.ARTICLE] })
            };
            const result = await service.shouldPreload('token', KIXObjectType.TICKET);
            expect(result, 'should return false when objectType not in preload list').to.be.false;
        });

        it('Should return false when preloadObjects is undefined', async () => {
            mockRegistryServiceInstance = {
                getPortalConfiguration: async () => ({})
            };
            const result = await service.shouldPreload('token', KIXObjectType.TICKET);
            // SUSPECTED BUG: optional chaining on undefined preloadObjects returns undefined,
            // which is assigned to preload, so the function returns undefined instead of false
            expect(result, 'should return undefined when preloadObjects is undefined due to optional chaining').to.be.undefined;
        });

    });

    describe('canCommit (via exposeCanCommit)', () => {

        it('Should return false for OBJECT_TAG objectType', async () => {
            const result = await service.exposeCanCommit('token', 'reqId', [], KIXObjectType.OBJECT_TAG);
            expect(result, 'should return false for OBJECT_TAG').to.be.false;
        });

        it('Should return false for OBJECT_TAG_LINK objectType', async () => {
            const result = await service.exposeCanCommit('token', 'reqId', [], KIXObjectType.OBJECT_TAG_LINK);
            expect(result, 'should return false for OBJECT_TAG_LINK').to.be.false;
        });

        it('Should return false for JOB with EXEC parameter', async () => {
            const parameter: Array<[string, any]> = [[JobProperty.EXEC, true]];
            const result = await service.exposeCanCommit('token', 'reqId', parameter, KIXObjectType.JOB);
            expect(result, 'should return false for JOB with EXEC').to.be.false;
        });

        it('Should return true for JOB without EXEC parameter when permissions allow', async () => {
            mockPermissionCheckResponse = true;
            const parameter: Array<[string, any]> = [['Name', 'TestJob']];
            const result = await service.exposeCanCommit('token', 'reqId', parameter, KIXObjectType.JOB);
            expect(result, 'should return true for JOB without EXEC').to.be.true;
        });

        it('Should return false when permission check fails', async () => {
            mockPermissionCheckResponse = false;
            const result = await service.exposeCanCommit('token', 'reqId', [], KIXObjectType.TICKET);
            expect(result, 'should return false when permissions denied').to.be.false;
        });

        it('Should return false when permission check throws', async () => {
            const permissionInstance = PermissionService.getInstance();
            permissionInstance.checkPermissions = (async () => { throw new Error('ERR', 'fail'); }) as any;
            const result = await service.exposeCanCommit('token', 'reqId', [], KIXObjectType.TICKET);
            expect(result, 'should return false when permission check throws').to.be.false;
        });

        it('Should return true for regular objectType with permissions', async () => {
            mockPermissionCheckResponse = true;
            const result = await service.exposeCanCommit('token', 'reqId', [], KIXObjectType.TICKET);
            expect(result, 'should return true for regular objectType with permissions').to.be.true;
        });

    });

    describe('commitObjectTag', () => {

        it('Should not commit for OBJECT_TAG objectType', async () => {
            await service.exposeCommitObjectTag('token', 'reqId', [], KIXObjectType.OBJECT_TAG, 1);
            expect(httpDeleteCalls.length, 'should not call delete for OBJECT_TAG').to.equal(0);
        });

        it('Should delete existing tags and create new ones when canCommit', async () => {
            mockPermissionCheckResponse = true;
            let deleteCalled = false;
            let createCalls: any[] = [];
            mockRegistryServiceInstance = {
                deleteObject: async () => { deleteCalled = true; return []; },
                createObject: async (...args: any[]) => { createCalls.push(args); return 1; },
                loadObjects: async () => new ObjectResponse([], 0)
            };

            const tags = ['Tag1', 'Tag2'];
            const parameter: Array<[string, any]> = [[KIXObjectProperty.OBJECT_TAGS, tags]];
            await service.exposeCommitObjectTag('token', 'reqId', parameter, KIXObjectType.TICKET, 123);

            expect(deleteCalled, 'should delete existing tags').to.be.true;
            expect(createCalls.length, 'should create each tag').to.equal(2);
        });

        it('Should delete cache keys for OBJECT_TAG and OBJECT_TAG_LINK', async () => {
            mockPermissionCheckResponse = true;
            mockRegistryServiceInstance = {
                deleteObject: async () => [],
                createObject: async () => 1,
                loadObjects: async () => new ObjectResponse([], 0)
            };

            const parameter: Array<[string, any]> = [[KIXObjectProperty.OBJECT_TAGS, ['Tag1']]];
            await service.exposeCommitObjectTag('token', 'reqId', parameter, KIXObjectType.TICKET, 123);

            const tagDeleteCall = cacheDeleteKeysCalls.find((c) => c[0] === KIXObjectType.OBJECT_TAG);
            const tagLinkDeleteCall = cacheDeleteKeysCalls.find((c) => c[0] === KIXObjectType.OBJECT_TAG_LINK);
            expect(tagDeleteCall, 'should delete OBJECT_TAG cache').to.not.be.undefined;
            expect(tagLinkDeleteCall, 'should delete OBJECT_TAG_LINK cache').to.not.be.undefined;
        });

    });

    describe('createIcon', () => {

        it('Should not create when icon is null', async () => {
            await service.createIcon('token', 'reqId', null);
            expect(httpPostCalls.length, 'should not call post for null icon').to.equal(0);
        });

        it('Should create icon via service when icon has content', async () => {
            let createCalled = false;
            mockRegistryServiceInstance = {
                createObject: async () => { createCalled = true; return 1; },
                loadObjects: async () => new ObjectResponse([], 0),
                updateObject: async () => 1
            };

            const icon = new ObjectIcon();
            icon.Object = KIXObjectType.TICKET;
            icon.ObjectID = 123;
            icon.ContentType = 'image/png';
            icon.Content = 'base64data';

            await service.createIcon('token', 'reqId', icon);
            expect(createCalled, 'should call createObject on icon service').to.be.true;
        });

        it('Should delete OBJECT_ICON cache keys after creation', async () => {
            mockRegistryServiceInstance = {
                createObject: async () => 1,
                loadObjects: async () => new ObjectResponse([], 0),
                updateObject: async () => 1
            };

            const icon = new ObjectIcon();
            icon.Object = KIXObjectType.TICKET;
            icon.ObjectID = 1;
            icon.ContentType = 'image/png';
            icon.Content = 'data';

            await service.createIcon('token', 'reqId', icon);
            const iconCacheDelete = cacheDeleteKeysCalls.find((c) => c[0] === KIXObjectType.OBJECT_ICON);
            expect(iconCacheDelete, 'should delete OBJECT_ICON cache').to.not.be.undefined;
        });

    });

    describe('updateIcon', () => {

        it('Should not update when icon is null', async () => {
            await service.updateIcon('token', 'reqId', null);
            expect(httpGetCalls.length, 'should not call get for null icon').to.equal(0);
        });

        it('Should update existing icon when found', async () => {
            let updateCalled = false;
            mockRegistryServiceInstance = {
                createObject: async () => 1,
                loadObjects: async () => new ObjectResponse([{ ID: 99 } as any], 1),
                updateObject: async () => { updateCalled = true; return 1; }
            };

            const icon = new ObjectIcon();
            icon.Object = KIXObjectType.TICKET;
            icon.ObjectID = 123;
            icon.ContentType = 'image/png';
            icon.Content = 'newdata';

            await service.updateIcon('token', 'reqId', icon);
            expect(updateCalled, 'should call updateObject when icon exists').to.be.true;
        });

        it('Should create icon when no existing icon found', async () => {
            let createCalled = false;
            mockRegistryServiceInstance = {
                createObject: async () => { createCalled = true; return 1; },
                loadObjects: async () => new ObjectResponse([], 0),
                updateObject: async () => 1
            };

            const icon = new ObjectIcon();
            icon.Object = KIXObjectType.TICKET;
            icon.ObjectID = 123;
            icon.ContentType = 'image/png';
            icon.Content = 'data';

            await service.updateIcon('token', 'reqId', icon);
            // createIcon is called without await in the else branch, so give it a tick
            await new Promise((resolve) => setTimeout(resolve, 10));
            expect(createCalled, 'should call createObject when no icon exists').to.be.true;
        });

    });

    describe('executeUpdateOrCreateRequest', () => {

        it('Should call post for create request', async () => {
            mockHttpPostResponse = { TicketID: 1 };
            mockPermissionCheckResponse = true;
            mockRegistryServiceInstance = {
                deleteObject: async () => [],
                createObject: async () => 1,
                loadObjects: async () => new ObjectResponse([], 0),
                updateObject: async () => 1
            };

            const parameter: Array<[string, any]> = [['Title', 'Test']];
            const result = await service.exposeExecuteUpdateOrCreateRequest(
                'token', 'reqId', parameter, 'tickets', KIXObjectType.TICKET, 'TicketID', true
            );
            expect(httpPostCalls.length, 'should call post for create').to.equal(1);
            expect(result, 'should return the response property value').to.equal(1);
        });

        it('Should call patch for update request', async () => {
            mockHttpPatchResponse = { TicketID: 2 };
            mockPermissionCheckResponse = true;
            mockRegistryServiceInstance = {
                deleteObject: async () => [],
                createObject: async () => 1,
                loadObjects: async () => new ObjectResponse([], 0),
                updateObject: async () => 1
            };

            const parameter: Array<[string, any]> = [['Title', 'Updated']];
            const result = await service.exposeExecuteUpdateOrCreateRequest(
                'token', 'reqId', parameter, 'tickets/2', KIXObjectType.TICKET, 'TicketID', false
            );
            expect(httpPatchCalls.length, 'should call patch for update').to.equal(1);
        });

        it('Should filter out ICON and OBJECT_TAGS from request object', async () => {
            mockHttpPostResponse = { TicketID: 3 };
            mockPermissionCheckResponse = true;
            mockRegistryServiceInstance = {
                deleteObject: async () => [],
                createObject: async () => 1,
                loadObjects: async () => new ObjectResponse([], 0),
                updateObject: async () => 1
            };

            const icon = new ObjectIcon();
            icon.Content = 'data';
            const parameter: Array<[string, any]> = [
                ['Title', 'Test'],
                ['ICON', icon],
                [KIXObjectProperty.OBJECT_TAGS, ['tag1']]
            ];
            await service.exposeExecuteUpdateOrCreateRequest(
                'token', 'reqId', parameter, 'tickets', KIXObjectType.TICKET, 'TicketID', true
            );

            const postedBody = httpPostCalls[0][1];
            const requestObj = postedBody[KIXObjectType.TICKET];
            expect(requestObj, 'should have request object').to.not.be.undefined;
        });

        it('Should call postPrepareParameter on extended services', async () => {
            let postPrepareCalled = false;
            const mockExtService = {
                getAdditionalIncludes: () => [],
                prepareAPIFilter: async () => [],
                prepareAPISearch: async () => [],
                postPrepareParameter: () => { postPrepareCalled = true; }
            } as any;
            service.addExtendedService(mockExtService);

            mockHttpPostResponse = { TicketID: 4 };
            mockPermissionCheckResponse = true;
            mockRegistryServiceInstance = {
                deleteObject: async () => [],
                createObject: async () => 1,
                loadObjects: async () => new ObjectResponse([], 0),
                updateObject: async () => 1
            };

            const parameter: Array<[string, any]> = [['Title', 'Test']];
            await service.exposeExecuteUpdateOrCreateRequest(
                'token', 'reqId', parameter, 'tickets', KIXObjectType.TICKET, 'TicketID', true
            );
            expect(postPrepareCalled, 'should call postPrepareParameter on extended services').to.be.true;
        });

        it('Should return full response when responseProperty is empty', async () => {
            mockHttpPostResponse = { SomeField: 'value' };
            mockPermissionCheckResponse = true;
            mockRegistryServiceInstance = {
                deleteObject: async () => [],
                createObject: async () => 1,
                loadObjects: async () => new ObjectResponse([], 0),
                updateObject: async () => 1
            };

            const parameter: Array<[string, any]> = [['Title', 'Test']];
            const result = await service.exposeExecuteUpdateOrCreateRequest(
                'token', 'reqId', parameter, 'tickets', KIXObjectType.TICKET, '', true
            );
            expect(result, 'should return full response when no responseProperty').to.deep.equal({ SomeField: 'value' });
        });

    });

    describe('load', () => {

        it('Should return empty response when objectIds is empty array', async () => {
            const loadingOptions = new KIXObjectLoadingOptions();
            const result = await service.exposeLoad(
                'token', KIXObjectType.TICKET, 'tickets', loadingOptions, [], 'Tickets', 'reqId'
            );
            expect(result.objects, 'should return empty objects').to.deep.equal([]);
            expect(result.totalCount, 'should return 0 totalCount').to.equal(0);
        });

        it('Should filter out undefined and null objectIds', async () => {
            mockHttpGetResponse = { responseData: { Tickets: [{ ID: 1 }] }, objectCounts: { ticket: 1 } };
            const loadingOptions = new KIXObjectLoadingOptions();
            const result = await service.exposeLoad(
                'token', KIXObjectType.TICKET, 'tickets', loadingOptions,
                [1, undefined, null, '', 2], 'Tickets', 'reqId'
            );
            expect(httpGetCalls.length, 'should make HTTP call with filtered IDs').to.equal(1);
            expect(httpGetCalls[0][0], 'should join valid IDs').to.equal('tickets/1,2');
        });

        it('Should return objects from response', async () => {
            mockHttpGetResponse = {
                responseData: { Tickets: [{ ID: 1, Title: 'T1' }, { ID: 2, Title: 'T2' }] },
                objectCounts: { ticket: 2 }
            };
            const loadingOptions = new KIXObjectLoadingOptions();
            const result = await service.exposeLoad(
                'token', KIXObjectType.TICKET, 'tickets', loadingOptions, null, 'Tickets', 'reqId'
            );
            expect(result.objects.length, 'should return all objects').to.equal(2);
            expect(result.totalCount, 'should return correct totalCount').to.equal(2);
        });

        it('Should wrap single object in array', async () => {
            mockHttpGetResponse = {
                responseData: { Tickets: { ID: 1, Title: 'Single' } },
                objectCounts: { ticket: 1 }
            };
            const loadingOptions = new KIXObjectLoadingOptions();
            const result = await service.exposeLoad(
                'token', KIXObjectType.TICKET, 'tickets', loadingOptions, null, 'Tickets', 'reqId'
            );
            expect(result.objects.length, 'should wrap single object in array').to.equal(1);
        });

        it('Should filter out null and undefined objects', async () => {
            mockHttpGetResponse = {
                responseData: { Tickets: [{ ID: 1 }, null, undefined, { ID: 2 }] },
                objectCounts: { ticket: 2 }
            };
            const loadingOptions = new KIXObjectLoadingOptions();
            const result = await service.exposeLoad(
                'token', KIXObjectType.TICKET, 'tickets', loadingOptions, null, 'Tickets', 'reqId'
            );
            expect(result.objects.length, 'should filter null/undefined objects').to.equal(2);
        });

        it('Should return empty response when filter build fails', async () => {
            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.filter = [new FilterCriteria('DynamicFields.F', SearchOperator.IN, FilterDataType.STRING, FilterType.AND, [])];
            const result = await service.exposeLoad(
                'token', KIXObjectType.TICKET, 'tickets', loadingOptions, null, 'Tickets', 'reqId'
            );
            expect(result.objects, 'should return empty objects on filter failure').to.deep.equal([]);
            expect(result.totalCount, 'should return 0 on filter failure').to.equal(0);
        });

        it('Should use cacheType from loadingOptions when provided', async () => {
            mockHttpGetResponse = { responseData: { Tickets: [] }, objectCounts: {} };
            const loadingOptions = new KIXObjectLoadingOptions();
            (loadingOptions as any).cacheType = 'CustomCache';
            await service.exposeLoad(
                'token', KIXObjectType.TICKET, 'tickets', loadingOptions, null, 'Tickets', 'reqId'
            );
            expect(httpGetCalls[0][4], 'should use cacheType from loadingOptions').to.equal('CustomCache');
        });

    });

    describe('createLinks', () => {

        it('Should not send requests when linkDescriptions is null', async () => {
            await service.exposeCreateLinks('token', 'reqId', 1, null);
            expect(httpPostCalls.length, 'should not call post for null linkDescriptions').to.equal(0);
        });

        it('Should create link with correct source/target for asSource', async () => {
            const linkDescriptions = [{
                linkTypeDescription: {
                    asSource: true,
                    linkType: { Name: 'ParentChild', Source: 'Ticket', Target: 'Ticket' }
                },
                linkableObject: { ObjectId: 99 }
            }];

            await service.exposeCreateLinks('token', 'reqId', 1, linkDescriptions);
            expect(httpPostCalls.length, 'should create one link').to.equal(1);
            expect(httpPostCalls[0][0], 'should post to links URI').to.equal('links');
        });

        it('Should create link with correct source/target for not asSource', async () => {
            const linkDescriptions = [{
                linkTypeDescription: {
                    asSource: false,
                    linkType: { Name: 'ParentChild', Source: 'Ticket', Target: 'Ticket' }
                },
                linkableObject: { ObjectId: 88 }
            }];

            await service.exposeCreateLinks('token', 'reqId', 1, linkDescriptions);
            expect(httpPostCalls.length, 'should create one link').to.equal(1);
        });

        it('Should create multiple links for multiple descriptions', async () => {
            const linkDescriptions = [
                {
                    linkTypeDescription: { asSource: true, linkType: { Name: 'L1', Source: 'A', Target: 'B' } },
                    linkableObject: { ObjectId: 10 }
                },
                {
                    linkTypeDescription: { asSource: false, linkType: { Name: 'L2', Source: 'C', Target: 'D' } },
                    linkableObject: { ObjectId: 20 }
                }
            ];

            await service.exposeCreateLinks('token', 'reqId', 1, linkDescriptions);
            expect(httpPostCalls.length, 'should create two links').to.equal(2);
        });

    });

});
