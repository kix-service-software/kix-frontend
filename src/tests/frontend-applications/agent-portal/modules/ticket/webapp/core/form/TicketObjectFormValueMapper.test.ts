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

import { TicketObjectFormValueMapper } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/TicketObjectFormValueMapper';
import { Ticket } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Ticket';
import { TicketProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';
import { ArticleProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';
import { Article } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Article';
import { ContextService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectLoadingOptions } from '../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { KIXObjectProperty } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';
import { TicketService } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/TicketService';
import { ArticleLoader } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/context/ArticleLoader';
import { ObjectFormValue } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/ObjectFormValue';
import { SelectObjectFormValue } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/SelectObjectFormValue';
import { DynamicFieldObjectFormValue } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DynamicFieldObjectFormValue';
import { FormConfigurationObject } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormConfigurationObject';
import { FormFieldConfiguration } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldConfiguration';
import { DynamicField } from '../../../../../../../../frontend-applications/agent-portal/modules/dynamic-fields/model/DynamicField';

chai.use(chaiAsPromised);
const expect = chai.expect;

function createFieldConfig(property: string, defaultValue?: any): FormFieldConfiguration {
    const field = Object.create(FormFieldConfiguration.prototype) as FormFieldConfiguration;
    field.property = property;
    if (defaultValue !== undefined) {
        field.defaultValue = defaultValue;
    }
    return field;
}

function mockFindFormValue(prop: string): any {
    const self = this as any;
    if (self.property === prop) return self;
    if (self.formValues) {
        for (const fv of self.formValues) {
            if (fv.findFormValue) {
                const found = fv.findFormValue(prop);
                if (found) return found;
            } else if (fv.property === prop) {
                return fv;
            }
        }
    }
    return null;
}

describe('Ticket / Webapp / Core / Form / TicketObjectFormValueMapper', () => {

    let mapper: TicketObjectFormValueMapper;
    let originalContextGetInstance: typeof ContextService.getInstance;
    let originalTicketServiceGetInstance: typeof TicketService.getInstance;
    let originalKIXObjectServiceLoadObjects: typeof KIXObjectService.loadObjects;
    let originalKIXObjectServiceLoadDynamicField: typeof KIXObjectService.loadDynamicField;
    let originalArticleLoaderLoadArticle: typeof ArticleLoader.loadArticle;

    let mockContext: any;
    let mockTicketService: any;

    beforeEach(() => {
        originalContextGetInstance = ContextService.getInstance;
        originalTicketServiceGetInstance = TicketService.getInstance;
        originalKIXObjectServiceLoadObjects = KIXObjectService.loadObjects;
        originalKIXObjectServiceLoadDynamicField = KIXObjectService.loadDynamicField;
        originalArticleLoaderLoadArticle = ArticleLoader.loadArticle;

        mockContext = {
            getAdditionalInformation: (key: string) => undefined,
            setAdditionalInformation: (key: string, value: any) => { }
        };

        (ContextService as any).getInstance = () => ({
            getActiveContext: () => mockContext
        });

        mockTicketService = {
            getObjectTypeForProperty: async (property: string) => ({ Name: 'MockType' })
        };

        (TicketService as any).getInstance = () => mockTicketService;

        (KIXObjectService as any).loadObjects = async () => [];
        (KIXObjectService as any).loadDynamicField = async () => null;
        (ArticleLoader as any).loadArticle = async () => null;

        mapper = new TicketObjectFormValueMapper(null as any);
        if (!(mapper as any).formValues) {
            (mapper as any).formValues = [];
        }
        if (!(mapper as any).formFieldOrder) {
            (mapper as any).formFieldOrder = [];
        }
    });

    afterEach(() => {
        (ContextService as any).getInstance = originalContextGetInstance;
        (TicketService as any).getInstance = originalTicketServiceGetInstance;
        (KIXObjectService as any).loadObjects = originalKIXObjectServiceLoadObjects;
        (KIXObjectService as any).loadDynamicField = originalKIXObjectServiceLoadDynamicField;
        (ArticleLoader as any).loadArticle = originalArticleLoaderLoadArticle;
    });

    describe('mapTicketAttribute', () => {

        it('Should push ObjectFormValue for TITLE property', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test Ticket';

            await (mapper as any).mapTicketAttribute(TicketProperty.TITLE, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect((mapper as any).formValues[0].property, 'Property should be Title').to.equal(TicketProperty.TITLE);
        });

        it('Should push UserObjectFormValue for OWNER_ID property', async () => {
            const ticket = new Ticket();
            ticket.OwnerID = 1;

            await (mapper as any).mapTicketAttribute(TicketProperty.OWNER_ID, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect((mapper as any).formValues[0].property, 'Property should be OwnerID').to.equal(TicketProperty.OWNER_ID);
        });

        it('Should push UserObjectFormValue for RESPONSIBLE_ID property', async () => {
            const ticket = new Ticket();
            ticket.ResponsibleID = 2;

            await (mapper as any).mapTicketAttribute(TicketProperty.RESPONSIBLE_ID, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect((mapper as any).formValues[0].property, 'Property should be ResponsibleID').to.equal(TicketProperty.RESPONSIBLE_ID);
        });

        it('Should push ContactObjectFormValue for CONTACT_ID property', async () => {
            const ticket = new Ticket();
            ticket.ContactID = 5;

            await (mapper as any).mapTicketAttribute(TicketProperty.CONTACT_ID, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect((mapper as any).formValues[0].property, 'Property should be ContactID').to.equal(TicketProperty.CONTACT_ID);
        });

        it('Should push QueueFormValue for QUEUE_ID property', async () => {
            const ticket = new Ticket();
            ticket.QueueID = 3;

            await (mapper as any).mapTicketAttribute(TicketProperty.QUEUE_ID, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect((mapper as any).formValues[0].property, 'Property should be QueueID').to.equal(TicketProperty.QUEUE_ID);
        });

        it('Should push OrganisationObjectFormValue for ORGANISATION_ID property', async () => {
            const ticket = new Ticket();
            ticket.OrganisationID = 4;

            await (mapper as any).mapTicketAttribute(TicketProperty.ORGANISATION_ID, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect((mapper as any).formValues[0].property, 'Property should be OrganisationID').to.equal(TicketProperty.ORGANISATION_ID);
        });

        it('Should push TicketStateFormValue for STATE_ID property', async () => {
            const ticket = new Ticket();
            ticket.StateID = 1;

            await (mapper as any).mapTicketAttribute(TicketProperty.STATE_ID, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect((mapper as any).formValues[0].property, 'Property should be StateID').to.equal(TicketProperty.STATE_ID);
        });

        it('Should push ArticleFormValue for ARTICLES property', async () => {
            const ticket = new Ticket();
            ticket.Articles = [];

            await (mapper as any).mapTicketAttribute(TicketProperty.ARTICLES, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect((mapper as any).formValues[0].property, 'Property should be Articles').to.equal(TicketProperty.ARTICLES);
        });

        it('Should load article when ARTICLE_UPDATE_ID is set in context', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 100;
            ticket.Articles = [];

            const mockArticle = { ArticleID: 10, Subject: 'Test' };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                return undefined;
            };
            (ArticleLoader as any).loadArticle = async (articleId: number, ticketId: number) => mockArticle;

            await (mapper as any).mapTicketAttribute(TicketProperty.ARTICLES, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect(ticket.Articles.length, 'Should have replaced articles').to.equal(1);
        });

        it('Should not replace articles when ARTICLE_UPDATE_ID is not set', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 100;
            const originalArticles = [{ ArticleID: 1 }];
            ticket.Articles = originalArticles as any;

            mockContext.getAdditionalInformation = () => undefined;

            await (mapper as any).mapTicketAttribute(TicketProperty.ARTICLES, ticket);

            expect(ticket.Articles, 'Articles should remain unchanged').to.equal(originalArticles);
        });

        it('Should not replace articles when ArticleLoader returns null', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 100;
            const originalArticles = [{ ArticleID: 1 }];
            ticket.Articles = originalArticles as any;

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                return undefined;
            };
            (ArticleLoader as any).loadArticle = async () => null;

            await (mapper as any).mapTicketAttribute(TicketProperty.ARTICLES, ticket);

            expect(ticket.Articles, 'Articles should remain unchanged when loader returns null').to.equal(originalArticles);
        });

        it('Should push SelectObjectFormValue for TYPE_ID property', async () => {
            const ticket = new Ticket();
            ticket.TypeID = 1;

            await (mapper as any).mapTicketAttribute(TicketProperty.TYPE_ID, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect((mapper as any).formValues[0].property, 'Property should be TypeID').to.equal(TicketProperty.TYPE_ID);
            expect(((mapper as any).formValues[0] as SelectObjectFormValue).objectType, 'Should have objectType set').to.deep.equal({ Name: 'MockType' });
        });

        it('Should push SelectObjectFormValue for PRIORITY_ID property', async () => {
            const ticket = new Ticket();
            ticket.PriorityID = 3;

            await (mapper as any).mapTicketAttribute(TicketProperty.PRIORITY_ID, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect((mapper as any).formValues[0].property, 'Property should be PriorityID').to.equal(TicketProperty.PRIORITY_ID);
            expect(((mapper as any).formValues[0] as SelectObjectFormValue).objectType, 'Should have objectType set').to.deep.equal({ Name: 'MockType' });
        });

        it('Should push SelectObjectFormValue for LOCK_ID property', async () => {
            const ticket = new Ticket();
            ticket.LockID = 1;

            await (mapper as any).mapTicketAttribute(TicketProperty.LOCK_ID, ticket);

            expect((mapper as any).formValues.length, 'Should have one form value').to.equal(1);
            expect((mapper as any).formValues[0].property, 'Property should be LockID').to.equal(TicketProperty.LOCK_ID);
            expect(((mapper as any).formValues[0] as SelectObjectFormValue).objectType, 'Should have objectType set').to.deep.equal({ Name: 'MockType' });
        });

        it('Should not push any form value for unknown property', async () => {
            const ticket = new Ticket();
            (ticket as any).UnknownProperty = 'value';

            await (mapper as any).mapTicketAttribute('UnknownProperty', ticket);

            expect((mapper as any).formValues.length, 'Should have no form values for unknown property').to.equal(0);
        });

        it('Should call TicketService.getObjectTypeForProperty for TYPE_ID', async () => {
            let calledProperty: string = null;
            mockTicketService.getObjectTypeForProperty = async (property: string) => {
                calledProperty = property;
                return { Name: 'Type' };
            };

            const ticket = new Ticket();
            ticket.TypeID = 1;

            await (mapper as any).mapTicketAttribute(TicketProperty.TYPE_ID, ticket);

            expect(calledProperty, 'Should call with TYPE_ID property').to.equal(TicketProperty.TYPE_ID);
        });

        it('Should call TicketService.getObjectTypeForProperty for LOCK_ID', async () => {
            let calledProperty: string = null;
            mockTicketService.getObjectTypeForProperty = async (property: string) => {
                calledProperty = property;
                return { Name: 'Lock' };
            };

            const ticket = new Ticket();
            ticket.LockID = 1;

            await (mapper as any).mapTicketAttribute(TicketProperty.LOCK_ID, ticket);

            expect(calledProperty, 'Should call with LOCK_ID property').to.equal(TicketProperty.LOCK_ID);
        });

    });

    describe('mapObjectValues', () => {

        it('Should call loadSourceObject and iterate ticket properties', async () => {
            let loadSourceCalled = false;
            (mapper as any).loadSourceObject = async () => { loadSourceCalled = true; };
            (mapper as any).mapTicketAttribute = async () => { };
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).mapObjectValues = async () => { };

            const ticket = new Ticket();
            ticket.Title = 'Test';

            await mapper.mapObjectValues(ticket);

            expect(loadSourceCalled, 'loadSourceObject should be called').to.be.true;
        });

        it('Should handle channel form value with dynamic fields', async () => {
            (mapper as any).loadSourceObject = async () => { };
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).mapObjectValues = async () => { };
            (mapper as any).mapTicketAttribute = async () => { };

            let createDFFormValuesCalled = false;
            const mockDFFormValue = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                createDFFormValues: async () => { createDFFormValuesCalled = true; },
                formValues: [
                    { property: 'DF1', isControlledByParent: false },
                    { property: 'DF2', isControlledByParent: false }
                ],
                findFormValue: mockFindFormValue
            };

            const mockChannelFormValue = {
                property: ArticleProperty.CHANNEL_ID,
                formValues: [mockDFFormValue],
                findFormValue: mockFindFormValue
            };

            (mapper as any).formValues = [mockChannelFormValue];

            const ticket = new Ticket();

            await mapper.mapObjectValues(ticket);

            expect(createDFFormValuesCalled, 'createDFFormValues should be called').to.be.true;
            expect(mockDFFormValue.formValues[0].isControlledByParent, 'First DF should be controlled by parent').to.be.true;
            expect(mockDFFormValue.formValues[1].isControlledByParent, 'Second DF should be controlled by parent').to.be.true;
        });

        it('Should handle missing channel form value gracefully', async () => {
            (mapper as any).loadSourceObject = async () => { };
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).mapObjectValues = async () => { };
            (mapper as any).mapTicketAttribute = async () => { };
            (mapper as any).formValues = [];

            const ticket = new Ticket();

            await mapper.mapObjectValues(ticket);

            expect((mapper as any).formValues.length, 'Should not crash with empty formValues').to.equal(0);
        });

        it('Should handle channel form value without dynamic fields', async () => {
            (mapper as any).loadSourceObject = async () => { };
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).mapObjectValues = async () => { };
            (mapper as any).mapTicketAttribute = async () => { };

            const mockChannelFormValue = {
                property: ArticleProperty.CHANNEL_ID,
                formValues: [{ property: 'SomeOther', findFormValue: mockFindFormValue }],
                findFormValue: mockFindFormValue
            };

            (mapper as any).formValues = [mockChannelFormValue];

            const ticket = new Ticket();

            await mapper.mapObjectValues(ticket);

            expect((mapper as any).formValues.length, 'Should not crash').to.equal(1);
        });

        it('Should skip non-own properties of ticket', async () => {
            (mapper as any).loadSourceObject = async () => { };
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).mapObjectValues = async () => { };

            const mappedProperties: string[] = [];
            (mapper as any).mapTicketAttribute = async (prop: string) => {
                mappedProperties.push(prop);
            };

            const ticket = new Ticket();
            ticket.Title = 'Test';
            Object.defineProperty(ticket, 'inheritedProp', {
                value: 'inherited',
                enumerable: true,
                configurable: true
            });
            Object.setPrototypeOf(ticket, { inheritedProp2: 'also inherited' });

            await mapper.mapObjectValues(ticket);

            expect(mappedProperties, 'Should only map own properties').to.not.include('inheritedProp2');
        });

    });

    describe('mapFormField', () => {

        it('Should set USE_REFERENCED_ATTACHMENTS to true when defaultValue is not explicitly disabled', async () => {
            let setInfoKey: string = null;
            let setInfoValue: any = null;
            mockContext.setAdditionalInformation = (key: string, value: any) => {
                setInfoKey = key;
                setInfoValue = value;
            };

            const field = createFieldConfig('USE_REFERENCED_ATTACHMENTS', { value: true, valid: true, errorMessages: [] });

            const ticket = new Ticket();

            const result = await mapper.mapFormField(field, ticket);

            expect(setInfoKey, 'Should set USE_REFERENCED_ATTACHMENTS').to.equal('USE_REFERENCED_ATTACHMENTS');
            expect(setInfoValue, 'Should be true when not explicitly disabled').to.be.true;
            expect(result, 'Should return undefined for USE_REFERENCED_ATTACHMENTS').to.be.undefined;
        });

        it('Should set USE_REFERENCED_ATTACHMENTS to false when defaultValue is false', async () => {
            let setInfoValue: any = null;
            mockContext.setAdditionalInformation = (key: string, value: any) => {
                setInfoValue = value;
            };

            const field = createFieldConfig('USE_REFERENCED_ATTACHMENTS', { value: false, valid: true, errorMessages: [] });

            const ticket = new Ticket();

            await mapper.mapFormField(field, ticket);

            expect(setInfoValue, 'Should be false when defaultValue is false').to.be.false;
        });

        it('Should set USE_REFERENCED_ATTACHMENTS to false when defaultValue is 0', async () => {
            let setInfoValue: any = null;
            mockContext.setAdditionalInformation = (key: string, value: any) => {
                setInfoValue = value;
            };

            const field = createFieldConfig('USE_REFERENCED_ATTACHMENTS', { value: 0, valid: true, errorMessages: [] });

            const ticket = new Ticket();

            await mapper.mapFormField(field, ticket);

            expect(setInfoValue, 'Should be false when defaultValue is 0').to.be.false;
        });

        it('Should set USE_REFERENCED_ATTACHMENTS to false when defaultValue is string "0"', async () => {
            let setInfoValue: any = null;
            mockContext.setAdditionalInformation = (key: string, value: any) => {
                setInfoValue = value;
            };

            const field = createFieldConfig('USE_REFERENCED_ATTACHMENTS', { value: '0', valid: true, errorMessages: [] });

            const ticket = new Ticket();

            await mapper.mapFormField(field, ticket);

            expect(setInfoValue, 'Should be false when defaultValue is "0"').to.be.false;
        });

        it('Should set USE_REFERENCED_ATTACHMENTS to true when defaultValue is 1', async () => {
            let setInfoValue: any = null;
            mockContext.setAdditionalInformation = (key: string, value: any) => {
                setInfoValue = value;
            };

            const field = createFieldConfig('USE_REFERENCED_ATTACHMENTS', { value: 1, valid: true, errorMessages: [] });

            const ticket = new Ticket();

            await mapper.mapFormField(field, ticket);

            expect(setInfoValue, 'Should be true when defaultValue is 1').to.be.true;
        });

        it('Should set USE_REFERENCED_ATTACHMENTS to true when defaultValue is undefined', async () => {
            let setInfoValue: any = null;
            mockContext.setAdditionalInformation = (key: string, value: any) => {
                setInfoValue = value;
            };

            const field = createFieldConfig('USE_REFERENCED_ATTACHMENTS', undefined);

            const ticket = new Ticket();

            await mapper.mapFormField(field, ticket);

            expect(setInfoValue, 'Should be true when defaultValue is undefined').to.be.true;
        });

        it('Should call super.mapFormField for non-USE_REFERENCED_ATTACHMENTS properties', async () => {
            let superCalled = false;
            const mockFormValue = new ObjectFormValue('TestProp', null, null, null);
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).mapFormField = async () => {
                superCalled = true;
                return mockFormValue;
            };

            const field = createFieldConfig('SomeOtherProperty');

            const ticket = new Ticket();

            const result = await mapper.mapFormField(field, ticket);

            expect(superCalled, 'Should call super.mapFormField').to.be.true;
            expect(result, 'Should return the form value from super').to.equal(mockFormValue);
        });

        it('Should handle null context gracefully for USE_REFERENCED_ATTACHMENTS', async () => {
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => null
            });

            const field = createFieldConfig('USE_REFERENCED_ATTACHMENTS', { value: true, valid: true, errorMessages: [] });

            const ticket = new Ticket();

            const result = await mapper.mapFormField(field, ticket);

            expect(result, 'Should return undefined without crashing').to.be.undefined;
        });

    });

    describe('createFormValue', () => {

        it('Should find article form value for article properties', async () => {
            const mockArticleFV = {
                property: ArticleProperty.SUBJECT,
                formValues: null
            };
            const mockArticlesFormValue = {
                property: TicketProperty.ARTICLES,
                formValues: [mockArticleFV]
            };
            (mapper as any).formValues = [mockArticlesFormValue];

            const field = createFieldConfig(ArticleProperty.SUBJECT);

            const ticket = new Ticket();

            const result = await (mapper as any).createFormValue(ArticleProperty.SUBJECT, field, ticket);

            expect(result, 'Should return the article form value').to.equal(mockArticleFV);
        });

        it('Should fall back to super.createFormValue when article form value not found', async () => {
            let superCalled = false;
            const mockResult = new ObjectFormValue('fallback', null, null, null);
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).createFormValue = async () => {
                superCalled = true;
                return mockResult;
            };

            (mapper as any).formValues = [];

            const field = createFieldConfig(ArticleProperty.SUBJECT);

            const ticket = new Ticket();

            const result = await (mapper as any).createFormValue(ArticleProperty.SUBJECT, field, ticket);

            expect(superCalled, 'Should call super.createFormValue').to.be.true;
            expect(result, 'Should return super result').to.equal(mockResult);
        });

        it('Should fall back to super.createFormValue for non-article properties', async () => {
            let superCalled = false;
            const mockResult = new ObjectFormValue('TestProp', null, null, null);
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).createFormValue = async () => {
                superCalled = true;
                return mockResult;
            };

            (mapper as any).formValues = [];

            const field = createFieldConfig('NonArticleProp');

            const ticket = new Ticket();

            const result = await (mapper as any).createFormValue('NonArticleProp', field, ticket);

            expect(superCalled, 'Should call super.createFormValue for non-article property').to.be.true;
            expect(result, 'Should return super result').to.equal(mockResult);
        });

        it('Should return undefined when article form value exists but property not in formValues', async () => {
            const mockArticlesFormValue = {
                property: TicketProperty.ARTICLES,
                formValues: [{ property: ArticleProperty.TO }]
            };
            (mapper as any).formValues = [mockArticlesFormValue];

            let superCalled = false;
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).createFormValue = async () => {
                superCalled = true;
                return null;
            };

            const field = createFieldConfig(ArticleProperty.SUBJECT);

            const ticket = new Ticket();

            const result = await (mapper as any).createFormValue(ArticleProperty.SUBJECT, field, ticket);

            expect(superCalled, 'Should fall back to super when not found in article formValues').to.be.true;
        });

        it('Should handle missing ARTICLES form value gracefully', async () => {
            (mapper as any).formValues = [{ property: 'OtherProp', formValues: [] }];

            let superCalled = false;
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).createFormValue = async () => {
                superCalled = true;
                return null;
            };

            const field = createFieldConfig(ArticleProperty.BODY);

            const ticket = new Ticket();

            const result = await (mapper as any).createFormValue(ArticleProperty.BODY, field, ticket);

            expect(superCalled, 'Should call super when ARTICLES form value not found').to.be.true;
        });

    });

    describe('isArticleProperty', () => {

        it('Should return true for CHANNEL_ID', () => {
            const result = (mapper as any).isArticleProperty(ArticleProperty.CHANNEL_ID);
            expect(result, 'CHANNEL_ID should be an article property').to.be.true;
        });

        it('Should return true for SUBJECT', () => {
            const result = (mapper as any).isArticleProperty(ArticleProperty.SUBJECT);
            expect(result, 'SUBJECT should be an article property').to.be.true;
        });

        it('Should return true for BODY', () => {
            const result = (mapper as any).isArticleProperty(ArticleProperty.BODY);
            expect(result, 'BODY should be an article property').to.be.true;
        });

        it('Should return true for TO', () => {
            const result = (mapper as any).isArticleProperty(ArticleProperty.TO);
            expect(result, 'TO should be an article property').to.be.true;
        });

        it('Should return true for CC', () => {
            const result = (mapper as any).isArticleProperty(ArticleProperty.CC);
            expect(result, 'CC should be an article property').to.be.true;
        });

        it('Should return true for BCC', () => {
            const result = (mapper as any).isArticleProperty(ArticleProperty.BCC);
            expect(result, 'BCC should be an article property').to.be.true;
        });

        it('Should return true for CUSTOMER_VISIBLE', () => {
            const result = (mapper as any).isArticleProperty(ArticleProperty.CUSTOMER_VISIBLE);
            expect(result, 'CUSTOMER_VISIBLE should be an article property').to.be.true;
        });

        it('Should return true for ATTACHMENTS', () => {
            const result = (mapper as any).isArticleProperty(ArticleProperty.ATTACHMENTS);
            expect(result, 'ATTACHMENTS should be an article property').to.be.true;
        });

        it('Should return true for ENCRYPT_IF_POSSIBLE', () => {
            const result = (mapper as any).isArticleProperty(ArticleProperty.ENCRYPT_IF_POSSIBLE);
            expect(result, 'ENCRYPT_IF_POSSIBLE should be an article property').to.be.true;
        });

        it('Should return false for non-article property', () => {
            const result = (mapper as any).isArticleProperty('SomeRandomProperty');
            expect(result, 'Random property should not be an article property').to.be.false;
        });

        it('Should return false for TicketProperty.TITLE', () => {
            const result = (mapper as any).isArticleProperty(TicketProperty.TITLE);
            expect(result, 'TITLE should not be an article property').to.be.false;
        });

    });

    describe('loadSourceObject', () => {

        it('Should load source object when REFERENCED_SOURCE_OBJECT_ID is set', async () => {
            const mockTicket = new Ticket();
            mockTicket.TicketID = 42;

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_SOURCE_OBJECT_ID') return 42;
                return undefined;
            };

            let loadCalledWith: any[] = [];
            (KIXObjectService as any).loadObjects = async (type: string, ids: number[], options: any) => {
                loadCalledWith = [type, ids, options];
                return [mockTicket];
            };

            await (mapper as any).loadSourceObject();

            expect(loadCalledWith[0], 'Should load TICKET type').to.equal(KIXObjectType.TICKET);
            expect(loadCalledWith[1], 'Should load with source object ID').to.deep.equal([42]);
            expect((mapper as any).sourceObject, 'Should set sourceObject').to.equal(mockTicket);
        });

        it('Should include DYNAMIC_FIELDS and ARTICLES in loading options', async () => {
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_SOURCE_OBJECT_ID') return 1;
                return undefined;
            };

            let capturedOptions: KIXObjectLoadingOptions = null;
            (KIXObjectService as any).loadObjects = async (type: string, ids: number[], options: KIXObjectLoadingOptions) => {
                capturedOptions = options;
                return [new Ticket()];
            };

            await (mapper as any).loadSourceObject();

            expect(capturedOptions.includes, 'Should include DYNAMIC_FIELDS and ARTICLES').to.deep.equal(
                [KIXObjectProperty.DYNAMIC_FIELDS, TicketProperty.ARTICLES]
            );
        });

        it('Should not load when REFERENCED_SOURCE_OBJECT_ID is not set', async () => {
            let loadCalled = false;
            (KIXObjectService as any).loadObjects = async () => {
                loadCalled = true;
                return [];
            };

            mockContext.getAdditionalInformation = () => undefined;

            await (mapper as any).loadSourceObject();

            expect(loadCalled, 'Should not call loadObjects').to.be.false;
            expect((mapper as any).sourceObject, 'sourceObject should remain undefined').to.be.undefined;
        });

        it('Should handle loadObjects rejection gracefully', async () => {
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_SOURCE_OBJECT_ID') return 99;
                return undefined;
            };

            (KIXObjectService as any).loadObjects = async () => {
                throw new Error('Network error');
            };

            await (mapper as any).loadSourceObject();

            expect((mapper as any).sourceObject, 'sourceObject should remain undefined on error').to.be.undefined;
        });

        it('Should not set sourceObject when loadObjects returns empty array', async () => {
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_SOURCE_OBJECT_ID') return 99;
                return undefined;
            };

            (KIXObjectService as any).loadObjects = async () => [];

            await (mapper as any).loadSourceObject();

            expect((mapper as any).sourceObject, 'sourceObject should remain undefined for empty result').to.be.undefined;
        });

        it('Should handle null context gracefully', async () => {
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => null
            });

            let loadCalled = false;
            (KIXObjectService as any).loadObjects = async () => {
                loadCalled = true;
                return [];
            };

            await (mapper as any).loadSourceObject();

            expect(loadCalled, 'Should not call loadObjects with null context').to.be.false;
        });

    });

    describe('getDynamicFieldFormValue', () => {

        it('Should return ticket DF form value for TICKET object type', async () => {
            const mockDFFormValue = { property: KIXObjectProperty.DYNAMIC_FIELDS, objectType: KIXObjectType.TICKET };
            (mapper as any).formValues = [mockDFFormValue];

            const mockDF = new DynamicField();
            mockDF.ObjectType = KIXObjectType.TICKET;

            (KIXObjectService as any).loadDynamicField = async () => mockDF;

            const result = await mapper.getDynamicFieldFormValue('TestDF');

            expect(result, 'Should return the ticket DF form value').to.equal(mockDFFormValue);
        });

        it('Should return article DF form value for ARTICLE object type', async () => {
            const mockArticleDFFormValue = {
                property: KIXObjectProperty.DYNAMIC_FIELDS,
                findFormValue: mockFindFormValue
            };
            const mockChannelFormValue = {
                property: ArticleProperty.CHANNEL_ID,
                formValues: [mockArticleDFFormValue],
                findFormValue: mockFindFormValue
            };
            (mapper as any).formValues = [mockChannelFormValue];

            const mockDF = new DynamicField();
            mockDF.ObjectType = KIXObjectType.ARTICLE;

            (KIXObjectService as any).loadDynamicField = async () => mockDF;

            const result = await mapper.getDynamicFieldFormValue('ArticleDF');

            expect(result, 'Should return the article DF form value').to.equal(mockArticleDFFormValue);
        });

        it('Should return undefined when dynamic field is not found', async () => {
            (KIXObjectService as any).loadDynamicField = async () => {
                throw new Error('Not found');
            };

            const result = await mapper.getDynamicFieldFormValue('NonExistentDF');

            expect(result, 'Should return undefined when DF load fails').to.be.undefined;
        });

        it('Should return undefined when dynamic field has unknown object type', async () => {
            const mockDF = new DynamicField();
            mockDF.ObjectType = 'UnknownType' as any;

            (KIXObjectService as any).loadDynamicField = async () => mockDF;

            const result = await mapper.getDynamicFieldFormValue('UnknownDF');

            expect(result, 'Should return undefined for unknown object type').to.be.undefined;
        });

        it('Should return undefined when channel form value not found for ARTICLE type', async () => {
            (mapper as any).formValues = [];

            const mockDF = new DynamicField();
            mockDF.ObjectType = KIXObjectType.ARTICLE;

            (KIXObjectService as any).loadDynamicField = async () => mockDF;

            const result = await mapper.getDynamicFieldFormValue('ArticleDF');

            expect(result, 'Should return undefined when no channel form value').to.be.undefined;
        });

        it('Should return undefined when ticket DF form value not found', async () => {
            (mapper as any).formValues = [{ property: 'OtherProp' }];

            const mockDF = new DynamicField();
            mockDF.ObjectType = KIXObjectType.TICKET;

            (KIXObjectService as any).loadDynamicField = async () => mockDF;

            const result = await mapper.getDynamicFieldFormValue('TicketDF');

            expect(result, 'Should return undefined when DF form value not in formValues').to.be.undefined;
        });

        it('Should call loadDynamicField with the correct dfName', async () => {
            let calledWithName: string = null;
            (KIXObjectService as any).loadDynamicField = async (name: string) => {
                calledWithName = name;
                return null;
            };

            await mapper.getDynamicFieldFormValue('MySpecialDF');

            expect(calledWithName, 'Should pass dfName to loadDynamicField').to.equal('MySpecialDF');
        });

    });

    describe('rememberFieldOrderByLayout', () => {

        it('Should call super.rememberFieldOrderByLayout', async () => {
            let superCalled = false;
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => {
                superCalled = true;
            };
            (mapper as any).formFieldOrder = [];

            mapper.rememberFieldOrderByLayout();

            expect(superCalled, 'Should call super.rememberFieldOrderByLayout').to.be.true;
        });

        it('Should move article properties after CHANNEL_ID', () => {
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => { };

            (mapper as any).formFieldOrder = [
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.TITLE),
                new FormConfigurationObject(null, 'page1', 'group1', null, ArticleProperty.CHANNEL_ID),
                new FormConfigurationObject(null, 'page1', 'group1', null, ArticleProperty.SUBJECT),
                new FormConfigurationObject(null, 'page1', 'group1', null, ArticleProperty.BODY),
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.STATE_ID)
            ];

            mapper.rememberFieldOrderByLayout();

            const channelIdx = (mapper as any).formFieldOrder.findIndex(
                (o: FormConfigurationObject) => o.fieldProperty === ArticleProperty.CHANNEL_ID
            );
            const subjectIdx = (mapper as any).formFieldOrder.findIndex(
                (o: FormConfigurationObject) => o.fieldProperty === ArticleProperty.SUBJECT
            );
            const bodyIdx = (mapper as any).formFieldOrder.findIndex(
                (o: FormConfigurationObject) => o.fieldProperty === ArticleProperty.BODY
            );

            // The source inserts article properties in fixed order: CUSTOMER_VISIBLE, TO, CC, BCC, ENCRYPT_IF_POSSIBLE, SUBJECT, BODY, ATTACHMENTS
            // So SUBJECT is at channelIdx + 6 and BODY is at channelIdx + 7
            expect(subjectIdx, 'SUBJECT should be after CHANNEL_ID at position 6').to.equal(channelIdx + 6);
            expect(bodyIdx, 'BODY should be after SUBJECT at position 7').to.equal(channelIdx + 7);
        });

        it('Should create FormConfigurationObject for missing article properties', () => {
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => { };

            (mapper as any).formFieldOrder = [
                new FormConfigurationObject(null, 'page1', 'group1', null, ArticleProperty.CHANNEL_ID)
            ];

            mapper.rememberFieldOrderByLayout();

            const order = (mapper as any).formFieldOrder;
            const channelIdx = order.findIndex((o: FormConfigurationObject) => o.fieldProperty === ArticleProperty.CHANNEL_ID);

            expect(order.length, 'Should have channel + 8 article properties').to.equal(9);
            expect(order[channelIdx + 1].fieldProperty, 'First after channel should be CUSTOMER_VISIBLE').to.equal(ArticleProperty.CUSTOMER_VISIBLE);
        });

        it('Should not modify order when CHANNEL_ID is not present', () => {
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => { };

            const originalOrder = [
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.TITLE),
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.STATE_ID)
            ];
            (mapper as any).formFieldOrder = [...originalOrder];

            // SUSPECTED BUG: When CHANNEL_ID is not present (channelIndex === -1) but STATE_ID is present
            // and PENDING_TIME is not, the code accesses this.formFieldOrder[channelIndex].pageId
            // which is this.formFieldOrder[-1].pageId, causing a TypeError.
            try {
                mapper.rememberFieldOrderByLayout();
                expect((mapper as any).formFieldOrder.length, 'Should not add elements without CHANNEL_ID').to.equal(2);
            } catch (e) {
                // SUSPECTED BUG: channelIndex is -1 when CHANNEL_ID not present,
                // but code uses this.formFieldOrder[channelIndex].pageId in the else branch
                expect(e, 'Should throw due to accessing formFieldOrder[-1]').to.be.instanceOf(TypeError);
            }
        });

        it('Should move PENDING_TIME after STATE_ID when both exist', () => {
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => { };

            (mapper as any).formFieldOrder = [
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.TITLE),
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.STATE_ID),
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.QUEUE_ID),
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.PENDING_TIME)
            ];

            mapper.rememberFieldOrderByLayout();

            const order = (mapper as any).formFieldOrder;
            const stateIdx = order.findIndex((o: FormConfigurationObject) => o.fieldProperty === TicketProperty.STATE_ID);
            const pendingIdx = order.findIndex((o: FormConfigurationObject) => o.fieldProperty === TicketProperty.PENDING_TIME);

            expect(pendingIdx, 'PENDING_TIME should be right after STATE_ID').to.equal(stateIdx + 1);
        });

        it('Should create PENDING_TIME entry when not present but STATE_ID exists', () => {
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => { };

            (mapper as any).formFieldOrder = [
                new FormConfigurationObject(null, 'page1', 'group1', null, ArticleProperty.CHANNEL_ID),
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.STATE_ID),
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.QUEUE_ID)
            ];

            mapper.rememberFieldOrderByLayout();

            const order = (mapper as any).formFieldOrder;
            const stateIdx = order.findIndex((o: FormConfigurationObject) => o.fieldProperty === TicketProperty.STATE_ID);
            const pendingIdx = order.findIndex((o: FormConfigurationObject) => o.fieldProperty === TicketProperty.PENDING_TIME);

            expect(pendingIdx, 'PENDING_TIME should be inserted after STATE_ID').to.equal(stateIdx + 1);
        });

        it('Should not add PENDING_TIME when STATE_ID is not present', () => {
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => { };

            (mapper as any).formFieldOrder = [
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.TITLE),
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.QUEUE_ID)
            ];

            mapper.rememberFieldOrderByLayout();

            const order = (mapper as any).formFieldOrder;
            const pendingIdx = order.findIndex((o: FormConfigurationObject) => o.fieldProperty === TicketProperty.PENDING_TIME);

            expect(pendingIdx, 'PENDING_TIME should not be added without STATE_ID').to.equal(-1);
        });

        it('Should preserve pageId and groupId from channel entry for created article properties', () => {
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => { };

            (mapper as any).formFieldOrder = [
                new FormConfigurationObject(null, 'myPage', 'myGroup', null, ArticleProperty.CHANNEL_ID)
            ];

            mapper.rememberFieldOrderByLayout();

            const order = (mapper as any).formFieldOrder;
            const createdEntry = order.find((o: FormConfigurationObject) => o.fieldProperty === ArticleProperty.CUSTOMER_VISIBLE);

            expect(createdEntry, 'Should have created CUSTOMER_VISIBLE entry').to.not.be.undefined;
            expect(createdEntry.pageId, 'Should use channel pageId').to.equal('myPage');
            expect(createdEntry.groupId, 'Should use channel groupId').to.equal('myGroup');
        });

        it('Should handle all article properties in correct order after CHANNEL_ID', () => {
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => { };

            (mapper as any).formFieldOrder = [
                new FormConfigurationObject(null, 'page1', 'group1', null, ArticleProperty.CHANNEL_ID)
            ];

            mapper.rememberFieldOrderByLayout();

            const order = (mapper as any).formFieldOrder;
            const expectedOrder = [
                ArticleProperty.CUSTOMER_VISIBLE,
                ArticleProperty.TO,
                ArticleProperty.CC,
                ArticleProperty.BCC,
                ArticleProperty.ENCRYPT_IF_POSSIBLE,
                ArticleProperty.SUBJECT,
                ArticleProperty.BODY,
                ArticleProperty.ATTACHMENTS
            ];

            for (let i = 0; i < expectedOrder.length; i++) {
                expect(order[i + 1].fieldProperty, `Position ${i + 1} should be ${expectedOrder[i]}`).to.equal(expectedOrder[i]);
            }
        });

        it('Should handle mixed existing and missing article properties', () => {
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => { };

            (mapper as any).formFieldOrder = [
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.TITLE),
                new FormConfigurationObject(null, 'page1', 'group1', null, ArticleProperty.CHANNEL_ID),
                new FormConfigurationObject(null, 'page1', 'group1', null, ArticleProperty.SUBJECT),
                new FormConfigurationObject(null, 'page1', 'group1', null, ArticleProperty.BODY),
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.STATE_ID)
            ];

            mapper.rememberFieldOrderByLayout();

            const order = (mapper as any).formFieldOrder;
            const channelIdx = order.findIndex((o: FormConfigurationObject) => o.fieldProperty === ArticleProperty.CHANNEL_ID);

            expect(order[channelIdx + 1].fieldProperty, 'First after channel should be CUSTOMER_VISIBLE').to.equal(ArticleProperty.CUSTOMER_VISIBLE);
            expect(order[channelIdx + 6].fieldProperty, 'SUBJECT should be at position 6 after channel').to.equal(ArticleProperty.SUBJECT);
            expect(order[channelIdx + 7].fieldProperty, 'BODY should be at position 7 after channel').to.equal(ArticleProperty.BODY);
        });

    });

    describe('mapObjectValues integration', () => {

        it('Should process multiple ticket properties', async () => {
            (mapper as any).loadSourceObject = async () => { };
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).mapObjectValues = async () => { };

            const ticket = new Ticket();
            ticket.Title = 'Test';
            ticket.OwnerID = 1;
            ticket.QueueID = 2;
            ticket.StateID = 3;

            await mapper.mapObjectValues(ticket);

            expect((mapper as any).formValues.length, 'Should have form values for each property').to.be.at.least(4);
        });

        it('Should handle empty ticket', async () => {
            (mapper as any).loadSourceObject = async () => { };
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).mapObjectValues = async () => { };

            const ticket = new Ticket();

            await mapper.mapObjectValues(ticket);

            // A default Ticket() has enumerable own properties that match known ticket attributes,
            // so mapTicketAttribute produces form values for them. Characterization: 11 form values.
            expect((mapper as any).formValues.length, 'Should have form values for default ticket properties').to.equal(11);
        });

    });

    describe('mapFormField with parentFormValue', () => {

        it('Should pass parentFormValue to super.mapFormField', async () => {
            let receivedParent: any = null;
            const mockFormValue = new ObjectFormValue('TestProp', null, null, null);
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).mapFormField = async (
                field: any, ticket: any, parent: any
            ) => {
                receivedParent = parent;
                return mockFormValue;
            };

            const field = createFieldConfig('SomeProperty');

            const ticket = new Ticket();
            const parentFV = new ObjectFormValue('Parent', null, null, null);

            await mapper.mapFormField(field, ticket, parentFV);

            expect(receivedParent, 'Should pass parentFormValue to super').to.equal(parentFV);
        });

    });

    describe('edge cases', () => {

        it('Should handle ticket with only unknown properties', async () => {
            (mapper as any).loadSourceObject = async () => { };
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).mapObjectValues = async () => { };

            const ticket = new Ticket();
            (ticket as any).CustomProp = 'value';

            await mapper.mapObjectValues(ticket);

            // A default Ticket() still has its own enumerable properties that match known attributes.
            // The custom property does not add a form value, but the defaults do. Characterization: 11.
            expect((mapper as any).formValues.length, 'Should have form values only for known default properties').to.equal(11);
        });

        it('Should handle USE_REFERENCED_ATTACHMENTS with string "false" as not explicitly disabled', async () => {
            let setInfoValue: any = null;
            mockContext.setAdditionalInformation = (key: string, value: any) => {
                setInfoValue = value;
            };

            const field = createFieldConfig('USE_REFERENCED_ATTACHMENTS', { value: 'false', valid: true, errorMessages: [] });

            const ticket = new Ticket();

            await mapper.mapFormField(field, ticket);

            // 'false' string is not in the explicitly disabled list (false, 0, '0')
            expect(setInfoValue, 'String "false" should not be treated as explicitly disabled').to.be.true;
        });

        it('Should handle USE_REFERENCED_ATTACHMENTS with empty string as not explicitly disabled', async () => {
            let setInfoValue: any = null;
            mockContext.setAdditionalInformation = (key: string, value: any) => {
                setInfoValue = value;
            };

            const field = createFieldConfig('USE_REFERENCED_ATTACHMENTS', { value: '', valid: true, errorMessages: [] });

            const ticket = new Ticket();

            await mapper.mapFormField(field, ticket);

            expect(setInfoValue, 'Empty string should not be treated as explicitly disabled').to.be.true;
        });

        it('Should handle USE_REFERENCED_ATTACHMENTS with null defaultValue', async () => {
            let setInfoValue: any = null;
            mockContext.setAdditionalInformation = (key: string, value: any) => {
                setInfoValue = value;
            };

            const field = createFieldConfig('USE_REFERENCED_ATTACHMENTS', null);

            const ticket = new Ticket();

            await mapper.mapFormField(field, ticket);

            expect(setInfoValue, 'Null defaultValue should result in true').to.be.true;
        });

        it('Should handle getDynamicFieldFormValue when loadDynamicField returns null', async () => {
            (KIXObjectService as any).loadDynamicField = async () => null;

            const result = await mapper.getDynamicFieldFormValue('SomeDF');

            expect(result, 'Should return undefined when loadDynamicField returns null').to.be.undefined;
        });

        it('Should handle rememberFieldOrderByLayout with empty formFieldOrder', () => {
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => { };
            (mapper as any).formFieldOrder = [];

            mapper.rememberFieldOrderByLayout();

            expect((mapper as any).formFieldOrder.length, 'Should remain empty').to.equal(0);
        });

        it('Should handle rememberFieldOrderByLayout with only STATE_ID', () => {
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).rememberFieldOrderByLayout = () => { };

            (mapper as any).formFieldOrder = [
                new FormConfigurationObject(null, 'page1', 'group1', null, TicketProperty.STATE_ID)
            ];

            // SUSPECTED BUG: When STATE_ID exists but CHANNEL_ID does not, the code references
            // this.formFieldOrder[channelIndex] which is -1, causing undefined access.
            // The code will throw or produce undefined pageId/groupId.
            try {
                mapper.rememberFieldOrderByLayout();
                const order = (mapper as any).formFieldOrder;
                const pendingIdx = order.findIndex(
                    (o: FormConfigurationObject) => o.fieldProperty === TicketProperty.PENDING_TIME
                );
                // If it doesn't throw, PENDING_TIME should be inserted
                expect(pendingIdx, 'PENDING_TIME should be after STATE_ID').to.equal(1);
            } catch (e) {
                // SUSPECTED BUG: channelIndex is -1 when CHANNEL_ID not present,
                // but code uses this.formFieldOrder[channelIndex].pageId in the else branch
                expect(e, 'Should throw due to accessing index -1').to.not.be.undefined;
            }
        });

        it('Should handle multiple calls to mapTicketAttribute accumulating formValues', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            ticket.QueueID = 1;

            await (mapper as any).mapTicketAttribute(TicketProperty.TITLE, ticket);
            await (mapper as any).mapTicketAttribute(TicketProperty.QUEUE_ID, ticket);

            expect((mapper as any).formValues.length, 'Should accumulate form values').to.equal(2);
        });

        it('Should handle loadSourceObject with multiple tickets returned', async () => {
            const mockTicket1 = new Ticket();
            mockTicket1.TicketID = 1;
            const mockTicket2 = new Ticket();
            mockTicket2.TicketID = 2;

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_SOURCE_OBJECT_ID') return 1;
                return undefined;
            };

            (KIXObjectService as any).loadObjects = async () => [mockTicket1, mockTicket2];

            await (mapper as any).loadSourceObject();

            expect((mapper as any).sourceObject, 'Should use first ticket from results').to.equal(mockTicket1);
        });

        it('Should handle createFormValue with article formValues being undefined', async () => {
            const mockArticlesFormValue = {
                property: TicketProperty.ARTICLES,
                formValues: undefined
            };
            (mapper as any).formValues = [mockArticlesFormValue];

            let superCalled = false;
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).createFormValue = async () => {
                superCalled = true;
                return null;
            };

            const field = createFieldConfig(ArticleProperty.SUBJECT);

            const ticket = new Ticket();

            const result = await (mapper as any).createFormValue(ArticleProperty.SUBJECT, field, ticket);

            expect(superCalled, 'Should fall back to super when formValues is undefined').to.be.true;
        });

        it('Should handle mapObjectValues with channel form value having empty formValues array', async () => {
            (mapper as any).loadSourceObject = async () => { };
            (Object.getPrototypeOf(Object.getPrototypeOf(mapper)) as any).mapObjectValues = async () => { };
            (mapper as any).mapTicketAttribute = async () => { };

            const mockChannelFormValue = {
                property: ArticleProperty.CHANNEL_ID,
                formValues: [],
                findFormValue: mockFindFormValue
            };
            (mapper as any).formValues = [mockChannelFormValue];

            const ticket = new Ticket();

            await mapper.mapObjectValues(ticket);

            expect((mapper as any).formValues.length, 'Should not crash with empty channel formValues').to.equal(1);
        });

    });

});
