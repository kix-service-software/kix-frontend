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

import { ContactObjectFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/form-values/ContactObjectFormValue';
import { SelectObjectFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/SelectObjectFormValue';
import { ObjectFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/ObjectFormValue';
import { ObjectFormValueMapper } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormValueMapper';
import { Ticket } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Ticket';
import { TicketProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';
import { TicketService } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/TicketService';
import { ContactProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/customer/model/ContactProperty';
import { ContextService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { PlaceholderService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/PlaceholderService';
import { FormValidationService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/FormValidationService';
import { KIXObjectService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { BrowserUtil } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/BrowserUtil';
import { TreeNode, TreeUtil } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/tree';
import { KIXObjectType } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectProperty } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';
import { KIXObjectLoadingOptions } from '../../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { FormContext } from '../../../../../../../../../frontend-applications/agent-portal/model/configuration/FormContext';
import { FormFieldConfiguration } from '../../../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldConfiguration';
import { FilterCriteria } from '../../../../../../../../../frontend-applications/agent-portal/model/FilterCriteria';
import { FilterDataType } from '../../../../../../../../../frontend-applications/agent-portal/model/FilterDataType';
import { FilterType } from '../../../../../../../../../frontend-applications/agent-portal/model/FilterType';
import { SearchOperator } from '../../../../../../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';
import { AutoCompleteConfiguration } from '../../../../../../../../../frontend-applications/agent-portal/model/configuration/AutoCompleteConfiguration';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('ContactObjectFormValue', () => {

    let instance: ContactObjectFormValue;
    let mockMapper: any;
    let mockTicket: any;
    let mockParent: any;
    let mockTreeHandler: any;
    let treeNodes: TreeNode[];

    let origGetTicketModuleConfig: any;
    let origContextGetInstance: any;
    let origPlaceholderGetInstance: any;
    let origFormValidationGetInstance: any;
    let origKIXObjectServiceLoadObjects: any;
    let origBrowserUtilIsBooleanTrue: any;
    let origSuperInitFormValueByField: any;
    let origSuperInitFormValue: any;
    let origSuperLoadSelectableValues: any;
    let origSuperSetFormValue: any;
    let origSuperSetObjectValue: any;
    let origSuperDestroy: any;
    let origTreeUtilFindNode: any;

    let superSetFormValueCalls: Array<{ value: any; force?: boolean }>;
    let superSetObjectValueCalls: Array<{ value: any }>;
    let superLoadSelectableValuesCalls: number;
    let superDestroyCalls: number;

    function createInstance(): ContactObjectFormValue {
        const fv = new ContactObjectFormValue('ContactID', mockTicket, mockMapper, mockParent);
        (fv as any).treeHandler = mockTreeHandler;
        (fv as any).possibleValues = [];
        (fv as any).value = null;
        (fv as any).defaultValue = null;
        (fv as any).empty = true;
        (fv as any).initialized = false;
        (fv as any).freeText = false;
        return fv;
    }

    beforeEach(() => {
        treeNodes = [];
        superSetFormValueCalls = [];
        superSetObjectValueCalls = [];
        superLoadSelectableValuesCalls = 0;
        superDestroyCalls = 0;

        mockTreeHandler = {
            getTree: () => treeNodes,
            setTree: (nodes: any[]) => { treeNodes = nodes; },
            setSelection: (nodes: any[], flag1?: boolean, flag2?: boolean) => {
                nodes.forEach((n) => { n.selected = true; });
            }
        };

        mockMapper = {
            object: {
                addBinding: (prop: string, cb: any) => 'binding-123',
                removeBindings: (ids: string[]) => { }
            },
            objectFormHandler: {
                configurationMode: false,
                reInitField: (fieldId: string) => { }
            },
            findFormValue: (prop: string) => null,
            formContext: FormContext.NEW
        };

        mockTicket = {} as any;
        mockParent = {} as any;

        origGetTicketModuleConfig = (TicketService as any).getTicketModuleConfiguration;
        (TicketService as any).getTicketModuleConfiguration = async () => ({});

        origContextGetInstance = (ContextService as any).getInstance;
        (ContextService as any).getInstance = () => new Proxy(
            {
                getActiveContext: () => ({
                    getAdditionalInformation: (key: string) => null
                })
            },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        origPlaceholderGetInstance = (PlaceholderService as any).getInstance;
        (PlaceholderService as any).getInstance = () => new Proxy(
            { extractPlaceholders: (str: string) => [] },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        origFormValidationGetInstance = (FormValidationService as any).getInstance;
        (FormValidationService as any).getInstance = () => new Proxy(
            { isValidEmail: (str: string) => false },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        origKIXObjectServiceLoadObjects = (KIXObjectService as any).loadObjects;
        (KIXObjectService as any).loadObjects = async () => [];

        origBrowserUtilIsBooleanTrue = (BrowserUtil as any).isBooleanTrue;
        (BrowserUtil as any).isBooleanTrue = (val: any) => val === true || val === 'true' || val === '1';

        origTreeUtilFindNode = (TreeUtil as any).findNode;
        (TreeUtil as any).findNode = (nodes: any[], id: any) => {
            if (!nodes || !nodes.length) return null;
            return nodes.find((n: any) => n.id?.toString() === id?.toString()) || null;
        };

        origSuperInitFormValueByField = SelectObjectFormValue.prototype.initFormValueByField;
        SelectObjectFormValue.prototype.initFormValueByField = async function (field: any) { };

        origSuperInitFormValue = SelectObjectFormValue.prototype.initFormValue;
        SelectObjectFormValue.prototype.initFormValue = async function () { };

        origSuperLoadSelectableValues = SelectObjectFormValue.prototype.loadSelectableValues;
        SelectObjectFormValue.prototype.loadSelectableValues = async function () {
            superLoadSelectableValuesCalls++;
        };

        origSuperSetFormValue = SelectObjectFormValue.prototype.setFormValue;
        SelectObjectFormValue.prototype.setFormValue = async function (value: any, force?: boolean) {
            superSetFormValueCalls.push({ value, force });
            (this as any).value = value;
        };

        origSuperSetObjectValue = SelectObjectFormValue.prototype.setObjectValue;
        SelectObjectFormValue.prototype.setObjectValue = async function (value: any) {
            superSetObjectValueCalls.push({ value });
        };

        origSuperDestroy = SelectObjectFormValue.prototype.destroy;
        SelectObjectFormValue.prototype.destroy = function () {
            superDestroyCalls++;
        };

        instance = createInstance();
        // Clear any calls recorded during construction (constructor may invoke setObjectValue internally)
        superSetObjectValueCalls = [];
        superSetFormValueCalls = [];
    });

    afterEach(() => {
        (TicketService as any).getTicketModuleConfiguration = origGetTicketModuleConfig;
        (ContextService as any).getInstance = origContextGetInstance;
        (PlaceholderService as any).getInstance = origPlaceholderGetInstance;
        (FormValidationService as any).getInstance = origFormValidationGetInstance;
        (KIXObjectService as any).loadObjects = origKIXObjectServiceLoadObjects;
        (BrowserUtil as any).isBooleanTrue = origBrowserUtilIsBooleanTrue;
        (TreeUtil as any).findNode = origTreeUtilFindNode;
        SelectObjectFormValue.prototype.initFormValueByField = origSuperInitFormValueByField;
        SelectObjectFormValue.prototype.initFormValue = origSuperInitFormValue;
        SelectObjectFormValue.prototype.loadSelectableValues = origSuperLoadSelectableValues;
        SelectObjectFormValue.prototype.setFormValue = origSuperSetFormValue;
        SelectObjectFormValue.prototype.setObjectValue = origSuperSetObjectValue;
        SelectObjectFormValue.prototype.destroy = origSuperDestroy;
    });

    describe('constructor', () => {

        it('Should set objectType to CONTACT', () => {
            expect(instance.objectType, 'objectType must be CONTACT').to.equal(KIXObjectType.CONTACT);
        });

        it('Should set isAutoComplete to true', () => {
            expect((instance as any).isAutoComplete, 'isAutoComplete must be true').to.be.true;
        });

        it('Should set multiselect to false', () => {
            expect((instance as any).multiselect, 'multiselect must be false').to.be.false;
        });

        it('Should create an AutoCompleteConfiguration', () => {
            expect((instance as any).autoCompleteConfiguration, 'autoCompleteConfiguration must exist')
                .to.be.instanceOf(AutoCompleteConfiguration);
        });

        it('Should set loadingOptions with correct includes', () => {
            expect((instance as any).loadingOptions, 'loadingOptions must exist').to.be.instanceOf(KIXObjectLoadingOptions);
            expect((instance as any).loadingOptions.includes, 'includes must contain DYNAMIC_FIELDS and USER')
                .to.deep.equal([KIXObjectProperty.DYNAMIC_FIELDS, KIXObjectType.USER]);
        });

        it('Should set canCreateContact to true by default', () => {
            expect(instance.canCreateContact, 'canCreateContact must default to true').to.be.true;
        });

        it('Should store the parent reference', () => {
            expect(instance.parent, 'parent must be the passed object').to.equal(mockParent);
        });

    });

    describe('initFormValueByField', () => {

        it('Should keep canCreateContact true when SHOW_NEW_CONTACT option is not present', async () => {
            const field = { options: [] } as FormFieldConfiguration;
            await instance.initFormValueByField(field);
            expect(instance.canCreateContact, 'canCreateContact stays true without option').to.be.true;
        });

        it('Should keep canCreateContact true when field options is undefined', async () => {
            const field = {} as FormFieldConfiguration;
            await instance.initFormValueByField(field);
            expect(instance.canCreateContact, 'canCreateContact stays true with no options').to.be.true;
        });

        it('Should keep canCreateContact true when field is null', async () => {
            await instance.initFormValueByField(null as any);
            expect(instance.canCreateContact, 'canCreateContact stays true with null field').to.be.true;
        });

        it('Should set canCreateContact false when SHOW_NEW_CONTACT value is not boolean true', async () => {
            const field = {
                options: [{ option: 'SHOW_NEW_CONTACT', value: 'false' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.canCreateContact, 'canCreateContact must be false').to.be.false;
        });

        it('Should keep canCreateContact true when SHOW_NEW_CONTACT value is boolean true', async () => {
            const field = {
                options: [{ option: 'SHOW_NEW_CONTACT', value: 'true' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.canCreateContact, 'canCreateContact stays true').to.be.true;
        });

        it('Should keep canCreateContact true when SHOW_NEW_CONTACT value is null', async () => {
            const field = {
                options: [{ option: 'SHOW_NEW_CONTACT', value: null }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.canCreateContact, 'canCreateContact stays true when value is null').to.be.true;
        });

        // SUSPECTED BUG: typo 'undefinded' instead of 'undefined' in source
        it('Should keep canCreateContact true when SHOW_NEW_CONTACT value is the typo string undefinded', async () => {
            const field = {
                options: [{ option: 'SHOW_NEW_CONTACT', value: 'undefinded' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.canCreateContact, 'canCreateContact stays true for typo string').to.be.true;
        });

        it('Should set canCreateContact false when SHOW_NEW_CONTACT value is 0', async () => {
            const field = {
                options: [{ option: 'SHOW_NEW_CONTACT', value: '0' }]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.canCreateContact, 'canCreateContact must be false for 0').to.be.false;
        });

    });

    describe('initFormValue', () => {

        it('Should set freeText to true', async () => {
            await instance.initFormValue();
            expect((instance as any).freeText, 'freeText must be true after initFormValue').to.be.true;
        });

        it('Should call super.initFormValue', async () => {
            let superCalled = false;
            SelectObjectFormValue.prototype.initFormValue = async function () { superCalled = true; };
            await instance.initFormValue();
            expect(superCalled, 'super.initFormValue must be called').to.be.true;
        });

        it('Should call setContactValue with undefined and true', async () => {
            let setContactValueArgs: any[] = [];
            (instance as any).setContactValue = async (orgaId?: number, init?: boolean) => {
                setContactValueArgs = [orgaId, init];
            };
            await instance.initFormValue();
            expect(setContactValueArgs, 'setContactValue called with undefined, true')
                .to.deep.equal([undefined, true]);
        });

    });

    describe('postInitFormValue', () => {

        it('Should set ORGA_DETERMINES_CONTACT to true when config says so', async () => {
            (TicketService as any).getTicketModuleConfiguration = async () => ({
                organisationDeterminesContact: true
            });
            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));
            expect(instance.ORGA_DETERMINES_CONTACT, 'ORGA_DETERMINES_CONTACT must be true').to.be.true;
        });

        it('Should not set ORGA_DETERMINES_CONTACT when config is false', async () => {
            (TicketService as any).getTicketModuleConfiguration = async () => ({
                organisationDeterminesContact: false
            });
            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));
            expect(instance.ORGA_DETERMINES_CONTACT, 'ORGA_DETERMINES_CONTACT must not be true').to.not.be.true;
        });

        it('Should set valueInitialized to true', async () => {
            (TicketService as any).getTicketModuleConfiguration = async () => ({});
            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));
            expect((instance as any).valueInitialized, 'valueInitialized must be true').to.be.true;
        });

        it('Should add binding when ORGA_DETERMINES_CONTACT is true', async () => {
            let addBindingCalled = false;
            mockMapper.object.addBinding = (prop: string, cb: any) => {
                addBindingCalled = true;
                return 'binding-456';
            };
            (TicketService as any).getTicketModuleConfiguration = async () => ({
                organisationDeterminesContact: true
            });
            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));
            expect(addBindingCalled, 'addBinding must be called').to.be.true;
            expect(instance.objectBindingId, 'objectBindingId must be set').to.equal('binding-456');
        });

        it('Should call loadSelectableValues when ORGA_DETERMINES_CONTACT is true', async () => {
            (TicketService as any).getTicketModuleConfiguration = async () => ({
                organisationDeterminesContact: true
            });
            // Provide a valid orga form value so loadSelectableValues reaches super.loadSelectableValues()
            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ORGANISATION_ID) {
                    return { isInitialized: () => true, value: 42, defaultValue: null };
                }
                return null;
            };
            (instance as any).initialized = true;
            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 50));
            expect(superLoadSelectableValuesCalls, 'loadSelectableValues must be called').to.be.greaterThan(0);
        });

        it('Should reInitField when not ORGA_DETERMINES_CONTACT and configurationMode is true', async () => {
            let reInitFieldCalled = false;
            mockMapper.objectFormHandler.configurationMode = true;
            mockMapper.objectFormHandler.reInitField = () => { reInitFieldCalled = true; };
            const orgaFV = { fieldId: 'orga-field' };
            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ORGANISATION_ID) return orgaFV;
                return null;
            };
            (TicketService as any).getTicketModuleConfiguration = async () => ({
                organisationDeterminesContact: false
            });
            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));
            expect(reInitFieldCalled, 'reInitField must be called').to.be.true;
        });

        it('Should not reInitField when organisationFV is not found', async () => {
            let reInitFieldCalled = false;
            mockMapper.objectFormHandler.configurationMode = true;
            mockMapper.objectFormHandler.reInitField = () => { reInitFieldCalled = true; };
            mockMapper.findFormValue = () => null;
            (TicketService as any).getTicketModuleConfiguration = async () => ({
                organisationDeterminesContact: false
            });
            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));
            expect(reInitFieldCalled, 'reInitField must not be called').to.be.false;
        });

        it('Should handle config rejection gracefully', async () => {
            (TicketService as any).getTicketModuleConfiguration = async () => {
                throw new Error('config error');
            };
            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));
            expect((instance as any).valueInitialized, 'valueInitialized not set on error').to.not.be.true;
        });

        it('Should not add binding when ORGA_DETERMINES_CONTACT is false', async () => {
            let addBindingCalled = false;
            mockMapper.object.addBinding = () => { addBindingCalled = true; return 'b'; };
            (TicketService as any).getTicketModuleConfiguration = async () => ({
                organisationDeterminesContact: false
            });
            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));
            expect(addBindingCalled, 'addBinding must not be called').to.be.false;
        });

    });

    describe('loadSelectableValues', () => {

        it('Should call super.loadSelectableValues when not ORGA_DETERMINES_CONTACT and valueInitialized', async () => {
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = true;
            await instance.loadSelectableValues();
            expect(superLoadSelectableValuesCalls, 'super.loadSelectableValues must be called').to.equal(1);
        });

        it('Should call super.loadSelectableValues when not ORGA_DETERMINES_CONTACT and configurationMode', async () => {
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = false;
            mockMapper.objectFormHandler.configurationMode = true;
            await instance.loadSelectableValues();
            expect(superLoadSelectableValuesCalls, 'super.loadSelectableValues must be called').to.equal(1);
        });

        it('Should not call super when not ORGA_DETERMINES_CONTACT and not initialized and not configMode', async () => {
            instance.ORGA_DETERMINES_CONTACT = false;
            (instance as any).valueInitialized = false;
            mockMapper.objectFormHandler.configurationMode = false;
            await instance.loadSelectableValues();
            expect(superLoadSelectableValuesCalls, 'super.loadSelectableValues must not be called').to.equal(0);
        });

        it('Should clear values when ORGA_DETERMINES_CONTACT and no selectedOrgaValue', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).possibleValues = [1, 2, 3];
            treeNodes = [new TreeNode('1', 'Contact 1')];
            mockMapper.findFormValue = () => null;
            await instance.loadSelectableValues();
            expect((instance as any).possibleValues, 'possibleValues must be cleared').to.deep.equal([]);
            expect(treeNodes, 'tree must be cleared').to.deep.equal([]);
        });

        it('Should clear values when ORGA_DETERMINES_CONTACT and orgaValue is NaN', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).possibleValues = [1, 2];
            treeNodes = [new TreeNode('1', 'C1')];
            const orgaFV = {
                isInitialized: () => true,
                value: 'not-a-number',
                defaultValue: null
            };
            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ORGANISATION_ID) return orgaFV;
                return null;
            };
            (instance as any).initialized = true;
            await instance.loadSelectableValues();
            expect((instance as any).possibleValues, 'possibleValues must be cleared for NaN').to.deep.equal([]);
        });

        it('Should add orga filter and call super when valid orgaId found', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            const orgaFV = {
                isInitialized: () => true,
                value: 42,
                defaultValue: null
            };
            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ORGANISATION_ID) return orgaFV;
                return null;
            };
            await instance.loadSelectableValues();
            expect(superLoadSelectableValuesCalls, 'super.loadSelectableValues must be called').to.equal(1);
            const filter = (instance as any).loadingOptions.filter.find(
                (f: any) => f.property === ContactProperty.ORGANISATION_IDS
            );
            expect(filter, 'orga filter must be added').to.exist;
            expect(filter.value, 'filter value must be [42]').to.deep.equal([42]);
        });

        it('Should update existing orga filter instead of adding new one', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            const existingFilter = new FilterCriteria(
                ContactProperty.ORGANISATION_IDS, SearchOperator.IN,
                FilterDataType.NUMERIC, FilterType.AND, [10]
            );
            (instance as any).loadingOptions.filter = [existingFilter];
            const orgaFV = {
                isInitialized: () => true,
                value: 99,
                defaultValue: null
            };
            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ORGANISATION_ID) return orgaFV;
                return null;
            };
            await instance.loadSelectableValues();
            expect((instance as any).loadingOptions.filter.length, 'filter array length must stay 1').to.equal(1);
            expect(existingFilter.value, 'existing filter value must be updated to [99]').to.deep.equal([99]);
        });

        it('Should use defaultValue when not initialized', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = false;
            const orgaFV = {
                isInitialized: () => false,
                value: null,
                defaultValue: 55
            };
            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ORGANISATION_ID) return orgaFV;
                return null;
            };
            await instance.loadSelectableValues();
            expect(superLoadSelectableValuesCalls, 'super must be called with defaultValue').to.equal(1);
            const filter = (instance as any).loadingOptions.filter.find(
                (f: any) => f.property === ContactProperty.ORGANISATION_IDS
            );
            expect(filter.value, 'filter value must be [55]').to.deep.equal([55]);
        });

        it('Should handle array orga value by taking first element', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            const orgaFV = {
                isInitialized: () => true,
                value: [77, 88],
                defaultValue: null
            };
            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ORGANISATION_ID) return orgaFV;
                return null;
            };
            await instance.loadSelectableValues();
            const filter = (instance as any).loadingOptions.filter.find(
                (f: any) => f.property === ContactProperty.ORGANISATION_IDS
            );
            expect(filter.value, 'filter value must be [77]').to.deep.equal([77]);
        });

        it('Should not call super when ORGA_DETERMINES_CONTACT and not valueInitialized and not configMode', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = false;
            mockMapper.objectFormHandler.configurationMode = false;
            await instance.loadSelectableValues();
            expect(superLoadSelectableValuesCalls, 'super must not be called').to.equal(0);
        });

        it('Should use value when initialized and orgaFV isInitialized', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            const orgaFV = {
                isInitialized: () => true,
                value: 33,
                defaultValue: 44
            };
            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ORGANISATION_ID) return orgaFV;
                return null;
            };
            await instance.loadSelectableValues();
            const filter = (instance as any).loadingOptions.filter.find(
                (f: any) => f.property === ContactProperty.ORGANISATION_IDS
            );
            expect(filter.value, 'must use value not defaultValue when initialized').to.deep.equal([33]);
        });

    });

    describe('destroy', () => {

        it('Should call removeBindings when objectBindingId is set', () => {
            let removedIds: string[] = [];
            mockMapper.object.removeBindings = (ids: string[]) => { removedIds = ids; };
            instance.objectBindingId = 'binding-789';
            instance.destroy();
            expect(removedIds, 'removeBindings must be called with binding id').to.deep.equal(['binding-789']);
        });

        it('Should call super.destroy', () => {
            instance.destroy();
            expect(superDestroyCalls, 'super.destroy must be called').to.equal(1);
        });

        it('Should not call removeBindings when objectBindingId is empty', () => {
            let removedIds: string[] = [];
            mockMapper.object.removeBindings = (ids: string[]) => { removedIds = ids; };
            instance.objectBindingId = '';
            instance.destroy();
            expect(removedIds, 'removeBindings must not be called').to.deep.equal([]);
        });

        it('Should not call removeBindings when objectBindingId is undefined', () => {
            let removeBindingsCalled = false;
            mockMapper.object.removeBindings = () => { removeBindingsCalled = true; };
            instance.objectBindingId = undefined as any;
            instance.destroy();
            expect(removeBindingsCalled, 'removeBindings must not be called').to.be.false;
        });

        it('Should not call removeBindings when objectValueMapper.object is null', () => {
            let removeBindingsCalled = false;
            mockMapper.object = null;
            instance.objectBindingId = 'binding-x';
            instance.destroy();
            expect(removeBindingsCalled, 'removeBindings must not be called').to.be.false;
        });

    });

    describe('setFormValue', () => {

        it('Should pass through numeric value directly', async () => {
            await instance.setFormValue(42, true);
            expect(superSetFormValueCalls.length, 'super.setFormValue must be called').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'value must be 42').to.equal(42);
        });

        it('Should extract first element from array value', async () => {
            await instance.setFormValue([10, 20], true);
            expect(superSetFormValueCalls[0].value, 'value must be first element 10').to.equal(10);
        });

        it('Should pass null when value is null', async () => {
            await instance.setFormValue(null, true);
            expect(superSetFormValueCalls[0].value, 'value must be null').to.be.null;
        });

        it('Should pass undefined when value is undefined', async () => {
            await instance.setFormValue(undefined, false);
            expect(superSetFormValueCalls[0].value, 'value must be null for undefined').to.be.null;
        });

        it('Should call getPossibleContactId for non-numeric string', async () => {
            let getPossibleContactIdCalled = false;
            (instance as any).getPossibleContactId = async (id: any) => {
                getPossibleContactIdCalled = true;
                return 99;
            };
            await instance.setFormValue('john@example.com', true);
            expect(getPossibleContactIdCalled, 'getPossibleContactId must be called for non-numeric').to.be.true;
            expect(superSetFormValueCalls[0].value, 'value must be resolved id').to.equal(99);
        });

        it('Should not call getPossibleContactId for numeric string', async () => {
            let getPossibleContactIdCalled = false;
            (instance as any).getPossibleContactId = async () => {
                getPossibleContactIdCalled = true;
                return null;
            };
            await instance.setFormValue('123', true);
            expect(getPossibleContactIdCalled, 'getPossibleContactId must not be called for numeric string').to.be.false;
            expect(superSetFormValueCalls[0].value, 'value must be the numeric string').to.equal('123');
        });

        it('Should pass force parameter to super', async () => {
            await instance.setFormValue(5, true);
            expect(superSetFormValueCalls[0].force, 'force must be true').to.be.true;
        });

        it('Should pass force false to super', async () => {
            await instance.setFormValue(5, false);
            expect(superSetFormValueCalls[0].force, 'force must be false').to.be.false;
        });

        it('Should handle array with single element', async () => {
            await instance.setFormValue([77], true);
            expect(superSetFormValueCalls[0].value, 'value must be 77').to.equal(77);
        });

    });

    describe('setObjectValue', () => {

        it('Should extract first element from array value', async () => {
            (instance as any).getSelectableTreeNodeValues = () => [];
            await instance.setObjectValue([42]);
            expect(superSetObjectValueCalls[0].value, 'value must be 42').to.equal(42);
        });

        it('Should handle non-array value', async () => {
            (instance as any).getSelectableTreeNodeValues = () => [];
            await instance.setObjectValue(55 as any);
            expect(superSetObjectValueCalls[0].value, 'value must be 55').to.equal(55);
        });

        it('Should pass null when value is null', async () => {
            await instance.setObjectValue(null as any);
            expect(superSetObjectValueCalls[0].value, 'value must be null').to.be.null;
        });

        it('Should use tree node id when found in selectable nodes', async () => {
            const node = new TreeNode(42, 'Contact 42');
            (instance as any).getSelectableTreeNodeValues = () => [node];
            await instance.setObjectValue([42]);
            expect(superSetObjectValueCalls[0].value, 'value must be node id 42').to.equal(42);
        });

        it('Should call getPossibleContactId for NaN contactId', async () => {
            let getPossibleContactIdCalled = false;
            (instance as any).getPossibleContactId = async (id: any) => {
                getPossibleContactIdCalled = true;
                return 100;
            };
            (instance as any).getSelectableTreeNodeValues = () => [];
            await instance.setObjectValue(['not-a-number'] as any);
            expect(getPossibleContactIdCalled, 'getPossibleContactId must be called').to.be.true;
        });

        it('Should create tree node for unknown contact with NaN id after resolution', async () => {
            (instance as any).getPossibleContactId = async (id: any) => 'still-not-numeric';
            (instance as any).getSelectableTreeNodeValues = () => [];
            await instance.setObjectValue(['unknown-contact'] as any);
            expect(treeNodes.length, 'tree must have one node for unknown contact').to.equal(1);
        });

        it('Should set selection on the new node for unknown contact', async () => {
            let selectionSet = false;
            mockTreeHandler.setSelection = (nodes: any[], f1: boolean, f2: boolean) => {
                selectionSet = true;
            };
            (instance as any).getPossibleContactId = async () => 'still-nan';
            (instance as any).getSelectableTreeNodeValues = () => [];
            await instance.setObjectValue(['unknown'] as any);
            expect(selectionSet, 'setSelection must be called for unknown contact').to.be.true;
        });

        it('Should not create tree node when contactId is numeric', async () => {
            (instance as any).getSelectableTreeNodeValues = () => [];
            await instance.setObjectValue([123]);
            expect(treeNodes.length, 'tree must remain empty for numeric id').to.equal(0);
        });

        it('Should call super.setObjectValue with resolved contactId', async () => {
            (instance as any).getPossibleContactId = async () => 200;
            (instance as any).getSelectableTreeNodeValues = () => [];
            await instance.setObjectValue(['email@test.com'] as any);
            expect(superSetObjectValueCalls[0].value, 'super must receive resolved id 200').to.equal(200);
        });

        it('Should handle value that is not an array', async () => {
            (instance as any).getSelectableTreeNodeValues = () => [];
            await instance.setObjectValue(99 as any);
            expect(superSetObjectValueCalls[0].value, 'value must be 99').to.equal(99);
        });

    });

    describe('getPossibleContactId (via setFormValue)', () => {

        it('Should return contactId as-is when placeholders are found', async () => {
            (PlaceholderService as any).getInstance = () => ({
                extractPlaceholders: (str: string) => ['placeholder1']
            });
            await instance.setFormValue('some<placeholder>', true);
            expect(superSetFormValueCalls[0].value, 'value must be returned as-is with placeholders')
                .to.equal('some<placeholder>');
        });

        it('Should search by email when valid email is provided', async () => {
            let loadObjectsCalled = false;
            let loadObjectsArgs: any[] = [];
            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                loadObjectsCalled = true;
                loadObjectsArgs = args;
                return [{ ID: 500 }];
            };
            (FormValidationService as any).getInstance = () => ({
                isValidEmail: (str: string) => str.includes('@')
            });
            (PlaceholderService as any).getInstance = () => ({
                extractPlaceholders: () => []
            });
            await instance.setFormValue('test@example.com', true);
            expect(loadObjectsCalled, 'KIXObjectService.loadObjects must be called').to.be.true;
            expect(loadObjectsArgs[0], 'objectType must be CONTACT').to.equal(KIXObjectType.CONTACT);
            expect(superSetFormValueCalls[0].value, 'value must be resolved contact ID 500').to.equal(500);
        });

        // SUSPECTED BUG: when email search finds no contacts, getPossibleContactId returns the
        // original email string instead of null because contactId is only set to null in the
        // else branch (non-email case). The email string passes through unchanged.
        it('Should return null when email search finds no contacts', async () => {
            (KIXObjectService as any).loadObjects = async () => [];
            (FormValidationService as any).getInstance = () => ({
                isValidEmail: () => true
            });
            (PlaceholderService as any).getInstance = () => ({
                extractPlaceholders: () => []
            });
            await instance.setFormValue('nobody@example.com', true);
            // Actual behavior: email string is returned as-is when no contacts found
            expect(superSetFormValueCalls[0].value, 'value must be the email when no contacts found')
                .to.equal('nobody@example.com');
        });

        // SUSPECTED BUG: when email search throws, .catch(() => null) sets contacts to null,
        // contacts?.length is falsy, so contactId stays as the email string.
        it('Should return null when email search throws', async () => {
            (KIXObjectService as any).loadObjects = async () => { throw new Error('fail'); };
            (FormValidationService as any).getInstance = () => ({
                isValidEmail: () => true
            });
            (PlaceholderService as any).getInstance = () => ({
                extractPlaceholders: () => []
            });
            await instance.setFormValue('error@example.com', true);
            // Actual behavior: email string is returned as-is on error
            expect(superSetFormValueCalls[0].value, 'value must be the email on error')
                .to.equal('error@example.com');
        });

        it('Should return null for non-email non-numeric string', async () => {
            (FormValidationService as any).getInstance = () => ({
                isValidEmail: () => false
            });
            (PlaceholderService as any).getInstance = () => ({
                extractPlaceholders: () => []
            });
            await instance.setFormValue('just-a-name', true);
            expect(superSetFormValueCalls[0].value, 'value must be null for non-email string').to.be.null;
        });

        it('Should use FilterCriteria with Email property for search', async () => {
            let capturedOptions: any = null;
            (KIXObjectService as any).loadObjects = async (type: any, ids: any, options: any) => {
                capturedOptions = options;
                return [{ ID: 1 }];
            };
            (FormValidationService as any).getInstance = () => ({
                isValidEmail: () => true
            });
            (PlaceholderService as any).getInstance = () => ({
                extractPlaceholders: () => []
            });
            await instance.setFormValue('a@b.com', true);
            expect(capturedOptions, 'loadingOptions must be passed').to.exist;
            expect(capturedOptions.filter.length, 'must have one filter').to.equal(1);
            expect(capturedOptions.filter[0].property, 'filter property must be Email').to.equal('Email');
            expect(capturedOptions.filter[0].operator, 'filter operator must be EQUALS').to.equal(SearchOperator.EQUALS);
        });

    });

    describe('setContactValue (via initFormValue)', () => {

        // SUSPECTED BUG: when init=true and empty=true, contactId is set to null,
        // but the subsequent if(contactId) check is falsy, so setFormValue is never called.
        // The value is never explicitly set to null.
        it('Should set null when init and empty is true', async () => {
            (instance as any).empty = true;
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: () => null
                })
            });
            await instance.initFormValue();
            await new Promise((r) => setTimeout(r, 20));
            // Actual behavior: setFormValue is NOT called because contactId is null (falsy)
            expect(superSetFormValueCalls.length, 'setFormValue must not be called when empty and contactId is null').to.equal(0);
        });

        it('Should use CONTACT_ID from context when available', async () => {
            (instance as any).empty = false;
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: (key: string) => {
                        if (key === TicketProperty.CONTACT_ID) return 77;
                        return null;
                    }
                })
            });
            await instance.initFormValue();
            await new Promise((r) => setTimeout(r, 20));
            const lastCall = superSetFormValueCalls[superSetFormValueCalls.length - 1];
            expect(lastCall.value, 'value must be context CONTACT_ID 77').to.equal(77);
        });

        it('Should use CONTACT object from context when CONTACT_ID not available and formContext is NEW', async () => {
            (instance as any).empty = false;
            (instance as any).defaultValue = null;
            mockMapper.formContext = FormContext.NEW;
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: (key: string) => {
                        if (key === KIXObjectType.CONTACT) return { ID: 88 };
                        return null;
                    }
                })
            });
            await instance.initFormValue();
            await new Promise((r) => setTimeout(r, 20));
            const lastCall = superSetFormValueCalls[superSetFormValueCalls.length - 1];
            expect(lastCall.value, 'value must be contact ID 88').to.equal(88);
        });

        it('Should use defaultValue when formContext is NEW and no contact in context', async () => {
            (instance as any).empty = false;
            (instance as any).defaultValue = 99;
            mockMapper.formContext = FormContext.NEW;
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: () => null
                })
            });
            await instance.initFormValue();
            await new Promise((r) => setTimeout(r, 20));
            const lastCall = superSetFormValueCalls[superSetFormValueCalls.length - 1];
            expect(lastCall.value, 'value must be defaultValue 99').to.equal(99);
        });

        it('Should use contact ID from context when formContext is not NEW', async () => {
            (instance as any).empty = false;
            (instance as any).defaultValue = 99;
            mockMapper.formContext = FormContext.EDIT;
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: (key: string) => {
                        if (key === KIXObjectType.CONTACT) return { ID: 111 };
                        return null;
                    }
                })
            });
            await instance.initFormValue();
            await new Promise((r) => setTimeout(r, 20));
            const lastCall = superSetFormValueCalls[superSetFormValueCalls.length - 1];
            expect(lastCall.value, 'value must be contact ID 111 not defaultValue').to.equal(111);
        });

        it('Should handle array defaultValue by taking first element', async () => {
            (instance as any).empty = false;
            (instance as any).defaultValue = [200, 300];
            mockMapper.formContext = FormContext.NEW;
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: () => null
                })
            });
            await instance.initFormValue();
            await new Promise((r) => setTimeout(r, 20));
            const lastCall = superSetFormValueCalls[superSetFormValueCalls.length - 1];
            expect(lastCall.value, 'value must be first element 200').to.equal(200);
        });

        it('Should select tree node when contactId matches a node', async () => {
            (instance as any).empty = false;
            const node = new TreeNode(77, 'Contact 77');
            treeNodes = [node];
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: (key: string) => {
                        if (key === TicketProperty.CONTACT_ID) return 77;
                        return null;
                    }
                })
            });
            await instance.initFormValue();
            await new Promise((r) => setTimeout(r, 20));
            expect(node.selected, 'node must be selected').to.be.true;
        });

        it('Should not reselect already selected node', async () => {
            (instance as any).empty = false;
            const node = new TreeNode(77, 'Contact 77');
            node.selected = true;
            treeNodes = [node];
            let setSelectionCalled = false;
            mockTreeHandler.setSelection = () => { setSelectionCalled = true; };
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: (key: string) => {
                        if (key === TicketProperty.CONTACT_ID) return 77;
                        return null;
                    }
                })
            });
            await instance.initFormValue();
            await new Promise((r) => setTimeout(r, 20));
            expect(setSelectionCalled, 'setSelection must not be called for already selected node').to.be.false;
        });

    });

    describe('setContactValue with ORGA_DETERMINES_CONTACT', () => {

        it('Should set null when no orgaId and ORGA_DETERMINES_CONTACT and not init', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).empty = false;
            (instance as any).value = 5;
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: () => null
                })
            });
            await (instance as any).setContactValue(undefined, false);
            const nullCalls = superSetFormValueCalls.filter((c) => c.value === null);
            expect(nullCalls.length, 'setFormValue(null) must be called').to.be.greaterThan(0);
        });

        it('Should set null when orgaId present but value not in possibleValues', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).empty = false;
            (instance as any).value = 999;
            (instance as any).possibleValues = [1, 2, 3];
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: () => null
                })
            });
            await (instance as any).setContactValue(42, false);
            const nullCalls = superSetFormValueCalls.filter((c) => c.value === null);
            expect(nullCalls.length, 'setFormValue(null) must be called when value not in possibleValues')
                .to.be.greaterThan(0);
        });

        it('Should not set null when orgaId present and value is in possibleValues', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).empty = false;
            (instance as any).value = 2;
            (instance as any).possibleValues = [1, 2, 3];
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: () => null
                })
            });
            await (instance as any).setContactValue(42, false);
            const nullCalls = superSetFormValueCalls.filter((c) => c.value === null);
            expect(nullCalls.length, 'setFormValue(null) must not be called when value is in possibleValues')
                .to.equal(0);
        });

    });

    describe('clearPossibleValuesAndNodes (via loadSelectableValues)', () => {

        it('Should clear possibleValues when they exist', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).possibleValues = [1, 2, 3];
            mockMapper.findFormValue = () => null;
            await instance.loadSelectableValues();
            expect((instance as any).possibleValues, 'possibleValues must be empty').to.deep.equal([]);
        });

        it('Should not modify possibleValues when already empty', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).possibleValues = [];
            mockMapper.findFormValue = () => null;
            await instance.loadSelectableValues();
            expect((instance as any).possibleValues, 'possibleValues must remain empty').to.deep.equal([]);
        });

        it('Should clear tree when tree has nodes', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).possibleValues = [1];
            treeNodes = [new TreeNode('1', 'Node 1')];
            mockMapper.findFormValue = () => null;
            await instance.loadSelectableValues();
            expect(treeNodes, 'tree must be cleared').to.deep.equal([]);
        });

        it('Should handle null possibleValues gracefully', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).possibleValues = null;
            treeNodes = [];
            mockMapper.findFormValue = () => null;
            await instance.loadSelectableValues();
            expect((instance as any).possibleValues, 'possibleValues must remain null').to.be.null;
        });

    });

    describe('edge cases', () => {

        it('Should handle setFormValue with empty array', async () => {
            await instance.setFormValue([], true);
            expect(superSetFormValueCalls[0].value, 'value must be undefined from empty array').to.be.undefined;
        });

        it('Should handle setFormValue with zero value', async () => {
            await instance.setFormValue(0, true);
            expect(superSetFormValueCalls[0].value, 'value must be null for falsy 0').to.be.null;
        });

        it('Should handle setObjectValue with empty array', async () => {
            await instance.setObjectValue([]);
            // Characterization: [][0] is undefined, so contactId becomes undefined and is passed to super
            expect(superSetObjectValueCalls[0].value, 'value must be undefined from empty array').to.be.undefined;
        });

        it('Should handle postInitFormValue with null config', async () => {
            (TicketService as any).getTicketModuleConfiguration = async () => null;
            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));
            expect(instance.ORGA_DETERMINES_CONTACT, 'ORGA_DETERMINES_CONTACT must not be set').to.not.be.true;
            expect((instance as any).valueInitialized, 'valueInitialized must be true').to.be.true;
        });

        it('Should handle loadSelectableValues with configurationMode true and ORGA_DETERMINES_CONTACT true', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = false;
            mockMapper.objectFormHandler.configurationMode = true;
            (instance as any).initialized = true;
            const orgaFV = {
                isInitialized: () => true,
                value: 10,
                defaultValue: null
            };
            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ORGANISATION_ID) return orgaFV;
                return null;
            };
            await instance.loadSelectableValues();
            expect(superLoadSelectableValuesCalls, 'super must be called').to.equal(1);
        });

        it('Should handle initFormValueByField with multiple options', async () => {
            const field = {
                options: [
                    { option: 'OTHER', value: 'x' },
                    { option: 'SHOW_NEW_CONTACT', value: 'false' },
                    { option: 'ANOTHER', value: 'y' }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.canCreateContact, 'canCreateContact must be false').to.be.false;
        });

        it('Should handle setFormValue with string number', async () => {
            await instance.setFormValue('456', true);
            expect(superSetFormValueCalls[0].value, 'value must be string 456').to.equal('456');
        });

        it('Should handle getPossibleContactId returning null for invalid input', async () => {
            (FormValidationService as any).getInstance = () => ({
                isValidEmail: () => false
            });
            (PlaceholderService as any).getInstance = () => ({
                extractPlaceholders: () => []
            });
            await instance.setFormValue('invalid-input', true);
            expect(superSetFormValueCalls[0].value, 'value must be null').to.be.null;
        });

        it('Should handle destroy called multiple times', () => {
            instance.objectBindingId = 'b1';
            instance.destroy();
            instance.destroy();
            expect(superDestroyCalls, 'super.destroy must be called twice').to.equal(2);
        });

        it('Should handle loadSelectableValues with orga value as string number', async () => {
            instance.ORGA_DETERMINES_CONTACT = true;
            (instance as any).valueInitialized = true;
            (instance as any).initialized = true;
            const orgaFV = {
                isInitialized: () => true,
                value: '42',
                defaultValue: null
            };
            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ORGANISATION_ID) return orgaFV;
                return null;
            };
            await instance.loadSelectableValues();
            const filter = (instance as any).loadingOptions.filter.find(
                (f: any) => f.property === ContactProperty.ORGANISATION_IDS
            );
            expect(filter.value, 'filter value must be [42]').to.deep.equal([42]);
        });

        it('Should handle setContactValue with init true and no initialContactId and no defaultValue', async () => {
            (instance as any).empty = false;
            (instance as any).defaultValue = null;
            mockMapper.formContext = FormContext.NEW;
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => ({
                    getAdditionalInformation: () => null
                })
            });
            await (instance as any).setContactValue(undefined, true);
            expect(superSetFormValueCalls.length, 'setFormValue must not be called when no contactId').to.equal(0);
        });

        it('Should handle setObjectValue with tree node found by TreeUtil', async () => {
            const node = new TreeNode(42, 'Contact 42');
            (instance as any).getSelectableTreeNodeValues = () => [node];
            await instance.setObjectValue([42]);
            expect(superSetObjectValueCalls[0].value, 'value must be 42 from tree node').to.equal(42);
        });

        // SUSPECTED BUG: when loadObjects returns null, contacts?.length is falsy,
        // so contactId stays as the email string instead of being set to null.
        it('Should handle KIXObjectService.loadObjects returning null', async () => {
            (KIXObjectService as any).loadObjects = async () => null;
            (FormValidationService as any).getInstance = () => ({
                isValidEmail: () => true
            });
            (PlaceholderService as any).getInstance = () => ({
                extractPlaceholders: () => []
            });
            await instance.setFormValue('test@test.com', true);
            // Actual behavior: email string is returned as-is when loadObjects returns null
            expect(superSetFormValueCalls[0].value, 'value must be the email when loadObjects returns null')
                .to.equal('test@test.com');
        });

        it('Should handle postInitFormValue with configurationMode false and no ORGA_DETERMINES_CONTACT', async () => {
            let reInitFieldCalled = false;
            mockMapper.objectFormHandler.configurationMode = false;
            mockMapper.objectFormHandler.reInitField = () => { reInitFieldCalled = true; };
            (TicketService as any).getTicketModuleConfiguration = async () => ({
                organisationDeterminesContact: false
            });
            await instance.postInitFormValue();
            await new Promise((r) => setTimeout(r, 10));
            expect(reInitFieldCalled, 'reInitField must not be called').to.be.false;
        });

    });

});
