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

import { OrganisationObjectFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/form-values/OrganisationObjectFormValue';
import { KIXObjectType } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectLoadingOptions } from '../../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { OrganisationProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/customer/model/OrganisationProperty';
import { TicketProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';
import { TicketService } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/TicketService';
import { KIXObjectService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { OrganisationService } from '../../../../../../../../../frontend-applications/agent-portal/modules/customer/webapp/core/OrganisationService';
import { ContextService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { SortUtil } from '../../../../../../../../../frontend-applications/agent-portal/model/SortUtil';
import { DataType } from '../../../../../../../../../frontend-applications/agent-portal/model/DataType';
import { TimeoutTimer } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/TimeoutTimer';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Ticket / Webapp / Core / Form / FormValues / OrganisationObjectFormValue', () => {

    let originalGetTicketModuleConfiguration: typeof TicketService.getTicketModuleConfiguration;
    let originalLoadObjects: typeof KIXObjectService.loadObjects;
    let originalOrgServiceGetInstance: typeof OrganisationService.getInstance;
    let originalContextServiceGetInstance: typeof ContextService.getInstance;
    let originalSortObjects: typeof SortUtil.sortObjects;

    let mockConfig: any;
    let mockLoadObjectsResult: any[];
    let mockPrepareObjectTreeResult: any[];
    let mockContext: any;
    let sortCalls: any[];

    function createMockObjectValueMapper(overrides: any = {}): any {
        return {
            findFormValue: () => null,
            validateFormValue: () => Promise.resolve(),
            object: {
                addBinding: () => 'binding-1',
                removeBindings: () => undefined
            },
            objectFormHandler: null,
            ...overrides
        };
    }

    function createMockParent(overrides: any = {}): any {
        return {
            ...overrides
        };
    }

    function createMockTicket(overrides: any = {}): any {
        return {
            TicketID: 1,
            ...overrides
        };
    }

    function createInstance(
        property: string = TicketProperty.ORGANISATION_ID,
        ticket: any = null,
        mapper: any = null,
        parent: any = null
    ): OrganisationObjectFormValue {
        const t = ticket || createMockTicket();
        const m = mapper || createMockObjectValueMapper();
        const p = parent || createMockParent();
        const instance = new OrganisationObjectFormValue(property, t, m, p);
        return instance;
    }

    function createMockTreeHandler(overrides: any = {}): any {
        return {
            getTree: () => [],
            setTree: () => undefined,
            setSelection: () => undefined,
            ...overrides
        };
    }

    beforeEach(() => {
        originalGetTicketModuleConfiguration = TicketService.getTicketModuleConfiguration;
        originalLoadObjects = KIXObjectService.loadObjects;
        originalOrgServiceGetInstance = OrganisationService.getInstance;
        originalContextServiceGetInstance = ContextService.getInstance;
        originalSortObjects = SortUtil.sortObjects;

        mockConfig = {};
        mockLoadObjectsResult = [];
        mockPrepareObjectTreeResult = [];
        sortCalls = [];

        TicketService.getTicketModuleConfiguration = (() => Promise.resolve(mockConfig)) as any;

        KIXObjectService.loadObjects = (async () => mockLoadObjectsResult) as any;

        (OrganisationService as any).getInstance = () => ({
            prepareObjectTree: async () => mockPrepareObjectTreeResult
        });

        mockContext = {
            getAdditionalInformation: () => null
        };
        (ContextService as any).getInstance = () => ({
            getActiveContext: () => mockContext
        });

        SortUtil.sortObjects = ((...args: any[]) => { sortCalls.push(args); }) as any;
    });

    afterEach(() => {
        TicketService.getTicketModuleConfiguration = originalGetTicketModuleConfiguration;
        KIXObjectService.loadObjects = originalLoadObjects;
        (OrganisationService as any).getInstance = originalOrgServiceGetInstance;
        (ContextService as any).getInstance = originalContextServiceGetInstance;
        SortUtil.sortObjects = originalSortObjects;
    });

    describe('constructor', () => {

        it('Should set objectType to ORGANISATION', () => {
            const instance = createInstance();
            expect(instance.objectType, 'objectType must be ORGANISATION').to.equal(KIXObjectType.ORGANISATION);
        });

        it('Should set isAutoComplete to false', () => {
            const instance = createInstance();
            expect(instance.isAutoComplete, 'isAutoComplete must be false initially').to.be.false;
        });

        it('Should set hasFilter to false', () => {
            const instance = createInstance();
            expect(instance.hasFilter, 'hasFilter must be false initially').to.be.false;
        });

        it('Should set multiselect to false', () => {
            const instance = createInstance();
            expect(instance.multiselect, 'multiselect must be false').to.be.false;
        });

        it('Should set loadingOptions with includes containing SUB_ORGANISATIONS', () => {
            const instance = createInstance();
            expect(instance.loadingOptions, 'loadingOptions must be defined').to.not.be.undefined;
            expect(
                instance.loadingOptions.includes,
                'includes must contain SUB_ORGANISATIONS'
            ).to.deep.equal([OrganisationProperty.SUB_ORGANISATIONS]);
        });

        it('Should set loadingOptions with expands containing SUB_ORGANISATIONS', () => {
            const instance = createInstance();
            expect(
                instance.loadingOptions.expands,
                'expands must contain SUB_ORGANISATIONS'
            ).to.deep.equal([OrganisationProperty.SUB_ORGANISATIONS]);
        });

        it('Should store the parent reference', () => {
            const parent = createMockParent({ id: 'parent-1' });
            const instance = createInstance(TicketProperty.ORGANISATION_ID, null, null, parent);
            expect(instance.parent, 'parent must be stored').to.equal(parent);
        });

        it('Should create a TimeoutTimer instance', () => {
            const instance = createInstance();
            expect((instance as any).setFormValueTimeout, 'setFormValueTimeout must be a TimeoutTimer').to.be.instanceOf(TimeoutTimer);
        });

    });

    describe('initFormValueByField', () => {

        it('Should delegate to super.initFormValueByField', async () => {
            const instance = createInstance();
            const field = { id: 'field1' } as any;
            let superCalled = false;
            const originalSuper = Object.getPrototypeOf(Object.getPrototypeOf(instance)).initFormValueByField;
            Object.getPrototypeOf(Object.getPrototypeOf(instance)).initFormValueByField = async function(f: any) {
                superCalled = true;
            };
            try {
                await instance.initFormValueByField(field);
                expect(superCalled, 'super.initFormValueByField must be called').to.be.true;
            } finally {
                Object.getPrototypeOf(Object.getPrototypeOf(instance)).initFormValueByField = originalSuper;
            }
        });

    });

    describe('initFormValue', () => {

        it('Should call super.initFormValue and then setOrganisationValue', async () => {
            const instance = createInstance();
            let superInitCalled = false;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSuperInit = proto.initFormValue;
            proto.initFormValue = async function() { superInitCalled = true; };

            mockContext = {
                getAdditionalInformation: () => null
            };

            (instance as any).empty = true;
            (instance as any).treeHandler = createMockTreeHandler();

            try {
                await instance.initFormValue();
                expect(superInitCalled, 'super.initFormValue must be called').to.be.true;
            } finally {
                proto.initFormValue = originalSuperInit;
            }
        });

    });

    describe('postInitFormValue', () => {

        it('Should set ORGA_DETERMINES_CONTACT to true when config has organisationDeterminesContact', async () => {
            mockConfig = { organisationDeterminesContact: true };
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));

            expect(instance.ORGA_DETERMINES_CONTACT, 'ORGA_DETERMINES_CONTACT must be true').to.be.true;
        });

        it('Should set isAutoComplete to true when organisationDeterminesContact is true', async () => {
            mockConfig = { organisationDeterminesContact: true };
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));

            expect(instance.isAutoComplete, 'isAutoComplete must be true').to.be.true;
        });

        it('Should set hasFilter to true when organisationDeterminesContact is true', async () => {
            mockConfig = { organisationDeterminesContact: true };
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));

            expect(instance.hasFilter, 'hasFilter must be true').to.be.true;
        });

        it('Should set autoCompleteConfiguration when organisationDeterminesContact is true', async () => {
            mockConfig = { organisationDeterminesContact: true };
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));

            expect(instance.autoCompleteConfiguration, 'autoCompleteConfiguration must be defined').to.not.be.undefined;
        });

        it('Should set valueInitialized to true', async () => {
            mockConfig = {};
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));

            expect((instance as any).valueInitialized, 'valueInitialized must be true').to.be.true;
        });

        it('Should not set ORGA_DETERMINES_CONTACT when config is empty', async () => {
            mockConfig = {};
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));

            expect(instance.ORGA_DETERMINES_CONTACT, 'ORGA_DETERMINES_CONTACT must be falsy').to.be.undefined;
        });

        it('Should add binding for CONTACT_ID when ORGA_DETERMINES_CONTACT is false', async () => {
            mockConfig = {};
            let bindingProperty: string = null;
            const mapper = createMockObjectValueMapper({
                findFormValue: () => null,
                object: {
                    addBinding: (prop: string, cb: any) => { bindingProperty = prop; return 'bind-123'; },
                    removeBindings: () => undefined
                }
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));

            expect(bindingProperty, 'binding must be added for CONTACT_ID').to.equal(TicketProperty.CONTACT_ID);
        });

        it('Should store objectBindingId from addBinding result', async () => {
            mockConfig = {};
            const mapper = createMockObjectValueMapper({
                findFormValue: () => null,
                object: {
                    addBinding: () => 'bind-456',
                    removeBindings: () => undefined
                }
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));

            expect(instance.objectBindingId, 'objectBindingId must be stored').to.equal('bind-456');
        });

        it('Should call loadSelectableValues and setOrganisationValue when contactFV has value and ORGA_DETERMINES_CONTACT is false', async () => {
            mockConfig = {};
            let loadSelectableCalled = false;
            const contactFV = { value: 42 };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null,
                validateFormValue: () => Promise.resolve(),
                object: {
                    addBinding: () => 'bind-1',
                    removeBindings: () => undefined
                }
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.loadSelectableValues = async () => { loadSelectableCalled = true; };
            (instance as any).setOrganisationValue = async () => undefined;
            (instance as any).treeHandler = createMockTreeHandler();

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 50));

            expect(loadSelectableCalled, 'loadSelectableValues must be called').to.be.true;
        });

        it('Should call reInitField on contactFV when configurationMode and ORGA_DETERMINES_CONTACT is true', async () => {
            mockConfig = { organisationDeterminesContact: true };
            let reInitFieldCalled = false;
            const contactFV = { fieldId: 'contact-field' };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null,
                objectFormHandler: {
                    configurationMode: true,
                    reInitField: (fieldId: string) => { reInitFieldCalled = true; }
                }
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));

            expect(reInitFieldCalled, 'reInitField must be called for contact field').to.be.true;
        });

        it('Should handle config rejection gracefully', async () => {
            TicketService.getTicketModuleConfiguration = (() => Promise.reject(new Error('fail'))) as any;
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));

            expect((instance as any).valueInitialized, 'valueInitialized must remain falsy on rejection').to.be.undefined;
        });

    });

    describe('destroy', () => {

        it('Should call removeBindings when objectBindingId is set and object exists', () => {
            let removedBindings: string[] = null;
            const mapper = createMockObjectValueMapper({
                object: {
                    addBinding: () => 'bind-1',
                    removeBindings: (ids: string[]) => { removedBindings = ids; }
                }
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.objectBindingId = 'bind-1';

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalDestroy = proto.destroy;
            proto.destroy = function() {};
            try {
                instance.destroy();
                expect(removedBindings, 'removeBindings must be called with binding id').to.deep.equal(['bind-1']);
            } finally {
                proto.destroy = originalDestroy;
            }
        });

        it('Should not call removeBindings when objectBindingId is empty', () => {
            let removedBindings: string[] = null;
            const mapper = createMockObjectValueMapper({
                object: {
                    addBinding: () => 'bind-1',
                    removeBindings: (ids: string[]) => { removedBindings = ids; }
                }
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.objectBindingId = '';

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalDestroy = proto.destroy;
            proto.destroy = function() {};
            try {
                instance.destroy();
                expect(removedBindings, 'removeBindings must not be called').to.be.null;
            } finally {
                proto.destroy = originalDestroy;
            }
        });

        it('Should not call removeBindings when object is null', () => {
            let removedBindings: string[] = null;
            const mapper = createMockObjectValueMapper({
                object: null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.objectBindingId = 'bind-1';

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalDestroy = proto.destroy;
            proto.destroy = function() {};
            try {
                instance.destroy();
                expect(removedBindings, 'removeBindings must not be called when object is null').to.be.null;
            } finally {
                proto.destroy = originalDestroy;
            }
        });

        it('Should call super.destroy', () => {
            let superDestroyCalled = false;
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper({ object: null });
            instance.objectBindingId = '';

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalDestroy = proto.destroy;
            proto.destroy = function() { superDestroyCalled = true; };
            try {
                instance.destroy();
                expect(superDestroyCalled, 'super.destroy must be called').to.be.true;
            } finally {
                proto.destroy = originalDestroy;
            }
        });

    });

    describe('loadSelectableValues', () => {

        it('Should not load when ORGA_DETERMINES_CONTACT is false and valueInitialized is false and no configurationMode', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = false;

            let loadObjectsCalled = false;
            KIXObjectService.loadObjects = (async () => { loadObjectsCalled = true; return []; }) as any;

            await instance.loadSelectableValues();
            expect(loadObjectsCalled, 'loadObjects must not be called').to.be.false;
        });

        it('Should load contact and organisations when ORGA_DETERMINES_CONTACT is false and valueInitialized is true', async () => {
            const contactFV = { value: 10, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();
            (instance as any).showInvalidNodes = false;
            (instance as any).isInvalidClickable = false;

            const contact = { OrganisationIDs: [1, 2], PrimaryOrganisationID: 1 };
            mockLoadObjectsResult = [contact];
            mockPrepareObjectTreeResult = [
                { id: 1, label: 'Org A', children: [] },
                { id: 2, label: 'Org B', children: [] }
            ];

            let loadObjectsCalls: any[] = [];
            KIXObjectService.loadObjects = (async (objectType: string, ids: any[], options?: any) => {
                loadObjectsCalls.push({ objectType, ids, options });
                if (objectType === KIXObjectType.CONTACT) {
                    return [contact];
                }
                return [{ id: 1 }, { id: 2 }];
            }) as any;

            await instance.loadSelectableValues();

            expect(loadObjectsCalls.length, 'loadObjects must be called twice').to.equal(2);
            expect(loadObjectsCalls[0].objectType, 'first call must load CONTACT').to.equal(KIXObjectType.CONTACT);
            expect(loadObjectsCalls[0].ids, 'first call must use contact id').to.deep.equal([10]);
        });

        it('Should call prepareObjectTree with organisations and contact OrganisationIDs', async () => {
            const contactFV = { value: 5, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();
            (instance as any).showInvalidNodes = true;
            (instance as any).isInvalidClickable = false;

            const contact = { OrganisationIDs: [100, 200], PrimaryOrganisationID: 100 };
            let prepareTreeArgs: any[] = null;
            KIXObjectService.loadObjects = (async (objectType: string) => {
                if (objectType === KIXObjectType.CONTACT) return [contact];
                return [{ id: 100 }, { id: 200 }];
            }) as any;
            (OrganisationService as any).getInstance = () => ({
                prepareObjectTree: async (...args: any[]) => {
                    prepareTreeArgs = args;
                    return [{ id: 100, label: 'A' }, { id: 200, label: 'B' }];
                }
            });

            await instance.loadSelectableValues();

            expect(prepareTreeArgs, 'prepareObjectTree must be called').to.not.be.null;
            expect(prepareTreeArgs[1], 'showInvalidNodes must be passed').to.be.true;
            expect(prepareTreeArgs[2], 'isInvalidClickable must be passed').to.be.false;
            expect(prepareTreeArgs[3], 'OrganisationIDs must be passed').to.deep.equal([100, 200]);
        });

        it('Should call SortUtil.sortObjects with nodes, label, and STRING', async () => {
            const contactFV = { value: 5, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            const contact = { OrganisationIDs: [1], PrimaryOrganisationID: 1 };
            KIXObjectService.loadObjects = (async (objectType: string) => {
                if (objectType === KIXObjectType.CONTACT) return [contact];
                return [{ id: 1 }];
            }) as any;
            mockPrepareObjectTreeResult = [{ id: 1, label: 'Org' }];

            await instance.loadSelectableValues();

            expect(sortCalls.length, 'sortObjects must be called').to.equal(1);
            expect(sortCalls[0][1], 'sort field must be label').to.equal('label');
            expect(sortCalls[0][2], 'sort type must be STRING').to.equal(DataType.STRING);
        });

        it('Should set possibleValues to filtered OrganisationIDs that exist in nodes', async () => {
            const contactFV = { value: 5, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();
            (instance as any).possibleValues = null;

            const contact = { OrganisationIDs: [1, 2, 3], PrimaryOrganisationID: 1 };
            KIXObjectService.loadObjects = (async (objectType: string) => {
                if (objectType === KIXObjectType.CONTACT) return [contact];
                return [{ id: 1 }, { id: 2 }];
            }) as any;
            mockPrepareObjectTreeResult = [
                { id: 1, label: 'A', children: [] },
                { id: 2, label: 'B', children: [] }
            ];

            await instance.loadSelectableValues();

            expect(
                (instance as any).possibleValues,
                'possibleValues must only contain ids found in nodes'
            ).to.deep.equal([1, 2]);
        });

        it('Should call treeHandler.setTree with nodes', async () => {
            const contactFV = { value: 5, isInitialized: () => true };
            let setTreeArgs: any[] = null;
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler({
                setTree: (...args: any[]) => { setTreeArgs = args; }
            });

            const contact = { OrganisationIDs: [1], PrimaryOrganisationID: 1 };
            KIXObjectService.loadObjects = (async (objectType: string) => {
                if (objectType === KIXObjectType.CONTACT) return [contact];
                return [{ id: 1 }];
            }) as any;
            mockPrepareObjectTreeResult = [{ id: 1, label: 'Org' }];

            await instance.loadSelectableValues();

            expect(setTreeArgs, 'setTree must be called').to.not.be.null;
            expect(setTreeArgs[0], 'setTree must receive nodes').to.deep.equal([{ id: 1, label: 'Org' }]);
            expect(setTreeArgs[2], 'setTree third arg must be true').to.be.true;
        });

        it('Should clear possible values and nodes when contactId is a string', async () => {
            const contactFV = { value: 'unknown-contact', isInitialized: () => true };
            let setTreeCalled = false;
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).possibleValues = [1, 2];
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => [{ id: 1 }],
                setTree: () => { setTreeCalled = true; }
            });

            await instance.loadSelectableValues();

            expect((instance as any).possibleValues, 'possibleValues must be cleared').to.deep.equal([]);
            expect(setTreeCalled, 'setTree must be called to clear').to.be.true;
        });

        it('Should use defaultValue when contact is not initialized', async () => {
            const contactFV = { value: null, defaultValue: 7, isInitialized: () => false };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            const contact = { OrganisationIDs: [7], PrimaryOrganisationID: 7 };
            KIXObjectService.loadObjects = (async (objectType: string) => {
                if (objectType === KIXObjectType.CONTACT) return [contact];
                return [{ id: 7 }];
            }) as any;
            mockPrepareObjectTreeResult = [{ id: 7, label: 'Org7' }];

            await instance.loadSelectableValues();

            expect((instance as any).possibleValues, 'possibleValues must contain org id 7').to.deep.equal([7]);
        });

        it('Should call super.loadSelectableValues when ORGA_DETERMINES_CONTACT is true and valueInitialized', async () => {
            let superLoadCalled = false;
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalLoad = proto.loadSelectableValues;
            proto.loadSelectableValues = async function() { superLoadCalled = true; };
            try {
                await instance.loadSelectableValues();
                expect(superLoadCalled, 'super.loadSelectableValues must be called').to.be.true;
            } finally {
                proto.loadSelectableValues = originalLoad;
            }
        });

        it('Should handle array contact value by taking first element', async () => {
            const contactFV = { value: [10, 20], isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            let loadedIds: any[] = null;
            const contact = { OrganisationIDs: [1], PrimaryOrganisationID: 1 };
            KIXObjectService.loadObjects = (async (objectType: string, ids: any[]) => {
                if (objectType === KIXObjectType.CONTACT) {
                    loadedIds = ids;
                    return [contact];
                }
                return [{ id: 1 }];
            }) as any;
            mockPrepareObjectTreeResult = [{ id: 1, label: 'A' }];

            await instance.loadSelectableValues();

            expect(loadedIds, 'must use first element of array').to.deep.equal([10]);
        });

        it('Should not update possibleValues if they are the same', async () => {
            const contactFV = { value: 5, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();
            (instance as any).possibleValues = [1, 2];

            const contact = { OrganisationIDs: [1, 2], PrimaryOrganisationID: 1 };
            KIXObjectService.loadObjects = (async (objectType: string) => {
                if (objectType === KIXObjectType.CONTACT) return [contact];
                return [{ id: 1 }, { id: 2 }];
            }) as any;
            mockPrepareObjectTreeResult = [
                { id: 1, label: 'A', children: [] },
                { id: 2, label: 'B', children: [] }
            ];

            const originalRef = (instance as any).possibleValues;
            await instance.loadSelectableValues();

            expect(
                (instance as any).possibleValues,
                'possibleValues reference must remain the same when values unchanged'
            ).to.equal(originalRef);
        });

        it('Should handle loadObjects rejection for contacts gracefully', async () => {
            const contactFV = { value: 5, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            KIXObjectService.loadObjects = (async () => { throw new Error('fail'); }) as any;

            await instance.loadSelectableValues();
            expect(true, 'must not throw').to.be.true;
        });

    });

    describe('findOrgansiationNode (via loadSelectableValues)', () => {

        it('Should find a node at root level', async () => {
            const contactFV = { value: 5, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            const contact = { OrganisationIDs: [1, 2, 3], PrimaryOrganisationID: 1 };
            KIXObjectService.loadObjects = (async (objectType: string) => {
                if (objectType === KIXObjectType.CONTACT) return [contact];
                return [{ id: 1 }, { id: 2 }];
            }) as any;
            mockPrepareObjectTreeResult = [
                { id: 1, label: 'A', children: [] },
                { id: 2, label: 'B', children: [] }
            ];

            await instance.loadSelectableValues();

            expect(
                (instance as any).possibleValues,
                'only ids 1 and 2 should be found at root'
            ).to.deep.equal([1, 2]);
        });

        it('Should find a node in children recursively', async () => {
            const contactFV = { value: 5, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            const contact = { OrganisationIDs: [1, 3], PrimaryOrganisationID: 1 };
            KIXObjectService.loadObjects = (async (objectType: string) => {
                if (objectType === KIXObjectType.CONTACT) return [contact];
                return [{ id: 1 }, { id: 3 }];
            }) as any;
            mockPrepareObjectTreeResult = [
                { id: 1, label: 'A', children: [{ id: 3, label: 'C', children: [] }] }
            ];

            await instance.loadSelectableValues();

            expect(
                (instance as any).possibleValues,
                'id 3 must be found in children'
            ).to.deep.equal([1, 3]);
        });

        it('Should not find a node that does not exist', async () => {
            const contactFV = { value: 5, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            const contact = { OrganisationIDs: [99], PrimaryOrganisationID: 99 };
            KIXObjectService.loadObjects = (async (objectType: string) => {
                if (objectType === KIXObjectType.CONTACT) return [contact];
                return [];
            }) as any;
            mockPrepareObjectTreeResult = [
                { id: 1, label: 'A', children: [] }
            ];

            await instance.loadSelectableValues();

            expect(
                (instance as any).possibleValues,
                'id 99 must not be found'
            ).to.deep.equal([]);
        });

    });

    describe('setOrganisationValue (via initFormValue)', () => {

        it('Should set organisationId to null when init and empty is true', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            (instance as any).empty = true;
            (instance as any).treeHandler = createMockTreeHandler();
            mockContext = { getAdditionalInformation: () => null };

            let setFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { setFormValueArgs = [v, f]; };

            try {
                await (instance as any).setOrganisationValue(null, true);
                // When init && this.empty, organisationId is set to null.
                // The final `if (organisationId)` block is skipped because null is falsy,
                // so setFormValue is never called.
                expect(setFormValueArgs, 'setFormValue must not be called when organisationId is null').to.be.null;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should use initialOrgId from context when init and not empty', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            (instance as any).empty = false;
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => [{ id: '42', selected: false }]
            });
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === TicketProperty.ORGANISATION_ID) return 42;
                    return null;
                }
            };

            let setFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { setFormValueArgs = [v, f]; };

            try {
                await (instance as any).setOrganisationValue(null, true);
                expect(setFormValueArgs, 'setFormValue must be called').to.not.be.null;
                expect(setFormValueArgs[0], 'value must be 42').to.equal(42);
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should use PrimaryOrganisationID from contact in context when no direct org id', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            (instance as any).empty = false;
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => [{ id: '99', selected: false }]
            });
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === TicketProperty.ORGANISATION_ID) return null;
                    if (key === KIXObjectType.CONTACT) return { PrimaryOrganisationID: 99 };
                    return null;
                }
            };

            let setFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { setFormValueArgs = [v, f]; };

            try {
                await (instance as any).setOrganisationValue(null, true);
                expect(setFormValueArgs, 'setFormValue must be called').to.not.be.null;
                expect(setFormValueArgs[0], 'value must be 99 from PrimaryOrganisationID').to.equal(99);
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should use defaultValue when init, not empty, and no initialOrgId', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            (instance as any).empty = false;
            (instance as any).defaultValue = 55;
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => [{ id: '55', selected: false }]
            });
            mockContext = { getAdditionalInformation: () => null };

            let setFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { setFormValueArgs = [v, f]; };

            try {
                await (instance as any).setOrganisationValue(null, true);
                expect(setFormValueArgs, 'setFormValue must be called').to.not.be.null;
                expect(setFormValueArgs[0], 'value must be defaultValue 55').to.equal(55);
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should use first element of array defaultValue', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            (instance as any).empty = false;
            (instance as any).defaultValue = [77, 88];
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => [{ id: '77', selected: false }]
            });
            mockContext = { getAdditionalInformation: () => null };

            let setFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { setFormValueArgs = [v, f]; };

            try {
                await (instance as any).setOrganisationValue(null, true);
                expect(setFormValueArgs, 'setFormValue must be called').to.not.be.null;
                expect(setFormValueArgs[0], 'value must be first element 77').to.equal(77);
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should call setFormValue with null when no contactId, not ORGA_DETERMINES_CONTACT, and not init', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).treeHandler = createMockTreeHandler();
            mockContext = { getAdditionalInformation: () => null };

            let setFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { setFormValueArgs = [v, f]; };

            try {
                await (instance as any).setOrganisationValue(null, false);
                expect(setFormValueArgs, 'setFormValue must be called').to.not.be.null;
                expect(setFormValueArgs[0], 'value must be null').to.be.null;
                expect(setFormValueArgs[1], 'force must be true').to.be.true;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should keep current value if it is in possibleValues when contactId is provided', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).possibleValues = [10, 20];
            (instance as any).value = 10;
            (instance as any).treeHandler = createMockTreeHandler();
            mockContext = { getAdditionalInformation: () => null };

            let setFormValueCalled = false;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function() { setFormValueCalled = true; };

            try {
                await (instance as any).setOrganisationValue(5, false);
                expect(setFormValueCalled, 'setFormValue must not be called when value is acceptable').to.be.false;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should handle array contactId by taking first element', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).possibleValues = [1];
            (instance as any).value = 999;
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => [{ id: '1', selected: false }]
            });
            mockContext = { getAdditionalInformation: () => null };

            const contact = { PrimaryOrganisationID: 1, OrganisationIDs: [1] };
            KIXObjectService.loadObjects = (async () => [contact]) as any;

            let setFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { setFormValueArgs = [v, f]; };

            try {
                await (instance as any).setOrganisationValue([5, 6], false);
                expect(setFormValueArgs, 'setFormValue must be called').to.not.be.null;
                expect(setFormValueArgs[0], 'value must be PrimaryOrganisationID 1').to.equal(1);
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should set organisationId to PrimaryOrganisationID if it is in possibleValues', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).possibleValues = [10, 20];
            (instance as any).value = 999;
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => [{ id: '10', selected: false }]
            });
            mockContext = { getAdditionalInformation: () => null };

            const contact = { PrimaryOrganisationID: 10, OrganisationIDs: [10, 20] };
            KIXObjectService.loadObjects = (async () => [contact]) as any;

            let setFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { setFormValueArgs = [v, f]; };

            try {
                await (instance as any).setOrganisationValue(5, false);
                expect(setFormValueArgs, 'setFormValue must be called').to.not.be.null;
                expect(setFormValueArgs[0], 'value must be PrimaryOrganisationID').to.equal(10);
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should set organisationId to null if PrimaryOrganisationID is not in possibleValues', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).possibleValues = [20, 30];
            (instance as any).value = 999;
            (instance as any).treeHandler = createMockTreeHandler();
            mockContext = { getAdditionalInformation: () => null };

            const contact = { PrimaryOrganisationID: 10, OrganisationIDs: [10] };
            KIXObjectService.loadObjects = (async () => [contact]) as any;

            let setFormValueCalled = false;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function() { setFormValueCalled = true; };

            try {
                await (instance as any).setOrganisationValue(5, false);
                // organisationId is null so setFormValue should not be called at the end
                expect(setFormValueCalled, 'setFormValue must not be called when organisationId is null').to.be.false;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should ignore string contactId (unknown contact)', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).possibleValues = [1];
            (instance as any).value = 999;
            (instance as any).treeHandler = createMockTreeHandler();
            mockContext = { getAdditionalInformation: () => null };

            let loadObjectsCalled = false;
            KIXObjectService.loadObjects = (async () => { loadObjectsCalled = true; return []; }) as any;

            let setFormValueCalled = false;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function() { setFormValueCalled = true; };

            try {
                await (instance as any).setOrganisationValue('unknown-string', false);
                expect(loadObjectsCalled, 'loadObjects must not be called for string contactId').to.be.false;
                expect(setFormValueCalled, 'setFormValue must not be called').to.be.false;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should select node in treeHandler when node exists and is not selected', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            (instance as any).empty = false;
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => [{ id: '42', selected: false }]
            });
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === TicketProperty.ORGANISATION_ID) return 42;
                    return null;
                }
            };

            let selectionArgs: any[] = null;
            (instance as any).treeHandler.setSelection = (...args: any[]) => { selectionArgs = args; };

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function() {};

            try {
                await (instance as any).setOrganisationValue(null, true);
                expect(selectionArgs, 'setSelection must be called').to.not.be.null;
                expect(selectionArgs[0][0].id, 'selected node must have id 42').to.equal('42');
                expect(selectionArgs[1], 'second arg must be true').to.be.true;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should not select node when it is already selected', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            (instance as any).empty = false;
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => [{ id: '42', selected: true }]
            });
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === TicketProperty.ORGANISATION_ID) return 42;
                    return null;
                }
            };

            let selectionCalled = false;
            (instance as any).treeHandler.setSelection = () => { selectionCalled = true; };

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function() {};

            try {
                await (instance as any).setOrganisationValue(null, true);
                expect(selectionCalled, 'setSelection must not be called when already selected').to.be.false;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should handle loadObjects rejection for contacts in setOrganisationValue', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).possibleValues = [1];
            (instance as any).value = 999;
            (instance as any).treeHandler = createMockTreeHandler();
            mockContext = { getAdditionalInformation: () => null };

            KIXObjectService.loadObjects = (async () => { throw new Error('network error'); }) as any;

            let setFormValueCalled = false;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function() { setFormValueCalled = true; };

            try {
                await (instance as any).setOrganisationValue(5, false);
                expect(setFormValueCalled, 'setFormValue must not be called on error').to.be.false;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

    });

    describe('setFormValue', () => {

        it('Should extract first element from array value', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            let superSetFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { superSetFormValueArgs = [v, f]; };

            // Override the timeout to execute immediately
            (instance as any).setFormValueTimeout = {
                start: async (fn: () => Promise<void>, delay: number) => { await fn(); }
            };

            try {
                await instance.setFormValue([10, 20], true);
                expect(superSetFormValueArgs, 'super.setFormValue must be called').to.not.be.null;
                expect(superSetFormValueArgs[0], 'value must be first element 10').to.equal(10);
                expect(superSetFormValueArgs[1], 'force must be true').to.be.true;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should pass non-array value directly', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            let superSetFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { superSetFormValueArgs = [v, f]; };

            (instance as any).setFormValueTimeout = {
                start: async (fn: () => Promise<void>, delay: number) => { await fn(); }
            };

            try {
                await instance.setFormValue(42, false);
                expect(superSetFormValueArgs, 'super.setFormValue must be called').to.not.be.null;
                expect(superSetFormValueArgs[0], 'value must be 42').to.equal(42);
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should set null when value is falsy', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            let superSetFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { superSetFormValueArgs = [v, f]; };

            (instance as any).setFormValueTimeout = {
                start: async (fn: () => Promise<void>, delay: number) => { await fn(); }
            };

            try {
                await instance.setFormValue(null, true);
                expect(superSetFormValueArgs, 'super.setFormValue must be called').to.not.be.null;
                expect(superSetFormValueArgs[0], 'value must be null').to.be.null;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should set null when value is undefined', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            let superSetFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { superSetFormValueArgs = [v, f]; };

            (instance as any).setFormValueTimeout = {
                start: async (fn: () => Promise<void>, delay: number) => { await fn(); }
            };

            try {
                await instance.setFormValue(undefined, false);
                expect(superSetFormValueArgs, 'super.setFormValue must be called').to.not.be.null;
                expect(superSetFormValueArgs[0], 'value must be null for undefined input').to.be.null;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should use timeout delay of 350ms', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            let capturedDelay: number = null;
            (instance as any).setFormValueTimeout = {
                start: async (fn: () => Promise<void>, delay: number) => {
                    capturedDelay = delay;
                    await fn();
                }
            };

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function() {};

            try {
                await instance.setFormValue(1, true);
                expect(capturedDelay, 'delay must be 350').to.equal(350);
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should set null when value is empty string', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            let superSetFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { superSetFormValueArgs = [v, f]; };

            (instance as any).setFormValueTimeout = {
                start: async (fn: () => Promise<void>, delay: number) => { await fn(); }
            };

            try {
                await instance.setFormValue('', true);
                expect(superSetFormValueArgs, 'super.setFormValue must be called').to.not.be.null;
                expect(superSetFormValueArgs[0], 'value must be null for empty string').to.be.null;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

        it('Should set null when value is 0', async () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = createMockObjectValueMapper();

            let superSetFormValueArgs: any[] = null;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalSetFormValue = proto.setFormValue;
            proto.setFormValue = async function(v: any, f: boolean) { superSetFormValueArgs = [v, f]; };

            (instance as any).setFormValueTimeout = {
                start: async (fn: () => Promise<void>, delay: number) => { await fn(); }
            };

            try {
                await instance.setFormValue(0, true);
                expect(superSetFormValueArgs, 'super.setFormValue must be called').to.not.be.null;
                expect(superSetFormValueArgs[0], 'value must be null for 0').to.be.null;
            } finally {
                proto.setFormValue = originalSetFormValue;
            }
        });

    });

    describe('clearPossibleValuesAndNodes', () => {

        it('Should clear possibleValues when they have length', () => {
            const instance = createInstance();
            (instance as any).possibleValues = [1, 2, 3];
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => []
            });

            (instance as any).clearPossibleValuesAndNodes();

            expect((instance as any).possibleValues, 'possibleValues must be empty array').to.deep.equal([]);
        });

        it('Should not reassign possibleValues when already empty', () => {
            const instance = createInstance();
            (instance as any).possibleValues = [];
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => []
            });

            const originalRef = (instance as any).possibleValues;
            (instance as any).clearPossibleValuesAndNodes();

            expect(
                (instance as any).possibleValues,
                'possibleValues reference must remain the same when already empty'
            ).to.equal(originalRef);
        });

        it('Should not reassign possibleValues when null', () => {
            const instance = createInstance();
            (instance as any).possibleValues = null;
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => []
            });

            (instance as any).clearPossibleValuesAndNodes();

            expect((instance as any).possibleValues, 'possibleValues must remain null').to.be.null;
        });

        it('Should call treeHandler.setTree with empty array when tree exists', () => {
            let setTreeArgs: any[] = null;
            const instance = createInstance();
            (instance as any).possibleValues = null;
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => [{ id: 1 }],
                setTree: (...args: any[]) => { setTreeArgs = args; }
            });

            (instance as any).clearPossibleValuesAndNodes();

            expect(setTreeArgs, 'setTree must be called').to.not.be.null;
            expect(setTreeArgs[0], 'setTree must receive empty array').to.deep.equal([]);
        });

        it('Should not call treeHandler.setTree when tree is null', () => {
            let setTreeCalled = false;
            const instance = createInstance();
            (instance as any).possibleValues = null;
            (instance as any).treeHandler = createMockTreeHandler({
                getTree: () => null,
                setTree: () => { setTreeCalled = true; }
            });

            (instance as any).clearPossibleValuesAndNodes();

            expect(setTreeCalled, 'setTree must not be called when tree is null').to.be.false;
        });

    });

    describe('setPossibleValues', () => {

        it('Should return without doing anything', async () => {
            const instance = createInstance();
            const result = await instance.setPossibleValues();
            expect(result, 'setPossibleValues must return undefined').to.be.undefined;
        });

    });

    describe('addPossibleValues', () => {

        it('Should return without doing anything', async () => {
            const instance = createInstance();
            const result = await instance.addPossibleValues();
            expect(result, 'addPossibleValues must return undefined').to.be.undefined;
        });

    });

    describe('removePossibleValues', () => {

        it('Should return without doing anything', async () => {
            const instance = createInstance();
            const result = await instance.removePossibleValues();
            expect(result, 'removePossibleValues must return undefined').to.be.undefined;
        });

    });

    describe('loadSelectableValues with configurationMode', () => {

        it('Should load when configurationMode is true even if valueInitialized is false', async () => {
            const contactFV = { value: 5, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null,
                objectFormHandler: { configurationMode: true }
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = false;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            const contact = { OrganisationIDs: [1], PrimaryOrganisationID: 1 };
            let loadCalled = false;
            KIXObjectService.loadObjects = (async (objectType: string) => {
                loadCalled = true;
                if (objectType === KIXObjectType.CONTACT) return [contact];
                return [{ id: 1 }];
            }) as any;
            mockPrepareObjectTreeResult = [{ id: 1, label: 'A' }];

            await instance.loadSelectableValues();

            expect(loadCalled, 'loadObjects must be called in configurationMode').to.be.true;
        });

        it('Should call super.loadSelectableValues when ORGA_DETERMINES_CONTACT is true and configurationMode', async () => {
            let superLoadCalled = false;
            const mapper = createMockObjectValueMapper({
                objectFormHandler: { configurationMode: true }
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = false;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalLoad = proto.loadSelectableValues;
            proto.loadSelectableValues = async function() { superLoadCalled = true; };
            try {
                await instance.loadSelectableValues();
                expect(superLoadCalled, 'super.loadSelectableValues must be called').to.be.true;
            } finally {
                proto.loadSelectableValues = originalLoad;
            }
        });

    });

    describe('postInitFormValue binding callback', () => {

        it('Should call loadSelectableValues and setOrganisationValue in binding callback', async () => {
            mockConfig = {};
            let bindingCallback: (value: number) => Promise<void> = null;
            let loadSelectableCalled = false;
            let setOrgValueArgs: any[] = null;

            const mapper = createMockObjectValueMapper({
                findFormValue: () => null,
                validateFormValue: () => Promise.resolve(),
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'bind-1'; },
                    removeBindings: () => undefined
                }
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.loadSelectableValues = async () => { loadSelectableCalled = true; };
            (instance as any).setOrganisationValue = async (v: any) => { setOrgValueArgs = [v]; };
            (instance as any).treeHandler = createMockTreeHandler();

            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));

            expect(bindingCallback, 'binding callback must be captured').to.not.be.null;

            await bindingCallback(42);
            await new Promise((r) => setTimeout(r, 50));

            expect(loadSelectableCalled, 'loadSelectableValues must be called in callback').to.be.true;
        });

    });

    describe('edge cases', () => {

        it('Should handle null objectValueMapper in destroy gracefully', () => {
            const instance = createInstance();
            (instance as any).objectValueMapper = null;
            instance.objectBindingId = 'bind-1';

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalDestroy = proto.destroy;
            proto.destroy = function() {};
            try {
                expect(() => instance.destroy(), 'must not throw with null mapper').to.not.throw();
            } finally {
                proto.destroy = originalDestroy;
            }
        });

        it('Should handle null treeHandler in clearPossibleValuesAndNodes', () => {
            const instance = createInstance();
            (instance as any).possibleValues = [1];
            (instance as any).treeHandler = null;

            expect(
                () => (instance as any).clearPossibleValuesAndNodes(),
                'must not throw with null treeHandler'
            ).to.not.throw();
        });

        it('Should handle empty contacts array from loadObjects', async () => {
            const contactFV = { value: 5, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            KIXObjectService.loadObjects = (async () => []) as any;

            await instance.loadSelectableValues();
            expect(true, 'must not throw with empty contacts').to.be.true;
        });

        it('Should handle NaN contactId by not loading', async () => {
            const contactFV = { value: NaN, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            let loadCalled = false;
            KIXObjectService.loadObjects = (async () => { loadCalled = true; return []; }) as any;

            await instance.loadSelectableValues();
            expect(loadCalled, 'loadObjects must not be called for NaN').to.be.false;
        });

        it('Should handle null contactFV in loadSelectableValues', async () => {
            const mapper = createMockObjectValueMapper({
                findFormValue: () => null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            let loadCalled = false;
            KIXObjectService.loadObjects = (async () => { loadCalled = true; return []; }) as any;

            await instance.loadSelectableValues();
            expect(loadCalled, 'loadObjects must not be called when contactFV is null').to.be.false;
        });

        it('Should handle contactFV with null value and null defaultValue', async () => {
            const contactFV = { value: null, defaultValue: null, isInitialized: () => true };
            const mapper = createMockObjectValueMapper({
                findFormValue: (prop: string) => prop === TicketProperty.CONTACT_ID ? contactFV : null
            });
            const instance = createInstance();
            (instance as any).objectValueMapper = mapper;
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            (instance as any).treeHandler = createMockTreeHandler();

            let loadCalled = false;
            KIXObjectService.loadObjects = (async () => { loadCalled = true; return []; }) as any;

            await instance.loadSelectableValues();
            expect(loadCalled, 'loadObjects must not be called when no contact value').to.be.false;
        });

    });

});
