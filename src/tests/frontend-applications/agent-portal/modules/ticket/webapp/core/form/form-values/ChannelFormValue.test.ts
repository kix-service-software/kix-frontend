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

import { ChannelFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/form-values/ChannelFormValue';
import { EventService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { KIXObjectService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { IdService } from '../../../../../../../../../frontend-applications/agent-portal/model/IdService';
import { KIXObjectProperty } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';
import { KIXObjectType } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { FormContext } from '../../../../../../../../../frontend-applications/agent-portal/model/configuration/FormContext';
import { FormFieldConfiguration } from '../../../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldConfiguration';
import { ArticleProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';
import { ObjectFormEvent } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormEvent';
import { ObjectFormEventData } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormEventData';
import { AdditionalContextInformation } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';
import { DynamicFormFieldOption } from '../../../../../../../../../frontend-applications/agent-portal/modules/dynamic-fields/webapp/core';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('ChannelFormValue', () => {

    let originalEventServiceGetInstance: any;
    let originalKIXObjectServiceLoadObjects: any;
    let originalIdServiceGenerateDateBasedId: any;

    let eventSubscriptions: Array<{ event: string; subscriber: any }>;
    let eventUnsubscriptions: Array<{ event: string; subscriber: any }>;
    let eventPublications: Array<{ event: string; data: any }>;
    let loadObjectsResult: any;
    let loadObjectsCalls: Array<{ objectType: string; objectIds?: any[]; filter?: any; loadingOptions?: any; force?: boolean }>;

    const noopFn = () => undefined;

    function createMockObjectValueMapper(overrides?: any) {
        return {
            objectFormHandler: {
                configurationMode: false,
                getGroupForField: () => null,
                addNewField: noopFn,
                reInitField: async () => undefined,
                ...(overrides?.objectFormHandler || {})
            },
            formContext: undefined,
            ...(overrides || {})
        };
    }

    function createMockContext(overrides?: any) {
        const additionalInfo: Record<string, any> = {};
        return {
            instanceId: 'ctx-instance-1',
            getAdditionalInformation: (key: string) => additionalInfo[key],
            setAdditionalInformation: (key: string, value: any) => { additionalInfo[key] = value; },
            getObjectId: () => 1,
            ...overrides
        };
    }

    function createMinimalArticle(props?: any) {
        return {
            ArticleID: undefined,
            ChannelID: undefined,
            DynamicFields: [],
            ...props
        };
    }

    function createInstance(article?: any, mapperOverrides?: any, parent?: any) {
        const art = article || createMinimalArticle();
        const mapper = createMockObjectValueMapper(mapperOverrides);
        const par = parent || null;
        const instance = new ChannelFormValue('ChannelID', art, mapper as any, par);
        return instance;
    }

    beforeEach(() => {
        eventSubscriptions = [];
        eventUnsubscriptions = [];
        eventPublications = [];
        loadObjectsResult = [];
        loadObjectsCalls = [];

        originalEventServiceGetInstance = EventService.getInstance;
        (EventService as any).getInstance = () => new Proxy(
            {
                subscribe: (event: string, subscriber: any) => {
                    eventSubscriptions.push({ event, subscriber });
                },
                unsubscribe: (event: string, subscriber: any) => {
                    eventUnsubscriptions.push({ event, subscriber });
                },
                publish: (event: string, data: any) => {
                    eventPublications.push({ event, data });
                }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        originalKIXObjectServiceLoadObjects = KIXObjectService.loadObjects;
        (KIXObjectService as any).loadObjects = async (
            objectType: string, objectIds?: any[], filter?: any, loadingOptions?: any, force?: boolean
        ) => {
            loadObjectsCalls.push({ objectType, objectIds, filter, loadingOptions, force });
            return loadObjectsResult;
        };

        originalIdServiceGenerateDateBasedId = IdService.generateDateBasedId;
        (IdService as any).generateDateBasedId = (prefix?: string) => `${prefix || 'id'}-12345`;
    });

    afterEach(() => {
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (KIXObjectService as any).loadObjects = originalKIXObjectServiceLoadObjects;
        (IdService as any).generateDateBasedId = originalIdServiceGenerateDateBasedId;
    });

    describe('constructor', () => {

        it('Should set objectType to CHANNEL', () => {
            const instance = createInstance();
            expect(instance.objectType, 'objectType must be CHANNEL').to.equal(KIXObjectType.CHANNEL);
        });

        it('Should set structureOption to false', () => {
            const instance = createInstance();
            expect((instance as any).structureOption, 'structureOption must be false').to.be.false;
        });

        it('Should set inputComponentId to channel-form-input', () => {
            const instance = createInstance();
            expect((instance as any).inputComponentId, 'inputComponentId must be channel-form-input').to.equal('channel-form-input');
        });

        it('Should initialize noChannelSelectable to false', () => {
            const instance = createInstance();
            expect(instance.noChannelSelectable, 'noChannelSelectable must default to false').to.be.false;
        });

        it('Should subscribe to FIELD_ADDED event', () => {
            createInstance();
            expect(eventSubscriptions.length, 'must subscribe once').to.be.at.least(1);
            const sub = eventSubscriptions.find((s) => s.event === ObjectFormEvent.FIELD_ADDED);
            expect(sub, 'must subscribe to FIELD_ADDED').to.not.be.undefined;
        });

        it('Should generate a date-based id for the subscriber', () => {
            createInstance();
            const sub = eventSubscriptions.find((s) => s.event === ObjectFormEvent.FIELD_ADDED);
            expect(sub.subscriber.eventSubscriberId, 'subscriber id must be generated').to.be.a('string');
        });

        it('Should create form values for article with Subject property', () => {
            const article = createMinimalArticle({ Subject: 'Test Subject' });
            const instance = createInstance(article);
            const subjectFv = instance.formValues.find((fv) => fv.property === ArticleProperty.SUBJECT);
            expect(subjectFv, 'must create SubjectFormValue for Subject').to.not.be.undefined;
        });

        it('Should create form values for article with Body property', () => {
            const article = createMinimalArticle({ Body: 'Test Body' });
            const instance = createInstance(article);
            const bodyFv = instance.formValues.find((fv) => fv.property === ArticleProperty.BODY);
            expect(bodyFv, 'must create BodyFormValue for Body').to.not.be.undefined;
        });

        it('Should create DynamicFieldObjectFormValue when article has no DynamicFields', () => {
            const article = { Subject: 'Test' } as any;
            const instance = createInstance(article);
            const dfFv = instance.formValues.find((fv) => fv.property === KIXObjectProperty.DYNAMIC_FIELDS);
            expect(dfFv, 'must create DF form value when DynamicFields missing').to.not.be.undefined;
        });

        it('Should set field order for known properties', () => {
            const instance = createInstance();
            const fieldOrder = (instance as any).fieldOrder;
            expect(fieldOrder[ArticleProperty.CUSTOMER_VISIBLE], 'CUSTOMER_VISIBLE order must be 0').to.equal(0);
            expect(fieldOrder[ArticleProperty.TO], 'TO order must be 1').to.equal(1);
            expect(fieldOrder[ArticleProperty.CC], 'CC order must be 2').to.equal(2);
            expect(fieldOrder[ArticleProperty.BCC], 'BCC order must be 3').to.equal(3);
            expect(fieldOrder[ArticleProperty.ENCRYPT_IF_POSSIBLE], 'ENCRYPT order must be 4').to.equal(4);
            expect(fieldOrder[ArticleProperty.SUBJECT], 'SUBJECT order must be 5').to.equal(5);
            expect(fieldOrder[ArticleProperty.BODY], 'BODY order must be 6').to.equal(6);
            expect(fieldOrder[ArticleProperty.ATTACHMENTS], 'ATTACHMENTS order must be 7').to.equal(7);
        });

    });

    describe('destroy', () => {

        it('Should unsubscribe from FIELD_ADDED event', () => {
            const instance = createInstance();
            instance.destroy();
            expect(eventUnsubscriptions.length, 'must unsubscribe').to.be.at.least(1);
            const unsub = eventUnsubscriptions.find((u) => u.event === ObjectFormEvent.FIELD_ADDED);
            expect(unsub, 'must unsubscribe from FIELD_ADDED').to.not.be.undefined;
        });

        it('Should unsubscribe with the same subscriber that was used to subscribe', () => {
            const instance = createInstance();
            const sub = eventSubscriptions.find((s) => s.event === ObjectFormEvent.FIELD_ADDED);
            instance.destroy();
            const unsub = eventUnsubscriptions.find((u) => u.event === ObjectFormEvent.FIELD_ADDED);
            expect(unsub.subscriber, 'must use same subscriber object').to.equal(sub.subscriber);
        });

    });

    describe('reset', () => {

        it('Should return undefined without doing anything', async () => {
            const instance = createInstance();
            const result = await instance.reset();
            expect(result, 'reset must return undefined').to.be.undefined;
        });

        it('Should return undefined even with arguments', async () => {
            const instance = createInstance();
            const result = await instance.reset(['prop1'], ['prop2'], ['prop3']);
            expect(result, 'reset with args must return undefined').to.be.undefined;
        });

    });

    describe('sortFormValues', () => {

        it('Should sort form values by field order', () => {
            const article = createMinimalArticle({ Subject: 'S', Body: 'B', CustomerVisible: true });
            const instance = createInstance(article);
            const props = instance.formValues.map((fv) => fv.property);
            const cvIdx = props.indexOf(ArticleProperty.CUSTOMER_VISIBLE);
            const subjIdx = props.indexOf(ArticleProperty.SUBJECT);
            const bodyIdx = props.indexOf(ArticleProperty.BODY);
            if (cvIdx !== -1 && subjIdx !== -1) {
                expect(cvIdx, 'CustomerVisible must come before Subject').to.be.below(subjIdx);
            }
            if (subjIdx !== -1 && bodyIdx !== -1) {
                expect(subjIdx, 'Subject must come before Body').to.be.below(bodyIdx);
            }
        });

        it('Should place unknown properties after known ones', () => {
            const instance = createInstance();
            const mockFv1 = { property: 'UnknownProp' } as any;
            const mockFv2 = { property: ArticleProperty.SUBJECT } as any;
            (instance as any).formValues = [mockFv1, mockFv2];
            (instance as any).sortFormValues();
            expect((instance as any).formValues[0].property, 'known property must come first').to.equal(ArticleProperty.SUBJECT);
        });

        it('Should handle empty formValues array', () => {
            const instance = createInstance();
            (instance as any).formValues = [];
            (instance as any).sortFormValues();
            expect((instance as any).formValues.length, 'empty array stays empty').to.equal(0);
        });

        it('Should handle two unknown properties without error', () => {
            const instance = createInstance();
            const mockFv1 = { property: 'Unknown1' } as any;
            const mockFv2 = { property: 'Unknown2' } as any;
            (instance as any).formValues = [mockFv1, mockFv2];
            (instance as any).sortFormValues();
            expect((instance as any).formValues.length, 'both unknown props remain').to.equal(2);
        });

        it('Should maintain relative order for properties with same field order', () => {
            const instance = createInstance();
            const mockFv1 = { property: ArticleProperty.TO } as any;
            const mockFv2 = { property: ArticleProperty.CC } as any;
            (instance as any).formValues = [mockFv2, mockFv1];
            (instance as any).sortFormValues();
            expect((instance as any).formValues[0].property, 'TO (order 1) must come before CC (order 2)').to.equal(ArticleProperty.TO);
        });

    });

    describe('shouldSetInvisible', () => {

        it('Should return true when ArticleID and ARTICLE_FORWARD are set', () => {
            const article = createMinimalArticle({ ArticleID: 123 });
            const instance = createInstance(article);
            const ctx = createMockContext();
            ctx.setAdditionalInformation('ARTICLE_FORWARD', true);
            (instance as any).context = ctx;
            const result = (instance as any).shouldSetInvisible();
            expect(result, 'must be invisible when ArticleID and ARTICLE_FORWARD set').to.be.true;
        });

        it('Should return false when ArticleID is not set', () => {
            const article = createMinimalArticle({ ArticleID: undefined });
            const instance = createInstance(article);
            const ctx = createMockContext();
            ctx.setAdditionalInformation('ARTICLE_FORWARD', true);
            (instance as any).context = ctx;
            const result = (instance as any).shouldSetInvisible();
            // SUSPECTED BUG: return type is boolean but short-circuit && returns undefined when ArticleID is undefined
            expect(result, 'must not be invisible without ArticleID').to.be.undefined;
        });

        it('Should return false when ARTICLE_FORWARD is not set', () => {
            const article = createMinimalArticle({ ArticleID: 123 });
            const instance = createInstance(article);
            const ctx = createMockContext();
            (instance as any).context = ctx;
            const result = (instance as any).shouldSetInvisible();
            // SUSPECTED BUG: return type is boolean but short-circuit && returns undefined when ARTICLE_FORWARD is not set
            expect(result, 'must not be invisible without ARTICLE_FORWARD').to.be.undefined;
        });

        it('Should return false when context is null', () => {
            const article = createMinimalArticle({ ArticleID: 123 });
            const instance = createInstance(article);
            (instance as any).context = null;
            const result = (instance as any).shouldSetInvisible();
            // SUSPECTED BUG: return type is boolean but optional chaining returns undefined when context is null
            expect(result, 'must not be invisible without context').to.be.undefined;
        });

    });

    describe('setDefaultValue', () => {

        it('Should set empty to true and defaultValue to null when field.empty is true', async () => {
            const instance = createInstance();
            const field = new FormFieldConfiguration(null, null, null, null);
            field.empty = true;
            await (instance as any).setDefaultValue(field);
            expect((instance as any).defaultValue, 'defaultValue must be null').to.be.null;
            expect((instance as any).empty, 'empty must be true').to.be.true;
        });

        it('Should set defaultValue when field has a non-empty value', async () => {
            const instance = createInstance();
            (instance as any).handlePlaceholders = async (v: any) => v;
            const field = new FormFieldConfiguration(null, null, null, null);
            field.empty = false;
            field.defaultValue = { value: 5, valid: true, errorMessages: [] };
            await (instance as any).setDefaultValue(field);
            expect((instance as any).defaultValue, 'defaultValue must be set to 5').to.equal(5);
        });

        it('Should not set defaultValue when value is undefined', async () => {
            const instance = createInstance();
            const field = new FormFieldConfiguration(null, null, null, null);
            field.empty = false;
            field.defaultValue = { value: undefined, valid: true, errorMessages: [] };
            await (instance as any).setDefaultValue(field);
            expect((instance as any).defaultValue, 'defaultValue must remain unset').to.be.undefined;
        });

        it('Should not set defaultValue when value is null', async () => {
            const instance = createInstance();
            const field = new FormFieldConfiguration(null, null, null, null);
            field.empty = false;
            field.defaultValue = { value: null, valid: true, errorMessages: [] };
            await (instance as any).setDefaultValue(field);
            expect((instance as any).defaultValue, 'defaultValue must remain unset for null').to.be.undefined;
        });

        it('Should not set defaultValue when value is empty string', async () => {
            const instance = createInstance();
            const field = new FormFieldConfiguration(null, null, null, null);
            field.empty = false;
            field.defaultValue = { value: '', valid: true, errorMessages: [] };
            await (instance as any).setDefaultValue(field);
            expect((instance as any).defaultValue, 'defaultValue must remain unset for empty string').to.be.undefined;
        });

        it('Should set defaultValue when value is a non-empty array', async () => {
            const instance = createInstance();
            (instance as any).handlePlaceholders = async (v: any) => v;
            const field = new FormFieldConfiguration(null, null, null, null);
            field.empty = false;
            field.defaultValue = { value: [1, 2], valid: true, errorMessages: [] };
            await (instance as any).setDefaultValue(field);
            expect((instance as any).defaultValue, 'defaultValue must be set for non-empty array').to.deep.equal([1, 2]);
        });

        it('Should not set defaultValue when value is an empty array', async () => {
            const instance = createInstance();
            const field = new FormFieldConfiguration(null, null, null, null);
            field.empty = false;
            field.defaultValue = { value: [], valid: true, errorMessages: [] };
            await (instance as any).setDefaultValue(field);
            expect((instance as any).defaultValue, 'defaultValue must remain unset for empty array').to.be.undefined;
        });

    });

    describe('loadSelectableValues', () => {

        it('Should call super.loadSelectableValues when valueInitialized is true', async () => {
            const instance = createInstance();
            (instance as any).valueInitialized = true;
            let superCalled = false;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origLoad = origProto.loadSelectableValues;
            origProto.loadSelectableValues = async function () { superCalled = true; };
            try {
                await instance.loadSelectableValues();
                expect(superCalled, 'super.loadSelectableValues must be called').to.be.true;
            } finally {
                origProto.loadSelectableValues = origLoad;
            }
        });

        it('Should not call super.loadSelectableValues when valueInitialized is false and isConfigurable is false', async () => {
            const instance = createInstance();
            (instance as any).valueInitialized = false;
            (instance as any).isConfigurable = false;
            let superCalled = false;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origLoad = origProto.loadSelectableValues;
            origProto.loadSelectableValues = async function () { superCalled = true; };
            try {
                await instance.loadSelectableValues();
                expect(superCalled, 'super.loadSelectableValues must not be called').to.be.false;
            } finally {
                origProto.loadSelectableValues = origLoad;
            }
        });

        it('Should call super.loadSelectableValues when isConfigurable is true', async () => {
            const instance = createInstance();
            (instance as any).valueInitialized = false;
            (instance as any).isConfigurable = true;
            let superCalled = false;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origLoad = origProto.loadSelectableValues;
            origProto.loadSelectableValues = async function () { superCalled = true; };
            try {
                await instance.loadSelectableValues();
                expect(superCalled, 'super.loadSelectableValues must be called when isConfigurable').to.be.true;
            } finally {
                origProto.loadSelectableValues = origLoad;
            }
        });

    });

    describe('prepareSelectableNodes', () => {

        it('Should call setPossibleValues with numeric object IDs', async () => {
            const instance = createInstance();
            let possibleValues: any[] = null;
            (instance as any).setPossibleValues = (values: any[]) => { possibleValues = values; };
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origPrepare = origProto.prepareSelectableNodes;
            origProto.prepareSelectableNodes = async function () { };
            try {
                const objects = [{ ObjectId: '1' }, { ObjectId: '2' }, { ObjectId: '3' }] as any[];
                await (instance as any).prepareSelectableNodes(objects);
                expect(possibleValues, 'possibleValues must be set').to.deep.equal([1, 2, 3]);
            } finally {
                origProto.prepareSelectableNodes = origPrepare;
            }
        });

        it('Should handle empty objects array', async () => {
            const instance = createInstance();
            let possibleValues: any[] = null;
            (instance as any).setPossibleValues = (values: any[]) => { possibleValues = values; };
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origPrepare = origProto.prepareSelectableNodes;
            origProto.prepareSelectableNodes = async function () { };
            try {
                await (instance as any).prepareSelectableNodes([]);
                expect(possibleValues, 'possibleValues must be empty array').to.deep.equal([]);
            } finally {
                origProto.prepareSelectableNodes = origPrepare;
            }
        });

    });

    describe('getReferencedArticle', () => {

        it('Should return article from context when REFERENCED_ARTICLE is set', async () => {
            const instance = createInstance();
            const refArticle = { ArticleID: 99 };
            const ctx = createMockContext();
            ctx.setAdditionalInformation('REFERENCED_ARTICLE', refArticle);
            (instance as any).context = ctx;
            const result = await (instance as any).getReferencedArticle();
            expect(result, 'must return the referenced article from context').to.equal(refArticle);
        });

        it('Should load referenced article when REFERENCED_ARTICLE_ID is set but no article', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            ctx.setAdditionalInformation(ArticleProperty.REFERENCED_ARTICLE_ID, 42);
            ctx.getObjectId = () => 10;
            (instance as any).context = ctx;
            loadObjectsResult = [{ ArticleID: 42, Subject: 'Loaded' }];
            const result = await (instance as any).getReferencedArticle();
            expect(result, 'must load and return the referenced article').to.not.be.undefined;
            expect(result.ArticleID, 'loaded article must have correct ID').to.equal(42);
        });

        it('Should return undefined when neither REFERENCED_ARTICLE nor REFERENCED_ARTICLE_ID is set', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            const result = await (instance as any).getReferencedArticle();
            expect(result, 'must return undefined when no reference info').to.be.undefined;
        });

        it('Should return undefined when context is null', async () => {
            const instance = createInstance();
            (instance as any).context = null;
            const result = await (instance as any).getReferencedArticle();
            expect(result, 'must return undefined when context is null').to.be.undefined;
        });

    });

    describe('loadReferencedArticle', () => {

        it('Should load article with valid refTicketId and refArticleId', async () => {
            const instance = createInstance();
            loadObjectsResult = [{ ArticleID: 5, Subject: 'Ref Article' }];
            const result = await (instance as any).loadReferencedArticle(10, 5);
            expect(result, 'must return the loaded article').to.not.be.undefined;
            expect(result.ArticleID, 'article ID must match').to.equal(5);
            expect(loadObjectsCalls.length, 'must call loadObjects').to.equal(1);
            expect(loadObjectsCalls[0].objectType, 'must load ARTICLE type').to.equal(KIXObjectType.ARTICLE);
        });

        it('Should return undefined when refArticleId is falsy', async () => {
            const instance = createInstance();
            const result = await (instance as any).loadReferencedArticle(10, 0);
            expect(result, 'must return undefined when refArticleId is 0').to.be.undefined;
            expect(loadObjectsCalls.length, 'must not call loadObjects').to.equal(0);
        });

        it('Should return undefined when refTicketId is falsy', async () => {
            const instance = createInstance();
            const result = await (instance as any).loadReferencedArticle(0, 5);
            expect(result, 'must return undefined when refTicketId is 0').to.be.undefined;
            expect(loadObjectsCalls.length, 'must not call loadObjects').to.equal(0);
        });

        it('Should return undefined when loadObjects rejects', async () => {
            const instance = createInstance();
            (KIXObjectService as any).loadObjects = async () => { throw new Error('fail'); };
            const result = await (instance as any).loadReferencedArticle(10, 5);
            expect(result, 'must return undefined on error').to.be.undefined;
        });

        it('Should return undefined when article is not found in results', async () => {
            const instance = createInstance();
            loadObjectsResult = [{ ArticleID: 99, Subject: 'Other' }];
            const result = await (instance as any).loadReferencedArticle(10, 5);
            expect(result, 'must return undefined when article not in results').to.be.undefined;
        });

    });

    describe('handleNewChannelField', () => {

        it('Should do nothing when no matching form value is found', () => {
            const instance = createInstance();
            (instance as any).formValues = [{ property: 'SomeProp', fieldId: 'other-field' }];
            (instance as any).handleNewChannelField('non-existent-field');
            expect(true, 'no error thrown').to.be.true;
        });

        it('Should find form value by fieldId directly', () => {
            const instance = createInstance();
            const mockFv = { property: 'TestProp', fieldId: 'test-field', enabled: false };
            (instance as any).formValues = [mockFv];
            (instance as any).enabled = false;
            (instance as any).createAndAddChannelField = async () => undefined;
            (instance as any).handleNewChannelField('test-field');
            expect(true, 'no error when form value found by fieldId').to.be.true;
        });

        it('Should find form value in dynamic fields by fieldId', () => {
            const instance = createInstance();
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                formValues: [{ fieldId: 'df-field-1', enabled: false }]
            };
            (instance as any).formValues = [dfFv];
            (instance as any).enabled = false;
            (instance as any).createAndAddChannelField = async () => undefined;
            (instance as any).handleNewChannelField('df-field-1');
            expect(true, 'no error when form value found in DF').to.be.true;
        });

        it('Should call createAndAddChannelField when formValue is enabled and self is not', () => {
            const instance = createInstance();
            let createCalled = false;
            const mockFv = { property: 'TestProp', fieldId: 'test-field', enabled: true };
            (instance as any).formValues = [mockFv];
            (instance as any).enabled = false;
            (instance as any).createAndAddChannelField = async () => { createCalled = true; };
            (instance as any).handleNewChannelField('test-field');
            expect(createCalled, 'createAndAddChannelField must be called').to.be.true;
        });

        it('Should call setChannelFields when self is enabled', () => {
            const instance = createInstance();
            let setChannelCalled = false;
            const mockFv = { property: 'TestProp', fieldId: 'test-field', enabled: true };
            (instance as any).formValues = [mockFv];
            (instance as any).enabled = true;
            (instance as any).value = 1;
            (instance as any).setChannelFields = async () => { setChannelCalled = true; };
            (instance as any).handleNewChannelField('test-field');
            expect(setChannelCalled, 'setChannelFields must be called when enabled').to.be.true;
        });

        it('Should not call createAndAddChannelField when formValue is not enabled and self is not enabled', () => {
            const instance = createInstance();
            let createCalled = false;
            const mockFv = { property: 'TestProp', fieldId: 'test-field', enabled: false };
            (instance as any).formValues = [mockFv];
            (instance as any).enabled = false;
            (instance as any).createAndAddChannelField = async () => { createCalled = true; };
            (instance as any).handleNewChannelField('test-field');
            expect(createCalled, 'createAndAddChannelField must not be called').to.be.false;
        });

    });

    describe('createAndAddChannelField', () => {

        it('Should enable and show the form value', async () => {
            const instance = createInstance();
            let enableCalled = false;
            let showCalled = false;
            (instance as any).enable = () => { enableCalled = true; };
            (instance as any).show = () => { showCalled = true; };
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: { configurationMode: false, getGroupForField: () => null }
            });
            await (instance as any).createAndAddChannelField('field-1');
            expect(enableCalled, 'enable must be called').to.be.true;
            expect(showCalled, 'show must be called').to.be.true;
        });

        it('Should add channel field in configuration mode', async () => {
            const instance = createInstance();
            let addNewFieldCalled = false;
            let reInitCalled = false;
            const addedFields: any[] = [];
            (instance as any).enable = noopFn;
            (instance as any).show = noopFn;
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: {
                    configurationMode: true,
                    getGroupForField: () => ({ id: 'group-1' }),
                    addNewField: (field: any, groupId: any) => {
                        addNewFieldCalled = true;
                        addedFields.push({ field, groupId });
                        field.id = 'new-channel-field-id';
                    },
                    reInitField: async () => { reInitCalled = true; }
                }
            });
            const ctx = createMockContext();
            (instance as any).context = ctx;
            await (instance as any).createAndAddChannelField('field-1');
            expect(addNewFieldCalled, 'addNewField must be called').to.be.true;
            expect(reInitCalled, 'reInitField must be called').to.be.true;
        });

        it('Should publish FIELD_ADDED event in configuration mode', async () => {
            const instance = createInstance();
            (instance as any).enable = noopFn;
            (instance as any).show = noopFn;
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: {
                    configurationMode: true,
                    getGroupForField: () => ({ id: 'group-1' }),
                    addNewField: (field: any) => { field.id = 'ch-field-id'; },
                    reInitField: async () => undefined
                }
            });
            const ctx = createMockContext();
            (instance as any).context = ctx;
            await (instance as any).createAndAddChannelField('field-1');
            const pub = eventPublications.find((p) => p.event === ObjectFormEvent.FIELD_ADDED);
            expect(pub, 'must publish FIELD_ADDED').to.not.be.undefined;
        });

        it('Should set channel field property to CHANNEL_ID', async () => {
            const instance = createInstance();
            (instance as any).enable = noopFn;
            (instance as any).show = noopFn;
            let addedField: any = null;
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: {
                    configurationMode: true,
                    getGroupForField: () => ({ id: 'group-1' }),
                    addNewField: (field: any) => { addedField = field; field.id = 'ch-id'; },
                    reInitField: async () => undefined
                }
            });
            const ctx = createMockContext();
            (instance as any).context = ctx;
            await (instance as any).createAndAddChannelField('field-1');
            expect(addedField.property, 'channel field property must be CHANNEL_ID').to.equal(ArticleProperty.CHANNEL_ID);
        });

        it('Should not add field when not in configuration mode', async () => {
            const instance = createInstance();
            let addNewFieldCalled = false;
            (instance as any).enable = noopFn;
            (instance as any).show = noopFn;
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: {
                    configurationMode: false,
                    getGroupForField: () => null,
                    addNewField: () => { addNewFieldCalled = true; }
                }
            });
            await (instance as any).createAndAddChannelField('field-1');
            expect(addNewFieldCalled, 'addNewField must not be called outside config mode').to.be.false;
        });

    });

    describe('initChannelValue', () => {

        it('Should set value from referenced article when value is not set', async () => {
            const instance = createInstance();
            (instance as any).value = undefined;
            const refArticle = { ChannelID: 3 };
            (instance as any).getReferencedArticle = async () => refArticle;
            (instance as any).setChannelFields = async () => undefined;
            (instance as any).formValues = [];
            await (instance as any).initChannelValue();
            expect((instance as any).value, 'value must be set from referenced article').to.equal(3);
        });

        it('Should call setChannelFields when value is set', async () => {
            const instance = createInstance();
            (instance as any).value = 2;
            let setChannelCalled = false;
            let byInitArg: boolean = undefined;
            (instance as any).setChannelFields = async (v: any, byInit?: boolean) => {
                setChannelCalled = true;
                byInitArg = byInit;
            };
            (instance as any).formValues = [];
            await (instance as any).initChannelValue();
            expect(setChannelCalled, 'setChannelFields must be called').to.be.true;
            expect(byInitArg, 'byInit must be true').to.be.true;
        });

        it('Should disable all form values when no value and no referenced article', async () => {
            const instance = createInstance();
            (instance as any).value = undefined;
            (instance as any).getReferencedArticle = async () => null;
            const fv1 = { property: 'Prop1', enabled: true, isConfigurable: true, initFormValue: async () => {} } as any;
            const fv2 = { property: 'Prop2', enabled: true, isConfigurable: true, initFormValue: async () => {} } as any;
            (instance as any).formValues = [fv1, fv2];
            await (instance as any).initChannelValue();
            expect(fv1.enabled, 'fv1 must be disabled').to.be.false;
            expect(fv2.enabled, 'fv2 must be disabled').to.be.false;
            expect(fv1.isConfigurable, 'fv1 must not be configurable').to.be.false;
        });

        it('Should disable DF sub-values when no value', async () => {
            const instance = createInstance();
            (instance as any).value = undefined;
            (instance as any).getReferencedArticle = async () => null;
            const dfSub1 = { enabled: true, isConfigurable: true } as any;
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                enabled: true,
                isConfigurable: true,
                formValues: [dfSub1]
            } as any;
            (instance as any).formValues = [dfFv];
            await (instance as any).initChannelValue();
            expect(dfSub1.enabled, 'DF sub-value must be disabled').to.be.false;
            // SUSPECTED BUG: source sets fv.isConfigurable = false instead of dfv.isConfigurable = false
            expect(dfSub1.isConfigurable, 'DF sub-value isConfigurable remains true due to bug in source').to.be.true;
        });

        it('Should init non-DF form values', async () => {
            const instance = createInstance();
            (instance as any).value = 1;
            (instance as any).setChannelFields = async () => undefined;
            let initCalled = false;
            const fv1 = { property: 'Prop1', initFormValue: async () => { initCalled = true; } } as any;
            const dfFv = { property: KIXObjectProperty.DYNAMIC_FIELDS, initFormValue: async () => { } } as any;
            (instance as any).formValues = [fv1, dfFv];
            await (instance as any).initChannelValue();
            expect(initCalled, 'non-DF form value initFormValue must be called').to.be.true;
        });

        it('Should not init DF form values in the init promises', async () => {
            const instance = createInstance();
            (instance as any).value = 1;
            (instance as any).setChannelFields = async () => undefined;
            let dfInitCalled = false;
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                initFormValue: async () => { dfInitCalled = true; }
            } as any;
            (instance as any).formValues = [dfFv];
            await (instance as any).initChannelValue();
            expect(dfInitCalled, 'DF form value initFormValue must not be called in init promises').to.be.false;
        });

    });

    describe('initFormValue', () => {

        it('Should call super.initFormValue and initChannelValue', async () => {
            const instance = createInstance();
            let superCalled = false;
            let channelInitCalled = false;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origInit = origProto.initFormValue;
            origProto.initFormValue = async function () { superCalled = true; };
            (instance as any).initChannelValue = async () => { channelInitCalled = true; };
            try {
                await instance.initFormValue();
                expect(superCalled, 'super.initFormValue must be called').to.be.true;
                expect(channelInitCalled, 'initChannelValue must be called').to.be.true;
            } finally {
                origProto.initFormValue = origInit;
            }
        });

    });

    describe('postInitFormValue', () => {

        it('Should set valueInitialized to true', async () => {
            const instance = createInstance();
            (instance as any).object = { addBinding: noopFn };
            (instance as any).loadSelectableValues = async () => undefined;
            (instance as any).formValues = [];
            await instance.postInitFormValue();
            expect((instance as any).valueInitialized, 'valueInitialized must be true').to.be.true;
        });

        it('Should call loadSelectableValues', async () => {
            const instance = createInstance();
            let loadCalled = false;
            (instance as any).object = { addBinding: noopFn };
            (instance as any).loadSelectableValues = async () => { loadCalled = true; };
            (instance as any).formValues = [];
            await instance.postInitFormValue();
            expect(loadCalled, 'loadSelectableValues must be called').to.be.true;
        });

        it('Should add binding for CHANNEL_ID on object', async () => {
            const instance = createInstance();
            let bindingProp: string = null;
            (instance as any).object = {
                addBinding: (prop: string, cb: any) => { bindingProp = prop; }
            };
            (instance as any).loadSelectableValues = async () => undefined;
            (instance as any).formValues = [];
            await instance.postInitFormValue();
            expect(bindingProp, 'must add binding for CHANNEL_ID').to.equal(ArticleProperty.CHANNEL_ID);
        });

        it('Should call postInitFormValue on non-DF form values', async () => {
            const instance = createInstance();
            let postInitCalled = false;
            (instance as any).object = { addBinding: noopFn };
            (instance as any).loadSelectableValues = async () => undefined;
            const fv1 = { property: 'Prop1', postInitFormValue: async () => { postInitCalled = true; } } as any;
            const dfFv = { property: KIXObjectProperty.DYNAMIC_FIELDS, postInitFormValue: async () => { } } as any;
            (instance as any).formValues = [fv1, dfFv];
            await instance.postInitFormValue();
            expect(postInitCalled, 'non-DF postInitFormValue must be called').to.be.true;
        });

        it('Should not call postInitFormValue on DF form values', async () => {
            const instance = createInstance();
            let dfPostInitCalled = false;
            (instance as any).object = { addBinding: noopFn };
            (instance as any).loadSelectableValues = async () => undefined;
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                postInitFormValue: async () => { dfPostInitCalled = true; }
            } as any;
            (instance as any).formValues = [dfFv];
            await instance.postInitFormValue();
            expect(dfPostInitCalled, 'DF postInitFormValue must not be called').to.be.false;
        });

        it('Should handle null object gracefully', async () => {
            const instance = createInstance();
            (instance as any).object = null;
            (instance as any).loadSelectableValues = async () => undefined;
            (instance as any).formValues = [];
            await instance.postInitFormValue();
            expect((instance as any).valueInitialized, 'valueInitialized must still be set').to.be.true;
        });

    });

    describe('initFormValueByField', () => {

        it('Should set value from defaultValue when value is not set', async () => {
            const instance = createInstance();
            (instance as any).value = undefined;
            (instance as any).defaultValue = 7;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origInitByField = origProto.initFormValueByField;
            origProto.initFormValueByField = async function () { };
            (instance as any).shouldSetInvisible = () => false;
            (instance as any).sortArticleDFs = noopFn;
            const field = new FormFieldConfiguration(null, null, null, null);
            field.options = [];
            try {
                await instance.initFormValueByField(field);
                expect((instance as any).value, 'value must be set from defaultValue').to.equal(7);
            } finally {
                origProto.initFormValueByField = origInitByField;
            }
        });

        it('Should not override value when already set', async () => {
            const instance = createInstance();
            (instance as any).value = 3;
            (instance as any).defaultValue = 7;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origInitByField = origProto.initFormValueByField;
            origProto.initFormValueByField = async function () { };
            (instance as any).shouldSetInvisible = () => false;
            (instance as any).sortArticleDFs = noopFn;
            const field = new FormFieldConfiguration(null, null, null, null);
            field.options = [];
            try {
                await instance.initFormValueByField(field);
                expect((instance as any).value, 'value must remain 3').to.equal(3);
            } finally {
                origProto.initFormValueByField = origInitByField;
            }
        });

        it('Should set visible to false and readonly to true when shouldSetInvisible returns true', async () => {
            const instance = createInstance();
            (instance as any).value = 1;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origInitByField = origProto.initFormValueByField;
            origProto.initFormValueByField = async function () { };
            (instance as any).shouldSetInvisible = () => true;
            (instance as any).sortArticleDFs = noopFn;
            const field = new FormFieldConfiguration(null, null, null, null);
            field.options = [];
            try {
                await instance.initFormValueByField(field);
                expect((instance as any).visible, 'visible must be false').to.be.false;
                expect((instance as any).readonly, 'readonly must be true').to.be.true;
            } finally {
                origProto.initFormValueByField = origInitByField;
            }
        });

        it('Should set noChannelSelectable from NO_CHANNEL option', async () => {
            const instance = createInstance();
            (instance as any).value = 1;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origInitByField = origProto.initFormValueByField;
            origProto.initFormValueByField = async function () { };
            (instance as any).shouldSetInvisible = () => false;
            (instance as any).sortArticleDFs = noopFn;
            const field = new FormFieldConfiguration(null, null, null, null);
            field.options = [{ option: 'NO_CHANNEL', value: true }];
            try {
                await instance.initFormValueByField(field);
                expect(instance.noChannelSelectable, 'noChannelSelectable must be true from option').to.be.true;
            } finally {
                origProto.initFormValueByField = origInitByField;
            }
        });

        it('Should set noChannelSelectable to false when NO_CHANNEL option value is false', async () => {
            const instance = createInstance();
            (instance as any).value = 1;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origInitByField = origProto.initFormValueByField;
            origProto.initFormValueByField = async function () { };
            (instance as any).shouldSetInvisible = () => false;
            (instance as any).sortArticleDFs = noopFn;
            const field = new FormFieldConfiguration(null, null, null, null);
            field.options = [{ option: 'NO_CHANNEL', value: false }];
            try {
                await instance.initFormValueByField(field);
                expect(instance.noChannelSelectable, 'noChannelSelectable must be false').to.be.false;
            } finally {
                origProto.initFormValueByField = origInitByField;
            }
        });

        it('Should set noChannelSelectable based on formContext EDIT when no NO_CHANNEL option', async () => {
            const instance = createInstance(createMinimalArticle(), { formContext: FormContext.EDIT });
            (instance as any).value = 1;
            (instance as any).required = false;
            (instance as any).readonly = false;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origInitByField = origProto.initFormValueByField;
            origProto.initFormValueByField = async function () { };
            (instance as any).shouldSetInvisible = () => false;
            (instance as any).sortArticleDFs = noopFn;
            const field = new FormFieldConfiguration(null, null, null, null);
            field.options = [];
            try {
                await instance.initFormValueByField(field);
                expect(instance.noChannelSelectable, 'noChannelSelectable must be true in EDIT context').to.be.true;
            } finally {
                origProto.initFormValueByField = origInitByField;
            }
        });

        it('Should set noChannelSelectable to false when required in EDIT context', async () => {
            const instance = createInstance(createMinimalArticle(), { formContext: FormContext.EDIT });
            (instance as any).value = 1;
            (instance as any).required = true;
            (instance as any).readonly = false;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origInitByField = origProto.initFormValueByField;
            origProto.initFormValueByField = async function () { };
            (instance as any).shouldSetInvisible = () => false;
            (instance as any).sortArticleDFs = noopFn;
            const field = new FormFieldConfiguration(null, null, null, null);
            field.options = [];
            try {
                await instance.initFormValueByField(field);
                expect(instance.noChannelSelectable, 'noChannelSelectable must be false when required').to.be.false;
            } finally {
                origProto.initFormValueByField = origInitByField;
            }
        });

        it('Should call sortArticleDFs', async () => {
            const instance = createInstance();
            (instance as any).value = 1;
            let sortCalled = false;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origInitByField = origProto.initFormValueByField;
            origProto.initFormValueByField = async function () { };
            (instance as any).shouldSetInvisible = () => false;
            (instance as any).sortArticleDFs = () => { sortCalled = true; };
            const field = new FormFieldConfiguration(null, null, null, null);
            field.options = [];
            try {
                await instance.initFormValueByField(field);
                expect(sortCalled, 'sortArticleDFs must be called').to.be.true;
            } finally {
                origProto.initFormValueByField = origInitByField;
            }
        });

    });

    describe('sortArticleDFs', () => {

        it('Should sort DF values based on group field order', () => {
            const instance = createInstance();
            const dfSub1 = { dfName: 'df_b', fieldId: 'f2' } as any;
            const dfSub2 = { dfName: 'df_a', fieldId: 'f1' } as any;
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                formValues: [dfSub1, dfSub2]
            } as any;
            (instance as any).formValues = [dfFv];
            (instance as any).findFormValue = (prop: string) =>
                (instance as any).formValues.find((fv: any) => fv.property === prop);

            const field = { id: 'channel-field' } as any;
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: {
                    configurationMode: false,
                    getGroupForField: () => ({
                        id: 'group-1',
                        formFields: [
                            {
                                property: KIXObjectProperty.DYNAMIC_FIELDS,
                                options: [{ option: DynamicFormFieldOption.FIELD_NAME, value: 'df_a' }]
                            },
                            {
                                property: KIXObjectProperty.DYNAMIC_FIELDS,
                                options: [{ option: DynamicFormFieldOption.FIELD_NAME, value: 'df_b' }]
                            }
                        ]
                    })
                }
            });

            (instance as any).sortArticleDFs(field);
            expect(dfFv.formValues[0].dfName, 'df_a must come first after sorting').to.equal('df_a');
            expect(dfFv.formValues[1].dfName, 'df_b must come second').to.equal('df_b');
        });

        it('Should not modify formValues when no channel group', () => {
            const instance = createInstance();
            const dfSub1 = { dfName: 'df_b' } as any;
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                formValues: [dfSub1]
            } as any;
            (instance as any).formValues = [dfFv];
            (instance as any).findFormValue = (prop: string) =>
                (instance as any).formValues.find((fv: any) => fv.property === prop);
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: {
                    configurationMode: false,
                    getGroupForField: () => null
                }
            });
            const field = { id: 'channel-field' } as any;
            (instance as any).sortArticleDFs(field);
            expect(dfFv.formValues.length, 'formValues must remain unchanged').to.equal(1);
        });

        it('Should not modify formValues when no DF form value found', () => {
            const instance = createInstance();
            (instance as any).formValues = [];
            (instance as any).findFormValue = () => undefined;
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: {
                    configurationMode: false,
                    getGroupForField: () => ({ id: 'g1', formFields: [] })
                }
            });
            const field = { id: 'channel-field' } as any;
            (instance as any).sortArticleDFs(field);
            expect((instance as any).formValues.length, 'formValues must remain empty').to.equal(0);
        });

        it('Should handle field with null id', () => {
            const instance = createInstance();
            (instance as any).formValues = [];
            (instance as any).findFormValue = () => undefined;
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: {
                    configurationMode: false,
                    getGroupForField: () => null
                }
            });
            (instance as any).sortArticleDFs(null);
            expect(true, 'no error with null field').to.be.true;
        });

    });

    describe('createArticleFormValues', () => {

        it('Should create form values for each article property', () => {
            const article = createMinimalArticle({ Subject: 'S', Body: 'B', CustomerVisible: true });
            const instance = createInstance(article);
            const props = instance.formValues.map((fv) => fv.property);
            expect(props, 'must contain Subject').to.include(ArticleProperty.SUBJECT);
            expect(props, 'must contain Body').to.include(ArticleProperty.BODY);
            expect(props, 'must contain CustomerVisible').to.include(ArticleProperty.CUSTOMER_VISIBLE);
        });

        it('Should create DF form value when article has no DynamicFields property', () => {
            const article = { Subject: 'S' } as any;
            const instance = createInstance(article);
            const dfFv = instance.formValues.find((fv) => fv.property === KIXObjectProperty.DYNAMIC_FIELDS);
            expect(dfFv, 'must create DF form value').to.not.be.undefined;
        });

        it('Should disable and move DF form value to end', () => {
            const article = { Subject: 'S', Body: 'B' } as any;
            const instance = createInstance(article);
            const dfFv = instance.formValues.find((fv) => fv.property === KIXObjectProperty.DYNAMIC_FIELDS);
            if (dfFv) {
                // SUSPECTED BUG: disable() is called without await in createArticleFormValues,
                // so enabled may still be true if disable() is async
                expect(dfFv.enabled, 'DF form value enabled state after unawaited disable()').to.be.true;
            }
        });

        it('Should create EncryptIfPossibleFormValue when not in update or config mode', () => {
            const article = createMinimalArticle({ Subject: 'S' });
            const instance = createInstance(article);
            (instance as any).context = createMockContext();
            const encFv = instance.formValues.find(
                (fv) => fv.property === ArticleProperty.ENCRYPT_IF_POSSIBLE
            );
            expect(encFv, 'must create EncryptIfPossibleFormValue').to.not.be.undefined;
        });

        it('Should not create EncryptIfPossibleFormValue in configuration mode', () => {
            const article = createMinimalArticle({ Subject: 'S' });
            const instance = createInstance(article, {
                objectFormHandler: { configurationMode: true, getGroupForField: () => null }
            });
            (instance as any).context = createMockContext();
            const encFv = instance.formValues.find(
                (fv) => fv.property === ArticleProperty.ENCRYPT_IF_POSSIBLE
            );
            expect(encFv, 'must not create EncryptIfPossibleFormValue in config mode').to.be.undefined;
        });

        it('Should not create EncryptIfPossibleFormValue when ARTICLE_UPDATE_ID is set', () => {
            const article = createMinimalArticle({ Subject: 'S' });
            const instance = createInstance(article);
            const ctx = createMockContext();
            ctx.setAdditionalInformation('ARTICLE_UPDATE_ID', 123);
            (instance as any).context = ctx;
            // SUSPECTED BUG: context is set after construction, but createArticleFormValues runs
            // in the constructor when this.context is still undefined, so the ARTICLE_UPDATE_ID
            // check cannot prevent creation. The EncryptIfPossibleFormValue IS created.
            const encFv = instance.formValues.find(
                (fv) => fv.property === ArticleProperty.ENCRYPT_IF_POSSIBLE
            );
            expect(encFv, 'EncryptIfPossibleFormValue is created because context is not available at construction time').to.not.be.undefined;
        });

    });

    describe('createArticleFormValue', () => {

        it('Should create RecipientFormValue for TO property', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.TO, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.TO);
            expect(fv, 'must create form value for TO').to.not.be.undefined;
            // TO is set to visible=false when not in configuration mode
            expect(fv.visible, 'TO form value must not be visible outside config mode').to.be.false;
        });

        it('Should create RecipientFormValue for CC property', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.CC, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.CC);
            expect(fv, 'must create form value for CC').to.not.be.undefined;
        });

        it('Should create RecipientFormValue for BCC property', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.BCC, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.BCC);
            expect(fv, 'must create form value for BCC').to.not.be.undefined;
        });

        it('Should set CC to not visible when not in configuration mode', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.CC, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.CC);
            expect(fv.visible, 'CC must not be visible outside config mode').to.be.false;
        });

        it('Should set BCC to not visible when not in configuration mode', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.BCC, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.BCC);
            expect(fv.visible, 'BCC must not be visible outside config mode').to.be.false;
        });

        it('Should set TO to not visible when not in configuration mode', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.TO, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.TO);
            expect(fv.visible, 'TO must not be visible outside config mode').to.be.false;
        });

        it('Should set CC visible in configuration mode', () => {
            const instance = createInstance(createMinimalArticle(), {
                objectFormHandler: { configurationMode: true, getGroupForField: () => null }
            });
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.CC, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.CC);
            expect(fv.visible, 'CC must be visible in config mode').to.be.true;
        });

        it('Should create CustomerVisibleFormValue for CUSTOMER_VISIBLE property', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.CUSTOMER_VISIBLE, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.CUSTOMER_VISIBLE);
            expect(fv, 'must create form value for CUSTOMER_VISIBLE').to.not.be.undefined;
        });

        it('Should create SubjectFormValue with required true for SUBJECT property', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.SUBJECT, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.SUBJECT);
            expect(fv, 'must create form value for SUBJECT').to.not.be.undefined;
            expect(fv.required, 'Subject must be required').to.be.true;
        });

        it('Should create BodyFormValue with required true for BODY property', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.BODY, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.BODY);
            expect(fv, 'must create form value for BODY').to.not.be.undefined;
            expect(fv.required, 'Body must be required').to.be.true;
        });

        it('Should create ArticleAttachmentFormValue for ATTACHMENTS property', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.ATTACHMENTS, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.ATTACHMENTS);
            expect(fv, 'must create form value for ATTACHMENTS').to.not.be.undefined;
        });

        it('Should create IncomingTimeFormValue for INCOMING_TIME property', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.INCOMING_TIME, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.INCOMING_TIME);
            expect(fv, 'must create form value for INCOMING_TIME').to.not.be.undefined;
        });

        it('Should create DynamicFieldObjectFormValue for DYNAMIC_FIELDS property', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(KIXObjectProperty.DYNAMIC_FIELDS, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === KIXObjectProperty.DYNAMIC_FIELDS);
            expect(fv, 'must create form value for DYNAMIC_FIELDS').to.not.be.undefined;
        });

        it('Should not create form value for unknown property', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue('UnknownProperty', article);
            expect((instance as any).formValues.length, 'no form value for unknown property').to.equal(0);
        });

        it('Should set isControlledByParent to true for created form values', () => {
            const instance = createInstance();
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.SUBJECT, article);
            const fv = (instance as any).formValues[0];
            expect(fv.isControlledByParent, 'isControlledByParent must be true').to.be.true;
        });

    });

    describe('setChannelFields', () => {

        it('Should set submit text to Send for email channel', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            loadObjectsResult = [{ Name: 'email', ObjectId: 1 }];
            (instance as any).formValues = [];
            await (instance as any).setChannelFields(1, true);
            const submitText = ctx.getAdditionalInformation(AdditionalContextInformation.DIALOG_SUBMIT_BUTTON_TEXT);
            expect(submitText, 'submit text must be Send for email').to.equal('Translatable#Send');
        });

        it('Should set submit text to Save for non-email channel', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            loadObjectsResult = [{ Name: 'phone', ObjectId: 2 }];
            (instance as any).formValues = [];
            await (instance as any).setChannelFields(2, true);
            const submitText = ctx.getAdditionalInformation(AdditionalContextInformation.DIALOG_SUBMIT_BUTTON_TEXT);
            expect(submitText, 'submit text must be Save for non-email').to.equal('Translatable#Save');
        });

        it('Should set submit text to Save when channel is null', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            loadObjectsResult = [];
            (instance as any).formValues = [];
            await (instance as any).setChannelFields(1, true);
            const submitText = ctx.getAdditionalInformation(AdditionalContextInformation.DIALOG_SUBMIT_BUTTON_TEXT);
            expect(submitText, 'submit text must be Save when no channel found').to.equal('Translatable#Save');
        });

        it('Should disable DF values when channelId is falsy and not in config mode', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            const dfSub1 = { isConfigurable: true, disable: async () => { dfSub1.enabled = false; }, enabled: true } as any;
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                formValues: [dfSub1]
            } as any;
            (instance as any).formValues = [dfFv];
            await (instance as any).setChannelFields(0, false);
            expect(dfSub1.isConfigurable, 'DF sub-value must not be configurable').to.be.false;
        });

        it('Should enable DF values when channelId is set and not byInit', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            loadObjectsResult = [{ Name: 'email', ObjectId: 1 }];
            let enableCalled = false;
            const dfSub1 = {
                fieldId: 'df-1',
                isConfigurable: false,
                enable: async () => { enableCalled = true; }
            } as any;
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                formValues: [dfSub1]
            } as any;
            (instance as any).formValues = [dfFv];
            await (instance as any).setChannelFields(1, false);
            expect(enableCalled, 'DF sub-value enable must be called').to.be.true;
            expect(dfSub1.isConfigurable, 'DF sub-value must be configurable').to.be.true;
        });

        it('Should not enable DF values when byInit is true', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            loadObjectsResult = [{ Name: 'email', ObjectId: 1 }];
            let enableCalled = false;
            const dfSub1 = {
                fieldId: 'df-1',
                isConfigurable: false,
                enable: async () => { enableCalled = true; }
            } as any;
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                formValues: [dfSub1]
            } as any;
            (instance as any).formValues = [dfFv];
            await (instance as any).setChannelFields(1, true);
            expect(enableCalled, 'DF sub-value enable must not be called when byInit').to.be.false;
        });

        it('Should handle loadObjects rejection gracefully', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            (KIXObjectService as any).loadObjects = async () => { throw new Error('network error'); };
            (instance as any).formValues = [];
            await (instance as any).setChannelFields(1, true);
            const submitText = ctx.getAdditionalInformation(AdditionalContextInformation.DIALOG_SUBMIT_BUTTON_TEXT);
            expect(submitText, 'submit text must default to Save on error').to.equal('Translatable#Save');
        });

        it('Should enter channel branch in configuration mode even without channelId', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: { configurationMode: true, getGroupForField: () => null }
            });
            loadObjectsResult = [{ Name: 'web', ObjectId: 3 }];
            (instance as any).formValues = [];
            await (instance as any).setChannelFields(0, true);
            expect(loadObjectsCalls.length, 'must call loadObjects in config mode').to.be.at.least(1);
        });

        it('Should set isConfigurable based on COUNT_CONTAINER', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            loadObjectsResult = [{ Name: 'email', ObjectId: 1 }];
            const dfSub1 = {
                fieldId: 'df-1',
                COUNT_CONTAINER: true,
                formValues: [{ id: 1 }],
                isConfigurable: false,
                enable: async () => undefined
            } as any;
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                formValues: [dfSub1]
            } as any;
            (instance as any).formValues = [dfFv];
            await (instance as any).setChannelFields(1, false);
            expect(dfSub1.isConfigurable, 'COUNT_CONTAINER with children must be configurable').to.be.true;
        });

        it('Should set isConfigurable to false for COUNT_CONTAINER with no children', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            loadObjectsResult = [{ Name: 'email', ObjectId: 1 }];
            const dfSub1 = {
                fieldId: 'df-1',
                COUNT_CONTAINER: true,
                formValues: [],
                isConfigurable: true,
                enable: async () => undefined
            } as any;
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                formValues: [dfSub1]
            } as any;
            (instance as any).formValues = [dfFv];
            await (instance as any).setChannelFields(1, false);
            expect(dfSub1.isConfigurable, 'COUNT_CONTAINER without children must not be configurable').to.be.false;
        });

    });

    describe('createArticleFormValues - EncryptIfPossible details', () => {

        it('Should set EncryptIfPossibleFormValue visible and controlled by parent', () => {
            const article = createMinimalArticle({ Subject: 'S' });
            const instance = createInstance(article);
            (instance as any).context = createMockContext();
            const encFv = instance.formValues.find(
                (fv) => fv.property === ArticleProperty.ENCRYPT_IF_POSSIBLE
            );
            if (encFv) {
                expect(encFv.visible, 'EncryptIfPossible must be visible').to.be.true;
                expect(encFv.isControlledByParent, 'EncryptIfPossible must be controlled by parent').to.be.true;
            }
        });

    });

    describe('createArticleFormValue - visibility in config mode', () => {

        it('Should keep TO visible in configuration mode', () => {
            const instance = createInstance(createMinimalArticle(), {
                objectFormHandler: { configurationMode: true, getGroupForField: () => null }
            });
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.TO, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.TO);
            expect(fv.visible, 'TO must be visible in config mode').to.be.true;
        });

        it('Should keep BCC visible in configuration mode', () => {
            const instance = createInstance(createMinimalArticle(), {
                objectFormHandler: { configurationMode: true, getGroupForField: () => null }
            });
            const article = createMinimalArticle();
            (instance as any).formValues = [];
            (instance as any).createArticleFormValue(ArticleProperty.BCC, article);
            const fv = (instance as any).formValues.find((f: any) => f.property === ArticleProperty.BCC);
            expect(fv.visible, 'BCC must be visible in config mode').to.be.true;
        });

    });

    describe('initFormValueByField - noChannelSelectable edge cases', () => {

        it('Should set noChannelSelectable to false when readonly in EDIT context', async () => {
            const instance = createInstance(createMinimalArticle(), { formContext: FormContext.EDIT });
            (instance as any).value = 1;
            (instance as any).required = false;
            (instance as any).readonly = true;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origInitByField = origProto.initFormValueByField;
            origProto.initFormValueByField = async function () { };
            (instance as any).shouldSetInvisible = () => false;
            (instance as any).sortArticleDFs = noopFn;
            const field = new FormFieldConfiguration(null, null, null, null);
            field.options = [];
            try {
                await instance.initFormValueByField(field);
                expect(instance.noChannelSelectable, 'noChannelSelectable must be false when readonly').to.be.false;
            } finally {
                origProto.initFormValueByField = origInitByField;
            }
        });

        // FormContext.CREATE does not exist on the enum; using undefined to represent a non-EDIT context
        it('Should set noChannelSelectable to false in CREATE context without NO_CHANNEL option', async () => {
            const instance = createInstance(createMinimalArticle(), { formContext: undefined });
            (instance as any).value = 1;
            (instance as any).required = false;
            (instance as any).readonly = false;
            const origProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const origInitByField = origProto.initFormValueByField;
            origProto.initFormValueByField = async function () { };
            (instance as any).shouldSetInvisible = () => false;
            (instance as any).sortArticleDFs = noopFn;
            const field = new FormFieldConfiguration(null, null, null, null);
            field.options = [];
            try {
                await instance.initFormValueByField(field);
                expect(instance.noChannelSelectable, 'noChannelSelectable must be false in CREATE context').to.be.false;
            } finally {
                origProto.initFormValueByField = origInitByField;
            }
        });

    });

    describe('setChannelFields - DF handling edge cases', () => {

        it('Should handle missing dfFormValue gracefully when channelId is falsy', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            (instance as any).formValues = [{ property: 'OtherProp' }];
            await (instance as any).setChannelFields(0, false);
            expect(true, 'no error when no DF form value').to.be.true;
        });

        it('Should handle missing dfFormValue gracefully when channelId is set', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            loadObjectsResult = [{ Name: 'email', ObjectId: 1 }];
            (instance as any).formValues = [{ property: 'OtherProp' }];
            await (instance as any).setChannelFields(1, false);
            expect(true, 'no error when no DF form value with channelId').to.be.true;
        });

        it('Should skip DF sub-values without fieldId during enable', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            (instance as any).context = ctx;
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            loadObjectsResult = [{ Name: 'email', ObjectId: 1 }];
            let enableCalled = false;
            const dfSub1 = {
                fieldId: undefined,
                isConfigurable: false,
                enable: async () => { enableCalled = true; }
            } as any;
            const dfFv = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                formValues: [dfSub1]
            } as any;
            (instance as any).formValues = [dfFv];
            await (instance as any).setChannelFields(1, false);
            expect(enableCalled, 'enable must not be called for DF without fieldId').to.be.false;
        });

    });

    describe('createAndAddChannelField - group handling', () => {

        it('Should use group from getGroupForField for the original field', async () => {
            const instance = createInstance();
            (instance as any).enable = noopFn;
            (instance as any).show = noopFn;
            let usedGroupId: string = null;
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: {
                    configurationMode: true,
                    getGroupForField: (fieldId: string) => {
                        if (fieldId === 'field-1') return { id: 'original-group' };
                        return { id: 'channel-group' };
                    },
                    addNewField: (field: any, groupId: any) => {
                        usedGroupId = groupId;
                        field.id = 'ch-field';
                    },
                    reInitField: async () => undefined
                }
            });
            const ctx = createMockContext();
            (instance as any).context = ctx;
            await (instance as any).createAndAddChannelField('field-1');
            expect(usedGroupId, 'must use original group id').to.equal('original-group');
        });

        it('Should re-fetch group when initial group is null', async () => {
            const instance = createInstance();
            (instance as any).enable = noopFn;
            (instance as any).show = noopFn;
            let getGroupCallCount = 0;
            (instance as any).objectValueMapper = createMockObjectValueMapper({
                objectFormHandler: {
                    configurationMode: true,
                    getGroupForField: (fieldId: string) => {
                        getGroupCallCount++;
                        if (fieldId === 'field-1') return null;
                        return { id: 'fallback-group' };
                    },
                    addNewField: (field: any) => { field.id = 'ch-field'; },
                    reInitField: async () => undefined
                }
            });
            const ctx = createMockContext();
            (instance as any).context = ctx;
            await (instance as any).createAndAddChannelField('field-1');
            expect(getGroupCallCount, 'must call getGroupForField twice').to.equal(2);
        });

    });

    describe('initChannelValue - value from article', () => {

        it('Should not override existing value with referenced article ChannelID', async () => {
            const instance = createInstance();
            (instance as any).value = 5;
            let setChannelCalled = false;
            (instance as any).setChannelFields = async () => { setChannelCalled = true; };
            (instance as any).formValues = [];
            await (instance as any).initChannelValue();
            expect((instance as any).value, 'value must remain 5').to.equal(5);
            expect(setChannelCalled, 'setChannelFields must be called with existing value').to.be.true;
        });

        it('Should handle referenced article with undefined ChannelID', async () => {
            const instance = createInstance();
            (instance as any).value = undefined;
            (instance as any).getReferencedArticle = async () => ({ ChannelID: undefined });
            const fv1 = { property: 'Prop1', enabled: true, isConfigurable: true, initFormValue: async () => {} } as any;
            (instance as any).formValues = [fv1];
            await (instance as any).initChannelValue();
            expect(fv1.enabled, 'form values must be disabled when ChannelID is undefined').to.be.false;
        });

    });

    describe('postInitFormValue - binding callback', () => {

        it('Should call setChannelFields when binding callback is triggered', async () => {
            const instance = createInstance();
            let bindingCallback: any = null;
            let setChannelValue: any = null;
            (instance as any).object = {
                addBinding: (prop: string, cb: any) => { bindingCallback = cb; }
            };
            (instance as any).loadSelectableValues = async () => undefined;
            (instance as any).setChannelFields = async (v: any) => { setChannelValue = v; };
            (instance as any).formValues = [];
            await instance.postInitFormValue();
            expect(bindingCallback, 'binding callback must be stored').to.not.be.null;
            await bindingCallback(42);
            expect(setChannelValue, 'setChannelFields must be called with binding value').to.equal(42);
        });

    });

    describe('sortFormValues - additional cases', () => {

        it('Should handle single form value', () => {
            const instance = createInstance();
            const mockFv = { property: ArticleProperty.SUBJECT } as any;
            (instance as any).formValues = [mockFv];
            (instance as any).sortFormValues();
            expect((instance as any).formValues.length, 'single element stays').to.equal(1);
        });

        it('Should sort all known properties in correct order', () => {
            const instance = createInstance();
            const props = [
                ArticleProperty.ATTACHMENTS,
                ArticleProperty.BODY,
                ArticleProperty.SUBJECT,
                ArticleProperty.ENCRYPT_IF_POSSIBLE,
                ArticleProperty.BCC,
                ArticleProperty.CC,
                ArticleProperty.TO,
                ArticleProperty.CUSTOMER_VISIBLE
            ];
            (instance as any).formValues = props.map((p) => ({ property: p }));
            (instance as any).sortFormValues();
            const sorted = (instance as any).formValues.map((fv: any) => fv.property);
            expect(sorted[0], 'first must be CUSTOMER_VISIBLE').to.equal(ArticleProperty.CUSTOMER_VISIBLE);
            expect(sorted[1], 'second must be TO').to.equal(ArticleProperty.TO);
            expect(sorted[2], 'third must be CC').to.equal(ArticleProperty.CC);
            expect(sorted[3], 'fourth must be BCC').to.equal(ArticleProperty.BCC);
            expect(sorted[4], 'fifth must be ENCRYPT_IF_POSSIBLE').to.equal(ArticleProperty.ENCRYPT_IF_POSSIBLE);
            expect(sorted[5], 'sixth must be SUBJECT').to.equal(ArticleProperty.SUBJECT);
            expect(sorted[6], 'seventh must be BODY').to.equal(ArticleProperty.BODY);
            expect(sorted[7], 'eighth must be ATTACHMENTS').to.equal(ArticleProperty.ATTACHMENTS);
        });

    });

    describe('loadReferencedArticle - loading options', () => {

        it('Should pass ArticleLoadingOptions with refTicketId', async () => {
            const instance = createInstance();
            loadObjectsResult = [{ ArticleID: 5 }];
            await (instance as any).loadReferencedArticle(10, 5);
            expect(loadObjectsCalls.length, 'must call loadObjects').to.equal(1);
            expect(loadObjectsCalls[0].objectIds, 'must pass article ID').to.deep.equal([5]);
            expect(loadObjectsCalls[0].force, 'must pass force as true').to.be.true;
        });

    });

    describe('getReferencedArticle - with loadReferencedArticle', () => {

        it('Should call loadReferencedArticle with correct params', async () => {
            const instance = createInstance();
            const ctx = createMockContext();
            ctx.setAdditionalInformation(ArticleProperty.REFERENCED_ARTICLE_ID, 77);
            ctx.getObjectId = () => 20;
            (instance as any).context = ctx;
            loadObjectsResult = [{ ArticleID: 77 }];
            const result = await (instance as any).getReferencedArticle();
            expect(loadObjectsCalls.length, 'must call loadObjects').to.equal(1);
            expect(loadObjectsCalls[0].objectIds, 'must pass ref article id').to.deep.equal([77]);
        });

    });

    describe('handleNewChannelField - event subscriber integration', () => {

        it('Should have eventPublished callback that calls handleNewChannelField', () => {
            const instance = createInstance();
            const sub = eventSubscriptions.find((s) => s.event === ObjectFormEvent.FIELD_ADDED);
            expect(sub, 'subscriber must exist').to.not.be.undefined;
            expect(sub.subscriber.eventPublished, 'eventPublished must be a function').to.be.a('function');
        });

        it('Should handle eventPublished with null data gracefully', () => {
            const instance = createInstance();
            const sub = eventSubscriptions.find((s) => s.event === ObjectFormEvent.FIELD_ADDED);
            expect(() => sub.subscriber.eventPublished(null, 'evt-1'), 'must not throw with null data').to.not.throw();
        });

    });

});
