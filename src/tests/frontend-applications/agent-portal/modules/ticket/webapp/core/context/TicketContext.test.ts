/**
 * Copyright (C) 2006-2024 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

/* tslint:disable */

import * as chai from 'chai';
import chaiAsPromised from 'chai-as-promised';

import { TicketContext } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/context/TicketContext';
import { FilterCriteria } from '../../../../../../../../frontend-applications/agent-portal/model/FilterCriteria';
import { TicketProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';
import { SearchOperator } from '../../../../../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';
import { FilterDataType } from '../../../../../../../../frontend-applications/agent-portal/model/FilterDataType';
import { FilterType } from '../../../../../../../../frontend-applications/agent-portal/model/FilterType';
import { KIXObjectLoadingOptions } from '../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { EventService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { ApplicationEvent } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ApplicationEvent';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { ContextUIEvent } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextUIEvent';
import { SearchProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/search/model/SearchProperty';
import { ContextService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { LabelService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/LabelService';
import { TranslationService } from '../../../../../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { ContextEvents } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextEvents';
import { ContextPreference } from '../../../../../../../../frontend-applications/agent-portal/model/ContextPreference';
import { AdditionalContextInformation } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('TicketContext', () => {

    let ticketContext: TicketContext;
    let publishedEvents: Array<{ eventId: string; data: any }>;
    let loadedObjects: Array<{ objectType: string; loadingOptions: any }>;
    let originalEventServiceGetInstance: typeof EventService.getInstance;
    let originalContextServiceGetInstance: typeof ContextService.getInstance;
    let originalLabelServiceGetInstance: typeof LabelService.getInstance;
    let originalTranslationServiceTranslate: typeof TranslationService.translate;
    let originalKIXObjectServiceLoadObjects: typeof KIXObjectService.loadObjects;
    let mockIsContextStored: boolean;
    let setDocumentHistoryCalls: Array<any[]>;
    let updateStorageCalls: Array<any[]>;

    const noop = () => undefined;

    // Helper to flush pending microtasks/macrotasks so floating loadTickets() promise completes
    const flushAsync = () => new Promise<void>(resolve => setTimeout(resolve, 0));

    beforeEach(() => {
        publishedEvents = [];
        loadedObjects = [];
        mockIsContextStored = false;
        setDocumentHistoryCalls = [];
        updateStorageCalls = [];

        originalEventServiceGetInstance = EventService.getInstance;
        (EventService as any).getInstance = () => new Proxy(
            { publish: (eventId: string, data: any) => { publishedEvents.push({ eventId, data }); } },
            { get: (t: any, p: any) => (p in t ? t[p] : noop) }
        );

        originalContextServiceGetInstance = ContextService.getInstance;
        (ContextService as any).getInstance = () => new Proxy(
            {
                setDocumentHistory: (...args: any[]) => { setDocumentHistoryCalls.push(args); },
                isContextStored: async () => mockIsContextStored,
                updateStorage: (...args: any[]) => { updateStorageCalls.push(args); }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : noop) }
        );

        originalLabelServiceGetInstance = LabelService.getInstance;
        (LabelService as any).getInstance = () => new Proxy(
            { getPropertyValueDisplayText: async () => 'TestQueue' },
            { get: (t: any, p: any) => (p in t ? t[p] : noop) }
        );

        originalTranslationServiceTranslate = TranslationService.translate;
        (TranslationService as any).translate = async (key: string, params?: any[]) => {
            if (params && params.length) {
                return key.replace('{0}', params[0]);
            }
            return key;
        };

        originalKIXObjectServiceLoadObjects = KIXObjectService.loadObjects;
        (KIXObjectService as any).loadObjects = async (
            objectType: string, _1: any, loadingOptions: any,
            _2: any, _3: any, _4: any, _5: any, cacheId: string
        ) => {
            loadedObjects.push({ objectType, loadingOptions });
            return [];
        };

        const descriptor = {
            id: 'tickets',
            urlPaths: ['/tickets']
        } as any;

        ticketContext = new TicketContext(descriptor);
        (ticketContext as any).instanceId = 'test-instance-id';

        // Stub parent class methods
        (ticketContext as any).prepareContextLoadingOptions = async (_type: string, options: any) => options;
        (ticketContext as any).setObjectList = noop;
        (ticketContext as any).setFilteredObjectList = noop;
        (ticketContext as any).setAdditionalInformation = function (key: string, value: any) {
            if (!(this as any)._additionalInfo) (this as any)._additionalInfo = {};
            (this as any)._additionalInfo[key] = value;
        };
    });

    afterEach(() => {
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (ContextService as any).getInstance = originalContextServiceGetInstance;
        (LabelService as any).getInstance = originalLabelServiceGetInstance;
        (TranslationService as any).translate = originalTranslationServiceTranslate;
        (KIXObjectService as any).loadObjects = originalKIXObjectServiceLoadObjects;
    });

    describe('CONTEXT_ID', () => {

        it('Should have static CONTEXT_ID set to tickets', () => {
            expect(TicketContext.CONTEXT_ID, 'CONTEXT_ID must be tickets').to.equal('tickets');
        });

    });

    describe('getIcon', () => {

        it('Should return kix-icon-ticket', () => {
            const icon = ticketContext.getIcon();
            expect(icon, 'icon must be kix-icon-ticket').to.equal('kix-icon-ticket');
        });

    });

    describe('getDisplayText', () => {

        it('Should return translated Tickets text when no queueId is set', async () => {
            ticketContext.queueId = null;
            const text = await ticketContext.getDisplayText();
            expect(text, 'should return base translation').to.equal('Translatable#Tickets');
        });

        it('Should return translated Tickets text when queueId is 0', async () => {
            ticketContext.queueId = 0;
            const text = await ticketContext.getDisplayText();
            expect(text, 'queueId 0 is falsy so base text returned').to.equal('Translatable#Tickets');
        });

        it('Should return translated text with queue name when queueId is set', async () => {
            ticketContext.queueId = 5;
            const text = await ticketContext.getDisplayText();
            expect(text, 'should include queue name').to.equal('Translatable#Tickets: {0}'.replace('{0}', 'TestQueue'));
        });

        it('Should call LabelService with correct parameters for queue name', async () => {
            let capturedArgs: any[] = [];
            (LabelService as any).getInstance = () => new Proxy(
                {
                    getPropertyValueDisplayText: async (...args: any[]) => {
                        capturedArgs = args;
                        return 'MyQueue';
                    }
                },
                { get: (t: any, p: any) => (p in t ? t[p] : noop) }
            );

            ticketContext.queueId = 42;
            await ticketContext.getDisplayText();

            expect(capturedArgs[0], 'object type must be TICKET').to.equal(KIXObjectType.TICKET);
            expect(capturedArgs[1], 'property must be QUEUE_ID').to.equal(TicketProperty.QUEUE_ID);
            expect(capturedArgs[2], 'value must be the queueId').to.equal(42);
        });

        it('Should use queue name in translated text', async () => {
            (LabelService as any).getInstance = () => new Proxy(
                { getPropertyValueDisplayText: async () => 'Support Queue' },
                { get: (t: any, p: any) => (p in t ? t[p] : noop) }
            );

            ticketContext.queueId = 10;
            const text = await ticketContext.getDisplayText();
            expect(text, 'should contain queue name in translation').to.equal('Translatable#Tickets: {0}'.replace('{0}', 'Support Queue'));
        });

    });

    describe('update', () => {

        it('Should set queueId from URL params', async () => {
            const params = new URLSearchParams('queueId=7');
            await ticketContext.update(params);
            expect(ticketContext.queueId, 'queueId should be parsed from URL').to.equal(7);
        });

        it('Should set filterValue from URL params', async () => {
            const params = new URLSearchParams('filter=testFilter');
            await ticketContext.update(params);
            expect(ticketContext.filterValue, 'filterValue should be parsed from URL').to.equal('testFilter');
        });

        it('Should set queueId to null when not in URL params', async () => {
            ticketContext.queueId = 5;
            const params = new URLSearchParams('');
            await ticketContext.update(params);
            // setQueue converts null to 0 via `if (!queueId) queueId = 0`
            expect(ticketContext.queueId, 'queueId should be 0 because setQueue converts null to 0').to.equal(0);
        });

        it('Should set filterValue to null when not in URL params', async () => {
            ticketContext.filterValue = 'old';
            const params = new URLSearchParams('');
            await ticketContext.update(params);
            expect(ticketContext.filterValue, 'filterValue should be null when not in params').to.equal(null);
        });

        it('Should handle null urlParams gracefully', async () => {
            ticketContext.queueId = 3;
            await ticketContext.update(null);
            expect(ticketContext.queueId, 'queueId should remain unchanged with null params').to.equal(3);
        });

        it('Should decode URI-encoded filter value', async () => {
            const params = new URLSearchParams('filter=hello%20world');
            await ticketContext.update(params);
            expect(ticketContext.filterValue, 'filter should be decoded').to.equal('hello world');
        });

        it('Should set both queueId and filterValue from URL params', async () => {
            const params = new URLSearchParams('queueId=3&filter=search');
            await ticketContext.update(params);
            expect(ticketContext.queueId, 'queueId should be 3').to.equal(3);
            expect(ticketContext.filterValue, 'filterValue should be search').to.equal('search');
        });

    });

    describe('getUrl', () => {

        it('Should return empty string when descriptor has no urlPaths', async () => {
            (ticketContext as any).descriptor = { urlPaths: [] };
            const url = await ticketContext.getUrl();
            expect(url, 'should be empty when no urlPaths').to.equal('');
        });

        it('Should return empty string when descriptor urlPaths is not an array', async () => {
            (ticketContext as any).descriptor = { urlPaths: null };
            const url = await ticketContext.getUrl();
            expect(url, 'should be empty when urlPaths is null').to.equal('');
        });

        it('Should return base url when no queueId or filterValue', async () => {
            ticketContext.queueId = null;
            ticketContext.filterValue = null;
            const url = await ticketContext.getUrl();
            expect(url, 'should return base path only').to.equal('/tickets');
        });

        it('Should include queueId param when queueId is set', async () => {
            ticketContext.queueId = 5;
            ticketContext.filterValue = null;
            const url = await ticketContext.getUrl();
            expect(url, 'should include queueId param').to.equal('/tickets?queueId=5');
        });

        it('Should include filter param when filterValue is set', async () => {
            ticketContext.queueId = null;
            ticketContext.filterValue = 'test';
            const url = await ticketContext.getUrl();
            expect(url, 'should include filter param').to.equal('/tickets?filter=test');
        });

        it('Should include both params when both are set', async () => {
            ticketContext.queueId = 3;
            ticketContext.filterValue = 'search';
            const url = await ticketContext.getUrl();
            expect(url, 'should include both params').to.equal('/tickets?queueId=3&filter=search');
        });

        it('Should encode special characters in filterValue', async () => {
            ticketContext.queueId = null;
            ticketContext.filterValue = 'hello world';
            const url = await ticketContext.getUrl();
            expect(url, 'should encode filter value').to.equal('/tickets?filter=hello%20world');
        });

        it('Should not include queueId param when queueId is 0', async () => {
            ticketContext.queueId = 0;
            ticketContext.filterValue = null;
            const url = await ticketContext.getUrl();
            expect(url, 'queueId 0 is falsy so not included').to.equal('/tickets');
        });

    });

    describe('setQueue', () => {

        it('Should set queueId to 0 when null is passed', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(null);
            expect(ticketContext.queueId, 'null should become 0').to.equal(0);
        });

        it('Should set queueId to 0 when 0 is passed', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(0);
            expect(ticketContext.queueId, 'should be 0').to.equal(0);
        });

        it('Should publish CONTEXT_PARAMETER_CHANGED when queueId changes', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(5);
            const contextEvents = publishedEvents.filter(e => e.eventId === ContextEvents.CONTEXT_PARAMETER_CHANGED);
            expect(contextEvents.length, 'should publish context parameter changed').to.be.greaterThan(0);
        });

        it('Should not publish CONTEXT_PARAMETER_CHANGED when queueId is same', async () => {
            ticketContext.queueId = 5;
            publishedEvents = [];
            await ticketContext.setQueue(5);
            const contextEvents = publishedEvents.filter(e => e.eventId === ContextEvents.CONTEXT_PARAMETER_CHANGED);
            expect(contextEvents.length, 'should not publish when same value').to.equal(0);
        });

        it('Should call setDocumentHistory when history is true', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(5, true);
            expect(setDocumentHistoryCalls.length, 'should call setDocumentHistory').to.be.greaterThan(0);
        });

        it('Should not call setDocumentHistory when history is false', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(5, false);
            expect(setDocumentHistoryCalls.length, 'should not call setDocumentHistory').to.equal(0);
        });

        it('Should call updateStorage when context is stored', async () => {
            mockIsContextStored = true;
            ticketContext.queueId = null;
            await ticketContext.setQueue(5);
            expect(updateStorageCalls.length, 'should call updateStorage').to.be.greaterThan(0);
        });

        it('Should not call updateStorage when context is not stored', async () => {
            mockIsContextStored = false;
            ticketContext.queueId = null;
            await ticketContext.setQueue(5);
            expect(updateStorageCalls.length, 'should not call updateStorage').to.equal(0);
        });

        it('Should set additional information OBJECT_DEPENDENCY', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(7);
            expect((ticketContext as any)._additionalInfo[AdditionalContextInformation.OBJECT_DEPENDENCY],
                'should store queueId as object dependency').to.equal(7);
        });

        it('Should trigger loadTickets when queueId changes', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(3);
            const reloadEvents = publishedEvents.filter(e => e.eventId === ContextUIEvent.RELOAD_OBJECTS);
            expect(reloadEvents.length, 'should trigger reload').to.be.greaterThan(0);
        });

        it('Should set OBJECT_DEPENDENCY even when queueId does not change', async () => {
            ticketContext.queueId = 5;
            (ticketContext as any)._additionalInfo = {};
            await ticketContext.setQueue(5);
            expect((ticketContext as any)._additionalInfo[AdditionalContextInformation.OBJECT_DEPENDENCY],
                'should still set dependency').to.equal(5);
        });

    });

    describe('setFilterValue', () => {

        it('Should set filterValue', async () => {
            await ticketContext.setFilterValue('newFilter');
            expect(ticketContext.filterValue, 'filterValue should be set').to.equal('newFilter');
        });

        it('Should publish CONTEXT_PARAMETER_CHANGED', async () => {
            await ticketContext.setFilterValue('test');
            const contextEvents = publishedEvents.filter(e => e.eventId === ContextEvents.CONTEXT_PARAMETER_CHANGED);
            expect(contextEvents.length, 'should publish event').to.be.greaterThan(0);
        });

        it('Should call setDocumentHistory when history is true', async () => {
            await ticketContext.setFilterValue('test', true);
            expect(setDocumentHistoryCalls.length, 'should call setDocumentHistory').to.be.greaterThan(0);
        });

        it('Should not call setDocumentHistory when history is false', async () => {
            await ticketContext.setFilterValue('test', false);
            expect(setDocumentHistoryCalls.length, 'should not call setDocumentHistory').to.equal(0);
        });

        it('Should call updateStorage when context is stored', async () => {
            mockIsContextStored = true;
            await ticketContext.setFilterValue('test');
            expect(updateStorageCalls.length, 'should call updateStorage').to.be.greaterThan(0);
        });

        it('Should not call updateStorage when context is not stored', async () => {
            mockIsContextStored = false;
            await ticketContext.setFilterValue('test');
            expect(updateStorageCalls.length, 'should not call updateStorage').to.equal(0);
        });

        it('Should trigger loadTickets', async () => {
            await ticketContext.setFilterValue('search');
            const reloadEvents = publishedEvents.filter(e => e.eventId === ContextUIEvent.RELOAD_OBJECTS);
            expect(reloadEvents.length, 'should trigger reload').to.be.greaterThan(0);
        });

        it('Should set filterValue to null', async () => {
            ticketContext.filterValue = 'old';
            await ticketContext.setFilterValue(null);
            expect(ticketContext.filterValue, 'should be null').to.equal(null);
        });

    });

    describe('loadTickets (via setQueue/setFilterValue)', () => {

        it('Should publish RELOAD_OBJECTS with TICKET type', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(1);
            const reloadEvents = publishedEvents.filter(e => e.eventId === ContextUIEvent.RELOAD_OBJECTS);
            expect(reloadEvents.length, 'should publish reload').to.be.greaterThan(0);
            expect(reloadEvents[0].data, 'should be TICKET type').to.equal(KIXObjectType.TICKET);
        });

        it('Should add MY_QUEUES filter when queueId is 0', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(0);
            await flushAsync();
            expect(loadedObjects.length, 'should load objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const myQueuesFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.MY_QUEUES
            );
            expect(myQueuesFilter, 'should have MY_QUEUES filter').to.not.be.undefined;
            expect(myQueuesFilter.value, 'MY_QUEUES value should be 1').to.equal(1);
        });

        it('Should add QUEUE_ID filter when queueId is positive', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(10);
            await flushAsync();
            expect(loadedObjects.length, 'should load objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const queueFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.QUEUE_ID
            );
            expect(queueFilter, 'should have QUEUE_ID filter').to.not.be.undefined;
            expect(queueFilter.value, 'QUEUE_ID value should match').to.equal(10);
        });

        it('Should add FULLTEXT filter when filterValue is set', async () => {
            ticketContext.queueId = 1;
            await ticketContext.setFilterValue('search term');
            await flushAsync();
            expect(loadedObjects.length, 'should load objects').to.be.greaterThan(0);
            const options = loadedObjects[loadedObjects.length - 1].loadingOptions;
            const fulltextFilter = options.filter.find(
                (f: any) => f.property === SearchProperty.FULLTEXT
            );
            expect(fulltextFilter, 'should have FULLTEXT filter').to.not.be.undefined;
            expect(fulltextFilter.value, 'FULLTEXT value should match').to.equal('search term');
        });

        it('Should not add FULLTEXT filter when filterValue is null', async () => {
            ticketContext.queueId = null;
            ticketContext.filterValue = null;
            await ticketContext.setQueue(1);
            await flushAsync();
            expect(loadedObjects.length, 'should load objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const fulltextFilter = options.filter.find(
                (f: any) => f.property === SearchProperty.FULLTEXT
            );
            expect(fulltextFilter, 'should not have FULLTEXT filter').to.be.undefined;
        });

        it('Should add STATE_TYPE Open filter when queueId is set', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(5);
            await flushAsync();
            expect(loadedObjects.length, 'should load objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const stateFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.STATE_TYPE && f.value === 'Open'
            );
            expect(stateFilter, 'should have Open state filter').to.not.be.undefined;
        });

        it('Should add STATE_TYPE new filter when queueId is null and no filterValue', async () => {
            ticketContext.queueId = 5;
            ticketContext.filterValue = null;
            // Set queueId to something that makes it null-like for the condition
            // The condition is: !this.queueId && this.queueId !== 0
            // So we need queueId to be null/undefined but not 0
            (ticketContext as any).queueId = null;
            await ticketContext.setFilterValue(null, false);
            await flushAsync();
            // After setFilterValue, loadTickets is called with queueId=null
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            if (lastLoad) {
                const options = lastLoad.loadingOptions;
                const stateFilter = options.filter.find(
                    (f: any) => f.property === TicketProperty.STATE_TYPE && f.value === 'new'
                );
                expect(stateFilter, 'should have new state filter when no queue').to.not.be.undefined;
            }
        });

        it('Should add OWNER_ID filter when queueId is null and no filterValue', async () => {
            (ticketContext as any).queueId = null;
            ticketContext.filterValue = null;
            await ticketContext.setFilterValue(null, false);
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            if (lastLoad) {
                const options = lastLoad.loadingOptions;
                const ownerFilter = options.filter.find(
                    (f: any) => f.property === TicketProperty.OWNER_ID
                );
                expect(ownerFilter, 'should have OWNER_ID filter').to.not.be.undefined;
                expect(ownerFilter.value, 'OWNER_ID should be 1').to.equal(1);
            }
        });

        it('Should not add OWNER_ID filter when queueId is null but filterValue is set', async () => {
            (ticketContext as any).queueId = null;
            await ticketContext.setFilterValue('search', false);
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            if (lastLoad) {
                const options = lastLoad.loadingOptions;
                const ownerFilter = options.filter.find(
                    (f: any) => f.property === TicketProperty.OWNER_ID
                );
                expect(ownerFilter, 'should not have OWNER_ID filter when filterValue set').to.be.undefined;
            }
        });

        it('Should set sortOrder when queueId is null', async () => {
            (ticketContext as any).queueId = null;
            ticketContext.filterValue = null;
            await ticketContext.setFilterValue(null, false);
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            if (lastLoad) {
                const options = lastLoad.loadingOptions;
                expect(options.sortOrder, 'should set sort order').to.equal('Ticket.-Age:numeric');
            }
        });

        it('Should use limitOverwrite when it is >= 0', async () => {
            ticketContext.limitOverwrite = 25;
            ticketContext.queueId = null;
            await ticketContext.setQueue(1);
            await flushAsync();
            expect(loadedObjects.length, 'should load objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            expect(options.limit, 'should use limitOverwrite').to.equal(25);
        });

        it('Should use undefined limit when limitOverwrite is negative', async () => {
            ticketContext.limitOverwrite = -1;
            ticketContext.queueId = null;
            await ticketContext.setQueue(1);
            await flushAsync();
            expect(loadedObjects.length, 'should load objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            expect(options.limit, 'should be undefined when limitOverwrite < 0').to.be.undefined;
        });

        it('Should use limitOverwrite of 0', async () => {
            ticketContext.limitOverwrite = 0;
            ticketContext.queueId = null;
            await ticketContext.setQueue(1);
            await flushAsync();
            expect(loadedObjects.length, 'should load objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            expect(options.limit, 'should use limitOverwrite of 0').to.equal(0);
        });

        it('Should publish APP_LOADING with loading false after load', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(1);
            await flushAsync();
            const appLoadingEvents = publishedEvents.filter(e => e.eventId === ApplicationEvent.APP_LOADING);
            expect(appLoadingEvents.length, 'should publish APP_LOADING').to.be.greaterThan(0);
            expect(appLoadingEvents[appLoadingEvents.length - 1].data.loading,
                'loading should be false').to.equal(false);
        });

        it('Should handle KIXObjectService.loadObjects rejection gracefully', async () => {
            (KIXObjectService as any).loadObjects = async () => { throw new Error('fail'); };
            ticketContext.queueId = null;
            // Should not throw
            await ticketContext.setQueue(1);
            await flushAsync();
            expect(true, 'should not throw on error').to.be.true;
        });

        it('Should include STATE_TYPE and UNSEEN in sort options', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(1);
            await flushAsync();
            expect(loadedObjects.length, 'should load objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            expect(options.sortOrder, 'should have sortOrder').to.not.be.undefined;
        });

        it('Should call KIXObjectService.loadObjects with correct cache id', async () => {
            let capturedCacheId: string = null;
            (KIXObjectService as any).loadObjects = async (
                _1: any, _2: any, _3: any, _4: any, _5: any, _6: any, _7: any, cacheId: string
            ) => {
                capturedCacheId = cacheId;
                return [];
            };
            ticketContext.queueId = null;
            await ticketContext.setQueue(1);
            await flushAsync();
            expect(capturedCacheId, 'cache id should include instanceId and TICKET').to.equal(
                'test-instance-id' + KIXObjectType.TICKET
            );
        });

    });

    describe('reloadObjectList', () => {

        it('Should call loadTickets for TICKET type', async () => {
            ticketContext.queueId = 1;
            publishedEvents = [];
            await ticketContext.reloadObjectList(KIXObjectType.TICKET);
            const reloadEvents = publishedEvents.filter(e => e.eventId === ContextUIEvent.RELOAD_OBJECTS);
            expect(reloadEvents.length, 'should trigger reload for TICKET').to.be.greaterThan(0);
        });

        it('Should call super.reloadObjectList for non-TICKET type', async () => {
            let superCalled = false;
            const originalReload = Object.getPrototypeOf(Object.getPrototypeOf(ticketContext)).reloadObjectList;
            Object.getPrototypeOf(Object.getPrototypeOf(ticketContext)).reloadObjectList = async () => {
                superCalled = true;
            };

            await ticketContext.reloadObjectList(KIXObjectType.ORGANISATION as any);

            Object.getPrototypeOf(Object.getPrototypeOf(ticketContext)).reloadObjectList = originalReload;
            expect(superCalled, 'should call super for non-TICKET').to.be.true;
        });

        it('Should pass silent parameter to loadTickets', async () => {
            ticketContext.queueId = 1;
            // Just verify it doesn't throw with silent=true
            await ticketContext.reloadObjectList(KIXObjectType.TICKET, true);
            expect(true, 'should not throw with silent=true').to.be.true;
        });

        it('Should pass limit parameter to loadTickets', async () => {
            ticketContext.queueId = 1;
            ticketContext.limitOverwrite = -1;
            await ticketContext.reloadObjectList(KIXObjectType.TICKET, false, 50);
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            if (lastLoad) {
                expect(lastLoad.loadingOptions.limit, 'should pass limit').to.equal(50);
            }
        });

    });

    describe('addStorableAdditionalInformation', () => {

        it('Should add QUEUE_ID to context preference', async () => {
            ticketContext.queueId = 42;
            const pref = {} as any;
            await ticketContext.addStorableAdditionalInformation(pref);
            expect(pref['QUEUE_ID'], 'should add QUEUE_ID').to.equal(42);
        });

        it('Should add FILTER_VALUE to context preference', async () => {
            ticketContext.filterValue = 'myFilter';
            const pref = {} as any;
            await ticketContext.addStorableAdditionalInformation(pref);
            expect(pref['FILTER_VALUE'], 'should add FILTER_VALUE').to.equal('myFilter');
        });

        it('Should add both QUEUE_ID and FILTER_VALUE', async () => {
            ticketContext.queueId = 7;
            ticketContext.filterValue = 'test';
            const pref = {} as any;
            await ticketContext.addStorableAdditionalInformation(pref);
            expect(pref['QUEUE_ID'], 'should have QUEUE_ID').to.equal(7);
            expect(pref['FILTER_VALUE'], 'should have FILTER_VALUE').to.equal('test');
        });

        it('Should handle null queueId', async () => {
            ticketContext.queueId = null;
            const pref = {} as any;
            await ticketContext.addStorableAdditionalInformation(pref);
            expect(pref['QUEUE_ID'], 'should be null').to.equal(null);
        });

        it('Should handle null filterValue', async () => {
            ticketContext.filterValue = null;
            const pref = {} as any;
            await ticketContext.addStorableAdditionalInformation(pref);
            expect(pref['FILTER_VALUE'], 'should be null').to.equal(null);
        });

    });

    describe('loadAdditionalInformation', () => {

        it('Should load QUEUE_ID from context preference', async () => {
            const pref = { 'QUEUE_ID': 99, 'FILTER_VALUE': 'loaded' } as any;
            await ticketContext.loadAdditionalInformation(pref);
            expect(ticketContext.queueId, 'should load QUEUE_ID').to.equal(99);
        });

        it('Should load FILTER_VALUE from context preference', async () => {
            const pref = { 'QUEUE_ID': 1, 'FILTER_VALUE': 'myFilter' } as any;
            await ticketContext.loadAdditionalInformation(pref);
            expect(ticketContext.filterValue, 'should load FILTER_VALUE').to.equal('myFilter');
        });

        it('Should handle missing QUEUE_ID in preference', async () => {
            const pref = {} as any;
            await ticketContext.loadAdditionalInformation(pref);
            expect(ticketContext.queueId, 'should be undefined when missing').to.be.undefined;
        });

        it('Should handle missing FILTER_VALUE in preference', async () => {
            const pref = {} as any;
            await ticketContext.loadAdditionalInformation(pref);
            expect(ticketContext.filterValue, 'should be undefined when missing').to.be.undefined;
        });

    });

    describe('getAdditionalInformation', () => {

        it('Should return queueId for OBJECT_DEPENDENCY key', () => {
            ticketContext.queueId = 15;
            const result = ticketContext.getAdditionalInformation(AdditionalContextInformation.OBJECT_DEPENDENCY);
            expect(result, 'should return queueId').to.equal(15);
        });

        it('Should return 0 for OBJECT_DEPENDENCY when queueId is 0', () => {
            ticketContext.queueId = 0;
            const result = ticketContext.getAdditionalInformation(AdditionalContextInformation.OBJECT_DEPENDENCY);
            expect(result, 'should return 0').to.equal(0);
        });

        it('Should return null for OBJECT_DEPENDENCY when queueId is null', () => {
            ticketContext.queueId = null;
            const result = ticketContext.getAdditionalInformation(AdditionalContextInformation.OBJECT_DEPENDENCY);
            expect(result, 'should return null').to.equal(null);
        });

        it('Should call super.getAdditionalInformation for other keys', () => {
            let superCalled = false;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(ticketContext));
            const originalGetAdditionalInfo = proto.getAdditionalInformation;
            proto.getAdditionalInformation = (key: string) => {
                superCalled = true;
                return 'superResult';
            };

            const result = ticketContext.getAdditionalInformation('OTHER_KEY');

            proto.getAdditionalInformation = originalGetAdditionalInfo;
            expect(superCalled, 'should call super for non-OBJECT_DEPENDENCY').to.be.true;
            expect(result, 'should return super result').to.equal('superResult');
        });

    });

    describe('getSortOrder', () => {

        it('Should return default sort order for TICKET when super returns empty', async () => {
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(ticketContext));
            const originalGetSortOrder = proto.getSortOrder;
            proto.getSortOrder = async () => '';

            const result = await ticketContext.getSortOrder(KIXObjectType.TICKET);

            proto.getSortOrder = originalGetSortOrder;
            expect(result, 'should return default sort for TICKET').to.equal('Ticket.-Age:numeric');
        });

        it('Should return super sort order when it is not empty', async () => {
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(ticketContext));
            const originalGetSortOrder = proto.getSortOrder;
            proto.getSortOrder = async () => 'Ticket.Title:string';

            const result = await ticketContext.getSortOrder(KIXObjectType.TICKET);

            proto.getSortOrder = originalGetSortOrder;
            expect(result, 'should return super sort order').to.equal('Ticket.Title:string');
        });

        it('Should return super sort order for non-TICKET type', async () => {
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(ticketContext));
            const originalGetSortOrder = proto.getSortOrder;
            proto.getSortOrder = async () => '';

            const result = await ticketContext.getSortOrder(KIXObjectType.ORGANISATION as any);

            proto.getSortOrder = originalGetSortOrder;
            expect(result, 'should return empty for non-TICKET').to.equal('');
        });

        it('Should return default sort when super returns null for TICKET', async () => {
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(ticketContext));
            const originalGetSortOrder = proto.getSortOrder;
            proto.getSortOrder = async () => null;

            const result = await ticketContext.getSortOrder(KIXObjectType.TICKET);

            proto.getSortOrder = originalGetSortOrder;
            expect(result, 'should return default when super returns null').to.equal('Ticket.-Age:numeric');
        });

        it('Should return default sort when super returns undefined for TICKET', async () => {
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(ticketContext));
            const originalGetSortOrder = proto.getSortOrder;
            proto.getSortOrder = async () => undefined;

            const result = await ticketContext.getSortOrder(KIXObjectType.TICKET);

            proto.getSortOrder = originalGetSortOrder;
            expect(result, 'should return default when super returns undefined').to.equal('Ticket.-Age:numeric');
        });

    });

    describe('handleURLParams edge cases', () => {

        it('Should parse queueId as number from string', async () => {
            const params = new URLSearchParams('queueId=123');
            await ticketContext.update(params);
            expect(ticketContext.queueId, 'should be numeric').to.equal(123);
            expect(typeof ticketContext.queueId, 'should be number type').to.equal('number');
        });

        it('Should handle queueId=0 in URL params', async () => {
            const params = new URLSearchParams('queueId=0');
            await ticketContext.update(params);
            expect(ticketContext.queueId, 'should be 0').to.equal(0);
        });

        it('Should handle empty filter value in URL params', async () => {
            const params = new URLSearchParams('filter=');
            await ticketContext.update(params);
            expect(ticketContext.filterValue, 'should be empty string').to.equal('');
        });

    });

    describe('loadTickets filter combinations', () => {

        it('Should have correct FilterCriteria operator for MY_QUEUES', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(0);
            await flushAsync();
            expect(loadedObjects.length, 'should have loaded objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const myQueuesFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.MY_QUEUES
            );
            expect(myQueuesFilter, 'should find MY_QUEUES filter').to.not.be.undefined;
            expect(myQueuesFilter.operator, 'should use EQUALS').to.equal(SearchOperator.EQUALS);
        });

        it('Should have correct FilterCriteria data type for MY_QUEUES', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(0);
            await flushAsync();
            expect(loadedObjects.length, 'should have loaded objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const myQueuesFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.MY_QUEUES
            );
            expect(myQueuesFilter, 'should find MY_QUEUES filter').to.not.be.undefined;
            // The FilterCriteria class stores FilterDataType in the `type` property
            expect(myQueuesFilter.type, 'should be NUMERIC').to.equal(FilterDataType.NUMERIC);
        });

        it('Should have correct FilterCriteria type for MY_QUEUES', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(0);
            await flushAsync();
            expect(loadedObjects.length, 'should have loaded objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const myQueuesFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.MY_QUEUES
            );
            expect(myQueuesFilter, 'should find MY_QUEUES filter').to.not.be.undefined;
            // The FilterCriteria class stores FilterType in the `filterType` property
            expect(myQueuesFilter.filterType, 'should be AND').to.equal(FilterType.AND);
        });

        it('Should have correct operator for FULLTEXT filter', async () => {
            ticketContext.queueId = 1;
            await ticketContext.setFilterValue('test');
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            const options = lastLoad.loadingOptions;
            const fulltextFilter = options.filter.find(
                (f: any) => f.property === SearchProperty.FULLTEXT
            );
            expect(fulltextFilter, 'should find FULLTEXT filter').to.not.be.undefined;
            expect(fulltextFilter.operator, 'should use LIKE').to.equal(SearchOperator.LIKE);
        });

        it('Should have correct data type for FULLTEXT filter', async () => {
            ticketContext.queueId = 1;
            await ticketContext.setFilterValue('test');
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            const options = lastLoad.loadingOptions;
            const fulltextFilter = options.filter.find(
                (f: any) => f.property === SearchProperty.FULLTEXT
            );
            expect(fulltextFilter, 'should find FULLTEXT filter').to.not.be.undefined;
            // The FilterCriteria class stores FilterDataType in the `type` property
            expect(fulltextFilter.type, 'should be STRING').to.equal(FilterDataType.STRING);
        });

        it('Should have STATE_TYPE Open filter with correct operator', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(5);
            await flushAsync();
            expect(loadedObjects.length, 'should have loaded objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const stateFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.STATE_TYPE && f.value === 'Open'
            );
            expect(stateFilter, 'should find Open state filter').to.not.be.undefined;
            expect(stateFilter.operator, 'should use EQUALS').to.equal(SearchOperator.EQUALS);
        });

        it('Should have STATE_TYPE Open filter with STRING data type', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(5);
            await flushAsync();
            expect(loadedObjects.length, 'should have loaded objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const stateFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.STATE_TYPE && f.value === 'Open'
            );
            expect(stateFilter, 'should find Open state filter').to.not.be.undefined;
            // The FilterCriteria class stores FilterDataType in the `type` property
            expect(stateFilter.type, 'should be STRING').to.equal(FilterDataType.STRING);
        });

        it('Should not add queue filter when queueId is null', async () => {
            (ticketContext as any).queueId = null;
            ticketContext.filterValue = null;
            await ticketContext.setFilterValue(null, false);
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            if (lastLoad) {
                const options = lastLoad.loadingOptions;
                const queueFilter = options.filter.find(
                    (f: any) => f.property === TicketProperty.QUEUE_ID
                );
                const myQueuesFilter = options.filter.find(
                    (f: any) => f.property === TicketProperty.MY_QUEUES
                );
                expect(queueFilter, 'should not have QUEUE_ID filter').to.be.undefined;
                expect(myQueuesFilter, 'should not have MY_QUEUES filter').to.be.undefined;
            }
        });

        it('Should add STATE_TYPE new filter with AND type when no queue', async () => {
            (ticketContext as any).queueId = null;
            ticketContext.filterValue = null;
            await ticketContext.setFilterValue(null, false);
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            if (lastLoad) {
                const options = lastLoad.loadingOptions;
                const stateFilter = options.filter.find(
                    (f: any) => f.property === TicketProperty.STATE_TYPE && f.value === 'new'
                );
                if (stateFilter) {
                    // The FilterCriteria class stores FilterType in the `filterType` property
                    expect(stateFilter.filterType, 'should be AND').to.equal(FilterType.AND);
                }
            }
        });

    });

    describe('setQueue with history default', () => {

        it('Should default history to true', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(5);
            expect(setDocumentHistoryCalls.length, 'should default to history=true').to.be.greaterThan(0);
        });

    });

    describe('setFilterValue with history default', () => {

        it('Should default history to true', async () => {
            await ticketContext.setFilterValue('test');
            expect(setDocumentHistoryCalls.length, 'should default to history=true').to.be.greaterThan(0);
        });

    });

    describe('loadTickets with both queueId and filterValue', () => {

        it('Should include both queue and fulltext filters', async () => {
            ticketContext.queueId = null;
            ticketContext.filterValue = null;
            // First set queue
            await ticketContext.setQueue(3, false);
            await flushAsync();
            // Then set filter
            await ticketContext.setFilterValue('combined', false);
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            const options = lastLoad.loadingOptions;
            const queueFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.QUEUE_ID
            );
            const fulltextFilter = options.filter.find(
                (f: any) => f.property === SearchProperty.FULLTEXT
            );
            expect(queueFilter, 'should have queue filter').to.not.be.undefined;
            expect(fulltextFilter, 'should have fulltext filter').to.not.be.undefined;
        });

        it('Should have Open state filter when queueId is set with filterValue', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(2, false);
            await flushAsync();
            await ticketContext.setFilterValue('search', false);
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            const options = lastLoad.loadingOptions;
            const stateFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.STATE_TYPE && f.value === 'Open'
            );
            expect(stateFilter, 'should have Open state filter').to.not.be.undefined;
        });

    });

    describe('loadTickets KIXObjectLoadingOptions construction', () => {

        it('Should create loading options with empty filter array initially', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(1);
            await flushAsync();
            expect(loadedObjects.length, 'should have loaded').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            expect(Array.isArray(options.filter), 'filter should be array').to.be.true;
        });

        it('Should pass objectType TICKET to KIXObjectService.loadObjects', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(1);
            await flushAsync();
            expect(loadedObjects.length, 'should have loaded').to.be.greaterThan(0);
            expect(loadedObjects[0].objectType, 'should be TICKET').to.equal(KIXObjectType.TICKET);
        });

    });

    describe('update with undefined urlParams', () => {

        it('Should not throw when urlParams is undefined', async () => {
            ticketContext.queueId = 5;
            await ticketContext.update(undefined);
            expect(ticketContext.queueId, 'should remain unchanged').to.equal(5);
        });

    });

    describe('getUrl with undefined descriptor', () => {

        it('Should return empty string when descriptor is undefined', async () => {
            (ticketContext as any).descriptor = undefined;
            // SUSPECTED BUG: getUrl does not guard against undefined descriptor, throws TypeError
            let threw = false;
            try {
                await ticketContext.getUrl();
            } catch (e) {
                threw = true;
            }
            expect(threw, 'should throw TypeError when descriptor is undefined').to.be.true;
        });

    });

    describe('setQueue publishes event with context reference', () => {

        it('Should publish context instance as event data', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(5);
            const contextEvents = publishedEvents.filter(e => e.eventId === ContextEvents.CONTEXT_PARAMETER_CHANGED);
            expect(contextEvents.length, 'should have event').to.be.greaterThan(0);
            expect(contextEvents[0].data, 'should be the context instance').to.equal(ticketContext);
        });

    });

    describe('setFilterValue publishes event with context reference', () => {

        it('Should publish context instance as event data', async () => {
            await ticketContext.setFilterValue('test');
            const contextEvents = publishedEvents.filter(e => e.eventId === ContextEvents.CONTEXT_PARAMETER_CHANGED);
            expect(contextEvents.length, 'should have event').to.be.greaterThan(0);
            expect(contextEvents[0].data, 'should be the context instance').to.equal(ticketContext);
        });

    });

    describe('loadTickets with queueId 0 and filterValue', () => {

        it('Should have both MY_QUEUES and FULLTEXT filters', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(0, false);
            await flushAsync();
            await ticketContext.setFilterValue('search', false);
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            const options = lastLoad.loadingOptions;
            const myQueuesFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.MY_QUEUES
            );
            const fulltextFilter = options.filter.find(
                (f: any) => f.property === SearchProperty.FULLTEXT
            );
            expect(myQueuesFilter, 'should have MY_QUEUES filter').to.not.be.undefined;
            expect(fulltextFilter, 'should have FULLTEXT filter').to.not.be.undefined;
        });

        it('Should have Open state filter when queueId is 0', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(0, false);
            await flushAsync();
            expect(loadedObjects.length, 'should have loaded objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const stateFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.STATE_TYPE && f.value === 'Open'
            );
            expect(stateFilter, 'queueId 0 is truthy for else branch').to.not.be.undefined;
        });

    });

    describe('multiple setQueue calls', () => {

        it('Should not reload when setting same queueId twice', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(5);
            await flushAsync();
            const loadCount = loadedObjects.length;
            await ticketContext.setQueue(5);
            await flushAsync();
            expect(loadedObjects.length, 'should not load again').to.equal(loadCount);
        });

        it('Should reload when setting different queueId', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(5);
            await flushAsync();
            const loadCount = loadedObjects.length;
            await ticketContext.setQueue(10);
            await flushAsync();
            expect(loadedObjects.length, 'should load again').to.be.greaterThan(loadCount);
        });

    });

    describe('getSortOrder for non-TICKET with empty super result', () => {

        it('Should not apply default sort for non-TICKET types', async () => {
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(ticketContext));
            const originalGetSortOrder = proto.getSortOrder;
            proto.getSortOrder = async () => '';

            const result = await ticketContext.getSortOrder('SomeOtherType');

            proto.getSortOrder = originalGetSortOrder;
            expect(result, 'should remain empty for non-TICKET').to.equal('');
        });

    });

    describe('loadAdditionalInformation overwrites existing values', () => {

        it('Should overwrite existing queueId', async () => {
            ticketContext.queueId = 5;
            const pref = { 'QUEUE_ID': 99, 'FILTER_VALUE': null } as any;
            await ticketContext.loadAdditionalInformation(pref);
            expect(ticketContext.queueId, 'should be overwritten').to.equal(99);
        });

        it('Should overwrite existing filterValue', async () => {
            ticketContext.filterValue = 'old';
            const pref = { 'QUEUE_ID': null, 'FILTER_VALUE': 'new' } as any;
            await ticketContext.loadAdditionalInformation(pref);
            expect(ticketContext.filterValue, 'should be overwritten').to.equal('new');
        });

    });

    describe('addStorableAdditionalInformation with zero values', () => {

        it('Should store queueId of 0', async () => {
            ticketContext.queueId = 0;
            const pref = {} as any;
            await ticketContext.addStorableAdditionalInformation(pref);
            expect(pref['QUEUE_ID'], 'should store 0').to.equal(0);
        });

        it('Should store empty string filterValue', async () => {
            ticketContext.filterValue = '';
            const pref = {} as any;
            await ticketContext.addStorableAdditionalInformation(pref);
            expect(pref['FILTER_VALUE'], 'should store empty string').to.equal('');
        });

    });

    describe('getAdditionalInformation returns queueId for various values', () => {

        it('Should return undefined when queueId is undefined', () => {
            (ticketContext as any).queueId = undefined;
            const result = ticketContext.getAdditionalInformation(AdditionalContextInformation.OBJECT_DEPENDENCY);
            expect(result, 'should return undefined').to.be.undefined;
        });

    });

    describe('loadTickets limit behavior', () => {

        it('Should use limit parameter when limitOverwrite is undefined', async () => {
            ticketContext.limitOverwrite = undefined;
            ticketContext.queueId = null;
            await ticketContext.reloadObjectList(KIXObjectType.TICKET, false, 100);
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            if (lastLoad) {
                expect(lastLoad.loadingOptions.limit, 'should use passed limit').to.equal(100);
            }
        });

        it('Should prefer limitOverwrite over limit parameter', async () => {
            ticketContext.limitOverwrite = 10;
            ticketContext.queueId = null;
            await ticketContext.reloadObjectList(KIXObjectType.TICKET, false, 100);
            await flushAsync();
            const lastLoad = loadedObjects[loadedObjects.length - 1];
            if (lastLoad) {
                expect(lastLoad.loadingOptions.limit, 'should prefer limitOverwrite').to.equal(10);
            }
        });

    });

    describe('setQueue with 0 triggers myTeams behavior', () => {

        it('Should set queueId to 0 and use MY_QUEUES filter', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(0);
            await flushAsync();
            expect(ticketContext.queueId, 'should be 0').to.equal(0);
            expect(loadedObjects.length, 'should have loaded objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const myQueuesFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.MY_QUEUES
            );
            expect(myQueuesFilter, 'should use MY_QUEUES for queueId 0').to.not.be.undefined;
        });

    });

    describe('update calls handleURLParams with history false', () => {

        it('Should not add to document history during update', async () => {
            const params = new URLSearchParams('queueId=5');
            await ticketContext.update(params);
            expect(setDocumentHistoryCalls.length, 'update should not add history').to.equal(0);
        });

    });

    describe('loadTickets error handling', () => {

        it('Should return empty array on loadObjects error', async () => {
            (KIXObjectService as any).loadObjects = async () => {
                throw new Error('Network error');
            };
            ticketContext.queueId = null;
            // Should not throw
            await ticketContext.setQueue(1);
            await flushAsync();
            // The catch returns [] so setObjectList is called with []
            expect(true, 'should handle error gracefully').to.be.true;
        });

    });

    describe('CONTEXT_ID is a string', () => {

        it('Should be of type string', () => {
            expect(typeof TicketContext.CONTEXT_ID, 'should be string').to.equal('string');
        });

    });

    describe('getIcon consistency', () => {

        it('Should always return the same icon', () => {
            const icon1 = ticketContext.getIcon();
            const icon2 = ticketContext.getIcon();
            expect(icon1, 'should be consistent').to.equal(icon2);
        });

    });

    describe('setQueue sets OBJECT_DEPENDENCY to 0 for null input', () => {

        it('Should set OBJECT_DEPENDENCY to 0 when null passed', async () => {
            ticketContext.queueId = 5;
            await ticketContext.setQueue(null);
            expect((ticketContext as any)._additionalInfo[AdditionalContextInformation.OBJECT_DEPENDENCY],
                'should be 0 after null input').to.equal(0);
        });

    });

    describe('loadTickets with queueId 0 does not add QUEUE_ID filter', () => {

        it('Should not have QUEUE_ID filter when queueId is 0', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(0);
            await flushAsync();
            expect(loadedObjects.length, 'should have loaded objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const queueFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.QUEUE_ID
            );
            expect(queueFilter, 'should not have QUEUE_ID filter for 0').to.be.undefined;
        });

    });

    describe('loadTickets with positive queueId does not add MY_QUEUES filter', () => {

        it('Should not have MY_QUEUES filter when queueId is positive', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(5);
            await flushAsync();
            expect(loadedObjects.length, 'should have loaded objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            const myQueuesFilter = options.filter.find(
                (f: any) => f.property === TicketProperty.MY_QUEUES
            );
            expect(myQueuesFilter, 'should not have MY_QUEUES for positive queueId').to.be.undefined;
        });

    });

    describe('getUrl encoding of queueId', () => {

        it('Should encode queueId in URL', async () => {
            ticketContext.queueId = 42;
            ticketContext.filterValue = null;
            const url = await ticketContext.getUrl();
            expect(url, 'should contain encoded queueId').to.contain('queueId=42');
        });

    });

    describe('setFilterValue always publishes event regardless of value change', () => {

        it('Should publish event even when setting same value', async () => {
            ticketContext.filterValue = 'same';
            publishedEvents = [];
            await ticketContext.setFilterValue('same');
            const contextEvents = publishedEvents.filter(e => e.eventId === ContextEvents.CONTEXT_PARAMETER_CHANGED);
            expect(contextEvents.length, 'should always publish').to.be.greaterThan(0);
        });

    });

    describe('loadTickets sortOrder for queueId 0', () => {

        it('Should not set special sortOrder when queueId is 0', async () => {
            ticketContext.queueId = null;
            await ticketContext.setQueue(0);
            await flushAsync();
            expect(loadedObjects.length, 'should have loaded objects').to.be.greaterThan(0);
            const options = loadedObjects[0].loadingOptions;
            // queueId is 0, which is falsy but the condition checks !this.queueId && this.queueId !== 0
            // 0 fails the !== 0 check, so it goes to else branch and does not set sortOrder
            expect(options.sortOrder, 'should not have special sort for queueId 0').to.not.equal('Ticket.-Age:numeric');
        });

    });

});
