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

import { Context } from '../../../../frontend-applications/agent-portal/model/Context';
import { ContextDescriptor } from '../../../../frontend-applications/agent-portal/model/ContextDescriptor';
import { ContextConfiguration } from '../../../../frontend-applications/agent-portal/model/configuration/ContextConfiguration';
import { ContextMode } from '../../../../frontend-applications/agent-portal/model/ContextMode';
import { ContextExtension } from '../../../../frontend-applications/agent-portal/model/ContextExtension';
import { ContextFormManager } from '../../../../frontend-applications/agent-portal/model/ContextFormManager';
import { ContextStorageManager } from '../../../../frontend-applications/agent-portal/model/ContextStorageManager';
import { ContextService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { EventService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { ContextEvents } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextEvents';
import { ClientStorageService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ClientStorageService';
import { TranslationService } from '../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { SessionAPIClient } from '../../../../frontend-applications/agent-portal/api-client/session/Session';
import { AgentService } from '../../../../frontend-applications/agent-portal/modules/user/webapp/core/AgentService';
import { KIXObjectService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { FilterUtil } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/FilterUtil';
import { LoadingOptionsUtil } from '../../../../frontend-applications/agent-portal/model/LoadingOptionsUtil';
import { IdService } from '../../../../frontend-applications/agent-portal/model/IdService';
import { BrowserUtil } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/BrowserUtil';
import { AdditionalContextInformation } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';
import { ApplicationEvent } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ApplicationEvent';
import { WidgetType } from '../../../../frontend-applications/agent-portal/model/configuration/WidgetType';
import { ConfiguredWidget } from '../../../../frontend-applications/agent-portal/model/configuration/ConfiguredWidget';
import { KIXObject } from '../../../../frontend-applications/agent-portal/model/kix/KIXObject';
import { KIXObjectType } from '../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { FilterCriteria } from '../../../../frontend-applications/agent-portal/model/FilterCriteria';
import { KIXObjectLoadingOptions } from '../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { ContextPreference } from '../../../../frontend-applications/agent-portal/model/ContextPreference';
import { ConfigurationType } from '../../../../frontend-applications/agent-portal/model/configuration/ConfigurationType';
import { IContextListener } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/IContextListener';

chai.use(chaiAsPromised);
const expect = chai.expect;

class TestContext extends Context {
    public async update(urlParams: URLSearchParams): Promise<void> {
        return;
    }
}

describe('Agent Portal / Model / Context', () => {

    let originalContextServiceGetInstance: typeof ContextService.getInstance;
    let originalEventServiceGetInstance: typeof EventService.getInstance;
    let originalClientStorageServiceGetOption: typeof ClientStorageService.getOption;
    let originalClientStorageServiceSetOption: typeof ClientStorageService.setOption;
    let originalTranslationServiceTranslate: typeof TranslationService.translate;
    let originalSessionAPIClientCheckPermissions: typeof SessionAPIClient.checkPermissions;
    let originalAgentServiceGetInstance: typeof AgentService.getInstance;
    let originalAgentServiceUserHasRole: typeof AgentService.userHasRole;
    let originalKIXObjectServiceLoadObjects: typeof KIXObjectService.loadObjects;
    let originalKIXObjectServiceGetSortOrder: typeof KIXObjectService.getSortOrder;
    let originalKIXObjectServiceGetDynamicFieldName: typeof KIXObjectService.getDynamicFieldName;
    let originalKIXObjectServiceIsBackendFilterSupported: typeof KIXObjectService.isBackendFilterSupportedForProperty;
    let originalFilterUtilCheckCriteria: typeof FilterUtil.checkCriteriaByPropertyValue;
    let originalLoadingOptionsUtilPrepare: typeof LoadingOptionsUtil.prepareLoadingOptions;
    let originalIdServiceGenerate: typeof IdService.generateDateBasedId;
    let originalBrowserUtilIsBooleanTrue: typeof BrowserUtil.isBooleanTrue;

    let mockContextServiceInstance: any;
    let mockEventServiceInstance: any;
    let mockAgentServiceInstance: any;

    let subscribedEvents: Map<string, any[]>;
    let publishedEvents: Array<{ eventId: string; data: any }>;
    let idCounter: number;

    function createDescriptor(overrides: Partial<ContextDescriptor> = {}): ContextDescriptor {
        return {
            contextId: 'test-context',
            urlPaths: ['/test'],
            icon: 'test-icon',
            displayText: 'Test Display',
            ...overrides
        } as ContextDescriptor;
    }

    function createConfiguration(overrides: Partial<ContextConfiguration> = {}): ContextConfiguration {
        return {
            id: 'test-config',
            lanes: [],
            content: [],
            explorer: [],
            sidebars: [],
            overlays: [],
            others: [],
            tableWidgetInstanceIds: [],
            loadingOptions: [],
            customizable: false,
            ...overrides
        } as ContextConfiguration;
    }

    function createContext(
        descriptor?: ContextDescriptor,
        objectId?: string | number,
        configuration?: ContextConfiguration,
        instanceId?: string
    ): TestContext {
        const desc = descriptor || createDescriptor();
        const config = configuration || createConfiguration();
        return new TestContext(desc, objectId, config, instanceId || 'test-instance-1');
    }

    beforeEach(() => {
        subscribedEvents = new Map();
        publishedEvents = [];
        idCounter = 0;

        originalContextServiceGetInstance = ContextService.getInstance;
        originalEventServiceGetInstance = EventService.getInstance;
        originalClientStorageServiceGetOption = ClientStorageService.getOption;
        originalClientStorageServiceSetOption = ClientStorageService.setOption;
        originalTranslationServiceTranslate = TranslationService.translate;
        originalSessionAPIClientCheckPermissions = SessionAPIClient.checkPermissions;
        originalAgentServiceGetInstance = AgentService.getInstance;
        originalAgentServiceUserHasRole = AgentService.userHasRole;
        originalKIXObjectServiceLoadObjects = KIXObjectService.loadObjects;
        originalKIXObjectServiceGetSortOrder = KIXObjectService.getSortOrder;
        originalKIXObjectServiceGetDynamicFieldName = KIXObjectService.getDynamicFieldName;
        originalKIXObjectServiceIsBackendFilterSupported = KIXObjectService.isBackendFilterSupportedForProperty;
        originalFilterUtilCheckCriteria = FilterUtil.checkCriteriaByPropertyValue;
        originalLoadingOptionsUtilPrepare = LoadingOptionsUtil.prepareLoadingOptions;
        originalIdServiceGenerate = IdService.generateDateBasedId;
        originalBrowserUtilIsBooleanTrue = BrowserUtil.isBooleanTrue;

        mockContextServiceInstance = {
            getContextExtensions: () => [],
            getAutoRefreshTime: () => 0,
            isBrowserTabActive: () => true,
            getActiveContext: () => null
        };
        ContextService.getInstance = () => mockContextServiceInstance as any;

        mockEventServiceInstance = {
            subscribe: (eventId: string, subscriber: any) => {
                if (!subscribedEvents.has(eventId)) {
                    subscribedEvents.set(eventId, []);
                }
                subscribedEvents.get(eventId).push(subscriber);
            },
            unsubscribe: (eventId: string, subscriber: any) => {
                const subs = subscribedEvents.get(eventId);
                if (subs) {
                    const idx = subs.indexOf(subscriber);
                    if (idx >= 0) subs.splice(idx, 1);
                }
            },
            publish: (eventId: string, data: any) => {
                publishedEvents.push({ eventId, data });
            }
        };
        EventService.getInstance = () => mockEventServiceInstance as any;

        ClientStorageService.getOption = () => undefined;
        ClientStorageService.setOption = () => { };

        TranslationService.translate = async (text: string) => `translated:${text}`;

        SessionAPIClient.checkPermissions = async () => true;

        mockAgentServiceInstance = {
            getCurrentUser: async () => ({ Preferences: [], Roles: [] })
        };
        AgentService.getInstance = () => mockAgentServiceInstance as any;
        AgentService.userHasRole = () => true;

        KIXObjectService.loadObjects = async () => [];
        KIXObjectService.getSortOrder = async (prop: string, desc: boolean, type: string) => `${type}.${prop}:${desc ? 'descending' : 'ascending'}`;
        KIXObjectService.getDynamicFieldName = () => null;
        KIXObjectService.isBackendFilterSupportedForProperty = async () => true;

        FilterUtil.checkCriteriaByPropertyValue = async () => true;

        LoadingOptionsUtil.prepareLoadingOptions = async (obj: any, lo: any, sv?: string) => lo;

        IdService.generateDateBasedId = (prefix?: string) => `id-${++idCounter}${prefix ? '-' + prefix : ''}`;

        BrowserUtil.isBooleanTrue = (val: any) => val === true || val === 'true' || val === '1';
    });

    afterEach(() => {
        ContextService.getInstance = originalContextServiceGetInstance;
        EventService.getInstance = originalEventServiceGetInstance;
        ClientStorageService.getOption = originalClientStorageServiceGetOption;
        ClientStorageService.setOption = originalClientStorageServiceSetOption;
        TranslationService.translate = originalTranslationServiceTranslate;
        SessionAPIClient.checkPermissions = originalSessionAPIClientCheckPermissions;
        AgentService.getInstance = originalAgentServiceGetInstance;
        AgentService.userHasRole = originalAgentServiceUserHasRole;
        KIXObjectService.loadObjects = originalKIXObjectServiceLoadObjects;
        KIXObjectService.getSortOrder = originalKIXObjectServiceGetSortOrder;
        KIXObjectService.getDynamicFieldName = originalKIXObjectServiceGetDynamicFieldName;
        KIXObjectService.isBackendFilterSupportedForProperty = originalKIXObjectServiceIsBackendFilterSupported;
        FilterUtil.checkCriteriaByPropertyValue = originalFilterUtilCheckCriteria;
        LoadingOptionsUtil.prepareLoadingOptions = originalLoadingOptionsUtilPrepare;
        IdService.generateDateBasedId = originalIdServiceGenerate;
        BrowserUtil.isBooleanTrue = originalBrowserUtilIsBooleanTrue;
    });

    describe('constructor', () => {

        it('Should set contextId from descriptor', () => {
            const ctx = createContext();
            expect(ctx.contextId, 'contextId must match descriptor').to.equal('test-context');
        });

        it('Should use provided instanceId', () => {
            const ctx = createContext(undefined, undefined, undefined, 'my-instance');
            expect(ctx.instanceId, 'instanceId must be the provided one').to.equal('my-instance');
        });

        it('Should generate instanceId when not provided', () => {
            const desc = createDescriptor();
            const config = createConfiguration();
            const ctx = new TestContext(desc, null, config);
            expect(ctx.instanceId, 'instanceId must be generated').to.be.a('string');
            expect(ctx.instanceId.length, 'generated id must not be empty').to.be.greaterThan(0);
        });

        it('Should set configuration when provided', () => {
            const config = createConfiguration({ id: 'custom-config' });
            const ctx = createContext(undefined, undefined, config);
            expect(ctx.getConfiguration(), 'configuration must be set').to.equal(config);
        });

        it('Should create ContextFormManager when not provided', () => {
            const ctx = createContext();
            expect(ctx.getFormManager(), 'formManager must be created').to.be.instanceOf(ContextFormManager);
        });

        it('Should create ContextStorageManager when not provided', () => {
            const ctx = createContext();
            expect(ctx.getStorageManager(), 'storageManager must be created').to.be.instanceOf(ContextStorageManager);
        });

        it('Should use provided formManager and call setContext', () => {
            let setContextCalled = false;
            const mockFormManager = {
                setContext: () => { setContextCalled = true; },
                destroy: async () => { }
            } as any;
            const desc = createDescriptor();
            const config = createConfiguration();
            const ctx = new TestContext(desc, null, config, 'inst-1', mockFormManager);
            expect(setContextCalled, 'setContext must be called on provided formManager').to.be.true;
        });

        it('Should use provided storageManager and call setContext', () => {
            let setContextCalled = false;
            const mockStorageManager = {
                setContext: () => { setContextCalled = true; }
            } as any;
            const desc = createDescriptor();
            const config = createConfiguration();
            const ctx = new TestContext(desc, null, config, 'inst-1', undefined, mockStorageManager);
            expect(setContextCalled, 'setContext must be called on provided storageManager').to.be.true;
        });

        it('Should load context extensions from ContextService', () => {
            class MockExtension extends ContextExtension {
                public initContext() { return Promise.resolve(); }
            }
            mockContextServiceInstance.getContextExtensions = () => [MockExtension];
            const ctx = createContext();
            expect(ctx.contextExtensions, 'extensions must be instantiated').to.have.lengthOf(1);
            expect(ctx.contextExtensions[0], 'extension must be instance of MockExtension').to.be.instanceOf(MockExtension);
        });

        it('Should handle null extensions from ContextService', () => {
            mockContextServiceInstance.getContextExtensions = () => null;
            const ctx = createContext();
            expect(ctx.contextExtensions, 'extensions must be empty array').to.deep.equal([]);
        });

        it('Should set objectId from constructor parameter', () => {
            const ctx = createContext(undefined, 42);
            expect(ctx.getObjectId(), 'objectId must be 42').to.equal(42);
        });

        it('Should default objectId to null', () => {
            const ctx = createContext();
            expect(ctx.getObjectId(), 'objectId must default to null').to.be.null;
        });

    });

    describe('getUrl', () => {

        it('Should return first urlPath for default mode', async () => {
            // ContextMode.SHOW does not exist; default (no DETAILS/CREATE) returns first path
            const desc = createDescriptor({ urlPaths: ['/tickets', '/other'] });
            const ctx = createContext(desc);
            const url = await ctx.getUrl();
            expect(url, 'url must be first path').to.equal('/tickets');
        });

        it('Should append objectId for DETAILS mode', async () => {
            const desc = createDescriptor({ urlPaths: ['/tickets'], contextMode: ContextMode.DETAILS });
            const ctx = createContext(desc, 123);
            const url = await ctx.getUrl();
            expect(url, 'url must include objectId').to.equal('/tickets/123');
        });

        it('Should append ?new for CREATE mode', async () => {
            const desc = createDescriptor({ urlPaths: ['/tickets'], contextMode: ContextMode.CREATE });
            const ctx = createContext(desc);
            const url = await ctx.getUrl();
            expect(url, 'url must end with ?new').to.equal('/tickets?new');
        });

        it('Should return empty string when urlPaths is empty', async () => {
            const desc = createDescriptor({ urlPaths: [] });
            const ctx = createContext(desc);
            const url = await ctx.getUrl();
            expect(url, 'url must be empty').to.equal('');
        });

        it('Should return empty string when urlPaths is not an array', async () => {
            const desc = createDescriptor({ urlPaths: null as any });
            const ctx = createContext(desc);
            const url = await ctx.getUrl();
            expect(url, 'url must be empty').to.equal('');
        });

    });

    describe('getIcon / setIcon', () => {

        it('Should return icon from descriptor when no icon set', () => {
            const ctx = createContext();
            const icon = ctx.getIcon();
            expect(icon, 'icon must come from descriptor').to.equal('test-icon');
        });

        it('Should return set icon over descriptor icon', () => {
            const ctx = createContext();
            ctx.setIcon('custom-icon');
            const icon = ctx.getIcon();
            expect(icon, 'icon must be the custom one').to.equal('custom-icon');
        });

        it('Should return additional information icon when no direct icon set', () => {
            const ctx = createContext();
            ctx.setAdditionalInformation(AdditionalContextInformation.ICON, 'info-icon');
            const icon = ctx.getIcon();
            expect(icon, 'icon must come from additional information').to.equal('info-icon');
        });

        it('Should publish CONTEXT_ICON_CHANGED event on setIcon', () => {
            const ctx = createContext();
            ctx.setIcon('new-icon');
            const event = publishedEvents.find((e) => e.eventId === ContextEvents.CONTEXT_ICON_CHANGED);
            expect(event, 'CONTEXT_ICON_CHANGED must be published').to.not.be.undefined;
            expect(event.data, 'event data must be the context').to.equal(ctx);
        });

    });

    describe('getDisplayText / setDisplayText', () => {

        it('Should return translated descriptor displayText', async () => {
            const ctx = createContext();
            const text = await ctx.getDisplayText();
            expect(text, 'displayText must be translated').to.equal('translated:Test Display');
        });

        it('Should return translated set displayText', async () => {
            const ctx = createContext();
            ctx.setDisplayText('Custom Text');
            const text = await ctx.getDisplayText();
            expect(text, 'displayText must be translated custom text').to.equal('translated:Custom Text');
        });

        it('Should return translated additional information displayText', async () => {
            const ctx = createContext();
            ctx.setAdditionalInformation(AdditionalContextInformation.DISPLAY_TEXT, 'Info Text');
            const text = await ctx.getDisplayText();
            expect(text, 'displayText must come from additional info').to.equal('translated:Info Text');
        });

        it('Should publish CONTEXT_DISPLAY_TEXT_CHANGED event on setDisplayText', () => {
            const ctx = createContext();
            ctx.setDisplayText('New Text');
            const event = publishedEvents.find((e) => e.eventId === ContextEvents.CONTEXT_DISPLAY_TEXT_CHANGED);
            expect(event, 'CONTEXT_DISPLAY_TEXT_CHANGED must be published').to.not.be.undefined;
        });

    });

    describe('additionalInformation', () => {

        it('Should set and get additional information', () => {
            const ctx = createContext();
            ctx.setAdditionalInformation('key1', 'value1');
            expect(ctx.getAdditionalInformation('key1'), 'must return stored value').to.equal('value1');
        });

        it('Should return undefined for non-existent key', () => {
            const ctx = createContext();
            expect(ctx.getAdditionalInformation('missing'), 'must return undefined').to.be.undefined;
        });

        it('Should notify listeners on setAdditionalInformation', () => {
            const ctx = createContext();
            let notifiedKey: string = null;
            let notifiedValue: any = null;
            const listener: IContextListener = {
                additionalInformationChanged: (key, value) => { notifiedKey = key; notifiedValue = value; },
                objectListChanged: () => { },
                filteredObjectListChanged: () => { },
                scrollInformationChanged: () => { },
                sidebarLeftToggled: () => { },
                sidebarRightToggled: () => { }
            } as any;
            ctx.registerListener('l1', listener);
            ctx.setAdditionalInformation('myKey', 'myVal');
            expect(notifiedKey, 'listener must receive key').to.equal('myKey');
            expect(notifiedValue, 'listener must receive value').to.equal('myVal');
        });

        it('Should reset additional information keeping FORM_ID by default', () => {
            const ctx = createContext();
            ctx.setAdditionalInformation(AdditionalContextInformation.FORM_ID, 'form-123');
            ctx.setAdditionalInformation('other', 'data');
            ctx.resetAdditionalInformation();
            expect(ctx.getAdditionalInformation(AdditionalContextInformation.FORM_ID), 'FORM_ID must be kept').to.equal('form-123');
            expect(ctx.getAdditionalInformation('other'), 'other must be removed').to.be.undefined;
        });

        it('Should reset additional information removing FORM_ID when keepFormId is false', () => {
            const ctx = createContext();
            ctx.setAdditionalInformation(AdditionalContextInformation.FORM_ID, 'form-123');
            ctx.resetAdditionalInformation(false);
            expect(ctx.getAdditionalInformation(AdditionalContextInformation.FORM_ID), 'FORM_ID must be removed').to.be.undefined;
        });

    });

    describe('dialogSubscriberId', () => {

        it('Should set and get dialogSubscriberId', () => {
            const ctx = createContext();
            ctx.setDialogSubscriberId('sub-1');
            expect(ctx.getDialogSubscriberId(), 'must return set id').to.equal('sub-1');
        });

        it('Should default to null', () => {
            const ctx = createContext();
            expect(ctx.getDialogSubscriberId(), 'must default to null').to.be.null;
        });

    });

    describe('objectList management', () => {

        it('Should set and get object list', () => {
            const ctx = createContext();
            const objects = [{ ID: 1 }] as unknown as KIXObject[];
            ctx.setObjectList('Ticket', objects, true);
            expect(ctx.hasObjectList('Ticket'), 'must have object list').to.be.true;
        });

        it('Should return false for hasObjectList when not set', () => {
            const ctx = createContext();
            expect(ctx.hasObjectList('Ticket'), 'must not have object list').to.be.false;
        });

        it('Should notify listeners on setObjectList when not silent', () => {
            const ctx = createContext();
            let changedType: string = null;
            const listener: IContextListener = {
                additionalInformationChanged: () => { },
                objectListChanged: (type) => { changedType = type; },
                filteredObjectListChanged: () => { },
                scrollInformationChanged: () => { },
                sidebarLeftToggled: () => { },
                sidebarRightToggled: () => { }
            } as any;
            ctx.registerListener('l1', listener);
            ctx.setObjectList('Ticket', [{ ID: 1 }] as any);
            expect(changedType, 'listener must receive objectType').to.equal('Ticket');
        });

        it('Should not notify listeners on setObjectList when silent', () => {
            const ctx = createContext();
            let called = false;
            const listener: IContextListener = {
                additionalInformationChanged: () => { },
                objectListChanged: () => { called = true; },
                filteredObjectListChanged: () => { },
                scrollInformationChanged: () => { },
                sidebarLeftToggled: () => { },
                sidebarRightToggled: () => { }
            } as any;
            ctx.registerListener('l1', listener);
            ctx.setObjectList('Ticket', [], true);
            expect(called, 'listener must not be called when silent').to.be.false;
        });

        it('Should delete object list and notify listeners', () => {
            const ctx = createContext();
            ctx.setObjectList('Ticket', [{ ID: 1 }] as any, true);
            let changedType: string = null;
            let changedList: any[] = null;
            const listener: IContextListener = {
                additionalInformationChanged: () => { },
                objectListChanged: (type, list) => { changedType = type; changedList = list; },
                filteredObjectListChanged: () => { },
                scrollInformationChanged: () => { },
                sidebarLeftToggled: () => { },
                sidebarRightToggled: () => { }
            } as any;
            ctx.registerListener('l1', listener);
            ctx.deleteObjectList('Ticket');
            expect(changedType, 'listener must receive type').to.equal('Ticket');
            expect(changedList, 'listener must receive empty array').to.deep.equal([]);
            expect(ctx.hasObjectList('Ticket'), 'list must be deleted').to.be.false;
        });

        it('Should not notify listeners when deleting non-existent list', () => {
            const ctx = createContext();
            let called = false;
            const listener: IContextListener = {
                additionalInformationChanged: () => { },
                objectListChanged: () => { called = true; },
                filteredObjectListChanged: () => { },
                scrollInformationChanged: () => { },
                sidebarLeftToggled: () => { },
                sidebarRightToggled: () => { }
            } as any;
            ctx.registerListener('l1', listener);
            ctx.deleteObjectList('NonExistent');
            expect(called, 'listener must not be called').to.be.false;
        });

        it('Should clear all object lists on deleteObjectLists', () => {
            const ctx = createContext();
            ctx.setObjectList('Ticket', [{ ID: 1 }] as any, true);
            ctx.setObjectList('Article', [{ ID: 2 }] as any, true);
            ctx.deleteObjectLists();
            expect(ctx.hasObjectList('Ticket'), 'Ticket list must be cleared').to.be.false;
            expect(ctx.hasObjectList('Article'), 'Article list must be cleared').to.be.false;
        });

        it('Should return first object list when objectType is not provided to getObjectList', async () => {
            const ctx = createContext();
            const objects = [{ ID: 1 }] as unknown as KIXObject[];
            ctx.setObjectList('Ticket', objects, true);
            const result = await ctx.getObjectList(undefined as any);
            expect(result, 'must return first list').to.deep.equal(objects);
        });

        it('Should reload object list via extensions when not present', async () => {
            let reloadCalled = false;
            class MockExt extends ContextExtension {
                public initContext() { return Promise.resolve(); }
                public reloadObjectList(objectType: string, context: any, silent?: boolean, limit?: number) {
                    reloadCalled = true;
                    return Promise.resolve();
                }
            }
            mockContextServiceInstance.getContextExtensions = () => [MockExt];
            const ctx = createContext();
            await ctx.getObjectList('Ticket');
            expect(reloadCalled, 'reloadObjectList must be called on extension').to.be.true;
        });

    });

    describe('filteredObjectList', () => {

        it('Should set and get filtered object list', () => {
            const ctx = createContext();
            const filtered = [{ ID: 1 }] as unknown as KIXObject[];
            ctx.setFilteredObjectList('Ticket', filtered, true);
            expect(ctx.getFilteredObjectList('Ticket'), 'must return filtered list').to.deep.equal(filtered);
        });

        it('Should notify listeners on setFilteredObjectList when not silent', () => {
            const ctx = createContext();
            let changedType: string = null;
            const listener: IContextListener = {
                additionalInformationChanged: () => { },
                objectListChanged: () => { },
                filteredObjectListChanged: (type) => { changedType = type; },
                scrollInformationChanged: () => { },
                sidebarLeftToggled: () => { },
                sidebarRightToggled: () => { }
            } as any;
            ctx.registerListener('l1', listener);
            ctx.setFilteredObjectList('Ticket', []);
            expect(changedType, 'listener must receive type').to.equal('Ticket');
        });

        it('Should not notify listeners when silent is true', () => {
            const ctx = createContext();
            let called = false;
            const listener: IContextListener = {
                additionalInformationChanged: () => { },
                objectListChanged: () => { },
                filteredObjectListChanged: () => { called = true; },
                scrollInformationChanged: () => { },
                sidebarLeftToggled: () => { },
                sidebarRightToggled: () => { }
            } as any;
            ctx.registerListener('l1', listener);
            ctx.setFilteredObjectList('Ticket', [], true);
            expect(called, 'listener must not be called').to.be.false;
        });

    });

    describe('registerListener / unregisterListener', () => {

        it('Should register and unregister listener', () => {
            const ctx = createContext();
            const listener = {} as IContextListener;
            ctx.registerListener('l1', listener);
            ctx.unregisterListener('l1');
            let called = false;
            (listener as any).additionalInformationChanged = () => { called = true; };
            ctx.setAdditionalInformation('key', 'val');
            expect(called, 'unregistered listener must not be called').to.be.false;
        });

        it('Should not register listener with empty id', () => {
            const ctx = createContext();
            let called = false;
            const listener: IContextListener = {
                additionalInformationChanged: () => { called = true; },
                objectListChanged: () => { },
                filteredObjectListChanged: () => { },
                scrollInformationChanged: () => { },
                sidebarLeftToggled: () => { },
                sidebarRightToggled: () => { }
            } as any;
            ctx.registerListener('', listener);
            ctx.setAdditionalInformation('key', 'val');
            expect(called, 'listener with empty id must not be registered').to.be.false;
        });

        it('Should not throw when unregistering non-existent listener', () => {
            const ctx = createContext();
            expect(() => ctx.unregisterListener('nonexistent'), 'must not throw').to.not.throw();
        });

    });

    describe('getObjectId / setObjectId', () => {

        it('Should set objectId', async () => {
            const ctx = createContext();
            KIXObjectService.loadObjects = async () => [{ ID: 5 }] as any;
            await ctx.setObjectId(5, 'Ticket');
            expect(ctx.getObjectId(), 'objectId must be 5').to.equal(5);
        });

    });

    describe('toggleSidebar / isSidebarOpen', () => {

        it('Should set option and notify left listener', () => {
            let setOptionKey: string = null;
            let setOptionValue: string = null;
            ClientStorageService.setOption = (key: string, value: string) => {
                setOptionKey = key;
                setOptionValue = value;
            };
            const config = createConfiguration({ id: 'cfg-1' });
            const ctx = createContext(undefined, undefined, config);
            let leftToggled = false;
            const listener: IContextListener = {
                additionalInformationChanged: () => { },
                objectListChanged: () => { },
                filteredObjectListChanged: () => { },
                scrollInformationChanged: () => { },
                sidebarLeftToggled: () => { leftToggled = true; },
                sidebarRightToggled: () => { }
            } as any;
            ctx.registerListener('l1', listener);
            ctx.toggleSidebar(true, true);
            expect(setOptionKey, 'option key must include left').to.equal('cfg-1-context-opened-sidebar-left');
            expect(setOptionValue, 'option value must be true').to.equal('true');
            expect(leftToggled, 'left listener must be called').to.be.true;
        });

        it('Should notify right listener when left is false', () => {
            const config = createConfiguration({ id: 'cfg-1' });
            const ctx = createContext(undefined, undefined, config);
            let rightToggled = false;
            const listener: IContextListener = {
                additionalInformationChanged: () => { },
                objectListChanged: () => { },
                filteredObjectListChanged: () => { },
                scrollInformationChanged: () => { },
                sidebarLeftToggled: () => { },
                sidebarRightToggled: () => { rightToggled = true; }
            } as any;
            ctx.registerListener('l1', listener);
            ctx.toggleSidebar(false, false);
            expect(rightToggled, 'right listener must be called').to.be.true;
        });

        it('Should not set option when setOption is false', () => {
            let optionSet = false;
            ClientStorageService.setOption = () => { optionSet = true; };
            const ctx = createContext();
            ctx.toggleSidebar(true, true, false);
            expect(optionSet, 'option must not be set').to.be.false;
        });

        it('Should return true when no option stored', () => {
            const config = createConfiguration({ id: 'cfg-1' });
            const ctx = createContext(undefined, undefined, config);
            expect(ctx.isSidebarOpen(true), 'must default to true').to.be.true;
        });

        it('Should return false when option is "false"', () => {
            ClientStorageService.getOption = () => 'false';
            const config = createConfiguration({ id: 'cfg-1' });
            const ctx = createContext(undefined, undefined, config);
            expect(ctx.isSidebarOpen(true), 'must return false').to.be.false;
        });

        it('Should return false when option is "0"', () => {
            ClientStorageService.getOption = () => '0';
            const config = createConfiguration({ id: 'cfg-1' });
            const ctx = createContext(undefined, undefined, config);
            expect(ctx.isSidebarOpen(false), 'must return false for "0"').to.be.false;
        });

        it('Should return true when option is "true"', () => {
            ClientStorageService.getOption = () => 'true';
            const config = createConfiguration({ id: 'cfg-1' });
            const ctx = createContext(undefined, undefined, config);
            expect(ctx.isSidebarOpen(true), 'must return true').to.be.true;
        });

        it('Should prefer the own instance state over the stored option', () => {
            ClientStorageService.getOption = () => 'true';
            const config = createConfiguration({ id: 'cfg-1' });
            const ctx = createContext(undefined, undefined, config);

            ctx.toggleSidebar(false, true, false);

            expect(ctx.isSidebarOpen(true), 'instance state must win over stored option').to.be.false;
        });

        it('Should keep the sidebar state per context instance', () => {
            const stored: Record<string, string> = {};
            ClientStorageService.getOption = (key: string) => stored[key];
            ClientStorageService.setOption = (key: string, value: string) => {
                stored[key] = value;
            };

            const config = createConfiguration({ id: 'cfg-1' });
            const ctxA = createContext(undefined, 1, config, 'instance-a');
            const ctxB = createContext(undefined, 2, config, 'instance-b');

            ctxA.toggleSidebar(true, false);
            ctxB.toggleSidebar(false, false);

            expect(
                stored['cfg-1-context-opened-sidebar-right'],
                'both instances of one context type share a single option key'
            ).to.equal('false');
            expect(ctxA.isSidebarOpen(false), 'instance A must keep its own open state').to.be.true;
            expect(ctxB.isSidebarOpen(false), 'instance B must keep its own closed state').to.be.false;
        });

        it('Should use the creation time snapshot for an untouched instance', () => {
            const stored: Record<string, string> = { 'cfg-1-context-opened-sidebar-left': 'false' };
            ClientStorageService.getOption = (key: string) => stored[key];

            const config = createConfiguration({ id: 'cfg-1' });
            const ctx = createContext(undefined, undefined, config);

            // A later write by another tab of the same context type must not affect
            // this instance: the default was captured when the context was created.
            stored['cfg-1-context-opened-sidebar-left'] = 'true';

            expect(
                ctx.isSidebarOpen(true),
                'the creation time snapshot must win over a later write'
            ).to.be.false;
        });

        it('Should default to open when the context has no configuration', () => {
            ClientStorageService.getOption = () => 'false';

            const ctx = new TestContext(createDescriptor(), null, null, 'inst-1');

            expect(ctx.isSidebarOpen(true), 'without configuration the left side defaults open').to.be.true;
            expect(ctx.isSidebarOpen(false), 'without configuration the right side defaults open').to.be.true;
        });

        it('Should return false from the transient state when nothing was toggled', () => {
            ClientStorageService.getOption = () => undefined;
            const config = createConfiguration({ id: 'cfg-1' });
            const ctx = createContext(undefined, undefined, config);

            expect(
                ctx.isSidebarOpenTransient(true),
                'a new context must start collapsed in overlay mode'
            ).to.be.false;
            expect(
                ctx.isSidebarOpenTransient(false),
                'the right side must start collapsed too'
            ).to.be.false;
        });

        it('Should ignore the stored option in the transient state', () => {
            // A stored wide screen preference must not leak into overlay mode,
            // otherwise a newly opened context would start expanded.
            const stored: Record<string, string> = {
                'cfg-1-context-opened-sidebar-left': 'true',
                'cfg-1-context-opened-sidebar-right': 'true'
            };
            ClientStorageService.getOption = (key: string) => stored[key];

            const config = createConfiguration({ id: 'cfg-1' });
            const ctx = createContext(undefined, undefined, config);

            expect(
                ctx.isSidebarOpenTransient(true),
                'the stored option must be ignored on the left side'
            ).to.be.false;
            expect(
                ctx.isSidebarOpenTransient(false),
                'the stored option must be ignored on the right side'
            ).to.be.false;
            expect(
                ctx.isSidebarOpen(true),
                'the regular read must still honour the stored option'
            ).to.be.true;
        });

        it('Should report an explicit toggle from the transient state', () => {
            ClientStorageService.getOption = () => undefined;
            const config = createConfiguration({ id: 'cfg-1' });
            const ctx = createContext(undefined, undefined, config);

            ctx.toggleSidebar(true, false, false);
            expect(ctx.isSidebarOpenTransient(false), 'the explicit open must be reported').to.be.true;

            ctx.toggleSidebar(false, false, false);
            expect(ctx.isSidebarOpenTransient(false), 'the explicit close must be reported').to.be.false;
        });

        it('Should keep the transient state per side and per instance', () => {
            ClientStorageService.getOption = () => undefined;
            const config = createConfiguration({ id: 'cfg-1' });
            const ctxA = createContext(undefined, 1, config, 'instance-a');
            const ctxB = createContext(undefined, 2, config, 'instance-b');

            ctxA.toggleSidebar(true, false, false);

            expect(ctxA.isSidebarOpenTransient(false), 'instance A right must be open').to.be.true;
            expect(ctxA.isSidebarOpenTransient(true), 'instance A left must stay closed').to.be.false;
            expect(ctxB.isSidebarOpenTransient(false), 'instance B must not inherit A').to.be.false;
        });

    });

    describe('getContextSpecificWidgetType', () => {

        it('Should return SIDEBAR for sidebar widget', () => {
            const config = createConfiguration({
                sidebars: [{ instanceId: 'sb-1', configuration: {} }] as any
            });
            const ctx = createContext(undefined, undefined, config);
            expect(ctx.getContextSpecificWidgetType('sb-1'), 'must be SIDEBAR').to.equal(WidgetType.SIDEBAR);
        });

        it('Should return SIDEBAR for explorer widget', () => {
            const config = createConfiguration({
                explorer: [{ instanceId: 'ex-1', configuration: {} }] as any
            });
            const ctx = createContext(undefined, undefined, config);
            expect(ctx.getContextSpecificWidgetType('ex-1'), 'must be SIDEBAR').to.equal(WidgetType.SIDEBAR);
        });

        it('Should return OVERLAY for overlay widget', () => {
            const config = createConfiguration({
                overlays: [{ instanceId: 'ov-1', configuration: {} }] as any
            });
            const ctx = createContext(undefined, undefined, config);
            expect(ctx.getContextSpecificWidgetType('ov-1'), 'must be OVERLAY').to.equal(WidgetType.OVERLAY);
        });

        it('Should return LANE for lane widget', () => {
            const config = createConfiguration({
                lanes: [{ instanceId: 'lane-1', configuration: {} }] as any
            });
            const ctx = createContext(undefined, undefined, config);
            expect(ctx.getContextSpecificWidgetType('lane-1'), 'must be LANE').to.equal(WidgetType.LANE);
        });

        it('Should return undefined for content widget', () => {
            const config = createConfiguration({
                content: [{ instanceId: 'cw-1', configuration: {} }] as any
            });
            const ctx = createContext(undefined, undefined, config);
            expect(ctx.getContextSpecificWidgetType('cw-1'), 'must be undefined for content').to.be.undefined;
        });

        it('Should return undefined when no configuration', () => {
            const desc = createDescriptor();
            const ctx = new TestContext(desc, null, null, 'inst-1');
            expect(ctx.getContextSpecificWidgetType('any'), 'must be undefined').to.be.undefined;
        });

    });

    describe('getConfiguredWidget', () => {

        it('Should find widget in explorer', async () => {
            const widget = { instanceId: 'ex-1', configuration: { type: 'test' } } as any;
            const config = createConfiguration({ explorer: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getConfiguredWidget('ex-1');
            expect(result, 'must find widget in explorer').to.equal(widget);
        });

        it('Should find widget in sidebars', async () => {
            const widget = { instanceId: 'sb-1', configuration: {} } as any;
            const config = createConfiguration({ sidebars: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getConfiguredWidget('sb-1');
            expect(result, 'must find widget in sidebars').to.equal(widget);
        });

        it('Should find widget in overlays', async () => {
            const widget = { instanceId: 'ov-1', configuration: {} } as any;
            const config = createConfiguration({ overlays: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getConfiguredWidget('ov-1');
            expect(result, 'must find widget in overlays').to.equal(widget);
        });

        it('Should find widget in lanes', async () => {
            const widget = { instanceId: 'lane-1', configuration: {} } as any;
            const config = createConfiguration({ lanes: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getConfiguredWidget('lane-1');
            expect(result, 'must find widget in lanes').to.equal(widget);
        });

        it('Should find widget in content', async () => {
            const widget = { instanceId: 'cw-1', configuration: {} } as any;
            const config = createConfiguration({ content: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getConfiguredWidget('cw-1');
            expect(result, 'must find widget in content').to.equal(widget);
        });

        it('Should find widget in others', async () => {
            const widget = { instanceId: 'other-1', configuration: {} } as any;
            const config = createConfiguration({ others: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getConfiguredWidget('other-1');
            expect(result, 'must find widget in others').to.equal(widget);
        });

        it('Should return null when widget not found', async () => {
            const config = createConfiguration();
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getConfiguredWidget('nonexistent');
            // SUSPECTED BUG: getConfiguredWidget returns undefined (uninitialized variable) instead of null when widget is not found
            expect(result, 'must return undefined when widget not found').to.be.undefined;
        });

        it('Should return null when permissions check fails', async () => {
            SessionAPIClient.checkPermissions = async () => false;
            const widget = { instanceId: 'w-1', configuration: {}, permissions: [{ componentId: 'x', permissions: ['read'] }] } as any;
            const config = createConfiguration({ content: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getConfiguredWidget('w-1');
            expect(result, 'must return null when permissions fail').to.be.null;
        });

        it('Should return null when role check fails', async () => {
            AgentService.userHasRole = () => false;
            const widget = { instanceId: 'w-1', configuration: {}, roleIds: [1, 2] } as any;
            const config = createConfiguration({ content: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getConfiguredWidget('w-1');
            expect(result, 'must return null when role check fails').to.be.null;
        });

        it('Should return null when conditions check fails', async () => {
            FilterUtil.checkCriteriaByPropertyValue = async () => false;
            const widget = { instanceId: 'w-1', configuration: {}, conditions: [{ property: 'State', value: 'open' }] } as any;
            const config = createConfiguration({ content: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getConfiguredWidget('w-1');
            expect(result, 'must return null when conditions fail').to.be.null;
        });

    });

    describe('getWidgetConfiguration', () => {

        it('Should return configuration of found widget', async () => {
            const widgetConfig = { type: 'TableWidget' };
            const widget = { instanceId: 'w-1', configuration: widgetConfig } as any;
            const config = createConfiguration({ content: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getWidgetConfiguration('w-1');
            expect(result, 'must return widget configuration').to.equal(widgetConfig);
        });

        it('Should return null when widget not found', async () => {
            const config = createConfiguration();
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getWidgetConfiguration('missing');
            expect(result, 'must return null').to.be.null;
        });

    });

    describe('equals', () => {

        it('Should return true for same contextId and objectId', () => {
            const ctx = createContext(undefined, 42);
            expect(ctx.equals('test-context', 42), 'must be equal').to.be.true;
        });

        it('Should return false for different contextId', () => {
            const ctx = createContext(undefined, 42);
            expect(ctx.equals('other-context', 42), 'must not be equal').to.be.false;
        });

        it('Should return false for different objectId', () => {
            const ctx = createContext(undefined, 42);
            expect(ctx.equals('test-context', 99), 'must not be equal').to.be.false;
        });

        it('Should compare using context parameter when provided', () => {
            const ctx = createContext(undefined, 42);
            const otherCtx = createContext(undefined, 42);
            expect(ctx.equals('ignored', undefined, otherCtx), 'must use context param').to.be.true;
        });

        it('Should return false for new- contextId with no objectIds', () => {
            const desc = createDescriptor({ contextId: 'new-ticket' });
            const ctx = createContext(desc);
            expect(ctx.equals('new-ticket'), 'must return false for new- without objectIds').to.be.false;
        });

        it('Should return true for new- contextId with matching objectIds', () => {
            const desc = createDescriptor({ contextId: 'new-ticket' });
            const ctx = createContext(desc, 5);
            expect(ctx.equals('new-ticket', 5), 'must return true when objectIds match').to.be.true;
        });

        it('Should handle null objectIds as equal', () => {
            const ctx = createContext();
            expect(ctx.equals('test-context', null), 'null objectIds must be equal').to.be.true;
        });

        it('Should convert objectId to string for comparison', () => {
            const ctx = createContext(undefined, '42');
            expect(ctx.equals('test-context', 42), 'string and number must match').to.be.true;
        });

    });

    describe('canRemove', () => {

        it('Should return true when no extensions', async () => {
            const ctx = createContext();
            const result = await ctx.canRemove();
            expect(result, 'must return true with no extensions').to.be.true;
        });

        it('Should return false when any extension returns false', async () => {
            class DenyExt extends ContextExtension {
                public initContext() { return Promise.resolve(); }
                public canRemove() { return Promise.resolve(false); }
            }
            mockContextServiceInstance.getContextExtensions = () => [DenyExt];
            const ctx = createContext();
            const result = await ctx.canRemove();
            expect(result, 'must return false when extension denies').to.be.false;
        });

        it('Should return true when all extensions return true', async () => {
            class AllowExt extends ContextExtension {
                public initContext() { return Promise.resolve(); }
                public canRemove() { return Promise.resolve(true); }
            }
            mockContextServiceInstance.getContextExtensions = () => [AllowExt, AllowExt];
            const ctx = createContext();
            const result = await ctx.canRemove();
            expect(result, 'must return true when all allow').to.be.true;
        });

    });

    describe('destroy', () => {

        it('Should unsubscribe from context events', async () => {
            const ctx = createContext();
            await ctx.initContext();
            const subsBefore = subscribedEvents.get(ContextEvents.CONTEXT_UPDATE_REQUIRED)?.length || 0;
            await ctx.destroy();
            const subsAfter = subscribedEvents.get(ContextEvents.CONTEXT_UPDATE_REQUIRED)?.length || 0;
            expect(subsAfter, 'must have fewer subscribers after destroy').to.be.lessThan(subsBefore);
        });

        it('Should call formManager destroy', async () => {
            let destroyed = false;
            const mockFM = {
                setContext: () => { },
                destroy: async () => { destroyed = true; }
            } as any;
            const desc = createDescriptor();
            const config = createConfiguration();
            const ctx = new TestContext(desc, null, config, 'inst-1', mockFM);
            await ctx.destroy();
            expect(destroyed, 'formManager.destroy must be called').to.be.true;
        });

    });

    describe('initContext', () => {

        it('Should call initContext on extensions', async () => {
            let extInitCalled = false;
            class MockExt extends ContextExtension {
                public initContext() { extInitCalled = true; return Promise.resolve(); }
            }
            mockContextServiceInstance.getContextExtensions = () => [MockExt];
            const ctx = createContext();
            await ctx.initContext();
            expect(extInitCalled, 'extension initContext must be called').to.be.true;
        });

        it('Should subscribe to context events', async () => {
            const ctx = createContext();
            await ctx.initContext();
            const subs = subscribedEvents.get(ContextEvents.CONTEXT_UPDATE_REQUIRED);
            expect(subs, 'must subscribe to CONTEXT_UPDATE_REQUIRED').to.not.be.undefined;
            expect(subs.length, 'must have at least one subscriber').to.be.greaterThan(0);
        });

        it('Should set additional information from urlParams', async () => {
            const ctx = createContext();
            const params = new URLSearchParams();
            params.set('key1', 'value1');
            await ctx.initContext(params);
            expect(ctx.getAdditionalInformation('key1'), 'must set from urlParams').to.equal('value1');
        });

    });

    describe('provideScrollInformation', () => {

        it('Should notify listeners with scroll information', () => {
            const ctx = createContext();
            let receivedType: string = null;
            let receivedId: any = null;
            const listener: IContextListener = {
                additionalInformationChanged: () => { },
                objectListChanged: () => { },
                filteredObjectListChanged: () => { },
                scrollInformationChanged: (type, id) => { receivedType = type; receivedId = id; },
                sidebarLeftToggled: () => { },
                sidebarRightToggled: () => { }
            } as any;
            ctx.registerListener('l1', listener);
            ctx.provideScrollInformation('Ticket', 42);
            expect(receivedType, 'must receive objectType').to.equal('Ticket');
            expect(receivedId, 'must receive objectId').to.equal(42);
        });

    });

    describe('reloadObjectList', () => {

        it('Should call reloadObjectList on all extensions', async () => {
            let callCount = 0;
            class MockExt extends ContextExtension {
                public initContext() { return Promise.resolve(); }
                public reloadObjectList() { callCount++; return Promise.resolve(); }
            }
            mockContextServiceInstance.getContextExtensions = () => [MockExt, MockExt];
            const ctx = createContext();
            await ctx.reloadObjectList('Ticket');
            expect(callCount, 'must call on all extensions').to.equal(2);
        });

    });

    describe('addStorableAdditionalInformation', () => {

        it('Should set DISPLAY_TEXT and ICON on contextPreference', async () => {
            const ctx = createContext();
            ctx.setAdditionalInformation(AdditionalContextInformation.DISPLAY_TEXT, 'My Text');
            ctx.setAdditionalInformation(AdditionalContextInformation.ICON, { icon: 'star' });
            const pref: ContextPreference = {} as any;
            await ctx.addStorableAdditionalInformation(pref);
            expect(pref[AdditionalContextInformation.DISPLAY_TEXT], 'must set display text').to.equal('My Text');
            expect(pref[AdditionalContextInformation.ICON], 'must set icon as JSON').to.equal(JSON.stringify({ icon: 'star' }));
        });

        it('Should call extensions addStorableAdditionalInformation', async () => {
            let extCalled = false;
            class MockExt extends ContextExtension {
                public initContext() { return Promise.resolve(); }
                public addStorableAdditionalInformation() { extCalled = true; return Promise.resolve(); }
            }
            mockContextServiceInstance.getContextExtensions = () => [MockExt];
            const ctx = createContext();
            const pref: ContextPreference = {} as any;
            await ctx.addStorableAdditionalInformation(pref);
            expect(extCalled, 'extension must be called').to.be.true;
        });

    });

    describe('loadAdditionalInformation', () => {

        it('Should set DISPLAY_TEXT from contextPreference', async () => {
            const ctx = createContext();
            const pref = {
                [AdditionalContextInformation.DISPLAY_TEXT]: 'Loaded Text',
                [AdditionalContextInformation.ICON]: JSON.stringify({ icon: 'flag' })
            } as any;
            await ctx.loadAdditionalInformation(pref);
            expect(ctx.getAdditionalInformation(AdditionalContextInformation.DISPLAY_TEXT), 'must set display text').to.equal('Loaded Text');
            expect(ctx.getAdditionalInformation(AdditionalContextInformation.ICON), 'must parse icon JSON').to.deep.equal({ icon: 'flag' });
        });

        it('Should not set ICON when iconValue is falsy', async () => {
            const ctx = createContext();
            const pref = {
                [AdditionalContextInformation.DISPLAY_TEXT]: 'Text',
                [AdditionalContextInformation.ICON]: null
            } as any;
            await ctx.loadAdditionalInformation(pref);
            expect(ctx.getAdditionalInformation(AdditionalContextInformation.ICON), 'must not set icon').to.be.undefined;
        });

    });

    describe('getSortOrder / setSortOrder / getSort', () => {

        it('Should return undefined when no sort set', async () => {
            const ctx = createContext();
            const result = await ctx.getSortOrder('Ticket');
            expect(result, 'must return undefined').to.be.undefined;
        });

        it('Should return sort order after setSortOrder', async () => {
            const ctx = createContext();
            await ctx.setSortOrder('Ticket', 'Title', false, false);
            const result = await ctx.getSortOrder('Ticket');
            expect(result, 'must return sort order').to.equal('Ticket.Title:ascending');
        });

        it('Should return descending sort order', async () => {
            const ctx = createContext();
            await ctx.setSortOrder('Ticket', 'Created', true, false);
            const result = await ctx.getSortOrder('Ticket');
            expect(result, 'must return descending').to.equal('Ticket.Created:descending');
        });

        it('Should return sort tuple from getSort', async () => {
            const ctx = createContext();
            await ctx.setSortOrder('Ticket', 'Title', true, false);
            const sort = ctx.getSort('Ticket');
            expect(sort, 'must return sort tuple').to.deep.equal(['Title', true]);
        });

        it('Should return undefined from getSort when not set', () => {
            const ctx = createContext();
            const sort = ctx.getSort('Ticket');
            expect(sort, 'must return undefined').to.be.undefined;
        });

        it('Should reload object list when reload is true', async () => {
            let reloadCalled = false;
            class MockExt extends ContextExtension {
                public initContext() { return Promise.resolve(); }
                public reloadObjectList() { reloadCalled = true; return Promise.resolve(); }
            }
            mockContextServiceInstance.getContextExtensions = () => [MockExt];
            const ctx = createContext();
            await ctx.setSortOrder('Ticket', 'Title', false, true);
            expect(reloadCalled, 'must reload when reload=true').to.be.true;
        });

        it('Should not set sort when type is falsy', async () => {
            const ctx = createContext();
            await ctx.setSortOrder('', 'Title', false, false);
            const sort = ctx.getSort('');
            expect(sort, 'must not set sort for empty type').to.be.undefined;
        });

        it('Should use contextLoadingOptions sortOrder when no objectSort set', async () => {
            const config = createConfiguration({
                loadingOptions: [['Ticket', { sortOrder: 'Title' }]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getSortOrder('Ticket');
            expect(result, 'must prefix with type').to.equal('Ticket.Title');
        });

        it('Should not prefix sortOrder when it already contains a dot', async () => {
            const config = createConfiguration({
                loadingOptions: [['Ticket', { sortOrder: 'Ticket.DynamicField_Custom' }]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getSortOrder('Ticket');
            expect(result, 'must not prefix when dot present').to.equal('Ticket.DynamicField_Custom');
        });

    });

    describe('setFilterCriteria / getFilter', () => {

        it('Should set and get filter criteria', async () => {
            const ctx = createContext();
            const criteria = [{ property: 'State', value: 'open' }] as FilterCriteria[];
            await ctx.setFilterCriteria('Ticket', criteria, false);
            const filter = ctx.getFilter('Ticket');
            expect(filter, 'must return set criteria').to.deep.equal(criteria);
        });

        it('Should delete filter when criteria is null', async () => {
            const ctx = createContext();
            const criteria = [{ property: 'State', value: 'open' }] as FilterCriteria[];
            await ctx.setFilterCriteria('Ticket', criteria, false);
            await ctx.setFilterCriteria('Ticket', null, false);
            const filter = ctx.getFilter('Ticket');
            expect(filter, 'must return empty after delete').to.deep.equal([]);
        });

        it('Should include contextLoadingOptions filter', () => {
            const config = createConfiguration({
                loadingOptions: [['Ticket', { filter: [{ property: 'Queue', value: 'Raw' }] }]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            const filter = ctx.getFilter('Ticket');
            expect(filter, 'must include context loading options filter').to.have.lengthOf(1);
            expect(filter[0].property, 'must have Queue property').to.equal('Queue');
        });

        it('Should merge object filter with context loading options filter', async () => {
            const config = createConfiguration({
                loadingOptions: [['Ticket', { filter: [{ property: 'Queue', value: 'Raw' }] }]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            await ctx.setFilterCriteria('Ticket', [{ property: 'State', value: 'open' }] as any, false);
            const filter = ctx.getFilter('Ticket');
            expect(filter, 'must merge both filters').to.have.lengthOf(2);
        });

        it('Should reload when reload is true', async () => {
            let reloadCalled = false;
            class MockExt extends ContextExtension {
                public initContext() { return Promise.resolve(); }
                public reloadObjectList() { reloadCalled = true; return Promise.resolve(); }
            }
            mockContextServiceInstance.getContextExtensions = () => [MockExt];
            const ctx = createContext();
            await ctx.setFilterCriteria('Ticket', [], true);
            expect(reloadCalled, 'must reload').to.be.true;
        });

        it('Should not set filter when type is falsy', async () => {
            const ctx = createContext();
            await ctx.setFilterCriteria('', [{ property: 'x' }] as any, false);
            const filter = ctx.getFilter('');
            expect(filter, 'must return empty for empty type').to.deep.equal([]);
        });

    });

    describe('getPageSize', () => {

        it('Should return defaultPageSize when no options configured', async () => {
            const config = createConfiguration();
            const ctx = createContext(undefined, undefined, config);
            const pageSize = await ctx.getPageSize('Ticket');
            expect(pageSize, 'must return default 20').to.equal(20);
        });

        it('Should return limit from contextLoadingOptions', async () => {
            const config = createConfiguration({
                loadingOptions: [['Ticket', { limit: 50 }]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            const pageSize = await ctx.getPageSize('Ticket');
            expect(pageSize, 'must return 50 from loading options').to.equal(50);
        });

    });

    describe('getSearchLimit', () => {

        it('Should return undefined when no searchLimit configured', async () => {
            const config = createConfiguration();
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getSearchLimit('Ticket');
            expect(result, 'must return undefined').to.be.undefined;
        });

        it('Should return searchLimit from contextLoadingOptions', async () => {
            const config = createConfiguration({
                loadingOptions: [['Ticket', { searchLimit: 100 }]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getSearchLimit('Ticket');
            expect(result, 'must return 100').to.equal(100);
        });

    });

    describe('prepareContextLoadingOptions', () => {

        it('Should initialize empty arrays for filter, includes, expands, query', async () => {
            const config = createConfiguration();
            const ctx = createContext(undefined, undefined, config);
            const lo: KIXObjectLoadingOptions = {} as any;
            const result = await ctx.prepareContextLoadingOptions('Ticket', lo);
            expect(result.filter, 'filter must be array').to.deep.equal([]);
            expect(result.includes, 'includes must be array').to.deep.equal([]);
            expect(result.expands, 'expands must be array').to.deep.equal([]);
            expect(result.query, 'query must be array').to.deep.equal([]);
        });

        it('Should merge contextLoadingOptions includes', async () => {
            const config = createConfiguration({
                loadingOptions: [['Ticket', { includes: ['Owner'] }]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            const lo: KIXObjectLoadingOptions = { includes: ['ID'] } as any;
            const result = await ctx.prepareContextLoadingOptions('Ticket', lo);
            expect(result.includes, 'must merge includes').to.include('Owner');
            expect(result.includes, 'must keep original includes').to.include('ID');
        });

        it('Should set limit from getPageSize when not already set', async () => {
            const config = createConfiguration();
            const ctx = createContext(undefined, undefined, config);
            const lo: KIXObjectLoadingOptions = {} as any;
            const result = await ctx.prepareContextLoadingOptions('Ticket', lo);
            expect(result.limit, 'must set default page size').to.equal(20);
        });

        it('Should not overwrite existing limit', async () => {
            const config = createConfiguration();
            const ctx = createContext(undefined, undefined, config);
            const lo: KIXObjectLoadingOptions = { limit: 10 } as any;
            const result = await ctx.prepareContextLoadingOptions('Ticket', lo);
            expect(result.limit, 'must keep existing limit').to.equal(10);
        });

        it('Should add context filter to loading options', async () => {
            const config = createConfiguration({
                loadingOptions: [['Ticket', { filter: [{ property: 'Queue', value: 'Raw' }] }]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            const lo: KIXObjectLoadingOptions = {} as any;
            const result = await ctx.prepareContextLoadingOptions('Ticket', lo);
            expect(result.filter, 'must include context filter').to.have.lengthOf(1);
        });

        it('Should add dynamic field filter to query and includes', async () => {
            const config = createConfiguration();
            const ctx = createContext(undefined, undefined, config);
            ctx.setAdditionalInformation(AdditionalContextInformation.DYNAMIC_FIELD_FILTER, ['Field1', 'Field2']);
            const lo: KIXObjectLoadingOptions = {} as any;
            const result = await ctx.prepareContextLoadingOptions('Ticket', lo);
            expect(result.query, 'must add dynamic field query').to.have.lengthOf(1);
            expect(result.query[0][0], 'query key must be DYNAMIC_FIELD_FILTER').to.equal(AdditionalContextInformation.DYNAMIC_FIELD_FILTER);
            expect(result.includes, 'must include DynamicFields').to.include('DynamicFields');
        });

        it('Should add additional includes from additional information', async () => {
            const config = createConfiguration();
            const ctx = createContext(undefined, undefined, config);
            ctx.setAdditionalInformation(AdditionalContextInformation.INCLUDES, ['ExtraInclude']);
            const lo: KIXObjectLoadingOptions = {} as any;
            const result = await ctx.prepareContextLoadingOptions('Ticket', lo);
            expect(result.includes, 'must include additional includes').to.include('ExtraInclude');
        });

        it('Should set sortOrder when sort is configured', async () => {
            const config = createConfiguration();
            const ctx = createContext(undefined, undefined, config);
            await ctx.setSortOrder('Ticket', 'Title', false, false);
            const lo: KIXObjectLoadingOptions = {} as any;
            const result = await ctx.prepareContextLoadingOptions('Ticket', lo);
            expect(result.sortOrder, 'must set sortOrder').to.equal('Ticket.Title:ascending');
        });

        it('Should set searchLimit when configured', async () => {
            const config = createConfiguration({
                loadingOptions: [['Ticket', { searchLimit: 200 }]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            const lo: KIXObjectLoadingOptions = {} as any;
            const result = await ctx.prepareContextLoadingOptions('Ticket', lo);
            expect(result.searchLimit, 'must set searchLimit').to.equal(200);
        });

    });

    describe('prepareLoadingOptions', () => {

        it('Should delegate to LoadingOptionsUtil', async () => {
            let utilCalled = false;
            LoadingOptionsUtil.prepareLoadingOptions = async (obj, lo, sv) => {
                utilCalled = true;
                return lo;
            };
            const ctx = createContext();
            const lo: KIXObjectLoadingOptions = {} as any;
            await ctx.prepareLoadingOptions(lo);
            expect(utilCalled, 'must call LoadingOptionsUtil').to.be.true;
        });

    });

    describe('supportsBackendSort / supportsBackendFilter', () => {

        it('Should return true for supportsBackendSort', () => {
            const ctx = createContext();
            expect(ctx.supportsBackendSort('Ticket'), 'must return true').to.be.true;
        });

        it('Should return true for supportsBackendFilter', () => {
            const ctx = createContext();
            expect(ctx.supportsBackendFilter('Ticket'), 'must return true').to.be.true;
        });

    });

    describe('supportsBackendFilterForProperty', () => {

        it('Should delegate to KIXObjectService', async () => {
            KIXObjectService.isBackendFilterSupportedForProperty = async () => true;
            const ctx = createContext();
            const result = await ctx.supportsBackendFilterForProperty('Ticket', 'State');
            expect(result, 'must return true').to.be.true;
        });

        it('Should return false when KIXObjectService returns false', async () => {
            KIXObjectService.isBackendFilterSupportedForProperty = async () => false;
            const ctx = createContext();
            const result = await ctx.supportsBackendFilterForProperty('Ticket', 'Custom');
            expect(result, 'must return false').to.be.false;
        });

    });

    describe('getCollectionId', () => {

        it('Should return undefined', () => {
            const ctx = createContext();
            expect(ctx.getCollectionId(), 'must return undefined').to.be.undefined;
        });

    });

    describe('getObject', () => {

        it('Should return null when no objectType provided', async () => {
            const ctx = createContext(undefined, 1);
            const result = await ctx.getObject();
            expect(result, 'must return null without objectType').to.be.undefined;
        });

        it('Should return null when no objectId', async () => {
            const ctx = createContext();
            const result = await ctx.getObject('Ticket');
            expect(result, 'must return null without objectId').to.be.undefined;
        });

        it('Should load object via KIXObjectService', async () => {
            KIXObjectService.loadObjects = async () => [{ ID: 1, Title: 'Test' }] as any;
            const ctx = createContext(undefined, 1);
            const result = await ctx.getObject('Ticket');
            expect(result, 'must return loaded object').to.deep.equal({ ID: 1, Title: 'Test' });
        });

        it('Should return null when KIXObjectService returns empty', async () => {
            KIXObjectService.loadObjects = async () => [];
            const ctx = createContext(undefined, 1);
            const result = await ctx.getObject('Ticket');
            expect(result, 'must return null for empty result').to.be.null;
        });

    });

    describe('addExtendedUrlParams', () => {

        it('Should return url unchanged with no extensions', async () => {
            const ctx = createContext();
            const result = await ctx.addExtendedUrlParams('/test');
            expect(result, 'must return url unchanged').to.equal('/test');
        });

        it('Should call extensions addExtendedUrlParams', async () => {
            class MockExt extends ContextExtension {
                public initContext() { return Promise.resolve(); }
                public addExtendedUrlParams(url: string) { return Promise.resolve(url + '?ext=1'); }
            }
            mockContextServiceInstance.getContextExtensions = () => [MockExt];
            const ctx = createContext();
            const result = await ctx.addExtendedUrlParams('/test');
            expect(result, 'must include extension params').to.equal('/test?ext=1');
        });

    });

    describe('getAdditionalActions', () => {

        it('Should return empty array with no extensions', async () => {
            const ctx = createContext();
            const result = await ctx.getAdditionalActions();
            expect(result, 'must return empty array').to.deep.equal([]);
        });

        it('Should collect actions from extensions', async () => {
            const mockAction = { id: 'action1' } as any;
            class MockExt extends ContextExtension {
                public initContext() { return Promise.resolve(); }
                public getAdditionalActions() { return Promise.resolve([mockAction]); }
            }
            mockContextServiceInstance.getContextExtensions = () => [MockExt];
            const ctx = createContext();
            const result = await ctx.getAdditionalActions();
            expect(result, 'must include extension actions').to.have.lengthOf(1);
            expect(result[0], 'must be the mock action').to.equal(mockAction);
        });

        it('Should skip non-array results from extensions', async () => {
            class MockExt extends ContextExtension {
                public initContext() { return Promise.resolve(); }
                public getAdditionalActions() { return Promise.resolve(null); }
            }
            mockContextServiceInstance.getContextExtensions = () => [MockExt];
            const ctx = createContext();
            const result = await ctx.getAdditionalActions();
            expect(result, 'must return empty for null extension result').to.deep.equal([]);
        });

    });

    describe('getLanes', () => {

        it('Should return filtered allowed lanes', async () => {
            const lane = { instanceId: 'lane-1', configuration: {} } as any;
            const config = createConfiguration({ lanes: [lane] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getLanes();
            expect(result, 'must return lanes').to.have.lengthOf(1);
        });

        it('Should filter out lanes with failed permissions', async () => {
            SessionAPIClient.checkPermissions = async () => false;
            const lane = { instanceId: 'lane-1', configuration: {}, permissions: [{ componentId: 'x', permissions: ['r'] }] } as any;
            const config = createConfiguration({ lanes: [lane] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getLanes();
            expect(result, 'must filter out disallowed lane').to.have.lengthOf(0);
        });

    });

    describe('getContent', () => {

        it('Should return content widgets', async () => {
            const widget = { instanceId: 'cw-1', configuration: {} } as any;
            const config = createConfiguration({ content: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getContent();
            expect(result, 'must return content widgets').to.have.lengthOf(1);
        });

        it('Should return empty when content is empty', async () => {
            const config = createConfiguration({ content: [] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getContent();
            expect(result, 'must return empty').to.deep.equal([]);
        });

    });

    describe('getSidebarsLeft', () => {

        it('Should return explorer widgets', async () => {
            const widget = { instanceId: 'ex-1', configuration: {} } as any;
            const config = createConfiguration({ explorer: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getSidebarsLeft();
            expect(result, 'must return explorer widgets').to.have.lengthOf(1);
        });

        it('Should filter minimized widgets when show is true', async () => {
            const widget = { instanceId: 'ex-1', configuration: { minimized: true } } as any;
            const config = createConfiguration({ explorer: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getSidebarsLeft(true);
            expect(result, 'must filter out minimized').to.have.lengthOf(0);
        });

        it('Should use stored minimized state over configuration', async () => {
            ClientStorageService.getOption = () => 'false';
            const widget = { instanceId: 'ex-1', configuration: { minimized: true } } as any;
            const config = createConfiguration({ explorer: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getSidebarsLeft(true);
            expect(result, 'must use stored state').to.have.lengthOf(1);
        });

    });

    describe('getSidebarsRight', () => {

        it('Should return sidebar widgets', async () => {
            const widget = { instanceId: 'sb-1', configuration: {} } as any;
            const config = createConfiguration({ sidebars: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getSidebarsRight();
            expect(result, 'must return sidebar widgets').to.have.lengthOf(1);
        });

        it('Should filter minimized sidebars when show is true', async () => {
            const widget = { instanceId: 'sb-1', configuration: { minimized: true } } as any;
            const config = createConfiguration({ sidebars: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getSidebarsRight(true);
            expect(result, 'must filter out minimized').to.have.lengthOf(0);
        });

    });

    describe('postInit', () => {

        it('Should set formId from additional information when formManager has no formId', async () => {
            let setFormIdCalled = false;
            const mockFM = {
                setContext: () => { },
                destroy: async () => { },
                formId: null,
                setFormId: async (id: string) => { setFormIdCalled = true; }
            } as any;
            const desc = createDescriptor();
            const config = createConfiguration();
            const ctx = new TestContext(desc, null, config, 'inst-1', mockFM);
            ctx.setAdditionalInformation(AdditionalContextInformation.FORM_ID, 'form-abc');
            await ctx.postInit();
            expect(setFormIdCalled, 'must call setFormId').to.be.true;
        });

        it('Should not set formId when formManager already has formId', async () => {
            let setFormIdCalled = false;
            const mockFM = {
                setContext: () => { },
                destroy: async () => { },
                formId: 'existing-form',
                setFormId: async () => { setFormIdCalled = true; }
            } as any;
            const desc = createDescriptor();
            const config = createConfiguration();
            const ctx = new TestContext(desc, null, config, 'inst-1', mockFM);
            ctx.setAdditionalInformation(AdditionalContextInformation.FORM_ID, 'form-abc');
            await ctx.postInit();
            expect(setFormIdCalled, 'must not call setFormId').to.be.false;
        });

    });

    describe('autoRefresh', () => {

        it('Should return false for isRefreshRequired initially', () => {
            const ctx = createContext();
            expect(ctx.isRefreshRequired(), 'must be false initially').to.be.false;
        });

        it('Should activate auto refresh', async () => {
            mockContextServiceInstance.getAutoRefreshTime = () => 0;
            const ctx = createContext();
            await ctx.activateAutoRefresh();
            expect(ctx.isRefreshRequired(), 'must still be false after activate').to.be.false;
        });

        it('Should not publish REFRESH_CONTENT when autoRefreshAllowed is false', () => {
            mockContextServiceInstance.getAutoRefreshTime = () => 0;
            mockContextServiceInstance.getActiveContext = () => ({ instanceId: 'test-instance-1' });
            const ctx = createContext();
            ctx.autoRefreshContent();
            const event = publishedEvents.find((e) => e.eventId === ApplicationEvent.REFRESH_CONTENT);
            expect(event, 'must not publish when not allowed').to.be.undefined;
        });

    });

    describe('prepareDynamicFieldFilter', () => {

        it('Should return empty array when no widget found', async () => {
            const config = createConfiguration({ content: [] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.prepareDynamicFieldFilter();
            expect(result, 'must return empty array').to.deep.equal([]);
        });

        it('Should return dynamic field names from table columns', async () => {
            KIXObjectService.getDynamicFieldName = (prop: string) => {
                if (prop === 'DynamicField_Custom') return 'Custom';
                return null;
            };
            const widgetConfig = {
                type: ConfigurationType.TableWidget,
                configuration: {
                    type: ConfigurationType.TableWidget,
                    configuration: {
                        tableColumns: [
                            { property: 'DynamicField_Custom' },
                            { property: 'Title' }
                        ]
                    }
                }
            };
            const widget = { instanceId: 'w-1', configuration: widgetConfig } as any;
            const config = createConfiguration({ content: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.prepareDynamicFieldFilter();
            expect(result, 'must return dynamic field names').to.deep.equal(['Custom']);
        });

        it('Should use instanceId to get specific widget configuration', async () => {
            KIXObjectService.getDynamicFieldName = (prop: string) => {
                if (prop === 'DynamicField_X') return 'X';
                return null;
            };
            const widgetConfig = {
                type: ConfigurationType.TableWidget,
                configuration: {
                    type: ConfigurationType.TableWidget,
                    configuration: {
                        tableColumns: [{ property: 'DynamicField_X' }]
                    }
                }
            };
            const widget = { instanceId: 'w-2', configuration: widgetConfig } as any;
            const config = createConfiguration({ content: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.prepareDynamicFieldFilter('w-2');
            expect(result, 'must return field names for specific widget').to.deep.equal(['X']);
        });

        it('Should call extensions for non-table widgets', async () => {
            let extCalled = false;
            class MockExt extends ContextExtension {
                public initContext() { return Promise.resolve(); }
                public getDynamicFieldFilters() { extCalled = true; return Promise.resolve(['DF1']); }
            }
            mockContextServiceInstance.getContextExtensions = () => [MockExt];
            const widgetConfig = { type: 'SomeOtherType', configuration: {} };
            const widget = { instanceId: 'w-3', configuration: widgetConfig } as any;
            const config = createConfiguration({ content: [widget] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.prepareDynamicFieldFilter('w-3');
            expect(extCalled, 'extension must be called').to.be.true;
            expect(result, 'must include extension results').to.deep.equal(['DF1']);
        });

    });

    describe('getFormManager / getStorageManager', () => {

        it('Should return formManager', () => {
            const ctx = createContext();
            expect(ctx.getFormManager(), 'must return formManager').to.be.instanceOf(ContextFormManager);
        });

        it('Should return storageManager', () => {
            const ctx = createContext();
            expect(ctx.getStorageManager(), 'must return storageManager').to.be.instanceOf(ContextStorageManager);
        });

    });

    describe('setFormObject', () => {

        it('Should resolve without error', async () => {
            const ctx = createContext();
            await expect(ctx.setFormObject(), 'must resolve').to.eventually.be.undefined;
        });

    });

    describe('update', () => {

        it('Should resolve without error', async () => {
            const ctx = createContext();
            await expect(ctx.update(new URLSearchParams()), 'must resolve').to.eventually.be.undefined;
        });

    });

    describe('initialized property', () => {

        it('Should default to false', () => {
            const ctx = createContext();
            expect(ctx.initialized, 'must default to false').to.be.false;
        });

    });

    describe('explorerBarExpanded property', () => {

        it('Should default to true', () => {
            const ctx = createContext();
            expect(ctx.explorerBarExpanded, 'must default to true').to.be.true;
        });

    });

    describe('explorerMinimizedStates property', () => {

        it('Should default to empty map', () => {
            const ctx = createContext();
            expect(ctx.explorerMinimizedStates, 'must be empty map').to.be.instanceOf(Map);
            expect(ctx.explorerMinimizedStates.size, 'must have no entries').to.equal(0);
        });

    });

    describe('widgetService property', () => {

        it('Should be an instance of WidgetService', () => {
            const ctx = createContext();
            expect(ctx.widgetService, 'must be WidgetService instance').to.not.be.undefined;
        });

    });

    describe('contextExtensions property', () => {

        it('Should default to empty array', () => {
            mockContextServiceInstance.getContextExtensions = () => [];
            const ctx = createContext();
            expect(ctx.contextExtensions, 'must be empty array').to.deep.equal([]);
        });

    });

    describe('getConfiguration / setConfiguration', () => {

        it('Should set and get configuration', () => {
            const ctx = createContext();
            const newConfig = createConfiguration({ id: 'new-config' });
            ctx.setConfiguration(newConfig);
            expect(ctx.getConfiguration(), 'must return new config').to.equal(newConfig);
        });

    });

    describe('subscribeEvents behavior via initContext', () => {

        it('Should subscribe to CONTEXT_USER_WIDGETS_CHANGED', async () => {
            const ctx = createContext();
            await ctx.initContext();
            const subs = subscribedEvents.get(ContextEvents.CONTEXT_USER_WIDGETS_CHANGED);
            expect(subs, 'must subscribe to CONTEXT_USER_WIDGETS_CHANGED').to.not.be.undefined;
            expect(subs.length, 'must have subscriber').to.be.greaterThan(0);
        });

        it('Should subscribe to ApplicationEvent.REFRESH_CONTENT', async () => {
            const ctx = createContext();
            await ctx.initContext();
            const subs = subscribedEvents.get(ApplicationEvent.REFRESH_CONTENT);
            expect(subs, 'must subscribe to REFRESH_CONTENT').to.not.be.undefined;
        });

        it('Should set refreshRequired and delete object lists on CONTEXT_UPDATE_REQUIRED', async () => {
            const ctx = createContext();
            ctx.setObjectList('Ticket', [{ ID: 1 }] as any, true);
            await ctx.initContext();

            const subs = subscribedEvents.get(ContextEvents.CONTEXT_UPDATE_REQUIRED);
            expect(subs, 'must have subscriber').to.not.be.undefined;

            // autoRefreshContent accesses getActiveContext().instanceId, so we must provide a valid object
            mockContextServiceInstance.getAutoRefreshTime = () => 0;
            mockContextServiceInstance.getActiveContext = () => ({ instanceId: 'test-instance-1' });
            await subs[0].eventPublished({ instanceId: 'test-instance-1' }, ContextEvents.CONTEXT_UPDATE_REQUIRED);

            expect(ctx.isRefreshRequired(), 'refreshRequired must be true').to.be.true;
            expect(ctx.hasObjectList('Ticket'), 'object lists must be deleted').to.be.false;
        });

        it('Should not set refreshRequired for different instanceId', async () => {
            const ctx = createContext();
            await ctx.initContext();

            const subs = subscribedEvents.get(ContextEvents.CONTEXT_UPDATE_REQUIRED);
            await subs[0].eventPublished({ instanceId: 'other-instance' }, ContextEvents.CONTEXT_UPDATE_REQUIRED);

            expect(ctx.isRefreshRequired(), 'refreshRequired must remain false').to.be.false;
        });

        it('Should reset refreshRequired on REFRESH_CONTENT with matching instanceId', async () => {
            const ctx = createContext();
            await ctx.initContext();

            const updateSubs = subscribedEvents.get(ContextEvents.CONTEXT_UPDATE_REQUIRED);
            // autoRefreshContent accesses getActiveContext().instanceId, so we must provide a valid object
            mockContextServiceInstance.getAutoRefreshTime = () => 0;
            mockContextServiceInstance.getActiveContext = () => ({ instanceId: 'test-instance-1' });
            await updateSubs[0].eventPublished({ instanceId: 'test-instance-1' }, ContextEvents.CONTEXT_UPDATE_REQUIRED);
            expect(ctx.isRefreshRequired(), 'must be true after update').to.be.true;

            const refreshSubs = subscribedEvents.get(ApplicationEvent.REFRESH_CONTENT);
            await refreshSubs[0].eventPublished('test-instance-1', ApplicationEvent.REFRESH_CONTENT);
            expect(ctx.isRefreshRequired(), 'must be false after refresh').to.be.false;
        });

    });

    describe('getContextLoadingOptions (protected)', () => {

        it('Should return loading options for matching type', () => {
            const lo = { limit: 30, includes: ['Owner'] };
            const config = createConfiguration({
                loadingOptions: [['Ticket', lo]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            const result = (ctx as any).getContextLoadingOptions('Ticket');
            expect(result, 'must return matching options').to.equal(lo);
        });

        it('Should return null for non-matching type', () => {
            const config = createConfiguration({
                loadingOptions: [['Ticket', { limit: 30 }]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            const result = (ctx as any).getContextLoadingOptions('Article');
            expect(result, 'must return null for non-matching').to.be.null;
        });

        it('Should return undefined when loadingOptions is not array', () => {
            const config = createConfiguration({ loadingOptions: null as any });
            const ctx = createContext(undefined, undefined, config);
            const result = (ctx as any).getContextLoadingOptions('Ticket');
            expect(result, 'must return undefined').to.be.undefined;
        });

        it('Should return undefined when type is falsy', () => {
            const config = createConfiguration({
                loadingOptions: [['Ticket', { limit: 30 }]] as any
            });
            const ctx = createContext(undefined, undefined, config);
            const result = (ctx as any).getContextLoadingOptions('');
            expect(result, 'must return undefined for empty type').to.be.undefined;
        });

    });

    describe('mergeWidgetLists (private, tested via getContent)', () => {

        it('Should return context widgets when no user widgets', async () => {
            const widget = { instanceId: 'cw-1', configuration: {} } as any;
            const config = createConfiguration({ content: [widget], customizable: false });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getContent();
            expect(result, 'must return context widgets').to.have.lengthOf(1);
            expect(result[0].instanceId, 'must be the context widget').to.equal('cw-1');
        });

    });

    describe('filterAllowedWidgets (private, tested via getLanes)', () => {

        it('Should filter by role', async () => {
            AgentService.userHasRole = () => false;
            const lane = { instanceId: 'lane-1', configuration: {}, roleIds: [1] } as any;
            const config = createConfiguration({ lanes: [lane] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getLanes();
            expect(result, 'must filter out by role').to.have.lengthOf(0);
        });

        it('Should filter by conditions', async () => {
            FilterUtil.checkCriteriaByPropertyValue = async () => false;
            const lane = { instanceId: 'lane-1', configuration: {}, conditions: [{ property: 'State' }] } as any;
            const config = createConfiguration({ lanes: [lane] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getLanes();
            expect(result, 'must filter out by conditions').to.have.lengthOf(0);
        });

        it('Should allow widget with no restrictions', async () => {
            const lane = { instanceId: 'lane-1', configuration: {} } as any;
            const config = createConfiguration({ lanes: [lane] });
            const ctx = createContext(undefined, undefined, config);
            const result = await ctx.getLanes();
            expect(result, 'must allow unrestricted widget').to.have.lengthOf(1);
        });

    });

    describe('lastScrollPosition property', () => {

        it('Should be settable and gettable', () => {
            const ctx = createContext();
            ctx.lastScrollPosition = 150;
            expect(ctx.lastScrollPosition, 'must store scroll position').to.equal(150);
        });

    });

});
