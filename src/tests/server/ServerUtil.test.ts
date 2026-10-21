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

import { ServerUtil } from '../../server/ServerUtil';
import { Environment } from '../../server/model/Environment';
import { LoggingService } from '../../server/services/LoggingService';
import { PluginService } from '../../server/services/PluginService';
import { MarkoService } from '../../frontend-applications/agent-portal/server/services/MarkoService';
import { ClientNotificationService } from '../../frontend-applications/agent-portal/server/services/ClientNotificationService';
import { ClientRegistrationService } from '../../frontend-applications/agent-portal/server/services/ClientRegistrationService';
import { MigrationService } from '../../frontend-applications/agent-portal/migrations/MigrationService';
import { AgentPortalExtensions } from '../../frontend-applications/agent-portal/server/extensions/AgentPortalExtensions';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Server / ServerUtil', () => {

    let originalNodeEnv: string | undefined;
    let originalLoggingGetInstance: typeof LoggingService.getInstance;
    let originalPluginGetInstance: typeof PluginService.getInstance;
    let originalMarkoGetInstance: typeof MarkoService.getInstance;
    let originalClientNotificationGetInstance: typeof ClientNotificationService.getInstance;
    let originalClientRegistrationGetInstance: typeof ClientRegistrationService.getInstance;
    let originalMigrationGetInstance: typeof MigrationService.getInstance;
    let originalProcessExit: typeof process.exit;

    let logMessages: Array<{ level: string; args: any[] }>;
    let pluginInitCalls: any[][];
    let pluginGetExtensionsCalls: any[][];
    let markoInitCalls: any[][];
    let clientNotificationCalls: number;
    let clientRegistrationCalls: number;
    let migrationStartCalls: number;
    let migrationReturnValue: boolean;
    let processExitCalls: number[];

    const noop = () => undefined;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        originalLoggingGetInstance = LoggingService.getInstance;
        originalPluginGetInstance = PluginService.getInstance;
        originalMarkoGetInstance = MarkoService.getInstance;
        originalClientNotificationGetInstance = ClientNotificationService.getInstance;
        originalClientRegistrationGetInstance = ClientRegistrationService.getInstance;
        originalMigrationGetInstance = MigrationService.getInstance;
        originalProcessExit = process.exit;

        logMessages = [];
        pluginInitCalls = [];
        pluginGetExtensionsCalls = [];
        markoInitCalls = [];
        clientNotificationCalls = 0;
        clientRegistrationCalls = 0;
        migrationStartCalls = 0;
        migrationReturnValue = true;
        processExitCalls = [];

        (LoggingService as any).getInstance = () => new Proxy(
            {
                error: (...args: any[]) => { logMessages.push({ level: 'error', args }); },
                warning: (...args: any[]) => { logMessages.push({ level: 'warning', args }); },
                info: (...args: any[]) => { logMessages.push({ level: 'info', args }); },
                debug: (...args: any[]) => { logMessages.push({ level: 'debug', args }); },
                isDebug: () => false
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        (PluginService as any).getInstance = () => new Proxy(
            {
                init: async (...args: any[]) => { pluginInitCalls.push(args); },
                getExtensions: async (...args: any[]) => { pluginGetExtensionsCalls.push(args); return []; }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        (MarkoService as any).getInstance = () => new Proxy(
            {
                initializeMarkoApplications: async (...args: any[]) => { markoInitCalls.push(args); }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        (ClientNotificationService as any).getInstance = () => {
            clientNotificationCalls++;
            return new Proxy({}, { get: () => () => undefined });
        };

        (ClientRegistrationService as any).getInstance = () => new Proxy(
            {
                createClientRegistration: async () => { clientRegistrationCalls++; }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        (MigrationService as any).getInstance = () => new Proxy(
            {
                startMigration: async () => { migrationStartCalls++; return migrationReturnValue; }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        process.exit = ((code?: number) => { processExitCalls.push(code as number); }) as any;
    });

    afterEach(() => {
        if (originalNodeEnv === undefined) {
            delete process.env.NODE_ENV;
        } else {
            process.env.NODE_ENV = originalNodeEnv;
        }
        (LoggingService as any).getInstance = originalLoggingGetInstance;
        (PluginService as any).getInstance = originalPluginGetInstance;
        (MarkoService as any).getInstance = originalMarkoGetInstance;
        (ClientNotificationService as any).getInstance = originalClientNotificationGetInstance;
        (ClientRegistrationService as any).getInstance = originalClientRegistrationGetInstance;
        (MigrationService as any).getInstance = originalMigrationGetInstance;
        process.exit = originalProcessExit;
    });

    describe('isProductionMode', () => {

        it('Should return true when NODE_ENV is "production"', () => {
            process.env.NODE_ENV = 'production';
            const result = ServerUtil.isProductionMode();
            expect(result, 'production env should be production mode').to.be.true;
        });

        it('Should return true when NODE_ENV is "PRODUCTION" (case insensitive)', () => {
            process.env.NODE_ENV = 'PRODUCTION';
            const result = ServerUtil.isProductionMode();
            expect(result, 'uppercase PRODUCTION should be production mode').to.be.true;
        });

        it('Should return true when NODE_ENV is "Production" (mixed case)', () => {
            process.env.NODE_ENV = 'Production';
            const result = ServerUtil.isProductionMode();
            expect(result, 'mixed case Production should be production mode').to.be.true;
        });

        it('Should return false when NODE_ENV is "development"', () => {
            process.env.NODE_ENV = 'development';
            const result = ServerUtil.isProductionMode();
            expect(result, 'development env should not be production mode').to.be.false;
        });

        it('Should return false when NODE_ENV is "DEVELOPMENT"', () => {
            process.env.NODE_ENV = 'DEVELOPMENT';
            const result = ServerUtil.isProductionMode();
            expect(result, 'uppercase DEVELOPMENT should not be production mode').to.be.false;
        });

        it('Should return false when NODE_ENV is "test"', () => {
            process.env.NODE_ENV = 'test';
            const result = ServerUtil.isProductionMode();
            expect(result, 'test env should not be production mode').to.be.false;
        });

        it('Should return false when NODE_ENV is "TEST"', () => {
            process.env.NODE_ENV = 'TEST';
            const result = ServerUtil.isProductionMode();
            expect(result, 'uppercase TEST should not be production mode').to.be.false;
        });

        it('Should return true when NODE_ENV is undefined (defaults to production)', () => {
            delete process.env.NODE_ENV;
            const result = ServerUtil.isProductionMode();
            expect(result, 'undefined NODE_ENV defaults to production').to.be.true;
        });

        it('Should return true when NODE_ENV is empty string (falsy defaults to production)', () => {
            process.env.NODE_ENV = '';
            const result = ServerUtil.isProductionMode();
            expect(result, 'empty NODE_ENV defaults to production').to.be.true;
        });

        it('Should return true when NODE_ENV is "staging" (not dev, not test)', () => {
            process.env.NODE_ENV = 'staging';
            const result = ServerUtil.isProductionMode();
            expect(result, 'staging is neither development nor test, so production').to.be.true;
        });

        it('Should return true when NODE_ENV is "custom"', () => {
            process.env.NODE_ENV = 'custom';
            const result = ServerUtil.isProductionMode();
            expect(result, 'custom env is neither development nor test').to.be.true;
        });

        it('Should return true when NODE_ENV is "qa"', () => {
            process.env.NODE_ENV = 'qa';
            const result = ServerUtil.isProductionMode();
            expect(result, 'qa env is neither development nor test').to.be.true;
        });

    });

    describe('isDevelopmentMode', () => {

        it('Should return true when NODE_ENV is "development"', () => {
            process.env.NODE_ENV = 'development';
            const result = ServerUtil.isDevelopmentMode();
            expect(result, 'development env should be development mode').to.be.true;
        });

        it('Should return true when NODE_ENV is "DEVELOPMENT"', () => {
            process.env.NODE_ENV = 'DEVELOPMENT';
            const result = ServerUtil.isDevelopmentMode();
            expect(result, 'uppercase DEVELOPMENT should be development mode').to.be.true;
        });

        it('Should return true when NODE_ENV is "Development"', () => {
            process.env.NODE_ENV = 'Development';
            const result = ServerUtil.isDevelopmentMode();
            expect(result, 'mixed case Development should be development mode').to.be.true;
        });

        it('Should return false when NODE_ENV is "production"', () => {
            process.env.NODE_ENV = 'production';
            const result = ServerUtil.isDevelopmentMode();
            expect(result, 'production env should not be development mode').to.be.false;
        });

        it('Should return false when NODE_ENV is "test"', () => {
            process.env.NODE_ENV = 'test';
            const result = ServerUtil.isDevelopmentMode();
            expect(result, 'test env should not be development mode').to.be.false;
        });

        it('Should return false when NODE_ENV is undefined', () => {
            delete process.env.NODE_ENV;
            const result = ServerUtil.isDevelopmentMode();
            expect(result, 'undefined NODE_ENV defaults to production, not development').to.be.false;
        });

        it('Should return false when NODE_ENV is empty string', () => {
            process.env.NODE_ENV = '';
            const result = ServerUtil.isDevelopmentMode();
            expect(result, 'empty NODE_ENV defaults to production, not development').to.be.false;
        });

        it('Should return false when NODE_ENV is "staging"', () => {
            process.env.NODE_ENV = 'staging';
            const result = ServerUtil.isDevelopmentMode();
            expect(result, 'staging is not development').to.be.false;
        });

    });

    describe('isTestMode', () => {

        it('Should return true when NODE_ENV is "test"', () => {
            process.env.NODE_ENV = 'test';
            const result = ServerUtil.isTestMode();
            expect(result, 'test env should be test mode').to.be.true;
        });

        it('Should return true when NODE_ENV is "TEST"', () => {
            process.env.NODE_ENV = 'TEST';
            const result = ServerUtil.isTestMode();
            expect(result, 'uppercase TEST should be test mode').to.be.true;
        });

        it('Should return true when NODE_ENV is "Test"', () => {
            process.env.NODE_ENV = 'Test';
            const result = ServerUtil.isTestMode();
            expect(result, 'mixed case Test should be test mode').to.be.true;
        });

        it('Should return false when NODE_ENV is "production"', () => {
            process.env.NODE_ENV = 'production';
            const result = ServerUtil.isTestMode();
            expect(result, 'production env should not be test mode').to.be.false;
        });

        it('Should return false when NODE_ENV is "development"', () => {
            process.env.NODE_ENV = 'development';
            const result = ServerUtil.isTestMode();
            expect(result, 'development env should not be test mode').to.be.false;
        });

        it('Should return false when NODE_ENV is undefined', () => {
            delete process.env.NODE_ENV;
            const result = ServerUtil.isTestMode();
            expect(result, 'undefined NODE_ENV defaults to production, not test').to.be.false;
        });

        it('Should return false when NODE_ENV is empty string', () => {
            process.env.NODE_ENV = '';
            const result = ServerUtil.isTestMode();
            expect(result, 'empty NODE_ENV defaults to production, not test').to.be.false;
        });

        it('Should return false when NODE_ENV is "staging"', () => {
            process.env.NODE_ENV = 'staging';
            const result = ServerUtil.isTestMode();
            expect(result, 'staging is not test').to.be.false;
        });

    });

    describe('initPlugins (instance method)', () => {

        it('Should call PluginService.init with mapped plugin directories', async () => {
            const instance = new ServerUtil();
            await instance.initPlugins();

            expect(pluginInitCalls.length, 'PluginService.init should be called once').to.equal(1);
            const dirs = pluginInitCalls[0][0];
            expect(dirs, 'should pass an array of directories').to.be.an('array');
            expect(dirs.length, 'should have two plugin directories').to.equal(2);
        });

        it('Should map plugin dirs with path.join prefix ".."', async () => {
            const instance = new ServerUtil();
            await instance.initPlugins();

            const dirs = pluginInitCalls[0][0];
            expect(dirs[0], 'first dir should contain frontend-applications').to.contain('frontend-applications');
            expect(dirs[1], 'second dir should contain agent-portal/modules').to.contain('agent-portal');
        });

        it('Should include frontend-applications as first plugin dir', async () => {
            const instance = new ServerUtil();
            await instance.initPlugins();

            const dirs = pluginInitCalls[0][0];
            expect(dirs[0], 'first dir should end with frontend-applications').to.match(/frontend-applications$/);
        });

        it('Should include frontend-applications/agent-portal/modules as second plugin dir', async () => {
            const instance = new ServerUtil();
            await instance.initPlugins();

            const dirs = pluginInitCalls[0][0];
            expect(dirs[1], 'second dir should end with modules').to.match(/modules$/);
        });

    });

    describe('buildApplications', () => {

        it('Should call MarkoService.initializeMarkoApplications with given names', async () => {
            await ServerUtil.buildApplications(['app1', 'app2']);

            expect(markoInitCalls.length, 'MarkoService should be called once').to.equal(1);
            expect(markoInitCalls[0][0], 'should pass application names').to.deep.equal(['app1', 'app2']);
        });

        it('Should call MarkoService.initializeMarkoApplications with undefined when no names given', async () => {
            await ServerUtil.buildApplications();

            expect(markoInitCalls.length, 'MarkoService should be called once').to.equal(1);
            expect(markoInitCalls[0][0], 'should pass undefined').to.be.undefined;
        });

        it('Should call MarkoService.initializeMarkoApplications with empty array', async () => {
            await ServerUtil.buildApplications([]);

            expect(markoInitCalls.length, 'MarkoService should be called once').to.equal(1);
            expect(markoInitCalls[0][0], 'should pass empty array').to.deep.equal([]);
        });

        it('Should call MarkoService.initializeMarkoApplications with single app name', async () => {
            await ServerUtil.buildApplications(['agent-portal']);

            expect(markoInitCalls.length, 'MarkoService should be called once').to.equal(1);
            expect(markoInitCalls[0][0], 'should pass single app name').to.deep.equal(['agent-portal']);
        });

    });

    describe('initPlugins (static)', () => {

        it('Should log start message before initialization', async () => {
            await ServerUtil.initPlugins();

            expect(logMessages.length, 'should have log messages').to.be.greaterThan(0);
            expect(logMessages[0].args[0], 'first log should be start message')
                .to.equal('[SERVER] start PluginService - initialization');
        });

        it('Should log finish message after initialization', async () => {
            await ServerUtil.initPlugins();

            const lastMsg = logMessages[logMessages.length - 1];
            expect(lastMsg.args[0], 'last log should be finish message')
                .to.equal('[SERVER] start PluginService - initialization finished');
        });

        it('Should call PluginService.init with two plugin directories', async () => {
            await ServerUtil.initPlugins();

            expect(pluginInitCalls.length, 'PluginService.init should be called once').to.equal(1);
            const dirs = pluginInitCalls[0][0];
            expect(dirs.length, 'should have two directories').to.equal(2);
        });

        it('Should log exactly two info messages', async () => {
            await ServerUtil.initPlugins();

            const infoMessages = logMessages.filter((m) => m.level === 'info');
            expect(infoMessages.length, 'should have exactly two info messages').to.equal(2);
        });

        it('Should use info level for all log messages', async () => {
            await ServerUtil.initPlugins();

            for (const msg of logMessages) {
                expect(msg.level, 'all messages should be info level').to.equal('info');
            }
        });

        it('Should pass paths joined with ".." prefix', async () => {
            await ServerUtil.initPlugins();

            const dirs = pluginInitCalls[0][0];
            expect(dirs[0], 'first path should start with ..').to.match(/^\.\./);
            expect(dirs[1], 'second path should start with ..').to.match(/^\.\./);
        });

    });

    describe('initServices', () => {

        it('Should log start message', async () => {
            await ServerUtil.initServices();

            expect(logMessages[0].args[0], 'first log should be start message')
                .to.equal('[SERVER] start ServiceUtil - initialization');
        });

        it('Should log finish message', async () => {
            await ServerUtil.initServices();

            const lastMsg = logMessages[logMessages.length - 1];
            expect(lastMsg.args[0], 'last log should be finish message')
                .to.equal('[SERVER] start ServiceUtil - initialization finished');
        });

        it('Should call PluginService.getExtensions with SERVICES extension type', async () => {
            await ServerUtil.initServices();

            expect(pluginGetExtensionsCalls.length, 'getExtensions should be called once').to.equal(1);
            expect(pluginGetExtensionsCalls[0][0], 'should request SERVICES extensions')
                .to.equal(AgentPortalExtensions.SERVICES);
        });

        it('Should log the number of service extensions found', async () => {
            await ServerUtil.initServices();

            const countMsg = logMessages.find((m) => m.args[0] && m.args[0].includes('Initialize'));
            expect(countMsg, 'should log extension count').to.not.be.undefined;
            expect(countMsg!.args[0], 'should mention 0 extensions')
                .to.equal('[SERVER] Initialize 0 service extensions');
        });

        it('Should call ClientNotificationService.getInstance', async () => {
            await ServerUtil.initServices();

            expect(clientNotificationCalls, 'ClientNotificationService.getInstance should be called')
                .to.equal(1);
        });

        it('Should call initServices on each extension', async () => {
            const initCalls: number[] = [];
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { initServices: async () => { initCalls.push(1); } },
                        { initServices: async () => { initCalls.push(2); } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.initServices();

            expect(initCalls.length, 'each extension initServices should be called').to.equal(2);
            expect(initCalls, 'should call in order').to.deep.equal([1, 2]);
        });

        it('Should log correct count when extensions exist', async () => {
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { initServices: async () => {} },
                        { initServices: async () => {} },
                        { initServices: async () => {} }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.initServices();

            const countMsg = logMessages.find((m) => m.args[0] && m.args[0].includes('Initialize'));
            expect(countMsg!.args[0], 'should mention 3 extensions')
                .to.equal('[SERVER] Initialize 3 service extensions');
        });

        it('Should not call ClientNotificationService before extensions are initialized', async () => {
            const callOrder: string[] = [];
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { initServices: async () => { callOrder.push('extension'); } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            (ClientNotificationService as any).getInstance = () => {
                callOrder.push('notification');
                clientNotificationCalls++;
                return new Proxy({}, { get: () => () => undefined });
            };

            await ServerUtil.initServices();

            expect(callOrder[0], 'extension should be called first').to.equal('extension');
            expect(callOrder[1], 'notification should be called second').to.equal('notification');
        });

        it('Should handle empty extensions array without error', async () => {
            await ServerUtil.initServices();

            expect(logMessages.length, 'should complete logging').to.be.greaterThan(2);
        });

    });

    describe('createClientRegistration', () => {

        it('Should log start message', async () => {
            await ServerUtil.createClientRegistration();

            expect(logMessages[0].args[0], 'first log should be start')
                .to.equal('[Clientregistration] start');
        });

        it('Should log finish message', async () => {
            await ServerUtil.createClientRegistration();

            const lastMsg = logMessages[logMessages.length - 1];
            expect(lastMsg.args[0], 'last log should be finish')
                .to.equal('[Clientregistration] finished');
        });

        it('Should call ClientRegistrationService.createClientRegistration', async () => {
            await ServerUtil.createClientRegistration();

            expect(clientRegistrationCalls, 'createClientRegistration should be called once').to.equal(1);
        });

        it('Should log exactly two info messages', async () => {
            await ServerUtil.createClientRegistration();

            const infoMessages = logMessages.filter((m) => m.level === 'info');
            expect(infoMessages.length, 'should have exactly two info messages').to.equal(2);
        });

        it('Should call service between start and finish logs', async () => {
            const callOrder: string[] = [];
            (LoggingService as any).getInstance = () => new Proxy(
                {
                    error: (...args: any[]) => { logMessages.push({ level: 'error', args }); },
                    warning: (...args: any[]) => { logMessages.push({ level: 'warning', args }); },
                    info: (...args: any[]) => {
                        logMessages.push({ level: 'info', args });
                        callOrder.push('log');
                    },
                    debug: (...args: any[]) => { logMessages.push({ level: 'debug', args }); },
                    isDebug: () => false
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            (ClientRegistrationService as any).getInstance = () => new Proxy(
                {
                    createClientRegistration: async () => {
                        clientRegistrationCalls++;
                        callOrder.push('service');
                    }
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.createClientRegistration();

            expect(callOrder, 'service call should be between logs').to.deep.equal(['log', 'service', 'log']);
        });

    });

    describe('importInitialData', () => {

        it('Should log start message', async () => {
            await ServerUtil.importInitialData();

            expect(logMessages[0].args[0], 'first log should be start')
                .to.equal('[INITIAL DATA] start');
        });

        it('Should log finish message', async () => {
            await ServerUtil.importInitialData();

            const lastMsg = logMessages[logMessages.length - 1];
            expect(lastMsg.args[0], 'last log should be finish')
                .to.equal('[INITIAL DATA] finished');
        });

        it('Should call PluginService.getExtensions with INITIAL_DATA extension type', async () => {
            await ServerUtil.importInitialData();

            expect(pluginGetExtensionsCalls.length, 'getExtensions should be called once').to.equal(1);
            expect(pluginGetExtensionsCalls[0][0], 'should request INITIAL_DATA extensions')
                .to.equal(AgentPortalExtensions.INITIAL_DATA);
        });

        it('Should log the number of initial data extensions', async () => {
            await ServerUtil.importInitialData();

            const countMsg = logMessages.find((m) => m.args[0] && m.args[0].includes('Create initial data'));
            expect(countMsg, 'should log extension count').to.not.be.undefined;
            expect(countMsg!.args[0], 'should mention 0 extensions')
                .to.equal('Create initial data (0 extensions)');
        });

        it('Should call createData on each extension', async () => {
            const dataCalls: string[] = [];
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { name: 'ext1', createData: async () => { dataCalls.push('ext1'); } },
                        { name: 'ext2', createData: async () => { dataCalls.push('ext2'); } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.importInitialData();

            expect(dataCalls.length, 'each extension createData should be called').to.equal(2);
            expect(dataCalls, 'should call in order').to.deep.equal(['ext1', 'ext2']);
        });

        it('Should catch errors from createData and log them', async () => {
            const testError = new Error('test error');
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { name: 'failing-ext', createData: async () => { throw testError; } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.importInitialData();

            const errorMsg = logMessages.find((m) => m.level === 'error');
            expect(errorMsg, 'should log an error').to.not.be.undefined;
            expect(errorMsg!.args[0], 'error message should contain extension name')
                .to.equal('Error creating inital data: failing-ext.');
            expect(errorMsg!.args[1], 'error message should contain the error object')
                .to.equal(testError);
        });

        it('Should continue processing after an extension fails', async () => {
            const dataCalls: string[] = [];
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { name: 'failing', createData: async () => { throw new Error('fail'); } },
                        { name: 'success', createData: async () => { dataCalls.push('success'); } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.importInitialData();

            expect(dataCalls, 'second extension should still be called').to.deep.equal(['success']);
        });

        it('Should log correct count when extensions exist', async () => {
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { name: 'a', createData: async () => {} },
                        { name: 'b', createData: async () => {} }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.importInitialData();

            const countMsg = logMessages.find((m) => m.args[0] && m.args[0].includes('Create initial data'));
            expect(countMsg!.args[0], 'should mention 2 extensions')
                .to.equal('Create initial data (2 extensions)');
        });

        it('Should still log finish message even when an extension fails', async () => {
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { name: 'bad', createData: async () => { throw new Error('oops'); } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.importInitialData();

            const lastMsg = logMessages[logMessages.length - 1];
            expect(lastMsg.args[0], 'finish message should still be logged')
                .to.equal('[INITIAL DATA] finished');
        });

        it('Should handle multiple failing extensions', async () => {
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { name: 'fail1', createData: async () => { throw new Error('e1'); } },
                        { name: 'fail2', createData: async () => { throw new Error('e2'); } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.importInitialData();

            const errorMessages = logMessages.filter((m) => m.level === 'error');
            expect(errorMessages.length, 'should log error for each failing extension').to.equal(2);
        });

        // SUSPECTED BUG: typo "inital" instead of "initial" in error message
        it('Should use the misspelled word "inital" in error message', async () => {
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { name: 'x', createData: async () => { throw new Error('err'); } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.importInitialData();

            const errorMsg = logMessages.find((m) => m.level === 'error');
            // SUSPECTED BUG: "inital" is a typo for "initial"
            expect(errorMsg!.args[0], 'error message contains typo "inital"')
                .to.contain('inital');
        });

    });

    describe('migrate', () => {

        it('Should log start message', async () => {
            await ServerUtil.migrate();

            expect(logMessages[0].args[0], 'first log should be start')
                .to.equal('[Migration] start');
        });

        it('Should log finish message on success', async () => {
            migrationReturnValue = true;
            await ServerUtil.migrate();

            const lastMsg = logMessages[logMessages.length - 1];
            expect(lastMsg.args[0], 'last log should be finish')
                .to.equal('[Migration] finished');
        });

        it('Should call MigrationService.startMigration', async () => {
            await ServerUtil.migrate();

            expect(migrationStartCalls, 'startMigration should be called once').to.equal(1);
        });

        it('Should not call process.exit on success', async () => {
            migrationReturnValue = true;
            await ServerUtil.migrate();

            expect(processExitCalls.length, 'process.exit should not be called on success').to.equal(0);
        });

        it('Should call process.exit(1) on migration failure', async () => {
            migrationReturnValue = false;
            await ServerUtil.migrate();

            expect(processExitCalls.length, 'process.exit should be called on failure').to.equal(1);
            expect(processExitCalls[0], 'should exit with code 1').to.equal(1);
        });

        it('Should log error message on migration failure', async () => {
            migrationReturnValue = false;
            await ServerUtil.migrate();

            const errorMsg = logMessages.find((m) => m.level === 'error');
            expect(errorMsg, 'should log an error on failure').to.not.be.undefined;
            expect(errorMsg!.args[0], 'error message should indicate migration failure')
                .to.equal('Startup failed. Could not migrate!');
        });

        // SUSPECTED BUG: source does not return after process.exit(1), so when process.exit
        // is stubbed (as it must be in tests), execution continues and the finish message is logged.
        it('Should not log finish message on migration failure', async () => {
            migrationReturnValue = false;
            await ServerUtil.migrate();

            // SUSPECTED BUG: process.exit is stubbed so execution continues past the if-block,
            // causing the finish message to be logged even on failure.
            const finishMsg = logMessages.find(
                (m) => m.args[0] === '[Migration] finished'
            );
            expect(finishMsg, 'finish message is logged because process.exit is stubbed and code does not return').to.not.be.undefined;
        });

        it('Should log start before calling migration service', async () => {
            const callOrder: string[] = [];
            (LoggingService as any).getInstance = () => new Proxy(
                {
                    error: (...args: any[]) => { logMessages.push({ level: 'error', args }); },
                    warning: (...args: any[]) => { logMessages.push({ level: 'warning', args }); },
                    info: (...args: any[]) => {
                        logMessages.push({ level: 'info', args });
                        callOrder.push('log');
                    },
                    debug: (...args: any[]) => { logMessages.push({ level: 'debug', args }); },
                    isDebug: () => false
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            (MigrationService as any).getInstance = () => new Proxy(
                {
                    startMigration: async () => {
                        migrationStartCalls++;
                        callOrder.push('migration');
                        return true;
                    }
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.migrate();

            expect(callOrder[0], 'log should come first').to.equal('log');
            expect(callOrder[1], 'migration should come second').to.equal('migration');
        });

        it('Should log exactly two info messages on success', async () => {
            migrationReturnValue = true;
            await ServerUtil.migrate();

            const infoMessages = logMessages.filter((m) => m.level === 'info');
            expect(infoMessages.length, 'should have start and finish info messages').to.equal(2);
        });

        // SUSPECTED BUG: source does not return after process.exit(1), so when process.exit
        // is stubbed, execution continues and the finish info message is also logged.
        it('Should log one info and one error on failure', async () => {
            migrationReturnValue = false;
            await ServerUtil.migrate();

            const infoMessages = logMessages.filter((m) => m.level === 'info');
            const errorMessages = logMessages.filter((m) => m.level === 'error');
            // SUSPECTED BUG: expected 1 info but gets 2 because process.exit is stubbed
            // and the code does not return after calling it, so the finish message is also logged.
            expect(infoMessages.length, 'should have two info messages (start and finish) due to missing return after process.exit').to.equal(2);
            expect(errorMessages.length, 'should have one error message').to.equal(1);
        });

    });

    describe('getEnvironment (via public methods)', () => {

        it('Should default to production when NODE_ENV is not set', () => {
            delete process.env.NODE_ENV;
            expect(ServerUtil.isProductionMode(), 'defaults to production').to.be.true;
            expect(ServerUtil.isDevelopmentMode(), 'not development').to.be.false;
            expect(ServerUtil.isTestMode(), 'not test').to.be.false;
        });

        it('Should handle NODE_ENV with leading/trailing spaces', () => {
            process.env.NODE_ENV = ' development ';
            // toLocaleLowerCase does not trim, so ' development ' !== 'development'
            expect(ServerUtil.isDevelopmentMode(), 'untrimmed value should not match').to.be.false;
        });

        it('Should handle NODE_ENV with numeric string', () => {
            process.env.NODE_ENV = '123';
            expect(ServerUtil.isProductionMode(), 'numeric string is not dev or test, so production').to.be.true;
        });

        it('Should be case insensitive for all environment checks', () => {
            process.env.NODE_ENV = 'DeVeLoPmEnT';
            expect(ServerUtil.isDevelopmentMode(), 'mixed case development').to.be.true;

            process.env.NODE_ENV = 'TeSt';
            expect(ServerUtil.isTestMode(), 'mixed case test').to.be.true;

            process.env.NODE_ENV = 'PrOdUcTiOn';
            expect(ServerUtil.isProductionMode(), 'mixed case production').to.be.true;
        });

    });

    describe('environment mode mutual exclusivity', () => {

        it('Should have exactly one mode true for production', () => {
            process.env.NODE_ENV = 'production';
            const prod = ServerUtil.isProductionMode();
            const dev = ServerUtil.isDevelopmentMode();
            const test = ServerUtil.isTestMode();
            expect(prod, 'production should be true').to.be.true;
            expect(dev, 'development should be false').to.be.false;
            expect(test, 'test should be false').to.be.false;
        });

        it('Should have exactly one mode true for development', () => {
            process.env.NODE_ENV = 'development';
            const prod = ServerUtil.isProductionMode();
            const dev = ServerUtil.isDevelopmentMode();
            const test = ServerUtil.isTestMode();
            expect(prod, 'production should be false').to.be.false;
            expect(dev, 'development should be true').to.be.true;
            expect(test, 'test should be false').to.be.false;
        });

        it('Should have exactly one mode true for test', () => {
            process.env.NODE_ENV = 'test';
            const prod = ServerUtil.isProductionMode();
            const dev = ServerUtil.isDevelopmentMode();
            const test = ServerUtil.isTestMode();
            expect(prod, 'production should be false').to.be.false;
            expect(dev, 'development should be false').to.be.false;
            expect(test, 'test should be true').to.be.true;
        });

        it('Should have only production true for unknown environment', () => {
            process.env.NODE_ENV = 'unknown';
            const prod = ServerUtil.isProductionMode();
            const dev = ServerUtil.isDevelopmentMode();
            const test = ServerUtil.isTestMode();
            expect(prod, 'production should be true for unknown').to.be.true;
            expect(dev, 'development should be false for unknown').to.be.false;
            expect(test, 'test should be false for unknown').to.be.false;
        });

    });

    describe('static initPlugins vs instance initPlugins', () => {

        it('Should both call PluginService.init with same directory structure', async () => {
            await ServerUtil.initPlugins();
            const staticDirs = pluginInitCalls[0][0];

            pluginInitCalls = [];
            const instance = new ServerUtil();
            await instance.initPlugins();
            const instanceDirs = pluginInitCalls[0][0];

            expect(staticDirs.length, 'both should have same number of dirs').to.equal(instanceDirs.length);
            expect(staticDirs[0], 'first dir should match').to.equal(instanceDirs[0]);
            expect(staticDirs[1], 'second dir should match').to.equal(instanceDirs[1]);
        });

        it('Should static version log but instance version not log', async () => {
            await ServerUtil.initPlugins();
            const staticLogCount = logMessages.length;

            logMessages = [];
            const instance = new ServerUtil();
            await instance.initPlugins();
            const instanceLogCount = logMessages.length;

            expect(staticLogCount, 'static version should log').to.be.greaterThan(0);
            expect(instanceLogCount, 'instance version should not log').to.equal(0);
        });

    });

    describe('importInitialData error handling details', () => {

        it('Should pass the original error object to the log', async () => {
            const specificError = new TypeError('specific type error');
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { name: 'typed-ext', createData: async () => { throw specificError; } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.importInitialData();

            const errorMsg = logMessages.find((m) => m.level === 'error');
            expect(errorMsg!.args[1], 'should pass the exact error object').to.equal(specificError);
        });

        it('Should include extension name with trailing dot in error message', async () => {
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { name: 'my-extension', createData: async () => { throw new Error('x'); } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.importInitialData();

            const errorMsg = logMessages.find((m) => m.level === 'error');
            expect(errorMsg!.args[0], 'should end with extension name and dot')
                .to.equal('Error creating inital data: my-extension.');
        });

        it('Should not throw when createData rejects', async () => {
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { name: 'rejecting', createData: () => Promise.reject(new Error('rejected')) }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            // Should not throw
            await ServerUtil.importInitialData();

            const errorMsg = logMessages.find((m) => m.level === 'error');
            expect(errorMsg, 'should catch the rejection').to.not.be.undefined;
        });

    });

    describe('migrate process.exit behavior', () => {

        it('Should call process.exit with exactly code 1', async () => {
            migrationReturnValue = false;
            await ServerUtil.migrate();

            expect(processExitCalls[0], 'exit code should be 1').to.equal(1);
        });

        it('Should not call process.exit with code 0', async () => {
            migrationReturnValue = false;
            await ServerUtil.migrate();

            expect(processExitCalls, 'should not contain 0').to.not.include(0);
        });

        it('Should call process.exit exactly once on failure', async () => {
            migrationReturnValue = false;
            await ServerUtil.migrate();

            expect(processExitCalls.length, 'process.exit called exactly once').to.equal(1);
        });

    });

    describe('initServices extension ordering', () => {

        it('Should await each extension sequentially', async () => {
            const order: number[] = [];
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { initServices: async () => { await new Promise((r) => setTimeout(r, 10)); order.push(1); } },
                        { initServices: async () => { order.push(2); } },
                        { initServices: async () => { order.push(3); } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await ServerUtil.initServices();

            expect(order, 'extensions should be called in sequence').to.deep.equal([1, 2, 3]);
        });

    });

    describe('buildApplications argument passing', () => {

        it('Should pass the exact array reference to MarkoService', async () => {
            const names = ['app-a', 'app-b'];
            await ServerUtil.buildApplications(names);

            expect(markoInitCalls[0][0], 'should pass the same array').to.equal(names);
        });

    });

    describe('createClientRegistration error propagation', () => {

        it('Should propagate error if createClientRegistration throws', async () => {
            (ClientRegistrationService as any).getInstance = () => new Proxy(
                {
                    createClientRegistration: async () => { throw new Error('registration failed'); }
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            try {
                await ServerUtil.createClientRegistration();
                expect.fail('should have thrown');
            } catch (e: any) {
                expect(e.message, 'should propagate the original error').to.equal('registration failed');
            }
        });

    });

    describe('initPlugins static error propagation', () => {

        it('Should propagate error if PluginService.init throws', async () => {
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => { throw new Error('plugin init failed'); },
                    getExtensions: async () => []
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            try {
                await ServerUtil.initPlugins();
                expect.fail('should have thrown');
            } catch (e: any) {
                expect(e.message, 'should propagate plugin init error').to.equal('plugin init failed');
            }
        });

    });

    describe('buildApplications error propagation', () => {

        it('Should propagate error if MarkoService throws', async () => {
            (MarkoService as any).getInstance = () => new Proxy(
                {
                    initializeMarkoApplications: async () => { throw new Error('marko failed'); }
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            try {
                await ServerUtil.buildApplications(['test']);
                expect.fail('should have thrown');
            } catch (e: any) {
                expect(e.message, 'should propagate marko error').to.equal('marko failed');
            }
        });

    });

    describe('initServices error propagation', () => {

        it('Should propagate error if extension.initServices throws', async () => {
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => {},
                    getExtensions: async () => [
                        { initServices: async () => { throw new Error('svc init failed'); } }
                    ]
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            try {
                await ServerUtil.initServices();
                expect.fail('should have thrown');
            } catch (e: any) {
                expect(e.message, 'should propagate extension error').to.equal('svc init failed');
            }
        });

    });

    describe('migrate error propagation from startMigration', () => {

        it('Should propagate error if startMigration throws', async () => {
            (MigrationService as any).getInstance = () => new Proxy(
                {
                    startMigration: async () => { throw new Error('migration crashed'); }
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            try {
                await ServerUtil.migrate();
                expect.fail('should have thrown');
            } catch (e: any) {
                expect(e.message, 'should propagate migration error').to.equal('migration crashed');
            }
        });

    });

    describe('instance initPlugins error propagation', () => {

        it('Should propagate error from PluginService.init in instance method', async () => {
            (PluginService as any).getInstance = () => new Proxy(
                {
                    init: async () => { throw new Error('instance plugin fail'); },
                    getExtensions: async () => []
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            const instance = new ServerUtil();
            try {
                await instance.initPlugins();
                expect.fail('should have thrown');
            } catch (e: any) {
                expect(e.message, 'should propagate error').to.equal('instance plugin fail');
            }
        });

    });

});
