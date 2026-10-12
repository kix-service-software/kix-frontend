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

import { MarkoService } from '../../../../../frontend-applications/agent-portal/server/services/MarkoService';
import { PluginService } from '../../../../../server/services/PluginService';
import { LoggingService } from '../../../../../server/services/LoggingService';
import { ConfigurationService } from '../../../../../server/services/ConfigurationService';
import { ServerUtil } from '../../../../../server/ServerUtil';
import { AgentPortalExtensions } from '../../../../../frontend-applications/agent-portal/server/extensions/AgentPortalExtensions';
import path from 'path';

chai.use(chaiAsPromised);
const expect = chai.expect;

const Module = require('module');
const jsonfileDependency = require('jsonfile');
const lassoDependency = require('lasso');

describe('Server / Services / MarkoService', () => {

    let service: MarkoService;

    let originalInstance: any;
    let originalServerUtilIsProductionMode: any;
    let originalLoggingGetInstance: any;
    let originalPluginGetInstance: any;
    let originalConfigurationGetEnvString: any;
    let originalModuleLoad: any;
    let originalJsonfileWriteFile: any;
    let originalJsonfileDefaultWriteFile: any;
    let originalLassoConfigure: any;
    let originalLassoDefaultConfigure: any;
    let originalEnvLassoTimeout: string | undefined;
    let originalDateNow: any;
    let originalSetTimeout: any;

    let infoLogs: any[];
    let warningLogs: any[];
    let errorLogs: any[];
    let pluginExtensionCalls: any[];
    let configCalls: string[];
    let envStrings: { [key: string]: string | undefined };
    let markoApplications: any[];
    let moduleExtensions: any[];
    let moduleLoadStubs: Array<{ matcher: (request: string) => boolean; factory: () => any }>;
    let moduleLoadRequests: string[];
    let jsonWriteCalls: Array<{ filePath: string; data: any }>;
    let jsonWriteBehavior: (callback: (error?: Error) => void, filePath: string, data: any) => void;
    let lassoConfigureCalls: any[];
    let lassoConfigureBehavior: (config: any) => void;

    function createInternalApp(): any {
        return {
            name: 'internal-app',
            applicationName: 'internal-application',
            path: 'internal-test-app',
            internal: true,
            baseRouteENV: 'INTERNAL_ROUTE'
        };
    }

    function createExternalApp(): any {
        return {
            name: 'external-app',
            applicationName: 'external-application',
            path: 'external-test-app',
            internal: false,
            baseRouteENV: 'EXTERNAL_ROUTE'
        };
    }

    function addModuleLoadStub(matcher: (request: string) => boolean, factory: () => any): void {
        moduleLoadStubs.push({ matcher, factory });
    }

    function stubInitializeCollaborators(): {
        registerCalls: any[];
        buildCalls: any[];
        callOrder: string[];
    } {
        const registerCalls: any[] = [];
        const buildCalls: any[] = [];
        const callOrder: string[] = [];

        (service as any).registerModules = async (applications: any[], modules: any[]) => {
            callOrder.push('registerModules');
            registerCalls.push({ applications, modules });
        };

        (service as any).buildMarkoApplications = async (applications: any[]) => {
            callOrder.push('buildMarkoApplications');
            buildCalls.push(applications);
        };

        return { registerCalls, buildCalls, callOrder };
    }

    function stubRegisterApplicationModule(): { calls: any[]; order: string[] } {
        const calls: any[] = [];
        const order: string[] = [];

        (service as any).registerApplicationModule = async (application: any, moduleExtension: any) => {
            calls.push({ application, moduleExtension });
            order.push(application.name);
        };

        return { calls, order };
    }

    function stubTemplateForApp(app: any, template: any): void {
        addModuleLoadStub(
            (request: string) => request.includes(app.path) && !request.endsWith('browser.json'),
            () => ({ default: template })
        );
    }

    function stubLassoConfig(config: any): void {
        addModuleLoadStub(
            (request: string) => request.endsWith((service as any).configName),
            () => config
        );
    }

    async function expectRejected(promise: Promise<any>, expectedMessage: string, why: string): Promise<void> {
        let error: any;
        try {
            await promise;
        } catch (e) {
            error = e;
        }

        expect(error, why).to.not.be.undefined;
        const message = error instanceof Error ? error.message : String(error);
        expect(message, why).to.equal(expectedMessage);
    }

    function expectThrows(fn: () => any, expectedMessage: string, why: string): void {
        let error: any;
        try {
            fn();
        } catch (e) {
            error = e;
        }

        expect(error, why).to.not.be.undefined;
        const message = error instanceof Error ? error.message : String(error);
        expect(message, why).to.equal(expectedMessage);
    }

    beforeEach(() => {
        originalInstance = (MarkoService as any).INSTANCE;
        (MarkoService as any).INSTANCE = undefined;

        infoLogs = [];
        warningLogs = [];
        errorLogs = [];
        pluginExtensionCalls = [];
        configCalls = [];
        envStrings = {};
        markoApplications = [createInternalApp(), createExternalApp()];
        moduleExtensions = [];
        moduleLoadStubs = [];
        moduleLoadRequests = [];
        jsonWriteCalls = [];
        lassoConfigureCalls = [];

        jsonWriteBehavior = (callback: (error?: Error) => void) => {
            callback();
        };

        lassoConfigureBehavior = (config: any) => {
            lassoConfigureCalls.push(config);
        };

        originalServerUtilIsProductionMode = ServerUtil.isProductionMode;
        (ServerUtil as any).isProductionMode = () => false;

        originalLoggingGetInstance = LoggingService.getInstance;
        (LoggingService as any).getInstance = () => ({
            info: (message: any) => {
                infoLogs.push(message);
            },
            warning: (message: any) => {
                warningLogs.push(message);
            },
            error: (message: any) => {
                errorLogs.push(message);
            }
        });

        originalPluginGetInstance = PluginService.getInstance;
        (PluginService as any).getInstance = () => ({
            getExtensions: async (extension: any) => {
                pluginExtensionCalls.push(extension);

                if (extension === AgentPortalExtensions.MARKO_APPLICATION) {
                    return markoApplications;
                }

                if (extension === AgentPortalExtensions.MODULES) {
                    return moduleExtensions;
                }

                return [];
            }
        });

        originalConfigurationGetEnvString = ConfigurationService.getEnvString;
        (ConfigurationService as any).getEnvString = (key: string) => {
            configCalls.push(key);
            return envStrings[key];
        };

        originalModuleLoad = Module._load;
        (Module as any)._load = function(request: string, parent: any, isMain: boolean) {
            moduleLoadRequests.push(request);

            for (const stub of moduleLoadStubs) {
                if (stub.matcher(request)) {
                    return stub.factory();
                }
            }

            return originalModuleLoad.call(this, request, parent, isMain);
        };

        originalJsonfileWriteFile = jsonfileDependency.writeFile;
        originalJsonfileDefaultWriteFile = jsonfileDependency.default
            ? jsonfileDependency.default.writeFile
            : undefined;

        const jsonfileStub = (filePath: string, data: any, callback: (error?: Error) => void) => {
            jsonWriteCalls.push({ filePath, data });
            jsonWriteBehavior(callback, filePath, data);
        };

        jsonfileDependency.writeFile = jsonfileStub;
        if (jsonfileDependency.default) {
            jsonfileDependency.default.writeFile = jsonfileStub;
        }

        originalLassoConfigure = lassoDependency.configure;
        originalLassoDefaultConfigure = lassoDependency.default
            ? lassoDependency.default.configure
            : undefined;

        const lassoStub = (config: any) => {
            lassoConfigureBehavior(config);
        };

        lassoDependency.configure = lassoStub;
        if (lassoDependency.default) {
            lassoDependency.default.configure = lassoStub;
        }

        originalEnvLassoTimeout = process.env.LASSO_TIMEOUT;
        process.env.LASSO_TIMEOUT = '20';

        service = MarkoService.getInstance();
    });

    afterEach(() => {
        (MarkoService as any).INSTANCE = originalInstance;

        (ServerUtil as any).isProductionMode = originalServerUtilIsProductionMode;
        (LoggingService as any).getInstance = originalLoggingGetInstance;
        (PluginService as any).getInstance = originalPluginGetInstance;
        (ConfigurationService as any).getEnvString = originalConfigurationGetEnvString;
        (Module as any)._load = originalModuleLoad;

        jsonfileDependency.writeFile = originalJsonfileWriteFile;
        if (jsonfileDependency.default) {
            jsonfileDependency.default.writeFile = originalJsonfileDefaultWriteFile !== undefined
                ? originalJsonfileDefaultWriteFile
                : originalJsonfileWriteFile;
        }

        lassoDependency.configure = originalLassoConfigure;
        if (lassoDependency.default) {
            lassoDependency.default.configure = originalLassoDefaultConfigure !== undefined
                ? originalLassoDefaultConfigure
                : originalLassoConfigure;
        }

        if (originalEnvLassoTimeout === undefined) {
            delete process.env.LASSO_TIMEOUT;
        } else {
            process.env.LASSO_TIMEOUT = originalEnvLassoTimeout;
        }

        if (originalDateNow) {
            Date.now = originalDateNow;
            originalDateNow = undefined;
        }

        if (originalSetTimeout) {
            global.setTimeout = originalSetTimeout;
            originalSetTimeout = undefined;
        }
    });

    describe('getInstance', () => {

        it('Should return the same instance for repeated calls', () => {
            const second = MarkoService.getInstance();

            expect(second, 'the service must be implemented as a singleton').to.equal(service);
        });

        it('Should choose dev lasso config outside production mode', () => {
            expect(
                (service as any).configName,
                'non-production mode must select the dev lasso config'
            ).to.equal('lasso.dev.config.json');
        });

        it('Should choose prod lasso config in production mode', () => {
            (MarkoService as any).INSTANCE = undefined;
            (ServerUtil as any).isProductionMode = () => true;

            const prodService = MarkoService.getInstance();

            expect(
                (prodService as any).configName,
                'production mode must select the prod lasso config'
            ).to.equal('lasso.prod.config.json');
        });

    });

    describe('initializeMarkoApplications', () => {

        it('Should request marko application and module extensions in order', async () => {
            markoApplications = [createInternalApp()];
            moduleExtensions = [];
            stubInitializeCollaborators();

            await service.initializeMarkoApplications();

            expect(
                pluginExtensionCalls,
                'initialization must query both extension types in source order'
            ).to.deep.equal([
                AgentPortalExtensions.MARKO_APPLICATION,
                AgentPortalExtensions.MODULES
            ]);
        });

        it('Should pass all applications to register and build when no names are provided', async () => {
            const { registerCalls, buildCalls } = stubInitializeCollaborators();

            await service.initializeMarkoApplications();

            expect(
                registerCalls[0].applications,
                'all discovered applications must be registered when no filter is given'
            ).to.deep.equal(markoApplications);

            expect(
                buildCalls[0],
                'all discovered applications must be built when no filter is given'
            ).to.deep.equal(markoApplications);
        });

        it('Should pass all applications when applicationNames is empty', async () => {
            const { registerCalls, buildCalls } = stubInitializeCollaborators();

            await service.initializeMarkoApplications([]);

            expect(
                registerCalls[0].applications,
                'an empty filter array must not filter applications'
            ).to.deep.equal(markoApplications);

            expect(
                buildCalls[0],
                'an empty filter array must not filter applications before build'
            ).to.deep.equal(markoApplications);
        });

        it('Should filter applications by applicationName when applicationNames is provided', async () => {
            const { buildCalls } = stubInitializeCollaborators();

            await service.initializeMarkoApplications(['external-application']);

            expect(
                buildCalls[0].length,
                'only the application with matching applicationName may remain'
            ).to.equal(1);

            expect(
                buildCalls[0][0].applicationName,
                'the matching application must be the external application'
            ).to.equal('external-application');
        });

        it('Should register and build only matching applications', async () => {
            const { registerCalls, buildCalls } = stubInitializeCollaborators();

            await service.initializeMarkoApplications(['internal-application']);

            expect(
                registerCalls[0].applications.length,
                'registration must receive only filtered applications'
            ).to.equal(1);

            expect(
                buildCalls[0].length,
                'build must receive only filtered applications'
            ).to.equal(1);

            expect(
                buildCalls[0][0].name,
                'the remaining application must be the internal application'
            ).to.equal('internal-app');
        });

        it('Should log a warning and skip register/build when no applications remain', async () => {
            markoApplications = [createInternalApp()];
            const { registerCalls, buildCalls } = stubInitializeCollaborators();

            await service.initializeMarkoApplications(['does-not-match']);

            expect(
                warningLogs.length,
                'a warning must be logged when no applications remain'
            ).to.equal(1);

            expect(
                registerCalls.length,
                'registration must be skipped when no applications remain'
            ).to.equal(0);

            expect(
                buildCalls.length,
                'build must be skipped when no applications remain'
            ).to.equal(0);
        });

        it('Should include undefined in warning when applicationNames is omitted', async () => {
            markoApplications = [];
            stubInitializeCollaborators();

            await service.initializeMarkoApplications();

            expect(
                warningLogs[0],
                'the warning must stringify undefined applicationNames'
            ).to.equal('[MARKO] stop error - no applications to build! (undefined)');
        });

        it('Should include empty parentheses in warning when applicationNames is empty', async () => {
            markoApplications = [];
            stubInitializeCollaborators();

            await service.initializeMarkoApplications([]);

            expect(
                warningLogs[0],
                'an empty filter array must render as empty parentheses'
            ).to.equal('[MARKO] stop error - no applications to build! ()');
        });

        it('Should include comma separated applicationNames in warning when no applications match', async () => {
            markoApplications = [];
            stubInitializeCollaborators();

            await service.initializeMarkoApplications(['a', 'b']);

            expect(
                warningLogs[0],
                'the warning must render the filter array as comma separated string'
            ).to.equal('[MARKO] stop error - no applications to build! (a,b)');
        });

        it('Should propagate errors from extension loading', async () => {
            (PluginService as any).getInstance = () => ({
                getExtensions: async () => {
                    throw new Error('extension load failed');
                }
            });

            await expectRejected(
                service.initializeMarkoApplications(),
                'extension load failed',
                'extension loading errors must propagate'
            );
        });

        it('Should call registerModules before buildMarkoApplications', async () => {
            const { callOrder } = stubInitializeCollaborators();

            await service.initializeMarkoApplications();

            expect(
                callOrder,
                'modules must be registered before applications are built'
            ).to.deep.equal(['registerModules', 'buildMarkoApplications']);
        });

        it('Should pass module extensions to registerModules', async () => {
            moduleExtensions = [{ external: false, webDependencies: [] }];
            const { registerCalls } = stubInitializeCollaborators();

            await service.initializeMarkoApplications();

            expect(
                registerCalls[0].modules,
                'module extensions must be forwarded to registration'
            ).to.deep.equal(moduleExtensions);
        });

        it('Should filter by applicationName not by name', async () => {
            markoApplications = [createInternalApp()];
            stubInitializeCollaborators();

            await service.initializeMarkoApplications(['internal-app']);

            expect(
                warningLogs.length,
                'the filter must compare against applicationName, not name'
            ).to.equal(1);
        });

    });

    describe('registerModules', () => {

        it('Should register a module only for applications listed in module extension', async () => {
            const apps = [createInternalApp(), createExternalApp()];
            const modules = [{ applications: ['internal-application'], external: false, webDependencies: [] }];
            const { calls } = stubRegisterApplicationModule();

            await (service as any).registerModules(apps, modules);

            expect(
                calls.length,
                'only listed applications may be registered'
            ).to.equal(1);

            expect(
                calls[0].application.applicationName,
                'the listed application must be registered'
            ).to.equal('internal-application');

            expect(
                calls[0].moduleExtension,
                'the module extension must be forwarded'
            ).to.equal(modules[0]);
        });

        it('Should skip module application names that do not match any application', async () => {
            const apps = [createInternalApp()];
            const modules = [{ applications: ['missing-application'], external: false, webDependencies: [] }];
            const { calls } = stubRegisterApplicationModule();

            await (service as any).registerModules(apps, modules);

            expect(
                calls.length,
                'unknown application names must not be registered'
            ).to.equal(0);
        });

        it('Should register a module for all applications when applications list is empty', async () => {
            const apps = [createInternalApp(), createExternalApp()];
            const modules = [{ applications: [], external: false, webDependencies: [] }];
            const { calls } = stubRegisterApplicationModule();

            await (service as any).registerModules(apps, modules);

            expect(
                calls.length,
                'empty applications list must register the module for every application'
            ).to.equal(2);
        });

        it('Should register a module for all applications when applications list is undefined', async () => {
            const apps = [createInternalApp(), createExternalApp()];
            const modules = [{ external: false, webDependencies: [] }];
            const { calls } = stubRegisterApplicationModule();

            await (service as any).registerModules(apps, modules);

            expect(
                calls.length,
                'undefined applications list must register the module for every application'
            ).to.equal(2);
        });

        it('Should process every module extension', async () => {
            const apps = [{ name: 'app-a', applicationName: 'app-a', path: 'app-a', internal: true }];
            const modules = [
                { applications: ['app-a'], external: false, webDependencies: [] },
                { applications: ['app-a'], external: true, webDependencies: [] }
            ];
            const { calls } = stubRegisterApplicationModule();

            await (service as any).registerModules(apps, modules);

            expect(
                calls.length,
                'each module extension must be processed'
            ).to.equal(2);
        });

        it('Should not register anything when no module extensions exist', async () => {
            const apps = [createInternalApp()];
            const { calls } = stubRegisterApplicationModule();

            await (service as any).registerModules(apps, []);

            expect(
                calls.length,
                'without module extensions no registration may happen'
            ).to.equal(0);
        });

        it('Should await module registrations sequentially', async () => {
            const apps = [
                { name: 'app-a', applicationName: 'app-a', path: 'app-a', internal: true },
                { name: 'app-b', applicationName: 'app-b', path: 'app-b', internal: true }
            ];
            const modules = [{ external: false, webDependencies: [] }];
            const order: string[] = [];

            (service as any).registerApplicationModule = async (application: any) => {
                await new Promise<void>((resolve) => {
                    setTimeout(() => {
                        order.push(application.name);
                        resolve();
                    }, 1);
                });
            };

            await (service as any).registerModules(apps, modules);

            expect(
                order,
                'registrations must be awaited in application order'
            ).to.deep.equal(['app-a', 'app-b']);
        });

        it('Should propagate errors from registerApplicationModule', async () => {
            const apps = [createInternalApp()];
            const modules = [{ external: false, webDependencies: [] }];

            (service as any).registerApplicationModule = async () => {
                throw new Error('register module failed');
            };

            await expectRejected(
                (service as any).registerModules(apps, modules),
                'register module failed',
                'registration errors must propagate'
            );
        });

    });

    describe('registerApplicationModule', () => {

        it('Should require browser.json from module folder for internal applications', async () => {
            const app = createInternalApp();
            const moduleExtension = { external: false, webDependencies: [] };
            const expected = path.join('..', '..', 'modules', app.path, 'browser.json');

            addModuleLoadStub(
                (request: string) => request === expected,
                () => ({ dependencies: [] })
            );

            await (service as any).registerApplicationModule(app, moduleExtension);

            expect(
                moduleLoadRequests,
                'internal applications must load browser.json from modules folder'
            ).to.include(expected);
        });

        it('Should require browser.json from plugin folder for external applications', async () => {
            const app = createExternalApp();
            const moduleExtension = { external: false, webDependencies: [] };
            const expected = path.join('..', '..', '..', '..', 'plugins', app.path, 'browser.json');

            addModuleLoadStub(
                (request: string) => request === expected,
                () => ({ dependencies: [] })
            );

            await (service as any).registerApplicationModule(app, moduleExtension);

            expect(
                moduleLoadRequests,
                'external applications must load browser.json from plugins folder'
            ).to.include(expected);
        });

        it('Should add module dependencies to loaded browser JSON', async () => {
            const app = createInternalApp();
            const moduleExtension = { external: false, webDependencies: ['dep.js'] };
            const browserJson = { dependencies: ['existing'] };
            const expectedDependency = path.join('..', '..', '..', '..', 'modules', 'dep.js');

            addModuleLoadStub(
                (request: string) => request.endsWith('browser.json'),
                () => browserJson
            );

            await (service as any).registerApplicationModule(app, moduleExtension);

            expect(
                jsonWriteCalls.length,
                'the modified browser JSON must be saved'
            ).to.equal(1);

            expect(
                jsonWriteCalls[0].data.dependencies,
                'dependencies must contain existing and newly added dependency'
            ).to.deep.equal(['existing', expectedDependency]);
        });

        it('Should save modified browser JSON to the browser JSON path', async () => {
            const app = createInternalApp();
            const moduleExtension = { external: false, webDependencies: [] };

            addModuleLoadStub(
                (request: string) => request.endsWith('browser.json'),
                () => ({ dependencies: [] })
            );

            await (service as any).registerApplicationModule(app, moduleExtension);

            expect(
                jsonWriteCalls[0].filePath,
                'the saved file path must point to the application browser.json'
            ).to.include(path.join('modules', app.path, 'browser.json'));
        });

        it('Should clear require cache for the browser JSON path', async () => {
            const app = createInternalApp();
            const moduleExtension = { external: false, webDependencies: [] };
            const clearCalls: string[] = [];
            const expected = path.join('..', '..', 'modules', app.path, 'browser.json');

            addModuleLoadStub(
                (request: string) => request === expected,
                () => ({ dependencies: [] })
            );

            (service as any).clearRequireCache = (cachePath: string) => {
                clearCalls.push(cachePath);
            };

            await (service as any).registerApplicationModule(app, moduleExtension);

            expect(
                clearCalls,
                'the browser.json require cache entry must be cleared'
            ).to.deep.equal([expected]);
        });

        it('Should call addMouldeDependencies with the application internal flag', async () => {
            const app = createExternalApp();
            const moduleExtension = { external: true, webDependencies: ['dep.js'] };
            const calls: any[] = [];

            addModuleLoadStub(
                (request: string) => request.endsWith('browser.json'),
                () => ({ dependencies: [] })
            );

            (service as any).addMouldeDependencies = (browserJSON: any, mod: any, internalApp: boolean) => {
                calls.push({ browserJSON, mod, internalApp });
            };

            await (service as any).registerApplicationModule(app, moduleExtension);

            expect(
                calls.length,
                'dependency registration must be called'
            ).to.equal(1);

            expect(
                calls[0].internalApp,
                'the application internal flag must be forwarded'
            ).to.equal(false);
        });

        it('Should reject and log when browser.json cannot be required', async () => {
            const app = createInternalApp();
            const moduleExtension = { external: false, webDependencies: [] };
            const expected = path.join('..', '..', 'modules', app.path, 'browser.json');

            addModuleLoadStub(
                (request: string) => request === expected,
                () => {
                    throw new Error('require fail');
                }
            );

            await expectRejected(
                (service as any).registerApplicationModule(app, moduleExtension),
                'require fail',
                'require errors must propagate'
            );

            expect(
                errorLogs.length,
                'registration error must be logged'
            ).to.equal(1);
        });

        it('Should include serialized application and module in register error log', async () => {
            const app = createInternalApp();
            const moduleExtension = { external: false, webDependencies: [] };
            const expected = path.join('..', '..', 'modules', app.path, 'browser.json');

            addModuleLoadStub(
                (request: string) => request === expected,
                () => {
                    throw new Error('require fail');
                }
            );

            try {
                await (service as any).registerApplicationModule(app, moduleExtension);
            } catch (e) {
                // expected
            }

            expect(
                errorLogs[0],
                'the error log must contain serialized application and module extension'
            ).to.equal(
                `Error while registerApplicationModule - application: ${JSON.stringify(app)} moduleExtension: ${JSON.stringify(moduleExtension)}`
            );
        });

        it('Should not save or clear require cache when browser.json require fails', async () => {
            const app = createInternalApp();
            const moduleExtension = { external: false, webDependencies: [] };
            const saveCalls: any[] = [];
            const clearCalls: string[] = [];

            addModuleLoadStub(
                (request: string) => request.endsWith('browser.json'),
                () => {
                    throw new Error('require fail');
                }
            );

            (service as any).saveBrowserJSON = async (browserJSON: any, destination: string) => {
                saveCalls.push({ browserJSON, destination });
            };

            (service as any).clearRequireCache = (cachePath: string) => {
                clearCalls.push(cachePath);
            };

            try {
                await (service as any).registerApplicationModule(app, moduleExtension);
            } catch (e) {
                // expected
            }

            expect(
                saveCalls.length,
                'save must not be called when require fails'
            ).to.equal(0);

            expect(
                clearCalls.length,
                'cache clearing must not be called when require fails'
            ).to.equal(0);
        });

        it('Should reject and log when saving browser JSON fails', async () => {
            const app = createInternalApp();
            const moduleExtension = { external: false, webDependencies: [] };
            const clearCalls: string[] = [];

            addModuleLoadStub(
                (request: string) => request.endsWith('browser.json'),
                () => ({ dependencies: [] })
            );

            (service as any).saveBrowserJSON = async () => {
                throw new Error('save fail');
            };

            (service as any).clearRequireCache = (cachePath: string) => {
                clearCalls.push(cachePath);
            };

            await expectRejected(
                (service as any).registerApplicationModule(app, moduleExtension),
                'save fail',
                'save errors must propagate'
            );

            expect(
                clearCalls.length,
                'cache clearing must not happen after failed save'
            ).to.equal(0);
        });

        it('Should propagate jsonfile write errors through registerApplicationModule', async () => {
            const app = createInternalApp();
            const moduleExtension = { external: false, webDependencies: [] };

            addModuleLoadStub(
                (request: string) => request.endsWith('browser.json'),
                () => ({ dependencies: [] })
            );

            jsonWriteBehavior = (callback: (error?: Error) => void) => {
                callback(new Error('file fail'));
            };

            await expectRejected(
                (service as any).registerApplicationModule(app, moduleExtension),
                'file fail',
                'jsonfile errors must propagate through registration'
            );

            expect(
                errorLogs.some((entry: any) => entry === 'file fail'),
                'the file error message must be logged'
            ).to.be.true;
        });

    });

    describe('addMouldeDependencies', () => {

        it('Should build module dependency path for internal app and internal module', () => {
            const browserJSON = { dependencies: [] };
            const moduleExtension = { external: false, webDependencies: ['dep.js'] };

            service.addMouldeDependencies(browserJSON, moduleExtension as any, true);

            const expected = path.join('..', '..', '..', '..', 'modules', 'dep.js');

            expect(
                browserJSON.dependencies,
                'internal app plus internal module must use modules folder without extra path'
            ).to.deep.equal([expected]);
        });

        it('Should build plugin dependency path for internal app and external module', () => {
            const browserJSON = { dependencies: [] };
            const moduleExtension = { external: true, webDependencies: ['dep.js'] };

            service.addMouldeDependencies(browserJSON, moduleExtension as any, true);

            const expected = path.join('..', '..', '..', '..', '..', '..', 'plugins', 'dep.js');

            expect(
                browserJSON.dependencies,
                'internal app plus external module must use plugins folder with two extra parents'
            ).to.deep.equal([expected]);
        });

        it('Should build module dependency path for external app and internal module', () => {
            const browserJSON = { dependencies: [] };
            const moduleExtension = { external: false, webDependencies: ['dep.js'] };

            service.addMouldeDependencies(browserJSON, moduleExtension as any, false);

            const expected = path.join(
                '..', '..', '..', '..', '..', 'frontend-applications', 'agent-portal', 'modules', 'dep.js'
            );

            expect(
                browserJSON.dependencies,
                'external app plus internal module must route back into frontend-applications'
            ).to.deep.equal([expected]);
        });

        it('Should build plugin dependency path for external app and external module', () => {
            const browserJSON = { dependencies: [] };
            const moduleExtension = { external: true, webDependencies: ['dep.js'] };

            service.addMouldeDependencies(browserJSON, moduleExtension as any, false);

            const expected = path.join('..', '..', '..', '..', '..', 'plugins', 'dep.js');

            expect(
                browserJSON.dependencies,
                'external app plus external module must use plugins folder with one extra parent'
            ).to.deep.equal([expected]);
        });

        it('Should add every web dependency to browser JSON dependencies', () => {
            const browserJSON = { dependencies: [] };
            const moduleExtension = { external: false, webDependencies: ['one.js', 'two.css'] };

            service.addMouldeDependencies(browserJSON, moduleExtension as any, true);

            const expectedOne = path.join('..', '..', '..', '..', 'modules', 'one.js');
            const expectedTwo = path.join('..', '..', '..', '..', 'modules', 'two.css');

            expect(
                browserJSON.dependencies,
                'all web dependencies must be appended'
            ).to.deep.equal([expectedOne, expectedTwo]);
        });

        it('Should not add duplicate dependencies', () => {
            const browserJSON = { dependencies: [] };
            const moduleExtension = { external: false, webDependencies: ['dep.js'] };

            service.addMouldeDependencies(browserJSON, moduleExtension as any, true);
            service.addMouldeDependencies(browserJSON, moduleExtension as any, true);

            const expected = path.join('..', '..', '..', '..', 'modules', 'dep.js');

            expect(
                browserJSON.dependencies,
                'existing identical dependency must not be appended again'
            ).to.deep.equal([expected]);
        });

        it('Should keep existing dependencies unchanged', () => {
            const browserJSON = { dependencies: ['existing'] };
            const moduleExtension = { external: false, webDependencies: ['dep.js'] };

            service.addMouldeDependencies(browserJSON, moduleExtension as any, true);

            const expected = path.join('..', '..', '..', '..', 'modules', 'dep.js');

            expect(
                browserJSON.dependencies,
                'existing dependencies must remain at the start'
            ).to.deep.equal(['existing', expected]);
        });

        it('Should do nothing when webDependencies is empty', () => {
            const browserJSON = { dependencies: ['existing'] };
            const moduleExtension = { external: false, webDependencies: [] };

            service.addMouldeDependencies(browserJSON, moduleExtension as any, true);

            expect(
                browserJSON.dependencies,
                'empty webDependencies must not modify browser JSON'
            ).to.deep.equal(['existing']);
        });

        it('Should support nested web dependency paths', () => {
            const browserJSON = { dependencies: [] };
            const moduleExtension = { external: false, webDependencies: [path.join('sub', 'dep.css')] };

            service.addMouldeDependencies(browserJSON, moduleExtension as any, true);

            const expected = path.join('..', '..', '..', '..', 'modules', 'sub', 'dep.css');

            expect(
                browserJSON.dependencies,
                'nested dependency paths must be joined'
            ).to.deep.equal([expected]);
        });

    });

    describe('saveBrowserJSON', () => {

        it('Should resolve when jsonfile writeFile succeeds', async () => {
            await (service as any).saveBrowserJSON({ dependencies: ['a'] }, 'test-save.json');

            expect(
                jsonWriteCalls.length,
                'jsonfile.writeFile must be called'
            ).to.equal(1);
        });

        it('Should write to a path based on the given destination', async () => {
            await (service as any).saveBrowserJSON({ dependencies: [] }, 'test-save.json');

            expect(
                jsonWriteCalls[0].filePath,
                'destination must be joined with the service directory'
            ).to.include('test-save.json');
        });

        it('Should pass the browser JSON data to jsonfile', async () => {
            const data = { dependencies: ['a', 'b'] };

            await (service as any).saveBrowserJSON(data, 'test-save.json');

            expect(
                jsonWriteCalls[0].data,
                'the browser JSON object must be written unchanged'
            ).to.equal(data);
        });

        it('Should reject and log when jsonfile reports an error', async () => {
            jsonWriteBehavior = (callback: (error?: Error) => void) => {
                callback(new Error('file fail'));
            };

            await expectRejected(
                (service as any).saveBrowserJSON({ dependencies: [] }, 'test-save.json'),
                'file fail',
                'jsonfile errors must reject the promise'
            );

            expect(
                errorLogs.some((entry: any) => entry === 'file fail'),
                'jsonfile error message must be logged'
            ).to.be.true;
        });

        it('Should propagate the jsonfile error message', async () => {
            jsonWriteBehavior = (callback: (error?: Error) => void) => {
                callback(new Error('specific write error'));
            };

            await expectRejected(
                (service as any).saveBrowserJSON({ dependencies: [] }, 'test-save.json'),
                'specific write error',
                'the original error message must be propagated'
            );
        });

    });

    describe('buildMarkoApplications', () => {

        it('Should set ready to false during build and true after build', async () => {
            const app = createInternalApp();
            stubTemplateForApp(app, { render: async () => ({}) });

            let readyDuringBuild: boolean | undefined;

            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async () => {
                readyDuringBuild = (service as any).ready;
            };

            await (service as any).buildMarkoApplications([app]);

            expect(
                readyDuringBuild,
                'ready must be reset before building'
            ).to.be.false;

            expect(
                (service as any).ready,
                'ready must be true after successful build loop'
            ).to.be.true;
        });

        it('Should invoke appIsReady before building', async () => {
            const app = createInternalApp();
            stubTemplateForApp(app, { render: async () => ({}) });

            const order: string[] = [];

            (service as any).appIsReady = async () => {
                order.push('appIsReady');
                return false;
            };

            (service as any).buildApplication = async () => {
                order.push('buildApplication');
            };

            await (service as any).buildMarkoApplications([app]);

            expect(
                order[0],
                'appIsReady must be triggered before application build'
            ).to.equal('appIsReady');
        });

        it('Should filter applications by BUILD_MARKO_APPLICATIONS env string', async () => {
            const internal = createInternalApp();
            const external = createExternalApp();
            envStrings['BUILD_MARKO_APPLICATIONS'] = 'internal-app';

            stubTemplateForApp(internal, { render: async () => ({}) });
            stubTemplateForApp(external, { render: async () => ({}) });

            const buildCalls: any[] = [];
            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async (_template: any, app: any) => {
                buildCalls.push(app);
            };

            await (service as any).buildMarkoApplications([internal, external]);

            expect(
                buildCalls.length,
                'only applications listed in BUILD_MARKO_APPLICATIONS may be built'
            ).to.equal(1);

            expect(
                buildCalls[0].name,
                'the env filter must select the internal application'
            ).to.equal('internal-app');
        });

        it('Should build all applications when BUILD_MARKO_APPLICATIONS is not set', async () => {
            const internal = createInternalApp();
            const external = createExternalApp();

            stubTemplateForApp(internal, { render: async () => ({}) });
            stubTemplateForApp(external, { render: async () => ({}) });

            const buildCalls: any[] = [];
            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async (_template: any, app: any) => {
                buildCalls.push(app);
            };

            await (service as any).buildMarkoApplications([internal, external]);

            expect(
                buildCalls.length,
                'without env filter all applications must be built'
            ).to.equal(2);
        });

        it('Should log the number of applications to build', async () => {
            const app = createInternalApp();
            stubTemplateForApp(app, { render: async () => ({}) });

            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async () => ({});

            await (service as any).buildMarkoApplications([app]);

            expect(
                infoLogs.some((message: any) => message === 'Build 1 marko applications'),
                'the build count must be logged'
            ).to.be.true;
        });

        it('Should expose pending app names while building', async () => {
            const internal = createInternalApp();
            const external = createExternalApp();

            stubTemplateForApp(internal, { render: async () => ({}) });
            stubTemplateForApp(external, { render: async () => ({}) });

            let appNamesDuringBuild: string[] = [];
            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async () => {
                appNamesDuringBuild = [...(service as any).appNames];
            };

            await (service as any).buildMarkoApplications([internal, external]);

            expect(
                appNamesDuringBuild,
                'pending app names must contain all application names before build starts'
            ).to.deep.equal(['internal-app', 'external-app']);
        });

        it('Should require internal application templates from modules folder', async () => {
            const app = createInternalApp();
            stubTemplateForApp(app, { render: async () => ({}) });

            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async () => ({});

            await (service as any).buildMarkoApplications([app]);

            expect(
                moduleLoadRequests.some(
                    (request: string) => request.includes(path.join('modules', app.path))
                ),
                'internal template path must include modules folder'
            ).to.be.true;
        });

        it('Should require external application templates from plugins folder', async () => {
            const app = createExternalApp();
            stubTemplateForApp(app, { render: async () => ({}) });

            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async () => ({});

            await (service as any).buildMarkoApplications([app]);

            expect(
                moduleLoadRequests.some(
                    (request: string) => request.includes(path.join('plugins', app.path))
                ),
                'external template path must include plugins folder'
            ).to.be.true;
        });

        it('Should require templates using absolute paths', async () => {
            const app = createInternalApp();
            stubTemplateForApp(app, { render: async () => ({}) });

            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async () => ({});

            await (service as any).buildMarkoApplications([app]);

            const templateRequests = moduleLoadRequests.filter(
                (request: string) => request.includes(app.path) && !request.endsWith('browser.json')
            );

            expect(
                templateRequests.length,
                'a template request must be issued'
            ).to.be.greaterThan(0);

            expect(
                templateRequests.every((request: string) => path.isAbsolute(request)),
                'template paths must be absolute'
            ).to.be.true;
        });

        it('Should call buildApplication for every application in order', async () => {
            const internal = createInternalApp();
            const external = createExternalApp();

            stubTemplateForApp(internal, { render: async () => ({}) });
            stubTemplateForApp(external, { render: async () => ({}) });

            const order: string[] = [];
            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async (_template: any, app: any) => {
                order.push(app.name);
            };

            await (service as any).buildMarkoApplications([internal, external]);

            expect(
                order,
                'applications must be built in input order'
            ).to.deep.equal(['internal-app', 'external-app']);
        });

        it('Should pass the required template default to buildApplication', async () => {
            const app = createInternalApp();
            const template = { render: async () => ({}) };
            stubTemplateForApp(app, template);

            let receivedTemplate: any;
            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async (tpl: any) => {
                receivedTemplate = tpl;
            };

            await (service as any).buildMarkoApplications([app]);

            expect(
                receivedTemplate,
                'the default export of the required template must be forwarded'
            ).to.equal(template);
        });

        it('Should build zero applications and become ready when env filter matches nothing', async () => {
            const app = createInternalApp();
            envStrings['BUILD_MARKO_APPLICATIONS'] = 'missing-app';

            const buildCalls: any[] = [];
            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async (_template: any, buildApp: any) => {
                buildCalls.push(buildApp);
            };

            await (service as any).buildMarkoApplications([app]);

            expect(
                buildCalls.length,
                'no application may be built when env filter matches nothing'
            ).to.equal(0);

            expect(
                (service as any).ready,
                'ready must become true even when nothing is built'
            ).to.be.true;

            expect(
                infoLogs.some((message: any) => message === 'Build 0 marko applications'),
                'zero build count must be logged'
            ).to.be.true;
        });

        it('Should reject and leave ready false when template require fails', async () => {
            const app = createInternalApp();

            addModuleLoadStub(
                (request: string) => request.includes(app.path),
                () => {
                    throw new Error('template fail');
                }
            );

            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async () => ({});

            await expectRejected(
                (service as any).buildMarkoApplications([app]),
                'template fail',
                'template require errors must propagate'
            );

            expect(
                (service as any).ready,
                'ready must not be set when require fails'
            ).to.be.false;
        });

        it('Should use application name for BUILD_MARKO_APPLICATIONS filtering', async () => {
            const app = createInternalApp();
            envStrings['BUILD_MARKO_APPLICATIONS'] = app.applicationName;

            const buildCalls: any[] = [];
            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async (_template: any, buildApp: any) => {
                buildCalls.push(buildApp);
            };

            await (service as any).buildMarkoApplications([app]);

            expect(
                buildCalls.length,
                'the env filter must use name, not applicationName'
            ).to.equal(0);
        });

        it('Should log start message for each application', async () => {
            const internal = createInternalApp();
            const external = createExternalApp();

            stubTemplateForApp(internal, { render: async () => ({}) });
            stubTemplateForApp(external, { render: async () => ({}) });

            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async () => ({});

            await (service as any).buildMarkoApplications([internal, external]);

            expect(
                infoLogs.some((message: any) => message === '[MARKO] Start - App Build internal-app'),
                'start message for internal app must be logged'
            ).to.be.true;

            expect(
                infoLogs.some((message: any) => message === '[MARKO] Start - App Build external-app'),
                'start message for external app must be logged'
            ).to.be.true;
        });

        it('Should request BUILD_MARKO_APPLICATIONS from ConfigurationService', async () => {
            const app = createInternalApp();
            stubTemplateForApp(app, { render: async () => ({}) });

            (service as any).appIsReady = async () => false;
            (service as any).buildApplication = async () => ({});

            await (service as any).buildMarkoApplications([app]);

            expect(
                configCalls,
                'the build filter env key must be read'
            ).to.include('BUILD_MARKO_APPLICATIONS');
        });

    });

    describe('buildApplication', () => {

        it('Should set currentApp to the application name', async () => {
            const app = createInternalApp();
            (service as any).configureLasso = () => ({});
            const template = { render: async () => ({}) };

            await (service as any).buildApplication(template, app);

            expect(
                (service as any).currentApp,
                'currentApp must track the application being built'
            ).to.equal(app.name);
        });

        it('Should configure lasso with base route from environment', async () => {
            const app = createInternalApp();
            envStrings[app.baseRouteENV] = '/base';

            const baseRoutes: string[] = [];
            (service as any).configureLasso = (baseRoute: string) => {
                baseRoutes.push(baseRoute);
            };

            const template = { render: async () => ({}) };

            await (service as any).buildApplication(template, app);

            expect(
                baseRoutes,
                'the environment base route must be forwarded to lasso configuration'
            ).to.deep.equal(['/base']);
        });

        it('Should configure lasso with empty base route when environment is unset', async () => {
            const app = createInternalApp();

            const baseRoutes: string[] = [];
            (service as any).configureLasso = (baseRoute: string) => {
                baseRoutes.push(baseRoute);
            };

            const template = { render: async () => ({}) };

            await (service as any).buildApplication(template, app);

            expect(
                baseRoutes,
                'missing environment base route must default to empty string'
            ).to.deep.equal(['']);
        });

        it('Should render the template with an empty view model', async () => {
            const app = createInternalApp();
            (service as any).configureLasso = () => ({});

            const renderArgs: any[] = [];
            const template = {
                render: async (viewModel: any) => {
                    renderArgs.push(viewModel);
                }
            };

            await (service as any).buildApplication(template, app);

            expect(
                renderArgs,
                'template render must receive an empty object'
            ).to.deep.equal([{}]);
        });

        it('Should remove the built app name from pending app names', async () => {
            const app = createInternalApp();
            (service as any).appNames = [app.name, 'other-app'];
            (service as any).configureLasso = () => ({});
            const template = { render: async () => ({}) };

            await (service as any).buildApplication(template, app);

            expect(
                (service as any).appNames,
                'the finished application must be removed from pending names'
            ).to.deep.equal(['other-app']);
        });

        it('Should not remove unrelated pending app names', async () => {
            const app = createInternalApp();
            (service as any).appNames = ['other-app'];
            (service as any).configureLasso = () => ({});
            const template = { render: async () => ({}) };

            await (service as any).buildApplication(template, app);

            expect(
                (service as any).appNames,
                'unrelated pending names must remain unchanged'
            ).to.deep.equal(['other-app']);
        });

        it('Should log a finished message with application name', async () => {
            const app = createInternalApp();
            (service as any).configureLasso = () => ({});
            const template = { render: async () => ({}) };

            await (service as any).buildApplication(template, app);

            expect(
                infoLogs.some(
                    (message: any) => typeof message === 'string'
                        && message.includes('[MARKO] Finished - App Build for internal-app')
                ),
                'finished message must include the application name'
            ).to.be.true;
        });

        it('Should log render rejections and still log finished', async () => {
            const app = createInternalApp();
            (service as any).configureLasso = () => ({});

            const template = {
                render: () => Promise.reject(new Error('render fail'))
            };

            await (service as any).buildApplication(template, app);

            expect(
                errorLogs.some((entry: any) => entry instanceof Error && entry.message === 'render fail'),
                'render rejection must be logged'
            ).to.be.true;

            expect(
                infoLogs.some(
                    (message: any) => typeof message === 'string'
                        && message.includes('[MARKO] Finished - App Build for internal-app')
                ),
                'finished message must still be logged after handled render rejection'
            ).to.be.true;
        });

        it('Should catch synchronous render errors', async () => {
            const app = createInternalApp();
            (service as any).configureLasso = () => ({});

            const template = {
                render: () => {
                    throw new Error('sync render fail');
                }
            };

            await (service as any).buildApplication(template, app);

            expect(
                errorLogs[0],
                'synchronous render errors must be caught and logged with app'
            ).to.equal(`Error building wep application: ${app}`);

            expect(
                errorLogs.some((entry: any) => entry instanceof Error && entry.message === 'sync render fail'),
                'the synchronous render error must be logged'
            ).to.be.true;
        });

        it('Should catch templates without render function', async () => {
            const app = createInternalApp();
            (service as any).configureLasso = () => ({});
            const template = {};

            await (service as any).buildApplication(template, app);

            expect(
                String(errorLogs[0]),
                'missing render function must be caught and logged'
            ).to.include('Error building wep application');
        });

        it('Should catch configureLasso errors', async () => {
            const app = createInternalApp();
            let renderCalled = false;

            (service as any).configureLasso = () => {
                throw new Error('lasso fail');
            };

            const template = {
                render: async () => {
                    renderCalled = true;
                }
            };

            await (service as any).buildApplication(template, app);

            expect(
                errorLogs[0],
                'lasso configuration errors must be caught and logged with app'
            ).to.equal(`Error building wep application: ${app}`);

            expect(
                renderCalled,
                'render must not be called when lasso configuration fails'
            ).to.be.false;
        });

        it('Should configure lasso before rendering', async () => {
            const app = createInternalApp();
            const order: string[] = [];

            (service as any).configureLasso = () => {
                order.push('configure');
            };

            const template = {
                render: async () => {
                    order.push('render');
                }
            };

            await (service as any).buildApplication(template, app);

            expect(
                order,
                'lasso configuration must happen before template render'
            ).to.deep.equal(['configure', 'render']);
        });

        it('Should request the base route environment variable for the application', async () => {
            const app = createInternalApp();
            (service as any).configureLasso = () => ({});
            const template = { render: async () => ({}) };

            await (service as any).buildApplication(template, app);

            expect(
                configCalls,
                'the application base route env key must be read'
            ).to.include(app.baseRouteENV);
        });

        it('Should report build duration in seconds', async () => {
            const app = createInternalApp();
            (service as any).configureLasso = () => ({});
            const template = { render: async () => ({}) };

            originalDateNow = Date.now;
            const nowValues = [1000, 1500];
            let callCount = 0;

            Date.now = () => {
                const value = nowValues[callCount];
                callCount++;
                return value === undefined ? 2000 : value;
            };

            try {
                await (service as any).buildApplication(template, app);
            } finally {
                Date.now = originalDateNow;
            }

            expect(
                infoLogs.some(
                    (message: any) => typeof message === 'string' && message.includes('in 0.5s.')
                ),
                'duration must be calculated from Date.now difference'
            ).to.be.true;
        });

        it('Should not throw when template render rejects', async () => {
            const app = createInternalApp();
            (service as any).configureLasso = () => ({});

            const template = {
                render: () => Promise.reject(new Error('handled rejection'))
            };

            let threw = false;
            try {
                await (service as any).buildApplication(template, app);
            } catch (e) {
                threw = true;
            }

            expect(
                threw,
                'handled render rejections must not propagate'
            ).to.be.false;
        });

        it('Should leave currentApp set after build', async () => {
            const app = createExternalApp();
            (service as any).configureLasso = () => ({});
            const template = { render: async () => ({}) };

            await (service as any).buildApplication(template, app);

            expect(
                (service as any).currentApp,
                'currentApp must remain set after the build step'
            ).to.equal('external-app');
        });

    });

    describe('configureLasso', () => {

        it('Should clear require cache for the current config name', () => {
            const clearCalls: string[] = [];
            (service as any).clearRequireCache = (cachePath: string) => {
                clearCalls.push(cachePath);
            };

            stubLassoConfig({});

            service.configureLasso('/base');

            expect(
                clearCalls,
                'the lasso config require cache must be cleared'
            ).to.deep.equal(['lasso.dev.config.json']);
        });

        it('Should log the resolved lasso config path', () => {
            (service as any).clearRequireCache = () => ({});
            stubLassoConfig({});

            service.configureLasso('/base');

            expect(
                infoLogs.some(
                    (message: any) => typeof message === 'string'
                        && message.includes('[MARKO] use lasso.js config:')
                        && message.includes('lasso.dev.config.json')
                ),
                'the config path must be logged'
            ).to.be.true;
        });

        it('Should require the lasso config relative to the service directory', () => {
            (service as any).clearRequireCache = () => ({});
            stubLassoConfig({});

            service.configureLasso('/base');

            expect(
                moduleLoadRequests.some((request: string) => request.endsWith('lasso.dev.config.json')),
                'the config file must be required'
            ).to.be.true;
        });

        it('Should set urlPrefix from base route', () => {
            (service as any).clearRequireCache = () => ({});
            stubLassoConfig({});

            service.configureLasso('/base');

            expect(
                lassoConfigureCalls[0].urlPrefix,
                'urlPrefix must be composed from base route'
            ).to.equal('/base/static/applications');
        });

        it('Should set root urlPrefix when base route is empty', () => {
            (service as any).clearRequireCache = () => ({});
            stubLassoConfig({});

            service.configureLasso('');

            expect(
                lassoConfigureCalls[0].urlPrefix,
                'empty base route must produce root static prefix'
            ).to.equal('/static/applications');
        });

        it('Should not trim base route when building urlPrefix', () => {
            (service as any).clearRequireCache = () => ({});
            stubLassoConfig({});

            service.configureLasso('/base/');

            expect(
                lassoConfigureCalls[0].urlPrefix,
                'base route is used verbatim'
            ).to.equal('/base//static/applications');
        });

        it('Should pass modified config to lasso.configure', () => {
            (service as any).clearRequireCache = () => ({});
            stubLassoConfig({});

            service.configureLasso('/base');

            expect(
                lassoConfigureCalls.length,
                'lasso.configure must be called'
            ).to.equal(1);
        });

        it('Should preserve existing lasso config properties', () => {
            (service as any).clearRequireCache = () => ({});
            stubLassoConfig({ existing: 'yes' });

            service.configureLasso('/base');

            expect(
                lassoConfigureCalls[0].existing,
                'existing config properties must remain'
            ).to.equal('yes');

            expect(
                lassoConfigureCalls[0].urlPrefix,
                'urlPrefix must still be added'
            ).to.equal('/base/static/applications');
        });

        it('Should propagate lasso.configure errors', () => {
            (service as any).clearRequireCache = () => ({});
            stubLassoConfig({});

            lassoConfigureBehavior = () => {
                throw new Error('lasso configure fail');
            };

            expectThrows(
                () => service.configureLasso('/base'),
                'lasso configure fail',
                'lasso.configure errors must propagate'
            );
        });

        it('Should propagate lasso config require errors', () => {
            (service as any).clearRequireCache = () => ({});

            addModuleLoadStub(
                (request: string) => request.endsWith('lasso.dev.config.json'),
                () => {
                    throw new Error('config require fail');
                }
            );

            expectThrows(
                () => service.configureLasso('/base'),
                'config require fail',
                'config require errors must propagate'
            );
        });

        it('Should use the configured config name', () => {
            const clearCalls: string[] = [];
            (service as any).configName = 'lasso.prod.config.json';
            (service as any).clearRequireCache = (cachePath: string) => {
                clearCalls.push(cachePath);
            };

            stubLassoConfig({});

            service.configureLasso('/base');

            expect(
                clearCalls,
                'clearing must use the configured config name'
            ).to.deep.equal(['lasso.prod.config.json']);

            expect(
                moduleLoadRequests.some((request: string) => request.endsWith('lasso.prod.config.json')),
                'require must use the configured config name'
            ).to.be.true;
        });

    });

    describe('appIsReady', () => {

        it('Should return true immediately when ready is already true', async () => {
            let waitCalls = 0;
            (service as any).ready = true;
            (service as any).waitForReadyState = async () => {
                waitCalls++;
            };

            const result = await service.appIsReady();

            expect(
                result,
                'ready service must return true'
            ).to.be.true;

            expect(
                waitCalls,
                'no waiting must happen when already ready'
            ).to.equal(0);
        });

        it('Should return false after 20 waiting attempts', async () => {
            const tryCounts: number[] = [];
            (service as any).ready = false;
            (service as any).waitForReadyState = async (_wait: number, tryCount: number) => {
                tryCounts.push(tryCount);
            };

            const result = await service.appIsReady();

            expect(
                result,
                'service must report not ready after max attempts'
            ).to.be.false;

            expect(
                tryCounts.length,
                'exactly 20 attempts must be made'
            ).to.equal(20);
        });

        it('Should stop waiting when ready becomes true', async () => {
            const tryCounts: number[] = [];
            (service as any).ready = false;
            (service as any).waitForReadyState = async (_wait: number, tryCount: number) => {
                tryCounts.push(tryCount);
                if (tryCount === 2) {
                    (service as any).ready = true;
                }
            };

            const result = await service.appIsReady();

            expect(
                result,
                'service must return true once ready flips'
            ).to.be.true;

            expect(
                tryCounts.length,
                'waiting must stop after the attempt that becomes ready'
            ).to.equal(2);
        });

        it('Should pass increasing try counts to waitForReadyState', async () => {
            const tryCounts: number[] = [];
            (service as any).ready = false;
            (service as any).waitForReadyState = async (_wait: number, tryCount: number) => {
                tryCounts.push(tryCount);
            };

            await service.appIsReady();

            expect(
                tryCounts,
                'try count must increment from 1 to 20'
            ).to.deep.equal([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
        });

        it('Should derive wait time from LASSO_TIMEOUT', async () => {
            process.env.LASSO_TIMEOUT = '1000';

            const waitTimes: number[] = [];
            (service as any).ready = false;
            (service as any).waitForReadyState = async (waitTime: number) => {
                waitTimes.push(waitTime);
                (service as any).ready = true;
            };

            await service.appIsReady();

            expect(
                waitTimes[0],
                'wait time must be timeout divided by 20'
            ).to.equal(50);
        });

        it('Should use default wait time when LASSO_TIMEOUT is missing', async () => {
            delete process.env.LASSO_TIMEOUT;

            const waitTimes: number[] = [];
            (service as any).ready = false;
            (service as any).waitForReadyState = async (waitTime: number) => {
                waitTimes.push(waitTime);
                (service as any).ready = true;
            };

            await service.appIsReady();

            expect(
                waitTimes[0],
                'missing env must fall back to default timeout'
            ).to.equal(18000);
        });

        it('Should use default wait time when LASSO_TIMEOUT is not numeric', async () => {
            process.env.LASSO_TIMEOUT = 'not-a-number';

            const waitTimes: number[] = [];
            (service as any).ready = false;
            (service as any).waitForReadyState = async (waitTime: number) => {
                waitTimes.push(waitTime);
                (service as any).ready = true;
            };

            await service.appIsReady();

            expect(
                waitTimes[0],
                'non-numeric env must fall back to default timeout'
            ).to.equal(18000);
        });

        it('Should use default wait time when LASSO_TIMEOUT is zero', async () => {
            process.env.LASSO_TIMEOUT = '0';

            const waitTimes: number[] = [];
            (service as any).ready = false;
            (service as any).waitForReadyState = async (waitTime: number) => {
                waitTimes.push(waitTime);
                (service as any).ready = true;
            };

            await service.appIsReady();

            expect(
                waitTimes[0],
                'zero env value must fall back to default timeout due to ||'
            ).to.equal(18000);
        });

    });

    describe('waitForReadyState', () => {

        it('Should log progress when service is not ready', async () => {
            (service as any).ready = false;
            (service as any).currentApp = 'app-x';
            (service as any).appNames = ['a', 'b'];

            await (service as any).waitForReadyState(1, 1);

            expect(
                infoLogs[0],
                'progress message must include count, duration, current app and pending apps'
            ).to.equal('[MARKO] (01 - 0.001s) In Progress - App Build app-x (pending: a, b)');
        });

        it('Should not log when service is already ready', async () => {
            (service as any).ready = true;

            await (service as any).waitForReadyState(1, 1);

            expect(
                infoLogs.length,
                'no progress log may happen when ready'
            ).to.equal(0);
        });

        it('Should pad single digit try counts', async () => {
            (service as any).ready = false;
            (service as any).currentApp = 'app-x';
            (service as any).appNames = [];

            await (service as any).waitForReadyState(1, 9);

            expect(
                infoLogs[0],
                'try count 9 must be padded to 09'
            ).to.include('(09 - 0.009s)');
        });

        it('Should not pad double digit try counts', async () => {
            (service as any).ready = false;
            (service as any).currentApp = 'app-x';
            (service as any).appNames = [];

            await (service as any).waitForReadyState(1, 10);

            expect(
                infoLogs[0],
                'try count 10 must remain 10'
            ).to.include('(10 - 0.01s)');
        });

        it('Should wait for the given timeout', async () => {
            originalSetTimeout = global.setTimeout;

            let recordedDelay: number | undefined;
            (global as any).setTimeout = (fn: any, delay: number) => {
                recordedDelay = delay;
                fn();
                return 0;
            };

            try {
                await (service as any).waitForReadyState(5, 1);
            } finally {
                global.setTimeout = originalSetTimeout;
            }

            expect(
                recordedDelay,
                'setTimeout must receive the configured wait time'
            ).to.equal(5);
        });

        it('Should calculate duration from wait time and try count', async () => {
            originalSetTimeout = global.setTimeout;

            (global as any).setTimeout = (fn: any) => {
                fn();
                return 0;
            };

            (service as any).ready = false;
            (service as any).currentApp = 'app-x';
            (service as any).appNames = [];

            try {
                await (service as any).waitForReadyState(500, 3);
            } finally {
                global.setTimeout = originalSetTimeout;
            }

            expect(
                infoLogs[0],
                'duration must be wait time times try count divided by 1000'
            ).to.include('(03 - 1.5s)');
        });

    });

    describe('clearRequireCache', () => {

        it('Should delete a resolvable cached module', () => {
            const resolved = require.resolve('jsonfile');
            const cached = require.cache[resolved];

            require.cache[resolved] = cached || ({ id: resolved, filename: resolved, loaded: true } as any);

            (service as any).clearRequireCache('jsonfile');

            expect(
                require.cache[resolved],
                'the cache entry must be deleted'
            ).to.be.undefined;

            if (cached) {
                require.cache[resolved] = cached;
            }
        });

        it('Should not throw when module cannot be resolved', () => {
            expect(
                () => (service as any).clearRequireCache('./definitely-missing-module-xyz'),
                'resolution errors must be swallowed'
            ).to.not.throw();
        });

        it('Should not throw when resolved module has no cache entry', () => {
            const resolved = require.resolve('path');
            delete require.cache[resolved];

            expect(
                () => (service as any).clearRequireCache('path'),
                'missing cache entry must not cause an error'
            ).to.not.throw();

            expect(
                require.cache[resolved],
                'no cache entry may be created'
            ).to.be.undefined;
        });

        it('Should swallow invalid input errors', () => {
            expect(
                () => (service as any).clearRequireCache(null),
                'invalid input must be caught internally'
            ).to.not.throw();
        });

    });

});
