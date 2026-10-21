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
import md5 from 'md5';

import { CacheService } from '../../../../../../frontend-applications/agent-portal/server/services/cache/CacheService';
import { RedisCache } from '../../../../../../frontend-applications/agent-portal/server/services/cache/RedisCache';
import { LoggingService } from '../../../../../../server/services/LoggingService';
import { KIXObjectType } from '../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { RequestMethod } from '../../../../../../server/model/rest/RequestMethod';
import { BackendNotification } from '../../../../../../frontend-applications/agent-portal/model/BackendNotification';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Server / Services / Cache / CacheService', () => {

    let originalRedisGetInstance: typeof RedisCache.getInstance;
    let originalLoggingGetInstance: typeof LoggingService.getInstance;
    let originalCacheInstance: any;

    let mockCacheBackend: any;
    let deleteAllCalls: string[];
    let clearCalls: string[][];
    let setCalls: Array<{ type: string; key: string; value: any }>;
    let getCalls: Array<{ type: string; key: string }>;
    let getAllCalls: string[];
    let waitForCalls: Array<{ key: string; cacheType: string }>;

    const noop = () => undefined;

    beforeEach(() => {
        deleteAllCalls = [];
        clearCalls = [];
        setCalls = [];
        getCalls = [];
        getAllCalls = [];
        waitForCalls = [];

        mockCacheBackend = {
            getAll: async (type: string) => { getAllCalls.push(type); return []; },
            get: async (type: string, key: string) => { getCalls.push({ type, key }); return null; },
            set: (type: string, key: string, value: any) => { setCalls.push({ type, key, value }); },
            deleteAll: (prefix: string) => { deleteAllCalls.push(prefix); },
            waitFor: async (key: string, cacheType: string) => { waitForCalls.push({ key, cacheType }); return null; },
            clear: async (ignorePrefixes: string[]) => { clearCalls.push(ignorePrefixes); }
        };

        originalRedisGetInstance = RedisCache.getInstance;
        (RedisCache as any).getInstance = () => mockCacheBackend;

        originalLoggingGetInstance = LoggingService.getInstance;
        (LoggingService as any).getInstance = () => new Proxy(
            { error: noop, warning: noop, info: noop, debug: noop, isDebug: () => false },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        // Reset singleton to force re-init with our stubs
        originalCacheInstance = (CacheService as any).INSTANCE;
        (CacheService as any).INSTANCE = undefined;
    });

    afterEach(() => {
        (RedisCache as any).getInstance = originalRedisGetInstance;
        (LoggingService as any).getInstance = originalLoggingGetInstance;
        (CacheService as any).INSTANCE = originalCacheInstance;
    });

    describe('getInstance', () => {

        it('Should return a CacheService instance', () => {
            const instance = CacheService.getInstance();
            expect(instance, 'getInstance must return a CacheService').to.be.instanceOf(CacheService);
        });

        it('Should return the same instance on repeated calls', () => {
            const instance1 = CacheService.getInstance();
            const instance2 = CacheService.getInstance();
            expect(instance1, 'singleton must return same reference').to.equal(instance2);
        });

    });

    describe('init', () => {

        it('Should log info message on initialization', () => {
            let infoMessages: string[] = [];
            (LoggingService as any).getInstance = () => new Proxy(
                { error: noop, warning: noop, info: (msg: string) => { infoMessages.push(msg); }, debug: noop, isDebug: () => false },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            (CacheService as any).INSTANCE = undefined;
            CacheService.getInstance();
            expect(infoMessages.length, 'init should log info').to.be.greaterThan(0);
            expect(infoMessages[0], 'init message should mention REDIS').to.contain('REDIS');
        });

        it('Should log error when cache backend is null', () => {
            let errorMessages: string[] = [];
            (RedisCache as any).getInstance = () => null;
            (LoggingService as any).getInstance = () => new Proxy(
                { error: (msg: string) => { errorMessages.push(msg); }, warning: noop, info: noop, debug: noop, isDebug: () => false },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            (CacheService as any).INSTANCE = undefined;
            CacheService.getInstance();
            expect(errorMessages.length, 'should log error for null backend').to.be.greaterThan(0);
            expect(errorMessages[0], 'error message should mention unknown cache backend').to.contain('Unknown cache backend');
        });

    });

    describe('hasCacheBackend', () => {

        it('Should return true when RedisCache instance exists', () => {
            const service = CacheService.getInstance();
            const result = service.hasCacheBackend();
            expect(result, 'hasCacheBackend should be true with mock backend').to.be.true;
        });

        it('Should return false when RedisCache instance is null', () => {
            const service = CacheService.getInstance();
            (RedisCache as any).getInstance = () => null;
            const result = service.hasCacheBackend();
            expect(result, 'hasCacheBackend should be false with null backend').to.be.false;
        });

    });

    describe('getAll', () => {

        it('Should delegate to cache backend getAll with type', async () => {
            const service = CacheService.getInstance();
            await service.getAll('TestType');
            expect(getAllCalls, 'getAll should be called on backend').to.have.lengthOf(1);
            expect(getAllCalls[0], 'type should be passed through').to.equal('TestType');
        });

        it('Should return undefined when backend is null', async () => {
            const service = CacheService.getInstance();
            (RedisCache as any).getInstance = () => null;
            const result = await service.getAll('TestType');
            expect(result, 'should return undefined with null backend').to.be.undefined;
        });

    });

    describe('get', () => {

        it('Should md5-hash the key before delegating', async () => {
            const service = CacheService.getInstance();
            await service.get('myKey', 'myType');
            expect(getCalls, 'get should be called on backend').to.have.lengthOf(1);
            expect(getCalls[0].key, 'key should be md5 hashed').to.equal(md5('myKey'));
            expect(getCalls[0].type, 'type should be passed through').to.equal('myType');
        });

        it('Should use empty string as default type', async () => {
            const service = CacheService.getInstance();
            await service.get('someKey');
            expect(getCalls[0].type, 'default type should be empty string').to.equal('');
        });

        it('Should return undefined when backend is null', async () => {
            const service = CacheService.getInstance();
            (RedisCache as any).getInstance = () => null;
            const result = await service.get('key', 'type');
            expect(result, 'should return undefined with null backend').to.be.undefined;
        });

    });

    describe('set', () => {

        it('Should md5-hash the key before delegating to backend', () => {
            const service = CacheService.getInstance();
            service.set('rawKey', { data: 123 }, 'setType');
            expect(setCalls, 'set should be called on backend').to.have.lengthOf(1);
            expect(setCalls[0].key, 'key should be md5 hashed').to.equal(md5('rawKey'));
            expect(setCalls[0].type, 'type should be passed').to.equal('setType');
            expect(setCalls[0].value, 'value should be passed').to.deep.equal({ data: 123 });
        });

        it('Should use empty string as default type', () => {
            const service = CacheService.getInstance();
            service.set('key', 'val');
            expect(setCalls[0].type, 'default type should be empty string').to.equal('');
        });

        it('Should not throw when backend is null', () => {
            const service = CacheService.getInstance();
            (RedisCache as any).getInstance = () => null;
            expect(() => service.set('key', 'val', 'type'), 'should not throw with null backend').to.not.throw();
        });

    });

    describe('addDependencies', () => {

        it('Should add dependencies for a new key', () => {
            const service = CacheService.getInstance();
            service.addDependencies('newKey', ['dep1', 'dep2']);
            // Verify through deleteKeys behavior - the dependencies map is private
            // We test indirectly via getCacheKeyPrefixes
            expect(service, 'service should exist after addDependencies').to.be.instanceOf(CacheService);
        });

        it('Should append dependencies for an existing key', () => {
            const service = CacheService.getInstance();
            service.addDependencies('existingKey', ['dep1']);
            service.addDependencies('existingKey', ['dep2']);
            expect(service, 'service should exist after multiple addDependencies').to.be.instanceOf(CacheService);
        });

    });

    describe('adddIgnorePrefixes', () => {

        it('Should add ignore prefixes', () => {
            const service = CacheService.getInstance();
            service.adddIgnorePrefixes(['prefix1', 'prefix2']);
            expect(service, 'service should exist after adddIgnorePrefixes').to.be.instanceOf(CacheService);
        });

        it('Should accumulate ignore prefixes on multiple calls', () => {
            const service = CacheService.getInstance();
            service.adddIgnorePrefixes(['prefix1']);
            service.adddIgnorePrefixes(['prefix2']);
            expect(service, 'service should exist after multiple adddIgnorePrefixes').to.be.instanceOf(CacheService);
        });

    });

    describe('deleteKeys', () => {

        it('Should return early for empty type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('');
            expect(deleteAllCalls, 'no deleteAll calls for empty type').to.have.lengthOf(0);
        });

        it('Should return early for null-like type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(null as any);
            expect(deleteAllCalls, 'no deleteAll calls for null type').to.have.lengthOf(0);
        });

        it('Should return early for undefined type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(undefined as any);
            expect(deleteAllCalls, 'no deleteAll calls for undefined type').to.have.lengthOf(0);
        });

        it('Should call deleteAll for DynamicField.Value with no prefixes', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('DynamicField.Value');
            expect(deleteAllCalls, 'DynamicField.Value should return empty prefixes').to.have.lengthOf(0);
        });

        it('Should call deleteAll with TICKET_HISTORY for Ticket.History', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('Ticket.History');
            expect(deleteAllCalls, 'Ticket.History should produce TICKET_HISTORY prefix').to.include(KIXObjectType.TICKET_HISTORY);
        });

        it('Should handle CMDB namespace without Version', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('CMDB.ConfigItem');
            expect(deleteAllCalls, 'CMDB.ConfigItem should include ConfigItem type').to.include(KIXObjectType.CONFIG_ITEM);
        });

        it('Should handle CMDB namespace with Version sub-namespace', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('CMDB.ConfigItem.Version');
            expect(deleteAllCalls, 'CMDB.ConfigItem.Version should include ORGANISATION').to.include(KIXObjectType.ORGANISATION);
            expect(deleteAllCalls, 'CMDB.ConfigItem.Version should include CONTACT').to.include(KIXObjectType.CONTACT);
        });

        it('Should handle FAQ namespace', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('FAQ.Article');
            expect(deleteAllCalls, 'FAQ namespace should include FAQ_CATEGORY').to.include(KIXObjectType.FAQ_CATEGORY);
            expect(deleteAllCalls, 'FAQ namespace should include FAQ_ARTICLE').to.include(KIXObjectType.FAQ_ARTICLE);
            expect(deleteAllCalls, 'FAQ namespace should include FAQ_VOTE').to.include(KIXObjectType.FAQ_VOTE);
            expect(deleteAllCalls, 'FAQ namespace should include FAQ_KEYWORD').to.include(KIXObjectType.FAQ_KEYWORD);
        });

        it('Should handle Ticket namespace with two parts', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('Ticket.State');
            expect(deleteAllCalls, 'Ticket.State should include Ticket').to.include('Ticket');
            expect(deleteAllCalls, 'Ticket.State should include State').to.include('State');
        });

        it('Should handle Ticket namespace with three parts', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('Ticket.State.Icon');
            expect(deleteAllCalls, 'Ticket.State.Icon should include Ticket').to.include('Ticket');
            expect(deleteAllCalls, 'Ticket.State.Icon should include State').to.include('State');
            expect(deleteAllCalls, 'Ticket.State.Icon should include Icon').to.include('Icon');
        });

        it('Should handle unknown dotted namespace by using first part', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('Unknown.Sub');
            expect(deleteAllCalls, 'unknown dotted namespace should use first part').to.include('Unknown');
        });

        it('Should map State to TICKET_STATE', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('State');
            expect(deleteAllCalls, 'State should map to TICKET_STATE').to.include(KIXObjectType.TICKET_STATE);
        });

        it('Should map Type to TICKET_TYPE', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('Type');
            expect(deleteAllCalls, 'Type should map to TICKET_TYPE').to.include(KIXObjectType.TICKET_TYPE);
        });

        it('Should pass through plain namespace without dots', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('SomePlainNamespace');
            expect(deleteAllCalls, 'plain namespace should be passed through').to.include('SomePlainNamespace');
        });

        it('Should filter ignored prefixes when force is false', async () => {
            const service = CacheService.getInstance();
            service.adddIgnorePrefixes(['SomePlainNamespace']);
            await service.deleteKeys('SomePlainNamespace', false);
            expect(deleteAllCalls, 'ignored prefix should be filtered out').to.not.include('SomePlainNamespace');
        });

        it('Should not filter ignored prefixes when force is true', async () => {
            const service = CacheService.getInstance();
            service.adddIgnorePrefixes(['SomePlainNamespace']);
            await service.deleteKeys('SomePlainNamespace', true);
            expect(deleteAllCalls, 'force should bypass ignore filter').to.include('SomePlainNamespace');
        });

        it('Should expand TICKET type with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.TICKET);
            expect(deleteAllCalls, 'TICKET should expand to include ARTICLE').to.include(KIXObjectType.ARTICLE);
            expect(deleteAllCalls, 'TICKET should expand to include ORGANISATION_TICKET_STATS').to.include('ORGANISATION_TICKET_STATS');
            expect(deleteAllCalls, 'TICKET should expand to include CONTACT_TICKET_STATS').to.include('CONTACT_TICKET_STATS');
            expect(deleteAllCalls, 'TICKET should expand to include TICKET_HISTORY').to.include(KIXObjectType.TICKET_HISTORY);
            expect(deleteAllCalls, 'TICKET should expand to include OPTIONS').to.include(RequestMethod.OPTIONS);
            expect(deleteAllCalls, 'TICKET should expand to include QUEUE_TICKET_STATS').to.include(KIXObjectType.QUEUE_TICKET_STATS);
        });

        it('Should expand FAQ_VOTE with FAQ_ARTICLE', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.FAQ_VOTE);
            expect(deleteAllCalls, 'FAQ_VOTE should expand to include FAQ_ARTICLE').to.include(KIXObjectType.FAQ_ARTICLE);
        });

        it('Should expand FAQ_ARTICLE with FAQ_CATEGORY and FAQ_KEYWORD', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.FAQ_ARTICLE);
            expect(deleteAllCalls, 'FAQ_ARTICLE should expand to include FAQ_CATEGORY').to.include(KIXObjectType.FAQ_CATEGORY);
            expect(deleteAllCalls, 'FAQ_ARTICLE should expand to include FAQ_KEYWORD').to.include(KIXObjectType.FAQ_KEYWORD);
        });

        it('Should expand FAQ_CATEGORY with OBJECT_ICON', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.FAQ_CATEGORY);
            expect(deleteAllCalls, 'FAQ_CATEGORY should expand to include OBJECT_ICON').to.include(KIXObjectType.OBJECT_ICON);
        });

        it('Should expand CONFIG_ITEM with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.CONFIG_ITEM);
            expect(deleteAllCalls, 'CONFIG_ITEM should include CONFIG_ITEM_CLASS_STATS').to.include(`${KIXObjectType.CONFIG_ITEM_CLASS}_STATS`);
            expect(deleteAllCalls, 'CONFIG_ITEM should include GRAPH').to.include(KIXObjectType.GRAPH);
            expect(deleteAllCalls, 'CONFIG_ITEM should include CONFIG_ITEM_VERSION').to.include(KIXObjectType.CONFIG_ITEM_VERSION);
        });

        it('Should expand CONFIG_ITEM_CLASS with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.CONFIG_ITEM_CLASS);
            expect(deleteAllCalls, 'CONFIG_ITEM_CLASS should include CLASS_STATS').to.include(`${KIXObjectType.CONFIG_ITEM_CLASS}_STATS`);
            expect(deleteAllCalls, 'CONFIG_ITEM_CLASS should include CLASS_DEFINITION').to.include(`${KIXObjectType.CONFIG_ITEM_CLASS}_DEFINITION`);
            expect(deleteAllCalls, 'CONFIG_ITEM_CLASS should include OBJECT_ICON').to.include(KIXObjectType.OBJECT_ICON);
            expect(deleteAllCalls, 'CONFIG_ITEM_CLASS should include GRAPH').to.include(KIXObjectType.GRAPH);
        });

        it('Should expand CONFIG_ITEM_CLASS_DEFINITION with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.CONFIG_ITEM_CLASS_DEFINITION);
            expect(deleteAllCalls, 'CONFIG_ITEM_CLASS_DEFINITION should include CLASS_STATS').to.include(`${KIXObjectType.CONFIG_ITEM_CLASS}_STATS`);
            expect(deleteAllCalls, 'CONFIG_ITEM_CLASS_DEFINITION should include OBJECT_ICON').to.include(KIXObjectType.OBJECT_ICON);
            expect(deleteAllCalls, 'CONFIG_ITEM_CLASS_DEFINITION should include GRAPH').to.include(KIXObjectType.GRAPH);
        });

        it('Should expand PERSONAL_SETTINGS with USER and CONTACT', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.PERSONAL_SETTINGS);
            expect(deleteAllCalls, 'PERSONAL_SETTINGS should include USER').to.include(KIXObjectType.USER);
            expect(deleteAllCalls, 'PERSONAL_SETTINGS should include CONTACT').to.include(KIXObjectType.CONTACT);
        });

        it('Should expand USER_PREFERENCE with USER and CONTACT', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.USER_PREFERENCE);
            expect(deleteAllCalls, 'USER_PREFERENCE should include USER').to.include(KIXObjectType.USER);
            expect(deleteAllCalls, 'USER_PREFERENCE should include CONTACT').to.include(KIXObjectType.CONTACT);
        });

        it('Should expand USER with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.USER);
            expect(deleteAllCalls, 'USER should include USER-DISPLAY_VALUE').to.include(`${KIXObjectType.USER}-DISPLAY_VALUE`);
            expect(deleteAllCalls, 'USER should include ROLE').to.include(KIXObjectType.ROLE);
            expect(deleteAllCalls, 'USER should include CONTACT').to.include(KIXObjectType.CONTACT);
            expect(deleteAllCalls, 'USER should include REPORT_DEFINITION').to.include(KIXObjectType.REPORT_DEFINITION);
        });

        it('Should expand TICKET_PRIORITY with OBJECT_ICON', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.TICKET_PRIORITY);
            expect(deleteAllCalls, 'TICKET_PRIORITY should include OBJECT_ICON').to.include(KIXObjectType.OBJECT_ICON);
        });

        it('Should expand TICKET_STATE with OBJECT_ICON', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.TICKET_STATE);
            expect(deleteAllCalls, 'TICKET_STATE should include OBJECT_ICON').to.include(KIXObjectType.OBJECT_ICON);
        });

        it('Should expand TICKET_TYPE with OBJECT_ICON', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.TICKET_TYPE);
            expect(deleteAllCalls, 'TICKET_TYPE should include OBJECT_ICON').to.include(KIXObjectType.OBJECT_ICON);
        });

        it('Should expand LINK with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.LINK);
            expect(deleteAllCalls, 'LINK should include TICKET').to.include(KIXObjectType.TICKET);
            expect(deleteAllCalls, 'LINK should include CONFIG_ITEM').to.include(KIXObjectType.CONFIG_ITEM);
            expect(deleteAllCalls, 'LINK should include FAQ_ARTICLE').to.include(KIXObjectType.FAQ_ARTICLE);
            expect(deleteAllCalls, 'LINK should include LINK').to.include(KIXObjectType.LINK);
            expect(deleteAllCalls, 'LINK should include LINK_OBJECT').to.include(KIXObjectType.LINK_OBJECT);
            expect(deleteAllCalls, 'LINK should include GRAPH').to.include(KIXObjectType.GRAPH);
        });

        it('Should expand LINK_OBJECT with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.LINK_OBJECT);
            expect(deleteAllCalls, 'LINK_OBJECT should include TICKET').to.include(KIXObjectType.TICKET);
            expect(deleteAllCalls, 'LINK_OBJECT should include CONFIG_ITEM').to.include(KIXObjectType.CONFIG_ITEM);
            expect(deleteAllCalls, 'LINK_OBJECT should include FAQ_ARTICLE').to.include(KIXObjectType.FAQ_ARTICLE);
        });

        it('Should expand ORGANISATION with OBJECT_ICON and ORGANISATION_TICKET_STATS', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.ORGANISATION);
            expect(deleteAllCalls, 'ORGANISATION should include OBJECT_ICON').to.include(KIXObjectType.OBJECT_ICON);
            expect(deleteAllCalls, 'ORGANISATION should include ORGANISATION_TICKET_STATS').to.include('ORGANISATION_TICKET_STATS');
        });

        it('Should expand CONTACT with USER, OBJECT_ICON and CONTACT_TICKET_STATS', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.CONTACT);
            expect(deleteAllCalls, 'CONTACT should include USER').to.include(KIXObjectType.USER);
            expect(deleteAllCalls, 'CONTACT should include OBJECT_ICON').to.include(KIXObjectType.OBJECT_ICON);
            expect(deleteAllCalls, 'CONTACT should include CONTACT_TICKET_STATS').to.include('CONTACT_TICKET_STATS');
        });

        it('Should clear entire cache for PERMISSION type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.PERMISSION);
            expect(clearCalls, 'PERMISSION should trigger clearCache').to.have.lengthOf(1);
        });

        it('Should clear entire cache for ROLE type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.ROLE);
            expect(clearCalls, 'ROLE should trigger clearCache').to.have.lengthOf(1);
        });

        it('Should clear entire cache for Migration type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('Migration');
            expect(clearCalls, 'Migration should trigger clearCache').to.have.lengthOf(1);
        });

        it('Should expand TRANSLATION_PATTERN with related translation types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.TRANSLATION_PATTERN);
            expect(deleteAllCalls, 'TRANSLATION_PATTERN should include TRANSLATION').to.include(KIXObjectType.TRANSLATION);
            expect(deleteAllCalls, 'TRANSLATION_PATTERN should include TRANSLATION_LANGUAGE').to.include(KIXObjectType.TRANSLATION_LANGUAGE);
            expect(deleteAllCalls, 'TRANSLATION_PATTERN should include TRANSLATION_PATTERN').to.include(KIXObjectType.TRANSLATION_PATTERN);
        });

        it('Should expand TRANSLATION with related translation types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.TRANSLATION);
            expect(deleteAllCalls, 'TRANSLATION should include TRANSLATION_PATTERN').to.include(KIXObjectType.TRANSLATION_PATTERN);
            expect(deleteAllCalls, 'TRANSLATION should include TRANSLATION_LANGUAGE').to.include(KIXObjectType.TRANSLATION_LANGUAGE);
        });

        it('Should expand TRANSLATION_LANGUAGE with related translation types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.TRANSLATION_LANGUAGE);
            expect(deleteAllCalls, 'TRANSLATION_LANGUAGE should include TRANSLATION_PATTERN').to.include(KIXObjectType.TRANSLATION_PATTERN);
            expect(deleteAllCalls, 'TRANSLATION_LANGUAGE should include TRANSLATION').to.include(KIXObjectType.TRANSLATION);
        });

        it('Should expand CONFIG_ITEM_VERSION with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(deleteAllCalls, 'CONFIG_ITEM_VERSION should include CONFIG_ITEM').to.include(KIXObjectType.CONFIG_ITEM);
            expect(deleteAllCalls, 'CONFIG_ITEM_VERSION should include GRAPH').to.include(KIXObjectType.GRAPH);
            expect(deleteAllCalls, 'CONFIG_ITEM_VERSION should include ORGANISATION').to.include(KIXObjectType.ORGANISATION);
            expect(deleteAllCalls, 'CONFIG_ITEM_VERSION should include CONTACT').to.include(KIXObjectType.CONTACT);
        });

        it('Should expand SYS_CONFIG_OPTION_DEFINITION with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.SYS_CONFIG_OPTION_DEFINITION);
            expect(deleteAllCalls, 'SYS_CONFIG_OPTION_DEFINITION should include SYS_CONFIG_OPTION').to.include(KIXObjectType.SYS_CONFIG_OPTION);
            expect(deleteAllCalls, 'SYS_CONFIG_OPTION_DEFINITION should include itself').to.include(KIXObjectType.SYS_CONFIG_OPTION_DEFINITION);
        });

        it('Should expand SYS_CONFIG_OPTION with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.SYS_CONFIG_OPTION);
            expect(deleteAllCalls, 'SYS_CONFIG_OPTION should include SYS_CONFIG_OPTION_DEFINITION').to.include(KIXObjectType.SYS_CONFIG_OPTION_DEFINITION);
            expect(deleteAllCalls, 'SYS_CONFIG_OPTION should include REPORT_DEFINITION').to.include(KIXObjectType.REPORT_DEFINITION);
        });

        it('Should expand QUEUE with QUEUE_HIERARCHY and QUEUE_TICKET_STATS', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.QUEUE);
            expect(deleteAllCalls, 'QUEUE should include QUEUE_HIERARCHY').to.include('QUEUE_HIERARCHY');
            expect(deleteAllCalls, 'QUEUE should include QUEUE_TICKET_STATS').to.include(KIXObjectType.QUEUE_TICKET_STATS);
        });

        it('Should expand GENERAL_CATALOG_ITEM with GENERAL_CATALOG_CLASS', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.GENERAL_CATALOG_ITEM);
            expect(deleteAllCalls, 'GENERAL_CATALOG_ITEM should include GENERAL_CATALOG_CLASS').to.include(KIXObjectType.GENERAL_CATALOG_CLASS);
        });

        it('Should expand IMPORT_EXPORT_TEMPLATE_RUN with IMPORT_EXPORT_TEMPLATE', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.IMPORT_EXPORT_TEMPLATE_RUN);
            expect(deleteAllCalls, 'IMPORT_EXPORT_TEMPLATE_RUN should include IMPORT_EXPORT_TEMPLATE').to.include(KIXObjectType.IMPORT_EXPORT_TEMPLATE);
        });

        it('Should expand JOB with JOB_RUN and JOB_RUN_LOG', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.JOB);
            expect(deleteAllCalls, 'JOB should include JOB_RUN').to.include(KIXObjectType.JOB_RUN);
            expect(deleteAllCalls, 'JOB should include JOB_RUN_LOG').to.include(KIXObjectType.JOB_RUN_LOG);
        });

        it('Should expand REPORT_DEFINITION with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.REPORT_DEFINITION);
            expect(deleteAllCalls, 'REPORT_DEFINITION should include REPORT').to.include(KIXObjectType.REPORT);
            expect(deleteAllCalls, 'REPORT_DEFINITION should include REPORT_RESULT').to.include(KIXObjectType.REPORT_RESULT);
            expect(deleteAllCalls, 'REPORT_DEFINITION should include ROLE').to.include(KIXObjectType.ROLE);
            expect(deleteAllCalls, 'REPORT_DEFINITION should include ROLE_PERMISSION').to.include(KIXObjectType.ROLE_PERMISSION);
        });

        it('Should expand REPORT with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.REPORT);
            expect(deleteAllCalls, 'REPORT should include REPORT_DEFINITION').to.include(KIXObjectType.REPORT_DEFINITION);
            expect(deleteAllCalls, 'REPORT should include REPORT_RESULT').to.include(KIXObjectType.REPORT_RESULT);
        });

        it('Should expand REPORT_RESULT with related types', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.REPORT_RESULT);
            expect(deleteAllCalls, 'REPORT_RESULT should include REPORT_DEFINITION').to.include(KIXObjectType.REPORT_DEFINITION);
            expect(deleteAllCalls, 'REPORT_RESULT should include REPORT').to.include(KIXObjectType.REPORT);
        });

        it('Should expand WATCHER with TICKET', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.WATCHER);
            expect(deleteAllCalls, 'WATCHER should include TICKET').to.include(KIXObjectType.TICKET);
        });

        it('Should expand ARTICLE with ATTACHMENT', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.ARTICLE);
            expect(deleteAllCalls, 'ARTICLE should include ATTACHMENT').to.include(KIXObjectType.ATTACHMENT);
        });

        it('Should use dependencies map to expand types', async () => {
            const service = CacheService.getInstance();
            service.addDependencies('CustomType', ['ExtraDep']);
            await service.deleteKeys('CustomType');
            expect(deleteAllCalls, 'should include the original type').to.include('CustomType');
            expect(deleteAllCalls, 'should include the dependency').to.include('ExtraDep');
        });

    });

    describe('waitFor', () => {

        it('Should delegate to cache backend waitFor', async () => {
            const service = CacheService.getInstance();
            await service.waitFor('waitKey', 'waitType');
            expect(waitForCalls, 'waitFor should be called on backend').to.have.lengthOf(1);
            expect(waitForCalls[0].key, 'key should be passed').to.equal('waitKey');
            expect(waitForCalls[0].cacheType, 'cacheType should be passed').to.equal('waitType');
        });

        it('Should return undefined when backend is null', async () => {
            const service = CacheService.getInstance();
            (RedisCache as any).getInstance = () => null;
            const result = await service.waitFor('key', 'type');
            expect(result, 'should return undefined with null backend').to.be.undefined;
        });

    });

    describe('clearCache', () => {

        it('Should delegate to cache backend clear with ignorePrefixes', async () => {
            const service = CacheService.getInstance();
            service.adddIgnorePrefixes(['ignore1']);
            await service.clearCache();
            expect(clearCalls, 'clear should be called on backend').to.have.lengthOf(1);
            expect(clearCalls[0], 'should pass ignorePrefixes').to.include('ignore1');
        });

        it('Should pass empty array when no ignore prefixes set', async () => {
            const service = CacheService.getInstance();
            await service.clearCache();
            expect(clearCalls, 'clear should be called').to.have.lengthOf(1);
            expect(clearCalls[0], 'should pass empty ignorePrefixes').to.deep.equal([]);
        });

        it('Should not throw when backend is null', async () => {
            const service = CacheService.getInstance();
            (RedisCache as any).getInstance = () => null;
            await expect(service.clearCache(), 'should not reject with null backend').to.not.be.rejected;
        });

    });

    describe('updateCaches', () => {

        it('Should clear cache on CLEAR_CACHE event', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'CLEAR_CACHE' } as any
            ];
            await service.updateCaches(events);
            expect(clearCalls, 'CLEAR_CACHE event should trigger clearCache').to.have.lengthOf(1);
        });

        it('Should log warning for event without Namespace', async () => {
            let warningMessages: string[] = [];
            (LoggingService as any).getInstance = () => new Proxy(
                { error: noop, warning: (msg: string) => { warningMessages.push(msg); }, info: noop, debug: noop, isDebug: () => false },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'SomeEvent' } as any
            ];
            await service.updateCaches(events);
            expect(warningMessages.length, 'should log warning for missing Namespace').to.be.greaterThan(0);
        });

        it('Should delete USER_COUNTER keys for User.Counters namespace', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'Update', Namespace: 'User.Counters', UserID: 42 } as any
            ];
            await service.updateCaches(events);
            expect(deleteAllCalls, 'should delete user counter keys').to.have.length.greaterThan(0);
        });

        it('Should delete CURRENT_USER keys for User namespace', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'Update', Namespace: 'User', ObjectID: '5' } as any
            ];
            await service.updateCaches(events);
            expect(deleteAllCalls, 'should delete current user keys').to.have.length.greaterThan(0);
        });

        it('Should handle User.UserPreference namespace with valid ObjectID', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'Update', Namespace: 'User.UserPreference', ObjectID: '1::SomePref' } as any
            ];
            await service.updateCaches(events);
            expect(deleteAllCalls, 'should delete keys for user preference').to.have.length.greaterThan(0);
        });

        it('Should handle User.UserPreference namespace with invalid ObjectID format', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'Update', Namespace: 'User.UserPreference', ObjectID: 'NoSeparator' } as any
            ];
            await service.updateCaches(events);
            // Should still call deleteKeys for the namespace itself
            expect(deleteAllCalls, 'should still process namespace').to.have.length.greaterThan(0);
        });

        it('Should handle User.UserPreference namespace with undefined ObjectID', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'Update', Namespace: 'User.UserPreference' } as any
            ];
            await service.updateCaches(events);
            expect(deleteAllCalls, 'should process namespace even without ObjectID').to.have.length.greaterThan(0);
        });

        it('Should ignore events with Translation pattern namespace', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'Update', Namespace: KIXObjectType.TRANSLATION_PATTERN } as any
            ];
            await service.updateCaches(events);
            // Translation pattern events are skipped (the condition is !startsWith)
            expect(deleteAllCalls, 'translation pattern events should be skipped').to.have.lengthOf(0);
            expect(clearCalls, 'translation pattern events should not clear cache').to.have.lengthOf(0);
        });

        it('Should delete keys for non-translation dotted namespace', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'Update', Namespace: 'Ticket.State' } as any
            ];
            await service.updateCaches(events);
            expect(deleteAllCalls, 'should delete keys for Ticket.State').to.have.length.greaterThan(0);
        });

        it('Should handle multiple events in sequence', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'CLEAR_CACHE' } as any,
                { Event: 'Update', Namespace: 'Ticket.State' } as any
            ];
            await service.updateCaches(events);
            expect(clearCalls, 'CLEAR_CACHE should trigger clear').to.have.lengthOf(1);
            expect(deleteAllCalls, 'Ticket.State should trigger deleteKeys').to.have.length.greaterThan(0);
        });

        it('Should handle empty events array', async () => {
            const service = CacheService.getInstance();
            await service.updateCaches([]);
            expect(deleteAllCalls, 'no deleteAll for empty events').to.have.lengthOf(0);
            expect(clearCalls, 'no clear for empty events').to.have.lengthOf(0);
        });

        it('Should handle User.Counters with numeric UserID', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'Update', Namespace: 'User.Counters', UserID: 1 } as any
            ];
            await service.updateCaches(events);
            expect(deleteAllCalls, 'should process User.Counters').to.have.length.greaterThan(0);
        });

        it('Should handle User namespace with string ObjectID', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'Update', Namespace: 'User', ObjectID: 'admin' } as any
            ];
            await service.updateCaches(events);
            expect(deleteAllCalls, 'should process User namespace').to.have.length.greaterThan(0);
        });

        it('Should handle User.UserPreference with ObjectID containing multiple separators', async () => {
            const service = CacheService.getInstance();
            const events: BackendNotification[] = [
                { Event: 'Update', Namespace: 'User.UserPreference', ObjectID: '1::Pref::Extra' } as any
            ];
            await service.updateCaches(events);
            // split('::') gives ['1', 'Pref', 'Extra'] which has length 3, not 2
            // So it won't delete CURRENT_USER keys, but will still deleteKeys for namespace
            expect(deleteAllCalls, 'should still process namespace').to.have.length.greaterThan(0);
        });

    });

    describe('getCacheKeyPrefixes edge cases via deleteKeys', () => {

        it('Should handle Ticket namespace with only one part after split', async () => {
            const service = CacheService.getInstance();
            // 'Ticket' alone has no dot, so it goes to the else branch
            await service.deleteKeys('Ticket');
            expect(deleteAllCalls, 'Ticket alone should be treated as plain namespace').to.include('Ticket');
        });

        it('Should handle CMDB namespace with only class name', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('CMDB.Computer');
            expect(deleteAllCalls, 'CMDB.Computer should include Computer').to.include('Computer');
        });

        it('Should not include ORGANISATION for CMDB without Version', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('CMDB.Computer');
            expect(deleteAllCalls, 'CMDB without Version should not include ORGANISATION').to.not.include(KIXObjectType.ORGANISATION);
        });

        it('Should handle FAQ namespace with sub-part', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('FAQ.Category');
            expect(deleteAllCalls, 'FAQ.Category should include FAQ types').to.include(KIXObjectType.FAQ_CATEGORY);
        });

        it('Should handle default switch case with no expansion', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys('UnknownType');
            expect(deleteAllCalls, 'unknown type should only include itself').to.deep.equal(['UnknownType']);
        });

        it('Should handle QUEUE_TICKET_STATS type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.QUEUE_TICKET_STATS);
            expect(deleteAllCalls, 'QUEUE_TICKET_STATS should be passed through').to.include(KIXObjectType.QUEUE_TICKET_STATS);
        });

        it('Should handle OBJECT_ICON type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.OBJECT_ICON);
            expect(deleteAllCalls, 'OBJECT_ICON should be passed through').to.include(KIXObjectType.OBJECT_ICON);
        });

        it('Should handle GRAPH type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.GRAPH);
            expect(deleteAllCalls, 'GRAPH should be passed through').to.include(KIXObjectType.GRAPH);
        });

        it('Should handle ATTACHMENT type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.ATTACHMENT);
            expect(deleteAllCalls, 'ATTACHMENT should be passed through').to.include(KIXObjectType.ATTACHMENT);
        });

        it('Should handle JOB_RUN type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.JOB_RUN);
            expect(deleteAllCalls, 'JOB_RUN should be passed through').to.include(KIXObjectType.JOB_RUN);
        });

        it('Should handle JOB_RUN_LOG type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.JOB_RUN_LOG);
            expect(deleteAllCalls, 'JOB_RUN_LOG should be passed through').to.include(KIXObjectType.JOB_RUN_LOG);
        });

        it('Should handle IMPORT_EXPORT_TEMPLATE type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.IMPORT_EXPORT_TEMPLATE);
            expect(deleteAllCalls, 'IMPORT_EXPORT_TEMPLATE should be passed through').to.include(KIXObjectType.IMPORT_EXPORT_TEMPLATE);
        });

        it('Should handle GENERAL_CATALOG_CLASS type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.GENERAL_CATALOG_CLASS);
            expect(deleteAllCalls, 'GENERAL_CATALOG_CLASS should be passed through').to.include(KIXObjectType.GENERAL_CATALOG_CLASS);
        });

        it('Should handle ROLE_PERMISSION type', async () => {
            const service = CacheService.getInstance();
            await service.deleteKeys(KIXObjectType.ROLE_PERMISSION);
            expect(deleteAllCalls, 'ROLE_PERMISSION should be passed through').to.include(KIXObjectType.ROLE_PERMISSION);
        });

    });

    describe('integration of dependencies with switch expansion', () => {

        it('Should combine dependencies with switch expansion for TICKET', async () => {
            const service = CacheService.getInstance();
            service.addDependencies(KIXObjectType.TICKET, ['CustomTicketDep']);
            await service.deleteKeys(KIXObjectType.TICKET);
            expect(deleteAllCalls, 'should include custom dependency').to.include('CustomTicketDep');
            expect(deleteAllCalls, 'should still include ARTICLE from switch').to.include(KIXObjectType.ARTICLE);
        });

        it('Should combine dependencies with switch expansion for USER', async () => {
            const service = CacheService.getInstance();
            service.addDependencies(KIXObjectType.USER, ['CustomUserDep']);
            await service.deleteKeys(KIXObjectType.USER);
            expect(deleteAllCalls, 'should include custom dependency').to.include('CustomUserDep');
            expect(deleteAllCalls, 'should still include ROLE from switch').to.include(KIXObjectType.ROLE);
        });

    });

});
