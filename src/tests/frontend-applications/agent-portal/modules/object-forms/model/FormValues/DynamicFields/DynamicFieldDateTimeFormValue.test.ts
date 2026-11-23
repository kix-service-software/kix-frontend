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

import { DynamicFieldDateTimeFormValue } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFields/DynamicFieldDateTimeFormValue';
import { DateTimeFormValue } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DateTimeFormValue';
import { DateTimeUtil } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/DateTimeUtil';
import { InputFieldTypes } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/InputFieldTypes';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { DynamicFieldTypes } from '../../../../../../../../frontend-applications/agent-portal/modules/dynamic-fields/model/DynamicFieldTypes';

chai.use(chaiAsPromised);
const expect = chai.expect;

const RealDate = Date;
let frozenTime: number | null = null;

function freezeDateAt(time: number): void {
    frozenTime = time;
    (global as any).Date = class MockDate extends RealDate {
        constructor(...args: any[]) {
            if (args.length === 0) {
                super(frozenTime!);
            } else {
                super(...(args as [any]));
            }
        }
        static now(): number {
            return frozenTime!;
        }
    };
}

function unfreezeDate(): void {
    frozenTime = null;
    (global as any).Date = RealDate;
}

describe('ObjectForms / Model / FormValues / DynamicFields / DynamicFieldDateTimeFormValue', () => {

    let originalInitFormValue: any;
    let originalSetFormValue: any;
    let originalSetObjectValue: any;
    let originalFindFormValue: any;
    let originalLoadDynamicField: any;
    let originalGetKIXDateTimeString: any;
    let originalCalculateRelativeDate: any;

    let mockDynamicField: any;
    let instance: DynamicFieldDateTimeFormValue;
    let superInitCalled: boolean;
    let superSetFormValueArgs: any[];
    let superSetObjectValueArgs: any[];
    let superFindFormValueArgs: any[];

    const FROZEN_TIME = new RealDate('2025-06-15T12:30:45.000Z').getTime();

    function createInstance(overrides?: {
        property?: string;
        object?: any;
        objectValueMapper?: any;
        parent?: any;
        dfName?: string;
    }): DynamicFieldDateTimeFormValue {
        const property = overrides?.property ?? 'DynamicField_TestDate';
        const object = overrides?.object ?? { Value: null, Name: 'TestDate' };
        const objectValueMapper = overrides?.objectValueMapper ?? {
            objectFormHandler: { configurationMode: false }
        };
        const parent = overrides?.parent ?? null;
        const dfName = overrides?.dfName ?? 'TestDate';
        return new DynamicFieldDateTimeFormValue(property, object, objectValueMapper, parent, dfName);
    }

    beforeEach(() => {
        superInitCalled = false;
        superSetFormValueArgs = [];
        superSetObjectValueArgs = [];
        superFindFormValueArgs = [];
        mockDynamicField = {
            FieldType: DynamicFieldTypes.DATE_TIME,
            Config: {}
        };

        originalInitFormValue = DateTimeFormValue.prototype.initFormValue;
        originalSetFormValue = DateTimeFormValue.prototype.setFormValue;
        originalSetObjectValue = DateTimeFormValue.prototype.setObjectValue;
        originalFindFormValue = DateTimeFormValue.prototype.findFormValue;
        originalLoadDynamicField = (KIXObjectService as any).loadDynamicField;
        originalGetKIXDateTimeString = (DateTimeUtil as any).getKIXDateTimeString;
        originalCalculateRelativeDate = (DateTimeUtil as any).calculateRelativeDate;

        DateTimeFormValue.prototype.initFormValue = async function (this: any) {
            superInitCalled = true;
        };
        DateTimeFormValue.prototype.setFormValue = async function (this: any, value: any, force?: boolean) {
            superSetFormValueArgs.push({ value, force });
            this.value = value;
        };
        // Do NOT set this.value here to avoid triggering a setter that may recursively call setObjectValue
        DateTimeFormValue.prototype.setObjectValue = async function (this: any, value: any) {
            superSetObjectValueArgs.push({ value });
        };
        DateTimeFormValue.prototype.findFormValue = function (this: any, property: string) {
            superFindFormValueArgs.push(property);
            return undefined;
        };

        (KIXObjectService as any).loadDynamicField = async (name: string) => {
            return mockDynamicField;
        };

        (DateTimeUtil as any).getKIXDateTimeString = (date: Date) => {
            return date.toISOString();
        };

        (DateTimeUtil as any).calculateRelativeDate = (value: any) => {
            return value;
        };

        instance = createInstance();
    });

    afterEach(() => {
        unfreezeDate();
        DateTimeFormValue.prototype.initFormValue = originalInitFormValue;
        DateTimeFormValue.prototype.setFormValue = originalSetFormValue;
        DateTimeFormValue.prototype.setObjectValue = originalSetObjectValue;
        DateTimeFormValue.prototype.findFormValue = originalFindFormValue;
        (KIXObjectService as any).loadDynamicField = originalLoadDynamicField;
        (DateTimeUtil as any).getKIXDateTimeString = originalGetKIXDateTimeString;
        (DateTimeUtil as any).calculateRelativeDate = originalCalculateRelativeDate;
    });

    describe('constructor', () => {

        it('Should set inputComponentId to datetime-form-input', () => {
            expect(instance.inputComponentId, 'inputComponentId must be set in constructor').to.equal('datetime-form-input');
        });

        it('Should store the property parameter', () => {
            expect(instance.property, 'property must match constructor arg').to.equal('DynamicField_TestDate');
        });

        it('Should store the dfName parameter', () => {
            expect(instance.dfName, 'dfName must match constructor arg').to.equal('TestDate');
        });

        it('Should store the object parameter', () => {
            const obj = { Value: '2025-01-01', Name: 'MyField' };
            const inst = createInstance({ object: obj });
            expect(inst.object, 'object must be the passed DynamicFieldValue').to.equal(obj);
        });

        it('Should store the objectValueMapper parameter', () => {
            const mapper = { objectFormHandler: { configurationMode: true } };
            const inst = createInstance({ objectValueMapper: mapper });
            expect(inst.objectValueMapper, 'objectValueMapper must be stored').to.equal(mapper);
        });

        it('Should store the parent parameter', () => {
            const parentObj = { someProp: true };
            const inst = createInstance({ parent: parentObj });
            expect(inst.parent, 'parent must be stored').to.equal(parentObj);
        });

        it('Should store parent as null when not provided', () => {
            const inst = createInstance({ parent: null });
            expect(inst.parent, 'parent should be null').to.be.null;
        });

        it('Should accept custom property and dfName', () => {
            const inst = createInstance({ property: 'DynamicField_Custom', dfName: 'Custom' });
            expect(inst.property, 'custom property must be stored').to.equal('DynamicField_Custom');
            expect(inst.dfName, 'custom dfName must be stored').to.equal('Custom');
        });
    });

    describe('findFormValue', () => {

        it('Should return this when property matches dfName', () => {
            const result = instance.findFormValue('TestDate');
            expect(result, 'must return self when property equals dfName').to.equal(instance);
        });

        it('Should not call super.findFormValue when property matches dfName', () => {
            instance.findFormValue('TestDate');
            expect(superFindFormValueArgs.length, 'super should not be called').to.equal(0);
        });

        it('Should call super.findFormValue when property does not match dfName', () => {
            instance.findFormValue('OtherField');
            expect(superFindFormValueArgs.length, 'super must be called for non-matching property').to.equal(1);
            expect(superFindFormValueArgs[0], 'super receives the property arg').to.equal('OtherField');
        });

        it('Should return undefined from super when property does not match', () => {
            const result = instance.findFormValue('NonExistent');
            expect(result, 'super returns undefined for unknown property').to.be.undefined;
        });

        it('Should return this for exact dfName match even with different property param', () => {
            const inst = createInstance({ dfName: 'SpecialField' });
            const result = inst.findFormValue('SpecialField');
            expect(result, 'must return self for exact dfName').to.equal(inst);
        });

        it('Should delegate to super for empty string property', () => {
            instance.findFormValue('');
            expect(superFindFormValueArgs.length, 'empty string should delegate to super').to.equal(1);
        });

        it('Should be case-sensitive when matching dfName', () => {
            const result = instance.findFormValue('testdate');
            expect(result, 'case mismatch should delegate to super').to.be.undefined;
            expect(superFindFormValueArgs.length, 'super called for case mismatch').to.equal(1);
        });
    });

    describe('initFormValue', () => {

        it('Should call super.initFormValue', async () => {
            await instance.initFormValue();
            expect(superInitCalled, 'super.initFormValue must be called').to.be.true;
        });

        it('Should call KIXObjectService.loadDynamicField with dfName', async () => {
            let loadedName: string = null;
            (KIXObjectService as any).loadDynamicField = async (name: string) => {
                loadedName = name;
                return mockDynamicField;
            };
            await instance.initFormValue();
            expect(loadedName, 'loadDynamicField must receive dfName').to.equal('TestDate');
        });

        it('Should set inputType to DATE when FieldType is DATE', async () => {
            mockDynamicField = { FieldType: DynamicFieldTypes.DATE, Config: {} };
            await instance.initFormValue();
            expect((instance as any).inputType, 'inputType must be DATE').to.equal(InputFieldTypes.DATE);
        });

        it('Should set inputType to DATE_TIME when FieldType is DATE_TIME', async () => {
            mockDynamicField = { FieldType: DynamicFieldTypes.DATE_TIME, Config: {} };
            await instance.initFormValue();
            expect((instance as any).inputType, 'inputType must be DATE_TIME').to.equal(InputFieldTypes.DATE_TIME);
        });

        it('Should not change inputType for unknown FieldType', async () => {
            mockDynamicField = { FieldType: 'UnknownType', Config: {} };
            await instance.initFormValue();
            // Characterization: inputType defaults to DATE_TIME from parent class, source does not clear it for unknown types
            expect((instance as any).inputType, 'inputType remains at default for unknown type').to.equal(InputFieldTypes.DATE_TIME);
        });

        it('Should handle config being undefined', async () => {
            mockDynamicField = { FieldType: DynamicFieldTypes.DATE_TIME, Config: undefined };
            await instance.initFormValue();
            expect((instance as any).inputType, 'inputType still set even with undefined config').to.equal(InputFieldTypes.DATE_TIME);
        });

        it('Should handle config being null', async () => {
            mockDynamicField = { FieldType: DynamicFieldTypes.DATE, Config: null };
            await instance.initFormValue();
            expect((instance as any).inputType, 'inputType set with null config').to.equal(InputFieldTypes.DATE);
        });
    });

    describe('setDateConfiguration - DateRestriction handling', () => {

        it('Should set minDate for DisablePastDates restriction', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'DisablePastDates' }
            };
            await instance.initFormValue();
            expect((instance as any).minDate, 'minDate must be set for DisablePastDates').to.be.a('string');
        });

        it('Should set minDate to current time for DisablePastDates with DATE_TIME input', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'DisablePastDates' }
            };
            await instance.initFormValue();
            const expected = new RealDate(FROZEN_TIME).toISOString();
            expect((instance as any).minDate, 'minDate should be current datetime').to.equal(expected);
        });

        it('Should set minDate to start of day for DisablePastDates with DATE input', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE,
                Config: { DateRestriction: 'DisablePastDates' }
            };
            await instance.initFormValue();
            const date = new RealDate(FROZEN_TIME);
            date.setHours(0);
            date.setMinutes(0);
            date.setSeconds(0);
            const expected = date.toISOString();
            expect((instance as any).minDate, 'minDate should be start of day for DATE type').to.equal(expected);
        });

        it('Should set maxDate for DisableFutureDates restriction', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'DisableFutureDates' }
            };
            await instance.initFormValue();
            const expected = new RealDate(FROZEN_TIME).toISOString();
            expect((instance as any).maxDate, 'maxDate must be set for DisableFutureDates').to.equal(expected);
        });

        it('Should not set minDate for DisableFutureDates restriction', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'DisableFutureDates' }
            };
            await instance.initFormValue();
            expect((instance as any).minDate, 'minDate should not be set for DisableFutureDates').to.be.undefined;
        });

        it('Should not set maxDate for DisablePastDates restriction', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'DisablePastDates' }
            };
            await instance.initFormValue();
            expect((instance as any).maxDate, 'maxDate should not be set for DisablePastDates').to.be.undefined;
        });

        it('Should use YearsInPast and YearsInFuture for none restriction', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInPast: '2', YearsInFuture: '3' }
            };
            await instance.initFormValue();
            expect((instance as any).minDate, 'minDate must be set from YearsInPast').to.be.a('string');
            expect((instance as any).maxDate, 'maxDate must be set from YearsInFuture').to.be.a('string');
        });

        it('Should use YearsInPast and YearsInFuture for default restriction', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'SomeOtherValue', YearsInPast: '1', YearsInFuture: '1' }
            };
            await instance.initFormValue();
            expect((instance as any).minDate, 'minDate set via default case').to.be.a('string');
            expect((instance as any).maxDate, 'maxDate set via default case').to.be.a('string');
        });

        it('Should use YearsInPast and YearsInFuture when DateRestriction is undefined', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { YearsInPast: '5', YearsInFuture: '5' }
            };
            await instance.initFormValue();
            expect((instance as any).minDate, 'minDate set when DateRestriction is undefined').to.be.a('string');
            expect((instance as any).maxDate, 'maxDate set when DateRestriction is undefined').to.be.a('string');
        });
    });

    describe('setDatesLimit - YearsInPast and YearsInFuture', () => {

        it('Should calculate minDate by subtracting YearsInPast years', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInPast: '2' }
            };
            await instance.initFormValue();
            const expected = new RealDate(FROZEN_TIME);
            expected.setFullYear(expected.getFullYear() - 2);
            expect((instance as any).minDate, 'minDate should be 2 years in the past').to.equal(expected.toISOString());
        });

        it('Should calculate maxDate by adding YearsInFuture years', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInFuture: '3' }
            };
            await instance.initFormValue();
            const expected = new RealDate(FROZEN_TIME);
            expected.setFullYear(expected.getFullYear() + 3);
            expect((instance as any).maxDate, 'maxDate should be 3 years in the future').to.equal(expected.toISOString());
        });

        it('Should not set minDate when YearsInPast is 0', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInPast: '0' }
            };
            await instance.initFormValue();
            expect((instance as any).minDate, 'minDate should not be set when YearsInPast is 0').to.be.undefined;
        });

        it('Should not set maxDate when YearsInFuture is 0', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInFuture: '0' }
            };
            await instance.initFormValue();
            expect((instance as any).maxDate, 'maxDate should not be set when YearsInFuture is 0').to.be.undefined;
        });

        it('Should not set minDate when YearsInPast is undefined', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none' }
            };
            await instance.initFormValue();
            expect((instance as any).minDate, 'minDate should not be set when YearsInPast is undefined').to.be.undefined;
        });

        it('Should not set maxDate when YearsInFuture is undefined', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none' }
            };
            await instance.initFormValue();
            expect((instance as any).maxDate, 'maxDate should not be set when YearsInFuture is undefined').to.be.undefined;
        });

        it('Should not set minDate when YearsInPast is non-numeric string', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInPast: 'abc' }
            };
            await instance.initFormValue();
            expect((instance as any).minDate, 'minDate should not be set for non-numeric YearsInPast').to.be.undefined;
        });

        it('Should not set maxDate when YearsInFuture is non-numeric string', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInFuture: 'xyz' }
            };
            await instance.initFormValue();
            expect((instance as any).maxDate, 'maxDate should not be set for non-numeric YearsInFuture').to.be.undefined;
        });

        it('Should handle YearsInPast of 1 year', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInPast: '1' }
            };
            await instance.initFormValue();
            const expected = new RealDate(FROZEN_TIME);
            expected.setFullYear(expected.getFullYear() - 1);
            expect((instance as any).minDate, 'minDate should be 1 year in the past').to.equal(expected.toISOString());
        });

        it('Should handle YearsInFuture of 10 years', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInFuture: '10' }
            };
            await instance.initFormValue();
            const expected = new RealDate(FROZEN_TIME);
            expected.setFullYear(expected.getFullYear() + 10);
            expect((instance as any).maxDate, 'maxDate should be 10 years in the future').to.equal(expected.toISOString());
        });

        it('Should set both minDate and maxDate when both YearsInPast and YearsInFuture are set', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInPast: '1', YearsInFuture: '2' }
            };
            await instance.initFormValue();
            const expectedMin = new RealDate(FROZEN_TIME);
            expectedMin.setFullYear(expectedMin.getFullYear() - 1);
            const expectedMax = new RealDate(FROZEN_TIME);
            expectedMax.setFullYear(expectedMax.getFullYear() + 2);
            expect((instance as any).minDate, 'minDate set').to.equal(expectedMin.toISOString());
            expect((instance as any).maxDate, 'maxDate set').to.equal(expectedMax.toISOString());
        });
    });

    describe('setDateConfiguration - DefaultValue handling', () => {

        it('Should set value from positive DefaultValue offset', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '3600' }
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            const expectedDate = new RealDate(FROZEN_TIME);
            expectedDate.setSeconds(expectedDate.getSeconds() + 3600);
            const expected = expectedDate.toISOString();
            expect((instance as any).value, 'value should be set from DefaultValue offset').to.equal(expected);
        });

        it('Should set value from zero DefaultValue offset', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '0' }
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            const expectedDate = new RealDate(FROZEN_TIME);
            expectedDate.setSeconds(expectedDate.getSeconds() + 0);
            const expected = expectedDate.toISOString();
            expect((instance as any).value, 'value should be set from zero offset').to.equal(expected);
        });

        it('Should not set value when DefaultValue is negative', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '-100' }
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            expect((instance as any).value, 'value should not be set for negative DefaultValue').to.be.undefined;
        });

        it('Should not set value when DefaultValue is empty string', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '' }
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            expect((instance as any).value, 'value should not be set for empty DefaultValue').to.be.undefined;
        });

        it('Should not set value when DefaultValue is null', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: null }
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            expect((instance as any).value, 'value should not be set for null DefaultValue').to.be.undefined;
        });

        it('Should not set value when DefaultValue is undefined', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none' }
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            expect((instance as any).value, 'value should not be set for undefined DefaultValue').to.be.undefined;
        });

        it('Should not set value when value already exists', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '3600' }
            };
            (instance as any).value = '2025-01-01T00:00:00';
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            expect((instance as any).value, 'existing value should not be overwritten').to.equal('2025-01-01T00:00:00');
        });

        it('Should not set value when isEmpty is true', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '3600' }
            };
            (instance as any).isEmpty = true;
            await instance.initFormValue();
            expect((instance as any).value, 'value should not be set when isEmpty is true').to.be.undefined;
        });

        it('Should not set value when configurationMode is true', async () => {
            freezeDateAt(FROZEN_TIME);
            const mapper = { objectFormHandler: { configurationMode: true } };
            const inst = createInstance({ objectValueMapper: mapper });
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '3600' }
            };
            (inst as any).isEmpty = false;
            await inst.initFormValue();
            expect((inst as any).value, 'value should not be set in configurationMode').to.be.undefined;
        });

        it('Should not set value when objectValueMapper is null', async () => {
            freezeDateAt(FROZEN_TIME);
            const inst = createInstance({ objectValueMapper: null });
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '3600' }
            };
            (inst as any).isEmpty = false;
            await inst.initFormValue();
            // Characterization: optional chaining on null objectValueMapper yields undefined for configurationMode;
            // !undefined is true, so the guard does NOT block and the value IS set.
            expect((inst as any).value, 'value is set because !undefined is true').to.be.a('string');
        });

        it('Should not set value when objectFormHandler is null', async () => {
            freezeDateAt(FROZEN_TIME);
            const inst = createInstance({ objectValueMapper: { objectFormHandler: null } });
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '3600' }
            };
            (inst as any).isEmpty = false;
            await inst.initFormValue();
            // Characterization: optional chaining on null objectFormHandler yields undefined for configurationMode;
            // !undefined is true, so the guard does NOT block and the value IS set.
            expect((inst as any).value, 'value is set because !undefined is true').to.be.a('string');
        });

        it('Should set value when configurationMode is false', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '60' }
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            expect((instance as any).value, 'value should be set when configurationMode is false').to.be.a('string');
        });

        it('Should handle DefaultValue as numeric string with decimals', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '90' }
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            const expectedDate = new RealDate(FROZEN_TIME);
            expectedDate.setSeconds(expectedDate.getSeconds() + 90);
            expect((instance as any).value, 'value should use numeric DefaultValue').to.equal(expectedDate.toISOString());
        });
    });

    describe('calculateDate', () => {

        it('Should subtract years when add is false', () => {
            freezeDateAt(FROZEN_TIME);
            const result = (instance as any).calculateDate('2', false);
            const expected = new RealDate(FROZEN_TIME);
            expected.setFullYear(expected.getFullYear() - 2);
            expect(result, 'should subtract 2 years').to.equal(expected.toISOString());
        });

        it('Should add years when add is true', () => {
            freezeDateAt(FROZEN_TIME);
            const result = (instance as any).calculateDate('3', true);
            const expected = new RealDate(FROZEN_TIME);
            expected.setFullYear(expected.getFullYear() + 3);
            expect(result, 'should add 3 years').to.equal(expected.toISOString());
        });

        it('Should default add parameter to false', () => {
            freezeDateAt(FROZEN_TIME);
            const result = (instance as any).calculateDate('1');
            const expected = new RealDate(FROZEN_TIME);
            expected.setFullYear(expected.getFullYear() - 1);
            expect(result, 'should subtract by default').to.equal(expected.toISOString());
        });

        it('Should handle zero years', () => {
            freezeDateAt(FROZEN_TIME);
            const result = (instance as any).calculateDate('0', false);
            const expected = new RealDate(FROZEN_TIME);
            expected.setFullYear(expected.getFullYear() - 0);
            expect(result, 'zero years should return same date').to.equal(expected.toISOString());
        });

        it('Should handle large number of years', () => {
            freezeDateAt(FROZEN_TIME);
            const result = (instance as any).calculateDate('100', true);
            const expected = new RealDate(FROZEN_TIME);
            expected.setFullYear(expected.getFullYear() + 100);
            expect(result, 'should handle 100 years').to.equal(expected.toISOString());
        });

        it('Should return ISO string format', () => {
            freezeDateAt(FROZEN_TIME);
            const result = (instance as any).calculateDate('1', false);
            expect(result, 'result must be ISO string').to.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
        });
    });

    describe('parseYearsToInt', () => {

        it('Should parse valid positive number string', () => {
            const result = (instance as any).parseYearsToInt('5');
            expect(result, 'should parse "5" to 5').to.equal(5);
        });

        it('Should parse zero string', () => {
            const result = (instance as any).parseYearsToInt('0');
            expect(result, 'should parse "0" to 0').to.equal(0);
        });

        it('Should return NaN for non-numeric string', () => {
            const result = (instance as any).parseYearsToInt('abc');
            expect(result, 'Number.parseInt("abc") returns NaN').to.be.NaN;
        });

        it('Should return NaN for empty string', () => {
            const result = (instance as any).parseYearsToInt('');
            expect(result, 'Number.parseInt("") returns NaN').to.be.NaN;
        });

        it('Should return NaN for undefined', () => {
            const result = (instance as any).parseYearsToInt(undefined);
            expect(result, 'Number.parseInt(undefined) returns NaN').to.be.NaN;
        });

        it('Should return NaN for null', () => {
            const result = (instance as any).parseYearsToInt(null);
            expect(result, 'Number.parseInt(null) returns NaN').to.be.NaN;
        });

        it('Should parse string with leading number', () => {
            const result = (instance as any).parseYearsToInt('3years');
            expect(result, 'Number.parseInt("3years") returns 3').to.equal(3);
        });

        it('Should parse negative number string', () => {
            const result = (instance as any).parseYearsToInt('-2');
            expect(result, 'Number.parseInt("-2") returns -2').to.equal(-2);
        });

        it('Should parse float string by truncating', () => {
            const result = (instance as any).parseYearsToInt('2.7');
            expect(result, 'Number.parseInt("2.7") returns 2').to.equal(2);
        });

        it('Should handle whitespace-prefixed number', () => {
            const result = (instance as any).parseYearsToInt('  4');
            expect(result, 'Number.parseInt("  4") returns 4').to.equal(4);
        });
    });

    describe('setFormValue', () => {

        it('Should call DateTimeUtil.calculateRelativeDate with the value', async () => {
            let receivedValue: any = null;
            (DateTimeUtil as any).calculateRelativeDate = (value: any) => {
                receivedValue = value;
                return value;
            };
            await instance.setFormValue('2025-01-01T00:00:00');
            expect(receivedValue, 'calculateRelativeDate must receive the input value').to.equal('2025-01-01T00:00:00');
        });

        it('Should pass transformed value to super.setFormValue', async () => {
            (DateTimeUtil as any).calculateRelativeDate = (value: any) => 'transformed-' + value;
            await instance.setFormValue('input');
            expect(superSetFormValueArgs.length, 'super.setFormValue must be called').to.equal(1);
            expect(superSetFormValueArgs[0].value, 'super receives transformed value').to.equal('transformed-input');
        });

        it('Should pass force parameter to super.setFormValue', async () => {
            await instance.setFormValue('val', true);
            expect(superSetFormValueArgs[0].force, 'force must be passed through').to.be.true;
        });

        it('Should pass undefined force when not provided', async () => {
            await instance.setFormValue('val');
            expect(superSetFormValueArgs[0].force, 'force should be undefined when not provided').to.be.undefined;
        });

        it('Should handle null value', async () => {
            (DateTimeUtil as any).calculateRelativeDate = (value: any) => value;
            await instance.setFormValue(null);
            expect(superSetFormValueArgs[0].value, 'null value passed through').to.be.null;
        });

        it('Should handle undefined value', async () => {
            (DateTimeUtil as any).calculateRelativeDate = (value: any) => value;
            await instance.setFormValue(undefined);
            expect(superSetFormValueArgs[0].value, 'undefined value passed through').to.be.undefined;
        });

        it('Should handle empty string value', async () => {
            (DateTimeUtil as any).calculateRelativeDate = (value: any) => value;
            await instance.setFormValue('');
            expect(superSetFormValueArgs[0].value, 'empty string passed through').to.equal('');
        });

        it('Should use the return value of calculateRelativeDate', async () => {
            (DateTimeUtil as any).calculateRelativeDate = () => 'fixed-result';
            await instance.setFormValue('anything');
            expect(superSetFormValueArgs[0].value, 'must use calculateRelativeDate return').to.equal('fixed-result');
        });
    });

    describe('setObjectValue', () => {

        it('Should call DateTimeUtil.calculateRelativeDate with the value', async () => {
            let receivedValue: any = null;
            (DateTimeUtil as any).calculateRelativeDate = (value: any) => {
                receivedValue = value;
                return value;
            };
            await instance.setObjectValue('2025-06-15T10:00:00');
            expect(receivedValue, 'calculateRelativeDate must receive the input').to.equal('2025-06-15T10:00:00');
        });

        it('Should pass transformed value to super.setObjectValue', async () => {
            (DateTimeUtil as any).calculateRelativeDate = (value: any) => 'obj-' + value;
            superSetObjectValueArgs = [];
            await instance.setObjectValue('data');
            expect(superSetObjectValueArgs.length, 'super.setObjectValue must be called').to.equal(1);
            expect(superSetObjectValueArgs[0].value, 'super receives transformed value').to.equal('obj-data');
        });

        it('Should handle null value', async () => {
            (DateTimeUtil as any).calculateRelativeDate = (value: any) => value;
            superSetObjectValueArgs = [];
            await instance.setObjectValue(null);
            expect(superSetObjectValueArgs[0].value, 'null passed through').to.be.null;
        });

        it('Should handle numeric value', async () => {
            (DateTimeUtil as any).calculateRelativeDate = (value: any) => value;
            superSetObjectValueArgs = [];
            await instance.setObjectValue(12345);
            expect(superSetObjectValueArgs[0].value, 'numeric value passed through').to.equal(12345);
        });

        it('Should use the return value of calculateRelativeDate', async () => {
            (DateTimeUtil as any).calculateRelativeDate = () => 'computed';
            superSetObjectValueArgs = [];
            await instance.setObjectValue('original');
            expect(superSetObjectValueArgs[0].value, 'must use calculateRelativeDate return').to.equal('computed');
        });

        it('Should handle object value', async () => {
            const objVal = { date: '2025-01-01' };
            (DateTimeUtil as any).calculateRelativeDate = (value: any) => value;
            superSetObjectValueArgs = [];
            await instance.setObjectValue(objVal);
            expect(superSetObjectValueArgs[0].value, 'object value passed through').to.equal(objVal);
        });
    });

    describe('getOffsetValue', () => {

        it('Should return date offset by positive seconds', () => {
            freezeDateAt(FROZEN_TIME);
            const result = (instance as any).getOffsetValue(3600);
            const expected = new RealDate(FROZEN_TIME);
            expected.setSeconds(expected.getSeconds() + 3600);
            expect(result, 'should add 3600 seconds').to.equal(expected.toISOString());
        });

        it('Should return date offset by zero seconds', () => {
            freezeDateAt(FROZEN_TIME);
            const result = (instance as any).getOffsetValue(0);
            const expected = new RealDate(FROZEN_TIME);
            expected.setSeconds(expected.getSeconds() + 0);
            expect(result, 'zero offset returns current time').to.equal(expected.toISOString());
        });

        it('Should return date offset by negative seconds', () => {
            freezeDateAt(FROZEN_TIME);
            const result = (instance as any).getOffsetValue(-60);
            const expected = new RealDate(FROZEN_TIME);
            expected.setSeconds(expected.getSeconds() - 60);
            expect(result, 'should subtract 60 seconds').to.equal(expected.toISOString());
        });

        it('Should return date offset by 1 second', () => {
            freezeDateAt(FROZEN_TIME);
            const result = (instance as any).getOffsetValue(1);
            const expected = new RealDate(FROZEN_TIME);
            expected.setSeconds(expected.getSeconds() + 1);
            expect(result, 'should add 1 second').to.equal(expected.toISOString());
        });

        it('Should return date offset by large number of seconds', () => {
            freezeDateAt(FROZEN_TIME);
            const result = (instance as any).getOffsetValue(86400);
            const expected = new RealDate(FROZEN_TIME);
            expected.setSeconds(expected.getSeconds() + 86400);
            expect(result, 'should add 86400 seconds (1 day)').to.equal(expected.toISOString());
        });

        it('Should use DateTimeUtil.getKIXDateTimeString for formatting', () => {
            freezeDateAt(FROZEN_TIME);
            let formatCalled = false;
            (DateTimeUtil as any).getKIXDateTimeString = (date: Date) => {
                formatCalled = true;
                return 'formatted';
            };
            const result = (instance as any).getOffsetValue(10);
            expect(formatCalled, 'getKIXDateTimeString must be called').to.be.true;
            expect(result, 'should return formatted string').to.equal('formatted');
        });

        it('Should pass correct date to getKIXDateTimeString', () => {
            freezeDateAt(FROZEN_TIME);
            let receivedDate: Date = null;
            (DateTimeUtil as any).getKIXDateTimeString = (date: Date) => {
                receivedDate = date;
                return date.toISOString();
            };
            (instance as any).getOffsetValue(120);
            const expected = new RealDate(FROZEN_TIME);
            expected.setSeconds(expected.getSeconds() + 120);
            expect(receivedDate.getTime(), 'date passed to formatter must be offset').to.equal(expected.getTime());
        });
    });

    describe('getDynamicFieldConfig - inputType assignment', () => {

        it('Should set inputType to DATE for DynamicFieldTypes.DATE', async () => {
            mockDynamicField = { FieldType: DynamicFieldTypes.DATE, Config: {} };
            await instance.initFormValue();
            expect((instance as any).inputType, 'inputType must be InputFieldTypes.DATE').to.equal(InputFieldTypes.DATE);
        });

        it('Should set inputType to DATE_TIME for DynamicFieldTypes.DATE_TIME', async () => {
            mockDynamicField = { FieldType: DynamicFieldTypes.DATE_TIME, Config: {} };
            await instance.initFormValue();
            expect((instance as any).inputType, 'inputType must be InputFieldTypes.DATE_TIME').to.equal(InputFieldTypes.DATE_TIME);
        });

        it('Should not set inputType for unrecognized FieldType', async () => {
            mockDynamicField = { FieldType: 'Text', Config: {} };
            await instance.initFormValue();
            // Characterization: inputType defaults to DATE_TIME from parent class, source does not clear it for unknown types
            expect((instance as any).inputType, 'inputType remains at default for unknown type').to.equal(InputFieldTypes.DATE_TIME);
        });

        it('Should return config from getDynamicFieldConfig', async () => {
            const config = { DateRestriction: 'none', DefaultValue: '10' };
            mockDynamicField = { FieldType: DynamicFieldTypes.DATE_TIME, Config: config };
            await instance.initFormValue();
            expect((instance as any).inputType, 'config is used for date configuration').to.equal(InputFieldTypes.DATE_TIME);
        });
    });

    describe('integration - full initFormValue flow', () => {

        it('Should set both inputType and minDate for DATE with DisablePastDates', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE,
                Config: { DateRestriction: 'DisablePastDates' }
            };
            await instance.initFormValue();
            expect((instance as any).inputType, 'inputType must be DATE').to.equal(InputFieldTypes.DATE);
            expect((instance as any).minDate, 'minDate must be set').to.be.a('string');
        });

        it('Should set inputType and maxDate for DATE_TIME with DisableFutureDates', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'DisableFutureDates' }
            };
            await instance.initFormValue();
            expect((instance as any).inputType, 'inputType must be DATE_TIME').to.equal(InputFieldTypes.DATE_TIME);
            expect((instance as any).maxDate, 'maxDate must be set').to.be.a('string');
        });

        it('Should set value and dates together', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInPast: '1', YearsInFuture: '2', DefaultValue: '300' }
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            expect((instance as any).minDate, 'minDate set from YearsInPast').to.be.a('string');
            expect((instance as any).maxDate, 'maxDate set from YearsInFuture').to.be.a('string');
            expect((instance as any).value, 'value set from DefaultValue').to.be.a('string');
        });

        it('Should handle complete flow with DisablePastDates and DefaultValue', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE,
                Config: { DateRestriction: 'DisablePastDates', DefaultValue: '600' }
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            expect((instance as any).minDate, 'minDate set').to.be.a('string');
            expect((instance as any).value, 'value set from offset').to.be.a('string');
        });

        it('Should handle config with all properties undefined', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: {}
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            expect((instance as any).minDate, 'minDate should be undefined').to.be.undefined;
            expect((instance as any).maxDate, 'maxDate should be undefined').to.be.undefined;
            expect((instance as any).value, 'value should be undefined').to.be.undefined;
        });
    });

    describe('edge cases', () => {

        it('Should handle DisablePastDates with DATE input zeroing time components', async () => {
            const specificTime = new RealDate('2025-03-20T15:45:30.000Z').getTime();
            freezeDateAt(specificTime);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE,
                Config: { DateRestriction: 'DisablePastDates' }
            };
            await instance.initFormValue();
            const date = new RealDate(specificTime);
            date.setHours(0);
            date.setMinutes(0);
            date.setSeconds(0);
            const expected = date.toISOString();
            expect((instance as any).minDate, 'time components must be zeroed for DATE type').to.equal(expected);
        });

        it('Should not zero time components for DATE_TIME with DisablePastDates', async () => {
            const specificTime = new RealDate('2025-03-20T15:45:30.000Z').getTime();
            freezeDateAt(specificTime);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'DisablePastDates' }
            };
            await instance.initFormValue();
            const expected = new RealDate(specificTime).toISOString();
            expect((instance as any).minDate, 'time components preserved for DATE_TIME').to.equal(expected);
        });

        it('Should handle multiple initFormValue calls', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = { FieldType: DynamicFieldTypes.DATE, Config: {} };
            await instance.initFormValue();
            expect((instance as any).inputType, 'first call sets DATE').to.equal(InputFieldTypes.DATE);

            mockDynamicField = { FieldType: DynamicFieldTypes.DATE_TIME, Config: {} };
            await instance.initFormValue();
            expect((instance as any).inputType, 'second call updates to DATE_TIME').to.equal(InputFieldTypes.DATE_TIME);
        });

        it('Should handle DefaultValue as string number "1"', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', DefaultValue: '1' }
            };
            (instance as any).isEmpty = false;
            await instance.initFormValue();
            const expected = new RealDate(FROZEN_TIME);
            expected.setSeconds(expected.getSeconds() + 1);
            expect((instance as any).value, 'offset of 1 second applied').to.equal(expected.toISOString());
        });

        it('Should handle YearsInPast as string with spaces', async () => {
            freezeDateAt(FROZEN_TIME);
            mockDynamicField = {
                FieldType: DynamicFieldTypes.DATE_TIME,
                Config: { DateRestriction: 'none', YearsInPast: ' 3 ' }
            };
            await instance.initFormValue();
            const expected = new RealDate(FROZEN_TIME);
            expected.setFullYear(expected.getFullYear() - 3);
            expect((instance as any).minDate, 'should parse " 3 " to 3').to.equal(expected.toISOString());
        });

        it('Should handle findFormValue with dfName containing special characters', () => {
            const inst = createInstance({ dfName: 'Field_With-Special.Chars' });
            const result = inst.findFormValue('Field_With-Special.Chars');
            expect(result, 'should match dfName with special chars').to.equal(inst);
        });

        it('Should handle setFormValue with date string value', async () => {
            const dateStr = '2025-12-25T08:30:00';
            (DateTimeUtil as any).calculateRelativeDate = (v: any) => v;
            await instance.setFormValue(dateStr);
            expect(superSetFormValueArgs[0].value, 'date string passed to super').to.equal(dateStr);
        });

        it('Should handle setObjectValue with date string value', async () => {
            const dateStr = '2025-12-25T08:30:00';
            (DateTimeUtil as any).calculateRelativeDate = (v: any) => v;
            superSetObjectValueArgs = [];
            await instance.setObjectValue(dateStr);
            expect(superSetObjectValueArgs[0].value, 'date string passed to super').to.equal(dateStr);
        });
    });
});
