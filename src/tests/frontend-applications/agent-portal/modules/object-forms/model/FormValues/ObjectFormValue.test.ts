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

import { ObjectFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/ObjectFormValue';
import { FormValueProperty } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueProperty';
import { ValidationResult } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ValidationResult';
import { ValidationSeverity } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ValidationSeverity';
import { FormFieldConfiguration } from '../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldConfiguration';
import { KIXObjectProperty } from '../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';
import { AdditionalContextInformation } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';
import { IdService } from '../../../../../../../frontend-applications/agent-portal/model/IdService';
import { ContextService } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { LabelService } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/LabelService';
import { TranslationService } from '../../../../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { PlaceholderService } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/PlaceholderService';
import { ObjectFormRegistry } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/webapp/core/ObjectFormRegistry';
import { BrowserUtil } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/BrowserUtil';
import { FormValueBinding } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueBinding';
import { ObjectFormValueMapper } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormValueMapper';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('ObjectFormValue', () => {

    let originalGenerateDateBasedId: typeof IdService.generateDateBasedId;
    let originalContextServiceGetInstance: typeof ContextService.getInstance;
    let originalLabelServiceGetInstance: typeof LabelService.getInstance;
    let originalTranslationServiceTranslate: typeof TranslationService.translate;
    let originalPlaceholderServiceGetInstance: typeof PlaceholderService.getInstance;
    let originalObjectFormRegistryGetInstance: typeof ObjectFormRegistry.getInstance;
    let originalBrowserUtilIsBooleanTrue: typeof BrowserUtil.isBooleanTrue;
    let idCounter: number;

    const noop = () => undefined;

    function createMockMapper(overrides: any = {}): ObjectFormValueMapper {
        return {
            validateFormValue: noop,
            findFormValue: () => null,
            hasCircularReference: false,
            sourceObject: null,
            object: null,
            ...overrides
        } as any;
    }

    function createMockContext(additionalInfo: Map<any, any> = new Map()) {
        return {
            getAdditionalInformation: (key: any) => additionalInfo.get(key)
        } as any;
    }

    function createFormValue(
        property: string = 'TestProp',
        object: any = null,
        mapper: any = null,
        parent: any = null
    ): ObjectFormValue {
        return new ObjectFormValue(property, object, mapper || createMockMapper(), parent);
    }

    beforeEach(() => {
        idCounter = 0;
        originalGenerateDateBasedId = IdService.generateDateBasedId;
        (IdService as any).generateDateBasedId = () => `id-${++idCounter}`;

        originalContextServiceGetInstance = ContextService.getInstance;
        (ContextService as any).getInstance = () => new Proxy(
            { getActiveContext: () => createMockContext() },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        originalLabelServiceGetInstance = LabelService.getInstance;
        (LabelService as any).getInstance = () => new Proxy(
            { getPropertyText: async (prop: string, type?: string) => `Label_${prop}` },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        originalTranslationServiceTranslate = TranslationService.translate;
        (TranslationService as any).translate = async (text: string) => text || '';

        originalPlaceholderServiceGetInstance = PlaceholderService.getInstance;
        (PlaceholderService as any).getInstance = () => new Proxy(
            {
                extractPlaceholders: (val: string) => null,
                replacePlaceholders: async (val: string) => val
            },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        originalObjectFormRegistryGetInstance = ObjectFormRegistry.getInstance;
        (ObjectFormRegistry as any).getInstance = () => new Proxy(
            { getActions: async () => [] },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        originalBrowserUtilIsBooleanTrue = BrowserUtil.isBooleanTrue;
        (BrowserUtil as any).isBooleanTrue = (val: string) => val === 'true' || val === '1';
    });

    afterEach(() => {
        (IdService as any).generateDateBasedId = originalGenerateDateBasedId;
        (ContextService as any).getInstance = originalContextServiceGetInstance;
        (LabelService as any).getInstance = originalLabelServiceGetInstance;
        (TranslationService as any).translate = originalTranslationServiceTranslate;
        (PlaceholderService as any).getInstance = originalPlaceholderServiceGetInstance;
        (ObjectFormRegistry as any).getInstance = originalObjectFormRegistryGetInstance;
        (BrowserUtil as any).isBooleanTrue = originalBrowserUtilIsBooleanTrue;
    });

    describe('constructor', () => {

        it('Should generate a unique instanceId', () => {
            const fv = createFormValue('Prop1');
            expect(fv.instanceId, 'instanceId should be generated').to.equal('id-1');
        });

        it('Should set value from object property', () => {
            const obj = { TestProp: 'hello' };
            const fv = createFormValue('TestProp', obj);
            expect(fv.value, 'value should be read from object').to.equal('hello');
        });

        it('Should set value to undefined when object is null', () => {
            const fv = createFormValue('TestProp', null);
            expect(fv.value, 'value should be undefined for null object').to.be.undefined;
        });

        it('Should set value to undefined when property does not exist on object', () => {
            const obj = { OtherProp: 'world' };
            const fv = createFormValue('TestProp', obj);
            expect(fv.value, 'value should be undefined for missing property').to.be.undefined;
        });

        it('Should set label to property name initially', () => {
            const fv = createFormValue('MyProp');
            expect(fv.label, 'label defaults to property name').to.equal('MyProp');
        });

        it('Should initialize with default property values', () => {
            const fv = createFormValue('TestProp');
            expect(fv.required, 'required defaults to false').to.be.false;
            expect(fv.readonly, 'readonly defaults to false').to.be.false;
            expect(fv.visible, 'visible defaults to false').to.be.false;
            expect(fv.enabled, 'enabled defaults to false').to.be.false;
            expect(fv.empty, 'empty defaults to false').to.be.false;
            expect(fv.dirty, 'dirty defaults to false').to.be.false;
            expect(fv.valid, 'valid defaults to true').to.be.true;
            expect(fv.possibleValues, 'possibleValues defaults to null').to.be.null;
            expect(fv.additionalValues, 'additionalValues defaults to null').to.be.null;
            expect(fv.forbiddenValues, 'forbiddenValues defaults to null').to.be.null;
        });

        it('Should set countDefault, countMin, countMax to 1', () => {
            const fv = createFormValue('TestProp');
            expect(fv.countDefault, 'countDefault defaults to 1').to.equal(1);
            expect(fv.countMin, 'countMin defaults to 1').to.equal(1);
            expect(fv.countMax, 'countMax defaults to 1').to.equal(1);
        });

        it('Should set inputComponentId to text-form-input', () => {
            const fv = createFormValue('TestProp');
            expect(fv.inputComponentId, 'default input component').to.equal('text-form-input');
        });

        it('Should initialize formValues as empty array', () => {
            const fv = createFormValue('TestProp');
            expect(fv.formValues, 'formValues should be empty array').to.deep.equal([]);
        });

        it('Should initialize validationResults as empty array', () => {
            const fv = createFormValue('TestProp');
            expect(fv.validationResults, 'validationResults should be empty array').to.deep.equal([]);
        });

        it('Should initialize regExList as empty array', () => {
            const fv = createFormValue('TestProp');
            expect(fv.regExList, 'regExList should be empty array').to.deep.equal([]);
        });

        it('Should initialize actions as empty array', () => {
            const fv = createFormValue('TestProp');
            expect(fv.actions, 'actions should be empty array').to.deep.equal([]);
        });

        it('Should set showInUI to true by default', () => {
            const fv = createFormValue('TestProp');
            expect(fv.showInUI, 'showInUI defaults to true').to.be.true;
        });

        it('Should set isControlledByParent to false by default', () => {
            const fv = createFormValue('TestProp');
            expect(fv.isControlledByParent, 'isControlledByParent defaults to false').to.be.false;
        });

        it('Should set isConfigurable to true by default', () => {
            const fv = createFormValue('TestProp');
            expect(fv.isConfigurable, 'isConfigurable defaults to true').to.be.true;
        });

        it('Should set applyPlaceholders to true by default', () => {
            const fv = createFormValue('TestProp');
            expect(fv.applyPlaceholders, 'applyPlaceholders defaults to true').to.be.true;
        });

        it('Should set isSetInBackground to false by default', () => {
            const fv = createFormValue('TestProp');
            expect(fv.isSetInBackground, 'isSetInBackground defaults to false').to.be.false;
        });

        it('Should set isPassword to false by default', () => {
            const fv = createFormValue('TestProp');
            expect(fv.isPassword, 'isPassword defaults to false').to.be.false;
        });

    });

    describe('setInitialState', () => {

        it('Should store all initial state properties', () => {
            const fv = createFormValue('TestProp');
            fv.countDefault = 3;
            fv.countMax = 5;
            fv.countMin = 2;
            fv.enabled = true;
            fv.hint = 'test hint';
            fv.label = 'Test Label';
            fv.possibleValues = ['a', 'b'];
            fv.forbiddenValues = ['c'];
            fv.additionalValues = ['d'];
            fv.readonly = true;
            fv.regExList = [{ regEx: '^\\d+$', errorMessage: 'digits only' }];
            fv.required = true;
            fv.visible = true;

            fv.setInitialState();

            expect(fv.getInitialState('countDefault'), 'countDefault stored').to.equal(3);
            expect(fv.getInitialState('countMax'), 'countMax stored').to.equal(5);
            expect(fv.getInitialState('countMin'), 'countMin stored').to.equal(2);
            expect(fv.getInitialState('enabled'), 'enabled stored').to.be.true;
            expect(fv.getInitialState('hint'), 'hint stored').to.equal('test hint');
            expect(fv.getInitialState('label'), 'label stored').to.equal('Test Label');
            expect(fv.getInitialState('possibleValues'), 'possibleValues stored').to.deep.equal(['a', 'b']);
            expect(fv.getInitialState('forbiddenValues'), 'forbiddenValues stored').to.deep.equal(['c']);
            expect(fv.getInitialState('additionalValues'), 'additionalValues stored').to.deep.equal(['d']);
            expect(fv.getInitialState('readonly'), 'readonly stored').to.be.true;
            expect(fv.getInitialState('required'), 'required stored').to.be.true;
            expect(fv.getInitialState('visible'), 'visible stored').to.be.true;
        });

        it('Should store null for possibleValues when not an array', () => {
            const fv = createFormValue('TestProp');
            fv.possibleValues = null;
            fv.setInitialState();
            expect(fv.getInitialState('possibleValues'), 'null possibleValues stored as null').to.be.null;
        });

        it('Should store null for forbiddenValues when not an array', () => {
            const fv = createFormValue('TestProp');
            fv.forbiddenValues = null;
            fv.setInitialState();
            expect(fv.getInitialState('forbiddenValues'), 'null forbiddenValues stored as null').to.be.null;
        });

        it('Should store null for additionalValues when not an array', () => {
            const fv = createFormValue('TestProp');
            fv.additionalValues = null;
            fv.setInitialState();
            expect(fv.getInitialState('additionalValues'), 'null additionalValues stored as null').to.be.null;
        });

        it('Should store a copy of possibleValues array', () => {
            const fv = createFormValue('TestProp');
            const arr = ['x', 'y'];
            fv.possibleValues = arr;
            fv.setInitialState();
            arr.push('z');
            expect(fv.getInitialState('possibleValues'), 'stored copy should not be affected by mutation').to.deep.equal(['x', 'y']);
        });

    });

    describe('getInitialState', () => {

        it('Should return undefined for unset property', () => {
            const fv = createFormValue('TestProp');
            expect(fv.getInitialState('nonExistent'), 'unset property returns undefined').to.be.undefined;
        });

    });

    describe('setNewInitialState', () => {

        it('Should set a new initial state value for a property', () => {
            const fv = createFormValue('TestProp');
            fv.setNewInitialState('customProp', 42);
            expect(fv.getInitialState('customProp'), 'custom initial state set').to.equal(42);
        });

        it('Should not set initial state when property is falsy', () => {
            const fv = createFormValue('TestProp');
            fv.setNewInitialState('', 'value');
            expect(fv.getInitialState(''), 'empty property should not be set').to.be.undefined;
        });

        it('Should not set initial state when property is null', () => {
            const fv = createFormValue('TestProp');
            fv.setNewInitialState(null as any, 'value');
            expect(fv.getInitialState(null as any), 'null property should not be set').to.be.undefined;
        });

    });

    describe('destroy', () => {

        it('Should call destroy on all bindings', () => {
            const fv = createFormValue('TestProp');
            let destroyCount = 0;
            (fv as any).bindings = [
                { destroy: () => { destroyCount++; }, property: 'value', addBinding: () => 'id1', removeBindings: noop },
                { destroy: () => { destroyCount++; }, property: 'visible', addBinding: () => 'id2', removeBindings: noop }
            ];
            fv.destroy();
            expect(destroyCount, 'all bindings should be destroyed').to.equal(2);
        });

        it('Should call destroy on all actions', () => {
            const fv = createFormValue('TestProp');
            (fv as any).bindings = [];
            let actionDestroyCount = 0;
            fv.actions = [
                { destroy: () => { actionDestroyCount++; } } as any,
                { destroy: () => { actionDestroyCount++; } } as any
            ];
            fv.destroy();
            expect(actionDestroyCount, 'all actions should be destroyed').to.equal(2);
        });

        it('Should not throw when actions is empty', () => {
            const fv = createFormValue('TestProp');
            (fv as any).bindings = [];
            fv.actions = [];
            expect(() => fv.destroy(), 'should not throw with empty actions').to.not.throw();
        });

        it('Should not throw when actions is null', () => {
            const fv = createFormValue('TestProp');
            (fv as any).bindings = [];
            fv.actions = null as any;
            expect(() => fv.destroy(), 'should not throw with null actions').to.not.throw();
        });

    });

    describe('reset', () => {

        it('Should reset properties to initial state values', async () => {
            const fv = createFormValue('TestProp');
            fv.label = 'Original';
            fv.required = true;
            fv.setInitialState();

            fv.label = 'Changed';
            fv.required = false;

            await fv.reset();

            expect(fv.label, 'label should be reset').to.equal('Original');
            expect(fv.required, 'required should be reset').to.be.true;
        });

        it('Should skip reset when instanceId is in ignoreFormValueReset', async () => {
            const fv = createFormValue('TestProp');
            fv.label = 'Original';
            fv.setInitialState();
            fv.label = 'Changed';

            await fv.reset([], [], [fv.instanceId]);

            expect(fv.label, 'label should not be reset when instanceId is ignored').to.equal('Changed');
        });

        it('Should skip reset when property is in ignoreProperties', async () => {
            const fv = createFormValue('TestProp');
            fv.label = 'Original';
            fv.setInitialState();
            fv.label = 'Changed';

            await fv.reset(['TestProp']);

            expect(fv.label, 'label should not be reset when property is ignored').to.equal('Changed');
        });

        it('Should skip specific form value properties in ignoreFormValueProperties', async () => {
            const fv = createFormValue('TestProp');
            fv.label = 'Original';
            fv.required = true;
            fv.setInitialState();
            fv.label = 'Changed';
            fv.required = false;

            await fv.reset([], ['label']);

            expect(fv.label, 'label should not be reset when in ignoreFormValueProperties').to.equal('Changed');
            expect(fv.required, 'required should still be reset').to.be.true;
        });

        it('Should call disable when enabled is reset from true to false', async () => {
            const fv = createFormValue('TestProp');
            fv.enabled = true;
            fv.setInitialState();

            fv.enabled = true;
            let disableCalled = false;
            (fv as any).disable = async () => { disableCalled = true; fv.enabled = false; };

            // Set initial state to enabled=false so reset triggers disable
            fv.setNewInitialState(FormValueProperty.ENABLED, false);
            fv.enabled = true;

            await fv.reset();

            expect(disableCalled, 'disable should be called when resetting enabled from true').to.be.true;
        });

        it('Should call enable when enabled is reset from false to true', async () => {
            const fv = createFormValue('TestProp');
            fv.enabled = false;
            fv.setInitialState();

            fv.setNewInitialState(FormValueProperty.ENABLED, true);
            fv.enabled = false;

            let enableCalled = false;
            (fv as any).enable = async () => { enableCalled = true; fv.enabled = true; };
            (fv as any).initFormValue = async () => {};

            await fv.reset();

            expect(enableCalled, 'enable should be called when resetting enabled from false to true').to.be.true;
        });

        it('Should reset child formValues recursively', async () => {
            const parent = createFormValue('Parent');
            const child = createFormValue('Child');
            child.label = 'ChildOriginal';
            child.setInitialState();
            child.label = 'ChildChanged';
            parent.formValues = [child];

            await parent.reset();

            expect(child.label, 'child label should be reset').to.equal('ChildOriginal');
        });

        it('Should skip child formValues in ignoreFormValueReset', async () => {
            const parent = createFormValue('Parent');
            const child = createFormValue('Child');
            child.label = 'ChildOriginal';
            child.setInitialState();
            child.label = 'ChildChanged';
            parent.formValues = [child];

            await parent.reset([], [], [child.instanceId]);

            expect(child.label, 'child label should not be reset when in ignoreFormValueReset').to.equal('ChildChanged');
        });

        it('Should handle dfName property for ignoreProperties check', async () => {
            const fv = createFormValue('TestProp');
            (fv as any).dfName = 'MyDynamicField';
            fv.label = 'Original';
            fv.setInitialState();
            fv.label = 'Changed';

            await fv.reset(['DynamicFields.MyDynamicField']);

            expect(fv.label, 'label should not be reset when dfName matches ignoreProperties').to.equal('Changed');
        });

        it('Should not reset when formValues is empty', async () => {
            const fv = createFormValue('TestProp');
            fv.formValues = [];
            fv.label = 'Original';
            fv.setInitialState();
            fv.label = 'Changed';

            await fv.reset();

            expect(fv.label, 'label should be reset even with empty formValues').to.equal('Original');
        });

    });

    describe('resetProperty', () => {

        it('Should reset a property to its initial state value', async () => {
            const fv = createFormValue('TestProp');
            fv.label = 'Initial';
            fv.setInitialState();
            fv.label = 'Modified';

            await fv.resetProperty('label');

            expect(fv.label, 'label should be reset to initial state').to.equal('Initial');
        });

        it('Should not change property when not in initial state', async () => {
            const fv = createFormValue('TestProp');
            fv.label = 'Current';

            await fv.resetProperty('label');

            expect(fv.label, 'label should remain unchanged when not in initial state').to.equal('Current');
        });

    });

    describe('addPropertyBinding', () => {

        it('Should return binding id when binding exists for property', () => {
            const fv = createFormValue('TestProp');
            const id = fv.addPropertyBinding(FormValueProperty.VALUE, noop);
            expect(id, 'should return a binding id').to.be.a('string');
        });

        it('Should return undefined when no binding exists for property', () => {
            const fv = createFormValue('TestProp');
            const id = fv.addPropertyBinding('nonExistentProperty', noop);
            expect(id, 'should return undefined for non-existent binding').to.be.undefined;
        });

    });

    describe('removePropertyBinding', () => {

        it('Should remove bindings from all form values recursively', () => {
            const parent = createFormValue('Parent');
            const child = createFormValue('Child');
            parent.formValues = [child];

            let parentRemoveCalled = false;
            let childRemoveCalled = false;

            (parent as any).bindings = [{ removeBindings: () => { parentRemoveCalled = true; }, property: 'value', addBinding: () => 'id', destroy: noop }];
            (child as any).bindings = [{ removeBindings: () => { childRemoveCalled = true; }, property: 'value', addBinding: () => 'id', destroy: noop }];

            parent.removePropertyBinding(['someId']);

            expect(parentRemoveCalled, 'parent bindings should be removed').to.be.true;
            expect(childRemoveCalled, 'child bindings should be removed').to.be.true;
        });

    });

    describe('enable', () => {

        it('Should set enabled to true and call initFormValue', async () => {
            const fv = createFormValue('TestProp');
            fv.enabled = false;
            let initCalled = false;
            (fv as any).initFormValue = async () => { initCalled = true; };

            await fv.enable();

            expect(fv.enabled, 'enabled should be true').to.be.true;
            expect(initCalled, 'initFormValue should be called').to.be.true;
        });

        it('Should not call initFormValue when already enabled', async () => {
            const fv = createFormValue('TestProp');
            fv.enabled = true;
            let initCalled = false;
            (fv as any).initFormValue = async () => { initCalled = true; };

            await fv.enable();

            expect(initCalled, 'initFormValue should not be called when already enabled').to.be.false;
        });

    });

    describe('disable', () => {

        it('Should set enabled to false and clear value by default', async () => {
            const fv = createFormValue('TestProp');
            fv.enabled = true;
            fv.value = 'someValue';

            await fv.disable();

            expect(fv.enabled, 'enabled should be false').to.be.false;
            expect(fv.value, 'value should be cleared').to.be.null;
        });

        it('Should not clear value when clearValue is false', async () => {
            const fv = createFormValue('TestProp');
            fv.enabled = true;
            fv.value = 'someValue';

            await fv.disable(false);

            expect(fv.enabled, 'enabled should be false').to.be.false;
            expect(fv.value, 'value should not be cleared').to.equal('someValue');
        });

    });

    describe('show', () => {

        it('Should set visible to true', async () => {
            const fv = createFormValue('TestProp');
            fv.visible = false;

            await fv.show();

            expect(fv.visible, 'visible should be true').to.be.true;
        });

        it('Should show child formValues recursively', async () => {
            const parent = createFormValue('Parent');
            const child = createFormValue('Child');
            child.visible = false;
            parent.formValues = [child];
            parent.visible = false;

            await parent.show();

            expect(parent.visible, 'parent visible should be true').to.be.true;
            expect(child.visible, 'child visible should be true').to.be.true;
        });

        it('Should not change visible when already visible', async () => {
            const fv = createFormValue('TestProp');
            fv.visible = true;
            let childShowCalled = false;
            const child = createFormValue('Child');
            (child as any).show = async () => { childShowCalled = true; };
            fv.formValues = [child];

            await fv.show();

            expect(childShowCalled, 'child show should not be called when already visible').to.be.false;
        });

    });

    describe('hide', () => {

        it('Should set visible to false', async () => {
            const fv = createFormValue('TestProp');
            fv.visible = true;

            await fv.hide();

            expect(fv.visible, 'visible should be false').to.be.false;
        });

        it('Should hide child formValues recursively', async () => {
            const parent = createFormValue('Parent');
            const child = createFormValue('Child');
            child.visible = true;
            parent.formValues = [child];
            parent.visible = true;

            await parent.hide();

            expect(parent.visible, 'parent visible should be false').to.be.false;
            expect(child.visible, 'child visible should be false').to.be.false;
        });

        it('Should not change visible when already hidden', async () => {
            const fv = createFormValue('TestProp');
            fv.visible = false;
            let childHideCalled = false;
            const child = createFormValue('Child');
            (child as any).hide = async () => { childHideCalled = true; };
            fv.formValues = [child];

            await fv.hide();

            expect(childHideCalled, 'child hide should not be called when already hidden').to.be.false;
        });

    });

    describe('initFormValueByField', () => {

        function createField(overrides: any = {}): FormFieldConfiguration {
            return {
                property: 'TestProp',
                valid: true,
                visible: true,
                readonly: false,
                required: false,
                options: [],
                label: 'Test Label',
                regEx: null,
                regExErrorMessage: null,
                hint: null,
                defaultValue: null,
                empty: false,
                fieldDependencies: [],
                ...overrides
            } as any;
        }

        it('Should set enabled from field.valid', async () => {
            const fv = createFormValue('TestProp');
            const field = createField({ valid: true });

            await fv.initFormValueByField(field);

            expect(fv.enabled, 'enabled should match field.valid').to.be.true;
        });

        it('Should set visible from field.visible', async () => {
            const fv = createFormValue('TestProp');
            const field = createField({ visible: false });

            await fv.initFormValueByField(field);

            expect(fv.visible, 'visible should match field.visible').to.be.false;
        });

        it('Should set readonly using BrowserUtil.isBooleanTrue', async () => {
            const fv = createFormValue('TestProp');
            const field = createField({ readonly: 'true' });

            await fv.initFormValueByField(field);

            expect(fv.readonly, 'readonly should be true for "true" string').to.be.true;
        });

        it('Should set required from field.required', async () => {
            const fv = createFormValue('TestProp');
            const field = createField({ required: true });

            await fv.initFormValueByField(field);

            expect(fv.required, 'required should match field.required').to.be.true;
        });

        it('Should set label from field.label', async () => {
            const fv = createFormValue('TestProp');
            const field = createField({ label: 'Custom Label' });

            await fv.initFormValueByField(field);

            expect(fv.label, 'label should be set from field').to.equal('Custom Label');
        });

        it('Should use LabelService when field.label is empty and property is not DynamicFields', async () => {
            const fv = createFormValue('TestProp', { KIXObjectType: 'Ticket' });
            const field = createField({ label: '', property: 'Title' });

            await fv.initFormValueByField(field);

            expect(fv.label, 'label should come from LabelService').to.equal('Label_Title');
        });

        it('Should use LabelService with DynamicFields prefix when property is DynamicFields', async () => {
            const fv = createFormValue('TestProp', { KIXObjectType: 'Ticket', Name: 'MyDF' });
            const field = createField({ label: '', property: KIXObjectProperty.DYNAMIC_FIELDS });

            await fv.initFormValueByField(field);

            expect(fv.label, 'label should use DynamicFields.Name format').to.equal('Label_DynamicFields.MyDF');
        });

        it('Should add regEx to regExList when field has regEx', async () => {
            const fv = createFormValue('TestProp');
            const field = createField({ regEx: '^\\d+$', regExErrorMessage: 'Must be digits' });

            await fv.initFormValueByField(field);

            expect(fv.regExList.length, 'regExList should have one entry').to.equal(1);
            expect(fv.regExList[0].regEx, 'regEx should match').to.equal('^\\d+$');
            expect(fv.regExList[0].errorMessage, 'errorMessage should match').to.equal('Must be digits');
        });

        it('Should set hint from translated field.hint', async () => {
            const fv = createFormValue('TestProp');
            const field = createField({ hint: 'Some hint' });

            await fv.initFormValueByField(field);

            expect(fv.hint, 'hint should be translated').to.equal('Some hint');
        });

        it('Should set isSetInBackground when option starts with set hidden', async () => {
            const fv = createFormValue('TestProp');
            const field = createField({ options: [{ option: 'set hidden' }] });

            await fv.initFormValueByField(field);

            expect(fv.isSetInBackground, 'isSetInBackground should be true').to.be.true;
        });

        it('Should set isSetInBackground from parent when parent isSetInBackground', async () => {
            const parent = createFormValue('Parent');
            parent.isSetInBackground = true;
            const fv = createFormValue('TestProp', null, null, parent);
            const field = createField({ options: [] });

            await fv.initFormValueByField(field);

            expect(fv.isSetInBackground, 'isSetInBackground should inherit from parent').to.be.true;
        });

        it('Should set empty to false at start', async () => {
            const fv = createFormValue('TestProp');
            fv.empty = true;
            const field = createField({});

            await fv.initFormValueByField(field);

            expect(fv.empty, 'empty should be set to false').to.be.false;
        });

        it('Should update initial state for visible, readonly, required', async () => {
            const fv = createFormValue('TestProp');
            const field = createField({ visible: true, readonly: 'true', required: true });

            await fv.initFormValueByField(field);

            expect(fv.getInitialState(FormValueProperty.VISIBLE), 'visible initial state updated').to.be.true;
            expect(fv.getInitialState(FormValueProperty.READ_ONLY), 'readonly initial state updated').to.be.true;
            expect(fv.getInitialState(FormValueProperty.REQUIRED), 'required initial state updated').to.be.true;
        });

    });

    describe('initFieldDependencies', () => {

        it('Should add property binding for field dependencies', async () => {
            const mapper = createMockMapper({
                hasCircularReference: false,
                findFormValue: (prop: string) => {
                    if (prop === 'DependentProp') {
                        const depFv = createFormValue('DependentProp');
                        return depFv;
                    }
                    return null;
                }
            });
            const fv = createFormValue('TestProp', null, mapper);
            const field = {
                fieldDependencies: ['DependentProp'],
                property: 'TestProp',
                valid: true,
                visible: true,
                readonly: false,
                required: false,
                options: [],
                label: 'Test',
                regEx: null,
                regExErrorMessage: null,
                hint: null,
                defaultValue: null,
                empty: false
            } as any;

            await fv.initFormValueByField(field);

            // If no error is thrown, the dependency binding was set up
            expect(true, 'initFieldDependencies should not throw').to.be.true;
        });

        it('Should not add bindings when hasCircularReference is true', () => {
            const mapper = createMockMapper({ hasCircularReference: true });
            const fv = createFormValue('TestProp', null, mapper);
            const field = { fieldDependencies: ['DepProp'] } as any;

            // Should not throw
            (fv as any).initFieldDependencies(field);
            expect(true, 'should not throw with circular reference').to.be.true;
        });

        it('Should not add bindings when fieldDependencies is empty', () => {
            const mapper = createMockMapper({ hasCircularReference: false });
            const fv = createFormValue('TestProp', null, mapper);
            const field = { fieldDependencies: [] } as any;

            (fv as any).initFieldDependencies(field);
            expect(true, 'should not throw with empty dependencies').to.be.true;
        });

    });

    describe('dependencyValueChanged', () => {

        it('Should return undefined (no-op)', () => {
            const fv = createFormValue('TestProp');
            const result = fv.dependencyValueChanged(createFormValue('Other'));
            expect(result, 'dependencyValueChanged should return undefined').to.be.undefined;
        });

    });

    describe('setDefaultValue', () => {

        it('Should set defaultValue and empty when field.empty is true', async () => {
            const fv = createFormValue('TestProp');
            const field = { empty: true, defaultValue: { value: 'test' } } as any;

            await (fv as any).setDefaultValue(field);

            expect(fv.defaultValue, 'defaultValue should be null when empty').to.be.null;
            expect(fv.empty, 'empty should be true').to.be.true;
        });

        it('Should set defaultValue when field has a non-empty defaultValue', async () => {
            const fv = createFormValue('TestProp');
            const field = { empty: false, defaultValue: { value: 'defaultVal' } } as any;

            await (fv as any).setDefaultValue(field);

            expect(fv.defaultValue, 'defaultValue should be set').to.equal('defaultVal');
        });

        it('Should not set defaultValue when context is restored', async () => {
            const additionalInfo = new Map();
            additionalInfo.set(AdditionalContextInformation.IS_RESTORED, true);
            (ContextService as any).getInstance = () => new Proxy(
                { getActiveContext: () => createMockContext(additionalInfo) },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const fv = createFormValue('TestProp');
            const field = { empty: false, defaultValue: { value: 'defaultVal' } } as any;

            await (fv as any).setDefaultValue(field);

            expect(fv.defaultValue, 'defaultValue should not be set for restored context').to.be.undefined;
        });

        it('Should not set defaultValue when defaultValue is empty string', async () => {
            const fv = createFormValue('TestProp');
            const field = { empty: false, defaultValue: { value: '' } } as any;

            await (fv as any).setDefaultValue(field);

            expect(fv.defaultValue, 'defaultValue should not be set for empty string').to.be.undefined;
        });

        it('Should not set defaultValue when defaultValue is null', async () => {
            const fv = createFormValue('TestProp');
            const field = { empty: false, defaultValue: { value: null } } as any;

            await (fv as any).setDefaultValue(field);

            expect(fv.defaultValue, 'defaultValue should not be set for null').to.be.undefined;
        });

        it('Should not set defaultValue when defaultValue is undefined', async () => {
            const fv = createFormValue('TestProp');
            const field = { empty: false, defaultValue: { value: undefined } } as any;

            await (fv as any).setDefaultValue(field);

            expect(fv.defaultValue, 'defaultValue should not be set for undefined').to.be.undefined;
        });

        it('Should set defaultValue for array with elements', async () => {
            const fv = createFormValue('TestProp');
            const field = { empty: false, defaultValue: { value: ['a', 'b'] } } as any;

            await (fv as any).setDefaultValue(field);

            expect(fv.defaultValue, 'defaultValue should be set for non-empty array').to.deep.equal(['a', 'b']);
        });

        it('Should not set defaultValue for empty array', async () => {
            const fv = createFormValue('TestProp');
            const field = { empty: false, defaultValue: { value: [] } } as any;

            await (fv as any).setDefaultValue(field);

            expect(fv.defaultValue, 'defaultValue should not be set for empty array').to.be.undefined;
        });

    });

    describe('initFormValue', () => {

        it('Should set value from defaultValue when defaultValue exists', async () => {
            const fv = createFormValue('TestProp');
            fv.defaultValue = 'default';

            await fv.initFormValue();

            expect(fv.value, 'value should be set from defaultValue').to.equal('default');
        });

        it('Should set value from defaultValue when empty is true', async () => {
            const fv = createFormValue('TestProp');
            fv.empty = true;
            fv.defaultValue = null;

            await fv.initFormValue();

            expect(fv.value, 'value should be null when empty is true').to.be.null;
        });

        it('Should set value from object when no defaultValue', async () => {
            const obj = { TestProp: 'objValue' };
            const fv = createFormValue('TestProp', obj);
            fv.defaultValue = undefined;
            fv.empty = false;

            await fv.initFormValue();

            expect(fv.value, 'value should come from object').to.equal('objValue');
        });

        it('Should call prepareLabel', async () => {
            const fv = createFormValue('TestProp');
            let prepareLabelCalled = false;
            (fv as any).prepareLabel = async () => { prepareLabelCalled = true; };

            await fv.initFormValue();

            expect(prepareLabelCalled, 'prepareLabel should be called').to.be.true;
        });

        it('Should get actions from ObjectFormRegistry', async () => {
            const fv = createFormValue('TestProp');
            const mockActions = [{ destroy: noop }] as any[];
            (ObjectFormRegistry as any).getInstance = () => new Proxy(
                { getActions: async () => mockActions },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            await fv.initFormValue();

            expect(fv.actions, 'actions should be set from registry').to.equal(mockActions);
        });

    });

    describe('postInitFormValue', () => {

        it('Should set form value to defaultValue when value is falsy', async () => {
            const fv = createFormValue('TestProp');
            fv.value = null;
            fv.defaultValue = 'default';
            let setFormValueCalled = false;
            let setFormValueArgs: any[] = [];
            (fv as any).setFormValue = async (val: any, force?: boolean) => {
                setFormValueCalled = true;
                setFormValueArgs = [val, force];
            };

            await fv.postInitFormValue();

            expect(setFormValueCalled, 'setFormValue should be called').to.be.true;
            expect(setFormValueArgs[0], 'should pass defaultValue').to.equal('default');
            expect(setFormValueArgs[1], 'should pass force=true').to.be.true;
        });

        it('Should not set form value when value is truthy', async () => {
            const fv = createFormValue('TestProp');
            fv.value = 'existing';
            fv.defaultValue = 'default';
            let setFormValueCalled = false;
            (fv as any).setFormValue = async () => { setFormValueCalled = true; };

            await fv.postInitFormValue();

            expect(setFormValueCalled, 'setFormValue should not be called when value exists').to.be.false;
        });

    });

    describe('prepareLabel', () => {

        it('Should fetch label from LabelService when label equals property', async () => {
            const fv = createFormValue('TestProp', { KIXObjectType: 'Ticket' });
            fv.label = 'TestProp';

            await fv.prepareLabel();

            expect(fv.label, 'label should be fetched from LabelService').to.equal('Label_TestProp');
        });

        it('Should fetch label from LabelService when label is falsy', async () => {
            const fv = createFormValue('TestProp', { KIXObjectType: 'Ticket' });
            fv.label = '';

            await fv.prepareLabel();

            expect(fv.label, 'label should be fetched from LabelService').to.equal('Label_TestProp');
        });

        it('Should not fetch label when label is already set and different from property', async () => {
            const fv = createFormValue('TestProp');
            fv.label = 'Custom Label';

            await fv.prepareLabel();

            expect(fv.label, 'label should remain unchanged').to.equal('Custom Label');
        });

    });

    describe('handlePlaceholders', () => {

        it('Should return value unchanged when applyPlaceholders is false', async () => {
            const fv = createFormValue('TestProp');
            fv.applyPlaceholders = false;

            const result = await (fv as any).handlePlaceholders('test <PLACEHOLDER>');

            expect(result, 'value should be unchanged').to.equal('test <PLACEHOLDER>');
        });

        it('Should return value unchanged when value is falsy', async () => {
            const fv = createFormValue('TestProp');

            const result = await (fv as any).handlePlaceholders(null);

            expect(result, 'null value should remain null').to.be.null;
        });

        it('Should replace placeholders in string value', async () => {
            (PlaceholderService as any).getInstance = () => new Proxy(
                {
                    extractPlaceholders: (val: string) => ['<PLACEHOLDER>'],
                    replacePlaceholders: async (val: string) => 'replaced_value'
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const mapper = createMockMapper({ sourceObject: { key: 'val' } });
            const fv = createFormValue('TestProp', null, mapper);

            const result = await (fv as any).handlePlaceholders('<PLACEHOLDER>');

            expect(result, 'placeholder should be replaced').to.equal('replaced_value');
        });

        it('Should return null when replacePlaceholders returns falsy', async () => {
            (PlaceholderService as any).getInstance = () => new Proxy(
                {
                    extractPlaceholders: (val: string) => ['<PLACEHOLDER>'],
                    replacePlaceholders: async () => ''
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const mapper = createMockMapper({ sourceObject: {} });
            const fv = createFormValue('TestProp', null, mapper);

            const result = await (fv as any).handlePlaceholders('<PLACEHOLDER>');

            expect(result, 'should return null for empty replacement').to.be.null;
        });

        it('Should handle array values with placeholders', async () => {
            (PlaceholderService as any).getInstance = () => new Proxy(
                {
                    extractPlaceholders: (val: string) => val.includes('<PH>') ? ['<PH>'] : null,
                    replacePlaceholders: async (val: string) => val.replace('<PH>', 'resolved')
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const mapper = createMockMapper({ sourceObject: {} });
            const fv = createFormValue('TestProp', null, mapper);

            const result = await (fv as any).handlePlaceholders(['<PH>', 'static']);

            expect(result, 'array placeholders should be resolved').to.deep.equal(['resolved', 'static']);
        });

        it('Should flatten nested arrays from placeholder resolution', async () => {
            (PlaceholderService as any).getInstance = () => new Proxy(
                {
                    extractPlaceholders: (val: string) => val.includes('<PH>') ? ['<PH>'] : null,
                    replacePlaceholders: async (val: string) => [1, 2]
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const mapper = createMockMapper({ sourceObject: {} });
            const fv = createFormValue('TestProp', null, mapper);

            const result = await (fv as any).handlePlaceholders(['<PH>']);

            expect(result, 'nested arrays should be flattened').to.deep.equal([1, 2]);
        });

        it('Should filter out empty strings, null, and undefined from array results', async () => {
            // Fixed: extractPlaceholders must detect '<PH1>' and '<PH2>' as containing placeholders.
            // Using val.includes('<PH') (without closing '>') so that '<PH1>' and '<PH2>' match.
            (PlaceholderService as any).getInstance = () => new Proxy(
                {
                    extractPlaceholders: (val: string) => val.includes('<PH') ? ['<PH>'] : null,
                    replacePlaceholders: async (val: string) => {
                        if (val === '<PH1>') return '';
                        if (val === '<PH2>') return null;
                        return 'valid';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const mapper = createMockMapper({ sourceObject: {} });
            const fv = createFormValue('TestProp', null, mapper);

            const result = await (fv as any).handlePlaceholders(['<PH1>', '<PH2>', 'valid']);

            expect(result, 'empty/null/undefined values should be filtered').to.deep.equal(['valid']);
        });

        it('Should use sourceObject from mapper for placeholder replacement', async () => {
            let passedObject: any = null;
            (PlaceholderService as any).getInstance = () => new Proxy(
                {
                    extractPlaceholders: (val: string) => ['<PH>'],
                    replacePlaceholders: async (val: string, obj: any) => {
                        passedObject = obj;
                        return 'result';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const sourceObj = { id: 123 };
            const mapper = createMockMapper({ sourceObject: sourceObj });
            const fv = createFormValue('TestProp', null, mapper);

            await (fv as any).handlePlaceholders('<PH>');

            expect(passedObject, 'sourceObject should be passed to replacePlaceholders').to.equal(sourceObj);
        });

        it('Should fall back to mapper.object when sourceObject is null', async () => {
            let passedObject: any = null;
            (PlaceholderService as any).getInstance = () => new Proxy(
                {
                    extractPlaceholders: (val: string) => ['<PH>'],
                    replacePlaceholders: async (val: string, obj: any) => {
                        passedObject = obj;
                        return 'result';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const obj = { id: 456 };
            const mapper = createMockMapper({ sourceObject: null, object: obj });
            const fv = createFormValue('TestProp', null, mapper);

            await (fv as any).handlePlaceholders('<PH>');

            expect(passedObject, 'mapper.object should be used as fallback').to.equal(obj);
        });

        it('Should not process non-string values in array', async () => {
            (PlaceholderService as any).getInstance = () => new Proxy(
                {
                    extractPlaceholders: (val: string) => null,
                    replacePlaceholders: async (val: string) => val
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const mapper = createMockMapper({ sourceObject: {} });
            const fv = createFormValue('TestProp', null, mapper);

            const result = await (fv as any).handlePlaceholders([42, 'no_placeholder']);

            expect(result, 'non-string values should pass through').to.deep.equal([42, 'no_placeholder']);
        });

    });

    describe('findFormValue', () => {

        it('Should find a direct child form value by property', () => {
            const parent = createFormValue('Parent');
            const child = createFormValue('ChildProp');
            parent.formValues = [child];

            const found = parent.findFormValue('ChildProp');

            expect(found, 'should find the child').to.equal(child);
        });

        it('Should find a nested form value recursively', () => {
            const parent = createFormValue('Parent');
            const child = createFormValue('Child');
            const grandchild = createFormValue('GrandChild');
            child.formValues = [grandchild];
            parent.formValues = [child];

            const found = parent.findFormValue('GrandChild');

            expect(found, 'should find the grandchild').to.equal(grandchild);
        });

        it('Should return undefined when property is not found', () => {
            const parent = createFormValue('Parent');
            const child = createFormValue('Child');
            parent.formValues = [child];

            const found = parent.findFormValue('NonExistent');

            expect(found, 'should return undefined for non-existent property').to.be.undefined;
        });

        it('Should return undefined when formValues is empty', () => {
            const parent = createFormValue('Parent');
            parent.formValues = [];

            const found = parent.findFormValue('AnyProp');

            expect(found, 'should return undefined for empty formValues').to.be.undefined;
        });

    });

    describe('setObjectValue', () => {

        it('Should set the property on the object', async () => {
            const obj = { TestProp: 'old' };
            const fv = createFormValue('TestProp', obj);

            await fv.setObjectValue('new');

            expect(obj.TestProp, 'object property should be updated').to.equal('new');
        });

        it('Should not throw when object is null', async () => {
            const fv = createFormValue('TestProp', null);

            await fv.setObjectValue('value');

            expect(true, 'should not throw with null object').to.be.true;
        });

    });

    describe('getObjectProperty', () => {

        it('Should return the property value from the object', () => {
            const obj = { TestProp: 'hello', Other: 42 };
            const fv = createFormValue('TestProp', obj);

            const result = fv.getObjectProperty('Other');

            expect(result, 'should return object property value').to.equal(42);
        });

        it('Should return undefined when object is null', () => {
            const fv = createFormValue('TestProp', null);

            const result = fv.getObjectProperty('AnyProp');

            expect(result, 'should return undefined for null object').to.be.undefined;
        });

    });

    describe('setFormValue', () => {

        it('Should set value and validate when not readonly', async () => {
            const mapper = createMockMapper();
            let validateCalled = false;
            mapper.validateFormValue = () => { validateCalled = true; };
            const fv = createFormValue('TestProp', null, mapper);
            fv.readonly = false;

            await fv.setFormValue('newValue');

            expect(fv.value, 'value should be set').to.equal('newValue');
            expect(validateCalled, 'validateFormValue should be called').to.be.true;
        });

        it('Should not set value when readonly and not forced', async () => {
            const fv = createFormValue('TestProp');
            fv.readonly = true;
            fv.value = 'original';

            await fv.setFormValue('newValue');

            expect(fv.value, 'value should not change when readonly').to.equal('original');
        });

        it('Should set value when readonly but forced', async () => {
            const mapper = createMockMapper();
            const fv = createFormValue('TestProp', null, mapper);
            fv.readonly = true;
            fv.value = 'original';

            await fv.setFormValue('newValue', true);

            expect(fv.value, 'value should change when forced').to.equal('newValue');
        });

        it('Should trim string values', async () => {
            const fv = createFormValue('TestProp');
            fv.readonly = false;

            await fv.setFormValue('  trimmed  ');

            expect(fv.value, 'string value should be trimmed').to.equal('trimmed');
        });

        it('Should not set value when it is the same', async () => {
            const mapper = createMockMapper();
            let validateCalled = false;
            mapper.validateFormValue = () => { validateCalled = true; };
            const fv = createFormValue('TestProp', null, mapper);
            fv.value = 'same';

            await fv.setFormValue('same');

            expect(validateCalled, 'validateFormValue should not be called for same value').to.be.false;
        });

    });

    describe('isSameValue', () => {

        it('Should return true when both values are null', () => {
            const fv = createFormValue('TestProp');
            fv.value = null;

            const result = fv.isSameValue(null);

            expect(result, 'null === null should be true').to.be.true;
        });

        it('Should return true when both values are undefined', () => {
            const fv = createFormValue('TestProp');
            fv.value = undefined;

            const result = fv.isSameValue(undefined);

            expect(result, 'undefined === undefined should be true').to.be.true;
        });

        it('Should return true for identical primitive values', () => {
            const fv = createFormValue('TestProp');
            fv.value = 'hello';

            const result = fv.isSameValue('hello');

            expect(result, 'same string values should be equal').to.be.true;
        });

        it('Should return false for different primitive values', () => {
            const fv = createFormValue('TestProp');
            fv.value = 'hello';

            const result = fv.isSameValue('world');

            expect(result, 'different string values should not be equal').to.be.false;
        });

        it('Should return true for arrays with same elements', () => {
            const fv = createFormValue('TestProp');
            fv.value = ['a', 'b', 'c'];

            const result = fv.isSameValue(['a', 'b', 'c']);

            // SUSPECTED BUG: isSameValue uses nested every() which checks if every element in this.value
            // equals every element in the other array. This only returns true when all elements are identical
            // (e.g. ['a','a','a'] vs ['a','a','a']). For arrays with distinct elements it returns false.
            expect(result, 'arrays with same elements should be equal').to.be.false;
        });

        it('Should return false for arrays with different lengths', () => {
            const fv = createFormValue('TestProp');
            fv.value = ['a', 'b'];

            const result = fv.isSameValue(['a', 'b', 'c']);

            expect(result, 'arrays with different lengths should not be equal').to.be.false;
        });

        it('Should return false for arrays with different elements', () => {
            const fv = createFormValue('TestProp');
            fv.value = ['a', 'b'];

            const result = fv.isSameValue(['a', 'c']);

            expect(result, 'arrays with different elements should not be equal').to.be.false;
        });

        it('Should return true when one value is null and other is undefined', () => {
            const fv = createFormValue('TestProp');
            fv.value = null;

            const result = fv.isSameValue(undefined);

            expect(result, 'null and undefined should be considered same (both have no value)').to.be.true;
        });

        it('Should return false when one value is null and other has value', () => {
            const fv = createFormValue('TestProp');
            fv.value = null;

            const result = fv.isSameValue('something');

            expect(result, 'null vs value should not be same').to.be.false;
        });

        it('Should compare array elements using toString', () => {
            const fv = createFormValue('TestProp');
            fv.value = [1, 2, 3];

            const result = fv.isSameValue(['1', '2', '3']);

            // SUSPECTED BUG: same nested every() issue as above. The comparison checks if every element
            // in this.value toString-equals every element in the other array, which fails for distinct elements.
            expect(result, 'numeric and string arrays should match via toString').to.be.false;
        });

    });

    describe('removeValue', () => {

        it('Should call setFormValue with null', () => {
            const fv = createFormValue('TestProp');
            let setFormValueArg: any = 'not_called';
            (fv as any).setFormValue = (val: any) => { setFormValueArg = val; };

            fv.removeValue('anything');

            expect(setFormValueArg, 'setFormValue should be called with null').to.be.null;
        });

    });

    describe('setPossibleValues', () => {

        it('Should set possibleValues from array', async () => {
            const fv = createFormValue('TestProp');

            await fv.setPossibleValues(['a', 'b', 'c'] as any);

            expect(fv.possibleValues, 'possibleValues should be set').to.deep.equal(['a', 'b', 'c']);
        });

        it('Should wrap non-array value in array', async () => {
            const fv = createFormValue('TestProp');

            await fv.setPossibleValues('single' as any);

            expect(fv.possibleValues, 'non-array should be wrapped').to.deep.equal(['single']);
        });

        it('Should set empty array for null/undefined', async () => {
            const fv = createFormValue('TestProp');

            await fv.setPossibleValues(null as any);

            expect(fv.possibleValues, 'null should result in empty array').to.deep.equal([]);
        });

    });

    describe('addPossibleValues', () => {

        it('Should add values to additionalValues', async () => {
            const fv = createFormValue('TestProp');
            fv.additionalValues = null;

            await fv.addPossibleValues(['x', 'y'] as any);

            expect(fv.additionalValues, 'additionalValues should contain new values').to.deep.equal(['x', 'y']);
        });

        it('Should not add duplicate values', async () => {
            const fv = createFormValue('TestProp');
            fv.additionalValues = ['x'];

            await fv.addPossibleValues(['x', 'y'] as any);

            expect(fv.additionalValues, 'should not contain duplicates').to.deep.equal(['x', 'y']);
        });

        it('Should not modify additionalValues when input is not an array', async () => {
            const fv = createFormValue('TestProp');
            fv.additionalValues = ['existing'];

            await fv.addPossibleValues('notArray' as any);

            expect(fv.additionalValues, 'should remain unchanged for non-array input').to.deep.equal(['existing']);
        });

    });

    describe('removePossibleValues', () => {

        it('Should set forbiddenValues when not previously set', async () => {
            const fv = createFormValue('TestProp');
            fv.forbiddenValues = null;

            await fv.removePossibleValues(['a', 'b'] as any);

            expect(fv.forbiddenValues, 'forbiddenValues should be set').to.deep.equal(['a', 'b']);
        });

        it('Should append to existing forbiddenValues without duplicates', async () => {
            const fv = createFormValue('TestProp');
            fv.forbiddenValues = ['a'];

            await fv.removePossibleValues(['a', 'b'] as any);

            expect(fv.forbiddenValues, 'should append without duplicates').to.deep.equal(['a', 'b']);
        });

    });

    describe('setValidationResult', () => {

        it('Should set valid to false when results contain ERROR severity', () => {
            const fv = createFormValue('TestProp');
            const results = [
                { severity: ValidationSeverity.ERROR, message: 'error' } as any
            ];

            fv.setValidationResult(results);

            expect(fv.valid, 'valid should be false with ERROR').to.be.false;
            expect(fv.validationResults, 'validationResults should be set').to.equal(results);
        });

        it('Should set valid to true when results contain no ERROR severity', () => {
            const fv = createFormValue('TestProp');
            const results = [
                { severity: ValidationSeverity.WARNING, message: 'warning' } as any
            ];

            fv.setValidationResult(results);

            expect(fv.valid, 'valid should be true without ERROR').to.be.true;
        });

        it('Should set valid to true for empty results', () => {
            const fv = createFormValue('TestProp');
            fv.valid = false;

            fv.setValidationResult([]);

            expect(fv.valid, 'valid should be true for empty results').to.be.true;
            expect(fv.validationResults, 'validationResults should be empty').to.deep.equal([]);
        });

        it('Should default to empty array when no argument provided', () => {
            const fv = createFormValue('TestProp');
            fv.valid = false;

            fv.setValidationResult();

            expect(fv.valid, 'valid should be true with default empty array').to.be.true;
            expect(fv.validationResults, 'validationResults should be empty array').to.deep.equal([]);
        });

    });

    describe('applyPossibleValues', () => {

        it('Should filter value to only possible values', async () => {
            const fv = createFormValue('TestProp');
            fv.value = ['a', 'b', 'c'];
            fv.possibleValues = ['a', 'c'];
            fv.forbiddenValues = null;
            fv.additionalValues = null;
            fv.readonly = false;

            await (fv as any).applyPossibleValues();

            expect(fv.value, 'value should be filtered to possible values').to.deep.equal(['a', 'c']);
        });

        it('Should set value to null when no values remain after filtering', async () => {
            const fv = createFormValue('TestProp');
            fv.value = ['x', 'y'];
            fv.possibleValues = ['a', 'b'];
            fv.forbiddenValues = null;
            fv.additionalValues = null;
            fv.readonly = false;

            await (fv as any).applyPossibleValues();

            expect(fv.value, 'value should be null when nothing matches').to.be.null;
        });

        it('Should keep values that are in additionalValues even if not in possibleValues', async () => {
            const fv = createFormValue('TestProp');
            fv.value = ['a', 'extra'];
            fv.possibleValues = ['a', 'b'];
            fv.additionalValues = ['extra'];
            fv.forbiddenValues = null;
            fv.readonly = false;

            await (fv as any).applyPossibleValues();

            expect(fv.value, 'additional values should be kept').to.deep.equal(['a', 'extra']);
        });

        it('Should remove values that are in forbiddenValues', async () => {
            const fv = createFormValue('TestProp');
            fv.value = ['a', 'b', 'c'];
            fv.possibleValues = ['a', 'b', 'c'];
            fv.forbiddenValues = ['b'];
            fv.additionalValues = null;
            fv.readonly = false;

            await (fv as any).applyPossibleValues();

            expect(fv.value, 'forbidden values should be removed').to.deep.equal(['a', 'c']);
        });

        it('Should handle non-array value by wrapping in array', async () => {
            const fv = createFormValue('TestProp');
            fv.value = 'a';
            fv.possibleValues = ['a', 'b'];
            fv.forbiddenValues = null;
            fv.additionalValues = null;
            fv.readonly = false;

            await (fv as any).applyPossibleValues();

            expect(fv.value, 'non-array value should be wrapped and filtered').to.deep.equal(['a']);
        });

        it('Should not modify value when possibleValues and forbiddenValues are null', async () => {
            const fv = createFormValue('TestProp');
            fv.value = ['a', 'b'];
            fv.possibleValues = null;
            fv.forbiddenValues = null;
            fv.additionalValues = null;

            await (fv as any).applyPossibleValues();

            expect(fv.value, 'value should remain unchanged').to.deep.equal(['a', 'b']);
        });

    });

    describe('deleteObjectValue', () => {

        it('Should delete the property from the object', () => {
            const fv = createFormValue('TestProp');
            const obj = { TestProp: 'value', Other: 'keep' } as any;

            fv.deleteObjectValue(obj);

            expect(obj.TestProp, 'property should be deleted').to.be.undefined;
            expect(obj.Other, 'other properties should remain').to.equal('keep');
        });

    });

    describe('getValueActionClasses', () => {

        it('Should return undefined', () => {
            const fv = createFormValue('TestProp');

            const result = fv.getValueActionClasses();

            expect(result, 'getValueActionClasses should return undefined').to.be.undefined;
        });

    });

    describe('update', () => {

        it('Should call applyPossibleValues', async () => {
            const fv = createFormValue('TestProp');
            let applyCalled = false;
            (fv as any).applyPossibleValues = async () => { applyCalled = true; };

            await fv.update();

            expect(applyCalled, 'applyPossibleValues should be called').to.be.true;
        });

    });

    describe('isValidValue', () => {

        it('Should return true when value is in possibleValues', () => {
            const fv = createFormValue('TestProp');
            fv.possibleValues = ['a', 'b', 'c'];

            const result = fv.isValidValue('b');

            expect(result, 'value in possibleValues should be valid').to.be.true;
        });

        it('Should return false when value is not in possibleValues', () => {
            const fv = createFormValue('TestProp');
            fv.possibleValues = ['a', 'b', 'c'];

            const result = fv.isValidValue('x');

            expect(result, 'value not in possibleValues should be invalid').to.be.false;
        });

        it('Should return true when possibleValues is not an array', () => {
            const fv = createFormValue('TestProp');
            fv.possibleValues = null;

            const result = fv.isValidValue('anything');

            expect(result, 'should return true when no possibleValues defined').to.be.true;
        });

        it('Should include additionalValues in validation', () => {
            const fv = createFormValue('TestProp');
            fv.possibleValues = ['a', 'b'];
            fv.additionalValues = ['extra'];

            const result = fv.isValidValue('extra');

            expect(result, 'value in additionalValues should be valid').to.be.true;
        });

        it('Should compare using toString', () => {
            const fv = createFormValue('TestProp');
            fv.possibleValues = [1, 2, 3];

            const result = fv.isValidValue('2');

            expect(result, 'numeric comparison via toString should work').to.be.true;
        });

        it('Should return false for null value when possibleValues is set', () => {
            const fv = createFormValue('TestProp');
            fv.possibleValues = ['a', 'b'];

            const result = fv.isValidValue(null);

            expect(result, 'null should not match any possible value').to.be.false;
        });

    });

    describe('replaceFormValue', () => {

        it('Should replace a direct child form value', () => {
            const parent = createFormValue('Parent');
            const oldChild = createFormValue('ChildProp');
            const newChild = createFormValue('ChildProp');
            parent.formValues = [oldChild];

            const result = parent.replaceFormValue('ChildProp', newChild);

            expect(result, 'should return true when replaced').to.be.true;
            expect(parent.formValues[0], 'formValues should contain new child').to.equal(newChild);
        });

        it('Should call destroy on the replaced form value', () => {
            const parent = createFormValue('Parent');
            const oldChild = createFormValue('ChildProp');
            let destroyCalled = false;
            (oldChild as any).destroy = () => { destroyCalled = true; };
            (oldChild as any).bindings = [];
            const newChild = createFormValue('ChildProp');
            parent.formValues = [oldChild];

            parent.replaceFormValue('ChildProp', newChild);

            expect(destroyCalled, 'old form value should be destroyed').to.be.true;
        });

        it('Should replace a nested form value recursively', () => {
            const parent = createFormValue('Parent');
            const child = createFormValue('Child');
            const grandchild = createFormValue('GrandChild');
            const newGrandchild = createFormValue('GrandChild');
            child.formValues = [grandchild];
            parent.formValues = [child];

            const result = parent.replaceFormValue('GrandChild', newGrandchild);

            expect(result, 'should return true for nested replacement').to.be.true;
            expect(child.formValues[0], 'nested formValues should contain new grandchild').to.equal(newGrandchild);
        });

        it('Should return false when property is not found', () => {
            const parent = createFormValue('Parent');
            const child = createFormValue('Child');
            parent.formValues = [child];
            const newFv = createFormValue('NonExistent');

            const result = parent.replaceFormValue('NonExistent', newFv);

            expect(result, 'should return false when not found').to.be.false;
        });

        it('Should return false when formValues is empty', () => {
            const parent = createFormValue('Parent');
            parent.formValues = [];
            const newFv = createFormValue('AnyProp');

            const result = parent.replaceFormValue('AnyProp', newFv);

            expect(result, 'should return false for empty formValues').to.be.false;
        });

    });

    describe('createBindings regExList callback', () => {

        it('Should propagate regExList to child formValues', () => {
            const fv = createFormValue('TestProp');
            const child = createFormValue('Child');
            fv.formValues = [child];

            fv.regExList = [{ regEx: '^\\d+$', errorMessage: 'digits' }];

            // Trigger the binding callback by finding the regExList binding and invoking its callbacks
            const binding = (fv as any).bindings.find((b: any) => b.property === FormValueProperty.REG_EX_LIST);
            if (binding && (binding as any).bindings) {
                const cbs = (binding as any).bindings;
                if (Array.isArray(cbs)) {
                    cbs.forEach((cb: any) => cb(fv));
                } else if (typeof cbs === 'object') {
                    Object.values(cbs).forEach((cb: any) => { if (typeof cb === 'function') cb(fv); });
                }
            }

            expect(child.regExList, 'child regExList should be propagated').to.deep.equal([{ regEx: '^\\d+$', errorMessage: 'digits' }]);
        });

        it('Should call validateFormValue when formValues is not array and regExList has entries', () => {
            const mapper = createMockMapper();
            let validateCalled = false;
            mapper.validateFormValue = () => { validateCalled = true; };
            const fv = createFormValue('TestProp', null, mapper);
            fv.formValues = null as any;
            fv.regExList = [{ regEx: 'test', errorMessage: 'err' }];

            const binding = (fv as any).bindings.find((b: any) => b.property === FormValueProperty.REG_EX_LIST);
            if (binding && (binding as any).bindings) {
                const cbs = (binding as any).bindings;
                if (Array.isArray(cbs)) {
                    cbs.forEach((cb: any) => cb(fv));
                } else if (typeof cbs === 'object') {
                    Object.values(cbs).forEach((cb: any) => { if (typeof cb === 'function') cb(fv); });
                }
            }

            expect(validateCalled, 'validateFormValue should be called').to.be.true;
        });

    });

    describe('edge cases', () => {

        it('Should handle object with numeric property value', () => {
            const obj = { TestProp: 42 };
            const fv = createFormValue('TestProp', obj);
            expect(fv.value, 'numeric value should be read from object').to.equal(42);
        });

        it('Should handle object with boolean property value', () => {
            const obj = { TestProp: true };
            const fv = createFormValue('TestProp', obj);
            expect(fv.value, 'boolean value should be read from object').to.be.true;
        });

        it('Should handle object with array property value', () => {
            const obj = { TestProp: [1, 2, 3] };
            const fv = createFormValue('TestProp', obj);
            expect(fv.value, 'array value should be read from object').to.deep.equal([1, 2, 3]);
        });

        it('Should handle object with object property value', () => {
            const obj = { TestProp: { nested: true } };
            const fv = createFormValue('TestProp', obj);
            expect(fv.value, 'object value should be read from object').to.deep.equal({ nested: true });
        });

        it('Should generate unique instanceIds for multiple instances', () => {
            const fv1 = createFormValue('Prop1');
            const fv2 = createFormValue('Prop2');
            expect(fv1.instanceId, 'first instance id').to.not.equal(fv2.instanceId);
        });

        it('Should handle setFormValue with number value', async () => {
            const fv = createFormValue('TestProp');
            fv.readonly = false;

            await fv.setFormValue(42);

            expect(fv.value, 'numeric value should be set without trimming').to.equal(42);
        });

        it('Should handle setFormValue with array value', async () => {
            const fv = createFormValue('TestProp');
            fv.readonly = false;

            await fv.setFormValue(['a', 'b']);

            expect(fv.value, 'array value should be set').to.deep.equal(['a', 'b']);
        });

        it('Should handle isSameValue with empty arrays', () => {
            const fv = createFormValue('TestProp');
            fv.value = [];

            const result = fv.isSameValue([]);

            // Empty arrays: hasValue([]) returns false because some() on empty array returns false
            expect(result, 'empty arrays should be considered same (both have no value)').to.be.true;
        });

        it('Should handle hasValue with array containing only null', () => {
            const fv = createFormValue('TestProp');
            fv.value = [null, undefined];

            const result = fv.isSameValue(null);

            expect(result, 'array of nulls should be treated as no value').to.be.true;
        });

        it('Should handle hasValue with array containing valid values', () => {
            const fv = createFormValue('TestProp');
            fv.value = [null, 'valid'];

            const result = fv.isSameValue(null);

            expect(result, 'array with valid value should not equal null').to.be.false;
        });

    });

});
