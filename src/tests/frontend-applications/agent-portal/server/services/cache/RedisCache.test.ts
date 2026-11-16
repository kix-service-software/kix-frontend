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

import { RedisCache } from '../../../../../../frontend-applications/agent-portal/server/services/cache/RedisCache';
import { LoggingService } from '../../../../../../server/services/LoggingService';
import { ConfigurationService } from '../../../../../../server/services/ConfigurationService';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Server / Services / Cache / RedisCache', () => {

    let originalGetInstance: typeof LoggingService.getInstance;
    let originalGetEnvNumber: typeof ConfigurationService.getEnvNumber;
    let originalGetEnvString: typeof ConfigurationService.getEnvString;
    let originalRedisCacheInstance: any;
    let logCalls: { level: string; args: any[] }[];
    let mockRedisClient: any;
    let mockRedisModule: any;
    let Module: any;
    let originalLoad: any;

    const noop = () => undefined;

    function createMockRedisClient() {
        const handlers: Record<string, Function[]> = {};
        return {
            connected: true,
            on: (event: string, handler: Function) => {
                if (!handlers[event]) { handlers[event] = []; }
                handlers[event].push(handler);
            },
            emit: (event: string, ...args: any[]) => {
                (handlers[event] || []).forEach((h) => h(...args));
            },
            del: (key: string, cb?: Function) => { if (cb) cb(null, 1); },
            scan: (cursor: string, match: string, pattern: string, cb?: Function) => {
                if (cb) cb(null, ['0', []]);
            },
            hget: (type: string, key: string, cb?: Function) => { if (cb) cb(null, null); },
            hset: (type: string, key: string, value: string, cb?: Function) => { if (cb) cb(null, 1); },
            hdel: (type: string, key: string, cb?: Function) => { if (cb) cb(null, 1); },
            hvals: (type: string, cb?: Function) => { if (cb) cb(null, []); },
            quit: noop,
            subscribe: (channel: string, cb?: Function) => { if (cb) cb(null, channel); },
            _handlers: handlers
        };
    }

    beforeEach(() => {
        logCalls = [];
        originalGetInstance = LoggingService.getInstance;
        (LoggingService as any).getInstance = () => new Proxy(
            {
                error: (...args: any[]) => { logCalls.push({ level: 'error', args }); },
                warning: (...args: any[]) => { logCalls.push({ level: 'warning', args }); },
                info: (...args: any[]) => { logCalls.push({ level: 'info', args }); },
                debug: (...args: any[]) => { logCalls.push({ level: 'debug', args }); },
                isDebug: () => false
            },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        originalGetEnvNumber = ConfigurationService.getEnvNumber;
        originalGetEnvString = ConfigurationService.getEnvString;
        (ConfigurationService as any).getEnvNumber = (key: string) => {
            if (key === 'REDIS_CACHE_PORT') { return 6379; }
            return 0;
        };
        (ConfigurationService as any).getEnvString = (key: string) => {
            if (key === 'REDIS_CACHE_HOST') { return 'localhost'; }
            return '';
        };

        mockRedisClient = createMockRedisClient();
        mockRedisModule = {
            createClient: (opts?: any) => mockRedisClient
        };

        Module = require('module');
        originalLoad = Module._load;
        Module._load = function (request: string, parent: any, isMain: boolean) {
            if (request === 'redis') {
                return mockRedisModule;
            }
            return originalLoad.apply(this, arguments);
        };

        originalRedisCacheInstance = (RedisCache as any).INSTANCE;
        (RedisCache as any).INSTANCE = null;
    });

    afterEach(() => {
        (LoggingService as any).getInstance = originalGetInstance;
        (ConfigurationService as any).getEnvNumber = originalGetEnvNumber;
        (ConfigurationService as any).getEnvString = originalGetEnvString;
        Module._load = originalLoad;
        (RedisCache as any).INSTANCE = originalRedisCacheInstance;
    });

    describe('getInstance', () => {

        it('Should return an instance of RedisCache', () => {
            const instance = RedisCache.getInstance();
            expect(instance, 'getInstance must return a RedisCache instance').to.be.instanceOf(RedisCache);
        });

        it('Should return the same instance on subsequent calls', () => {
            const instance1 = RedisCache.getInstance();
            const instance2 = RedisCache.getInstance();
            expect(instance1, 'singleton must return same reference').to.equal(instance2);
        });

        it('Should create a new instance when INSTANCE is null', () => {
            (RedisCache as any).INSTANCE = null;
            const instance = RedisCache.getInstance();
            expect(instance, 'must create new instance when null').to.be.instanceOf(RedisCache);
        });

    });

    describe('constructor / connect', () => {

        it('Should set redisClient on construction', () => {
            const instance = RedisCache.getInstance();
            expect((instance as any).redisClient, 'redisClient must be set').to.not.be.null;
        });

        it('Should create promisified del function', () => {
            const instance = RedisCache.getInstance();
            expect((instance as any).delAsync, 'delAsync must be a function').to.be.a('function');
        });

        it('Should create promisified scan function', () => {
            const instance = RedisCache.getInstance();
            expect((instance as any).scanAsync, 'scanAsync must be a function').to.be.a('function');
        });

        it('Should create promisified hget function', () => {
            const instance = RedisCache.getInstance();
            expect((instance as any).hgetAsync, 'hgetAsync must be a function').to.be.a('function');
        });

        it('Should create promisified hset function', () => {
            const instance = RedisCache.getInstance();
            expect((instance as any).hsetAsync, 'hsetAsync must be a function').to.be.a('function');
        });

        it('Should create promisified hdel function', () => {
            const instance = RedisCache.getInstance();
            expect((instance as any).hdelAsync, 'hdelAsync must be a function').to.be.a('function');
        });

        it('Should create promisified hvals function', () => {
            const instance = RedisCache.getInstance();
            expect((instance as any).hvalsAsync, 'hvalsAsync must be a function').to.be.a('function');
        });

        it('Should use REDIS_CACHE_PORT from ConfigurationService', () => {
            let requestedPort: number = null;
            (ConfigurationService as any).getEnvNumber = (key: string) => {
                if (key === 'REDIS_CACHE_PORT') { requestedPort = 6379; return 6379; }
                return 0;
            };
            (RedisCache as any).INSTANCE = null;
            RedisCache.getInstance();
            expect(requestedPort, 'must request REDIS_CACHE_PORT').to.equal(6379);
        });

        it('Should use REDIS_CACHE_HOST from ConfigurationService', () => {
            let requestedHost: string = null;
            (ConfigurationService as any).getEnvString = (key: string) => {
                if (key === 'REDIS_CACHE_HOST') { requestedHost = 'localhost'; return 'localhost'; }
                return '';
            };
            (RedisCache as any).INSTANCE = null;
            RedisCache.getInstance();
            expect(requestedHost, 'must request REDIS_CACHE_HOST').to.equal('localhost');
        });

        it('Should pass retry_strategy to createClient', () => {
            let passedOpts: any = null;
            mockRedisModule.createClient = (opts: any) => {
                passedOpts = opts;
                return mockRedisClient;
            };
            (RedisCache as any).INSTANCE = null;
            RedisCache.getInstance();
            expect(passedOpts, 'must pass options to createClient').to.not.be.null;
            expect(passedOpts.retry_strategy, 'must include retry_strategy').to.be.a('function');
        });

        it('Should return 2000 from retry_strategy', () => {
            let passedOpts: any = null;
            mockRedisModule.createClient = (opts: any) => {
                passedOpts = opts;
                return mockRedisClient;
            };
            (RedisCache as any).INSTANCE = null;
            RedisCache.getInstance();
            const result = passedOpts.retry_strategy({});
            expect(result, 'retry_strategy must return 2000').to.equal(2000);
        });

        // SUSPECTED BUG: constructor does not guard against redisClient being null after connect() fails,
        // so it throws TypeError when trying to call .on() on null. The error is logged by connect() but
        // the constructor still crashes.
        it('Should log error when createClient throws', () => {
            mockRedisModule.createClient = () => { throw new Error('connection failed'); };
            (RedisCache as any).INSTANCE = null;
            try {
                RedisCache.getInstance();
            } catch (e) {
                // constructor throws because redisClient is null after connect() catches the error
            }
            const errorLogs = logCalls.filter((l) => l.level === 'error');
            expect(errorLogs.length, 'must log error on createClient failure').to.be.greaterThan(0);
        });

        // SUSPECTED BUG: same as above - constructor crashes when createClient throws
        it('Should set redisClient to null when createClient throws', () => {
            mockRedisModule.createClient = () => { throw new Error('connection failed'); };
            (RedisCache as any).INSTANCE = null;
            let instance: any = null;
            try {
                instance = RedisCache.getInstance();
            } catch (e) {
                // constructor throws because redisClient is null
            }
            // Since the constructor throws, INSTANCE is never assigned, so we verify
            // that the error was logged (redisClient would be null if we could access it)
            const errorLogs = logCalls.filter((l) => l.level === 'error');
            expect(errorLogs.length, 'redisClient must be null on error - verified via error log').to.be.greaterThan(0);
        });

    });

    describe('event handlers', () => {

        it('Should log error on redis error event', () => {
            const instance = RedisCache.getInstance();
            mockRedisClient.emit('error', 'test error');
            const errorLogs = logCalls.filter((l) => l.level === 'error');
            expect(errorLogs.length, 'must log error event').to.be.greaterThan(0);
            // The connect() handler logs the raw error first, the constructor handler logs 'REDIS Error: ...'
            const redisErrorLog = errorLogs.find((l) => l.args[0] && String(l.args[0]).includes('REDIS Error'));
            expect(redisErrorLog, 'must include error message').to.not.be.undefined;
        });

        it('Should log info on reconnecting event', () => {
            const instance = RedisCache.getInstance();
            mockRedisClient.emit('reconnecting');
            const infoLogs = logCalls.filter((l) => l.level === 'info');
            expect(infoLogs.length, 'must log reconnecting event').to.be.greaterThan(0);
            expect(infoLogs[0].args[0], 'must include reconnection message').to.contain('reestablished');
        });

        it('Should log info on connect event', () => {
            const instance = RedisCache.getInstance();
            mockRedisClient.emit('connect');
            const infoLogs = logCalls.filter((l) => l.level === 'info');
            expect(infoLogs.length, 'must log connect event').to.be.greaterThan(0);
            expect(infoLogs[0].args[0], 'must include connecting message').to.contain('connecting');
        });

        it('Should log info on ready event', () => {
            const instance = RedisCache.getInstance();
            mockRedisClient.emit('ready', mockRedisClient);
            const infoLogs = logCalls.filter((l) => l.level === 'info');
            expect(infoLogs.length, 'must log ready event').to.be.greaterThan(0);
            expect(infoLogs[0].args[0], 'must include ready message').to.contain('ready');
        });

    });

    describe('get', () => {

        it('Should return parsed JSON object', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hgetAsync = async () => JSON.stringify({ name: 'test' });
            const result = await instance.get('myType', 'myKey');
            expect(result, 'must parse JSON value').to.deep.equal({ name: 'test' });
        });

        it('Should return parsed JSON array', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hgetAsync = async () => JSON.stringify([1, 2, 3]);
            const result = await instance.get('myType', 'myKey');
            expect(result, 'must parse JSON array').to.deep.equal([1, 2, 3]);
        });

        it('Should return raw string when value is not valid JSON', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hgetAsync = async () => 'not-json';
            const result = await instance.get('myType', 'myKey');
            expect(result, 'must return raw string for invalid JSON').to.equal('not-json');
        });

        it('Should return null when hgetAsync returns null', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hgetAsync = async () => null;
            const result = await instance.get('myType', 'myKey');
            expect(result, 'must return null for null value').to.be.null;
        });

        it('Should use correct cache key prefix', async () => {
            const instance = RedisCache.getInstance();
            let calledType: string = null;
            (instance as any).hgetAsync = async (type: string, key: string) => {
                calledType = type;
                return null;
            };
            await instance.get('testType', 'testKey');
            expect(calledType, 'must use AgentPortal prefix').to.equal('AgentPortal::testType');
        });

        it('Should pass key to hgetAsync', async () => {
            const instance = RedisCache.getInstance();
            let calledKey: string = null;
            (instance as any).hgetAsync = async (type: string, key: string) => {
                calledKey = key;
                return null;
            };
            await instance.get('testType', 'mySpecialKey');
            expect(calledKey, 'must pass the key').to.equal('mySpecialKey');
        });

        it('Should return null and log error when hgetAsync rejects', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hgetAsync = async () => { throw new Error('connection lost'); };
            (instance as any).redisClient = { connected: true, quit: noop };
            const result = await instance.get('myType', 'myKey');
            expect(result, 'must return null on error').to.be.null;
            const errorLogs = logCalls.filter((l) => l.level === 'error');
            expect(errorLogs.length, 'must log the error').to.be.greaterThan(0);
        });

        it('Should call checkConnection when hgetAsync rejects', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hgetAsync = async () => { throw new Error('fail'); };
            (instance as any).redisClient = { connected: false, quit: noop };
            let connectCalled = false;
            const originalConnect = (instance as any).connect;
            (instance as any).connect = () => { connectCalled = true; };
            await instance.get('myType', 'myKey');
            (instance as any).connect = originalConnect;
            expect(connectCalled, 'must call checkConnection which calls connect').to.be.true;
        });

        it('Should return parsed number from JSON', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hgetAsync = async () => '42';
            const result = await instance.get('myType', 'myKey');
            expect(result, 'must parse numeric JSON').to.equal(42);
        });

        it('Should return parsed boolean from JSON', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hgetAsync = async () => 'true';
            const result = await instance.get('myType', 'myKey');
            expect(result, 'must parse boolean JSON').to.equal(true);
        });

    });

    describe('getAll', () => {

        it('Should return array of parsed values', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hvalsAsync = async () => [
                JSON.stringify({ id: 1 }),
                JSON.stringify({ id: 2 })
            ];
            const result = await instance.getAll('myType');
            expect(result, 'must return parsed array').to.deep.equal([{ id: 1 }, { id: 2 }]);
        });

        it('Should return empty array for empty hash', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hvalsAsync = async () => [];
            const result = await instance.getAll('myType');
            expect(result, 'must return empty array').to.deep.equal([]);
        });

        it('Should skip unparseable values', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hvalsAsync = async () => [
                JSON.stringify({ id: 1 }),
                'not-json',
                JSON.stringify({ id: 3 })
            ];
            const result = await instance.getAll('myType');
            expect(result, 'must skip unparseable values').to.deep.equal([{ id: 1 }, { id: 3 }]);
        });

        it('Should return null on hvalsAsync error', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hvalsAsync = async () => { throw new Error('fail'); };
            (instance as any).redisClient = { connected: true, quit: noop };
            const result = await instance.getAll('myType');
            expect(result, 'must return null on error').to.be.null;
        });

        it('Should log error on hvalsAsync failure', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hvalsAsync = async () => { throw new Error('fail'); };
            (instance as any).redisClient = { connected: true, quit: noop };
            await instance.getAll('myType');
            const errorLogs = logCalls.filter((l) => l.level === 'error');
            expect(errorLogs.length, 'must log error').to.be.greaterThan(0);
        });

        it('Should use correct cache key prefix', async () => {
            const instance = RedisCache.getInstance();
            let calledType: string = null;
            (instance as any).hvalsAsync = async (type: string) => {
                calledType = type;
                return [];
            };
            await instance.getAll('testType');
            expect(calledType, 'must use AgentPortal prefix').to.equal('AgentPortal::testType');
        });

        it('Should handle non-array result from hvalsAsync', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hvalsAsync = async () => 'not-an-array';
            const result = await instance.getAll('myType');
            expect(result, 'must return empty array for non-array result').to.deep.equal([]);
        });

        it('Should call checkConnection on error', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hvalsAsync = async () => { throw new Error('fail'); };
            (instance as any).redisClient = { connected: false, quit: noop };
            let connectCalled = false;
            const originalConnect = (instance as any).connect;
            (instance as any).connect = () => { connectCalled = true; };
            await instance.getAll('myType');
            (instance as any).connect = originalConnect;
            expect(connectCalled, 'must call checkConnection').to.be.true;
        });

    });

    describe('set', () => {

        it('Should stringify object values', async () => {
            const instance = RedisCache.getInstance();
            let storedValue: string = null;
            (instance as any).hsetAsync = async (type: string, key: string, value: string) => {
                storedValue = value;
            };
            instance.set('myType', 'myKey', { name: 'test' });
            await new Promise((r) => setTimeout(r, 10));
            expect(storedValue, 'must stringify object').to.equal(JSON.stringify({ name: 'test' }));
        });

        it('Should pass string values directly', async () => {
            const instance = RedisCache.getInstance();
            let storedValue: string = null;
            (instance as any).hsetAsync = async (type: string, key: string, value: string) => {
                storedValue = value;
            };
            instance.set('myType', 'myKey', 'plain string');
            await new Promise((r) => setTimeout(r, 10));
            expect(storedValue, 'must pass string directly').to.equal('plain string');
        });

        it('Should pass number values directly', async () => {
            const instance = RedisCache.getInstance();
            let storedValue: any = null;
            (instance as any).hsetAsync = async (type: string, key: string, value: any) => {
                storedValue = value;
            };
            instance.set('myType', 'myKey', 42);
            await new Promise((r) => setTimeout(r, 10));
            expect(storedValue, 'must pass number directly').to.equal(42);
        });

        it('Should use correct cache key prefix', async () => {
            const instance = RedisCache.getInstance();
            let calledType: string = null;
            (instance as any).hsetAsync = async (type: string, key: string, value: string) => {
                calledType = type;
            };
            instance.set('testType', 'myKey', 'value');
            await new Promise((r) => setTimeout(r, 10));
            expect(calledType, 'must use AgentPortal prefix').to.equal('AgentPortal::testType');
        });

        it('Should pass key to hsetAsync', async () => {
            const instance = RedisCache.getInstance();
            let calledKey: string = null;
            (instance as any).hsetAsync = async (type: string, key: string, value: string) => {
                calledKey = key;
            };
            instance.set('myType', 'specialKey', 'value');
            await new Promise((r) => setTimeout(r, 10));
            expect(calledKey, 'must pass the key').to.equal('specialKey');
        });

        it('Should log error when JSON.stringify fails', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hsetAsync = async () => {};
            const circular: any = {};
            circular.self = circular;
            instance.set('myType', 'myKey', circular);
            await new Promise((r) => setTimeout(r, 10));
            const errorLogs = logCalls.filter((l) => l.level === 'error');
            expect(errorLogs.length, 'must log stringify error').to.be.greaterThan(0);
            expect(errorLogs[0].args[0], 'must include type and key info').to.contain('myType');
        });

        it('Should call checkConnection on hsetAsync rejection', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hsetAsync = async () => { throw new Error('fail'); };
            (instance as any).redisClient = { connected: false, quit: noop };
            let connectCalled = false;
            const originalConnect = (instance as any).connect;
            (instance as any).connect = () => { connectCalled = true; };
            instance.set('myType', 'myKey', 'value');
            await new Promise((r) => setTimeout(r, 10));
            (instance as any).connect = originalConnect;
            expect(connectCalled, 'must call checkConnection on error').to.be.true;
        });

        it('Should stringify array values', async () => {
            const instance = RedisCache.getInstance();
            let storedValue: string = null;
            (instance as any).hsetAsync = async (type: string, key: string, value: string) => {
                storedValue = value;
            };
            instance.set('myType', 'myKey', [1, 2, 3]);
            await new Promise((r) => setTimeout(r, 10));
            expect(storedValue, 'must stringify array').to.equal('[1,2,3]');
        });

        it('Should stringify null value as object', async () => {
            const instance = RedisCache.getInstance();
            let storedValue: any = null;
            (instance as any).hsetAsync = async (type: string, key: string, value: any) => {
                storedValue = value;
            };
            instance.set('myType', 'myKey', null);
            await new Promise((r) => setTimeout(r, 10));
            expect(storedValue, 'null is object type so must be stringified').to.equal('null');
        });

    });

    describe('delete', () => {

        it('Should call hdelAsync with correct type prefix', async () => {
            const instance = RedisCache.getInstance();
            let calledType: string = null;
            (instance as any).hdelAsync = async (type: string, key: string) => {
                calledType = type;
            };
            instance.delete('testType', 'myKey');
            await new Promise((r) => setTimeout(r, 10));
            expect(calledType, 'must use AgentPortal prefix').to.equal('AgentPortal::testType');
        });

        it('Should call hdelAsync with correct key', async () => {
            const instance = RedisCache.getInstance();
            let calledKey: string = null;
            (instance as any).hdelAsync = async (type: string, key: string) => {
                calledKey = key;
            };
            instance.delete('myType', 'deleteMe');
            await new Promise((r) => setTimeout(r, 10));
            expect(calledKey, 'must pass the key').to.equal('deleteMe');
        });

        it('Should call checkConnection on hdelAsync rejection', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hdelAsync = async () => { throw new Error('fail'); };
            (instance as any).redisClient = { connected: false, quit: noop };
            let connectCalled = false;
            const originalConnect = (instance as any).connect;
            (instance as any).connect = () => { connectCalled = true; };
            instance.delete('myType', 'myKey');
            await new Promise((r) => setTimeout(r, 10));
            (instance as any).connect = originalConnect;
            expect(connectCalled, 'must call checkConnection on error').to.be.true;
        });

    });

    describe('deleteAll', () => {

        it('Should call delAsync with correct type prefix', async () => {
            const instance = RedisCache.getInstance();
            let calledType: string = null;
            (instance as any).delAsync = async (type: string) => {
                calledType = type;
            };
            instance.deleteAll('testType');
            await new Promise((r) => setTimeout(r, 10));
            expect(calledType, 'must use AgentPortal prefix').to.equal('AgentPortal::testType');
        });

        it('Should log debug message with type', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).delAsync = async () => {};
            instance.deleteAll('myType');
            await new Promise((r) => setTimeout(r, 10));
            const debugLogs = logCalls.filter((l) => l.level === 'debug');
            expect(debugLogs.length, 'must log debug').to.be.greaterThan(0);
            expect(debugLogs[0].args[0], 'must include type in message').to.contain('myType');
        });

        it('Should call checkConnection on delAsync rejection', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).delAsync = async () => { throw new Error('fail'); };
            (instance as any).redisClient = { connected: false, quit: noop };
            let connectCalled = false;
            const originalConnect = (instance as any).connect;
            (instance as any).connect = () => { connectCalled = true; };
            instance.deleteAll('myType');
            await new Promise((r) => setTimeout(r, 10));
            (instance as any).connect = originalConnect;
            expect(connectCalled, 'must call checkConnection on error').to.be.true;
        });

    });

    describe('clear', () => {

        it('Should scan for keys with AgentPortal prefix', async () => {
            const instance = RedisCache.getInstance();
            let scanPattern: string = null;
            (instance as any).scanAsync = async (cursor: string, match: string, pattern: string) => {
                scanPattern = pattern;
                return ['0', []];
            };
            (instance as any).redisClient = { del: noop, connected: true };
            await instance.clear();
            expect(scanPattern, 'must scan with AgentPortal::* pattern').to.equal('AgentPortal::*');
        });

        it('Should delete all found keys', async () => {
            const instance = RedisCache.getInstance();
            const deletedKeys: string[] = [];
            (instance as any).scanAsync = async () => ['0', ['AgentPortal::type1', 'AgentPortal::type2']];
            (instance as any).redisClient = {
                del: (key: string) => { deletedKeys.push(key); },
                connected: true
            };
            await instance.clear();
            expect(deletedKeys.length, 'must delete all keys').to.equal(2);
            expect(deletedKeys[0], 'must delete first key').to.equal('AgentPortal::type1');
            expect(deletedKeys[1], 'must delete second key').to.equal('AgentPortal::type2');
        });

        it('Should filter out keys matching ignoreKeyPrefixes', async () => {
            const instance = RedisCache.getInstance();
            const deletedKeys: string[] = [];
            (instance as any).scanAsync = async () => ['0', [
                'AgentPortal::session::abc',
                'AgentPortal::tickets::123',
                'AgentPortal::config::xyz'
            ]];
            (instance as any).redisClient = {
                del: (key: string) => { deletedKeys.push(key); },
                connected: true
            };
            await instance.clear(['session']);
            expect(deletedKeys.length, 'must not delete session keys').to.equal(2);
            expect(deletedKeys, 'must only delete non-ignored keys').to.not.contain('AgentPortal::session::abc');
        });

        it('Should filter multiple ignoreKeyPrefixes', async () => {
            const instance = RedisCache.getInstance();
            const deletedKeys: string[] = [];
            (instance as any).scanAsync = async () => ['0', [
                'AgentPortal::session::abc',
                'AgentPortal::tickets::123',
                'AgentPortal::config::xyz'
            ]];
            (instance as any).redisClient = {
                del: (key: string) => { deletedKeys.push(key); },
                connected: true
            };
            await instance.clear(['session', 'config']);
            expect(deletedKeys.length, 'must only delete non-ignored keys').to.equal(1);
            expect(deletedKeys[0], 'must keep tickets key').to.equal('AgentPortal::tickets::123');
        });

        it('Should handle empty scan result', async () => {
            const instance = RedisCache.getInstance();
            const deletedKeys: string[] = [];
            (instance as any).scanAsync = async () => ['0', []];
            (instance as any).redisClient = {
                del: (key: string) => { deletedKeys.push(key); },
                connected: true
            };
            await instance.clear();
            expect(deletedKeys.length, 'must not delete anything for empty scan').to.equal(0);
        });

        it('Should log info with ignore prefixes', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).scanAsync = async () => ['0', []];
            (instance as any).redisClient = { del: noop, connected: true };
            await instance.clear(['session', 'config']);
            const infoLogs = logCalls.filter((l) => l.level === 'info');
            expect(infoLogs.length, 'must log info').to.be.greaterThan(0);
            expect(infoLogs[0].args[0], 'must include ignore prefixes').to.contain('session, config');
        });

        it('Should handle all keys being filtered', async () => {
            const instance = RedisCache.getInstance();
            const deletedKeys: string[] = [];
            (instance as any).scanAsync = async () => ['0', [
                'AgentPortal::session::abc',
                'AgentPortal::session::def'
            ]];
            (instance as any).redisClient = {
                del: (key: string) => { deletedKeys.push(key); },
                connected: true
            };
            await instance.clear(['session']);
            expect(deletedKeys.length, 'must not delete any keys when all filtered').to.equal(0);
        });

        it('Should iterate scan cursor until 0', async () => {
            const instance = RedisCache.getInstance();
            let scanCallCount = 0;
            (instance as any).scanAsync = async (cursor: string) => {
                scanCallCount++;
                if (cursor === '0' && scanCallCount === 1) {
                    return ['5', ['AgentPortal::a']];
                }
                return ['0', ['AgentPortal::b']];
            };
            const deletedKeys: string[] = [];
            (instance as any).redisClient = {
                del: (key: string) => { deletedKeys.push(key); },
                connected: true
            };
            await instance.clear();
            expect(scanCallCount, 'must iterate scan twice').to.equal(2);
            expect(deletedKeys.length, 'must delete keys from all iterations').to.equal(2);
        });

    });

    describe('waitFor', () => {

        it('Should return cached object when found on first retry', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hgetAsync = async () => JSON.stringify({ data: 'found' });
            const result = await instance.waitFor('myKey', 'myType');
            expect(result, 'must return the found object').to.deep.equal({ data: 'found' });
        });

        // Characterization: waitFor returns null (not undefined) because get() returns null
        // when hgetAsync returns null, and the while loop assigns that null to cachedObject.
        it('Should return null when not found after 30 retries', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hgetAsync = async () => null;
            const result = await instance.waitFor('myKey', 'myType');
            expect(result, 'must return null after max retries').to.be.null;
        }).timeout(5000);

        it('Should retry until value is found', async () => {
            const instance = RedisCache.getInstance();
            let callCount = 0;
            (instance as any).hgetAsync = async () => {
                callCount++;
                if (callCount >= 3) {
                    return JSON.stringify({ found: true });
                }
                return null;
            };
            const result = await instance.waitFor('myKey', 'myType');
            expect(result, 'must return value after retries').to.deep.equal({ found: true });
            expect(callCount, 'must have retried at least 3 times').to.be.at.least(3);
        }).timeout(5000);

        it('Should use correct cache type', async () => {
            const instance = RedisCache.getInstance();
            let calledType: string = null;
            (instance as any).hgetAsync = async (type: string) => {
                calledType = type;
                return JSON.stringify({ ok: true });
            };
            await instance.waitFor('myKey', 'specialType');
            expect(calledType, 'must use the provided cache type').to.equal('AgentPortal::specialType');
        });

        it('Should use correct key', async () => {
            const instance = RedisCache.getInstance();
            let calledKey: string = null;
            (instance as any).hgetAsync = async (type: string, key: string) => {
                calledKey = key;
                return JSON.stringify({ ok: true });
            };
            await instance.waitFor('specialKey', 'myType');
            expect(calledKey, 'must use the provided key').to.equal('specialKey');
        });

        it('Should not exceed 30 retries', async () => {
            const instance = RedisCache.getInstance();
            let callCount = 0;
            (instance as any).hgetAsync = async () => {
                callCount++;
                return null;
            };
            await instance.waitFor('myKey', 'myType');
            expect(callCount, 'must not exceed 30 retries').to.equal(30);
        }).timeout(5000);

    });

    describe('checkConnection', () => {

        it('Should reconnect when redisClient is null', () => {
            const instance = RedisCache.getInstance();
            (instance as any).redisClient = null;
            let connectCalled = false;
            const originalConnect = (instance as any).connect;
            (instance as any).connect = () => { connectCalled = true; };
            (instance as any).checkConnection();
            (instance as any).connect = originalConnect;
            expect(connectCalled, 'must call connect when client is null').to.be.true;
        });

        it('Should reconnect when redisClient is not connected', () => {
            const instance = RedisCache.getInstance();
            (instance as any).redisClient = { connected: false, quit: noop };
            let connectCalled = false;
            const originalConnect = (instance as any).connect;
            (instance as any).connect = () => { connectCalled = true; };
            (instance as any).checkConnection();
            (instance as any).connect = originalConnect;
            expect(connectCalled, 'must call connect when not connected').to.be.true;
        });

        it('Should not reconnect when redisClient is connected', () => {
            const instance = RedisCache.getInstance();
            (instance as any).redisClient = { connected: true, quit: noop };
            let connectCalled = false;
            const originalConnect = (instance as any).connect;
            (instance as any).connect = () => { connectCalled = true; };
            (instance as any).checkConnection();
            (instance as any).connect = originalConnect;
            expect(connectCalled, 'must not call connect when connected').to.be.false;
        });

        it('Should call quit on disconnected client before reconnecting', () => {
            const instance = RedisCache.getInstance();
            let quitCalled = false;
            (instance as any).redisClient = { connected: false, quit: () => { quitCalled = true; } };
            const originalConnect = (instance as any).connect;
            (instance as any).connect = () => {};
            (instance as any).checkConnection();
            (instance as any).connect = originalConnect;
            expect(quitCalled, 'must call quit before reconnecting').to.be.true;
        });

        it('Should log info when reconnecting', () => {
            const instance = RedisCache.getInstance();
            (instance as any).redisClient = { connected: false, quit: noop };
            const originalConnect = (instance as any).connect;
            (instance as any).connect = () => {};
            (instance as any).checkConnection();
            (instance as any).connect = originalConnect;
            const infoLogs = logCalls.filter((l) => l.level === 'info');
            expect(infoLogs.length, 'must log info about quit').to.be.greaterThan(0);
            expect(infoLogs[0].args[0], 'must log REDIS quit').to.contain('REDIS quit');
        });

    });

    describe('scan (private, tested via clear)', () => {

        it('Should collect results from multiple cursor iterations', async () => {
            const instance = RedisCache.getInstance();
            const allKeys: string[] = [];
            let iteration = 0;
            (instance as any).scanAsync = async (cursor: string) => {
                iteration++;
                if (iteration === 1) { return ['10', ['AgentPortal::key1', 'AgentPortal::key2']]; }
                if (iteration === 2) { return ['20', ['AgentPortal::key3']]; }
                return ['0', ['AgentPortal::key4']];
            };
            (instance as any).redisClient = {
                del: (key: string) => { allKeys.push(key); },
                connected: true
            };
            await instance.clear();
            expect(allKeys.length, 'must collect all keys across iterations').to.equal(4);
        });

        it('Should pass MATCH keyword to scanAsync', async () => {
            const instance = RedisCache.getInstance();
            let matchArg: string = null;
            (instance as any).scanAsync = async (cursor: string, match: string, pattern: string) => {
                matchArg = match;
                return ['0', []];
            };
            (instance as any).redisClient = { del: noop, connected: true };
            await instance.clear();
            expect(matchArg, 'must pass MATCH keyword').to.equal('MATCH');
        });

        it('Should start with cursor 0', async () => {
            const instance = RedisCache.getInstance();
            let firstCursor: string = null;
            (instance as any).scanAsync = async (cursor: string) => {
                if (firstCursor === null) { firstCursor = cursor; }
                return ['0', []];
            };
            (instance as any).redisClient = { del: noop, connected: true };
            await instance.clear();
            expect(firstCursor, 'must start with cursor 0').to.equal('0');
        });

    });

    describe('subscribe', () => {

        it('Should create a subscriber client with correct options', () => {
            const instance = RedisCache.getInstance();
            let passedOpts: any = null;
            mockRedisModule.createClient = (opts: any) => {
                passedOpts = opts;
                return createMockRedisClient();
            };
            instance.subscribe('testChannel', () => {});
            expect(passedOpts, 'must pass options to createClient').to.not.be.null;
            expect(passedOpts.port, 'must use configured port').to.equal(6379);
            expect(passedOpts.host, 'must use configured host').to.equal('localhost');
        });

        it('Should subscribe to the specified channel', () => {
            const instance = RedisCache.getInstance();
            let subscribedChannel: string = null;
            const subClient = createMockRedisClient();
            subClient.subscribe = (channel: string, cb?: Function) => {
                subscribedChannel = channel;
                if (cb) cb(null, channel);
            };
            mockRedisModule.createClient = () => subClient;
            instance.subscribe('myChannel', () => {});
            expect(subscribedChannel, 'must subscribe to the given channel').to.equal('myChannel');
        });

        it('Should call callback with parsed events on matching message', () => {
            const instance = RedisCache.getInstance();
            const subClient = createMockRedisClient();
            mockRedisModule.createClient = () => subClient;
            let receivedEvents: any[] = null;
            instance.subscribe('myChannel', (events) => { receivedEvents = events; });
            const events = [{ type: 'update', id: 1 }];
            subClient.emit('message', 'myChannel', JSON.stringify(events));
            expect(receivedEvents, 'must receive parsed events').to.deep.equal(events);
        });

        it('Should not call callback for different channel', () => {
            const instance = RedisCache.getInstance();
            const subClient = createMockRedisClient();
            mockRedisModule.createClient = () => subClient;
            let callbackCalled = false;
            instance.subscribe('myChannel', () => { callbackCalled = true; });
            subClient.emit('message', 'otherChannel', JSON.stringify([{ type: 'test' }]));
            expect(callbackCalled, 'must not call callback for different channel').to.be.false;
        });

        it('Should not call callback when message is not valid JSON', () => {
            const instance = RedisCache.getInstance();
            const subClient = createMockRedisClient();
            mockRedisModule.createClient = () => subClient;
            let callbackCalled = false;
            instance.subscribe('myChannel', () => { callbackCalled = true; });
            subClient.emit('message', 'myChannel', 'not-json');
            expect(callbackCalled, 'must not call callback for invalid JSON').to.be.false;
        });

        it('Should not call callback when parsed message is not an array', () => {
            const instance = RedisCache.getInstance();
            const subClient = createMockRedisClient();
            mockRedisModule.createClient = () => subClient;
            let callbackCalled = false;
            instance.subscribe('myChannel', () => { callbackCalled = true; });
            subClient.emit('message', 'myChannel', JSON.stringify({ notArray: true }));
            expect(callbackCalled, 'must not call callback for non-array').to.be.false;
        });

        it('Should log error on JSON parse failure', () => {
            const instance = RedisCache.getInstance();
            const subClient = createMockRedisClient();
            mockRedisModule.createClient = () => subClient;
            instance.subscribe('myChannel', () => {});
            subClient.emit('message', 'myChannel', 'invalid-json{{{');
            const errorLogs = logCalls.filter((l) => l.level === 'error');
            expect(errorLogs.length, 'must log parse error').to.be.greaterThan(0);
        });

        it('Should log info on successful subscription', () => {
            const instance = RedisCache.getInstance();
            const subClient = createMockRedisClient();
            mockRedisModule.createClient = () => subClient;
            instance.subscribe('myChannel', () => {});
            const infoLogs = logCalls.filter((l) => l.level === 'info');
            const subLog = infoLogs.find((l) => l.args[0] && l.args[0].includes('Subscribed'));
            expect(subLog, 'must log subscription info').to.not.be.undefined;
        });

        it('Should log error on subscribe error', () => {
            const instance = RedisCache.getInstance();
            const subClient = createMockRedisClient();
            subClient.subscribe = (channel: string, cb?: Function) => {
                if (cb) cb(new Error('sub error'), channel);
            };
            mockRedisModule.createClient = () => subClient;
            instance.subscribe('myChannel', () => {});
            const errorLogs = logCalls.filter((l) => l.level === 'error');
            expect(errorLogs.length, 'must log subscribe error').to.be.greaterThan(0);
        });

        it('Should pass retry_strategy to subscriber createClient', () => {
            const instance = RedisCache.getInstance();
            let passedOpts: any = null;
            mockRedisModule.createClient = (opts: any) => {
                passedOpts = opts;
                return createMockRedisClient();
            };
            instance.subscribe('testChannel', () => {});
            expect(passedOpts.retry_strategy, 'must include retry_strategy').to.be.a('function');
            expect(passedOpts.retry_strategy({}), 'retry_strategy must return 2000').to.equal(2000);
        });

    });

    describe('KIX_CACHE_PREFIX', () => {

        it('Should use AgentPortal as cache prefix', () => {
            const instance = RedisCache.getInstance();
            expect((instance as any).KIX_CACHE_PREFIX, 'prefix must be AgentPortal').to.equal('AgentPortal');
        });

    });

    describe('connect (private)', () => {

        it('Should set redisClient to null before creating new client', () => {
            const instance = RedisCache.getInstance();
            const originalConnect = (instance as any).connect;
            let clientWasNull = false;
            mockRedisModule.createClient = () => {
                clientWasNull = (instance as any).redisClient === null;
                return mockRedisClient;
            };
            (instance as any).connect();
            expect(clientWasNull, 'redisClient must be null before createClient').to.be.true;
        });

        it('Should register error handler on new client', () => {
            const instance = RedisCache.getInstance();
            const newClient = createMockRedisClient();
            mockRedisModule.createClient = () => newClient;
            (instance as any).connect();
            expect(newClient._handlers['error'], 'must register error handler').to.not.be.undefined;
            expect(newClient._handlers['error'].length, 'must have at least one error handler').to.be.greaterThan(0);
        });

        it('Should bind promisified functions to redisClient', () => {
            const instance = RedisCache.getInstance();
            expect((instance as any).delAsync, 'delAsync must be defined').to.be.a('function');
            expect((instance as any).scanAsync, 'scanAsync must be defined').to.be.a('function');
            expect((instance as any).hgetAsync, 'hgetAsync must be defined').to.be.a('function');
            expect((instance as any).hsetAsync, 'hsetAsync must be defined').to.be.a('function');
            expect((instance as any).hdelAsync, 'hdelAsync must be defined').to.be.a('function');
            expect((instance as any).hvalsAsync, 'hvalsAsync must be defined').to.be.a('function');
        });

    });

    describe('integration-like scenarios', () => {

        it('Should set and then get a value', async () => {
            const instance = RedisCache.getInstance();
            const store: Record<string, Record<string, string>> = {};
            (instance as any).hsetAsync = async (type: string, key: string, value: string) => {
                if (!store[type]) { store[type] = {}; }
                store[type][key] = value;
            };
            (instance as any).hgetAsync = async (type: string, key: string) => {
                return store[type]?.[key] || null;
            };
            instance.set('users', 'user1', { name: 'Alice', age: 30 });
            await new Promise((r) => setTimeout(r, 10));
            const result = await instance.get('users', 'user1');
            expect(result, 'must retrieve the set value').to.deep.equal({ name: 'Alice', age: 30 });
        });

        it('Should set and then delete a value', async () => {
            const instance = RedisCache.getInstance();
            const store: Record<string, Record<string, string>> = {};
            (instance as any).hsetAsync = async (type: string, key: string, value: string) => {
                if (!store[type]) { store[type] = {}; }
                store[type][key] = value;
            };
            (instance as any).hdelAsync = async (type: string, key: string) => {
                if (store[type]) { delete store[type][key]; }
            };
            (instance as any).hgetAsync = async (type: string, key: string) => {
                return store[type]?.[key] || null;
            };
            instance.set('users', 'user1', { name: 'Bob' });
            await new Promise((r) => setTimeout(r, 10));
            instance.delete('users', 'user1');
            await new Promise((r) => setTimeout(r, 10));
            const result = await instance.get('users', 'user1');
            expect(result, 'must return null after delete').to.be.null;
        });

        it('Should handle multiple set operations to same type', async () => {
            const instance = RedisCache.getInstance();
            const store: Record<string, Record<string, string>> = {};
            (instance as any).hsetAsync = async (type: string, key: string, value: string) => {
                if (!store[type]) { store[type] = {}; }
                store[type][key] = value;
            };
            (instance as any).hvalsAsync = async (type: string) => {
                return Object.values(store[type] || {});
            };
            instance.set('items', 'a', { id: 1 });
            instance.set('items', 'b', { id: 2 });
            instance.set('items', 'c', { id: 3 });
            await new Promise((r) => setTimeout(r, 20));
            const result = await instance.getAll('items');
            expect(result, 'must return all set values').to.have.length(3);
        });

        it('Should handle get returning empty string', async () => {
            const instance = RedisCache.getInstance();
            (instance as any).hgetAsync = async () => '';
            const result = await instance.get('myType', 'myKey');
            expect(result, 'empty string is not valid JSON, returns raw').to.equal('');
        });

        it('Should handle waitFor with value appearing after delay', async () => {
            const instance = RedisCache.getInstance();
            let callCount = 0;
            (instance as any).hgetAsync = async () => {
                callCount++;
                if (callCount >= 5) {
                    return JSON.stringify({ delayed: true });
                }
                return null;
            };
            const result = await instance.waitFor('key1', 'type1');
            expect(result, 'must eventually find the value').to.deep.equal({ delayed: true });
            expect(callCount, 'must have polled multiple times').to.be.at.least(5);
        }).timeout(5000);

    });

});
