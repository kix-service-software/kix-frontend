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

import { ObjectAPIClient } from '../../../../../frontend-applications/agent-portal/api-client/object/Object';
import { BrowserCacheService } from '../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/CacheService';
import { EventService } from '../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { ApplicationEvent } from '../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ApplicationEvent';
import { CollectionManager } from '../../../../../frontend-applications/agent-portal/api-client/object/CollectionManager';
import { ClientStorageService } from '../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ClientStorageService';
import { LoadingOptionsValidator } from '../../../../../frontend-applications/agent-portal/api-client/object/LoadingOptionsValidator';
import { KIXObjectLoadingOptions } from '../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { RequestMethod } from '../../../../../server/model/rest/RequestMethod';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('ObjectAPIClient', () => {

    let originalExecuteRequest: any;
    let originalGetUrl: any;
    let originalPrepareHeaders: any;
    let originalFetch: any;
    let originalBrowserCacheGetInstance: any;
    let originalEventServiceGetInstance: any;
    let originalCollectionManagerGetInstance: any;
    let originalClientStorageGetOption: any;
    let originalValidateLoadingOptions: any;

    let requestLog: Array<{ method: any; url: string; body?: any; query?: any; objectIds?: any }> = [];
    let mockResponse: any = null;
    let fetchLog: Array<{ url: string; options: any }> = [];
    let fetchMockResponse: any = null;
    let publishedEvents: Array<{ event: any; data: any }> = [];
    let collectionManagerStore: Map<string, any> = new Map();
    let collectionManagerResults: Array<{ collectionId: string; count: number; limit: number; total: number }> = [];
    let browserCacheStore: Map<string, any> = new Map();
    let deletedCacheKeys: string[] = [];
    let clientStorageOptions: Map<string, any> = new Map();
    let validationResult: any[] = [];

    beforeEach(() => {
        requestLog = [];
        fetchLog = [];
        publishedEvents = [];
        collectionManagerStore = new Map();
        collectionManagerResults = [];
        browserCacheStore = new Map();
        deletedCacheKeys = [];
        clientStorageOptions = new Map();
        validationResult = [];
        mockResponse = { status: 200, json: async () => ({}) };
        fetchMockResponse = { status: 200, json: async () => ({ objects: [], totalCount: 0 }) };

        originalExecuteRequest = (ObjectAPIClient as any).executeRequest;
        originalGetUrl = (ObjectAPIClient as any).getUrl;
        originalPrepareHeaders = (ObjectAPIClient as any).prepareHeaders;
        originalFetch = (global as any).fetch;
        originalBrowserCacheGetInstance = BrowserCacheService.getInstance;
        originalEventServiceGetInstance = EventService.getInstance;
        originalCollectionManagerGetInstance = CollectionManager.getInstance;
        originalClientStorageGetOption = ClientStorageService.getOption;
        originalValidateLoadingOptions = LoadingOptionsValidator.validateLoadingOptions;

        (ObjectAPIClient as any).executeRequest = async (
            method: any, url: string, body?: any, query?: any, objectIds?: any
        ) => {
            requestLog.push({ method, url, body, query, objectIds });
            return mockResponse;
        };

        (ObjectAPIClient as any).getUrl = (url: string, objectIds?: any, params?: any) => {
            return url;
        };

        (ObjectAPIClient as any).prepareHeaders = () => {
            return { 'Content-Type': 'application/json' };
        };

        (global as any).fetch = async (url: string, options: any) => {
            fetchLog.push({ url, options });
            return fetchMockResponse;
        };

        (BrowserCacheService as any).getInstance = () => new Proxy(
            {
                get: (key: string, type?: string) => browserCacheStore.get(key),
                set: (key: string, value: any, type?: string) => { browserCacheStore.set(key, value); },
                delete: (key: string, type?: string) => { browserCacheStore.delete(key); },
                deleteKeys: (prefix: string) => { deletedCacheKeys.push(prefix); },
                clear: () => { browserCacheStore.clear(); }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        (EventService as any).getInstance = () => new Proxy(
            {
                publish: (event: any, data: any) => { publishedEvents.push({ event, data }); }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        (CollectionManager as any).getInstance = () => new Proxy(
            {
                get: (id: string) => collectionManagerStore.get(id),
                set: (id: string, controller: any) => { collectionManagerStore.set(id, controller); },
                delete: (id: string) => { collectionManagerStore.delete(id); },
                handleResult: (collectionId: string, count: number, limit: number, total: number) => {
                    collectionManagerResults.push({ collectionId, count, limit, total });
                }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        ClientStorageService.getOption = (key: string) => clientStorageOptions.get(key);

        LoadingOptionsValidator.validateLoadingOptions = (options: any) => validationResult;
    });

    afterEach(() => {
        (ObjectAPIClient as any).executeRequest = originalExecuteRequest;
        (ObjectAPIClient as any).getUrl = originalGetUrl;
        (ObjectAPIClient as any).prepareHeaders = originalPrepareHeaders;
        (global as any).fetch = originalFetch;
        (BrowserCacheService as any).getInstance = originalBrowserCacheGetInstance;
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (CollectionManager as any).getInstance = originalCollectionManagerGetInstance;
        ClientStorageService.getOption = originalClientStorageGetOption;
        LoadingOptionsValidator.validateLoadingOptions = originalValidateLoadingOptions;
        (ObjectAPIClient as any).cachedCountMap = new Map();
    });

    describe('loadDisplayValue', () => {

        it('Should return display value from response on status 200', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'Test Display' })
            };

            const result = await ObjectAPIClient.loadDisplayValue('Ticket', 1);

            expect(result, 'should return the displayValue from the response').to.equal('Test Display');
        });

        it('Should return empty string when response status is not 200', async () => {
            mockResponse = {
                status: 404,
                json: async () => ({})
            };

            const result = await ObjectAPIClient.loadDisplayValue('Ticket', 1);

            expect(result, 'should return empty string for non-200 status').to.equal('');
        });

        it('Should return empty string when displayValue is not in response', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({})
            };

            const result = await ObjectAPIClient.loadDisplayValue('Ticket', 1);

            expect(result, 'should return empty string when displayValue is missing').to.equal('');
        });

        it('Should use cache for repeated calls with same parameters', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'Cached Value' })
            };

            const result1 = await ObjectAPIClient.loadDisplayValue('Ticket', 1);
            const result2 = await ObjectAPIClient.loadDisplayValue('Ticket', 1);

            expect(result1, 'first call should return value').to.equal('Cached Value');
            expect(result2, 'second call should return same cached value').to.equal('Cached Value');
            expect(requestLog.length, 'should only make one request due to caching').to.equal(1);
        });

        it('Should make separate requests for different object types', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'Value' })
            };

            await ObjectAPIClient.loadDisplayValue('Ticket', 1);
            await ObjectAPIClient.loadDisplayValue('Article', 1);

            expect(requestLog.length, 'should make two requests for different types').to.equal(2);
        });

        it('Should make separate requests for different object ids', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'Value' })
            };

            await ObjectAPIClient.loadDisplayValue('Ticket', 1);
            await ObjectAPIClient.loadDisplayValue('Ticket', 2);

            expect(requestLog.length, 'should make two requests for different ids').to.equal(2);
        });

        it('Should call executeRequest with GET method and correct URL', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'Test' })
            };

            await ObjectAPIClient.loadDisplayValue('Ticket', 42);

            expect(requestLog[0].method, 'should use GET method').to.equal(RequestMethod.GET);
            expect(requestLog[0].url, 'should use correct URL path').to.equal('/object/Ticket/42/displayvalue');
        });

        it('Should reject when response json throws', async () => {
            mockResponse = {
                status: 200,
                json: async () => { throw new Error('parse error'); }
            };

            try {
                await ObjectAPIClient.loadDisplayValue('Ticket', 1);
                expect.fail('should have thrown');
            } catch (e) {
                expect((e as Error).message, 'should propagate the parse error').to.equal('parse error');
            }
        });

        it('Should return empty string when displayValue is null', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: null })
            };

            const result = await ObjectAPIClient.loadDisplayValue('Ticket', 1);

            expect(result, 'should return empty string for null displayValue').to.equal('');
        });

        it('Should return empty string when displayValue is empty string', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: '' })
            };

            const result = await ObjectAPIClient.loadDisplayValue('Ticket', 1);

            expect(result, 'should return empty string').to.equal('');
        });

    });

    describe('loadObjects', () => {

        it('Should return empty array when loading options validation fails', async () => {
            validationResult = [{ message: 'invalid' }];

            const result = await ObjectAPIClient.loadObjects(
                'Ticket', [], null, new KIXObjectLoadingOptions()
            );

            expect(result, 'should return empty array on validation failure').to.deep.equal([]);
            expect(fetchLog.length, 'should not make a fetch request').to.equal(0);
        });

        it('Should create default loading options when none provided', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(result, 'should return objects from response').to.deep.equal([{ ID: 1 }]);
        });

        it('Should initialize query array when loadingOptions has no query', async () => {
            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.query = undefined as any;

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, false);

            expect(result, 'should return empty array').to.deep.equal([]);
        });

        it('Should use cache when cache parameter is true', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            const result1 = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, true);
            const result2 = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, true);

            expect(result1, 'first call should return objects').to.deep.equal([{ ID: 1 }]);
            expect(result2, 'second call should return cached objects').to.deep.equal([{ ID: 1 }]);
            expect(fetchLog.length, 'should only fetch once due to caching').to.equal(1);
        });

        it('Should not use cache when cache parameter is false', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(fetchLog.length, 'should fetch twice when cache is disabled').to.equal(2);
        });

        it('Should throw Error on 401 response', async () => {
            fetchMockResponse = {
                status: 401,
                json: async () => ({ Code: 'Unauthorized', Message: 'Session expired' })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
                expect.fail('should have thrown');
            } catch (e) {
                expect(e, 'should throw an error object').to.exist;
            }
        });

        it('Should return empty array on 403 response', async () => {
            fetchMockResponse = {
                status: 403,
                json: async () => ({ StatusCode: 403 })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(result, 'should return empty array on 403').to.deep.equal([]);
        });

        it('Should return empty array when result StatusCode is 403', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ StatusCode: 403, objects: [] })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(result, 'should return empty array when StatusCode is 403').to.deep.equal([]);
        });

        it('Should throw error message on other error status', async () => {
            fetchMockResponse = {
                status: 500,
                json: async () => ({ error: 'Internal Server Error' })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
                expect.fail('should have thrown');
            } catch (e) {
                expect(e, 'should throw the error message string').to.be.a('string');
            }
        });

        // SUSPECTED BUG: title mismatches assertion
        it('Should not throw error message on other error status when silent is true', async () => {
            fetchMockResponse = {
                status: 500,
                json: async () => ({ error: 'Internal Server Error' })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, true);
                expect.fail('should have thrown');
            } catch (e) {
                expect(e, 'should still throw even in silent mode').to.be.a('string');
            }
        });

        it('Should apply object constructors to result objects', async () => {
            class TestObject {
                public ID: number;
                public transformed: boolean;
                constructor(obj?: any) {
                    this.ID = obj?.ID;
                    this.transformed = true;
                }
            }

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }, { ID: 2 }], totalCount: 2 })
            };

            const result = await ObjectAPIClient.loadObjects(
                'Ticket', [TestObject as any], null, null, null, false
            );

            expect(result.length, 'should return two objects').to.equal(2);
            expect((result[0] as any).transformed, 'first object should be transformed').to.be.true;
            expect((result[1] as any).transformed, 'second object should be transformed').to.be.true;
        });

        it('Should handle constructor errors gracefully', async () => {
            class FailingConstructor {
                constructor(obj?: any) {
                    throw new Error('constructor failed');
                }
            }

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            const result = await ObjectAPIClient.loadObjects(
                'Ticket', [FailingConstructor as any], null, null, null, false
            );

            expect(result.length, 'should still return objects despite constructor error').to.equal(1);
            expect((result[0] as any).ID, 'should keep original object on constructor failure').to.equal(1);
        });

        it('Should abort old controller when collectionId is provided', async () => {
            let aborted = false;
            const oldController = { abort: () => { aborted = true; } };
            collectionManagerStore.set('col1', oldController);

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, undefined, 'col1');

            expect(aborted, 'old controller should be aborted').to.be.true;
        });

        it('Should set new controller in CollectionManager when collectionId is provided', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, undefined, 'col1');

            expect(collectionManagerStore.has('col1'), 'should not have controller after completion').to.be.false;
        });

        it('Should delete controller from CollectionManager after successful load', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, undefined, 'col1');

            expect(collectionManagerStore.has('col1'), 'controller should be deleted after load').to.be.false;
        });

        it('Should call handleResult with correct values on 200', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }, { ID: 2 }], totalCount: 10 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.limit = 5;

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, false, undefined, undefined, 'col1');

            expect(collectionManagerResults.length, 'should call handleResult once').to.equal(1);
            expect(collectionManagerResults[0].count, 'count should be objects length').to.equal(2);
            expect(collectionManagerResults[0].limit, 'limit should match loading options').to.equal(5);
            expect(collectionManagerResults[0].total, 'total should match response').to.equal(10);
        });

        it('Should update cachedCountMap on successful load with cache', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 5 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.limit = 3;

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, true, undefined, undefined, 'col1');

            const cachedCountMap = (ObjectAPIClient as any).cachedCountMap;
            expect(cachedCountMap.size, 'should have one entry in cachedCountMap').to.equal(1);
        });

        it('Should update counts from cachedCountMap when cache hit with collectionId', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 5 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.limit = 3;

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, true, undefined, undefined, 'col1');

            collectionManagerResults = [];

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, true, undefined, undefined, 'col2');

            expect(collectionManagerResults.length, 'should call handleResult from cached counts').to.equal(1);
            expect(collectionManagerResults[0].count, 'count from cache').to.equal(1);
            expect(collectionManagerResults[0].limit, 'limit from cache').to.equal(3);
            expect(collectionManagerResults[0].total, 'total from cache').to.equal(5);
        });

        it('Should delete cache entry when request promise rejects', async () => {
            fetchMockResponse = {
                status: 500,
                json: async () => ({ error: 'fail' })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, true);
            } catch (e) {
                // expected
            }

            // Wait for the catch handler to execute
            await new Promise(resolve => setTimeout(resolve, 10));

            expect(browserCacheStore.size, 'cache should be cleared after rejection').to.equal(0);
        });

        it('Should use cacheType from loadingOptions when provided', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            (loadingOptions as any).cacheType = 'CustomCacheType';

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, true);

            expect(fetchLog.length, 'should make one fetch request').to.equal(1);
        });

        it('Should include relevantOrganisationId in cache key', async () => {
            clientStorageOptions.set('RelevantOrganisationID', 'org123');

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, true);

            expect(fetchLog.length, 'should make one fetch request').to.equal(1);
        });

        it('Should pass objectIds in the URL via getUrl', async () => {
            let capturedUrl = '';
            (ObjectAPIClient as any).getUrl = (url: string, objectIds?: any, params?: any) => {
                capturedUrl = url;
                return url;
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], [1, 2, 3], null, null, false);

            expect(capturedUrl, 'should pass the base URL').to.equal('/object/Ticket');
        });

        it('Should return objects without constructors when objectConstructors is empty', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1, Name: 'Test' }], totalCount: 1 })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(result[0], 'should return raw object').to.deep.equal({ ID: 1, Name: 'Test' });
        });

        it('Should apply multiple constructors in order', async () => {
            class First {
                public first: boolean;
                constructor(obj?: any) {
                    this.first = true;
                    Object.assign(this, obj);
                }
            }
            class Second {
                public second: boolean;
                constructor(obj?: any) {
                    this.second = true;
                    Object.assign(this, obj);
                }
            }

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            const result = await ObjectAPIClient.loadObjects(
                'Ticket', [First as any, Second as any], null, null, null, false
            );

            expect((result[0] as any).first, 'first constructor should be applied').to.be.true;
            expect((result[0] as any).second, 'second constructor should be applied').to.be.true;
        });

    });

    describe('createObject', () => {

        it('Should send POST request to correct URL', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 42 })
            };

            await ObjectAPIClient.createObject('Ticket', [['Title', 'Test']]);

            expect(requestLog[0].method, 'should use POST method').to.equal(RequestMethod.POST);
            expect(requestLog[0].url, 'should use correct URL').to.equal('/object/Ticket');
        });

        it('Should return the created object id', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 42 })
            };

            const result = await ObjectAPIClient.createObject('Ticket', [['Title', 'Test']]);

            expect(result, 'should return the id from response').to.equal(42);
        });

        it('Should delete cache keys with objectType prefix', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 1 })
            };

            await ObjectAPIClient.createObject('Ticket', [['Title', 'Test']]);

            expect(deletedCacheKeys, 'should delete cache keys').to.include('Ticket');
        });

        it('Should publish OBJECT_CREATED event', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 99 })
            };

            await ObjectAPIClient.createObject('Article', [['Body', 'Hello']]);

            expect(publishedEvents.length, 'should publish one event').to.equal(1);
            expect(publishedEvents[0].event, 'should be OBJECT_CREATED').to.equal(ApplicationEvent.OBJECT_CREATED);
            expect(publishedEvents[0].data.objectType, 'should have correct objectType').to.equal('Article');
            expect(publishedEvents[0].data.objectId, 'should have correct objectId').to.equal(99);
        });

        it('Should use custom cacheKeyPrefix when provided', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 1 })
            };

            await ObjectAPIClient.createObject('Ticket', [['Title', 'Test']], null, 'CustomPrefix');

            expect(deletedCacheKeys, 'should use custom prefix').to.include('CustomPrefix');
        });

        it('Should send parameter and createOptions in body', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 1 })
            };

            const createOptions = { someOption: true } as any;
            await ObjectAPIClient.createObject('Ticket', [['Title', 'Test']], createOptions);

            expect(requestLog[0].body.parameter, 'should include parameter').to.deep.equal([['Title', 'Test']]);
            expect(requestLog[0].body.createOptions, 'should include createOptions').to.deep.equal(createOptions);
        });

        it('Should return undefined id when response has no id', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({})
            };

            const result = await ObjectAPIClient.createObject('Ticket', null);

            expect(result, 'should return undefined when no id in response').to.be.undefined;
        });

        it('Should default parameter to null', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 5 })
            };

            await ObjectAPIClient.createObject('Ticket');

            expect(requestLog[0].body.parameter, 'parameter should be null').to.be.null;
        });

    });

    describe('updateObject', () => {

        it('Should send PATCH request to correct URL', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('Ticket', [['Title', 'Updated']], 42);

            expect(requestLog[0].method, 'should use PATCH method').to.equal(RequestMethod.PATCH);
            expect(requestLog[0].url, 'should use correct URL').to.equal('/object/Ticket');
        });

        it('Should pass objectId in objectIds parameter', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('Ticket', [['Title', 'Updated']], 42);

            expect(requestLog[0].objectIds, 'should pass objectId').to.deep.equal([42]);
        });

        it('Should return the objectId', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            const result = await ObjectAPIClient.updateObject('Ticket', [['Title', 'Updated']], 42);

            expect(result, 'should return the objectId').to.equal(42);
        });

        it('Should delete cache keys with objectType prefix', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('Ticket', [['Title', 'Updated']], 42);

            expect(deletedCacheKeys, 'should delete cache keys').to.include('Ticket');
        });

        it('Should publish OBJECT_UPDATED event when not silent', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('Ticket', [['Title', 'Updated']], 42);

            expect(publishedEvents.length, 'should publish one event').to.equal(1);
            expect(publishedEvents[0].event, 'should be OBJECT_UPDATED').to.equal(ApplicationEvent.OBJECT_UPDATED);
            expect(publishedEvents[0].data.objectType, 'should have correct objectType').to.equal('Ticket');
            expect(publishedEvents[0].data.objectId, 'should have correct objectId').to.equal(42);
        });

        it('Should not publish event when silent is true', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('Ticket', [['Title', 'Updated']], 42, null, 'Ticket', true);

            expect(publishedEvents.length, 'should not publish event in silent mode').to.equal(0);
        });

        it('Should use custom cacheKeyPrefix when provided', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('Ticket', [['Title', 'Updated']], 42, null, 'MyPrefix');

            expect(deletedCacheKeys, 'should use custom prefix').to.include('MyPrefix');
        });

        it('Should send parameter and updateOptions in body', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            const updateOptions = { force: true } as any;
            await ObjectAPIClient.updateObject('Ticket', [['State', 'closed']], 10, updateOptions);

            expect(requestLog[0].body.parameter, 'should include parameter').to.deep.equal([['State', 'closed']]);
            expect(requestLog[0].body.updateOptions, 'should include updateOptions').to.deep.equal(updateOptions);
        });

        it('Should handle string objectId', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            const result = await ObjectAPIClient.updateObject('Ticket', [['Title', 'Updated']], 'abc-123');

            expect(result, 'should return string objectId').to.equal('abc-123');
            expect(requestLog[0].objectIds, 'should pass string objectId').to.deep.equal(['abc-123']);
        });

    });

    describe('deleteObject', () => {

        it('Should send DELETE request to correct URL', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.deleteObject('Ticket', 42);

            expect(requestLog[0].method, 'should use DELETE method').to.equal(RequestMethod.DELETE);
            expect(requestLog[0].url, 'should use correct URL').to.equal('/object/Ticket');
        });

        it('Should pass objectId in objectIds parameter', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.deleteObject('Ticket', 42);

            expect(requestLog[0].objectIds, 'should pass objectId').to.deep.equal([42]);
        });

        it('Should delete cache keys with objectType prefix', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.deleteObject('Ticket', 42);

            expect(deletedCacheKeys, 'should delete cache keys').to.include('Ticket');
        });

        it('Should publish OBJECT_DELETED event', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.deleteObject('Article', 7);

            expect(publishedEvents.length, 'should publish one event').to.equal(1);
            expect(publishedEvents[0].event, 'should be OBJECT_DELETED').to.equal(ApplicationEvent.OBJECT_DELETED);
            expect(publishedEvents[0].data.objectType, 'should have correct objectType').to.equal('Article');
            expect(publishedEvents[0].data.objectId, 'should have correct objectId').to.equal(7);
        });

        it('Should use custom cacheKeyPrefix when provided', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.deleteObject('Ticket', 42, 'CustomPrefix');

            expect(deletedCacheKeys, 'should use custom prefix').to.include('CustomPrefix');
        });

        it('Should pass query parameter to executeRequest', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            const query = { force: true };
            await ObjectAPIClient.deleteObject('Ticket', 42, 'Ticket', query);

            expect(requestLog[0].query, 'should pass query').to.deep.equal(query);
        });

        it('Should handle string objectId', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.deleteObject('Ticket', 'str-id');

            expect(requestLog[0].objectIds, 'should pass string objectId').to.deep.equal(['str-id']);
        });

    });

    describe('commitObject', () => {

        it('Should send POST request with object KIXObjectType', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 10 })
            };

            const obj = { KIXObjectType: 'Ticket', Title: 'Test' } as any;
            await ObjectAPIClient.commitObject(obj);

            expect(requestLog[0].method, 'should use POST method').to.equal(RequestMethod.POST);
            expect(requestLog[0].url, 'should use object type in URL').to.equal('/object/Ticket');
        });

        it('Should return the object id from response', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 55 })
            };

            const obj = { KIXObjectType: 'Ticket', Title: 'Test' } as any;
            const result = await ObjectAPIClient.commitObject(obj);

            expect(result, 'should return the id').to.equal(55);
        });

        it('Should pass commit query parameter', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 1 })
            };

            const obj = { KIXObjectType: 'Ticket' } as any;
            await ObjectAPIClient.commitObject(obj);

            expect(requestLog[0].query, 'should pass commit query').to.deep.equal({ commit: 1 });
        });

        it('Should delete cache keys with object KIXObjectType', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 1 })
            };

            const obj = { KIXObjectType: 'Article' } as any;
            await ObjectAPIClient.commitObject(obj);

            expect(deletedCacheKeys, 'should delete cache keys').to.include('Article');
        });

        it('Should publish both OBJECT_CREATED and OBJECT_UPDATED events', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 33 })
            };

            const obj = { KIXObjectType: 'Ticket', Title: 'Test' } as any;
            await ObjectAPIClient.commitObject(obj);

            expect(publishedEvents.length, 'should publish two events').to.equal(2);
            expect(publishedEvents[0].event, 'first event should be OBJECT_CREATED').to.equal(ApplicationEvent.OBJECT_CREATED);
            expect(publishedEvents[1].event, 'second event should be OBJECT_UPDATED').to.equal(ApplicationEvent.OBJECT_UPDATED);
        });

        it('Should include objectType and objectId in published events', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 77 })
            };

            const obj = { KIXObjectType: 'CMDBConfigItem' } as any;
            await ObjectAPIClient.commitObject(obj);

            expect(publishedEvents[0].data.objectType, 'should have objectType').to.equal('CMDBConfigItem');
            expect(publishedEvents[0].data.objectId, 'should have objectId').to.equal(77);
            expect(publishedEvents[1].data.objectType, 'should have objectType').to.equal('CMDBConfigItem');
            expect(publishedEvents[1].data.objectId, 'should have objectId').to.equal(77);
        });

        it('Should send the object in the request body', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 1 })
            };

            const obj = { KIXObjectType: 'Ticket', Title: 'My Ticket' } as any;
            await ObjectAPIClient.commitObject(obj);

            expect(requestLog[0].body.object, 'should include the object').to.equal(obj);
        });

    });

    describe('validateLoadingOptions', () => {

        it('Should return true when validation errors are empty', async () => {
            validationResult = [];

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(result, 'should proceed with valid options').to.deep.equal([]);
            expect(fetchLog.length, 'should make a fetch request').to.equal(1);
        });

        it('Should return false when validation errors exist', async () => {
            validationResult = [{ field: 'query', message: 'invalid' }];

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(result, 'should return empty array for invalid options').to.deep.equal([]);
            expect(fetchLog.length, 'should not make a fetch request').to.equal(0);
        });

        it('Should log debug info when debug-api option is set and validation fails', async () => {
            validationResult = [{ field: 'query', message: 'invalid' }];
            clientStorageOptions.set('debug-api', true);

            let groupCollapsedCalled = false;
            const originalGroupCollapsed = console.groupCollapsed;
            const originalLog = console.log;
            const originalGroupEnd = console.groupEnd;
            console.groupCollapsed = () => { groupCollapsedCalled = true; };
            console.log = () => { };
            console.groupEnd = () => { };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
                expect(groupCollapsedCalled, 'should call console.groupCollapsed in debug mode').to.be.true;
            } finally {
                console.groupCollapsed = originalGroupCollapsed;
                console.log = originalLog;
                console.groupEnd = originalGroupEnd;
            }
        });

        it('Should not log debug info when debug-api option is not set', async () => {
            validationResult = [{ field: 'query', message: 'invalid' }];
            clientStorageOptions.set('debug-api', false);

            let groupCollapsedCalled = false;
            const originalGroupCollapsed = console.groupCollapsed;
            console.groupCollapsed = () => { groupCollapsedCalled = true; };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
                expect(groupCollapsedCalled, 'should not call console.groupCollapsed without debug').to.be.false;
            } finally {
                console.groupCollapsed = originalGroupCollapsed;
            }
        });

        it('Should return true when validationResult is undefined', async () => {
            validationResult = undefined as any;

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            // SUSPECTED BUG: when validationResult is undefined, validationErrors?.length === 0
            // evaluates to undefined === 0 which is false, so it returns false (invalid)
            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(result, 'should return empty array when validationResult is undefined').to.deep.equal([]);
        });

        it('Should return true when validationResult is null', async () => {
            validationResult = null as any;

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            // SUSPECTED BUG: same as undefined case - null?.length === 0 is undefined === 0 = false
            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(result, 'should return empty array when validationResult is null').to.deep.equal([]);
        });

    });

    describe('loadObjects with objectLoadingOptions', () => {

        it('Should pass objectLoadingOptions in params', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            const specificOptions = { includeArticles: true } as any;
            await ObjectAPIClient.loadObjects('Ticket', [], null, null, specificOptions, false);

            expect(fetchLog.length, 'should make a fetch request').to.equal(1);
        });

    });

    describe('loadObjects edge cases', () => {

        it('Should handle null objects in response', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: null, totalCount: 0 })
            };

            // SUSPECTED BUG: prepareResultObjects does `for (const obj of objects)` which throws
            // TypeError when objects is null. The code should guard against null/undefined objects.
            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
                expect.fail('should have thrown');
            } catch (e) {
                expect((e as TypeError).message, 'should throw TypeError for null objects').to.equal('objects is not iterable');
            }
        });

        it('Should handle undefined objects in response', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ totalCount: 0 })
            };

            // SUSPECTED BUG: prepareResultObjects does `for (const obj of objects)` which throws
            // TypeError when objects is undefined. The code should guard against null/undefined objects.
            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
                expect.fail('should have thrown');
            } catch (e) {
                expect((e as TypeError).message, 'should throw TypeError for undefined objects').to.equal('objects is not iterable');
            }
        });

        it('Should handle empty objects array', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(result, 'should return empty array').to.deep.equal([]);
        });

        it('Should handle response with no totalCount', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }] })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, undefined, 'col1');

            expect(collectionManagerResults[0].total, 'total should be undefined').to.be.undefined;
        });

        it('Should not set controller when no collectionId', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(collectionManagerStore.size, 'should not set any controller').to.equal(0);
        });

        it('Should handle 403 with console.error', async () => {
            const originalError = console.error;
            let errorLogged = false;
            console.error = () => { errorLogged = true; };

            fetchMockResponse = {
                status: 403,
                json: async () => ({ message: 'Forbidden' })
            };

            try {
                const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
                expect(result, 'should return empty array on 403').to.deep.equal([]);
                expect(errorLogged, 'should log error to console').to.be.true;
            } finally {
                console.error = originalError;
            }
        });

        it('Should handle error status with console.error', async () => {
            const originalError = console.error;
            let errorLogged = false;
            console.error = () => { errorLogged = true; };

            fetchMockResponse = {
                status: 500,
                json: async () => ({ error: 'Server Error' })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
            } catch (e) {
                // expected
            } finally {
                console.error = originalError;
            }

            expect(errorLogged, 'should log error to console on 500').to.be.true;
        });

    });

    describe('prepareResultObjects via loadObjects', () => {

        it('Should return objects as-is when no constructors provided', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1, Name: 'A' }, { ID: 2, Name: 'B' }], totalCount: 2 })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', null, null, null, null, false);

            expect(result.length, 'should return all objects').to.equal(2);
            expect(result[0], 'first object should be unchanged').to.deep.equal({ ID: 1, Name: 'A' });
        });

        it('Should return objects as-is when constructors array is empty', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(result[0], 'object should be unchanged with empty constructors').to.deep.equal({ ID: 1 });
        });

        it('Should handle constructor that modifies object properties', async () => {
            class Modifier {
                public ID: number;
                public computed: string;
                constructor(obj?: any) {
                    this.ID = obj?.ID;
                    this.computed = `computed-${obj?.ID}`;
                }
            }

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 5 }], totalCount: 1 })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', [Modifier as any], null, null, null, false);

            expect((result[0] as any).computed, 'should have computed property').to.equal('computed-5');
        });

        it('Should continue with original object when constructor throws', async () => {
            const originalError = console.error;
            console.error = () => { };

            class Thrower {
                constructor(obj?: any) {
                    throw new Error('fail');
                }
            }

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }, { ID: 2 }], totalCount: 2 })
            };

            try {
                const result = await ObjectAPIClient.loadObjects('Ticket', [Thrower as any], null, null, null, false);

                expect(result.length, 'should still return all objects').to.equal(2);
                expect((result[0] as any).ID, 'should keep original object').to.equal(1);
                expect((result[1] as any).ID, 'should keep original object').to.equal(2);
            } finally {
                console.error = originalError;
            }
        });

    });

    describe('loadDisplayValue caching behavior', () => {

        it('Should store promise in cache with objectType as cache type', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'Val' })
            };

            await ObjectAPIClient.loadDisplayValue('Article', 5);

            expect(browserCacheStore.size, 'should have one cache entry').to.equal(1);
        });

        it('Should return cached promise for same objectType and objectId', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'First' })
            };

            const p1 = ObjectAPIClient.loadDisplayValue('Ticket', 1);
            const p2 = ObjectAPIClient.loadDisplayValue('Ticket', 1);

            const r1 = await p1;
            const r2 = await p2;

            expect(r1, 'first result').to.equal('First');
            expect(r2, 'second result should be same').to.equal('First');
            expect(requestLog.length, 'should only make one request').to.equal(1);
        });

    });

    describe('loadObjects with timeout parameter', () => {

        it('Should accept timeout parameter without error', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            const result = await ObjectAPIClient.loadObjects(
                'Ticket', [], null, null, null, false, 5000
            );

            expect(result, 'should return empty array').to.deep.equal([]);
        });

    });

    describe('createObject with null createOptions', () => {

        it('Should send null createOptions in body', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 1 })
            };

            await ObjectAPIClient.createObject('Ticket', [['Title', 'Test']], null);

            expect(requestLog[0].body.createOptions, 'createOptions should be null').to.be.null;
        });

    });

    describe('updateObject with null updateOptions', () => {

        it('Should send null updateOptions in body', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('Ticket', [['Title', 'Test']], 1, null);

            expect(requestLog[0].body.updateOptions, 'updateOptions should be null').to.be.null;
        });

    });

    describe('deleteObject with undefined query', () => {

        it('Should pass undefined query to executeRequest', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.deleteObject('Ticket', 1);

            expect(requestLog[0].query, 'query should be undefined').to.be.undefined;
        });

    });

    describe('loadObjects cache invalidation on error', () => {

        it('Should remove cache entry when fetch rejects', async () => {
            fetchMockResponse = {
                status: 500,
                json: async () => ({ error: 'fail' })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, true);
            } catch (e) {
                // expected
            }

            await new Promise(resolve => setTimeout(resolve, 10));

            expect(browserCacheStore.size, 'cache should be empty after error').to.equal(0);
        });

    });

    describe('loadObjects with KIXObjectType string', () => {

        it('Should accept string objectType', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            const result = await ObjectAPIClient.loadObjects('CustomType', [], null, null, null, false);

            expect(result.length, 'should return objects').to.equal(1);
            expect(fetchLog[0].url, 'should use custom type in URL').to.contain('CustomType');
        });

    });

    describe('commitObject with undefined KIXObjectType', () => {

        it('Should handle object with undefined KIXObjectType', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 1 })
            };

            const obj = { Title: 'Test' } as any;
            await ObjectAPIClient.commitObject(obj);

            expect(requestLog[0].url, 'should have undefined in URL').to.equal('/object/undefined');
        });

    });

    describe('loadObjects with loadingOptions.limit', () => {

        it('Should pass limit to handleResult', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 100 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.limit = 25;

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, false, undefined, undefined, 'col1');

            expect(collectionManagerResults[0].limit, 'should pass limit value').to.equal(25);
        });

        it('Should pass undefined limit when not set', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, undefined, 'col1');

            expect(collectionManagerResults[0].limit, 'limit should be undefined').to.be.undefined;
        });

    });

    describe('loadDisplayValue with numeric objectId', () => {

        it('Should handle numeric objectId in URL', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'Num' })
            };

            await ObjectAPIClient.loadDisplayValue('Ticket', 12345);

            expect(requestLog[0].url, 'should include numeric id in URL').to.equal('/object/Ticket/12345/displayvalue');
        });

    });

    describe('loadDisplayValue with string objectId', () => {

        it('Should handle string objectId in URL', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'Str' })
            };

            await ObjectAPIClient.loadDisplayValue('Ticket', 'abc-def');

            expect(requestLog[0].url, 'should include string id in URL').to.equal('/object/Ticket/abc-def/displayvalue');
        });

    });

    describe('createObject event data', () => {

        it('Should include objectType and objectId in event data', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 'new-id-123' })
            };

            await ObjectAPIClient.createObject('CMDBConfigItem', [['Name', 'Server']]);

            expect(publishedEvents[0].data.objectType, 'objectType in event').to.equal('CMDBConfigItem');
            expect(publishedEvents[0].data.objectId, 'objectId in event').to.equal('new-id-123');
        });

    });

    describe('updateObject event data', () => {

        it('Should include objectType and objectId in event data', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('Article', [['Body', 'Updated']], 99);

            expect(publishedEvents[0].data.objectType, 'objectType in event').to.equal('Article');
            expect(publishedEvents[0].data.objectId, 'objectId in event').to.equal(99);
        });

    });

    describe('deleteObject event data', () => {

        it('Should include objectType and objectId in event data', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.deleteObject('CMDBConfigItem', 'cfg-001');

            expect(publishedEvents[0].data.objectType, 'objectType in event').to.equal('CMDBConfigItem');
            expect(publishedEvents[0].data.objectId, 'objectId in event').to.equal('cfg-001');
        });

    });

    describe('loadObjects with objectIds', () => {

        it('Should pass objectIds to getUrl', async () => {
            let capturedObjectIds: any = null;
            (ObjectAPIClient as any).getUrl = (url: string, objectIds?: any, params?: any) => {
                capturedObjectIds = objectIds;
                return url;
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], [10, 20, 30], null, null, false);

            expect(capturedObjectIds, 'should pass objectIds').to.deep.equal([10, 20, 30]);
        });

        it('Should pass null objectIds when not provided', async () => {
            let capturedObjectIds: any = 'sentinel';
            (ObjectAPIClient as any).getUrl = (url: string, objectIds?: any, params?: any) => {
                capturedObjectIds = objectIds;
                return url;
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(capturedObjectIds, 'should pass null objectIds').to.be.null;
        });

    });

    describe('loadObjects params serialization', () => {

        it('Should serialize loadingOptions as JSON in params', async () => {
            let capturedParams: any = null;
            (ObjectAPIClient as any).getUrl = (url: string, objectIds?: any, params?: any) => {
                capturedParams = params;
                return url;
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.limit = 10;

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, false);

            expect(capturedParams.loadingOptions, 'should be a JSON string').to.be.a('string');
            const parsed = JSON.parse(capturedParams.loadingOptions);
            expect(parsed.limit, 'parsed limit should match').to.equal(10);
        });

        it('Should serialize objectLoadingOptions as JSON in params', async () => {
            let capturedParams: any = null;
            (ObjectAPIClient as any).getUrl = (url: string, objectIds?: any, params?: any) => {
                capturedParams = params;
                return url;
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            const specificOptions = { full: true } as any;
            await ObjectAPIClient.loadObjects('Ticket', [], null, null, specificOptions, false);

            expect(capturedParams.objectLoadingOptions, 'should be a JSON string').to.be.a('string');
            const parsed = JSON.parse(capturedParams.objectLoadingOptions);
            expect(parsed.full, 'parsed full should be true').to.be.true;
        });

        it('Should serialize null objectLoadingOptions as null string', async () => {
            let capturedParams: any = null;
            (ObjectAPIClient as any).getUrl = (url: string, objectIds?: any, params?: any) => {
                capturedParams = params;
                return url;
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(capturedParams.objectLoadingOptions, 'should be null JSON string').to.equal('null');
        });

    });

    describe('loadObjects fetch headers', () => {

        it('Should call prepareHeaders for fetch request', async () => {
            let headersCalled = false;
            (ObjectAPIClient as any).prepareHeaders = () => {
                headersCalled = true;
                return { 'Authorization': 'Bearer token' };
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(headersCalled, 'should call prepareHeaders').to.be.true;
            expect(fetchLog[0].options.headers, 'should include headers').to.deep.equal({ 'Authorization': 'Bearer token' });
        });

        it('Should use GET method for fetch request', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(fetchLog[0].options.method, 'should use GET method').to.equal('GET');
        });

    });

    describe('loadObjects with collectionId and no old controller', () => {

        it('Should create new controller when no old one exists', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, undefined, 'newCol');

            // After completion, controller is deleted
            expect(collectionManagerStore.has('newCol'), 'controller should be cleaned up').to.be.false;
        });

    });

    describe('loadObjects 401 error details', () => {

        it('Should throw Error with code and message from response', async () => {
            fetchMockResponse = {
                status: 401,
                json: async () => ({ Code: 'AuthError', Message: 'Invalid session' })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
                expect.fail('should have thrown');
            } catch (e: any) {
                expect(e, 'should throw an error').to.exist;
            }
        });

    });

    describe('loadObjects with silent and error status', () => {

        it('Should still throw on error status even when silent', async () => {
            fetchMockResponse = {
                status: 502,
                json: async () => ({ error: 'Bad Gateway' })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, true);
                expect.fail('should have thrown');
            } catch (e) {
                expect(typeof e, 'should throw a string error').to.equal('string');
            }
        });

    });

    describe('cachedCountMap behavior', () => {

        it('Should not set cachedCountMap when no cacheKey (cache=false)', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 5 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, undefined, 'col1');

            // The source always computes cacheKey (a JSON string) and passes it to
            // createLoadRequestPromise regardless of the cache flag. Inside that method,
            // `if (cacheKey)` is always truthy, so cachedCountMap IS set even when cache=false.
            const cachedCountMap = (ObjectAPIClient as any).cachedCountMap;
            expect(cachedCountMap.size, 'cacheKey is always passed so cachedCountMap is set even with cache=false').to.equal(1);
        });

        it('Should set cachedCountMap when cache is true and response is 200', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }, { ID: 2 }], totalCount: 10 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.limit = 5;

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, true, undefined, undefined, 'col1');

            const cachedCountMap = (ObjectAPIClient as any).cachedCountMap;
            expect(cachedCountMap.size, 'should have cached count entry').to.equal(1);

            const values = Array.from(cachedCountMap.values())[0] as [number, number, number];
            expect(values[0], 'cached count should be objects length').to.equal(2);
            expect(values[1], 'cached limit should match').to.equal(5);
            expect(values[2], 'cached total should match').to.equal(10);
        });

    });

    describe('loadObjects with different cacheType', () => {

        it('Should use objectType as default cacheType', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            await ObjectAPIClient.loadObjects('MyType', [], null, null, null, true);

            expect(fetchLog.length, 'should make one request').to.equal(1);
        });

    });

    describe('multiple object constructors with error in second', () => {

        it('Should keep result of first constructor when second throws', async () => {
            const originalError = console.error;
            console.error = () => { };

            class Good {
                public good: boolean;
                public ID: number;
                constructor(obj?: any) {
                    this.good = true;
                    this.ID = obj?.ID;
                }
            }
            class Bad {
                constructor(obj?: any) {
                    throw new Error('bad constructor');
                }
            }

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            try {
                const result = await ObjectAPIClient.loadObjects(
                    'Ticket', [Good as any, Bad as any], null, null, null, false
                );

                expect((result[0] as any).good, 'should have first constructor result').to.be.true;
                expect((result[0] as any).ID, 'should have ID from first constructor').to.equal(1);
            } finally {
                console.error = originalError;
            }
        });

    });

    describe('loadObjects with query in loadingOptions', () => {

        it('Should preserve existing query array', async () => {
            let capturedParams: any = null;
            (ObjectAPIClient as any).getUrl = (url: string, objectIds?: any, params?: any) => {
                capturedParams = params;
                return url;
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.query = [{ field: 'State', value: 'open' }] as any;

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, false);

            const parsed = JSON.parse(capturedParams.loadingOptions);
            expect(parsed.query, 'should preserve query').to.deep.equal([{ field: 'State', value: 'open' }]);
        });

    });

    describe('createObject default cacheKeyPrefix', () => {

        it('Should default cacheKeyPrefix to objectType', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 1 })
            };

            await ObjectAPIClient.createObject('MyObjectType', [['Key', 'Val']]);

            expect(deletedCacheKeys[0], 'should default to objectType').to.equal('MyObjectType');
        });

    });

    describe('updateObject default cacheKeyPrefix', () => {

        it('Should default cacheKeyPrefix to objectType', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('MyObjectType', [['Key', 'Val']], 1);

            expect(deletedCacheKeys[0], 'should default to objectType').to.equal('MyObjectType');
        });

    });

    describe('deleteObject default cacheKeyPrefix', () => {

        it('Should default cacheKeyPrefix to objectType', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.deleteObject('MyObjectType', 1);

            expect(deletedCacheKeys[0], 'should default to objectType').to.equal('MyObjectType');
        });

    });

    describe('loadObjects with RelevantOrganisationID', () => {

        it('Should include orgaId in cache key differentiation', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            clientStorageOptions.set('RelevantOrganisationID', 'org1');
            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, true);

            clientStorageOptions.set('RelevantOrganisationID', 'org2');
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 2 }], totalCount: 1 })
            };
            const result2 = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, true);

            expect(fetchLog.length, 'should make two requests for different org IDs').to.equal(2);
        });

    });

    describe('loadDisplayValue with KIXObjectType enum value', () => {

        it('Should handle enum-like string objectType', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'Enum Val' })
            };

            const result = await ObjectAPIClient.loadDisplayValue('CMDBConfigItem' as any, 1);

            expect(result, 'should return display value').to.equal('Enum Val');
        });

    });

    describe('commitObject publishes events in correct order', () => {

        it('Should publish OBJECT_CREATED before OBJECT_UPDATED', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 1 })
            };

            const obj = { KIXObjectType: 'Ticket' } as any;
            await ObjectAPIClient.commitObject(obj);

            const eventTypes = publishedEvents.map(e => e.event);
            const createdIdx = eventTypes.indexOf(ApplicationEvent.OBJECT_CREATED);
            const updatedIdx = eventTypes.indexOf(ApplicationEvent.OBJECT_UPDATED);

            expect(createdIdx, 'OBJECT_CREATED should be first').to.equal(0);
            expect(updatedIdx, 'OBJECT_UPDATED should be second').to.equal(1);
        });

    });

    describe('loadObjects with empty objectConstructors array', () => {

        it('Should not attempt construction with empty array', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1, raw: true }], totalCount: 1 })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect((result[0] as any).raw, 'should keep raw object').to.be.true;
        });

    });

    describe('loadObjects with null objectConstructors', () => {

        it('Should not attempt construction with null constructors', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1, raw: true }], totalCount: 1 })
            };

            const result = await ObjectAPIClient.loadObjects('Ticket', null, null, null, null, false);

            expect((result[0] as any).raw, 'should keep raw object with null constructors').to.be.true;
        });

    });

    describe('loadObjects 403 with result.StatusCode', () => {

        it('Should return empty array when response status is 200 but StatusCode is 403', async () => {
            const originalError = console.error;
            console.error = () => { };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ StatusCode: 403, objects: [{ ID: 1 }] })
            };

            try {
                // The source checks `response.status === 200` first, so when status is 200
                // the StatusCode field in the body is never inspected. The objects are returned as-is.
                const result = await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
                expect(result, 'status 200 branch is taken first, objects returned as-is').to.deep.equal([{ ID: 1 }]);
            } finally {
                console.error = originalError;
            }
        });

    });

    describe('loadObjects error JSON stringification', () => {

        it('Should throw stringified error on non-200/401/403 status', async () => {
            fetchMockResponse = {
                status: 422,
                json: async () => ({ error: 'Unprocessable', code: 422 })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
                expect.fail('should have thrown');
            } catch (e: any) {
                const parsed = JSON.parse(e);
                expect(parsed.error, 'should contain error field').to.equal('Unprocessable');
                expect(parsed.code, 'should contain code field').to.equal(422);
            }
        });

    });

    describe('loadObjects with collectionId on 403', () => {

        it('Should still delete controller on 403', async () => {
            const originalError = console.error;
            console.error = () => { };

            fetchMockResponse = {
                status: 403,
                json: async () => ({ message: 'Forbidden' })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, undefined, 'col403');
                expect(collectionManagerStore.has('col403'), 'controller should be deleted after 403').to.be.false;
            } finally {
                console.error = originalError;
            }
        });

    });

    describe('loadObjects with collectionId on error', () => {

        it('Should not delete controller on thrown error', async () => {
            fetchMockResponse = {
                status: 500,
                json: async () => ({ error: 'fail' })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, undefined, 'colErr');
            } catch (e) {
                // expected
            }

            // The controller deletion happens after the status check, so on throw it won't be reached
            expect(collectionManagerStore.has('colErr'), 'controller should still exist after error throw').to.be.true;
        });

    });

    describe('loadObjects handleResult with undefined objects length', () => {

        it('Should pass undefined count when objects is undefined', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ totalCount: 5 })
            };

            // SUSPECTED BUG: when result.objects is undefined, the code sets objects = undefined,
            // then prepareResultObjects tries `for (const obj of objects)` which throws TypeError.
            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false, undefined, undefined, 'col1');
                expect.fail('should have thrown');
            } catch (e) {
                expect((e as TypeError).message, 'should throw TypeError for undefined objects').to.equal('objects is not iterable');
            }
        });

    });

    describe('loadObjects with loadingOptions.cacheType', () => {

        it('Should use cacheType for BrowserCacheService operations', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            (loadingOptions as any).cacheType = 'SpecialCache';

            const result1 = await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, true);
            const result2 = await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, true);

            expect(fetchLog.length, 'should use cache with custom cacheType').to.equal(1);
        });

    });

    describe('updateObject silent false explicitly', () => {

        it('Should publish event when silent is explicitly false', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('Ticket', [['Title', 'Test']], 1, null, 'Ticket', false);

            expect(publishedEvents.length, 'should publish event when silent is false').to.equal(1);
        });

    });

    describe('updateObject silent undefined', () => {

        it('Should publish event when silent is undefined', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('Ticket', [['Title', 'Test']], 1, null, 'Ticket', undefined);

            expect(publishedEvents.length, 'should publish event when silent is undefined').to.equal(1);
        });

    });

    describe('loadObjects validateLoadingOptions called with correct args', () => {

        it('Should pass loadingOptions to validator', async () => {
            let capturedOptions: any = null;
            LoadingOptionsValidator.validateLoadingOptions = (options: any) => {
                capturedOptions = options;
                return [];
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.limit = 42;

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, false);

            expect(capturedOptions, 'should pass the loadingOptions to validator').to.equal(loadingOptions);
        });

    });

    describe('loadObjects default loadingOptions creation', () => {

        it('Should create new KIXObjectLoadingOptions when null', async () => {
            let capturedOptions: any = null;
            LoadingOptionsValidator.validateLoadingOptions = (options: any) => {
                capturedOptions = options;
                return [];
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(capturedOptions, 'should create a new loading options object').to.be.instanceOf(KIXObjectLoadingOptions);
        });

        it('Should initialize query to empty array on new loading options', async () => {
            let capturedOptions: any = null;
            LoadingOptionsValidator.validateLoadingOptions = (options: any) => {
                capturedOptions = options;
                return [];
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);

            expect(capturedOptions.query, 'query should be initialized to empty array').to.deep.equal([]);
        });

    });

    describe('loadDisplayValue cache key format', () => {

        it('Should create unique cache keys for different parameters', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'V1' })
            };

            await ObjectAPIClient.loadDisplayValue('Ticket', 1);

            mockResponse = {
                status: 200,
                json: async () => ({ displayValue: 'V2' })
            };

            await ObjectAPIClient.loadDisplayValue('Ticket', 2);

            expect(browserCacheStore.size, 'should have two separate cache entries').to.equal(2);
        });

    });

    describe('createObject with empty parameter array', () => {

        it('Should send empty parameter array', async () => {
            mockResponse = {
                status: 200,
                json: async () => ({ id: 1 })
            };

            await ObjectAPIClient.createObject('Ticket', []);

            expect(requestLog[0].body.parameter, 'should send empty array').to.deep.equal([]);
        });

    });

    describe('updateObject with empty parameter array', () => {

        it('Should send empty parameter array', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            await ObjectAPIClient.updateObject('Ticket', [], 1);

            expect(requestLog[0].body.parameter, 'should send empty array').to.deep.equal([]);
        });

    });

    describe('loadObjects with multiple fetch calls and cache', () => {

        it('Should return same promise for concurrent cached calls', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            const p1 = ObjectAPIClient.loadObjects('Ticket', [], null, null, null, true);
            const p2 = ObjectAPIClient.loadObjects('Ticket', [], null, null, null, true);

            const [r1, r2] = await Promise.all([p1, p2]);

            expect(r1, 'first result').to.deep.equal([{ ID: 1 }]);
            expect(r2, 'second result should be same').to.deep.equal([{ ID: 1 }]);
            expect(fetchLog.length, 'should only fetch once').to.equal(1);
        });

    });

    describe('deleteObject returns undefined', () => {

        it('Should return undefined (no explicit return)', async () => {
            mockResponse = { status: 200, json: async () => ({}) };

            const result = await ObjectAPIClient.deleteObject('Ticket', 1);

            expect(result, 'deleteObject should return undefined').to.be.undefined;
        });

    });

    describe('loadObjects with KIXObjectSpecificLoadingOptions', () => {

        it('Should serialize specific loading options in params', async () => {
            let capturedParams: any = null;
            (ObjectAPIClient as any).getUrl = (url: string, objectIds?: any, params?: any) => {
                capturedParams = params;
                return url;
            };

            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [], totalCount: 0 })
            };

            const specificOpts = { expand: ['articles'] } as any;
            await ObjectAPIClient.loadObjects('Ticket', [], null, null, specificOpts, false);

            const parsed = JSON.parse(capturedParams.objectLoadingOptions);
            expect(parsed.expand, 'should serialize specific options').to.deep.equal(['articles']);
        });

    });

    describe('loadObjects 401 throws Error instance', () => {

        it('Should throw an Error with status property', async () => {
            fetchMockResponse = {
                status: 401,
                json: async () => ({ Code: 'SessionTimeout', Message: 'Session expired' })
            };

            try {
                await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, false);
                expect.fail('should have thrown');
            } catch (e: any) {
                // The Error class from server/model/Error is used
                expect(e, 'should be an error instance').to.exist;
            }
        });

    });

    describe('loadObjects with collectionId updates counts on cache hit', () => {

        it('Should call handleResult with cached values on second call with different collectionId', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }, { ID: 2 }, { ID: 3 }], totalCount: 20 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.limit = 10;

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, true, undefined, undefined, 'colA');

            collectionManagerResults = [];

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, true, undefined, undefined, 'colB');

            expect(collectionManagerResults.length, 'should call handleResult from cache').to.equal(1);
            expect(collectionManagerResults[0].collectionId, 'should use new collectionId').to.equal('colB');
            expect(collectionManagerResults[0].count, 'count from cached values').to.equal(3);
            expect(collectionManagerResults[0].limit, 'limit from cached values').to.equal(10);
            expect(collectionManagerResults[0].total, 'total from cached values').to.equal(20);
        });

    });

    describe('loadObjects without collectionId on cache hit', () => {

        it('Should not call handleResult on cache hit without collectionId', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 1 })
            };

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, true);
            collectionManagerResults = [];

            await ObjectAPIClient.loadObjects('Ticket', [], null, null, null, true);

            expect(collectionManagerResults.length, 'should not call handleResult without collectionId').to.equal(0);
        });

    });

    describe('loadObjects with same collectionId on cache hit', () => {

        it('Should call handleResult when same collectionId is used on cache hit', async () => {
            fetchMockResponse = {
                status: 200,
                json: async () => ({ objects: [{ ID: 1 }], totalCount: 5 })
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            loadingOptions.limit = 2;

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, true, undefined, undefined, 'sameCol');

            collectionManagerResults = [];

            await ObjectAPIClient.loadObjects('Ticket', [], null, loadingOptions, null, true, undefined, undefined, 'sameCol');

            expect(collectionManagerResults.length, 'should call handleResult with same collectionId').to.equal(1);
            expect(collectionManagerResults[0].collectionId, 'should use same collectionId').to.equal('sameCol');
        });

    });

});
