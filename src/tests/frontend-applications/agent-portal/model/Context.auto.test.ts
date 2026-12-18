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
import { ContextMode } from '../../../../frontend-applications/agent-portal/model/ContextMode';
import { ContextEvents } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextEvents';
import { ApplicationEvent } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ApplicationEvent';
import { AdditionalContextInformation } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';
import { ContextService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { EventService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { SessionAPIClient } from '../../../../frontend-applications/agent-portal/api-client/session/Session';
import { ClientStorageService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ClientStorageService';
import { AgentService } from '../../../../frontend-applications/agent-portal/modules/user/webapp/core/AgentService';
import { TranslationService } from '../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { KIXObjectService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { FilterUtil } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/FilterUtil';
import { LoadingOptionsUtil } from '../../../../frontend-applications/agent-portal/model/LoadingOptionsUtil';
import { BrowserUtil } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/BrowserUtil';
import { IdService } from '../../../../frontend-applications/agent-portal/model/IdService';
import { WidgetType } from '../../../../frontend-applications/agent-portal/model/configuration/WidgetType';
import { ConfigurationType } from '../../../../frontend-applications/agent-portal/model/configuration/ConfigurationType';
import { KIXObjectProperty } from '../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';

chai.use(chaiAsPromised);
const expect = chai.expect;

class TestContext extends Context {
    public updateCalls: any[] = [];
    public reloadObjectListCalls: any[] = [];
    public postLoadCalls: any[] = [];
    public useSuperReload = false;

    public constructor(
        descriptor: any,
        objectId?: any,
        configuration?: any,
        instanceId?: string,
        formManager?: any,
        storageManager?: any
    ) {
        super(descriptor, objectId, configuration, instanceId, formManager, storageManager);
    }

    public async update(urlParams: any): Promise<void> {
        this.updateCalls.push(urlParams);
    }

    public async reloadObjectList(objectType: any, silent: any = false, limit?: any): Promise<void> {
        if (this.useSuperReload) {
            return super.reloadObjectList(objectType, silent, limit);
        }
        this.reloadObjectListCalls.push({ objectType, silent, limit });
    }

    protected async postLoadDetailsObject(object: any): Promise<void> {
        this.postLoadCalls.push(object);
    }

    public callGetObjectTypeFromConfig(config: any): any {
        return (this as any).getObjectTypeFromConfig(config);
    }

    public async callFilterAllowedWidgets(widgets: any[]): Promise<any[]> {
        return (this as any).filterAllowedWidgets(widgets);
    }

    public async callGetUserWidgetList(name: string): Promise<any[]> {
        return (this as any).getUserWidgetList(name);
    }

    public callMergeWidgetLists(contextWidgets: any[], userWidgets: any[]): any[] {
        return (this as any).mergeWidgetLists(contextWidgets, userWidgets);
    }

    public async callGetUserWidgetConfiguration(instanceId: string): Promise<any> {
        return (this as any).getUserWidgetConfiguration(instanceId);
    }

    public async callGetTableLoadingOptions(type: string): Promise<any> {
        return (this as any).getTableLoadingOptions(type);
    }

    public callGetContextLoadingOptions(type: string): any {
        return (this as any).getContextLoadingOptions(type);
    }

    public async callLoadDetailsObject(...args: any[]): Promise<any> {
        return (this as any).loadDetailsObject(...args);
    }

    public setPrivate(name: string, value: any): void {
        (this as any)[name] = value;
    }

    public getPrivate(name: string): any {
        return (this as any)[name];
    }
}

describe('Frontend / Agent Portal / Model / Context', () => {

    let originals: any = {};
    let contextServiceStub: any;
    let eventServiceStub: any;
    let agentServiceStub: any;

    let subscribers: { [eventId: string]: any[] } = {};
    let publishedEvents: any[] = [];
    let clientStorageOptions: { [key: string]: any } = {};

    let contextExtensionsToReturn: any[] = [];
    let idCounter = 0;

    let currentUser: any = { Preferences: [] };
    let checkPermissionsResult = true;
    let userHasRoleResult = true;
    let filterCheckResult = true;
    let backendFilterSupport: any = true;
    let dynamicFieldNames: { [key: string]: string } = {};
    let loadObjectsResult: any[] = [];
    let loadObjectsError: any = null;
    let loadObjectsPromise: Promise<any> | null = null;
    let loadObjectsResolve: any = null;
    let loadObjectsCalls: any[] = [];
    let prepareLoadingOptionsCalls: any[] = [];
    let autoRefreshTime = 0;
    let browserTabActive = true;
    let activeContext: any = { instanceId: 'instance-1' };

    function makeDescriptor(overrides: any = {}): any {
        return { contextId: 'test-context', urlPaths: ['/test'], ...overrides };
    }

    function makeConfiguration(overrides: any = {}): any {
        return {
            id: 'config-id',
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
        };
    }

    function createFormManagerStub(): any {
        return {
            context: null,
            setContextCalls: [],
            formId: null,
            setFormIdCalls: [],
            destroyed: 0,
            setContext(context: any): void {
                this.context = context;
                this.setContextCalls.push(context);
            },
            async setFormId(formId: string): Promise<void> {
                this.formId = formId;
                this.setFormIdCalls.push(formId);
            },
            async destroy(): Promise<void> {
                this.destroyed++;
            }
        };
    }

    function createStorageManagerStub(): any {
        return {
            context: null,
            setContextCalls: [],
            setContext(context: any): void {
                this.context = context;
                this.setContextCalls.push(context);
            }
        };
    }

    function createListener(): any {
        return {
            additionalInformationChangedCalls: [],
            objectListChangedCalls: [],
            filteredObjectListChangedCalls: [],
            sidebarLeftToggledCalls: 0,
            sidebarRightToggledCalls: 0,
            scrollInformationChangedCalls: [],
            additionalInformationChanged(key: string, value: any): void {
                this.additionalInformationChangedCalls.push({ key, value });
            },
            objectListChanged(objectType: any, objectList: any[]): void {
                this.objectListChangedCalls.push({ objectType, objectList });
            },
            filteredObjectListChanged(objectType: any, filteredObjectList: any[]): void {
                this.filteredObjectListChangedCalls.push({ objectType, filteredObjectList });
            },
            sidebarLeftToggled(): void {
                this.sidebarLeftToggledCalls++;
            },
            sidebarRightToggled(): void {
                this.sidebarRightToggledCalls++;
            },
            scrollInformationChanged(objectType: any, objectId: any): void {
                this.scrollInformationChangedCalls.push({ objectType, objectId });
            }
        };
    }

    function makeExtension(overrides: any = {}): any {
        const instance: any = {
            initContextCalls: [],
            canRemoveCalls: [],
            addExtendedUrlParamsCalls: [],
            getAdditionalActionsCalls: [],
            reloadObjectListCalls: [],
            addStorableCalls: [],
            loadAdditionalCalls: [],
            getDynamicFieldFiltersCalls: [],
            canRemoveResult: true,
            addExtendedSuffix: '-ext',
            getAdditionalActionsResult: null,
            getDynamicFieldFiltersResult: null,
            reloadError: null,
            ...overrides
        };

        const ExtensionClass: any = class {
            public async initContext(context: any, urlParams: any): Promise<void> {
                instance.initContextCalls.push({ context, urlParams });
            }
            public async canRemove(context: any): Promise<boolean> {
                instance.canRemoveCalls.push(context);
                return instance.canRemoveResult;
            }
            public async addExtendedUrlParams(url: string): Promise<string> {
                instance.addExtendedUrlParamsCalls.push(url);
                return url + instance.addExtendedSuffix;
            }
            public async getAdditionalActions(context: any, object: any): Promise<any> {
                instance.getAdditionalActionsCalls.push({ context, object });
                return instance.getAdditionalActionsResult;
            }
            public async reloadObjectList(objectType: any, context: any, silent: any, limit: any): Promise<void> {
                instance.reloadObjectListCalls.push({ objectType, context, silent, limit });
                if (instance.reloadError) {
                    throw instance.reloadError;
                }
            }
            public async addStorableAdditionalInformation(context: any, preference: any): Promise<void> {
                instance.addStorableCalls.push(preference);
            }
            public async loadAdditionalInformation(context: any, preference: any): Promise<void> {
                instance.loadAdditionalCalls.push(preference);
            }
            public async getDynamicFieldFilters(configuration: any): Promise<any> {
                instance.getDynamicFieldFiltersCalls.push(configuration);
                return instance.getDynamicFieldFiltersResult;
            }
        };

        return { ExtensionClass, instance };
    }

    function createContext(options: any = {}): any {
        contextExtensionsToReturn = options.extensionClasses || [];
        const descriptor = options.descriptor || makeDescriptor();
        const configuration = options.configuration === undefined ? makeConfiguration() : options.configuration;
        const formManager = options.formManager || createFormManagerStub();
        const storageManager = options.storageManager || createStorageManagerStub();
        const instanceId = options.instanceId === undefined ? 'instance-1' : options.instanceId;

        const context = new TestContext(
            descriptor,
            options.objectId,
            configuration,
            instanceId,
            formManager,
            storageManager
        );

        return { context, descriptor, configuration, formManager, storageManager };
    }

    async function publishToSubscribers(eventId: string, data: any): Promise<void> {
        const eventSubscribers = subscribers[eventId] || [];
        for (const subscriber of eventSubscribers) {
            await subscriber.eventPublished(data, eventId);
        }
    }

    beforeEach(() => {
        subscribers = {};
        publishedEvents = [];
        clientStorageOptions = {};
        contextExtensionsToReturn = [];
        idCounter = 0;
        currentUser = { Preferences: [] };
        checkPermissionsResult = true;
        userHasRoleResult = true;
        filterCheckResult = true;
        backendFilterSupport = true;
        dynamicFieldNames = {};
        loadObjectsResult = [];
        loadObjectsError = null;
        loadObjectsPromise = null;
        loadObjectsResolve = null;
        loadObjectsCalls = [];
        prepareLoadingOptionsCalls = [];
        autoRefreshTime = 0;
        browserTabActive = true;
        activeContext = { instanceId: 'instance-1' };

        originals = {
            ContextServiceGetInstance: (ContextService as any).getInstance,
            EventServiceGetInstance: (EventService as any).getInstance,
            IdServiceGenerate: (IdService as any).generateDateBasedId,
            checkPermissions: (SessionAPIClient as any).checkPermissions,
            getOption: (ClientStorageService as any).getOption,
            setOption: (ClientStorageService as any).setOption,
            AgentServiceGetInstance: (AgentService as any).getInstance,
            userHasRole: (AgentService as any).userHasRole,
            translate: (TranslationService as any).translate,
            loadObjects: (KIXObjectService as any).loadObjects,
            getDynamicFieldName: (KIXObjectService as any).getDynamicFieldName,
            getSortOrder: (KIXObjectService as any).getSortOrder,
            isBackendFilterSupportedForProperty: (KIXObjectService as any).isBackendFilterSupportedForProperty,
            checkCriteriaByPropertyValue: (FilterUtil as any).checkCriteriaByPropertyValue,
            prepareLoadingOptions: (LoadingOptionsUtil as any).prepareLoadingOptions,
            isBooleanTrue: (BrowserUtil as any).isBooleanTrue,
            consoleError: console.error,
            setTimeout: (global as any).setTimeout,
            clearTimeout: (global as any).clearTimeout
        };

        contextServiceStub = {
            getContextExtensions: () => contextExtensionsToReturn,
            getAutoRefreshTime: () => autoRefreshTime,
            isBrowserTabActive: () => browserTabActive,
            getActiveContext: () => activeContext
        };

        eventServiceStub = {
            subscribe: (eventId: string, subscriber: any) => {
                if (!subscribers[eventId]) {
                    subscribers[eventId] = [];
                }
                subscribers[eventId].push(subscriber);
            },
            unsubscribe: (eventId: string, subscriber: any) => {
                if (subscribers[eventId]) {
                    subscribers[eventId] = subscribers[eventId].filter((s) => s !== subscriber);
                }
            },
            publish: (eventId: string, data: any) => {
                publishedEvents.push({ eventId, data });
            }
        };

        agentServiceStub = {
            getCurrentUser: async () => currentUser
        };

        (ContextService as any).getInstance = () => contextServiceStub;
        (EventService as any).getInstance = () => eventServiceStub;
        (IdService as any).generateDateBasedId = (prefix?: string) => `${prefix || 'id'}-${idCounter++}`;
        (SessionAPIClient as any).checkPermissions = async () => checkPermissionsResult;
        (ClientStorageService as any).getOption = (key: string) => clientStorageOptions[key];
        (ClientStorageService as any).setOption = (key: string, value: any) => {
            clientStorageOptions[key] = value;
        };
        (AgentService as any).getInstance = () => agentServiceStub;
        (AgentService as any).userHasRole = () => userHasRoleResult;
        (TranslationService as any).translate = async (text: any) => text === undefined ? undefined : `translated:${text}`;
        (KIXObjectService as any).loadObjects = async (...args: any[]) => {
            loadObjectsCalls.push(args);
            if (loadObjectsError) {
                throw loadObjectsError;
            }
            if (loadObjectsPromise) {
                return loadObjectsPromise;
            }
            return loadObjectsResult;
        };
        (KIXObjectService as any).getDynamicFieldName = (property: string) => dynamicFieldNames[property] || null;
        (KIXObjectService as any).getSortOrder = (property: string, descending: boolean, type: string) =>
            `${type}.${property}:${descending ? 'DESC' : 'ASC'}`;
        (KIXObjectService as any).isBackendFilterSupportedForProperty = async () => backendFilterSupport;
        (FilterUtil as any).checkCriteriaByPropertyValue = async () => filterCheckResult;
        (LoadingOptionsUtil as any).prepareLoadingOptions = async (object: any, loadingOptions: any, searchValue?: any) => {
            prepareLoadingOptionsCalls.push({ object, loadingOptions, searchValue });
            return { ...loadingOptions, prepared: true, searchValue };
        };
        (BrowserUtil as any).isBooleanTrue = (value: any) => value === true || value === 'true' || value === '1';
        console.error = () => undefined;
    });

    afterEach(() => {
        (ContextService as any).getInstance = originals.ContextServiceGetInstance;
        (EventService as any).getInstance = originals.EventServiceGetInstance;
        (IdService as any).generateDateBasedId = originals.IdServiceGenerate;
        (SessionAPIClient as any).checkPermissions = originals.checkPermissions;
        (ClientStorageService as any).getOption = originals.getOption;
        (ClientStorageService as any).setOption = originals.setOption;
        (AgentService as any).getInstance = originals.AgentServiceGetInstance;
        (AgentService as any).userHasRole = originals.userHasRole;
        (TranslationService as any).translate = originals.translate;
        (KIXObjectService as any).loadObjects = originals.loadObjects;
        (KIXObjectService as any).getDynamicFieldName = originals.getDynamicFieldName;
        (KIXObjectService as any).getSortOrder = originals.getSortOrder;
        (KIXObjectService as any).isBackendFilterSupportedForProperty = originals.isBackendFilterSupportedForProperty;
        (FilterUtil as any).checkCriteriaByPropertyValue = originals.checkCriteriaByPropertyValue;
        (LoadingOptionsUtil as any).prepareLoadingOptions = originals.prepareLoadingOptions;
        (BrowserUtil as any).isBooleanTrue = originals.isBooleanTrue;
        console.error = originals.consoleError;
        (global as any).setTimeout = originals.setTimeout;
        (global as any).clearTimeout = originals.clearTimeout;
    });

    describe('constructor', () => {

        it('Should set configuration, context id and provided managers', () => {
            const formManager = createFormManagerStub();
            const storageManager = createStorageManagerStub();
            const configuration = makeConfiguration();
            const { context, descriptor } = createContext({ configuration, formManager, storageManager });

            expect(context.getConfiguration(), 'configuration must be stored').to.equal(configuration);
            expect(context.contextId, 'context id must come from descriptor').to.equal(descriptor.contextId);
            expect(context.instanceId, 'provided instance id must be used').to.equal('instance-1');
            expect(formManager.setContextCalls[0], 'form manager must be bound').to.equal(context);
            expect(storageManager.setContextCalls[0], 'storage manager must be bound').to.equal(context);
        });

        it('Should generate a date based instance id when instance id is missing', () => {
            contextExtensionsToReturn = [];
            const context = new TestContext(
                makeDescriptor(),
                null,
                makeConfiguration(),
                undefined,
                createFormManagerStub(),
                createStorageManagerStub()
            );

            expect(context.instanceId, 'missing instance id must be generated').to.equal('id-0');
        });

        it('Should instantiate extensions from ContextService', () => {
            const extension = makeExtension();
            const { context } = createContext({ extensionClasses: [extension.ExtensionClass] });

            expect(context.contextExtensions.length, 'one extension must be instantiated').to.equal(1);
            expect(context.contextExtensions[0], 'extension must be an instance of the delivered class')
                .to.be.instanceOf(extension.ExtensionClass);
        });

        it('Should ignore non array extensions and missing descriptor', () => {
            contextExtensionsToReturn = null as any;
            const context = new TestContext(
                undefined as any,
                null,
                undefined as any,
                'instance-x',
                createFormManagerStub(),
                createStorageManagerStub()
            );

            expect(context.contextExtensions.length, 'no extension instances must be created').to.equal(0);
            expect(context.contextId, 'missing descriptor must result in undefined context id').to.be.undefined;
        });

    });

    describe('canRemove', () => {

        it('Should return true when no extensions deny removal', async () => {
            const extension1 = makeExtension({ canRemoveResult: true });
            const extension2 = makeExtension({ canRemoveResult: true });
            const { context } = createContext({ extensionClasses: [extension1.ExtensionClass, extension2.ExtensionClass] });

            const result = await context.canRemove();

            expect(result, 'all allowing extensions must result in true').to.be.true;
            expect(extension1.instance.canRemoveCalls.length, 'first extension must be asked').to.equal(1);
            expect(extension2.instance.canRemoveCalls.length, 'second extension must be asked').to.equal(1);
        });

        it('Should return false and stop after a denying extension', async () => {
            const extension1 = makeExtension({ canRemoveResult: false });
            const extension2 = makeExtension({ canRemoveResult: true });
            const { context } = createContext({ extensionClasses: [extension1.ExtensionClass, extension2.ExtensionClass] });

            const result = await context.canRemove();

            expect(result, 'a denying extension must result in false').to.be.false;
            expect(extension1.instance.canRemoveCalls.length, 'denying extension must be asked').to.equal(1);
            expect(extension2.instance.canRemoveCalls.length, 'later extension must be skipped').to.equal(0);
        });

    });

    describe('destroy', () => {

        it('Should unsubscribe context events and destroy form manager', async () => {
            const { context, formManager } = createContext();
            await context.initContext();

            expect(subscribers[ContextEvents.CONTEXT_UPDATE_REQUIRED].length, 'update subscriber must exist').to.equal(1);
            expect(subscribers[ContextEvents.CONTEXT_USER_WIDGETS_CHANGED].length, 'widget subscriber must exist').to.equal(1);

            await context.destroy();

            expect(subscribers[ContextEvents.CONTEXT_UPDATE_REQUIRED].length, 'update subscriber must be removed').to.equal(0);
            expect(subscribers[ContextEvents.CONTEXT_USER_WIDGETS_CHANGED].length, 'widget subscriber must be removed').to.equal(0);
            expect(formManager.destroyed, 'form manager must be destroyed').to.equal(1);
        });

        it('Should resolve when no form manager is present', async () => {
            const { context } = createContext();
            (context as any).formManager = null;

            await context.destroy();

            expect(true, 'destroy must finish without form manager').to.be.true;
        });

    });

    describe('initContext', () => {

        it('Should initialize extensions, subscribe events and update with url params', async () => {
            const extension = makeExtension();
            const { context } = createContext({ extensionClasses: [extension.ExtensionClass] });
            const urlParams = new URLSearchParams('foo=bar');

            await context.initContext(urlParams);

            expect(extension.instance.initContextCalls.length, 'extension init must be called').to.equal(1);
            expect(extension.instance.initContextCalls[0].context, 'extension must receive context').to.equal(context);
            expect(subscribers[ContextEvents.CONTEXT_UPDATE_REQUIRED].length, 'context update subscription must exist').to.equal(1);
            expect(subscribers[ContextEvents.CONTEXT_USER_WIDGETS_CHANGED].length, 'widget change subscription must exist').to.equal(1);
            expect(subscribers[ApplicationEvent.REFRESH_CONTENT].length, 'application refresh subscription must exist').to.equal(1);
            expect(context.updateCalls.length, 'update must be called').to.equal(1);
            expect(context.updateCalls[0], 'update must receive url params').to.equal(urlParams);
        });

        it('Should set additional information from url params', async () => {
            const { context } = createContext();
            const urlParams = new URLSearchParams('foo=bar&baz=qux');

            await context.initContext(urlParams);

            expect(context.getAdditionalInformation('foo'), 'first url param must be stored').to.equal('bar');
            expect(context.getAdditionalInformation('baz'), 'second url param must be stored').to.equal('qux');
        });

        it('Should not call update when url params are missing', async () => {
            const { context } = createContext();

            await context.initContext();

            expect(context.updateCalls.length, 'update must not be called without url params').to.equal(0);
        });

    });

    describe('context event handling', () => {

        it('Should reload mapped object lists on user widgets changed', async () => {
            const { context, configuration } = createContext();
            configuration.tableWidgetInstanceIds = [['Ticket', 'widget-1']];
            await context.initContext();

            await publishToSubscribers(ContextEvents.CONTEXT_USER_WIDGETS_CHANGED, {
                contextId: 'test-context',
                widgets: [{ configuration: { objectType: 'Ticket' } }]
            });

            expect(context.reloadObjectListCalls.length, 'mapped object list must be reloaded').to.equal(1);
            expect(context.reloadObjectListCalls[0].objectType, 'object type must be reloaded').to.equal('Ticket');
        });

        it('Should resolve nested object types for widget changes', async () => {
            const { context, configuration } = createContext();
            configuration.tableWidgetInstanceIds = [['Ticket', 'widget-1']];
            await context.initContext();

            await publishToSubscribers(ContextEvents.CONTEXT_USER_WIDGETS_CHANGED, {
                contextId: 'test-context',
                widgets: [{ configuration: { configuration: { objectType: 'Ticket' } } }]
            });

            expect(context.reloadObjectListCalls.length, 'nested object type must trigger reload').to.equal(1);
            expect(context.reloadObjectListCalls[0].objectType, 'nested object type must be used').to.equal('Ticket');
        });

        it('Should not reload object lists for invalid widget change data', async () => {
            const { context, configuration } = createContext();
            configuration.tableWidgetInstanceIds = [['Ticket', 'widget-1']];
            await context.initContext();

            await publishToSubscribers(ContextEvents.CONTEXT_USER_WIDGETS_CHANGED, {
                contextId: 'other-context',
                widgets: [{ configuration: { objectType: 'Ticket' } }]
            });
            expect(context.reloadObjectListCalls.length, 'wrong context id must not reload').to.equal(0);

            await publishToSubscribers(ContextEvents.CONTEXT_USER_WIDGETS_CHANGED, {
                contextId: 'test-context',
                widgets: 'not-array'
            });
            expect(context.reloadObjectListCalls.length, 'missing widget array must not reload').to.equal(0);

            configuration.tableWidgetInstanceIds = null;
            await publishToSubscribers(ContextEvents.CONTEXT_USER_WIDGETS_CHANGED, {
                contextId: 'test-context',
                widgets: [{ configuration: { objectType: 'Ticket' } }]
            });
            expect(context.reloadObjectListCalls.length, 'missing table mapping must not reload').to.equal(0);
        });

        it('Should mark refresh required and clear object lists on update required', async () => {
            const { context } = createContext();
            await context.initContext();
            context.setObjectList('Ticket', [{ ID: 1 }], true);

            await publishToSubscribers(ContextEvents.CONTEXT_UPDATE_REQUIRED, { instanceId: 'instance-1' });

            expect(context.isRefreshRequired(), 'refresh must be required').to.be.true;
            expect(context.hasObjectList('Ticket'), 'object lists must be deleted').to.be.false;
        });

        it('Should ignore update required for other instances', async () => {
            const { context } = createContext();
            await context.initContext();

            await publishToSubscribers(ContextEvents.CONTEXT_UPDATE_REQUIRED, { instanceId: 'other-instance' });

            expect(context.isRefreshRequired(), 'other instance must not mark refresh').to.be.false;
        });

        it('Should reset refresh required on refresh content event', async () => {
            const { context } = createContext();
            await context.initContext();
            context.setPrivate('refreshRequired', true);

            await publishToSubscribers(ApplicationEvent.REFRESH_CONTENT, 'instance-1');

            expect(context.isRefreshRequired(), 'matching refresh event must reset refresh state').to.be.false;
        });

        it('Should ignore refresh content for other instances', async () => {
            const { context } = createContext();
            await context.initContext();
            context.setPrivate('refreshRequired', true);

            await publishToSubscribers(ApplicationEvent.REFRESH_CONTENT, 'other-instance');

            expect(context.isRefreshRequired(), 'other instance must keep refresh state').to.be.true;
        });

    });

    describe('getObjectTypeFromConfig', () => {

        it('Should resolve object types from widget configurations', () => {
            const { context } = createContext();

            expect(context.callGetObjectTypeFromConfig({ objectType: 'Ticket' }), 'direct object type must be returned')
                .to.equal('Ticket');
            expect(context.callGetObjectTypeFromConfig({ configuration: { objectType: 'Article' } }), 'nested object type must be returned')
                .to.equal('Article');
            expect(context.callGetObjectTypeFromConfig(null), 'missing configuration must return undefined').to.be.undefined;
        });

    });

    describe('postInit', () => {

        it('Should set form id only when needed', async () => {
            const { context, formManager } = createContext();

            context.setAdditionalInformation(AdditionalContextInformation.FORM_ID, 'form-1');
            await context.postInit();
            expect(formManager.setFormIdCalls[0], 'missing form id must be set').to.equal('form-1');

            formManager.formId = 'existing';
            await context.postInit();
            expect(formManager.setFormIdCalls.length, 'existing form id must not be overwritten').to.equal(1);

            formManager.setFormIdCalls = [];
            formManager.formId = null;
            context.resetAdditionalInformation(false);
            await context.postInit();
            expect(formManager.setFormIdCalls.length, 'missing form information must not set form id').to.equal(0);
        });

    });

    describe('getUrl', () => {

        it('Should return empty url when no url paths exist', async () => {
            const { context } = createContext({ descriptor: makeDescriptor({ urlPaths: [] }) });

            const url = await context.getUrl();

            expect(url, 'missing url paths must return empty string').to.equal('');
        });

        it('Should return first url path for default mode', async () => {
            const { context } = createContext({ descriptor: makeDescriptor({ urlPaths: ['/first', '/second'] }) });

            const url = await context.getUrl();

            expect(url, 'first url path must be used').to.equal('/first');
        });

        it('Should append object id in details mode', async () => {
            const { context } = createContext({
                descriptor: makeDescriptor({ contextMode: ContextMode.DETAILS }),
                objectId: 42
            });

            const url = await context.getUrl();

            expect(url, 'details mode must append object id').to.equal('/test/42');
        });

        it('Should append new query in create mode', async () => {
            const { context } = createContext({
                descriptor: makeDescriptor({ contextMode: ContextMode.CREATE })
            });

            const url = await context.getUrl();

            expect(url, 'create mode must append new query').to.equal('/test?new');
        });

    });

    describe('addExtendedUrlParams', () => {

        it('Should chain extension url params', async () => {
            const extension1 = makeExtension({ addExtendedSuffix: '-one' });
            const extension2 = makeExtension({ addExtendedSuffix: '-two' });
            const { context } = createContext({ extensionClasses: [extension1.ExtensionClass, extension2.ExtensionClass] });

            const url = await context.addExtendedUrlParams('/base');

            expect(url, 'extensions must extend url in order').to.equal('/base-one-two');
            expect(extension1.instance.addExtendedUrlParamsCalls[0], 'first extension must receive base url').to.equal('/base');
            expect(extension2.instance.addExtendedUrlParamsCalls[0], 'second extension must receive extended url').to.equal('/base-one');
        });

        it('Should return url unchanged without extensions', async () => {
            const { context } = createContext();

            const url = await context.addExtendedUrlParams('/base');

            expect(url, 'without extensions url must remain unchanged').to.equal('/base');
        });

    });

    describe('getAdditionalActions', () => {

        it('Should concatenate additional actions and ignore invalid results', async () => {
            const extension1 = makeExtension({ getAdditionalActionsResult: [{ id: 'a1' }] });
            const extension2 = makeExtension({ getAdditionalActionsResult: 'not-array' });
            const extension3 = makeExtension({ getAdditionalActionsResult: [{ id: 'a2' }] });
            const { context } = createContext({
                extensionClasses: [extension1.ExtensionClass, extension2.ExtensionClass, extension3.ExtensionClass]
            });

            const actions = await context.getAdditionalActions({ ID: 1 });

            expect(actions.length, 'array results must be concatenated').to.equal(2);
            expect(actions[0].id, 'first action must be included').to.equal('a1');
            expect(actions[1].id, 'third extension action must be included').to.equal('a2');
            expect(extension2.instance.getAdditionalActionsCalls.length, 'invalid extension must still be asked').to.equal(1);
        });

        it('Should return empty additional actions without extensions', async () => {
            const { context } = createContext();

            const actions = await context.getAdditionalActions();

            expect(actions.length, 'without extensions no actions must be returned').to.equal(0);
        });

    });

    describe('icon and display text', () => {

        it('Should resolve icon priority and publish icon changes', async () => {
            const { context } = createContext({ descriptor: makeDescriptor({ icon: 'descriptor-icon' }) });

            context.setPrivate('icon', 'property-icon');
            context.setAdditionalInformation(AdditionalContextInformation.ICON, 'additional-icon');
            expect(context.getIcon(), 'icon property must win').to.equal('property-icon');

            context.setPrivate('icon', undefined);
            expect(context.getIcon(), 'additional information must be second').to.equal('additional-icon');

            context.resetAdditionalInformation(false);
            expect(context.getIcon(), 'descriptor icon must be fallback').to.equal('descriptor-icon');

            context.setIcon('new-icon');
            expect(context.getPrivate('icon'), 'setIcon must store icon').to.equal('new-icon');
            expect(publishedEvents[0].eventId, 'icon change must be published').to.equal(ContextEvents.CONTEXT_ICON_CHANGED);
            expect(publishedEvents[0].data, 'context must be published with icon event').to.equal(context);
        });

        it('Should resolve display text priority and translate', async () => {
            const { context } = createContext({ descriptor: makeDescriptor({ displayText: 'DescriptorText' }) });

            context.setPrivate('displayText', 'PropertyText');
            context.setAdditionalInformation(AdditionalContextInformation.DISPLAY_TEXT, 'AdditionalText');
            expect(await context.getDisplayText(), 'display text property must win').to.equal('translated:PropertyText');

            context.setPrivate('displayText', undefined);
            expect(await context.getDisplayText(), 'additional display text must be second').to.equal('translated:AdditionalText');

            context.resetAdditionalInformation(false);
            expect(await context.getDisplayText(), 'descriptor display text must be fallback').to.equal('translated:DescriptorText');
        });

        it('Should publish display text changes', () => {
            const { context } = createContext();

            context.setDisplayText('New Text');

            expect(context.getPrivate('displayText'), 'display text must be stored').to.equal('New Text');
            expect(publishedEvents[0].eventId, 'display text change must be published').to.equal(ContextEvents.CONTEXT_DISPLAY_TEXT_CHANGED);
            expect(publishedEvents[0].data, 'context must be published with display text event').to.equal(context);
        });

    });

    describe('additional information', () => {

        it('Should store additional information and notify listeners', () => {
            const { context } = createContext();
            const listener = createListener();
            context.registerListener('listener-1', listener);

            context.setAdditionalInformation('key', 'value');

            expect(context.getAdditionalInformation('key'), 'value must be stored').to.equal('value');
            expect(listener.additionalInformationChangedCalls.length, 'listener must be notified').to.equal(1);
            expect(listener.additionalInformationChangedCalls[0].key, 'key must be notified').to.equal('key');
            expect(listener.additionalInformationChangedCalls[0].value, 'value must be notified').to.equal('value');
        });

        it('Should reset additional information with form id handling', () => {
            const { context } = createContext();
            context.setAdditionalInformation(AdditionalContextInformation.FORM_ID, 'form-1');
            context.setAdditionalInformation('other', 'value');

            context.resetAdditionalInformation(true);
            expect(context.getAdditionalInformation(AdditionalContextInformation.FORM_ID), 'form id must be kept').to.equal('form-1');
            expect(context.getAdditionalInformation('other'), 'other values must be cleared').to.be.undefined;

            context.setAdditionalInformation('other', 'value');
            context.resetAdditionalInformation(false);
            expect(context.getAdditionalInformation(AdditionalContextInformation.FORM_ID), 'form id must be cleared when requested').to.be.undefined;
            expect(context.getAdditionalInformation('other'), 'other values must be cleared again').to.be.undefined;
        });

        it('Should store dialog subscriber id', () => {
            const { context } = createContext();

            context.setDialogSubscriberId('subscriber-1');

            expect(context.getDialogSubscriberId(), 'dialog subscriber id must be returned').to.equal('subscriber-1');
        });

    });

    describe('object lists', () => {

        it('Should return first object list when no object type is given', async () => {
            const { context } = createContext();
            context.setObjectList('Ticket', [{ ID: 1 }], true);
            context.setObjectList('Article', [{ ID: 2 }], true);

            const list = await context.getObjectList();

            expect(list.length, 'first stored list must be returned').to.equal(1);
            expect(list[0].ID, 'first stored object must be returned').to.equal(1);
        });

        it('Should return undefined when no object lists exist', async () => {
            const { context } = createContext();

            const list = await context.getObjectList();

            expect(list, 'empty object lists must return undefined').to.be.undefined;
        });

        it('Should reload missing object lists and reuse existing lists', async () => {
            const { context } = createContext();

            const missingList = await context.getObjectList('Ticket', 5);
            expect(missingList, 'missing list remains undefined when reload stub does not fill it').to.be.undefined;
            expect(context.reloadObjectListCalls.length, 'missing list must trigger reload').to.equal(1);
            expect(context.reloadObjectListCalls[0].objectType, 'reload must use requested type').to.equal('Ticket');
            expect(context.reloadObjectListCalls[0].limit, 'reload must forward limit').to.equal(5);

            context.setObjectList('Ticket', [{ ID: 1 }], true);
            const existingList = await context.getObjectList('Ticket');
            expect(existingList.length, 'existing list must be returned').to.equal(1);
            expect(context.reloadObjectListCalls.length, 'existing list must not trigger reload').to.equal(1);
        });

        it('Should manage object list presence and notifications', () => {
            const { context } = createContext();
            const listener = createListener();
            context.registerListener('listener-1', listener);

            expect(context.hasObjectList('Ticket'), 'initial object list must not exist').to.be.false;

            context.setObjectList('Ticket', [{ ID: 1 }]);
            expect(context.hasObjectList('Ticket'), 'object list must exist after set').to.be.true;
            expect(listener.objectListChangedCalls.length, 'set must notify').to.equal(1);

            context.setObjectList('Ticket', [{ ID: 2 }], true);
            expect(listener.objectListChangedCalls.length, 'silent set must not notify').to.equal(1);

            context.deleteObjectList('Ticket');
            expect(context.hasObjectList('Ticket'), 'object list must be deleted').to.be.false;
            expect(listener.objectListChangedCalls.length, 'delete must notify').to.equal(2);
            expect(listener.objectListChangedCalls[1].objectList.length, 'delete must notify empty list').to.equal(0);

            context.deleteObjectList('Unknown');
            expect(listener.objectListChangedCalls.length, 'unknown delete must not notify').to.equal(2);
        });

        it('Should clear all object lists', () => {
            const { context } = createContext();
            context.setObjectList('Ticket', [{ ID: 1 }], true);
            context.setObjectList('Article', [{ ID: 2 }], true);

            context.deleteObjectLists();

            expect(context.hasObjectList('Ticket'), 'first list must be cleared').to.be.false;
            expect(context.hasObjectList('Article'), 'second list must be cleared').to.be.false;
        });

        it('Should set object id and request object', async () => {
            const { context } = createContext();
            const calls: any[] = [];
            (context as any).getObject = async (...args: any[]) => {
                calls.push(args);
                return null;
            };

            await context.setObjectId(123, 'Ticket');
            await Promise.resolve();
            await Promise.resolve();

            expect(context.getObjectId(), 'object id must be stored').to.equal(123);
            expect(calls.length, 'object request must be triggered').to.equal(1);
            expect(calls[0][0], 'object type must be forwarded').to.equal('Ticket');
            expect(calls[0][1], 'reload flag must be true').to.be.true;
        });

        it('Should manage filtered object lists with notifications', () => {
            const { context } = createContext();
            const listener = createListener();
            context.registerListener('listener-1', listener);

            context.setFilteredObjectList('Ticket', [{ ID: 1 }]);
            expect(context.getFilteredObjectList('Ticket').length, 'filtered list must be stored').to.equal(1);
            expect(listener.filteredObjectListChangedCalls.length, 'filtered list change must notify').to.equal(1);

            context.setFilteredObjectList('Ticket', [], true);
            expect(context.getFilteredObjectList('Ticket').length, 'silent filtered list must be stored').to.equal(0);
            expect(listener.filteredObjectListChangedCalls.length, 'silent filtered list must not notify').to.equal(1);
        });

        it('Should register and unregister listeners', () => {
            const { context } = createContext();
            const listener = createListener();

            context.registerListener('listener-1', listener);
            context.setAdditionalInformation('key', 'value');
            expect(listener.additionalInformationChangedCalls.length, 'registered listener must be notified').to.equal(1);

            context.unregisterListener('listener-1');
            context.setAdditionalInformation('key', 'value2');
            expect(listener.additionalInformationChangedCalls.length, 'unregistered listener must not be notified').to.equal(1);
        });

        it('Should ignore listener registration without id', () => {
            const { context } = createContext();
            const listener = createListener();

            context.registerListener('', listener);
            context.setAdditionalInformation('key', 'value');

            expect(listener.additionalInformationChangedCalls.length, 'listener without id must not be notified').to.equal(0);
        });

    });

    describe('widget lists', () => {

        it('Should return allowed lanes', async () => {
            const { context, configuration } = createContext();
            configuration.lanes = [{ instanceId: 'lane-1' }, { instanceId: 'lane-2' }];

            const lanes = await context.getLanes();
            const shownLanes = await context.getLanes(true);

            expect(lanes.length, 'all lanes must be returned').to.equal(2);
            expect(shownLanes.length, 'shown lanes must be returned').to.equal(2);
            expect(shownLanes[0].instanceId, 'lane order must be kept').to.equal('lane-1');
        });

        it('Should return base content widgets', async () => {
            const { context, configuration } = createContext();
            configuration.content = [{ instanceId: 'content-1' }, { instanceId: 'content-2' }];

            const content = await context.getContent();

            expect(content.length, 'content widgets must be returned').to.equal(2);
            expect(content[1].instanceId, 'content order must be kept').to.equal('content-2');
        });

        it('Should merge user widget lists when customizable', async () => {
            const { context, configuration } = createContext();
            configuration.customizable = true;
            configuration.content = [{ instanceId: 'content-1' }, { instanceId: 'content-2' }];
            currentUser.Preferences = [{
                ID: 'ContextWidgetLists',
                Value: JSON.stringify({
                    'test-context': {
                        content: ['content-2', { instanceId: 'user-widget' }]
                    }
                })
            }];

            const content = await context.getContent();

            expect(content.length, 'user list must replace base list').to.equal(2);
            expect(content[0].instanceId, 'string widget must be resolved').to.equal('content-2');
            expect(content[1].instanceId, 'object widget must be included').to.equal('user-widget');
        });

        it('Should ignore unknown user widget ids', async () => {
            const { context, configuration } = createContext();
            configuration.customizable = true;
            configuration.content = [{ instanceId: 'content-1' }];
            currentUser.Preferences = [{
                ID: 'ContextWidgetLists',
                Value: JSON.stringify({
                    'test-context': {
                        content: ['unknown']
                    }
                })
            }];

            const content = await context.getContent();

            expect(content.length, 'unknown widget ids must be ignored').to.equal(0);
        });

        it('Should filter left sidebars by stored minimized state', async () => {
            const { context, configuration } = createContext();
            configuration.explorer = [
                { instanceId: 'sb-1', configuration: { minimized: false } },
                { instanceId: 'sb-2', configuration: { minimized: false } }
            ];
            clientStorageOptions['sb-1-minimized'] = 'true';
            clientStorageOptions['sb-2-minimized'] = 'false';

            const sidebars = await context.getSidebarsLeft(true);

            expect(sidebars.length, 'stored minimized sidebar must be filtered').to.equal(1);
            expect(sidebars[0].instanceId, 'stored expanded sidebar must remain').to.equal('sb-2');
        });

        it('Should filter left sidebars by configured minimized state', async () => {
            const { context, configuration } = createContext();
            configuration.explorer = [
                { instanceId: 'sb-1', configuration: { minimized: true } },
                { instanceId: 'sb-2', configuration: { minimized: false } }
            ];

            const sidebars = await context.getSidebarsLeft(true);

            expect(sidebars.length, 'configured minimized sidebar must be filtered').to.equal(1);
            expect(sidebars[0].instanceId, 'configured expanded sidebar must remain').to.equal('sb-2');
        });

        it('Should filter right sidebars by stored minimized state', async () => {
            const { context, configuration } = createContext();
            configuration.sidebars = [
                { instanceId: 'rsb-1', configuration: { minimized: false } },
                { instanceId: 'rsb-2', configuration: { minimized: false } }
            ];
            clientStorageOptions['rsb-1-minimized'] = '1';

            const sidebars = await context.getSidebarsRight(true);

            expect(sidebars.length, 'stored true sidebar must be filtered').to.equal(1);
            expect(sidebars[0].instanceId, 'remaining sidebar must be expanded').to.equal('rsb-2');
        });

        it('Should filter widgets by permissions, roles and conditions', async () => {
            const { context } = createContext();
            (SessionAPIClient as any).checkPermissions = async (permissions: any[]) => permissions[0] !== 'deny';
            (AgentService as any).userHasRole = (roleIds: any[]) => roleIds[0] !== 99;
            (FilterUtil as any).checkCriteriaByPropertyValue = async (conditions: any[]) => conditions[0].field !== 'deny';

            const widgets = [
                { instanceId: 'permission-denied', permissions: ['deny'] },
                { instanceId: 'role-denied', roleIds: [99] },
                { instanceId: 'condition-denied', conditions: [{ field: 'deny' }] },
                { instanceId: 'allowed' }
            ];

            const allowed = await context.callFilterAllowedWidgets(widgets);

            expect(allowed.length, 'only allowed widget must remain').to.equal(1);
            expect(allowed[0].instanceId, 'allowed widget must be returned').to.equal('allowed');
        });

        it('Should allow unrestricted widgets and handle empty widget lists', async () => {
            const { context } = createContext();

            const allowed = await context.callFilterAllowedWidgets([{ instanceId: 'widget' }]);
            const empty = await context.callFilterAllowedWidgets(undefined as any);

            expect(allowed.length, 'unrestricted widget must be allowed').to.equal(1);
            expect(empty.length, 'undefined widget list must result in empty array').to.equal(0);
        });

        it('Should return user widget lists from preferences', async () => {
            const { context, configuration } = createContext();
            configuration.customizable = true;
            currentUser.Preferences = [{
                ID: 'ContextWidgetLists',
                Value: JSON.stringify({
                    'test-context': {
                        content: ['widget-1', { instanceId: 'widget-2' }]
                    }
                })
            }];

            const widgets = await context.callGetUserWidgetList('content');

            expect(widgets.length, 'user widget list must be returned').to.equal(2);
            expect(widgets[0], 'string entry must be returned').to.equal('widget-1');
            expect((widgets[1] as any).instanceId, 'object entry must be returned').to.equal('widget-2');
        });

        it('Should return empty user widget lists when not customizable or invalid JSON', async () => {
            const { context, configuration } = createContext();

            const notCustomizable = await context.callGetUserWidgetList('content');
            expect(notCustomizable.length, 'not customizable must return empty list').to.equal(0);

            configuration.customizable = true;
            currentUser.Preferences = [{ ID: 'ContextWidgetLists', Value: '{invalid' }];
            const invalid = await context.callGetUserWidgetList('content');
            expect(invalid.length, 'invalid JSON must return empty list').to.equal(0);
        });

        it('Should merge widget lists directly', () => {
            const { context } = createContext();
            const contextWidgets = [{ instanceId: 'w1' }, { instanceId: 'w2' }];

            const withoutUser = context.callMergeWidgetLists(contextWidgets, []);
            expect(withoutUser.length, 'without user widgets context widgets must be used').to.equal(2);

            const withUser = context.callMergeWidgetLists(contextWidgets, ['w2', { instanceId: 'w3' }, 'unknown']);
            expect(withUser.length, 'resolved and object widgets must be merged').to.equal(2);
            expect(withUser[0].instanceId, 'string widget must be resolved').to.equal('w2');
            expect(withUser[1].instanceId, 'object widget must be kept').to.equal('w3');
        });

    });

    describe('sidebar toggling', () => {

        it('Should toggle sidebars with and without storage option', () => {
            const { context } = createContext();
            const listener = createListener();
            context.registerListener('listener-1', listener);

            context.toggleSidebar(true, true);
            expect(clientStorageOptions['config-id-context-opened-sidebar-left'], 'left option must be stored').to.equal('true');
            expect(listener.sidebarLeftToggledCalls, 'left listener must be called').to.equal(1);

            context.toggleSidebar(false, false, false);
            expect(clientStorageOptions['config-id-context-opened-sidebar-right'], 'right option must not be stored').to.be.undefined;
            expect(listener.sidebarRightToggledCalls, 'right listener must be called').to.equal(1);
        });

        it('Should determine sidebar open state from options', () => {
            // A fresh context per value: the type level option is captured when the
            // context gets its configuration. Mutating it afterwards must not affect
            // an already created instance, because that live read is what leaked the
            // state between two tabs of the same context type.
            clientStorageOptions['config-id-context-opened-sidebar-left'] = 'false';
            expect(createContext().context.isSidebarOpen(true), 'false option must close sidebar').to.be.false;

            clientStorageOptions['config-id-context-opened-sidebar-left'] = '0';
            expect(createContext().context.isSidebarOpen(true), 'zero option must close sidebar').to.be.false;

            clientStorageOptions['config-id-context-opened-sidebar-left'] = 'true';
            expect(createContext().context.isSidebarOpen(true), 'true option must open sidebar').to.be.true;

            delete clientStorageOptions['config-id-context-opened-sidebar-left'];
            expect(createContext().context.isSidebarOpen(true), 'missing option must default to open').to.be.true;
        });

        it('Should keep an untouched instance isolated from another instance toggle', () => {
            const first = createContext({ instanceId: 'instance-1' }).context;
            const second = createContext({ instanceId: 'instance-2' }).context;

            first.toggleSidebar(false, false, true);

            expect(
                clientStorageOptions['config-id-context-opened-sidebar-right'],
                'both instances of one context type share a single option key'
            ).to.equal('false');
            expect(first.isSidebarOpen(false), 'the toggling instance must be closed').to.be.false;
            expect(
                second.isSidebarOpen(false),
                'an instance that never toggled must keep its creation time default'
            ).to.be.true;
        });

    });

    describe('getConfiguredWidget', () => {

        it('Should prefer user widget configuration', async () => {
            const { context, configuration } = createContext();
            configuration.customizable = true;
            configuration.explorer = [{ instanceId: 'widget-1', configuration: { marker: 'explorer' } }];
            currentUser.Preferences = [{
                ID: 'ContextWidgetLists',
                Value: JSON.stringify({
                    'test-context': {
                        content: [{ instanceId: 'widget-1', configuration: { marker: 'user' } }]
                    }
                })
            }];

            const widget = await context.getConfiguredWidget('widget-1');

            expect(widget.configuration.marker, 'user widget configuration must win').to.equal('user');
        });

        it('Should find configured widgets in all configuration areas', async () => {
            const { context, configuration } = createContext();
            configuration.explorer = [{ instanceId: 'explorer-1', configuration: { marker: 'explorer' } }];
            configuration.sidebars = [{ instanceId: 'sidebar-1', configuration: { marker: 'sidebar' } }];
            configuration.overlays = [{ instanceId: 'overlay-1', configuration: { marker: 'overlay' } }];
            configuration.lanes = [{ instanceId: 'lane-1', configuration: { marker: 'lane' } }];
            configuration.content = [{ instanceId: 'content-1', configuration: { marker: 'content' } }];
            configuration.others = [{ instanceId: 'other-1', configuration: { marker: 'other' } }];

            expect((await context.getConfiguredWidget('explorer-1')).configuration.marker, 'explorer widget must be found').to.equal('explorer');
            expect((await context.getConfiguredWidget('sidebar-1')).configuration.marker, 'sidebar widget must be found').to.equal('sidebar');
            expect((await context.getConfiguredWidget('overlay-1')).configuration.marker, 'overlay widget must be found').to.equal('overlay');
            expect((await context.getConfiguredWidget('lane-1')).configuration.marker, 'lane widget must be found').to.equal('lane');
            expect((await context.getConfiguredWidget('content-1')).configuration.marker, 'content widget must be found').to.equal('content');
            expect((await context.getConfiguredWidget('other-1')).configuration.marker, 'other widget must be found').to.equal('other');
        });

        it('Should return null for unknown or disallowed widgets', async () => {
            const { context, configuration } = createContext();
            configuration.content = [
                { instanceId: 'permission-widget', permissions: ['p'] },
                { instanceId: 'role-widget', roleIds: [1] },
                { instanceId: 'condition-widget', conditions: [{ field: 'x' }] }
            ];

            // SUSPECTED BUG: Context.getConfiguredWidget returns undefined for unknown widgets instead of null because the local configuration variable is never initialized to null.
            expect(await context.getConfiguredWidget('unknown'), 'unknown widget currently returns undefined').to.be.undefined;

            checkPermissionsResult = false;
            expect(await context.getConfiguredWidget('permission-widget'), 'failed permissions must return null').to.be.null;
            checkPermissionsResult = true;

            userHasRoleResult = false;
            expect(await context.getConfiguredWidget('role-widget'), 'failed roles must return null').to.be.null;
            userHasRoleResult = true;

            filterCheckResult = false;
            expect(await context.getConfiguredWidget('condition-widget'), 'failed conditions must return null').to.be.null;
        });

    });

    describe('user widget configuration', () => {

        it('Should find user widget configurations in preferences', async () => {
            const { context, configuration } = createContext();
            configuration.customizable = true;
            currentUser.Preferences = [{
                ID: 'ContextWidgetLists',
                Value: JSON.stringify({
                    'test-context': {
                        content: ['widget-1', { instanceId: 'widget-2', marker: 'found' }],
                        other: [{ instanceId: 'widget-3' }]
                    }
                })
            }];

            const widget = await context.callGetUserWidgetConfiguration('widget-2');

            expect(widget.marker, 'user widget must be found').to.equal('found');
        });

        it('Should return undefined user widget configuration when unavailable', async () => {
            const { context, configuration } = createContext();

            const notCustomizable = await context.callGetUserWidgetConfiguration('widget-1');
            expect(notCustomizable, 'not customizable must return undefined').to.be.undefined;

            configuration.customizable = true;
            const noPreference = await context.callGetUserWidgetConfiguration('widget-1');
            expect(noPreference, 'missing preference must return undefined').to.be.undefined;
        });

        it('Should return widget configuration or null', async () => {
            const { context, configuration } = createContext();
            configuration.content = [{ instanceId: 'widget-1', configuration: { marker: 'config' } }];

            const widgetConfiguration = await context.getWidgetConfiguration('widget-1');
            const missingConfiguration = await context.getWidgetConfiguration('unknown');

            expect(widgetConfiguration.marker, 'widget configuration must be returned').to.equal('config');
            expect(missingConfiguration, 'missing widget must return null').to.be.null;
        });

        it('Should resolve context specific widget types', () => {
            const { context, configuration } = createContext();
            configuration.sidebars = [{ instanceId: 'sidebar-1' }];
            configuration.explorer = [{ instanceId: 'explorer-1' }];
            configuration.overlays = [{ instanceId: 'overlay-1' }];
            configuration.lanes = [{ instanceId: 'lane-1' }];

            expect(context.getContextSpecificWidgetType('sidebar-1'), 'right sidebar must be sidebar type').to.equal(WidgetType.SIDEBAR);
            expect(context.getContextSpecificWidgetType('explorer-1'), 'left sidebar must be sidebar type').to.equal(WidgetType.SIDEBAR);
            expect(context.getContextSpecificWidgetType('overlay-1'), 'overlay must be overlay type').to.equal(WidgetType.OVERLAY);
            expect(context.getContextSpecificWidgetType('lane-1'), 'lane must be lane type').to.equal(WidgetType.LANE);
        });

        it('Should return undefined widget type for content and unknown widgets', () => {
            const { context, configuration } = createContext();
            configuration.content = [{ instanceId: 'content-1' }];

            expect(context.getContextSpecificWidgetType('content-1'), 'content widget must have no specific type').to.be.undefined;
            expect(context.getContextSpecificWidgetType('unknown'), 'unknown widget must have no specific type').to.be.undefined;
        });

    });

    describe('object loading', () => {

        it('Should load context object by object type and id', async () => {
            const { context } = createContext({ objectId: 5 });
            loadObjectsResult = [{ ID: 5 }];

            const object = await context.getObject('Ticket');

            expect(object.ID, 'loaded object must be returned').to.equal(5);
            expect(loadObjectsCalls.length, 'load must be requested').to.equal(1);
            expect(loadObjectsCalls[0][0], 'object type must be used').to.equal('Ticket');
            expect(loadObjectsCalls[0][1][0], 'object id must be used').to.equal(5);
        });

        it('Should return null or undefined for missing object parameters', async () => {
            const { context } = createContext({ objectId: 5 });
            loadObjectsResult = [];

            const empty = await context.getObject('Ticket');
            expect(empty, 'empty load result must return null').to.be.null;

            const noType = await context.getObject();
            expect(noType, 'missing object type must return undefined').to.be.undefined;

            const noIdContext = createContext({ objectId: null }).context;
            const noId = await noIdContext.getObject('Ticket');
            expect(noId, 'missing object id must return undefined').to.be.undefined;
        });

        it('Should notify scroll information', () => {
            const { context } = createContext();
            const listener = createListener();
            context.registerListener('listener-1', listener);

            context.provideScrollInformation('Ticket', 42);

            expect(listener.scrollInformationChangedCalls.length, 'scroll information must be notified').to.equal(1);
            expect(listener.scrollInformationChangedCalls[0].objectType, 'object type must be notified').to.equal('Ticket');
            expect(listener.scrollInformationChangedCalls[0].objectId, 'object id must be notified').to.equal(42);
        });

        it('Should call extension reload methods and settle rejections', async () => {
            const extension1 = makeExtension();
            const extension2 = makeExtension({ reloadError: new Error('reload failed') });
            const { context } = createContext({ extensionClasses: [extension1.ExtensionClass, extension2.ExtensionClass] });
            context.useSuperReload = true;

            await context.reloadObjectList('Ticket', false, 7);

            expect(extension1.instance.reloadObjectListCalls.length, 'first extension must be called').to.equal(1);
            expect(extension2.instance.reloadObjectListCalls.length, 'second extension must be called').to.equal(1);
            expect(extension1.instance.reloadObjectListCalls[0].objectType, 'object type must be forwarded').to.equal('Ticket');
            expect(extension1.instance.reloadObjectListCalls[0].limit, 'limit must be forwarded').to.equal(7);
        });

        it('Should load details object and call post load', async () => {
            const { context } = createContext({ objectId: '123' });
            loadObjectsResult = [{ ID: 123 }];

            const object = await context.callLoadDetailsObject('Ticket', { limit: 1 }, null, true, false, false);

            expect(object.ID, 'details object must be returned').to.equal(123);
            expect(loadObjectsCalls[0][1][0], 'object id must be converted to number').to.equal(123);
            expect(context.postLoadCalls.length, 'post load must be called').to.equal(1);
            expect(context.postLoadCalls[0].ID, 'post load must receive object').to.equal(123);
        });

        it('Should return undefined details object without object id', async () => {
            const { context } = createContext({ objectId: null });

            const object = await context.callLoadDetailsObject('Ticket');

            expect(object, 'missing object id must resolve undefined').to.be.undefined;
            expect(context.postLoadCalls[0], 'post load must receive undefined').to.be.undefined;
        });

        it('Should handle details loading errors', async () => {
            const { context } = createContext({ objectId: 1 });
            loadObjectsError = new Error('load failed');

            const object = await context.callLoadDetailsObject('Ticket');

            expect(object, 'loading error must resolve null').to.be.null;
            expect(context.postLoadCalls[0], 'post load must receive null').to.be.null;
        });

        it('Should reuse concurrent details loading promises', async () => {
            const { context } = createContext({ objectId: 1 });
            loadObjectsPromise = new Promise((resolve) => {
                loadObjectsResolve = resolve;
            });

            const first = context.callLoadDetailsObject('Ticket');
            const second = context.callLoadDetailsObject('Ticket');

            expect(loadObjectsCalls.length, 'only one load must be started').to.equal(1);
            loadObjectsResolve([{ ID: 1 }]);
            const results = await Promise.all([first, second]);

            expect(results[0].ID, 'first call must resolve object').to.equal(1);
            expect(results[1].ID, 'second call must resolve same object').to.equal(1);

            loadObjectsPromise = null;
            loadObjectsResult = [{ ID: 2 }];
            await context.callLoadDetailsObject('Ticket');
            expect(loadObjectsCalls.length, 'after completion a new load must start').to.equal(2);
        });

    });

    describe('context preference information', () => {

        it('Should add storable additional information to preferences', async () => {
            const extension = makeExtension();
            const { context } = createContext({ extensionClasses: [extension.ExtensionClass] });
            context.setAdditionalInformation(AdditionalContextInformation.DISPLAY_TEXT, 'Display');
            context.setAdditionalInformation(AdditionalContextInformation.ICON, { name: 'icon' });
            const preference: any = {};

            await context.addStorableAdditionalInformation(preference);

            expect(extension.instance.addStorableCalls.length, 'extension must be called').to.equal(1);
            expect(preference[AdditionalContextInformation.DISPLAY_TEXT], 'display text must be stored').to.equal('Display');
            expect(preference[AdditionalContextInformation.ICON], 'icon must be stored as JSON').to.equal(JSON.stringify({ name: 'icon' }));
        });

        it('Should load additional information from preferences', async () => {
            const extension = makeExtension();
            const { context } = createContext({ extensionClasses: [extension.ExtensionClass] });
            const preference: any = {
                [AdditionalContextInformation.DISPLAY_TEXT]: 'Display',
                [AdditionalContextInformation.ICON]: JSON.stringify({ name: 'icon' })
            };

            await context.loadAdditionalInformation(preference);

            expect(extension.instance.loadAdditionalCalls.length, 'extension must be called').to.equal(1);
            expect(context.getAdditionalInformation(AdditionalContextInformation.DISPLAY_TEXT), 'display text must be loaded').to.equal('Display');
            expect(context.getAdditionalInformation(AdditionalContextInformation.ICON).name, 'icon must be parsed').to.equal('icon');
        });

        it('Should not set icon when preference has no icon', async () => {
            const { context } = createContext();
            const preference: any = {
                [AdditionalContextInformation.DISPLAY_TEXT]: 'Display'
            };

            await context.loadAdditionalInformation(preference);

            expect(context.getAdditionalInformation(AdditionalContextInformation.ICON), 'missing icon must not be set').to.be.undefined;
        });

    });

    describe('equals', () => {

        it('Should compare context and object ids', () => {
            const { context } = createContext({ objectId: 1 });

            expect(context.equals('test-context', 1), 'same ids must match').to.be.true;
            expect(context.equals('test-context', '1'), 'string object id must match').to.be.true;
            expect(context.equals('other-context', 1), 'different context must not match').to.be.false;
            expect(context.equals('test-context', 2), 'different object id must not match').to.be.false;
        });

        it('Should handle new context ids and context instances', () => {
            const { context } = createContext({ descriptor: makeDescriptor({ contextId: 'new-test' }), objectId: null });

            expect(context.equals('new-test'), 'new context without object ids must not match').to.be.false;

            const other = { contextId: 'new-test', getObjectId: () => null } as any;
            expect(context.equals(null, null, other), 'context instance with new id must not match').to.be.false;

            const matchingOther = { contextId: 'test-context', getObjectId: () => 1 } as any;
            const normalContext = createContext({ objectId: 1 }).context;
            expect(normalContext.equals(null, null, matchingOther), 'context instance with same ids must match').to.be.true;
        });

    });

    describe('prepareDynamicFieldFilter', () => {

        it('Should collect dynamic fields from table widget without instance id', async () => {
            const { context, configuration } = createContext();
            dynamicFieldNames = { DynamicField_Test: 'DynamicField_Test' };
            configuration.content = [{
                instanceId: 'table-widget',
                configuration: {
                    configuration: {
                        type: ConfigurationType.TableWidget,
                        configuration: {
                            tableColumns: [{ property: 'DynamicField_Test' }]
                        }
                    }
                }
            }];

            const fields = await context.prepareDynamicFieldFilter();

            expect(fields.length, 'dynamic field must be collected').to.equal(1);
            expect(fields[0], 'dynamic field name must be mapped').to.equal('DynamicField_Test');
        });

        it('Should collect dynamic fields from table widget by instance id', async () => {
            const { context, configuration } = createContext();
            dynamicFieldNames = { DynamicField_Test: 'DynamicField_Test' };
            configuration.content = [{
                instanceId: 'table-widget',
                configuration: {
                    configuration: {
                        type: ConfigurationType.TableWidget,
                        configuration: {
                            tableColumns: [{ property: 'DynamicField_Test' }]
                        }
                    }
                }
            }];

            const fields = await context.prepareDynamicFieldFilter('table-widget');

            expect(fields[0], 'dynamic field must be collected by instance id').to.equal('DynamicField_Test');
        });

        it('Should ask extensions for non table widgets', async () => {
            const extension = makeExtension({ getDynamicFieldFiltersResult: ['DF1'] });
            const { context, configuration } = createContext({ extensionClasses: [extension.ExtensionClass] });
            configuration.content = [{
                instanceId: 'widget',
                configuration: {
                    configuration: {
                        type: 'OtherType'
                    }
                }
            }];

            const fields = await context.prepareDynamicFieldFilter('widget');

            expect(fields.length, 'extension fields must be collected').to.equal(1);
            expect(fields[0], 'extension field must be returned').to.equal('DF1');
            expect(extension.instance.getDynamicFieldFiltersCalls.length, 'extension must be asked').to.equal(1);
        });

        it('Should handle empty content and ignore columns without dynamic fields', async () => {
            const extension = makeExtension({ getDynamicFieldFiltersResult: ['DF2'] });
            const { context, configuration } = createContext({ extensionClasses: [extension.ExtensionClass] });
            dynamicFieldNames = { DynamicField_Test: 'DynamicField_Test' };
            configuration.content = [];

            const fields = await context.prepareDynamicFieldFilter();
            expect(fields[0], 'extension must be asked for empty content').to.equal('DF2');
            expect(extension.instance.getDynamicFieldFiltersCalls[0], 'empty content widget configuration must be undefined').to.be.undefined;

            configuration.content = [{
                instanceId: 'table-widget',
                configuration: {
                    configuration: {
                        type: ConfigurationType.TableWidget,
                        configuration: {
                            tableColumns: [{ property: 'NoDynamicField' }]
                        }
                    }
                }
            }];
            const noFields = await context.prepareDynamicFieldFilter('table-widget');
            expect(noFields.length, 'non dynamic columns must be ignored').to.equal(0);
        });

    });

    describe('prepareContextLoadingOptions', () => {

        it('Should initialize loading option arrays and prepare options', async () => {
            const { context } = createContext();

            const options = await context.prepareContextLoadingOptions('Ticket', {} as any);

            expect(options.filter.length, 'filter array must be initialized').to.equal(0);
            expect(options.includes.length, 'includes array must be initialized').to.equal(0);
            expect(options.expands.length, 'expands array must be initialized').to.equal(0);
            expect(options.query.length, 'query array must be initialized').to.equal(0);
            expect(options.prepared, 'loading options must be prepared').to.be.true;
            expect(prepareLoadingOptionsCalls.length, 'prepareLoadingOptions must be called').to.equal(1);
        });

        it('Should merge context loading options and filter', async () => {
            const { context, configuration } = createContext();
            configuration.loadingOptions = [['Ticket', {
                includes: ['Inc'],
                expands: ['Exp'],
                query: [['q', '1']],
                filter: [{ field: 'ContextFilter' }]
            }]];
            await context.setFilterCriteria('Ticket', [{ field: 'StoredFilter' }] as any, false);

            const options = await context.prepareContextLoadingOptions('Ticket', {} as any);

            expect(options.includes, 'context includes must be merged').to.include('Inc');
            expect(options.expands, 'context expands must be merged').to.include('Exp');
            expect(options.query[0][0], 'context query must replace query').to.equal('q');
            expect(options.filter.length, 'stored and context filter must be merged').to.equal(2);
            expect(options.filter[0].field, 'stored filter must come first').to.equal('StoredFilter');
            expect(options.filter[1].field, 'context filter must be appended').to.equal('ContextFilter');
        });

        it('Should use configured page size when limit missing', async () => {
            const { context, configuration } = createContext();
            configuration.loadingOptions = [['Ticket', { limit: 10 }]];

            const options = await context.prepareContextLoadingOptions('Ticket', {} as any);

            expect(options.limit, 'missing limit must be set from page size').to.equal(10);
        });

        it('Should keep existing limit and add search limit and sort order', async () => {
            const { context, configuration } = createContext();
            configuration.loadingOptions = [['Ticket', { searchLimit: 7, sortOrder: 'Age' }]];

            const options = await context.prepareContextLoadingOptions('Ticket', { limit: 3 } as any);

            expect(options.limit, 'existing limit must be kept').to.equal(3);
            expect(options.searchLimit, 'search limit must be added').to.equal(7);
            expect(options.sortOrder, 'sort order must be prefixed').to.equal('Ticket.Age');
        });

        it('Should add additional includes and dynamic field filter', async () => {
            const { context } = createContext();
            context.setAdditionalInformation(AdditionalContextInformation.INCLUDES, ['Extra']);
            context.setAdditionalInformation(AdditionalContextInformation.DYNAMIC_FIELD_FILTER, ['DF1']);

            const options = await context.prepareContextLoadingOptions('Ticket', {} as any);

            expect(options.includes, 'additional includes must be pushed').to.include('Extra');
            expect(options.includes, 'dynamic fields include must be pushed').to.include(KIXObjectProperty.DYNAMIC_FIELDS);
            expect(options.query.some((q: any) => q[0] === AdditionalContextInformation.DYNAMIC_FIELD_FILTER),
                'dynamic field query must be added').to.be.true;
        });

    });

    describe('page size and loading options', () => {

        it('Should resolve page size from table, context and default', async () => {
            const { context, configuration } = createContext();
            configuration.tableWidgetInstanceIds = [['Ticket', 'table-widget']];
            configuration.content = [{
                instanceId: 'table-widget',
                configuration: {
                    configuration: {
                        configuration: {
                            loadingOptions: { limit: 3 }
                        }
                    }
                }
            }];

            expect(await context.getPageSize('Ticket'), 'table limit must win').to.equal(3);

            configuration.tableWidgetInstanceIds = [];
            configuration.loadingOptions = [['Ticket', { limit: 8 }]];
            expect(await context.getPageSize('Ticket'), 'context limit must be used').to.equal(8);

            configuration.loadingOptions = [];
            expect(await context.getPageSize('Ticket'), 'default page size must be used').to.equal(20);
        });

        it('Should resolve search limit from table, context and undefined', async () => {
            const { context, configuration } = createContext();
            configuration.tableWidgetInstanceIds = [['Ticket', 'table-widget']];
            configuration.content = [{
                instanceId: 'table-widget',
                configuration: {
                    configuration: {
                        configuration: {
                            loadingOptions: { searchLimit: 9 }
                        }
                    }
                }
            }];

            expect(await context.getSearchLimit('Ticket'), 'table search limit must win').to.equal(9);

            configuration.tableWidgetInstanceIds = [];
            configuration.loadingOptions = [['Ticket', { searchLimit: 4 }]];
            expect(await context.getSearchLimit('Ticket'), 'context search limit must be used').to.equal(4);

            configuration.loadingOptions = [];
            expect(await context.getSearchLimit('Ticket'), 'missing search limit must be undefined').to.be.undefined;
        });

        it('Should resolve table and context loading options', async () => {
            const { context, configuration } = createContext();
            configuration.tableWidgetInstanceIds = [['Ticket', 'table-widget']];
            configuration.content = [{
                instanceId: 'table-widget',
                configuration: {
                    configuration: {
                        configuration: {
                            loadingOptions: { limit: 2 }
                        }
                    }
                }
            }];
            configuration.loadingOptions = [['Ticket', { limit: 6 }]];

            const tableOptions = await context.callGetTableLoadingOptions('Ticket');
            const contextOptions = context.callGetContextLoadingOptions('Ticket');

            expect(tableOptions.limit, 'table loading options must be found').to.equal(2);
            expect(contextOptions.limit, 'context loading options must be found').to.equal(6);
            expect(await context.callGetTableLoadingOptions('Unknown'), 'unknown table type must return undefined').to.be.undefined;
            expect(context.callGetContextLoadingOptions('Unknown'), 'unknown context type must return null').to.be.null;
        });

    });

    describe('sorting and filtering', () => {

        it('Should set sort order and reload object list', async () => {
            const { context } = createContext();

            await context.setSortOrder('Ticket', 'Age', true, true, 5);
            expect(context.getSort('Ticket')[0], 'sort property must be stored').to.equal('Age');
            expect(context.getSort('Ticket')[1], 'sort direction must be stored').to.be.true;
            expect(context.reloadObjectListCalls.length, 'reload must be triggered').to.equal(1);
            expect(context.reloadObjectListCalls[0].limit, 'limit must be forwarded').to.equal(5);

            await context.setSortOrder('Ticket', 'ID', false, false);
            expect(context.reloadObjectListCalls.length, 'reload can be suppressed').to.equal(1);
        });

        it('Should return sort order from stored sorts and context options', async () => {
            const { context, configuration } = createContext();

            await context.setSortOrder('Ticket', 'Age', true, false);
            expect(await context.getSortOrder('Ticket'), 'stored sort must be converted').to.equal('Ticket.Age:DESC');

            context.setPrivate('objectSorts', new Map());
            configuration.loadingOptions = [['Ticket', { sortOrder: 'Age' }]];
            expect(await context.getSortOrder('Ticket'), 'context sort must be prefixed').to.equal('Ticket.Age');

            configuration.loadingOptions = [['Ticket', { sortOrder: 'Ticket.Age' }]];
            expect(await context.getSortOrder('Ticket'), 'dotted context sort must be kept').to.equal('Ticket.Age');

            expect(context.getSort('Unknown'), 'missing sort must return undefined').to.be.undefined;
        });

        it('Should expose backend filter support', async () => {
            const { context } = createContext();

            expect(context.supportsBackendSort('Ticket'), 'backend sort must be supported').to.be.true;
            expect(context.supportsBackendFilter('Ticket'), 'backend filter must be supported').to.be.true;

            backendFilterSupport = true;
            expect(await context.supportsBackendFilterForProperty('Ticket', 'Age'), 'property filter support must be forwarded').to.be.true;

            backendFilterSupport = undefined;
            // SUSPECTED BUG: Context.supportsBackendFilterForProperty does not await KIXObjectService.isBackendFilterSupportedForProperty, so the || false default is applied to the promise itself and undefined is resolved when the service resolves undefined.
            expect(await context.supportsBackendFilterForProperty('Ticket', 'Age'), 'undefined support currently resolves undefined').to.be.undefined;
        });

        it('Should set filter criteria and combine context filters', async () => {
            const { context, configuration } = createContext();
            configuration.loadingOptions = [['Ticket', { filter: [{ field: 'ContextFilter' }] }]];

            await context.setFilterCriteria('Ticket', [{ field: 'Stored' }] as any, true);
            expect(context.reloadObjectListCalls.length, 'setting filter must reload').to.equal(1);

            const filter = context.getFilter('Ticket');
            expect(filter.length, 'stored and context filter must be combined').to.equal(2);
            expect(filter[0].field, 'stored filter must come first').to.equal('Stored');
            expect(filter[1].field, 'context filter must be appended').to.equal('ContextFilter');

            await context.setFilterCriteria('Ticket', null, false);
            expect(context.getFilter('Ticket').length, 'deleted stored filter must leave context filter').to.equal(1);
            expect(context.getFilter('Unknown').length, 'unknown filter must be empty').to.equal(0);
        });

    });

    describe('auto refresh', () => {

        it('Should activate auto refresh and skip reset when already active', async () => {
            const { context } = createContext();

            await context.activateAutoRefresh();
            expect(context.getPrivate('autoRefreshActive'), 'auto refresh must be active').to.be.true;

            let resetCalls = 0;
            (context as any).resetAutoRefresh = () => { resetCalls++; };
            await context.activateAutoRefresh();
            expect(resetCalls, 'already active auto refresh must not reset').to.equal(0);
        });

        it('Should reset auto refresh timeout', () => {
            const { context } = createContext();
            const clearTimeoutCalls: any[] = [];
            let timeoutCallback: any = null;

            (global as any).setTimeout = (fn: any) => {
                timeoutCallback = fn;
                return 'new-timeout';
            };
            (global as any).clearTimeout = (id: any) => {
                clearTimeoutCalls.push(id);
            };

            context.setPrivate('autoRefreshActive', true);
            context.setPrivate('autoRefreshTimeout', 'old-timeout');
            autoRefreshTime = 10;

            context.resetAutoRefresh();

            expect(clearTimeoutCalls[0], 'existing timeout must be cleared').to.equal('old-timeout');
            expect(context.getPrivate('autoRefreshTimeout'), 'new timeout must be stored').to.equal('new-timeout');
            expect(context.getPrivate('autoRefreshAllowed'), 'auto refresh must not be allowed immediately').to.be.false;
            expect(timeoutCallback, 'timeout callback must be created').to.be.a('function');
        });

        it('Should allow auto refresh when timeout fires', () => {
            const { context } = createContext();
            let timeoutCallback: any = null;

            (global as any).setTimeout = (fn: any) => {
                timeoutCallback = fn;
                return 'timeout';
            };
            (global as any).clearTimeout = () => undefined;

            context.setPrivate('autoRefreshActive', true);
            context.setPrivate('refreshRequired', true);
            autoRefreshTime = 10;
            activeContext = { instanceId: context.instanceId };

            context.resetAutoRefresh();
            timeoutCallback();

            expect(context.getPrivate('autoRefreshAllowed'), 'timeout must allow refresh').to.be.true;
            expect(publishedEvents.length, 'refresh content must be published').to.equal(1);
            expect(publishedEvents[0].eventId, 'refresh event must be used').to.equal(ApplicationEvent.REFRESH_CONTENT);
            expect(publishedEvents[0].data, 'instance id must be published').to.equal(context.instanceId);
        });

        it('Should publish refresh only when all auto refresh conditions match', () => {
            const { context } = createContext();
            context.setPrivate('autoRefreshAllowed', true);
            context.setPrivate('refreshRequired', true);

            browserTabActive = false;
            context.autoRefreshContent();
            expect(publishedEvents.length, 'inactive browser tab must not publish').to.equal(0);

            browserTabActive = true;
            activeContext = { instanceId: 'other-instance' };
            context.autoRefreshContent();
            expect(publishedEvents.length, 'inactive context must not publish').to.equal(0);

            activeContext = { instanceId: context.instanceId };
            context.setPrivate('autoRefreshAllowed', false);
            context.autoRefreshContent();
            expect(publishedEvents.length, 'disallowed refresh must not publish').to.equal(0);

            context.setPrivate('autoRefreshAllowed', true);
            context.setPrivate('refreshRequired', false);
            context.autoRefreshContent();
            expect(publishedEvents.length, 'refresh not required must not publish').to.equal(0);

            context.setPrivate('refreshRequired', true);
            context.autoRefreshContent();
            expect(publishedEvents.length, 'all conditions must publish').to.equal(1);
        });

        it('Should report refresh required state', () => {
            const { context } = createContext();

            context.setPrivate('refreshRequired', true);
            expect(context.isRefreshRequired(), 'refresh required must be reported').to.be.true;

            context.setPrivate('refreshRequired', false);
            expect(context.isRefreshRequired(), 'refresh not required must be reported').to.be.false;
        });

    });

});
