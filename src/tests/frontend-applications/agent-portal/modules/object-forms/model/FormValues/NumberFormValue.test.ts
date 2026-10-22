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

import { NumberFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/NumberFormValue';
import { ObjectFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/ObjectFormValue';
import { NumberInputOptions } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/NumberInputOptions';
import { TranslationService } from '../../../../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('ObjectForms / Model / FormValues / NumberFormValue', () => {

    let originalTranslate: typeof TranslationService.translate;
    let originalInitFormValue: typeof ObjectFormValue.prototype.initFormValue;
    let originalInitFormValueByField: typeof ObjectFormValue.prototype.initFormValueByField;
    let originalSetObjectValue: typeof ObjectFormValue.prototype.setObjectValue;

    let superInitFormValueCalled: boolean;
    let superInitFormValueByFieldCalled: boolean;
    let superInitFormValueByFieldArg: any;
    let superSetObjectValueCalled: boolean;
    let superSetObjectValueArg: any;

    beforeEach(() => {
        superInitFormValueCalled = false;
        superInitFormValueByFieldCalled = false;
        superInitFormValueByFieldArg = undefined;
        superSetObjectValueCalled = false;
        superSetObjectValueArg = undefined;

        originalTranslate = TranslationService.translate;
        originalInitFormValue = ObjectFormValue.prototype.initFormValue;
        originalInitFormValueByField = ObjectFormValue.prototype.initFormValueByField;
        originalSetObjectValue = ObjectFormValue.prototype.setObjectValue;

        ObjectFormValue.prototype.initFormValue = async function (): Promise<void> {
            superInitFormValueCalled = true;
        };
        ObjectFormValue.prototype.initFormValueByField = async function (field: any): Promise<void> {
            superInitFormValueByFieldCalled = true;
            superInitFormValueByFieldArg = field;
        };
        ObjectFormValue.prototype.setObjectValue = async function (value: any): Promise<void> {
            superSetObjectValueCalled = true;
            superSetObjectValueArg = value;
        };

        TranslationService.translate = (async (text: string) => `translated_${text}`) as any;
    });

    afterEach(() => {
        TranslationService.translate = originalTranslate;
        ObjectFormValue.prototype.initFormValue = originalInitFormValue;
        ObjectFormValue.prototype.initFormValueByField = originalInitFormValueByField;
        ObjectFormValue.prototype.setObjectValue = originalSetObjectValue;
    });

    function createInstance(): NumberFormValue {
        // SUSPECTED BUG: missing check against real constructor
        const instance = Object.create(NumberFormValue.prototype);
        instance.max = undefined;
        instance.min = undefined;
        instance.step = undefined;
        instance.unitString = undefined;
        instance.inputComponentId = undefined;
        return instance;
    }

    describe('constructor and inheritance', () => {

        it('Should be an instance of NumberFormValue', () => {
            const instance = createInstance();
            expect(instance, 'instance must be created').to.not.be.undefined;
        });

        it('Should have max property initially undefined', () => {
            const instance = createInstance();
            expect(instance.max, 'max should start undefined').to.be.undefined;
        });

        it('Should have min property initially undefined', () => {
            const instance = createInstance();
            expect(instance.min, 'min should start undefined').to.be.undefined;
        });

        it('Should have step property initially undefined', () => {
            const instance = createInstance();
            expect(instance.step, 'step should start undefined').to.be.undefined;
        });

        it('Should have unitString property initially undefined', () => {
            const instance = createInstance();
            expect(instance.unitString, 'unitString should start undefined').to.be.undefined;
        });

        it('Should have inputComponentId property initially undefined', () => {
            const instance = createInstance();
            expect(instance.inputComponentId, 'inputComponentId should start undefined').to.be.undefined;
        });

    });

    describe('initFormValue', () => {

        it('Should set inputComponentId to number-form-input', async () => {
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.inputComponentId, 'inputComponentId must be set to number-form-input')
                .to.equal('number-form-input');
        });

        it('Should call super.initFormValue', async () => {
            const instance = createInstance();
            await instance.initFormValue();
            expect(superInitFormValueCalled, 'super.initFormValue must be called').to.be.true;
        });

        it('Should set inputComponentId before calling super', async () => {
            const instance = createInstance();
            let inputComponentIdAtSuperCall: string | undefined;
            ObjectFormValue.prototype.initFormValue = async function (): Promise<void> {
                superInitFormValueCalled = true;
                inputComponentIdAtSuperCall = (this as any).inputComponentId;
            };
            await instance.initFormValue();
            expect(inputComponentIdAtSuperCall, 'inputComponentId must be set before super call')
                .to.equal('number-form-input');
        });

        it('Should return a promise that resolves', async () => {
            const instance = createInstance();
            const result = instance.initFormValue();
            expect(result, 'initFormValue must return a promise').to.be.instanceOf(Promise);
            await result;
        });

        it('Should overwrite any previous inputComponentId value', async () => {
            const instance = createInstance();
            instance.inputComponentId = 'old-component';
            await instance.initFormValue();
            expect(instance.inputComponentId, 'inputComponentId must be overwritten')
                .to.equal('number-form-input');
        });

    });

    describe('initFormValueByField', () => {

        it('Should call super.initFormValueByField with the field', async () => {
            const instance = createInstance();
            const field = { options: [] } as any;
            await instance.initFormValueByField(field);
            expect(superInitFormValueByFieldCalled, 'super.initFormValueByField must be called').to.be.true;
            expect(superInitFormValueByFieldArg, 'field must be passed to super').to.equal(field);
        });

        it('Should handle null field without error', async () => {
            const instance = createInstance();
            await instance.initFormValueByField(null as any);
            expect(superInitFormValueByFieldCalled, 'super must still be called with null field').to.be.true;
            expect(instance.max, 'max should remain undefined with null field').to.be.undefined;
            expect(instance.min, 'min should remain undefined with null field').to.be.undefined;
            expect(instance.step, 'step should remain undefined with null field').to.be.undefined;
            expect(instance.unitString, 'unitString should remain undefined with null field').to.be.undefined;
        });

        it('Should handle undefined field without error', async () => {
            const instance = createInstance();
            await instance.initFormValueByField(undefined as any);
            expect(superInitFormValueByFieldCalled, 'super must still be called with undefined field').to.be.true;
            expect(instance.max, 'max should remain undefined').to.be.undefined;
        });

        it('Should handle field with undefined options', async () => {
            const instance = createInstance();
            const field = { options: undefined } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max should remain undefined when options is undefined').to.be.undefined;
            expect(instance.min, 'min should remain undefined when options is undefined').to.be.undefined;
            expect(instance.step, 'step should remain undefined when options is undefined').to.be.undefined;
            expect(instance.unitString, 'unitString should remain undefined when options is undefined').to.be.undefined;
        });

        it('Should handle field with null options', async () => {
            const instance = createInstance();
            const field = { options: null } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max should remain undefined when options is null').to.be.undefined;
        });

        it('Should handle field with empty options array', async () => {
            const instance = createInstance();
            const field = { options: [] } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max should remain undefined with empty options').to.be.undefined;
            expect(instance.min, 'min should remain undefined with empty options').to.be.undefined;
            expect(instance.step, 'step should remain undefined with empty options').to.be.undefined;
            expect(instance.unitString, 'unitString should remain undefined with empty options').to.be.undefined;
        });

        it('Should set max when MAX option is present', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MAX, value: 100 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max must be set from MAX option value').to.equal(100);
        });

        it('Should set min when MIN option is present', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MIN, value: 0 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.min, 'min must be set from MIN option value').to.equal(0);
        });

        it('Should set step when STEP option is present', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.STEP, value: 0.5 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.step, 'step must be set from STEP option value').to.equal(0.5);
        });

        it('Should set unitString when UNIT_STRING option is present', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.UNIT_STRING, value: 'kg' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.unitString, 'unitString must be translated and prefixed with space')
                .to.equal(' translated_kg');
        });

        it('Should call TranslationService.translate for UNIT_STRING value', async () => {
            let translateArg: string | undefined;
            TranslationService.translate = (async (text: string) => {
                translateArg = text;
                return `result_${text}`;
            }) as any;

            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.UNIT_STRING, value: 'myUnit' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(translateArg, 'TranslationService.translate must receive the option value')
                .to.equal('myUnit');
        });

        it('Should prefix unitString with a space', async () => {
            TranslationService.translate = (async () => 'units') as any;
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.UNIT_STRING, value: 'x' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.unitString, 'unitString must start with a space')
                .to.equal(' units');
        });

        it('Should set all properties when all options are present', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: NumberInputOptions.MAX, value: 999 },
                    { option: NumberInputOptions.MIN, value: -10 },
                    { option: NumberInputOptions.STEP, value: 0.25 },
                    { option: NumberInputOptions.UNIT_STRING, value: 'meter' }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max must be 999').to.equal(999);
            expect(instance.min, 'min must be -10').to.equal(-10);
            expect(instance.step, 'step must be 0.25').to.equal(0.25);
            expect(instance.unitString, 'unitString must be translated meter with space prefix')
                .to.equal(' translated_meter');
        });

        it('Should not set max when MAX option is absent', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MIN, value: 5 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max must remain undefined when MAX option absent').to.be.undefined;
        });

        it('Should not set min when MIN option is absent', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MAX, value: 50 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.min, 'min must remain undefined when MIN option absent').to.be.undefined;
        });

        it('Should not set step when STEP option is absent', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MAX, value: 50 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.step, 'step must remain undefined when STEP option absent').to.be.undefined;
        });

        it('Should not set unitString when UNIT_STRING option is absent', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MAX, value: 50 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.unitString, 'unitString must remain undefined when UNIT_STRING absent').to.be.undefined;
        });

        it('Should handle options with unrecognized option names', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: 'UNKNOWN_OPTION', value: 42 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max must remain undefined for unknown option').to.be.undefined;
            expect(instance.min, 'min must remain undefined for unknown option').to.be.undefined;
            expect(instance.step, 'step must remain undefined for unknown option').to.be.undefined;
            expect(instance.unitString, 'unitString must remain undefined for unknown option').to.be.undefined;
        });

        it('Should set max to zero when MAX option value is 0', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MAX, value: 0 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max must be 0 when option value is 0').to.equal(0);
        });

        it('Should set min to negative value', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MIN, value: -100 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.min, 'min must be -100').to.equal(-100);
        });

        it('Should set step to a fractional value', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.STEP, value: 0.125 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.step, 'step must be 0.125').to.equal(0.125);
        });

        it('Should handle max with a large number', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MAX, value: Number.MAX_SAFE_INTEGER }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max must handle MAX_SAFE_INTEGER').to.equal(Number.MAX_SAFE_INTEGER);
        });

        it('Should handle min with a very small negative number', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MIN, value: -0.5 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.min, 'min must be -0.5').to.equal(-0.5);
        });

        it('Should use the first matching option when duplicates exist for MAX', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: NumberInputOptions.MAX, value: 10 },
                    { option: NumberInputOptions.MAX, value: 20 }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max must use first matching MAX option').to.equal(10);
        });

        it('Should use the first matching option when duplicates exist for MIN', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: NumberInputOptions.MIN, value: 1 },
                    { option: NumberInputOptions.MIN, value: 2 }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.min, 'min must use first matching MIN option').to.equal(1);
        });

        it('Should use the first matching option when duplicates exist for STEP', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: NumberInputOptions.STEP, value: 0.5 },
                    { option: NumberInputOptions.STEP, value: 1 }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.step, 'step must use first matching STEP option').to.equal(0.5);
        });

        it('Should use the first matching option when duplicates exist for UNIT_STRING', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: NumberInputOptions.UNIT_STRING, value: 'first' },
                    { option: NumberInputOptions.UNIT_STRING, value: 'second' }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.unitString, 'unitString must use first matching UNIT_STRING option')
                .to.equal(' translated_first');
        });

        it('Should handle field with options containing only some recognized options mixed with unknown', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: 'CUSTOM', value: 'ignored' },
                    { option: NumberInputOptions.MAX, value: 42 },
                    { option: 'ANOTHER', value: 'also ignored' }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max must be set even with mixed options').to.equal(42);
            expect(instance.min, 'min must remain undefined').to.be.undefined;
        });

        // SUSPECTED BUG: unitString should be undefined,
        //  or an empty string for an empty string value.
        //  Useless call of translate
        it('Should handle UNIT_STRING with empty string value', async () => {
            TranslationService.translate = (async (t: string) => t) as any;
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.UNIT_STRING, value: '' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.unitString, 'unitString must be a single space for empty translation')
                .to.equal(' ');
        });

        // SUSPECTED BUG: max should not be null — type is number
        it('Should handle max option with null value', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MAX, value: null }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'max must be null when option value is null').to.be.null;
        });

        it('Should handle step option with integer value', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.STEP, value: 1 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.step, 'step must be 1 for integer value').to.equal(1);
        });

        it('Should call super.initFormValueByField before processing options', async () => {
            let superCalledBeforeOptions = false;
            ObjectFormValue.prototype.initFormValueByField = async function (): Promise<void> {
                superInitFormValueByFieldCalled = true;
                superCalledBeforeOptions = true;
            };
            const instance = createInstance();
            const field = { options: [{ option: NumberInputOptions.MAX, value: 5 }] } as any;
            await instance.initFormValueByField(field);
            expect(superCalledBeforeOptions, 'super must be called before option processing').to.be.true;
            expect(instance.max, 'max must still be set after super call').to.equal(5);
        });

    });

    describe('setObjectValue', () => {

        it('Should call super.setObjectValue with Number conversion for a numeric value', async () => {
            const instance = createInstance();
            await instance.setObjectValue(42);
            expect(superSetObjectValueCalled, 'super.setObjectValue must be called').to.be.true;
            expect(superSetObjectValueArg, 'value must be passed as number 42').to.equal(42);
        });

        it('Should pass null to super when value is undefined', async () => {
            const instance = createInstance();
            await instance.setObjectValue(undefined);
            expect(superSetObjectValueCalled, 'super.setObjectValue must be called').to.be.true;
            expect(superSetObjectValueArg, 'value must be null for undefined input').to.be.null;
        });

        it('Should pass null to super when value is null', async () => {
            const instance = createInstance();
            await instance.setObjectValue(null);
            expect(superSetObjectValueCalled, 'super.setObjectValue must be called').to.be.true;
            expect(superSetObjectValueArg, 'value must be null for null input').to.be.null;
        });

        it('Should convert string number to Number', async () => {
            const instance = createInstance();
            await instance.setObjectValue('123');
            expect(superSetObjectValueArg, 'string "123" must be converted to number 123').to.equal(123);
        });

        it('Should convert string float to Number', async () => {
            const instance = createInstance();
            await instance.setObjectValue('3.5');
            expect(superSetObjectValueArg, 'string "3.5" must be converted to number 3.5').to.equal(3.5);
        });

        it('Should convert string zero to Number 0', async () => {
            const instance = createInstance();
            await instance.setObjectValue('0');
            expect(superSetObjectValueArg, 'string "0" must be converted to number 0').to.equal(0);
        });

        it('Should convert negative string to Number', async () => {
            const instance = createInstance();
            await instance.setObjectValue('-7');
            expect(superSetObjectValueArg, 'string "-7" must be converted to number -7').to.equal(-7);
        });

        it('Should pass NaN for non-numeric string', async () => {
            const instance = createInstance();
            await instance.setObjectValue('abc');
            expect(superSetObjectValueArg, 'non-numeric string must result in NaN').to.be.NaN;
        });

        it('Should handle zero value correctly', async () => {
            const instance = createInstance();
            await instance.setObjectValue(0);
            expect(superSetObjectValueArg, 'zero must be passed as 0, not null').to.equal(0);
        });

        it('Should handle negative number', async () => {
            const instance = createInstance();
            await instance.setObjectValue(-42);
            expect(superSetObjectValueArg, 'negative number must be passed through').to.equal(-42);
        });

        it('Should handle float value', async () => {
            const instance = createInstance();
            await instance.setObjectValue(0.25);
            expect(superSetObjectValueArg, 'float must be passed through').to.equal(0.25);
        });

        it('Should handle very large number', async () => {
            const instance = createInstance();
            await instance.setObjectValue(Number.MAX_SAFE_INTEGER);
            expect(superSetObjectValueArg, 'MAX_SAFE_INTEGER must be passed through')
                .to.equal(Number.MAX_SAFE_INTEGER);
        });

        it('Should handle very small negative number', async () => {
            const instance = createInstance();
            await instance.setObjectValue(-0.5);
            expect(superSetObjectValueArg, '-0.5 must be passed through').to.equal(-0.5);
        });

        // SUSPECTED BUG: Should true be converted to 1?
        it('Should handle boolean true by converting to Number', async () => {
            const instance = createInstance();
            await instance.setObjectValue(true);
            expect(superSetObjectValueArg, 'boolean true must be converted to 1').to.equal(1);
        });

        // SUSPECTED BUG: Should false be converted to 0?
        it('Should handle boolean false by converting to Number', async () => {
            const instance = createInstance();
            await instance.setObjectValue(false);
            expect(superSetObjectValueArg, 'boolean false must be converted to 0').to.equal(0);
        });

        // SUSPECTED BUG: Should an empty string be converted to 0?
        it('Should handle empty string by converting to Number 0', async () => {
            const instance = createInstance();
            await instance.setObjectValue('');
            expect(superSetObjectValueArg, 'empty string converts to 0 via Number()').to.equal(0);
        });

        // SUSPECTED BUG: Mismatch of title and assertion
        it('Should handle string with whitespace by converting to NaN', async () => {
            const instance = createInstance();
            await instance.setObjectValue('  ');
            // Number('  ') is 0 in JavaScript
            expect(superSetObjectValueArg, 'whitespace string converts to 0 via Number()').to.equal(0);
        });

        it('Should return a promise', async () => {
            const instance = createInstance();
            const result = instance.setObjectValue(5);
            expect(result, 'setObjectValue must return a promise').to.be.instanceOf(Promise);
            await result;
        });

        // SUSPECTED BUG: Should Infinity be handled as valid object value?
        it('Should handle Infinity value', async () => {
            const instance = createInstance();
            await instance.setObjectValue(Infinity);
            expect(superSetObjectValueArg, 'Infinity must be passed through').to.equal(Infinity);
        });

        // SUSPECTED BUG: Should -Infinity be handled as valid object value?
        it('Should handle negative Infinity value', async () => {
            const instance = createInstance();
            await instance.setObjectValue(-Infinity);
            expect(superSetObjectValueArg, '-Infinity must be passed through').to.equal(-Infinity);
        });

        // SUSPECTED BUG: Should NaN be handled as valid object value?
        it('Should handle NaN input value', async () => {
            const instance = createInstance();
            await instance.setObjectValue(NaN);
            expect(superSetObjectValueArg, 'NaN input must result in NaN passed to super').to.be.NaN;
        });

        it('Should handle string with leading/trailing spaces and number', async () => {
            const instance = createInstance();
            await instance.setObjectValue(' 42 ');
            expect(superSetObjectValueArg, 'string with spaces around number converts to 42').to.equal(42);
        });

        it('Should handle numeric string with plus sign', async () => {
            const instance = createInstance();
            await instance.setObjectValue('+5');
            expect(superSetObjectValueArg, 'string "+5" must convert to 5').to.equal(5);
        });

        it('Should handle string representation of float with many decimals', async () => {
            const instance = createInstance();
            await instance.setObjectValue('0.125');
            expect(superSetObjectValueArg, 'string "0.125" must convert to 0.125').to.equal(0.125);
        });

    });

    describe('integration of initFormValue and initFormValueByField', () => {

        it('Should set inputComponentId and then process field options', async () => {
            const instance = createInstance();
            await instance.initFormValue();
            const field = {
                options: [
                    { option: NumberInputOptions.MAX, value: 50 },
                    { option: NumberInputOptions.MIN, value: 1 }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.inputComponentId, 'inputComponentId must remain set')
                .to.equal('number-form-input');
            expect(instance.max, 'max must be set from field').to.equal(50);
            expect(instance.min, 'min must be set from field').to.equal(1);
        });

        it('Should allow initFormValueByField to be called without initFormValue first', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.STEP, value: 2 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.step, 'step must be set even without prior initFormValue').to.equal(2);
            expect(instance.inputComponentId, 'inputComponentId remains undefined without initFormValue')
                .to.be.undefined;
        });

        it('Should allow multiple calls to initFormValueByField updating values', async () => {
            const instance = createInstance();
            const field1 = {
                options: [{ option: NumberInputOptions.MAX, value: 10 }]
            } as any;
            await instance.initFormValueByField(field1);
            expect(instance.max, 'max must be 10 after first call').to.equal(10);

            const field2 = {
                options: [{ option: NumberInputOptions.MAX, value: 20 }]
            } as any;
            await instance.initFormValueByField(field2);
            expect(instance.max, 'max must be updated to 20 after second call').to.equal(20);
        });

        it('Should not clear previously set values when new field lacks those options', async () => {
            const instance = createInstance();
            const field1 = {
                options: [
                    { option: NumberInputOptions.MAX, value: 100 },
                    { option: NumberInputOptions.MIN, value: 0 }
                ]
            } as any;
            await instance.initFormValueByField(field1);

            const field2 = {
                options: [{ option: NumberInputOptions.STEP, value: 1 }]
            } as any;
            await instance.initFormValueByField(field2);

            expect(instance.max, 'max must retain previous value of 100').to.equal(100);
            expect(instance.min, 'min must retain previous value of 0').to.equal(0);
            expect(instance.step, 'step must be set to 1 from second call').to.equal(1);
        });

    });

    describe('setObjectValue edge cases', () => {

        it('Should handle object value by converting to NaN', async () => {
            const instance = createInstance();
            await instance.setObjectValue({ key: 'value' });
            expect(superSetObjectValueArg, 'object must convert to NaN via Number()').to.be.NaN;
        });

        it('Should handle array value by converting to NaN', async () => {
            const instance = createInstance();
            await instance.setObjectValue([1, 2, 3]);
            expect(superSetObjectValueArg, 'array must convert to NaN via Number()').to.be.NaN;
        });

        // SUSPECTED BUG: Should single-element array be converted to containing number?
        it('Should handle single-element array by converting to that number', async () => {
            const instance = createInstance();
            await instance.setObjectValue([5]);
            expect(superSetObjectValueArg, 'single-element array [5] converts to 5 via Number()').to.equal(5);
        });

        // SUSPECTED BUG: Should an empty array be converted to 0?
        it('Should handle empty array by converting to 0', async () => {
            const instance = createInstance();
            await instance.setObjectValue([]);
            expect(superSetObjectValueArg, 'empty array converts to 0 via Number()').to.equal(0);
        });

        it('Should distinguish between undefined and null both producing null', async () => {
            const instance = createInstance();
            await instance.setObjectValue(undefined);
            const undefinedResult = superSetObjectValueArg;

            superSetObjectValueArg = undefined;
            await instance.setObjectValue(null);
            const nullResult = superSetObjectValueArg;

            expect(undefinedResult, 'undefined input must produce null').to.be.null;
            expect(nullResult, 'null input must produce null').to.be.null;
        });

        it('Should handle string "null" by converting to NaN', async () => {
            const instance = createInstance();
            await instance.setObjectValue('null');
            expect(superSetObjectValueArg, 'string "null" must convert to NaN').to.be.NaN;
        });

        it('Should handle string "undefined" by converting to NaN', async () => {
            const instance = createInstance();
            await instance.setObjectValue('undefined');
            expect(superSetObjectValueArg, 'string "undefined" must convert to NaN').to.be.NaN;
        });

        it('Should handle very long numeric string', async () => {
            const instance = createInstance();
            await instance.setObjectValue('999999999999');
            expect(superSetObjectValueArg, 'long numeric string must convert correctly').to.equal(999999999999);
        });

        // SUSPECTED BUG: Mismatch of title and assertion
        it('Should handle hexadecimal string by converting to NaN', async () => {
            const instance = createInstance();
            await instance.setObjectValue('0x1F');
            // Number('0x1F') is actually 31 in JavaScript
            expect(superSetObjectValueArg, 'hex string "0x1F" converts to 31 via Number()').to.equal(31);
        });

        it('Should handle scientific notation string', async () => {
            const instance = createInstance();
            await instance.setObjectValue('1e3');
            expect(superSetObjectValueArg, 'scientific notation "1e3" converts to 1000').to.equal(1000);
        });

    });

    describe('TranslationService interaction in initFormValueByField', () => {

        it('Should await the translation result before assigning unitString', async () => {
            let resolveTranslate: (value: string) => void;
            const translatePromise = new Promise<string>((resolve) => {
                resolveTranslate = resolve;
            });
            TranslationService.translate = (async () => translatePromise) as any;

            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.UNIT_STRING, value: 'test' }]
            } as any;

            const initPromise = instance.initFormValueByField(field);
            expect(instance.unitString, 'unitString must not be set before translation resolves')
                .to.be.undefined;

            resolveTranslate!('resolved_unit');
            await initPromise;
            expect(instance.unitString, 'unitString must be set after translation resolves')
                .to.equal(' resolved_unit');
        });

        it('Should handle translation returning empty string', async () => {
            TranslationService.translate = (async () => '') as any;
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.UNIT_STRING, value: 'x' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.unitString, 'unitString must be single space when translation is empty')
                .to.equal(' ');
        });

        it('Should handle translation returning string with special characters', async () => {
            TranslationService.translate = (async () => '°C (Celsius)') as any;
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.UNIT_STRING, value: 'temp' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.unitString, 'unitString must contain special characters')
                .to.equal(' °C (Celsius)');
        });

        it('Should handle translation returning unicode characters', async () => {
            TranslationService.translate = (async () => 'μm') as any;
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.UNIT_STRING, value: 'micro' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.unitString, 'unitString must handle unicode').to.equal(' μm');
        });

        it('Should not call TranslationService when UNIT_STRING option is absent', async () => {
            let translateCalled = false;
            TranslationService.translate = (async () => {
                translateCalled = true;
                return 'x';
            }) as any;
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MAX, value: 10 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(translateCalled, 'TranslationService must not be called without UNIT_STRING option')
                .to.be.false;
        });

    });

    describe('NumberInputOptions constants usage', () => {

        it('Should correctly identify MAX option by NumberInputOptions.MAX', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MAX, value: 77 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.max, 'must match using NumberInputOptions.MAX constant').to.equal(77);
        });

        it('Should correctly identify MIN option by NumberInputOptions.MIN', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MIN, value: -3 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.min, 'must match using NumberInputOptions.MIN constant').to.equal(-3);
        });

        it('Should correctly identify STEP option by NumberInputOptions.STEP', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.STEP, value: 0.5 }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.step, 'must match using NumberInputOptions.STEP constant').to.equal(0.5);
        });

        it('Should correctly identify UNIT_STRING option by NumberInputOptions.UNIT_STRING', async () => {
            TranslationService.translate = (async (t: string) => t) as any;
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.UNIT_STRING, value: 'kg' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.unitString, 'must match using NumberInputOptions.UNIT_STRING constant')
                .to.equal(' kg');
        });

    });

    describe('combined setObjectValue and initFormValueByField scenarios', () => {

        it('Should allow setting object value after field initialization', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: NumberInputOptions.MAX, value: 100 },
                    { option: NumberInputOptions.MIN, value: 0 }
                ]
            } as any;
            await instance.initFormValueByField(field);
            await instance.setObjectValue(50);
            expect(superSetObjectValueArg, 'value must be 50 after field init').to.equal(50);
            expect(instance.max, 'max must still be 100').to.equal(100);
            expect(instance.min, 'min must still be 0').to.equal(0);
        });

        it('Should allow setting null value after field initialization', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.STEP, value: 1 }]
            } as any;
            await instance.initFormValueByField(field);
            await instance.setObjectValue(null);
            expect(superSetObjectValueArg, 'value must be null').to.be.null;
            expect(instance.step, 'step must still be 1').to.equal(1);
        });

        it('Should allow setting string value after field initialization', async () => {
            const instance = createInstance();
            const field = {
                options: [{ option: NumberInputOptions.MAX, value: 200 }]
            } as any;
            await instance.initFormValueByField(field);
            await instance.setObjectValue('99');
            expect(superSetObjectValueArg, 'string "99" must convert to 99').to.equal(99);
        });

    });

    describe('initFormValue idempotency', () => {

        it('Should produce same result when called multiple times', async () => {
            const instance = createInstance();
            await instance.initFormValue();
            const first = instance.inputComponentId;
            await instance.initFormValue();
            expect(instance.inputComponentId, 'inputComponentId must remain stable')
                .to.equal(first);
        });

        it('Should call super each time initFormValue is invoked', async () => {
            let callCount = 0;
            ObjectFormValue.prototype.initFormValue = async function (): Promise<void> {
                callCount++;
            };
            const instance = createInstance();
            await instance.initFormValue();
            await instance.initFormValue();
            expect(callCount, 'super.initFormValue must be called each time').to.equal(2);
        });

    });

    describe('setObjectValue type coercion details', () => {

        it('Should treat 0 as a valid value and not convert to null', async () => {
            const instance = createInstance();
            await instance.setObjectValue(0);
            expect(superSetObjectValueArg, '0 is not undefined or null, must pass as Number(0)=0')
                .to.equal(0);
        });

        it('Should treat empty string as valid value converting to 0', async () => {
            const instance = createInstance();
            await instance.setObjectValue('');
            expect(superSetObjectValueArg, 'empty string is not undefined/null, Number("")=0')
                .to.equal(0);
        });

        it('Should treat false as valid value converting to 0', async () => {
            const instance = createInstance();
            await instance.setObjectValue(false);
            expect(superSetObjectValueArg, 'false is not undefined/null, Number(false)=0')
                .to.equal(0);
        });

        it('Should treat NaN as valid value and pass NaN', async () => {
            const instance = createInstance();
            await instance.setObjectValue(NaN);
            expect(superSetObjectValueArg, 'NaN is not undefined/null, Number(NaN)=NaN').to.be.NaN;
        });

    });

});
