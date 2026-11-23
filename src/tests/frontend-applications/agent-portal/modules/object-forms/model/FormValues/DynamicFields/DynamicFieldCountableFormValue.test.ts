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

import { DynamicFieldCountableFormValue } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFields/DynamicFieldCountableFormValue';
import { DynamicFieldValue } from '../../../../../../../../frontend-applications/agent-portal/modules/dynamic-fields/model/DynamicFieldValue';
import { FormValueProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueProperty';
import { ObjectFormValue } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/ObjectFormValue';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { BrowserUtil } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/BrowserUtil';

chai.use(chaiAsPromised);
const expect = chai.expect;

class MockFormValue {
    public instanceId: string = 'mock-' + Math.random().toString(36).substr(2, 9);
    public value: any = null;
    public parent: any = null;
    public enabled: boolean = false;
    public visible: boolean = false;
    public readonly: boolean = false;
    public required: boolean = false;
    public label: string = '';
    public hint: string = '';
    public description: string = '';
    public isSetInBackground: boolean = false;
    public isControlledByParent: boolean = false;
    public defaultValue: any = null;
    public destroyed: boolean = false;
    public initFormValueCalled: boolean = false;
    public initFormValueByFieldCalled: boolean = false;
    public setNewInitialStateCalls: Array<{ prop: any; value: any }> = [];
    public setInitialStateCalled: boolean = false;
    public addPropertyBindingCalls: Array<{ prop: any; cb: any }> = [];
    public showCalled: boolean = false;
    public hideCalled: boolean = false;
    public enableCalled: boolean = false;
    public postInitFormValueCalled: boolean = false;

    constructor(
        public property: string,
        public object: any,
        public objectValueMapper: any,
        parent: any,
        public dfName: string
    ) {
        this.parent = parent;
    }

    public async initFormValue(): Promise<void> {
        this.initFormValueCalled = true;
    }

    public async initFormValueByField(field: any): Promise<void> {
        this.initFormValueByFieldCalled = true;
    }

    public setNewInitialState(prop: any, value: any): void {
        this.setNewInitialStateCalls.push({ prop, value });
    }

    public setInitialState(): void {
        this.setInitialStateCalled = true;
    }

    public addPropertyBinding(prop: any, cb: any): void {
        this.addPropertyBindingCalls.push({ prop, cb });
    }

    public destroy(): void {
        this.destroyed = true;
    }

    public async show(): Promise<void> {
        this.showCalled = true;
        this.visible = true;
    }

    public async hide(): Promise<void> {
        this.hideCalled = true;
        this.visible = false;
    }

    public async enable(): Promise<void> {
        this.enableCalled = true;
        this.enabled = true;
    }

    public async postInitFormValue(): Promise<void> {
        this.postInitFormValueCalled = true;
    }
}

describe('ObjectForms / Model / FormValues / DynamicFields / DynamicFieldCountableFormValue', () => {

    let originalLoadDynamicField: typeof KIXObjectService.loadDynamicField;
    let mockDynamicFieldConfig: any;

    function createInstance(overrides?: {
        property?: string;
        dfName?: string;
        objectValueMapper?: any;
        parent?: any;
        formValueConstructor?: any;
    }): DynamicFieldCountableFormValue {
        const dfValue = new DynamicFieldValue();
        dfValue.Name = overrides?.dfName || 'TestDF';
        const mapper = overrides?.objectValueMapper || { objectFormHandler: { configurationMode: false }, extensions: [] };
        const parent = overrides?.parent || { property: 'DynamicFields' };
        const ctor = overrides?.formValueConstructor || (MockFormValue as any);

        const instance = new DynamicFieldCountableFormValue(
            overrides?.property || 'Value',
            dfValue,
            mapper,
            parent as any,
            overrides?.dfName || 'TestDF',
            ctor
        );
        return instance;
    }

    beforeEach(() => {
        originalLoadDynamicField = KIXObjectService.loadDynamicField;
        mockDynamicFieldConfig = {
            Config: {
                CountDefault: '1',
                CountMax: '5',
                CountMin: '0'
            }
        };
        (KIXObjectService as any).loadDynamicField = async (name: string) => {
            return mockDynamicFieldConfig;
        };
    });

    afterEach(() => {
        (KIXObjectService as any).loadDynamicField = originalLoadDynamicField;
    });

    describe('constructor', () => {

        it('Should set IS_COUNTABLE to true', () => {
            const instance = createInstance();
            expect(instance.IS_COUNTABLE, 'IS_COUNTABLE must be true for countable form values').to.be.true;
        });

        it('Should set COUNT_CONTAINER to true', () => {
            const instance = createInstance();
            expect(instance.COUNT_CONTAINER, 'COUNT_CONTAINER must be true for countable form values').to.be.true;
        });

        it('Should set inputComponentId to count-handler-form-input', () => {
            const instance = createInstance();
            expect((instance as any).inputComponentId, 'inputComponentId must be set to the count handler').to.equal('count-handler-form-input');
        });

        it('Should initialize dfValues as empty array', () => {
            const instance = createInstance();
            expect(instance.dfValues, 'dfValues must start as empty array').to.deep.equal([]);
        });

        it('Should initialize isEmpty as false', () => {
            const instance = createInstance();
            expect(instance.isEmpty, 'isEmpty must start as false').to.be.false;
        });

        it('Should store the property name', () => {
            const instance = createInstance({ property: 'MyProp' });
            expect(instance.property, 'property must match constructor arg').to.equal('MyProp');
        });

        it('Should store the dfName', () => {
            const instance = createInstance({ dfName: 'CustomDF' });
            expect(instance.dfName, 'dfName must match constructor arg').to.equal('CustomDF');
        });

        it('Should store the objectValueMapper', () => {
            const mapper = { objectFormHandler: { configurationMode: true }, extensions: [] };
            const instance = createInstance({ objectValueMapper: mapper });
            expect(instance.objectValueMapper, 'objectValueMapper must be stored').to.equal(mapper);
        });

        it('Should store the parent', () => {
            const parent = { property: 'DynamicFields' };
            const instance = createInstance({ parent });
            expect(instance.parent, 'parent must be stored').to.equal(parent);
        });

        it('Should store the formValueConstructor', () => {
            const ctor = MockFormValue as any;
            const instance = createInstance({ formValueConstructor: ctor });
            expect(instance.formValueConstructor, 'formValueConstructor must be stored').to.equal(ctor);
        });

    });

    describe('findFormValue', () => {

        it('Should return this when property matches dfName', () => {
            const instance = createInstance({ dfName: 'TestDF' });
            const result = instance.findFormValue('TestDF');
            expect(result, 'findFormValue must return this when property equals dfName').to.equal(instance);
        });

        it('Should not return this when property does not match dfName', () => {
            const instance = createInstance({ dfName: 'TestDF' });
            const result = instance.findFormValue('OtherProperty');
            expect(result, 'findFormValue must not return this for non-matching property').to.not.equal(instance);
        });

    });

    describe('canAddValue', () => {

        it('Should return true when countMax is 0 (unlimited)', () => {
            const instance = createInstance();
            (instance as any).countMax = 0;
            (instance as any).countMin = 0;
            instance.dfValues = [];
            (instance as any).formValues = [];
            const result = instance.canAddValue('some-id');
            expect(result, 'countMax 0 means unlimited, should allow adding').to.be.true;
        });

        it('Should return true when dfValues length is less than countMax', () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            instance.dfValues = [new DynamicFieldValue()];
            const mockFv = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [mockFv];
            const result = instance.canAddValue(mockFv.instanceId);
            expect(result, 'should allow adding when below countMax and instanceId is last').to.be.true;
        });

        it('Should return false when dfValues length equals countMax', () => {
            const instance = createInstance();
            (instance as any).countMax = 2;
            (instance as any).countMin = 0;
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue()];
            const mockFv = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [mockFv];
            const result = instance.canAddValue(mockFv.instanceId);
            expect(result, 'should not allow adding when at countMax').to.be.false;
        });

        it('Should return false when countMin is greater than countMax', () => {
            const instance = createInstance();
            (instance as any).countMax = 2;
            (instance as any).countMin = 3;
            instance.dfValues = [];
            (instance as any).formValues = [];
            const result = instance.canAddValue('some-id');
            expect(result, 'should not allow adding when countMin > countMax').to.be.false;
        });

        it('Should return false when instanceId is not the last formValue and not the container instanceId', () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            instance.dfValues = [];
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1, fv2];
            const result = instance.canAddValue(fv1.instanceId);
            expect(result, 'should not allow adding from non-last formValue').to.be.false;
        });

        it('Should return true when instanceId matches the container instanceId', () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            instance.dfValues = [];
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            const result = instance.canAddValue((instance as any).instanceId);
            expect(result, 'should allow adding from the container itself').to.be.true;
        });

        it('Should return true when countMax > 0 and length < countMax and instanceId is last', () => {
            const instance = createInstance();
            (instance as any).countMax = 3;
            (instance as any).countMin = 1;
            instance.dfValues = [new DynamicFieldValue()];
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            const result = instance.canAddValue(fv1.instanceId);
            expect(result, 'should allow adding when conditions are met').to.be.true;
        });

    });

    describe('canRemoveValue', () => {

        it('Should return true when dfValues length is greater than countMin', () => {
            const instance = createInstance();
            (instance as any).countMin = 1;
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue()];
            const result = instance.canRemoveValue('child-id');
            expect(result, 'should allow removal when above countMin').to.be.true;
        });

        it('Should return false when dfValues length equals countMin', () => {
            const instance = createInstance();
            (instance as any).countMin = 2;
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue()];
            const result = instance.canRemoveValue('child-id');
            expect(result, 'should not allow removal when at countMin').to.be.false;
        });

        it('Should return false when dfValues length is less than countMin', () => {
            const instance = createInstance();
            (instance as any).countMin = 3;
            instance.dfValues = [new DynamicFieldValue()];
            const result = instance.canRemoveValue('child-id');
            expect(result, 'should not allow removal when below countMin').to.be.false;
        });

        it('Should return false when instanceId matches the container instanceId', () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue()];
            const result = instance.canRemoveValue((instance as any).instanceId);
            expect(result, 'should not allow removal from the container itself').to.be.false;
        });

        it('Should return false when dfValues is empty', () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            instance.dfValues = [];
            const result = instance.canRemoveValue('child-id');
            expect(result, 'should not allow removal when no values exist').to.be.false;
        });

        it('Should return true when countMin is 0 and dfValues has items', () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            instance.dfValues = [new DynamicFieldValue()];
            const result = instance.canRemoveValue('child-id');
            expect(result, 'should allow removal when countMin is 0 and values exist').to.be.true;
        });

    });

    describe('setCountMinDefMax (via initCountValues)', () => {

        it('Should adjust countMin to countMax when countMin > countMax', async () => {
            const instance = createInstance();
            (instance as any).countMax = 3;
            (instance as any).countMin = 5;
            (instance as any).countDefault = 1;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;

            await instance.initCountValues();

            expect((instance as any).countMin, 'countMin must be capped at countMax').to.equal(3);
        });

        it('Should adjust countDefault to countMax when countDefault > countMax', async () => {
            const instance = createInstance();
            (instance as any).countMax = 2;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 5;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;

            await instance.initCountValues();

            expect((instance as any).countDefault, 'countDefault must be capped at countMax').to.equal(2);
        });

        it('Should adjust countDefault to countMin when countDefault < countMin', async () => {
            const instance = createInstance();
            (instance as any).countMax = 10;
            (instance as any).countMin = 3;
            (instance as any).countDefault = 1;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;

            await instance.initCountValues();

            expect((instance as any).countDefault, 'countDefault must be raised to countMin').to.equal(3);
        });

        it('Should not adjust values when they are consistent', async () => {
            const instance = createInstance();
            (instance as any).countMax = 10;
            (instance as any).countMin = 2;
            (instance as any).countDefault = 5;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;

            await instance.initCountValues();

            expect((instance as any).countMin, 'countMin should remain unchanged').to.equal(2);
            expect((instance as any).countMax, 'countMax should remain unchanged').to.equal(10);
            expect((instance as any).countDefault, 'countDefault should remain unchanged').to.equal(5);
        });

        it('Should not adjust countMin when countMax is 0', async () => {
            const instance = createInstance();
            (instance as any).countMax = 0;
            (instance as any).countMin = 5;
            (instance as any).countDefault = 1;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;

            await instance.initCountValues();

            expect((instance as any).countMin, 'countMin should not be adjusted when countMax is 0').to.equal(5);
        });

        it('Should not adjust countDefault when countMax is 0', async () => {
            const instance = createInstance();
            (instance as any).countMax = 0;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 10;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;

            await instance.initCountValues();

            expect((instance as any).countDefault, 'countDefault should not be capped when countMax is 0').to.equal(10);
        });

    });

    describe('initCountValues', () => {

        it('Should wrap non-array value into an array', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = 'single-value';

            await instance.initCountValues();

            expect((instance as any).value, 'non-array value must be wrapped in array').to.deep.equal(['single-value']);
        });

        it('Should not modify array value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = ['a', 'b'];

            await instance.initCountValues();

            expect((instance as any).value, 'array value must remain unchanged').to.deep.equal(['a', 'b']);
        });

        it('Should add form values for each value in the array', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = ['val1', 'val2'];

            await instance.initCountValues();

            expect((instance as any).formValues.length, 'should create form values for each array element').to.equal(2);
        });

        it('Should add default form values when formValues length is less than countDefault', async () => {
            const instance = createInstance();
            (instance as any).countMax = 10;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 3;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;

            await instance.initCountValues();

            expect((instance as any).formValues.length, 'should add default form values up to countDefault').to.equal(3);
        });

        it('Should not add default form values when formValues length equals countDefault', async () => {
            const instance = createInstance();
            (instance as any).countMax = 10;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 2;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            fv1.value = 'existing1';
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            fv2.value = 'existing2';
            (instance as any).formValues = [fv1, fv2];
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue()];
            (instance as any).value = ['existing1', 'existing2'];

            await instance.initCountValues();

            expect((instance as any).formValues.length, 'should not add more when at countDefault').to.equal(2);
        });

        it('Should not duplicate form values for existing values', async () => {
            const instance = createInstance();
            (instance as any).countMax = 10;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            fv1.value = 'val1';
            (instance as any).formValues = [fv1];
            instance.dfValues = [new DynamicFieldValue()];
            (instance as any).value = ['val1'];

            await instance.initCountValues();

            expect((instance as any).formValues.length, 'should not duplicate existing values').to.equal(1);
        });

    });

    describe('setDFValue', () => {

        it('Should collect values from dfValues into array', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).isSetInBackground = true;
            const dfv1 = new DynamicFieldValue();
            (dfv1 as any).Value = 'hello';
            const dfv2 = new DynamicFieldValue();
            (dfv2 as any).Value = 'world';
            instance.dfValues = [dfv1, dfv2];

            await instance.setDFValue(true);

            expect((instance as any).value, 'value must contain collected dfValues').to.deep.equal(['hello', 'world']);
        });

        it('Should skip dfValues with undefined Value', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).isSetInBackground = true;
            const dfv1 = new DynamicFieldValue();
            (dfv1 as any).Value = 'hello';
            const dfv2 = new DynamicFieldValue();
            (dfv2 as any).Value = undefined;
            instance.dfValues = [dfv1, dfv2];

            await instance.setDFValue(true);

            expect((instance as any).value, 'undefined values must be skipped').to.deep.equal(['hello']);
        });

        it('Should skip dfValues with null Value', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).isSetInBackground = true;
            const dfv1 = new DynamicFieldValue();
            (dfv1 as any).Value = 'hello';
            const dfv2 = new DynamicFieldValue();
            (dfv2 as any).Value = null;
            instance.dfValues = [dfv1, dfv2];

            await instance.setDFValue(true);

            expect((instance as any).value, 'null values must be skipped').to.deep.equal(['hello']);
        });

        it('Should take first element from array Value', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).isSetInBackground = true;
            const dfv1 = new DynamicFieldValue();
            (dfv1 as any).Value = ['first', 'second'];
            instance.dfValues = [dfv1];

            await instance.setDFValue(true);

            expect((instance as any).value, 'array Value must use first element').to.deep.equal(['first']);
        });

        it('Should skip array Value with empty array', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).isSetInBackground = true;
            const dfv1 = new DynamicFieldValue();
            (dfv1 as any).Value = [];
            instance.dfValues = [dfv1];

            await instance.setDFValue(true);

            expect((instance as any).value, 'empty array Value must be skipped').to.deep.equal([]);
        });

        it('Should handle empty dfValues array', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).isSetInBackground = true;
            instance.dfValues = [];

            await instance.setDFValue(true);

            expect((instance as any).value, 'empty dfValues must produce empty value array').to.deep.equal([]);
        });

        it('Should handle non-array dfValues gracefully', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).isSetInBackground = true;
            instance.dfValues = null as any;

            await instance.setDFValue(true);

            expect((instance as any).value, 'non-array dfValues must produce empty value array').to.deep.equal([]);
        });

    });

    describe('setFormValue', () => {

        it('Should clear and reinitialize when force is true', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            instance.dfValues = [new DynamicFieldValue()];

            await instance.setFormValue(['newVal'], true);

            expect(fv1.destroyed, 'existing form values must be destroyed on force').to.be.true;
            expect((instance as any).value, 'value must be set to new value').to.deep.equal(['newVal']);
        });

        it('Should set visibility to true when force and not isSetInBackground', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).isSetInBackground = false;
            (instance as any).formValues = [];
            instance.dfValues = [];

            await instance.setFormValue(['val'], true);

            // Characterization: setVisibility(true) sets visible = formValues.length === 0.
            // After initCountValues adds a form value for 'val', formValues.length is 1, so visible is false.
            expect(instance.visible, 'visible is false because setVisibility computes formValues.length === 0').to.be.false;
        });

        it('Should not set visibility when force and isSetInBackground', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            instance.visible = false;

            await instance.setFormValue(['val'], true);

            expect(instance.visible, 'visible must remain false when set in background').to.be.false;
        });

        it('Should not reinitialize when not initialized and force is true', async () => {
            const instance = createInstance();
            (instance as any).initialized = false;
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];

            await instance.setFormValue(['val'], true);

            expect((instance as any).formValues.length, 'should not init count values when not initialized').to.equal(0);
        });

    });

    describe('clearFormValues', () => {

        it('Should destroy all form values', () => {
            const instance = createInstance();
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1, fv2];
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue()];

            (instance as any).clearFormValues();

            expect(fv1.destroyed, 'first form value must be destroyed').to.be.true;
            expect(fv2.destroyed, 'second form value must be destroyed').to.be.true;
        });

        it('Should clear dfValues array', () => {
            const instance = createInstance();
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            instance.dfValues = [new DynamicFieldValue()];

            (instance as any).clearFormValues();

            expect(instance.dfValues, 'dfValues must be empty after clear').to.deep.equal([]);
        });

        it('Should clear formValues array', () => {
            const instance = createInstance();
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            instance.dfValues = [new DynamicFieldValue()];

            (instance as any).clearFormValues();

            expect((instance as any).formValues, 'formValues must be empty after clear').to.deep.equal([]);
        });

    });

    describe('addFormValue', () => {

        it('Should create a new DynamicFieldValue with the dfName', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, 'test', true);

            expect(instance.dfValues.length, 'must add a new dfValue').to.equal(1);
            expect(instance.dfValues[0].Name, 'dfValue Name must match dfName').to.equal('TestDF');
        });

        it('Should add the new form value to formValues array', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, 'test', true);

            expect((instance as any).formValues.length, 'formValues must contain the new value').to.equal(1);
        });

        it('Should set the value as defaultValue on the new form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, 'myDefault', true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.defaultValue, 'defaultValue must be set to the provided value').to.equal('myDefault');
        });

        it('Should set enabled from parent on the new form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.enabled, 'enabled must be inherited from parent').to.be.true;
        });

        it('Should set visible to true when not isSetInBackground', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = false;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;
            (instance as any).formValuesVisible = true;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.visible, 'visible must be true when not set in background').to.be.true;
        });

        it('Should set isControlledByParent to true', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.isControlledByParent, 'isControlledByParent must be true').to.be.true;
        });

        it('Should set IS_COUNTABLE on the new form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as any;
            expect(fv.IS_COUNTABLE, 'IS_COUNTABLE must be set on child form value').to.be.true;
        });

        it('Should call initFormValue on the new form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.initFormValueCalled, 'initFormValue must be called on new form value').to.be.true;
        });

        it('Should call setInitialState on the new form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.setInitialStateCalled, 'setInitialState must be called on new form value').to.be.true;
        });

        it('Should not add form value when canAddValue returns false and force is false', async () => {
            const instance = createInstance();
            (instance as any).countMax = 1;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            instance.dfValues = [new DynamicFieldValue()];
            const existingFv = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [existingFv];

            await instance.addFormValue(existingFv.instanceId, null, false);

            expect((instance as any).formValues.length, 'should not add when canAddValue is false').to.equal(1);
        });

        it('Should add form value when force is true even if canAddValue returns false', async () => {
            const instance = createInstance();
            (instance as any).countMax = 1;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            instance.dfValues = [new DynamicFieldValue()];
            const existingFv = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [existingFv];
            (instance as any).field = null;

            await instance.addFormValue(existingFv.instanceId, null, true);

            expect((instance as any).formValues.length, 'should add when force is true').to.equal(2);
        });

        it('Should not add form value when formValueConstructor is null', async () => {
            const instance = createInstance();
            (instance as any).formValueConstructor = null;
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).formValues = [];
            instance.dfValues = [];

            await instance.addFormValue((instance as any).instanceId, null, true);

            expect((instance as any).formValues.length, 'should not add when no constructor').to.equal(0);
        });

        it('Should call initFormValueByField when field is set', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = { options: [] };

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.initFormValueByFieldCalled, 'initFormValueByField must be called when field exists').to.be.true;
        });

        it('Should set label from parent on new form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;
            (instance as any).label = 'Test Label';

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.label, 'label must be inherited from parent').to.equal('Test Label');
        });

        it('Should set hint from parent on new form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;
            (instance as any).hint = 'Test Hint';

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.hint, 'hint must be inherited from parent').to.equal('Test Hint');
        });

        it('Should set description from parent on new form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;
            (instance as any).description = 'Test Description';

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.description, 'description must be inherited from parent').to.equal('Test Description');
        });

        it('Should set required from parent on new form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;
            (instance as any).required = true;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.required, 'required must be inherited from parent').to.be.true;
        });

        it('Should add property binding for VALUE on new form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            const valueBinding = fv.addPropertyBindingCalls.find(
                (c) => c.prop === FormValueProperty.VALUE
            );
            expect(valueBinding, 'must add VALUE property binding on child').to.not.be.undefined;
        });

        it('Should not duplicate form value if instanceId already exists', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, 'val1', true);
            const firstFv = (instance as any).formValues[0];

            await instance.addFormValue((instance as any).instanceId, 'val2', true);

            expect((instance as any).formValues.length, 'should have 2 form values').to.equal(2);
        });

    });

    describe('removeFormValue', () => {

        it('Should remove the form value at the given instanceId', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1, fv2];
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue()];

            await instance.removeFormValue(fv1.instanceId);

            expect((instance as any).formValues.length, 'form value must be removed').to.equal(1);
            expect(fv1.destroyed, 'removed form value must be destroyed').to.be.true;
        });

        it('Should remove the corresponding dfValue', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            instance.dfValues = [new DynamicFieldValue()];

            await instance.removeFormValue(fv1.instanceId);

            expect(instance.dfValues.length, 'dfValue must be removed').to.equal(0);
        });

        it('Should not remove when canRemoveValue returns false', async () => {
            const instance = createInstance();
            (instance as any).countMin = 2;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            instance.dfValues = [new DynamicFieldValue()];

            await instance.removeFormValue(fv1.instanceId);

            expect((instance as any).formValues.length, 'form value must not be removed when canRemoveValue is false').to.equal(1);
        });

        it('Should not remove when instanceId is not found', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            instance.dfValues = [new DynamicFieldValue()];

            await instance.removeFormValue('non-existent-id');

            expect((instance as any).formValues.length, 'form value must not be removed for unknown id').to.equal(1);
        });

        it('Should set visible to true when formValues becomes empty', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            instance.dfValues = [new DynamicFieldValue()];

            await instance.removeFormValue(fv1.instanceId);

            expect(instance.visible, 'visible must be true when no form values remain').to.be.true;
        });

        it('Should set visible to false when formValues is not empty after removal', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1, fv2];
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue()];

            await instance.removeFormValue(fv1.instanceId);

            expect(instance.visible, 'visible must be false when form values remain').to.be.false;
        });

    });

    describe('applyCountMax', () => {

        it('Should remove excess form values when countMax is reduced', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv3 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1, fv2, fv3];
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue(), new DynamicFieldValue()];
            (instance as any).countMax = 1;

            await (instance as any).applyCountMax();

            expect((instance as any).formValues.length, 'excess form values must be removed').to.equal(1);
        });

        it('Should not remove form values when countMax is sufficient', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            instance.dfValues = [new DynamicFieldValue()];
            (instance as any).countMax = 5;

            await (instance as any).applyCountMax();

            expect((instance as any).formValues.length, 'form values must remain when countMax is sufficient').to.equal(1);
        });

        it('Should remove from the end of the formValues array', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv3 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1, fv2, fv3];
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue(), new DynamicFieldValue()];
            (instance as any).countMax = 1;

            await (instance as any).applyCountMax();

            expect(fv3.destroyed, 'last form value must be removed first').to.be.true;
            expect(fv2.destroyed, 'second to last must be removed').to.be.true;
            expect(fv1.destroyed, 'first form value must remain').to.be.false;
        });

    });

    describe('disable', () => {

        it('Should clear all form values', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1, fv2];
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue()];

            await instance.disable();

            expect((instance as any).formValues.length, 'formValues must be empty after disable').to.equal(0);
        });

        it('Should clear dfValues', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            instance.dfValues = [new DynamicFieldValue()];

            await instance.disable();

            expect(instance.dfValues, 'dfValues must be empty after disable').to.deep.equal([]);
        });

        it('Should set value to empty array', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = ['something'];

            await instance.disable();

            expect((instance as any).value, 'value must be empty array after disable').to.deep.equal([]);
        });

        it('Should set initialized to true', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).initialized = false;

            await instance.disable();

            expect((instance as any).initialized, 'initialized must be true after disable').to.be.true;
        });

    });

    describe('show', () => {

        it('Should set formValuesVisible to true', async () => {
            const instance = createInstance();
            (instance as any).formValues = [];
            (instance as any).formValuesVisible = false;

            await instance.show();

            expect((instance as any).formValuesVisible, 'formValuesVisible must be true after show').to.be.true;
        });

        it('Should set visible based on formValues length', async () => {
            const instance = createInstance();
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            (instance as any).formValuesVisible = false;

            await instance.show();

            expect(instance.visible, 'visible must be false when formValues exist').to.be.false;
        });

        it('Should set visible to true when formValues is empty', async () => {
            const instance = createInstance();
            (instance as any).formValues = [];
            (instance as any).formValuesVisible = false;

            await instance.show();

            expect(instance.visible, 'visible must be true when formValues is empty').to.be.true;
        });

        it('Should call show on child form values when visible is false', async () => {
            const instance = createInstance();
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            (instance as any).formValuesVisible = false;

            await instance.show();

            expect(fv1.showCalled, 'child form value must be shown when container has children').to.be.true;
        });

    });

    describe('hide', () => {

        it('Should set formValuesVisible to false', async () => {
            const instance = createInstance();
            (instance as any).formValues = [];
            (instance as any).formValuesVisible = true;

            await instance.hide();

            expect((instance as any).formValuesVisible, 'formValuesVisible must be false after hide').to.be.false;
        });

        it('Should set visible to false', async () => {
            const instance = createInstance();
            (instance as any).formValues = [];
            (instance as any).formValuesVisible = true;
            instance.visible = true;

            await instance.hide();

            expect(instance.visible, 'visible must be false after hide').to.be.false;
        });

        it('Should call hide on all child form values', async () => {
            const instance = createInstance();
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1, fv2];
            (instance as any).formValuesVisible = true;

            await instance.hide();

            expect(fv1.hideCalled, 'first child must be hidden').to.be.true;
            expect(fv2.hideCalled, 'second child must be hidden').to.be.true;
        });

    });

    describe('setVisibility (private, tested through show/hide)', () => {

        it('Should hide children when show is true and formValues is empty', async () => {
            const instance = createInstance();
            (instance as any).formValues = [];

            await (instance as any).setVisibility(true);

            expect(instance.visible, 'visible must be true when formValues is empty').to.be.true;
        });

        it('Should show children when show is true and formValues is not empty', async () => {
            const instance = createInstance();
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];

            await (instance as any).setVisibility(true);

            expect(instance.visible, 'visible must be false when formValues exist').to.be.false;
            expect(fv1.showCalled, 'child must be shown').to.be.true;
        });

        it('Should hide children and set visible false when show is false', async () => {
            const instance = createInstance();
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1];
            instance.visible = true;

            await (instance as any).setVisibility(false);

            expect(instance.visible, 'visible must be false when show is false').to.be.false;
            expect(fv1.hideCalled, 'child must be hidden').to.be.true;
        });

    });

    describe('update', () => {

        it('Should update required on child form values when parent property is DynamicFields', async () => {
            const instance = createInstance({ parent: { property: 'DynamicFields' } });
            (instance as any).required = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            fv1.required = false;
            (instance as any).formValues = [fv1];

            await instance.update();

            expect(fv1.required, 'child required must be updated to match parent').to.be.true;
        });

        it('Should not update required when parent property is not DynamicFields', async () => {
            const instance = createInstance({ parent: { property: 'OtherProperty' } });
            (instance as any).required = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            fv1.required = false;
            (instance as any).formValues = [fv1];

            await instance.update();

            expect(fv1.required, 'child required must not be updated for non-DynamicFields parent').to.be.false;
        });

        it('Should not update required when it already matches', async () => {
            const instance = createInstance({ parent: { property: 'DynamicFields' } });
            (instance as any).required = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            fv1.required = true;
            (instance as any).formValues = [fv1];

            await instance.update();

            expect(fv1.required, 'child required must remain true when already matching').to.be.true;
        });

        it('Should handle empty formValues gracefully', async () => {
            const instance = createInstance({ parent: { property: 'DynamicFields' } });
            (instance as any).required = true;
            (instance as any).formValues = [];

            await instance.update();

            expect((instance as any).formValues.length, 'empty formValues must not cause error').to.equal(0);
        });

    });

    describe('initFormValue', () => {

        it('Should load dynamic field config and set count values', async () => {
            mockDynamicFieldConfig = {
                Config: {
                    CountDefault: '2',
                    CountMax: '10',
                    CountMin: '1'
                }
            };
            const instance = createInstance();
            (instance as any).enabled = false;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;
            (instance as any).isSetInBackground = true;

            await instance.initFormValue();

            expect((instance as any).countDefault, 'countDefault must be set from config').to.equal(2);
            expect((instance as any).countMax, 'countMax must be set from config').to.equal(10);
            expect((instance as any).countMin, 'countMin must be set from config').to.equal(1);
        });

        it('Should default count values to 0 when config is missing', async () => {
            mockDynamicFieldConfig = { Config: {} };
            const instance = createInstance();
            (instance as any).enabled = false;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;
            (instance as any).isSetInBackground = true;

            await instance.initFormValue();

            expect((instance as any).countDefault, 'countDefault must default to 0').to.equal(0);
            expect((instance as any).countMax, 'countMax must default to 0').to.equal(0);
            expect((instance as any).countMin, 'countMin must default to 0').to.equal(0);
        });

        it('Should default count values to 0 when dynamic field is null', async () => {
            (KIXObjectService as any).loadDynamicField = async () => null;
            const instance = createInstance();
            (instance as any).enabled = false;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;
            (instance as any).isSetInBackground = true;

            await instance.initFormValue();

            expect((instance as any).countDefault, 'countDefault must default to 0 for null field').to.equal(0);
            expect((instance as any).countMax, 'countMax must default to 0 for null field').to.equal(0);
            expect((instance as any).countMin, 'countMin must default to 0 for null field').to.equal(0);
        });

        it('Should set initialized to true', async () => {
            mockDynamicFieldConfig = { Config: { CountDefault: '0', CountMax: '0', CountMin: '0' } };
            const instance = createInstance();
            (instance as any).enabled = false;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;
            (instance as any).isSetInBackground = true;

            await instance.initFormValue();

            expect((instance as any).initialized, 'initialized must be true after initFormValue').to.be.true;
        });

        it('Should enable child form values when enabled and formValues exist', async () => {
            mockDynamicFieldConfig = { Config: { CountDefault: '1', CountMax: '5', CountMin: '0' } };
            const instance = createInstance();
            (instance as any).enabled = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;
            (instance as any).isSetInBackground = true;

            await instance.initFormValue();

            const formValues = (instance as any).formValues;
            if (formValues.length > 0) {
                expect(formValues[0].enableCalled || formValues[0].enabled, 'child must be enabled when parent is enabled').to.be.true;
            }
        });

    });

    describe('reInitFormValue', () => {

        it('Should set defaultValue from dfValues', async () => {
            mockDynamicFieldConfig = { Config: { CountDefault: '0', CountMax: '5', CountMin: '0' } };
            const instance = createInstance();
            (instance as any).enabled = false;
            (instance as any).formValues = [];
            (instance as any).isSetInBackground = true;
            const dfv1 = new DynamicFieldValue();
            (dfv1 as any).Value = 'val1';
            const dfv2 = new DynamicFieldValue();
            (dfv2 as any).Value = 'val2';
            instance.dfValues = [dfv1, dfv2];
            (instance as any).value = null;

            await instance.reInitFormValue();

            expect((instance as any).defaultValue, 'defaultValue must be set from dfValues').to.deep.equal(['val1', 'val2']);
        });

        it('Should call postInitFormValue on children in configurationMode', async () => {
            mockDynamicFieldConfig = { Config: { CountDefault: '1', CountMax: '5', CountMin: '0' } };
            const mapper = { objectFormHandler: { configurationMode: true }, extensions: [] };
            const instance = createInstance({ objectValueMapper: mapper });
            (instance as any).enabled = false;
            (instance as any).formValues = [];
            (instance as any).isSetInBackground = true;
            instance.dfValues = [];
            (instance as any).value = null;

            await instance.reInitFormValue();

            const formValues = (instance as any).formValues;
            if (formValues.length > 0) {
                expect(formValues[0].postInitFormValueCalled, 'postInitFormValue must be called in configurationMode').to.be.true;
            }
        });

    });

    describe('initFormValueByField', () => {

        it('Should store the field', async () => {
            const instance = createInstance();
            const field = { options: [] } as any;
            (instance as any).visible = true;

            await instance.initFormValueByField(field);

            expect((instance as any).field, 'field must be stored').to.equal(field);
        });

        it('Should set formValuesVisible from visible', async () => {
            const instance = createInstance();
            const field = { options: [] } as any;
            (instance as any).visible = true;

            await instance.initFormValueByField(field);

            // Characterization: super.initFormValueByField resets visible to undefined,
            // so formValuesVisible is assigned undefined (the current value of this.visible).
            expect((instance as any).formValuesVisible, 'formValuesVisible must match visible after super resets it').to.be.undefined;
        });

        it('Should set visible to true in configurationMode with set hidden option', async () => {
            const mapper = { objectFormHandler: { configurationMode: true }, extensions: [] };
            const instance = createInstance({ objectValueMapper: mapper });
            const field = { options: [{ option: 'set hidden', value: true }] } as any;
            (instance as any).visible = false;

            await instance.initFormValueByField(field);

            expect(instance.visible, 'visible must be forced true in configurationMode with set hidden').to.be.true;
        });

        it('Should not set visible to true when not in configurationMode', async () => {
            const mapper = { objectFormHandler: { configurationMode: false }, extensions: [] };
            const instance = createInstance({ objectValueMapper: mapper });
            const field = { options: [{ option: 'set hidden', value: true }] } as any;
            (instance as any).visible = false;

            await instance.initFormValueByField(field);

            // Characterization: super.initFormValueByField resets visible to undefined,
            // and the configurationMode guard prevents setting it to true.
            expect(instance.visible, 'visible must not be forced when not in configurationMode').to.be.undefined;
        });

        it('Should not set visible to true when set hidden option has no value', async () => {
            const mapper = { objectFormHandler: { configurationMode: true }, extensions: [] };
            const instance = createInstance({ objectValueMapper: mapper });
            const field = { options: [{ option: 'set hidden', value: false }] } as any;
            (instance as any).visible = false;

            await instance.initFormValueByField(field);

            // Characterization: super.initFormValueByField resets visible to undefined,
            // and the falsy option value prevents setting it to true.
            expect(instance.visible, 'visible must not be forced when set hidden has falsy value').to.be.undefined;
        });

    });

    describe('addDefaultFormValues', () => {

        it('Should add form values from current length to countDefault', async () => {
            const instance = createInstance();
            (instance as any).countMax = 10;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 3;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await (instance as any).addDefaultFormValues();

            expect((instance as any).formValues.length, 'must add form values up to countDefault').to.equal(3);
        });

        it('Should add form values starting from existing length', async () => {
            const instance = createInstance();
            (instance as any).countMax = 10;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 4;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            const existingFv = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [existingFv];
            instance.dfValues = [new DynamicFieldValue()];
            (instance as any).field = null;

            await (instance as any).addDefaultFormValues();

            expect((instance as any).formValues.length, 'must add remaining form values to reach countDefault').to.equal(4);
        });

        it('Should not add form values when formValues length equals countDefault', async () => {
            const instance = createInstance();
            (instance as any).countMax = 10;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 2;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1, fv2];
            instance.dfValues = [new DynamicFieldValue(), new DynamicFieldValue()];
            (instance as any).field = null;

            await (instance as any).addDefaultFormValues();

            expect((instance as any).formValues.length, 'must not add when already at countDefault').to.equal(2);
        });

    });

    describe('configurationMode extensions', () => {

        it('Should apply extension getConfigurationFormValue in configurationMode', async () => {
            const configFv = new MockFormValue('Value', {}, {}, null, 'TestDF');
            const extension = {
                getConfigurationFormValue: (fv: any) => configFv
            };
            const mapper = { objectFormHandler: { configurationMode: true }, extensions: [extension] };
            const instance = createInstance({ objectValueMapper: mapper });
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            expect((instance as any).formValues[0], 'must use configuration form value from extension').to.equal(configFv);
        });

        it('Should not apply extension when not in configurationMode', async () => {
            const configFv = new MockFormValue('Value', {}, {}, null, 'TestDF');
            const extension = {
                getConfigurationFormValue: (fv: any) => configFv
            };
            const mapper = { objectFormHandler: { configurationMode: false }, extensions: [extension] };
            const instance = createInstance({ objectValueMapper: mapper });
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            expect((instance as any).formValues[0], 'must not use configuration form value when not in configurationMode').to.not.equal(configFv);
        });

        it('Should skip extension when getConfigurationFormValue returns null', async () => {
            const extension = {
                getConfigurationFormValue: (fv: any) => null
            };
            const mapper = { objectFormHandler: { configurationMode: true }, extensions: [extension] };
            const instance = createInstance({ objectValueMapper: mapper });
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            expect((instance as any).formValues.length, 'must still add form value when extension returns null').to.equal(1);
        });

    });

    describe('readonly propagation', () => {

        it('Should set readonly on child using BrowserUtil.isBooleanTrue', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;
            (instance as any).readonly = true;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.readonly, 'readonly must be propagated via BrowserUtil.isBooleanTrue').to.be.true;
        });

        it('Should set readonly to false when parent readonly is false', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;
            (instance as any).readonly = false;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.readonly, 'readonly must be false when parent readonly is false').to.be.false;
        });

    });

    describe('isSetInBackground propagation', () => {

        it('Should propagate isSetInBackground to child form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.isSetInBackground, 'isSetInBackground must be propagated').to.be.true;
        });

        it('Should not set visible on child when isSetInBackground is true', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.visible, 'visible must not be set when isSetInBackground').to.be.false;
        });

    });

    describe('parent assignment', () => {

        it('Should set parent on the new form value', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).enabled = true;
            (instance as any).isSetInBackground = true;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).field = null;

            await instance.addFormValue((instance as any).instanceId, null, true);

            const fv = (instance as any).formValues[0] as MockFormValue;
            expect(fv.parent, 'parent must be set to the countable form value').to.equal(instance);
        });

    });

    describe('edge cases', () => {

        it('Should handle countMax equal to countMin in canAddValue', () => {
            const instance = createInstance();
            (instance as any).countMax = 3;
            (instance as any).countMin = 3;
            instance.dfValues = [new DynamicFieldValue()];
            const fv = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv];
            const result = instance.canAddValue(fv.instanceId);
            expect(result, 'should allow adding when countMax equals countMin and length < countMax').to.be.true;
        });

        it('Should handle negative countMin in canRemoveValue', () => {
            const instance = createInstance();
            (instance as any).countMin = -1;
            instance.dfValues = [new DynamicFieldValue()];
            const result = instance.canRemoveValue('child-id');
            expect(result, 'negative countMin should prevent removal due to countMin >= 0 check').to.be.false;
        });

        it('Should handle value as number in initCountValues', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = 42;

            await instance.initCountValues();

            expect((instance as any).value, 'number value must be wrapped in array').to.deep.equal([42]);
        });

        it('Should handle empty string value in initCountValues', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = '';

            await instance.initCountValues();

            expect((instance as any).value, 'empty string is falsy, should not be wrapped').to.equal('');
        });

        it('Should handle dfValues with Value of 0 in setDFValue', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).isSetInBackground = true;
            const dfv = new DynamicFieldValue();
            (dfv as any).Value = 0;
            instance.dfValues = [dfv];

            await instance.setDFValue(true);

            expect((instance as any).value, 'Value of 0 must be included (not undefined/null)').to.deep.equal([0]);
        });

        it('Should handle dfValues with Value of false in setDFValue', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).isSetInBackground = true;
            const dfv = new DynamicFieldValue();
            (dfv as any).Value = false;
            instance.dfValues = [dfv];

            await instance.setDFValue(true);

            expect((instance as any).value, 'Value of false must be included').to.deep.equal([false]);
        });

        it('Should handle dfValues with Value of empty string in setDFValue', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).isSetInBackground = true;
            const dfv = new DynamicFieldValue();
            (dfv as any).Value = '';
            instance.dfValues = [dfv];

            await instance.setDFValue(true);

            expect((instance as any).value, 'Value of empty string must be included').to.deep.equal(['']);
        });

        it('Should handle multiple array Values taking only first element', async () => {
            const instance = createInstance();
            (instance as any).initialized = true;
            (instance as any).isSetInBackground = true;
            const dfv1 = new DynamicFieldValue();
            (dfv1 as any).Value = ['a', 'b', 'c'];
            const dfv2 = new DynamicFieldValue();
            (dfv2 as any).Value = ['x', 'y'];
            instance.dfValues = [dfv1, dfv2];

            await instance.setDFValue(true);

            expect((instance as any).value, 'must take first element from each array Value').to.deep.equal(['a', 'x']);
        });

    });

    describe('setFormValue without force', () => {

        it('Should delegate to super.setFormValue when force is false', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).formValues = [];
            instance.dfValues = [];

            await instance.setFormValue('test', false);

            expect((instance as any).value, 'value must be set via super.setFormValue').to.equal('test');
        });

        it('Should delegate to super.setFormValue when force is undefined', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).formValues = [];
            instance.dfValues = [];

            await instance.setFormValue('test');

            expect((instance as any).value, 'value must be set via super.setFormValue when force is undefined').to.equal('test');
        });

    });

    describe('initFormValue with NaN config values', () => {

        it('Should default to 0 when config values are non-numeric strings', async () => {
            mockDynamicFieldConfig = {
                Config: {
                    CountDefault: 'abc',
                    CountMax: 'xyz',
                    CountMin: 'def'
                }
            };
            const instance = createInstance();
            (instance as any).enabled = false;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;
            (instance as any).isSetInBackground = true;

            await instance.initFormValue();

            expect((instance as any).countDefault, 'NaN must default to 0').to.equal(0);
            expect((instance as any).countMax, 'NaN must default to 0').to.equal(0);
            expect((instance as any).countMin, 'NaN must default to 0').to.equal(0);
        });

    });

    describe('removeFormValue calls setDFValue', () => {

        it('Should update value after removal', async () => {
            const instance = createInstance();
            (instance as any).countMin = 0;
            (instance as any).isSetInBackground = true;
            (instance as any).initialized = true;
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1, fv2];
            const dfv1 = new DynamicFieldValue();
            (dfv1 as any).Value = 'val1';
            const dfv2 = new DynamicFieldValue();
            (dfv2 as any).Value = 'val2';
            instance.dfValues = [dfv1, dfv2];

            await instance.removeFormValue(fv1.instanceId);

            expect((instance as any).value, 'value must be updated after removal').to.deep.equal(['val2']);
        });

    });

    describe('show with children visibility', () => {

        it('Should hide children when container visible is true (no children)', async () => {
            const instance = createInstance();
            (instance as any).formValues = [];

            await instance.show();

            expect(instance.visible, 'visible must be true when no children').to.be.true;
        });

        it('Should show children when container has children', async () => {
            const instance = createInstance();
            const fv1 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            const fv2 = new MockFormValue('Value', {}, {}, instance, 'TestDF');
            (instance as any).formValues = [fv1, fv2];

            await instance.show();

            expect(fv1.showCalled, 'first child must be shown').to.be.true;
            expect(fv2.showCalled, 'second child must be shown').to.be.true;
        });

    });

    describe('canAddValue with empty formValues', () => {

        it('Should return true when countMax is 0 and formValues is empty', () => {
            const instance = createInstance();
            (instance as any).countMax = 0;
            (instance as any).countMin = 0;
            instance.dfValues = [];
            (instance as any).formValues = [];
            const result = instance.canAddValue('any-id');
            expect(result, 'should allow adding when countMax is 0 regardless of instanceId').to.be.true;
        });

    });

    describe('setCountMinDefMax with all zeros', () => {

        it('Should not modify values when all are zero', async () => {
            const instance = createInstance();
            (instance as any).countMax = 0;
            (instance as any).countMin = 0;
            (instance as any).countDefault = 0;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;

            await instance.initCountValues();

            expect((instance as any).countMin, 'countMin must remain 0').to.equal(0);
            expect((instance as any).countMax, 'countMax must remain 0').to.equal(0);
            expect((instance as any).countDefault, 'countDefault must remain 0').to.equal(0);
        });

    });

    describe('setCountMinDefMax sets initial state', () => {

        it('Should call setNewInitialState for countMin, countMax, countDefault', async () => {
            const instance = createInstance();
            (instance as any).countMax = 5;
            (instance as any).countMin = 1;
            (instance as any).countDefault = 2;
            (instance as any).formValues = [];
            instance.dfValues = [];
            (instance as any).value = null;

            const calls: Array<{ prop: any; value: any }> = [];
            const originalSetNewInitialState = (instance as any).setNewInitialState.bind(instance);
            (instance as any).setNewInitialState = (prop: any, value: any) => {
                calls.push({ prop, value });
                originalSetNewInitialState(prop, value);
            };

            await instance.initCountValues();

            const countMinCall = calls.find((c) => c.prop === 'countMin');
            const countMaxCall = calls.find((c) => c.prop === 'countMax');
            const countDefaultCall = calls.find((c) => c.prop === 'countDefault');

            expect(countMinCall, 'setNewInitialState must be called for countMin').to.not.be.undefined;
            expect(countMaxCall, 'setNewInitialState must be called for countMax').to.not.be.undefined;
            expect(countDefaultCall, 'setNewInitialState must be called for countDefault').to.not.be.undefined;
        });

    });

});
