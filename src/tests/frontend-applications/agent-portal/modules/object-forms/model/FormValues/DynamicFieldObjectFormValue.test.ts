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

import { DynamicFieldObjectFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFieldObjectFormValue';
import { ObjectFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/ObjectFormValue';
import { KIXObjectProperty } from '../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';
import { KIXObjectType } from '../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectService } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { DynamicFieldTypes } from '../../../../../../../frontend-applications/agent-portal/modules/dynamic-fields/model/DynamicFieldTypes';
import { DynamicFieldValue } from '../../../../../../../frontend-applications/agent-portal/modules/dynamic-fields/model/DynamicFieldValue';
import { DynamicFormFieldOption } from '../../../../../../../frontend-applications/agent-portal/modules/dynamic-fields/webapp/core';
import { TranslationService } from '../../../../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { DynamicFieldAffectedAssetFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFields/DynamicFieldAffectedAssetFormValue';
import { DynamicFieldChecklistFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFields/DynamicFieldChecklistFormValue';
import { DynamicFieldCIReferenceFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFields/DynamicFieldCIReferenceFormValue';
import { DynamicFieldCountableFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFields/DynamicFieldCountableFormValue';
import { DynamicFieldDateTimeFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFields/DynamicFieldDateTimeFormValue';
import { DynamicFieldSelectionFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFields/DynamicFieldSelectionFormValue';
import { DynamicFieldTableFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFields/DynamicFieldTableFormValue';
import { DynamicFieldTextAreaFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFields/DynamicFieldTextAreaFormValue';
import { DynamicFieldTextFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFields/DynamicFieldTextFormValue';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Frontend / Agent Portal / Object Forms / Model / Form Values / DynamicFieldObjectFormValue', () => {

    let loadCalls: Array<{ name: string; objectType: any; force: boolean }>;
    let getDynamicFieldNameCalls: any[];
    let translateCalls: any[];
    let consoleWarnCalls: any[][];
    let setInitialStateCalls: Array<{ target: any; args: any[] }>;
    let restoreFns: Array<() => void>;

    function stubProperty(target: any, property: string, value: any): void {
        if (!target) {
            return;
        }

        const had = Object.prototype.hasOwnProperty.call(target, property);
        const original = target[property];

        target[property] = value;
        restoreFns.push(() => {
            if (had) {
                target[property] = original;
            } else {
                delete target[property];
            }
        });
    }

    function createMapper(extensions?: any, form?: any): any {
        return {
            extensions: extensions === undefined ? [] : extensions,
            form: form === undefined ? {} : form
        };
    }

    function createParent(object?: any, mapper?: any): DynamicFieldObjectFormValue {
        return new DynamicFieldObjectFormValue(
            'DynamicFields',
            object === undefined ? { DynamicFields: [] } : object,
            mapper === undefined ? createMapper() : mapper,
            null as any
        );
    }

    function createField(nameValue: any, option?: any): any {
        return {
            options: [{
                option: option === undefined ? DynamicFormFieldOption.FIELD_NAME : option,
                value: nameValue
            }]
        };
    }

    function createDynamicFieldValue(name?: string, value?: any): DynamicFieldValue {
        const dfv = new DynamicFieldValue();
        (dfv as any).Name = name;
        (dfv as any).Value = value === undefined ? null : value;
        return dfv;
    }

    function createFakeFormValue(mapper?: any): any {
        return {
            label: undefined,
            isControlledByParent: false,
            fieldId: undefined,
            objectValueMapper: mapper,
            setInitialState: function(this: any, ...args: any[]): void {
                setInitialStateCalls.push({ target: this, args });
            },
            initFormValueByField: async (): Promise<void> => undefined,
            disable: async (): Promise<void> => undefined
        };
    }

    function createExtension(returnValue: any, log?: any[]): any {
        return {
            createDynamicFieldFormValue: async (dynamicField: any, dynamicFieldValue: any, parent: any): Promise<any> => {
                if (log) {
                    log.push({ dynamicField, dynamicFieldValue, parent });
                }
                return returnValue;
            }
        };
    }

    function createMatchingPages(dfName: any, fieldId: string): any[] {
        return [{
            groups: [{
                formFields: [{
                    id: fieldId,
                    property: KIXObjectProperty.DYNAMIC_FIELDS,
                    options: [{
                        option: DynamicFormFieldOption.FIELD_NAME,
                        value: dfName
                    }]
                }]
            }]
        }];
    }

    beforeEach(() => {
        restoreFns = [];
        loadCalls = [];
        getDynamicFieldNameCalls = [];
        translateCalls = [];
        consoleWarnCalls = [];
        setInitialStateCalls = [];

        stubProperty(KIXObjectService, 'loadDynamicField', async (name: string, objectType: any, force: boolean) => {
            loadCalls.push({ name, objectType, force });
            return null;
        });

        stubProperty(KIXObjectService, 'getDynamicFieldName', (property: any) => {
            getDynamicFieldNameCalls.push(property);
            return property;
        });

        stubProperty(TranslationService, 'translate', async (label: any) => {
            translateCalls.push(label);
            return `translated:${label}`;
        });

        stubProperty(console, 'warn', (...args: any[]) => {
            consoleWarnCalls.push(args);
        });

        const protos: any[] = [
            ObjectFormValue,
            DynamicFieldCountableFormValue,
            DynamicFieldSelectionFormValue,
            DynamicFieldAffectedAssetFormValue,
            DynamicFieldCIReferenceFormValue,
            DynamicFieldTableFormValue,
            DynamicFieldChecklistFormValue,
            DynamicFieldTextFormValue,
            DynamicFieldTextAreaFormValue,
            DynamicFieldDateTimeFormValue
        ];

        protos.forEach((cls) => {
            if (cls && cls.prototype) {
                stubProperty(cls.prototype, 'setInitialState', function(this: any, ...args: any[]): void {
                    setInitialStateCalls.push({ target: this, args });
                });
            }
        });
    });

    afterEach(() => {
        while (restoreFns.length) {
            restoreFns.pop()();
        }
    });

    describe('constructor', () => {

        it('Should store property, object, mapper and parent', () => {
            const object = { DynamicFields: [] } as any;
            const mapper = createMapper();

            const formValue = new DynamicFieldObjectFormValue('MyProperty', object, mapper, null as any);
            const anyFormValue = formValue as any;

            expect(anyFormValue.property, 'property must be taken from constructor').to.equal('MyProperty');
            expect(anyFormValue.object, 'object must be stored').to.equal(object);
            expect(anyFormValue.objectValueMapper, 'mapper must be stored').to.equal(mapper);
            expect(anyFormValue.parent, 'parent must be null when constructed with null').to.be.null;
        });

        it('Should initialize visibility and enabled state', () => {
            const formValue = createParent() as any;

            expect(formValue.visible, 'dynamic field container must start hidden').to.be.false;
            expect(formValue.enabled, 'dynamic field container must start enabled').to.be.true;
        });

        it('Should initialize UI configuration flags', () => {
            const formValue = createParent() as any;

            expect(formValue.showInUI, 'container must not be shown in UI by default').to.be.false;
            expect(formValue.isConfigurable, 'container must not be configurable by default').to.be.false;
        });

        it('Should initialize value with an empty array', () => {
            const formValue = createParent() as any;

            expect(Array.isArray(formValue.value), 'value must be an array').to.be.true;
            expect(formValue.value.length, 'value must be empty initially').to.equal(0);
        });

        it('Should expose the count container flag', () => {
            const formValue = createParent() as any;

            expect(formValue.COUNT_CONTAINER, 'COUNT_CONTAINER is defined as true in source').to.be.true;
        });

        it('Should initialize child form values as an array', () => {
            const formValue = createParent() as any;

            expect(Array.isArray(formValue.formValues), 'formValues must be usable by createFormValue').to.be.true;
        });

        it('Should accept undefined parent', () => {
            const formValue = new DynamicFieldObjectFormValue('p', {} as any, createMapper(), undefined as any) as any;

            expect(formValue.parent, 'parent must be undefined when passed undefined').to.be.undefined;
        });

    });

    describe('createDFFormValues', () => {

        it('Should not call createFormValue for empty DynamicFields', async () => {
            const parent = createParent({ DynamicFields: [] });
            const calls: any[] = [];

            stubProperty(parent, 'createFormValue', async (...args: any[]) => {
                calls.push(args);
                return undefined;
            });

            await parent.createDFFormValues();

            expect(calls.length, 'no dynamic fields means no creation calls').to.equal(0);
        });

        it('Should call createFormValue for every dynamic field value', async () => {
            const object = { DynamicFields: [{ Name: 'A' }, { Name: 'B' }] };
            const parent = createParent(object);
            const calls: any[] = [];

            stubProperty(parent, 'createFormValue', async (...args: any[]) => {
                calls.push(args);
                return undefined;
            });

            await parent.createDFFormValues();

            expect(calls.length, 'each DynamicFields entry must be processed').to.equal(2);
            expect(calls[0][0], 'first entry name must be passed').to.equal('A');
            expect(calls[1][0], 'second entry name must be passed').to.equal('B');
        });

        it('Should pass the original dynamic field value object to createFormValue', async () => {
            const df1 = { Name: 'A', Value: 1 };
            const parent = createParent({ DynamicFields: [df1] });
            const calls: any[] = [];

            stubProperty(parent, 'createFormValue', async (...args: any[]) => {
                calls.push(args);
                return undefined;
            });

            await parent.createDFFormValues();

            expect(calls[0][1], 'the original df value object must be forwarded').to.equal(df1);
        });

        it('Should preserve the order of dynamic field values', async () => {
            const object = { DynamicFields: [{ Name: '1' }, { Name: '2' }, { Name: '3' }] };
            const parent = createParent(object);
            const names: string[] = [];

            stubProperty(parent, 'createFormValue', async (name: string) => {
                names.push(name);
                return undefined;
            });

            await parent.createDFFormValues();

            expect(names.join(','), 'order must match DynamicFields array').to.equal('1,2,3');
        });

        it('Should call createFormValue with undefined name when entry has no name', async () => {
            const parent = createParent({ DynamicFields: [{ Value: 'x' }] });
            const calls: any[] = [];

            stubProperty(parent, 'createFormValue', async (...args: any[]) => {
                calls.push(args);
                return undefined;
            });

            await parent.createDFFormValues();

            expect(calls[0][0], 'missing Name must result in undefined').to.be.undefined;
        });

        it('Should call createFormValue with null entry when DynamicFields contains null', async () => {
            const parent = createParent({ DynamicFields: [null] });
            const calls: any[] = [];

            stubProperty(parent, 'createFormValue', async (...args: any[]) => {
                calls.push(args);
                return undefined;
            });

            await parent.createDFFormValues();

            expect(calls[0][0], 'null entry has no name').to.be.undefined;
            expect(calls[0][1], 'null entry must be passed as-is').to.be.null;
        });

        it('Should resolve when DynamicFields is undefined', async () => {
            const parent = createParent({ DynamicFields: undefined });
            const calls: any[] = [];

            stubProperty(parent, 'createFormValue', async (...args: any[]) => {
                calls.push(args);
                return undefined;
            });

            await parent.createDFFormValues();

            // Characterization: the runtime implementation fulfils for undefined DynamicFields and creates no child values.
            expect(calls.length, 'undefined DynamicFields must not create form values').to.equal(0);
        });

        it('Should resolve when DynamicFields is null', async () => {
            const parent = createParent({ DynamicFields: null });
            const calls: any[] = [];

            stubProperty(parent, 'createFormValue', async (...args: any[]) => {
                calls.push(args);
                return undefined;
            });

            await parent.createDFFormValues();

            // Characterization: the runtime implementation fulfils for null DynamicFields and creates no child values.
            expect(calls.length, 'null DynamicFields must not create form values').to.equal(0);
        });

        it('Should reject when the bound object is null', async () => {
            const parent = createParent();
            (parent as any).object = null;

            await expect(
                parent.createDFFormValues(),
                'reading DynamicFields from null must throw'
            ).to.eventually.be.rejected;
        });

        it('Should reject when DynamicFields is not iterable', async () => {
            const parent = createParent({ DynamicFields: { length: 1 } });

            await expect(
                parent.createDFFormValues(),
                'for-of requires iterable'
            ).to.eventually.be.rejected;
        });

        it('Should propagate rejections from createFormValue', async () => {
            const parent = createParent({ DynamicFields: [{ Name: 'A' }] });

            stubProperty(parent, 'createFormValue', async () => {
                throw new Error('create failed');
            });

            await expect(
                parent.createDFFormValues(),
                'child rejection must bubble'
            ).to.eventually.be.rejected;
        });

        it('Should load each dynamic field when using the real createFormValue implementation', async () => {
            const parent = createParent({ DynamicFields: [{ Name: 'DF1' }, { Name: 'DF2' }] });

            await parent.createDFFormValues();

            expect(loadCalls.length, 'real createFormValue loads each field').to.equal(2);
            expect(loadCalls[0].name, 'first load must use first name').to.equal('DF1');
            expect(loadCalls[1].name, 'second load must use second name').to.equal('DF2');
        });

    });

    describe('initFormValue', () => {

        it('Should reset inputComponentId to null', async () => {
            const parent = createParent() as any;
            parent.inputComponentId = 'component';

            await parent.initFormValue();

            expect(parent.inputComponentId, 'initFormValue clears component id').to.be.null;
        });

        it('Should hide the container', async () => {
            const parent = createParent() as any;
            parent.visible = true;

            await parent.initFormValue();

            expect(parent.visible, 'initFormValue must reset visible to false').to.be.false;
        });

        it('Should enable the container', async () => {
            const parent = createParent() as any;
            parent.enabled = false;

            await parent.initFormValue();

            expect(parent.enabled, 'initFormValue must reset enabled to true').to.be.true;
        });

        it('Should keep existing child form values', async () => {
            const parent = createParent() as any;
            const child = { property: 'x' };
            parent.formValues = [child];

            await parent.initFormValue();

            expect(parent.formValues.length, 'child form values must not be removed').to.equal(1);
            expect(parent.formValues[0], 'existing child must remain').to.equal(child);
        });

    });

    describe('initFormValueByField', () => {

        it('Should initialize an existing form value when it can be found', async () => {
            const parent = createParent();
            const field = createField('DF1');
            const initCalls: any[] = [];
            const findCalls: any[] = [];
            const fake = {
                initFormValueByField: async (f: any) => {
                    initCalls.push(f);
                }
            };

            stubProperty(parent, 'findFormValue', (prop: any) => {
                findCalls.push(prop);
                return fake;
            });

            await parent.initFormValueByField(field);

            expect(findCalls[0], 'lookup must use the configured field name').to.equal('DF1');
            expect(initCalls.length, 'found value must be initialized').to.equal(1);
            expect(initCalls[0], 'field configuration must be forwarded').to.equal(field);
        });

        it('Should not create a form value when one already exists', async () => {
            const parent = createParent();
            const field = createField('DF1');
            const fake = { initFormValueByField: async () => undefined };
            const createCalls: any[] = [];

            stubProperty(parent, 'findFormValue', () => fake);
            stubProperty(parent, 'createFormValue', async (...args: any[]) => {
                createCalls.push(args);
                return undefined;
            });

            await parent.initFormValueByField(field);

            expect(createCalls.length, 'existing value short-circuits creation').to.equal(0);
        });

        it('Should create a missing form value from object dynamic fields', async () => {
            const df = { Name: 'DF1', Value: 'v' };
            const parent = createParent({ DynamicFields: [df] });
            const field = createField('DF1');
            const fake = createFakeFormValue(createMapper());
            const initCalls: any[] = [];
            const createCalls: any[] = [];

            fake.initFormValueByField = async (f: any) => {
                initCalls.push(f);
            };

            stubProperty(parent, 'findFormValue', () => undefined);
            stubProperty(parent, 'createFormValue', async (name: any, dfv: any) => {
                createCalls.push({ name, dfv });
                return fake;
            });

            await parent.initFormValueByField(field);

            expect(createCalls.length, 'missing value must be created').to.equal(1);
            expect(createCalls[0].name, 'creation must use field name').to.equal('DF1');
            expect(createCalls[0].dfv, 'matching object dynamic field must be used').to.equal(df);
            expect(initCalls[0], 'created value must be initialized').to.equal(field);
        });

        it('Should create with undefined dynamic field value when object has no match', async () => {
            const parent = createParent({ DynamicFields: [{ Name: 'Other' }] });
            const field = createField('DF1');
            const fake = createFakeFormValue(createMapper());
            const createCalls: any[] = [];

            stubProperty(parent, 'findFormValue', () => undefined);
            stubProperty(parent, 'createFormValue', async (name: any, dfv: any) => {
                createCalls.push({ name, dfv });
                return fake;
            });

            await parent.initFormValueByField(field);

            expect(createCalls[0].dfv, 'no matching DynamicFields entry must yield undefined').to.be.undefined;
        });

        it('Should create with undefined dynamic field value when DynamicFields is undefined', async () => {
            const parent = createParent({ DynamicFields: undefined });
            const field = createField('DF1');
            const fake = createFakeFormValue(createMapper());
            const createCalls: any[] = [];

            stubProperty(parent, 'findFormValue', () => undefined);
            stubProperty(parent, 'createFormValue', async (name: any, dfv: any) => {
                createCalls.push({ name, dfv });
                return fake;
            });

            await parent.initFormValueByField(field);

            expect(createCalls[0].dfv, 'missing DynamicFields array must yield undefined').to.be.undefined;
        });

        it('Should warn when no form value can be found or created', async () => {
            const parent = createParent();
            const field = createField('DF1');

            stubProperty(parent, 'findFormValue', () => undefined);
            stubProperty(parent, 'createFormValue', async () => undefined);

            await parent.initFormValueByField(field);

            expect(consoleWarnCalls.length, 'source writes two warnings').to.equal(2);
            expect(
                consoleWarnCalls[0][0],
                'first warning must mention the field name'
            ).to.include('Could not find/create form value for dynamic field DF1');
            expect(consoleWarnCalls[1][0], 'second warning must log the field').to.equal(field);
        });

        it('Should warn with undefined when the field name option is missing', async () => {
            const parent = createParent();
            const field = { options: [] };

            stubProperty(parent, 'findFormValue', () => undefined);
            stubProperty(parent, 'createFormValue', async () => undefined);

            await parent.initFormValueByField(field as any);

            expect(
                consoleWarnCalls[0][0],
                'missing option value must be reported as undefined'
            ).to.include('undefined');
        });

        it('Should call findFormValue with undefined when the field name option is missing', async () => {
            const parent = createParent();
            const field = { options: [] };
            const findCalls: any[] = [];

            stubProperty(parent, 'findFormValue', (prop: any) => {
                findCalls.push(prop);
                return undefined;
            });
            stubProperty(parent, 'createFormValue', async () => undefined);

            await parent.initFormValueByField(field as any);

            expect(findCalls[0], 'no option means undefined lookup key').to.be.undefined;
        });

        it('Should call createFormValue with undefined when the field name option is missing', async () => {
            const parent = createParent();
            const field = { options: [] };
            const createCalls: any[] = [];

            stubProperty(parent, 'findFormValue', () => undefined);
            stubProperty(parent, 'createFormValue', async (name: any) => {
                createCalls.push(name);
                return undefined;
            });

            await parent.initFormValueByField(field as any);

            expect(createCalls[0], 'no option means undefined creation key').to.be.undefined;
        });

        it('Should reject when field options are undefined', async () => {
            const parent = createParent();

            await expect(
                parent.initFormValueByField({ options: undefined } as any),
                'options.find must throw'
            ).to.eventually.be.rejected;
        });

        it('Should reject when the field configuration is null', async () => {
            const parent = createParent();

            await expect(
                parent.initFormValueByField(null as any),
                'accessing options of null must throw'
            ).to.eventually.be.rejected;
        });

        it('Should propagate rejections from the initialized form value', async () => {
            const parent = createParent();
            const field = createField('DF1');
            const fake = {
                initFormValueByField: async () => {
                    throw new Error('init failed');
                }
            };

            stubProperty(parent, 'findFormValue', () => fake);

            await expect(
                parent.initFormValueByField(field),
                'child init rejection must bubble'
            ).to.eventually.be.rejected;
        });

        it('Should propagate rejections from createFormValue', async () => {
            const parent = createParent();
            const field = createField('DF1');

            stubProperty(parent, 'findFormValue', () => undefined);
            stubProperty(parent, 'createFormValue', async () => {
                throw new Error('create failed');
            });

            await expect(
                parent.initFormValueByField(field),
                'creation rejection must bubble'
            ).to.eventually.be.rejected;
        });

        it('Should not warn when a form value is successfully created', async () => {
            const parent = createParent();
            const field = createField('DF1');
            const fake = createFakeFormValue(createMapper());

            stubProperty(parent, 'findFormValue', () => undefined);
            stubProperty(parent, 'createFormValue', async () => fake);

            await parent.initFormValueByField(field);

            expect(consoleWarnCalls.length, 'successful creation must not warn').to.equal(0);
        });

    });

    describe('disable', () => {

        it('Should resolve when no child form values exist', async () => {
            const parent = createParent() as any;
            parent.formValues = [];

            const result = await parent.disable();

            expect(result, 'disable resolves without value').to.be.undefined;
        });

        it('Should disable a single child form value', async () => {
            const parent = createParent() as any;
            let called = 0;

            parent.formValues = [{
                disable: async () => {
                    called++;
                }
            }];

            await parent.disable();

            expect(called, 'child disable must be called').to.equal(1);
        });

        it('Should disable all child form values', async () => {
            const parent = createParent() as any;
            const calls: number[] = [];

            parent.formValues = [
                {
                    disable: async () => {
                        calls.push(1);
                    }
                },
                {
                    disable: async () => {
                        calls.push(2);
                    }
                }
            ];

            await parent.disable();

            expect(calls.length, 'every child must be disabled').to.equal(2);
        });

        it('Should await child disabling in array order', async () => {
            const parent = createParent() as any;
            const calls: number[] = [];

            parent.formValues = [
                {
                    disable: async () => {
                        calls.push(1);
                    }
                },
                {
                    disable: async () => {
                        calls.push(2);
                    }
                }
            ];

            await parent.disable();

            expect(calls.join(','), 'order must be preserved').to.equal('1,2');
        });

        it('Should propagate a rejection from a child disable call', async () => {
            const parent = createParent() as any;

            parent.formValues = [{
                disable: async () => {
                    throw new Error('fail');
                }
            }];

            await expect(
                parent.disable(),
                'child rejection must bubble'
            ).to.eventually.be.rejected;
        });

        it('Should stop disabling after a child rejection', async () => {
            const parent = createParent() as any;
            let secondCalled = 0;

            parent.formValues = [
                {
                    disable: async () => {
                        throw new Error('fail');
                    }
                },
                {
                    disable: async () => {
                        secondCalled++;
                    }
                }
            ];

            await expect(
                parent.disable(),
                'first child rejects'
            ).to.eventually.be.rejected;

            expect(secondCalled, 'sequential await prevents later children').to.equal(0);
        });

        it('Should resolve when formValues is not an array', async () => {
            const parent = createParent() as any;
            parent.formValues = null;

            const result = await parent.disable();

            expect(result, 'non-array formValues is ignored by guard').to.be.undefined;
        });

        it('Should resolve when formValues is undefined', async () => {
            const parent = createParent() as any;
            parent.formValues = undefined;

            const result = await parent.disable();

            expect(result, 'undefined formValues is ignored by guard').to.be.undefined;
        });

        it('Should reject when a child entry is null', async () => {
            const parent = createParent() as any;
            parent.formValues = [null];

            await expect(
                parent.disable(),
                'null child has no disable method'
            ).to.eventually.be.rejected;
        });

        it('Should reject when a child has no disable method', async () => {
            const parent = createParent() as any;
            parent.formValues = [{}];

            await expect(
                parent.disable(),
                'missing disable must throw'
            ).to.eventually.be.rejected;
        });

    });

    describe('createFormValue / dynamic field value initialization', () => {

        it('Should not add a provided dynamic field value to the value array', async () => {
            const parent = createParent() as any;
            const dfv = createDynamicFieldValue('DF1', 'v');

            await parent.createFormValue('DF1', dfv, false);

            expect(parent.value.length, 'provided values are not appended').to.equal(0);
        });

        it('Should create and append a dynamic field value when omitted', async () => {
            const parent = createParent() as any;

            await parent.createFormValue('DF1', undefined, false);

            expect(parent.value.length, 'a new value must be appended').to.equal(1);
            expect(parent.value[0], 'appended value must be a DynamicFieldValue').to.be.instanceOf(DynamicFieldValue);
        });

        it('Should initialize the created dynamic field value with name and null value', async () => {
            const parent = createParent() as any;

            await parent.createFormValue('DF1', undefined, false);

            expect(parent.value[0].Name, 'name must be the requested df name').to.equal('DF1');
            expect(parent.value[0].Value, 'value must be null').to.be.null;
        });

        it('Should append to existing dynamic field values', async () => {
            const parent = createParent() as any;
            const existing = createDynamicFieldValue('Old');
            parent.value = [existing];

            await parent.createFormValue('New', undefined, false);

            expect(parent.value.length, 'existing values must be kept').to.equal(2);
            expect(parent.value[0], 'existing value remains first').to.equal(existing);
            expect(parent.value[1].Name, 'new value is appended').to.equal('New');
        });

        it('Should create a value with undefined name when dfName is undefined', async () => {
            const parent = createParent() as any;

            await parent.createFormValue(undefined as any, undefined, false);

            expect(parent.value[0].Name, 'undefined dfName must be stored as undefined').to.be.undefined;
        });

        it('Should not append a created value when value is not an array', async () => {
            const fake = createFakeFormValue(createMapper());
            const mapper = createMapper([createExtension(fake)]);
            const parent = createParent({}, mapper) as any;
            parent.value = null;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: 'Ignored', Label: 'L' }));

            await parent.createFormValue('DF1', undefined, false);

            expect(parent.value, 'non-array value must not be mutated').to.be.null;
        });

        it('Should pass the created dynamic field value to extensions', async () => {
            const log: any[] = [];
            const fake = createFakeFormValue(createMapper());
            const mapper = createMapper([createExtension(fake, log)]);
            const parent = createParent({}, mapper) as any;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: 'Ignored', Label: 'L' }));

            await parent.createFormValue('DF1', undefined, false);

            expect(log[0].dynamicFieldValue, 'extension must receive created value').to.equal(parent.value[0]);
        });

        it('Should append the created value even when no dynamic field can be loaded', async () => {
            const parent = createParent() as any;

            const result = await parent.createFormValue('DF1', undefined, false);

            expect(result, 'without dynamic field no form value is created').to.be.undefined;
            expect(parent.value.length, 'value creation happens before loading').to.equal(1);
        });

        it('Should pass a provided dynamic field value unchanged to extensions', async () => {
            const log: any[] = [];
            const fake = createFakeFormValue(createMapper());
            const mapper = createMapper([createExtension(fake, log)]);
            const parent = createParent({}, mapper);
            const dfv = createDynamicFieldValue('DF1', 'v');

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: 'Ignored', Label: 'L' }));

            await parent.createFormValue('DF1', dfv, false);

            expect(log[0].dynamicFieldValue, 'extension must receive the provided value').to.equal(dfv);
        });

    });

    describe('createFormValue / mapper extensions', () => {

        it('Should not call extensions when no dynamic field is loaded', async () => {
            const log: any[] = [];
            const mapper = createMapper([createExtension(createFakeFormValue(createMapper()), log)]);
            const parent = createParent({}, mapper);

            await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false);

            expect(log.length, 'extensions are only used for loaded dynamic fields').to.equal(0);
        });

        it('Should use the form value returned by an extension', async () => {
            const fake = createFakeFormValue(createMapper());
            const mapper = createMapper([createExtension(fake)]);
            const parent = createParent({}, mapper);

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: DynamicFieldTypes.TEXT, Label: 'L' }));

            const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false);

            expect(result, 'extension result must be returned').to.equal(fake);
        });

        it('Should pass dynamic field, value and parent to the extension', async () => {
            const log: any[] = [];
            const fake = createFakeFormValue(createMapper());
            const mapper = createMapper([createExtension(fake, log)]);
            const parent = createParent({}, mapper);
            const dynamicField = { FieldType: DynamicFieldTypes.TEXT, Label: 'L' };
            const dfv = createDynamicFieldValue('DF1');

            stubProperty(KIXObjectService, 'loadDynamicField', async () => dynamicField);

            await parent.createFormValue('DF1', dfv, false);

            expect(log[0].dynamicField, 'dynamic field must be forwarded').to.equal(dynamicField);
            expect(log[0].dynamicFieldValue, 'dynamic field value must be forwarded').to.equal(dfv);
            expect(log[0].parent, 'parent form value must be forwarded').to.equal(parent);
        });

        it('Should stop calling extensions after the first returned form value', async () => {
            const log1: any[] = [];
            const log2: any[] = [];
            const log3: any[] = [];
            const fake = createFakeFormValue(createMapper());

            const mapper = createMapper([
                createExtension(undefined, log1),
                createExtension(fake, log2),
                createExtension(createFakeFormValue(createMapper()), log3)
            ]);

            const parent = createParent({}, mapper);

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: DynamicFieldTypes.TEXT, Label: 'L' }));

            const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false);

            expect(result, 'second extension result must be used').to.equal(fake);
            expect(log1.length, 'first extension must be tried').to.equal(1);
            expect(log2.length, 'second extension must be called').to.equal(1);
            expect(log3.length, 'third extension must not be called').to.equal(0);
        });

        it('Should fall back to the default factory when extensions return no value', async () => {
            const mapper = createMapper([createExtension(undefined)]);
            const parent = createParent({}, mapper);

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: DynamicFieldTypes.TEXT, Label: 'L' }));

            const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false);

            expect(result, 'default factory must create a value').to.be.instanceOf(DynamicFieldCountableFormValue);
        });

        it('Should treat undefined extensions as an empty extension list', async () => {
            const mapper = { extensions: undefined, form: {} };
            const parent = createParent({}, mapper);

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: DynamicFieldTypes.TEXT, Label: 'L' }));

            const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false);

            expect(result, 'default factory must run without extensions').to.be.instanceOf(DynamicFieldCountableFormValue);
        });

        it('Should treat null extensions as an empty extension list', async () => {
            const mapper = { extensions: null, form: {} };
            const parent = createParent({}, mapper);

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: DynamicFieldTypes.TEXT, Label: 'L' }));

            const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false);

            expect(result, 'null extensions must not block default factory').to.be.instanceOf(DynamicFieldCountableFormValue);
        });

        it('Should reject when an extension rejects', async () => {
            const mapper = createMapper([{
                createDynamicFieldFormValue: async () => {
                    throw new Error('extension failed');
                }
            }]);

            const parent = createParent({}, mapper);

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: DynamicFieldTypes.TEXT, Label: 'L' }));

            await expect(
                parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false),
                'extension rejection must bubble'
            ).to.eventually.be.rejected;
        });

        it('Should reject when an extension result has no setInitialState method', async () => {
            const fake: any = { label: undefined, objectValueMapper: createMapper() };
            const mapper = createMapper([createExtension(fake)]);
            const parent = createParent({}, mapper);

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: DynamicFieldTypes.TEXT, Label: 'L' }));

            await expect(
                parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false),
                'setInitialState is called unguarded'
            ).to.eventually.be.rejected;
        });

        it('Should reject when objectValueMapper is missing while a dynamic field is loaded', async () => {
            const parent = createParent({}, createMapper()) as any;
            parent.objectValueMapper = undefined;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: DynamicFieldTypes.TEXT, Label: 'L' }));

            await expect(
                parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false),
                'extensions access requires mapper'
            ).to.eventually.be.rejected;
        });

        it('Should reject when extensions is not iterable', async () => {
            const mapper = { extensions: { not: 'iterable' }, form: {} };
            const parent = createParent({}, mapper);

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ FieldType: DynamicFieldTypes.TEXT, Label: 'L' }));

            await expect(
                parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false),
                'for-of requires iterable'
            ).to.eventually.be.rejected;
        });

    });

    describe('createFormValue / default field type factory', () => {

        function createLoadedDynamicField(fieldType: any): any {
            return {
                FieldType: fieldType,
                Label: 'Label',
                ObjectType: 'Ticket',
                Config: {
                    Options: [],
                    Columns: [],
                    Items: [],
                    Default: null,
                    DateFormat: 'yyyy-MM-dd',
                    TimeFormat: 'HH:mm'
                }
            };
        }

        const countableCases = [
            { title: 'text', fieldType: DynamicFieldTypes.TEXT },
            { title: 'text area', fieldType: DynamicFieldTypes.TEXT_AREA },
            { title: 'date', fieldType: DynamicFieldTypes.DATE },
            { title: 'date time', fieldType: DynamicFieldTypes.DATE_TIME }
        ];

        countableCases.forEach((testCase) => {
            it(`Should create a countable form value for ${testCase.title} fields`, async () => {
                const parent = createParent() as any;

                stubProperty(KIXObjectService, 'loadDynamicField', async () => createLoadedDynamicField(testCase.fieldType));

                const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), true);

                expect(result, 'countable wrapper must be used').to.be.instanceOf(DynamicFieldCountableFormValue);
                expect(parent.formValues.length, 'created value must be added by default').to.equal(1);
                expect(result.label, 'label must be translated').to.equal('translated:Label');
            });
        });

        it('Should create a selection form value for selection fields', async () => {
            const parent = createParent() as any;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => createLoadedDynamicField(DynamicFieldTypes.SELECTION));

            const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), true);

            expect(result, 'selection fields must use selection form value').to.be.instanceOf(DynamicFieldSelectionFormValue);
            expect(parent.formValues.length, 'created value must be added').to.equal(1);
            expect(result.label, 'label must be translated').to.equal('translated:Label');
        });

        it('Should create a table form value for table fields', async () => {
            const parent = createParent() as any;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => createLoadedDynamicField(DynamicFieldTypes.TABLE));

            const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), true);

            expect(result, 'table fields must use table form value').to.be.instanceOf(DynamicFieldTableFormValue);
            expect(parent.formValues.length, 'created value must be added').to.equal(1);
            expect(result.label, 'label must be translated').to.equal('translated:Label');
        });

        it('Should create a checklist form value for checklist fields', async () => {
            const parent = createParent() as any;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => createLoadedDynamicField(DynamicFieldTypes.CHECK_LIST));

            const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), true);

            expect(result, 'checklist fields must use checklist form value').to.be.instanceOf(DynamicFieldChecklistFormValue);
            expect(parent.formValues.length, 'created value must be added').to.equal(1);
            expect(result.label, 'label must be translated').to.equal('translated:Label');
        });

        it('Should create an affected asset form value for CI_REFERENCE named AffectedAsset', async () => {
            const parent = createParent() as any;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => createLoadedDynamicField(DynamicFieldTypes.CI_REFERENCE));

            const result = await parent.createFormValue('AffectedAsset', createDynamicFieldValue('AffectedAsset'), true);

            expect(result, 'AffectedAsset must use special affected asset value').to.be.instanceOf(DynamicFieldAffectedAssetFormValue);
            expect(parent.formValues.length, 'created value must be added').to.equal(1);
        });

        it('Should create a CI reference form value for other CI_REFERENCE fields', async () => {
            const parent = createParent() as any;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => createLoadedDynamicField(DynamicFieldTypes.CI_REFERENCE));

            const result = await parent.createFormValue('OtherCI', createDynamicFieldValue('OtherCI'), true);

            expect(result, 'non-AffectedAsset CI reference must use generic CI reference value').to.be.instanceOf(DynamicFieldCIReferenceFormValue);
            expect(parent.formValues.length, 'created value must be added').to.equal(1);
        });

        it('Should return undefined for unknown field types', async () => {
            const parent = createParent() as any;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => createLoadedDynamicField('UNKNOWN'));

            const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), true);

            expect(result, 'unknown field types are not handled by default factory').to.be.undefined;
            expect(parent.formValues.length, 'no form value must be added').to.equal(0);
        });

        it('Should return undefined when the dynamic field has no field type', async () => {
            const parent = createParent() as any;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ Label: 'Label', Config: {} }));

            const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), true);

            expect(result, 'missing FieldType must hit default branch').to.be.undefined;
            expect(parent.formValues.length, 'no form value must be added').to.equal(0);
        });

        it('Should return undefined when the dynamic field cannot be loaded', async () => {
            const parent = createParent() as any;

            const result = await parent.createFormValue('DF1', createDynamicFieldValue('DF1'), true);

            expect(result, 'no loaded dynamic field means no form value').to.be.undefined;
            expect(parent.formValues.length, 'no form value must be added').to.equal(0);
        });

    });

    describe('createFormValue / post processing', () => {

        async function createWithExtension(
            dynamicField: any,
            fake?: any,
            addFormValue?: boolean
        ): Promise<{ parent: any; result: any; fake: any }> {
            const usedFake = fake === undefined ? createFakeFormValue(createMapper()) : fake;
            const mapper = createMapper([createExtension(usedFake)]);
            const parent = createParent({}, mapper) as any;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => dynamicField);

            const args: any[] = ['DF1', createDynamicFieldValue('DF1')];
            if (addFormValue !== undefined) {
                args.push(addFormValue);
            }

            const result = await parent.createFormValue(...args);

            return { parent, result, fake: usedFake };
        }

        it('Should pass the raw label to TranslationService.translate', async () => {
            await createWithExtension({ Label: 'MyLabel' });

            expect(translateCalls[0], 'raw dynamic field label must be sent to translation').to.equal('MyLabel');
        });

        it('Should translate the dynamic field label onto the form value', async () => {
            const { fake } = await createWithExtension({ Label: 'MyLabel' });

            expect(fake.label, 'translated label must be assigned to form value').to.equal('translated:MyLabel');
        });

        it('Should add the form value when addFormValue is true', async () => {
            const { parent, fake } = await createWithExtension({ Label: 'L' }, undefined, true);

            expect(parent.formValues.length, 'form value must be appended').to.equal(1);
            expect(parent.formValues[0], 'appended value must be the created value').to.equal(fake);
        });

        it('Should not add the form value when addFormValue is false', async () => {
            const { parent } = await createWithExtension({ Label: 'L' }, undefined, false);

            expect(parent.formValues.length, 'form value must not be appended').to.equal(0);
        });

        it('Should add the form value by default', async () => {
            const { parent, fake } = await createWithExtension({ Label: 'L' });

            expect(parent.formValues.length, 'default addFormValue must be true').to.equal(1);
            expect(parent.formValues[0], 'appended value must be the created value').to.equal(fake);
        });

        it('Should mark article controlled form values', async () => {
            const fake = createFakeFormValue(createMapper());

            await createWithExtension({ Label: 'L', ObjectType: KIXObjectType.ARTICLE }, fake, false);

            expect(fake.isControlledByParent, 'article dynamic fields are controlled by parent').to.be.true;
        });

        it('Should leave non-article form values uncontrolled', async () => {
            const fake = createFakeFormValue(createMapper());

            await createWithExtension({ Label: 'L', ObjectType: 'Ticket' }, fake, false);

            expect(fake.isControlledByParent, 'non-article fields must not be marked controlled').to.be.false;
        });

        it('Should set initial state before returning', async () => {
            const fake = createFakeFormValue(createMapper());

            await createWithExtension({ Label: 'L' }, fake, false);

            expect(
                setInitialStateCalls.some((c) => c.target === fake),
                'created form value must receive setInitialState'
            ).to.be.true;
        });

        it('Should assign fieldId from matching form configuration', async () => {
            const fieldMapper = { form: { pages: createMatchingPages('DF1', 'field-1') } };
            const fake = createFakeFormValue(fieldMapper);

            await createWithExtension({ Label: 'L' }, fake);

            expect(fake.fieldId, 'matching form field must set fieldId').to.equal('field-1');
        });

        it('Should assign fieldId even when addFormValue is false', async () => {
            const fieldMapper = { form: { pages: createMatchingPages('DF1', 'field-2') } };
            const fake = createFakeFormValue(fieldMapper);

            await createWithExtension({ Label: 'L' }, fake, false);

            expect(fake.fieldId, 'fieldId resolution is independent of addFormValue').to.equal('field-2');
        });

        it('Should not fail when extension result has no objectValueMapper', async () => {
            const fake = createFakeFormValue(undefined);

            await createWithExtension({ Label: 'L' }, fake, false);

            expect(fake.fieldId, 'without mapper no fieldId can be assigned').to.be.undefined;
        });

        it('Should reject when TranslationService.translate rejects', async () => {
            const fake = createFakeFormValue(createMapper());
            const mapper = createMapper([createExtension(fake)]);
            const parent = createParent({}, mapper);

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ Label: 'L' }));
            stubProperty(TranslationService, 'translate', async () => {
                throw new Error('translate fail');
            });

            await expect(
                parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false),
                'translate rejection must bubble'
            ).to.eventually.be.rejected;
        });

        it('Should reject when loadDynamicField rejects', async () => {
            const fake = createFakeFormValue(createMapper());
            const mapper = createMapper([createExtension(fake)]);
            const parent = createParent({}, mapper);

            stubProperty(KIXObjectService, 'loadDynamicField', async () => {
                throw new Error('load fail');
            });

            await expect(
                parent.createFormValue('DF1', createDynamicFieldValue('DF1'), false),
                'load rejection must bubble'
            ).to.eventually.be.rejected;
        });

        it('Should reject when formValues is not array and addFormValue is true', async () => {
            const fake = createFakeFormValue(createMapper());
            const mapper = createMapper([createExtension(fake)]);
            const parent = createParent({}, mapper) as any;
            parent.formValues = null;

            stubProperty(KIXObjectService, 'loadDynamicField', async () => ({ Label: 'L' }));

            await expect(
                parent.createFormValue('DF1', createDynamicFieldValue('DF1'), true),
                'push on non-array must throw'
            ).to.eventually.be.rejected;
        });

    });

    describe('findFormValue', () => {

        it('Should resolve the property through KIXObjectService.getDynamicFieldName', () => {
            const parent = createParent() as any;

            stubProperty(KIXObjectService, 'getDynamicFieldName', (prop: any) => {
                getDynamicFieldNameCalls.push(prop);
                return 'Resolved';
            });

            const child: any = { property: 'Resolved' };
            child.findFormValue = (prop: any) => prop === child.property ? child : undefined;
            parent.formValues = [child];

            const result = parent.findFormValue('Raw');

            expect(getDynamicFieldNameCalls[0], 'resolver must receive original property').to.equal('Raw');
            expect(result.property, 'resolved property must be used for lookup').to.equal('Resolved');
        });

        it('Should fall back to the original property when resolver returns undefined', () => {
            const parent = createParent() as any;
            const child: any = { property: 'Raw' };
            child.findFormValue = (prop: any) => prop === child.property ? child : undefined;

            stubProperty(KIXObjectService, 'getDynamicFieldName', () => undefined);
            parent.formValues = [child];

            const result = parent.findFormValue('Raw');

            expect(result, 'original property must be used when resolver yields undefined').to.equal(child);
        });

        it('Should fall back to the original property when resolver returns empty string', () => {
            const parent = createParent() as any;
            const child: any = { property: 'Raw' };
            child.findFormValue = (prop: any) => prop === child.property ? child : undefined;

            stubProperty(KIXObjectService, 'getDynamicFieldName', () => '');
            parent.formValues = [child];

            const result = parent.findFormValue('Raw');

            expect(result, 'empty resolver result is falsy and must fall back').to.equal(child);
        });

    });

});
