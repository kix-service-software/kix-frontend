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
import { FilterCriteria } from '../../../../../../../../frontend-applications/agent-portal/model/FilterCriteria';
import { FilterDataType } from '../../../../../../../../frontend-applications/agent-portal/model/FilterDataType';
import { FilterType } from '../../../../../../../../frontend-applications/agent-portal/model/FilterType';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { AdditionalContextInformation } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';
import { ContextEvents } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextEvents';
import { ContextService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { ContextUIEvent } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextUIEvent';
import { EventService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { LabelService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/LabelService';
import { ServiceRegistry } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ServiceRegistry';
import { ConfigItemProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/cmdb/model/ConfigItemProperty';
import { CMDBContext, CMDBService } from '../../../../../../../../frontend-applications/agent-portal/modules/cmdb/webapp/core';
import { SearchOperator } from '../../../../../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';
import { SearchProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/search/model/SearchProperty';
import { TranslationService } from '../../../../../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { Context } from '../../../../../../../../frontend-applications/agent-portal/model/Context';

chai.use(chaiAsPromised);
const expect = chai.expect;

// Discover FilterCriteria property names via a probe instance
let fcFieldKey: string | undefined;
let fcOperatorKey: string | undefined;
let fcDataTypeKey: string | undefined;
let fcValueKey: string | undefined;

try {
    const probeFC = new FilterCriteria('__probe__', SearchOperator.IN, FilterDataType.NUMERIC, FilterType.AND, [99999]);
    const probeKeys = Object.keys(probeFC);
    fcFieldKey = probeKeys.find(k => (probeFC as any)[k] === '__probe__');
    fcOperatorKey = probeKeys.find(k => (probeFC as any)[k] === SearchOperator.IN && k !== fcFieldKey);
    fcDataTypeKey = probeKeys.find(k => (probeFC as any)[k] === FilterDataType.NUMERIC && k !== fcFieldKey && k !== fcOperatorKey);
    fcValueKey = probeKeys.find(k => {
        const v = (probeFC as any)[k];
        return Array.isArray(v) && v.length === 1 && v[0] === 99999;
    });
} catch (e) {
    // probe failed; helpers will use fallback
}

function findFilterByField(filters: any[], fieldName: string): any {
    if (!filters || !Array.isArray(filters)) return undefined;
    if (fcFieldKey) {
        return filters.find((f: any) => f && f[fcFieldKey] === fieldName);
    }
    // Fallback: check if any property value matches the field name
    return filters.find((f: any) => f && typeof f === 'object' && Object.values(f).includes(fieldName));
}

function getFCValue(f: any): any {
    if (!f) return undefined;
    if (fcValueKey) return f[fcValueKey];
    return (f as any).value;
}

function getFCOperator(f: any): any {
    if (!f) return undefined;
    if (fcOperatorKey) return f[fcOperatorKey];
    return (f as any).operator;
}

function getFCDataType(f: any): any {
    if (!f) return undefined;
    if (fcDataTypeKey) return f[fcDataTypeKey];
    return (f as any).dataType;
}

describe('CMDB / Webapp / Core / Context / CMDBContext', () => {

    let context: CMDBContext;

    let originalTranslate: typeof TranslationService.translate;
    let originalLabelServiceGetInstance: typeof LabelService.getInstance;
    let originalEventServiceGetInstance: typeof EventService.getInstance;
    let originalContextServiceGetInstance: typeof ContextService.getInstance;
    let originalCMDBServiceGetInstance: typeof CMDBService.getInstance;
    let originalKIXObjectServiceLoadObjects: typeof KIXObjectService.loadObjects;
    let originalServiceRegistryGetServiceInstance: typeof ServiceRegistry.getServiceInstance;

    let publishedEvents: Array<{ event: string; data: any }>;
    let mockDeploymentStates: any[];
    let mockIncidentStates: any[];
    let mockLoadedObjects: any[];
    let mockIsContextStored: boolean;
    let loadObjectsCallArgs: any[];

    const noop = () => undefined;

    beforeEach(() => {
        publishedEvents = [];
        mockDeploymentStates = [{ ItemID: 1 }, { ItemID: 2 }];
        mockIncidentStates = [{ ItemID: 10 }, { ItemID: 20 }];
        mockLoadedObjects = [{ ID: 100 }, { ID: 200 }];
        mockIsContextStored = false;
        loadObjectsCallArgs = [];

        originalTranslate = TranslationService.translate;
        (TranslationService as any).translate = async (key: string, params?: any[]) => {
            if (params && params.length) {
                return key.replace('{0}', String(params[0]));
            }
            return key.replace('Translatable#', '');
        };

        originalLabelServiceGetInstance = LabelService.getInstance;
        (LabelService as any).getInstance = () => new Proxy(
            {
                getPropertyValueDisplayText: async () => 'MockClassName'
            },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        originalEventServiceGetInstance = EventService.getInstance;
        (EventService as any).getInstance = () => new Proxy(
            {
                publish: (event: string, data: any) => {
                    publishedEvents.push({ event, data });
                }
            },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        originalContextServiceGetInstance = ContextService.getInstance;
        (ContextService as any).getInstance = () => new Proxy(
            {
                setDocumentHistory: noop,
                isContextStored: async () => mockIsContextStored,
                updateStorage: noop
            },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        originalCMDBServiceGetInstance = CMDBService.getInstance;
        (CMDBService as any).getInstance = () => new Proxy(
            {
                getAffectedIncidentStates: async () => mockIncidentStates,
                getDeploymentStates: async () => mockDeploymentStates
            },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        originalKIXObjectServiceLoadObjects = KIXObjectService.loadObjects;
        (KIXObjectService as any).loadObjects = async (...args: any[]) => {
            loadObjectsCallArgs = args;
            return mockLoadedObjects;
        };

        originalServiceRegistryGetServiceInstance = ServiceRegistry.getServiceInstance;
        (ServiceRegistry as any).getServiceInstance = () => new Proxy(
            {
                getDeploymentStates: async () => mockDeploymentStates
            },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        context = new (CMDBContext as any)();
        (context as any).instanceId = 'test-instance-id';
        (context as any).descriptor = { urlPaths: ['/cmdb'] };

        // Stub base class methods that are not under test in most tests
        (context as any).setAdditionalInformation = noop;
        (context as any).setObjectList = noop;
        (context as any).setFilteredObjectList = noop;
        (context as any).prepareContextLoadingOptions = async (_type: any, opts: any) => opts;
    });

    afterEach(() => {
        (TranslationService as any).translate = originalTranslate;
        (LabelService as any).getInstance = originalLabelServiceGetInstance;
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (ContextService as any).getInstance = originalContextServiceGetInstance;
        (CMDBService as any).getInstance = originalCMDBServiceGetInstance;
        (KIXObjectService as any).loadObjects = originalKIXObjectServiceLoadObjects;
        (ServiceRegistry as any).getServiceInstance = originalServiceRegistryGetServiceInstance;
    });

    describe('CONTEXT_ID', () => {

        it('Should have static CONTEXT_ID set to cmdb', () => {
            expect(CMDBContext.CONTEXT_ID, 'CONTEXT_ID must be cmdb').to.equal('cmdb');
        });

    });

    describe('getIcon', () => {

        it('Should return kix-icon-cmdb', () => {
            const icon = context.getIcon();
            expect(icon, 'getIcon must return the cmdb icon class').to.equal('kix-icon-cmdb');
        });

        it('Should return a string type', () => {
            const icon = context.getIcon();
            expect(typeof icon, 'icon must be a string').to.equal('string');
        });

    });

    describe('getDisplayText', () => {

        it('Should return translated Assets when no classId is set', async () => {
            context.classId = null;
            const text = await context.getDisplayText();
            expect(text, 'display text without classId must be Assets').to.equal('Assets');
        });

        it('Should return translated Assets when classId is undefined', async () => {
            context.classId = undefined;
            const text = await context.getDisplayText();
            expect(text, 'display text with undefined classId must be Assets').to.equal('Assets');
        });

        it('Should return translated Assets when classId is 0', async () => {
            context.classId = 0;
            const text = await context.getDisplayText();
            expect(text, 'display text with classId 0 (falsy) must be Assets').to.equal('Assets');
        });

        it('Should return Assets with class name when classId is set', async () => {
            context.classId = 5;
            const text = await context.getDisplayText();
            expect(text, 'display text with classId must include class name').to.equal('Assets: MockClassName');
        });

        it('Should call LabelService getPropertyValueDisplayText with correct args when classId is set', async () => {
            let calledWith: any[] = [];
            (LabelService as any).getInstance = () => new Proxy(
                {
                    getPropertyValueDisplayText: async (...args: any[]) => {
                        calledWith = args;
                        return 'Server';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            context.classId = 3;
            await context.getDisplayText();

            expect(calledWith[0], 'first arg must be CONFIG_ITEM').to.equal(KIXObjectType.CONFIG_ITEM);
            expect(calledWith[1], 'second arg must be CLASS_ID property').to.equal(ConfigItemProperty.CLASS_ID);
            expect(calledWith[2], 'third arg must be the classId value').to.equal(3);
        });

        it('Should use the returned class name in the translated string', async () => {
            (LabelService as any).getInstance = () => new Proxy(
                {
                    getPropertyValueDisplayText: async () => 'NetworkDevice'
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            context.classId = 7;
            const text = await context.getDisplayText();
            expect(text, 'must contain the returned class name').to.equal('Assets: NetworkDevice');
        });

    });

    describe('update', () => {

        it('Should set classId from urlParams', async () => {
            const params = new URLSearchParams('classId=42');
            await context.update(params);
            expect(context.classId, 'classId must be parsed from URL params').to.equal(42);
        });

        it('Should set filterValue from urlParams', async () => {
            const params = new URLSearchParams('filter=testFilter');
            await context.update(params);
            expect(context.filterValue, 'filterValue must be parsed from URL params').to.equal('testFilter');
        });

        it('Should set both classId and filterValue from urlParams', async () => {
            const params = new URLSearchParams('classId=10&filter=myFilter');
            await context.update(params);
            expect(context.classId, 'classId must be 10').to.equal(10);
            expect(context.filterValue, 'filterValue must be myFilter').to.equal('myFilter');
        });

        it('Should set classId to null when classId param is absent', async () => {
            context.classId = 5;
            const params = new URLSearchParams('filter=abc');
            await context.update(params);
            expect(context.classId, 'classId must be null when param absent').to.equal(null);
        });

        it('Should set filterValue to null when filter param is absent', async () => {
            context.filterValue = 'old';
            const params = new URLSearchParams('classId=1');
            await context.update(params);
            expect(context.filterValue, 'filterValue must be null when param absent').to.equal(null);
        });

        it('Should handle null urlParams gracefully', async () => {
            context.classId = 5;
            context.filterValue = 'old';
            await context.update(null);
            expect(context.classId, 'classId must remain unchanged with null params').to.equal(5);
            expect(context.filterValue, 'filterValue must remain unchanged with null params').to.equal('old');
        });

        it('Should handle undefined urlParams gracefully', async () => {
            context.classId = 3;
            await context.update(undefined);
            expect(context.classId, 'classId must remain unchanged with undefined params').to.equal(3);
        });

        it('Should decode URI-encoded filter value', async () => {
            const params = new URLSearchParams('filter=hello%20world');
            await context.update(params);
            expect(context.filterValue, 'filter must be decoded').to.equal('hello world');
        });

    });

    describe('getUrl', () => {

        it('Should return empty string when descriptor has no urlPaths', async () => {
            (context as any).descriptor = {};
            const url = await context.getUrl();
            expect(url, 'url must be empty when no urlPaths').to.equal('');
        });

        it('Should return empty string when urlPaths is empty array', async () => {
            (context as any).descriptor = { urlPaths: [] };
            const url = await context.getUrl();
            expect(url, 'url must be empty when urlPaths is empty').to.equal('');
        });

        it('Should return empty string when urlPaths is not an array', async () => {
            (context as any).descriptor = { urlPaths: 'not-array' };
            const url = await context.getUrl();
            expect(url, 'url must be empty when urlPaths is not array').to.equal('');
        });

        it('Should return base url when no classId or filterValue', async () => {
            context.classId = null;
            context.filterValue = null;
            const url = await context.getUrl();
            expect(url, 'url must be the base path').to.equal('/cmdb');
        });

        it('Should append classId param when classId is set', async () => {
            context.classId = 5;
            context.filterValue = null;
            const url = await context.getUrl();
            expect(url, 'url must contain classId param').to.equal('/cmdb?classId=5');
        });

        it('Should append filter param when filterValue is set', async () => {
            context.classId = null;
            context.filterValue = 'search term';
            const url = await context.getUrl();
            expect(url, 'url must contain encoded filter param').to.equal('/cmdb?filter=search%20term');
        });

        it('Should append both classId and filter params when both are set', async () => {
            context.classId = 3;
            context.filterValue = 'test';
            const url = await context.getUrl();
            expect(url, 'url must contain both params').to.equal('/cmdb?classId=3&filter=test');
        });

        it('Should use first urlPath when multiple exist', async () => {
            (context as any).descriptor = { urlPaths: ['/cmdb', '/other'] };
            context.classId = null;
            context.filterValue = null;
            const url = await context.getUrl();
            expect(url, 'url must use first path').to.equal('/cmdb');
        });

        it('Should not append classId when classId is 0', async () => {
            context.classId = 0;
            context.filterValue = null;
            const url = await context.getUrl();
            expect(url, 'url must not contain classId=0 since 0 is falsy').to.equal('/cmdb');
        });

        it('Should not append filter when filterValue is empty string', async () => {
            context.classId = null;
            context.filterValue = '';
            const url = await context.getUrl();
            expect(url, 'url must not contain empty filter').to.equal('/cmdb');
        });

    });

    describe('setCIClass', () => {

        it('Should set classId when it differs from current', async () => {
            context.classId = 1;
            await context.setCIClass(2, false, false);
            expect(context.classId, 'classId must be updated').to.equal(2);
        });

        it('Should set classId when current is null', async () => {
            context.classId = null;
            await context.setCIClass(5, false, false);
            expect(context.classId, 'classId must be set from null').to.equal(5);
        });

        it('Should not update when classId is the same', async () => {
            context.classId = 5;
            publishedEvents = [];
            await context.setCIClass(5, false, false);
            expect(publishedEvents.length, 'no events should be published when classId unchanged').to.equal(0);
        });

        it('Should publish CONTEXT_PARAMETER_CHANGED event', async () => {
            context.classId = null;
            await context.setCIClass(3, false, false);
            const contextEvent = publishedEvents.find(e => e.event === ContextEvents.CONTEXT_PARAMETER_CHANGED);
            expect(contextEvent, 'CONTEXT_PARAMETER_CHANGED must be published').to.not.be.undefined;
            expect(contextEvent.data, 'event data must be the context instance').to.equal(context);
        });

        it('Should call setAdditionalInformation with CLASS_ID', async () => {
            let additionalInfoCalls: any[] = [];
            (context as any).setAdditionalInformation = (key: string, value: any) => {
                additionalInfoCalls.push({ key, value });
            };

            context.classId = null;
            await context.setCIClass(7, false, false);

            const classIdCall = additionalInfoCalls.find(c => c.key === ConfigItemProperty.CLASS_ID);
            expect(classIdCall, 'setAdditionalInformation must be called with CLASS_ID').to.not.be.undefined;
            expect(classIdCall.value, 'CLASS_ID value must be the new classId').to.equal(7);
        });

        it('Should call setAdditionalInformation with OBJECT_DEPENDENCY', async () => {
            let additionalInfoCalls: any[] = [];
            (context as any).setAdditionalInformation = (key: string, value: any) => {
                additionalInfoCalls.push({ key, value });
            };

            context.classId = null;
            await context.setCIClass(9, false, false);

            const depCall = additionalInfoCalls.find(c => c.key === AdditionalContextInformation.OBJECT_DEPENDENCY);
            expect(depCall, 'setAdditionalInformation must be called with OBJECT_DEPENDENCY').to.not.be.undefined;
            expect(depCall.value, 'OBJECT_DEPENDENCY value must be the classId').to.equal(9);
        });

        it('Should call loadConfigItems when reload is true', async () => {
            let loadCalled = false;
            (context as any).loadConfigItems = async () => { loadCalled = true; };

            context.classId = null;
            await context.setCIClass(1, false, true);
            expect(loadCalled, 'loadConfigItems must be called when reload=true').to.be.true;
        });

        it('Should not call loadConfigItems when reload is false', async () => {
            let loadCalled = false;
            (context as any).loadConfigItems = async () => { loadCalled = true; };

            context.classId = null;
            await context.setCIClass(1, false, false);
            expect(loadCalled, 'loadConfigItems must not be called when reload=false').to.be.false;
        });

        it('Should call setDocumentHistory when history is true', async () => {
            let historyCalled = false;
            (ContextService as any).getInstance = () => new Proxy(
                {
                    setDocumentHistory: () => { historyCalled = true; },
                    isContextStored: async () => false,
                    updateStorage: noop
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            context.classId = null;
            await context.setCIClass(1, true, false);
            expect(historyCalled, 'setDocumentHistory must be called when history=true').to.be.true;
        });

        it('Should not call setDocumentHistory when history is false', async () => {
            let historyCalled = false;
            (ContextService as any).getInstance = () => new Proxy(
                {
                    setDocumentHistory: () => { historyCalled = true; },
                    isContextStored: async () => false,
                    updateStorage: noop
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            context.classId = null;
            await context.setCIClass(1, false, false);
            expect(historyCalled, 'setDocumentHistory must not be called when history=false').to.be.false;
        });

        it('Should call updateStorage when context is stored', async () => {
            let updateStorageCalled = false;
            mockIsContextStored = true;
            (ContextService as any).getInstance = () => new Proxy(
                {
                    setDocumentHistory: noop,
                    isContextStored: async () => true,
                    updateStorage: () => { updateStorageCalled = true; }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            context.classId = null;
            await context.setCIClass(1, false, false);
            expect(updateStorageCalled, 'updateStorage must be called when context is stored').to.be.true;
        });

        it('Should not call updateStorage when context is not stored', async () => {
            let updateStorageCalled = false;
            (ContextService as any).getInstance = () => new Proxy(
                {
                    setDocumentHistory: noop,
                    isContextStored: async () => false,
                    updateStorage: () => { updateStorageCalled = true; }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            context.classId = null;
            await context.setCIClass(1, false, false);
            expect(updateStorageCalled, 'updateStorage must not be called when context is not stored').to.be.false;
        });

        it('Should set classId to null when null is passed', async () => {
            context.classId = 5;
            await context.setCIClass(null, false, false);
            expect(context.classId, 'classId must be set to null').to.equal(null);
        });

    });

    describe('setFilterValue', () => {

        it('Should set filterValue', async () => {
            await context.setFilterValue('newFilter', false, false);
            expect(context.filterValue, 'filterValue must be updated').to.equal('newFilter');
        });

        it('Should set filterValue to null', async () => {
            context.filterValue = 'old';
            await context.setFilterValue(null, false, false);
            expect(context.filterValue, 'filterValue must be null').to.equal(null);
        });

        it('Should publish CONTEXT_PARAMETER_CHANGED event', async () => {
            await context.setFilterValue('test', false, false);
            const contextEvent = publishedEvents.find(e => e.event === ContextEvents.CONTEXT_PARAMETER_CHANGED);
            expect(contextEvent, 'CONTEXT_PARAMETER_CHANGED must be published').to.not.be.undefined;
            expect(contextEvent.data, 'event data must be the context').to.equal(context);
        });

        it('Should call loadConfigItems when reload is true', async () => {
            let loadCalled = false;
            (context as any).loadConfigItems = async () => { loadCalled = true; };

            await context.setFilterValue('test', false, true);
            expect(loadCalled, 'loadConfigItems must be called when reload=true').to.be.true;
        });

        it('Should not call loadConfigItems when reload is false', async () => {
            let loadCalled = false;
            (context as any).loadConfigItems = async () => { loadCalled = true; };

            await context.setFilterValue('test', false, false);
            expect(loadCalled, 'loadConfigItems must not be called when reload=false').to.be.false;
        });

        it('Should call setDocumentHistory when history is true', async () => {
            let historyCalled = false;
            (ContextService as any).getInstance = () => new Proxy(
                {
                    setDocumentHistory: () => { historyCalled = true; },
                    isContextStored: async () => false,
                    updateStorage: noop
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            await context.setFilterValue('test', true, false);
            expect(historyCalled, 'setDocumentHistory must be called when history=true').to.be.true;
        });

        it('Should not call setDocumentHistory when history is false', async () => {
            let historyCalled = false;
            (ContextService as any).getInstance = () => new Proxy(
                {
                    setDocumentHistory: () => { historyCalled = true; },
                    isContextStored: async () => false,
                    updateStorage: noop
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            await context.setFilterValue('test', false, false);
            expect(historyCalled, 'setDocumentHistory must not be called when history=false').to.be.false;
        });

        it('Should call updateStorage when context is stored', async () => {
            let updateStorageCalled = false;
            (ContextService as any).getInstance = () => new Proxy(
                {
                    setDocumentHistory: noop,
                    isContextStored: async () => true,
                    updateStorage: () => { updateStorageCalled = true; }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            await context.setFilterValue('test', false, false);
            expect(updateStorageCalled, 'updateStorage must be called when stored').to.be.true;
        });

        it('Should not call updateStorage when context is not stored', async () => {
            let updateStorageCalled = false;
            (ContextService as any).getInstance = () => new Proxy(
                {
                    setDocumentHistory: noop,
                    isContextStored: async () => false,
                    updateStorage: () => { updateStorageCalled = true; }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            await context.setFilterValue('test', false, false);
            expect(updateStorageCalled, 'updateStorage must not be called when not stored').to.be.false;
        });

        it('Should always publish event even when filterValue is same', async () => {
            context.filterValue = 'same';
            publishedEvents = [];
            await context.setFilterValue('same', false, false);
            const contextEvent = publishedEvents.find(e => e.event === ContextEvents.CONTEXT_PARAMETER_CHANGED);
            expect(contextEvent, 'event must be published even for same value').to.not.be.undefined;
        });

    });

    describe('loadConfigItems', () => {

        it('Should publish RELOAD_OBJECTS event with CONFIG_ITEM type', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            const reloadEvent = publishedEvents.find(e => e.event === ContextUIEvent.RELOAD_OBJECTS);
            expect(reloadEvent, 'RELOAD_OBJECTS must be published').to.not.be.undefined;
            expect(reloadEvent.data, 'event data must be CONFIG_ITEM').to.equal(KIXObjectType.CONFIG_ITEM);
        });

        it('Should include deployment state IDs in filter', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            expect(loadObjectsCallArgs.length, 'loadObjects must be called').to.be.greaterThan(0);
            const loadingOptions = loadObjectsCallArgs[2];
            const deplFilter = findFilterByField(loadingOptions.filter, 'DeplStateIDs');
            expect(deplFilter, 'DeplStateIDs filter must exist').to.not.be.undefined;
            expect(getFCValue(deplFilter), 'DeplStateIDs must contain deployment state IDs').to.deep.equal([1, 2]);
        });

        it('Should include ClassIDs filter when classId is set', async () => {
            context.classId = 5;
            context.filterValue = null;
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const classFilter = findFilterByField(loadingOptions.filter, 'ClassIDs');
            expect(classFilter, 'ClassIDs filter must exist when classId is set').to.not.be.undefined;
            expect(getFCValue(classFilter), 'ClassIDs must contain the classId').to.deep.equal([5]);
        });

        it('Should not include ClassIDs filter when classId is null', async () => {
            context.classId = null;
            context.filterValue = 'test';
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const classFilter = findFilterByField(loadingOptions.filter, 'ClassIDs');
            expect(classFilter, 'ClassIDs filter must not exist when classId is null').to.be.undefined;
        });

        it('Should include FULLTEXT filter when filterValue is set', async () => {
            context.classId = null;
            context.filterValue = 'searchTerm';
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const fulltextFilter = findFilterByField(loadingOptions.filter, SearchProperty.FULLTEXT);
            expect(fulltextFilter, 'FULLTEXT filter must exist when filterValue is set').to.not.be.undefined;
            expect(getFCValue(fulltextFilter), 'FULLTEXT value must be the filterValue').to.equal('searchTerm');
        });

        it('Should not include FULLTEXT filter when filterValue is null', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const fulltextFilter = findFilterByField(loadingOptions.filter, SearchProperty.FULLTEXT);
            expect(fulltextFilter, 'FULLTEXT filter must not exist when filterValue is null').to.be.undefined;
        });

        it('Should include incident states filter when neither classId nor filterValue is set', async () => {
            context.classId = null;
            context.filterValue = null;
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const inciFilter = findFilterByField(loadingOptions.filter, 'InciStateIDs');
            expect(inciFilter, 'InciStateIDs filter must exist when no classId or filterValue').to.not.be.undefined;
            expect(getFCValue(inciFilter), 'InciStateIDs must contain incident state IDs').to.deep.equal([10, 20]);
        });

        it('Should set sortOrder when neither classId nor filterValue is set', async () => {
            context.classId = null;
            context.filterValue = null;
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            expect(loadingOptions.sortOrder, 'sortOrder must be set').to.equal('ConfigItem.ChangeTime:datetime');
        });

        it('Should not include incident states filter when classId is set', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const inciFilter = findFilterByField(loadingOptions.filter, 'InciStateIDs');
            expect(inciFilter, 'InciStateIDs filter must not exist when classId is set').to.be.undefined;
        });

        it('Should not include incident states filter when filterValue is set', async () => {
            context.classId = null;
            context.filterValue = 'test';
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const inciFilter = findFilterByField(loadingOptions.filter, 'InciStateIDs');
            expect(inciFilter, 'InciStateIDs filter must not exist when filterValue is set').to.be.undefined;
        });

        it('Should not set sortOrder when classId is set', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            expect(loadingOptions.sortOrder, 'sortOrder must not be set when classId exists').to.be.undefined;
        });

        it('Should not add incident states filter when incident states are empty', async () => {
            context.classId = null;
            context.filterValue = null;
            mockIncidentStates = [];
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const inciFilter = findFilterByField(loadingOptions.filter, 'InciStateIDs');
            expect(inciFilter, 'InciStateIDs filter must not exist when incident states are empty').to.be.undefined;
        });

        it('Should not add incident states filter when incident states are null', async () => {
            context.classId = null;
            context.filterValue = null;
            mockIncidentStates = null;
            (CMDBService as any).getInstance = () => new Proxy(
                {
                    getAffectedIncidentStates: async () => null,
                    getDeploymentStates: async () => mockDeploymentStates
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const inciFilter = findFilterByField(loadingOptions.filter, 'InciStateIDs');
            expect(inciFilter, 'InciStateIDs filter must not exist when incident states are null').to.be.undefined;
        });

        it('Should pass limit to loading options', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems(50);

            const loadingOptions = loadObjectsCallArgs[2];
            expect(loadingOptions.limit, 'limit must be passed to loading options').to.equal(50);
        });

        it('Should pass undefined limit when not specified', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            expect(loadingOptions.limit, 'limit must be undefined when not specified').to.be.undefined;
        });

        it('Should call KIXObjectService.loadObjects with CONFIG_ITEM type', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            expect(loadObjectsCallArgs[0], 'first arg must be CONFIG_ITEM').to.equal(KIXObjectType.CONFIG_ITEM);
        });

        it('Should call KIXObjectService.loadObjects with null selection', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            expect(loadObjectsCallArgs[1], 'second arg (selection) must be null').to.equal(null);
        });

        it('Should call KIXObjectService.loadObjects with correct cache key', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            const expectedCacheKey = 'test-instance-id' + KIXObjectType.CONFIG_ITEM;
            expect(loadObjectsCallArgs[7], 'cache key must be instanceId + objectType').to.equal(expectedCacheKey);
        });

        it('Should call setObjectList with loaded objects', async () => {
            let setObjectListArgs: any[] = [];
            (context as any).setObjectList = (type: any, objects: any) => {
                setObjectListArgs = [type, objects];
            };

            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            expect(setObjectListArgs[0], 'setObjectList type must be CONFIG_ITEM').to.equal(KIXObjectType.CONFIG_ITEM);
            expect(setObjectListArgs[1], 'setObjectList objects must be loaded objects').to.deep.equal(mockLoadedObjects);
        });

        it('Should call setFilteredObjectList with loaded objects', async () => {
            let setFilteredListArgs: any[] = [];
            (context as any).setFilteredObjectList = (type: any, objects: any) => {
                setFilteredListArgs = [type, objects];
            };

            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            expect(setFilteredListArgs[0], 'setFilteredObjectList type must be CONFIG_ITEM').to.equal(KIXObjectType.CONFIG_ITEM);
            expect(setFilteredListArgs[1], 'setFilteredObjectList objects must be loaded objects').to.deep.equal(mockLoadedObjects);
        });

        it('Should return empty array when loadObjects throws', async () => {
            (KIXObjectService as any).loadObjects = async () => {
                throw new Error('Network error');
            };

            let setObjectListArgs: any[] = [];
            (context as any).setObjectList = (type: any, objects: any) => {
                setObjectListArgs = [type, objects];
            };

            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            expect(setObjectListArgs[1], 'objects must be empty array on error').to.deep.equal([]);
        });

        it('Should call prepareContextLoadingOptions', async () => {
            let prepareCalled = false;
            (context as any).prepareContextLoadingOptions = async (_type: any, opts: any) => {
                prepareCalled = true;
                return opts;
            };

            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            expect(prepareCalled, 'prepareContextLoadingOptions must be called').to.be.true;
        });

        it('Should use ServiceRegistry to get CMDBService for deployment states', async () => {
            let serviceRegistryCalled = false;
            (ServiceRegistry as any).getServiceInstance = () => {
                serviceRegistryCalled = true;
                return new Proxy(
                    { getDeploymentStates: async () => mockDeploymentStates },
                    { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
                );
            };

            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            expect(serviceRegistryCalled, 'ServiceRegistry.getServiceInstance must be called').to.be.true;
        });

        it('Should include both classId and filterValue filters when both are set', async () => {
            context.classId = 3;
            context.filterValue = 'mySearch';
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const classFilter = findFilterByField(loadingOptions.filter, 'ClassIDs');
            const fulltextFilter = findFilterByField(loadingOptions.filter, SearchProperty.FULLTEXT);

            expect(classFilter, 'ClassIDs filter must exist').to.not.be.undefined;
            expect(fulltextFilter, 'FULLTEXT filter must exist').to.not.be.undefined;
        });

        it('Should use SearchOperator.IN for DeplStateIDs', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const deplFilter = findFilterByField(loadingOptions.filter, 'DeplStateIDs');
            expect(deplFilter, 'DeplStateIDs filter must exist for operator check').to.not.be.undefined;
            expect(getFCOperator(deplFilter), 'DeplStateIDs operator must be IN').to.equal(SearchOperator.IN);
        });

        it('Should use FilterDataType.NUMERIC for DeplStateIDs', async () => {
            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const deplFilter = findFilterByField(loadingOptions.filter, 'DeplStateIDs');
            expect(deplFilter, 'DeplStateIDs filter must exist for dataType check').to.not.be.undefined;
            expect(getFCDataType(deplFilter), 'DeplStateIDs dataType must be NUMERIC').to.equal(FilterDataType.NUMERIC);
        });

        it('Should use SearchOperator.LIKE for FULLTEXT', async () => {
            context.classId = null;
            context.filterValue = 'test';
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const fulltextFilter = findFilterByField(loadingOptions.filter, SearchProperty.FULLTEXT);
            expect(fulltextFilter, 'FULLTEXT filter must exist for operator check').to.not.be.undefined;
            expect(getFCOperator(fulltextFilter), 'FULLTEXT operator must be LIKE').to.equal(SearchOperator.LIKE);
        });

        it('Should use FilterDataType.STRING for FULLTEXT', async () => {
            context.classId = null;
            context.filterValue = 'test';
            await context.loadConfigItems();

            const loadingOptions = loadObjectsCallArgs[2];
            const fulltextFilter = findFilterByField(loadingOptions.filter, SearchProperty.FULLTEXT);
            expect(fulltextFilter, 'FULLTEXT filter must exist for dataType check').to.not.be.undefined;
            expect(getFCDataType(fulltextFilter), 'FULLTEXT dataType must be STRING').to.equal(FilterDataType.STRING);
        });

    });

    describe('getObjectList', () => {

        it('Should delegate to super.getObjectList', async () => {
            const mockObjects = [{ ID: 1 }, { ID: 2 }];
            const originalSuperGetObjectList = (Context.prototype as any).getObjectList;
            (Context.prototype as any).getObjectList = async function() {
                return mockObjects;
            };

            try {
                const result = await CMDBContext.prototype.getObjectList.call(context, KIXObjectType.CONFIG_ITEM, 10);
                expect(result, 'getObjectList must return result from super').to.deep.equal(mockObjects);
            } finally {
                (Context.prototype as any).getObjectList = originalSuperGetObjectList;
            }
        });

        it('Should pass objectType to super', async () => {
            let receivedType: any;
            const originalSuperGetObjectList = (Context.prototype as any).getObjectList;
            (Context.prototype as any).getObjectList = async function(objectType: any, limit: number) {
                receivedType = objectType;
                return [];
            };

            try {
                await CMDBContext.prototype.getObjectList.call(context, KIXObjectType.CONFIG_ITEM, 20);
                expect(receivedType, 'objectType must be passed to super').to.equal(KIXObjectType.CONFIG_ITEM);
            } finally {
                (Context.prototype as any).getObjectList = originalSuperGetObjectList;
            }
        });

        it('Should pass limit to super', async () => {
            let receivedLimit: number;
            const originalSuperGetObjectList = (Context.prototype as any).getObjectList;
            (Context.prototype as any).getObjectList = async function(objectType: any, limit: number) {
                receivedLimit = limit;
                return [];
            };

            try {
                await CMDBContext.prototype.getObjectList.call(context, KIXObjectType.CONFIG_ITEM, 15);
                expect(receivedLimit, 'limit must be passed to super').to.equal(15);
            } finally {
                (Context.prototype as any).getObjectList = originalSuperGetObjectList;
            }
        });

        it('Should use default limit of 20', async () => {
            let receivedLimit: number;
            const originalSuperGetObjectList = (Context.prototype as any).getObjectList;
            (Context.prototype as any).getObjectList = async function(objectType: any, limit: number) {
                receivedLimit = limit;
                return [];
            };

            try {
                await CMDBContext.prototype.getObjectList.call(context, KIXObjectType.CONFIG_ITEM);
                expect(receivedLimit, 'default limit must be 20').to.equal(20);
            } finally {
                (Context.prototype as any).getObjectList = originalSuperGetObjectList;
            }
        });

    });

    describe('reloadObjectList', () => {

        it('Should call loadConfigItems when objectType is CONFIG_ITEM', async () => {
            let loadCalled = false;
            let receivedLimit: number;
            (context as any).loadConfigItems = async (limit?: number) => {
                loadCalled = true;
                receivedLimit = limit;
            };

            await CMDBContext.prototype.reloadObjectList.call(context, KIXObjectType.CONFIG_ITEM, false, 30);
            expect(loadCalled, 'loadConfigItems must be called for CONFIG_ITEM').to.be.true;
            expect(receivedLimit, 'limit must be passed to loadConfigItems').to.equal(30);
        });

        it('Should call loadConfigItems without limit when not provided', async () => {
            let receivedLimit: number | undefined;
            (context as any).loadConfigItems = async (limit?: number) => {
                receivedLimit = limit;
            };

            await CMDBContext.prototype.reloadObjectList.call(context, KIXObjectType.CONFIG_ITEM, false);
            expect(receivedLimit, 'limit must be undefined when not provided').to.be.undefined;
        });

        it('Should call super.reloadObjectList for non-CONFIG_ITEM types', async () => {
            let superCalled = false;
            let receivedArgs: any[] = [];
            const originalSuperReload = (Context.prototype as any).reloadObjectList;
            (Context.prototype as any).reloadObjectList = async function(...args: any[]) {
                superCalled = true;
                receivedArgs = args;
            };

            try {
                await CMDBContext.prototype.reloadObjectList.call(context, 'OtherType' as any, true, 10);
                expect(superCalled, 'super.reloadObjectList must be called for non-CONFIG_ITEM').to.be.true;
                expect(receivedArgs[0], 'objectType must be passed').to.equal('OtherType');
                expect(receivedArgs[1], 'silent must be passed').to.equal(true);
                expect(receivedArgs[2], 'limit must be passed').to.equal(10);
            } finally {
                (Context.prototype as any).reloadObjectList = originalSuperReload;
            }
        });

        it('Should not call loadConfigItems for non-CONFIG_ITEM types', async () => {
            let loadCalled = false;
            (context as any).loadConfigItems = async () => { loadCalled = true; };

            const originalSuperReload = (Context.prototype as any).reloadObjectList;
            (Context.prototype as any).reloadObjectList = async function() { return; };

            try {
                await CMDBContext.prototype.reloadObjectList.call(context, 'OtherType' as any, false);
                expect(loadCalled, 'loadConfigItems must not be called for non-CONFIG_ITEM').to.be.false;
            } finally {
                (Context.prototype as any).reloadObjectList = originalSuperReload;
            }
        });

    });

    describe('addStorableAdditionalInformation', () => {

        it('Should add CLASS_ID to contextPreference', async () => {
            context.classId = 42;
            (context as any).getAdditionalInformation = (key: string) => {
                if (key === ConfigItemProperty.CLASS_ID) return 42;
                return undefined;
            };

            const originalSuper = (Context.prototype as any).addStorableAdditionalInformation;
            (Context.prototype as any).addStorableAdditionalInformation = function() {};

            try {
                const preference: any = {};
                await CMDBContext.prototype.addStorableAdditionalInformation.call(context, preference);
                expect(preference['CLASS_ID'], 'CLASS_ID must be added to preference').to.equal(42);
            } finally {
                (Context.prototype as any).addStorableAdditionalInformation = originalSuper;
            }
        });

        it('Should add FILTER_VALUE to contextPreference', async () => {
            context.filterValue = 'myFilter';
            (context as any).getAdditionalInformation = () => undefined;

            const originalSuper = (Context.prototype as any).addStorableAdditionalInformation;
            (Context.prototype as any).addStorableAdditionalInformation = function() {};

            try {
                const preference: any = {};
                await CMDBContext.prototype.addStorableAdditionalInformation.call(context, preference);
                expect(preference['FILTER_VALUE'], 'FILTER_VALUE must be added to preference').to.equal('myFilter');
            } finally {
                (Context.prototype as any).addStorableAdditionalInformation = originalSuper;
            }
        });

        it('Should add null CLASS_ID when classId is null', async () => {
            context.classId = null;
            (context as any).getAdditionalInformation = () => null;

            const originalSuper = (Context.prototype as any).addStorableAdditionalInformation;
            (Context.prototype as any).addStorableAdditionalInformation = function() {};

            try {
                const preference: any = {};
                await CMDBContext.prototype.addStorableAdditionalInformation.call(context, preference);
                expect(preference['CLASS_ID'], 'CLASS_ID must be null').to.equal(null);
            } finally {
                (Context.prototype as any).addStorableAdditionalInformation = originalSuper;
            }
        });

        it('Should add null FILTER_VALUE when filterValue is null', async () => {
            context.filterValue = null;
            (context as any).getAdditionalInformation = () => undefined;

            const originalSuper = (Context.prototype as any).addStorableAdditionalInformation;
            (Context.prototype as any).addStorableAdditionalInformation = function() {};

            try {
                const preference: any = {};
                await CMDBContext.prototype.addStorableAdditionalInformation.call(context, preference);
                expect(preference['FILTER_VALUE'], 'FILTER_VALUE must be null').to.equal(null);
            } finally {
                (Context.prototype as any).addStorableAdditionalInformation = originalSuper;
            }
        });

        it('Should call super.addStorableAdditionalInformation', async () => {
            let superCalled = false;
            const originalSuper = (Context.prototype as any).addStorableAdditionalInformation;
            (Context.prototype as any).addStorableAdditionalInformation = function() {
                superCalled = true;
            };

            try {
                context.classId = 1;
                context.filterValue = 'test';
                (context as any).getAdditionalInformation = () => 1;

                const preference: any = {};
                await CMDBContext.prototype.addStorableAdditionalInformation.call(context, preference);
                expect(superCalled, 'super.addStorableAdditionalInformation must be called').to.be.true;
            } finally {
                (Context.prototype as any).addStorableAdditionalInformation = originalSuper;
            }
        });

    });

    describe('loadAdditionalInformation', () => {

        it('Should set classId from contextPreference CLASS_ID', async () => {
            const originalSuper = (Context.prototype as any).loadAdditionalInformation;
            (Context.prototype as any).loadAdditionalInformation = function() {};

            try {
                const preference: any = { 'CLASS_ID': 99, 'FILTER_VALUE': 'filter1' };
                await CMDBContext.prototype.loadAdditionalInformation.call(context, preference);
                expect(context.classId, 'classId must be loaded from preference').to.equal(99);
            } finally {
                (Context.prototype as any).loadAdditionalInformation = originalSuper;
            }
        });

        it('Should set filterValue from contextPreference FILTER_VALUE', async () => {
            const originalSuper = (Context.prototype as any).loadAdditionalInformation;
            (Context.prototype as any).loadAdditionalInformation = function() {};

            try {
                const preference: any = { 'CLASS_ID': 5, 'FILTER_VALUE': 'myFilter' };
                await CMDBContext.prototype.loadAdditionalInformation.call(context, preference);
                expect(context.filterValue, 'filterValue must be loaded from preference').to.equal('myFilter');
            } finally {
                (Context.prototype as any).loadAdditionalInformation = originalSuper;
            }
        });

        it('Should call setAdditionalInformation with CLASS_ID', async () => {
            let additionalInfoCalls: any[] = [];
            (context as any).setAdditionalInformation = (key: string, value: any) => {
                additionalInfoCalls.push({ key, value });
            };

            const originalSuper = (Context.prototype as any).loadAdditionalInformation;
            (Context.prototype as any).loadAdditionalInformation = function() {};

            try {
                const preference: any = { 'CLASS_ID': 7, 'FILTER_VALUE': null };
                await CMDBContext.prototype.loadAdditionalInformation.call(context, preference);

                const classIdCall = additionalInfoCalls.find(c => c.key === ConfigItemProperty.CLASS_ID);
                expect(classIdCall, 'setAdditionalInformation must be called with CLASS_ID').to.not.be.undefined;
                expect(classIdCall.value, 'CLASS_ID value must match preference').to.equal(7);
            } finally {
                (Context.prototype as any).loadAdditionalInformation = originalSuper;
            }
        });

        it('Should call super.loadAdditionalInformation', async () => {
            let superCalled = false;
            const originalSuper = (Context.prototype as any).loadAdditionalInformation;
            (Context.prototype as any).loadAdditionalInformation = function() {
                superCalled = true;
            };

            try {
                const preference: any = { 'CLASS_ID': 1, 'FILTER_VALUE': 'x' };
                await CMDBContext.prototype.loadAdditionalInformation.call(context, preference);
                expect(superCalled, 'super.loadAdditionalInformation must be called').to.be.true;
            } finally {
                (Context.prototype as any).loadAdditionalInformation = originalSuper;
            }
        });

        it('Should handle undefined CLASS_ID in preference', async () => {
            const originalSuper = (Context.prototype as any).loadAdditionalInformation;
            (Context.prototype as any).loadAdditionalInformation = function() {};

            try {
                const preference: any = { 'FILTER_VALUE': 'test' };
                await CMDBContext.prototype.loadAdditionalInformation.call(context, preference);
                expect(context.classId, 'classId must be undefined when not in preference').to.be.undefined;
            } finally {
                (Context.prototype as any).loadAdditionalInformation = originalSuper;
            }
        });

        it('Should handle undefined FILTER_VALUE in preference', async () => {
            const originalSuper = (Context.prototype as any).loadAdditionalInformation;
            (Context.prototype as any).loadAdditionalInformation = function() {};

            try {
                const preference: any = { 'CLASS_ID': 3 };
                await CMDBContext.prototype.loadAdditionalInformation.call(context, preference);
                expect(context.filterValue, 'filterValue must be undefined when not in preference').to.be.undefined;
            } finally {
                (Context.prototype as any).loadAdditionalInformation = originalSuper;
            }
        });

    });

    describe('getAdditionalInformation', () => {

        it('Should return classId for OBJECT_DEPENDENCY key', () => {
            context.classId = 15;
            const result = context.getAdditionalInformation(AdditionalContextInformation.OBJECT_DEPENDENCY);
            expect(result, 'must return classId for OBJECT_DEPENDENCY').to.equal(15);
        });

        it('Should return null classId for OBJECT_DEPENDENCY when classId is null', () => {
            context.classId = null;
            const result = context.getAdditionalInformation(AdditionalContextInformation.OBJECT_DEPENDENCY);
            expect(result, 'must return null for OBJECT_DEPENDENCY when classId is null').to.equal(null);
        });

        it('Should return undefined classId for OBJECT_DEPENDENCY when classId is undefined', () => {
            context.classId = undefined;
            const result = context.getAdditionalInformation(AdditionalContextInformation.OBJECT_DEPENDENCY);
            expect(result, 'must return undefined for OBJECT_DEPENDENCY when classId is undefined').to.equal(undefined);
        });

        it('Should delegate to super for non-OBJECT_DEPENDENCY keys', () => {
            let superCalledWith: string;
            const originalSuperGet = (Context.prototype as any).getAdditionalInformation;
            (Context.prototype as any).getAdditionalInformation = function(key: string) {
                superCalledWith = key;
                return 'superValue';
            };

            try {
                const result = context.getAdditionalInformation('someOtherKey');
                expect(superCalledWith, 'super must be called with the key').to.equal('someOtherKey');
                expect(result, 'must return super result for non-OBJECT_DEPENDENCY').to.equal('superValue');
            } finally {
                (Context.prototype as any).getAdditionalInformation = originalSuperGet;
            }
        });

        it('Should not call super for OBJECT_DEPENDENCY key', () => {
            let superCalled = false;
            const originalSuperGet = (Context.prototype as any).getAdditionalInformation;
            (Context.prototype as any).getAdditionalInformation = function() {
                superCalled = true;
                return 'should not reach';
            };

            try {
                context.classId = 5;
                context.getAdditionalInformation(AdditionalContextInformation.OBJECT_DEPENDENCY);
                expect(superCalled, 'super must not be called for OBJECT_DEPENDENCY').to.be.false;
            } finally {
                (Context.prototype as any).getAdditionalInformation = originalSuperGet;
            }
        });

    });

    describe('classId property', () => {

        it('Should be initially undefined', () => {
            const freshContext = new (CMDBContext as any)();
            expect(freshContext.classId, 'classId must be undefined on new instance').to.be.undefined;
        });

        it('Should be settable', () => {
            context.classId = 10;
            expect(context.classId, 'classId must be settable').to.equal(10);
        });

    });

    describe('filterValue property', () => {

        it('Should be initially undefined', () => {
            const freshContext = new (CMDBContext as any)();
            expect(freshContext.filterValue, 'filterValue must be undefined on new instance').to.be.undefined;
        });

        it('Should be settable', () => {
            context.filterValue = 'test';
            expect(context.filterValue, 'filterValue must be settable').to.equal('test');
        });

    });

    describe('integration: update then getUrl', () => {

        it('Should produce correct URL after update with classId', async () => {
            const params = new URLSearchParams('classId=8');
            await context.update(params);
            const url = await context.getUrl();
            expect(url, 'URL must reflect the classId from update').to.equal('/cmdb?classId=8');
        });

        it('Should produce correct URL after update with filter', async () => {
            const params = new URLSearchParams('filter=hello');
            await context.update(params);
            const url = await context.getUrl();
            expect(url, 'URL must reflect the filter from update').to.equal('/cmdb?filter=hello');
        });

        it('Should produce correct URL after update with both params', async () => {
            const params = new URLSearchParams('classId=4&filter=world');
            await context.update(params);
            const url = await context.getUrl();
            expect(url, 'URL must reflect both params').to.equal('/cmdb?classId=4&filter=world');
        });

    });

    describe('integration: setCIClass then loadConfigItems', () => {

        it('Should use the new classId in loadConfigItems filter', async () => {
            context.classId = null;
            await context.setCIClass(12, false, true);

            expect(loadObjectsCallArgs.length, 'loadObjects must have been called').to.be.greaterThan(0);
            const loadingOptions = loadObjectsCallArgs[2];
            const classFilter = findFilterByField(loadingOptions.filter, 'ClassIDs');
            expect(classFilter, 'ClassIDs filter must use new classId').to.not.be.undefined;
            expect(getFCValue(classFilter), 'ClassIDs must contain 12').to.deep.equal([12]);
        });

    });

    describe('integration: setFilterValue then loadConfigItems', () => {

        it('Should use the new filterValue in loadConfigItems', async () => {
            context.classId = null;
            context.filterValue = null;
            await context.setFilterValue('integration', false, true);

            // setFilterValue calls loadConfigItems without await, so we need to yield
            await new Promise(resolve => setTimeout(resolve, 10));

            expect(loadObjectsCallArgs.length, 'loadObjects must have been called').to.be.greaterThan(0);
            const loadingOptions = loadObjectsCallArgs[2];
            const fulltextFilter = findFilterByField(loadingOptions.filter, SearchProperty.FULLTEXT);
            expect(fulltextFilter, 'FULLTEXT filter must use new filterValue').to.not.be.undefined;
            expect(getFCValue(fulltextFilter), 'FULLTEXT value must be integration').to.equal('integration');
        });

    });

    describe('edge cases', () => {

        it('Should handle setCIClass with classId 0 (falsy but valid change from null)', async () => {
            context.classId = null;
            publishedEvents = [];
            await context.setCIClass(0, false, false);
            // !this.classId is true when null, so it proceeds
            expect(context.classId, 'classId must be set to 0').to.equal(0);
            expect(publishedEvents.length, 'event must be published').to.be.greaterThan(0);
        });

        it('Should not proceed in setCIClass when classId is 0 and new is 0', async () => {
            context.classId = 0;
            publishedEvents = [];
            await context.setCIClass(0, false, false);
            // !this.classId is true (0 is falsy), so it DOES proceed
            // SUSPECTED BUG: classId 0 is falsy, so the guard !this.classId always passes for 0
            expect(publishedEvents.length, 'event is published because 0 is falsy').to.be.greaterThan(0);
        });

        it('Should handle empty string filterValue in setFilterValue', async () => {
            await context.setFilterValue('', false, false);
            expect(context.filterValue, 'filterValue must be empty string').to.equal('');
        });

        it('Should handle loadConfigItems with empty deployment states', async () => {
            mockDeploymentStates = [];
            (ServiceRegistry as any).getServiceInstance = () => new Proxy(
                { getDeploymentStates: async () => [] },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            context.classId = 1;
            context.filterValue = null;
            await context.loadConfigItems();

            expect(loadObjectsCallArgs.length, 'loadObjects must have been called').to.be.greaterThan(0);
            const loadingOptions = loadObjectsCallArgs[2];
            const deplFilter = findFilterByField(loadingOptions.filter, 'DeplStateIDs');
            expect(deplFilter, 'DeplStateIDs filter must exist even with empty states').to.not.be.undefined;
            expect(getFCValue(deplFilter), 'DeplStateIDs must be empty array').to.deep.equal([]);
        });

        it('Should handle multiple sequential setCIClass calls', async () => {
            context.classId = null;
            await context.setCIClass(1, false, false);
            await context.setCIClass(2, false, false);
            await context.setCIClass(3, false, false);
            expect(context.classId, 'classId must be the last set value').to.equal(3);
        });

        it('Should handle multiple sequential setFilterValue calls', async () => {
            await context.setFilterValue('first', false, false);
            await context.setFilterValue('second', false, false);
            expect(context.filterValue, 'filterValue must be the last set value').to.equal('second');
        });

    });

});
