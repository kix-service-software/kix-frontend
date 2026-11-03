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

import { ObjectFormValueMapper } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormValueMapper';
import { ObjectFormRegistry } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/webapp/core/ObjectFormRegistry';
import { BrowserCacheService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/CacheService';
import { EventService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { KIXObjectService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { FormConfigurationUtil } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/webapp/core/FormConfigurationUtil';
import { PropertyInstructionMapper } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/webapp/core/PropertyInstructionMapper';
import { InteractionHandler } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/webapp/core/InteractionHandler';
import { ClientStorageService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ClientStorageService';
import { IdService } from '../../../../../../frontend-applications/agent-portal/model/IdService';
import { KIXObjectProperty } from '../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';
import { DynamicFormFieldOption } from '../../../../../../frontend-applications/agent-portal/modules/dynamic-fields/webapp/core';
import { InstructionProperty } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/model/InstructionProperty';
import { FormValueProperty } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueProperty';
import { ObjectFormEvent } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormEvent';
import { ObjectFormEventData } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormEventData';
import { FormContext } from '../../../../../../frontend-applications/agent-portal/model/configuration/FormContext';

chai.use(chaiAsPromised);
const expect = chai.expect;

class TestMapper extends ObjectFormValueMapper { }

describe('ObjectFormValueMapper', () => {

    let registry: any;
    let cacheService: any;
    let eventService: any;

    let originalGetObjectFormValueMapperExtensions: any;
    let originalDeleteKeys: any;
    let originalPublish: any;
    let originalLoadDynamicField: any;
    let originalHasDependencyCycle: any;
    let originalGetConfiguredFieldIds: any;
    let originalApplyPropertyInstruction: any;
    let originalHandle: any;
    let originalGetOption: any;
    let originalGenerateDateBasedId: any;

    let savedConsole: any = {};
    let consoleErrorCalls: any[][];
    let consoleDebugCalls: any[][];

    let idCounter: number;
    let deleteKeysCalls: string[];
    let publishCalls: any[][];
    let loadDynamicFieldCalls: string[];
    let loadDynamicFieldResult: any;
    let hasDependencyCycleCalls: any[];
    let hasDependencyCycleResult: boolean;
    let getConfiguredFieldIdsCalls: any[];
    let configuredFieldIdsResult: string[];
    let applyInstructionCalls: any[];
    let applyInstructionError: any;
    let handleCalls: any[];
    let getOptionCalls: string[];
    let getOptionResult: any;

    function nextId(prefix: string): string {
        idCounter += 1;
        return `${prefix}-${idCounter}`;
    }

    function createFormValueMock(overrides: any = {}): any {
        const calls = {
            setInitialState: 0,
            initFormValue: 0,
            postInitFormValue: 0,
            reset: 0,
            destroy: 0,
            initFormValueByField: 0,
            replaceFormValue: 0
        };

        const mock: any = {
            property: 'MockProperty',
            instanceId: nextId('FormValue'),
            enabled: true,
            formValues: [],
            showInUI: true,
            isControlledByParent: false,
            valid: true,
            validationResults: [],
            fieldId: undefined,
            parent: undefined,
            calls,
            resetArgs: [] as any[],
            setInitialState: () => { calls.setInitialState++; },
            initFormValue: async () => { calls.initFormValue++; },
            postInitFormValue: async () => { calls.postInitFormValue++; },
            reset: async (...args: any[]) => { calls.reset++; mock.resetArgs.push(args); },
            destroy: () => { calls.destroy++; },
            initFormValueByField: async () => { calls.initFormValueByField++; },
            findFormValue: () => undefined,
            replaceFormValue: () => { calls.replaceFormValue++; return false; },
            ...overrides
        };

        return mock;
    }

    function createExtensionClass(overrides: any = {}, instances: any[] = []): any {
        return class {
            constructor(public mapper: any, public context: any) {
                instances.push(this);
            }

            destroy(): void {
                if (overrides.destroy) {
                    overrides.destroy(this);
                }
            }

            init(): Promise<void> {
                return Promise.resolve(overrides.init ? overrides.init(this) : undefined);
            }

            postMapFormValues(object: any): Promise<void> {
                return Promise.resolve(overrides.postMapFormValues ? overrides.postMapFormValues(object, this) : undefined);
            }

            postInit(): Promise<void> {
                return Promise.resolve(overrides.postInit ? overrides.postInit(this) : undefined);
            }

            mapObjectValues(object: any): Promise<void> {
                return Promise.resolve(overrides.mapObjectValues ? overrides.mapObjectValues(object, this) : undefined);
            }

            initFormValueByField(field: any, formValue: any): Promise<void> {
                return Promise.resolve(overrides.initFormValueByField ? overrides.initFormValueByField(field, formValue, this) : undefined);
            }

            createFormValue(property: string, object: any): Promise<any> {
                return Promise.resolve(overrides.createFormValue ? overrides.createFormValue(property, object, this) : undefined);
            }

            getConfigurationFormValue(formValue: any): any {
                return overrides.getConfigurationFormValue ? overrides.getConfigurationFormValue(formValue, this) : undefined;
            }

            canSetDefaultValueForConfig(formValue: any): any {
                return overrides.canSetDefaultValueForConfig ? overrides.canSetDefaultValueForConfig(formValue, this) : undefined;
            }

            getAdditionalSwitchOption(property: string): Promise<any> {
                return Promise.resolve(overrides.getAdditionalSwitchOption ? overrides.getAdditionalSwitchOption(property, this) : undefined);
            }
        };
    }

    function setExtensions(extensionClasses: any[]): void {
        registry.getObjectFormValueMapperExtensions = () => extensionClasses;
    }

    function createMapper(handler?: any): any {
        if (handler === undefined) {
            handler = {
                context: { instanceId: 'default-context' },
                configurationMode: false
            };
        }
        return new TestMapper(handler as any);
    }

    beforeEach(() => {
        savedConsole = {};
        consoleErrorCalls = [];
        consoleDebugCalls = [];

        ['log', 'debug', 'error', 'info', 'warn', 'time', 'timeEnd', 'group', 'groupCollapsed', 'groupEnd'].forEach((m) => {
            savedConsole[m] = (console as any)[m];
            (console as any)[m] = () => undefined;
        });

        (console as any).error = (...args: any[]) => { consoleErrorCalls.push(args); };
        (console as any).debug = (...args: any[]) => { consoleDebugCalls.push(args); };

        idCounter = 0;
        deleteKeysCalls = [];
        publishCalls = [];
        loadDynamicFieldCalls = [];
        loadDynamicFieldResult = { name: 'df' };
        hasDependencyCycleCalls = [];
        hasDependencyCycleResult = false;
        getConfiguredFieldIdsCalls = [];
        configuredFieldIdsResult = [];
        applyInstructionCalls = [];
        applyInstructionError = null;
        handleCalls = [];
        getOptionCalls = [];
        getOptionResult = false;

        originalGenerateDateBasedId = IdService.generateDateBasedId;
        (IdService as any).generateDateBasedId = (prefix?: string) => nextId(prefix || 'GeneratedId');

        registry = ObjectFormRegistry.getInstance();
        originalGetObjectFormValueMapperExtensions = registry.getObjectFormValueMapperExtensions;
        registry.getObjectFormValueMapperExtensions = () => [];

        cacheService = BrowserCacheService.getInstance();
        originalDeleteKeys = cacheService.deleteKeys;
        cacheService.deleteKeys = (key: string) => { deleteKeysCalls.push(key); };

        eventService = EventService.getInstance();
        originalPublish = eventService.publish;
        eventService.publish = (...args: any[]) => { publishCalls.push(args); };

        originalLoadDynamicField = KIXObjectService.loadDynamicField;
        (KIXObjectService as any).loadDynamicField = async (name: string) => {
            loadDynamicFieldCalls.push(name);
            return loadDynamicFieldResult;
        };

        originalHasDependencyCycle = FormConfigurationUtil.hasDependencyCycle;
        originalGetConfiguredFieldIds = FormConfigurationUtil.getConfiguredFieldIds;
        (FormConfigurationUtil as any).hasDependencyCycle = (fields: any) => {
            hasDependencyCycleCalls.push(fields);
            return hasDependencyCycleResult;
        };
        (FormConfigurationUtil as any).getConfiguredFieldIds = (form: any) => {
            getConfiguredFieldIdsCalls.push(form);
            return configuredFieldIdsResult;
        };

        originalApplyPropertyInstruction = PropertyInstructionMapper.applyPropertyInstruction;
        (PropertyInstructionMapper as any).applyPropertyInstruction = async (instruction: any, mapper: any) => {
            applyInstructionCalls.push({ instruction, mapper });
            if (applyInstructionError) {
                throw applyInstructionError;
            }
        };

        originalHandle = InteractionHandler.handle;
        (InteractionHandler as any).handle = async (interaction: any) => {
            handleCalls.push(interaction);
        };

        originalGetOption = ClientStorageService.getOption;
        (ClientStorageService as any).getOption = (name: string) => {
            getOptionCalls.push(name);
            return getOptionResult;
        };
    });

    afterEach(() => {
        ['log', 'debug', 'error', 'info', 'warn', 'time', 'timeEnd', 'group', 'groupCollapsed', 'groupEnd'].forEach((m) => {
            (console as any)[m] = savedConsole[m];
        });

        (IdService as any).generateDateBasedId = originalGenerateDateBasedId;
        registry.getObjectFormValueMapperExtensions = originalGetObjectFormValueMapperExtensions;
        cacheService.deleteKeys = originalDeleteKeys;
        eventService.publish = originalPublish;
        (KIXObjectService as any).loadDynamicField = originalLoadDynamicField;
        (FormConfigurationUtil as any).hasDependencyCycle = originalHasDependencyCycle;
        (FormConfigurationUtil as any).getConfiguredFieldIds = originalGetConfiguredFieldIds;
        (PropertyInstructionMapper as any).applyPropertyInstruction = originalApplyPropertyInstruction;
        (InteractionHandler as any).handle = originalHandle;
        (ClientStorageService as any).getOption = originalGetOption;
    });

    describe('constructor', () => {

        it('Should create mapper with empty extensions and default state', () => {
            const mapper = createMapper();

            expect(mapper.extensions, 'extensions start empty').to.deep.equal([]);
            expect(mapper.initialized, 'mapper is not initialized').to.false;
            expect(mapper.formContext, 'default form context is NEW').to.equal(FormContext.NEW);
            expect(mapper.hasCircularReference, 'circular reference flag is not true').to.not.be.true;
        });

        it('Should generate a date based instance id', () => {
            const mapper = createMapper();

            expect(mapper.instanceId, 'instance id uses mapper prefix').to.match(/^ObjectFormValueMapper-/);
        });

        it('Should instantiate extensions from registry', () => {
            const instances: any[] = [];
            const Ext = createExtensionClass({}, instances);
            setExtensions([Ext]);

            const mapper = createMapper({ context: { instanceId: 'ctx' } });

            expect(mapper.extensions.length, 'one extension is created').to.equal(1);
            expect(instances[0].mapper, 'extension receives mapper').to.equal(mapper);
            expect(instances[0].context, 'extension receives context').to.deep.equal({ instanceId: 'ctx' });
        });

        it('Should pass undefined context when handler has no context', () => {
            const instances: any[] = [];
            const Ext = createExtensionClass({}, instances);
            setExtensions([Ext]);

            createMapper({});

            expect(instances[0].context, 'context is undefined').to.be.undefined;
        });

        it('Should instantiate multiple extensions in registry order', () => {
            const instances: any[] = [];
            const Ext1 = createExtensionClass({}, instances);
            const Ext2 = createExtensionClass({}, instances);
            setExtensions([Ext1, Ext2]);

            const mapper = createMapper();

            expect(mapper.extensions.length, 'two extensions are created').to.equal(2);
            expect(instances.length, 'both extension constructors ran').to.equal(2);
        });

    });

    describe('destroy', () => {

        it('Should destroy extensions and clear mapper state', () => {
            const destroyed: any[] = [];
            const Ext = createExtensionClass({ destroy: (inst: any) => destroyed.push(inst) });
            setExtensions([Ext]);

            const mapper = createMapper();
            mapper.form = { pages: [] } as any;
            (mapper as any).formValues = [createFormValueMock()];
            (mapper as any).formFieldOrder = [{ pageId: 'p' }];

            mapper.destroy();

            expect(destroyed.length, 'extension destroy is called').to.equal(1);
            expect(mapper.extensions, 'extensions are cleared').to.be.null;
            expect(mapper.form, 'form is cleared').to.be.null;
            expect((mapper as any).formValues, 'form values are emptied').to.deep.equal([]);
            expect((mapper as any).formFieldOrder, 'field order is emptied').to.deep.equal([]);
        });

        it('Should delete cache keys for form values with object type', () => {
            const mapper = createMapper();
            const withType = createFormValueMock({ objectType: 'Ticket' });
            const emptyType = createFormValueMock({ objectType: '' });
            const noType = createFormValueMock();

            (mapper as any).formValues = [withType, emptyType, noType];
            mapper.destroy();

            expect(deleteKeysCalls, 'only non-empty object types delete cache keys').to.deep.equal(['Ticket']);
            expect(withType.calls.destroy, 'value with object type is destroyed').to.equal(1);
        });

        it('Should recursively destroy nested form values', () => {
            const mapper = createMapper();
            const child = createFormValueMock({ objectType: 'Child' });
            const parent = createFormValueMock({ objectType: 'Parent', formValues: [child] });

            (mapper as any).formValues = [parent];
            mapper.destroy();

            expect(deleteKeysCalls, 'cache keys are deleted for parent and child').to.deep.equal(['Parent', 'Child']);
            expect(parent.calls.destroy, 'parent is destroyed').to.equal(1);
            expect(child.calls.destroy, 'child is destroyed').to.equal(1);
        });

        it('Should delete duplicate object types once per form value', () => {
            const mapper = createMapper();
            (mapper as any).formValues = [
                createFormValueMock({ objectType: 'Ticket' }),
                createFormValueMock({ objectType: 'Ticket' })
            ];

            mapper.destroy();

            expect(deleteKeysCalls, 'duplicate object types are not deduplicated').to.deep.equal(['Ticket', 'Ticket']);
        });

        it('Should not fail when extensions are already null', () => {
            const mapper = createMapper();
            mapper.extensions = null;

            expect(() => mapper.destroy(), 'destroy tolerates null extensions').to.not.throw();
            expect(mapper.form, 'form is nulled').to.be.null;
        });

    });

    describe('destroyFormValues', () => {

        it('Should delete cache keys only for object types with length', () => {
            const mapper = createMapper();
            const values = [
                createFormValueMock({ objectType: 'A' }),
                createFormValueMock({ objectType: null }),
                createFormValueMock({ objectType: [] })
            ];

            (mapper as any).destroyFormValues(values);

            expect(deleteKeysCalls, 'only A has a non-empty object type').to.deep.equal(['A']);
        });

        it('Should recurse into nested form values', () => {
            const mapper = createMapper();
            const child = createFormValueMock({ objectType: 'Child' });
            const parent = createFormValueMock({ formValues: [child] });

            (mapper as any).destroyFormValues([parent]);

            expect(deleteKeysCalls, 'child object type is deleted during recursion').to.deep.equal(['Child']);
            expect(parent.calls.destroy, 'parent is destroyed').to.equal(1);
            expect(child.calls.destroy, 'child is destroyed').to.equal(1);
        });

        it('Should use current form values when called without arguments', () => {
            const mapper = createMapper();
            const fv = createFormValueMock({ objectType: 'X' });
            (mapper as any).formValues = [fv];

            (mapper as any).destroyFormValues();

            expect(deleteKeysCalls, 'default parameter uses mapper form values').to.deep.equal(['X']);
            expect(fv.calls.destroy, 'form value is destroyed').to.equal(1);
        });

    });

    describe('mapFormValues', () => {

        it('Should execute mapping steps and move dynamic fields to the end', async () => {
            const calls: string[] = [];
            const Ext = createExtensionClass({
                init: async () => { calls.push('ext-init'); },
                postMapFormValues: async () => { calls.push('ext-postMap'); },
                postInit: async () => { calls.push('ext-postInit'); }
            });
            setExtensions([Ext]);

            const mapper = createMapper();
            const df = createFormValueMock({ property: KIXObjectProperty.DYNAMIC_FIELDS });
            const other = createFormValueMock({ property: 'Other' });
            (mapper as any).formValues = [df, other];

            (mapper as any).mapObjectValues = async () => { calls.push('mapObjectValues'); };
            (mapper as any).mapFormConfiguration = async () => { calls.push('mapFormConfiguration'); };
            (mapper as any).initFormValues = async (_: any, postInit?: boolean) => {
                calls.push(postInit ? 'init-post' : 'init');
            };
            mapper.rememberFieldOrderByLayout = () => { calls.push('remember'); };

            await mapper.mapFormValues({ id: 1 } as any);

            expect(calls, 'mapping steps run in fixed order').to.deep.equal([
                'ext-init',
                'mapObjectValues',
                'mapFormConfiguration',
                'init',
                'init-post',
                'ext-postMap',
                'remember',
                'ext-postInit'
            ]);
            expect(mapper.object.id, 'object is stored').to.equal(1);
            expect(mapper.initialized, 'mapper is initialized').to.true;
            expect((mapper as any).formValues.map((fv: any) => fv.property), 'dynamic fields moved to end').to.deep.equal(['Other', KIXObjectProperty.DYNAMIC_FIELDS]);
        });

        it('Should leave form values unchanged when no dynamic fields value exists', async () => {
            const mapper = createMapper();
            const other = createFormValueMock({ property: 'Other' });
            (mapper as any).formValues = [other];

            (mapper as any).mapObjectValues = async () => undefined;
            (mapper as any).mapFormConfiguration = async () => undefined;
            (mapper as any).initFormValues = async () => undefined;
            mapper.rememberFieldOrderByLayout = () => undefined;

            await mapper.mapFormValues({} as any);

            expect((mapper as any).formValues, 'no reordering without dynamic fields').to.deep.equal([other]);
            expect(mapper.initialized, 'mapper is initialized').to.true;
        });

        it('Should move only the first dynamic fields value when multiple exist', async () => {
            const mapper = createMapper();
            const df1 = createFormValueMock({ property: KIXObjectProperty.DYNAMIC_FIELDS });
            const other = createFormValueMock({ property: 'Other' });
            const df2 = createFormValueMock({ property: KIXObjectProperty.DYNAMIC_FIELDS });
            (mapper as any).formValues = [df1, other, df2];

            (mapper as any).mapObjectValues = async () => undefined;
            (mapper as any).mapFormConfiguration = async () => undefined;
            (mapper as any).initFormValues = async () => undefined;
            mapper.rememberFieldOrderByLayout = () => undefined;

            await mapper.mapFormValues({} as any);

            expect((mapper as any).formValues, 'only first dynamic fields entry is moved').to.deep.equal([other, df2, df1]);
        });

        it('Should publish initialized event with event data', async () => {
            const mapper = createMapper();
            (mapper as any).formValues = [];
            (mapper as any).mapObjectValues = async () => undefined;
            (mapper as any).mapFormConfiguration = async () => undefined;
            (mapper as any).initFormValues = async () => undefined;
            mapper.rememberFieldOrderByLayout = () => undefined;

            await mapper.mapFormValues({} as any);

            expect(publishCalls.length, 'one event is published').to.equal(1);
            expect(publishCalls[0][0], 'event name is mapper initialized').to.equal(ObjectFormEvent.OBJECT_FORM_VALUE_MAPPER_INITIALIZED);
            expect(publishCalls[0][1], 'event data type is ObjectFormEventData').to.be.instanceOf(ObjectFormEventData);
        });

        it('Should set initial state on nested form values', async () => {
            const mapper = createMapper();
            const child = createFormValueMock();
            const parent = createFormValueMock({ formValues: [child] });
            (mapper as any).formValues = [parent];

            (mapper as any).mapObjectValues = async () => undefined;
            (mapper as any).mapFormConfiguration = async () => undefined;
            (mapper as any).initFormValues = async () => undefined;
            mapper.rememberFieldOrderByLayout = () => undefined;

            await mapper.mapFormValues({} as any);

            expect(parent.calls.setInitialState, 'parent initial state is set').to.equal(1);
            expect(child.calls.setInitialState, 'child initial state is set').to.equal(1);
        });

    });

    describe('initMapperExtensions', () => {

        it('Should initialize all extensions', async () => {
            const calls: string[] = [];
            const Ext = createExtensionClass({ init: async () => { calls.push('init'); } });
            setExtensions([Ext, Ext]);

            const mapper = createMapper();
            await (mapper as any).initMapperExtensions();

            expect(calls.length, 'both extensions are initialized').to.equal(2);
        });

        it('Should resolve even when an extension init rejects', async () => {
            const Ext = createExtensionClass({ init: () => Promise.reject(new Error('init failed')) });
            setExtensions([Ext]);

            const mapper = createMapper();
            await (mapper as any).initMapperExtensions();

            expect(true, 'allSettled swallows extension rejection').to.true;
        });

        it('Should resolve with no extensions', async () => {
            const mapper = createMapper();
            await (mapper as any).initMapperExtensions();

            expect(true, 'no extensions is valid').to.true;
        });

    });

    describe('postMapFormValues', () => {

        it('Should call postMapFormValues on extensions with object', async () => {
            const seen: any[] = [];
            const Ext = createExtensionClass({
                postMapFormValues: async (object: any) => { seen.push(object); }
            });
            setExtensions([Ext]);

            const mapper = createMapper();
            const object = { id: 4 };
            await (mapper as any).postMapFormValues(object);

            expect(seen, 'extension receives object').to.deep.equal([object]);
        });

    });

    describe('initFormValues', () => {

        it('Should initialize enabled form values recursively', async () => {
            const mapper = createMapper();
            const child = createFormValueMock();
            const enabled = createFormValueMock({ formValues: [child] });
            const disabled = createFormValueMock({ enabled: false });
            (mapper as any).formValues = [enabled, disabled];

            await (mapper as any).initFormValues();

            expect(enabled.calls.initFormValue, 'enabled value is initialized').to.equal(1);
            expect(disabled.calls.initFormValue, 'disabled value is skipped').to.equal(0);
            expect(child.calls.initFormValue, 'child value is initialized').to.equal(1);
        });

        it('Should post initialize enabled form values when postInit is true', async () => {
            const mapper = createMapper();
            const fv = createFormValueMock();
            (mapper as any).formValues = [fv];

            await (mapper as any).initFormValues(undefined, true);

            expect(fv.calls.postInitFormValue, 'post init is called').to.equal(1);
            expect(fv.calls.initFormValue, 'normal init is not called').to.equal(0);
        });

    });

    describe('setInitialFormValueState', () => {

        it('Should set initial state recursively', () => {
            const mapper = createMapper();
            const child = createFormValueMock();
            const parent = createFormValueMock({ formValues: [child] });
            (mapper as any).formValues = [parent];

            (mapper as any).setInitialFormValueState();

            expect(parent.calls.setInitialState, 'parent initial state is set').to.equal(1);
            expect(child.calls.setInitialState, 'child initial state is set').to.equal(1);
        });

    });

    describe('mapFormConfiguration', () => {

        it('Should check all configured fields and map each group', async () => {
            const mapper = createMapper();
            const mapped: any[] = [];
            (mapper as any).mapFormFieldsToValues = async (object: any, fields: any[]) => {
                mapped.push({ object, fields });
            };

            const field1 = { property: 'A' };
            const field2 = { property: 'B' };
            const object = { id: 1 };
            mapper.object = object as any;
            mapper.form = {
                pages: [
                    { groups: [{ formFields: [field1] }, { formFields: [field2] }] }
                ]
            } as any;

            await (mapper as any).mapFormConfiguration();

            expect(hasDependencyCycleCalls[0], 'all fields are checked for cycles').to.deep.equal([field1, field2]);
            expect(mapped.length, 'each group is mapped').to.equal(2);
            expect(mapped[0].object, 'object is passed to mapping').to.equal(object);
            expect(mapper.hasCircularReference, 'no cycle flag is false').to.false;
        });

        it('Should set circular reference flag and log error when cycle exists', async () => {
            const mapper = createMapper();
            (mapper as any).mapFormFieldsToValues = async () => undefined;
            mapper.form = { pages: [{ groups: [{ formFields: [] }] }] } as any;
            hasDependencyCycleResult = true;

            await (mapper as any).mapFormConfiguration();

            expect(mapper.hasCircularReference, 'cycle flag is true').to.true;
            expect(consoleErrorCalls.length, 'cycle is logged as error').to.be.greaterThan(0);
        });

        it('Should handle missing form', async () => {
            const mapper = createMapper();
            let called = false;
            (mapper as any).mapFormFieldsToValues = async () => { called = true; };
            mapper.form = null;

            await (mapper as any).mapFormConfiguration();

            expect(hasDependencyCycleCalls.length, 'cycle check still runs').to.equal(1);
            expect(called, 'no fields are mapped').to.false;
        });

        it('Should handle pages with empty groups', async () => {
            const mapper = createMapper();
            let called = false;
            (mapper as any).mapFormFieldsToValues = async () => { called = true; };
            mapper.form = { pages: [{ groups: [] }] } as any;

            await (mapper as any).mapFormConfiguration();

            expect(hasDependencyCycleCalls[0], 'empty field list is checked').to.deep.equal([]);
            expect(called, 'no group fields are mapped').to.false;
        });

        it('Should pass group form fields to mapping', async () => {
            const mapper = createMapper();
            const mappedFields: any[] = [];
            (mapper as any).mapFormFieldsToValues = async (_: any, fields: any[]) => { mappedFields.push(fields); };
            const field = { property: 'X' };
            mapper.form = { pages: [{ groups: [{ formFields: [field] }] }] } as any;

            await (mapper as any).mapFormConfiguration();

            expect(mappedFields[0], 'group fields are passed').to.deep.equal([field]);
        });

    });

    describe('mapFormFieldsToValues', () => {

        it('Should map non-dynamic fields', async () => {
            const mapper = createMapper();
            const mapped: any[] = [];
            (mapper as any).mapFormField = async (field: any, object: any, parentFormValue: any) => {
                mapped.push({ field, object, parentFormValue });
                return createFormValueMock();
            };

            const field = { property: 'Title' };
            const object = { id: 1 };
            await mapper.mapFormFieldsToValues(object as any, [field as any]);

            expect(mapped.length, 'field is mapped').to.equal(1);
            expect(mapped[0].field, 'field is passed').to.equal(field);
            expect(mapped[0].object, 'object is passed').to.equal(object);
        });

        it('Should load dynamic field and rewrite top level property', async () => {
            const mapper = createMapper();
            const mapped: any[] = [];
            (mapper as any).mapFormField = async (field: any) => {
                mapped.push(field);
                return createFormValueMock();
            };

            const field = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                options: [{ option: DynamicFormFieldOption.FIELD_NAME, value: 'df1' }]
            };

            await mapper.mapFormFieldsToValues({} as any, [field as any]);

            expect(loadDynamicFieldCalls, 'dynamic field is loaded').to.deep.equal(['df1']);
            expect(field.property, 'property is rewritten with df name').to.equal(`${KIXObjectProperty.DYNAMIC_FIELDS}.df1`);
            expect(mapped.length, 'field is mapped after loading').to.equal(1);
        });

        it('Should skip dynamic field when loading returns no field', async () => {
            const mapper = createMapper();
            let mapped = false;
            (mapper as any).mapFormField = async () => { mapped = true; return undefined; };
            loadDynamicFieldResult = null;

            const field = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                options: [{ option: DynamicFormFieldOption.FIELD_NAME, value: 'missing' }],
                children: [{ property: 'Child' }]
            };

            await mapper.mapFormFieldsToValues({} as any, [field as any]);

            expect(mapped, 'field and children are skipped').to.false;
        });

        it('Should not rewrite dynamic field property when parent field exists', async () => {
            const mapper = createMapper();
            (mapper as any).mapFormField = async () => createFormValueMock();

            const field = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                options: [{ option: DynamicFormFieldOption.FIELD_NAME, value: 'df1' }]
            };

            await mapper.mapFormFieldsToValues({} as any, [field as any], { property: 'Parent' } as any);

            expect(field.property, 'property remains unchanged under parent').to.equal(KIXObjectProperty.DYNAMIC_FIELDS);
        });

        it('Should not rewrite already suffixed dynamic field property', async () => {
            const mapper = createMapper();
            (mapper as any).mapFormField = async () => createFormValueMock();

            const suffixed = `${KIXObjectProperty.DYNAMIC_FIELDS}.df1`;
            const field = {
                property: suffixed,
                options: [{ option: DynamicFormFieldOption.FIELD_NAME, value: 'df1' }]
            };

            await mapper.mapFormFieldsToValues({} as any, [field as any]);

            expect(field.property, 'suffixed property remains unchanged').to.equal(suffixed);
            expect(loadDynamicFieldCalls, 'dynamic field is still loaded').to.deep.equal(['df1']);
        });

        it('Should recurse into children with parent form value', async () => {
            const mapper = createMapper();
            const mapped: any[] = [];
            const parentFV = createFormValueMock();
            const childFV = createFormValueMock();

            (mapper as any).mapFormField = async (field: any, _object: any, parentFormValue: any) => {
                mapped.push({ field, parentFormValue });
                return field.property === 'Parent' ? parentFV : childFV;
            };

            const child = { property: 'Child' };
            const parent = { property: 'Parent', children: [child] };

            await mapper.mapFormFieldsToValues({} as any, [parent as any]);

            expect(mapped.length, 'parent and child are mapped').to.equal(2);
            expect(mapped[1].field, 'child field is passed').to.equal(child);
            expect(mapped[1].parentFormValue, 'child receives parent form value').to.equal(parentFV);
        });

        it('Should reject when dynamic field options are missing', async () => {
            const mapper = createMapper();
            (mapper as any).mapFormField = async () => createFormValueMock();

            const field = { property: KIXObjectProperty.DYNAMIC_FIELDS };
            let error: any = null;

            try {
                await mapper.mapFormFieldsToValues({} as any, [field as any]);
            } catch (e) {
                error = e;
            }

            // SUSPECTED BUG: missing options on dynamic fields throws instead of skipping the field.
            expect(error, 'missing option causes TypeError').to.be.instanceOf(TypeError);
        });

    });

    describe('mapFormField', () => {

        it('Should create and initialize form value', async () => {
            const mapper = createMapper();
            const fv = createFormValueMock();
            (mapper as any).createFormValueForField = async () => fv;

            const field = { id: 'f1', property: 'Title', description: 'desc' };
            const result = await mapper.mapFormField(field as any, {} as any);

            expect(result, 'created form value is returned').to.equal(fv);
            expect(fv.calls.initFormValueByField, 'form value is initialized by field').to.equal(1);
            expect(fv.fieldId, 'field id is assigned').to.equal('f1');
            expect(fv.formField, 'field configuration is assigned').to.equal(field);
            expect(fv.description, 'description is assigned').to.equal('desc');
        });

        it('Should call extensions for created form value', async () => {
            const seen: any[] = [];
            const Ext = createExtensionClass({
                initFormValueByField: async (field: any, formValue: any) => { seen.push({ field, formValue }); }
            });
            setExtensions([Ext]);

            const mapper = createMapper();
            const fv = createFormValueMock();
            (mapper as any).createFormValueForField = async () => fv;

            const field = { id: 'f2', property: 'Queue' };
            await mapper.mapFormField(field as any, {} as any);

            expect(seen.length, 'extension is called').to.equal(1);
            expect(seen[0].field, 'extension receives field').to.equal(field);
            expect(seen[0].formValue, 'extension receives form value').to.equal(fv);
        });

        it('Should return undefined when no form value is created', async () => {
            const mapper = createMapper();
            (mapper as any).createFormValueForField = async () => undefined;

            const result = await mapper.mapFormField({ id: 'f3', property: 'X' } as any, {} as any);

            expect(result, 'no form value is returned').to.be.undefined;
        });

    });

    describe('createFormValueForField', () => {

        it('Should return existing dynamic field form value', async () => {
            const mapper = createMapper();
            const existing = createFormValueMock();
            const dfFormValue = createFormValueMock({
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                findFormValue: (name: string) => name === 'df1' ? existing : undefined
            });
            (mapper as any).formValues = [dfFormValue];

            const field = {
                property: `${KIXObjectProperty.DYNAMIC_FIELDS}.df1`,
                options: [{ option: DynamicFormFieldOption.FIELD_NAME, value: 'df1' }]
            };

            const result = await (mapper as any).createFormValueForField(field, {}, undefined);

            expect(result, 'existing dynamic field value is reused').to.equal(existing);
        });

        it('Should create dynamic field form value when missing', async () => {
            const mapper = createMapper();
            const created = createFormValueMock();
            const dfFormValue = createFormValueMock({
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                findFormValue: () => undefined,
                createFormValue: async () => created
            });
            (mapper as any).formValues = [dfFormValue];

            const field = {
                property: `${KIXObjectProperty.DYNAMIC_FIELDS}.df1`,
                options: [{ option: DynamicFormFieldOption.FIELD_NAME, value: 'df1' }]
            };

            const result = await (mapper as any).createFormValueForField(field, {}, undefined);

            expect(result, 'missing dynamic field value is created').to.equal(created);
        });

        it('Should return undefined when dynamic field creation fails', async () => {
            const mapper = createMapper();
            const dfFormValue = createFormValueMock({
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                findFormValue: () => undefined,
                createFormValue: async () => undefined
            });
            (mapper as any).formValues = [dfFormValue];

            const field = {
                property: `${KIXObjectProperty.DYNAMIC_FIELDS}.df1`,
                options: [{ option: DynamicFormFieldOption.FIELD_NAME, value: 'df1' }]
            };

            const result = await (mapper as any).createFormValueForField(field, {}, undefined);

            expect(result, 'no form value is created').to.be.undefined;
        });

        it('Should return undefined when dynamic field name option is missing', async () => {
            const mapper = createMapper();
            const field = {
                property: `${KIXObjectProperty.DYNAMIC_FIELDS}.df1`,
                options: []
            };

            const result = await (mapper as any).createFormValueForField(field, {}, undefined);

            expect(result, 'missing name option yields no form value').to.be.undefined;
        });

        it('Should return undefined when no dynamic fields form value exists', async () => {
            const mapper = createMapper();
            (mapper as any).formValues = [];

            const field = {
                property: `${KIXObjectProperty.DYNAMIC_FIELDS}.df1`,
                options: [{ option: DynamicFormFieldOption.FIELD_NAME, value: 'df1' }]
            };

            const result = await (mapper as any).createFormValueForField(field, {}, undefined);

            expect(result, 'no root dynamic fields value yields undefined').to.be.undefined;
        });

        it('Should find existing non-dynamic form value', async () => {
            const mapper = createMapper();
            const existing = createFormValueMock({ property: 'Title' });
            (mapper as any).formValues = [existing];

            const field = { property: 'Title' };
            const result = await (mapper as any).createFormValueForField(field, {}, undefined);

            expect(result, 'existing value is found').to.equal(existing);
        });

        it('Should create non-dynamic form value and attach to parent', async () => {
            const mapper = createMapper();
            const created = createFormValueMock();
            const parent = createFormValueMock();
            (mapper as any).createFormValue = async () => created;

            const field = { property: 'Title' };
            const result = await (mapper as any).createFormValueForField(field, {}, parent);

            expect(result, 'created value is returned').to.equal(created);
            expect(created.parent, 'parent is assigned').to.equal(parent);
            expect(parent.formValues, 'created value is added to parent').to.include(created);
        });

    });

    describe('createFormValue', () => {

        it('Should use extension created value and add it top level', async () => {
            const value = createFormValueMock();
            const Ext = createExtensionClass({
                createFormValue: async () => value
            });
            setExtensions([Ext]);

            const mapper = createMapper();
            const result = await (mapper as any).createFormValue('X', { property: 'X', inputComponent: 'input' }, {}, undefined);

            expect(result, 'extension value is returned').to.equal(value);
            expect((mapper as any).formValues, 'value is added top level').to.include(value);
        });

        it('Should add extension created value to parent only', async () => {
            const value = createFormValueMock();
            const Ext = createExtensionClass({
                createFormValue: async () => value
            });
            setExtensions([Ext]);

            const mapper = createMapper();
            const parent = createFormValueMock();

            await (mapper as any).createFormValue('X', { property: 'X' }, {}, parent);

            expect(parent.formValues, 'value is added to parent').to.include(value);
            expect((mapper as any).formValues, 'value is not added top level').to.not.include(value);
        });

        it('Should stop after first extension returning a value', async () => {
            const calls: string[] = [];
            const value = createFormValueMock();

            const Ext1 = createExtensionClass({
                createFormValue: async () => { calls.push('first'); return undefined; }
            });
            const Ext2 = createExtensionClass({
                createFormValue: async () => { calls.push('second'); return value; }
            });
            const Ext3 = createExtensionClass({
                createFormValue: async () => { calls.push('third'); return undefined; }
            });
            setExtensions([Ext1, Ext2, Ext3]);

            const mapper = createMapper();
            const result = await (mapper as any).createFormValue('X', { property: 'X' }, {}, undefined);

            expect(result, 'second extension value is used').to.equal(value);
            expect(calls, 'third extension is not asked').to.deep.equal(['first', 'second']);
        });

        it('Should push undefined top level when no value is created', async () => {
            const mapper = createMapper();

            const result = await (mapper as any).createFormValue('X', { property: 'X', inputComponent: 'input' }, {}, undefined);

            // SUSPECTED BUG: when no form value can be created, undefined is still pushed to formValues.
            expect(result, 'no value is returned').to.be.undefined;
            expect((mapper as any).formValues.length, 'undefined is stored').to.equal(1);
            expect((mapper as any).formValues[0], 'stored value is undefined').to.be.undefined;
        });

        it('Should push undefined to parent when no value is created', async () => {
            const mapper = createMapper();
            const parent = createFormValueMock();

            const result = await (mapper as any).createFormValue('X', { property: 'X', inputComponent: 'input' }, {}, parent);

            // SUSPECTED BUG: undefined is pushed to parent form values when creation fails.
            expect(result, 'no value is returned').to.be.undefined;
            expect(parent.formValues.length, 'parent receives undefined').to.equal(1);
            expect(parent.formValues[0], 'parent entry is undefined').to.be.undefined;
        });

        it('Should not duplicate top level value with same instance id', async () => {
            const value = createFormValueMock({ instanceId: 'same' });
            const Ext = createExtensionClass({
                createFormValue: async () => value
            });
            setExtensions([Ext]);

            const mapper = createMapper();
            (mapper as any).formValues = [value];

            await (mapper as any).createFormValue('X', { property: 'X' }, {}, undefined);

            expect((mapper as any).formValues.length, 'existing value is not duplicated').to.equal(1);
        });

    });

    describe('addFormValue', () => {

        it('Should push form value to mapper values', () => {
            const mapper = createMapper();
            const fv = createFormValueMock();

            mapper.addFormValue(fv);

            expect((mapper as any).formValues, 'form value is added').to.include(fv);
        });

    });

    describe('findFormValue', () => {

        it('Should return value found by nested findFormValue', () => {
            const mapper = createMapper();
            const child = createFormValueMock({ property: 'Child' });
            const parent = createFormValueMock({
                property: 'Parent',
                findFormValue: (prop: string) => prop === 'Child' ? child : undefined
            });
            (mapper as any).formValues = [parent];

            const result = mapper.findFormValue('Child');

            expect(result, 'nested search returns child').to.equal(child);
        });

        it('Should return top level value by property', () => {
            const mapper = createMapper();
            const fv = createFormValueMock({ property: 'Title' });
            (mapper as any).formValues = [fv];

            const result = mapper.findFormValue('Title');

            expect(result, 'property match returns value').to.equal(fv);
        });

        it('Should return undefined when property is not found', () => {
            const mapper = createMapper();
            (mapper as any).formValues = [createFormValueMock({ property: 'A' })];

            const result = mapper.findFormValue('B');

            expect(result, 'unknown property yields undefined').to.be.undefined;
        });

        it('Should handle null form values', () => {
            const mapper = createMapper();
            (mapper as any).formValues = null;

            const result = mapper.findFormValue('A');

            expect(result, 'null list yields undefined').to.be.undefined;
        });

        it('Should prefer nested find result over later property match', () => {
            const mapper = createMapper();
            const nested = createFormValueMock({ property: 'Target' });
            const first = createFormValueMock({
                property: 'First',
                findFormValue: () => nested
            });
            const second = createFormValueMock({ property: 'Target' });
            (mapper as any).formValues = [first, second];

            const result = mapper.findFormValue('Target');

            expect(result, 'first nested result wins').to.equal(nested);
        });

    });

    describe('getFormValues', () => {

        it('Should return a copy of all form values without page or group', () => {
            const mapper = createMapper();
            const fv1 = createFormValueMock();
            const fv2 = createFormValueMock();
            (mapper as any).formValues = [fv1, fv2];

            const result = mapper.getFormValues();

            expect(result, 'all values are returned').to.deep.equal([fv1, fv2]);
            expect(result, 'result is a copy').to.not.equal((mapper as any).formValues);
        });

        it('Should return values for configured page fields', () => {
            const mapper = createMapper();
            const title = createFormValueMock({ property: 'Title' });
            const df = createFormValueMock({ property: `${KIXObjectProperty.DYNAMIC_FIELDS}.df1` });
            (mapper as any).formValues = [title, df];

            mapper.form = {
                pages: [{
                    id: 'p1',
                    groups: [{
                        id: 'g1',
                        formFields: [
                            { property: 'Title' },
                            {
                                property: KIXObjectProperty.DYNAMIC_FIELDS,
                                options: [{ option: DynamicFormFieldOption.FIELD_NAME, value: 'df1' }]
                            }
                        ]
                    }]
                }]
            } as any;

            const result = mapper.getFormValues('p1');

            expect(result, 'title and dynamic field values are returned').to.deep.equal([title, df]);
        });

        it('Should return values for configured group fields', () => {
            const mapper = createMapper();
            const title = createFormValueMock({ property: 'Title' });
            const other = createFormValueMock({ property: 'Other' });
            (mapper as any).formValues = [title, other];

            mapper.form = {
                pages: [{
                    id: 'p1',
                    groups: [
                        { id: 'g1', formFields: [{ property: 'Title' }] },
                        { id: 'g2', formFields: [{ property: 'Other' }] }
                    ]
                }]
            } as any;

            const result = mapper.getFormValues('p1', 'g2');

            expect(result, 'only group fields are returned').to.deep.equal([other]);
        });

        it('Should skip controlled values and missing form values', () => {
            const mapper = createMapper();
            const controlled = createFormValueMock({ property: 'Title', isControlledByParent: true });
            (mapper as any).formValues = [controlled];

            mapper.form = {
                pages: [{
                    id: 'p1',
                    groups: [{
                        id: 'g1',
                        formFields: [
                            { property: 'Title' },
                            { property: 'Missing' }
                        ]
                    }]
                }]
            } as any;

            const result = mapper.getFormValues('p1', 'g1');

            expect(result, 'controlled and missing values are excluded').to.deep.equal([]);
        });

        it('Should use configuration form value in configuration mode', () => {
            const configValue = createFormValueMock();
            const Ext = createExtensionClass({
                getConfigurationFormValue: () => configValue
            });
            setExtensions([Ext]);

            const mapper = createMapper({ configurationMode: true });
            const title = createFormValueMock({ property: 'Title' });
            (mapper as any).formValues = [title];

            mapper.form = {
                pages: [{
                    id: 'p1',
                    groups: [{ id: 'g1', formFields: [{ property: 'Title' }] }]
                }]
            } as any;

            const result = mapper.getFormValues('p1', 'g1');

            expect(result, 'configuration value replaces original').to.deep.equal([configValue]);
        });

        it('Should fall back to original value when no configuration value exists', () => {
            const Ext = createExtensionClass({
                getConfigurationFormValue: () => undefined
            });
            setExtensions([Ext]);

            const mapper = createMapper({ configurationMode: true });
            const title = createFormValueMock({ property: 'Title' });
            (mapper as any).formValues = [title];

            mapper.form = {
                pages: [{
                    id: 'p1',
                    groups: [{ id: 'g1', formFields: [{ property: 'Title' }] }]
                }]
            } as any;

            const result = mapper.getFormValues('p1', 'g1');

            expect(result, 'original value is used').to.deep.equal([title]);
        });

        it('Should handle dynamic field option without value', () => {
            const mapper = createMapper();
            mapper.form = {
                pages: [{
                    id: 'p1',
                    groups: [{
                        id: 'g1',
                        formFields: [{ property: KIXObjectProperty.DYNAMIC_FIELDS, options: [] }]
                    }]
                }]
            } as any;

            const result = mapper.getFormValues('p1', 'g1');

            expect(result, 'missing option value yields no form value').to.deep.equal([]);
        });

    });

    describe('getFormFields', () => {

        it('Should return all fields for page when no group is given', () => {
            const mapper = createMapper();
            const f1 = { property: 'A' };
            const f2 = { property: 'B' };
            mapper.form = {
                pages: [{
                    id: 'p1',
                    groups: [
                        { id: 'g1', formFields: [f1] },
                        { id: 'g2', formFields: [f2] }
                    ]
                }]
            } as any;

            const result = (mapper as any).getFormFields('p1', undefined);

            expect(result, 'all group fields are collected').to.deep.equal([f1, f2]);
        });

        it('Should return fields for selected group', () => {
            const mapper = createMapper();
            const f1 = { property: 'A' };
            const f2 = { property: 'B' };
            mapper.form = {
                pages: [{
                    id: 'p1',
                    groups: [
                        { id: 'g1', formFields: [f1] },
                        { id: 'g2', formFields: [f2] }
                    ]
                }]
            } as any;

            const result = (mapper as any).getFormFields('p1', 'g2');

            expect(result, 'only selected group fields are returned').to.deep.equal([f2]);
        });

        it('Should return empty array when page is not found', () => {
            const mapper = createMapper();
            mapper.form = { pages: [] } as any;

            const result = (mapper as any).getFormFields('missing', undefined);

            expect(result, 'unknown page yields empty fields').to.deep.equal([]);
        });

        it('Should return empty array when group is not found', () => {
            const mapper = createMapper();
            mapper.form = {
                pages: [{ id: 'p1', groups: [] }]
            } as any;

            const result = (mapper as any).getFormFields('p1', 'missing');

            expect(result, 'unknown group yields empty fields').to.deep.equal([]);
        });

    });

    describe('getConfigurationFormValue', () => {

        it('Should return first extension result', () => {
            const config1 = createFormValueMock();
            const config2 = createFormValueMock();
            const Ext1 = createExtensionClass({ getConfigurationFormValue: () => undefined });
            const Ext2 = createExtensionClass({ getConfigurationFormValue: () => config1 });
            const Ext3 = createExtensionClass({ getConfigurationFormValue: () => config2 });
            setExtensions([Ext1, Ext2, Ext3]);

            const mapper = createMapper();
            const result = mapper.getConfigurationFormValue(createFormValueMock());

            expect(result, 'first non-undefined extension result wins').to.equal(config1);
        });

        it('Should return undefined when no extension provides value', () => {
            const mapper = createMapper();

            const result = mapper.getConfigurationFormValue(createFormValueMock());

            expect(result, 'no configuration value exists').to.be.undefined;
        });

    });

    describe('getNotConfiguredFormValues', () => {

        it('Should return visible values not configured in form', () => {
            const mapper = createMapper();
            const configured = createFormValueMock({ fieldId: 'f1' });
            const unconfigured = createFormValueMock({ fieldId: 'f2' });
            (mapper as any).formValues = [configured, unconfigured];
            configuredFieldIdsResult = ['f1'];

            const form = { pages: [] };
            mapper.form = form as any;

            const result = mapper.getNotConfiguredFormValues();

            expect(getConfiguredFieldIdsCalls[0], 'configured ids are read from form').to.equal(form);
            expect(result, 'only unconfigured value is returned').to.deep.equal([unconfigured]);
        });

    });

    describe('getFormValuesToShow', () => {

        it('Should filter invisible, count container, controlled and configured values', () => {
            const mapper = createMapper();
            const visible = createFormValueMock({ fieldId: 'f2' });
            const configured = createFormValueMock({ fieldId: 'f1' });
            const countContainer = createFormValueMock({ fieldId: 'f3', COUNT_CONTAINER: true });
            const controlled = createFormValueMock({ fieldId: 'f4', isControlledByParent: true });
            const invisible = createFormValueMock({ fieldId: 'f5', showInUI: false });

            const result = (mapper as any).getFormValuesToShow(
                ['f1'],
                [visible, configured, countContainer, controlled, invisible]
            );

            expect(result, 'only visible uncontrolled unconfigured value remains').to.deep.equal([visible]);
        });

        it('Should recurse into child form values', () => {
            const mapper = createMapper();
            const child = createFormValueMock({ fieldId: 'child' });
            const parent = createFormValueMock({ fieldId: 'parent', formValues: [child] });

            const result = (mapper as any).getFormValuesToShow([], [parent]);

            expect(result, 'parent and child are collected').to.deep.equal([parent, child]);
        });

    });

    describe('setFormConfiguration', () => {

        it('Should set form configuration', () => {
            const mapper = createMapper();
            const form = { pages: [] } as any;

            mapper.setFormConfiguration(form);

            expect(mapper.form, 'form is stored').to.equal(form);
        });

    });

    describe('applyWorkflowResult', () => {

        it('Should return early in configuration mode', async () => {
            const mapper = createMapper({ configurationMode: true });
            (mapper as any).formValues = [];

            await mapper.applyWorkflowResult({ propertyInstructions: [], interactions: [] } as any);

            expect(getOptionCalls.length, 'debug option is not read').to.equal(0);
            expect(applyInstructionCalls.length, 'instructions are not applied').to.equal(0);
            expect(publishCalls.length, 'no event is published').to.equal(0);
        });

        it('Should reset values, apply instructions and publish event', async () => {
            const mapper = createMapper();
            const instructed = createFormValueMock({ property: 'Title' });
            const other = createFormValueMock({ property: 'Queue' });
            (mapper as any).formValues = [instructed, other];

            const instruction = { property: 'Title', instructionOrder: [] };
            await mapper.applyWorkflowResult({ propertyInstructions: [instruction], interactions: [] } as any);

            expect(applyInstructionCalls.length, 'instruction is applied').to.equal(1);
            expect(applyInstructionCalls[0].instruction, 'instruction is passed').to.equal(instruction);
            expect(instructed.calls.reset, 'instructed value is reset once').to.equal(1);
            expect(other.calls.reset, 'other value is reset').to.equal(1);
            expect(publishCalls[0][0], 'other information changed event is published').to.equal(ObjectFormEvent.OTHER_INFORMATION_CHANGED);
            expect(publishCalls[0][1], 'event data is ObjectFormEventData').to.be.instanceOf(ObjectFormEventData);
        });

        it('Should handle interactions when present', async () => {
            const mapper = createMapper();
            (mapper as any).formValues = [];

            const interaction = { id: 'i1' };
            await mapper.applyWorkflowResult({ propertyInstructions: [], interactions: [interaction] } as any);

            expect(handleCalls, 'interaction handler is called').to.deep.equal([interaction]);
        });

        it('Should not call interaction handler without interactions', async () => {
            const mapper = createMapper();
            (mapper as any).formValues = [];

            await mapper.applyWorkflowResult({ propertyInstructions: [] } as any);

            expect(handleCalls.length, 'no interactions are handled').to.equal(0);
        });

        it('Should output debug information when workflow debug option is enabled', async () => {
            getOptionResult = true;
            const mapper = createMapper();
            (mapper as any).formValues = [];

            await mapper.applyWorkflowResult({ propertyInstructions: [], interactions: [] } as any);

            expect(getOptionCalls, 'debug option is read').to.deep.equal(['workflow-debug']);
            expect(consoleDebugCalls.length, 'debug output is written').to.be.greaterThan(0);
        });

        it('Should catch instruction application errors', async () => {
            applyInstructionError = new Error('apply failed');
            const mapper = createMapper();
            const fv = createFormValueMock({ property: 'Title' });
            (mapper as any).formValues = [fv];

            await mapper.applyWorkflowResult({
                propertyInstructions: [{ property: 'Title', instructionOrder: [] }],
                interactions: []
            } as any);

            expect(consoleErrorCalls.length, 'error is logged').to.be.greaterThan(0);
            expect(publishCalls.length, 'event is still published').to.equal(1);
        });

    });

    describe('resetFormValues', () => {

        it('Should reset instructed values and exclude them from second reset', async () => {
            const mapper = createMapper();
            const instructed = createFormValueMock({ property: 'Title' });
            const other = createFormValueMock({ property: 'Queue' });
            (mapper as any).formValues = [instructed, other];

            await (mapper as any).resetFormValues([instructed, other], [{ property: 'Title', instructionOrder: [] }]);

            expect(instructed.calls.reset, 'instructed value is reset once').to.equal(1);
            expect(other.calls.reset, 'other value is reset').to.equal(1);
            expect(other.resetArgs[0][2], 'other reset receives ignore list').to.deep.equal([instructed.instanceId]);
        });

        it('Should reset all values when instruction property is unknown', async () => {
            const mapper = createMapper();
            const fv1 = createFormValueMock();
            const fv2 = createFormValueMock();
            (mapper as any).formValues = [fv1, fv2];

            await (mapper as any).resetFormValues([fv1, fv2], [{ property: 'Unknown', instructionOrder: [] }]);

            expect(fv1.calls.reset, 'first value is reset').to.equal(1);
            expect(fv2.calls.reset, 'second value is reset').to.equal(1);
            expect(fv1.resetArgs[0][2], 'ignore list is empty').to.deep.equal([]);
        });

        it('Should pass ignore properties to instructed reset', async () => {
            const mapper = createMapper();
            const fv = createFormValueMock({ property: 'Title', enabled: true });
            (mapper as any).formValues = [fv];

            const instruction = { property: 'Title', instructionOrder: [InstructionProperty.ENABLE] };
            await (mapper as any).resetFormValues([fv], [instruction]);

            expect(fv.resetArgs[0][1], 'enabled property is ignored').to.deep.equal([FormValueProperty.ENABLED]);
        });

    });

    describe('prepareIgnoreFormValueProperties', () => {

        it('Should remove ENABLE order and ignore enabled when value is enabled', () => {
            const mapper = createMapper();
            const fv = createFormValueMock({ enabled: true });
            const instruction = { instructionOrder: [InstructionProperty.ENABLE] };

            const result = (mapper as any).prepareIgnoreFormValueProperties(instruction, fv);

            expect(result, 'enabled is ignored').to.deep.equal([FormValueProperty.ENABLED]);
            expect(instruction.instructionOrder, 'ENABLE order is removed').to.deep.equal([]);
        });

        it('Should keep ENABLE order when value is disabled', () => {
            const mapper = createMapper();
            const fv = createFormValueMock({ enabled: false });
            const instruction = { instructionOrder: [InstructionProperty.ENABLE] };

            const result = (mapper as any).prepareIgnoreFormValueProperties(instruction, fv);

            expect(result, 'enabled is not ignored').to.deep.equal([]);
            expect(instruction.instructionOrder, 'ENABLE order remains').to.deep.equal([InstructionProperty.ENABLE]);
        });

        it('Should ignore possible values and count max when ordered', () => {
            const mapper = createMapper();
            const fv = createFormValueMock({ possibleValues: ['a'] });
            const instruction = {
                instructionOrder: [InstructionProperty.POSSIBLE_VALUES, InstructionProperty.COUNT_MAX]
            };

            const result = (mapper as any).prepareIgnoreFormValueProperties(instruction, fv);

            expect(result, 'both properties are ignored').to.deep.equal([
                FormValueProperty.POSSIBLE_VALUES,
                FormValueProperty.COUNT_MAX
            ]);
        });

        it('Should return empty array for unrelated instruction order', () => {
            const mapper = createMapper();
            const fv = createFormValueMock();
            const instruction = { instructionOrder: [] };

            const result = (mapper as any).prepareIgnoreFormValueProperties(instruction, fv);

            expect(result, 'no properties are ignored').to.deep.equal([]);
        });

    });

    describe('getDynamicFieldFormValue', () => {

        it('Should return dynamic fields form value', async () => {
            const mapper = createMapper();
            const df = createFormValueMock({ property: KIXObjectProperty.DYNAMIC_FIELDS });
            (mapper as any).formValues = [df];

            const result = await mapper.getDynamicFieldFormValue('any');

            expect(result, 'dynamic fields value is found').to.equal(df);
        });

    });

    describe('getValidationResults', () => {

        it('Should collect validation results recursively', () => {
            const mapper = createMapper();
            const childResult = { valid: false };
            const parentResult = { valid: true };
            const child = createFormValueMock({ validationResults: [childResult] });
            const parent = createFormValueMock({ validationResults: [parentResult], formValues: [child] });
            (mapper as any).formValues = [parent];

            const result = mapper.getValidationResults();

            expect(result, 'parent and child results are collected').to.deep.equal([parentResult, childResult]);
        });

    });

    describe('getInvalidFormValues', () => {

        it('Should collect invalid form values recursively', () => {
            const mapper = createMapper();
            const invalidChild = createFormValueMock({ valid: false });
            const validChild = createFormValueMock({ valid: true });
            const invalidParent = createFormValueMock({ valid: false, formValues: [invalidChild, validChild] });
            (mapper as any).formValues = [invalidParent, validChild];

            const result = mapper.getInvalidFormValues();

            expect(result, 'invalid parent and child are returned').to.deep.equal([invalidParent, invalidChild]);
        });

    });

    describe('validateFormValue', () => {

        it('Should delegate to object form validator', () => {
            const calls: any[] = [];
            const mapper = createMapper({
                objectFormValidator: {
                    validate: (fv: any, force?: boolean) => { calls.push({ fv, force }); }
                }
            });
            const fv = createFormValueMock();

            mapper.validateFormValue(fv, true);

            expect(calls[0].fv, 'form value is passed').to.equal(fv);
            expect(calls[0].force, 'force flag is passed').to.true;
        });

        it('Should not fail without validator', () => {
            const mapper = createMapper({});
            const fv = createFormValueMock();

            expect(() => mapper.validateFormValue(fv), 'missing validator is tolerated').to.not.throw();
        });

    });

    describe('canSetDefaultValueForConfig', () => {

        it('Should return first boolean extension result', () => {
            const Ext1 = createExtensionClass({ canSetDefaultValueForConfig: () => undefined });
            const Ext2 = createExtensionClass({ canSetDefaultValueForConfig: () => false });
            setExtensions([Ext1, Ext2]);

            const mapper = createMapper();

            expect(mapper.canSetDefaultValueForConfig(createFormValueMock()), 'false from extension is returned').to.false;
        });

        it('Should return true when extensions return no boolean', () => {
            const Ext = createExtensionClass({ canSetDefaultValueForConfig: () => 'not-boolean' });
            setExtensions([Ext]);

            const mapper = createMapper();

            expect(mapper.canSetDefaultValueForConfig(createFormValueMock()), 'non-boolean result is ignored').to.true;
        });

        it('Should return true without extensions', () => {
            const mapper = createMapper();

            expect(mapper.canSetDefaultValueForConfig(createFormValueMock()), 'default is true').to.true;
        });

    });

    describe('getAdditionalSwitchOption', () => {

        it('Should concatenate extension options', async () => {
            const option1 = { option: 'a', value: '1' };
            const option2 = { option: 'b', value: '2' };
            const Ext1 = createExtensionClass({ getAdditionalSwitchOption: async () => [option1] });
            const Ext2 = createExtensionClass({ getAdditionalSwitchOption: async () => undefined });
            const Ext3 = createExtensionClass({ getAdditionalSwitchOption: async () => [option2] });
            setExtensions([Ext1, Ext2, Ext3]);

            const mapper = createMapper();
            const result = await mapper.getAdditionalSwitchOption('Prop');

            expect(result, 'all extension options are collected').to.deep.equal([option1, option2]);
        });

    });

    describe('replaceFormValue', () => {

        it('Should replace top level value and destroy old value', () => {
            const mapper = createMapper();
            const old = createFormValueMock({ property: 'Title' });
            const replacement = createFormValueMock({ property: 'Title' });
            (mapper as any).formValues = [old];

            const result = mapper.replaceFormValue('Title', replacement);

            expect(result, 'replacement is reported').to.true;
            expect((mapper as any).formValues[0], 'replacement is stored').to.equal(replacement);
            expect(old.calls.destroy, 'old value is destroyed').to.equal(1);
        });

        it('Should delegate replacement to nested form values', () => {
            const mapper = createMapper();
            const replacement = createFormValueMock();
            const parent = createFormValueMock({
                property: 'Parent',
                formValues: []
            });

            parent.replaceFormValue = () => {
                parent.calls.replaceFormValue++;
                return true;
            };

            (mapper as any).formValues = [parent];

            const result = mapper.replaceFormValue('Child', replacement);

            expect(result, 'nested replacement is reported').to.true;
            expect(parent.calls.replaceFormValue, 'nested replace is called').to.equal(1);
        });

        it('Should return false when no value matches', () => {
            const mapper = createMapper();
            const fv = createFormValueMock({ property: 'Other', formValues: undefined });
            (mapper as any).formValues = [fv];

            const result = mapper.replaceFormValue('Title', createFormValueMock());

            expect(result, 'no match returns false').to.false;
            expect(fv.calls.destroy, 'no value is destroyed').to.equal(0);
        });

    });

    describe('getFieldOrderByLayout', () => {

        it('Should return a copy of field order', () => {
            const mapper = createMapper();
            const order = [{ pageId: 'p1' }];
            (mapper as any).formFieldOrder = order;

            const result = mapper.getFieldOrderByLayout();

            expect(result, 'order content is returned').to.deep.equal(order);
            expect(result, 'order array is copied').to.not.equal((mapper as any).formFieldOrder);
        });

    });

    describe('rememberFieldOrderByLayout', () => {

        it('Should do nothing without form layout', () => {
            const mapper = createMapper();
            mapper.form = { pages: [] } as any;

            mapper.rememberFieldOrderByLayout();

            expect(mapper.getFieldOrderByLayout(), 'no order is collected').to.deep.equal([]);
        });

        it('Should collect fields from page and group layout', () => {
            const mapper = createMapper();
            const field1 = { id: 'f1', property: 'P1' };
            const field2 = { id: 'f2', property: 'P2' };
            const group = { id: 'g1', formFields: [field1, field2] };
            const page = { id: 'page1', groups: [group] };

            mapper.form = {
                pages: [page],
                formLayout: {
                    rowLayout: [{ pageId: 'page1', rows: [[{ formObjectIds: ['g1'] }]] }],
                    groupLayout: [{ groupId: 'g1', rowLayout: [[{ formObjectIds: ['f1'] }]] }]
                }
            } as any;

            mapper.rememberFieldOrderByLayout();
            const order = mapper.getFieldOrderByLayout();

            expect(order.length, 'both fields are collected').to.equal(2);
            expect((order[0] as any).fieldId, 'layout field comes first').to.equal('f1');
            expect((order[1] as any).fieldId, 'remaining field comes second').to.equal('f2');
            expect((order[0] as any).pageId, 'page id is stored').to.equal('page1');
            expect((order[0] as any).groupId, 'group id is stored').to.equal('g1');
        });

        it('Should collect remaining groups and pages', () => {
            const mapper = createMapper();
            const field1 = { id: 'f1', property: 'P1' };
            const field2 = { id: 'f2', property: 'P2' };
            const group1 = { id: 'g1', formFields: [field1] };
            const group2 = { id: 'g2', formFields: [field2] };
            const page1 = { id: 'page1', groups: [group1] };
            const page2 = { id: 'page2', groups: [group2] };

            mapper.form = {
                pages: [page1, page2],
                formLayout: {
                    rowLayout: [{ pageId: 'page1', rows: [[{ formObjectIds: ['g1'] }]] }],
                    groupLayout: []
                }
            } as any;

            mapper.rememberFieldOrderByLayout();
            const order = mapper.getFieldOrderByLayout();

            expect(order.map((o: any) => o.fieldId), 'fields from both pages are collected').to.deep.equal(['f1', 'f2']);
        });

        it('Should not duplicate groups already collected', () => {
            const mapper = createMapper();
            const field1 = { id: 'f1', property: 'P1' };
            const group = { id: 'g1', formFields: [field1] };
            const page = { id: 'page1', groups: [group] };

            mapper.form = {
                pages: [page],
                formLayout: {
                    rowLayout: [{ pageId: 'page1', rows: [[{ formObjectIds: ['g1'] }]] }],
                    groupLayout: [{ groupId: 'g1', rowLayout: [[{ formObjectIds: ['f1'] }]] }]
                }
            } as any;

            mapper.rememberFieldOrderByLayout();

            expect(mapper.getFieldOrderByLayout().length, 'group fields are not duplicated').to.equal(1);
        });

        it('Should ignore unknown pages in row layout', () => {
            const mapper = createMapper();
            const field1 = { id: 'f1', property: 'P1' };
            const group = { id: 'g1', formFields: [field1] };
            const page = { id: 'page1', groups: [group] };

            mapper.form = {
                pages: [page],
                formLayout: {
                    rowLayout: [{ pageId: 'missing', rows: [[{ formObjectIds: ['g1'] }]] }],
                    groupLayout: []
                }
            } as any;

            mapper.rememberFieldOrderByLayout();

            expect(mapper.getFieldOrderByLayout().map((o: any) => o.fieldId), 'remaining page is still collected').to.deep.equal(['f1']);
        });

    });

    describe('collectFieldOrderByGroup', () => {

        it('Should collect group layout fields before remaining fields', () => {
            const mapper = createMapper();
            const field1 = { id: 'f1', property: 'P1' };
            const field2 = { id: 'f2', property: 'P2' };
            const group = { id: 'g1', formFields: [field1, field2] };
            const page = { id: 'page1', groups: [group] };

            mapper.form = {
                formLayout: {
                    groupLayout: [{ groupId: 'g1', rowLayout: [[{ formObjectIds: ['f2'] }]] }]
                }
            } as any;

            (mapper as any).collectFieldOrderByGroup(page, group);
            const order = mapper.getFieldOrderByLayout();

            expect(order.map((o: any) => o.fieldId), 'group layout order is preserved').to.deep.equal(['f2', 'f1']);
        });

        it('Should collect all fields when no group layout exists', () => {
            const mapper = createMapper();
            const field1 = { id: 'f1', property: 'P1' };
            const field2 = { id: 'f2', property: 'P2' };
            const group = { id: 'g1', formFields: [field1, field2] };
            const page = { id: 'page1', groups: [group] };

            mapper.form = {
                formLayout: {
                    groupLayout: []
                }
            } as any;

            (mapper as any).collectFieldOrderByGroup(page, group);

            expect(mapper.getFieldOrderByLayout().map((o: any) => o.fieldId), 'all fields are collected').to.deep.equal(['f1', 'f2']);
        });

    });

});
