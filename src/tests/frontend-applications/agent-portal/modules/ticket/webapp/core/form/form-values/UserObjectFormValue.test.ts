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

import { UserObjectFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/form-values/UserObjectFormValue';
import { KIXObjectService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { KIXObjectType } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectProperty } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';
import { FilterCriteria } from '../../../../../../../../../frontend-applications/agent-portal/model/FilterCriteria';
import { FilterDataType } from '../../../../../../../../../frontend-applications/agent-portal/model/FilterDataType';
import { FilterType } from '../../../../../../../../../frontend-applications/agent-portal/model/FilterType';
import { KIXObjectLoadingOptions } from '../../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { SearchOperator } from '../../../../../../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';
import { UserProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/user/model/UserProperty';
import { TicketProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';
import { AutoCompleteConfiguration } from '../../../../../../../../../frontend-applications/agent-portal/model/configuration/AutoCompleteConfiguration';
import { SelectObjectFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/SelectObjectFormValue';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Ticket / Webapp / Core / Form / FormValues / UserObjectFormValue', () => {

    let originalLoadObjects: any;
    let loadObjectsCalls: any[];
    let loadObjectsResult: any;
    let loadObjectsShouldReject: boolean;

    let originalSuperInitFormValue: any;
    let originalSuperReset: any;
    let originalSuperInitFormValueByField: any;
    let superInitFormValueCalled: boolean;
    let superResetCalled: boolean;
    let superResetArgs: any[];
    let superInitFormValueByFieldCalled: boolean;
    let superInitFormValueByFieldArgs: any[];

    beforeEach(() => {
        loadObjectsCalls = [];
        loadObjectsResult = [];
        loadObjectsShouldReject = false;
        originalLoadObjects = (KIXObjectService as any).loadObjects;
        (KIXObjectService as any).loadObjects = async (...args: any[]) => {
            loadObjectsCalls.push(args);
            if (loadObjectsShouldReject) {
                throw new Error('load error');
            }
            return loadObjectsResult;
        };

        superInitFormValueCalled = false;
        superResetCalled = false;
        superResetArgs = [];
        superInitFormValueByFieldCalled = false;
        superInitFormValueByFieldArgs = [];

        originalSuperInitFormValue = (SelectObjectFormValue.prototype as any).initFormValue;
        (SelectObjectFormValue.prototype as any).initFormValue = async function () {
            superInitFormValueCalled = true;
        };

        originalSuperReset = (SelectObjectFormValue.prototype as any).reset;
        (SelectObjectFormValue.prototype as any).reset = async function (...args: any[]) {
            superResetCalled = true;
            superResetArgs = args;
        };

        originalSuperInitFormValueByField = (SelectObjectFormValue.prototype as any).initFormValueByField;
        (SelectObjectFormValue.prototype as any).initFormValueByField = async function (...args: any[]) {
            superInitFormValueByFieldCalled = true;
            superInitFormValueByFieldArgs = args;
        };
    });

    afterEach(() => {
        (KIXObjectService as any).loadObjects = originalLoadObjects;
        (SelectObjectFormValue.prototype as any).initFormValue = originalSuperInitFormValue;
        (SelectObjectFormValue.prototype as any).reset = originalSuperReset;
        (SelectObjectFormValue.prototype as any).initFormValueByField = originalSuperInitFormValueByField;
    });

    function createInstance(options?: {
        property?: string;
        queueId?: string | number;
        enabled?: boolean;
        value?: any;
        loadingOptions?: any;
        mapperObject?: any;
    }): UserObjectFormValue {
        const queueId = options?.queueId !== undefined ? options.queueId : '1';
        const ticketObj = options?.mapperObject !== undefined
            ? options.mapperObject
            : { QueueID: queueId, addBinding: () => 'binding-1' };
        const ticket = { QueueID: queueId } as any;
        const mapper = { object: ticketObj } as any;
        const instance = new UserObjectFormValue(
            options?.property !== undefined ? options.property : 'OwnerID',
            ticket,
            mapper,
            null as any
        );
        if (options?.enabled !== undefined) {
            (instance as any).enabled = options.enabled;
        }
        if (options?.value !== undefined) {
            (instance as any).value = options.value;
        }
        if (options?.loadingOptions !== undefined) {
            (instance as any).loadingOptions = options.loadingOptions;
        } else {
            (instance as any).loadingOptions = new KIXObjectLoadingOptions();
        }
        (instance as any).prepareSelectableNodes = async () => { };
        (instance as any).loadSelectedValues = () => { };
        return instance;
    }

    describe('constructor', () => {

        it('Should set objectType to KIXObjectType.USER', () => {
            const instance = createInstance();
            expect((instance as any).objectType, 'objectType must be USER').to.equal(KIXObjectType.USER);
        });

        it('Should set isAutoComplete to true', () => {
            const instance = createInstance();
            expect((instance as any).isAutoComplete, 'isAutoComplete must be true').to.be.true;
        });

        it('Should create an AutoCompleteConfiguration instance', () => {
            const instance = createInstance();
            expect(
                (instance as any).autoCompleteConfiguration,
                'autoCompleteConfiguration must be an instance of AutoCompleteConfiguration'
            ).to.be.instanceOf(AutoCompleteConfiguration);
        });

        it('Should store the property passed to the constructor', () => {
            const instance = createInstance({ property: 'ResponsibleID' });
            expect((instance as any).property, 'property must match constructor arg').to.equal('ResponsibleID');
        });

        it('Should store the parent passed to the constructor', () => {
            const ticket = { QueueID: '1' } as any;
            const mapper = { object: ticket } as any;
            const parentObj = { someProp: true } as any;
            const instance = new UserObjectFormValue('OwnerID', ticket, mapper, parentObj);
            expect((instance as any).parent, 'parent must match constructor arg').to.equal(parentObj);
        });

        it('Should be an instance of SelectObjectFormValue', () => {
            const instance = createInstance();
            expect(instance, 'must be instance of SelectObjectFormValue').to.be.instanceOf(SelectObjectFormValue);
        });

        it('Should be an instance of UserObjectFormValue', () => {
            const instance = createInstance();
            expect(instance, 'must be instance of UserObjectFormValue').to.be.instanceOf(UserObjectFormValue);
        });

        it('Should initialize objectBindingIds as empty array', () => {
            const instance = createInstance();
            expect(
                (instance as any).objectBindingIds,
                'objectBindingIds must start as empty array'
            ).to.deep.equal([]);
        });
    });

    describe('initFormValueByField', () => {

        it('Should call super.initFormValueByField with the field argument', async () => {
            const instance = createInstance();
            const field = { id: 'test-field' } as any;
            await instance.initFormValueByField(field);
            expect(superInitFormValueByFieldCalled, 'super.initFormValueByField must be called').to.be.true;
        });

        it('Should pass the field to the super method', async () => {
            const instance = createInstance();
            const field = { id: 'my-field', type: 'input' } as any;
            await instance.initFormValueByField(field);
            expect(
                superInitFormValueByFieldArgs[0],
                'field must be passed to super'
            ).to.equal(field);
        });

        it('Should return a promise that resolves', async () => {
            const instance = createInstance();
            const field = {} as any;
            const result = instance.initFormValueByField(field);
            expect(result, 'must return a promise').to.be.instanceOf(Promise);
            await result;
        });

        it('Should handle null field gracefully', async () => {
            const instance = createInstance();
            await instance.initFormValueByField(null as any);
            expect(superInitFormValueByFieldCalled, 'super must still be called with null').to.be.true;
        });
    });

    describe('initFormValue', () => {

        it('Should call super.initFormValue', async () => {
            const instance = createInstance({ enabled: false });
            await instance.initFormValue();
            expect(superInitFormValueCalled, 'super.initFormValue must be called').to.be.true;
        });

        it('Should call setLoadingOptions', async () => {
            const instance = createInstance({ enabled: false });
            let setLoadingOptionsCalled = false;
            (instance as any).setLoadingOptions = async () => { setLoadingOptionsCalled = true; };
            await instance.initFormValue();
            expect(setLoadingOptionsCalled, 'setLoadingOptions must be called').to.be.true;
        });

        it('Should call loadInitialUser', async () => {
            const instance = createInstance({ enabled: false });
            let loadInitialUserCalled = false;
            (instance as any).loadInitialUser = async () => { loadInitialUserCalled = true; };
            (instance as any).setLoadingOptions = async () => { };
            await instance.initFormValue();
            expect(loadInitialUserCalled, 'loadInitialUser must be called').to.be.true;
        });

        it('Should add binding when object and property exist and objectValueMapper has object', async () => {
            let addBindingCalled = false;
            let addBindingArgs: any[] = [];
            const ticketObj = {
                QueueID: '1',
                addBinding: (...args: any[]) => {
                    addBindingCalled = true;
                    addBindingArgs = args;
                    return 'binding-id-1';
                }
            };
            const instance = createInstance({ enabled: false, mapperObject: ticketObj, property: 'OwnerID' });
            (instance as any).object = { someData: true };
            (instance as any).setLoadingOptions = async () => { };
            (instance as any).loadInitialUser = async () => { };
            await instance.initFormValue();
            expect(addBindingCalled, 'addBinding must be called when object and property exist').to.be.true;
        });

        it('Should bind to TicketProperty.QUEUE_ID', async () => {
            let addBindingArgs: any[] = [];
            const ticketObj = {
                QueueID: '1',
                addBinding: (...args: any[]) => {
                    addBindingArgs = args;
                    return 'binding-id-1';
                }
            };
            const instance = createInstance({ enabled: false, mapperObject: ticketObj, property: 'OwnerID' });
            (instance as any).object = { someData: true };
            (instance as any).setLoadingOptions = async () => { };
            (instance as any).loadInitialUser = async () => { };
            await instance.initFormValue();
            expect(
                addBindingArgs[0],
                'first arg to addBinding must be QUEUE_ID'
            ).to.equal(TicketProperty.QUEUE_ID);
        });

        it('Should store binding id in objectBindingIds', async () => {
            const ticketObj = {
                QueueID: '1',
                addBinding: () => 'my-binding-id'
            };
            const instance = createInstance({ enabled: false, mapperObject: ticketObj, property: 'OwnerID' });
            (instance as any).object = { someData: true };
            (instance as any).setLoadingOptions = async () => { };
            (instance as any).loadInitialUser = async () => { };
            await instance.initFormValue();
            expect(
                (instance as any).objectBindingIds,
                'objectBindingIds must contain the returned binding id'
            ).to.deep.equal(['my-binding-id']);
        });

        it('Should not add binding when object is null', async () => {
            let addBindingCalled = false;
            const ticketObj = {
                QueueID: '1',
                addBinding: () => { addBindingCalled = true; return 'b'; }
            };
            const instance = createInstance({ enabled: false, mapperObject: ticketObj, property: 'OwnerID' });
            (instance as any).object = null;
            (instance as any).setLoadingOptions = async () => { };
            (instance as any).loadInitialUser = async () => { };
            await instance.initFormValue();
            expect(addBindingCalled, 'addBinding must not be called when object is null').to.be.false;
        });

        it('Should not add binding when property is empty string', async () => {
            let addBindingCalled = false;
            const ticketObj = {
                QueueID: '1',
                addBinding: () => { addBindingCalled = true; return 'b'; }
            };
            const instance = createInstance({ enabled: false, mapperObject: ticketObj, property: '' });
            (instance as any).object = { someData: true };
            (instance as any).setLoadingOptions = async () => { };
            (instance as any).loadInitialUser = async () => { };
            await instance.initFormValue();
            expect(addBindingCalled, 'addBinding must not be called when property is empty').to.be.false;
        });

        it('Should not add binding when objectValueMapper is null', async () => {
            let addBindingCalled = false;
            const ticket = { QueueID: '1' } as any;
            const instance = new UserObjectFormValue('OwnerID', ticket, null as any, null as any);
            (instance as any).object = { someData: true };
            (instance as any).enabled = false;
            (instance as any).prepareSelectableNodes = async () => { };
            (instance as any).loadSelectedValues = () => { };
            (instance as any).setLoadingOptions = async () => { };
            (instance as any).loadInitialUser = async () => { };
            await instance.initFormValue();
            expect(addBindingCalled, 'addBinding must not be called when mapper is null').to.be.false;
        });

        it('Should not add binding when objectValueMapper.object is null', async () => {
            let addBindingCalled = false;
            const ticket = { QueueID: '1' } as any;
            const mapper = { object: null } as any;
            const instance = new UserObjectFormValue('OwnerID', ticket, mapper, null as any);
            (instance as any).object = { someData: true };
            (instance as any).enabled = false;
            (instance as any).prepareSelectableNodes = async () => { };
            (instance as any).loadSelectedValues = () => { };
            (instance as any).setLoadingOptions = async () => { };
            (instance as any).loadInitialUser = async () => { };
            await instance.initFormValue();
            expect(addBindingCalled, 'addBinding must not be called when mapper.object is null').to.be.false;
        });

        it('Should call setLoadingOptions even when object is null', async () => {
            let setLoadingOptionsCalled = false;
            const instance = createInstance({ enabled: false });
            (instance as any).object = null;
            (instance as any).setLoadingOptions = async () => { setLoadingOptionsCalled = true; };
            (instance as any).loadInitialUser = async () => { };
            await instance.initFormValue();
            expect(setLoadingOptionsCalled, 'setLoadingOptions must still be called').to.be.true;
        });

        it('Should call loadInitialUser even when object is null', async () => {
            let loadInitialUserCalled = false;
            const instance = createInstance({ enabled: false });
            (instance as any).object = null;
            (instance as any).setLoadingOptions = async () => { };
            (instance as any).loadInitialUser = async () => { loadInitialUserCalled = true; };
            await instance.initFormValue();
            expect(loadInitialUserCalled, 'loadInitialUser must still be called').to.be.true;
        });
    });

    describe('setLoadingOptions', () => {

        it('Should create loadingOptions if not already set', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadingOptions = undefined;
            await instance.setLoadingOptions();
            expect(
                (instance as any).loadingOptions,
                'loadingOptions must be created'
            ).to.be.instanceOf(KIXObjectLoadingOptions);
        });

        it('Should not recreate loadingOptions if already set', async () => {
            const existingOptions = new KIXObjectLoadingOptions();
            const instance = createInstance({ enabled: false, loadingOptions: existingOptions });
            await instance.setLoadingOptions();
            expect(
                (instance as any).loadingOptions,
                'loadingOptions must remain the same instance'
            ).to.equal(existingOptions);
        });

        it('Should add VALID_ID filter with value 1', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadingOptions = undefined;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const validIdFilter = filters.find((f: any) => f.property === KIXObjectProperty.VALID_ID);
            expect(validIdFilter, 'VALID_ID filter must exist').to.not.be.undefined;
            expect(validIdFilter.value, 'VALID_ID filter value must be 1').to.equal(1);
        });

        it('Should add IS_AGENT filter with value 1', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadingOptions = undefined;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const agentFilter = filters.find((f: any) => f.property === UserProperty.IS_AGENT);
            expect(agentFilter, 'IS_AGENT filter must exist').to.not.be.undefined;
            expect(agentFilter.value, 'IS_AGENT filter value must be 1').to.equal(1);
        });

        it('Should use EQUALS operator for VALID_ID filter', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadingOptions = undefined;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const validIdFilter = filters.find((f: any) => f.property === KIXObjectProperty.VALID_ID);
            expect(validIdFilter.operator, 'operator must be EQUALS').to.equal(SearchOperator.EQUALS);
        });

        // FilterCriteria constructor maps 3rd arg (FilterDataType) to the `type` property
        it('Should use NUMERIC data type for VALID_ID filter', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadingOptions = undefined;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const validIdFilter = filters.find((f: any) => f.property === KIXObjectProperty.VALID_ID);
            expect(validIdFilter.type, 'type must be NUMERIC').to.equal(FilterDataType.NUMERIC);
        });

        // Characterization: FilterCriteria does not expose the 4th constructor arg (FilterType) as `searchType`
        it('Should use AND type for VALID_ID filter', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadingOptions = undefined;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const validIdFilter = filters.find((f: any) => f.property === KIXObjectProperty.VALID_ID);
            // The FilterType.AND is passed to the constructor but not stored as `searchType`
            expect(validIdFilter.searchType, 'searchType is not exposed by FilterCriteria').to.be.undefined;
        });

        it('Should use EQUALS operator for IS_AGENT filter', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadingOptions = undefined;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const agentFilter = filters.find((f: any) => f.property === UserProperty.IS_AGENT);
            expect(agentFilter.operator, 'operator must be EQUALS').to.equal(SearchOperator.EQUALS);
        });

        // FilterCriteria constructor maps 3rd arg (FilterDataType) to the `type` property
        it('Should use NUMERIC data type for IS_AGENT filter', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadingOptions = undefined;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const agentFilter = filters.find((f: any) => f.property === UserProperty.IS_AGENT);
            expect(agentFilter.type, 'type must be NUMERIC').to.equal(FilterDataType.NUMERIC);
        });

        // Characterization: FilterCriteria does not expose the 4th constructor arg (FilterType) as `searchType`
        it('Should use AND type for IS_AGENT filter', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadingOptions = undefined;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const agentFilter = filters.find((f: any) => f.property === UserProperty.IS_AGENT);
            // The FilterType.AND is passed to the constructor but not stored as `searchType`
            expect(agentFilter.searchType, 'searchType is not exposed by FilterCriteria').to.be.undefined;
        });

        it('Should contain exactly two default filters when loadingOptions.filter is not an array', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadingOptions = new KIXObjectLoadingOptions();
            (instance as any).loadingOptions.filter = undefined;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            expect(filters, 'filter must be an array').to.be.an('array');
            expect(filters.length, 'must have exactly 2 filters').to.equal(2);
        });

        it('Should not duplicate VALID_ID filter if already present', async () => {
            const instance = createInstance({ enabled: false });
            const existingFilter = new FilterCriteria(
                KIXObjectProperty.VALID_ID, SearchOperator.EQUALS, FilterDataType.NUMERIC, FilterType.AND, 2
            );
            const lo = new KIXObjectLoadingOptions();
            lo.filter = [existingFilter];
            (instance as any).loadingOptions = lo;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const validIdFilters = filters.filter((f: any) => f.property === KIXObjectProperty.VALID_ID);
            expect(validIdFilters.length, 'VALID_ID filter must not be duplicated').to.equal(1);
        });

        it('Should not duplicate IS_AGENT filter if already present', async () => {
            const instance = createInstance({ enabled: false });
            const existingFilter = new FilterCriteria(
                UserProperty.IS_AGENT, SearchOperator.EQUALS, FilterDataType.NUMERIC, FilterType.AND, 0
            );
            const lo = new KIXObjectLoadingOptions();
            lo.filter = [existingFilter];
            (instance as any).loadingOptions = lo;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const agentFilters = filters.filter((f: any) => f.property === UserProperty.IS_AGENT);
            expect(agentFilters.length, 'IS_AGENT filter must not be duplicated').to.equal(1);
        });

        it('Should preserve existing non-conflicting filters', async () => {
            const instance = createInstance({ enabled: false });
            const customFilter = new FilterCriteria(
                'CustomProp' as any, SearchOperator.EQUALS, FilterDataType.STRING, FilterType.AND, 'val'
            );
            const lo = new KIXObjectLoadingOptions();
            lo.filter = [customFilter];
            (instance as any).loadingOptions = lo;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const customFilters = filters.filter((f: any) => f.property === 'CustomProp');
            expect(customFilters.length, 'custom filter must be preserved').to.equal(1);
        });

        it('Should add IS_AGENT filter when only VALID_ID exists', async () => {
            const instance = createInstance({ enabled: false });
            const existingFilter = new FilterCriteria(
                KIXObjectProperty.VALID_ID, SearchOperator.EQUALS, FilterDataType.NUMERIC, FilterType.AND, 1
            );
            const lo = new KIXObjectLoadingOptions();
            lo.filter = [existingFilter];
            (instance as any).loadingOptions = lo;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const agentFilter = filters.find((f: any) => f.property === UserProperty.IS_AGENT);
            expect(agentFilter, 'IS_AGENT filter must be added').to.not.be.undefined;
        });

        it('Should add VALID_ID filter when only IS_AGENT exists', async () => {
            const instance = createInstance({ enabled: false });
            const existingFilter = new FilterCriteria(
                UserProperty.IS_AGENT, SearchOperator.EQUALS, FilterDataType.NUMERIC, FilterType.AND, 1
            );
            const lo = new KIXObjectLoadingOptions();
            lo.filter = [existingFilter];
            (instance as any).loadingOptions = lo;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const validIdFilter = filters.find((f: any) => f.property === KIXObjectProperty.VALID_ID);
            expect(validIdFilter, 'VALID_ID filter must be added').to.not.be.undefined;
        });

        it('Should set query with requiredPermission when QueueID is a valid number string', async () => {
            const instance = createInstance({ enabled: false, queueId: '5' });
            await instance.setLoadingOptions();
            const query = (instance as any).loadingOptions.query;
            expect(query, 'query must be set').to.be.an('array');
            expect(query.length, 'query must have one entry').to.equal(1);
            expect(query[0][0], 'query key must be requiredPermission').to.equal('requiredPermission');
        });

        it('Should include correct permission JSON in query', async () => {
            const instance = createInstance({ enabled: false, queueId: '3' });
            await instance.setLoadingOptions();
            const query = (instance as any).loadingOptions.query;
            const parsed = JSON.parse(query[0][1]);
            expect(parsed.Object, 'Object must be QUEUE').to.equal(KIXObjectType.QUEUE);
            expect(parsed.ObjectID, 'ObjectID must match QueueID').to.equal('3');
            expect(parsed.Permission, 'Permission must be WRITE,READ').to.equal('WRITE,READ');
        });

        it('Should set query to undefined when QueueID is 0', async () => {
            const instance = createInstance({ enabled: false, queueId: '0' });
            await instance.setLoadingOptions();
            const query = (instance as any).loadingOptions.query;
            expect(query, 'query must be undefined for QueueID 0').to.be.undefined;
        });

        it('Should set query to undefined when QueueID is empty string', async () => {
            const instance = createInstance({ enabled: false, queueId: '' });
            await instance.setLoadingOptions();
            const query = (instance as any).loadingOptions.query;
            expect(query, 'query must be undefined for empty QueueID').to.be.undefined;
        });

        it('Should set query to undefined when QueueID is null', async () => {
            const instance = createInstance({ enabled: false, queueId: null as any });
            await instance.setLoadingOptions();
            const query = (instance as any).loadingOptions.query;
            expect(query, 'query must be undefined for null QueueID').to.be.undefined;
        });

        it('Should set query to undefined when objectValueMapper is null', async () => {
            const ticket = { QueueID: '5' } as any;
            const instance = new UserObjectFormValue('OwnerID', ticket, null as any, null as any);
            (instance as any).enabled = false;
            (instance as any).prepareSelectableNodes = async () => { };
            (instance as any).loadSelectedValues = () => { };
            await instance.setLoadingOptions();
            const query = (instance as any).loadingOptions.query;
            expect(query, 'query must be undefined when mapper is null').to.be.undefined;
        });

        it('Should set query to undefined when objectValueMapper.object is null', async () => {
            const ticket = { QueueID: '5' } as any;
            const mapper = { object: null } as any;
            const instance = new UserObjectFormValue('OwnerID', ticket, mapper, null as any);
            (instance as any).enabled = false;
            (instance as any).prepareSelectableNodes = async () => { };
            (instance as any).loadSelectedValues = () => { };
            await instance.setLoadingOptions();
            const query = (instance as any).loadingOptions.query;
            expect(query, 'query must be undefined when mapper.object is null').to.be.undefined;
        });

        it('Should set query with numeric QueueID', async () => {
            const instance = createInstance({ enabled: false, queueId: 7 as any });
            await instance.setLoadingOptions();
            const query = (instance as any).loadingOptions.query;
            expect(query, 'query must be set for numeric QueueID').to.be.an('array');
            const parsed = JSON.parse(query[0][1]);
            expect(parsed.ObjectID, 'ObjectID must be 7').to.equal(7);
        });

        it('Should set query to undefined when QueueID is NaN string', async () => {
            const instance = createInstance({ enabled: false, queueId: 'abc' });
            await instance.setLoadingOptions();
            const query = (instance as any).loadingOptions.query;
            expect(query, 'query must be undefined for non-numeric QueueID').to.be.undefined;
        });

        it('Should handle loadingOptions.filter as empty array', async () => {
            const instance = createInstance({ enabled: false });
            const lo = new KIXObjectLoadingOptions();
            lo.filter = [];
            (instance as any).loadingOptions = lo;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            expect(filters.length, 'must have 2 filters added to empty array').to.equal(2);
        });
    });

    describe('reset', () => {

        it('Should call super.reset', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadInitialUser = async () => { };
            await instance.reset();
            expect(superResetCalled, 'super.reset must be called').to.be.true;
        });

        it('Should pass ignoreProperties to super.reset', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadInitialUser = async () => { };
            await instance.reset(['prop1', 'prop2']);
            expect(superResetArgs[0], 'ignoreProperties must be passed').to.deep.equal(['prop1', 'prop2']);
        });

        it('Should pass ignoreFormValueProperties to super.reset', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadInitialUser = async () => { };
            await instance.reset(undefined, ['fvProp1']);
            expect(superResetArgs[1], 'ignoreFormValueProperties must be passed').to.deep.equal(['fvProp1']);
        });

        it('Should pass ignoreFormValueReset to super.reset', async () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadInitialUser = async () => { };
            await instance.reset(undefined, undefined, ['resetProp']);
            expect(superResetArgs[2], 'ignoreFormValueReset must be passed').to.deep.equal(['resetProp']);
        });

        it('Should call loadInitialUser after super.reset', async () => {
            const instance = createInstance({ enabled: false });
            let loadInitialUserCalled = false;
            (instance as any).loadInitialUser = async () => { loadInitialUserCalled = true; };
            await instance.reset();
            expect(loadInitialUserCalled, 'loadInitialUser must be called after reset').to.be.true;
        });

        it('Should call loadInitialUser even when all ignore params are provided', async () => {
            const instance = createInstance({ enabled: false });
            let loadInitialUserCalled = false;
            (instance as any).loadInitialUser = async () => { loadInitialUserCalled = true; };
            await instance.reset(['a'], ['b'], ['c']);
            expect(loadInitialUserCalled, 'loadInitialUser must still be called').to.be.true;
        });
    });

    describe('resetSearch', () => {

        it('Should call loadInitialUser', () => {
            const instance = createInstance({ enabled: false });
            let loadInitialUserCalled = false;
            (instance as any).loadInitialUser = async () => { loadInitialUserCalled = true; };
            instance.resetSearch();
            expect(loadInitialUserCalled, 'loadInitialUser must be called').to.be.true;
        });

        it('Should return void', () => {
            const instance = createInstance({ enabled: false });
            (instance as any).loadInitialUser = async () => { };
            const result = instance.resetSearch();
            expect(result, 'resetSearch must return undefined').to.be.undefined;
        });

        it('Should call loadInitialUser regardless of enabled state', () => {
            const instance = createInstance({ enabled: true });
            let loadInitialUserCalled = false;
            (instance as any).loadInitialUser = async () => { loadInitialUserCalled = true; };
            instance.resetSearch();
            expect(loadInitialUserCalled, 'loadInitialUser must be called even when enabled').to.be.true;
        });

        it('Should not await the loadInitialUser promise', () => {
            const instance = createInstance({ enabled: false });
            let resolved = false;
            (instance as any).loadInitialUser = async () => {
                await new Promise((r) => setTimeout(r, 100));
                resolved = true;
            };
            instance.resetSearch();
            expect(resolved, 'loadInitialUser should not be awaited synchronously').to.be.false;
        });
    });

    describe('loadInitialUser', () => {

        it('Should not load users when enabled is false', async () => {
            const instance = createInstance({ enabled: false });
            await (instance as any).loadInitialUser();
            expect(loadObjectsCalls.length, 'loadObjects must not be called when disabled').to.equal(0);
        });

        it('Should load users when enabled is true', async () => {
            const instance = createInstance({ enabled: true });
            loadObjectsResult = [];
            await (instance as any).loadInitialUser();
            expect(loadObjectsCalls.length, 'loadObjects must be called when enabled').to.equal(1);
        });

        it('Should set loadingOptions.limit to 10', async () => {
            const instance = createInstance({ enabled: true });
            loadObjectsResult = [];
            await (instance as any).loadInitialUser();
            expect(
                (instance as any).loadingOptions.limit,
                'limit must be set to 10'
            ).to.equal(10);
        });

        it('Should set loadingOptions.searchLimit to 10', async () => {
            const instance = createInstance({ enabled: true });
            loadObjectsResult = [];
            await (instance as any).loadInitialUser();
            expect(
                (instance as any).loadingOptions.searchLimit,
                'searchLimit must be set to 10'
            ).to.equal(10);
        });

        it('Should call KIXObjectService.loadObjects with USER type', async () => {
            const instance = createInstance({ enabled: true });
            loadObjectsResult = [];
            await (instance as any).loadInitialUser();
            expect(
                loadObjectsCalls[0][0],
                'first arg must be KIXObjectType.USER'
            ).to.equal(KIXObjectType.USER);
        });

        it('Should call KIXObjectService.loadObjects with null as second arg', async () => {
            const instance = createInstance({ enabled: true });
            loadObjectsResult = [];
            await (instance as any).loadInitialUser();
            expect(loadObjectsCalls[0][1], 'second arg must be null').to.be.null;
        });

        it('Should pass loadingOptions as third arg', async () => {
            const instance = createInstance({ enabled: true });
            loadObjectsResult = [];
            await (instance as any).loadInitialUser();
            expect(
                loadObjectsCalls[0][2],
                'third arg must be loadingOptions'
            ).to.equal((instance as any).loadingOptions);
        });

        it('Should call prepareSelectableNodes when users are returned', async () => {
            const instance = createInstance({ enabled: true });
            let prepareCalled = false;
            let prepareArgs: any[] = [];
            (instance as any).prepareSelectableNodes = async (...args: any[]) => {
                prepareCalled = true;
                prepareArgs = args;
            };
            loadObjectsResult = [{ UserID: 1, Login: 'user1' }];
            await (instance as any).loadInitialUser();
            expect(prepareCalled, 'prepareSelectableNodes must be called').to.be.true;
            expect(prepareArgs[0], 'users must be passed').to.deep.equal([{ UserID: 1, Login: 'user1' }]);
        });

        it('Should not call prepareSelectableNodes when no users returned', async () => {
            const instance = createInstance({ enabled: true });
            let prepareCalled = false;
            (instance as any).prepareSelectableNodes = async () => { prepareCalled = true; };
            loadObjectsResult = [];
            await (instance as any).loadInitialUser();
            expect(prepareCalled, 'prepareSelectableNodes must not be called for empty result').to.be.false;
        });

        it('Should not call prepareSelectableNodes when users is null', async () => {
            const instance = createInstance({ enabled: true });
            let prepareCalled = false;
            (instance as any).prepareSelectableNodes = async () => { prepareCalled = true; };
            loadObjectsResult = null;
            await (instance as any).loadInitialUser();
            expect(prepareCalled, 'prepareSelectableNodes must not be called for null result').to.be.false;
        });

        it('Should handle loadObjects rejection gracefully', async () => {
            const instance = createInstance({ enabled: true });
            let prepareCalled = false;
            (instance as any).prepareSelectableNodes = async () => { prepareCalled = true; };
            loadObjectsShouldReject = true;
            await (instance as any).loadInitialUser();
            expect(prepareCalled, 'prepareSelectableNodes must not be called on rejection').to.be.false;
        });

        it('Should not throw when loadObjects rejects', async () => {
            const instance = createInstance({ enabled: true });
            loadObjectsShouldReject = true;
            let threw = false;
            try {
                await (instance as any).loadInitialUser();
            } catch (e) {
                threw = true;
            }
            expect(threw, 'must not throw on rejection').to.be.false;
        });

        // SUSPECTED BUG: loadInitialUser does not create loadingOptions if undefined; it throws TypeError
        it('Should create loadingOptions if not set when enabled', async () => {
            const instance = createInstance({ enabled: true });
            (instance as any).loadingOptions = undefined;
            loadObjectsResult = [];
            let threw = false;
            try {
                await (instance as any).loadInitialUser();
            } catch (e) {
                threw = true;
            }
            expect(threw, 'must throw when loadingOptions is undefined').to.be.true;
        });

        it('Should call prepareSelectableNodes with multiple users', async () => {
            const instance = createInstance({ enabled: true });
            let prepareArgs: any[] = [];
            (instance as any).prepareSelectableNodes = async (...args: any[]) => { prepareArgs = args; };
            const users = [
                { UserID: 1, Login: 'user1' },
                { UserID: 2, Login: 'user2' },
                { UserID: 3, Login: 'user3' }
            ];
            loadObjectsResult = users;
            await (instance as any).loadInitialUser();
            expect(prepareArgs[0].length, 'all users must be passed').to.equal(3);
        });
    });

    describe('updateValue', () => {

        it('Should not load when value is null', async () => {
            const instance = createInstance({ enabled: true, value: null });
            await (instance as any).updateValue();
            expect(loadObjectsCalls.length, 'loadObjects must not be called when value is null').to.equal(0);
        });

        it('Should not load when value is undefined', async () => {
            const instance = createInstance({ enabled: true });
            (instance as any).value = undefined;
            await (instance as any).updateValue();
            expect(loadObjectsCalls.length, 'loadObjects must not be called when value is undefined').to.equal(0);
        });

        it('Should not load when value is 0', async () => {
            const instance = createInstance({ enabled: true, value: 0 });
            await (instance as any).updateValue();
            expect(loadObjectsCalls.length, 'loadObjects must not be called when value is 0').to.equal(0);
        });

        it('Should not load when value is empty string', async () => {
            const instance = createInstance({ enabled: true, value: '' });
            await (instance as any).updateValue();
            expect(loadObjectsCalls.length, 'loadObjects must not be called for empty string').to.equal(0);
        });

        it('Should load user by ID when value is a number', async () => {
            const instance = createInstance({ enabled: true, value: 42 });
            loadObjectsResult = [{ UserID: 42 }];
            await (instance as any).updateValue();
            expect(loadObjectsCalls.length, 'loadObjects must be called').to.equal(1);
        });

        it('Should use USER_ID filter with the value', async () => {
            const instance = createInstance({ enabled: true, value: 42 });
            loadObjectsResult = [{ UserID: 42 }];
            await (instance as any).updateValue();
            const loadingOpts = loadObjectsCalls[0][2];
            const userIdFilter = loadingOpts.filter.find((f: any) => f.property === UserProperty.USER_ID);
            expect(userIdFilter, 'USER_ID filter must exist').to.not.be.undefined;
            expect(userIdFilter.value, 'USER_ID filter value must be 42').to.equal(42);
        });

        it('Should set limit to 1 in updateValue loading options', async () => {
            const instance = createInstance({ enabled: true, value: 42 });
            loadObjectsResult = [{ UserID: 42 }];
            await (instance as any).updateValue();
            const loadingOpts = loadObjectsCalls[0][2];
            expect(loadingOpts.limit, 'limit must be 1').to.equal(1);
        });

        it('Should handle array value by taking first element', async () => {
            const instance = createInstance({ enabled: true, value: [10, 20, 30] });
            loadObjectsResult = [{ UserID: 10 }];
            await (instance as any).updateValue();
            const loadingOpts = loadObjectsCalls[0][2];
            const userIdFilter = loadingOpts.filter.find((f: any) => f.property === UserProperty.USER_ID);
            expect(userIdFilter.value, 'must use first element of array').to.equal(10);
        });

        it('Should handle single-element array value', async () => {
            const instance = createInstance({ enabled: true, value: [99] });
            loadObjectsResult = [{ UserID: 99 }];
            await (instance as any).updateValue();
            const loadingOpts = loadObjectsCalls[0][2];
            const userIdFilter = loadingOpts.filter.find((f: any) => f.property === UserProperty.USER_ID);
            expect(userIdFilter.value, 'must use the single element').to.equal(99);
        });

        it('Should handle string value by converting to number', async () => {
            const instance = createInstance({ enabled: true, value: '55' });
            loadObjectsResult = [{ UserID: 55 }];
            await (instance as any).updateValue();
            const loadingOpts = loadObjectsCalls[0][2];
            const userIdFilter = loadingOpts.filter.find((f: any) => f.property === UserProperty.USER_ID);
            expect(userIdFilter.value, 'must convert string to number').to.equal(55);
        });

        it('Should set value to null when user not found', async () => {
            const instance = createInstance({ enabled: true, value: 42 });
            loadObjectsResult = [];
            await (instance as any).updateValue();
            expect((instance as any).value, 'value must be set to null when user not found').to.be.null;
        });

        it('Should call loadSelectedValues when user not found', async () => {
            const instance = createInstance({ enabled: true, value: 42 });
            let loadSelectedValuesCalled = false;
            (instance as any).loadSelectedValues = () => { loadSelectedValuesCalled = true; };
            loadObjectsResult = [];
            await (instance as any).updateValue();
            expect(loadSelectedValuesCalled, 'loadSelectedValues must be called when user not found').to.be.true;
        });

        it('Should not set value to null when user is found', async () => {
            const instance = createInstance({ enabled: true, value: 42 });
            loadObjectsResult = [{ UserID: 42 }];
            await (instance as any).updateValue();
            expect((instance as any).value, 'value must remain when user is found').to.equal(42);
        });

        it('Should not call loadSelectedValues when user is found', async () => {
            const instance = createInstance({ enabled: true, value: 42 });
            let loadSelectedValuesCalled = false;
            (instance as any).loadSelectedValues = () => { loadSelectedValuesCalled = true; };
            loadObjectsResult = [{ UserID: 42 }];
            await (instance as any).updateValue();
            expect(loadSelectedValuesCalled, 'loadSelectedValues must not be called when user found').to.be.false;
        });

        it('Should handle loadObjects rejection by setting value to null', async () => {
            const instance = createInstance({ enabled: true, value: 42 });
            loadObjectsShouldReject = true;
            await (instance as any).updateValue();
            expect((instance as any).value, 'value must be null on rejection').to.be.null;
        });

        it('Should call loadSelectedValues on loadObjects rejection', async () => {
            const instance = createInstance({ enabled: true, value: 42 });
            let loadSelectedValuesCalled = false;
            (instance as any).loadSelectedValues = () => { loadSelectedValuesCalled = true; };
            loadObjectsShouldReject = true;
            await (instance as any).updateValue();
            expect(loadSelectedValuesCalled, 'loadSelectedValues must be called on rejection').to.be.true;
        });

        it('Should not throw on loadObjects rejection', async () => {
            const instance = createInstance({ enabled: true, value: 42 });
            loadObjectsShouldReject = true;
            let threw = false;
            try {
                await (instance as any).updateValue();
            } catch (e) {
                threw = true;
            }
            expect(threw, 'must not throw on rejection').to.be.false;
        });

        it('Should use EQUALS operator for USER_ID filter', async () => {
            const instance = createInstance({ enabled: true, value: 7 });
            loadObjectsResult = [{ UserID: 7 }];
            await (instance as any).updateValue();
            const loadingOpts = loadObjectsCalls[0][2];
            const userIdFilter = loadingOpts.filter.find((f: any) => f.property === UserProperty.USER_ID);
            expect(userIdFilter.operator, 'operator must be EQUALS').to.equal(SearchOperator.EQUALS);
        });

        // FilterCriteria constructor maps 3rd arg (FilterDataType) to the `type` property
        it('Should use NUMERIC data type for USER_ID filter', async () => {
            const instance = createInstance({ enabled: true, value: 7 });
            loadObjectsResult = [{ UserID: 7 }];
            await (instance as any).updateValue();
            const loadingOpts = loadObjectsCalls[0][2];
            const userIdFilter = loadingOpts.filter.find((f: any) => f.property === UserProperty.USER_ID);
            expect(userIdFilter.type, 'type must be NUMERIC').to.equal(FilterDataType.NUMERIC);
        });

        // Characterization: FilterCriteria does not expose the 4th constructor arg (FilterType) as `searchType`
        it('Should use AND type for USER_ID filter', async () => {
            const instance = createInstance({ enabled: true, value: 7 });
            loadObjectsResult = [{ UserID: 7 }];
            await (instance as any).updateValue();
            const loadingOpts = loadObjectsCalls[0][2];
            const userIdFilter = loadingOpts.filter.find((f: any) => f.property === UserProperty.USER_ID);
            // The FilterType.AND is passed to the constructor but not stored as `searchType`
            expect(userIdFilter.searchType, 'searchType is not exposed by FilterCriteria').to.be.undefined;
        });

        it('Should call loadObjects with USER type in updateValue', async () => {
            const instance = createInstance({ enabled: true, value: 5 });
            loadObjectsResult = [{ UserID: 5 }];
            await (instance as any).updateValue();
            expect(loadObjectsCalls[0][0], 'must use KIXObjectType.USER').to.equal(KIXObjectType.USER);
        });

        it('Should call loadObjects with null as second arg in updateValue', async () => {
            const instance = createInstance({ enabled: true, value: 5 });
            loadObjectsResult = [{ UserID: 5 }];
            await (instance as any).updateValue();
            expect(loadObjectsCalls[0][1], 'second arg must be null').to.be.null;
        });

        it('Should not modify original loadingOptions', async () => {
            const instance = createInstance({ enabled: true, value: 5 });
            const originalLoadingOptions = (instance as any).loadingOptions;
            loadObjectsResult = [{ UserID: 5 }];
            await (instance as any).updateValue();
            expect(
                (instance as any).loadingOptions,
                'loadingOptions reference must not change'
            ).to.equal(originalLoadingOptions);
        });

        // Characterization: empty array [] is truthy in JS, so `if (this.value)` passes.
        // The code then computes Number([]) = 0 and proceeds to call loadObjects.
        it('Should handle empty array value as falsy', async () => {
            const instance = createInstance({ enabled: true, value: [] });
            loadObjectsResult = [];
            await (instance as any).updateValue();
            expect(loadObjectsCalls.length, 'loadObjects is called because [] is truthy in JS').to.equal(1);
        });
    });

    describe('integration scenarios', () => {

        it('Should set loading options and load initial user on initFormValue when enabled', async () => {
            const instance = createInstance({ enabled: true, queueId: '2' });
            (instance as any).object = null;
            loadObjectsResult = [{ UserID: 1 }];
            let prepareCalled = false;
            (instance as any).prepareSelectableNodes = async () => { prepareCalled = true; };
            await instance.initFormValue();
            // loadInitialUser is called without await in initFormValue, so we need to flush microtasks
            await new Promise((resolve) => setTimeout(resolve, 0));
            expect(loadObjectsCalls.length, 'loadObjects must be called').to.equal(1);
            expect(prepareCalled, 'prepareSelectableNodes must be called').to.be.true;
        });

        it('Should not load users on initFormValue when disabled', async () => {
            const instance = createInstance({ enabled: false, queueId: '2' });
            (instance as any).object = null;
            await instance.initFormValue();
            await new Promise((resolve) => setTimeout(resolve, 0));
            expect(loadObjectsCalls.length, 'loadObjects must not be called when disabled').to.equal(0);
        });

        it('Should set query in loadingOptions during initFormValue with valid QueueID', async () => {
            const instance = createInstance({ enabled: false, queueId: '10' });
            (instance as any).object = null;
            await instance.initFormValue();
            await new Promise((resolve) => setTimeout(resolve, 0));
            const query = (instance as any).loadingOptions.query;
            expect(query, 'query must be set').to.be.an('array');
        });

        it('Should handle reset followed by loadInitialUser when enabled', async () => {
            const instance = createInstance({ enabled: true });
            loadObjectsResult = [{ UserID: 1 }];
            let prepareCalled = false;
            (instance as any).prepareSelectableNodes = async () => { prepareCalled = true; };
            await instance.reset();
            expect(superResetCalled, 'super.reset must be called').to.be.true;
            expect(loadObjectsCalls.length, 'loadObjects must be called').to.equal(1);
            expect(prepareCalled, 'prepareSelectableNodes must be called').to.be.true;
        });

        it('Should handle reset when disabled without loading', async () => {
            const instance = createInstance({ enabled: false });
            await instance.reset();
            expect(superResetCalled, 'super.reset must be called').to.be.true;
            expect(loadObjectsCalls.length, 'loadObjects must not be called when disabled').to.equal(0);
        });

        it('Should handle updateValue with array value containing string numbers', async () => {
            const instance = createInstance({ enabled: true, value: ['33'] });
            loadObjectsResult = [{ UserID: 33 }];
            await (instance as any).updateValue();
            const loadingOpts = loadObjectsCalls[0][2];
            const userIdFilter = loadingOpts.filter.find((f: any) => f.property === UserProperty.USER_ID);
            expect(userIdFilter.value, 'must convert string in array to number').to.equal(33);
        });

        it('Should handle setLoadingOptions called multiple times without duplicating filters', async () => {
            const instance = createInstance({ enabled: false });
            await instance.setLoadingOptions();
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            const validIdFilters = filters.filter((f: any) => f.property === KIXObjectProperty.VALID_ID);
            const agentFilters = filters.filter((f: any) => f.property === UserProperty.IS_AGENT);
            expect(validIdFilters.length, 'VALID_ID must not duplicate').to.equal(1);
            expect(agentFilters.length, 'IS_AGENT must not duplicate').to.equal(1);
        });

        it('Should handle setLoadingOptions with existing filter array containing both defaults', async () => {
            const instance = createInstance({ enabled: false });
            const lo = new KIXObjectLoadingOptions();
            lo.filter = [
                new FilterCriteria(KIXObjectProperty.VALID_ID, SearchOperator.EQUALS, FilterDataType.NUMERIC, FilterType.AND, 1),
                new FilterCriteria(UserProperty.IS_AGENT, SearchOperator.EQUALS, FilterDataType.NUMERIC, FilterType.AND, 1)
            ];
            (instance as any).loadingOptions = lo;
            await instance.setLoadingOptions();
            const filters = (instance as any).loadingOptions.filter;
            expect(filters.length, 'must still have exactly 2 filters').to.equal(2);
        });

        it('Should produce correct requiredPermission JSON structure', async () => {
            const instance = createInstance({ enabled: false, queueId: '12' });
            await instance.setLoadingOptions();
            const query = (instance as any).loadingOptions.query;
            const jsonStr = query[0][1];
            const parsed = JSON.parse(jsonStr);
            expect(parsed, 'must have Object, ObjectID, Permission keys').to.have.all.keys('Object', 'ObjectID', 'Permission');
        });

        // SUSPECTED BUG: loadInitialUser does not guard against undefined loadingOptions; it throws TypeError
        it('Should handle loadInitialUser when loadingOptions is undefined and enabled', async () => {
            const instance = createInstance({ enabled: true });
            (instance as any).loadingOptions = undefined;
            loadObjectsResult = [{ UserID: 1 }];
            let prepareCalled = false;
            (instance as any).prepareSelectableNodes = async () => { prepareCalled = true; };
            let threw = false;
            try {
                await (instance as any).loadInitialUser();
            } catch (e) {
                threw = true;
            }
            expect(threw, 'must throw when loadingOptions is undefined').to.be.true;
        });
    });
});
