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
import * as path from 'path';

import { MarkoService } from '../../../../../frontend-applications/agent-portal/server/services/MarkoService';
import { PluginService } from '../../../../../server/services/PluginService';
import { AgentPortalExtensions } from '../../../../../frontend-applications/agent-portal/server/extensions/AgentPortalExtensions';
import { LoggingService } from '../../../../../server/services/LoggingService';
import { ServerUtil } from '../../../../../server/ServerUtil';
import { ConfigurationService } from '../../../../../server/services/ConfigurationService';

chai.use(chaiAsPromised);
const expect = chai.expect;

const Module = require('module');
const jsonfileModule: any = require('jsonfile');
const lassoModule: any = require('lasso');

describe('Server / Services / MarkoService', () => {

    let originalPluginGetInstance: any;
    let originalLoggingGetInstance: any;
    let originalConfigGetEnvString: any;
    let originalServerUtilIsProductionMode: any;
    let originalModuleLoad: any;
    let originalLassoTimeout: string | undefined;
    let originalDateNow: any;

    let originalJsonfileWriteFile: any;
    let originalJsonfileDefaultWriteFile: any;
    let originalLassoConfigure: any;
    let originalLassoDefaultConfigure: any;

    let pluginStub: any;
    let configEnv: Record<string, string | undefined>;

    let logWarnings: any[][];
    let logInfos: any[][];
    let logErrors: any[][];

    type LoadHandlerResult = { handled: boolean; value?: any; error?: Error };
    let moduleLoadHandlers: Array<(request: string) => LoadHandlerResult | undefined>;
    let moduleLoadRequests: string[];

    let jsonfileCalls: Array<{ filePath: string; data: any; cb: any }>;
    let jsonfileImpl: (filePath: string, data: any, cb: (err?: Error) => void) => void;

    let lassoConfigureCalls: any[];
    let lassoConfigureImpl: ((config: any) => void) | null;

    function getService(): any {
        return MarkoService.getInstance() as any;
    }

    function createApp(overrides: any = {}): any {
        return {
            applicationName: 'app',
            name: 'app',
            path: 'app',
            internal: true,
            baseRouteENV: 'BASE_ROUTE',
            ...overrides
        };
    }

    function createModule(overrides: any = {}): any {
        return {
            external: false,
            webDependencies: ['dep.css'],
            ...overrides
        };
    }

    function stubModuleLoad(predicate: (request: string) => boolean, factory: (request: string) => any): void {
        moduleLoadHandlers.push((request: string) => {
            return predicate(request) ? { handled: true, value: factory(request) } : undefined;
        });
    }

    function stubModuleLoadError(predicate: (request: string) => boolean, error: Error): void {
        moduleLoadHandlers.push((request: string) => {
            return predicate(request) ? { handled: true, error } : undefined;
        });
    }

    function hasLog(logs: any[][], text: string): boolean {
        return logs.some((args) => args.length > 0 && String(args[0]).includes(text));
    }

    beforeEach(() => {
        logWarnings = [];
        logInfos = [];
        logErrors = [];
        configEnv = {};
        moduleLoadHandlers = [];
        moduleLoadRequests = [];
        jsonfileCalls = [];
        jsonfileImpl = (_filePath: string, _data: any, cb: (err?: Error) => void) => cb();
        lassoConfigureCalls = [];
        lassoConfigureImpl = null;

        pluginStub = {
            getExtensions: async () => []
        };

        originalPluginGetInstance = (PluginService as any).getInstance;
        (PluginService as any).getInstance = () => pluginStub;

        originalLoggingGetInstance = (LoggingService as any).getInstance;
        (LoggingService as any).getInstance = () => ({
            warning: (...args: any[]) => logWarnings.push(args),
            info: (...args: any[]) => logInfos.push(args),
            error: (...args: any[]) => logErrors.push(args)
        });

        originalConfigGetEnvString = (ConfigurationService as any).getEnvString;
        (ConfigurationService as any).getEnvString = (key: string) => configEnv[key];

        originalServerUtilIsProductionMode = (ServerUtil as any).isProductionMode;
        (ServerUtil as any).isProductionMode = () => false;

        originalJsonfileWriteFile = jsonfileModule.writeFile;
        originalJsonfileDefaultWriteFile = jsonfileModule.default ? jsonfileModule.default.writeFile : undefined;
        const jsonfileStub = (filePath: string, data: any, cb: (err?: Error) => void) => {
            jsonfileCalls.push({ filePath, data, cb });
            return jsonfileImpl(filePath, data, cb);
        };
        jsonfileModule.writeFile = jsonfileStub;
        if (jsonfileModule.default && jsonfileModule.default !== jsonfileModule) {
            jsonfileModule.default.writeFile = jsonfileStub;
        }

        originalLassoConfigure = lassoModule.configure;
        originalLassoDefaultConfigure = lassoModule.default ? lassoModule.default.configure : undefined;
        const lassoStub = (config: any) => {
            lassoConfigureCalls.push(config);
            if (lassoConfigureImpl) {
                return lassoConfigureImpl(config);
            }
        };
        lassoModule.configure = lassoStub;
        if (lassoModule.default && lassoModule.default !== lassoModule) {
            lassoModule.default.configure = lassoStub;
        }

        originalModuleLoad = Module._load;
        Module._load = function (this: any, request: string, parent: any, isMain: boolean) {
            moduleLoadRequests.push(request);
            for (const handler of moduleLoadHandlers) {
                const handled = handler(request);
                if (handled && handled.handled) {
                    if (handled.error) {
                        throw handled.error;
                    }
                    return handled.value;
                }
            }
            return originalModuleLoad.call(this, request, parent, isMain);
        };

        originalLassoTimeout = process.env.LASSO_TIMEOUT;
        delete process.env.LASSO_TIMEOUT;

        delete (MarkoService as any).INSTANCE;
    });

    afterEach(() => {
        (PluginService as any).getInstance = originalPluginGetInstance;
        (LoggingService as any).getInstance = originalLoggingGetInstance;
        (ConfigurationService as any).getEnvString = originalConfigGetEnvString;
        (ServerUtil as any).isProductionMode = originalServerUtilIsProductionMode;
        Module._load = originalModuleLoad;

        jsonfileModule.writeFile = originalJsonfileWriteFile;
        if (jsonfileModule.default && jsonfileModule.default !== jsonfileModule) {
            jsonfileModule.default.writeFile = originalJsonfileDefaultWriteFile;
        }

        lassoModule.configure = originalLassoConfigure;
        if (lassoModule.default && lassoModule.default !== lassoModule) {
            lassoModule.default.configure = originalLassoDefaultConfigure;
        }

        if (originalLassoTimeout === undefined) {
            delete process.env.LASSO_TIMEOUT;
        } else {
            process.env.LASSO_TIMEOUT = originalLassoTimeout;
        }

        if (originalDateNow) {
            Date.now = originalDateNow;
            originalDateNow = undefined;
        }

        delete (MarkoService as any).INSTANCE;
    });

    describe('getInstance', () => {

        it('Should return the same instance on repeated calls', () => {
            const first = getService();
            const second = getService();

            expect(first, 'the service must be a singleton').to.equal(second);
        });

        it('Should create a new instance after the singleton is deleted', () => {
            const first = getService();
            delete (MarkoService as any).INSTANCE;
            const second = getService();

            expect(first, 'deleting INSTANCE must force a new instance').to.not.equal(second);
        });

        it('Should initialize ready as false', () => {
            const service = getService();

            expect(service.ready, 'a fresh service must not be ready').to.be.false;
        });

        it('Should initialize appNames as an empty list', () => {
            const service = getService();

            expect(service.appNames, 'a fresh service must have no pending app names').to.deep.equal([]);
        });

    });

    describe('constructor configuration', () => {

        it('Should use production lasso config when production mode is true', () => {
            (ServerUtil as any).isProductionMode = () => true;
            delete (MarkoService as any).INSTANCE;

            const service = getService();

            expect(service.configName, 'production mode must select the prod lasso config').to.equal('lasso.prod.config.json');
        });

        it('Should use development lasso config when production mode is false', () => {
            (ServerUtil as any).isProductionMode = () => false;
            delete (MarkoService as any).INSTANCE;

            const service = getService();

            expect(service.configName, 'non-production mode must select the dev lasso config').to.equal('lasso.dev.config.json');
        });

    });

    describe('initializeMarkoApplications', () => {

        it('Should request marko applications and modules from PluginService in order', async () => {
            const requests: any[] = [];
            pluginStub.getExtensions = async (extension: any) => {
                requests.push(extension);
                return [];
            };

            await getService().initializeMarkoApplications();

            expect(
                requests,
                'initialization must query the marko application and module extensions'
            ).to.deep.equal([
                AgentPortalExtensions.MARKO_APPLICATION,
                AgentPortalExtensions.MODULES
            ]);
        });

        it('Should warn with undefined when no applications exist and no names are given', async () => {
            pluginStub.getExtensions = async () => [];

            await getService().initializeMarkoApplications();

            expect(
                logWarnings[0][0],
                'the warning must include the unfiltered applicationNames value'
            ).to.equal('[MARKO] stop error - no applications to build! (undefined)');
        });

        it('Should warn with empty parentheses when an empty application name list is given', async () => {
            pluginStub.getExtensions = async () => [];

            await getService().initializeMarkoApplications([]);

            expect(
                logWarnings[0][0],
                'an empty array must be stringified as an empty list'
            ).to.equal('[MARKO] stop error - no applications to build! ()');
        });

        it('Should warn with the requested names when no applications are found', async () => {
            pluginStub.getExtensions = async () => [];

            await getService().initializeMarkoApplications(['app1', 'app2']);

            expect(
                logWarnings[0][0],
                'the warning must include the requested application names'
            ).to.equal('[MARKO] stop error - no applications to build! (app1,app2)');
        });

        it('Should filter applications by applicationName when application names are provided', async () => {
            const app1 = createApp({ applicationName: 'app1', name: 'name1' });
            const app2 = createApp({ applicationName: 'app2', name: 'name2' });
            const modules = [createModule()];

            pluginStub.getExtensions = async (extension: any) => {
                if (extension === AgentPortalExtensions.MARKO_APPLICATION) {
                    return [app1, app2];
                }
                return modules;
            };

            const service = getService();
            let registerArgs: any;
            let buildArgs: any;

            service.registerModules = async (apps: any, mods: any) => {
                registerArgs = { apps, mods };
            };
            service.buildMarkoApplications = async (apps: any) => {
                buildArgs = apps;
            };

            await service.initializeMarkoApplications(['app2']);

            expect(registerArgs.apps, 'only the matching application must be registered').to.deep.equal([app2]);
            expect(buildArgs, 'only the matching application must be built').to.deep.equal([app2]);
        });

        it('Should not filter applications when an empty application name list is provided', async () => {
            const app1 = createApp({ applicationName: 'app1' });
            const app2 = createApp({ applicationName: 'app2' });

            pluginStub.getExtensions = async (extension: any) => {
                if (extension === AgentPortalExtensions.MARKO_APPLICATION) {
                    return [app1, app2];
                }
                return [];
            };

            const service = getService();
            let registerArgs: any;

            service.registerModules = async (apps: any) => {
                registerArgs = apps;
            };
            service.buildMarkoApplications = async () => undefined;

            await service.initializeMarkoApplications([]);

            expect(registerArgs, 'an empty filter list must not filter applications').to.deep.equal([app1, app2]);
        });

        it('Should not filter applications when application names are undefined', async () => {
            const app1 = createApp({ applicationName: 'app1' });
            const app2 = createApp({ applicationName: 'app2' });

            pluginStub.getExtensions = async (extension: any) => {
                if (extension === AgentPortalExtensions.MARKO_APPLICATION) {
                    return [app1, app2];
                }
                return [];
            };

            const service = getService();
            let registerArgs: any;

            service.registerModules = async (apps: any) => {
                registerArgs = apps;
            };
            service.buildMarkoApplications = async () => undefined;

            await service.initializeMarkoApplications();

            expect(registerArgs, 'undefined filter must leave applications unchanged').to.deep.equal([app1, app2]);
        });

        it('Should register modules before building applications', async () => {
            pluginStub.getExtensions = async (extension: any) => {
                if (extension === AgentPortalExtensions.MARKO_APPLICATION) {
                    return [createApp()];
                }
                return [];
            };

            const service = getService();
            const order: string[] = [];

            service.registerModules = async () => {
                order.push('register');
            };
            service.buildMarkoApplications = async () => {
                order.push('build');
            };

            await service.initializeMarkoApplications();

            expect(order, 'module registration must happen before app build').to.deep.equal(['register', 'build']);
        });

        it('Should pass modules from PluginService to registerModules', async () => {
            const app = createApp();
            const modules = [createModule(), createModule({ external: true })];

            pluginStub.getExtensions = async (extension: any) => {
                if (extension === AgentPortalExtensions.MARKO_APPLICATION) {
                    return [app];
                }
                return modules;
            };

            const service = getService();
            let registerArgs: any;

            service.registerModules = async (apps: any, mods: any) => {
                registerArgs = { apps, mods };
            };
            service.buildMarkoApplications = async () => undefined;

            await service.initializeMarkoApplications();

            expect(registerArgs.mods, 'all module extensions must be forwarded').to.deep.equal(modules);
        });

        it('Should propagate errors from registerModules', async () => {
            pluginStub.getExtensions = async (extension: any) => {
                if (extension === AgentPortalExtensions.MARKO_APPLICATION) {
                    return [createApp()];
                }
                return [];
            };

            const service = getService();
            service.registerModules = async () => {
                throw new Error('register fail');
            };

            await expect(
                service.initializeMarkoApplications(),
                'registerModules failures must abort initialization'
            ).to.be.rejectedWith('register fail');
        });

        it('Should propagate errors from buildMarkoApplications', async () => {
            pluginStub.getExtensions = async (extension: any) => {
                if (extension === AgentPortalExtensions.MARKO_APPLICATION) {
                    return [createApp()];
                }
                return [];
            };

            const service = getService();
            service.registerModules = async () => undefined;
            service.buildMarkoApplications = async () => {
                throw new Error('build fail');
            };

            await expect(
                service.initializeMarkoApplications(),
                'build failures must abort initialization'
            ).to.be.rejectedWith('build fail');
        });

    });

    describe('registerModules', () => {

        it('Should not register anything when no module extensions exist', async () => {
            const service = getService();
            const calls: any[] = [];

            service.registerApplicationModule = async (app: any, moduleExtension: any) => {
                calls.push({ app, moduleExtension });
            };

            await service.registerModules([createApp()], []);

            expect(calls.length, 'no modules means no registration calls').to.equal(0);
        });

        it('Should register a module only on matching applications when applications are specified', async () => {
            const service = getService();
            const app1 = createApp({ applicationName: 'app1' });
            const app2 = createApp({ applicationName: 'app2' });
            const moduleExtension = createModule({ applications: ['app2'] });
            const calls: any[] = [];

            service.registerApplicationModule = async (app: any, mod: any) => {
                calls.push({ app, mod });
            };

            await service.registerModules([app1, app2], [moduleExtension]);

            expect(calls.length, 'only one application matches').to.equal(1);
            expect(calls[0].app, 'the matching application must be registered').to.equal(app2);
            expect(calls[0].mod, 'the module extension must be passed').to.equal(moduleExtension);
        });

        it('Should not register a module when its application list has no match', async () => {
            const service = getService();
            const app1 = createApp({ applicationName: 'app1' });
            const moduleExtension = createModule({ applications: ['missing'] });
            const calls: any[] = [];

            service.registerApplicationModule = async (app: any, mod: any) => {
                calls.push({ app, mod });
            };

            await service.registerModules([app1], [moduleExtension]);

            expect(calls.length, 'unmatched application names must not register').to.equal(0);
        });

        it('Should register a module on all applications when applications is undefined', async () => {
            const service = getService();
            const app1 = createApp({ applicationName: 'app1' });
            const app2 = createApp({ applicationName: 'app2' });
            const moduleExtension = createModule({ applications: undefined });
            const calls: any[] = [];

            service.registerApplicationModule = async (app: any, mod: any) => {
                calls.push({ app, mod });
            };

            await service.registerModules([app1, app2], [moduleExtension]);

            expect(calls.length, 'undefined applications must register on every app').to.equal(2);
            expect(calls[0].app, 'first application must be registered').to.equal(app1);
            expect(calls[1].app, 'second application must be registered').to.equal(app2);
        });

        it('Should register a module on all applications when applications is an empty array', async () => {
            const service = getService();
            const app1 = createApp({ applicationName: 'app1' });
            const moduleExtension = createModule({ applications: [] });
            const calls: any[] = [];

            service.registerApplicationModule = async (app: any, mod: any) => {
                calls.push({ app, mod });
            };

            // SUSPECTED BUG: an empty applications array is treated as "all applications" because length is falsy.
            await service.registerModules([app1], [moduleExtension]);

            expect(calls.length, 'empty applications array currently registers on all apps').to.equal(1);
            expect(calls[0].app, 'the application must be registered').to.equal(app1);
        });

        it('Should process multiple module extensions in the given order', async () => {
            const service = getService();
            const app = createApp({ applicationName: 'app1' });
            const module1 = createModule({ applications: ['app1'] });
            const module2 = createModule({ applications: ['app1'] });
            const calls: any[] = [];

            service.registerApplicationModule = async (appArg: any, mod: any) => {
                calls.push(mod);
            };

            await service.registerModules([app], [module1, module2]);

            expect(calls, 'module extensions must be processed in order').to.deep.equal([module1, module2]);
        });

        it('Should register one module for each matching application name in its applications list', async () => {
            const service = getService();
            const app1 = createApp({ applicationName: 'app1' });
            const app2 = createApp({ applicationName: 'app2' });
            const moduleExtension = createModule({ applications: ['app1', 'app2'] });
            const calls: any[] = [];

            service.registerApplicationModule = async (app: any, mod: any) => {
                calls.push({ app, mod });
            };

            await service.registerModules([app1, app2], [moduleExtension]);

            expect(calls.length, 'each matching application must be registered').to.equal(2);
            expect(calls[0].app, 'first match must be registered').to.equal(app1);
            expect(calls[1].app, 'second match must be registered').to.equal(app2);
        });

        it('Should propagate errors from registerApplicationModule', async () => {
            const service = getService();
            const app = createApp({ applicationName: 'app1' });
            const moduleExtension = createModule({ applications: ['app1'] });

            service.registerApplicationModule = async () => {
                throw new Error('register module fail');
            };

            await expect(
                service.registerModules([app], [moduleExtension]),
                'registration errors must propagate'
            ).to.be.rejectedWith('register module fail');
        });

        it('Should not register applications when the application list is empty', async () => {
            const service = getService();
            const moduleExtension = createModule({ applications: ['app1'] });
            const calls: any[] = [];

            service.registerApplicationModule = async (app: any, mod: any) => {
                calls.push({ app, mod });
            };

            await service.registerModules([], [moduleExtension]);

            expect(calls.length, 'without applications nothing can be registered').to.equal(0);
        });

        it('Should await each registration before continuing', async () => {
            const service = getService();
            const app1 = createApp({ applicationName: 'app1' });
            const app2 = createApp({ applicationName: 'app2' });
            const moduleExtension = createModule({ applications: undefined });
            const order: string[] = [];

            service.registerApplicationModule = async (app: any) => {
                order.push(app.applicationName);
            };

            await service.registerModules([app1, app2], [moduleExtension]);

            expect(order, 'registrations must be awaited in application order').to.deep.equal(['app1', 'app2']);
        });

    });

    describe('registerApplicationModule', () => {

        it('Should require browser.json from the modules folder for internal applications', async () => {
            const service = getService();
            const app = createApp({ internal: true, path: 'app1' });
            const moduleExtension = createModule();
            const expectedPath = path.join('..', '..', 'modules', 'app1', 'browser.json');

            stubModuleLoad((request) => request === expectedPath, () => ({ dependencies: [] }));

            service.addMouldeDependencies = () => undefined;
            service.saveBrowserJSON = async () => undefined;
            service.clearRequireCache = () => undefined;

            await service.registerApplicationModule(app, moduleExtension);

            expect(moduleLoadRequests[0], 'internal apps must load browser.json from modules').to.equal(expectedPath);
        });

        it('Should require browser.json from the plugins folder for non-internal applications', async () => {
            const service = getService();
            const app = createApp({ internal: false, path: 'ext-app' });
            const moduleExtension = createModule();
            const expectedPath = path.join('..', '..', '..', '..', 'plugins', 'ext-app', 'browser.json');

            stubModuleLoad((request) => request === expectedPath, () => ({ dependencies: [] }));

            service.addMouldeDependencies = () => undefined;
            service.saveBrowserJSON = async () => undefined;
            service.clearRequireCache = () => undefined;

            await service.registerApplicationModule(app, moduleExtension);

            expect(moduleLoadRequests[0], 'external apps must load browser.json from plugins').to.equal(expectedPath);
        });

        it('Should call addMouldeDependencies with the loaded JSON, module extension and internal flag', async () => {
            const service = getService();
            const app = createApp({ internal: true, path: 'app1' });
            const moduleExtension = createModule();
            const browserJSON = { dependencies: ['existing'] };
            const addCalls: any[] = [];

            stubModuleLoad((request) => request.endsWith('browser.json'), () => browserJSON);

            service.addMouldeDependencies = (json: any, mod: any, internalApp: boolean) => {
                addCalls.push({ json, mod, internalApp });
            };
            service.saveBrowserJSON = async () => undefined;
            service.clearRequireCache = () => undefined;

            await service.registerApplicationModule(app, moduleExtension);

            expect(addCalls.length, 'dependencies must be added once').to.equal(1);
            expect(addCalls[0].json, 'loaded browser JSON must be forwarded').to.equal(browserJSON);
            expect(addCalls[0].mod, 'module extension must be forwarded').to.equal(moduleExtension);
            expect(addCalls[0].internalApp, 'internal flag must be forwarded').to.be.true;
        });

        it('Should save the browser JSON using the same relative browser.json path', async () => {
            const service = getService();
            const app = createApp({ internal: true, path: 'app1' });
            const moduleExtension = createModule();
            const browserJSON = { dependencies: [] };
            const saveCalls: any[] = [];
            const expectedPath = path.join('..', '..', 'modules', 'app1', 'browser.json');

            stubModuleLoad((request) => request === expectedPath, () => browserJSON);

            service.addMouldeDependencies = () => undefined;
            service.saveBrowserJSON = async (json: any, destination: string) => {
                saveCalls.push({ json, destination });
            };
            service.clearRequireCache = () => undefined;

            await service.registerApplicationModule(app, moduleExtension);

            expect(saveCalls.length, 'browser JSON must be saved').to.equal(1);
            expect(saveCalls[0].json, 'the loaded JSON object must be saved').to.equal(browserJSON);
            expect(saveCalls[0].destination, 'the original relative path must be saved').to.equal(expectedPath);
        });

        it('Should clear the require cache for the browser.json path after saving', async () => {
            const service = getService();
            const app = createApp({ internal: true, path: 'app1' });
            const moduleExtension = createModule();
            const clearCalls: string[] = [];
            const expectedPath = path.join('..', '..', 'modules', 'app1', 'browser.json');

            stubModuleLoad((request) => request === expectedPath, () => ({ dependencies: [] }));

            service.addMouldeDependencies = () => undefined;
            service.saveBrowserJSON = async () => undefined;
            service.clearRequireCache = (cachePath: string) => {
                clearCalls.push(cachePath);
            };

            await service.registerApplicationModule(app, moduleExtension);

            expect(clearCalls.length, 'require cache must be cleared').to.equal(1);
            expect(clearCalls[0], 'the browser.json path must be cleared').to.equal(expectedPath);
        });

        it('Should log and rethrow when browser.json cannot be required', async () => {
            const service = getService();
            const app = createApp({ path: 'app1' });
            const moduleExtension = createModule();

            stubModuleLoadError(
                (request) => request.endsWith('browser.json'),
                new Error('require fail')
            );

            await expect(
                service.registerApplicationModule(app, moduleExtension),
                'require errors must propagate'
            ).to.be.rejectedWith('require fail');

            expect(logErrors.length, 'the error must be logged').to.be.greaterThan(0);
            expect(
                String(logErrors[0][0]),
                'the log must identify registerApplicationModule'
            ).to.include('Error while registerApplicationModule');
        });

        it('Should log and rethrow when addMouldeDependencies fails', async () => {
            const service = getService();
            const app = createApp({ path: 'app1' });
            const moduleExtension = createModule();
            const saveCalls: any[] = [];

            stubModuleLoad((request) => request.endsWith('browser.json'), () => ({ dependencies: [] }));

            service.addMouldeDependencies = () => {
                throw new Error('add fail');
            };
            service.saveBrowserJSON = async () => {
                saveCalls.push(true);
            };

            await expect(
                service.registerApplicationModule(app, moduleExtension),
                'dependency errors must propagate'
            ).to.be.rejectedWith('add fail');

            expect(saveCalls.length, 'saving must not happen after dependency failure').to.equal(0);
            expect(logErrors.length, 'the error must be logged').to.be.greaterThan(0);
        });

        it('Should log and rethrow when saveBrowserJSON fails', async () => {
            const service = getService();
            const app = createApp({ path: 'app1' });
            const moduleExtension = createModule();
            const clearCalls: string[] = [];

            stubModuleLoad((request) => request.endsWith('browser.json'), () => ({ dependencies: [] }));

            service.addMouldeDependencies = () => undefined;
            service.saveBrowserJSON = async () => {
                throw new Error('save fail');
            };
            service.clearRequireCache = (cachePath: string) => {
                clearCalls.push(cachePath);
            };

            await expect(
                service.registerApplicationModule(app, moduleExtension),
                'save errors must propagate'
            ).to.be.rejectedWith('save fail');

            expect(clearCalls.length, 'cache clearing must not happen after save failure').to.equal(0);
            expect(logErrors.length, 'the error must be logged').to.be.greaterThan(0);
        });

        it('Should save dependencies added by the real addMouldeDependencies implementation', async () => {
            const service = getService();
            const app = createApp({ internal: true, path: 'app1' });
            const moduleExtension = createModule({ webDependencies: ['dep.css'] });
            const saveCalls: any[] = [];

            stubModuleLoad((request) => request.endsWith('browser.json'), () => ({ dependencies: [] }));

            service.saveBrowserJSON = async (json: any) => {
                saveCalls.push(json);
            };
            service.clearRequireCache = () => undefined;

            await service.registerApplicationModule(app, moduleExtension);

            const expectedDependency = path.join('..', '..', '..', '..', 'modules', 'dep.css');
            expect(saveCalls.length, 'the modified JSON must be saved').to.equal(1);
            expect(saveCalls[0].dependencies, 'the new dependency must be present').to.include(expectedDependency);
        });

        it('Should include application and module extension in the error log', async () => {
            const service = getService();
            const app = createApp({ applicationName: 'log-app', path: 'app1' });
            const moduleExtension = createModule({ webDependencies: ['dep.css'] });

            stubModuleLoadError(
                (request) => request.endsWith('browser.json'),
                new Error('require fail')
            );

            await expect(
                service.registerApplicationModule(app, moduleExtension),
                'the error must propagate'
            ).to.be.rejectedWith('require fail');

            expect(String(logErrors[0][0]), 'the log must include serialized application data').to.include('log-app');
            expect(String(logErrors[0][0]), 'the log must include serialized module data').to.include('dep.css');
        });

    });

    describe('addMouldeDependencies', () => {

        it('Should add internal module dependencies for internal applications', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule({ external: false, webDependencies: ['dep.css'] });

            service.addMouldeDependencies(browserJSON, moduleExtension, true);

            const expected = path.join('..', '..', '..', '..', 'modules', 'dep.css');
            expect(browserJSON.dependencies[0], 'internal app + internal module path must match').to.equal(expected);
        });

        it('Should add plugin dependencies for internal applications when module is external', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule({ external: true, webDependencies: ['dep.css'] });

            service.addMouldeDependencies(browserJSON, moduleExtension, true);

            const expected = path.join('..', '..', '..', '..', '..', '..', 'plugins', 'dep.css');
            expect(browserJSON.dependencies[0], 'internal app + external module path must match').to.equal(expected);
        });

        it('Should add module dependencies for non-internal applications when module is internal', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule({ external: false, webDependencies: ['dep.css'] });

            service.addMouldeDependencies(browserJSON, moduleExtension, false);

            const expected = path.join(
                '..', '..', '..', '..', '..',
                'frontend-applications', 'agent-portal', 'modules', 'dep.css'
            );
            expect(browserJSON.dependencies[0], 'external app + internal module path must match').to.equal(expected);
        });

        it('Should add plugin dependencies for non-internal applications when module is external', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule({ external: true, webDependencies: ['dep.css'] });

            service.addMouldeDependencies(browserJSON, moduleExtension, false);

            const expected = path.join('..', '..', '..', '..', '..', 'plugins', 'dep.css');
            expect(browserJSON.dependencies[0], 'external app + external module path must match').to.equal(expected);
        });

        it('Should not add a dependency that already exists', () => {
            const service = getService();
            const moduleExtension = createModule({ external: false, webDependencies: ['dep.css'] });
            const existing = path.join('..', '..', '..', '..', 'modules', 'dep.css');
            const browserJSON = { dependencies: [existing] };

            service.addMouldeDependencies(browserJSON, moduleExtension, true);

            expect(browserJSON.dependencies.length, 'duplicates must not be added').to.equal(1);
            expect(browserJSON.dependencies[0], 'the existing dependency must remain unchanged').to.equal(existing);
        });

        it('Should add multiple web dependencies in order', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule({ external: false, webDependencies: ['a.css', 'b.css'] });

            service.addMouldeDependencies(browserJSON, moduleExtension, true);

            const expectedA = path.join('..', '..', '..', '..', 'modules', 'a.css');
            const expectedB = path.join('..', '..', '..', '..', 'modules', 'b.css');

            expect(browserJSON.dependencies.length, 'both dependencies must be added').to.equal(2);
            expect(browserJSON.dependencies[0], 'first dependency must match').to.equal(expectedA);
            expect(browserJSON.dependencies[1], 'second dependency must match').to.equal(expectedB);
        });

        it('Should leave dependencies unchanged when webDependencies is empty', () => {
            const service = getService();
            const browserJSON = { dependencies: ['existing'] };
            const moduleExtension = createModule({ webDependencies: [] });

            service.addMouldeDependencies(browserJSON, moduleExtension, true);

            expect(browserJSON.dependencies, 'empty web dependencies must not modify the JSON').to.deep.equal(['existing']);
        });

        it('Should use plugins folder when module extension is external', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule({ external: true, webDependencies: ['dep.css'] });

            service.addMouldeDependencies(browserJSON, moduleExtension, true);

            expect(browserJSON.dependencies[0], 'external modules must resolve under plugins').to.include('plugins');
        });

        it('Should use modules folder when module extension is not external', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule({ external: false, webDependencies: ['dep.css'] });

            service.addMouldeDependencies(browserJSON, moduleExtension, true);

            expect(browserJSON.dependencies[0], 'internal modules must resolve under modules').to.include('modules');
        });

        it('Should preserve existing unrelated dependencies', () => {
            const service = getService();
            const browserJSON = { dependencies: ['unrelated'] };
            const moduleExtension = createModule({ external: false, webDependencies: ['dep.css'] });

            service.addMouldeDependencies(browserJSON, moduleExtension, true);

            expect(browserJSON.dependencies[0], 'existing dependencies must remain first').to.equal('unrelated');
            expect(browserJSON.dependencies.length, 'only one dependency must be added').to.equal(2);
        });

        it('Should join subfolder dependencies to the module prePath', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule({ external: false, webDependencies: [path.join('sub', 'dep.css')] });

            service.addMouldeDependencies(browserJSON, moduleExtension, true);

            const expected = path.join('..', '..', '..', '..', 'modules', 'sub', 'dep.css');
            expect(browserJSON.dependencies[0], 'subfolder dependencies must be joined').to.equal(expected);
        });

        it('Should use exactly four parent segments for internal app and internal module', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule({ external: false, webDependencies: ['dep.css'] });

            service.addMouldeDependencies(browserJSON, moduleExtension, true);

            const expected = path.join('..', '..', '..', '..', 'modules', 'dep.css');
            expect(browserJSON.dependencies[0], 'root path must contain exactly four parent segments').to.equal(expected);
        });

        it('Should use the agent-portal frontend path for non-internal app and internal module', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule({ external: false, webDependencies: ['dep.css'] });

            service.addMouldeDependencies(browserJSON, moduleExtension, false);

            const expected = path.join(
                '..', '..', '..', '..', '..',
                'frontend-applications', 'agent-portal', 'modules', 'dep.css'
            );
            expect(browserJSON.dependencies[0], 'non-internal apps must point into agent-portal modules').to.equal(expected);
        });

        it('Should use five parent segments for non-internal app and external module', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule({ external: true, webDependencies: ['dep.css'] });

            service.addMouldeDependencies(browserJSON, moduleExtension, false);

            const expected = path.join('..', '..', '..', '..', '..', 'plugins', 'dep.css');
            expect(browserJSON.dependencies[0], 'external app + external module must use five parent segments').to.equal(expected);
        });

        it('Should throw when webDependencies is undefined', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const moduleExtension = createModule();
            delete moduleExtension.webDependencies;

            expect(
                () => service.addMouldeDependencies(browserJSON, moduleExtension, true),
                'missing webDependencies currently causes a TypeError'
            ).to.throw();
        });

        it('Should not mutate the module extension webDependencies array', () => {
            const service = getService();
            const browserJSON = { dependencies: [] };
            const webDependencies = ['dep.css'];
            const moduleExtension = createModule({ external: false, webDependencies });

            service.addMouldeDependencies(browserJSON, moduleExtension, true);

            expect(webDependencies, 'the input dependency list must remain unchanged').to.deep.equal(['dep.css']);
        });

    });

    describe('saveBrowserJSON', () => {

        it('Should resolve when jsonfile.writeFile reports no error', async () => {
            const service = getService();

            await service.saveBrowserJSON({ dependencies: [] }, 'browser.json');

            expect(jsonfileCalls.length, 'writeFile must be called').to.equal(1);
        });

        it('Should write to a path joined with the destination', async () => {
            const service = getService();

            await service.saveBrowserJSON({ dependencies: [] }, path.join('some', 'browser.json'));

            expect(
                jsonfileCalls[0].filePath,
                'the destination must be joined into an absolute file path'
            ).to.include(path.join('some', 'browser.json'));
        });

        it('Should pass the browser JSON object to jsonfile.writeFile', async () => {
            const service = getService();
            const browserJSON = { dependencies: ['a'] };

            await service.saveBrowserJSON(browserJSON, 'browser.json');

            expect(jsonfileCalls[0].data, 'the JSON payload must be forwarded').to.equal(browserJSON);
        });

        it('Should reject and log when jsonfile.writeFile reports an error', async () => {
            const service = getService();
            jsonfileImpl = (_filePath: string, _data: any, cb: (err?: Error) => void) => {
                cb(new Error('file fail'));
            };

            // SUSPECTED BUG: resolve() is called after reject(), but the promise remains rejected.
            await expect(
                service.saveBrowserJSON({ dependencies: [] }, 'browser.json'),
                'file errors must reject the promise'
            ).to.be.rejectedWith('file fail');

            expect(logErrors.length, 'file errors must be logged').to.be.greaterThan(0);
            expect(logErrors[0][0], 'the file error message must be logged').to.equal('file fail');
        });

        it('Should include parent path segments in the written file path', async () => {
            const service = getService();
            const destination = path.join('..', '..', 'modules', 'app', 'browser.json');

            await service.saveBrowserJSON({ dependencies: [] }, destination);

            expect(
                jsonfileCalls[0].filePath,
                'parent segments must be resolved into the final path'
            ).to.include(path.join('modules', 'app', 'browser.json'));
        });

    });

    describe('buildMarkoApplications', () => {

        it('Should set ready to true after building zero applications', async () => {
            const service = getService();
            service.appIsReady = async () => true;

            await service.buildMarkoApplications([]);

            expect(service.ready, 'the service must be ready after an empty build').to.be.true;
        });

        it('Should start ready as false when appIsReady is triggered', async () => {
            const service = getService();
            const readyStates: boolean[] = [];

            service.appIsReady = async () => {
                readyStates.push(service.ready);
                return true;
            };

            await service.buildMarkoApplications([]);

            expect(readyStates.length, 'appIsReady must be triggered').to.equal(1);
            expect(readyStates[0], 'ready must be false at the start of the build').to.be.false;
        });

        it('Should filter applications by name using BUILD_MARKO_APPLICATIONS', async () => {
            const service = getService();
            const app1 = createApp({ name: 'n1', path: 'p1' });
            const app2 = createApp({ name: 'n2', path: 'p2' });
            const built: any[] = [];

            configEnv.BUILD_MARKO_APPLICATIONS = 'n2';
            service.appIsReady = async () => true;
            service.buildApplication = async (_template: any, app: any) => {
                built.push(app);
            };

            stubModuleLoad(
                (request) => request.includes(path.join('modules', 'p2')),
                () => ({ default: {} })
            );

            await service.buildMarkoApplications([app1, app2]);

            expect(built.length, 'only the selected app name must be built').to.equal(1);
            expect(built[0].name, 'the selected app must be built').to.equal('n2');
        });

        it('Should not trim spaces from BUILD_MARKO_APPLICATIONS entries', async () => {
            const service = getService();
            const app1 = createApp({ name: 'n1', path: 'p1' });
            const app2 = createApp({ name: 'n2', path: 'p2' });
            const built: any[] = [];

            configEnv.BUILD_MARKO_APPLICATIONS = 'n1, n2';
            service.appIsReady = async () => true;
            service.buildApplication = async (_template: any, app: any) => {
                built.push(app);
            };

            stubModuleLoad(
                (request) => request.includes(path.join('modules', 'p1')),
                () => ({ default: {} })
            );

            await service.buildMarkoApplications([app1, app2]);

            expect(built.length, 'entries with leading spaces are not matched').to.equal(1);
            expect(built[0].name, 'only the exact first entry must be built').to.equal('n1');
        });

        it('Should build all applications when BUILD_MARKO_APPLICATIONS is not set', async () => {
            const service = getService();
            const app1 = createApp({ name: 'n1', path: 'p1' });
            const app2 = createApp({ name: 'n2', path: 'p2' });
            const built: any[] = [];

            service.appIsReady = async () => true;
            service.buildApplication = async (_template: any, app: any) => {
                built.push(app);
            };

            stubModuleLoad(
                (request) => request.includes(path.join('modules', 'p1')) || request.includes(path.join('modules', 'p2')),
                () => ({ default: {} })
            );

            await service.buildMarkoApplications([app1, app2]);

            expect(built.length, 'without env filter all apps must be built').to.equal(2);
        });

        it('Should log the number of applications to build', async () => {
            const service = getService();
            service.appIsReady = async () => true;
            service.buildApplication = async () => undefined;

            await service.buildMarkoApplications([]);

            expect(hasLog(logInfos, 'Build 0 marko applications'), 'the build count must be logged').to.be.true;
        });

        it('Should set appNames to the names of the applications being built', async () => {
            const service = getService();
            const app1 = createApp({ name: 'n1', path: 'p1' });
            const app2 = createApp({ name: 'n2', path: 'p2' });

            service.appIsReady = async () => true;
            service.buildApplication = async () => undefined;

            stubModuleLoad(
                (request) => request.includes(path.join('modules', 'p1')) || request.includes(path.join('modules', 'p2')),
                () => ({ default: {} })
            );

            await service.buildMarkoApplications([app1, app2]);

            expect(service.appNames, 'appNames must reflect the applications passed to build').to.deep.equal(['n1', 'n2']);
        });

        it('Should require templates from modules folder for internal applications', async () => {
            const service = getService();
            const app = createApp({ internal: true, path: 'internalApp' });

            service.appIsReady = async () => true;
            service.buildApplication = async () => undefined;

            stubModuleLoad(
                (request) => request.includes(path.join('modules', 'internalApp')),
                () => ({ default: {} })
            );

            await service.buildMarkoApplications([app]);

            const request = moduleLoadRequests.find((r) => r.includes(path.join('modules', 'internalApp')));
            expect(request, 'the template path must be required').to.not.be.undefined;
            expect(path.basename(request as string), 'the template path must end with the app path').to.equal('internalApp');
            expect(path.basename(path.dirname(request as string)), 'internal apps must use modules folder').to.equal('modules');
        });

        it('Should require templates from plugins folder for non-internal applications', async () => {
            const service = getService();
            const app = createApp({ internal: false, path: 'externalApp' });

            service.appIsReady = async () => true;
            service.buildApplication = async () => undefined;

            stubModuleLoad(
                (request) => request.includes(path.join('plugins', 'externalApp')),
                () => ({ default: {} })
            );

            await service.buildMarkoApplications([app]);

            const request = moduleLoadRequests.find((r) => r.includes(path.join('plugins', 'externalApp')));
            expect(request, 'the template path must be required').to.not.be.undefined;
            expect(path.basename(request as string), 'the template path must end with the app path').to.equal('externalApp');
            expect(path.basename(path.dirname(request as string)), 'non-internal apps must use plugins folder').to.equal('plugins');
        });

        it('Should pass the default export of the required template to buildApplication', async () => {
            const service = getService();
            const app = createApp({ path: 'app1' });
            const templateDefault = { render: async () => undefined };
            const buildCalls: any[] = [];

            service.appIsReady = async () => true;
            service.buildApplication = async (template: any) => {
                buildCalls.push(template);
            };

            stubModuleLoad(
                (request) => request.includes(path.join('modules', 'app1')),
                () => ({ default: templateDefault })
            );

            await service.buildMarkoApplications([app]);

            expect(buildCalls.length, 'buildApplication must be called').to.equal(1);
            expect(buildCalls[0], 'the default template export must be passed').to.equal(templateDefault);
        });

        it('Should log start messages for each application', async () => {
            const service = getService();
            const app1 = createApp({ name: 'n1', path: 'p1' });
            const app2 = createApp({ name: 'n2', path: 'p2' });

            service.appIsReady = async () => true;
            service.buildApplication = async () => undefined;

            stubModuleLoad(
                (request) => request.includes(path.join('modules', 'p1')) || request.includes(path.join('modules', 'p2')),
                () => ({ default: {} })
            );

            await service.buildMarkoApplications([app1, app2]);

            expect(hasLog(logInfos, '[MARKO] Start - App Build n1'), 'first app start must be logged').to.be.true;
            expect(hasLog(logInfos, '[MARKO] Start - App Build n2'), 'second app start must be logged').to.be.true;
        });

        it('Should propagate template require errors and remain not ready', async () => {
            const service = getService();
            const app = createApp({ path: 'boomApp' });

            service.appIsReady = async () => true;

            stubModuleLoadError(
                (request) => request.includes(path.join('modules', 'boomApp')),
                new Error('template fail')
            );

            let caught: Error | undefined;
            try {
                await service.buildMarkoApplications([app]);
            } catch (error) {
                caught = error as Error;
            }

            expect(caught, 'template require errors must propagate').to.be.instanceOf(Error);
            expect((caught as Error).message, 'the original require error must be thrown').to.equal('template fail');
            expect(service.ready, 'ready must not be set after a failed build').to.be.false;
        });

    });

    describe('buildApplication', () => {

        it('Should set currentApp to the application name', async () => {
            const service = getService();
            const app = createApp({ name: 'current-app' });

            service.configureLasso = () => undefined;

            await service.buildApplication({ render: async () => undefined }, app);

            expect(service.currentApp, 'currentApp must track the app being built').to.equal('current-app');
        });

        it('Should configure lasso with the base route from the environment', async () => {
            const service = getService();
            const app = createApp({ baseRouteENV: 'MY_ROUTE' });
            const configureCalls: string[] = [];

            configEnv.MY_ROUTE = '/base';
            service.configureLasso = (baseRoute: string) => {
                configureCalls.push(baseRoute);
            };

            await service.buildApplication({ render: async () => undefined }, app);

            expect(configureCalls.length, 'lasso must be configured once').to.equal(1);
            expect(configureCalls[0], 'the environment base route must be used').to.equal('/base');
        });

        it('Should configure lasso with an empty base route when environment value is missing', async () => {
            const service = getService();
            const app = createApp({ baseRouteENV: 'MISSING_ROUTE' });
            const configureCalls: string[] = [];

            service.configureLasso = (baseRoute: string) => {
                configureCalls.push(baseRoute);
            };

            await service.buildApplication({ render: async () => undefined }, app);

            expect(configureCalls[0], 'missing env value must fall back to empty string').to.equal('');
        });

        it('Should render the template with an empty object', async () => {
            const service = getService();
            const renderArgs: any[] = [];

            service.configureLasso = () => undefined;

            await service.buildApplication({
                render: async (model: any) => {
                    renderArgs.push(model);
                }
            }, createApp());

            expect(renderArgs.length, 'template render must be called').to.equal(1);
            expect(renderArgs[0], 'render must receive an empty model').to.deep.equal({});
        });

        it('Should remove the application name from appNames after a successful build', async () => {
            const service = getService();
            const app = createApp({ name: 'app1' });

            service.appNames = ['app1', 'other'];
            service.configureLasso = () => undefined;

            await service.buildApplication({ render: async () => undefined }, app);

            expect(service.appNames, 'the built app must be removed from pending names').to.deep.equal(['other']);
        });

        it('Should not change appNames when the application name is not pending', async () => {
            const service = getService();
            const app = createApp({ name: 'missing' });

            service.appNames = ['other'];
            service.configureLasso = () => undefined;

            await service.buildApplication({ render: async () => undefined }, app);

            expect(service.appNames, 'unknown app names must not affect pending names').to.deep.equal(['other']);
        });

        it('Should log the finished build with the elapsed seconds', async () => {
            const service = getService();
            const app = createApp({ name: 'app1' });

            service.configureLasso = () => undefined;

            originalDateNow = Date.now;
            let now = 1000;
            Date.now = () => now;

            try {
                const template = {
                    render: async () => {
                        now = 2000;
                    }
                };

                await service.buildApplication(template, app);

                expect(
                    hasLog(logInfos, '[MARKO] Finished - App Build for app1 in 1s.'),
                    'the duration must be computed from Date.now values'
                ).to.be.true;
            } finally {
                Date.now = originalDateNow;
                originalDateNow = undefined;
            }
        });

        it('Should log render errors without failing the build', async () => {
            const service = getService();
            const app = createApp({ name: 'app1' });
            const renderError = new Error('render fail');

            service.configureLasso = () => undefined;

            const template = {
                render: () => Promise.reject(renderError)
            };

            await service.buildApplication(template, app);

            expect(logErrors.length, 'render rejections must be logged').to.be.greaterThan(0);
            expect(logErrors[0][0], 'the render error object must be logged').to.equal(renderError);
        });

        it('Should still log finished when render rejects', async () => {
            const service = getService();
            const app = createApp({ name: 'app1' });

            service.configureLasso = () => undefined;

            const template = {
                render: () => Promise.reject(new Error('render fail'))
            };

            await service.buildApplication(template, app);

            expect(hasLog(logInfos, '[MARKO] Finished - App Build for app1'), 'finished must be logged after handled render error').to.be.true;
        });

        it('Should catch configureLasso errors and log an application error', async () => {
            const service = getService();
            const app = createApp({ name: 'app1' });

            service.configureLasso = () => {
                throw new Error('lasso fail');
            };

            await service.buildApplication({ render: async () => undefined }, app);

            expect(logErrors.length, 'configuration errors must be logged').to.be.greaterThan(1);
            expect(
                logErrors[0][0],
                'the application error message must match the current implementation'
            ).to.equal('Error building wep application: [object Object]');
        });

        it('Should log the thrown error when configureLasso fails', async () => {
            const service = getService();
            const app = createApp({ name: 'app1' });
            const configureError = new Error('lasso fail');

            service.configureLasso = () => {
                throw configureError;
            };

            await service.buildApplication({ render: async () => undefined }, app);

            expect(logErrors[1][0], 'the original error must be logged').to.equal(configureError);
        });

        it('Should catch synchronous errors when template.render is not a function', async () => {
            const service = getService();
            const app = createApp({ name: 'app1' });

            service.configureLasso = () => undefined;

            await service.buildApplication({}, app);

            expect(logErrors.length, 'synchronous template errors must be caught and logged').to.equal(2);
            expect(logErrors[0][0], 'the application error message must be logged').to.equal('Error building wep application: [object Object]');
        });

    });

    describe('configureLasso', () => {

        it('Should clear the require cache for the current config name', () => {
            const service = getService();
            const clearCalls: string[] = [];

            service.clearRequireCache = (cachePath: string) => {
                clearCalls.push(cachePath);
            };

            stubModuleLoad(
                (request) => request.endsWith(service.configName),
                () => ({})
            );

            service.configureLasso('base');

            expect(clearCalls.length, 'the config cache must be cleared').to.equal(1);
            expect(clearCalls[0], 'the current config name must be cleared').to.equal('lasso.dev.config.json');
        });

        it('Should require the lasso config from the parent directory', () => {
            const service = getService();

            service.clearRequireCache = () => undefined;

            stubModuleLoad(
                (request) => request.endsWith(service.configName),
                () => ({})
            );

            service.configureLasso('base');

            const request = moduleLoadRequests.find((r) => r.endsWith(service.configName));
            expect(request, 'the lasso config must be required').to.not.be.undefined;
            expect(path.basename(request as string), 'the config file name must be used').to.equal(service.configName);
        });

        it('Should log the lasso config path', () => {
            const service = getService();

            service.clearRequireCache = () => undefined;

            stubModuleLoad(
                (request) => request.endsWith(service.configName),
                () => ({})
            );

            service.configureLasso('base');

            expect(hasLog(logInfos, '[MARKO] use lasso.js config:'), 'the config path must be logged').to.be.true;
        });

        it('Should set urlPrefix with the given base route', () => {
            const service = getService();
            const config = {};

            service.clearRequireCache = () => undefined;

            stubModuleLoad(
                (request) => request.endsWith(service.configName),
                () => config
            );

            service.configureLasso('base');

            expect((config as any).urlPrefix, 'base route must be prefixed').to.equal('base/static/applications');
        });

        it('Should set urlPrefix with leading slash when base route is empty', () => {
            const service = getService();
            const config = {};

            service.clearRequireCache = () => undefined;

            stubModuleLoad(
                (request) => request.endsWith(service.configName),
                () => config
            );

            service.configureLasso('');

            expect((config as any).urlPrefix, 'empty base route must produce a root url prefix').to.equal('/static/applications');
        });

        it('Should not normalize duplicate slashes in the base route', () => {
            const service = getService();
            const config = {};

            service.clearRequireCache = () => undefined;

            stubModuleLoad(
                (request) => request.endsWith(service.configName),
                () => config
            );

            service.configureLasso('base/');

            expect((config as any).urlPrefix, 'the implementation concatenates without normalization').to.equal('base//static/applications');
        });

        it('Should pass the mutated config to lasso.configure', () => {
            const service = getService();
            const config = { existing: true };

            service.clearRequireCache = () => undefined;

            stubModuleLoad(
                (request) => request.endsWith(service.configName),
                () => config
            );

            service.configureLasso('base');

            expect(lassoConfigureCalls.length, 'lasso.configure must be called').to.equal(1);
            expect(lassoConfigureCalls[0], 'the same config object must be passed').to.equal(config);
            expect(lassoConfigureCalls[0].urlPrefix, 'the config must include the generated urlPrefix').to.equal('base/static/applications');
        });

        it('Should propagate errors when the lasso config cannot be required', () => {
            const service = getService();

            service.clearRequireCache = () => undefined;

            stubModuleLoadError(
                (request) => request.endsWith(service.configName),
                new Error('config fail')
            );

            expect(
                () => service.configureLasso('base'),
                'require errors must propagate'
            ).to.throw('config fail');
        });

        it('Should propagate errors from lasso.configure', () => {
            const service = getService();

            service.clearRequireCache = () => undefined;

            stubModuleLoad(
                (request) => request.endsWith(service.configName),
                () => ({})
            );

            lassoConfigureImpl = () => {
                throw new Error('lasso configure fail');
            };

            expect(
                () => service.configureLasso('base'),
                'lasso configuration errors must propagate'
            ).to.throw('lasso configure fail');
        });

        it('Should use the production config name when the service was created in production mode', () => {
            (ServerUtil as any).isProductionMode = () => true;
            delete (MarkoService as any).INSTANCE;

            const service = getService();
            const clearCalls: string[] = [];

            service.clearRequireCache = (cachePath: string) => {
                clearCalls.push(cachePath);
            };

            stubModuleLoad(
                (request) => request.endsWith('lasso.prod.config.json'),
                () => ({})
            );

            service.configureLasso('base');

            expect(clearCalls[0], 'production service must clear the prod config').to.equal('lasso.prod.config.json');
            expect(lassoConfigureCalls.length, 'lasso must be configured for prod config').to.equal(1);
        });

    });

    describe('appIsReady', () => {

        it('Should return true immediately when ready is already true', async () => {
            const service = getService();
            service.ready = true;

            const result = await service.appIsReady();

            expect(result, 'ready service must resolve true').to.be.true;
        });

        it('Should not call waitForReadyState when ready is already true', async () => {
            const service = getService();
            service.ready = true;

            let waitCalls = 0;
            service.waitForReadyState = async () => {
                waitCalls++;
            };

            await service.appIsReady();

            expect(waitCalls, 'no waiting is needed when ready').to.equal(0);
        });

        it('Should wait up to twenty times when ready stays false', async () => {
            const service = getService();
            service.ready = false;

            let waitCalls = 0;
            service.waitForReadyState = async () => {
                waitCalls++;
            };

            await service.appIsReady();

            expect(waitCalls, 'the loop must stop after 20 attempts').to.equal(20);
        });

        it('Should return false after twenty unsuccessful waits', async () => {
            const service = getService();
            service.ready = false;

            service.waitForReadyState = async () => undefined;

            const result = await service.appIsReady();

            expect(result, 'timeout must result in false').to.be.false;
        });

        it('Should stop waiting when ready becomes true', async () => {
            const service = getService();
            service.ready = false;

            let waitCalls = 0;
            service.waitForReadyState = async (_wait: number, tryCount: number) => {
                waitCalls++;
                if (tryCount === 3) {
                    service.ready = true;
                }
            };

            const result = await service.appIsReady();

            expect(waitCalls, 'waiting must stop once ready becomes true').to.equal(3);
            expect(result, 'the service must report ready').to.be.true;
        });

        it('Should pass increasing try counts to waitForReadyState', async () => {
            const service = getService();
            service.ready = false;

            const tryCounts: number[] = [];
            service.waitForReadyState = async (_wait: number, tryCount: number) => {
                tryCounts.push(tryCount);
                if (tryCount === 3) {
                    service.ready = true;
                }
            };

            await service.appIsReady();

            expect(tryCounts, 'try count must increment from 1').to.deep.equal([1, 2, 3]);
        });

        it('Should use LASSO_TIMEOUT divided by twenty as wait time', async () => {
            const service = getService();
            service.ready = false;
            process.env.LASSO_TIMEOUT = '40';

            const waits: number[] = [];
            service.waitForReadyState = async (waitTime: number) => {
                waits.push(waitTime);
                service.ready = true;
            };

            await service.appIsReady();

            expect(waits[0], 'wait time must be derived from LASSO_TIMEOUT').to.equal(2);
        });

        it('Should fall back to 360000 when LASSO_TIMEOUT is zero or invalid', async () => {
            const service = getService();
            service.ready = false;
            process.env.LASSO_TIMEOUT = '0';

            const waits: number[] = [];
            service.waitForReadyState = async (waitTime: number) => {
                waits.push(waitTime);
                service.ready = true;
            };

            await service.appIsReady();

            expect(waits[0], 'zero timeout must fall back to the default').to.equal(18000);
        });

    });

    describe('waitForReadyState', () => {

        it('Should resolve after the given wait time', async () => {
            const service = getService();
            service.ready = false;
            service.currentApp = 'app1';
            service.appNames = [];

            await service.waitForReadyState(1, 1);

            expect(logInfos.length, 'a progress log must be emitted while not ready').to.equal(1);
        });

        it('Should log progress when the service is not ready', async () => {
            const service = getService();
            service.ready = false;
            service.currentApp = 'app1';
            service.appNames = ['a', 'b'];

            await service.waitForReadyState(1, 1);

            expect(
                logInfos[0][0],
                'progress message must include count, duration, current app and pending apps'
            ).to.equal('[MARKO] (01 - 0.001s) In Progress - App Build app1 (pending: a, b)');
        });

        it('Should pad single digit try counts with a leading zero', async () => {
            const service = getService();
            service.ready = false;
            service.currentApp = 'app1';
            service.appNames = [];

            await service.waitForReadyState(1, 5);

            expect(String(logInfos[0][0]), 'try count must be padded to two digits').to.include('(05 -');
        });

        it('Should include current app and pending app names in the progress log', async () => {
            const service = getService();
            service.ready = false;
            service.currentApp = 'current';
            service.appNames = ['x', 'y'];

            await service.waitForReadyState(1, 2);

            expect(String(logInfos[0][0]), 'current app must be included').to.include('App Build current');
            expect(String(logInfos[0][0]), 'pending apps must be joined with comma').to.include('pending: x, y');
        });

        it('Should not log when the service is already ready', async () => {
            const service = getService();
            service.ready = true;

            await service.waitForReadyState(1, 1);

            expect(logInfos.length, 'ready state must not produce progress logs').to.equal(0);
        });

        it('Should calculate duration from waitForTime and tryCount', async () => {
            const service = getService();
            service.ready = false;
            service.currentApp = 'app1';
            service.appNames = [];

            await service.waitForReadyState(1, 12);

            expect(
                logInfos[0][0],
                'duration must be waitForTime * tryCount / 1000'
            ).to.equal('[MARKO] (12 - 0.012s) In Progress - App Build app1 (pending: )');
        });

    });

    describe('clearRequireCache', () => {

        it('Should not throw for a path that cannot be resolved', () => {
            const service = getService();

            expect(
                () => service.clearRequireCache('./definitely-missing-file-xyz.json'),
                'resolve errors must be swallowed'
            ).to.not.throw();
        });

        it('Should delete an existing require cache entry for a resolvable path', () => {
            const service = getService();
            const target = require.resolve('chai');
            const backup = require.cache[target];

            try {
                (require.cache as any)[target] = { id: target, filename: target, loaded: true };

                service.clearRequireCache(target);

                expect((require.cache as any)[target], 'the cache entry must be removed').to.be.undefined;
            } finally {
                if (backup) {
                    (require.cache as any)[target] = backup;
                } else {
                    delete (require.cache as any)[target];
                }
            }
        });

        it('Should not throw when the resolved path is not in the require cache', () => {
            const service = getService();
            const target = require.resolve('chai');
            const backup = require.cache[target];

            try {
                delete (require.cache as any)[target];

                expect(
                    () => service.clearRequireCache(target),
                    'missing cache entries must be ignored'
                ).to.not.throw();
            } finally {
                if (backup) {
                    (require.cache as any)[target] = backup;
                }
            }
        });

        it('Should leave unrelated require cache entries untouched', () => {
            const service = getService();
            const target = require.resolve('chai');
            const other = require.resolve('jsonfile');
            const targetBackup = require.cache[target];
            const otherBackup = require.cache[other];

            try {
                (require.cache as any)[target] = { id: target, filename: target, loaded: true };

                service.clearRequireCache(target);

                expect((require.cache as any)[other], 'unrelated cache entries must remain').to.equal(otherBackup);
            } finally {
                if (targetBackup) {
                    (require.cache as any)[target] = targetBackup;
                } else {
                    delete (require.cache as any)[target];
                }
            }
        });

    });

});
