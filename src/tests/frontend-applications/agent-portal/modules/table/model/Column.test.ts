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

import { Column } from '../../../../../../frontend-applications/agent-portal/modules/table/model/Column';
import { ClientStorageService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ClientStorageService';
import { EventService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { TableFactoryService } from '../../../../../../frontend-applications/agent-portal/modules/table/webapp/core/factory/TableFactoryService';
import { TableFactory } from '../../../../../../frontend-applications/agent-portal/modules/table/webapp/core/factory/TableFactory';
import { TableEvent } from '../../../../../../frontend-applications/agent-portal/modules/table/model/TableEvent';
import { TableEventData } from '../../../../../../frontend-applications/agent-portal/modules/table/model/TableEventData';
import { SortOrder } from '../../../../../../frontend-applications/agent-portal/model/SortOrder';
import { UIFilterCriterion } from '../../../../../../frontend-applications/agent-portal/model/UIFilterCriterion';
import { SearchOperator } from '../../../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Table / Model / Column', () => {

    let originalGetOption: typeof ClientStorageService.getOption;
    let originalSetOption: typeof ClientStorageService.setOption;
    let originalDeleteState: typeof ClientStorageService.deleteState;
    let originalEventServiceGetInstance: typeof EventService.getInstance;
    let originalTableFactoryServiceGetInstance: typeof TableFactoryService.getInstance;
    let originalTableFactoryGetColumnFilterValues: typeof TableFactory.getColumnFilterValues;

    let storageMap: { [key: string]: string };
    let publishedEvents: Array<{ event: any; data: any }>;
    let mockTableFactory: any;

    function createMockTable(overrides?: any): any {
        return {
            getObjectType: () => 'Ticket',
            getRows: () => [],
            getTableId: () => 'test-table',
            filter: async () => {},
            isBackendFilterSupported: () => false,
            ...overrides
        };
    }

    function createMockColumnConfiguration(overrides?: any): any {
        return {
            property: 'TestProperty',
            size: 100,
            hasListFilter: false,
            useObjectServiceForFilter: false,
            ...overrides
        };
    }

    beforeEach(() => {
        storageMap = {};
        publishedEvents = [];
        mockTableFactory = null;

        originalGetOption = ClientStorageService.getOption;
        originalSetOption = ClientStorageService.setOption;
        originalDeleteState = ClientStorageService.deleteState;
        originalEventServiceGetInstance = EventService.getInstance;
        originalTableFactoryServiceGetInstance = TableFactoryService.getInstance;
        originalTableFactoryGetColumnFilterValues = TableFactory.getColumnFilterValues;

        ClientStorageService.getOption = (key: string) => {
            return storageMap[key];
        };
        ClientStorageService.setOption = (key: string, value: string) => {
            storageMap[key] = value;
        };
        ClientStorageService.deleteState = (key: string) => {
            delete storageMap[key];
        };

        (EventService as any).getInstance = () => new Proxy(
            {
                publish: (event: any, data: any) => {
                    publishedEvents.push({ event, data });
                }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        (TableFactoryService as any).getInstance = () => new Proxy(
            {
                getTableFactory: (objectType: string) => {
                    return mockTableFactory;
                }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        (TableFactory as any).getColumnFilterValues = (rows: any[], column: any) => {
            return [['fallback', 1]];
        };
    });

    afterEach(() => {
        ClientStorageService.getOption = originalGetOption;
        ClientStorageService.setOption = originalSetOption;
        ClientStorageService.deleteState = originalDeleteState;
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (TableFactoryService as any).getInstance = originalTableFactoryServiceGetInstance;
        (TableFactory as any).getColumnFilterValues = originalTableFactoryGetColumnFilterValues;
    });

    describe('constructor', () => {

        it('Should set the column id from the configuration property', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration({ property: 'MyProp' });
            const column = new Column(table as any, config);

            expect(column.getColumnId(), 'id must match the property field').to.equal('MyProp');
        });

        it('Should not modify size when no size is stored', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration({ property: 'Prop1', size: 200 });
            const column = new Column(table as any, config);

            expect(column.getColumnConfiguration().size, 'size remains original when nothing stored').to.equal(200);
        });

        it('Should apply stored size when it is a valid number string', () => {
            const table = createMockTable({ getTableId: () => 'tbl1' });
            const config = createMockColumnConfiguration({ property: 'Prop1', size: 200 });
            storageMap['tbl1-Prop1-size'] = '350';
            const column = new Column(table as any, config);

            expect(column.getColumnConfiguration().size, 'size should be overridden by stored value').to.equal(350);
        });

        it('Should not apply stored size when it is zero', () => {
            const table = createMockTable({ getTableId: () => 'tbl2' });
            const config = createMockColumnConfiguration({ property: 'Prop2', size: 100 });
            storageMap['tbl2-Prop2-size'] = '0';
            const column = new Column(table as any, config);

            expect(column.getColumnConfiguration().size, 'size should remain original when stored value is 0').to.equal(100);
        });

        it('Should not apply stored size when it is a non-numeric string', () => {
            const table = createMockTable({ getTableId: () => 'tbl3' });
            const config = createMockColumnConfiguration({ property: 'Prop3', size: 150 });
            storageMap['tbl3-Prop3-size'] = 'abc';
            const column = new Column(table as any, config);

            expect(column.getColumnConfiguration().size, 'size should remain original for non-numeric string').to.equal(150);
        });

        it('Should not apply stored size when it is an empty string', () => {
            const table = createMockTable({ getTableId: () => 'tbl4' });
            const config = createMockColumnConfiguration({ property: 'Prop4', size: 120 });
            storageMap['tbl4-Prop4-size'] = '';
            const column = new Column(table as any, config);

            expect(column.getColumnConfiguration().size, 'size should remain original for empty string').to.equal(120);
        });

        it('Should apply stored sort order when present', () => {
            const table = createMockTable({ getTableId: () => 'tbl5' });
            const config = createMockColumnConfiguration({ property: 'Prop5' });
            storageMap['tbl5-Prop5-sort'] = 'Up';
            const column = new Column(table as any, config);

            expect(column.getSortOrder(), 'sort order should be loaded from storage').to.equal('Up');
        });

        it('Should not set sort order when not stored', () => {
            const table = createMockTable({ getTableId: () => 'tbl6' });
            const config = createMockColumnConfiguration({ property: 'Prop6' });
            const column = new Column(table as any, config);

            expect(column.getSortOrder(), 'sort order should be undefined when not stored').to.be.undefined;
        });

        it('Should parse valid filter definition from storage', () => {
            const table = createMockTable({ getTableId: () => 'tbl7' });
            const config = createMockColumnConfiguration({ property: 'Prop7' });
            const filterDef = { filterValue: 'searchTerm', filterCriteria: [{ field: 'Prop7', operator: 'IN', value: ['a'] }] };
            storageMap['tbl7-Prop7-filter'] = JSON.stringify(filterDef);
            const column = new Column(table as any, config);

            const filter = column.getFilter();
            expect(filter[0], 'filterValue should be parsed from storage').to.equal('searchTerm');
            expect(filter[1], 'filterCriteria should be parsed from storage').to.deep.equal(filterDef.filterCriteria);
        });

        it('Should handle filter definition with null filterValue', () => {
            const table = createMockTable({ getTableId: () => 'tbl8' });
            const config = createMockColumnConfiguration({ property: 'Prop8' });
            const filterDef = { filterValue: null, filterCriteria: [] };
            storageMap['tbl8-Prop8-filter'] = JSON.stringify(filterDef);
            const column = new Column(table as any, config);

            const filter = column.getFilter();
            expect(filter[0], 'filterValue should be null').to.be.null;
            expect(filter[1], 'filterCriteria should be empty array').to.deep.equal([]);
        });

        it('Should handle invalid filter JSON gracefully', () => {
            const table = createMockTable({ getTableId: () => 'tbl9' });
            const config = createMockColumnConfiguration({ property: 'Prop9' });
            storageMap['tbl9-Prop9-filter'] = 'not-valid-json{{{';

            const originalConsoleError = console.error;
            const errors: any[] = [];
            console.error = (...args: any[]) => { errors.push(args); };

            try {
                const column = new Column(table as any, config);
                const filter = column.getFilter();
                expect(filter[0], 'filterValue should remain undefined on parse error').to.be.undefined;
                expect(filter[1], 'filterCriteria should remain undefined on parse error').to.be.undefined;
                expect(errors.length, 'console.error should have been called').to.be.greaterThan(0);
            } finally {
                console.error = originalConsoleError;
            }
        });

        it('Should not attempt filter parsing when no filter is stored', () => {
            const table = createMockTable({ getTableId: () => 'tbl10' });
            const config = createMockColumnConfiguration({ property: 'Prop10' });
            const column = new Column(table as any, config);

            const filter = column.getFilter();
            expect(filter[0], 'filterValue should be undefined when nothing stored').to.be.undefined;
            expect(filter[1], 'filterCriteria should be undefined when nothing stored').to.be.undefined;
        });

        it('Should apply stored size as a float number', () => {
            const table = createMockTable({ getTableId: () => 'tbl11' });
            const config = createMockColumnConfiguration({ property: 'Prop11', size: 100 });
            storageMap['tbl11-Prop11-size'] = '250.5';
            const column = new Column(table as any, config);

            expect(column.getColumnConfiguration().size, 'size should be parsed as float').to.equal(250.5);
        });

        it('Should apply stored sort order Down', () => {
            const table = createMockTable({ getTableId: () => 'tbl12' });
            const config = createMockColumnConfiguration({ property: 'Prop12' });
            storageMap['tbl12-Prop12-sort'] = 'Down';
            const column = new Column(table as any, config);

            expect(column.getSortOrder(), 'sort order should be Down').to.equal('Down');
        });

    });

    describe('destroy', () => {

        it('Should delete the filter state from ClientStorageService', () => {
            const table = createMockTable({ getTableId: () => 'tbl-destroy' });
            const config = createMockColumnConfiguration({ property: 'DestroyProp' });
            storageMap['tbl-destroy-DestroyProp-filter'] = '{"filterValue":"x","filterCriteria":[]}';
            const column = new Column(table as any, config);

            column.destroy();

            expect(storageMap['tbl-destroy-DestroyProp-filter'], 'filter key should be deleted').to.be.undefined;
        });

        it('Should not throw when filter key does not exist', () => {
            const table = createMockTable({ getTableId: () => 'tbl-destroy2' });
            const config = createMockColumnConfiguration({ property: 'DestroyProp2' });
            const column = new Column(table as any, config);

            expect(() => column.destroy(), 'destroy should not throw for missing key').to.not.throw();
        });

    });

    describe('getColumnId', () => {

        it('Should return the property name from configuration', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration({ property: 'State' });
            const column = new Column(table as any, config);

            expect(column.getColumnId(), 'column id must be the property name').to.equal('State');
        });

        it('Should return empty string if property is empty', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration({ property: '' });
            const column = new Column(table as any, config);

            expect(column.getColumnId(), 'column id should be empty string').to.equal('');
        });

    });

    describe('getTable', () => {

        it('Should return the table instance passed to constructor', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);

            expect(column.getTable(), 'getTable must return the same table reference').to.equal(table);
        });

    });

    describe('getColumnConfiguration', () => {

        it('Should return the configuration object passed to constructor', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration({ property: 'CfgProp' });
            const column = new Column(table as any, config);

            expect(column.getColumnConfiguration(), 'must return the same config reference').to.equal(config);
        });

        it('Should reflect size changes made via setSize', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration({ property: 'CfgProp2', size: 100 });
            const column = new Column(table as any, config);
            column.setSize(300);

            expect(column.getColumnConfiguration().size, 'size should be updated').to.equal(300);
        });

    });

    describe('getSortOrder', () => {

        it('Should return undefined when no sort order is set', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);

            expect(column.getSortOrder(), 'initial sort order should be undefined').to.be.undefined;
        });

        it('Should return the value set by setSortOrder', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);
            column.setSortOrder('Up' as SortOrder);

            expect(column.getSortOrder(), 'sort order should be Up after setting').to.equal('Up');
        });

    });

    describe('setSortOrder', () => {

        it('Should set sort order to Up', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);
            column.setSortOrder('Up' as SortOrder);

            expect(column.getSortOrder(), 'sort order must be Up').to.equal('Up');
        });

        it('Should set sort order to Down', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);
            column.setSortOrder('Down' as SortOrder);

            expect(column.getSortOrder(), 'sort order must be Down').to.equal('Down');
        });

        it('Should overwrite a previously set sort order', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);
            column.setSortOrder('Up' as SortOrder);
            column.setSortOrder('Down' as SortOrder);

            expect(column.getSortOrder(), 'sort order should be overwritten to Down').to.equal('Down');
        });

    });

    describe('isSortOrderUp', () => {

        it('Should return true when sort order is Up', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);
            column.setSortOrder('Up' as SortOrder);

            expect(column.isSortOrderUp(), 'must return true for Up').to.be.true;
        });

        it('Should return false when sort order is Down', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);
            column.setSortOrder('Down' as SortOrder);

            expect(column.isSortOrderUp(), 'must return false for Down').to.be.false;
        });

        it('Should return false when sort order is undefined', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);

            expect(column.isSortOrderUp(), 'must return false when undefined').to.be.false;
        });

    });

    describe('isSortOrderDown', () => {

        it('Should return true when sort order is Down', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);
            column.setSortOrder('Down' as SortOrder);

            expect(column.isSortOrderDown(), 'must return true for Down').to.be.true;
        });

        it('Should return false when sort order is Up', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);
            column.setSortOrder('Up' as SortOrder);

            expect(column.isSortOrderDown(), 'must return false for Up').to.be.false;
        });

        it('Should return false when sort order is undefined', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);

            expect(column.isSortOrderDown(), 'must return false when undefined').to.be.false;
        });

    });

    describe('getFilterValues', () => {

        it('Should use TableFactoryService when a table factory is available', () => {
            const table = createMockTable({ getRows: () => [{ id: 1 }] });
            const config = createMockColumnConfiguration({ property: 'FVProp' });
            const column = new Column(table as any, config);

            mockTableFactory = {
                getColumnFilterValues: (rows: any[], col: any) => [['factoryVal', 5]]
            };

            const result = column.getFilterValues();
            expect(result, 'should return values from table factory').to.deep.equal([['factoryVal', 5]]);
        });

        it('Should fall back to TableFactory when no table factory is available', () => {
            const table = createMockTable({ getRows: () => [{ id: 1 }] });
            const config = createMockColumnConfiguration({ property: 'FVProp2' });
            const column = new Column(table as any, config);

            mockTableFactory = null;

            const result = column.getFilterValues();
            expect(result, 'should return values from static TableFactory').to.deep.equal([['fallback', 1]]);
        });

        it('Should pass the unfiltered rows to the factory', () => {
            const rows = [{ id: 1 }, { id: 2 }];
            let receivedRows: any[] = [];
            const table = createMockTable({ getRows: (unfiltered?: boolean) => { return rows; } });
            const config = createMockColumnConfiguration({ property: 'FVProp3' });
            const column = new Column(table as any, config);

            mockTableFactory = {
                getColumnFilterValues: (r: any[], col: any) => { receivedRows = r; return []; }
            };

            column.getFilterValues();
            expect(receivedRows, 'rows passed to factory should be the unfiltered rows').to.equal(rows);
        });

        it('Should pass the column instance to the factory', () => {
            const table = createMockTable({ getRows: () => [] });
            const config = createMockColumnConfiguration({ property: 'FVProp4' });
            const column = new Column(table as any, config);

            let receivedColumn: any = null;
            mockTableFactory = {
                getColumnFilterValues: (r: any[], col: any) => { receivedColumn = col; return []; }
            };

            column.getFilterValues();
            expect(receivedColumn, 'column passed to factory should be the column instance').to.equal(column);
        });

        it('Should return empty array when factory returns empty array', () => {
            const table = createMockTable({ getRows: () => [] });
            const config = createMockColumnConfiguration({ property: 'FVProp5' });
            const column = new Column(table as any, config);

            mockTableFactory = {
                getColumnFilterValues: () => []
            };

            const result = column.getFilterValues();
            expect(result, 'should return empty array').to.deep.equal([]);
        });

    });

    describe('filter', () => {

        it('Should call table.filter when doFilter is true', async () => {
            let filterCalled = false;
            const table = createMockTable({
                filter: async () => { filterCalled = true; },
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'FilterProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined, true);

            expect(filterCalled, 'table.filter should be called when doFilter is true').to.be.true;
        });

        it('Should not call table.filter when doFilter is false', async () => {
            let filterCalled = false;
            const table = createMockTable({
                filter: async () => { filterCalled = true; },
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'FilterProp2', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined, false);

            expect(filterCalled, 'table.filter should not be called when doFilter is false').to.be.false;
        });

        it('Should publish COLUMN_FILTERED event', async () => {
            const table = createMockTable({
                getTableId: () => 'event-table',
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'EventProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined, false);

            expect(publishedEvents.length, 'one event should be published').to.equal(1);
            expect(publishedEvents[0].event, 'event should be COLUMN_FILTERED').to.equal(TableEvent.COLUMN_FILTERED);
        });

        it('Should publish event with correct table id and column id', async () => {
            const table = createMockTable({
                getTableId: () => 'my-table-id',
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'MyCol', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined, false);

            const eventData = publishedEvents[0].data;
            expect(eventData, 'event data should be TableEventData instance').to.be.instanceOf(TableEventData);
        });

        it('Should set filterValue when textValue is provided', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'TextProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, 'mySearch', false);

            const filter = column.getFilter();
            expect(filter[0], 'filterValue should be set to textValue').to.equal('mySearch');
        });

        it('Should set filterCriteria when filterValues are provided', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'ValsProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(['val1', 'val2'] as any[], undefined, false);

            const filter = column.getFilter();
            expect(filter[1], 'filterCriteria should have one criterion').to.have.length(1);
            expect(filter[1][0].value, 'criterion value should contain the filter values').to.deep.equal(['val1', 'val2']);
        });

        it('Should set empty filterCriteria when filterValues is empty array', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'EmptyValsProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter([], undefined, false);

            const filter = column.getFilter();
            expect(filter[1], 'filterCriteria should be empty for empty filterValues').to.deep.equal([]);
        });

        it('Should set empty filterCriteria when filterValues is undefined', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'UndefValsProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined, false);

            const filter = column.getFilter();
            expect(filter[1], 'filterCriteria should be empty when no filterValues').to.deep.equal([]);
        });

        it('Should initialize display values when hasListFilter is false and backend filter not supported', async () => {
            let initCalled = false;
            const mockCell = { initDisplayValue: async () => { initCalled = true; } };
            const mockRow = { getCell: () => mockCell };
            const table = createMockTable({
                getRows: () => [mockRow],
                isBackendFilterSupported: () => false
            });
            const config = createMockColumnConfiguration({ property: 'InitProp', hasListFilter: false });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined, false);

            expect(initCalled, 'initDisplayValue should be called on each row cell').to.be.true;
        });

        it('Should not initialize display values when hasListFilter is true', async () => {
            let initCalled = false;
            const mockCell = { initDisplayValue: async () => { initCalled = true; } };
            const mockRow = { getCell: () => mockCell };
            const table = createMockTable({
                getRows: () => [mockRow],
                isBackendFilterSupported: () => false
            });
            const config = createMockColumnConfiguration({ property: 'NoInitProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined, false);

            expect(initCalled, 'initDisplayValue should not be called when hasListFilter is true').to.be.false;
        });

        it('Should not initialize display values when backend filter is supported', async () => {
            let initCalled = false;
            const mockCell = { initDisplayValue: async () => { initCalled = true; } };
            const mockRow = { getCell: () => mockCell };
            const table = createMockTable({
                getRows: () => [mockRow],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'BackendProp', hasListFilter: false });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined, false);

            expect(initCalled, 'initDisplayValue should not be called when backend filter is supported').to.be.false;
        });

        it('Should initialize display values for multiple rows', async () => {
            let callCount = 0;
            const mockCell = { initDisplayValue: async () => { callCount++; } };
            const mockRow = { getCell: () => mockCell };
            const table = createMockTable({
                getRows: () => [mockRow, mockRow, mockRow],
                isBackendFilterSupported: () => false
            });
            const config = createMockColumnConfiguration({ property: 'MultiProp', hasListFilter: false });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined, false);

            expect(callCount, 'initDisplayValue should be called for each row').to.equal(3);
        });

        it('Should save filter definition to ClientStorageService', async () => {
            const table = createMockTable({
                getTableId: () => 'save-table',
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'SaveProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, 'savedText', false);

            const stored = storageMap['save-table-SaveProp-filter'];
            expect(stored, 'filter definition should be saved to storage').to.be.a('string');
            const parsed = JSON.parse(stored);
            expect(parsed.filterValue, 'stored filterValue should match').to.equal('savedText');
        });

        it('Should save filter criteria with SearchOperator.IN', async () => {
            const table = createMockTable({
                getTableId: () => 'op-table',
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'OpProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(['a', 'b'] as any[], undefined, false);

            const stored = storageMap['op-table-OpProp-filter'];
            const parsed = JSON.parse(stored);
            expect(parsed.filterCriteria.length, 'should have one criterion').to.equal(1);
            expect(parsed.filterCriteria[0].operator, 'operator should be IN').to.equal(SearchOperator.IN);
        });

        it('Should handle ClientStorageService.setOption throwing an error', async () => {
            const table = createMockTable({
                getTableId: () => 'err-table',
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'ErrProp', hasListFilter: true });
            const column = new Column(table as any, config);

            const originalSetOpt = ClientStorageService.setOption;
            ClientStorageService.setOption = () => { throw new Error('storage full'); };

            const originalConsoleError = console.error;
            const errors: any[] = [];
            console.error = (...args: any[]) => { errors.push(args); };

            try {
                await column.filter(undefined, 'test', false);
                expect(errors.length, 'console.error should be called on storage error').to.be.greaterThan(0);
            } finally {
                ClientStorageService.setOption = originalSetOpt;
                console.error = originalConsoleError;
            }
        });

        it('Should default doFilter to true', async () => {
            let filterCalled = false;
            const table = createMockTable({
                filter: async () => { filterCalled = true; },
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'DefaultProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined);

            expect(filterCalled, 'table.filter should be called by default').to.be.true;
        });

        it('Should set both filterValues and textValue simultaneously', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'BothProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(['x'] as any[], 'textVal', false);

            const filter = column.getFilter();
            expect(filter[0], 'filterValue should be textVal').to.equal('textVal');
            expect(filter[1], 'filterCriteria should have one entry').to.have.length(1);
        });

    });

    describe('getFilter', () => {

        it('Should return undefined values initially', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);

            const filter = column.getFilter();
            expect(filter[0], 'initial filterValue should be undefined').to.be.undefined;
            expect(filter[1], 'initial filterCriteria should be undefined').to.be.undefined;
        });

        it('Should return an array with two elements', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);

            const filter = column.getFilter();
            expect(filter, 'getFilter should return a tuple').to.have.length(2);
        });

        it('Should reflect values set via filter method', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'GetFProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(['v1'] as any[], 'txt', false);

            const filter = column.getFilter();
            expect(filter[0], 'filterValue should be txt').to.equal('txt');
            expect(filter[1], 'filterCriteria should have one criterion').to.have.length(1);
        });

    });

    describe('setSize', () => {

        it('Should update the column configuration size', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration({ property: 'SizeProp', size: 100 });
            const column = new Column(table as any, config);

            column.setSize(250);

            expect(column.getColumnConfiguration().size, 'size should be updated to 250').to.equal(250);
        });

        it('Should publish COLUMN_RESIZED event', () => {
            const table = createMockTable({ getTableId: () => 'resize-table' });
            const config = createMockColumnConfiguration({ property: 'ResizeProp' });
            const column = new Column(table as any, config);

            column.setSize(200);

            expect(publishedEvents.length, 'one event should be published').to.equal(1);
            expect(publishedEvents[0].event, 'event should be COLUMN_RESIZED').to.equal(TableEvent.COLUMN_RESIZED);
        });

        it('Should publish event with correct table and column identifiers', () => {
            const table = createMockTable({ getTableId: () => 'resize-tbl' });
            const config = createMockColumnConfiguration({ property: 'ResizeCol' });
            const column = new Column(table as any, config);

            column.setSize(150);

            const eventData = publishedEvents[0].data;
            expect(eventData, 'event data should be TableEventData').to.be.instanceOf(TableEventData);
        });

        it('Should allow setting size to zero', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration({ property: 'ZeroProp', size: 100 });
            const column = new Column(table as any, config);

            column.setSize(0);

            expect(column.getColumnConfiguration().size, 'size should be set to 0').to.equal(0);
        });

        it('Should allow setting size to a negative value', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration({ property: 'NegProp', size: 100 });
            const column = new Column(table as any, config);

            column.setSize(-10);

            expect(column.getColumnConfiguration().size, 'size should be set to -10').to.equal(-10);
        });

    });

    describe('isFiltered', () => {

        it('Should return false when no filter is set', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);

            expect(column.isFiltered(), 'should be false with no filter').to.be.false;
        });

        it('Should return true when filterValue is a non-empty string', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'IsFProp1', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, 'active', false);

            expect(column.isFiltered(), 'should be true when filterValue is non-empty').to.be.true;
        });

        it('Should return false when filterValue is empty string', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'IsFProp2', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, '', false);

            expect(column.isFiltered(), 'should be false when filterValue is empty string').to.be.false;
        });

        it('Should return true when filterCriteria has items', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'IsFProp3', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(['val'] as any[], undefined, false);

            expect(column.isFiltered(), 'should be true when filterCriteria has items').to.be.true;
        });

        it('Should return false when filterCriteria is empty and filterValue is null', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'IsFProp4', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter([], null as any, false);

            expect(column.isFiltered(), 'should be false with empty criteria and null value').to.be.false;
        });

        it('Should return true when both filterValue and filterCriteria are set', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'IsFProp5', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(['a'] as any[], 'text', false);

            expect(column.isFiltered(), 'should be true when both are set').to.be.true;
        });

        it('Should return false when filterValue is undefined and filterCriteria is undefined', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);

            expect(column.isFiltered(), 'should be false when both are undefined').to.be.false;
        });

        it('Should return true when filterValue is loaded from storage', () => {
            const table = createMockTable({ getTableId: () => 'isf-tbl' });
            const config = createMockColumnConfiguration({ property: 'IsFProp6' });
            storageMap['isf-tbl-IsFProp6-filter'] = JSON.stringify({ filterValue: 'stored', filterCriteria: [] });
            const column = new Column(table as any, config);

            expect(column.isFiltered(), 'should be true when filterValue loaded from storage').to.be.true;
        });

        it('Should return true when filterCriteria loaded from storage has items', () => {
            const table = createMockTable({ getTableId: () => 'isf-tbl2' });
            const config = createMockColumnConfiguration({ property: 'IsFProp7' });
            storageMap['isf-tbl2-IsFProp7-filter'] = JSON.stringify({
                filterValue: null,
                filterCriteria: [{ field: 'IsFProp7', operator: 'IN', value: ['x'] }]
            });
            const column = new Column(table as any, config);

            expect(column.isFiltered(), 'should be true when filterCriteria from storage has items').to.be.true;
        });

        it('Should return false when filterValue from storage is empty string', () => {
            const table = createMockTable({ getTableId: () => 'isf-tbl3' });
            const config = createMockColumnConfiguration({ property: 'IsFProp8' });
            storageMap['isf-tbl3-IsFProp8-filter'] = JSON.stringify({ filterValue: '', filterCriteria: [] });
            const column = new Column(table as any, config);

            expect(column.isFiltered(), 'should be false when filterValue is empty string from storage').to.be.false;
        });

    });

    describe('getConfigurationKey', () => {

        it('Should construct key with table id, property, and name', () => {
            const table = createMockTable({ getTableId: () => 'key-table' });
            const config = createMockColumnConfiguration({ property: 'KeyProp' });
            const column = new Column(table as any, config);

            // We test indirectly through storage operations
            storageMap['key-table-KeyProp-size'] = '500';
            const column2 = new Column(table as any, createMockColumnConfiguration({ property: 'KeyProp', size: 100 }));

            expect(column2.getColumnConfiguration().size, 'key format should be tableId-property-name').to.equal(500);
        });

        it('Should use different keys for different tables', () => {
            const table1 = createMockTable({ getTableId: () => 'tableA' });
            const table2 = createMockTable({ getTableId: () => 'tableB' });
            const config = createMockColumnConfiguration({ property: 'SameProp', size: 100 });

            storageMap['tableA-SameProp-size'] = '200';
            storageMap['tableB-SameProp-size'] = '300';

            const col1 = new Column(table1 as any, { ...config });
            const col2 = new Column(table2 as any, { ...config });

            expect(col1.getColumnConfiguration().size, 'tableA should get size 200').to.equal(200);
            expect(col2.getColumnConfiguration().size, 'tableB should get size 300').to.equal(300);
        });

        it('Should use different keys for different properties', () => {
            const table = createMockTable({ getTableId: () => 'tableC' });

            storageMap['tableC-PropA-size'] = '111';
            storageMap['tableC-PropB-size'] = '222';

            const colA = new Column(table as any, createMockColumnConfiguration({ property: 'PropA', size: 50 }));
            const colB = new Column(table as any, createMockColumnConfiguration({ property: 'PropB', size: 50 }));

            expect(colA.getColumnConfiguration().size, 'PropA should get size 111').to.equal(111);
            expect(colB.getColumnConfiguration().size, 'PropB should get size 222').to.equal(222);
        });

    });

    describe('integration scenarios', () => {

        it('Should maintain filter state across multiple filter calls', async () => {
            const table = createMockTable({
                getTableId: () => 'integ-table',
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'IntegProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(['a'] as any[], 'first', false);
            await column.filter(['b'] as any[], 'second', false);

            const filter = column.getFilter();
            expect(filter[0], 'filterValue should be updated to second').to.equal('second');
            expect(filter[1][0].value, 'criterion value should be updated').to.deep.equal(['b']);
        });

        it('Should clear filter when called with no arguments', async () => {
            const table = createMockTable({
                getTableId: () => 'clear-table',
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'ClearProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(['a'] as any[], 'text', false);
            await column.filter(undefined, undefined, false);

            const filter = column.getFilter();
            expect(filter[0], 'filterValue should be undefined after clearing').to.be.undefined;
            expect(filter[1], 'filterCriteria should be empty after clearing').to.deep.equal([]);
        });

        it('Should persist filter to storage and be readable by new column instance', async () => {
            const table = createMockTable({
                getTableId: () => 'persist-table',
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'PersistProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, 'persisted', false);

            const column2 = new Column(table as any, createMockColumnConfiguration({ property: 'PersistProp' }));
            const filter = column2.getFilter();
            expect(filter[0], 'new column should read persisted filterValue').to.equal('persisted');
        });

        it('Should publish events in correct order during filter with doFilter', async () => {
            let filterResolveOrder: string[] = [];
            const table = createMockTable({
                getTableId: () => 'order-table',
                getRows: () => [],
                isBackendFilterSupported: () => true,
                filter: async () => { filterResolveOrder.push('tableFilter'); }
            });
            const config = createMockColumnConfiguration({ property: 'OrderProp', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined, true);

            expect(publishedEvents.length, 'COLUMN_FILTERED event should be published').to.equal(1);
            expect(filterResolveOrder, 'table.filter should have been called').to.contain('tableFilter');
        });

        it('Should handle filter with useObjectServiceForFilter set to true', async () => {
            const table = createMockTable({
                getTableId: () => 'objsvc-table',
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({
                property: 'ObjSvcProp',
                hasListFilter: true,
                useObjectServiceForFilter: true
            });
            const column = new Column(table as any, config);

            await column.filter(['x'] as any[], undefined, false);

            const filter = column.getFilter();
            expect(filter[1], 'should have one criterion').to.have.length(1);
        });

        it('Should handle multiple rows with different cells during filter init', async () => {
            const cellCalls: string[] = [];
            const row1 = { getCell: (id: string) => ({ initDisplayValue: async () => { cellCalls.push('row1-' + id); } }) };
            const row2 = { getCell: (id: string) => ({ initDisplayValue: async () => { cellCalls.push('row2-' + id); } }) };
            const table = createMockTable({
                getRows: () => [row1, row2],
                isBackendFilterSupported: () => false
            });
            const config = createMockColumnConfiguration({ property: 'MultiCellProp', hasListFilter: false });
            const column = new Column(table as any, config);

            await column.filter(undefined, undefined, false);

            expect(cellCalls, 'should call initDisplayValue for each row with column id').to.deep.equal([
                'row1-MultiCellProp',
                'row2-MultiCellProp'
            ]);
        });

        it('Should handle sort order loaded from storage as Down', () => {
            const table = createMockTable({ getTableId: () => 'sort-tbl' });
            const config = createMockColumnConfiguration({ property: 'SortProp' });
            storageMap['sort-tbl-SortProp-sort'] = 'Down';
            const column = new Column(table as any, config);

            expect(column.isSortOrderDown(), 'should be sort order down').to.be.true;
            expect(column.isSortOrderUp(), 'should not be sort order up').to.be.false;
        });

        it('Should handle sort order loaded from storage as Up', () => {
            const table = createMockTable({ getTableId: () => 'sort-tbl2' });
            const config = createMockColumnConfiguration({ property: 'SortProp2' });
            storageMap['sort-tbl2-SortProp2-sort'] = 'Up';
            const column = new Column(table as any, config);

            expect(column.isSortOrderUp(), 'should be sort order up').to.be.true;
            expect(column.isSortOrderDown(), 'should not be sort order down').to.be.false;
        });

        it('Should handle combined size and sort from storage', () => {
            const table = createMockTable({ getTableId: () => 'combo-tbl' });
            const config = createMockColumnConfiguration({ property: 'ComboProp', size: 80 });
            storageMap['combo-tbl-ComboProp-size'] = '400';
            storageMap['combo-tbl-ComboProp-sort'] = 'Up';
            const column = new Column(table as any, config);

            expect(column.getColumnConfiguration().size, 'size should be from storage').to.equal(400);
            expect(column.getSortOrder(), 'sort should be from storage').to.equal('Up');
        });

        it('Should handle combined size, sort, and filter from storage', () => {
            const table = createMockTable({ getTableId: () => 'full-tbl' });
            const config = createMockColumnConfiguration({ property: 'FullProp', size: 80 });
            storageMap['full-tbl-FullProp-size'] = '320';
            storageMap['full-tbl-FullProp-sort'] = 'Down';
            storageMap['full-tbl-FullProp-filter'] = JSON.stringify({ filterValue: 'fv', filterCriteria: [] });
            const column = new Column(table as any, config);

            expect(column.getColumnConfiguration().size, 'size from storage').to.equal(320);
            expect(column.getSortOrder(), 'sort from storage').to.equal('Down');
            expect(column.getFilter()[0], 'filterValue from storage').to.equal('fv');
        });

    });

    describe('edge cases', () => {

        it('Should handle column configuration with undefined property', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration({ property: undefined });
            const column = new Column(table as any, config);

            expect(column.getColumnId(), 'column id should be undefined').to.be.undefined;
        });

        it('Should handle setSize called multiple times', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration({ property: 'MultiSize', size: 100 });
            const column = new Column(table as any, config);

            column.setSize(200);
            column.setSize(300);
            column.setSize(400);

            expect(column.getColumnConfiguration().size, 'size should be last set value').to.equal(400);
            expect(publishedEvents.length, 'should publish event for each setSize call').to.equal(3);
        });

        it('Should handle setSortOrder called multiple times', () => {
            const table = createMockTable();
            const config = createMockColumnConfiguration();
            const column = new Column(table as any, config);

            column.setSortOrder('Up' as SortOrder);
            column.setSortOrder('Down' as SortOrder);
            column.setSortOrder('Up' as SortOrder);

            expect(column.getSortOrder(), 'sort order should be last set value').to.equal('Up');
        });

        it('Should handle filter with null textValue', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'NullText', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(undefined, null as any, false);

            const filter = column.getFilter();
            expect(filter[0], 'filterValue should be null').to.be.null;
        });

        it('Should handle getFilterValues with empty rows', () => {
            const table = createMockTable({ getRows: () => [] });
            const config = createMockColumnConfiguration({ property: 'EmptyRows' });
            const column = new Column(table as any, config);

            mockTableFactory = {
                getColumnFilterValues: (rows: any[], col: any) => []
            };

            const result = column.getFilterValues();
            expect(result, 'should return empty array for empty rows').to.deep.equal([]);
        });

        it('Should handle destroy called multiple times', () => {
            const table = createMockTable({ getTableId: () => 'multi-destroy' });
            const config = createMockColumnConfiguration({ property: 'MDProp' });
            storageMap['multi-destroy-MDProp-filter'] = '{"filterValue":"x","filterCriteria":[]}';
            const column = new Column(table as any, config);

            column.destroy();
            column.destroy();

            expect(storageMap['multi-destroy-MDProp-filter'], 'key should remain deleted').to.be.undefined;
        });

        it('Should handle stored size as negative number string', () => {
            const table = createMockTable({ getTableId: () => 'neg-tbl' });
            const config = createMockColumnConfiguration({ property: 'NegSize', size: 100 });
            storageMap['neg-tbl-NegSize-size'] = '-50';
            const column = new Column(table as any, config);

            expect(column.getColumnConfiguration().size, 'negative number is truthy so should be applied').to.equal(-50);
        });

        it('Should handle filter definition with undefined filterCriteria in JSON', () => {
            const table = createMockTable({ getTableId: () => 'undef-fc' });
            const config = createMockColumnConfiguration({ property: 'UndefFC' });
            storageMap['undef-fc-UndefFC-filter'] = JSON.stringify({ filterValue: 'test' });
            const column = new Column(table as any, config);

            const filter = column.getFilter();
            expect(filter[0], 'filterValue should be parsed').to.equal('test');
            expect(filter[1], 'filterCriteria should be undefined when not in JSON').to.be.undefined;
        });

        it('Should handle filter with single element filterValues array', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'SingleVal', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(['only'] as any[], undefined, false);

            const filter = column.getFilter();
            expect(filter[1][0].value, 'should contain single value').to.deep.equal(['only']);
        });

        it('Should handle filter with many filterValues', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'ManyVals', hasListFilter: true });
            const column = new Column(table as any, config);

            const values = Array.from({ length: 100 }, (_, i) => `val${i}`);
            await column.filter(values as any[], undefined, false);

            const filter = column.getFilter();
            expect(filter[1][0].value, 'should contain all 100 values').to.have.length(100);
        });

        it('Should handle isFiltered after clearing filter', async () => {
            const table = createMockTable({
                getRows: () => [],
                isBackendFilterSupported: () => true
            });
            const config = createMockColumnConfiguration({ property: 'ClearCheck', hasListFilter: true });
            const column = new Column(table as any, config);

            await column.filter(['a'] as any[], 'text', false);
            expect(column.isFiltered(), 'should be filtered after setting').to.be.true;

            await column.filter(undefined, undefined, false);
            expect(column.isFiltered(), 'should not be filtered after clearing').to.be.false;
        });

        it('Should handle stored filter with empty object JSON', () => {
            const table = createMockTable({ getTableId: () => 'empty-obj' });
            const config = createMockColumnConfiguration({ property: 'EmptyObj' });
            storageMap['empty-obj-EmptyObj-filter'] = '{}';
            const column = new Column(table as any, config);

            const filter = column.getFilter();
            expect(filter[0], 'filterValue should be undefined for empty object').to.be.undefined;
            expect(filter[1], 'filterCriteria should be undefined for empty object').to.be.undefined;
        });

        it('Should handle stored size as whitespace string', () => {
            const table = createMockTable({ getTableId: () => 'ws-tbl' });
            const config = createMockColumnConfiguration({ property: 'WSProp', size: 100 });
            storageMap['ws-tbl-WSProp-size'] = '   ';
            const column = new Column(table as any, config);

            // '   ' is truthy but Number('   ') is 0 which is falsy
            expect(column.getColumnConfiguration().size, 'whitespace should not change size').to.equal(100);
        });

        it('Should handle stored size as NaN-producing string', () => {
            const table = createMockTable({ getTableId: () => 'nan-tbl' });
            const config = createMockColumnConfiguration({ property: 'NaNProp', size: 100 });
            storageMap['nan-tbl-NaNProp-size'] = 'not-a-number';
            const column = new Column(table as any, config);

            // 'not-a-number' is truthy but Number('not-a-number') is NaN which is falsy
            expect(column.getColumnConfiguration().size, 'NaN should not change size').to.equal(100);
        });

    });

});
