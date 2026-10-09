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

import { ContextFormManager } from '../../../../frontend-applications/agent-portal/model/ContextFormManager';
import { Context } from '../../../../frontend-applications/agent-portal/model/Context';
import { ContextMode } from '../../../../frontend-applications/agent-portal/model/ContextMode';
import { ContextPreference } from '../../../../frontend-applications/agent-portal/model/ContextPreference';
import { IdService } from '../../../../frontend-applications/agent-portal/model/IdService';
import { FormConfiguration } from '../../../../frontend-applications/agent-portal/model/configuration/FormConfiguration';
import { FormContext } from '../../../../frontend-applications/agent-portal/model/configuration/FormContext';
import { AdditionalContextInformation } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';
import { ContextFormManagerEvents } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextFormManagerEvents';
import { ContextService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { EventService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { FormEvent } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/FormEvent';
import { FormInstance } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/FormInstance';
import { FormService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/FormService';
import { KIXObjectService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { ObjectFormEvent } from '../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormEvent';
import { ObjectFormHandler } from '../../../../frontend-applications/agent-portal/modules/object-forms/webapp/core/ObjectFormHandler';
import { ObjectFormRegistry } from '../../../../frontend-applications/agent-portal/modules/object-forms/webapp/core/ObjectFormRegistry';

chai.use(chaiAsPromised);
const expect = chai.expect;

function createMockPreference(): ContextPreference {
    return { formValue: undefined, formObject: undefined } as any;
}

describe('ContextFormManager', () => {

    let originalSubscribe: any;
    let originalUnsubscribe: any;
    let originalPublish: any;
    let originalIsContextStored: any;
    let originalUpdateStorage: any;
    let originalGetForm: any;
    let originalGetFormIdByContext: any;
    let originalCreateFormInstance: any;
    let originalCreateObjectCommitHandler: any;
    let originalCreateObjectInstance: any;
    let originalGenerateDateBasedId: any;
    let originalLoadForm: any;
    let originalDestroyHandler: any;
    let originalGetFormValues: any;

    let subscribedEvents: Array<{ eventId: string; subscriber: any }>;
    let publishedEvents: Array<{ eventId: string; data: any }>;
    let unsubscribedEvents: Array<{ eventId: string; subscriber: any }>;

    let mockFormService: any;
    let mockContextService: any;
    let mockObjectFormRegistry: any;

    let savedSetTimeout: any;
    let savedClearTimeout: any;
    let timeoutCallbacks: Array<() => void>;

    beforeEach(() => {
        subscribedEvents = [];
        publishedEvents = [];
        unsubscribedEvents = [];
        timeoutCallbacks = [];

        const eventService = EventService.getInstance();
        originalSubscribe = eventService.subscribe;
        originalUnsubscribe = eventService.unsubscribe;
        originalPublish = eventService.publish;
        eventService.subscribe = (eventId: string, subscriber: any) => {
            subscribedEvents.push({ eventId, subscriber });
        };
        eventService.unsubscribe = (eventId: string, subscriber: any) => {
            unsubscribedEvents.push({ eventId, subscriber });
        };
        eventService.publish = (eventId: string, data: any) => {
            publishedEvents.push({ eventId, data });
        };

        mockContextService = ContextService.getInstance();
        originalIsContextStored = mockContextService.isContextStored;
        originalUpdateStorage = mockContextService.updateStorage;
        mockContextService.isContextStored = async () => true;
        mockContextService.updateStorage = () => {};

        mockFormService = FormService.getInstance();
        originalGetForm = mockFormService.getForm;
        originalGetFormIdByContext = mockFormService.getFormIdByContext;
        originalCreateFormInstance = mockFormService.createFormInstance;
        mockFormService.getForm = async () => ({ id: 'test-form', name: 'Test Form' });
        mockFormService.getFormIdByContext = async () => 'resolved-form-id';
        mockFormService.createFormInstance = async () => ({ instanceId: 'fi-1' });

        mockObjectFormRegistry = ObjectFormRegistry.getInstance();
        originalCreateObjectCommitHandler = mockObjectFormRegistry.createObjectCommitHandler;
        mockObjectFormRegistry.createObjectCommitHandler = () => ({
            prepareObject: async (obj: any) => obj
        });

        originalCreateObjectInstance = (KIXObjectService as any).createObjectInstance;
        (KIXObjectService as any).createObjectInstance = (type: string, obj: any) => obj;

        originalGenerateDateBasedId = (IdService as any).generateDateBasedId;
        (IdService as any).generateDateBasedId = () => 'test-id-123';

        originalLoadForm = ObjectFormHandler.prototype.loadForm;
        originalDestroyHandler = ObjectFormHandler.prototype.destroy;
        originalGetFormValues = ObjectFormHandler.prototype.getFormValues;
        ObjectFormHandler.prototype.loadForm = async function () {};
        ObjectFormHandler.prototype.destroy = function () {};
        ObjectFormHandler.prototype.getFormValues = function () { return []; };

        savedSetTimeout = global.setTimeout;
        savedClearTimeout = global.clearTimeout;
        (global as any).setTimeout = (fn: () => void, ms: number) => {
            timeoutCallbacks.push(fn);
            return timeoutCallbacks.length;
        };
        (global as any).clearTimeout = () => {};

        (global as any).console.time = () => {};
        (global as any).console.timeEnd = () => {};
        (global as any).console.groupCollapsed = () => {};
        (global as any).console.groupEnd = () => {};
        (global as any).console.debug = () => {};
    });

    afterEach(() => {
        const eventService = EventService.getInstance();
        eventService.subscribe = originalSubscribe;
        eventService.unsubscribe = originalUnsubscribe;
        eventService.publish = originalPublish;

        mockContextService.isContextStored = originalIsContextStored;
        mockContextService.updateStorage = originalUpdateStorage;

        mockFormService.getForm = originalGetForm;
        mockFormService.getFormIdByContext = originalGetFormIdByContext;
        mockFormService.createFormInstance = originalCreateFormInstance;

        mockObjectFormRegistry.createObjectCommitHandler = originalCreateObjectCommitHandler;
        (KIXObjectService as any).createObjectInstance = originalCreateObjectInstance;
        (IdService as any).generateDateBasedId = originalGenerateDateBasedId;

        ObjectFormHandler.prototype.loadForm = originalLoadForm;
        ObjectFormHandler.prototype.destroy = originalDestroyHandler;
        ObjectFormHandler.prototype.getFormValues = originalGetFormValues;

        global.setTimeout = savedSetTimeout;
        global.clearTimeout = savedClearTimeout;
        delete (global as any).window;
    });

    function createMockContext(overrides?: any): Context {
        const ctx: any = {
            instanceId: 'ctx-instance-1',
            descriptor: {
                contextMode: ContextMode.CREATE,
                kixObjectTypes: ['Ticket']
            },
            getObject: async () => ({ KIXObjectType: 'Ticket', ID: 1 }),
            setAdditionalInformation: () => {},
            ...overrides
        };
        return ctx as Context;
    }

    describe('constructor', () => {

        it('Should subscribe to FormEvent.VALUES_CHANGED', () => {
            const manager = new ContextFormManager();
            const found = subscribedEvents.find(e => e.eventId === FormEvent.VALUES_CHANGED);
            expect(found, 'must subscribe to VALUES_CHANGED').to.not.be.undefined;
        });

        it('Should subscribe to ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED', () => {
            const manager = new ContextFormManager();
            const found = subscribedEvents.find(e => e.eventId === ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED);
            expect(found, 'must subscribe to OBJECT_FORM_VALUE_CHANGED').to.not.be.undefined;
        });

        it('Should create a formSubscriber with a generated eventSubscriberId', () => {
            const manager = new ContextFormManager();
            const sub = subscribedEvents[0]?.subscriber;
            expect(sub, 'subscriber must exist').to.not.be.undefined;
            expect(sub.eventSubscriberId, 'must use IdService generated id').to.equal('test-id-123');
        });

        it('Should accept a context parameter', () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            expect((manager as any).context, 'context must be stored').to.equal(ctx);
        });

        it('Should work without a context parameter', () => {
            const manager = new ContextFormManager();
            expect((manager as any).context, 'context must be undefined').to.be.undefined;
        });

        it('Should subscribe exactly two events', () => {
            const manager = new ContextFormManager();
            expect(subscribedEvents.length, 'exactly 2 subscriptions').to.equal(2);
        });

    });

    describe('setContext', () => {

        it('Should set the context property', () => {
            const manager = new ContextFormManager();
            const ctx = createMockContext({ instanceId: 'new-ctx' });
            manager.setContext(ctx);
            expect((manager as any).context, 'context must be updated').to.equal(ctx);
        });

        it('Should replace an existing context', () => {
            const ctx1 = createMockContext({ instanceId: 'ctx-1' });
            const ctx2 = createMockContext({ instanceId: 'ctx-2' });
            const manager = new ContextFormManager(ctx1);
            manager.setContext(ctx2);
            expect((manager as any).context.instanceId, 'must be replaced').to.equal('ctx-2');
        });

        it('Should allow setting context to undefined', () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.setContext(undefined as any);
            expect((manager as any).context, 'context must be undefined').to.be.undefined;
        });

    });

    describe('destroy', () => {

        it('Should unsubscribe from FormEvent.VALUES_CHANGED', async () => {
            const manager = new ContextFormManager(createMockContext());
            await manager.destroy();
            const found = unsubscribedEvents.find(e => e.eventId === FormEvent.VALUES_CHANGED);
            expect(found, 'must unsubscribe from VALUES_CHANGED').to.not.be.undefined;
        });

        it('Should unsubscribe from ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED', async () => {
            const manager = new ContextFormManager(createMockContext());
            await manager.destroy();
            const found = unsubscribedEvents.find(e => e.eventId === ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED);
            expect(found, 'must unsubscribe from OBJECT_FORM_VALUE_CHANGED').to.not.be.undefined;
        });

        it('Should not destroy handler when useObjectForms is false', async () => {
            const manager = new ContextFormManager(createMockContext());
            manager.useObjectForms = false;
            await manager.destroy();
            expect(unsubscribedEvents.length, 'only unsubscribes').to.equal(2);
        });

        it('Should destroy handler when useObjectForms is true and handler exists', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = true;
            manager.formId = 'test-form';
            let destroyed = false;
            ObjectFormHandler.prototype.destroy = function () { destroyed = true; };
            await manager.getObjectFormHandler(true);
            destroyed = false;
            await manager.destroy();
            expect(destroyed, 'handler must be destroyed').to.be.true;
        });

        it('Should unsubscribe exactly two events', async () => {
            const manager = new ContextFormManager(createMockContext());
            await manager.destroy();
            expect(unsubscribedEvents.length, 'exactly 2 unsubscriptions').to.equal(2);
        });

    });

    describe('setFormId', () => {

        it('Should set formId when different from current', async () => {
            const manager = new ContextFormManager(createMockContext());
            await manager.setFormId('new-form', undefined, false, true);
            expect(manager.formId, 'formId must be set').to.equal('new-form');
        });

        it('Should not re-initialize when same formId and createNewInstance is false', async () => {
            const manager = new ContextFormManager(createMockContext());
            manager.formId = 'same-form';
            let called = false;
            mockFormService.createFormInstance = async () => { called = true; return { instanceId: 'fi' }; };
            await manager.setFormId('same-form', undefined, false, false);
            expect(called, 'createFormInstance must not be called').to.be.false;
        });

        it('Should re-initialize when same formId but createNewInstance is true', async () => {
            const manager = new ContextFormManager(createMockContext());
            manager.formId = 'same-form';
            let called = false;
            mockFormService.createFormInstance = async () => { called = true; return { instanceId: 'fi' }; };
            await manager.setFormId('same-form', undefined, false, true);
            expect(called, 'createFormInstance must be called').to.be.true;
        });

        it('Should use object forms when useObjectForms is true', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            await manager.setFormId('obj-form', undefined, true, true);
            expect(manager.useObjectForms, 'useObjectForms must be true').to.be.true;
        });

        it('Should resolve formId from getFormId when formId is falsy and useObjectForms is true', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            await manager.setFormId('', undefined, true, true);
            expect(manager.formId, 'formId must be resolved').to.equal('resolved-form-id');
        });

        it('Should call getFormInstance when useObjectForms is false', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            let instanceCreated = false;
            mockFormService.createFormInstance = async () => { instanceCreated = true; return { instanceId: 'fi-2' }; };
            await manager.setFormId('regular-form', undefined, false, true);
            expect(instanceCreated, 'form instance must be created').to.be.true;
        });

        it('Should pass kixObject to getFormInstance', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const kixObj = { KIXObjectType: 'Ticket', ID: 42 };
            let receivedObj: any;
            mockFormService.createFormInstance = async (formId: string, obj: any) => {
                receivedObj = obj;
                return { instanceId: 'fi-3' };
            };
            await manager.setFormId('form-x', kixObj as any, false, true);
            expect(receivedObj, 'kixObject must be passed').to.equal(kixObj);
        });

        it('Should set useObjectForms to undefined when not provided', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            await manager.setFormId('form-y', undefined, undefined, true);
            expect(manager.useObjectForms, 'useObjectForms must be undefined').to.be.undefined;
        });

    });

    describe('getObjectFormHandler', () => {

        it('Should return undefined when formId is not set', async () => {
            const manager = new ContextFormManager(createMockContext());
            const handler = await manager.getObjectFormHandler();
            expect(handler, 'handler must be undefined without formId').to.be.undefined;
        });

        it('Should create a handler when formId is set and createNewInstance is true', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'test-form';
            const handler = await manager.getObjectFormHandler(true);
            expect(handler, 'handler must be created').to.not.be.undefined;
        });

        it('Should publish OBJECT_FORM_HANDLER_CHANGED event after creation', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'test-form';
            await manager.getObjectFormHandler(true);
            const found = publishedEvents.find(e => e.eventId === ObjectFormEvent.OBJECT_FORM_HANDLER_CHANGED);
            expect(found, 'must publish handler changed event').to.not.be.undefined;
        });

        it('Should return existing handler when createNewInstance is false and handler exists', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'test-form';
            const handler1 = await manager.getObjectFormHandler(true);
            publishedEvents.length = 0;
            const handler2 = await manager.getObjectFormHandler(false);
            expect(handler2, 'must return same handler').to.equal(handler1);
            expect(publishedEvents.length, 'must not publish again').to.equal(0);
        });

        it('Should destroy previous handler when creating new one', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'test-form';
            let destroyCount = 0;
            ObjectFormHandler.prototype.destroy = function () { destroyCount++; };
            await manager.getObjectFormHandler(true);
            await manager.getObjectFormHandler(true);
            expect(destroyCount, 'previous handler must be destroyed').to.be.greaterThan(0);
        });

        it('Should set form from FormService', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'test-form';
            const mockForm = { id: 'test-form', name: 'My Form' };
            mockFormService.getForm = async () => mockForm;
            await manager.getObjectFormHandler(true);
            expect(manager.getForm(), 'form must be set').to.deep.equal(mockForm);
        });

    });

    describe('getForm', () => {

        it('Should return undefined initially', () => {
            const manager = new ContextFormManager(createMockContext());
            expect(manager.getForm(), 'form must be undefined initially').to.be.undefined;
        });

        it('Should return the form after createObjectFormhandler', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'form-1';
            const mockForm = { id: 'form-1', name: 'Form One' };
            mockFormService.getForm = async () => mockForm;
            await manager.getObjectFormHandler(true);
            expect(manager.getForm(), 'must return the loaded form').to.deep.equal(mockForm);
        });

        it('Should return the same form reference on repeated calls', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'form-2';
            const mockForm = { id: 'form-2', name: 'Form Two' };
            mockFormService.getForm = async () => mockForm;
            await manager.getObjectFormHandler(true);
            const f1 = manager.getForm();
            const f2 = manager.getForm();
            expect(f1, 'must be same reference').to.equal(f2);
        });

    });

    describe('getFormId', () => {

        it('Should return existing formId if already set', async () => {
            const manager = new ContextFormManager(createMockContext());
            manager.formId = 'existing-id';
            const result = await manager.getFormId();
            expect(result, 'must return existing formId').to.equal('existing-id');
        });

        it('Should resolve formId from FormService when not set', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const result = await manager.getFormId();
            expect(result, 'must resolve from service').to.equal('resolved-form-id');
        });

        it('Should map ContextMode.EDIT to FormContext.EDIT', async () => {
            const ctx = createMockContext({ descriptor: { contextMode: ContextMode.EDIT, kixObjectTypes: ['Ticket'] } });
            const manager = new ContextFormManager(ctx);
            let receivedContext: any;
            mockFormService.getFormIdByContext = async (fc: any) => { receivedContext = fc; return 'id'; };
            await manager.getFormId();
            expect(receivedContext, 'must map to EDIT').to.equal(FormContext.EDIT);
        });

        it('Should map ContextMode.EDIT_ADMIN to FormContext.EDIT', async () => {
            const ctx = createMockContext({ descriptor: { contextMode: ContextMode.EDIT_ADMIN, kixObjectTypes: ['Ticket'] } });
            const manager = new ContextFormManager(ctx);
            let receivedContext: any;
            mockFormService.getFormIdByContext = async (fc: any) => { receivedContext = fc; return 'id'; };
            await manager.getFormId();
            expect(receivedContext, 'must map to EDIT').to.equal(FormContext.EDIT);
        });

        it('Should map ContextMode.EDIT_BULK to FormContext.EDIT', async () => {
            const ctx = createMockContext({ descriptor: { contextMode: ContextMode.EDIT_BULK, kixObjectTypes: ['Ticket'] } });
            const manager = new ContextFormManager(ctx);
            let receivedContext: any;
            mockFormService.getFormIdByContext = async (fc: any) => { receivedContext = fc; return 'id'; };
            await manager.getFormId();
            expect(receivedContext, 'must map to EDIT').to.equal(FormContext.EDIT);
        });

        it('Should map ContextMode.SEARCH to FormContext.SEARCH', async () => {
            const ctx = createMockContext({ descriptor: { contextMode: ContextMode.SEARCH, kixObjectTypes: ['Ticket'] } });
            const manager = new ContextFormManager(ctx);
            let receivedContext: any;
            mockFormService.getFormIdByContext = async (fc: any) => { receivedContext = fc; return 'id'; };
            await manager.getFormId();
            expect(receivedContext, 'must map to SEARCH').to.equal(FormContext.SEARCH);
        });

        it('Should map ContextMode.EDIT_LINK to FormContext.LINK', async () => {
            const ctx = createMockContext({ descriptor: { contextMode: ContextMode.EDIT_LINK, kixObjectTypes: ['Ticket'] } });
            const manager = new ContextFormManager(ctx);
            let receivedContext: any;
            mockFormService.getFormIdByContext = async (fc: any) => { receivedContext = fc; return 'id'; };
            await manager.getFormId();
            expect(receivedContext, 'must map to LINK').to.equal(FormContext.LINK);
        });

        it('Should map unknown ContextMode to FormContext.NEW', async () => {
            const ctx = createMockContext({ descriptor: { contextMode: ContextMode.CREATE, kixObjectTypes: ['Ticket'] } });
            const manager = new ContextFormManager(ctx);
            let receivedContext: any;
            mockFormService.getFormIdByContext = async (fc: any) => { receivedContext = fc; return 'id'; };
            await manager.getFormId();
            expect(receivedContext, 'must map to NEW').to.equal(FormContext.NEW);
        });

        it('Should pass first kixObjectType to FormService', async () => {
            const ctx = createMockContext({ descriptor: { contextMode: ContextMode.CREATE, kixObjectTypes: ['Article', 'Ticket'] } });
            const manager = new ContextFormManager(ctx);
            let receivedObjectType: any;
            mockFormService.getFormIdByContext = async (fc: any, ot: any) => { receivedObjectType = ot; return 'id'; };
            await manager.getFormId();
            expect(receivedObjectType, 'must pass first object type').to.equal('Article');
        });

        it('Should cache the resolved formId', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            let callCount = 0;
            mockFormService.getFormIdByContext = async () => { callCount++; return 'cached-id'; };
            await manager.getFormId();
            await manager.getFormId();
            expect(callCount, 'must only call service once').to.equal(1);
        });

    });

    describe('getFormInstance', () => {

        it('Should create a new form instance', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'form-1';
            const instance = await manager.getFormInstance(true);
            expect(instance, 'must return form instance').to.not.be.undefined;
        });

        it('Should publish FORM_INSTANCE_CHANGED when not silent', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'form-1';
            await manager.getFormInstance(true, false);
            const found = publishedEvents.find(e => e.eventId === ContextFormManagerEvents.FORM_INSTANCE_CHANGED);
            expect(found, 'must publish event').to.not.be.undefined;
        });

        it('Should not publish FORM_INSTANCE_CHANGED when silent is true', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'form-1';
            await manager.getFormInstance(true, true);
            const found = publishedEvents.find(e => e.eventId === ContextFormManagerEvents.FORM_INSTANCE_CHANGED);
            expect(found, 'must not publish event when silent').to.be.undefined;
        });

        it('Should return existing instance when createNewInstance is false', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'form-1';
            const inst1 = await manager.getFormInstance(true, true);
            let callCount = 0;
            mockFormService.createFormInstance = async () => { callCount++; return { instanceId: 'fi-new' }; };
            const inst2 = await manager.getFormInstance(false, true);
            expect(inst2, 'must return same instance').to.equal(inst1);
            expect(callCount, 'must not create new instance').to.equal(0);
        });

        it('Should get object from context when not provided', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'form-1';
            let receivedObj: any;
            mockFormService.createFormInstance = async (fid: string, obj: any) => {
                receivedObj = obj;
                return { instanceId: 'fi-5' };
            };
            await manager.getFormInstance(true, true);
            expect(receivedObj, 'must get object from context').to.deep.equal({ KIXObjectType: 'Ticket', ID: 1 });
        });

        it('Should use provided object over context object', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'form-1';
            const customObj = { KIXObjectType: 'Article', ID: 99 };
            let receivedObj: any;
            mockFormService.createFormInstance = async (fid: string, obj: any) => {
                receivedObj = obj;
                return { instanceId: 'fi-6' };
            };
            await manager.getFormInstance(true, true, customObj as any);
            expect(receivedObj, 'must use provided object').to.equal(customObj);
        });

        it('Should not create instance when formId is falsy', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            mockFormService.getFormIdByContext = async () => null;
            let called = false;
            mockFormService.createFormInstance = async () => { called = true; return {}; };
            const result = await manager.getFormInstance(true, true);
            expect(called, 'must not call createFormInstance').to.be.false;
            expect(result, 'must return undefined').to.be.undefined;
        });

        it('Should publish event with manager as data', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.formId = 'form-1';
            await manager.getFormInstance(true, false);
            const found = publishedEvents.find(e => e.eventId === ContextFormManagerEvents.FORM_INSTANCE_CHANGED);
            expect(found?.data, 'event data must be the manager').to.equal(manager);
        });

    });

    describe('addStorableValue', () => {

        it('Should store formObject when useObjectForms is true and object exists', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = true;
            manager.formId = 'form-1';
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            expect(pref.formObject, 'formObject must be set').to.not.be.undefined;
        });

        it('Should not store formObject when useObjectForms is true but no object', async () => {
            const ctx = createMockContext({ getObject: async () => null });
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = true;
            manager.formId = 'form-1';
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            expect(pref.formObject, 'formObject must not be set').to.be.undefined;
        });

        it('Should store formValue when useObjectForms is false and formInstance exists', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = false;
            manager.formId = 'form-1';
            const mockInstance: any = {
                instanceId: 'fi-1',
                getForm: () => ({ id: 'form-1' }),
                getAllFormFieldValues: () => new Map([['field1', { value: 'val1' }]]),
                getFixedValues: () => new Map(),
                getTemplateValues: () => new Map()
            };
            (manager as any).formInstance = mockInstance;
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            expect(pref.formValue, 'formValue must be set').to.not.be.undefined;
        });

        it('Should not store formValue when useObjectForms is false and no formInstance', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = false;
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            expect(pref.formValue, 'formValue must not be set').to.be.undefined;
        });

        it('Should serialize formFieldValues as array of pairs', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = false;
            const mockInstance: any = {
                instanceId: 'fi-1',
                getForm: () => ({ id: 'f1' }),
                getAllFormFieldValues: () => new Map([['a', 'va'], ['b', 'vb']]),
                getFixedValues: () => new Map(),
                getTemplateValues: () => new Map()
            };
            (manager as any).formInstance = mockInstance;
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            const parsed = JSON.parse(pref.formValue);
            expect(parsed.formFieldValues, 'must be array of pairs').to.deep.equal([['a', 'va'], ['b', 'vb']]);
        });

        it('Should serialize fixedValues as array of pairs', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = false;
            const mockInstance: any = {
                instanceId: 'fi-1',
                getForm: () => ({ id: 'f1' }),
                getAllFormFieldValues: () => new Map(),
                getFixedValues: () => new Map([['fx', [{}, {}]]]),
                getTemplateValues: () => new Map()
            };
            (manager as any).formInstance = mockInstance;
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            const parsed = JSON.parse(pref.formValue);
            expect(parsed.fixedValues, 'must contain fixed values').to.have.length(1);
        });

        it('Should serialize templateValues as array of pairs', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = false;
            const mockInstance: any = {
                instanceId: 'fi-1',
                getForm: () => ({ id: 'f1' }),
                getAllFormFieldValues: () => new Map(),
                getFixedValues: () => new Map(),
                getTemplateValues: () => new Map([['tv', [{}, {}]]])
            };
            (manager as any).formInstance = mockInstance;
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            const parsed = JSON.parse(pref.formValue);
            expect(parsed.templateValues, 'must contain template values').to.have.length(1);
        });

        it('Should include form in serialized formValue', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = false;
            const mockForm = { id: 'my-form', name: 'My Form' };
            const mockInstance: any = {
                instanceId: 'fi-1',
                getForm: () => mockForm,
                getAllFormFieldValues: () => new Map(),
                getFixedValues: () => new Map(),
                getTemplateValues: () => new Map()
            };
            (manager as any).formInstance = mockInstance;
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            const parsed = JSON.parse(pref.formValue);
            expect(parsed.form, 'must include form').to.deep.equal(mockForm);
        });

        it('Should handle circular references in formValue serialization', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = false;
            const circular: any = { name: 'test' };
            circular.self = circular;
            const mockInstance: any = {
                instanceId: 'fi-1',
                getForm: () => circular,
                getAllFormFieldValues: () => new Map(),
                getFixedValues: () => new Map(),
                getTemplateValues: () => new Map()
            };
            (manager as any).formInstance = mockInstance;
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            expect(pref.formValue, 'must not throw on circular ref').to.be.a('string');
        });

        it('Should use objectFormValueMapper from handler for object forms', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = true;
            manager.formId = 'form-1';
            let receivedMapper: any = 'not-set';
            mockObjectFormRegistry.createObjectCommitHandler = (mapper: any) => {
                receivedMapper = mapper;
                return { prepareObject: async (obj: any) => obj };
            };
            await manager.getObjectFormHandler(true);
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            expect(receivedMapper !== 'not-set', 'must pass mapper to createObjectCommitHandler').to.be.true;
        });

        it('Should call prepareObject with correct parameters', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = true;
            manager.formId = 'form-1';
            let prepareArgs: any[] = [];
            mockObjectFormRegistry.createObjectCommitHandler = () => ({
                prepareObject: async (...args: any[]) => { prepareArgs = args; return args[0]; }
            });
            await manager.getObjectFormHandler(true);
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            expect(prepareArgs.length, 'must call prepareObject with 4 args').to.equal(4);
            expect(prepareArgs[2], 'third arg must be false').to.be.false;
            expect(prepareArgs[3], 'fourth arg must be true').to.be.true;
        });

    });

    describe('loadStoredValue', () => {

        it('Should restore formInstance from formValue', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const stored = {
                form: { id: 'stored-form', name: 'Stored' },
                formFieldValues: [['f1', 'v1']],
                fixedValues: [],
                templateValues: []
            };
            const pref = createMockPreference();
            pref.formValue = JSON.stringify(stored);
            await manager.loadStoredValue(pref);
            expect((manager as any).formInstance, 'formInstance must be created').to.not.be.undefined;
        });

        it('Should set formId from stored form', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const stored = { form: { id: 'stored-form-id' }, formFieldValues: [] };
            const pref = createMockPreference();
            pref.formValue = JSON.stringify(stored);
            await manager.loadStoredValue(pref);
            expect(manager.formId, 'formId must be set from stored form').to.equal('stored-form-id');
        });

        it('Should restore formFieldValues as a Map', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const stored = {
                form: { id: 'f1' },
                formFieldValues: [['key1', 'val1'], ['key2', 'val2']]
            };
            const pref = createMockPreference();
            pref.formValue = JSON.stringify(stored);
            await manager.loadStoredValue(pref);
            const fi = (manager as any).formInstance;
            const map = (fi as any).formFieldValues;
            expect(map, 'formFieldValues must be a Map').to.be.instanceOf(Map);
            expect(map.get('key1'), 'must contain key1').to.equal('val1');
            expect(map.get('key2'), 'must contain key2').to.equal('val2');
        });

        it('Should restore templateValues as a Map', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const stored = {
                form: { id: 'f1' },
                formFieldValues: [],
                templateValues: [['t1', 'tv1']]
            };
            const pref = createMockPreference();
            pref.formValue = JSON.stringify(stored);
            await manager.loadStoredValue(pref);
            const fi = (manager as any).formInstance;
            const map = (fi as any).templateValues;
            expect(map, 'templateValues must be a Map').to.be.instanceOf(Map);
            expect(map.get('t1'), 'must contain t1').to.equal('tv1');
        });

        it('Should restore fixedValues as a Map', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const stored = {
                form: { id: 'f1' },
                formFieldValues: [],
                fixedValues: [['fx1', 'fv1']]
            };
            const pref = createMockPreference();
            pref.formValue = JSON.stringify(stored);
            await manager.loadStoredValue(pref);
            const fi = (manager as any).formInstance;
            const map = (fi as any).fixedValues;
            expect(map, 'fixedValues must be a Map').to.be.instanceOf(Map);
            expect(map.get('fx1'), 'must contain fx1').to.equal('fv1');
        });

        it('Should not set formFieldValues map when array is missing', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const stored = { form: { id: 'f1' } };
            const pref = createMockPreference();
            pref.formValue = JSON.stringify(stored);
            await manager.loadStoredValue(pref);
            const fi = (manager as any).formInstance;
            // The FormInstance constructor initializes formFieldValues as an empty Map.
            // The source only overwrites it when Array.isArray(storedValue?.formFieldValues) is true.
            // So when the array is missing, the default empty Map from the constructor remains.
            expect((fi as any).formFieldValues, 'formFieldValues must remain as default empty Map from constructor').to.be.instanceOf(Map);
            expect((fi as any).formFieldValues.size, 'formFieldValues must be empty').to.equal(0);
        });

        it('Should handle formObject when formValue is not set', async () => {
            const ctx = createMockContext();
            let additionalInfoKey: any;
            let additionalInfoValue: any;
            (ctx as any).setAdditionalInformation = (key: any, value: any) => {
                additionalInfoKey = key;
                additionalInfoValue = value;
            };
            const manager = new ContextFormManager(ctx);
            const obj = { KIXObjectType: 'Ticket', ID: 5, Title: 'Test' };
            const pref = createMockPreference();
            pref.formObject = JSON.stringify(obj);
            await manager.loadStoredValue(pref);
            expect(additionalInfoKey, 'must set FORM_OBJECT key').to.equal(AdditionalContextInformation.FORM_OBJECT);
            expect(additionalInfoValue, 'must set the parsed object').to.deep.equal(obj);
        });

        it('Should use KIXObjectService.createObjectInstance for formObject', async () => {
            const ctx = createMockContext();
            (ctx as any).setAdditionalInformation = () => {};
            const manager = new ContextFormManager(ctx);
            let receivedType: string = '';
            let receivedObj: any;
            (KIXObjectService as any).createObjectInstance = (type: string, obj: any) => {
                receivedType = type;
                receivedObj = obj;
                return obj;
            };
            const obj = { KIXObjectType: 'Article', ID: 10 };
            const pref = createMockPreference();
            pref.formObject = JSON.stringify(obj);
            await manager.loadStoredValue(pref);
            expect(receivedType, 'must pass KIXObjectType').to.equal('Article');
            expect(receivedObj, 'must pass the object').to.deep.equal(obj);
        });

        it('Should do nothing when neither formValue nor formObject is set', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const pref = createMockPreference();
            await manager.loadStoredValue(pref);
            expect((manager as any).formInstance, 'formInstance must remain undefined').to.be.undefined;
        });

        it('Should prefer formValue over formObject', async () => {
            const ctx = createMockContext();
            (ctx as any).setAdditionalInformation = () => { throw new Error('should not be called'); };
            const manager = new ContextFormManager(ctx);
            const stored = { form: { id: 'f1' }, formFieldValues: [] };
            const pref = createMockPreference();
            pref.formValue = JSON.stringify(stored);
            pref.formObject = JSON.stringify({ KIXObjectType: 'Ticket' });
            await manager.loadStoredValue(pref);
            expect((manager as any).formInstance, 'must use formValue path').to.not.be.undefined;
        });

        it('Should set form on formInstance from stored value', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const storedForm = { id: 'sf', name: 'Stored Form', pages: [] };
            const stored = { form: storedForm, formFieldValues: [] };
            const pref = createMockPreference();
            pref.formValue = JSON.stringify(stored);
            await manager.loadStoredValue(pref);
            const fi = (manager as any).formInstance;
            expect((fi as any).form, 'form must be set on instance').to.deep.equal(storedForm);
        });

    });

    describe('setActiveFormPageIndex / getActiveFormPageIndex', () => {

        it('Should return undefined initially', () => {
            const manager = new ContextFormManager(createMockContext());
            expect(manager.getActiveFormPageIndex(), 'must be undefined initially').to.be.undefined;
        });

        it('Should set and return the active form page index', () => {
            const manager = new ContextFormManager(createMockContext());
            manager.setActiveFormPageIndex(3);
            expect(manager.getActiveFormPageIndex(), 'must return set index').to.equal(3);
        });

        it('Should allow setting index to 0', () => {
            const manager = new ContextFormManager(createMockContext());
            manager.setActiveFormPageIndex(0);
            expect(manager.getActiveFormPageIndex(), 'must return 0').to.equal(0);
        });

        it('Should overwrite previous index', () => {
            const manager = new ContextFormManager(createMockContext());
            manager.setActiveFormPageIndex(5);
            manager.setActiveFormPageIndex(2);
            expect(manager.getActiveFormPageIndex(), 'must return latest index').to.equal(2);
        });

    });

    describe('handleValueChanged (via formSubscriber)', () => {

        it('Should set a timeout when VALUES_CHANGED is received with matching instanceId', () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            (manager as any).formInstance = { instanceId: 'fi-match' };
            const sub = subscribedEvents.find(e => e.eventId === FormEvent.VALUES_CHANGED)?.subscriber;
            sub.eventPublished({ formInstance: { instanceId: 'fi-match' } }, FormEvent.VALUES_CHANGED);
            expect(timeoutCallbacks.length, 'must set a timeout').to.equal(1);
        });

        it('Should set a timeout when VALUES_CHANGED is received without formInstance', () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const sub = subscribedEvents.find(e => e.eventId === FormEvent.VALUES_CHANGED)?.subscriber;
            sub.eventPublished({ formInstance: undefined }, FormEvent.VALUES_CHANGED);
            expect(timeoutCallbacks.length, 'must set a timeout').to.equal(1);
        });

        it('Should not set a timeout when formInstance instanceId does not match', () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            (manager as any).formInstance = { instanceId: 'fi-match' };
            const sub = subscribedEvents.find(e => e.eventId === FormEvent.VALUES_CHANGED)?.subscriber;
            sub.eventPublished({ formInstance: { instanceId: 'fi-other' } }, FormEvent.VALUES_CHANGED);
            expect(timeoutCallbacks.length, 'must not set a timeout').to.equal(0);
        });

        it('Should call isContextStored and updateStorage in timeout callback', async () => {
            const ctx = createMockContext({ instanceId: 'ctx-stored' });
            const manager = new ContextFormManager(ctx);
            let storedChecked = false;
            let storageUpdated = false;
            mockContextService.isContextStored = async () => { storedChecked = true; return true; };
            mockContextService.updateStorage = () => { storageUpdated = true; };
            const sub = subscribedEvents.find(e => e.eventId === FormEvent.VALUES_CHANGED)?.subscriber;
            sub.eventPublished({ formInstance: undefined }, FormEvent.VALUES_CHANGED);
            await timeoutCallbacks[0]();
            expect(storedChecked, 'must check if context is stored').to.be.true;
            expect(storageUpdated, 'must update storage').to.be.true;
        });

        it('Should not call updateStorage when isContextStored returns false', async () => {
            const ctx = createMockContext({ instanceId: 'ctx-not-stored' });
            const manager = new ContextFormManager(ctx);
            let storageUpdated = false;
            mockContextService.isContextStored = async () => false;
            mockContextService.updateStorage = () => { storageUpdated = true; };
            const sub = subscribedEvents.find(e => e.eventId === FormEvent.VALUES_CHANGED)?.subscriber;
            sub.eventPublished({ formInstance: undefined }, FormEvent.VALUES_CHANGED);
            await timeoutCallbacks[0]();
            expect(storageUpdated, 'must not update storage').to.be.false;
        });

        it('Should handle OBJECT_FORM_VALUE_CHANGED with matching contextInstanceId', () => {
            const ctx = createMockContext({ instanceId: 'ctx-obj' });
            const manager = new ContextFormManager(ctx);
            const sub = subscribedEvents.find(e => e.eventId === ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED)?.subscriber;
            sub.eventPublished({ contextInstanceId: 'ctx-obj' }, ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED);
            expect(timeoutCallbacks.length, 'must set a timeout').to.equal(1);
        });

        it('Should not handle OBJECT_FORM_VALUE_CHANGED with non-matching contextInstanceId', () => {
            const ctx = createMockContext({ instanceId: 'ctx-obj' });
            const manager = new ContextFormManager(ctx);
            const sub = subscribedEvents.find(e => e.eventId === ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED)?.subscriber;
            sub.eventPublished({ contextInstanceId: 'other-ctx' }, ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED);
            expect(timeoutCallbacks.length, 'must not set a timeout').to.equal(0);
        });

        it('Should clear previous timeout when handleValueChanged is called again', () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            (global as any).window = { clearTimeout: () => {} };
            const sub = subscribedEvents.find(e => e.eventId === FormEvent.VALUES_CHANGED)?.subscriber;
            sub.eventPublished({ formInstance: undefined }, FormEvent.VALUES_CHANGED);
            sub.eventPublished({ formInstance: undefined }, FormEvent.VALUES_CHANGED);
            expect(timeoutCallbacks.length, 'must set two timeouts').to.equal(2);
        });

        it('Should set storageTimeout to null after callback executes', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            mockContextService.isContextStored = async () => false;
            const sub = subscribedEvents.find(e => e.eventId === FormEvent.VALUES_CHANGED)?.subscriber;
            sub.eventPublished({ formInstance: undefined }, FormEvent.VALUES_CHANGED);
            await timeoutCallbacks[0]();
            expect((manager as any).storageTimeout, 'storageTimeout must be null after execution').to.be.null;
        });

    });

    describe('formSubscriber eventPublished binding', () => {

        it('Should handle VALUES_CHANGED eventId correctly', () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const sub = subscribedEvents.find(e => e.eventId === FormEvent.VALUES_CHANGED)?.subscriber;
            expect(sub.eventPublished, 'must be a function').to.be.a('function');
        });

        it('Should not throw when context is undefined and OBJECT_FORM_VALUE_CHANGED received', () => {
            const manager = new ContextFormManager();
            const sub = subscribedEvents.find(e => e.eventId === ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED)?.subscriber;
            expect(() => {
                sub.eventPublished({ contextInstanceId: 'any' }, ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED);
            }, 'must not throw').to.not.throw();
        });

        it('Should not set timeout when context is undefined for OBJECT_FORM_VALUE_CHANGED', () => {
            const manager = new ContextFormManager();
            const sub = subscribedEvents.find(e => e.eventId === ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED)?.subscriber;
            sub.eventPublished({ contextInstanceId: 'any' }, ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED);
            expect(timeoutCallbacks.length, 'must not set timeout when context is undefined').to.equal(0);
        });

    });

    describe('integration: setFormId with object forms flow', () => {

        it('Should create handler and publish event for object forms', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            await manager.setFormId('obj-form-1', undefined, true, true);
            const found = publishedEvents.find(e => e.eventId === ObjectFormEvent.OBJECT_FORM_HANDLER_CHANGED);
            expect(found, 'must publish handler changed').to.not.be.undefined;
        });

        it('Should load form from FormService for object forms', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const mockForm = { id: 'obj-form-1', name: 'Object Form' };
            mockFormService.getForm = async () => mockForm;
            await manager.setFormId('obj-form-1', undefined, true, true);
            expect(manager.getForm(), 'form must be loaded').to.deep.equal(mockForm);
        });

        it('Should call loadForm on handler with true', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            let loadFormArg: any;
            ObjectFormHandler.prototype.loadForm = async function (arg: any) { loadFormArg = arg; };
            await manager.setFormId('obj-form-2', undefined, true, true);
            expect(loadFormArg, 'loadForm must be called with true').to.be.true;
        });

    });

    describe('edge cases', () => {

        it('Should handle getFormId when context descriptor is undefined', async () => {
            const ctx: any = { instanceId: 'ctx-1' };
            const manager = new ContextFormManager(ctx);
            let receivedContext: any = 'not-called';
            mockFormService.getFormIdByContext = async (fc: any) => { receivedContext = fc; return 'id'; };
            await manager.getFormId();
            expect(receivedContext, 'must call with undefined contextMode mapping to NEW').to.equal(FormContext.NEW);
        });

        it('Should handle getFormId when kixObjectTypes is empty', async () => {
            const ctx = createMockContext({ descriptor: { contextMode: ContextMode.CREATE, kixObjectTypes: [] } });
            const manager = new ContextFormManager(ctx);
            let receivedType: any = 'not-called';
            mockFormService.getFormIdByContext = async (fc: any, ot: any) => { receivedType = ot; return 'id'; };
            await manager.getFormId();
            expect(receivedType, 'must pass undefined for empty array').to.be.undefined;
        });

        it('Should handle addStorableValue with empty maps', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = false;
            const mockInstance: any = {
                instanceId: 'fi-1',
                getForm: () => ({ id: 'f1' }),
                getAllFormFieldValues: () => new Map(),
                getFixedValues: () => new Map(),
                getTemplateValues: () => new Map()
            };
            (manager as any).formInstance = mockInstance;
            const pref = createMockPreference();
            await manager.addStorableValue(pref);
            const parsed = JSON.parse(pref.formValue);
            expect(parsed.formFieldValues, 'must be empty array').to.deep.equal([]);
            expect(parsed.fixedValues, 'must be empty array').to.deep.equal([]);
            expect(parsed.templateValues, 'must be empty array').to.deep.equal([]);
        });

        it('Should handle loadStoredValue with empty formFieldValues array', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            const stored = { form: { id: 'f1' }, formFieldValues: [] };
            const pref = createMockPreference();
            pref.formValue = JSON.stringify(stored);
            await manager.loadStoredValue(pref);
            const fi = (manager as any).formInstance;
            const map = (fi as any).formFieldValues;
            expect(map, 'must create empty map').to.be.instanceOf(Map);
            expect(map.size, 'map must be empty').to.equal(0);
        });

        it('Should handle destroy when useObjectForms is true but no handler', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            manager.useObjectForms = true;
            expect(manager.destroy(), 'must not throw').to.not.be.rejected;
        });

        it('Should handle setFormId with null formId and useObjectForms false', async () => {
            const ctx = createMockContext();
            const manager = new ContextFormManager(ctx);
            mockFormService.getFormIdByContext = async () => 'fallback-id';
            await manager.setFormId(null as any, undefined, false, true);
            // When formId is null and useObjectForms is false, setFormId calls getFormInstance
            // which calls getFormId(). Since this.formId is null (falsy), getFormId resolves
            // via FormService.getFormIdByContext, setting this.formId to 'fallback-id'.
            expect(manager.formId, 'formId must be resolved via getFormId fallback').to.equal('fallback-id');
        });

    });

});
