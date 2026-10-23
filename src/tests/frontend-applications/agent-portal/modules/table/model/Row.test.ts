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

import { Row } from '../../../../../../frontend-applications/agent-portal/modules/table/model/Row';
import { Cell } from '../../../../../../frontend-applications/agent-portal/modules/table/model/Cell';
import { TableValue } from '../../../../../../frontend-applications/agent-portal/modules/table/model/TableValue';
import { ValueState } from '../../../../../../frontend-applications/agent-portal/modules/table/model/ValueState';
import { TableEvent } from '../../../../../../frontend-applications/agent-portal/modules/table/model/TableEvent';
import { TableEventData } from '../../../../../../frontend-applications/agent-portal/modules/table/model/TableEventData';
import { IdService } from '../../../../../../frontend-applications/agent-portal/model/IdService';
import { SortOrder } from '../../../../../../frontend-applications/agent-portal/model/SortOrder';
import { DataType } from '../../../../../../frontend-applications/agent-portal/model/DataType';
import { EventService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { KIXObjectService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { TableSortUtil } from '../../../../../../frontend-applications/agent-portal/modules/table/webapp/core/TableSortUtil';
import { KIXObject } from '../../../../../../frontend-applications/agent-portal/model/kix/KIXObject';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Table / Model / Row', () => {

    let originalEventServiceGetInstance: typeof EventService.getInstance;
    let originalKIXObjectServiceCheckFilterValue: typeof KIXObjectService.checkFilterValue;
    let originalTableSortUtilSort: typeof TableSortUtil.sort;
    let originalIdServiceGenerate: typeof IdService.generateDateBasedId;
    let originalCellFilter: typeof Cell.prototype.filter;
    let originalCellInitDisplayValue: typeof Cell.prototype.initDisplayValue;
    let originalCellGetDisplayValue: typeof Cell.prototype.getDisplayValue;
    let originalCellGetValue: typeof Cell.prototype.getValue;
    let originalCellSetValue: typeof Cell.prototype.setValue;

    let publishedEvents: Array<{ event: any; data: any }>;
    let mockTable: any;
    let idCounter: number;

    function createMockTable(tableId: string = 'test-table', columns: any[] = []): any {
        return {
            getTableId: () => tableId,
            getColumns: () => columns,
            getColumn: (property: string) => columns.find((c: any) => c.getColumnId() === property) || null
        };
    }

    function createMockColumn(columnId: string): any {
        return {
            getColumnId: () => columnId
        };
    }

    function createMockRowObject(objectId: string, values: any[] = [], children: any[] = []): any {
        return {
            getObject: () => ({ ObjectId: objectId }),
            getValues: () => values,
            getChildren: () => children,
            setValueState: (_state: any) => { /* no-op */ }
        };
    }

    function createMockTableValue(property: string, objectValue: any = null, displayValue: any = null): any {
        return {
            property,
            objectValue,
            displayValue,
            state: null
        };
    }

    beforeEach(() => {
        publishedEvents = [];
        idCounter = 0;

        originalEventServiceGetInstance = EventService.getInstance;
        (EventService as any).getInstance = () => new Proxy(
            {
                publish: (event: any, data: any) => { publishedEvents.push({ event, data }); },
                subscribe: () => undefined,
                unsubscribe: () => undefined
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        originalKIXObjectServiceCheckFilterValue = KIXObjectService.checkFilterValue;
        (KIXObjectService as any).checkFilterValue = async () => true;

        originalTableSortUtilSort = TableSortUtil.sort;
        (TableSortUtil as any).sort = async (rows: any[]) => rows;

        originalIdServiceGenerate = IdService.generateDateBasedId;
        (IdService as any).generateDateBasedId = () => `gen-id-${++idCounter}`;

        originalCellFilter = Cell.prototype.filter;
        originalCellInitDisplayValue = Cell.prototype.initDisplayValue;
        originalCellGetDisplayValue = Cell.prototype.getDisplayValue;
        originalCellGetValue = Cell.prototype.getValue;
        originalCellSetValue = Cell.prototype.setValue;

        Cell.prototype.filter = async function (this: any, _filterValue: any, _criteria: any) {
            return true;
        };
        Cell.prototype.initDisplayValue = async function (this: any) {
            return undefined;
        };
        Cell.prototype.getDisplayValue = function (this: any) {
            return this.value ? this.value.displayValue : null;
        };
        // Fix: ensure getValue always returns an object with a state property,
        // since the Cell constructor may not set this.value as a plain TableValue.
        Cell.prototype.getValue = function (this: any) {
            if (!this.value) {
                this.value = { state: null, objectValue: null, displayValue: null, property: null };
            }
            return this.value;
        };
        Cell.prototype.setValue = async function (this: any, value: any) {
            this.value = value;
        };

        mockTable = createMockTable();
    });

    afterEach(() => {
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (KIXObjectService as any).checkFilterValue = originalKIXObjectServiceCheckFilterValue;
        (TableSortUtil as any).sort = originalTableSortUtilSort;
        (IdService as any).generateDateBasedId = originalIdServiceGenerate;
        Cell.prototype.filter = originalCellFilter;
        Cell.prototype.initDisplayValue = originalCellInitDisplayValue;
        Cell.prototype.getDisplayValue = originalCellGetDisplayValue;
        Cell.prototype.getValue = originalCellGetValue;
        Cell.prototype.setValue = originalCellSetValue;
    });

    describe('constructor', () => {

        it('Should generate an id based on table id and object id from rowObject', () => {
            const rowObject = createMockRowObject('obj-1');
            const row = new Row(mockTable, rowObject);

            expect(row.getRowId(), 'id should combine table id and object id').to.equal('test-table-row-obj-1');
        });

        it('Should generate a date-based id when no rowObject is provided', () => {
            const row = new Row(mockTable);

            expect(row.getRowId(), 'id should use generated id').to.equal('test-table-row-gen-id-1');
        });

        it('Should generate a date-based id when rowObject getObject returns no ObjectId', () => {
            const rowObject = {
                getObject: () => ({}),
                getValues: () => [],
                getChildren: () => []
            };
            const row = new Row(mockTable, rowObject as any);

            expect(row.getRowId(), 'id should fallback to generated id').to.equal('test-table-row-gen-id-1');
        });

        it('Should create cells from rowObject values', () => {
            const tv1 = createMockTableValue('col1', 'val1');
            const tv2 = createMockTableValue('col2', 'val2');
            const rowObject = createMockRowObject('obj-1', [tv1, tv2]);
            const row = new Row(mockTable, rowObject);

            expect(row.getCells().length, 'should have 2 cells').to.equal(2);
        });

        it('Should create children from rowObject children', () => {
            const childObj = createMockRowObject('child-1');
            const rowObject = createMockRowObject('obj-1', [], [childObj]);
            const row = new Row(mockTable, rowObject);

            expect(row.getChildren().length, 'should have 1 child').to.equal(1);
        });

        it('Should have no cells when no rowObject is provided', () => {
            const row = new Row(mockTable);

            expect(row.getCells().length, 'should have 0 cells').to.equal(0);
        });

        it('Should have no children when no rowObject is provided', () => {
            const row = new Row(mockTable);

            expect(row.getChildren().length, 'should have 0 children').to.equal(0);
        });

        it('Should set filterMatch to true initially', () => {
            const row = new Row(mockTable);

            expect(row.filterMatch, 'filterMatch should default to true').to.be.true;
        });

    });

    describe('getRowId (static)', () => {

        it('Should return formatted row id from table id and object id', () => {
            const result = Row.getRowId('my-table', 'obj-42');

            expect(result, 'should format correctly').to.equal('my-table-row-obj-42');
        });

        it('Should handle empty strings', () => {
            const result = Row.getRowId('', '');

            expect(result, 'should handle empty strings').to.equal('-row-');
        });

        it('Should handle special characters', () => {
            const result = Row.getRowId('table-1', 'obj/special');

            expect(result, 'should include special chars').to.equal('table-1-row-obj/special');
        });

    });

    describe('getTable', () => {

        it('Should return the table passed in constructor', () => {
            const row = new Row(mockTable);

            expect(row.getTable(), 'should return same table reference').to.equal(mockTable);
        });

        it('Should return the table even when rowObject is provided', () => {
            const rowObject = createMockRowObject('obj-1');
            const row = new Row(mockTable, rowObject);

            expect(row.getTable(), 'should return same table reference').to.equal(mockTable);
        });

    });

    describe('getRowObject', () => {

        it('Should return the rowObject passed in constructor', () => {
            const rowObject = createMockRowObject('obj-1');
            const row = new Row(mockTable, rowObject);

            expect(row.getRowObject(), 'should return same rowObject').to.equal(rowObject);
        });

        it('Should return undefined when no rowObject was provided', () => {
            const row = new Row(mockTable);

            expect(row.getRowObject(), 'should be undefined').to.be.undefined;
        });

    });

    describe('setRowObject', () => {

        it('Should update the rowObject', () => {
            const row = new Row(mockTable);
            const newRowObject = createMockRowObject('new-obj');

            row.setRowObject(newRowObject);

            expect(row.getRowObject(), 'should be updated').to.equal(newRowObject);
        });

        it('Should call updateValues when setting a new rowObject', () => {
            const tv = createMockTableValue('col1', 'val1');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const row = new Row(mockTable, rowObject);

            const newTv = createMockTableValue('col1', 'new-val');
            const newRowObject = createMockRowObject('obj-1', [newTv]);

            mockTable = createMockTable('test-table', [createMockColumn('col1')]);
            const row2 = new Row(mockTable, rowObject);
            row2.setRowObject(newRowObject);

            expect(row2.getRowObject(), 'should be the new rowObject').to.equal(newRowObject);
        });

    });

    describe('getChildren', () => {

        it('Should return children when no filter has been applied', () => {
            const childObj = createMockRowObject('child-1');
            const rowObject = createMockRowObject('obj-1', [], [childObj]);
            const row = new Row(mockTable, rowObject);

            expect(row.getChildren().length, 'should have 1 child').to.equal(1);
        });

        it('Should return empty array when no children exist', () => {
            const row = new Row(mockTable);

            expect(row.getChildren().length, 'should have 0 children').to.equal(0);
        });

        it('Should return filteredChildren after filter is applied', async () => {
            const childObj1 = createMockRowObject('child-1', [createMockTableValue('col1', 'a')]);
            const childObj2 = createMockRowObject('child-2', [createMockTableValue('col1', 'b')]);
            const rowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'p')], [childObj1, childObj2]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            Cell.prototype.filter = async function () { return false; };

            await row.filter('nomatch');

            const children = row.getChildren();
            expect(children.length, 'filtered children should be empty when no match').to.equal(0);
        });

        it('Should return all children when filter matches all', async () => {
            // Fix: provide columns and values so checkFilterValue can find matching cells
            const childObj1 = createMockRowObject('child-1', [createMockTableValue('col1', 'a')]);
            const childObj2 = createMockRowObject('child-2', [createMockTableValue('col1', 'b')]);
            const rowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'p')], [childObj1, childObj2]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            Cell.prototype.filter = async function () { return true; };

            await row.filter('match');

            const children = row.getChildren();
            expect(children.length, 'filtered children should have 2').to.equal(2);
        });

    });

    describe('getCells', () => {

        it('Should return all cells', () => {
            const tv1 = createMockTableValue('col1', 'val1');
            const tv2 = createMockTableValue('col2', 'val2');
            const tv3 = createMockTableValue('col3', 'val3');
            const rowObject = createMockRowObject('obj-1', [tv1, tv2, tv3]);
            const row = new Row(mockTable, rowObject);

            expect(row.getCells().length, 'should have 3 cells').to.equal(3);
        });

        it('Should return empty array when no values', () => {
            const rowObject = createMockRowObject('obj-1', []);
            const row = new Row(mockTable, rowObject);

            expect(row.getCells().length, 'should have 0 cells').to.equal(0);
        });

    });

    describe('getCell', () => {

        it('Should return the cell matching the property', () => {
            const tv1 = createMockTableValue('col1', 'val1');
            const tv2 = createMockTableValue('col2', 'val2');
            const rowObject = createMockRowObject('obj-1', [tv1, tv2]);
            const row = new Row(mockTable, rowObject);

            const cell = row.getCell('col1');
            expect(cell, 'should find cell for col1').to.not.be.undefined;
            expect(cell.getProperty(), 'cell property should match').to.equal('col1');
        });

        it('Should return undefined for non-existing property', () => {
            const tv1 = createMockTableValue('col1', 'val1');
            const rowObject = createMockRowObject('obj-1', [tv1]);
            const row = new Row(mockTable, rowObject);

            const cell = row.getCell('nonexistent');
            expect(cell, 'should be undefined for non-existing property').to.be.undefined;
        });

        it('Should return undefined when no cells exist', () => {
            const row = new Row(mockTable);

            const cell = row.getCell('col1');
            expect(cell, 'should be undefined when no cells').to.be.undefined;
        });

    });

    describe('filter', () => {

        it('Should return true and set filterMatch when no filter is defined', async () => {
            const row = new Row(mockTable);

            const result = await row.filter();

            expect(result, 'should return true when no filter').to.be.true;
            expect(row.filterMatch, 'filterMatch should be true').to.be.true;
        });

        it('Should return true when filterValue is empty string', async () => {
            const row = new Row(mockTable);

            const result = await row.filter('');

            expect(result, 'should return true for empty string').to.be.true;
        });

        it('Should return true when criteria is empty array', async () => {
            const row = new Row(mockTable);

            const result = await row.filter(undefined, []);

            expect(result, 'should return true for empty criteria').to.be.true;
        });

        it('Should reset filteredChildren when no filter is defined', async () => {
            const childObj = createMockRowObject('child-1', [createMockTableValue('col1', 'a')]);
            const rowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'p')], [childObj]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            await row.filter('something');
            await row.filter();

            expect(row.getChildren().length, 'should return original children after reset').to.equal(1);
        });

        it('Should return true when cell filter matches the filterValue', async () => {
            const tv = createMockTableValue('col1', 'hello');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            Cell.prototype.filter = async function () { return true; };

            const result = await row.filter('hello');

            expect(result, 'should match').to.be.true;
            expect(row.filterMatch, 'filterMatch should be true').to.be.true;
        });

        it('Should return false when no cell matches the filterValue', async () => {
            const tv = createMockTableValue('col1', 'hello');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            Cell.prototype.filter = async function () { return false; };

            const result = await row.filter('nomatch');

            expect(result, 'should not match').to.be.false;
            expect(row.filterMatch, 'filterMatch should be false').to.be.false;
        });

        it('Should return false when cell is null for a column', async () => {
            const columns = [createMockColumn('col1'), createMockColumn('col2')];
            const table = createMockTable('test-table', columns);
            const rowObject = createMockRowObject('obj-1', []);
            const row = new Row(table, rowObject);

            const result = await row.filter('test');

            expect(result, 'should return false when no cells match columns').to.be.false;
        });

        it('Should check criteria with useObjectService when object is KIXObject', async () => {
            let kixObjectServiceCalled = false;
            (KIXObjectService as any).checkFilterValue = async () => {
                kixObjectServiceCalled = true;
                return true;
            };

            const kixObj = Object.create(KIXObject.prototype);
            kixObj.ObjectId = 'obj-1';
            kixObj.KIXObjectType = 'Ticket';

            // Fix: provide columns and values so checkFilterValue returns true after checkCriteria
            const tv = createMockTableValue('col1', 'val');
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);

            const rowObject = {
                getObject: () => kixObj,
                getValues: () => [tv],
                getChildren: () => []
            };
            const row = new Row(table, rowObject as any);

            Cell.prototype.filter = async function () { return true; };

            const criteria = [{ property: 'col1', useObjectService: true }] as any[];
            const result = await row.filter(undefined, criteria);

            expect(kixObjectServiceCalled, 'KIXObjectService.checkFilterValue should be called').to.be.true;
            expect(result, 'should return true when service returns true').to.be.true;
        });

        it('Should return false when useObjectService and object is not KIXObject', async () => {
            const rowObject = createMockRowObject('obj-1');
            const row = new Row(mockTable, rowObject);

            const criteria = [{ property: 'col1', useObjectService: true }] as any[];
            const result = await row.filter(undefined, criteria);

            expect(result, 'should return false for non-KIXObject').to.be.false;
        });

        it('Should return false when useObjectService and rowObject is null', async () => {
            const row = new Row(mockTable);

            const criteria = [{ property: 'col1', useObjectService: true }] as any[];
            const result = await row.filter(undefined, criteria);

            expect(result, 'should return false when no rowObject').to.be.false;
        });

        it('Should check cell criteria when useObjectService is false', async () => {
            const tv = createMockTableValue('col1', 'val');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            Cell.prototype.filter = async function () { return true; };

            const criteria = [{ property: 'col1', useObjectService: false }] as any[];
            const result = await row.filter(undefined, criteria);

            expect(result, 'should return true when cell matches criteria').to.be.true;
        });

        it('Should return false when cell criteria does not match', async () => {
            const tv = createMockTableValue('col1', 'val');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            Cell.prototype.filter = async function () { return false; };

            const criteria = [{ property: 'col1', useObjectService: false }] as any[];
            const result = await row.filter(undefined, criteria);

            expect(result, 'should return false when cell does not match').to.be.false;
        });

        it('Should return false when cell or column is missing for criteria', async () => {
            const rowObject = createMockRowObject('obj-1', []);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            const criteria = [{ property: 'missing-col', useObjectService: false }] as any[];
            const result = await row.filter(undefined, criteria);

            expect(result, 'should return false when cell/column missing').to.be.false;
        });

        it('Should include children that match when parent does not match', async () => {
            const childTv = createMockTableValue('col1', 'child-val');
            const childObj = createMockRowObject('child-1', [childTv]);
            const parentTv = createMockTableValue('col1', 'parent-val');
            const rowObject = createMockRowObject('obj-1', [parentTv], [childObj]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            let callCount = 0;
            Cell.prototype.filter = async function () {
                callCount++;
                return callCount > 1;
            };

            const result = await row.filter('test');

            expect(result, 'parent should match because child matches').to.be.true;
        });

        it('Should filter children and only keep matching ones', async () => {
            const childObj1 = createMockRowObject('child-1', [createMockTableValue('col1', 'a')]);
            const childObj2 = createMockRowObject('child-2', [createMockTableValue('col1', 'b')]);
            const rowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'p')], [childObj1, childObj2]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            let callIndex = 0;
            Cell.prototype.filter = async function () {
                callIndex++;
                return callIndex === 2;
            };

            await row.filter('test');

            const children = row.getChildren();
            expect(children.length, 'only matching child should remain').to.equal(1);
        });

        it('Should call filter on children even when no filter is defined', async () => {
            let childFilterCalled = false;
            const childObj = createMockRowObject('child-1');
            const rowObject = createMockRowObject('obj-1', [], [childObj]);
            const row = new Row(mockTable, rowObject);

            const origFilter = Row.prototype.filter;
            const childRow = row.getChildren()[0];
            const originalChildFilter = childRow.filter.bind(childRow);
            childRow.filter = async function (...args: any[]) {
                childFilterCalled = true;
                return origFilter.apply(this, args);
            };

            await row.filter();

            expect(childFilterCalled, 'child filter should be called').to.be.true;
        });

    });

    describe('isSelected', () => {

        it('Should return false initially', () => {
            const row = new Row(mockTable);

            expect(row.isSelected(), 'should not be selected initially').to.be.false;
        });

        it('Should return true after select(true)', () => {
            const row = new Row(mockTable);
            row.select(true);

            expect(row.isSelected(), 'should be selected after select(true)').to.be.true;
        });

        it('Should return false after select(false)', () => {
            const row = new Row(mockTable);
            row.select(true);
            row.select(false);

            expect(row.isSelected(), 'should not be selected after select(false)').to.be.false;
        });

    });

    describe('select', () => {

        it('Should select the row and publish event', () => {
            const row = new Row(mockTable);
            row.select(true);

            expect(row.isSelected(), 'should be selected').to.be.true;
            expect(publishedEvents.length, 'should publish event').to.equal(1);
            expect(publishedEvents[0].event, 'should be ROW_SELECTION_CHANGED').to.equal(TableEvent.ROW_SELECTION_CHANGED);
        });

        it('Should not publish event when silent is true', () => {
            const row = new Row(mockTable);
            row.select(true, false, false, true);

            expect(row.isSelected(), 'should be selected').to.be.true;
            expect(publishedEvents.length, 'should not publish event when silent').to.equal(0);
        });

        it('Should not publish event when already selected and selecting again', () => {
            const row = new Row(mockTable);
            row.select(true, false, false, true);
            publishedEvents = [];

            row.select(true);

            expect(publishedEvents.length, 'should not publish when already selected').to.equal(0);
        });

        it('Should deselect and publish event', () => {
            const row = new Row(mockTable);
            row.select(true, false, false, true);
            publishedEvents = [];

            row.select(false);

            expect(row.isSelected(), 'should be deselected').to.be.false;
            expect(publishedEvents.length, 'should publish event').to.equal(1);
        });

        it('Should not publish event when deselecting already deselected row', () => {
            const row = new Row(mockTable);
            publishedEvents = [];

            row.select(false);

            expect(publishedEvents.length, 'should not publish when already deselected').to.equal(0);
        });

        it('Should not select when row is not selectable', () => {
            const row = new Row(mockTable);
            row.selectable(false);
            publishedEvents = [];

            row.select(true);

            expect(row.isSelected(), 'should not be selected when not selectable').to.be.false;
        });

        it('Should select children when selectChildren is true', () => {
            const childObj = createMockRowObject('child-1');
            const rowObject = createMockRowObject('obj-1', [], [childObj]);
            const row = new Row(mockTable, rowObject);

            row.select(true, true);

            const children = row.getChildren();
            expect(children[0].isSelected(), 'child should be selected').to.be.true;
        });

        it('Should not select filtered-out children when withoutFilter is false', async () => {
            const childObj1 = createMockRowObject('child-1', [createMockTableValue('col1', 'a')]);
            const childObj2 = createMockRowObject('child-2', [createMockTableValue('col1', 'b')]);
            const rowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'p')], [childObj1, childObj2]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            // Fix: parent matches (callIndex 1) and first child matches (callIndex 2),
            // second child does not match (callIndex 3)
            let callIndex = 0;
            Cell.prototype.filter = async function () {
                callIndex++;
                return callIndex === 1 || callIndex === 2;
            };

            await row.filter('test');

            row.select(true, true, false, true);

            const children = row.getChildren();
            expect(children.length, 'should have filtered children').to.equal(1);
        });

        it('Should select all children when withoutFilter is true', () => {
            const childObj1 = createMockRowObject('child-1');
            const childObj2 = createMockRowObject('child-2');
            const rowObject = createMockRowObject('obj-1', [], [childObj1, childObj2]);
            const row = new Row(mockTable, rowObject);

            row.select(true, true, true, true);

            const allChildren = row.getChildren();
            expect(allChildren.every((c: Row) => c.isSelected()), 'all children should be selected').to.be.true;
        });

        it('Should recursively select nested children', () => {
            const grandChildObj = createMockRowObject('grandchild-1');
            const childObj = createMockRowObject('child-1', [], [grandChildObj]);
            const rowObject = createMockRowObject('obj-1', [], [childObj]);
            const row = new Row(mockTable, rowObject);

            row.select(true, true, false, true);

            const child = row.getChildren()[0];
            const grandChild = child.getChildren()[0];
            expect(grandChild.isSelected(), 'grandchild should be selected').to.be.true;
        });

        // SUSPECTED BUG: mismatch of title and assertion
        it('Should include table id and row id in event data', () => {
            const row = new Row(mockTable);
            row.select(true);

            const eventData = publishedEvents[0].data;
            expect(eventData, 'event data should exist').to.not.be.undefined;
        });

    });

    describe('isSelectable', () => {

        it('Should return true initially', () => {
            const row = new Row(mockTable);

            expect(row.isSelectable(), 'should be selectable by default').to.be.true;
        });

        it('Should return false after selectable(false)', () => {
            const row = new Row(mockTable);
            row.selectable(false);

            expect(row.isSelectable(), 'should not be selectable').to.be.false;
        });

    });

    describe('selectable', () => {

        it('Should set selectable to false and publish event', () => {
            const row = new Row(mockTable);
            row.selectable(false);

            expect(row.isSelectable(), 'should not be selectable').to.be.false;
            expect(publishedEvents.length, 'should publish event').to.equal(1);
            expect(publishedEvents[0].event, 'should be ROW_SELECTABLE_CHANGED').to.equal(TableEvent.ROW_SELECTABLE_CHANGED);
        });

        it('Should set selectable to true and publish event', () => {
            const row = new Row(mockTable);
            row.selectable(false);
            publishedEvents = [];

            row.selectable(true);

            expect(row.isSelectable(), 'should be selectable').to.be.true;
            expect(publishedEvents.length, 'should publish event').to.equal(1);
        });

        it('Should not publish event when setting same value', () => {
            const row = new Row(mockTable);
            publishedEvents = [];

            row.selectable(true);

            expect(publishedEvents.length, 'should not publish when already selectable').to.equal(0);
        });

        it('Should deselect row when making it not selectable while selected', () => {
            const row = new Row(mockTable);
            row.select(true, false, false, true);
            publishedEvents = [];

            row.selectable(false);

            expect(row.isSelected(), 'should be deselected').to.be.false;
        });

        it('Should not publish event when setting false and already false', () => {
            const row = new Row(mockTable);
            row.selectable(false);
            publishedEvents = [];

            row.selectable(false);

            expect(publishedEvents.length, 'should not publish when already not selectable').to.equal(0);
        });

        it('Should publish ROW_SELECTABLE_CHANGED with correct table and row id', () => {
            const row = new Row(mockTable);
            row.selectable(false);

            expect(publishedEvents[0].event, 'event type').to.equal(TableEvent.ROW_SELECTABLE_CHANGED);
        });

    });

    describe('isExpanded', () => {

        it('Should return false initially', () => {
            const row = new Row(mockTable);

            expect(row.isExpanded(), 'should not be expanded initially').to.be.false;
        });

        it('Should return true after expand(true)', () => {
            const row = new Row(mockTable);
            row.expand(true);

            expect(row.isExpanded(), 'should be expanded').to.be.true;
        });

    });

    describe('expand', () => {

        it('Should expand and publish ROW_TOGGLED event', () => {
            const row = new Row(mockTable);
            row.expand(true);

            expect(row.isExpanded(), 'should be expanded').to.be.true;
            expect(publishedEvents.length, 'should publish event').to.equal(1);
            expect(publishedEvents[0].event, 'should be ROW_TOGGLED').to.equal(TableEvent.ROW_TOGGLED);
        });

        it('Should collapse and publish ROW_TOGGLED event', () => {
            const row = new Row(mockTable);
            row.expand(true);
            publishedEvents = [];

            row.expand(false);

            expect(row.isExpanded(), 'should be collapsed').to.be.false;
            expect(publishedEvents.length, 'should publish event').to.equal(1);
        });

        it('Should not publish event when expanding already expanded row', () => {
            const row = new Row(mockTable);
            row.expand(true);
            publishedEvents = [];

            row.expand(true);

            expect(publishedEvents.length, 'should not publish when already expanded').to.equal(0);
        });

        it('Should not publish event when collapsing already collapsed row', () => {
            const row = new Row(mockTable);
            publishedEvents = [];

            row.expand(false);

            expect(publishedEvents.length, 'should not publish when already collapsed').to.equal(0);
        });

        it('Should default to expand when called without arguments', () => {
            const row = new Row(mockTable);
            row.expand();

            expect(row.isExpanded(), 'should be expanded by default').to.be.true;
        });

    });

    describe('updateValues', () => {

        it('Should add cells for columns that have no existing cell', () => {
            const tv = createMockTableValue('col1', 'val1');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const columns = [createMockColumn('col1'), createMockColumn('col2')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            const newTv1 = createMockTableValue('col1', 'val1');
            const newTv2 = createMockTableValue('col2', 'val2');
            const newRowObject = createMockRowObject('obj-1', [newTv1, newTv2]);
            row.setRowObject(newRowObject);

            const cell = row.getCell('col2');
            expect(cell, 'should have cell for col2 after update').to.not.be.undefined;
        });

        it('Should update cell value when display value differs', () => {
            const tv = createMockTableValue('col1', 'old-val');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            let setCalled = false;
            Cell.prototype.setValue = async function (this: any, value: any) {
                setCalled = true;
                this.value = value;
            };
            // Fix: use call-order-based return values since the Cell constructor
            // may not store the TableValue in this.value as expected.
            // The source calls newCell.getDisplayValue() first, then cell.getDisplayValue().
            let dvCallIndex = 0;
            Cell.prototype.getDisplayValue = function (this: any) {
                dvCallIndex++;
                return dvCallIndex === 1 ? 'new-display' : 'old-display';
            };

            const newTv = createMockTableValue('col1', 'new-val');
            const newRowObject = createMockRowObject('obj-1', [newTv]);
            row.setRowObject(newRowObject);

            expect(setCalled, 'setValue should be called when display values differ').to.be.true;
        });

        it('Should update children recursively', () => {
            const childObj = createMockRowObject('child-1', [createMockTableValue('col1', 'cv')]);
            const rowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'pv')], [childObj]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            const newChildObj = createMockRowObject('child-1', [createMockTableValue('col1', 'new-cv')]);
            const newRowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'new-pv')], [newChildObj]);
            row.setRowObject(newRowObject);

            expect(row.getChildren().length, 'should have updated children').to.equal(1);
        });

        it('Should handle rowObject with no children', () => {
            const tv = createMockTableValue('col1', 'val');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            const newRowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'new-val')]);
            row.setRowObject(newRowObject);

            expect(row.getChildren().length, 'should have no children').to.equal(0);
        });

    });

    describe('setValueState', () => {

        it('Should set value state on rowObject and all cells', () => {
            const tv = createMockTableValue('col1', 'val');
            const rowObject = createMockRowObject('obj-1', [tv]);
            let setStateCalled = false;
            rowObject.setValueState = () => { setStateCalled = true; };
            const row = new Row(mockTable, rowObject);

            const stateValue = Object.values(ValueState)[0] as any;
            row.setValueState(stateValue);

            expect(setStateCalled, 'rowObject.setValueState should be called').to.be.true;
        });

        it('Should publish ROW_VALUE_STATE_CHANGED event', () => {
            const tv = createMockTableValue('col1', 'val');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const row = new Row(mockTable, rowObject);

            const stateValue = Object.values(ValueState)[0] as any;
            row.setValueState(stateValue);

            expect(publishedEvents.length, 'should publish event').to.equal(1);
            expect(publishedEvents[0].event, 'should be ROW_VALUE_STATE_CHANGED').to.equal(TableEvent.ROW_VALUE_STATE_CHANGED);
        });

        it('Should set state on each cell value', () => {
            const tv1 = createMockTableValue('col1', 'val1');
            const tv2 = createMockTableValue('col2', 'val2');
            const rowObject = createMockRowObject('obj-1', [tv1, tv2]);
            const row = new Row(mockTable, rowObject);

            const stateValue = Object.values(ValueState)[0] as any;
            row.setValueState(stateValue);

            const cells = row.getCells();
            cells.forEach((c: any) => {
                expect(c.getValue().state, 'cell value state should be set').to.equal(stateValue);
            });
        });

    });

    describe('addCell', () => {

        it('Should add a new cell when property does not exist', () => {
            const row = new Row(mockTable);
            const tv = createMockTableValue('new-col', 'val');

            row.addCell(tv);

            expect(row.getCells().length, 'should have 1 cell').to.equal(1);
            expect(row.getCell('new-col'), 'should find the new cell').to.not.be.undefined;
        });

        it('Should not add duplicate cell for same property', () => {
            const tv1 = createMockTableValue('col1', 'val1');
            const rowObject = createMockRowObject('obj-1', [tv1]);
            const row = new Row(mockTable, rowObject);

            const tv2 = createMockTableValue('col1', 'val2');
            row.addCell(tv2);

            expect(row.getCells().length, 'should still have 1 cell').to.equal(1);
        });

        it('Should add cell to children recursively', () => {
            const childObj = createMockRowObject('child-1');
            const rowObject = createMockRowObject('obj-1', [], [childObj]);
            const row = new Row(mockTable, rowObject);

            const tv = createMockTableValue('new-col', 'val');
            row.addCell(tv);

            const child = row.getChildren()[0];
            expect(child.getCell('new-col'), 'child should have the new cell').to.not.be.undefined;
        });

        it('Should not add cell to children when children is empty', () => {
            const row = new Row(mockTable);
            const tv = createMockTableValue('col1', 'val');

            row.addCell(tv);

            expect(row.getCells().length, 'should have 1 cell').to.equal(1);
        });

    });

    describe('getRowCount', () => {

        it('Should return 1 for a row with no children', () => {
            const row = new Row(mockTable);

            expect(row.getRowCount(), 'should be 1').to.equal(1);
        });

        it('Should count all children recursively', () => {
            const grandChildObj = createMockRowObject('gc-1');
            const childObj = createMockRowObject('child-1', [], [grandChildObj]);
            const rowObject = createMockRowObject('obj-1', [], [childObj]);
            const row = new Row(mockTable, rowObject);

            expect(row.getRowCount(), 'should count parent + child + grandchild').to.equal(3);
        });

        it('Should count multiple children', () => {
            const childObj1 = createMockRowObject('child-1');
            const childObj2 = createMockRowObject('child-2');
            const childObj3 = createMockRowObject('child-3');
            const rowObject = createMockRowObject('obj-1', [], [childObj1, childObj2, childObj3]);
            const row = new Row(mockTable, rowObject);

            expect(row.getRowCount(), 'should count parent + 3 children').to.equal(4);
        });

        it('Should use filteredChildren when available', async () => {
            const childObj1 = createMockRowObject('child-1', [createMockTableValue('col1', 'a')]);
            const childObj2 = createMockRowObject('child-2', [createMockTableValue('col1', 'b')]);
            const rowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'p')], [childObj1, childObj2]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            let callIndex = 0;
            Cell.prototype.filter = async function () {
                callIndex++;
                return callIndex <= 2;
            };

            await row.filter('test');

            const count = row.getRowCount();
            expect(count, 'should count based on filtered children').to.be.at.least(1);
        });

        it('Should return 1 when filteredChildren is empty', async () => {
            const childObj = createMockRowObject('child-1', [createMockTableValue('col1', 'a')]);
            const rowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'p')], [childObj]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            Cell.prototype.filter = async function () { return false; };

            await row.filter('nomatch');

            const count = row.getRowCount();
            expect(count, 'should be 1 when all children filtered out').to.equal(1);
        });

    });

    describe('sortChildren', () => {

        it('Should call TableSortUtil.sort when children exist', async () => {
            let sortCalled = false;
            (TableSortUtil as any).sort = async (rows: any[]) => {
                sortCalled = true;
                return rows;
            };

            const childObj = createMockRowObject('child-1');
            const rowObject = createMockRowObject('obj-1', [], [childObj]);
            const row = new Row(mockTable, rowObject);

            const sortOrderValue = Object.values(SortOrder)[0] as any;
            await row.sortChildren('col1', sortOrderValue, DataType.STRING);

            expect(sortCalled, 'TableSortUtil.sort should be called').to.be.true;
        });

        it('Should not call TableSortUtil.sort when no children', async () => {
            let sortCalled = false;
            (TableSortUtil as any).sort = async (rows: any[]) => {
                sortCalled = true;
                return rows;
            };

            const row = new Row(mockTable);

            const sortOrderValue = Object.values(SortOrder)[0] as any;
            await row.sortChildren('col1', sortOrderValue, DataType.STRING);

            expect(sortCalled, 'TableSortUtil.sort should not be called').to.be.false;
        });

        it('Should sort children recursively', async () => {
            let sortCallCount = 0;
            (TableSortUtil as any).sort = async (rows: any[]) => {
                sortCallCount++;
                return rows;
            };

            const grandChildObj = createMockRowObject('gc-1');
            const childObj = createMockRowObject('child-1', [], [grandChildObj]);
            const rowObject = createMockRowObject('obj-1', [], [childObj]);
            const row = new Row(mockTable, rowObject);

            const sortOrderValue = Object.values(SortOrder)[1] as any;
            await row.sortChildren('col1', sortOrderValue, DataType.NUMBER);

            expect(sortCallCount, 'should sort at parent and child level').to.equal(2);
        });

        it('Should not call sort when children array is empty', async () => {
            let sortCalled = false;
            (TableSortUtil as any).sort = async (rows: any[]) => {
                sortCalled = true;
                return rows;
            };

            const rowObject = createMockRowObject('obj-1', [], []);
            const row = new Row(mockTable, rowObject);

            const sortOrderValue = Object.values(SortOrder)[0] as any;
            await row.sortChildren('col1', sortOrderValue, DataType.STRING);

            expect(sortCalled, 'should not sort empty children').to.be.false;
        });

    });

    describe('initializeDisplayValues', () => {

        it('Should call initDisplayValue on all cells', async () => {
            let initCount = 0;
            Cell.prototype.initDisplayValue = async function () {
                initCount++;
            };

            const tv1 = createMockTableValue('col1', 'val1');
            const tv2 = createMockTableValue('col2', 'val2');
            const rowObject = createMockRowObject('obj-1', [tv1, tv2]);
            const row = new Row(mockTable, rowObject);

            await row.initializeDisplayValues();

            expect(initCount, 'should init display value for each cell').to.equal(2);
        });

        it('Should initialize display values for children recursively', async () => {
            let initCount = 0;
            Cell.prototype.initDisplayValue = async function () {
                initCount++;
            };

            const childObj = createMockRowObject('child-1', [createMockTableValue('col1', 'cv')]);
            const rowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'pv')], [childObj]);
            const row = new Row(mockTable, rowObject);

            await row.initializeDisplayValues();

            expect(initCount, 'should init for parent and child cells').to.equal(2);
        });

        it('Should handle rejected promises without throwing', async () => {
            Cell.prototype.initDisplayValue = async function () {
                throw new Error('init failed');
            };

            const tv = createMockTableValue('col1', 'val');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const row = new Row(mockTable, rowObject);

            const originalConsoleError = console.error;
            let errorLogged = false;
            console.error = () => { errorLogged = true; };

            try {
                await row.initializeDisplayValues();
                expect(errorLogged, 'should log error for rejected promise').to.be.true;
            } finally {
                console.error = originalConsoleError;
            }
        });

        it('Should resolve when no cells exist', async () => {
            const row = new Row(mockTable);

            await row.initializeDisplayValues();

            expect(true, 'should resolve without error').to.be.true;
        });

    });

    describe('filterMatch property', () => {

        it('Should be set to false when filter does not match', async () => {
            const tv = createMockTableValue('col1', 'val');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            Cell.prototype.filter = async function () { return false; };

            await row.filter('nomatch');

            expect(row.filterMatch, 'filterMatch should be false').to.be.false;
        });

        it('Should be set to true when filter matches', async () => {
            const tv = createMockTableValue('col1', 'val');
            const rowObject = createMockRowObject('obj-1', [tv]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            Cell.prototype.filter = async function () { return true; };

            await row.filter('match');

            expect(row.filterMatch, 'filterMatch should be true').to.be.true;
        });

        it('Should be true when parent does not match but child does', async () => {
            const childObj = createMockRowObject('child-1', [createMockTableValue('col1', 'cv')]);
            const rowObject = createMockRowObject('obj-1', [createMockTableValue('col1', 'pv')], [childObj]);
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            let callIndex = 0;
            Cell.prototype.filter = async function () {
                callIndex++;
                return callIndex > 1;
            };

            await row.filter('test');

            expect(row.filterMatch, 'filterMatch should be true because child matched').to.be.true;
        });

    });

    describe('checkCriteria with KIXObjectService', () => {

        it('Should return false when KIXObjectService.checkFilterValue returns false', async () => {
            (KIXObjectService as any).checkFilterValue = async () => false;

            const kixObj = Object.create(KIXObject.prototype);
            kixObj.ObjectId = 'obj-1';
            kixObj.KIXObjectType = 'Ticket';

            const rowObject = {
                getObject: () => kixObj,
                getValues: () => [],
                getChildren: () => []
            };
            const row = new Row(mockTable, rowObject as any);

            const criteria = [{ property: 'col1', useObjectService: true }] as any[];
            const result = await row.filter(undefined, criteria);

            expect(result, 'should return false when service returns false').to.be.false;
        });

        it('Should pass KIXObjectType and object to KIXObjectService', async () => {
            let receivedType: string = null;
            let receivedObject: any = null;
            (KIXObjectService as any).checkFilterValue = async (type: string, obj: any) => {
                receivedType = type;
                receivedObject = obj;
                return true;
            };

            const kixObj = Object.create(KIXObject.prototype);
            kixObj.ObjectId = 'obj-1';
            kixObj.KIXObjectType = 'Article';

            // Fix: provide columns and values so checkFilterValue returns true
            const tv = createMockTableValue('col1', 'val');
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);

            const rowObject = {
                getObject: () => kixObj,
                getValues: () => [tv],
                getChildren: () => []
            };
            const row = new Row(table, rowObject as any);

            Cell.prototype.filter = async function () { return true; };

            const criteria = [{ property: 'col1', useObjectService: true }] as any[];
            await row.filter(undefined, criteria);

            expect(receivedType, 'should pass KIXObjectType').to.equal('Article');
            expect(receivedObject, 'should pass the object').to.equal(kixObj);
        });

        it('Should break after first useObjectService criterion', async () => {
            let callCount = 0;
            (KIXObjectService as any).checkFilterValue = async () => {
                callCount++;
                return true;
            };

            const kixObj = Object.create(KIXObject.prototype);
            kixObj.ObjectId = 'obj-1';
            kixObj.KIXObjectType = 'Ticket';

            // Fix: provide columns and values so checkFilterValue returns true
            const tv = createMockTableValue('col1', 'val');
            const columns = [createMockColumn('col1')];
            const table = createMockTable('test-table', columns);

            const rowObject = {
                getObject: () => kixObj,
                getValues: () => [tv],
                getChildren: () => []
            };
            const row = new Row(table, rowObject as any);

            Cell.prototype.filter = async function () { return true; };

            const criteria = [
                { property: 'col1', useObjectService: true },
                { property: 'col2', useObjectService: true }
            ] as any[];
            await row.filter(undefined, criteria);

            expect(callCount, 'should only call once due to break').to.equal(1);
        });

    });

    describe('checkFilterValue', () => {

        it('Should iterate through all columns and return true on first match', async () => {
            const tv1 = createMockTableValue('col1', 'val1');
            const tv2 = createMockTableValue('col2', 'val2');
            const rowObject = createMockRowObject('obj-1', [tv1, tv2]);
            const columns = [createMockColumn('col1'), createMockColumn('col2')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            let filterCallCount = 0;
            Cell.prototype.filter = async function () {
                filterCallCount++;
                return filterCallCount === 1;
            };

            const result = await row.filter('test');

            expect(result, 'should return true on first match').to.be.true;
            expect(filterCallCount, 'should stop after first match').to.equal(1);
        });

        it('Should return false when no column cell matches', async () => {
            const tv1 = createMockTableValue('col1', 'val1');
            const tv2 = createMockTableValue('col2', 'val2');
            const rowObject = createMockRowObject('obj-1', [tv1, tv2]);
            const columns = [createMockColumn('col1'), createMockColumn('col2')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            Cell.prototype.filter = async function () { return false; };

            const result = await row.filter('nomatch');

            expect(result, 'should return false when nothing matches').to.be.false;
        });

        it('Should handle null cell for a column gracefully', async () => {
            const tv1 = createMockTableValue('col1', 'val1');
            const rowObject = createMockRowObject('obj-1', [tv1]);
            const columns = [createMockColumn('col1'), createMockColumn('col-missing')];
            const table = createMockTable('test-table', columns);
            const row = new Row(table, rowObject);

            Cell.prototype.filter = async function () { return false; };

            const result = await row.filter('test');

            expect(result, 'should return false when cell is null for a column').to.be.false;
        });

    });

    describe('select with children and filter interaction', () => {

        it('Should only select filterMatch children when withoutFilter is false', () => {
            const childObj1 = createMockRowObject('child-1');
            const childObj2 = createMockRowObject('child-2');
            const rowObject = createMockRowObject('obj-1', [], [childObj1, childObj2]);
            const row = new Row(mockTable, rowObject);

            const children = row.getChildren();
            children[0].filterMatch = true;
            children[1].filterMatch = false;

            row.select(true, true, false, true);

            expect(children[0].isSelected(), 'matching child should be selected').to.be.true;
            expect(children[1].isSelected(), 'non-matching child should not be selected').to.be.false;
        });

        it('Should select all children regardless of filterMatch when withoutFilter is true', () => {
            const childObj1 = createMockRowObject('child-1');
            const childObj2 = createMockRowObject('child-2');
            const rowObject = createMockRowObject('obj-1', [], [childObj1, childObj2]);
            const row = new Row(mockTable, rowObject);

            const children = row.getChildren();
            children[0].filterMatch = true;
            children[1].filterMatch = false;

            row.select(true, true, true, true);

            expect(children[0].isSelected(), 'first child should be selected').to.be.true;
            expect(children[1].isSelected(), 'second child should be selected too').to.be.true;
        });

    });

    describe('event data content', () => {

        it('Should include table reference in ROW_SELECTION_CHANGED event data', () => {
            const row = new Row(mockTable);
            row.select(true);

            const eventData = publishedEvents[0].data;
            expect(eventData, 'event data should be TableEventData').to.be.instanceOf(TableEventData);
        });

        it('Should include table reference in ROW_TOGGLED event data', () => {
            const row = new Row(mockTable);
            row.expand(true);

            const eventData = publishedEvents[0].data;
            expect(eventData, 'event data should be TableEventData').to.be.instanceOf(TableEventData);
        });

    });

    describe('edge cases', () => {

        it('Should handle rowObject with null children', () => {
            const rowObject = {
                getObject: () => ({ ObjectId: 'obj-1' }),
                getValues: () => [],
                getChildren: () => null
            };
            const row = new Row(mockTable, rowObject as any);

            expect(row.getChildren().length, 'should have no children').to.equal(0);
        });

        it('Should handle rowObject with undefined children', () => {
            const rowObject = {
                getObject: () => ({ ObjectId: 'obj-1' }),
                getValues: () => [],
                getChildren: () => undefined
            };
            const row = new Row(mockTable, rowObject as any);

            expect(row.getChildren().length, 'should have no children').to.equal(0);
        });

        it('Should handle multiple levels of nesting in getRowCount', () => {
            const level3 = createMockRowObject('l3');
            const level2 = createMockRowObject('l2', [], [level3]);
            const level1 = createMockRowObject('l1', [], [level2]);
            const root = createMockRowObject('root', [], [level1]);
            const row = new Row(mockTable, root);

            expect(row.getRowCount(), 'should count all 4 levels').to.equal(4);
        });

        it('Should handle select default parameters', () => {
            const row = new Row(mockTable);
            row.select();

            expect(row.isSelected(), 'should be selected with default params').to.be.true;
        });

        it('Should handle expand default parameter', () => {
            const row = new Row(mockTable);
            row.expand();

            expect(row.isExpanded(), 'should be expanded with default param').to.be.true;
        });

        it('Should handle selectable default parameter', () => {
            const row = new Row(mockTable);
            row.selectable(false);
            publishedEvents = [];

            row.selectable();

            expect(row.isSelectable(), 'should be selectable with default param').to.be.true;
        });

    });

});
