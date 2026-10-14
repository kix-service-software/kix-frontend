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

import { Table } from '../../../../../../frontend-applications/agent-portal/modules/table/model/Table';
import { Row } from '../../../../../../frontend-applications/agent-portal/modules/table/model/Row';
import { TableEvent } from '../../../../../../frontend-applications/agent-portal/modules/table/model/TableEvent';
import { SelectionState } from '../../../../../../frontend-applications/agent-portal/modules/table/model/SelectionState';
import { SortOrder } from '../../../../../../frontend-applications/agent-portal/model/SortOrder';
import { DataType } from '../../../../../../frontend-applications/agent-portal/model/DataType';
import { ContextMode } from '../../../../../../frontend-applications/agent-portal/model/ContextMode';
import { FilterType } from '../../../../../../frontend-applications/agent-portal/model/FilterType';
import { SearchOperator } from '../../../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';
import { SearchProperty } from '../../../../../../frontend-applications/agent-portal/modules/search/model/SearchProperty';
import { TicketProperty } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';
import { UIFilterCriterion } from '../../../../../../frontend-applications/agent-portal/model/UIFilterCriterion';
import { FilterCriteria } from '../../../../../../frontend-applications/agent-portal/model/FilterCriteria';
import { ClientStorageService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ClientStorageService';
import { EventService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { ContextService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { ServiceRegistry } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ServiceRegistry';
import { KIXObjectService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { SearchService } from '../../../../../../frontend-applications/agent-portal/modules/search/webapp/core/SearchService';
import { SearchContext } from '../../../../../../frontend-applications/agent-portal/modules/search/webapp/core/SearchContext';
import { TableSortUtil } from '../../../../../../frontend-applications/agent-portal/modules/table/webapp/core/TableSortUtil';
import { IdService } from '../../../../../../frontend-applications/agent-portal/model/IdService';

chai.use(chaiAsPromised);
const expect = chai.expect;

function createEventMock(): any {
    const mock: any = {
        publishCalls: [] as any[],
        subscribeCalls: [] as any[],
        unsubscribeCalls: [] as any[],
        publish: (eventId: string, data: any): void => {
            mock.publishCalls.push({ eventId, data });
        },
        subscribe: (eventId: string, subscriber: any): void => {
            mock.subscribeCalls.push({ eventId, subscriber });
        },
        unsubscribe: (eventId: string, subscriber: any): void => {
            mock.unsubscribeCalls.push({ eventId, subscriber });
        }
    };
    return mock;
}

function createClientStorageMock(): any {
    const mock: any = {
        store: {} as Record<string, string>,
        setOptionCalls: [] as any[],
        deleteStateCalls: [] as string[],
        getOptionOverride: null as any,
        setOption: (key: string, value: string): void => {
            mock.setOptionCalls.push([key, value]);
            mock.store[key] = value;
        },
        getOption: (key: string): string => {
            if (mock.getOptionOverride) {
                return mock.getOptionOverride(key);
            }
            return mock.store[key];
        },
        deleteState: (key: string): void => {
            mock.deleteStateCalls.push(key);
            delete mock.store[key];
        }
    };
    return mock;
}

function createContentProviderStub(): any {
    const provider: any = {
        objectType: 'ProviderType',
        initialized: false,
        destroyed: false,
        rowObjects: [] as any[],
        sortCalls: [] as any[],
        filterCalls: [] as any[],
        loadMoreCalls: 0,
        backendSortSupported: false,
        backendFilterSupported: false,
        getRowObjectsCalls: [] as any[],
        destroy: (): void => {
            provider.destroyed = true;
        },
        initialize: async (): Promise<void> => {
            provider.initialized = true;
        },
        getObjectType: (): string => provider.objectType,
        loadData: async (): Promise<any[]> => provider.rowObjects,
        getRowObjects: async (objects: any[]): Promise<any[]> => {
            provider.getRowObjectsCalls.push(objects);
            return objects.map((o: any) => ({ getObject: (): any => o }));
        },
        setSort: async (...args: any[]): Promise<void> => {
            provider.sortCalls.push(args);
        },
        setFilter: async (...args: any[]): Promise<void> => {
            provider.filterCalls.push(args);
        },
        isBackendSortSupported: (): boolean => provider.backendSortSupported,
        isBackendFilterSupported: (): boolean => provider.backendFilterSupported,
        isBackendSortSupportedForProperty: async (): Promise<boolean> => true,
        isBackendFilterSupportedForProperty: async (): Promise<boolean> => true,
        loadMore: async (): Promise<void> => {
            provider.loadMoreCalls++;
        }
    };
    return provider;
}

function createRowStub(rowId: string): any {
    const row: any = {
        rowId,
        expanded: false,
        selected: false,
        selectableState: true,
        children: [] as any[],
        cells: {} as Record<string, any>,
        addedCells: [] as any[],
        rowObject: null as any,
        valueState: null as any,
        filterResult: true,
        initializeCalls: 0,
        initializeReject: false,
        updateValuesCalls: 0,
        sortChildrenCalls: [] as any[],
        selectCalls: [] as any[],
        selectableCalls: [] as any[],
        setRowObjectCalls: [] as any[],
        filterCalls: [] as any[],
        rowCount: 1,
        getRowId: (): string => row.rowId,
        isExpanded: (): boolean => row.expanded,
        isSelected: (): boolean => row.selected,
        expand: (v: boolean): void => {
            row.expanded = v;
        },
        select: (...args: any[]): void => {
            row.selectCalls.push(args);
            const requested = args.length ? args[0] : true;
            row.selected = requested === undefined ? true : Boolean(requested);
        },
        selectable: (v: boolean): void => {
            row.selectableCalls.push(v);
            row.selectableState = v;
        },
        isSelectable: (): boolean => row.selectableState,
        getChildren: (): any[] => row.children,
        setRowObject: (o: any): void => {
            row.setRowObjectCalls.push(o);
            row.rowObject = o;
        },
        getRowObject: (): any => row.rowObject,
        initializeDisplayValues: async (): Promise<void> => {
            row.initializeCalls++;
            if (row.initializeReject) {
                throw new Error('row init failed');
            }
        },
        updateValues: (): void => {
            row.updateValuesCalls++;
        },
        addCell: (v: any): void => {
            row.addedCells.push(v);
        },
        getCell: (id: string): any => row.cells[id],
        filter: async (...args: any[]): Promise<boolean> => {
            row.filterCalls.push(args);
            return row.filterResult;
        },
        sortChildren: (...args: any[]): void => {
            row.sortChildrenCalls.push(args);
        },
        getRowCount: (): number => row.rowCount,
        setValueState: (s: any): void => {
            row.valueState = s;
        }
    };
    return row;
}

function createColumnStub(columnId: string): any {
    const column: any = {
        id: columnId,
        property: columnId,
        size: 10,
        sortOrder: null,
        filtered: false,
        filterValue: null,
        filterCriteria: null,
        dataType: null,
        destroyed: false,
        setSortOrderCalls: [] as any[],
        setSizeCalls: [] as any[],
        filterCalls: [] as any[],
        getColumnId: (): string => column.id,
        getColumnConfiguration: (): any => ({
            id: column.id,
            property: column.property,
            size: column.size,
            dataType: column.dataType
        }),
        getSortOrder: (): any => column.sortOrder,
        setSortOrder: (o: any): void => {
            column.setSortOrderCalls.push(o);
            column.sortOrder = o;
        },
        isFiltered: (): boolean => column.filtered,
        getFilter: (): any[] => [column.filterValue, column.filterCriteria],
        setSize: (s: number): void => {
            column.setSizeCalls.push(s);
            column.size = s;
        },
        destroy: (): void => {
            column.destroyed = true;
        },
        filter: (...args: any[]): void => {
            column.filterCalls.push(args);
        }
    };
    return column;
}

describe('frontend-applications / agent-portal / modules / table / model / Table', () => {

    let originals: any = {};
    let eventMock: any;
    let clientStorageMock: any;
    let contextServiceMock: any;
    let searchServiceMock: any;
    let serviceRegistryMock: any;
    let kixObjectServiceMock: any;

    beforeEach(() => {
        originals = {
            clientSetOption: (ClientStorageService as any).setOption,
            clientGetOption: (ClientStorageService as any).getOption,
            clientDeleteState: (ClientStorageService as any).deleteState,
            eventGetInstance: (EventService as any).getInstance,
            contextGetInstance: (ContextService as any).getInstance,
            searchGetInstance: (SearchService as any).getInstance,
            serviceRegistryGetInstance: (ServiceRegistry as any).getServiceInstance,
            serviceRegistryGetHandler: (ServiceRegistry as any).getAdditionalTableObjectsHandler,
            kixGetDynamicFieldName: (KIXObjectService as any).getDynamicFieldName,
            kixLoadObjects: (KIXObjectService as any).loadObjects,
            tableSort: (TableSortUtil as any).sort,
            idGenerate: (IdService as any).generateDateBasedId,
            rowGetRowId: (Row as any).getRowId,
            consoleError: console.error
        };

        clientStorageMock = createClientStorageMock();
        (ClientStorageService as any).setOption = clientStorageMock.setOption;
        (ClientStorageService as any).getOption = clientStorageMock.getOption;
        (ClientStorageService as any).deleteState = clientStorageMock.deleteState;

        eventMock = createEventMock();
        (EventService as any).getInstance = (): any => eventMock;

        contextServiceMock = {
            getContextCalls: [] as string[],
            context: undefined as any,
            getContext: (id: string): any => {
                contextServiceMock.getContextCalls.push(id);
                return contextServiceMock.context;
            }
        };
        (ContextService as any).getInstance = (): any => contextServiceMock;

        searchServiceMock = {
            definition: undefined as any,
            getSearchDefinition: (): any => searchServiceMock.definition
        };
        (SearchService as any).getInstance = (): any => searchServiceMock;

        serviceRegistryMock = {
            serviceInstance: undefined as any,
            handlers: {} as Record<string, any>,
            getServiceInstance: (): any => serviceRegistryMock.serviceInstance,
            getAdditionalTableObjectsHandler: (id: string): any => serviceRegistryMock.handlers[id]
        };
        (ServiceRegistry as any).getServiceInstance = serviceRegistryMock.getServiceInstance;
        (ServiceRegistry as any).getAdditionalTableObjectsHandler = serviceRegistryMock.getAdditionalTableObjectsHandler;

        kixObjectServiceMock = {
            dynamicFieldNames: {} as Record<string, string>,
            dynamicFields: [] as any[],
            loadObjectsError: false
        };
        (KIXObjectService as any).getDynamicFieldName = (property: string): string => {
            return kixObjectServiceMock.dynamicFieldNames[property];
        };
        (KIXObjectService as any).loadObjects = async (): Promise<any[]> => {
            if (kixObjectServiceMock.loadObjectsError) {
                throw new Error('dynamic field loading failed');
            }
            return kixObjectServiceMock.dynamicFields;
        };

        (TableSortUtil as any).sort = (rows: any[]): any[] => rows;
        (IdService as any).generateDateBasedId = (): string => 'generated-id';
        (Row as any).getRowId = (tableId: string, objectId: any): string => `${tableId}_${objectId}`;
        (console as any).error = (): void => undefined;
    });

    afterEach(() => {
        (ClientStorageService as any).setOption = originals.clientSetOption;
        (ClientStorageService as any).getOption = originals.clientGetOption;
        (ClientStorageService as any).deleteState = originals.clientDeleteState;
        (EventService as any).getInstance = originals.eventGetInstance;
        (ContextService as any).getInstance = originals.contextGetInstance;
        (SearchService as any).getInstance = originals.searchGetInstance;
        (ServiceRegistry as any).getServiceInstance = originals.serviceRegistryGetInstance;
        (ServiceRegistry as any).getAdditionalTableObjectsHandler = originals.serviceRegistryGetHandler;
        (KIXObjectService as any).getDynamicFieldName = originals.kixGetDynamicFieldName;
        (KIXObjectService as any).loadObjects = originals.kixLoadObjects;
        (TableSortUtil as any).sort = originals.tableSort;
        (IdService as any).generateDateBasedId = originals.idGenerate;
        (Row as any).getRowId = originals.rowGetRowId;
        (console as any).error = originals.consoleError;
    });

    describe('constructor', () => {

        it('Should set context dependent false without context instance id', () => {
            const table = new Table('t1');

            expect((table as any).contextDependent, 'without context instance id the table must not be context dependent').to.be.false;
            expect((table as any).context, 'without context instance id no context must be loaded').to.be.undefined;
        });

        it('Should load context and mark dependent when context instance id provided', () => {
            contextServiceMock.context = { contextId: 'ctx', getObjectId: (): number => 7 };

            const table = new Table('t2', undefined, 'ctx-instance');

            expect(contextServiceMock.getContextCalls[0], 'the context instance id must be passed to context service').to.equal('ctx-instance');
            expect((table as any).contextDependent, 'a context instance id must make the table context dependent').to.be.true;
            expect((table as any).context, 'the loaded context must be stored on the table').to.equal(contextServiceMock.context);
        });

    });

    describe('destroy', () => {

        it('Should destroy content provider and unsubscribe table events', () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            (table as any).subscriber = { eventSubscriberId: 'sub' };

            table.destroy();

            expect(provider.destroyed, 'the content provider must be destroyed').to.be.true;
            expect(eventMock.unsubscribeCalls.length, 'all table event subscriptions must be removed').to.equal(4);
            expect(eventMock.unsubscribeCalls.map((c: any) => c.eventId), 'the relevant table events must be unsubscribed').to.deep.equal([
                TableEvent.ROW_TOGGLED,
                TableEvent.ROW_SELECTION_CHANGED,
                TableEvent.SORTED,
                TableEvent.COLUMN_RESIZED
            ]);
        });

    });

    describe('basic getters and setters', () => {

        it('Should return the table key as table id', () => {
            const table = new Table('my-table');

            expect(table.getTableId(), 'the table id must be the constructor table key').to.equal('my-table');
        });

        it('Should return the constructor table configuration', () => {
            const config = { some: 'config' } as any;
            const table = new Table('t', config);

            expect(table.getTableConfiguration(), 'the table configuration must be returned unchanged').to.equal(config);
        });

        it('Should prefer configuration object type over content provider', () => {
            const table = new Table('t', { objectType: 'ConfigType' } as any);
            const provider = createContentProviderStub();
            provider.objectType = 'ProviderType';
            table.setContentProvider(provider);

            expect(table.getObjectType(), 'with a table configuration the configured object type must win').to.equal('ConfigType');
        });

        it('Should fall back to content provider object type', () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.objectType = 'ProviderType';
            table.setContentProvider(provider);

            expect(table.getObjectType(), 'without configuration the provider object type must be used').to.equal('ProviderType');
        });

        it('Should store and return the content provider', () => {
            const table = new Table('t');
            const provider = createContentProviderStub();

            table.setContentProvider(provider);

            expect(table.getContentProvider(), 'the previously set content provider must be returned').to.equal(provider);
        });

        it('Should store column configurations', () => {
            const table = new Table('t');
            const configs = [{ property: 'A' }] as any;

            table.setColumnConfiguration(configs);

            expect((table as any).columnConfigurations, 'column configurations must be stored for initialization').to.equal(configs);
        });

    });

    describe('table state', () => {

        it('Should return true and adopt sort from stored state', () => {
            clientStorageMock.getOptionOverride = (): string => JSON.stringify({
                sortColumnId: 'Title',
                sortOrder: SortOrder.UP
            });
            const table = new Table('t');

            const result = table.hasSortByTableState();

            expect(result, 'stored sort column and order must be detected').to.be.true;
            expect((table as any).sortColumnId, 'stored sort column must be adopted').to.equal('Title');
            expect((table as any).sortOrder, 'stored sort order must be adopted').to.equal(SortOrder.UP);
        });

        it('Should return false when stored state lacks sort order', () => {
            clientStorageMock.getOptionOverride = (): string => JSON.stringify({ sortColumnId: 'Title' });
            const table = new Table('t');

            const result = table.hasSortByTableState();

            expect(result, 'missing sort order must not count as sortable state').to.be.false;
        });

        it('Should return false and log error for invalid JSON', () => {
            const errors: any[] = [];
            (console as any).error = (...args: any[]): void => {
                errors.push(args);
            };
            clientStorageMock.getOptionOverride = (): string => '{invalid';
            const table = new Table('t');

            const result = table.hasSortByTableState();

            expect(result, 'invalid stored state must not be usable').to.be.false;
            expect(errors.length, 'invalid stored state must be logged').to.be.greaterThan(0);
        });

        it('Should return false when no stored state exists', () => {
            clientStorageMock.getOptionOverride = (): any => undefined;
            const table = new Table('t');

            const result = table.hasSortByTableState();

            expect(result, 'without stored state no sort state can exist').to.be.false;
        });

        it('Should restore filter sort toggles selection and column sizes', () => {
            const table = new Table('t');
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            const column = createColumnStub('c1');
            (table as any).rows = [row1, row2];
            (table as any).columns = [column];
            clientStorageMock.getOptionOverride = (): string => JSON.stringify({
                filterValue: 'fv',
                filterCriteria: [{ property: 'State' }],
                toggledRows: ['r1'],
                selectedRows: ['r2'],
                columnsizes: [['c1', 55]],
                sortColumnId: 'Title',
                sortOrder: SortOrder.DOWN
            });

            const state = table.loadTableState();

            expect(state, 'a matching stored state must be returned').to.not.be.null;
            expect((table as any).filterValue, 'stored filter value must be restored').to.equal('fv');
            expect((table as any).filterCriteria, 'stored filter criteria must be restored').to.deep.equal([{ property: 'State' }]);
            expect(row1.expanded, 'stored toggled rows must be expanded').to.be.true;
            expect(row2.selected, 'stored selected rows must be selected').to.be.true;
            expect(column.size, 'stored column size must be restored').to.equal(55);
            expect((table as any).sortColumnId, 'stored sort column must be restored').to.equal('Title');
            expect((table as any).sortOrder, 'stored sort order must be restored').to.equal(SortOrder.DOWN);
        });

        it('Should return null when stored context does not match current context', () => {
            const table = new Table('t');
            (table as any).context = { contextId: 'ctx', getObjectId: (): number => 1 };
            clientStorageMock.getOptionOverride = (): string => JSON.stringify({
                contextId: 'other',
                objectId: 1,
                filterValue: 'fv'
            });

            const state = table.loadTableState();

            expect(state, 'state for another context must be rejected').to.be.null;
            expect((table as any).filterValue, 'state for another context must not be applied').to.be.undefined;
        });

        it('Should return undefined and log error for invalid JSON', () => {
            const errors: any[] = [];
            (console as any).error = (...args: any[]): void => {
                errors.push(args);
            };
            clientStorageMock.getOptionOverride = (): string => '{invalid';
            const table = new Table('t');

            const state = table.loadTableState();

            expect(state, 'invalid stored state must not be returned').to.be.undefined;
            expect(errors.length, 'invalid stored state must be logged').to.be.greaterThan(0);
        });

        it('Should not select rows when selected rows are empty', () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            (table as any).rows = [row];
            clientStorageMock.getOptionOverride = (): string => JSON.stringify({ selectedRows: [] });

            const state = table.loadTableState();

            expect(state, 'stored state with empty selection must still be returned').to.not.be.null;
            expect(row.selectCalls.length, 'empty selected rows must not trigger selection').to.equal(0);
        });

        it('Should delete stored state and destroy columns', () => {
            const table = new Table('t');
            const column = createColumnStub('c1');
            (table as any).columns = [column];

            table.deleteTableState();

            expect(clientStorageMock.deleteStateCalls[0], 'the table state must be deleted by table id').to.equal('t');
            expect(column.destroyed, 'columns must be destroyed when table state is deleted').to.be.true;
        });

        it('Should store filter values and save table state', () => {
            const table = new Table('t');
            const criteria = [{ property: 'p' }] as any;

            table.setFilter('val', criteria);

            expect(table.getFilterValue(), 'the filter value must be stored').to.equal('val');
            expect(table.getFilterCriteria(), 'the filter criteria must be stored').to.equal(criteria);
            expect(clientStorageMock.setOptionCalls.length, 'setting a filter must persist table state').to.equal(1);
            expect(clientStorageMock.setOptionCalls[0][0], 'table state must be stored under the table id').to.equal('t');
        });

    });

    describe('initialize', () => {

        it('Should initialize provider columns state and publish lifecycle events', async () => {
            const table = new Table('init1');
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            clientStorageMock.getOptionOverride = (): any => null;

            await table.initialize();

            expect(provider.initialized, 'the content provider must be initialized').to.be.true;
            expect((table as any).initialized, 'the table must be marked initialized').to.be.true;
            const initializedEvent = eventMock.publishCalls.find((c: any) => c.eventId === TableEvent.TABLE_INITIALIZED);
            const readyEvent = eventMock.publishCalls.find((c: any) => c.eventId === TableEvent.TABLE_READY);
            expect(initializedEvent, 'table initialized event must be published').to.not.be.undefined;
            expect(initializedEvent.data.tableId, 'initialized event must carry table id').to.equal('init1');
            expect(readyEvent, 'table ready event must be published').to.not.be.undefined;
            expect(eventMock.subscribeCalls.length, 'table must subscribe to state relevant events').to.equal(4);
        });

        it('Should reload when already initialized and force reload is true', async () => {
            const table = new Table('t');
            (table as any).initialized = true;
            let reloadCalled = false;
            (table as any).reload = async (): Promise<void> => {
                reloadCalled = true;
            };

            await table.initialize(true);

            expect(reloadCalled, 'force reload on initialized table must trigger reload').to.be.true;
        });

        it('Should filter when already initialized force reload false and filter value exists', async () => {
            const table = new Table('t');
            (table as any).initialized = true;
            (table as any).filterValue = 'x';
            let filterCalled = false;
            (table as any).filter = async (): Promise<void> => {
                filterCalled = true;
            };

            await table.initialize(false);

            expect(filterCalled, 'an existing filter must be reapplied when not force reloading').to.be.true;
        });

        it('Should subscribe a subscriber that saves table state for matching table events', async () => {
            const table = new Table('sub');
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            clientStorageMock.getOptionOverride = (): any => null;

            await table.initialize();
            clientStorageMock.setOptionCalls = [];
            const subscriber = eventMock.subscribeCalls.find((c: any) => c.eventId === TableEvent.ROW_TOGGLED)?.subscriber;
            subscriber.eventPublished({ tableId: 'sub' }, TableEvent.ROW_TOGGLED);

            expect(subscriber, 'a subscriber for row toggled events must be registered').to.not.be.undefined;
            expect(clientStorageMock.setOptionCalls.length, 'matching table events must save table state').to.equal(1);
        });

    });

    describe('sort initialization', () => {

        it('Should do nothing when context has no sort order', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            (table as any).context = { getSortOrder: async (): Promise<any> => null };

            await (table as any).setSortByContext();

            expect((table as any).sortColumnId, 'without context sort order no sort column must be set').to.be.undefined;
            expect((table as any).sortOrder, 'without context sort order no sort order must be set').to.be.undefined;
        });

        it('Should set ascending sort for context sort property', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            const column = createColumnStub('Title');
            (table as any).columns = [column];
            (table as any).context = { getSortOrder: async (): Promise<string> => 'Ticket.Title:asc' };

            await (table as any).setSortByContext();

            expect((table as any).sortColumnId, 'the context property must become sort column').to.equal('Title');
            expect((table as any).sortOrder, 'default context sort must be ascending').to.equal(SortOrder.UP);
            expect(column.sortOrder, 'the matching column must be marked sorted').to.equal(SortOrder.UP);
        });

        it('Should set descending sort when context sort property starts with minus', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            const column = createColumnStub('Title');
            (table as any).columns = [column];
            (table as any).context = { getSortOrder: async (): Promise<string> => 'Ticket.-Title:desc' };

            await (table as any).setSortByContext();

            expect((table as any).sortColumnId, 'the cleaned property must become sort column').to.equal('Title');
            expect((table as any).sortOrder, 'a leading minus must force descending sort').to.equal(SortOrder.DOWN);
            expect(column.sortOrder, 'the matching column must be marked descending').to.equal(SortOrder.DOWN);
        });

        it('Should not set sort column when column is missing', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            (table as any).columns = [];
            (table as any).context = { getSortOrder: async (): Promise<string> => 'Ticket.Missing' };

            await (table as any).setSortByContext();

            expect((table as any).sortColumnId, 'without matching column no sort column must be set').to.be.undefined;
            expect((table as any).sortOrder, 'the sort direction is still derived from context syntax').to.equal(SortOrder.UP);
        });

        it('Should prefer stored table state and inform backend provider', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendSortSupported = true;
            table.setContentProvider(provider);
            const column = createColumnStub('Title');
            (table as any).columns = [column];
            clientStorageMock.getOptionOverride = (): string => JSON.stringify({
                sortColumnId: 'Title',
                sortOrder: SortOrder.UP
            });

            await (table as any).initSort();

            expect(column.sortOrder, 'stored sort must be applied to column').to.equal(SortOrder.UP);
            expect(provider.sortCalls.length, 'backend sorting must be configured').to.equal(1);
            expect(provider.sortCalls[0], 'backend sort must use stored column and order').to.deep.equal(['Title', SortOrder.UP, false]);
        });

        it('Should use context sort when no stored state exists', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            const column = createColumnStub('Title');
            (table as any).columns = [column];
            (table as any).contextInstanceId = 'ctx';
            (table as any).context = { getSortOrder: async (): Promise<string> => 'Ticket.Title' };
            clientStorageMock.getOptionOverride = (): any => null;

            await (table as any).initSort();

            expect((table as any).sortColumnId, 'context sort column must be used when no state exists').to.equal('Title');
            expect((table as any).sortOrder, 'context sort order must default to ascending').to.equal(SortOrder.UP);
        });

        it('Should use first sorted column when no state or context exists', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            const column1 = createColumnStub('A');
            const column2 = createColumnStub('B');
            column2.sortOrder = SortOrder.DOWN;
            (table as any).columns = [column1, column2];
            clientStorageMock.getOptionOverride = (): any => null;

            await (table as any).initSort();

            expect((table as any).sortColumnId, 'the first column with sort order must define sort column').to.equal('B');
            expect((table as any).sortOrder, 'the sort order must be taken from that column').to.equal(SortOrder.DOWN);
        });

        it('Should not call backend sort when additional handler exists', async () => {
            const table = new Table('t', { additionalTableObjectsHandler: [{ id: 'h', handlerId: 'x' }] } as any);
            const provider = createContentProviderStub();
            provider.backendSortSupported = true;
            table.setContentProvider(provider);
            (table as any).sortColumnId = 'Title';
            (table as any).sortOrder = SortOrder.UP;
            clientStorageMock.getOptionOverride = (): any => null;

            await (table as any).initSort();

            expect(provider.sortCalls.length, 'additional handlers must prevent initial backend sorting').to.equal(0);
        });

    });

    describe('filter initialization', () => {

        it('Should return false when no filter is defined', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            (table as any).columns = [];

            const result = await (table as any).initFilter();

            expect(result, 'without filter value criteria or column filters no filtering must be reported').to.be.false;
            expect(provider.filterCalls.length, 'without filter no backend filter must be set').to.equal(0);
        });

        it('Should prepare backend filter criteria when backend filtering is supported', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendFilterSupported = true;
            table.setContentProvider(provider);
            (table as any).filterValue = 'x';
            (table as any).prepareBackendFilterCriteria = async (): Promise<any[]> => ['fc'] as any;

            const result = await (table as any).initFilter();

            expect(result, 'a filter value must be reported as filtered').to.be.true;
            expect(provider.filterCalls.length, 'backend filtering must be configured').to.equal(1);
            expect(provider.filterCalls[0][0], 'prepared criteria must be passed to provider').to.deep.equal(['fc']);
            expect(provider.filterCalls[0][1], 'initial filter must be set silently').to.equal(false);
        });

        it('Should return true for column filters without backend support', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendFilterSupported = false;
            table.setContentProvider(provider);
            const column = createColumnStub('c');
            column.filtered = true;
            (table as any).columns = [column];

            const result = await (table as any).initFilter();

            expect(result, 'column filters must count as filtered').to.be.true;
            expect(provider.filterCalls.length, 'without backend support no provider filter must be set').to.equal(0);
        });

    });

    describe('additional search columns', () => {

        it('Should ignore non search contexts', async () => {
            const table = new Table('t');
            (table as any).context = {};
            let called = false;
            searchServiceMock.definition = {
                getTableColumnConfiguration: async (): Promise<any[]> => {
                    called = true;
                    return [];
                }
            };

            await (table as any).prepareAdditionalSearchColumns();

            expect(called, 'non search contexts must not query search definitions').to.be.false;
            expect((table as any).additionalColumnConfigurations.length, 'non search contexts must not add columns').to.equal(0);
        });

        it('Should add search columns for search context criteria', async () => {
            const table = new Table('t');
            const searchContext = Object.create((SearchContext as any).prototype);
            searchContext.descriptor = { contextMode: ContextMode.SEARCH };
            searchContext.getSearchCache = (): any => ({
                objectType: 'Ticket',
                criteria: [{ property: 'CustomField', value: 'v' }]
            });
            (table as any).context = searchContext;
            let capturedParameter: any;
            searchServiceMock.definition = {
                getTableColumnConfiguration: async (parameter: any): Promise<any[]> => {
                    capturedParameter = parameter;
                    return [{ id: 'CustomField', property: 'CustomField' }];
                }
            };

            await (table as any).prepareAdditionalSearchColumns();

            expect(capturedParameter, 'search criteria must be converted to parameter tuples').to.deep.equal([['CustomField', 'v']]);
            expect((table as any).additionalColumnConfigurations.length, 'returned columns must be added').to.equal(1);
        });

        it('Should ignore excluded search properties', async () => {
            const table = new Table('t');
            const searchContext = Object.create((SearchContext as any).prototype);
            searchContext.descriptor = { contextMode: ContextMode.SEARCH };
            searchContext.getSearchCache = (): any => ({
                objectType: 'Ticket',
                criteria: [
                    { property: SearchProperty.FULLTEXT, value: 'full' },
                    { property: SearchProperty.PRIMARY, value: '1' },
                    { property: TicketProperty.CLOSE_TIME, value: 'ct' },
                    { property: TicketProperty.LAST_CHANGE_TIME, value: 'lct' }
                ]
            });
            (table as any).context = searchContext;
            let capturedParameter: any;
            searchServiceMock.definition = {
                getTableColumnConfiguration: async (parameter: any): Promise<any[]> => {
                    capturedParameter = parameter;
                    return [];
                }
            };

            await (table as any).prepareAdditionalSearchColumns();

            expect(capturedParameter, 'excluded search properties must not be used as column parameters').to.deep.equal([]);
        });

        it('Should do nothing when search cache is missing', async () => {
            const table = new Table('t');
            const searchContext = Object.create((SearchContext as any).prototype);
            searchContext.descriptor = { contextMode: ContextMode.SEARCH };
            searchContext.getSearchCache = (): any => null;
            (table as any).context = searchContext;
            let called = false;
            searchServiceMock.definition = {
                getTableColumnConfiguration: async (): Promise<any[]> => {
                    called = true;
                    return [];
                }
            };

            await (table as any).prepareAdditionalSearchColumns();

            expect(called, 'without search cache no search definition must be queried').to.be.false;
        });

    });

    describe('toggle first row', () => {

        it('Should expand first row when configured', () => {
            const table = new Table('t', { toggle: true, toggleOptions: { toggleFirst: true } } as any);
            const row = createRowStub('r1');
            (table as any).rows = [row];

            (table as any).toggleFirstRow();

            expect(row.expanded, 'configured toggle first must expand the first row').to.be.true;
        });

        it('Should not expand first row when configuration is missing', () => {
            const table = new Table('t', {} as any);
            const row = createRowStub('r1');
            (table as any).rows = [row];

            (table as any).toggleFirstRow();

            expect(row.expanded, 'without toggle configuration the first row must remain collapsed').to.be.false;
        });

    });

    describe('row data loading', () => {

        it('Should reuse existing rows for loaded row objects', async () => {
            const table = new Table('load');
            const provider = createContentProviderStub();
            const rowObject = { getObject: (): any => ({ ObjectId: 1 }) };
            provider.rowObjects = [rowObject];
            table.setContentProvider(provider);
            const existing = createRowStub('load_1');
            (table as any).rows = [existing];

            await (table as any).loadRowData();

            expect(table.getRows(true)[0], 'existing row with matching id must be reused').to.equal(existing);
            expect(existing.setRowObjectCalls[0], 'reused row must receive the loaded row object').to.equal(rowObject);
        });

        it('Should clear rows when no content provider exists', async () => {
            const table = new Table('t');
            (table as any).rows = [createRowStub('r')];

            await (table as any).loadRowData();

            expect(table.getRows(true).length, 'without content provider rows must be emptied').to.equal(0);
        });

        it('Should ignore additional handler for empty intersection results', async () => {
            const table = new Table('t', {
                intersection: true,
                additionalTableObjectsHandler: [{ id: 'h', handlerId: 'x' }]
            } as any);
            const provider = createContentProviderStub();
            provider.rowObjects = [];
            table.setContentProvider(provider);
            let considerCalled = false;
            (table as any).considerHandlerData = async (): Promise<any[]> => {
                considerCalled = true;
                return [];
            };

            await (table as any).loadRowData();

            expect(considerCalled, 'empty intersection results must skip additional handlers').to.be.false;
            expect(table.getRows(true).length, 'no rows must be created for empty intersection result').to.equal(0);
        });

        it('Should use handler data when intersection is disabled', async () => {
            const table = new Table('t', {
                intersection: false,
                additionalTableObjectsHandler: [{ id: 'h', handlerId: 'x' }]
            } as any);
            const provider = createContentProviderStub();
            provider.rowObjects = [];
            table.setContentProvider(provider);
            const handlerRowObject = { getObject: (): any => ({ ObjectId: 2 }) };
            (table as any).considerHandlerData = async (): Promise<any[]> => [handlerRowObject];
            (table as any).createRow = (d: any): any => ({ object: d });

            await (table as any).loadRowData();

            expect(table.getRows(true).length, 'handler row objects must be added when intersection is off').to.equal(1);
            expect((table.getRows(true)[0] as any).object, 'the handler row object must be used for row creation').to.equal(handlerRowObject);
        });

        it('Should return true only for non empty handler configuration', () => {
            const noConfig = new Table('t');
            const emptyConfig = new Table('t', { additionalTableObjectsHandler: [] } as any);
            const withConfig = new Table('t', { additionalTableObjectsHandler: [{ id: 'h', handlerId: 'x' }] } as any);

            expect((noConfig as any).hasAdditionalHandler(), 'without configuration no handler must be assumed').to.be.false;
            expect((emptyConfig as any).hasAdditionalHandler(), 'empty handler list must not count as handler').to.be.false;
            expect((withConfig as any).hasAdditionalHandler(), 'non empty handler list must count as handler').to.be.true;
        });

    });

    describe('additional table objects handler', () => {

        it('Should filter row objects in intersection mode', async () => {
            const table = new Table('t', {
                intersection: true,
                additionalTableObjectsHandler: [{ id: 'h1', handlerId: 'x' }]
            } as any);
            const handlerRow = { getObject: (): any => ({ ObjectId: 1 }) };
            (table as any).handlerRowObjects = { h1: [handlerRow] };
            const row1 = { getObject: (): any => ({ ObjectId: 1 }) };
            const row2 = { getObject: (): any => ({ ObjectId: 2 }) };

            const result = await (table as any).considerHandlerData([row1, row2], []);

            expect(result.length, 'intersection must keep only handler matching rows').to.equal(1);
            expect(result[0], 'the matching row must remain').to.equal(row1);
        });

        it('Should add missing handler row objects in union mode', async () => {
            const table = new Table('t', {
                intersection: false,
                additionalTableObjectsHandler: [{ id: 'h1', handlerId: 'x' }]
            } as any);
            const row1 = { getObject: (): any => ({ ObjectId: 1 }) };
            const handlerRow1 = { getObject: (): any => ({ ObjectId: 1 }) };
            const handlerRow3 = { getObject: (): any => ({ ObjectId: 3 }) };
            (table as any).handlerRowObjects = { h1: [handlerRow1, handlerRow3] };

            const result = await (table as any).considerHandlerData([row1], []);

            expect(result.length, 'union must add missing handler rows').to.equal(2);
            expect(result.some((r: any) => r.getObject().ObjectId === 3), 'missing handler object must be appended').to.be.true;
        });

        it('Should prepare handler objects when relevant handler id matches', async () => {
            const table = new Table('t', {
                intersection: false,
                additionalTableObjectsHandler: [{ id: 'h1', handlerId: 'x' }]
            } as any);
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            const handler = {
                determineObjects: async (): Promise<any[]> => [{ ObjectId: 5 }]
            };
            serviceRegistryMock.handlers['x'] = handler;

            const result = await (table as any).considerHandlerData([], ['h1']);

            expect(provider.getRowObjectsCalls.length, 'handler objects must be converted through provider').to.equal(1);
            expect(result.length, 'prepared handler rows must be added').to.equal(1);
            expect(result[0].getObject().ObjectId, 'prepared handler object id must appear in result').to.equal(5);
        });

        it('Should store handler row objects from content provider', async () => {
            const table = new Table('t', {} as any);
            const provider = createContentProviderStub();
            const converted = [{ getObject: (): any => ({ ObjectId: 1 }) }];
            provider.getRowObjects = async (): Promise<any[]> => converted;
            table.setContentProvider(provider);
            const handler = { determineObjects: async (): Promise<any[]> => [{ ObjectId: 1 }] };

            await (table as any).prepareHandlerRowObjects(handler, { id: 'h' });

            expect((table as any).handlerRowObjects['h'], 'prepared handler rows must be cached by handler config id').to.equal(converted);
        });

        it('Should store empty array when handler returns no objects', async () => {
            const table = new Table('t', {} as any);
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            const handler = { determineObjects: async (): Promise<any> => null };

            await (table as any).prepareHandlerRowObjects(handler, { id: 'h' });

            expect((table as any).handlerRowObjects['h'], 'no handler objects must result in empty cache').to.deep.equal([]);
        });

    });

    describe('row and column creation', () => {

        it('Should reuse an existing row and update its row object', () => {
            const table = new Table('cr');
            const existing = createRowStub('cr_1');
            const rowObject = { getObject: (): any => ({ ObjectId: 1 }) };

            const row = table.createRow(rowObject as any, false, [existing]);

            expect(row, 'an existing matching row must be reused').to.equal(existing);
            expect(existing.setRowObjectCalls[0], 'the reused row must get the new row object').to.equal(rowObject);
            expect(table.getRows(true).length, 'with addRow false the table rows must not change').to.equal(0);
        });

        it('Should generate an object id and add row when requested', () => {
            const table = new Table('cr');
            const existing = createRowStub('cr_generated-id');

            const row = table.createRow(undefined, true, [existing]);

            expect(row, 'a generated id must still match an existing row').to.equal(existing);
            expect(table.getRows(true).length, 'addRow true must add the row to the table').to.equal(1);
            expect(existing.setRowObjectCalls.length, 'without table object no row object update must happen').to.equal(0);
        });

        it('Should not create column when dynamic field check fails', async () => {
            const table = new Table('t');
            kixObjectServiceMock.dynamicFieldNames['DynamicField_x'] = 'df';
            kixObjectServiceMock.dynamicFields = [];

            const column = await (table as any).createColumn({ property: 'DynamicField_x' });

            expect(column, 'invalid dynamic fields must prevent column creation').to.be.undefined;
            expect((table as any).columns.length, 'no column must be added for invalid dynamic fields').to.equal(0);
        });

        it('Should allow valid dynamic fields', async () => {
            const table = new Table('t');
            kixObjectServiceMock.dynamicFields = [{ ValidID: 1 }];

            const result = await (table as any).checkDF('df');

            expect(result, 'valid dynamic fields must allow column creation').to.be.true;
        });

        it('Should reject invalid dynamic fields', async () => {
            const table = new Table('t');
            kixObjectServiceMock.dynamicFields = [{ ValidID: 0 }];

            const result = await (table as any).checkDF('df');

            expect(result, 'invalid dynamic fields must be rejected').to.be.false;
        });

        it('Should reject when dynamic field loading fails', async () => {
            const table = new Table('t');
            kixObjectServiceMock.loadObjectsError = true;

            const result = await (table as any).checkDF('df');

            expect(result, 'dynamic field load errors must be treated as invalid').to.be.false;
        });

    });

    describe('row access and mutation', () => {

        it('Should return filtered rows copy when filtered rows exist', () => {
            const table = new Table('t');
            const allRow = createRowStub('all');
            const filteredRow = createRowStub('filtered');
            (table as any).rows = [allRow];
            (table as any).filteredRows = [filteredRow];

            const rows = table.getRows();

            expect(rows, 'visible rows must be the filtered rows').to.deep.equal([filteredRow]);
            expect(rows === (table as any).filteredRows, 'returned rows must be a copy').to.be.false;
        });

        it('Should return all rows when all flag is set', () => {
            const table = new Table('t');
            const allRow = createRowStub('all');
            const filteredRow = createRowStub('filtered');
            (table as any).rows = [allRow];
            (table as any).filteredRows = [filteredRow];

            const rows = table.getRows(true);

            expect(rows, 'all flag must bypass filtering').to.deep.equal([allRow]);
            // SUSPECTED BUG: Table.getRows(true) returns the internal rows array instead of a copy.
            expect(rows === (table as any).rows, 'characterization: current implementation returns the internal rows reference for all flag').to.be.true;
        });

        it('Should include selected child rows', () => {
            const table = new Table('t');
            const parent = createRowStub('p');
            const child = createRowStub('c');
            child.selected = true;
            parent.children = [child];
            (table as any).rows = [parent];

            const selected = table.getSelectedRows();

            expect(selected.length, 'selected child rows must be collected').to.equal(1);
            expect(selected[0], 'the selected child row must be returned').to.equal(child);
        });

        it('Should find rows in nested children', () => {
            const table = new Table('t');
            const parent = createRowStub('p');
            const child = createRowStub('c');
            parent.children = [child];
            (table as any).rows = [parent];

            expect(table.getRow('c'), 'nested rows must be found by id').to.equal(child);
            expect(table.getRow('missing'), 'unknown row ids must return undefined').to.be.undefined;
        });

        it('Should remove matching rows and publish refresh', () => {
            const table = new Table('t');
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            (table as any).rows = [row1, row2];

            const removed = table.removeRows(['r1']);

            expect(removed, 'removed rows must be returned').to.deep.equal([row1]);
            expect(table.getRows(true), 'remaining rows must stay').to.deep.equal([row2]);
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.REFRESH), 'removing rows must refresh the table').to.be.true;
        });

        it('Should insert only unknown rows at given index', () => {
            const table = new Table('t');
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            const row3 = createRowStub('r3');
            (table as any).rows = [row1];

            table.addRows([row1, row2, row2], 1);
            table.addRows([row3], 0);

            expect(table.getRows(true).map((r: any) => r.getRowId()), 'duplicates must be skipped and index must be honored').to.deep.equal(['r3', 'r1', 'r2']);
        });

        it('Should replace rows and remove duplicate new rows', () => {
            const table = new Table('t');
            const rowNew = createRowStub('new');
            const rowOld = createRowStub('old');
            (table as any).rows = [rowNew, rowOld];

            const replaced = table.replaceRows([['old', rowNew]]);

            expect(table.getRows(true).map((r: any) => r.getRowId()), 'replacement must remove old and duplicate new row').to.deep.equal(['new']);
            expect(replaced, 'the replaced row must be returned').to.deep.equal([rowOld]);
        });

        it('Should update all row values', () => {
            const table = new Table('t');
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            (table as any).rows = [row1, row2];

            (table as any).updateRowValues();

            expect(row1.updateValuesCalls, 'every row must update its values').to.equal(1);
            expect(row2.updateValuesCalls, 'every row must update its values').to.equal(1);
        });

        it('Should sum row counts', () => {
            const table = new Table('t');
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            row1.rowCount = 2;
            row2.rowCount = 3;
            (table as any).rows = [row1, row2];

            expect(table.getRowCount(), 'row count must aggregate row contributions').to.equal(5);
        });

        it('Should find row by object id', () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            row.rowObject = { getObject: (): any => ({ ObjectId: 42 }) };
            (table as any).rows = [row];

            expect(table.getRowByObjectId(42), 'row with matching object id must be found').to.equal(row);
            expect(table.getRowByObjectId(7), 'unknown object id must return undefined').to.be.undefined;
        });

    });

    describe('column access and mutation', () => {

        it('Should return columns copy', () => {
            const table = new Table('t');
            const column = createColumnStub('c');
            (table as any).columns = [column];

            const columns = table.getColumns();

            expect(columns, 'columns must be returned').to.deep.equal([column]);
            expect(columns === (table as any).columns, 'returned columns must be a copy').to.be.false;
        });

        it('Should find column by id', () => {
            const table = new Table('t');
            const column = createColumnStub('c');
            (table as any).columns = [column];

            expect(table.getColumn('c'), 'existing column must be found').to.equal(column);
            expect(table.getColumn('x'), 'missing column must return undefined').to.be.undefined;
        });

        it('Should remove configurations before initialization', () => {
            const table = new Table('t');
            (table as any).initialized = false;
            (table as any).columnConfigurations = [{ property: 'A' }, { property: 'B' }];

            const removed = table.removeColumns(['A']);

            expect(removed.length, 'removed configurations must be returned').to.equal(1);
            expect((table as any).columnConfigurations.map((c: any) => c.property), 'remaining configurations must stay').to.deep.equal(['B']);
        });

        it('Should remove columns and reload after initialization', () => {
            const table = new Table('t');
            (table as any).initialized = true;
            const columnA = createColumnStub('A');
            const columnB = createColumnStub('B');
            (table as any).columns = [columnA, columnB];
            let reloadArgs: any[] = [];
            (table as any).reload = async (...args: any[]): Promise<void> => {
                reloadArgs = args;
            };

            const removed = table.removeColumns(['A']);

            expect(removed, 'removed columns must be returned').to.deep.equal([columnA]);
            expect(table.getColumns().map((c: any) => c.getColumnId()), 'remaining columns must stay').to.deep.equal(['B']);
            expect(reloadArgs, 'removing initialized columns must trigger reload').to.deep.equal([true, false]);
        });

        it('Should remove additional column ids', () => {
            const table = new Table('t');
            (table as any).additionalColumnConfigurations = [{ id: 'add1' }, { id: 'add2' }];
            let removedIds: string[] = [];
            table.removeColumns = (ids: string[]): any => {
                removedIds = ids;
                return [];
            };

            table.removeAdditonalColumns();

            expect(removedIds, 'all additional column ids must be removed').to.deep.equal(['add1', 'add2']);
        });

        it('Should store configurations before initialization', async () => {
            const table = new Table('t');

            await table.addAdditionalColumns([{ id: 'back', property: 'back' }] as any);
            await table.addAdditionalColumns([{ id: 'front', property: 'front' }] as any, true);

            expect((table as any).additionalColumnConfigurations.map((c: any) => c.id), 'regular additional columns must be appended').to.deep.equal(['back']);
            expect((table as any).preAdditionalColumnConfigurations.map((c: any) => c.id), 'front additional columns must be stored').to.deep.equal(['front']);
        });

        it('Should create missing columns and reload after initialization', async () => {
            const table = new Table('t');
            (table as any).initialized = true;
            (table as any).columns = [];
            const createCalls: any[] = [];
            let updateCalled = false;
            let reloadArgs: any[] = [];
            (table as any).createColumn = async (config: any, atFront: boolean): Promise<any> => {
                createCalls.push([config.id, atFront]);
                (table as any).columns.push(createColumnStub(config.id));
                return {};
            };
            (table as any).updateRowValues = (): void => {
                updateCalled = true;
            };
            (table as any).reload = async (...args: any[]): Promise<void> => {
                reloadArgs = args;
            };

            await table.addAdditionalColumns([{ id: 'new', property: 'new' }] as any, true);

            expect(createCalls, 'missing columns must be created').to.deep.equal([['new', true]]);
            expect(updateCalled, 'row values must be updated after column creation').to.be.true;
            expect(reloadArgs, 'adding initialized columns must trigger reload').to.deep.equal([true, false]);
        });

        it('Should not create already existing columns', async () => {
            const table = new Table('t');
            (table as any).initialized = true;
            (table as any).columns = [createColumnStub('existing')];
            let createCalls = 0;
            (table as any).createColumn = async (): Promise<any> => {
                createCalls++;
                return {};
            };
            (table as any).reload = async (): Promise<void> => undefined;
            (table as any).updateRowValues = (): void => undefined;

            await table.addAdditionalColumns([{ id: 'existing', property: 'existing' }] as any);

            expect(createCalls, 'existing columns must not be created again').to.equal(0);
        });

        it('Should detect existing columns', () => {
            const table = new Table('t');
            (table as any).columns = [createColumnStub('c1')];

            expect((table as any).hasColumn('c1'), 'existing column id must be detected').to.be.true;
            expect((table as any).hasColumn('c2'), 'missing column id must not be detected').to.be.false;
        });

    });

    describe('filtering', () => {

        it('Should use backend filtering when supported', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendFilterSupported = true;
            table.setContentProvider(provider);
            (table as any).prepareBackendFilterCriteria = async (): Promise<any[]> => ['crit'] as any;

            await table.filter();

            expect(provider.filterCalls.length, 'backend filter must be applied').to.equal(1);
            expect(provider.filterCalls[0][0], 'prepared criteria must be passed to provider').to.deep.equal(['crit']);
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.TABLE_WAITING_START), 'backend filtering must start waiting').to.be.true;
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.TABLE_WAITING_END), 'backend filtering must end waiting').to.be.true;
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.TABLE_FILTERED), 'filtering must publish filtered event').to.be.true;
        });

        it('Should filter rows in frontend when backend filtering is not supported', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendFilterSupported = false;
            table.setContentProvider(provider);
            (table as any).filterValue = 'match';
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            row2.filterResult = false;
            (table as any).rows = [row1, row2];
            (table as any).columns = [createColumnStub('c')];

            await table.filter();

            expect(table.getRows().map((r: any) => r.getRowId()), 'only matching rows must remain visible').to.deep.equal(['r1']);
            expect(row1.filterCalls[0][0], 'rows must receive the filter value').to.equal('match');
        });

        it('Should reset filtered rows when no filter is defined', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendFilterSupported = false;
            table.setContentProvider(provider);
            const row = createRowStub('r1');
            (table as any).rows = [row];
            (table as any).columns = [];

            await table.filter();

            expect((table as any).filteredRows, 'without filter all rows must be visible again').to.be.null;
            expect(row.filterCalls[0], 'rows must be filtered with null values').to.deep.equal([null, null]);
        });

        it('Should apply column value filters to rows', async () => {
            const table = new Table('t');
            const column = createColumnStub('c1');
            column.filterValue = 'abc';
            (table as any).columns = [column];
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            row2.filterResult = false;
            (table as any).rows = [row1, row2];

            await (table as any).filterColumns();

            expect(table.getRows().map((r: any) => r.getRowId()), 'column filter must reduce visible rows').to.deep.equal(['r1']);
            expect(row1.filterCalls[0][1][0], 'column value must be converted to UI filter criterion').to.be.instanceOf(UIFilterCriterion);
        });

        it('Should treat value or criteria as defined', () => {
            const table = new Table('t');

            expect((table as any).isFilterDefined('x', []), 'a non empty value must define a filter').to.be.true;
            expect((table as any).isFilterDefined('', [{ property: 'p' }]), 'criteria must define a filter').to.be.true;
            expect((table as any).isFilterDefined('', []), 'empty value and criteria must not define a filter').to.be.false;
        });

        it('Should combine fulltext criteria column and filter criteria', async () => {
            const table = new Table('t', { objectType: 'Ticket' } as any);
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            const column = createColumnStub('col1');
            column.filterValue = 'colval';
            column.filterCriteria = [{ property: 'Sub', operator: SearchOperator.EQUALS, value: 'sub' }] as any;
            (table as any).columns = [column];
            (table as any).filterValue = 'full';
            (table as any).filterCriteria = [{ property: 'State', operator: SearchOperator.EQUALS, value: 'open' }] as any;
            const fulltextCriteria = new FilterCriteria('Fulltext', SearchOperator.CONTAINS, undefined, FilterType.AND, 'full');
            const filterAttributeCalls: any[] = [];
            serviceRegistryMock.serviceInstance = {
                prepareFullTextFilter: async (): Promise<any[]> => [fulltextCriteria],
                getFilterAttribute: async (property: any): Promise<string> => {
                    filterAttributeCalls.push(property);
                    return `mapped_${property}`;
                }
            };

            const criteria = await (table as any).prepareBackendFilterCriteria();

            expect(criteria.length, 'all filter sources must be combined').to.equal(4);
            expect(criteria[0], 'fulltext filter must be included unchanged').to.equal(fulltextCriteria);
            expect(criteria[1], 'UI filter criteria must be converted to backend criteria').to.be.instanceOf(FilterCriteria);
            expect(filterAttributeCalls, 'column and criteria properties must be mapped').to.deep.equal(['col1', 'Sub']);
        });

        it('Should consider table and column filters', () => {
            const table = new Table('t');
            const column = createColumnStub('c');
            (table as any).columns = [column];

            expect(table.isFiltered(), 'without any filter the table must not be filtered').to.be.false;

            (table as any).filterValue = 'x';
            expect(table.isFiltered(), 'a filter value must mark the table filtered').to.be.true;

            (table as any).filterValue = null;
            column.filtered = true;
            expect(table.isFiltered(), 'a filtered column must mark the table filtered').to.be.true;
        });

        it('Should clear filters and call backend filter reset', () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendFilterSupported = true;
            table.setContentProvider(provider);
            const column = createColumnStub('c');
            (table as any).columns = [column];

            table.resetFilter(true);

            expect(table.getFilterValue(), 'reset must clear filter value').to.be.null;
            expect(column.filterCalls[0], 'columns must be reset without filtering').to.deep.equal([null, null, false]);
            expect(provider.filterCalls.length, 'backend provider must be reset').to.equal(1);
            expect(provider.filterCalls[0], 'backend reset must pass doFilter flag').to.deep.equal([null, true]);
        });

        it('Should trigger frontend filtering when requested', () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendFilterSupported = false;
            table.setContentProvider(provider);
            (table as any).columns = [];
            let filterCalled = false;
            table.filter = async (): Promise<void> => {
                filterCalled = true;
            };

            table.resetFilter(true);

            expect(filterCalled, 'frontend filtering must be triggered when requested').to.be.true;
        });

    });

    describe('sorting', () => {

        it('Should update sort column and save state only on change', async () => {
            const table = new Table('t');
            const column1 = createColumnStub('c1');
            const column2 = createColumnStub('c2');
            (table as any).columns = [column1, column2];

            await table.setSort('c1', SortOrder.UP);

            expect(column1.sortOrder, 'the requested column must be sorted').to.equal(SortOrder.UP);
            expect(column2.sortOrder, 'other columns must be reset').to.be.null;
            expect(clientStorageMock.setOptionCalls.length, 'changing sort must save table state').to.equal(1);

            clientStorageMock.setOptionCalls = [];
            await table.setSort('c1', SortOrder.UP);

            expect(clientStorageMock.setOptionCalls.length, 'unchanged sort must not save state again').to.equal(0);
        });

        it('Should use backend sort when supported', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendSortSupported = true;
            table.setContentProvider(provider);
            (table as any).columns = [createColumnStub('c1')];

            await table.sort('c1', SortOrder.UP);

            expect(provider.sortCalls.length, 'backend sorting must be called').to.equal(1);
            expect(provider.sortCalls[0][0], 'backend sort must use requested column').to.equal('c1');
            expect(provider.sortCalls[0][1], 'backend sort must use requested order').to.equal(SortOrder.UP);
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.SORTED), 'sorting must publish sorted event').to.be.true;
        });

        it('Should use frontend sort when backend sort is not supported', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendSortSupported = false;
            table.setContentProvider(provider);
            (table as any).columns = [createColumnStub('c1')];
            let doSortCalled = false;
            (table as any).doTableSort = async (): Promise<void> => {
                doSortCalled = true;
            };

            await table.sort('c1', SortOrder.UP);

            expect(doSortCalled, 'without backend support frontend sorting must run').to.be.true;
            expect(provider.sortCalls.length, 'backend sort must not be called').to.equal(0);
        });

        it('Should not publish refresh when silent is true', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendSortSupported = false;
            table.setContentProvider(provider);
            (table as any).columns = [createColumnStub('c1')];
            (table as any).doTableSort = async (): Promise<void> => undefined;

            await table.sort('c1', SortOrder.UP, true);

            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.REFRESH), 'silent sorting must not refresh').to.be.false;
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.SORTED), 'silent sorting must not publish sorted').to.be.false;
        });

        it('Should sort filtered rows and their children', async () => {
            const table = new Table('t');
            const column = createColumnStub('c1');
            (table as any).columns = [column];
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            row1.cells['c1'] = { initDisplayValue: async (): Promise<void> => undefined };
            row2.cells['c1'] = { initDisplayValue: async (): Promise<void> => undefined };
            (table as any).filteredRows = [row1, row2];
            (table as any).sortColumnId = 'c1';
            (table as any).sortOrder = SortOrder.UP;
            let sortArgs: any[] = [];
            (TableSortUtil as any).sort = (...args: any[]): any[] => {
                sortArgs = args;
                return [args[0][1], args[0][0]];
            };

            await (table as any).doTableSort();

            expect((table as any).filteredRows.map((r: any) => r.getRowId()), 'filtered rows must be sorted').to.deep.equal(['r2', 'r1']);
            expect(sortArgs[1], 'sort must use current sort column').to.equal('c1');
            expect(sortArgs[3], 'missing data type must default to string').to.equal(DataType.STRING);
            expect(row1.sortChildrenCalls.length, 'sorted rows must sort their children').to.equal(1);
        });

        it('Should sort all rows when no filtered rows exist', async () => {
            const table = new Table('t');
            const column = createColumnStub('c1');
            (table as any).columns = [column];
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            (table as any).rows = [row1, row2];
            (table as any).filteredRows = null;
            (table as any).sortColumnId = 'c1';
            (table as any).sortOrder = SortOrder.DOWN;
            (TableSortUtil as any).sort = (rows: any[]): any[] => [rows[1], rows[0]];

            await (table as any).doTableSort();

            expect((table as any).rows.map((r: any) => r.getRowId()), 'all rows must be sorted when no filter is active').to.deep.equal(['r2', 'r1']);
        });

    });

    describe('display initialization', () => {

        it('Should initialize visible rows and log rejected promises', async () => {
            const errors: any[] = [];
            (console as any).error = (...args: any[]): void => {
                errors.push(args);
            };
            const table = new Table('t');
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            row2.initializeReject = true;
            (table as any).rows = [row1, row2];

            await table.initDisplayRows();

            expect(row1.initializeCalls, 'visible rows must initialize display values').to.equal(1);
            expect(row2.initializeCalls, 'rejected rows must still be attempted').to.equal(1);
            expect(errors.length, 'rejected display initialization must be logged').to.equal(1);
        });

    });

    describe('selection', () => {

        it('Should select requested rows and deselect others', () => {
            const table = new Table('t');
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            row1.selected = true;
            (table as any).rows = [row1, row2];

            table.setRowSelection(['r2']);

            expect(row1.selected, 'rows not in the list must be deselected').to.be.false;
            expect(row2.selected, 'requested rows must be selected').to.be.true;
        });

        it('Should select rows matching objects', () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            const other = createRowStub('r2');
            (table as any).rows = [row, other];
            (table as any).getRowByObject = (o: any): any => o.id === 1 ? row : undefined;

            table.setRowSelectionByObject([{ id: 1 }]);

            expect(row.selected, 'matching rows must be selected').to.be.true;
            expect(other.selected, 'non matching rows must remain deselected').to.be.false;
        });

        it('Should select rows with without filter flag', () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            (table as any).rows = [row];

            table.selectAll(true);

            expect(row.selectCalls[0], 'select all must pass through without filter flag').to.deep.equal([undefined, true, true, false]);
            expect(row.selected, 'select all must select rows').to.be.true;
        });

        it('Should deselect rows with without filter flag', () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            row.selected = true;
            (table as any).rows = [row];

            table.selectNone(true);

            expect(row.selectCalls[0], 'select none must pass through without filter flag').to.deep.equal([false, true, true, false]);
            expect(row.selected, 'select none must deselect rows').to.be.false;
        });

        it('Should select matching row only', () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            (table as any).getRowByObject = (): any => row;

            table.selectRowByObject({}, false);

            expect(row.selectCalls[0][0], 'the requested selection state must be passed').to.equal(false);
            expect(row.selected, 'the row must apply the requested selection').to.be.false;
        });

        it('Should set selectable state for matching rows', () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            (table as any).getRowByObject = (): any => row;

            table.setRowsSelectableByObject([{}], false);

            expect(row.selectableCalls[0], 'selectable state must be passed to row').to.equal(false);
            expect(row.selectableState, 'row must become not selectable').to.be.false;
        });

        it('Should find row by equal object', () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            const object = { id: 1, equals: (o: any): boolean => o.id === 1 };
            row.rowObject = { getObject: (): any => object };
            (table as any).rows = [row];

            const found = (table as any).getRowByObject({ id: 1 });

            expect(found, 'row with equal object must be found').to.equal(row);
            expect((table as any).getRowByObject({ id: 2 }), 'unequal objects must not match').to.be.undefined;
        });

        it('Should report all indeterminate and none states', () => {
            const table = new Table('t');
            const row1 = createRowStub('r1');
            const row2 = createRowStub('r2');
            (table as any).rows = [row1, row2];

            row1.selected = true;
            row2.selected = true;
            expect(table.getRowSelectionState(), 'all selectable selected rows must report ALL').to.equal(SelectionState.ALL);

            row2.selected = false;
            expect(table.getRowSelectionState(), 'partial selection must report INDETERMINATE').to.equal(SelectionState.INDETERMINATE);

            row1.selected = false;
            expect(table.getRowSelectionState(), 'no selection must report NONE').to.equal(SelectionState.NONE);
        });

    });

    describe('reload', () => {

        it('Should return existing reload promise when already reloading', () => {
            const table = new Table('t');
            const existing = Promise.resolve();
            (table as any).reloadPromise = existing;

            expect(table.reload(), 'a running reload must be reused').to.equal(existing);
        });

        it('Should load rows publish events and restore selection when requested', async () => {
            const table = new Table('rel');
            const provider = createContentProviderStub();
            table.setContentProvider(provider);
            const selectedObject = { ObjectId: 9 };
            const selectedRow = createRowStub('selected');
            selectedRow.rowObject = { getObject: (): any => selectedObject };
            const loadedRow = createRowStub('loaded');
            const selectedObjects: any[] = [];
            let sortCalled = false;
            let filterCalled = false;
            (table as any).getSelectedRows = (): any[] => [selectedRow];
            (table as any).prepareAdditionalSearchColumns = async (): Promise<void> => undefined;
            (table as any).loadRowData = async (): Promise<void> => {
                (table as any).rows = [loadedRow];
            };
            (table as any).initDisplayRows = async (): Promise<void> => undefined;
            (table as any).toggleFirstRow = (): void => undefined;
            (table as any).sort = async (): Promise<void> => {
                sortCalled = true;
            };
            (table as any).filter = async (): Promise<void> => {
                filterCalled = true;
            };
            (table as any).selectRowByObject = (o: any): void => {
                selectedObjects.push(o);
            };
            (table as any).columns = [];

            await table.reload(true);

            expect(selectedObjects[0], 'previously selected objects must be reselected').to.equal(selectedObject);
            expect(sortCalled, 'without sort column no sort must be triggered').to.be.false;
            expect(filterCalled, 'without filter no filter must be triggered').to.be.false;
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.RELOAD), 'reload must start with reload event').to.be.true;
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.RELOADED), 'reload must finish with reloaded event').to.be.true;
            expect((table as any).reloadPromise, 'reload promise must be cleared after completion').to.be.null;
        });

        it('Should sort and filter frontend after reload when backend support is missing', async () => {
            const table = new Table('rel');
            const provider = createContentProviderStub();
            provider.backendSortSupported = false;
            provider.backendFilterSupported = false;
            table.setContentProvider(provider);
            (table as any).sortColumnId = 'c1';
            (table as any).sortOrder = SortOrder.UP;
            (table as any).filterValue = 'x';
            let sortArgs: any[] = [];
            let filterCalled = false;
            (table as any).getSelectedRows = (): any[] => [];
            (table as any).prepareAdditionalSearchColumns = async (): Promise<void> => undefined;
            (table as any).loadRowData = async (): Promise<void> => {
                (table as any).rows = [];
            };
            (table as any).initDisplayRows = async (): Promise<void> => undefined;
            (table as any).toggleFirstRow = (): void => undefined;
            (table as any).sort = async (...args: any[]): Promise<void> => {
                sortArgs = args;
            };
            (table as any).filter = async (): Promise<void> => {
                filterCalled = true;
            };
            (table as any).columns = [];

            await table.reload(false, true);

            expect(sortArgs, 'frontend sorting must be triggered after reload').to.deep.equal(['c1', SortOrder.UP]);
            expect(filterCalled, 'frontend filtering must be triggered after reload').to.be.true;
        });

    });

    describe('rendering and object updates', () => {

        it('Should reverse columns and keep first fixed column', () => {
            const table = new Table('t', { fixedFirstColumn: true } as any);
            const column1 = createColumnStub('c1');
            const column2 = createColumnStub('c2');
            const column3 = createColumnStub('c3');
            (table as any).columns = [column1, column2, column3];

            table.switchColumnOrder();

            expect(table.getColumns().map((c: any) => c.getColumnId()), 'fixed first column must remain first after reversal').to.deep.equal(['c1', 'c3', 'c2']);
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.RERENDER_TABLE), 'column order switch must rerender table').to.be.true;
        });

        it('Should update row object and publish row value changed', async () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            const rowObject = { some: 'object' };

            await table.setRowObject(row, rowObject as any);

            expect(row.setRowObjectCalls[0], 'row must receive the new row object').to.equal(rowObject);
            expect(row.initializeCalls, 'display values must be initialized after update').to.equal(1);
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.ROW_VALUE_CHANGED), 'row value change must be published').to.be.true;
        });

        it('Should update existing row object and publish event', () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            const object = { ObjectId: 1 };
            let updated: any;
            row.rowObject = {
                getObject: (): any => object,
                updateObject: (o: any): void => {
                    updated = o;
                }
            };
            (table as any).getRowByObject = (): any => row;

            table.updateRowObject(object as any);

            expect(updated, 'the row object must be updated').to.equal(object);
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.ROW_VALUE_CHANGED), 'row value change must be published').to.be.true;
        });

        it('Should update cells and publish row value changed', async () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            const setValueCalls: any[] = [];
            row.rowObject = { getObject: (): any => ({ id: 1 }), addValue: (): void => undefined };
            row.cells['col1'] = {
                setValue: async (v: any): Promise<void> => {
                    setValueCalls.push(v);
                },
                initDisplayValue: async (): Promise<void> => undefined
            };
            (table as any).getRowByObject = (): any => row;

            await table.setRowObjectValues([[{ id: 1 }, ['col1', 'v1']]] as any);

            expect(setValueCalls.length, 'existing cells must receive the new value').to.equal(1);
            expect(row.addedCells.length, 'existing cells must not be added again').to.equal(0);
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.ROW_VALUE_CHANGED), 'row value change must be published').to.be.true;
        });

        it('Should add missing cells when setting row object values', async () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            row.rowObject = { getObject: (): any => ({ id: 1 }), addValue: (): void => undefined };
            (table as any).getRowByObject = (): any => row;

            await table.setRowObjectValues([[{ id: 1 }, ['missing', 'v']]] as any);

            expect(row.addedCells.length, 'missing cells must be added').to.equal(1);
        });

        it('Should set value state for matching rows', () => {
            const table = new Table('t');
            const row = createRowStub('r1');
            (table as any).getRowByObject = (): any => row;
            const state: any = 'value-state';

            table.setRowObjectValueState([{}], state);

            expect(row.valueState, 'matching rows must receive the value state').to.equal(state);
        });

        it('Should reset frontend filter and load more data', async () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendFilterSupported = false;
            table.setContentProvider(provider);
            let resetCalled = false;
            table.resetFilter = (): void => {
                resetCalled = true;
            };

            await table.loadMore();

            expect(resetCalled, 'frontend filtering must be reset before loading more').to.be.true;
            expect(provider.loadMoreCalls, 'provider load more must be called').to.equal(1);
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.TABLE_WAITING_START), 'load more must start waiting').to.be.true;
            expect(eventMock.publishCalls.some((c: any) => c.eventId === TableEvent.TABLE_WAITING_END), 'load more must end waiting').to.be.true;
        });

        it('Should reflect content provider support', () => {
            const table = new Table('t');
            const provider = createContentProviderStub();
            provider.backendSortSupported = true;
            provider.backendFilterSupported = true;
            table.setContentProvider(provider);

            expect(table.isBackendSortSupported(), 'backend sort support must be derived from provider').to.be.true;
            expect(table.isBackendFilterSupported(), 'backend filter support must be derived from provider').to.be.true;

            const emptyTable = new Table('t2');
            expect(emptyTable.isBackendSortSupported(), 'without provider backend sort support must be undefined').to.be.undefined;
            expect(emptyTable.isBackendFilterSupported(), 'without provider backend filter support must be undefined').to.be.undefined;
        });

        it('Should update context dependency', () => {
            const table = new Table('t');

            table.setContextDependent(true);
            expect(table.isContextDependent(), 'context dependency must be settable').to.be.true;

            table.setContextDependent(false);
            expect(table.isContextDependent(), 'context dependency must be clearable').to.be.false;
        });

        it('Should detect table differences', () => {
            const table1 = new Table('t1');
            const table2 = new Table('t1');
            const table3 = new Table('t3');
            (table1 as any).columns = [createColumnStub('A')];
            (table2 as any).columns = [createColumnStub('A')];
            (table3 as any).columns = [createColumnStub('B')];

            expect(table1.isDifferent(table2), 'same id and columns must not be different').to.be.false;
            expect(table1.isDifferent(table3), 'different column ids must be different').to.be.true;
            expect(table3.isDifferent(table1), 'comparison must detect column mismatch in both directions').to.be.true;

            const table4 = new Table('other');
            (table4 as any).columns = [createColumnStub('A')];
            expect(table1.isDifferent(table4), 'different table ids must be different').to.be.true;
            expect(table1.isDifferent(null as any), 'without comparison table no difference must be reported').to.be.false;
        });

    });

});
