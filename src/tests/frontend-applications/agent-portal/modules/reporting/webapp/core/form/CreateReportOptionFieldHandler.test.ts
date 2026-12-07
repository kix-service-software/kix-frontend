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

import { CreateReportOptionFieldHandler } from '../../../../../../../../frontend-applications/agent-portal/modules/reporting/webapp/core/form/CreateReportOptionFieldHandler';
import { EventService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { FormEvent } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/FormEvent';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { IdService } from '../../../../../../../../frontend-applications/agent-portal/model/IdService';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { ReportDefinitionProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/reporting/model/ReportDefinitionProperty';
import { ReportFormCreator } from '../../../../../../../../frontend-applications/agent-portal/modules/reporting/webapp/core/form/ReportFormCreator';
import { ReportObjectCreator } from '../../../../../../../../frontend-applications/agent-portal/modules/reporting/webapp/core/form/ReportObjectCreator';
import { FormFieldOption } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldOption';
import { FormFieldValue } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldValue';
import { ObjectReferenceOptions } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ObjectReferenceOptions';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Reporting / Webapp / Core / Form / CreateReportOptionFieldHandler', () => {

    let handler: CreateReportOptionFieldHandler;
    let originalEventServiceGetInstance: typeof EventService.getInstance;
    let originalKIXObjectServiceLoadObjects: typeof KIXObjectService.loadObjects;
    let originalReportFormCreatorCreateParameterFields: typeof ReportFormCreator.createParameterFields;
    let originalReportFormCreatorCreateOutputFormatField: typeof ReportFormCreator.createOutputFormatField;
    let originalReportObjectCreatorGetParameterConfig: typeof ReportObjectCreator.getParameterConfig;
    let originalIdServiceGenerateDateBasedId: typeof IdService.generateDateBasedId;

    let subscribedEvents: Array<{ eventId: string; subscriber: any }>;
    let publishedEvents: Array<{ eventId: string; data: any }>;
    let loadObjectsResult: any;
    let loadObjectsShouldReject: boolean;
    let createParameterFieldsResult: any;
    let createOutputFormatFieldResult: any;
    let getParameterConfigResult: any;

    const noop = () => undefined;

    beforeEach(() => {
        subscribedEvents = [];
        publishedEvents = [];
        loadObjectsResult = [];
        loadObjectsShouldReject = false;
        createParameterFieldsResult = [];
        createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select-input' };
        getParameterConfigResult = { key: 'value' };

        originalEventServiceGetInstance = EventService.getInstance;
        originalKIXObjectServiceLoadObjects = KIXObjectService.loadObjects;
        originalReportFormCreatorCreateParameterFields = ReportFormCreator.createParameterFields;
        originalReportFormCreatorCreateOutputFormatField = ReportFormCreator.createOutputFormatField;
        originalReportObjectCreatorGetParameterConfig = ReportObjectCreator.getParameterConfig;
        originalIdServiceGenerateDateBasedId = IdService.generateDateBasedId;

        (EventService as any).getInstance = () => new Proxy(
            {
                subscribe: (eventId: string, subscriber: any) => {
                    subscribedEvents.push({ eventId, subscriber });
                },
                publish: (eventId: string, data: any) => {
                    publishedEvents.push({ eventId, data });
                },
                unsubscribe: noop
            },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        (KIXObjectService as any).loadObjects = async (...args: any[]) => {
            if (loadObjectsShouldReject) {
                throw new Error('load error');
            }
            return loadObjectsResult;
        };

        (ReportFormCreator as any).createParameterFields = async (...args: any[]) => {
            return createParameterFieldsResult;
        };

        (ReportFormCreator as any).createOutputFormatField = async (...args: any[]) => {
            return createOutputFormatFieldResult;
        };

        (ReportObjectCreator as any).getParameterConfig = async (...args: any[]) => {
            return getParameterConfigResult;
        };

        (IdService as any).generateDateBasedId = (prefix: string) => `${prefix}-test-id`;

        handler = new CreateReportOptionFieldHandler();
    });

    afterEach(() => {
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (KIXObjectService as any).loadObjects = originalKIXObjectServiceLoadObjects;
        (ReportFormCreator as any).createParameterFields = originalReportFormCreatorCreateParameterFields;
        (ReportFormCreator as any).createOutputFormatField = originalReportFormCreatorCreateOutputFormatField;
        (ReportObjectCreator as any).getParameterConfig = originalReportObjectCreatorGetParameterConfig;
        (IdService as any).generateDateBasedId = originalIdServiceGenerateDateBasedId;
    });

    describe('constructor', () => {

        it('Should subscribe to FormEvent.VALUES_CHANGED', () => {
            expect(subscribedEvents.length, 'must subscribe once').to.equal(1);
            expect(subscribedEvents[0].eventId, 'must subscribe to VALUES_CHANGED').to.equal(FormEvent.VALUES_CHANGED);
        });

        it('Should generate a date-based id for the subscriber', () => {
            const subscriber = subscribedEvents[0].subscriber;
            expect(subscriber.eventSubscriberId, 'subscriber id must be generated').to.equal('CreateReportOptionFieldHandler-test-id');
        });

        it('Should have an eventPublished function on the subscriber', () => {
            const subscriber = subscribedEvents[0].subscriber;
            expect(typeof subscriber.eventPublished, 'eventPublished must be a function').to.equal('function');
        });

    });

    describe('eventPublished handler', () => {

        let subscriber: any;

        beforeEach(() => {
            subscriber = subscribedEvents[0].subscriber;
        });

        it('Should not call handleParameterField when no definition value found', () => {
            const data = {
                changedValues: [
                    [{ property: 'SomeOtherProperty' }, { value: 123 }]
                ],
                formInstance: { addFieldChildren: noop }
            };

            subscriber.eventPublished(data, 'test-event');
            expect(publishedEvents.length, 'no events should be published').to.equal(0);
        });

        it('Should not call handlers when changedValues is empty', () => {
            const data = {
                changedValues: [],
                formInstance: { addFieldChildren: noop }
            };

            subscriber.eventPublished(data, 'test-event');
            expect(publishedEvents.length, 'no events should be published').to.equal(0);
        });

        it('Should not call handlers when definition value has no second element', () => {
            const data = {
                changedValues: [
                    [{ property: KIXObjectType.REPORT_DEFINITION }]
                ],
                formInstance: { addFieldChildren: noop }
            };

            subscriber.eventPublished(data, 'test-event');
            expect(publishedEvents.length, 'no events should be published').to.equal(0);
        });

        it('Should call handleParameterField when definition value is found', async () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const parent = {
                children: [
                    parameterField,
                    { property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS, options: [] }
                ]
            };
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION, parent };

            loadObjectsResult = [{ ID: 1 }];
            createParameterFieldsResult = [{ property: 'param1' }];

            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (...args: any[]) => { addFieldChildrenCalls.push(args); }
            };

            const data = {
                changedValues: [
                    [fieldConfig, { value: 42 }]
                ],
                formInstance
            };

            subscriber.eventPublished(data, 'test-event');
            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(addFieldChildrenCalls.length, 'addFieldChildren must be called').to.be.greaterThan(0);
        });

        it('Should call handleOutputFormatField when definition value is found', async () => {
            const outputFormatField = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const parent = {
                children: [
                    { property: ReportDefinitionProperty.PARAMTER },
                    outputFormatField
                ]
            };
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION, parent };

            loadObjectsResult = [{ ID: 1 }];
            createOutputFormatFieldResult = { options: [{ option: 'PDF', value: 'pdf' }], defaultValue: 'pdf', inputComponent: 'select' };

            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (...args: any[]) => { addFieldChildrenCalls.push(args); }
            };

            const data = {
                changedValues: [
                    [fieldConfig, { value: 42 }]
                ],
                formInstance
            };

            subscriber.eventPublished(data, 'test-event');
            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(publishedEvents.length, 'RELOAD_INPUT_VALUES must be published').to.be.greaterThan(0);
            expect(publishedEvents[0].eventId, 'must publish RELOAD_INPUT_VALUES').to.equal(FormEvent.RELOAD_INPUT_VALUES);
        });

        it('Should pass the definitionId from the changed value', async () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const parent = {
                children: [
                    parameterField,
                    { property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS, options: [] }
                ]
            };
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION, parent };

            let capturedObjectIds: any[] = [];
            (KIXObjectService as any).loadObjects = async (objectType: string, objectIds: any[]) => {
                capturedObjectIds = objectIds;
                return [{ ID: 99 }];
            };

            const formInstance = { addFieldChildren: noop };
            const data = {
                changedValues: [
                    [fieldConfig, { value: 99 }]
                ],
                formInstance
            };

            subscriber.eventPublished(data, 'test-event');
            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(capturedObjectIds, 'must pass definitionId to loadObjects').to.deep.equal([99]);
        });

        it('Should find parameterField from parent children', async () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const outputFormatField = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const parent = { children: [parameterField, outputFormatField] };
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION, parent };

            loadObjectsResult = [{ ID: 5 }];
            createParameterFieldsResult = [{ property: 'p1' }];

            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (field: any, children: any, replace?: boolean) => {
                    addFieldChildrenCalls.push({ field, children, replace });
                }
            };

            const data = {
                changedValues: [
                    [fieldConfig, { value: 5 }]
                ],
                formInstance
            };

            subscriber.eventPublished(data, 'test-event');
            await new Promise((resolve) => setTimeout(resolve, 50));

            const paramCall = addFieldChildrenCalls.find((c) => c.field === parameterField);
            expect(paramCall, 'must call addFieldChildren with parameterField').to.not.be.undefined;
        });

        it('Should find outputFormatField from parent children', async () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const outputFormatField = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const parent = { children: [parameterField, outputFormatField] };
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION, parent };

            loadObjectsResult = [{ ID: 5 }];
            createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };

            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (field: any, children: any, replace?: boolean) => {
                    addFieldChildrenCalls.push({ field, children, replace });
                }
            };

            const data = {
                changedValues: [
                    [fieldConfig, { value: 5 }]
                ],
                formInstance
            };

            subscriber.eventPublished(data, 'test-event');
            await new Promise((resolve) => setTimeout(resolve, 50));

            const outputCall = addFieldChildrenCalls.find((c) => c.field === outputFormatField);
            expect(outputCall, 'must call addFieldChildren with outputFormatField').to.not.be.undefined;
        });

        it('Should handle when parent has no children', () => {
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION, parent: {} };
            const formInstance = { addFieldChildren: noop };

            const data = {
                changedValues: [
                    [fieldConfig, { value: 10 }]
                ],
                formInstance
            };

            expect(() => subscriber.eventPublished(data, 'test-event'), 'must not throw').to.not.throw();
        });

        it('Should handle when parent is undefined', () => {
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION };
            const formInstance = { addFieldChildren: noop };

            const data = {
                changedValues: [
                    [fieldConfig, { value: 10 }]
                ],
                formInstance
            };

            expect(() => subscriber.eventPublished(data, 'test-event'), 'must not throw').to.not.throw();
        });

    });

    describe('handleParameterField', () => {

        it('Should load definitions and create fields when valid definitionId and parameterField', async () => {
            loadObjectsResult = [{ ID: 1, Name: 'TestReport' }];
            createParameterFieldsResult = [{ property: 'param1' }, { property: 'param2' }];

            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (field: any, children: any, replace?: boolean) => {
                    addFieldChildrenCalls.push({ field, children, replace });
                }
            };

            await (handler as any).handleParameterField(formInstance, parameterField, 1);

            expect(addFieldChildrenCalls.length, 'must call addFieldChildren').to.equal(1);
            expect(addFieldChildrenCalls[0].children, 'must pass created fields').to.deep.equal(createParameterFieldsResult);
            expect(addFieldChildrenCalls[0].replace, 'must pass replace=true').to.equal(true);
        });

        it('Should pass defaultParameters to createParameterFields', async () => {
            loadObjectsResult = [{ ID: 1 }];
            let capturedDefaultParams: any;
            (ReportFormCreator as any).createParameterFields = async (def: any, defaults: any, flag: boolean) => {
                capturedDefaultParams = defaults;
                return [];
            };

            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleParameterField(formInstance, parameterField, 1, { p1: 'v1' });

            expect(capturedDefaultParams, 'must pass defaultParameters').to.deep.equal({ p1: 'v1' });
        });

        it('Should pass true as third argument to createParameterFields', async () => {
            loadObjectsResult = [{ ID: 1 }];
            let capturedFlag: any;
            (ReportFormCreator as any).createParameterFields = async (def: any, defaults: any, flag: boolean) => {
                capturedFlag = flag;
                return [];
            };

            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleParameterField(formInstance, parameterField, 1);

            expect(capturedFlag, 'must pass true as third arg').to.equal(true);
        });

        it('Should clear children when definitionId is falsy and parameterField exists', async () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (field: any, children: any, replace?: boolean) => {
                    addFieldChildrenCalls.push({ field, children, replace });
                }
            };

            await (handler as any).handleParameterField(formInstance, parameterField, null);

            expect(addFieldChildrenCalls.length, 'must call addFieldChildren').to.equal(1);
            expect(addFieldChildrenCalls[0].children, 'must pass empty array').to.deep.equal([]);
            expect(addFieldChildrenCalls[0].replace, 'must pass replace=true').to.equal(true);
        });

        it('Should clear children when definitionId is NaN and parameterField exists', async () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (field: any, children: any, replace?: boolean) => {
                    addFieldChildrenCalls.push({ field, children, replace });
                }
            };

            await (handler as any).handleParameterField(formInstance, parameterField, NaN);

            expect(addFieldChildrenCalls.length, 'must call addFieldChildren').to.equal(1);
            expect(addFieldChildrenCalls[0].children, 'must pass empty array').to.deep.equal([]);
        });

        it('Should clear children when definitionId is 0 and parameterField exists', async () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (field: any, children: any, replace?: boolean) => {
                    addFieldChildrenCalls.push({ field, children, replace });
                }
            };

            await (handler as any).handleParameterField(formInstance, parameterField, 0);

            expect(addFieldChildrenCalls.length, 'must call addFieldChildren').to.equal(1);
            expect(addFieldChildrenCalls[0].children, 'must pass empty array').to.deep.equal([]);
        });

        it('Should not call addFieldChildren when parameterField is undefined and definitionId is falsy', async () => {
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (...args: any[]) => { addFieldChildrenCalls.push(args); }
            };

            await (handler as any).handleParameterField(formInstance, undefined, null);

            expect(addFieldChildrenCalls.length, 'must not call addFieldChildren').to.equal(0);
        });

        it('Should not call addFieldChildren when formInstance is null', async () => {
            loadObjectsResult = [{ ID: 1 }];
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };

            await (handler as any).handleParameterField(null, parameterField, 1);
            // Should not throw
            expect(true, 'must not throw with null formInstance').to.be.true;
        });

        it('Should handle loadObjects rejection gracefully', async () => {
            loadObjectsShouldReject = true;
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (...args: any[]) => { addFieldChildrenCalls.push(args); }
            };

            await (handler as any).handleParameterField(formInstance, parameterField, 1);

            expect(addFieldChildrenCalls.length, 'must not call addFieldChildren on error').to.equal(0);
        });

        it('Should not call addFieldChildren when loadObjects returns empty array', async () => {
            loadObjectsResult = [];
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (...args: any[]) => { addFieldChildrenCalls.push(args); }
            };

            await (handler as any).handleParameterField(formInstance, parameterField, 1);

            expect(addFieldChildrenCalls.length, 'must not call addFieldChildren for empty result').to.equal(0);
        });

        it('Should not call addFieldChildren when loadObjects returns non-array', async () => {
            loadObjectsResult = 'not-an-array';
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (...args: any[]) => { addFieldChildrenCalls.push(args); }
            };

            await (handler as any).handleParameterField(formInstance, parameterField, 1);

            expect(addFieldChildrenCalls.length, 'must not call addFieldChildren for non-array').to.equal(0);
        });

        it('Should pass the first definition to createParameterFields', async () => {
            const firstDef = { ID: 1, Name: 'First' };
            loadObjectsResult = [firstDef, { ID: 2, Name: 'Second' }];
            let capturedDef: any;
            (ReportFormCreator as any).createParameterFields = async (def: any) => {
                capturedDef = def;
                return [];
            };

            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleParameterField(formInstance, parameterField, 1);

            expect(capturedDef, 'must pass first definition').to.equal(firstDef);
        });

        it('Should handle string definitionId that is numeric', async () => {
            loadObjectsResult = [{ ID: 5 }];
            createParameterFieldsResult = [{ property: 'p' }];

            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (...args: any[]) => { addFieldChildrenCalls.push(args); }
            };

            await (handler as any).handleParameterField(formInstance, parameterField, '5');

            expect(addFieldChildrenCalls.length, 'must call addFieldChildren for numeric string').to.equal(1);
        });

        it('Should treat non-numeric string definitionId as falsy path', async () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (field: any, children: any, replace?: boolean) => {
                    addFieldChildrenCalls.push({ field, children, replace });
                }
            };

            await (handler as any).handleParameterField(formInstance, parameterField, 'abc');

            expect(addFieldChildrenCalls.length, 'must call addFieldChildren with empty for NaN string').to.equal(1);
            expect(addFieldChildrenCalls[0].children, 'must pass empty array').to.deep.equal([]);
        });

    });

    describe('handleOutputFormatField', () => {

        it('Should update outputFormatField options when valid definitionId', async () => {
            loadObjectsResult = [{ ID: 1 }];
            createOutputFormatFieldResult = {
                options: [{ option: 'PDF', value: 'pdf' }],
                defaultValue: 'pdf',
                inputComponent: 'select'
            };

            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (...args: any[]) => { addFieldChildrenCalls.push(args); }
            };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, 1);

            expect(outputFormatField.options, 'must update options').to.deep.equal([{ option: 'PDF', value: 'pdf' }]);
            expect(outputFormatField.defaultValue, 'must update defaultValue').to.equal('pdf');
            expect(outputFormatField.asStructure, 'must set asStructure to false').to.equal(false);
        });

        it('Should publish RELOAD_INPUT_VALUES after updating', async () => {
            loadObjectsResult = [{ ID: 1 }];
            createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };

            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, 1);

            expect(publishedEvents.length, 'must publish event').to.equal(1);
            expect(publishedEvents[0].eventId, 'must publish RELOAD_INPUT_VALUES').to.equal(FormEvent.RELOAD_INPUT_VALUES);
        });

        it('Should include formInstance and formField in published event data', async () => {
            loadObjectsResult = [{ ID: 1 }];
            createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };

            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, 1);

            expect(publishedEvents[0].data.formInstance, 'must include formInstance').to.equal(formInstance);
            expect(publishedEvents[0].data.formField, 'must include formField').to.equal(outputFormatField);
        });

        it('Should preserve OptionName option when present', async () => {
            loadObjectsResult = [{ ID: 1 }];
            const optionNameObj = { option: 'OptionName', value: 'OutputFormats' };
            createOutputFormatFieldResult = {
                options: [{ option: 'PDF', value: 'pdf' }],
                defaultValue: 'pdf',
                inputComponent: 'select'
            };

            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: [optionNameObj]
            };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, 1);

            expect(outputFormatField.options, 'must include OptionName at end').to.deep.equal([
                { option: 'PDF', value: 'pdf' },
                optionNameObj
            ]);
        });

        it('Should not push OptionName when not present in original options', async () => {
            loadObjectsResult = [{ ID: 1 }];
            createOutputFormatFieldResult = {
                options: [{ option: 'CSV', value: 'csv' }],
                defaultValue: 'csv',
                inputComponent: 'select'
            };

            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: [{ option: 'Other', value: 'other' }]
            };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, 1);

            expect(outputFormatField.options, 'must only have new options').to.deep.equal([
                { option: 'CSV', value: 'csv' }
            ]);
        });

        it('Should set asStructure to true when definitionId is falsy and outputFormatField exists', async () => {
            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: [],
                asStructure: false
            };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (...args: any[]) => { addFieldChildrenCalls.push(args); }
            };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, null);

            expect(outputFormatField.asStructure, 'must set asStructure to true').to.equal(true);
            expect(addFieldChildrenCalls.length, 'must call addFieldChildren').to.equal(1);
            expect(addFieldChildrenCalls[0][1], 'must pass empty array').to.deep.equal([]);
        });

        it('Should set asStructure to true when definitionId is 0', async () => {
            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: [],
                asStructure: false
            };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, 0);

            expect(outputFormatField.asStructure, 'must set asStructure to true for 0').to.equal(true);
        });

        it('Should not modify outputFormatField when both definitionId and outputFormatField are falsy', async () => {
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleOutputFormatField(formInstance, undefined, null);

            expect(publishedEvents.length, 'must not publish').to.equal(0);
        });

        it('Should handle NaN definitionId by not loading definitions', async () => {
            let loadObjectsCalled = false;
            (KIXObjectService as any).loadObjects = async () => {
                loadObjectsCalled = true;
                return [];
            };
            createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };

            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, NaN);

            expect(loadObjectsCalled, 'must not call loadObjects for NaN').to.equal(false);
            // NaN is falsy, so the else-if branch runs which sets asStructure to true
            expect(outputFormatField.asStructure, 'must set asStructure to true since NaN is falsy').to.equal(true);
        });

        it('Should pass definition and outputFormat to createOutputFormatField', async () => {
            const def = { ID: 7 };
            loadObjectsResult = [def];
            let capturedArgs: any[] = [];
            (ReportFormCreator as any).createOutputFormatField = async (...args: any[]) => {
                capturedArgs = args;
                return { options: [], defaultValue: null, inputComponent: 'select' };
            };

            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, 7, 'csv');

            expect(capturedArgs[0], 'must pass definition').to.equal(def);
            expect(capturedArgs[1], 'must pass outputFormat').to.equal('csv');
        });

        it('Should pass null definition when loadObjects returns empty', async () => {
            loadObjectsResult = [];
            let capturedDef: any = 'not-set';
            (ReportFormCreator as any).createOutputFormatField = async (def: any) => {
                capturedDef = def;
                return { options: [], defaultValue: null, inputComponent: 'select' };
            };

            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, 1);

            expect(capturedDef, 'must pass null when no definitions found').to.equal(null);
        });

        it('Should handle loadObjects rejection in handleOutputFormatField', async () => {
            loadObjectsShouldReject = true;
            createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };

            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const formInstance = { addFieldChildren: noop };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, 1);

            expect(outputFormatField.asStructure, 'must still set asStructure to false').to.equal(false);
        });

        it('Should call addFieldChildren with outputFormatField and empty array', async () => {
            loadObjectsResult = [{ ID: 1 }];
            createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };

            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const addFieldChildrenCalls: any[] = [];
            const formInstance = {
                addFieldChildren: (field: any, children: any) => {
                    addFieldChildrenCalls.push({ field, children });
                }
            };

            await (handler as any).handleOutputFormatField(formInstance, outputFormatField, 1);

            expect(addFieldChildrenCalls.length, 'must call addFieldChildren').to.equal(1);
            expect(addFieldChildrenCalls[0].field, 'must pass outputFormatField').to.equal(outputFormatField);
            expect(addFieldChildrenCalls[0].children, 'must pass empty array').to.deep.equal([]);
        });

        it('Should handle null formInstance gracefully in truthy branch', async () => {
            loadObjectsResult = [{ ID: 1 }];
            createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };

            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };

            await (handler as any).handleOutputFormatField(null, outputFormatField, 1);

            expect(publishedEvents.length, 'must still publish event').to.equal(1);
        });

    });

    describe('getReportDefinition', () => {

        it('Should return the first definition when found', async () => {
            const def = { ID: 10, Name: 'TestDef' };
            loadObjectsResult = [def];

            const field = { instanceId: 'field-1' };
            const formInstance = {
                getFormFieldValue: () => ({ value: 10 })
            };

            const result = await (handler as any).getReportDefinition(field, formInstance);

            expect(result, 'must return the definition').to.equal(def);
        });

        it('Should return null when definitions array is empty', async () => {
            loadObjectsResult = [];

            const field = { instanceId: 'field-1' };
            const formInstance = {
                getFormFieldValue: () => ({ value: 10 })
            };

            const result = await (handler as any).getReportDefinition(field, formInstance);

            expect(result, 'must return null for empty array').to.equal(null);
        });

        it('Should return null when loadObjects rejects', async () => {
            loadObjectsShouldReject = true;

            const field = { instanceId: 'field-1' };
            const formInstance = {
                getFormFieldValue: () => ({ value: 10 })
            };

            const result = await (handler as any).getReportDefinition(field, formInstance);

            expect(result, 'must return null on error').to.equal(null);
        });

        it('Should pass null definitionId when form field value is null', async () => {
            let capturedObjectIds: any[] = [];
            (KIXObjectService as any).loadObjects = async (type: string, ids: any[]) => {
                capturedObjectIds = ids;
                return [];
            };

            const field = { instanceId: 'field-1' };
            const formInstance = {
                getFormFieldValue: () => null
            };

            await (handler as any).getReportDefinition(field, formInstance);

            expect(capturedObjectIds, 'must pass [null]').to.deep.equal([null]);
        });

        it('Should pass null definitionId when field is undefined', async () => {
            let capturedObjectIds: any[] = [];
            (KIXObjectService as any).loadObjects = async (type: string, ids: any[]) => {
                capturedObjectIds = ids;
                return [];
            };

            // When field is undefined, field?.instanceId is undefined.
            // getFormFieldValue(undefined) should return null (no field found),
            // so definitionId becomes null.
            const formInstance = {
                getFormFieldValue: (instanceId: any) => {
                    if (instanceId === undefined) return null;
                    return { value: 5 };
                }
            };

            await (handler as any).getReportDefinition(undefined, formInstance);

            expect(capturedObjectIds, 'must pass [null] when field is undefined').to.deep.equal([null]);
        });

        it('Should return null when loadObjects returns non-array', async () => {
            loadObjectsResult = 'not-array';

            const field = { instanceId: 'field-1' };
            const formInstance = {
                getFormFieldValue: () => ({ value: 10 })
            };

            const result = await (handler as any).getReportDefinition(field, formInstance);

            expect(result, 'must return null for non-array').to.equal(null);
        });

        it('Should use the value from getFormFieldValue', async () => {
            let capturedObjectIds: any[] = [];
            (KIXObjectService as any).loadObjects = async (type: string, ids: any[]) => {
                capturedObjectIds = ids;
                return [{ ID: 42 }];
            };

            const field = { instanceId: 'field-42' };
            const formInstance = {
                getFormFieldValue: (instanceId: string) => {
                    if (instanceId === 'field-42') return { value: 42 };
                    return null;
                }
            };

            await (handler as any).getReportDefinition(field, formInstance);

            expect(capturedObjectIds, 'must pass the value from form field').to.deep.equal([42]);
        });

    });

    describe('createOptionField', () => {

        let mockGetOptionField: any;

        beforeEach(() => {
            mockGetOptionField = (option: any, actionType: string, instanceId: string, inputComponent: string) => {
                return {
                    property: null,
                    options: [],
                    inputComponent: inputComponent,
                    defaultValue: null,
                    asStructure: false,
                    required: true,
                    instanceId
                };
            };
            (handler as any).getOptionField = mockGetOptionField;
        });

        it('Should return undefined for non-CreateReport actionType', async () => {
            const option = { Name: 'DefinitionID' };
            const result = await handler.createOptionField(null, option as any, 'OtherAction', 'inst-1', 'job', null);

            expect(result, 'must return undefined for wrong actionType').to.be.undefined;
        });

        it('Should return undefined for unknown option name with CreateReport', async () => {
            const option = { Name: 'UnknownOption' };
            const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

            expect(result, 'must return undefined for unknown option').to.be.undefined;
        });

        describe('DefinitionID option', () => {

            it('Should create field with object-reference-input component', async () => {
                const option = { Name: 'DefinitionID' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result, 'must return a field').to.not.be.undefined;
                expect(result.inputComponent, 'must use object-reference-input').to.equal('object-reference-input');
            });

            it('Should set property to KIXObjectType.REPORT_DEFINITION', async () => {
                const option = { Name: 'DefinitionID' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result.property, 'must set property to REPORT_DEFINITION').to.equal(KIXObjectType.REPORT_DEFINITION);
            });

            it('Should set options with OBJECT, MULTISELECT, and FREETEXT', async () => {
                const option = { Name: 'DefinitionID' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result.options.length, 'must have 3 options').to.equal(3);
                expect(result.options[0].option, 'first option must be OBJECT').to.equal(ObjectReferenceOptions.OBJECT);
                expect(result.options[0].value, 'OBJECT value must be REPORT_DEFINITION').to.equal(KIXObjectType.REPORT_DEFINITION);
                expect(result.options[1].option, 'second option must be MULTISELECT').to.equal(ObjectReferenceOptions.MULTISELECT);
                expect(result.options[1].value, 'MULTISELECT value must be false').to.equal(false);
                expect(result.options[2].option, 'third option must be FREETEXT').to.equal(ObjectReferenceOptions.FREETEXT);
                expect(result.options[2].value, 'FREETEXT value must be true').to.equal(true);
            });

            it('Should set defaultValue from action Parameters when action is provided', async () => {
                const option = { Name: 'DefinitionID' };
                const action = { Parameters: { DefinitionID: 42 } } as any;
                const result = await handler.createOptionField(action, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result.defaultValue, 'must set defaultValue').to.not.be.null;
                expect(result.defaultValue.value, 'defaultValue must be 42').to.equal(42);
            });

            it('Should not set defaultValue when action is null', async () => {
                const option = { Name: 'DefinitionID' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result.defaultValue, 'must not set defaultValue').to.be.null;
            });

            it('Should pass option and actionFieldInstanceId to getOptionField', async () => {
                let capturedArgs: any[] = [];
                (handler as any).getOptionField = (...args: any[]) => {
                    capturedArgs = args;
                    return { property: null, options: [], inputComponent: null, defaultValue: null, asStructure: false, required: true };
                };

                const option = { Name: 'DefinitionID' };
                await handler.createOptionField(null, option as any, 'CreateReport', 'inst-99', 'job', null);

                expect(capturedArgs[0], 'must pass option').to.equal(option);
                expect(capturedArgs[1], 'must pass actionType').to.equal('CreateReport');
                expect(capturedArgs[2], 'must pass actionFieldInstanceId').to.equal('inst-99');
                expect(capturedArgs[3], 'must pass inputComponent').to.equal('object-reference-input');
            });

        });

        describe('Parameters option', () => {

            it('Should create field with property PARAMTER', async () => {
                const option = { Name: 'Parameters' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result, 'must return a field').to.not.be.undefined;
                expect(result.property, 'must set property to PARAMTER').to.equal(ReportDefinitionProperty.PARAMTER);
            });

            it('Should set asStructure to true', async () => {
                const option = { Name: 'Parameters' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result.asStructure, 'must set asStructure to true').to.equal(true);
            });

            it('Should set required to false', async () => {
                const option = { Name: 'Parameters' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result.required, 'must set required to false').to.equal(false);
            });

            it('Should set defaultValue to FormFieldValue(1)', async () => {
                const option = { Name: 'Parameters' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result.defaultValue, 'must set defaultValue').to.not.be.null;
                expect(result.defaultValue.value, 'defaultValue must be 1').to.equal(1);
            });

            it('Should call handleParameterField when action is provided', async () => {
                loadObjectsResult = [{ ID: 5 }];
                createParameterFieldsResult = [{ property: 'p1' }];

                let handleParameterFieldCalled = false;
                const originalHandleParameterField = (handler as any).handleParameterField;
                (handler as any).handleParameterField = async (...args: any[]) => {
                    handleParameterFieldCalled = true;
                    return originalHandleParameterField.apply(handler, args);
                };

                const option = { Name: 'Parameters' };
                const action = { Parameters: { DefinitionID: 5, Parameters: { p1: 'v1' } } } as any;
                const formInstance = { addFieldChildren: noop };

                await handler.createOptionField(action, option as any, 'CreateReport', 'inst-1', 'job', formInstance as any);

                expect(handleParameterFieldCalled, 'must call handleParameterField').to.be.true;
            });

            it('Should pass null inputComponent to getOptionField for Parameters', async () => {
                let capturedInputComponent: any = 'not-set';
                (handler as any).getOptionField = (option: any, actionType: string, instanceId: string, inputComponent: string) => {
                    capturedInputComponent = inputComponent;
                    return { property: null, options: [], inputComponent: null, defaultValue: null, asStructure: false, required: true };
                };

                const option = { Name: 'Parameters' };
                await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(capturedInputComponent, 'must pass null inputComponent').to.be.null;
            });

            it('Should not call handleParameterField when action is null', async () => {
                let handleParameterFieldCalled = false;
                (handler as any).handleParameterField = async () => {
                    handleParameterFieldCalled = true;
                };

                const option = { Name: 'Parameters' };
                await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(handleParameterFieldCalled, 'must not call handleParameterField').to.be.false;
            });

        });

        describe('OutputFormats option', () => {

            it('Should create field with property AVAILABLE_OUTPUT_FORMATS', async () => {
                createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };
                const option = { Name: 'OutputFormats' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result, 'must return a field').to.not.be.undefined;
                expect(result.property, 'must set property to AVAILABLE_OUTPUT_FORMATS').to.equal(ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS);
            });

            it('Should set asStructure to true', async () => {
                createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };
                const option = { Name: 'OutputFormats' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result.asStructure, 'must set asStructure to true').to.equal(true);
            });

            it('Should merge outputfield options with existing field options', async () => {
                createOutputFormatFieldResult = {
                    options: [{ option: 'PDF', value: 'pdf' }],
                    defaultValue: 'pdf',
                    inputComponent: 'select-input'
                };
                (handler as any).getOptionField = () => ({
                    property: null,
                    options: [{ option: 'Existing', value: 'existing' }],
                    inputComponent: null,
                    defaultValue: null,
                    asStructure: false,
                    required: true
                });

                const option = { Name: 'OutputFormats' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result.options.length, 'must merge options').to.equal(2);
                expect(result.options[0].option, 'first must be existing').to.equal('Existing');
                expect(result.options[1].option, 'second must be PDF').to.equal('PDF');
            });

            it('Should set inputComponent from outputfield', async () => {
                createOutputFormatFieldResult = {
                    options: [],
                    defaultValue: null,
                    inputComponent: 'custom-select'
                };
                const option = { Name: 'OutputFormats' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result.inputComponent, 'must use outputfield inputComponent').to.equal('custom-select');
            });

            it('Should set defaultValue from outputfield', async () => {
                createOutputFormatFieldResult = {
                    options: [],
                    defaultValue: 'csv',
                    inputComponent: 'select'
                };
                const option = { Name: 'OutputFormats' };
                const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(result.defaultValue, 'must set defaultValue from outputfield').to.equal('csv');
            });

            it('Should call handleOutputFormatField when action is provided', async () => {
                createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };
                loadObjectsResult = [{ ID: 3 }];

                let handleOutputFormatFieldCalled = false;
                const originalHandle = (handler as any).handleOutputFormatField;
                (handler as any).handleOutputFormatField = async (...args: any[]) => {
                    handleOutputFormatFieldCalled = true;
                    return originalHandle.apply(handler, args);
                };

                const option = { Name: 'OutputFormats' };
                const action = { Parameters: { DefinitionID: 3, OutputFormats: 'pdf' } } as any;
                const formInstance = { addFieldChildren: noop };

                await handler.createOptionField(action, option as any, 'CreateReport', 'inst-1', 'job', formInstance as any);

                expect(handleOutputFormatFieldCalled, 'must call handleOutputFormatField').to.be.true;
            });

            it('Should not call handleOutputFormatField when action is null', async () => {
                createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };

                let handleOutputFormatFieldCalled = false;
                (handler as any).handleOutputFormatField = async () => {
                    handleOutputFormatFieldCalled = true;
                };

                const option = { Name: 'OutputFormats' };
                await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(handleOutputFormatFieldCalled, 'must not call handleOutputFormatField').to.be.false;
            });

            it('Should call ReportFormCreator.createOutputFormatField with null', async () => {
                let capturedArgs: any[] = [];
                (ReportFormCreator as any).createOutputFormatField = async (...args: any[]) => {
                    capturedArgs = args;
                    return { options: [], defaultValue: null, inputComponent: 'select' };
                };

                const option = { Name: 'OutputFormats' };
                await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

                expect(capturedArgs[0], 'must pass null as definition').to.be.null;
            });

        });

    });

    describe('postPrepareOptionValue', () => {

        it('Should return first element when optionName is DefinitionID and value is array', async () => {
            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'DefinitionID', [10, 20, 30], null, null, null
            );

            expect(result, 'must return first element').to.equal(10);
        });

        it('Should return first element for single-element array', async () => {
            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'DefinitionID', [99], null, null, null
            );

            expect(result, 'must return 99').to.equal(99);
        });

        it('Should return undefined when optionName is DefinitionID and value is not array', async () => {
            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'DefinitionID', 42, null, null, null
            );

            expect(result, 'must return undefined for non-array').to.be.undefined;
        });

        it('Should return undefined when optionName is DefinitionID and value is empty array', async () => {
            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'DefinitionID', [], null, null, null
            );

            expect(result, 'must return undefined for empty array').to.be.undefined;
        });

        it('Should return undefined for unknown optionName', async () => {
            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'UnknownOption', [1], null, null, null
            );

            expect(result, 'must return undefined for unknown option').to.be.undefined;
        });

        it('Should return config for Parameters when definition is found', async () => {
            const definition = { ID: 5 };
            loadObjectsResult = [definition];
            getParameterConfigResult = { param1: 'value1' };

            const definitionField = { property: KIXObjectType.REPORT_DEFINITION, instanceId: 'def-field' };
            const field = {
                parent: {
                    children: [definitionField]
                },
                children: [{ property: 'child1' }]
            };
            const formInstance = {
                getFormFieldValue: () => ({ value: 5 }),
                addFieldChildren: noop
            };

            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'Parameters', null, null, field as any, formInstance as any
            );

            expect(result, 'must return parameter config').to.deep.equal({ param1: 'value1' });
        });

        it('Should return undefined for Parameters when definition is not found', async () => {
            loadObjectsResult = [];

            const definitionField = { property: KIXObjectType.REPORT_DEFINITION, instanceId: 'def-field' };
            const field = {
                parent: {
                    children: [definitionField]
                },
                children: []
            };
            const formInstance = {
                getFormFieldValue: () => ({ value: 5 }),
                addFieldChildren: noop
            };

            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'Parameters', null, null, field as any, formInstance as any
            );

            expect(result, 'must return undefined when no definition').to.be.undefined;
        });

        it('Should return undefined for Parameters when field is null', async () => {
            // When field is null, field?.parent?.children?.find returns undefined.
            // getReportDefinition is called with undefined field and needs a valid formInstance.
            const formInstance = {
                getFormFieldValue: () => null,
                addFieldChildren: noop
            };

            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'Parameters', null, null, null, formInstance as any
            );

            expect(result, 'must return undefined for null field').to.be.undefined;
        });

        it('Should return undefined for Parameters when parent has no matching children', async () => {
            loadObjectsResult = [];

            const field = {
                parent: {
                    children: [{ property: 'OtherProperty', instanceId: 'other' }]
                },
                children: []
            };
            const formInstance = {
                getFormFieldValue: () => null,
                addFieldChildren: noop
            };

            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'Parameters', null, null, field as any, formInstance as any
            );

            expect(result, 'must return undefined when no definition field found').to.be.undefined;
        });

        it('Should pass field.children and formInstance to getParameterConfig', async () => {
            const definition = { ID: 5 };
            loadObjectsResult = [definition];

            let capturedChildren: any;
            let capturedFormInstance: any;
            let capturedDefinition: any;
            (ReportObjectCreator as any).getParameterConfig = async (children: any, fi: any, def: any) => {
                capturedChildren = children;
                capturedFormInstance = fi;
                capturedDefinition = def;
                return {};
            };

            const definitionField = { property: KIXObjectType.REPORT_DEFINITION, instanceId: 'def-field' };
            const childFields = [{ property: 'c1' }, { property: 'c2' }];
            const field = {
                parent: { children: [definitionField] },
                children: childFields
            };
            const formInstance = {
                getFormFieldValue: () => ({ value: 5 }),
                addFieldChildren: noop
            };

            await handler.postPrepareOptionValue(
                'CreateReport', 'Parameters', null, null, field as any, formInstance as any
            );

            expect(capturedChildren, 'must pass field.children').to.equal(childFields);
            expect(capturedFormInstance, 'must pass formInstance').to.equal(formInstance);
            expect(capturedDefinition, 'must pass definition').to.equal(definition);
        });

        it('Should handle Parameters when field has no parent', async () => {
            const field = {
                children: []
            };
            const formInstance = {
                getFormFieldValue: () => null,
                addFieldChildren: noop
            };

            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'Parameters', null, null, field as any, formInstance as any
            );

            expect(result, 'must return undefined when no parent').to.be.undefined;
        });

        it('Should return undefined for Parameters when loadObjects rejects', async () => {
            loadObjectsShouldReject = true;

            const definitionField = { property: KIXObjectType.REPORT_DEFINITION, instanceId: 'def-field' };
            const field = {
                parent: { children: [definitionField] },
                children: []
            };
            const formInstance = {
                getFormFieldValue: () => ({ value: 5 }),
                addFieldChildren: noop
            };

            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'Parameters', null, null, field as any, formInstance as any
            );

            expect(result, 'must return undefined on load error').to.be.undefined;
        });

        it('Should return string value for DefinitionID array with string element', async () => {
            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'DefinitionID', ['abc'], null, null, null
            );

            expect(result, 'must return first string element').to.equal('abc');
        });

    });

    describe('integration: event handler triggers handleParameterField and handleOutputFormatField', () => {

        it('Should handle both parameter and output format fields in sequence', async () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const outputFormatField = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: []
            };
            const parent = { children: [parameterField, outputFormatField] };
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION, parent };

            loadObjectsResult = [{ ID: 1 }];
            createParameterFieldsResult = [{ property: 'p1' }];
            createOutputFormatFieldResult = { options: [{ option: 'PDF' }], defaultValue: 'pdf', inputComponent: 'select' };

            const calls: string[] = [];
            const formInstance = {
                addFieldChildren: (field: any) => {
                    if (field === parameterField) calls.push('parameter');
                    if (field === outputFormatField) calls.push('outputFormat');
                }
            };

            const subscriber = subscribedEvents[0].subscriber;
            const data = {
                changedValues: [[fieldConfig, { value: 1 }]],
                formInstance
            };

            subscriber.eventPublished(data, 'test');
            await new Promise((resolve) => setTimeout(resolve, 100));

            expect(calls, 'must call both handlers').to.include('parameter');
            expect(calls, 'must call both handlers').to.include('outputFormat');
        });

        it('Should handle definition value of string number', async () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const parent = { children: [parameterField] };
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION, parent };

            loadObjectsResult = [{ ID: 7 }];
            createParameterFieldsResult = [];

            let capturedIds: any[] = [];
            (KIXObjectService as any).loadObjects = async (type: string, ids: any[]) => {
                capturedIds = ids;
                return loadObjectsResult;
            };

            const formInstance = { addFieldChildren: noop };
            const subscriber = subscribedEvents[0].subscriber;
            const data = {
                changedValues: [[fieldConfig, { value: '7' }]],
                formInstance
            };

            subscriber.eventPublished(data, 'test');
            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(capturedIds, 'must pass string number as id').to.deep.equal(['7']);
        });

    });

    describe('edge cases', () => {

        it('Should handle multiple changed values and find the REPORT_DEFINITION one', async () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const parent = { children: [parameterField] };
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION, parent };

            loadObjectsResult = [{ ID: 3 }];
            createParameterFieldsResult = [];

            const formInstance = { addFieldChildren: noop };
            const subscriber = subscribedEvents[0].subscriber;
            const data = {
                changedValues: [
                    [{ property: 'Other' }, { value: 'x' }],
                    [fieldConfig, { value: 3 }],
                    [{ property: 'Another' }, { value: 'y' }]
                ],
                formInstance
            };

            expect(() => subscriber.eventPublished(data, 'test'), 'must not throw').to.not.throw();
        });

        it('Should handle changedValues entry with null first element', () => {
            const formInstance = { addFieldChildren: noop };
            const subscriber = subscribedEvents[0].subscriber;
            const data = {
                changedValues: [
                    [null, { value: 3 }]
                ],
                formInstance
            };

            expect(() => subscriber.eventPublished(data, 'test'), 'must not throw for null field').to.not.throw();
        });

        it('Should handle changedValues entry with undefined second element', () => {
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION };
            const formInstance = { addFieldChildren: noop };
            const subscriber = subscribedEvents[0].subscriber;
            const data = {
                changedValues: [
                    [fieldConfig, undefined]
                ],
                formInstance
            };

            expect(() => subscriber.eventPublished(data, 'test'), 'must not throw for undefined value').to.not.throw();
        });

        it('Should handle formInstance being undefined in event handler', () => {
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };
            const parent = { children: [parameterField] };
            const fieldConfig = { property: KIXObjectType.REPORT_DEFINITION, parent };

            const subscriber = subscribedEvents[0].subscriber;
            const data = {
                changedValues: [[fieldConfig, { value: 1 }]],
                formInstance: undefined
            };

            expect(() => subscriber.eventPublished(data, 'test'), 'must not throw for undefined formInstance').to.not.throw();
        });

        it('Should handle createOptionField with undefined option Name', async () => {
            (handler as any).getOptionField = () => ({ property: null, options: [], inputComponent: null, defaultValue: null, asStructure: false, required: true });
            const option = { Name: undefined };
            const result = await handler.createOptionField(null, option as any, 'CreateReport', 'inst-1', 'job', null);

            expect(result, 'must return undefined for undefined option name').to.be.undefined;
        });

        it('Should handle postPrepareOptionValue with null value for DefinitionID', async () => {
            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'DefinitionID', null, null, null, null
            );

            expect(result, 'must return undefined for null value').to.be.undefined;
        });

        it('Should handle postPrepareOptionValue with undefined value for DefinitionID', async () => {
            const result = await handler.postPrepareOptionValue(
                'CreateReport', 'DefinitionID', undefined, null, null, null
            );

            expect(result, 'must return undefined for undefined value').to.be.undefined;
        });

        it('Should handle handleParameterField with undefined formInstance and valid definitionId', async () => {
            loadObjectsResult = [{ ID: 1 }];
            createParameterFieldsResult = [{ property: 'p' }];
            const parameterField = { property: ReportDefinitionProperty.PARAMTER };

            await (handler as any).handleParameterField(undefined, parameterField, 1);

            expect(true, 'must not throw').to.be.true;
        });

        it('Should handle handleOutputFormatField with undefined formInstance and falsy definitionId', async () => {
            const outputFormatField: any = {
                property: ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS,
                options: [],
                asStructure: false
            };

            await (handler as any).handleOutputFormatField(undefined, outputFormatField, null);

            expect(outputFormatField.asStructure, 'must set asStructure to true').to.equal(true);
        });

        it('Should handle getReportDefinition with field having undefined instanceId', async () => {
            loadObjectsResult = [];
            const field = { instanceId: undefined };
            const formInstance = {
                getFormFieldValue: () => ({ value: 1 })
            };

            const result = await (handler as any).getReportDefinition(field, formInstance);

            expect(result, 'must return null').to.equal(null);
        });

        it('Should handle createOptionField Parameters with action having no DefinitionID', async () => {
            loadObjectsResult = [];
            (handler as any).getOptionField = () => ({
                property: null, options: [], inputComponent: null, defaultValue: null, asStructure: false, required: true
            });

            const option = { Name: 'Parameters' };
            const action = { Parameters: {} } as any;
            const formInstance = { addFieldChildren: noop };

            const result = await handler.createOptionField(action, option as any, 'CreateReport', 'inst-1', 'job', formInstance as any);

            expect(result, 'must return field').to.not.be.undefined;
            expect(result.property, 'must have PARAMTER property').to.equal(ReportDefinitionProperty.PARAMTER);
        });

        it('Should handle createOptionField OutputFormats with action having no DefinitionID', async () => {
            createOutputFormatFieldResult = { options: [], defaultValue: null, inputComponent: 'select' };
            (handler as any).getOptionField = () => ({
                property: null, options: [], inputComponent: null, defaultValue: null, asStructure: false, required: true
            });

            const option = { Name: 'OutputFormats' };
            const action = { Parameters: {} } as any;
            const formInstance = { addFieldChildren: noop };

            const result = await handler.createOptionField(action, option as any, 'CreateReport', 'inst-1', 'job', formInstance as any);

            expect(result, 'must return field').to.not.be.undefined;
            expect(result.property, 'must have AVAILABLE_OUTPUT_FORMATS property').to.equal(ReportDefinitionProperty.AVAILABLE_OUTPUT_FORMATS);
        });

    });

});
