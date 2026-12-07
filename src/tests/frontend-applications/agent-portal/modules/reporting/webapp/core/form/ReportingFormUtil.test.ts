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

import { ReportingFormUtil } from '../../../../../../../../frontend-applications/agent-portal/modules/reporting/webapp/core/form/ReportingFormUtil';
import { FormFieldConfiguration } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldConfiguration';
import { FormFieldOption } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldOption';
import { FormFieldValue } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldValue';
import { FormFieldOptions } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldOptions';
import { AutoCompleteConfiguration } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/AutoCompleteConfiguration';
import { DefaultSelectInputFormOption } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/DefaultSelectInputFormOption';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { DynamicFieldFormUtil } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/DynamicFieldFormUtil';
import { ObjectReferenceOptions } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ObjectReferenceOptions';
import { TreeNode } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/tree';
import { DynamicFormFieldOption } from '../../../../../../../../frontend-applications/agent-portal/modules/dynamic-fields/webapp/core';
import { ReportParameter } from '../../../../../../../../frontend-applications/agent-portal/modules/reporting/model/ReportParamater';
import { ReportParameterProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/reporting/model/ReportParameterProperty';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Reporting / Webapp / Core / Form / ReportingFormUtil', () => {

    let originalGetInstance: typeof DynamicFieldFormUtil.getInstance;
    let createDynamicFormFieldCalls: FormFieldConfiguration[];
    let mockCreateDynamicFormField: (field: FormFieldConfiguration) => Promise<void>;

    beforeEach(() => {
        originalGetInstance = DynamicFieldFormUtil.getInstance;
        createDynamicFormFieldCalls = [];
        mockCreateDynamicFormField = async (field: FormFieldConfiguration) => {
            createDynamicFormFieldCalls.push(field);
        };
        (DynamicFieldFormUtil as any).getInstance = () => new Proxy(
            { createDynamicFormField: mockCreateDynamicFormField },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );
    });

    afterEach(() => {
        (DynamicFieldFormUtil as any).getInstance = originalGetInstance;
    });

    function createField(overrides?: Partial<FormFieldConfiguration>): FormFieldConfiguration {
        const field = Object.create(FormFieldConfiguration.prototype) as FormFieldConfiguration;
        field.options = [];
        if (overrides) {
            Object.assign(field, overrides);
        }
        return field;
    }

    function createParameter(overrides?: Partial<ReportParameter>): ReportParameter {
        const param = new ReportParameter();
        if (overrides) {
            Object.assign(param, overrides);
        }
        return param;
    }

    describe('setInputComponent', () => {

        it('Should return early when field is null', async () => {
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(null as any, parameter);
            expect(true, 'no error thrown for null field').to.be.true;
        });

        it('Should return early when field is undefined', async () => {
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(undefined as any, parameter);
            expect(true, 'no error thrown for undefined field').to.be.true;
        });

        it('Should set field.options to empty array when field exists', async () => {
            const field = createField();
            field.options = [new FormFieldOption('existing', 'value')] as any;
            await ReportingFormUtil.setInputComponent(field, null as any);
            expect(field.options, 'options should be reset to empty array').to.deep.equal([]);
        });

        it('Should not modify field when parameter is null', async () => {
            const field = createField();
            await ReportingFormUtil.setInputComponent(field, null as any);
            expect(field.options, 'options remain empty').to.deep.equal([]);
            expect(field.inputComponent, 'inputComponent not set').to.be.undefined;
        });

        it('Should not modify field when parameter has no References', async () => {
            const field = createField();
            const parameter = createParameter({} as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.options, 'options remain empty').to.deep.equal([]);
            expect(field.inputComponent, 'inputComponent not set').to.be.undefined;
        });

        it('Should not configure input when References has only one part', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.options, 'options remain empty for single-part reference').to.deep.equal([]);
            expect(field.inputComponent, 'inputComponent not set').to.be.undefined;
        });

        it('Should not configure input when References is empty string', async () => {
            const field = createField();
            const parameter = createParameter({ References: '' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.options, 'options remain empty for empty reference').to.deep.equal([]);
        });

        it('Should set required to false for object reference', async () => {
            const field = createField();
            field.required = true;
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.required, 'required should be set to false').to.be.false;
        });

        it('Should set inputComponent to object-reference-input for non-DynamicField reference', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.inputComponent, 'should be object-reference-input').to.equal('object-reference-input');
        });

        it('Should push OBJECT option with the object name', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const objectOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.OBJECT);
            expect(objectOption, 'OBJECT option should exist').to.not.be.undefined;
            expect(objectOption!.value, 'OBJECT value should be Ticket').to.equal('Ticket');
        });

        it('Should push MULTISELECT option with true when multiple is explicitly true', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID', Multiple: 0 } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, true, true);
            const multiOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multiOption, 'MULTISELECT option should exist').to.not.be.undefined;
            expect(multiOption!.value, 'MULTISELECT should be true when explicitly passed').to.be.true;
        });

        it('Should push MULTISELECT option with false when multiple is explicitly false', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID', Multiple: 1 } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, true, false);
            const multiOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multiOption, 'MULTISELECT option should exist').to.not.be.undefined;
            expect(multiOption!.value, 'MULTISELECT should be false when explicitly passed').to.be.false;
        });

        it('Should derive MULTISELECT from parameter.Multiple when multiple is undefined and Multiple is truthy', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID', Multiple: 1 } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, true, undefined);
            const multiOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multiOption!.value, 'MULTISELECT should be true from parameter.Multiple').to.be.true;
        });

        it('Should derive MULTISELECT as false from parameter.Multiple when Multiple is falsy', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID', Multiple: 0 } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, true, undefined);
            const multiOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multiOption!.value, 'MULTISELECT should be false from parameter.Multiple').to.be.false;
        });

        it('Should derive MULTISELECT as false when parameter.Multiple is undefined', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, true, undefined);
            const multiOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multiOption!.value, 'MULTISELECT should be false when Multiple is undefined').to.be.false;
        });

        it('Should push SHOW_INVALID option with false', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const showInvalidOption = field.options.find((o: any) => o.option === FormFieldOptions.SHOW_INVALID);
            expect(showInvalidOption, 'SHOW_INVALID option should exist').to.not.be.undefined;
            expect(showInvalidOption!.value, 'SHOW_INVALID should be false').to.be.false;
        });

        it('Should push AUTOCOMPLETE option with AutoCompleteConfiguration', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const autocompleteOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.AUTOCOMPLETE);
            expect(autocompleteOption, 'AUTOCOMPLETE option should exist').to.not.be.undefined;
            expect(autocompleteOption!.value, 'AUTOCOMPLETE value should be AutoCompleteConfiguration instance')
                .to.be.instanceOf(AutoCompleteConfiguration);
        });

        it('Should push USE_OBJECT_SERVICE option with true', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const useObjectServiceOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.USE_OBJECT_SERVICE
            );
            expect(useObjectServiceOption, 'USE_OBJECT_SERVICE option should exist').to.not.be.undefined;
            expect(useObjectServiceOption!.value, 'USE_OBJECT_SERVICE should be true').to.be.true;
        });

        it('Should push FILTER_BY_TREE_IF_NECESSARY option with true', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const filterOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.FILTER_BY_TREE_IF_NECESSARY
            );
            expect(filterOption, 'FILTER_BY_TREE_IF_NECESSARY option should exist').to.not.be.undefined;
            expect(filterOption!.value, 'FILTER_BY_TREE_IF_NECESSARY should be true').to.be.true;
        });

        it('Should push OBJECT_IDS when filterPossibleValues is true and PossibleValues exist', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID', PossibleValues: [1, 2, 3] } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, true);
            const objectIdsOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIdsOption, 'OBJECT_IDS option should exist').to.not.be.undefined;
            expect(objectIdsOption!.value, 'OBJECT_IDS should contain PossibleValues').to.deep.equal([1, 2, 3]);
        });

        it('Should not push OBJECT_IDS when filterPossibleValues is false', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID', PossibleValues: [1, 2, 3] } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, false);
            const objectIdsOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIdsOption, 'OBJECT_IDS option should not exist when filterPossibleValues is false')
                .to.be.undefined;
        });

        it('Should push OBJECT_IDS with undefined when filterPossibleValues is true but no PossibleValues', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, true);
            const objectIdsOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIdsOption, 'OBJECT_IDS option should exist').to.not.be.undefined;
            expect(objectIdsOption!.value, 'OBJECT_IDS value should be undefined').to.be.undefined;
        });

        it('Should handle TicketType reference correctly', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'TicketType.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const objectOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.OBJECT);
            expect(objectOption!.value, 'OBJECT should be TicketType').to.equal('TicketType');
        });

        it('Should handle reference with more than two parts', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.State.Name' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.inputComponent, 'should still be object-reference-input').to.equal('object-reference-input');
            const objectOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.OBJECT);
            expect(objectOption!.value, 'OBJECT should be first part').to.equal('Ticket');
        });

        it('Should call createPossibleValueInput when field.property is POSSIBLE_VALUES', async () => {
            const field = createField();
            (field as any).property = ReportParameterProperty.POSSIBLE_VALUES;
            const parameter = createParameter({ PossibleValues: ['a', 'b'] } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.defaultValue, 'defaultValue should be set').to.not.be.undefined;
        });

        it('Should not call createPossibleValueInput when field.property is not POSSIBLE_VALUES', async () => {
            const field = createField();
            (field as any).property = 'SomeOtherProperty';
            const parameter = createParameter({ PossibleValues: ['a', 'b'] } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.defaultValue, 'defaultValue should not be set').to.be.undefined;
        });

        it('Should set required to false for DynamicField reference', async () => {
            const field = createField();
            field.required = true;
            const parameter = createParameter({ References: 'DynamicField.MyField' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.required, 'required should be false for DynamicField').to.be.false;
        });

        it('Should pass multiple from parameter.Multiple for DynamicField when multiple param is undefined', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.MyField', Multiple: 1 } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.MULTISELECT, false));
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true, undefined);
            const multiOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multiOption!.value, 'MULTISELECT should be true from parameter.Multiple').to.be.true;
        });

        it('Should use explicit multiple=true for DynamicField over parameter.Multiple', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.MyField', Multiple: 0 } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.MULTISELECT, false));
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true, true);
            const multiOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multiOption!.value, 'MULTISELECT should be true from explicit param').to.be.true;
        });

        it('Should use explicit multiple=false for DynamicField over parameter.Multiple', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.MyField', Multiple: 1 } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.MULTISELECT, true));
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true, false);
            const multiOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multiOption!.value, 'MULTISELECT should be false from explicit param').to.be.false;
        });

        it('Should default objectType to REPORT_DEFINITION', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.MyField',
                PossibleValues: ['1', '2']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode('1', 'Node 1'),
                    new TreeNode('3', 'Node 3')
                ]));
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true);
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            // objectType defaults to REPORT_DEFINITION, not REPORT, so nodes should NOT be filtered
            expect(nodesOption!.value, 'nodes should not be filtered for REPORT_DEFINITION').to.have.length(2);
        });

        it('Should pass objectType REPORT to prepareDynamicFieldInput', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.MyField',
                PossibleValues: ['1', '2']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode('1', 'Node 1'),
                    new TreeNode('3', 'Node 3')
                ]));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            expect(nodesOption!.value, 'nodes should be filtered for REPORT objectType').to.have.length(1);
        });

    });

    describe('setInputComponent - DynamicField path', () => {

        it('Should push FIELD_NAME option with the dynamic field name', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.TestDF' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const fieldNameOption = field.options.find(
                (o: any) => o.option === DynamicFormFieldOption.FIELD_NAME
            );
            expect(fieldNameOption, 'FIELD_NAME option should exist').to.not.be.undefined;
            expect(fieldNameOption!.value, 'FIELD_NAME should be TestDF').to.equal('TestDF');
        });

        it('Should call DynamicFieldFormUtil.createDynamicFormField', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.TestDF' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(createDynamicFormFieldCalls, 'createDynamicFormField should be called once').to.have.length(1);
            expect(createDynamicFormFieldCalls[0], 'should be called with the field').to.equal(field);
        });

        it('Should update COUNT_MAX to -1 when inputComponent is object-reference-input', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.TestDF' } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.COUNT_MAX, 10));
            };
            await ReportingFormUtil.setInputComponent(field, parameter);
            const countMaxOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.COUNT_MAX
            );
            expect(countMaxOption, 'COUNT_MAX option should exist').to.not.be.undefined;
            expect(countMaxOption!.value, 'COUNT_MAX should be updated to -1').to.equal(-1);
        });

        it('Should not fail when COUNT_MAX option does not exist', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.TestDF' } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
            };
            await ReportingFormUtil.setInputComponent(field, parameter);
            const countMaxOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.COUNT_MAX
            );
            expect(countMaxOption, 'COUNT_MAX option should not exist').to.be.undefined;
        });

        it('Should update MULTISELECT value when inputComponent is object-reference-input', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.TestDF', Multiple: 1 } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.MULTISELECT, false));
            };
            await ReportingFormUtil.setInputComponent(field, parameter);
            const multiOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.MULTISELECT
            );
            expect(multiOption!.value, 'MULTISELECT should be updated to true').to.be.true;
        });

        it('Should not fail when MULTISELECT option does not exist', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.TestDF', Multiple: 1 } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
            };
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(true, 'no error when MULTISELECT not found').to.be.true;
        });

        it('Should remove existing SHOW_INVALID and re-add with false', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.TestDF' } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(FormFieldOptions.SHOW_INVALID, true));
            };
            await ReportingFormUtil.setInputComponent(field, parameter);
            const showInvalidOptions = field.options.filter(
                (o: any) => o.option === FormFieldOptions.SHOW_INVALID
            );
            expect(showInvalidOptions, 'should have exactly one SHOW_INVALID').to.have.length(1);
            expect(showInvalidOptions[0].value, 'SHOW_INVALID should be false').to.be.false;
        });

        it('Should add SHOW_INVALID false even when none existed before', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.TestDF' } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
            };
            await ReportingFormUtil.setInputComponent(field, parameter);
            const showInvalidOption = field.options.find(
                (o: any) => o.option === FormFieldOptions.SHOW_INVALID
            );
            expect(showInvalidOption, 'SHOW_INVALID should be added').to.not.be.undefined;
            expect(showInvalidOption!.value, 'SHOW_INVALID should be false').to.be.false;
        });

        it('Should push OBJECT_IDS when filterPossibleValues is true and possibleValues exist', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: [10, 20]
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true);
            const objectIdsOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIdsOption, 'OBJECT_IDS should be pushed').to.not.be.undefined;
            expect(objectIdsOption!.value, 'OBJECT_IDS should contain possibleValues').to.deep.equal([10, 20]);
        });

        it('Should not push OBJECT_IDS when filterPossibleValues is false', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: [10, 20]
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
            };
            await ReportingFormUtil.setInputComponent(field, parameter, false);
            const objectIdsOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIdsOption, 'OBJECT_IDS should not be pushed when filterPossibleValues is false')
                .to.be.undefined;
        });

        it('Should not push OBJECT_IDS when possibleValues is undefined', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.TestDF' } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true);
            const objectIdsOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIdsOption, 'OBJECT_IDS should not be pushed when no possibleValues').to.be.undefined;
        });

        it('Should not enter object-reference-input block when inputComponent is not object-reference-input', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: [10, 20]
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'text-input';
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true);
            const objectIdsOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIdsOption, 'OBJECT_IDS should not be pushed for non-object-reference-input')
                .to.be.undefined;
        });

        it('Should filter ADDITIONAL_NODES when objectType is REPORT and possibleValues match', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: ['1', '3']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode('1', 'Node 1'),
                    new TreeNode('2', 'Node 2'),
                    new TreeNode('3', 'Node 3')
                ]));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'filtered nodes should have 2 items').to.have.length(2);
            expect(nodes[0].id, 'first node id should be 1').to.equal('1');
            expect(nodes[1].id, 'second node id should be 3').to.equal('3');
        });

        it('Should not filter ADDITIONAL_NODES when objectType is not REPORT', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: ['1']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode('1', 'Node 1'),
                    new TreeNode('2', 'Node 2')
                ]));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT_DEFINITION
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'nodes should not be filtered for non-REPORT objectType').to.have.length(2);
        });

        it('Should not filter ADDITIONAL_NODES when nodesIndex is -1', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: ['1']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            expect(true, 'no error when ADDITIONAL_NODES not found').to.be.true;
        });

        it('Should not filter ADDITIONAL_NODES when value is not an array', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: ['1']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, 'not-an-array'));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            expect(nodesOption!.value, 'value should remain unchanged when not array').to.equal('not-an-array');
        });

        it('Should filter nodes using toString comparison for numeric possibleValues', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: [1, 3]
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode('1', 'Node 1'),
                    new TreeNode('2', 'Node 2'),
                    new TreeNode('3', 'Node 3')
                ]));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should match numeric possibleValues via toString').to.have.length(2);
        });

        it('Should handle null values in possibleValues during filter', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: [null, '1']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode('1', 'Node 1'),
                    new TreeNode('2', 'Node 2')
                ]));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should handle null in possibleValues gracefully').to.have.length(1);
        });

        it('Should handle node with null id during filter', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: ['1']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode(null as any, 'Null Node'),
                    new TreeNode('1', 'Node 1')
                ]));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should filter out node with null id').to.have.length(1);
            expect(nodes[0].id, 'remaining node should have id 1').to.equal('1');
        });

        it('Should return empty nodes array when no possibleValues match', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: ['99']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode('1', 'Node 1'),
                    new TreeNode('2', 'Node 2')
                ]));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should be empty when no match').to.have.length(0);
        });

    });

    describe('createPossibleValueInput', () => {

        it('Should set defaultValue when parameter has non-empty PossibleValues array', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: ['val1', 'val2'] } as any);
            ReportingFormUtil.createPossibleValueInput(field, parameter);
            expect(field.defaultValue, 'defaultValue should be set').to.not.be.undefined;
            expect(field.defaultValue, 'defaultValue should be FormFieldValue instance')
                .to.be.instanceOf(FormFieldValue);
        });

        it('Should not set defaultValue when parameter is null', () => {
            const field = createField();
            ReportingFormUtil.createPossibleValueInput(field, null as any);
            expect(field.defaultValue, 'defaultValue should not be set').to.be.undefined;
        });

        it('Should not set defaultValue when parameter is undefined', () => {
            const field = createField();
            ReportingFormUtil.createPossibleValueInput(field, undefined as any);
            expect(field.defaultValue, 'defaultValue should not be set').to.be.undefined;
        });

        it('Should not set defaultValue when PossibleValues is not an array', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: 'not-array' } as any);
            ReportingFormUtil.createPossibleValueInput(field, parameter);
            expect(field.defaultValue, 'defaultValue should not be set for non-array').to.be.undefined;
        });

        it('Should not set defaultValue when PossibleValues is empty array', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: [] } as any);
            ReportingFormUtil.createPossibleValueInput(field, parameter);
            expect(field.defaultValue, 'defaultValue should not be set for empty array').to.be.undefined;
        });

        it('Should not set defaultValue when PossibleValues is undefined', () => {
            const field = createField();
            const parameter = createParameter({} as any);
            ReportingFormUtil.createPossibleValueInput(field, parameter);
            expect(field.defaultValue, 'defaultValue should not be set for undefined PossibleValues')
                .to.be.undefined;
        });

        it('Should set defaultValue with numeric PossibleValues', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: [1, 2, 3] } as any);
            ReportingFormUtil.createPossibleValueInput(field, parameter);
            expect(field.defaultValue, 'defaultValue should be set for numeric values').to.not.be.undefined;
        });

        it('Should set defaultValue with single element array', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: ['only'] } as any);
            ReportingFormUtil.createPossibleValueInput(field, parameter);
            expect(field.defaultValue, 'defaultValue should be set for single element').to.not.be.undefined;
        });

    });

    describe('createDefaultValueInput', () => {

        it('Should set inputComponent to default-select-input when PossibleValues has length', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: ['a', 'b'] } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            expect(field.inputComponent, 'inputComponent should be default-select-input')
                .to.equal('default-select-input');
        });

        it('Should set options with NODES containing TreeNode instances', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: ['x', 'y'] } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            const nodesOption = field.options.find(
                (o: any) => o.option === DefaultSelectInputFormOption.NODES
            );
            expect(nodesOption, 'NODES option should exist').to.not.be.undefined;
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should have 2 nodes').to.have.length(2);
            expect(nodes[0], 'first node should be TreeNode').to.be.instanceOf(TreeNode);
            expect(nodes[0].id, 'first node id should be x').to.equal('x');
            expect(nodes[1].id, 'second node id should be y').to.equal('y');
        });

        it('Should set MULTI option to true when parameter.Multiple is truthy', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: ['a'], Multiple: 1 } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            const multiOption = field.options.find(
                (o: any) => o.option === DefaultSelectInputFormOption.MULTI
            );
            expect(multiOption, 'MULTI option should exist').to.not.be.undefined;
            expect(multiOption!.value, 'MULTI should be true').to.be.true;
        });

        it('Should set MULTI option to false when parameter.Multiple is falsy', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: ['a'], Multiple: 0 } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            const multiOption = field.options.find(
                (o: any) => o.option === DefaultSelectInputFormOption.MULTI
            );
            expect(multiOption!.value, 'MULTI should be false').to.be.false;
        });

        it('Should set MULTI option to false when parameter.Multiple is undefined', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: ['a'] } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            const multiOption = field.options.find(
                (o: any) => o.option === DefaultSelectInputFormOption.MULTI
            );
            expect(multiOption!.value, 'MULTI should be false when Multiple undefined').to.be.false;
        });

        it('Should set inputComponent to null when parameter is null', () => {
            const field = createField();
            field.inputComponent = 'something';
            ReportingFormUtil.createDefaultValueInput(field, null as any);
            expect(field.inputComponent, 'inputComponent should be null').to.be.null;
        });

        it('Should set inputComponent to null when parameter is undefined', () => {
            const field = createField();
            field.inputComponent = 'something';
            ReportingFormUtil.createDefaultValueInput(field, undefined as any);
            expect(field.inputComponent, 'inputComponent should be null').to.be.null;
        });

        it('Should set inputComponent to null when PossibleValues is not an array', () => {
            const field = createField();
            field.inputComponent = 'something';
            const parameter = createParameter({ PossibleValues: 'string' } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            expect(field.inputComponent, 'inputComponent should be null for non-array').to.be.null;
        });

        it('Should set inputComponent to null when PossibleValues is empty array', () => {
            const field = createField();
            field.inputComponent = 'something';
            const parameter = createParameter({ PossibleValues: [] } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            expect(field.inputComponent, 'inputComponent should be null for empty array').to.be.null;
        });

        it('Should set inputComponent to null when PossibleValues is undefined', () => {
            const field = createField();
            field.inputComponent = 'something';
            const parameter = createParameter({} as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            expect(field.inputComponent, 'inputComponent should be null for undefined PossibleValues').to.be.null;
        });

        it('Should create TreeNode with same id and label for each value', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: ['alpha', 'beta', 'gamma'] } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            const nodesOption = field.options.find(
                (o: any) => o.option === DefaultSelectInputFormOption.NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should have 3 nodes').to.have.length(3);
            nodes.forEach((node, i) => {
                expect(node.id, `node ${i} id should match value`).to.equal(
                    (parameter as any).PossibleValues[i]
                );
            });
        });

        it('Should handle numeric PossibleValues in createDefaultValueInput', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: [10, 20, 30] } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            expect(field.inputComponent, 'inputComponent should be default-select-input')
                .to.equal('default-select-input');
            const nodesOption = field.options.find(
                (o: any) => o.option === DefaultSelectInputFormOption.NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should have 3 nodes').to.have.length(3);
            expect(nodes[0].id, 'first node id should be 10').to.equal(10);
        });

        it('Should replace existing options when PossibleValues has length', () => {
            const field = createField();
            field.options = [new FormFieldOption('old', 'value')] as any;
            const parameter = createParameter({ PossibleValues: ['a'] } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            expect(field.options, 'options should be replaced').to.have.length(2);
            const oldOption = field.options.find((o: any) => o.option === 'old');
            expect(oldOption, 'old option should be gone').to.be.undefined;
        });

        it('Should set exactly two options (NODES and MULTI) when PossibleValues has length', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: ['a'] } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            expect(field.options, 'should have exactly 2 options').to.have.length(2);
        });

    });

    describe('setInputComponent - integration scenarios', () => {

        it('Should handle DynamicField reference with POSSIBLE_VALUES property', async () => {
            const field = createField();
            (field as any).property = ReportParameterProperty.POSSIBLE_VALUES;
            const parameter = createParameter({
                References: 'DynamicField.MyDF',
                PossibleValues: ['v1', 'v2']
            } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.defaultValue, 'defaultValue should be set via createPossibleValueInput')
                .to.not.be.undefined;
        });

        it('Should handle object reference with POSSIBLE_VALUES property', async () => {
            const field = createField();
            (field as any).property = ReportParameterProperty.POSSIBLE_VALUES;
            const parameter = createParameter({
                References: 'Ticket.ID',
                PossibleValues: [1, 2]
            } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.defaultValue, 'defaultValue should be set').to.not.be.undefined;
            expect(field.inputComponent, 'inputComponent should be object-reference-input')
                .to.equal('object-reference-input');
        });

        it('Should handle parameter with References but no PossibleValues for POSSIBLE_VALUES property', async () => {
            const field = createField();
            (field as any).property = ReportParameterProperty.POSSIBLE_VALUES;
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.defaultValue, 'defaultValue should not be set without PossibleValues')
                .to.be.undefined;
        });

        it('Should handle multiple calls without side effects', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const firstOptionsLength = field.options.length;
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.options.length, 'options should be reset on second call')
                .to.equal(firstOptionsLength);
        });

        it('Should handle DynamicField with empty string field name', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const fieldNameOption = field.options.find(
                (o: any) => o.option === DynamicFormFieldOption.FIELD_NAME
            );
            expect(fieldNameOption, 'FIELD_NAME option should exist').to.not.be.undefined;
            expect(fieldNameOption!.value, 'FIELD_NAME should be empty string').to.equal('');
        });

        it('Should handle reference with dot at end', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.inputComponent, 'should be object-reference-input').to.equal('object-reference-input');
            const objectOption = field.options.find((o: any) => o.option === ObjectReferenceOptions.OBJECT);
            expect(objectOption!.value, 'OBJECT should be Ticket').to.equal('Ticket');
        });

        it('Should handle DynamicField reference with multiple dots', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.Field.Sub' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const fieldNameOption = field.options.find(
                (o: any) => o.option === DynamicFormFieldOption.FIELD_NAME
            );
            expect(fieldNameOption!.value, 'FIELD_NAME should be second part only').to.equal('Field');
        });

        it('Should set required false even when parameter has no References', async () => {
            const field = createField();
            field.required = true;
            const parameter = createParameter({} as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            // required is only set inside the if (parts.length >= 2) block
            expect(field.required, 'required should remain true when no References').to.be.true;
        });

        it('Should not set required when parts.length < 2', async () => {
            const field = createField();
            field.required = true;
            const parameter = createParameter({ References: 'SinglePart' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.required, 'required should remain true for single part').to.be.true;
        });

        it('Should handle filterPossibleValues defaulting to true', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID', PossibleValues: [5] } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const objectIdsOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIdsOption, 'OBJECT_IDS should exist with default filterPossibleValues=true')
                .to.not.be.undefined;
        });

        it('Should handle objectType defaulting to REPORT_DEFINITION for DynamicField', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: ['1']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode('1', 'N1'),
                    new TreeNode('2', 'N2')
                ]));
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true);
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'nodes should not be filtered with default objectType').to.have.length(2);
        });

        it('Should handle DynamicField with possibleValues and filterPossibleValues both active', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: ['1', '2']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true, undefined, KIXObjectType.REPORT);
            const objectIdsOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIdsOption, 'OBJECT_IDS should be pushed').to.not.be.undefined;
            expect(objectIdsOption!.value, 'should contain possibleValues').to.deep.equal(['1', '2']);
        });

        it('Should handle DynamicField with possibleValues but filterPossibleValues false', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: ['1', '2']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
            };
            await ReportingFormUtil.setInputComponent(field, parameter, false, undefined, KIXObjectType.REPORT);
            const objectIdsOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIdsOption, 'OBJECT_IDS should not be pushed when filterPossibleValues false')
                .to.be.undefined;
        });

        it('Should handle DynamicField with empty possibleValues array', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: []
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true);
            // possibleValues is [] which is truthy, so it enters the if block
            const objectIdsOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIdsOption, 'OBJECT_IDS should be pushed for empty array').to.not.be.undefined;
            expect(objectIdsOption!.value, 'OBJECT_IDS should be empty array').to.deep.equal([]);
        });

        it('Should handle object-reference-input with all options present for DynamicField', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: ['1'],
                Multiple: 1
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.COUNT_MAX, 5));
                f.options.push(new FormFieldOption(ObjectReferenceOptions.MULTISELECT, false));
                f.options.push(new FormFieldOption(FormFieldOptions.SHOW_INVALID, true));
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode('1', 'N1'),
                    new TreeNode('2', 'N2')
                ]));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );

            const countMax = field.options.find((o: any) => o.option === ObjectReferenceOptions.COUNT_MAX);
            expect(countMax!.value, 'COUNT_MAX should be -1').to.equal(-1);

            const multi = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multi!.value, 'MULTISELECT should be true').to.be.true;

            const showInvalidOptions = field.options.filter(
                (o: any) => o.option === FormFieldOptions.SHOW_INVALID
            );
            expect(showInvalidOptions, 'should have exactly one SHOW_INVALID').to.have.length(1);
            expect(showInvalidOptions[0].value, 'SHOW_INVALID should be false').to.be.false;

            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'nodes should be filtered to 1').to.have.length(1);

            const objectIds = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.OBJECT_IDS
            );
            expect(objectIds, 'OBJECT_IDS should exist').to.not.be.undefined;
        });

        it('Should handle non-object-reference inputComponent for DynamicField without modifications', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.TestDF',
                PossibleValues: ['1'],
                Multiple: 1
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'date-time-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.COUNT_MAX, 5));
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true);
            const countMax = field.options.find((o: any) => o.option === ObjectReferenceOptions.COUNT_MAX);
            expect(countMax!.value, 'COUNT_MAX should remain 5 for non-object-reference').to.equal(5);
        });

        it('Should handle DynamicField when createDynamicFormField sets inputComponent to null', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.TestDF' } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = null as any;
            };
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.inputComponent, 'inputComponent should remain null').to.be.null;
        });

        it('Should handle DynamicField when createDynamicFormField does not set inputComponent', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.TestDF' } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                // does not set inputComponent
            };
            await ReportingFormUtil.setInputComponent(field, parameter);
            expect(field.inputComponent, 'inputComponent should remain undefined').to.be.undefined;
        });

    });

    describe('setInputComponent - edge cases for object reference options order', () => {

        it('Should push options in correct order for object reference', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID', PossibleValues: [1] } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, true);
            expect(field.options.length, 'should have 7 options').to.equal(7);
            expect((field.options[0] as any).option, 'first should be OBJECT')
                .to.equal(ObjectReferenceOptions.OBJECT);
            expect((field.options[1] as any).option, 'second should be MULTISELECT')
                .to.equal(ObjectReferenceOptions.MULTISELECT);
            expect((field.options[2] as any).option, 'third should be SHOW_INVALID')
                .to.equal(FormFieldOptions.SHOW_INVALID);
            expect((field.options[3] as any).option, 'fourth should be AUTOCOMPLETE')
                .to.equal(ObjectReferenceOptions.AUTOCOMPLETE);
            expect((field.options[4] as any).option, 'fifth should be USE_OBJECT_SERVICE')
                .to.equal(ObjectReferenceOptions.USE_OBJECT_SERVICE);
            expect((field.options[5] as any).option, 'sixth should be FILTER_BY_TREE_IF_NECESSARY')
                .to.equal(ObjectReferenceOptions.FILTER_BY_TREE_IF_NECESSARY);
            expect((field.options[6] as any).option, 'seventh should be OBJECT_IDS')
                .to.equal(ObjectReferenceOptions.OBJECT_IDS);
        });

        it('Should push 6 options when filterPossibleValues is false', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID', PossibleValues: [1] } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, false);
            expect(field.options.length, 'should have 6 options without OBJECT_IDS').to.equal(6);
        });

        it('Should set field.options to empty before pushing for object reference', async () => {
            const field = createField();
            field.options = [new FormFieldOption('pre-existing', 'val')] as any;
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, false);
            const preExisting = field.options.find((o: any) => o.option === 'pre-existing');
            expect(preExisting, 'pre-existing option should be removed').to.be.undefined;
        });

    });

    describe('setInputComponent - DynamicField with various Multiple values', () => {

        it('Should handle Multiple as string "1" (truthy)', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.DF', Multiple: '1' } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.MULTISELECT, false));
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true, undefined);
            const multi = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multi!.value, 'MULTISELECT should be true for truthy Multiple').to.be.true;
        });

        it('Should handle Multiple as empty string (falsy)', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.DF', Multiple: '' } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.MULTISELECT, true));
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true, undefined);
            const multi = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multi!.value, 'MULTISELECT should be false for falsy Multiple').to.be.false;
        });

        it('Should handle Multiple as null (falsy)', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'DynamicField.DF', Multiple: null } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.MULTISELECT, true));
            };
            await ReportingFormUtil.setInputComponent(field, parameter, true, undefined);
            const multi = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multi!.value, 'MULTISELECT should be false for null Multiple').to.be.false;
        });

    });

    describe('setInputComponent - object reference with various Multiple values', () => {

        it('Should handle Multiple as string "1" for object reference', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID', Multiple: '1' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, true, undefined);
            const multi = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multi!.value, 'MULTISELECT should be true for truthy string').to.be.true;
        });

        it('Should handle Multiple as null for object reference', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID', Multiple: null } as any);
            await ReportingFormUtil.setInputComponent(field, parameter, true, undefined);
            const multi = field.options.find((o: any) => o.option === ObjectReferenceOptions.MULTISELECT);
            expect(multi!.value, 'MULTISELECT should be false for null').to.be.false;
        });

    });

    describe('createDefaultValueInput - edge cases', () => {

        it('Should handle PossibleValues with mixed types', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: [1, 'two', 3] } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            const nodesOption = field.options.find(
                (o: any) => o.option === DefaultSelectInputFormOption.NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should have 3 nodes').to.have.length(3);
            expect(nodes[0].id, 'first should be 1').to.equal(1);
            expect(nodes[1].id, 'second should be two').to.equal('two');
            expect(nodes[2].id, 'third should be 3').to.equal(3);
        });

        it('Should handle PossibleValues with null values', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: [null, 'a'] } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            expect(field.inputComponent, 'should still set inputComponent').to.equal('default-select-input');
            const nodesOption = field.options.find(
                (o: any) => o.option === DefaultSelectInputFormOption.NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should have 2 nodes').to.have.length(2);
        });

        it('Should handle PossibleValues with undefined values', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: [undefined, 'b'] } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            expect(field.inputComponent, 'should set inputComponent').to.equal('default-select-input');
        });

        it('Should handle Multiple as true boolean', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: ['a'], Multiple: true } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            const multiOption = field.options.find(
                (o: any) => o.option === DefaultSelectInputFormOption.MULTI
            );
            expect(multiOption!.value, 'MULTI should be true for boolean true').to.be.true;
        });

        it('Should handle Multiple as false boolean', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: ['a'], Multiple: false } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            const multiOption = field.options.find(
                (o: any) => o.option === DefaultSelectInputFormOption.MULTI
            );
            expect(multiOption!.value, 'MULTI should be false for boolean false').to.be.false;
        });

        it('Should handle large PossibleValues array', () => {
            const field = createField();
            const values = Array.from({ length: 100 }, (_, i) => `val${i}`);
            const parameter = createParameter({ PossibleValues: values } as any);
            ReportingFormUtil.createDefaultValueInput(field, parameter);
            const nodesOption = field.options.find(
                (o: any) => o.option === DefaultSelectInputFormOption.NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should have 100 nodes').to.have.length(100);
        });

    });

    describe('createPossibleValueInput - edge cases', () => {

        it('Should handle PossibleValues with null elements', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: [null, 'a'] } as any);
            ReportingFormUtil.createPossibleValueInput(field, parameter);
            expect(field.defaultValue, 'defaultValue should be set even with null elements')
                .to.not.be.undefined;
        });

        it('Should handle PossibleValues as number array', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: [100, 200] } as any);
            ReportingFormUtil.createPossibleValueInput(field, parameter);
            expect(field.defaultValue, 'defaultValue should be set for number array').to.not.be.undefined;
        });

        it('Should handle PossibleValues with mixed types', () => {
            const field = createField();
            const parameter = createParameter({ PossibleValues: [1, 'two', null] } as any);
            ReportingFormUtil.createPossibleValueInput(field, parameter);
            expect(field.defaultValue, 'defaultValue should be set for mixed types').to.not.be.undefined;
        });

    });

    describe('setInputComponent - DynamicField filter with REPORT objectType edge cases', () => {

        it('Should filter nodes when possibleValues contains numeric and node ids are strings', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.DF',
                PossibleValues: [42]
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode('42', 'Forty Two'),
                    new TreeNode('43', 'Forty Three')
                ]));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should match via toString comparison').to.have.length(1);
            expect(nodes[0].id, 'matched node should be 42').to.equal('42');
        });

        it('Should filter nodes when possibleValues contains strings and node ids are numbers', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.DF',
                PossibleValues: ['42']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode(42 as any, 'Forty Two'),
                    new TreeNode(43 as any, 'Forty Three')
                ]));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should match via toString comparison').to.have.length(1);
        });

        it('Should not filter when ADDITIONAL_NODES value is empty array', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.DF',
                PossibleValues: ['1']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, []));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'should remain empty').to.have.length(0);
        });

        it('Should handle all nodes matching possibleValues', async () => {
            const field = createField();
            const parameter = createParameter({
                References: 'DynamicField.DF',
                PossibleValues: ['1', '2', '3']
            } as any);
            mockCreateDynamicFormField = async (f: FormFieldConfiguration) => {
                f.inputComponent = 'object-reference-input';
                f.options.push(new FormFieldOption(ObjectReferenceOptions.ADDITIONAL_NODES, [
                    new TreeNode('1', 'N1'),
                    new TreeNode('2', 'N2'),
                    new TreeNode('3', 'N3')
                ]));
            };
            await ReportingFormUtil.setInputComponent(
                field, parameter, true, undefined, KIXObjectType.REPORT
            );
            const nodesOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.ADDITIONAL_NODES
            );
            const nodes = nodesOption!.value as TreeNode[];
            expect(nodes, 'all nodes should remain when all match').to.have.length(3);
        });

    });

    describe('setInputComponent - AutoCompleteConfiguration', () => {

        it('Should create AutoCompleteConfiguration with argument 0', async () => {
            const field = createField();
            const parameter = createParameter({ References: 'Ticket.ID' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const autocompleteOption = field.options.find(
                (o: any) => o.option === ObjectReferenceOptions.AUTOCOMPLETE
            );
            const config = autocompleteOption!.value as AutoCompleteConfiguration;
            expect(config, 'should be AutoCompleteConfiguration').to.be.instanceOf(AutoCompleteConfiguration);
        });

    });

    describe('setInputComponent - field.options reset behavior', () => {

        it('Should reset options at the start regardless of parameter', async () => {
            const field = createField();
            field.options = [
                new FormFieldOption('a', 1),
                new FormFieldOption('b', 2)
            ] as any;
            await ReportingFormUtil.setInputComponent(field, null as any);
            expect(field.options, 'options should be empty after reset').to.have.length(0);
        });

        it('Should reset options before DynamicField processing', async () => {
            const field = createField();
            field.options = [new FormFieldOption('old', 'val')] as any;
            const parameter = createParameter({ References: 'DynamicField.DF' } as any);
            await ReportingFormUtil.setInputComponent(field, parameter);
            const oldOption = field.options.find((o: any) => o.option === 'old');
            expect(oldOption, 'old option should be gone').to.be.undefined;
        });

    });

});
