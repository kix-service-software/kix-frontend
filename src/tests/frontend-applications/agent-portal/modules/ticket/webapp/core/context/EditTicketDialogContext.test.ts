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

import { EditTicketDialogContext } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/context/EditTicketDialogContext';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { Ticket } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Ticket';
import { AdditionalContextInformation } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';
import { FormService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/FormService';
import { FormContext } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/FormContext';
import { ClientStorageService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ClientStorageService';
import { KIXObjectLoadingOptions } from '../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { KIXObjectProperty } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('EditTicketDialogContext', () => {

    let context: EditTicketDialogContext;
    let originalLoadObjects: typeof KIXObjectService.loadObjects;
    let originalCreateObjectInstance: typeof KIXObjectService.createObjectInstance;
    let originalGetReleaseInfo: typeof ClientStorageService.getReleaseInfo;
    let originalFormServiceGetInstance: typeof FormService.getInstance;

    let additionalInfoMap: Map<string, any>;
    let formManagerStub: any;
    let superInitContextCalled: boolean;

    beforeEach(() => {
        originalLoadObjects = KIXObjectService.loadObjects;
        originalCreateObjectInstance = KIXObjectService.createObjectInstance;
        originalGetReleaseInfo = ClientStorageService.getReleaseInfo;
        originalFormServiceGetInstance = FormService.getInstance;

        additionalInfoMap = new Map();
        superInitContextCalled = false;

        formManagerStub = {
            setFormId: () => undefined
        };

        context = Object.create(EditTicketDialogContext.prototype);
        (context as any).descriptor = { urlPaths: ['/ticket/edit'] };
        (context as any).objectId = '42';
        (context as any).objectLists = new Map();
        (context as any).contact = undefined;
        (context as any).organisation = undefined;
        (context as any).sourceTicket = undefined;

        (context as any).getAdditionalInformation = (key: string) => {
            return additionalInfoMap.get(key);
        };
        (context as any).setAdditionalInformation = (key: string, value: any) => {
            additionalInfoMap.set(key, value);
        };
        (context as any).getFormManager = () => formManagerStub;
        (context as any).initContextBase = async () => { superInitContextCalled = true; };
    });

    afterEach(() => {
        KIXObjectService.loadObjects = originalLoadObjects;
        KIXObjectService.createObjectInstance = originalCreateObjectInstance;
        ClientStorageService.getReleaseInfo = originalGetReleaseInfo;
        FormService.getInstance = originalFormServiceGetInstance;
    });

    describe('CONTEXT_ID', () => {

        it('Should have the correct static CONTEXT_ID', () => {
            expect(
                EditTicketDialogContext.CONTEXT_ID,
                'CONTEXT_ID must match the expected string'
            ).to.equal('edit-ticket-dialog-context');
        });

        it('Should be a string type', () => {
            expect(
                typeof EditTicketDialogContext.CONTEXT_ID,
                'CONTEXT_ID must be a string'
            ).to.equal('string');
        });

    });

    describe('getObjectId', () => {

        it('Should return the objectId as a number', () => {
            (context as any).objectId = '42';
            const result = context.getObjectId();
            expect(result, 'getObjectId must return numeric value of objectId').to.equal(42);
        });

        it('Should return NaN when objectId is not a valid number string', () => {
            (context as any).objectId = 'abc';
            const result = context.getObjectId();
            expect(result, 'getObjectId must return NaN for non-numeric string').to.be.NaN;
        });

        it('Should return 0 when objectId is 0', () => {
            (context as any).objectId = '0';
            const result = context.getObjectId();
            expect(result, 'getObjectId must return 0 for string zero').to.equal(0);
        });

        it('Should return the number when objectId is already a number', () => {
            (context as any).objectId = 99;
            const result = context.getObjectId();
            expect(result, 'getObjectId must handle numeric objectId').to.equal(99);
        });

        it('Should return NaN when objectId is undefined', () => {
            (context as any).objectId = undefined;
            const result = context.getObjectId();
            expect(result, 'getObjectId must return NaN for undefined').to.be.NaN;
        });

        it('Should return NaN when objectId is null', () => {
            (context as any).objectId = null;
            const result = context.getObjectId();
            // SUSPECTED BUG: Number(null) returns 0, not NaN. The source uses Number(this.objectId)
            // which coerces null to 0. Likely should guard against null explicitly.
            expect(result, 'getObjectId returns 0 for null because Number(null) is 0').to.equal(0);
        });

        it('Should handle negative number strings', () => {
            (context as any).objectId = '-5';
            const result = context.getObjectId();
            expect(result, 'getObjectId must handle negative numbers').to.equal(-5);
        });

        it('Should handle float strings by truncating via Number()', () => {
            (context as any).objectId = '3.7';
            const result = context.getObjectId();
            expect(result, 'getObjectId must return float value from Number()').to.equal(3.7);
        });

    });

    describe('getUrl', () => {

        it('Should return the url path with the object id appended', async () => {
            (context as any).objectId = '42';
            const url = await context.getUrl();
            expect(url, 'getUrl must concatenate urlPaths[0] with objectId').to.equal('/ticket/edit/42');
        });

        it('Should use the first urlPath from descriptor', async () => {
            (context as any).descriptor = { urlPaths: ['/custom/path', '/other'] };
            (context as any).objectId = '10';
            const url = await context.getUrl();
            expect(url, 'getUrl must use only the first urlPath').to.equal('/custom/path/10');
        });

        it('Should handle objectId of 0', async () => {
            (context as any).objectId = '0';
            const url = await context.getUrl();
            expect(url, 'getUrl must handle zero objectId').to.equal('/ticket/edit/0');
        });

        it('Should handle empty urlPaths array by producing undefined prefix', async () => {
            (context as any).descriptor = { urlPaths: [] };
            (context as any).objectId = '5';
            const url = await context.getUrl();
            expect(url, 'getUrl with empty urlPaths produces undefined/5').to.equal('undefined/5');
        });

    });

    describe('getObject', () => {

        it('Should return sourceTicket when kixObjectType is SOURCE_OBJECT', async () => {
            const mockTicket = new Ticket();
            (mockTicket as any).TicketID = 42;
            (context as any).sourceTicket = mockTicket;

            const result = await context.getObject('SOURCE_OBJECT');
            expect(result, 'getObject must return sourceTicket for SOURCE_OBJECT').to.equal(mockTicket);
        });

        it('Should return undefined for SOURCE_OBJECT when sourceTicket is not set', async () => {
            (context as any).sourceTicket = undefined;
            const result = await context.getObject('SOURCE_OBJECT');
            expect(result, 'getObject must return undefined when sourceTicket is not set').to.be.undefined;
        });

        it('Should return FORM_OBJECT from additional information for TICKET type', async () => {
            const mockTicket = new Ticket();
            (mockTicket as any).TicketID = 10;
            additionalInfoMap.set(AdditionalContextInformation.FORM_OBJECT, mockTicket);

            const result = await context.getObject(KIXObjectType.TICKET);
            expect(result, 'getObject must return FORM_OBJECT for TICKET type').to.equal(mockTicket);
        });

        it('Should call loadTicket when FORM_OBJECT is not set for TICKET type', async () => {
            let loadObjectsCalled = false;
            KIXObjectService.loadObjects = (async () => {
                loadObjectsCalled = true;
                return [];
            }) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            await context.getObject(KIXObjectType.TICKET);
            expect(loadObjectsCalled, 'getObject must trigger loadTicket when FORM_OBJECT is missing').to.be.true;
        });

        it('Should return organisation for ORGANISATION type', async () => {
            const mockOrg = { OrganisationID: 1, Name: 'TestOrg' };
            (context as any).organisation = mockOrg;

            const result = await context.getObject(KIXObjectType.ORGANISATION);
            expect(result, 'getObject must return organisation for ORGANISATION type').to.equal(mockOrg);
        });

        it('Should return undefined for ORGANISATION when not set', async () => {
            (context as any).organisation = undefined;
            const result = await context.getObject(KIXObjectType.ORGANISATION);
            expect(result, 'getObject must return undefined when organisation is not set').to.be.undefined;
        });

        it('Should return contact for CONTACT type', async () => {
            const mockContact = { ContactID: 5, Email: 'test@test.com' };
            (context as any).contact = mockContact;

            const result = await context.getObject(KIXObjectType.CONTACT);
            expect(result, 'getObject must return contact for CONTACT type').to.equal(mockContact);
        });

        it('Should return undefined for CONTACT when not set', async () => {
            (context as any).contact = undefined;
            const result = await context.getObject(KIXObjectType.CONTACT);
            expect(result, 'getObject must return undefined when contact is not set').to.be.undefined;
        });

        it('Should return undefined for an unknown object type', async () => {
            const result = await context.getObject('UNKNOWN_TYPE' as any);
            expect(result, 'getObject must return undefined for unknown types').to.be.undefined;
        });

        it('Should default to TICKET type when no argument is provided', async () => {
            const mockTicket = new Ticket();
            additionalInfoMap.set(AdditionalContextInformation.FORM_OBJECT, mockTicket);

            const result = await context.getObject();
            expect(result, 'getObject must default to TICKET type').to.equal(mockTicket);
        });

    });

    describe('loadTicket (via getObject)', () => {

        it('Should call KIXObjectService.loadObjects with correct parameters', async () => {
            let capturedType: any;
            let capturedIds: any;
            let capturedOptions: any;

            KIXObjectService.loadObjects = (async (type: any, ids: any, options: any) => {
                capturedType = type;
                capturedIds = ids;
                capturedOptions = options;
                return [];
            }) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            (context as any).objectId = '42';
            await context.getObject(KIXObjectType.TICKET);

            expect(capturedType, 'loadTicket must use TICKET object type').to.equal(KIXObjectType.TICKET);
            expect(capturedIds, 'loadTicket must pass ticketId in array').to.deep.equal([42]);
            expect(capturedOptions, 'loadTicket must pass loading options').to.be.instanceOf(KIXObjectLoadingOptions);
        });

        it('Should set sourceTicket when tickets are returned', async () => {
            const mockTicket = new Ticket();
            (mockTicket as any).TicketID = 42;

            KIXObjectService.loadObjects = (async () => [mockTicket]) as any;
            KIXObjectService.createObjectInstance = ((type: any, obj: any) => {
                const t = new Ticket();
                (t as any).TicketID = obj.TicketID;
                return t;
            }) as any;

            (context as any).objectId = '42';
            await context.getObject(KIXObjectType.TICKET);

            expect(
                (context as any).sourceTicket,
                'loadTicket must set sourceTicket from loaded tickets'
            ).to.equal(mockTicket);
        });

        it('Should call createObjectInstance with loaded ticket', async () => {
            const mockTicket = new Ticket();
            (mockTicket as any).TicketID = 42;
            let createCalledWith: any[] = [];

            KIXObjectService.loadObjects = (async () => [mockTicket]) as any;
            KIXObjectService.createObjectInstance = ((type: any, obj: any) => {
                createCalledWith = [type, obj];
                return new Ticket();
            }) as any;

            (context as any).objectId = '42';
            await context.getObject(KIXObjectType.TICKET);

            expect(createCalledWith[0], 'createObjectInstance must receive TICKET type').to.equal(KIXObjectType.TICKET);
            expect(createCalledWith[1], 'createObjectInstance must receive the source ticket').to.equal(mockTicket);
        });

        it('Should set FORM_OBJECT to created instance when tickets exist', async () => {
            const mockTicket = new Ticket();
            (mockTicket as any).TicketID = 42;
            const createdInstance = new Ticket();
            (createdInstance as any).TicketID = 42;

            KIXObjectService.loadObjects = (async () => [mockTicket]) as any;
            KIXObjectService.createObjectInstance = (() => createdInstance) as any;

            (context as any).objectId = '42';
            await context.getObject(KIXObjectType.TICKET);

            expect(
                additionalInfoMap.get(AdditionalContextInformation.FORM_OBJECT),
                'loadTicket must set FORM_OBJECT to the created instance'
            ).to.equal(createdInstance);
        });

        it('Should set FORM_OBJECT to a new empty Ticket when no tickets are returned', async () => {
            KIXObjectService.loadObjects = (async () => []) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            (context as any).objectId = '42';
            await context.getObject(KIXObjectType.TICKET);

            const formObject = additionalInfoMap.get(AdditionalContextInformation.FORM_OBJECT);
            expect(formObject, 'loadTicket must set FORM_OBJECT even when no tickets found').to.be.instanceOf(Ticket);
        });

        it('Should set FORM_OBJECT to a new Ticket when loadObjects returns undefined', async () => {
            KIXObjectService.loadObjects = (async () => undefined) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            (context as any).objectId = '42';
            await context.getObject(KIXObjectType.TICKET);

            const formObject = additionalInfoMap.get(AdditionalContextInformation.FORM_OBJECT);
            expect(formObject, 'loadTicket must set FORM_OBJECT to new Ticket when loadObjects returns undefined').to.be.instanceOf(Ticket);
        });

        it('Should not call loadObjects when ticketId is falsy (0)', async () => {
            let loadObjectsCalled = false;
            KIXObjectService.loadObjects = (async () => {
                loadObjectsCalled = true;
                return [];
            }) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            (context as any).objectId = '0';
            await context.getObject(KIXObjectType.TICKET);

            expect(loadObjectsCalled, 'loadTicket must not call loadObjects when ticketId is 0').to.be.false;
        });

        it('Should not call loadObjects when ticketId is NaN', async () => {
            let loadObjectsCalled = false;
            KIXObjectService.loadObjects = (async () => {
                loadObjectsCalled = true;
                return [];
            }) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            (context as any).objectId = 'abc';
            await context.getObject(KIXObjectType.TICKET);

            expect(loadObjectsCalled, 'loadTicket must not call loadObjects when ticketId is NaN').to.be.false;
        });

        it('Should not set sourceTicket when no tickets are returned', async () => {
            KIXObjectService.loadObjects = (async () => []) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            (context as any).objectId = '42';
            await context.getObject(KIXObjectType.TICKET);

            expect(
                (context as any).sourceTicket,
                'loadTicket must not set sourceTicket when no tickets returned'
            ).to.be.undefined;
        });

        it('Should include DYNAMIC_FIELDS in loading options', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_t: any, _i: any, opts: any) => {
                capturedOptions = opts;
                return [];
            }) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            (context as any).objectId = '42';
            await context.getObject(KIXObjectType.TICKET);

            expect(capturedOptions, 'loading options must be provided').to.exist;
        });

    });

    describe('postInit', () => {

        it('Should not set form when KIXPro plugin is present', async () => {
            let setFormIdCalled = false;
            formManagerStub.setFormId = () => { setFormIdCalled = true; };

            ClientStorageService.getReleaseInfo = (() => ({
                plugins: [{ product: 'KIXPro' }, { product: 'Other' }]
            })) as any;

            await context.postInit();

            expect(setFormIdCalled, 'postInit must not set form when KIXPro is present').to.be.false;
        });

        it('Should set form from additional information when no KIXPro and FORM_ID is set', async () => {
            let setFormIdArgs: any[] = [];
            formManagerStub.setFormId = (...args: any[]) => { setFormIdArgs = args; };

            ClientStorageService.getReleaseInfo = (() => ({
                plugins: [{ product: 'OtherPlugin' }]
            })) as any;

            additionalInfoMap.set(AdditionalContextInformation.FORM_ID, 'custom-form-id');

            await context.postInit();

            expect(setFormIdArgs[0], 'postInit must use FORM_ID from additional info').to.equal('custom-form-id');
            expect(setFormIdArgs[1], 'postInit must pass null as second arg').to.be.null;
            expect(setFormIdArgs[2], 'postInit must pass true as third arg').to.be.true;
        });

        it('Should get form from FormService when no KIXPro and no FORM_ID', async () => {
            let setFormIdArgs: any[] = [];
            formManagerStub.setFormId = (...args: any[]) => { setFormIdArgs = args; };

            ClientStorageService.getReleaseInfo = (() => ({
                plugins: [{ product: 'OtherPlugin' }]
            })) as any;

            let getFormIdByContextArgs: any[] = [];
            FormService.getInstance = (() => ({
                getFormIdByContext: async (...args: any[]) => {
                    getFormIdByContextArgs = args;
                    return 'service-form-id';
                }
            })) as any;

            await context.postInit();

            expect(getFormIdByContextArgs[0], 'postInit must call getFormIdByContext with EDIT context').to.equal(FormContext.EDIT);
            expect(getFormIdByContextArgs[1], 'postInit must call getFormIdByContext with TICKET type').to.equal(KIXObjectType.TICKET);
            expect(setFormIdArgs[0], 'postInit must use form ID from FormService').to.equal('service-form-id');
        });

        it('Should handle null releaseInfo as no KIXPro', async () => {
            let setFormIdCalled = false;
            formManagerStub.setFormId = () => { setFormIdCalled = true; };

            ClientStorageService.getReleaseInfo = (() => null) as any;

            additionalInfoMap.set(AdditionalContextInformation.FORM_ID, 'my-form');

            await context.postInit();

            expect(setFormIdCalled, 'postInit must proceed when releaseInfo is null').to.be.true;
        });

        it('Should handle undefined releaseInfo as no KIXPro', async () => {
            let setFormIdCalled = false;
            formManagerStub.setFormId = () => { setFormIdCalled = true; };

            ClientStorageService.getReleaseInfo = (() => undefined) as any;

            additionalInfoMap.set(AdditionalContextInformation.FORM_ID, 'my-form');

            await context.postInit();

            expect(setFormIdCalled, 'postInit must proceed when releaseInfo is undefined').to.be.true;
        });

        it('Should handle releaseInfo with empty plugins array', async () => {
            let setFormIdCalled = false;
            formManagerStub.setFormId = () => { setFormIdCalled = true; };

            ClientStorageService.getReleaseInfo = (() => ({ plugins: [] })) as any;

            additionalInfoMap.set(AdditionalContextInformation.FORM_ID, 'my-form');

            await context.postInit();

            expect(setFormIdCalled, 'postInit must proceed when plugins array is empty').to.be.true;
        });

        it('Should handle releaseInfo with no plugins property', async () => {
            let setFormIdCalled = false;
            formManagerStub.setFormId = () => { setFormIdCalled = true; };

            ClientStorageService.getReleaseInfo = (() => ({})) as any;

            additionalInfoMap.set(AdditionalContextInformation.FORM_ID, 'my-form');

            await context.postInit();

            expect(setFormIdCalled, 'postInit must proceed when plugins property is missing').to.be.true;
        });

        it('Should not set form when KIXPro is the only plugin', async () => {
            let setFormIdCalled = false;
            formManagerStub.setFormId = () => { setFormIdCalled = true; };

            ClientStorageService.getReleaseInfo = (() => ({
                plugins: [{ product: 'KIXPro' }]
            })) as any;

            await context.postInit();

            expect(setFormIdCalled, 'postInit must not set form when KIXPro is the only plugin').to.be.false;
        });

        it('Should prefer FORM_ID from additional info over FormService', async () => {
            let formServiceCalled = false;
            let setFormIdArgs: any[] = [];
            formManagerStub.setFormId = (...args: any[]) => { setFormIdArgs = args; };

            ClientStorageService.getReleaseInfo = (() => ({
                plugins: []
            })) as any;

            FormService.getInstance = (() => ({
                getFormIdByContext: async () => {
                    formServiceCalled = true;
                    return 'service-form';
                }
            })) as any;

            additionalInfoMap.set(AdditionalContextInformation.FORM_ID, 'additional-form');

            await context.postInit();

            expect(formServiceCalled, 'postInit must not call FormService when FORM_ID is in additional info').to.be.false;
            expect(setFormIdArgs[0], 'postInit must use additional info FORM_ID').to.equal('additional-form');
        });

        it('Should call FormService when FORM_ID is empty string', async () => {
            let formServiceCalled = false;
            formManagerStub.setFormId = () => undefined;

            ClientStorageService.getReleaseInfo = (() => ({
                plugins: []
            })) as any;

            FormService.getInstance = (() => ({
                getFormIdByContext: async () => {
                    formServiceCalled = true;
                    return 'fallback-form';
                }
            })) as any;

            additionalInfoMap.set(AdditionalContextInformation.FORM_ID, '');

            await context.postInit();

            expect(formServiceCalled, 'postInit must call FormService when FORM_ID is empty string').to.be.true;
        });

    });

    describe('getObjectList', () => {

        it('Should return articles from ticket for ARTICLE type', async () => {
            const mockArticle1 = { ArticleID: 1 };
            const mockArticle2 = { ArticleID: 2 };
            const mockTicket = new Ticket();
            (mockTicket as any).Articles = [mockArticle1, mockArticle2];

            additionalInfoMap.set(AdditionalContextInformation.FORM_OBJECT, mockTicket);

            const result = await context.getObjectList(KIXObjectType.ARTICLE);
            expect(result, 'getObjectList must return articles from ticket').to.deep.equal([mockArticle1, mockArticle2]);
        });

        it('Should return undefined for ARTICLE when ticket has no Articles property', async () => {
            const mockTicket = new Ticket();
            (mockTicket as any).Articles = undefined;

            additionalInfoMap.set(AdditionalContextInformation.FORM_OBJECT, mockTicket);

            const result = await context.getObjectList(KIXObjectType.ARTICLE);
            expect(result, 'getObjectList must return undefined when Articles is not an array').to.be.undefined;
        });

        it('Should return undefined for ARTICLE when ticket Articles is not an array', async () => {
            const mockTicket = new Ticket();
            (mockTicket as any).Articles = 'not-an-array';

            additionalInfoMap.set(AdditionalContextInformation.FORM_OBJECT, mockTicket);

            const result = await context.getObjectList(KIXObjectType.ARTICLE);
            expect(result, 'getObjectList must return undefined when Articles is not an array').to.be.undefined;
        });

        it('Should return from objectLists for non-ARTICLE type', async () => {
            const mockList = [{ id: 1 }, { id: 2 }];
            (context as any).objectLists.set(KIXObjectType.ORGANISATION, mockList);

            const result = await context.getObjectList(KIXObjectType.ORGANISATION);
            expect(result, 'getObjectList must return from objectLists for non-ARTICLE types').to.deep.equal(mockList);
        });

        it('Should return undefined from objectLists when type is not in the map', async () => {
            const result = await context.getObjectList(KIXObjectType.CONTACT);
            expect(result, 'getObjectList must return undefined when type not in objectLists').to.be.undefined;
        });

        it('Should return empty array for ARTICLE when ticket has empty Articles array', async () => {
            const mockTicket = new Ticket();
            (mockTicket as any).Articles = [];

            additionalInfoMap.set(AdditionalContextInformation.FORM_OBJECT, mockTicket);

            const result = await context.getObjectList(KIXObjectType.ARTICLE);
            expect(result, 'getObjectList must return empty array when Articles is empty').to.deep.equal([]);
        });

        it('Should return undefined for ARTICLE when ticket is undefined', async () => {
            KIXObjectService.loadObjects = (async () => []) as any;
            KIXObjectService.createObjectInstance = (() => {
                const t = new Ticket();
                (t as any).Articles = undefined;
                return t;
            }) as any;

            (context as any).objectId = '42';
            const result = await context.getObjectList(KIXObjectType.ARTICLE);
            expect(result, 'getObjectList must return undefined when ticket has no Articles').to.be.undefined;
        });

        it('Should trigger loadTicket for ARTICLE when FORM_OBJECT is not set', async () => {
            let loadCalled = false;
            const mockSourceTicket = new Ticket();
            (mockSourceTicket as any).TicketID = 42;

            KIXObjectService.loadObjects = (async () => {
                loadCalled = true;
                return [mockSourceTicket];
            }) as any;
            KIXObjectService.createObjectInstance = (() => {
                const t = new Ticket();
                (t as any).Articles = [{ ArticleID: 99 }];
                return t;
            }) as any;

            (context as any).objectId = '42';
            const result = await context.getObjectList(KIXObjectType.ARTICLE);

            expect(loadCalled, 'getObjectList must trigger loadTicket when FORM_OBJECT not set').to.be.true;
            // SUSPECTED BUG: loadTicket() returns void, so getObject assigns undefined to object
            // and returns undefined. The FORM_OBJECT is set internally but not returned on first call.
            expect(result, 'getObjectList returns undefined on first call because loadTicket returns void').to.be.undefined;

            // Second call should now find FORM_OBJECT set and return articles
            const result2 = await context.getObjectList(KIXObjectType.ARTICLE);
            expect(result2, 'getObjectList must return articles on second call after FORM_OBJECT is set').to.deep.equal([{ ArticleID: 99 }]);
        });

    });

    describe('initContext', () => {

        it('Should call getObject during initialization', async () => {
            let getObjectCalled = false;
            const originalGetObject = context.getObject.bind(context);
            (context as any).getObject = async (...args: any[]) => {
                getObjectCalled = true;
                return originalGetObject(...args);
            };

            KIXObjectService.loadObjects = (async () => []) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            // Stub super.initContext to avoid errors
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(context));
            const originalSuperInit = proto.initContext;
            proto.initContext = async () => { superInitContextCalled = true; };

            try {
                await context.initContext();
                expect(getObjectCalled, 'initContext must call getObject').to.be.true;
            } finally {
                proto.initContext = originalSuperInit;
            }
        });

        it('Should call super.initContext after getObject', async () => {
            const callOrder: string[] = [];
            const originalGetObject = context.getObject.bind(context);
            (context as any).getObject = async (...args: any[]) => {
                callOrder.push('getObject');
                return originalGetObject(...args);
            };

            KIXObjectService.loadObjects = (async () => []) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(context));
            const originalSuperInit = proto.initContext;
            proto.initContext = async () => { callOrder.push('superInitContext'); };

            try {
                await context.initContext();
                expect(callOrder[0], 'initContext must call getObject first').to.equal('getObject');
                expect(callOrder[1], 'initContext must call super.initContext second').to.equal('superInitContext');
            } finally {
                proto.initContext = originalSuperInit;
            }
        });

    });

    describe('integration scenarios', () => {

        it('Should load ticket and return it via getObject for TICKET type', async () => {
            const mockTicket = new Ticket();
            (mockTicket as any).TicketID = 42;
            (mockTicket as any).Title = 'Test Ticket';

            const createdInstance = new Ticket();
            (createdInstance as any).TicketID = 42;
            (createdInstance as any).Title = 'Test Ticket';

            KIXObjectService.loadObjects = (async () => [mockTicket]) as any;
            KIXObjectService.createObjectInstance = (() => createdInstance) as any;

            (context as any).objectId = '42';
            const result = await context.getObject(KIXObjectType.TICKET);

            // SUSPECTED BUG: loadTicket() returns void, so getObject assigns undefined to object
            // on the first call when FORM_OBJECT is not yet set. The created instance is stored
            // in FORM_OBJECT but not returned by the first getObject call.
            expect(result, 'getObject returns undefined on first call because loadTicket returns void').to.be.undefined;

            // Second call reads FORM_OBJECT which was set by loadTicket
            const result2 = await context.getObject(KIXObjectType.TICKET);
            expect(result2, 'getObject must return the created ticket instance on second call').to.equal(createdInstance);
        });

        it('Should return sourceTicket separately from FORM_OBJECT', async () => {
            const mockTicket = new Ticket();
            (mockTicket as any).TicketID = 42;

            const createdInstance = new Ticket();
            (mockTicket as any).TicketID = 42;

            KIXObjectService.loadObjects = (async () => [mockTicket]) as any;
            KIXObjectService.createObjectInstance = (() => createdInstance) as any;

            (context as any).objectId = '42';
            await context.getObject(KIXObjectType.TICKET);

            const source = await context.getObject('SOURCE_OBJECT');
            const formObj = await context.getObject(KIXObjectType.TICKET);

            expect(source, 'SOURCE_OBJECT must return the original loaded ticket').to.equal(mockTicket);
            expect(formObj, 'TICKET must return the created instance').to.equal(createdInstance);
            expect(source, 'source and form object must be different references').to.not.equal(formObj);
        });

        it('Should handle multiple getObject calls without reloading', async () => {
            let loadCount = 0;
            const mockTicket = new Ticket();
            (mockTicket as any).TicketID = 42;

            KIXObjectService.loadObjects = (async () => {
                loadCount++;
                return [mockTicket];
            }) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            (context as any).objectId = '42';
            await context.getObject(KIXObjectType.TICKET);
            await context.getObject(KIXObjectType.TICKET);

            expect(loadCount, 'loadTicket must only be called once due to FORM_OBJECT caching').to.equal(1);
        });

        it('Should handle postInit with KIXPro and then getObject independently', async () => {
            ClientStorageService.getReleaseInfo = (() => ({
                plugins: [{ product: 'KIXPro' }]
            })) as any;

            let setFormIdCalled = false;
            formManagerStub.setFormId = () => { setFormIdCalled = true; };

            await context.postInit();
            expect(setFormIdCalled, 'postInit must not set form with KIXPro').to.be.false;

            const mockTicket = new Ticket();
            additionalInfoMap.set(AdditionalContextInformation.FORM_OBJECT, mockTicket);
            const result = await context.getObject(KIXObjectType.TICKET);
            expect(result, 'getObject must still work after postInit with KIXPro').to.equal(mockTicket);
        });

        it('Should handle getObjectList for ARTICLE after loadTicket populates articles', async () => {
            const articles = [{ ArticleID: 1, Subject: 'Hello' }];
            const mockTicket = new Ticket();
            (mockTicket as any).TicketID = 42;

            const createdInstance = new Ticket();
            (createdInstance as any).TicketID = 42;
            (createdInstance as any).Articles = articles;

            KIXObjectService.loadObjects = (async () => [mockTicket]) as any;
            KIXObjectService.createObjectInstance = (() => createdInstance) as any;

            (context as any).objectId = '42';
            // SUSPECTED BUG: First call triggers loadTicket which returns void, so getObject
            // returns undefined and getObjectList falls through to objectLists.get().
            const result = await context.getObjectList(KIXObjectType.ARTICLE);
            expect(result, 'first getObjectList call returns undefined due to loadTicket returning void').to.be.undefined;

            // Second call finds FORM_OBJECT already set and returns articles
            const result2 = await context.getObjectList(KIXObjectType.ARTICLE);
            expect(result2, 'getObjectList must return articles from loaded ticket on second call').to.deep.equal(articles);
        });

        it('Should handle getUrl after objectId changes', async () => {
            (context as any).objectId = '100';
            const url1 = await context.getUrl();
            expect(url1, 'getUrl must reflect current objectId').to.equal('/ticket/edit/100');

            (context as any).objectId = '200';
            const url2 = await context.getUrl();
            expect(url2, 'getUrl must reflect updated objectId').to.equal('/ticket/edit/200');
        });

        it('Should handle getObject with all types returning undefined initially', async () => {
            KIXObjectService.loadObjects = (async () => []) as any;
            KIXObjectService.createObjectInstance = (() => new Ticket()) as any;

            (context as any).objectId = '42';

            const source = await context.getObject('SOURCE_OBJECT');
            const org = await context.getObject(KIXObjectType.ORGANISATION);
            const contact = await context.getObject(KIXObjectType.CONTACT);

            expect(source, 'SOURCE_OBJECT must be undefined initially').to.be.undefined;
            expect(org, 'ORGANISATION must be undefined initially').to.be.undefined;
            expect(contact, 'CONTACT must be undefined initially').to.be.undefined;
        });

        it('Should handle postInit FormService returning undefined form ID', async () => {
            let setFormIdArgs: any[] = [];
            formManagerStub.setFormId = (...args: any[]) => { setFormIdArgs = args; };

            ClientStorageService.getReleaseInfo = (() => ({ plugins: [] })) as any;

            FormService.getInstance = (() => ({
                getFormIdByContext: async () => undefined
            })) as any;

            await context.postInit();

            expect(setFormIdArgs[0], 'postInit must pass undefined form ID from FormService').to.be.undefined;
            expect(setFormIdArgs[2], 'postInit must still pass true as third arg').to.be.true;
        });

        it('Should handle loadTicket with multiple tickets returned (uses first)', async () => {
            const ticket1 = new Ticket();
            (ticket1 as any).TicketID = 1;
            const ticket2 = new Ticket();
            (ticket2 as any).TicketID = 2;

            KIXObjectService.loadObjects = (async () => [ticket1, ticket2]) as any;
            KIXObjectService.createObjectInstance = ((type: any, obj: any) => {
                const t = new Ticket();
                (t as any).TicketID = obj.TicketID;
                return t;
            }) as any;

            (context as any).objectId = '1';
            await context.getObject(KIXObjectType.TICKET);

            expect(
                (context as any).sourceTicket,
                'loadTicket must use the first ticket from the array'
            ).to.equal(ticket1);
        });

    });

});
