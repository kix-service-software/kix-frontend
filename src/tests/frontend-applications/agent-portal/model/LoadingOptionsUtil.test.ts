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

import { LoadingOptionsUtil } from '../../../../frontend-applications/agent-portal/model/LoadingOptionsUtil';
import { PlaceholderService } from '../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/PlaceholderService';
import { SearchOperator } from '../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';
import { SearchProperty } from '../../../../frontend-applications/agent-portal/modules/search/model/SearchProperty';
import { FilterCriteria } from '../../../../frontend-applications/agent-portal/model/FilterCriteria';
import { KIXObject } from '../../../../frontend-applications/agent-portal/model/kix/KIXObject';
import { KIXObjectLoadingOptions } from '../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Agent Portal / Model / LoadingOptionsUtil', () => {

    let originalGetInstance: typeof PlaceholderService.getInstance;
    let replacePlaceholdersStub: (value: string, contextObject: any) => Promise<string>;

    beforeEach(() => {
        originalGetInstance = PlaceholderService.getInstance;
        replacePlaceholdersStub = async (value: string, contextObject: any) => value;
        (PlaceholderService as any).getInstance = () => new Proxy(
            { replacePlaceholders: (value: string, contextObject: any) => replacePlaceholdersStub(value, contextObject) },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );
    });

    afterEach(() => {
        (PlaceholderService as any).getInstance = originalGetInstance;
    });

    function createContextObject(): KIXObject {
        return {} as KIXObject;
    }

    function createLoadingOptions(overrides?: Partial<KIXObjectLoadingOptions>): KIXObjectLoadingOptions {
        const opts = new KIXObjectLoadingOptions();
        if (overrides) {
            Object.assign(opts, overrides);
        }
        return opts;
    }

    describe('prepareLoadingOptions', () => {

        describe('basic structure', () => {

            it('Should return a KIXObjectLoadingOptions instance', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result, 'result must be a KIXObjectLoadingOptions').to.be.instanceOf(KIXObjectLoadingOptions);
            });

            it('Should pass through sortOrder from original loadingOptions', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).sortOrder = [{ property: 'Name', direction: 'ascending' }];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.sortOrder, 'sortOrder must be passed through').to.deep.equal(
                    [{ property: 'Name', direction: 'ascending' }]
                );
            });

            it('Should pass through limit from original loadingOptions', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).limit = 50;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.limit, 'limit must be passed through').to.equal(50);
            });

            it('Should pass through includes from original loadingOptions', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).includes = ['Tickets', 'Articles'];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.includes, 'includes must be passed through').to.deep.equal(['Tickets', 'Articles']);
            });

            it('Should pass through expands from original loadingOptions', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).expands = ['Ticket'];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.expands, 'expands must be passed through').to.deep.equal(['Ticket']);
            });

            it('Should pass through cacheType from original loadingOptions', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).cacheType = 'browser';

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.cacheType, 'cacheType must be passed through').to.equal('browser');
            });

            it('Should pass through searchLimit from original loadingOptions', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).searchLimit = 100;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.searchLimit, 'searchLimit must be passed through').to.equal(100);
            });

            it('Should initialize filter as empty array when no filter provided', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must be initialized as empty array').to.deep.equal([]);
            });

            it('Should initialize query as empty array when no query provided', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.query, 'query must be initialized as empty array').to.deep.equal([]);
            });

            it('Should return prepared options with all defaults when loadingOptions is empty', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result, 'result must exist').to.exist;
                expect(result.filter, 'filter must be empty').to.deep.equal([]);
                expect(result.query, 'query must be empty').to.deep.equal([]);
            });

            it('Should pass through undefined sortOrder', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).sortOrder = undefined;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.sortOrder, 'sortOrder must be undefined').to.be.undefined;
            });

            it('Should pass through undefined limit', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).limit = undefined;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.limit, 'limit must be undefined').to.be.undefined;
            });

            it('Should pass through undefined includes', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).includes = undefined;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                // The KIXObjectLoadingOptions constructor defaults includes to [] when undefined is passed
                expect(result.includes, 'includes defaults to empty array via constructor').to.deep.equal([]);
            });

            it('Should pass through undefined expands', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).expands = undefined;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                // The KIXObjectLoadingOptions constructor defaults expands to [] when undefined is passed
                expect(result.expands, 'expands defaults to empty array via constructor').to.deep.equal([]);
            });

            it('Should pass through undefined cacheType', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).cacheType = undefined;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.cacheType, 'cacheType must be undefined').to.be.undefined;
            });

            it('Should pass through undefined searchLimit', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).searchLimit = undefined;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.searchLimit, 'searchLimit must be undefined').to.be.undefined;
            });

            it('Should pass through zero limit', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).limit = 0;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.limit, 'limit of 0 must be passed through').to.equal(0);
            });

            it('Should pass through empty includes array', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).includes = [];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.includes, 'empty includes must be passed through').to.deep.equal([]);
            });

            it('Should pass through empty expands array', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).expands = [];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.expands, 'empty expands must be passed through').to.deep.equal([]);
            });

        });

        describe('filter processing', () => {

            it('Should process filter criterion with string value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, 'TestValue');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must have one entry').to.have.lengthOf(1);
                expect(result.filter[0].value, 'value must be processed').to.equal('TestValue');
            });

            it('Should process filter criterion with array value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, ['Val1', 'Val2']);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must have one entry').to.have.lengthOf(1);
                expect(result.filter[0].value, 'value must be processed array').to.deep.equal(['Val1', 'Val2']);
            });

            it('Should push criterion as-is when value is a number', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('ID', 'EQ', undefined, undefined, 42 as any);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must have one entry').to.have.lengthOf(1);
                expect(result.filter[0], 'criterion must be the same object').to.equal(criterion);
            });

            it('Should push criterion as-is when value is a boolean', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Active', 'EQ', undefined, undefined, true as any);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must have one entry').to.have.lengthOf(1);
                expect(result.filter[0], 'criterion must be the same object').to.equal(criterion);
            });

            it('Should push criterion as-is when value is an object', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const objValue = { nested: 'value' };
                const criterion = new FilterCriteria('Data', 'EQ', undefined, undefined, objValue as any);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must have one entry').to.have.lengthOf(1);
                expect(result.filter[0], 'criterion must be the same object').to.equal(criterion);
            });

            it('Should push criterion as-is when value is null', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, null as any);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must have one entry').to.have.lengthOf(1);
                expect(result.filter[0], 'criterion must be the same object').to.equal(criterion);
            });

            it('Should push criterion as-is when value is undefined', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, undefined as any);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must have one entry').to.have.lengthOf(1);
                expect(result.filter[0], 'criterion must be the same object').to.equal(criterion);
            });

            it('Should handle multiple filter criteria with mixed value types', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion1 = new FilterCriteria('Name', 'EQ', undefined, undefined, 'Test');
                const criterion2 = new FilterCriteria('ID', 'EQ', undefined, undefined, 5 as any);
                const criterion3 = new FilterCriteria('State', 'IN', undefined, undefined, ['open', 'closed']);
                (loadingOptions as any).filter = [criterion1, criterion2, criterion3];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must have three entries').to.have.lengthOf(3);
                expect(result.filter[0].value, 'first criterion value must be processed').to.equal('Test');
                expect(result.filter[1], 'second criterion must be same object').to.equal(criterion2);
                expect(result.filter[2].value, 'third criterion value must be processed').to.deep.equal(['open', 'closed']);
            });

            it('Should handle empty filter array', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).filter = [];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must be empty').to.deep.equal([]);
            });

            it('Should not process filter when it is undefined', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).filter = undefined;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must be empty array').to.deep.equal([]);
            });

            it('Should not process filter when it is null', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).filter = null;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must be empty array').to.deep.equal([]);
            });

            it('Should preserve property in prepared filter criterion', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('TicketNumber', 'EQ', undefined, undefined, 'TN123');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].property, 'property must be preserved').to.equal('TicketNumber');
            });

            it('Should preserve operator in prepared filter criterion', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, 'Test');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].operator, 'operator must be preserved').to.equal(SearchOperator.LIKE);
            });

            it('Should preserve type in prepared filter criterion', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', 'string' as any, undefined, 'Test');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].type, 'type must be preserved').to.equal('string');
            });

            it('Should preserve filterType in prepared filter criterion', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, 'custom' as any, 'Test');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].filterType, 'filterType must be preserved').to.equal('custom');
            });

            it('Should create a new FilterCriteria instance for string value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, 'Test');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0], 'must be a new FilterCriteria instance').to.be.instanceOf(FilterCriteria);
                expect(result.filter[0], 'must not be the same object').to.not.equal(criterion);
            });

            it('Should create a new FilterCriteria instance for array value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, ['A', 'B']);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0], 'must be a new FilterCriteria instance').to.be.instanceOf(FilterCriteria);
                expect(result.filter[0], 'must not be the same object').to.not.equal(criterion);
            });

        });

        describe('query processing', () => {

            it('Should process query array entries', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).query = [['Name', 'TestQuery']];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.query, 'query must have one entry').to.have.lengthOf(1);
                expect(result.query[0][0], 'query key must be preserved').to.equal('Name');
            });

            it('Should replace placeholders in query value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).query = [['Name', 'Hello $(PLACEHOLDER)']];
                replacePlaceholdersStub = async (value: string) => 'Hello World';

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.query[0][1], 'placeholder must be replaced').to.equal('Hello World');
            });

            it('Should replace SEARCH_VALUE in query value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const queryValue = `Prefix ${SearchProperty.SEARCH_VALUE} Suffix`;
                (loadingOptions as any).query = [['Name', queryValue]];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'mySearch');

                expect(result.query[0][1], 'SEARCH_VALUE must be replaced with searchValue').to.equal('Prefix mySearch Suffix');
            });

            it('Should handle multiple query entries', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).query = [['Name', 'Query1'], ['State', 'Query2']];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.query, 'query must have two entries').to.have.lengthOf(2);
                expect(result.query[0][0], 'first query key').to.equal('Name');
                expect(result.query[1][0], 'second query key').to.equal('State');
            });

            it('Should handle empty query array', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).query = [];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.query, 'query must be empty').to.deep.equal([]);
            });

            it('Should not process query when it is undefined', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).query = undefined;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.query, 'query must be empty array').to.deep.equal([]);
            });

            it('Should not process query when it is null', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).query = null;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.query, 'query must be empty array').to.deep.equal([]);
            });

            it('Should handle query with undefined searchValue', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const queryValue = `Test ${SearchProperty.SEARCH_VALUE}`;
                (loadingOptions as any).query = [['Name', queryValue]];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, undefined);

                expect(result.query[0][1], 'SEARCH_VALUE replaced with undefined becomes string undefined').to.contain('undefined');
            });

            it('Should handle query with empty searchValue', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const queryValue = `Test ${SearchProperty.SEARCH_VALUE}`;
                (loadingOptions as any).query = [['Name', queryValue]];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, '');

                expect(result.query[0][1], 'SEARCH_VALUE replaced with empty string').to.equal('Test ');
            });

            it('Should handle query value without SEARCH_VALUE', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).query = [['Name', 'NoPlaceholderHere']];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'search');

                expect(result.query[0][1], 'value without SEARCH_VALUE must remain unchanged').to.equal('NoPlaceholderHere');
            });

            it('Should call PlaceholderService for each query entry', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).query = [['A', 'val1'], ['B', 'val2'], ['C', 'val3']];
                let callCount = 0;
                replacePlaceholdersStub = async (value: string) => { callCount++; return value; };

                await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(callCount, 'PlaceholderService must be called for each query entry').to.equal(3);
            });

            it('Should pass contextObject to PlaceholderService for query', async () => {
                const contextObject = createContextObject();
                (contextObject as any).ID = 123;
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).query = [['Name', 'test']];
                let receivedContext: any = null;
                replacePlaceholdersStub = async (value: string, ctx: any) => { receivedContext = ctx; return value; };

                await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(receivedContext, 'contextObject must be passed to PlaceholderService').to.equal(contextObject);
            });

        });

        describe('combined filter and query', () => {

            it('Should process both filter and query when both are present', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, 'FilterVal');
                (loadingOptions as any).filter = [criterion];
                (loadingOptions as any).query = [['State', 'QueryVal']];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must be processed').to.have.lengthOf(1);
                expect(result.query, 'query must be processed').to.have.lengthOf(1);
                expect(result.filter[0].value, 'filter value must be set').to.equal('FilterVal');
                expect(result.query[0][1], 'query value must be set').to.equal('QueryVal');
            });

            it('Should handle filter present but query undefined', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, 'Val');
                (loadingOptions as any).filter = [criterion];
                (loadingOptions as any).query = undefined;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must be processed').to.have.lengthOf(1);
                expect(result.query, 'query must be empty').to.deep.equal([]);
            });

            it('Should handle query present but filter undefined', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                (loadingOptions as any).filter = undefined;
                (loadingOptions as any).query = [['Name', 'Q']];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter, 'filter must be empty').to.deep.equal([]);
                expect(result.query, 'query must be processed').to.have.lengthOf(1);
            });

        });

    });

    describe('createFilterCriteria (via prepareLoadingOptions)', () => {

        describe('array value handling', () => {

            it('Should process each element in array value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, ['A', 'B', 'C']);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'all array elements must be processed').to.deep.equal(['A', 'B', 'C']);
            });

            it('Should flatten array results from placeholder replacement', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, ['$(EXPAND)']);
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async (value: string) => {
                    if (value === '$(EXPAND)') return ['X', 'Y', 'Z'] as any;
                    return value;
                };

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'array results must be flattened').to.deep.equal(['X', 'Y', 'Z']);
            });

            it('Should handle mixed array and non-array results in array value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, ['$(EXPAND)', 'Static']);
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async (value: string) => {
                    if (value === '$(EXPAND)') return ['X', 'Y'] as any;
                    return value;
                };

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'mixed results must be combined').to.deep.equal(['X', 'Y', 'Static']);
            });

            it('Should handle empty array value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, []);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'empty array must remain empty').to.deep.equal([]);
            });

            it('Should handle array with single element', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, ['OnlyOne']);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'single element array must be processed').to.deep.equal(['OnlyOne']);
            });

            it('Should handle array with numeric elements converted to string', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('ID', 'IN', undefined, undefined, [1, 2, 3] as any);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'numeric elements must be converted via toString').to.deep.equal(['1', '2', '3']);
            });

            it('Should handle array with null element using optional chaining', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, [null, 'Valid'] as any);
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async (value: string) => value;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'null element must be handled via optional chaining').to.have.lengthOf(2);
            });

            it('Should handle array with undefined element using optional chaining', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, [undefined, 'Valid'] as any);
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async (value: string) => value;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'undefined element must be handled').to.have.lengthOf(2);
            });

            it('Should call PlaceholderService for each array element', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, ['A', 'B', 'C']);
                (loadingOptions as any).filter = [criterion];
                let callCount = 0;
                replacePlaceholdersStub = async (value: string) => { callCount++; return value; };

                await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(callCount, 'PlaceholderService must be called for each array element').to.equal(3);
            });

            it('Should flatten multiple array results', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, ['$(E1)', '$(E2)']);
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async (value: string) => {
                    if (value === '$(E1)') return ['A', 'B'] as any;
                    if (value === '$(E2)') return ['C', 'D'] as any;
                    return value;
                };

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'multiple array results must all be flattened').to.deep.equal(['A', 'B', 'C', 'D']);
            });

        });

        describe('string value handling', () => {

            it('Should process string value through placeholder replacement', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, '$(User.Name)');
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async (value: string) => 'John Doe';

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'placeholder must be replaced').to.equal('John Doe');
            });

            it('Should handle empty string value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, '');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'empty string must be handled').to.equal('');
            });

            it('Should pass contextObject to PlaceholderService for string value', async () => {
                const contextObject = createContextObject();
                (contextObject as any).TicketID = 999;
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, 'test');
                (loadingOptions as any).filter = [criterion];
                let receivedContext: any = null;
                replacePlaceholdersStub = async (value: string, ctx: any) => { receivedContext = ctx; return value; };

                await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(receivedContext, 'contextObject must be passed').to.equal(contextObject);
            });

        });

    });

    describe('replaceCriteriaValuePlaceholder (via prepareLoadingOptions)', () => {

        describe('SEARCH_VALUE replacement', () => {

            it('Should replace SEARCH_VALUE with provided searchValue', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria(
                    'Name', 'EQ', undefined, undefined, SearchProperty.SEARCH_VALUE
                );
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'findMe');

                expect(result.filter[0].value, 'SEARCH_VALUE must be replaced').to.equal('findMe');
            });

            it('Should replace SEARCH_VALUE embedded in a larger string', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const val = `prefix_${SearchProperty.SEARCH_VALUE}_suffix`;
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, val);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'middle');

                expect(result.filter[0].value, 'SEARCH_VALUE in middle must be replaced').to.equal('prefix_middle_suffix');
            });

            it('Should handle value without SEARCH_VALUE', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, 'NoSearchHere');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'unused');

                expect(result.filter[0].value, 'value without SEARCH_VALUE must remain').to.equal('NoSearchHere');
            });

            it('Should replace SEARCH_VALUE with empty string searchValue', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria(
                    'Name', 'EQ', undefined, undefined, SearchProperty.SEARCH_VALUE
                );
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, '');

                expect(result.filter[0].value, 'SEARCH_VALUE replaced with empty string').to.equal('');
            });

        });

        describe('LIKE operator wrapping', () => {

            it('Should wrap value with asterisks for LIKE operator', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, 'TestVal');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'LIKE operator must wrap with asterisks').to.equal('*TestVal*');
            });

            it('Should wrap SEARCH_VALUE replacement with asterisks for LIKE operator', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria(
                    'Name', SearchOperator.LIKE, undefined, undefined, SearchProperty.SEARCH_VALUE
                );
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'search');

                expect(result.filter[0].value, 'LIKE with SEARCH_VALUE must wrap').to.equal('*search*');
            });

            it('Should not wrap value for EQ operator', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, 'TestVal');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'EQ operator must not wrap').to.equal('TestVal');
            });

            it('Should not wrap value for IN operator', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, 'TestVal');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'IN operator must not wrap single string').to.equal('TestVal');
            });

            it('Should wrap each array element with asterisks for LIKE operator', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, ['A', 'B']);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'LIKE must wrap each array element').to.deep.equal(['*A*', '*B*']);
            });

            it('Should wrap placeholder-replaced value with asterisks for LIKE', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, '$(User)');
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async () => 'Admin';

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'LIKE must wrap after placeholder replacement').to.equal('*Admin*');
            });

            it('Should wrap empty string with asterisks for LIKE operator', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, '');
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'LIKE must wrap even empty string').to.equal('**');
            });

        });

        describe('non-string result from placeholder replacement', () => {

            it('Should return non-string value without SEARCH_VALUE replacement or LIKE wrapping', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, 'test');
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async () => 12345 as any;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                // SUSPECTED BUG: When replacePlaceholders returns a non-string, the typeof check
                // prevents SEARCH_VALUE replacement and LIKE wrapping, but the value is still assigned.
                expect(result.filter[0].value, 'non-string result must be returned as-is').to.equal(12345);
            });

            it('Should return null from placeholder replacement without wrapping', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, 'test');
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async () => null as any;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'null result must be returned as-is').to.be.null;
            });

            it('Should return undefined from placeholder replacement without wrapping', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, 'test');
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async () => undefined as any;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'undefined result must be returned as-is').to.be.undefined;
            });

            it('Should return object from placeholder replacement without wrapping', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, 'test');
                (loadingOptions as any).filter = [criterion];
                const obj = { key: 'val' };
                replacePlaceholdersStub = async () => obj as any;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(result.filter[0].value, 'object result must be returned as-is').to.equal(obj);
            });

        });

        describe('placeholder replacement integration', () => {

            it('Should call PlaceholderService with the criterion value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, '$(Ticket.ID)');
                (loadingOptions as any).filter = [criterion];
                let receivedValue: string = null;
                replacePlaceholdersStub = async (value: string) => { receivedValue = value; return value; };

                await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

                expect(receivedValue, 'must receive the original criterion value').to.equal('$(Ticket.ID)');
            });

            it('Should apply SEARCH_VALUE replacement after placeholder replacement', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, '$(Prefix)');
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async () => `Result_${SearchProperty.SEARCH_VALUE}`;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'replaced');

                expect(result.filter[0].value, 'SEARCH_VALUE must be replaced after placeholder').to.equal('Result_replaced');
            });

            it('Should apply LIKE wrapping after SEARCH_VALUE replacement', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, '$(P)');
                (loadingOptions as any).filter = [criterion];
                replacePlaceholdersStub = async () => SearchProperty.SEARCH_VALUE;

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'term');

                expect(result.filter[0].value, 'LIKE wrapping must happen after SEARCH_VALUE replacement').to.equal('*term*');
            });

            it('Should handle multiple SEARCH_VALUE occurrences in value', async () => {
                const contextObject = createContextObject();
                const loadingOptions = createLoadingOptions();
                const val = `${SearchProperty.SEARCH_VALUE} and ${SearchProperty.SEARCH_VALUE}`;
                const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, val);
                (loadingOptions as any).filter = [criterion];

                const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'X');

                // String.replace only replaces first occurrence
                expect(result.filter[0].value, 'only first SEARCH_VALUE is replaced by String.replace').to.equal(
                    `X and ${SearchProperty.SEARCH_VALUE}`
                );
            });

        });

    });

    describe('edge cases', () => {

        it('Should handle loadingOptions with all properties set', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            (loadingOptions as any).sortOrder = [{ property: 'ID', direction: 'descending' }];
            (loadingOptions as any).limit = 25;
            (loadingOptions as any).includes = ['Ticket'];
            (loadingOptions as any).expands = ['Article'];
            (loadingOptions as any).cacheType = 'session';
            (loadingOptions as any).searchLimit = 200;
            (loadingOptions as any).filter = [
                new FilterCriteria('State', 'EQ', undefined, undefined, 'open')
            ];
            (loadingOptions as any).query = [['Title', 'test']];

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'search');

            expect(result.sortOrder, 'sortOrder').to.deep.equal([{ property: 'ID', direction: 'descending' }]);
            expect(result.limit, 'limit').to.equal(25);
            expect(result.includes, 'includes').to.deep.equal(['Ticket']);
            expect(result.expands, 'expands').to.deep.equal(['Article']);
            expect(result.cacheType, 'cacheType').to.equal('session');
            expect(result.searchLimit, 'searchLimit').to.equal(200);
            expect(result.filter, 'filter').to.have.lengthOf(1);
            expect(result.query, 'query').to.have.lengthOf(1);
        });

        it('Should not mutate the original loadingOptions filter array', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, 'Original');
            (loadingOptions as any).filter = [criterion];

            await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect((loadingOptions as any).filter, 'original filter must not be mutated').to.have.lengthOf(1);
            expect((loadingOptions as any).filter[0], 'original criterion must be same reference').to.equal(criterion);
        });

        it('Should not mutate the original loadingOptions query array', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            (loadingOptions as any).query = [['Name', 'OriginalValue']];

            await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect((loadingOptions as any).query[0][1], 'original query value must not be mutated').to.equal('OriginalValue');
        });

        it('Should handle searchValue with special regex characters', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria(
                'Name', 'EQ', undefined, undefined, SearchProperty.SEARCH_VALUE
            );
            (loadingOptions as any).filter = [criterion];

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'a.b*c');

            expect(result.filter[0].value, 'special chars must be handled').to.equal('a.b*c');
        });

        it('Should handle very long searchValue', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria(
                'Name', 'EQ', undefined, undefined, SearchProperty.SEARCH_VALUE
            );
            (loadingOptions as any).filter = [criterion];
            const longValue = 'x'.repeat(10000);

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, longValue);

            expect(result.filter[0].value, 'long searchValue must be handled').to.equal(longValue);
        });

        it('Should handle filter with many criteria', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criteria = [];
            for (let i = 0; i < 20; i++) {
                criteria.push(new FilterCriteria(`Prop${i}`, 'EQ', undefined, undefined, `Val${i}`));
            }
            (loadingOptions as any).filter = criteria;

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect(result.filter, 'all 20 criteria must be processed').to.have.lengthOf(20);
            expect(result.filter[19].value, 'last criterion value must be correct').to.equal('Val19');
        });

        it('Should handle query with many entries', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const query = [];
            for (let i = 0; i < 15; i++) {
                query.push([`Key${i}`, `Value${i}`]);
            }
            (loadingOptions as any).query = query;

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect(result.query, 'all 15 query entries must be processed').to.have.lengthOf(15);
            expect(result.query[14][1], 'last query value must be correct').to.equal('Value14');
        });

        it('Should handle LIKE operator with SEARCH_VALUE and placeholder combined', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, '$(Pre)');
            (loadingOptions as any).filter = [criterion];
            replacePlaceholdersStub = async () => `start_${SearchProperty.SEARCH_VALUE}_end`;

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'mid');

            expect(result.filter[0].value, 'combined placeholder, SEARCH_VALUE, and LIKE').to.equal('*start_mid_end*');
        });

        it('Should handle array value with LIKE operator wrapping each element', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, ['X', 'Y', 'Z']);
            (loadingOptions as any).filter = [criterion];

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect(result.filter[0].value, 'each element must be wrapped').to.deep.equal(['*X*', '*Y*', '*Z*']);
        });

        it('Should handle array value where placeholder returns array with LIKE operator', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, ['$(EXPAND)']);
            (loadingOptions as any).filter = [criterion];
            replacePlaceholdersStub = async () => ['A', 'B'] as any;

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            // When replacePlaceholders returns an array, typeof value !== 'string' in
            // replaceCriteriaValuePlaceholder, so LIKE wrapping is skipped. The array is
            // returned as-is and then spread into values by createFilterCriteria.
            expect(result.filter[0].value, 'flattened array from LIKE processing').to.deep.equal(['A', 'B']);
        });

        it('Should handle criterion value that is a string representation of a number', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria('ID', 'EQ', undefined, undefined, '12345');
            (loadingOptions as any).filter = [criterion];

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect(result.filter[0].value, 'string number must remain string').to.equal('12345');
        });

        it('Should handle query key preservation with special characters', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            (loadingOptions as any).query = [['Name.With.Dots', 'value']];

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect(result.query[0][0], 'query key with dots must be preserved').to.equal('Name.With.Dots');
        });

        it('Should handle concurrent calls without interference', async () => {
            const contextObject = createContextObject();
            const loadingOptions1 = createLoadingOptions();
            const loadingOptions2 = createLoadingOptions();
            (loadingOptions1 as any).filter = [
                new FilterCriteria('A', 'EQ', undefined, undefined, 'Val1')
            ];
            (loadingOptions2 as any).filter = [
                new FilterCriteria('B', 'EQ', undefined, undefined, 'Val2')
            ];

            const [result1, result2] = await Promise.all([
                LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions1),
                LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions2)
            ]);

            expect(result1.filter[0].value, 'first result must be independent').to.equal('Val1');
            expect(result2.filter[0].value, 'second result must be independent').to.equal('Val2');
        });

        it('Should handle filter criterion with empty string property', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria('', 'EQ', undefined, undefined, 'Val');
            (loadingOptions as any).filter = [criterion];

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect(result.filter[0].property, 'empty property must be preserved').to.equal('');
        });

        it('Should handle filter criterion with undefined operator', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria('Name', undefined as any, undefined, undefined, 'Val');
            (loadingOptions as any).filter = [criterion];

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect(result.filter[0].operator, 'undefined operator must be preserved').to.be.undefined;
            expect(result.filter[0].value, 'value must still be processed').to.equal('Val');
        });

        it('Should not apply LIKE wrapping when operator is undefined', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria('Name', undefined as any, undefined, undefined, 'Test');
            (loadingOptions as any).filter = [criterion];

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect(result.filter[0].value, 'no wrapping for undefined operator').to.equal('Test');
        });

        it('Should handle PlaceholderService returning value with SEARCH_VALUE for non-LIKE', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria('Name', 'EQ', undefined, undefined, '$(P)');
            (loadingOptions as any).filter = [criterion];
            replacePlaceholdersStub = async () => `pre_${SearchProperty.SEARCH_VALUE}_post`;

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions, 'mid');

            expect(result.filter[0].value, 'SEARCH_VALUE replaced but no LIKE wrapping').to.equal('pre_mid_post');
        });

        it('Should handle array value with empty strings', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria('Name', 'IN', undefined, undefined, ['', '', '']);
            (loadingOptions as any).filter = [criterion];

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect(result.filter[0].value, 'empty strings in array must be preserved').to.deep.equal(['', '', '']);
        });

        it('Should handle array value with LIKE and empty strings', async () => {
            const contextObject = createContextObject();
            const loadingOptions = createLoadingOptions();
            const criterion = new FilterCriteria('Name', SearchOperator.LIKE, undefined, undefined, ['', 'A']);
            (loadingOptions as any).filter = [criterion];

            const result = await LoadingOptionsUtil.prepareLoadingOptions(contextObject, loadingOptions);

            expect(result.filter[0].value, 'LIKE wrapping on empty and non-empty').to.deep.equal(['**', '*A*']);
        });

    });

});
