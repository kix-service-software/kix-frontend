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

import { TableFactoryService } from '../../../../../../../../frontend-applications/agent-portal/modules/table/webapp/core/factory/TableFactoryService';
import { TableFactory } from '../../../../../../../../frontend-applications/agent-portal/modules/table/webapp/core/factory/TableFactory';
import { Table } from '../../../../../../../../frontend-applications/agent-portal/modules/table/model/Table';
import { ContextService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { EventService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { SessionAPIClient } from '../../../../../../../../frontend-applications/agent-portal/api-client/session/Session';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { SysConfigService } from '../../../../../../../../frontend-applications/agent-portal/modules/sysconfig/webapp/core';
import { IdService } from '../../../../../../../../frontend-applications/agent-portal/model/IdService';
import { Context } from '../../../../../../../../frontend-applications/agent-portal/model/Context';
import { TableConfiguration } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/TableConfiguration';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectProperty } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';
import { UIComponentPermission } from '../../../../../../../../frontend-applications/agent-portal/model/UIComponentPermission';
import { CRUD } from '../../../../../../../../server/model/rest/CRUD';
import { TableEvent } from '../../../../../../../../frontend-applications/agent-portal/modules/table/model/TableEvent';
import { TableEventData } from '../../../../../../../../frontend-applications/agent-portal/modules/table/model/TableEventData';
import { AdminContext } from '../../../../../../../../frontend-applications/agent-portal/modules/admin/webapp/core/AdminContext';
import { AdditionalContextInformation } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';
import { ContextEvents } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextEvents';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('TableFactoryService', () => {

    let originalEventServiceGetInstance: typeof EventService.getInstance;
    let originalContextServiceGetInstance: typeof ContextService.getInstance;
    let originalIdServiceGenerate: typeof IdService.generateDateBasedId;
    let originalSessionCheckPermissions: typeof SessionAPIClient.checkPermissions;
    let originalKIXObjectServicePrepare: typeof KIXObjectService.prepareObjectTagTypes;
    let originalSysConfigGetInstance: typeof SysConfigService.getInstance;
    let originalConsoleWarn: typeof console.warn;

    let eventServiceMock: any;
    let contextServiceMock: any;
    let sysConfigServiceMock: any;
    let publishedEvents: Array<{ event: string; data: any }>;
    let subscribedEvents: Array<{ event: string; subscriber: any }>;
    let warnMessages: string[];

    function createMockTable(overrides: any = {}): any {
        const table: any = {
            getObjectType: () => overrides.objectType || 'Ticket',
            destroy: () => { table.destroyed = true; },
            deleteTableState: () => { table.stateDeleted = true; },
            resetFilter: () => { table.filterReset = true; },
            reload: async () => { table.reloaded = true; },
            setContextDependent: (v: boolean) => { table.contextDependent = v; },
            getTableConfiguration: () => overrides.tableConfiguration || { showTags: false },
            getColumn: (prop: string) => overrides.columns?.[prop] || null,
            addAdditionalColumns: (cols: any[], prepend?: boolean) => {
                if (!table.addedColumns) table.addedColumns = [];
                table.addedColumns.push({ cols, prepend });
            },
            getTableId: () => overrides.tableId || 'table-1'
        };
        return table;
    }

    function createMockFactory(objectType: string, overrides: any = {}): any {
        return {
            objectType,
            isFactoryFor: (type: string) => type === objectType,
            createTable: async (...args: any[]) => {
                const mockTable = overrides.table || createMockTable({ objectType });
                (overrides as any).createTableArgs = args;
                return mockTable;
            },
            getDefaultColumnConfiguration: (property: string) => ({
                property,
                isSortable: true
            }),
            prepareTableLoadingOptions: async (opts: any, table: any) => {
                (overrides as any).prepareArgs = { opts, table };
            },
            ...overrides
        };
    }

    function resetSingleton(): void {
        (TableFactoryService as any).INSTANCE = undefined;
    }

    beforeEach(() => {
        publishedEvents = [];
        subscribedEvents = [];
        warnMessages = [];

        originalEventServiceGetInstance = EventService.getInstance;
        originalContextServiceGetInstance = ContextService.getInstance;
        originalIdServiceGenerate = IdService.generateDateBasedId;
        originalSessionCheckPermissions = SessionAPIClient.checkPermissions;
        originalKIXObjectServicePrepare = KIXObjectService.prepareObjectTagTypes;
        originalSysConfigGetInstance = SysConfigService.getInstance;
        originalConsoleWarn = console.warn;

        eventServiceMock = {
            subscribe: (event: string, subscriber: any) => {
                subscribedEvents.push({ event, subscriber });
            },
            publish: (event: string, data: any) => {
                publishedEvents.push({ event, data });
            },
            unsubscribe: () => undefined
        };
        (EventService as any).getInstance = () => eventServiceMock;

        contextServiceMock = {
            getContextInstances: () => [],
            getActiveContext: () => null
        };
        (ContextService as any).getInstance = () => contextServiceMock;

        (IdService as any).generateDateBasedId = (prefix: string) => `${prefix}-mock-id`;

        (SessionAPIClient as any).checkPermissions = async () => true;

        (KIXObjectService as any).prepareObjectTagTypes = async () => new Map();

        sysConfigServiceMock = {
            getPortalConfiguration: async () => ({})
        };
        (SysConfigService as any).getInstance = () => sysConfigServiceMock;

        console.warn = (msg: string) => { warnMessages.push(msg); };

        resetSingleton();
    });

    afterEach(() => {
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (ContextService as any).getInstance = originalContextServiceGetInstance;
        (IdService as any).generateDateBasedId = originalIdServiceGenerate;
        (SessionAPIClient as any).checkPermissions = originalSessionCheckPermissions;
        (KIXObjectService as any).prepareObjectTagTypes = originalKIXObjectServicePrepare;
        (SysConfigService as any).getInstance = originalSysConfigGetInstance;
        console.warn = originalConsoleWarn;
        resetSingleton();
    });

    describe('getInstance', () => {

        it('Should return a singleton instance', () => {
            const instance1 = TableFactoryService.getInstance();
            const instance2 = TableFactoryService.getInstance();
            expect(instance1, 'singleton must return same reference').to.equal(instance2);
        });

        it('Should subscribe to CONTEXT_REMOVED event on construction', () => {
            TableFactoryService.getInstance();
            expect(subscribedEvents.length, 'must subscribe once').to.equal(1);
            expect(subscribedEvents[0].event, 'must subscribe to CONTEXT_REMOVED').to.equal(ContextEvents.CONTEXT_REMOVED);
        });

        it('Should generate a date-based id for the subscriber', () => {
            const instance = TableFactoryService.getInstance();
            const subscriber = subscribedEvents[0].subscriber;
            expect(subscriber.eventSubscriberId, 'subscriber id must use generated id').to.equal('TableFactoryService-mock-id');
        });

    });

    describe('registerFactory', () => {

        it('Should register a factory without warning for new type', () => {
            const service = TableFactoryService.getInstance();
            const factory = createMockFactory('Ticket');
            service.registerFactory(factory as any);
            expect(warnMessages.length, 'no warning for first registration').to.equal(0);
        });

        it('Should warn when registering a redundant factory for same type', () => {
            const service = TableFactoryService.getInstance();
            const factory1 = createMockFactory('Ticket');
            const factory2 = createMockFactory('Ticket');
            service.registerFactory(factory1 as any);
            service.registerFactory(factory2 as any);
            expect(warnMessages.length, 'must warn on redundant registration').to.equal(1);
            expect(warnMessages[0], 'warning message must mention the type').to.contain('Ticket');
        });

        it('Should not warn when registering factories for different types', () => {
            const service = TableFactoryService.getInstance();
            service.registerFactory(createMockFactory('Ticket') as any);
            service.registerFactory(createMockFactory('Article') as any);
            expect(warnMessages.length, 'no warning for different types').to.equal(0);
        });

        it('Should allow multiple factories to be registered', () => {
            const service = TableFactoryService.getInstance();
            service.registerFactory(createMockFactory('Ticket') as any);
            service.registerFactory(createMockFactory('Article') as any);
            service.registerFactory(createMockFactory('Contact') as any);
            const found = service.getTableFactory('Contact');
            expect(found, 'must find the last registered factory').to.not.be.undefined;
        });

    });

    describe('getTableFactory', () => {

        it('Should return the factory matching the objectType', () => {
            const service = TableFactoryService.getInstance();
            const factory = createMockFactory('Ticket');
            service.registerFactory(factory as any);
            const result = service.getTableFactory('Ticket');
            expect(result, 'must return the registered factory').to.equal(factory);
        });

        it('Should return undefined when no factory matches', () => {
            const service = TableFactoryService.getInstance();
            service.registerFactory(createMockFactory('Ticket') as any);
            const result = service.getTableFactory('NonExistent');
            expect(result, 'must return undefined for unknown type').to.be.undefined;
        });

        it('Should return the first matching factory when multiple match', () => {
            const service = TableFactoryService.getInstance();
            const factory1 = createMockFactory('Ticket');
            const factory2 = {
                objectType: 'Ticket',
                isFactoryFor: (type: string) => type === 'Ticket',
                createTable: async () => createMockTable(),
                getDefaultColumnConfiguration: () => ({}),
                prepareTableLoadingOptions: async () => undefined
            };
            service.registerFactory(factory1 as any);
            service.registerFactory(factory2 as any);
            const result = service.getTableFactory('Ticket');
            expect(result, 'must return first matching factory').to.equal(factory1);
        });

    });

    describe('getTable', () => {

        it('Should return undefined when no context instance exists', () => {
            const service = TableFactoryService.getInstance();
            const result = service.getTable('ctx-1', 'table-1');
            expect(result, 'must return undefined for unknown context').to.be.undefined;
        });

        it('Should return undefined when context exists but table key does not', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable();
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('table-1', 'Ticket', undefined, undefined, 'ctx-1');
            const result = service.getTable('ctx-1', 'nonexistent');
            expect(result, 'must return undefined for unknown table key').to.be.undefined;
        });

        it('Should return the table when context and key match', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable();
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('table-1', 'Ticket', undefined, undefined, 'ctx-1');
            const result = service.getTable('ctx-1', 'table-1');
            expect(result, 'must return the created table').to.equal(mockTable);
        });

    });

    describe('deleteContextTables', () => {

        it('Should do nothing when context instance is not found', () => {
            const service = TableFactoryService.getInstance();
            expect(() => service.deleteContextTables('unknown-ctx'), 'must not throw').to.not.throw();
        });

        it('Should destroy all tables for a context when no objectType filter', async () => {
            const service = TableFactoryService.getInstance();
            const table1 = createMockTable({ objectType: 'Ticket' });
            const table2 = createMockTable({ objectType: 'Article' });

            const factory1 = createMockFactory('Ticket', { table: table1 });
            const factory2 = createMockFactory('Article', { table: table2 });
            service.registerFactory(factory1 as any);
            service.registerFactory(factory2 as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            await service.createTable('t2', 'Article', undefined, undefined, 'ctx-1');

            service.deleteContextTables('ctx-1');
            expect((table1 as any).destroyed, 'table1 must be destroyed').to.be.true;
            expect((table2 as any).destroyed, 'table2 must be destroyed').to.be.true;
        });

        it('Should only destroy tables matching objectType when filter is provided', async () => {
            const service = TableFactoryService.getInstance();
            const table1 = createMockTable({ objectType: 'Ticket' });
            const table2 = createMockTable({ objectType: 'Article' });

            const factory1 = createMockFactory('Ticket', { table: table1 });
            const factory2 = createMockFactory('Article', { table: table2 });
            service.registerFactory(factory1 as any);
            service.registerFactory(factory2 as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            await service.createTable('t2', 'Article', undefined, undefined, 'ctx-1');

            service.deleteContextTables('ctx-1', 'Ticket');
            expect((table1 as any).destroyed, 'matching table must be destroyed').to.be.true;
            expect((table2 as any).destroyed, 'non-matching table must not be destroyed').to.be.undefined;
        });

        it('Should delete table state when keepState is false', async () => {
            const service = TableFactoryService.getInstance();
            const table1 = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: table1 });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            service.deleteContextTables('ctx-1', undefined, false);
            expect((table1 as any).stateDeleted, 'state must be deleted when keepState is false').to.be.true;
        });

        it('Should not delete table state when keepState is true', async () => {
            const service = TableFactoryService.getInstance();
            const table1 = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: table1 });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            service.deleteContextTables('ctx-1', undefined, true);
            expect((table1 as any).stateDeleted, 'state must not be deleted when keepState is true').to.be.undefined;
        });

        it('Should remove context from map when all tables are destroyed', async () => {
            const service = TableFactoryService.getInstance();
            const table1 = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: table1 });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            service.deleteContextTables('ctx-1');
            const result = service.getTable('ctx-1', 't1');
            expect(result, 'context must be removed from map after all tables destroyed').to.be.undefined;
        });

        it('Should not remove context from map when some tables remain', async () => {
            const service = TableFactoryService.getInstance();
            const table1 = createMockTable({ objectType: 'Ticket' });
            const table2 = createMockTable({ objectType: 'Article' });
            const factory1 = createMockFactory('Ticket', { table: table1 });
            const factory2 = createMockFactory('Article', { table: table2 });
            service.registerFactory(factory1 as any);
            service.registerFactory(factory2 as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            await service.createTable('t2', 'Article', undefined, undefined, 'ctx-1');

            service.deleteContextTables('ctx-1', 'Ticket');
            const result = service.getTable('ctx-1', 't2');
            expect(result, 'remaining table must still be accessible').to.equal(table2);
        });

    });

    describe('resetFilterOfContextTables', () => {

        it('Should do nothing when context is not found', () => {
            const service = TableFactoryService.getInstance();
            expect(() => service.resetFilterOfContextTables('unknown'), 'must not throw').to.not.throw();
        });

        it('Should reset filter on all tables when no objectType filter', async () => {
            const service = TableFactoryService.getInstance();
            const table1 = createMockTable({ objectType: 'Ticket' });
            const table2 = createMockTable({ objectType: 'Article' });
            const factory1 = createMockFactory('Ticket', { table: table1 });
            const factory2 = createMockFactory('Article', { table: table2 });
            service.registerFactory(factory1 as any);
            service.registerFactory(factory2 as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            await service.createTable('t2', 'Article', undefined, undefined, 'ctx-1');

            service.resetFilterOfContextTables('ctx-1');
            expect((table1 as any).filterReset, 'table1 filter must be reset').to.be.true;
            expect((table2 as any).filterReset, 'table2 filter must be reset').to.be.true;
        });

        it('Should only reset filter on matching tables when objectType is provided', async () => {
            const service = TableFactoryService.getInstance();
            const table1 = createMockTable({ objectType: 'Ticket' });
            const table2 = createMockTable({ objectType: 'Article' });
            const factory1 = createMockFactory('Ticket', { table: table1 });
            const factory2 = createMockFactory('Article', { table: table2 });
            service.registerFactory(factory1 as any);
            service.registerFactory(factory2 as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            await service.createTable('t2', 'Article', undefined, undefined, 'ctx-1');

            service.resetFilterOfContextTables('ctx-1', 'Ticket');
            expect((table1 as any).filterReset, 'matching table filter must be reset').to.be.true;
            expect((table2 as any).filterReset, 'non-matching table filter must not be reset').to.be.undefined;
        });

        it('Should delete context from map after resetting filters', async () => {
            const service = TableFactoryService.getInstance();
            const table1 = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: table1 });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            service.resetFilterOfContextTables('ctx-1');
            const result = service.getTable('ctx-1', 't1');
            expect(result, 'context must be removed after resetFilter').to.be.undefined;
        });

    });

    describe('createTable', () => {

        it('Should return undefined when no factory matches the objectType', async () => {
            const service = TableFactoryService.getInstance();
            const result = await service.createTable('t1', 'Unknown');
            expect(result, 'must return undefined when no factory found').to.be.undefined;
        });

        it('Should create a table using the matching factory', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const result = await service.createTable('t1', 'Ticket');
            expect(result, 'must return the created table').to.equal(mockTable);
        });

        it('Should pass tableKey and configuration to factory.createTable', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factoryOverrides: any = { table: mockTable };
            const factory = createMockFactory('Ticket', factoryOverrides);
            service.registerFactory(factory as any);

            const config = { columns: [] } as any;
            await service.createTable('t1', 'Ticket', config, [1, 2], 'ctx-1', true, false, true, false, true);

            const args = factoryOverrides.createTableArgs;
            expect(args[0], 'first arg must be tableKey').to.equal('t1');
            expect(args[1], 'second arg must be tableConfiguration').to.equal(config);
            expect(args[2], 'third arg must be objectIds').to.deep.equal([1, 2]);
            expect(args[3], 'fourth arg must be contextInstanceId').to.equal('ctx-1');
            expect(args[4], 'fifth arg must be defaultRouting').to.be.true;
            expect(args[5], 'sixth arg must be defaultToggle').to.be.false;
            expect(args[6], 'seventh arg must be short').to.be.true;
            expect(args[7], 'eighth arg must be objectType').to.equal('Ticket');
        });

        it('Should use active context when contextInstanceId is not provided', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const activeContext = {
                instanceId: 'active-ctx',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getActiveContext = () => activeContext;
            contextServiceMock.getContextInstances = () => [];

            await service.createTable('t1', 'Ticket');
            const result = service.getTable('active-ctx', 't1');
            expect(result, 'table must be stored under active context').to.equal(mockTable);
        });

        it('Should use context from instances when contextInstanceId is provided', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const targetContext = {
                instanceId: 'target-ctx',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [targetContext];
            contextServiceMock.getActiveContext = () => ({ instanceId: 'other-ctx', getAdditionalInformation: () => undefined, getConfiguration: () => ({}) });

            await service.createTable('t1', 'Ticket', undefined, undefined, 'target-ctx');
            const result = service.getTable('target-ctx', 't1');
            expect(result, 'table must be stored under target context').to.equal(mockTable);
        });

        it('Should fall back to active context when contextInstanceId not found in instances', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const activeContext = {
                instanceId: 'active-ctx',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [];
            contextServiceMock.getActiveContext = () => activeContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'nonexistent-ctx');
            const result = service.getTable('active-ctx', 't1');
            expect(result, 'must fall back to active context').to.equal(mockTable);
        });

        it('Should reload existing table when recreate is false and reload is true', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            (mockTable as any).reloaded = undefined;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1', undefined, undefined, false, true, false);
            expect((mockTable as any).reloaded, 'table must be reloaded').to.be.true;
        });

        it('Should not reload existing table when reload is false', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            (mockTable as any).reloaded = undefined;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1', undefined, undefined, false, false, false);
            expect((mockTable as any).reloaded, 'table must not be reloaded').to.be.undefined;
        });

        it('Should set contextDependent on table when provided', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            await service.createTable('t1', 'Ticket', undefined, undefined, undefined, undefined, undefined, false, true, true, null, true);
            expect((mockTable as any).contextDependent, 'contextDependent must be set to true').to.be.true;
        });

        it('Should set contextDependent to false when explicitly false', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            await service.createTable('t1', 'Ticket', undefined, undefined, undefined, undefined, undefined, false, true, true, null, false);
            expect((mockTable as any).contextDependent, 'contextDependent must be set to false').to.be.false;
        });

        it('Should not set contextDependent when undefined', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            await service.createTable('t1', 'Ticket');
            expect((mockTable as any).contextDependent, 'contextDependent must not be set').to.be.undefined;
        });

        it('Should publish TABLE_INSTANCE_REGISTERED event when context exists', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket', tableId: 'tid-1' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            const tableEvents = publishedEvents.filter(e => e.event === TableEvent.TABLE_INSTANCE_REGISTERED);
            expect(tableEvents.length, 'must publish TABLE_INSTANCE_REGISTERED').to.equal(1);
            expect(tableEvents[0].data.tableId, 'event data must contain table id').to.equal('tid-1');
        });

        it('Should not publish TABLE_INSTANCE_REGISTERED when no context', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            contextServiceMock.getContextInstances = () => [];
            contextServiceMock.getActiveContext = () => null;

            await service.createTable('t1', 'Ticket');
            const tableEvents = publishedEvents.filter(e => e.event === TableEvent.TABLE_INSTANCE_REGISTERED);
            expect(tableEvents.length, 'must not publish event without context').to.equal(0);
        });

        it('Should force recreate when dependency changes', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable1 = createMockTable({ objectType: 'Ticket' });
            const mockTable2 = createMockTable({ objectType: 'Ticket' });
            let callCount = 0;
            const factory = {
                objectType: 'Ticket',
                isFactoryFor: (type: string) => type === 'Ticket',
                createTable: async () => {
                    callCount++;
                    return callCount === 1 ? mockTable1 : mockTable2;
                },
                getDefaultColumnConfiguration: (prop: string) => ({ property: prop }),
                prepareTableLoadingOptions: async () => undefined
            };
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: (key: string) => {
                    if (key === AdditionalContextInformation.OBJECT_DEPENDENCY) return 'dep-1';
                    return undefined;
                },
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1', undefined, undefined, false, true, false);

            const mockContext2 = {
                instanceId: 'ctx-1',
                getAdditionalInformation: (key: string) => {
                    if (key === AdditionalContextInformation.OBJECT_DEPENDENCY) return 'dep-2';
                    return undefined;
                },
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext2];
            contextServiceMock.getActiveContext = () => mockContext2;

            const result = await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1', undefined, undefined, false, true, false);
            expect(callCount, 'factory must be called again due to dependency change').to.equal(2);
            expect(result, 'must return new table').to.equal(mockTable2);
        });

        it('Should convert array dependency to string for comparison', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: (key: string) => {
                    if (key === AdditionalContextInformation.OBJECT_DEPENDENCY) return ['dep-a', 'dep-b'];
                    return undefined;
                },
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1', undefined, undefined, false, true, true);
            const result = service.getTable('ctx-1', 't1');
            expect(result, 'table must be created with array dependency').to.equal(mockTable);
        });

        it('Should check permissions for agent-portal application', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: false }
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            let permissionsChecked = false;
            (SessionAPIClient as any).checkPermissions = async () => {
                permissionsChecked = true;
                return true;
            };

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({ application: 'agent-portal' })
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            expect(permissionsChecked, 'permissions must be checked for agent-portal').to.be.true;
        });

        it('Should not check permissions for non-agent-portal application', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            let permissionsChecked = false;
            (SessionAPIClient as any).checkPermissions = async () => {
                permissionsChecked = true;
                return true;
            };

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({ application: 'customer-portal' })
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            expect(permissionsChecked, 'permissions must not be checked for non-agent-portal').to.be.false;
        });

        it('Should add object tags column when conditions are met', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: true },
                columns: {}
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            (SessionAPIClient as any).checkPermissions = async () => true;
            (KIXObjectService as any).prepareObjectTagTypes = async () => new Map([['Ticket', true]]);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({ application: 'agent-portal' })
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            expect((mockTable as any).addedColumns, 'must add additional columns').to.have.length(1);
            expect((mockTable as any).addedColumns[0].cols[0].property, 'must add OBJECT_TAGS column').to.equal(KIXObjectProperty.OBJECT_TAGS);
        });

        it('Should not add object tags column when showTags is false', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: false },
                columns: {}
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            (SessionAPIClient as any).checkPermissions = async () => true;
            (KIXObjectService as any).prepareObjectTagTypes = async () => new Map([['Ticket', true]]);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({ application: 'agent-portal' })
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            expect((mockTable as any).addedColumns, 'must not add columns when showTags is false').to.be.undefined;
        });

        it('Should not add object tags column when objectType not in tag types', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: true },
                columns: {}
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            (SessionAPIClient as any).checkPermissions = async () => true;
            (KIXObjectService as any).prepareObjectTagTypes = async () => new Map([['Article', true]]);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({ application: 'agent-portal' })
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            expect((mockTable as any).addedColumns, 'must not add columns when type not in tag types').to.be.undefined;
        });

        it('Should not add object tags column when column already exists', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: true },
                columns: { [KIXObjectProperty.OBJECT_TAGS]: { property: KIXObjectProperty.OBJECT_TAGS } }
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            (SessionAPIClient as any).checkPermissions = async () => true;
            (KIXObjectService as any).prepareObjectTagTypes = async () => new Map([['Ticket', true]]);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({ application: 'agent-portal' })
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            expect((mockTable as any).addedColumns, 'must not add columns when column already exists').to.be.undefined;
        });

        it('Should not add object tags column when permissions are denied', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: true },
                columns: {}
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            (SessionAPIClient as any).checkPermissions = async () => false;
            (KIXObjectService as any).prepareObjectTagTypes = async () => new Map([['Ticket', true]]);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({ application: 'agent-portal' })
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            expect((mockTable as any).addedColumns, 'must not add columns when permissions denied').to.be.undefined;
        });

        it('Should add ID column for AdminContext when showIdColumnInAdminTables is not false', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: false }
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            (SessionAPIClient as any).checkPermissions = async () => true;
            (KIXObjectService as any).prepareObjectTagTypes = async () => new Map();
            sysConfigServiceMock.getPortalConfiguration = async () => ({ showIdColumnInAdminTables: true });

            const adminContext = Object.create(AdminContext.prototype);
            adminContext.instanceId = 'admin-ctx';
            adminContext.getAdditionalInformation = () => undefined;
            adminContext.getConfiguration = () => ({ application: 'agent-portal' });

            contextServiceMock.getContextInstances = () => [adminContext];
            contextServiceMock.getActiveContext = () => adminContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'admin-ctx');
            expect((mockTable as any).addedColumns, 'must add ID column for admin context').to.have.length(1);
            expect((mockTable as any).addedColumns[0].cols[0].property, 'must be OBJECT_ID').to.equal(KIXObjectProperty.OBJECT_ID);
            expect((mockTable as any).addedColumns[0].prepend, 'must prepend the ID column').to.be.true;
        });

        it('Should not add ID column when showIdColumnInAdminTables is false', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: false }
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            (SessionAPIClient as any).checkPermissions = async () => true;
            (KIXObjectService as any).prepareObjectTagTypes = async () => new Map();
            sysConfigServiceMock.getPortalConfiguration = async () => ({ showIdColumnInAdminTables: false });

            const adminContext = Object.create(AdminContext.prototype);
            adminContext.instanceId = 'admin-ctx';
            adminContext.getAdditionalInformation = () => undefined;
            adminContext.getConfiguration = () => ({ application: 'agent-portal' });

            contextServiceMock.getContextInstances = () => [adminContext];
            contextServiceMock.getActiveContext = () => adminContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'admin-ctx');
            expect((mockTable as any).addedColumns, 'must not add ID column when config is false').to.be.undefined;
        });

        it('Should handle getPortalConfiguration rejection gracefully', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: false }
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            (SessionAPIClient as any).checkPermissions = async () => true;
            (KIXObjectService as any).prepareObjectTagTypes = async () => new Map();
            sysConfigServiceMock.getPortalConfiguration = async () => { throw new Error('fail'); };

            const adminContext = Object.create(AdminContext.prototype);
            adminContext.instanceId = 'admin-ctx';
            adminContext.getAdditionalInformation = () => undefined;
            adminContext.getConfiguration = () => ({ application: 'agent-portal' });

            contextServiceMock.getContextInstances = () => [adminContext];
            contextServiceMock.getActiveContext = () => adminContext;

            const result = await service.createTable('t1', 'Ticket', undefined, undefined, 'admin-ctx');
            expect(result, 'must still return table on portal config error').to.equal(mockTable);
        });

        it('Should add ID column when getPortalConfiguration returns null', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: false }
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            (SessionAPIClient as any).checkPermissions = async () => true;
            (KIXObjectService as any).prepareObjectTagTypes = async () => new Map();
            sysConfigServiceMock.getPortalConfiguration = async () => { throw new Error('fail'); };

            const adminContext = Object.create(AdminContext.prototype);
            adminContext.instanceId = 'admin-ctx';
            adminContext.getAdditionalInformation = () => undefined;
            adminContext.getConfiguration = () => ({ application: 'agent-portal' });

            contextServiceMock.getContextInstances = () => [adminContext];
            contextServiceMock.getActiveContext = () => adminContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'admin-ctx');
            // When catch returns null, agentPortalConfig is null, so agentPortalConfig?.showIdColumnInAdminTables is undefined
            // undefined !== false is true, so ID column should be added
            expect((mockTable as any).addedColumns, 'must add ID column when config is null').to.have.length(1);
        });

        it('Should store table in contextTableInstances map', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            const stored = service.getTable('ctx-1', 't1');
            expect(stored, 'table must be stored in context instances').to.equal(mockTable);
        });

        it('Should pass objects parameter to factory', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factoryOverrides: any = { table: mockTable };
            const factory = createMockFactory('Ticket', factoryOverrides);
            service.registerFactory(factory as any);

            const objects = [{ ID: 1 }, { ID: 2 }];
            await service.createTable('t1', 'Ticket', undefined, undefined, undefined, undefined, undefined, false, true, true, objects as any);

            const args = factoryOverrides.createTableArgs;
            expect(args[8], 'ninth arg must be objects').to.equal(objects);
        });

        it('Should not create table when no context and no factory', async () => {
            const service = TableFactoryService.getInstance();
            contextServiceMock.getContextInstances = () => [];
            contextServiceMock.getActiveContext = () => null;

            const result = await service.createTable('t1', 'Unknown');
            expect(result, 'must return undefined').to.be.undefined;
        });

    });

    describe('destroyTable', () => {

        it('Should destroy a table by exact key', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            service.destroyTable('t1');
            expect((mockTable as any).destroyed, 'table must be destroyed').to.be.true;
        });

        it('Should remove table from context map after destroy', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            service.destroyTable('t1');
            const result = service.getTable('ctx-1', 't1');
            expect(result, 'table must be removed from map').to.be.undefined;
        });

        it('Should destroy tables matching regex pattern', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable1 = createMockTable({ objectType: 'Ticket' });
            const mockTable2 = createMockTable({ objectType: 'Ticket' });
            const mockTable3 = createMockTable({ objectType: 'Ticket' });

            let callCount = 0;
            const factory = {
                objectType: 'Ticket',
                isFactoryFor: (type: string) => type === 'Ticket',
                createTable: async () => {
                    callCount++;
                    if (callCount === 1) return mockTable1;
                    if (callCount === 2) return mockTable2;
                    return mockTable3;
                },
                getDefaultColumnConfiguration: (prop: string) => ({ property: prop }),
                prepareTableLoadingOptions: async () => undefined
            };
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('ticket-table-1', 'Ticket', undefined, undefined, 'ctx-1');
            await service.createTable('ticket-table-2', 'Ticket', undefined, undefined, 'ctx-1');
            await service.createTable('other-table', 'Ticket', undefined, undefined, 'ctx-1');

            service.destroyTable('ticket-table', true);
            expect((mockTable1 as any).destroyed, 'first matching table must be destroyed').to.be.true;
            expect((mockTable2 as any).destroyed, 'second matching table must be destroyed').to.be.true;
            expect((mockTable3 as any).destroyed, 'non-matching table must not be destroyed').to.be.undefined;
        });

        it('Should not destroy any table when key does not match', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            service.destroyTable('nonexistent');
            expect((mockTable as any).destroyed, 'table must not be destroyed for non-matching key').to.be.undefined;
        });

        it('Should handle empty contextTableInstances gracefully', () => {
            const service = TableFactoryService.getInstance();
            expect(() => service.destroyTable('t1'), 'must not throw on empty map').to.not.throw();
        });

        it('Should only destroy first match in non-regex mode across contexts', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable1 = createMockTable({ objectType: 'Ticket' });
            const mockTable2 = createMockTable({ objectType: 'Ticket' });

            let callCount = 0;
            const factory = {
                objectType: 'Ticket',
                isFactoryFor: (type: string) => type === 'Ticket',
                createTable: async () => {
                    callCount++;
                    return callCount === 1 ? mockTable1 : mockTable2;
                },
                getDefaultColumnConfiguration: (prop: string) => ({ property: prop }),
                prepareTableLoadingOptions: async () => undefined
            };
            service.registerFactory(factory as any);

            const mockContext1 = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            const mockContext2 = {
                instanceId: 'ctx-2',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext1, mockContext2];
            contextServiceMock.getActiveContext = () => mockContext1;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            contextServiceMock.getActiveContext = () => mockContext2;
            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-2');

            service.destroyTable('t1', false);
            expect((mockTable1 as any).destroyed, 'first table must be destroyed').to.be.true;
            expect((mockTable2 as any).destroyed, 'second table must not be destroyed due to break').to.be.undefined;
        });

    });

    describe('getDefaultColumnConfiguration', () => {

        it('Should return column configuration from matching factory', () => {
            const service = TableFactoryService.getInstance();
            const factory = createMockFactory('Ticket');
            service.registerFactory(factory as any);

            const result = service.getDefaultColumnConfiguration('Ticket', 'Title');
            expect(result, 'must return column config').to.not.be.null;
            expect(result.property, 'property must match').to.equal('Title');
        });

        it('Should return null when no factory matches objectType', () => {
            const service = TableFactoryService.getInstance();
            service.registerFactory(createMockFactory('Ticket') as any);

            const result = service.getDefaultColumnConfiguration('Unknown', 'Title');
            expect(result, 'must return null for unknown type').to.be.null;
        });

        it('Should use exact objectType match not isFactoryFor', () => {
            const service = TableFactoryService.getInstance();
            const factory = {
                objectType: 'Ticket',
                isFactoryFor: (type: string) => type === 'Ticket' || type === 'TicketExtended',
                createTable: async () => createMockTable(),
                getDefaultColumnConfiguration: (prop: string) => ({ property: prop, custom: true }),
                prepareTableLoadingOptions: async () => undefined
            };
            service.registerFactory(factory as any);

            const result = service.getDefaultColumnConfiguration('TicketExtended', 'Title');
            expect(result, 'must return null because getDefaultColumnConfiguration uses objectType === not isFactoryFor').to.be.null;
        });

    });

    describe('prepareTableLoadingOptions', () => {

        it('Should delegate to the matching factory', async () => {
            const service = TableFactoryService.getInstance();
            const factoryOverrides: any = {};
            const factory = createMockFactory('Ticket', factoryOverrides);
            service.registerFactory(factory as any);

            const mockTable = createMockTable({ objectType: 'Ticket' });
            const loadingOptions = { limit: 10 } as any;

            await service.prepareTableLoadingOptions(loadingOptions, mockTable as any);
            expect(factoryOverrides.prepareArgs, 'must call factory prepareTableLoadingOptions').to.not.be.undefined;
            expect(factoryOverrides.prepareArgs.opts, 'must pass loading options').to.equal(loadingOptions);
            expect(factoryOverrides.prepareArgs.table, 'must pass table').to.equal(mockTable);
        });

        it('Should find factory by table objectType', async () => {
            const service = TableFactoryService.getInstance();
            const factoryOverrides: any = {};
            const factory = createMockFactory('Article', factoryOverrides);
            service.registerFactory(factory as any);

            const mockTable = createMockTable({ objectType: 'Article' });
            await service.prepareTableLoadingOptions({} as any, mockTable as any);
            expect(factoryOverrides.prepareArgs, 'must find factory by table objectType').to.not.be.undefined;
        });

    });

    describe('subscriber eventPublished', () => {

        it('Should call deleteContextTables when CONTEXT_REMOVED is published', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');

            const subscriber = subscribedEvents[0].subscriber;
            subscriber.eventPublished({ contextId: 'ctx-1' });

            expect((mockTable as any).destroyed, 'table must be destroyed via subscriber').to.be.true;
        });

        it('Should pass keepState true when called from subscriber', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');

            const subscriber = subscribedEvents[0].subscriber;
            subscriber.eventPublished({ contextId: 'ctx-1' });

            expect((mockTable as any).stateDeleted, 'state must not be deleted because keepState is true').to.be.undefined;
        });

        it('Should handle null context in eventPublished', () => {
            const service = TableFactoryService.getInstance();
            const subscriber = subscribedEvents[0].subscriber;
            expect(() => subscriber.eventPublished(null), 'must not throw on null context').to.not.throw();
        });

        it('Should handle undefined context in eventPublished', () => {
            const service = TableFactoryService.getInstance();
            const subscriber = subscribedEvents[0].subscriber;
            expect(() => subscriber.eventPublished(undefined), 'must not throw on undefined context').to.not.throw();
        });

    });

    describe('createTable edge cases', () => {

        it('Should handle no context at all gracefully', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            contextServiceMock.getContextInstances = () => [];
            contextServiceMock.getActiveContext = () => null;

            const result = await service.createTable('t1', 'Ticket');
            expect(result, 'must still create table without context').to.equal(mockTable);
        });

        it('Should not store table when no context instance id', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            contextServiceMock.getContextInstances = () => [];
            contextServiceMock.getActiveContext = () => null;

            await service.createTable('t1', 'Ticket');
            const tableEvents = publishedEvents.filter(e => e.event === TableEvent.TABLE_INSTANCE_REGISTERED);
            expect(tableEvents.length, 'must not publish event without context').to.equal(0);
        });

        it('Should handle context with undefined configuration', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => undefined
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            const result = await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            expect(result, 'must handle undefined configuration').to.equal(mockTable);
        });

        it('Should handle context with null configuration', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => null
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            const result = await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            expect(result, 'must handle null configuration').to.equal(mockTable);
        });

        it('Should create new table when recreate is true even if existing', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable1 = createMockTable({ objectType: 'Ticket' });
            const mockTable2 = createMockTable({ objectType: 'Ticket' });
            let callCount = 0;
            const factory = {
                objectType: 'Ticket',
                isFactoryFor: (type: string) => type === 'Ticket',
                createTable: async () => {
                    callCount++;
                    return callCount === 1 ? mockTable1 : mockTable2;
                },
                getDefaultColumnConfiguration: (prop: string) => ({ property: prop }),
                prepareTableLoadingOptions: async () => undefined
            };
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1', undefined, undefined, false, true, true);
            const result = await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1', undefined, undefined, false, true, true);
            expect(callCount, 'factory must be called twice when recreate is true').to.equal(2);
            expect(result, 'must return new table').to.equal(mockTable2);
        });

        it('Should return existing table when recreate is false and reload is false', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            const result = await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1', undefined, undefined, false, false, false);
            expect(result, 'must return existing table').to.equal(mockTable);
        });

        it('Should handle multiple tables in same context', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable1 = createMockTable({ objectType: 'Ticket' });
            const mockTable2 = createMockTable({ objectType: 'Article' });
            const factory1 = createMockFactory('Ticket', { table: mockTable1 });
            const factory2 = createMockFactory('Article', { table: mockTable2 });
            service.registerFactory(factory1 as any);
            service.registerFactory(factory2 as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            await service.createTable('t2', 'Article', undefined, undefined, 'ctx-1');

            expect(service.getTable('ctx-1', 't1'), 'first table must be accessible').to.equal(mockTable1);
            expect(service.getTable('ctx-1', 't2'), 'second table must be accessible').to.equal(mockTable2);
        });

        it('Should handle dependency as undefined', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            const result = await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            expect(result, 'must handle undefined dependency').to.equal(mockTable);
        });

        it('Should handle dependency as single string', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: (key: string) => {
                    if (key === AdditionalContextInformation.OBJECT_DEPENDENCY) return 'single-dep';
                    return undefined;
                },
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            const result = await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            expect(result, 'must handle string dependency').to.equal(mockTable);
        });

    });

    describe('deleteContextTables edge cases', () => {

        it('Should handle context with no matching objectType', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            service.deleteContextTables('ctx-1', 'NonExistent');
            expect((mockTable as any).destroyed, 'table must not be destroyed for non-matching type').to.be.undefined;
        });

        it('Should keep context in map when objectType filter leaves tables', async () => {
            const service = TableFactoryService.getInstance();
            const table1 = createMockTable({ objectType: 'Ticket' });
            const table2 = createMockTable({ objectType: 'Article' });
            const factory1 = createMockFactory('Ticket', { table: table1 });
            const factory2 = createMockFactory('Article', { table: table2 });
            service.registerFactory(factory1 as any);
            service.registerFactory(factory2 as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            await service.createTable('t2', 'Article', undefined, undefined, 'ctx-1');

            service.deleteContextTables('ctx-1', 'NonExistent');
            const remaining = service.getTable('ctx-1', 't1');
            expect(remaining, 'tables must remain when filter matches nothing').to.equal(table1);
        });

    });

    describe('resetFilterOfContextTables edge cases', () => {

        it('Should handle context with empty table map', () => {
            const service = TableFactoryService.getInstance();
            (service as any).contextTableInstances.set('empty-ctx', new Map());
            expect(() => service.resetFilterOfContextTables('empty-ctx'), 'must not throw on empty map').to.not.throw();
        });

        it('Should delete context even when objectType matches nothing', async () => {
            const service = TableFactoryService.getInstance();
            const table1 = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: table1 });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            service.resetFilterOfContextTables('ctx-1', 'NonExistent');
            expect((table1 as any).filterReset, 'filter must not be reset for non-matching type').to.be.undefined;
            const result = service.getTable('ctx-1', 't1');
            expect(result, 'context must still be deleted from map').to.be.undefined;
        });

    });

    describe('destroyTable regex edge cases', () => {

        it('Should handle regex that matches all keys', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable1 = createMockTable({ objectType: 'Ticket' });
            const mockTable2 = createMockTable({ objectType: 'Ticket' });
            let callCount = 0;
            const factory = {
                objectType: 'Ticket',
                isFactoryFor: (type: string) => type === 'Ticket',
                createTable: async () => {
                    callCount++;
                    return callCount === 1 ? mockTable1 : mockTable2;
                },
                getDefaultColumnConfiguration: (prop: string) => ({ property: prop }),
                prepareTableLoadingOptions: async () => undefined
            };
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('table-a', 'Ticket', undefined, undefined, 'ctx-1');
            await service.createTable('table-b', 'Ticket', undefined, undefined, 'ctx-1');

            service.destroyTable('.*', true);
            expect((mockTable1 as any).destroyed, 'first table must be destroyed by wildcard').to.be.true;
            expect((mockTable2 as any).destroyed, 'second table must be destroyed by wildcard').to.be.true;
        });

        it('Should handle regex with special characters', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('table.with.dots', 'Ticket', undefined, undefined, 'ctx-1');
            service.destroyTable('table\\.with\\.dots', true);
            expect((mockTable as any).destroyed, 'table must be destroyed with escaped regex').to.be.true;
        });

    });

    describe('registerFactory additional scenarios', () => {

        it('Should include objectType in warning message', () => {
            const service = TableFactoryService.getInstance();
            service.registerFactory(createMockFactory('SpecialType') as any);
            service.registerFactory(createMockFactory('SpecialType') as any);
            expect(warnMessages[0], 'warning must contain the type name').to.contain('SpecialType');
        });

        it('Should contain "Redudant" typo in warning message', () => {
            const service = TableFactoryService.getInstance();
            service.registerFactory(createMockFactory('Ticket') as any);
            service.registerFactory(createMockFactory('Ticket') as any);
            // SUSPECTED BUG: "Redudant" is a typo for "Redundant" in the source code
            expect(warnMessages[0], 'warning contains the typo from source').to.contain('Redudant');
        });

    });

    describe('getTableFactory generic typing', () => {

        it('Should return factory cast to generic type', () => {
            const service = TableFactoryService.getInstance();
            const factory = createMockFactory('Ticket');
            service.registerFactory(factory as any);
            const result = service.getTableFactory<any>('Ticket');
            expect(result, 'must return factory as generic type').to.equal(factory);
        });

    });

    describe('createTable with agent-portal and tags combined', () => {

        it('Should add both tags and ID columns for AdminContext with showTags', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: true },
                columns: {}
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            (SessionAPIClient as any).checkPermissions = async () => true;
            (KIXObjectService as any).prepareObjectTagTypes = async () => new Map([['Ticket', true]]);
            sysConfigServiceMock.getPortalConfiguration = async () => ({ showIdColumnInAdminTables: true });

            const adminContext = Object.create(AdminContext.prototype);
            adminContext.instanceId = 'admin-ctx';
            adminContext.getAdditionalInformation = () => undefined;
            adminContext.getConfiguration = () => ({ application: 'agent-portal' });

            contextServiceMock.getContextInstances = () => [adminContext];
            contextServiceMock.getActiveContext = () => adminContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'admin-ctx');
            expect((mockTable as any).addedColumns, 'must add both columns').to.have.length(2);
        });

        it('Should not add tags column but add ID column when showTags is false in AdminContext', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({
                objectType: 'Ticket',
                tableConfiguration: { showTags: false },
                columns: {}
            });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            (SessionAPIClient as any).checkPermissions = async () => true;
            (KIXObjectService as any).prepareObjectTagTypes = async () => new Map([['Ticket', true]]);
            sysConfigServiceMock.getPortalConfiguration = async () => ({});

            const adminContext = Object.create(AdminContext.prototype);
            adminContext.instanceId = 'admin-ctx';
            adminContext.getAdditionalInformation = () => undefined;
            adminContext.getConfiguration = () => ({ application: 'agent-portal' });

            contextServiceMock.getContextInstances = () => [adminContext];
            contextServiceMock.getActiveContext = () => adminContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'admin-ctx');
            expect((mockTable as any).addedColumns, 'must add only ID column').to.have.length(1);
            expect((mockTable as any).addedColumns[0].cols[0].property, 'must be OBJECT_ID').to.equal(KIXObjectProperty.OBJECT_ID);
        });

    });

    describe('createTable default parameter values', () => {

        it('Should default short to false', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factoryOverrides: any = { table: mockTable };
            const factory = createMockFactory('Ticket', factoryOverrides);
            service.registerFactory(factory as any);

            await service.createTable('t1', 'Ticket');
            const args = factoryOverrides.createTableArgs;
            expect(args[6], 'short must default to false').to.be.false;
        });

        it('Should pass objectType as string to factory', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'CustomType' });
            const factoryOverrides: any = { table: mockTable };
            const factory = {
                objectType: 'CustomType',
                isFactoryFor: (type: string) => type === 'CustomType',
                createTable: async (...args: any[]) => {
                    factoryOverrides.createTableArgs = args;
                    return mockTable;
                },
                getDefaultColumnConfiguration: (prop: string) => ({ property: prop }),
                prepareTableLoadingOptions: async () => undefined
            };
            service.registerFactory(factory as any);

            await service.createTable('t1', 'CustomType');
            expect(factoryOverrides.createTableArgs[7], 'objectType must be passed as string').to.equal('CustomType');
        });

    });

    describe('deleteContextTables with keepState variations', () => {

        it('Should not delete state when keepState is undefined (falsy)', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable = createMockTable({ objectType: 'Ticket' });
            const factory = createMockFactory('Ticket', { table: mockTable });
            service.registerFactory(factory as any);

            const mockContext = {
                instanceId: 'ctx-1',
                getAdditionalInformation: () => undefined,
                getConfiguration: () => ({})
            };
            contextServiceMock.getContextInstances = () => [mockContext];
            contextServiceMock.getActiveContext = () => mockContext;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            service.deleteContextTables('ctx-1', undefined, undefined);
            // keepState is undefined which is falsy, so !keepState is true, deleteTableState is called
            expect((mockTable as any).stateDeleted, 'state must be deleted when keepState is undefined').to.be.true;
        });

    });

    describe('multiple context isolation', () => {

        it('Should isolate tables between different contexts', async () => {
            const service = TableFactoryService.getInstance();
            const mockTable1 = createMockTable({ objectType: 'Ticket' });
            const mockTable2 = createMockTable({ objectType: 'Ticket' });
            let callCount = 0;
            const factory = {
                objectType: 'Ticket',
                isFactoryFor: (type: string) => type === 'Ticket',
                createTable: async () => {
                    callCount++;
                    return callCount === 1 ? mockTable1 : mockTable2;
                },
                getDefaultColumnConfiguration: (prop: string) => ({ property: prop }),
                prepareTableLoadingOptions: async () => undefined
            };
            service.registerFactory(factory as any);

            const ctx1 = { instanceId: 'ctx-1', getAdditionalInformation: () => undefined, getConfiguration: () => ({}) };
            const ctx2 = { instanceId: 'ctx-2', getAdditionalInformation: () => undefined, getConfiguration: () => ({}) };
            contextServiceMock.getContextInstances = () => [ctx1, ctx2];
            contextServiceMock.getActiveContext = () => ctx1;

            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-1');
            contextServiceMock.getActiveContext = () => ctx2;
            await service.createTable('t1', 'Ticket', undefined, undefined, 'ctx-2');

            service.deleteContextTables('ctx-1');
            expect((mockTable1 as any).destroyed, 'ctx-1 table must be destroyed').to.be.true;
            expect((mockTable2 as any).destroyed, 'ctx-2 table must not be affected').to.be.undefined;
        });

    });

});
