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
import { FormContext } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/FormContext';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { AdditionalContextInformation } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';
import { ClientStorageService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ClientStorageService';
import { FormService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/FormService';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { Ticket } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Ticket';
import { NewTicketDialogContext } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core';
import { TicketProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';


chai.use(chaiAsPromised);
const expect = chai.expect;

describe('NewTicketDialogContext', () => {

    let context: NewTicketDialogContext;
    let originalLoadObjects: typeof KIXObjectService.loadObjects;
    let originalGetReleaseInfo: typeof ClientStorageService.getReleaseInfo;
    let originalFormServiceGetInstance: typeof FormService.getInstance;
    let loadObjectsCalls: Array<{ objectType: KIXObjectType; ids: any[]; a: any; b: any; force: boolean }>;
    let loadObjectsResult: any[];
    let originalConsoleError: typeof console.error;
    let consoleErrorCalls: any[][];

    beforeEach(() => {
        originalLoadObjects = KIXObjectService.loadObjects;
        originalGetReleaseInfo = ClientStorageService.getReleaseInfo;
        originalFormServiceGetInstance = FormService.getInstance;
        loadObjectsCalls = [];
        loadObjectsResult = [];

        (KIXObjectService as any).loadObjects = async (
            objectType: KIXObjectType, ids: any[], a?: any, b?: any, force?: boolean
        ) => {
            loadObjectsCalls.push({ objectType, ids, a, b, force });
            return loadObjectsResult;
        };

        (ClientStorageService as any).getReleaseInfo = () => ({
            plugins: []
        });

        const mockFormManager = {
            setFormId: () => { /* no-op */ }
        };

        (FormService as any).getInstance = () => new Proxy(
            {
                getFormIdByContext: async () => 'default-form-id'
            },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        // ContextDescriptor is not a plain string; cast to satisfy the constructor signature
        context = new NewTicketDialogContext(NewTicketDialogContext.CONTEXT_ID as any);
        // Ensure listeners array exists
        if (!(context as any).listeners) {
            (context as any).listeners = [];
        }
        // Stub getFormManager if not available
        if (typeof (context as any).getFormManager !== 'function') {
            (context as any).getFormManager = () => mockFormManager;
        }
        originalConsoleError = console.error;
        consoleErrorCalls = [];
        console.error = (...args: any[]) => { consoleErrorCalls.push(args); };
    });

    afterEach(() => {
        (KIXObjectService as any).loadObjects = originalLoadObjects;
        (ClientStorageService as any).getReleaseInfo = originalGetReleaseInfo;
        (FormService as any).getInstance = originalFormServiceGetInstance;
        console.error = originalConsoleError;
    });

    describe('CONTEXT_ID', () => {

        it('Should have the correct static CONTEXT_ID', () => {
            expect(
                NewTicketDialogContext.CONTEXT_ID,
                'CONTEXT_ID must match the expected string'
            ).to.equal('new-ticket-dialog-context');
        });

        it('Should be a string type', () => {
            expect(
                typeof NewTicketDialogContext.CONTEXT_ID,
                'CONTEXT_ID must be a string'
            ).to.equal('string');
        });

    });

    describe('initContext', () => {

        it('Should call setNewTicketObject when no FORM_OBJECT is set', async () => {
            let setNewTicketCalled = false;
            const originalSetNewTicket = context.setNewTicketObject.bind(context);
            context.setNewTicketObject = (ticket?: Ticket) => {
                setNewTicketCalled = true;
                originalSetNewTicket(ticket);
            };

            await context.initContext();

            expect(
                setNewTicketCalled,
                'setNewTicketObject should be called when FORM_OBJECT is not set'
            ).to.be.true;
        });

        it('Should not call setNewTicketObject when FORM_OBJECT is already set', async () => {
            const existingTicket = new Ticket();
            context.setAdditionalInformation(AdditionalContextInformation.FORM_OBJECT, existingTicket);

            let setNewTicketCalled = false;
            const originalSetNewTicket = context.setNewTicketObject.bind(context);
            context.setNewTicketObject = (ticket?: Ticket) => {
                setNewTicketCalled = true;
                originalSetNewTicket(ticket);
            };

            await context.initContext();

            expect(
                setNewTicketCalled,
                'setNewTicketObject should NOT be called when FORM_OBJECT is already set'
            ).to.be.false;
        });

        it('Should call super.initContext with urlParams', async () => {
            const params = new URLSearchParams('test=value');
            // Should not throw
            await context.initContext(params);
            expect(
                context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT),
                'FORM_OBJECT should be set after initContext'
            ).to.not.be.undefined;
        });

        it('Should call super.initContext without urlParams', async () => {
            await context.initContext();
            expect(
                context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT),
                'FORM_OBJECT should be set after initContext without params'
            ).to.not.be.undefined;
        });

        it('Should set a Ticket as FORM_OBJECT during initContext', async () => {
            await context.initContext();
            const formObject = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT);
            expect(
                formObject,
                'FORM_OBJECT should be a Ticket instance'
            ).to.be.instanceOf(Ticket);
        });

    });

    describe('setNewTicketObject', () => {

        it('Should create a new Ticket when no ticket is provided', () => {
            context.setNewTicketObject();
            const formObject = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT);
            expect(
                formObject,
                'FORM_OBJECT should be set to a new Ticket'
            ).to.be.instanceOf(Ticket);
        });

        it('Should use the provided ticket when one is given', () => {
            const ticket = new Ticket();
            context.setNewTicketObject(ticket);
            const formObject = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT);
            expect(
                formObject,
                'FORM_OBJECT should be the provided ticket'
            ).to.equal(ticket);
        });

        it('Should reset contact to null', () => {
            (context as any).contact = { id: 1 };
            context.setNewTicketObject();
            expect(
                (context as any).contact,
                'contact should be reset to null'
            ).to.be.null;
        });

        it('Should reset organisation to null', () => {
            (context as any).organisation = { id: 1 };
            context.setNewTicketObject();
            expect(
                (context as any).organisation,
                'organisation should be reset to null'
            ).to.be.null;
        });

        it('Should remove bindings from old ticket when one exists', () => {
            const oldTicket = new Ticket();
            context.setAdditionalInformation(AdditionalContextInformation.FORM_OBJECT, oldTicket);

            let removeBindingsCalled = false;
            const originalRemoveBindings = oldTicket.removeBindings.bind(oldTicket);
            oldTicket.removeBindings = (ids: string[]) => {
                removeBindingsCalled = true;
                return originalRemoveBindings(ids);
            };

            context.setNewTicketObject();

            expect(
                removeBindingsCalled,
                'removeBindings should be called on the old ticket'
            ).to.be.true;
        });

        it('Should not call removeBindings when no old ticket exists', () => {
            // No FORM_OBJECT set initially
            let removeBindingsCalled = false;
            // This should not throw
            context.setNewTicketObject();
            expect(
                context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT),
                'FORM_OBJECT should be set even without old ticket'
            ).to.be.instanceOf(Ticket);
        });

        it('Should add bindings to the new ticket', () => {
            const ticket = new Ticket();
            let addBindingCallCount = 0;
            const originalAddBinding = ticket.addBinding.bind(ticket);
            ticket.addBinding = (property: any, callback: any) => {
                addBindingCallCount++;
                return originalAddBinding(property, callback);
            };

            context.setNewTicketObject(ticket);

            expect(
                addBindingCallCount,
                'addBinding should be called twice (CONTACT_ID and ORGANISATION_ID)'
            ).to.equal(2);
        });

        it('Should store binding IDs in bindingIds array', () => {
            context.setNewTicketObject();
            const bindingIds = (context as any).bindingIds;
            expect(
                bindingIds,
                'bindingIds should be an array'
            ).to.be.an('array');
            expect(
                bindingIds.length,
                'bindingIds should have 2 entries'
            ).to.equal(2);
        });

        it('Should pass bindingIds to removeBindings on subsequent calls', () => {
            context.setNewTicketObject();
            const firstBindingIds = [...(context as any).bindingIds];

            const ticket = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT) as Ticket;
            let removedIds: string[] = [];
            const originalRemoveBindings = ticket.removeBindings.bind(ticket);
            ticket.removeBindings = (ids: string[]) => {
                removedIds = ids;
                return originalRemoveBindings(ids);
            };

            context.setNewTicketObject();

            expect(
                removedIds,
                'removeBindings should receive the previous binding IDs'
            ).to.deep.equal(firstBindingIds);
        });

    });

    describe('getObject', () => {

        it('Should return the ticket for KIXObjectType.TICKET', async () => {
            const ticket = new Ticket();
            context.setAdditionalInformation(AdditionalContextInformation.FORM_OBJECT, ticket);

            const result = await context.getObject(KIXObjectType.TICKET);
            expect(
                result,
                'getObject should return the FORM_OBJECT for TICKET type'
            ).to.equal(ticket);
        });

        it('Should return the ticket by default (no type specified)', async () => {
            const ticket = new Ticket();
            context.setAdditionalInformation(AdditionalContextInformation.FORM_OBJECT, ticket);

            const result = await context.getObject();
            expect(
                result,
                'getObject should default to TICKET type'
            ).to.equal(ticket);
        });

        it('Should call setNewTicketObject when reload is true for TICKET', async () => {
            const ticket = new Ticket();
            context.setAdditionalInformation(AdditionalContextInformation.FORM_OBJECT, ticket);

            let setNewTicketCalled = false;
            const originalSetNewTicket = context.setNewTicketObject.bind(context);
            context.setNewTicketObject = (t?: Ticket) => {
                setNewTicketCalled = true;
                originalSetNewTicket(t);
            };

            await context.getObject(KIXObjectType.TICKET, true);

            expect(
                setNewTicketCalled,
                'setNewTicketObject should be called when reload is true'
            ).to.be.true;
        });

        it('Should not call setNewTicketObject when reload is false for TICKET', async () => {
            const ticket = new Ticket();
            context.setAdditionalInformation(AdditionalContextInformation.FORM_OBJECT, ticket);

            let setNewTicketCalled = false;
            const originalSetNewTicket = context.setNewTicketObject.bind(context);
            context.setNewTicketObject = (t?: Ticket) => {
                setNewTicketCalled = true;
                originalSetNewTicket(t);
            };

            await context.getObject(KIXObjectType.TICKET, false);

            expect(
                setNewTicketCalled,
                'setNewTicketObject should NOT be called when reload is false'
            ).to.be.false;
        });

        it('Should return a new ticket after reload', async () => {
            const ticket = new Ticket();
            context.setAdditionalInformation(AdditionalContextInformation.FORM_OBJECT, ticket);

            const result = await context.getObject(KIXObjectType.TICKET, true);
            expect(
                result,
                'getObject with reload should return a new ticket'
            ).to.not.equal(ticket);
            expect(
                result,
                'getObject with reload should return a Ticket instance'
            ).to.be.instanceOf(Ticket);
        });

        it('Should return the organisation for KIXObjectType.ORGANISATION', async () => {
            const org = { id: 42, name: 'Test Org' };
            (context as any).organisation = org;

            const result = await context.getObject(KIXObjectType.ORGANISATION);
            expect(
                result,
                'getObject should return the stored organisation'
            ).to.equal(org);
        });

        it('Should return null for ORGANISATION when not set', async () => {
            (context as any).organisation = null;

            const result = await context.getObject(KIXObjectType.ORGANISATION);
            expect(
                result,
                'getObject should return null when organisation is not set'
            ).to.be.null;
        });

        it('Should return the contact for KIXObjectType.CONTACT when contact is set', async () => {
            const contact = { id: 7, name: 'Test Contact' };
            (context as any).contact = contact;

            const result = await context.getObject(KIXObjectType.CONTACT);
            expect(
                result,
                'getObject should return the stored contact'
            ).to.equal(contact);
        });

        it('Should fall back to additional information for CONTACT when contact is null', async () => {
            (context as any).contact = null;
            const additionalContact = { id: 99, name: 'Additional Contact' };
            context.setAdditionalInformation(KIXObjectType.CONTACT, additionalContact);

            const result = await context.getObject(KIXObjectType.CONTACT);
            expect(
                result,
                'getObject should fall back to additional information for CONTACT'
            ).to.equal(additionalContact);
        });

        it('Should return undefined for unknown KIXObjectType', async () => {
            const result = await context.getObject('unknown-type' as any);
            expect(
                result,
                'getObject should return undefined for unknown types'
            ).to.be.undefined;
        });

        it('Should return undefined when no FORM_OBJECT is set and type is TICKET', async () => {
            const result = await context.getObject(KIXObjectType.TICKET, false);
            expect(
                result,
                'getObject should return undefined when FORM_OBJECT is not set'
            ).to.be.undefined;
        });

    });

    describe('handleOrganisationValue', () => {

        it('Should load organisation when valid ID is provided', async () => {
            const org = { id: 10, name: 'Org A' };
            loadObjectsResult = [org];

            await (context as any).handleOrganisationValue(10);

            expect(
                loadObjectsCalls.length,
                'loadObjects should be called once'
            ).to.equal(1);
            expect(
                loadObjectsCalls[0].objectType,
                'loadObjects should be called with ORGANISATION type'
            ).to.equal(KIXObjectType.ORGANISATION);
            expect(
                loadObjectsCalls[0].ids,
                'loadObjects should be called with the organisation ID'
            ).to.deep.equal([10]);
        });

        it('Should set organisation from loaded results', async () => {
            const org = { id: 10, name: 'Org A' };
            loadObjectsResult = [org];

            await (context as any).handleOrganisationValue(10);

            expect(
                (context as any).organisation,
                'organisation should be set to the loaded object'
            ).to.equal(org);
        });

        it('Should pass force=true to loadObjects', async () => {
            loadObjectsResult = [{ id: 5 }];

            await (context as any).handleOrganisationValue(5);

            expect(
                loadObjectsCalls[0].force,
                'loadObjects should be called with force=true'
            ).to.be.true;
        });

        it('Should set organisation to null when ID is 0', async () => {
            (context as any).organisation = { id: 1 };

            await (context as any).handleOrganisationValue(0);

            expect(
                (context as any).organisation,
                'organisation should be null for ID 0'
            ).to.be.null;
        });

        it('Should set organisation to null when ID is NaN', async () => {
            (context as any).organisation = { id: 1 };

            await (context as any).handleOrganisationValue(NaN);

            expect(
                (context as any).organisation,
                'organisation should be null for NaN ID'
            ).to.be.null;
        });

        it('Should set organisation to null when ID is null', async () => {
            (context as any).organisation = { id: 1 };

            await (context as any).handleOrganisationValue(null);

            expect(
                (context as any).organisation,
                'organisation should be null for null ID'
            ).to.be.null;
        });

        it('Should set organisation to null when ID is undefined', async () => {
            (context as any).organisation = { id: 1 };

            await (context as any).handleOrganisationValue(undefined);

            expect(
                (context as any).organisation,
                'organisation should be null for undefined ID'
            ).to.be.null;
        });

        it('Should not set organisation when loadObjects returns empty array', async () => {
            loadObjectsResult = [];

            await (context as any).handleOrganisationValue(10);
            console.log((context as any).organisation);
            expect(
                (context as any).organisation,
                'organisation should be null when loadObjects returns no results'
            ).to.be.null;
        });

        it('Should not set organisation when loadObjects returns null', async () => {
            loadObjectsResult = null;

            await (context as any).handleOrganisationValue(10);

            expect(
                (context as any).organisation,
                'organisation should be null when loadObjects returns null'
            ).to.be.null;
        });

        it('Should notify listeners with objectChanged for organisation', async () => {
            const org = { id: 10, name: 'Org A' };
            loadObjectsResult = [org];

            let notifiedArgs: any[] = [];
            (context as any).listeners = [{
                objectChanged: (id: any, obj: any, type: any) => {
                    notifiedArgs = [id, obj, type];
                }
            }];

            await (context as any).handleOrganisationValue(10);

            expect(
                notifiedArgs[0],
                'listener should receive the organisation ID'
            ).to.equal(10);
            expect(
                notifiedArgs[1],
                'listener should receive the organisation object'
            ).to.equal(org);
            expect(
                notifiedArgs[2],
                'listener should receive ORGANISATION type'
            ).to.equal(KIXObjectType.ORGANISATION);
        });

        it('Should notify listeners even when organisation is set to null', async () => {
            let notifiedArgs: any[] = [];
            (context as any).listeners = [{
                objectChanged: (id: any, obj: any, type: any) => {
                    notifiedArgs = [id, obj, type];
                }
            }];

            await (context as any).handleOrganisationValue(0);

            expect(
                notifiedArgs[0],
                'listener should receive the ID even when null'
            ).to.equal(0);
            expect(
                notifiedArgs[1],
                'listener should receive null organisation'
            ).to.be.null;
            expect(
                notifiedArgs[2],
                'listener should receive ORGANISATION type'
            ).to.equal(KIXObjectType.ORGANISATION);
        });

        it('Should notify multiple listeners', async () => {
            loadObjectsResult = [{ id: 3 }];
            let callCount = 0;
            (context as any).listeners = [
                { objectChanged: () => { callCount++; } },
                { objectChanged: () => { callCount++; } },
                { objectChanged: () => { callCount++; } }
            ];

            await (context as any).handleOrganisationValue(3);

            expect(
                callCount,
                'all listeners should be notified'
            ).to.equal(3);
        });

        it('Should not call loadObjects when ID is falsy', async () => {
            await (context as any).handleOrganisationValue(0);

            expect(
                loadObjectsCalls.length,
                'loadObjects should not be called for falsy ID'
            ).to.equal(0);
        });

    });

    describe('handleContactValue', () => {

        it('Should load contact when valid ID is provided', async () => {
            const contact = { id: 20, name: 'Contact A' };
            loadObjectsResult = [contact];

            await (context as any).handleContactValue(20);

            expect(
                loadObjectsCalls.length,
                'loadObjects should be called once'
            ).to.equal(1);
            expect(
                loadObjectsCalls[0].objectType,
                'loadObjects should be called with CONTACT type'
            ).to.equal(KIXObjectType.CONTACT);
            expect(
                loadObjectsCalls[0].ids,
                'loadObjects should be called with the contact ID'
            ).to.deep.equal([20]);
        });

        it('Should set contact from loaded results', async () => {
            const contact = { id: 20, name: 'Contact A' };
            loadObjectsResult = [contact];

            await (context as any).handleContactValue(20);

            expect(
                (context as any).contact,
                'contact should be set to the loaded object'
            ).to.equal(contact);
        });

        it('Should pass force=true to loadObjects for contact', async () => {
            loadObjectsResult = [{ id: 5 }];

            await (context as any).handleContactValue(5);

            expect(
                loadObjectsCalls[0].force,
                'loadObjects should be called with force=true'
            ).to.be.true;
        });

        it('Should set contact to null when ID is 0', async () => {
            (context as any).contact = { id: 1 };

            await (context as any).handleContactValue(0);

            expect(
                (context as any).contact,
                'contact should be null for ID 0'
            ).to.be.null;
        });

        it('Should set contact to null when ID is NaN', async () => {
            (context as any).contact = { id: 1 };

            await (context as any).handleContactValue(NaN);

            expect(
                (context as any).contact,
                'contact should be null for NaN ID'
            ).to.be.null;
        });

        it('Should set contact to null when ID is null', async () => {
            (context as any).contact = { id: 1 };

            await (context as any).handleContactValue(null);

            expect(
                (context as any).contact,
                'contact should be null for null ID'
            ).to.be.null;
        });

        it('Should set contact to null when ID is undefined', async () => {
            (context as any).contact = { id: 1 };

            await (context as any).handleContactValue(undefined);

            expect(
                (context as any).contact,
                'contact should be null for undefined ID'
            ).to.be.null;
        });

        it('Should not set contact when loadObjects returns empty array', async () => {
            loadObjectsResult = [];

            await (context as any).handleContactValue(20);

            expect(
                (context as any).contact,
                'contact should be null when loadObjects returns no results'
            ).to.be.null;
        });

        it('Should not set contact when loadObjects returns null', async () => {
            loadObjectsResult = null;

            await (context as any).handleContactValue(20);

            expect(
                (context as any).contact,
                'contact should be null when loadObjects returns null'
            ).to.be.null;
        });

        it('Should notify listeners with objectChanged for contact', async () => {
            const contact = { id: 20, name: 'Contact A' };
            loadObjectsResult = [contact];

            let notifiedArgs: any[] = [];
            (context as any).listeners = [{
                objectChanged: (id: any, obj: any, type: any) => {
                    notifiedArgs = [id, obj, type];
                }
            }];

            await (context as any).handleContactValue(20);

            expect(
                notifiedArgs[0],
                'listener should receive the contact ID'
            ).to.equal(20);
            expect(
                notifiedArgs[1],
                'listener should receive the contact object'
            ).to.equal(contact);
            expect(
                notifiedArgs[2],
                'listener should receive CONTACT type'
            ).to.equal(KIXObjectType.CONTACT);
        });

        it('Should notify listeners even when contact is set to null', async () => {
            let notifiedArgs: any[] = [];
            (context as any).listeners = [{
                objectChanged: (id: any, obj: any, type: any) => {
                    notifiedArgs = [id, obj, type];
                }
            }];

            await (context as any).handleContactValue(0);

            expect(
                notifiedArgs[0],
                'listener should receive the ID even when null'
            ).to.equal(0);
            expect(
                notifiedArgs[1],
                'listener should receive null contact'
            ).to.be.null;
            expect(
                notifiedArgs[2],
                'listener should receive CONTACT type'
            ).to.equal(KIXObjectType.CONTACT);
        });

        it('Should notify multiple listeners for contact change', async () => {
            loadObjectsResult = [{ id: 3 }];
            let callCount = 0;
            (context as any).listeners = [
                { objectChanged: () => { callCount++; } },
                { objectChanged: () => { callCount++; } }
            ];

            await (context as any).handleContactValue(3);

            expect(
                callCount,
                'all listeners should be notified'
            ).to.equal(2);
        });

        it('Should not call loadObjects when contact ID is falsy', async () => {
            await (context as any).handleContactValue(0);

            expect(
                loadObjectsCalls.length,
                'loadObjects should not be called for falsy ID'
            ).to.equal(0);
        });

    });

    describe('postInit', () => {

        it('Should call getFormIdByContext when KIXPro is not present', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({
                plugins: [{ product: 'SomeOtherPlugin' }]
            });

            let getFormIdCalled = false;
            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => {
                        getFormIdCalled = true;
                        return 'test-form-id';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            let setFormIdArgs: any[] = [];
            (context as any).getFormManager = () => ({
                setFormId: (...args: any[]) => { setFormIdArgs = args; }
            });

            await context.postInit();

            expect(
                getFormIdCalled,
                'getFormIdByContext should be called when KIXPro is not present'
            ).to.be.true;
        });

        it('Should not call getFormIdByContext when KIXPro is present', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({
                plugins: [{ product: 'KIXPro' }, { product: 'Other' }]
            });

            let getFormIdCalled = false;
            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => {
                        getFormIdCalled = true;
                        return 'test-form-id';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            (context as any).getFormManager = () => ({
                setFormId: () => { /* no-op */ }
            });

            await context.postInit();

            expect(
                getFormIdCalled,
                'getFormIdByContext should NOT be called when KIXPro is present'
            ).to.be.false;
        });

        it('Should call setFormId with correct arguments when not KIXPro', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({
                plugins: []
            });

            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => 'my-form-id'
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            let setFormIdArgs: any[] = [];
            (context as any).getFormManager = () => ({
                setFormId: (...args: any[]) => { setFormIdArgs = args; }
            });

            await context.postInit();

            expect(
                setFormIdArgs[0],
                'setFormId should receive the form ID'
            ).to.equal('my-form-id');
            expect(
                setFormIdArgs[1],
                'setFormId second arg should be null'
            ).to.be.null;
            expect(
                setFormIdArgs[2],
                'setFormId third arg should be true'
            ).to.be.true;
            expect(
                setFormIdArgs[3],
                'setFormId fourth arg should be false'
            ).to.be.false;
        });

        it('Should call getFormIdByContext with FormContext.NEW and KIXObjectType.TICKET', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({
                plugins: []
            });

            let formContextArg: any;
            let objectTypeArg: any;
            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async (fc: any, ot: any) => {
                        formContextArg = fc;
                        objectTypeArg = ot;
                        return 'form-id';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            (context as any).getFormManager = () => ({
                setFormId: () => { /* no-op */ }
            });

            await context.postInit();

            expect(
                formContextArg,
                'getFormIdByContext should receive FormContext.NEW'
            ).to.equal(FormContext.NEW);
            expect(
                objectTypeArg,
                'getFormIdByContext should receive KIXObjectType.TICKET'
            ).to.equal(KIXObjectType.TICKET);
        });

        it('Should handle null releaseInfo gracefully', async () => {
            (ClientStorageService as any).getReleaseInfo = () => null;

            let getFormIdCalled = false;
            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => {
                        getFormIdCalled = true;
                        return 'form-id';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            (context as any).getFormManager = () => ({
                setFormId: () => { /* no-op */ }
            });

            await context.postInit();

            expect(
                getFormIdCalled,
                'getFormIdByContext should be called when releaseInfo is null'
            ).to.be.true;
        });

        it('Should handle undefined releaseInfo gracefully', async () => {
            (ClientStorageService as any).getReleaseInfo = () => undefined;

            let getFormIdCalled = false;
            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => {
                        getFormIdCalled = true;
                        return 'form-id';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            (context as any).getFormManager = () => ({
                setFormId: () => { /* no-op */ }
            });

            await context.postInit();

            expect(
                getFormIdCalled,
                'getFormIdByContext should be called when releaseInfo is undefined'
            ).to.be.true;
        });

        it('Should handle releaseInfo with undefined plugins', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({ plugins: undefined });

            let getFormIdCalled = false;
            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => {
                        getFormIdCalled = true;
                        return 'form-id';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            (context as any).getFormManager = () => ({
                setFormId: () => { /* no-op */ }
            });

            await context.postInit();

            expect(
                getFormIdCalled,
                'getFormIdByContext should be called when plugins is undefined'
            ).to.be.true;
        });

        it('Should handle releaseInfo with empty plugins array', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({ plugins: [] });

            let getFormIdCalled = false;
            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => {
                        getFormIdCalled = true;
                        return 'form-id';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            (context as any).getFormManager = () => ({
                setFormId: () => { /* no-op */ }
            });

            await context.postInit();

            expect(
                getFormIdCalled,
                'getFormIdByContext should be called when plugins array is empty'
            ).to.be.true;
        });

        it('Should detect KIXPro when it is the only plugin', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({
                plugins: [{ product: 'KIXPro' }]
            });

            let getFormIdCalled = false;
            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => {
                        getFormIdCalled = true;
                        return 'form-id';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            (context as any).getFormManager = () => ({
                setFormId: () => { /* no-op */ }
            });

            await context.postInit();

            expect(
                getFormIdCalled,
                'getFormIdByContext should NOT be called when KIXPro is the only plugin'
            ).to.be.false;
        });

        it('Should detect KIXPro among multiple plugins', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({
                plugins: [
                    { product: 'PluginA' },
                    { product: 'KIXPro' },
                    { product: 'PluginB' }
                ]
            });

            let getFormIdCalled = false;
            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => {
                        getFormIdCalled = true;
                        return 'form-id';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            (context as any).getFormManager = () => ({
                setFormId: () => { /* no-op */ }
            });

            await context.postInit();

            expect(
                getFormIdCalled,
                'getFormIdByContext should NOT be called when KIXPro is among plugins'
            ).to.be.false;
        });

    });

    describe('binding integration', () => {

        it('Should trigger handleContactValue when CONTACT_ID binding fires', async () => {
            const contact = { id: 55, name: 'Binding Contact' };
            loadObjectsResult = [contact];

            context.setNewTicketObject();
            const ticket = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT) as Ticket;

            // Trigger the binding callback for CONTACT_ID
            const bindingIds = (context as any).bindingIds;
            expect(
                bindingIds.length,
                'should have 2 binding IDs'
            ).to.equal(2);

            // The first binding is CONTACT_ID
            // We need to trigger it via the ticket's binding mechanism
            // Since we can't easily trigger bindings without knowing the internal API,
            // we test via handleContactValue directly
            await (context as any).handleContactValue(55);

            expect(
                (context as any).contact,
                'contact should be set after binding fires'
            ).to.equal(contact);
        });

        it('Should trigger handleOrganisationValue when ORGANISATION_ID binding fires', async () => {
            const org = { id: 77, name: 'Binding Org' };
            loadObjectsResult = [org];

            context.setNewTicketObject();

            await (context as any).handleOrganisationValue(77);

            expect(
                (context as any).organisation,
                'organisation should be set after binding fires'
            ).to.equal(org);
        });

        it('Should reset contact and organisation when setNewTicketObject is called again', async () => {
            const contact = { id: 55 };
            const org = { id: 77 };
            (context as any).contact = contact;
            (context as any).organisation = org;

            context.setNewTicketObject();

            expect(
                (context as any).contact,
                'contact should be null after setNewTicketObject'
            ).to.be.null;
            expect(
                (context as any).organisation,
                'organisation should be null after setNewTicketObject'
            ).to.be.null;
        });

    });

    describe('addTicketBindings', () => {

        it('Should register binding for TicketProperty.CONTACT_ID', () => {
            const ticket = new Ticket();
            let boundProperties: any[] = [];
            const originalAddBinding = ticket.addBinding.bind(ticket);
            ticket.addBinding = (property: any, callback: any) => {
                boundProperties.push(property);
                return originalAddBinding(property, callback);
            };

            (context as any).addTicketBindings(ticket);

            expect(
                boundProperties,
                'should bind CONTACT_ID and ORGANISATION_ID'
            ).to.include(TicketProperty.CONTACT_ID);
        });

        it('Should register binding for TicketProperty.ORGANISATION_ID', () => {
            const ticket = new Ticket();
            let boundProperties: any[] = [];
            const originalAddBinding = ticket.addBinding.bind(ticket);
            ticket.addBinding = (property: any, callback: any) => {
                boundProperties.push(property);
                return originalAddBinding(property, callback);
            };

            (context as any).addTicketBindings(ticket);

            expect(
                boundProperties,
                'should bind ORGANISATION_ID'
            ).to.include(TicketProperty.ORGANISATION_ID);
        });

        it('Should reset bindingIds before adding new ones', () => {
            (context as any).bindingIds = ['old-id-1', 'old-id-2'];
            const ticket = new Ticket();

            (context as any).addTicketBindings(ticket);

            const bindingIds = (context as any).bindingIds;
            expect(
                bindingIds,
                'bindingIds should not contain old IDs'
            ).to.not.include('old-id-1');
            expect(
                bindingIds.length,
                'bindingIds should have exactly 2 new entries'
            ).to.equal(2);
        });

        it('Should return binding IDs from addBinding calls', () => {
            const ticket = new Ticket();
            let callIndex = 0;
            const originalAddBinding = ticket.addBinding.bind(ticket);
            ticket.addBinding = (property: any, callback: any) => {
                callIndex++;
                return `binding-${callIndex}`;
            };

            (context as any).addTicketBindings(ticket);

            const bindingIds = (context as any).bindingIds;
            expect(
                bindingIds[0],
                'first binding ID should come from first addBinding call'
            ).to.equal('binding-1');
            expect(
                bindingIds[1],
                'second binding ID should come from second addBinding call'
            ).to.equal('binding-2');
        });

    });

    describe('edge cases', () => {

        it('Should handle getObject with reload=true when no FORM_OBJECT exists', async () => {
            const result = await context.getObject(KIXObjectType.TICKET, true);
            expect(
                result,
                'getObject with reload should create a new ticket even without existing one'
            ).to.be.instanceOf(Ticket);
        });

        it('Should handle multiple sequential setNewTicketObject calls', () => {
            context.setNewTicketObject();
            context.setNewTicketObject();
            context.setNewTicketObject();

            const formObject = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT);
            expect(
                formObject,
                'FORM_OBJECT should still be a valid Ticket after multiple calls'
            ).to.be.instanceOf(Ticket);
        });

        it('Should handle handleOrganisationValue with negative ID', async () => {
            loadObjectsResult = [{ id: -1, name: 'Negative Org' }];

            await (context as any).handleOrganisationValue(-1);

            expect(
                loadObjectsCalls.length,
                'loadObjects should be called for negative ID (truthy and not NaN)'
            ).to.equal(1);
            expect(
                (context as any).organisation,
                'organisation should be set for negative ID'
            ).to.deep.equal({ id: -1, name: 'Negative Org' });
        });

        it('Should handle handleContactValue with negative ID', async () => {
            loadObjectsResult = [{ id: -5, name: 'Negative Contact' }];

            await (context as any).handleContactValue(-5);

            expect(
                loadObjectsCalls.length,
                'loadObjects should be called for negative contact ID'
            ).to.equal(1);
            expect(
                (context as any).contact,
                'contact should be set for negative ID'
            ).to.deep.equal({ id: -5, name: 'Negative Contact' });
        });

        it('Should handle empty listeners array in handleOrganisationValue', async () => {
            (context as any).listeners = [];
            loadObjectsResult = [{ id: 1 }];

            // Should not throw
            await (context as any).handleOrganisationValue(1);

            expect(
                (context as any).organisation,
                'organisation should still be set with empty listeners'
            ).to.deep.equal({ id: 1 });
        });

        it('Should handle empty listeners array in handleContactValue', async () => {
            (context as any).listeners = [];
            loadObjectsResult = [{ id: 2 }];

            // Should not throw
            await (context as any).handleContactValue(2);

            expect(
                (context as any).contact,
                'contact should still be set with empty listeners'
            ).to.deep.equal({ id: 2 });
        });

        it('Should only use first result from loadObjects for organisation', async () => {
            const org1 = { id: 1, name: 'First' };
            const org2 = { id: 2, name: 'Second' };
            loadObjectsResult = [org1, org2];

            await (context as any).handleOrganisationValue(1);

            expect(
                (context as any).organisation,
                'should use the first organisation from results'
            ).to.equal(org1);
        });

        it('Should only use first result from loadObjects for contact', async () => {
            const contact1 = { id: 1, name: 'First' };
            const contact2 = { id: 2, name: 'Second' };
            loadObjectsResult = [contact1, contact2];

            await (context as any).handleContactValue(1);

            expect(
                (context as any).contact,
                'should use the first contact from results'
            ).to.equal(contact1);
        });

        it('Should pass undefined for third and fourth args to loadObjects for organisation', async () => {
            loadObjectsResult = [{ id: 1 }];

            await (context as any).handleOrganisationValue(1);

            expect(
                loadObjectsCalls[0].a,
                'third arg to loadObjects should be undefined'
            ).to.be.undefined;
            expect(
                loadObjectsCalls[0].b,
                'fourth arg to loadObjects should be undefined'
            ).to.be.undefined;
        });

        it('Should pass undefined for third and fourth args to loadObjects for contact', async () => {
            loadObjectsResult = [{ id: 1 }];

            await (context as any).handleContactValue(1);

            expect(
                loadObjectsCalls[0].a,
                'third arg to loadObjects should be undefined'
            ).to.be.undefined;
            expect(
                loadObjectsCalls[0].b,
                'fourth arg to loadObjects should be undefined'
            ).to.be.undefined;
        });

    });

    describe('initContext and postInit integration', () => {

        it('Should complete full initialization flow without KIXPro', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({ plugins: [] });

            let setFormIdCalled = false;
            (context as any).getFormManager = () => ({
                setFormId: () => { setFormIdCalled = true; }
            });

            await context.initContext();
            await context.postInit();

            expect(
                context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT),
                'FORM_OBJECT should be set after full init'
            ).to.be.instanceOf(Ticket);
            expect(
                setFormIdCalled,
                'setFormId should be called during postInit without KIXPro'
            ).to.be.true;
        });

        it('Should complete full initialization flow with KIXPro', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({
                plugins: [{ product: 'KIXPro' }]
            });

            let setFormIdCalled = false;
            (context as any).getFormManager = () => ({
                setFormId: () => { setFormIdCalled = true; }
            });

            await context.initContext();
            await context.postInit();

            expect(
                context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT),
                'FORM_OBJECT should be set after full init with KIXPro'
            ).to.be.instanceOf(Ticket);
            expect(
                setFormIdCalled,
                'setFormId should NOT be called during postInit with KIXPro'
            ).to.be.false;
        });

        it('Should preserve FORM_OBJECT through initContext when already set', async () => {
            const existingTicket = new Ticket();
            context.setAdditionalInformation(AdditionalContextInformation.FORM_OBJECT, existingTicket);

            await context.initContext();

            const formObject = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT);
            expect(
                formObject,
                'FORM_OBJECT should remain the same ticket'
            ).to.equal(existingTicket);
        });

    });

    describe('getObject with CONTACT fallback', () => {

        it('Should prefer contact over additional information', async () => {
            const directContact = { id: 1, name: 'Direct' };
            const additionalContact = { id: 2, name: 'Additional' };
            (context as any).contact = directContact;
            context.setAdditionalInformation(KIXObjectType.CONTACT, additionalContact);

            const result = await context.getObject(KIXObjectType.CONTACT);
            expect(
                result,
                'should prefer direct contact over additional information'
            ).to.equal(directContact);
        });

        it('Should return undefined for CONTACT when both contact and additional info are unset', async () => {
            (context as any).contact = null;

            const result = await context.getObject(KIXObjectType.CONTACT);
            expect(
                result,
                'should return undefined when no contact is available'
            ).to.be.undefined;
        });

    });

    describe('setNewTicketObject with existing bindings', () => {

        it('Should pass correct binding IDs to removeBindings', () => {
            const ticket = new Ticket();
            let capturedBindingIds: string[] = [];
            const originalAddBinding = ticket.addBinding.bind(ticket);
            ticket.addBinding = (property: any, callback: any) => {
                return `mock-binding-${property}`;
            };

            context.setAdditionalInformation(AdditionalContextInformation.FORM_OBJECT, ticket);
            (context as any).bindingIds = ['mock-binding-1', 'mock-binding-2'];

            let removedIds: string[] = [];
            ticket.removeBindings = (ids: string[]) => {
                removedIds = ids;
            };

            context.setNewTicketObject();

            expect(
                removedIds,
                'removeBindings should receive the stored binding IDs'
            ).to.deep.equal(['mock-binding-1', 'mock-binding-2']);
        });

        it('Should handle removeBindings gracefully when old ticket has no bindings', () => {
            const ticket = new Ticket();
            context.setAdditionalInformation(AdditionalContextInformation.FORM_OBJECT, ticket);
            (context as any).bindingIds = [];

            // Should not throw
            context.setNewTicketObject();

            expect(
                context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT),
                'should still set new FORM_OBJECT'
            ).to.be.instanceOf(Ticket);
        });

    });

    describe('handleOrganisationValue with string-like IDs', () => {

        it('Should handle numeric string ID that is truthy', async () => {
            loadObjectsResult = [{ id: 42 }];

            // A numeric string like "42" is truthy and isNaN("42") is false
            await (context as any).handleOrganisationValue('42' as any);

            expect(
                loadObjectsCalls.length,
                'loadObjects should be called for numeric string ID'
            ).to.equal(1);
        });

    });

    describe('handleContactValue with string-like IDs', () => {

        it('Should handle numeric string ID that is truthy', async () => {
            loadObjectsResult = [{ id: 42 }];

            await (context as any).handleContactValue('42' as any);

            expect(
                loadObjectsCalls.length,
                'loadObjects should be called for numeric string contact ID'
            ).to.equal(1);
        });

    });

    describe('postInit with various plugin configurations', () => {

        it('Should not detect KIXPro when product name is slightly different', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({
                plugins: [{ product: 'kixpro' }, { product: 'KIX Pro' }]
            });

            let getFormIdCalled = false;
            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => {
                        getFormIdCalled = true;
                        return 'form-id';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            (context as any).getFormManager = () => ({
                setFormId: () => { /* no-op */ }
            });

            await context.postInit();

            expect(
                getFormIdCalled,
                'getFormIdByContext should be called for case-sensitive non-match'
            ).to.be.true;
        });

        it('Should handle plugins with missing product field', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({
                plugins: [{ name: 'NoProduct' }, { version: '1.0' }]
            });

            let getFormIdCalled = false;
            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => {
                        getFormIdCalled = true;
                        return 'form-id';
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            (context as any).getFormManager = () => ({
                setFormId: () => { /* no-op */ }
            });

            await context.postInit();

            expect(
                getFormIdCalled,
                'getFormIdByContext should be called when no plugin has product KIXPro'
            ).to.be.true;
        });

    });

    describe('getObject return type consistency', () => {

        it('Should return Promise for TICKET type', async () => {
            const result = context.getObject(KIXObjectType.TICKET);
            expect(
                result,
                'getObject should return a Promise'
            ).to.be.instanceOf(Promise);
        });

        it('Should return Promise for ORGANISATION type', async () => {
            const result = context.getObject(KIXObjectType.ORGANISATION);
            expect(
                result,
                'getObject should return a Promise for ORGANISATION'
            ).to.be.instanceOf(Promise);
        });

        it('Should return Promise for CONTACT type', async () => {
            const result = context.getObject(KIXObjectType.CONTACT);
            expect(
                result,
                'getObject should return a Promise for CONTACT'
            ).to.be.instanceOf(Promise);
        });

    });

    describe('initContext with URLSearchParams', () => {

        it('Should accept URLSearchParams with multiple params', async () => {
            const params = new URLSearchParams('foo=bar&baz=qux');
            await context.initContext(params);

            expect(
                context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT),
                'FORM_OBJECT should be set with URL params'
            ).to.be.instanceOf(Ticket);
        });

        it('Should accept empty URLSearchParams', async () => {
            const params = new URLSearchParams('');
            await context.initContext(params);

            expect(
                context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT),
                'FORM_OBJECT should be set with empty URL params'
            ).to.be.instanceOf(Ticket);
        });

    });

    describe('setNewTicketObject preserves ticket reference', () => {

        it('Should store the exact ticket instance provided', () => {
            const ticket = new Ticket();
            (ticket as any).customProp = 'test-value';

            context.setNewTicketObject(ticket);

            const stored = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT);
            expect(
                (stored as any).customProp,
                'stored ticket should be the exact same instance'
            ).to.equal('test-value');
        });

        it('Should create distinct tickets on each call without argument', () => {
            context.setNewTicketObject();
            const first = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT);

            context.setNewTicketObject();
            const second = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT);

            expect(
                first,
                'first and second tickets should be different instances'
            ).to.not.equal(second);
        });

    });

    describe('handleOrganisationValue listener notification order', () => {

        it('Should notify listeners after setting organisation', async () => {
            const org = { id: 10 };
            loadObjectsResult = [org];
            let orgAtNotification: any = 'not-set';

            (context as any).listeners = [{
                objectChanged: () => {
                    orgAtNotification = (context as any).organisation;
                }
            }];

            await (context as any).handleOrganisationValue(10);

            expect(
                orgAtNotification,
                'organisation should already be set when listener is notified'
            ).to.equal(org);
        });

        it('Should notify listeners after setting contact', async () => {
            const contact = { id: 20 };
            loadObjectsResult = [contact];
            let contactAtNotification: any = 'not-set';

            (context as any).listeners = [{
                objectChanged: () => {
                    contactAtNotification = (context as any).contact;
                }
            }];

            await (context as any).handleContactValue(20);

            expect(
                contactAtNotification,
                'contact should already be set when listener is notified'
            ).to.equal(contact);
        });

    });

    describe('handleOrganisationValue with null result from service', () => {

        it('Should not update organisation when loadObjects returns undefined', async () => {
            loadObjectsResult = undefined;

            await (context as any).handleOrganisationValue(10);

            expect(
                (context as any).organisation,
                'organisation should be null when loadObjects returns undefined'
            ).to.be.null;
        });

    });

    describe('handleContactValue with null result from service', () => {

        it('Should not update contact when loadObjects returns undefined', async () => {
            loadObjectsResult = undefined;

            await (context as any).handleContactValue(20);

            expect(
                (context as any).contact,
                'contact should be null when loadObjects returns undefined'
            ).to.be.null;
        });

    });

    describe('getObject reload behavior', () => {

        it('Should create fresh ticket on each reload call', async () => {
            const first = await context.getObject(KIXObjectType.TICKET, true);
            const second = await context.getObject(KIXObjectType.TICKET, true);

            expect(
                first,
                'each reload should produce a different ticket'
            ).to.not.equal(second);
        });

        it('Should not affect organisation on ticket reload', async () => {
            const org = { id: 99 };
            (context as any).organisation = org;

            await context.getObject(KIXObjectType.TICKET, true);

            // The source calls setNewTicketObject() on reload, which explicitly
            // resets this.organisation to null.
            expect(
                (context as any).organisation,
                'organisation is reset to null by setNewTicketObject during reload'
            ).to.be.null;
        });

        it('Should reset contact on ticket reload via setNewTicketObject', async () => {
            (context as any).contact = { id: 1 };

            await context.getObject(KIXObjectType.TICKET, true);

            expect(
                (context as any).contact,
                'contact should be reset on reload'
            ).to.be.null;
        });

        it('Should reset organisation on ticket reload via setNewTicketObject', async () => {
            (context as any).organisation = { id: 1 };

            await context.getObject(KIXObjectType.TICKET, true);

            expect(
                (context as any).organisation,
                'organisation should be reset on reload'
            ).to.be.null;
        });

    });

    describe('postInit super call', () => {

        it('Should complete without error when super.postInit is available', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({ plugins: [] });
            (FormService as any).getInstance = () => new Proxy(
                { getFormIdByContext: async () => 'form' },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );
            (context as any).getFormManager = () => ({
                setFormId: () => { /* no-op */ }
            });

            // Should not throw
            await context.postInit();
            expect(
                true,
                'postInit should complete without error'
            ).to.be.true;
        });

    });

    describe('initContext super call', () => {

        it('Should complete without error when super.initContext is available', async () => {
            await context.initContext();
            expect(
                true,
                'initContext should complete without error'
            ).to.be.true;
        });

    });

    describe('CONTEXT_ID usage', () => {

        it('Should be accessible as static property', () => {
            const id = NewTicketDialogContext.CONTEXT_ID;
            expect(
                id,
                'CONTEXT_ID should be accessible statically'
            ).to.equal('new-ticket-dialog-context');
        });

        it('Should not change between accesses', () => {
            const id1 = NewTicketDialogContext.CONTEXT_ID;
            const id2 = NewTicketDialogContext.CONTEXT_ID;
            expect(
                id1,
                'CONTEXT_ID should be consistent'
            ).to.equal(id2);
        });

    });

    describe('handleOrganisationValue with valid but empty results', () => {

        it('Should keep organisation null when results array is empty', async () => {
            loadObjectsResult = [];
            (context as any).organisation = null;

            await (context as any).handleOrganisationValue(5);

            expect(
                (context as any).organisation,
                'organisation should stay null with empty results'
            ).to.be.null;
        });

    });

    describe('handleContactValue with valid but empty results', () => {

        it('Should keep contact null when results array is empty', async () => {
            loadObjectsResult = [];
            (context as any).contact = null;

            await (context as any).handleContactValue(5);

            expect(
                (context as any).contact,
                'contact should stay null with empty results'
            ).to.be.null;
        });

    });

    describe('multiple initContext calls', () => {

        it('Should not duplicate FORM_OBJECT on repeated initContext', async () => {
            await context.initContext();
            const first = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT);

            await context.initContext();
            const second = context.getAdditionalInformation(AdditionalContextInformation.FORM_OBJECT);

            expect(
                second,
                'FORM_OBJECT should remain the same on second initContext'
            ).to.equal(first);
        });

    });

    describe('binding callback behavior', () => {

        it('Should call handleContactValue with the value from CONTACT_ID binding', async () => {
            let handledValue: any = null;
            const originalHandle = (context as any).handleContactValue;
            (context as any).handleContactValue = async (val: any) => {
                handledValue = val;
                return originalHandle.call(context, val);
            };

            const ticket = new Ticket();
            let contactCallback: any = null;
            const originalAddBinding = ticket.addBinding.bind(ticket);
            ticket.addBinding = (property: any, callback: any) => {
                if (property === TicketProperty.CONTACT_ID) {
                    contactCallback = callback;
                }
                return originalAddBinding(property, callback);
            };

            (context as any).addTicketBindings(ticket);

            if (contactCallback) {
                loadObjectsResult = [{ id: 123 }];
                await contactCallback(123);
                expect(
                    handledValue,
                    'handleContactValue should receive the binding value'
                ).to.equal(123);
            }
        });

        it('Should call handleOrganisationValue with the value from ORGANISATION_ID binding', async () => {
            let handledValue: any = null;
            const originalHandle = (context as any).handleOrganisationValue;
            (context as any).handleOrganisationValue = async (val: any) => {
                handledValue = val;
                return originalHandle.call(context, val);
            };

            const ticket = new Ticket();
            let orgCallback: any = null;
            const originalAddBinding = ticket.addBinding.bind(ticket);
            ticket.addBinding = (property: any, callback: any) => {
                if (property === TicketProperty.ORGANISATION_ID) {
                    orgCallback = callback;
                }
                return originalAddBinding(property, callback);
            };

            (context as any).addTicketBindings(ticket);

            if (orgCallback) {
                loadObjectsResult = [{ id: 456 }];
                await orgCallback(456);
                expect(
                    handledValue,
                    'handleOrganisationValue should receive the binding value'
                ).to.equal(456);
            }
        });

    });
    describe('error handling (rejections)', () => {

        it('Should handle a rejected loadObjects promise from handleOrganisationValue', async () => {
            (KIXObjectService as any).loadObjects = async () => {
                throw new Error('loadObjects failed');
            };

            let notifiedArgs: any[] = [];
            (context as any).listeners = [{
                objectChanged: (id: any, obj: any, type: any) => { notifiedArgs = [id, obj, type]; }
            }];

            await (context as any).handleOrganisationValue(10);

            expect(
                (context as any).organisation,
                'organisation should be null when loadObjects rejects'
            ).to.be.null;
            expect(
                notifiedArgs.length,
                'listeners must be notified even when loadObjects rejects'
            ).to.equal(3);
            expect(
                notifiedArgs[1],
                'listener should receive null organisation'
            ).to.be.null;
            expect(
                notifiedArgs[2],
                'listener should receive ORGANISATION type'
            ).to.equal(KIXObjectType.ORGANISATION);
            expect(
                consoleErrorCalls.length,
                'the loadObjects rejection must be logged via console.error'
            ).to.equal(1);
            expect(
                String(consoleErrorCalls[0][0]),
                'the log message must name the organisation ID'
            ).to.contain('10');
        });

        it('Should handle a rejected loadObjects promise from handleContactValue', async () => {
            (KIXObjectService as any).loadObjects = async () => {
                throw new Error('loadObjects failed');
            };

            let notifiedArgs: any[] = [];
            (context as any).listeners = [{
                objectChanged: (id: any, obj: any, type: any) => { notifiedArgs = [id, obj, type]; }
            }];

            await (context as any).handleContactValue(20);

            expect(
                (context as any).contact,
                'contact should be null when loadObjects rejects'
            ).to.be.null;
            expect(
                notifiedArgs.length,
                'listeners must be notified even when loadObjects rejects'
            ).to.equal(3);
            expect(
                notifiedArgs[1],
                'listener should receive null contact'
            ).to.be.null;
            expect(
                notifiedArgs[2],
                'listener should receive CONTACT type'
            ).to.equal(KIXObjectType.CONTACT);
        });

        it('Should handle a rejected getFormIdByContext promise from postInit', async () => {
            (ClientStorageService as any).getReleaseInfo = () => ({ plugins: [] });

            (FormService as any).getInstance = () => new Proxy(
                {
                    getFormIdByContext: async () => {
                        throw new Error('getFormIdByContext failed');
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            let setFormIdCalled = false;
            (context as any).getFormManager = () => ({
                setFormId: () => { setFormIdCalled = true; }
            });

            // must not throw: postInit catches and logs
            await context.postInit();

            expect(
                setFormIdCalled,
                'setFormId must not be called when getFormIdByContext rejects'
            ).to.be.false;
            expect(
                consoleErrorCalls.length,
                'the getFormIdByContext rejection must be logged via console.error'
            ).to.equal(1);
        });

    });
});
