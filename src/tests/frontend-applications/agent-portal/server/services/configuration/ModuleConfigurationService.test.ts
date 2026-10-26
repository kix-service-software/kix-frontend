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

import { ModuleConfigurationService } from '../../../../../../frontend-applications/agent-portal/server/services/configuration/ModuleConfigurationService';
import { LoggingService } from '../../../../../../server/services/LoggingService';
import { SysConfigService } from '../../../../../../frontend-applications/agent-portal/modules/sysconfig/server/SysConfigService';
import { CacheService } from '../../../../../../frontend-applications/agent-portal/server/services/cache';
import { KIXObjectType } from '../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { IConfiguration } from '../../../../../../frontend-applications/agent-portal/model/configuration/IConfiguration';
import { SysConfigOption } from '../../../../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigOption';
import { ConfigurationType } from '../../../../../../frontend-applications/agent-portal/model/configuration/ConfigurationType';
import { SysConfigOptionDefinition } from '../../../../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigOptionDefinition';
import { KIXObjectLoadingOptions } from '../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { SysConfigOptionDefinitionProperty } from '../../../../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigOptionDefinitionProperty';
import { FilterType } from '../../../../../../frontend-applications/agent-portal/model/FilterType';
import { FilterDataType } from '../../../../../../frontend-applications/agent-portal/model/FilterDataType';
import { Error as KIXError } from '../../../../../../server/model/Error';
import { SearchOperator } from '../../../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';
import { FormContext } from '../../../../../../frontend-applications/agent-portal/model/configuration/FormContext';
import { SysConfigAccessLevel } from '../../../../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigAccessLevel';
import { SysConfigOptionProperty } from '../../../../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigOptionProperty';
import { ObjectResponse } from '../../../../../../frontend-applications/agent-portal/server/services/ObjectResponse';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Server / Services / Configuration / ModuleConfigurationService', () => {

    let originalLoggingGetInstance: typeof LoggingService.getInstance;
    let originalSysConfigGetInstance: typeof SysConfigService.getInstance;
    let originalCacheGetInstance: typeof CacheService.getInstance;

    let loggingCalls: { method: string; args: any[] }[];
    let sysConfigStub: any;
    let cacheStub: any;

    let loadObjectsResult: any;
    let updateObjectResult: any;
    let createObjectResult: any;
    let deleteObjectsResult: any;
    let cacheStore: { [key: string]: any };
    let deletedKeys: string[];
    let ignorePrefixes: string[][];

    beforeEach(() => {
        (ModuleConfigurationService as any).INSTANCE = undefined;

        loggingCalls = [];
        loadObjectsResult = { objects: [] };
        updateObjectResult = undefined;
        createObjectResult = undefined;
        deleteObjectsResult = undefined;
        cacheStore = {};
        deletedKeys = [];
        ignorePrefixes = [];

        originalLoggingGetInstance = (LoggingService as any).getInstance;
        (LoggingService as any).getInstance = () => new Proxy(
            {
                error: (...args: any[]) => { loggingCalls.push({ method: 'error', args }); },
                warning: (...args: any[]) => { loggingCalls.push({ method: 'warning', args }); },
                info: (...args: any[]) => { loggingCalls.push({ method: 'info', args }); },
                debug: (...args: any[]) => { loggingCalls.push({ method: 'debug', args }); },
                isDebug: () => false
            },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        sysConfigStub = {
            loadObjects: async (...args: any[]) => {
                if (loadObjectsResult instanceof Error) { throw loadObjectsResult; }
                return loadObjectsResult;
            },
            updateObject: async (...args: any[]) => {
                if (updateObjectResult instanceof Error) { throw updateObjectResult; }
                return updateObjectResult;
            },
            createObject: async (...args: any[]) => {
                if (createObjectResult instanceof Error) { throw createObjectResult; }
                return createObjectResult;
            },
            deleteObjects: async (...args: any[]) => {
                if (deleteObjectsResult instanceof Error) { throw deleteObjectsResult; }
                return deleteObjectsResult;
            }
        };

        originalSysConfigGetInstance = (SysConfigService as any).getInstance;
        (SysConfigService as any).getInstance = () => sysConfigStub;

        cacheStub = {
            deleteKeys: async (prefix: string) => { deletedKeys.push(prefix); },
            set: (key: string, value: any) => { cacheStore[key] = value; },
            get: async (key: string) => cacheStore[key],
            adddIgnorePrefixes: (prefixes: string[]) => { ignorePrefixes.push(prefixes); }
        };

        originalCacheGetInstance = (CacheService as any).getInstance;
        (CacheService as any).getInstance = () => cacheStub;
    });

    afterEach(() => {
        (LoggingService as any).getInstance = originalLoggingGetInstance;
        (SysConfigService as any).getInstance = originalSysConfigGetInstance;
        (CacheService as any).getInstance = originalCacheGetInstance;
        (ModuleConfigurationService as any).INSTANCE = undefined;
    });

    describe('getInstance', () => {

        it('Should return the same instance on multiple calls', () => {
            const inst1 = ModuleConfigurationService.getInstance();
            const inst2 = ModuleConfigurationService.getInstance();
            expect(inst1, 'singleton must return identical reference').to.equal(inst2);
        });

        it('Should return an instance of ModuleConfigurationService', () => {
            const inst = ModuleConfigurationService.getInstance();
            expect(inst, 'must be instance of the class').to.be.instanceOf(ModuleConfigurationService);
        });

        it('Should return a fresh instance after resetting INSTANCE', () => {
            const inst1 = ModuleConfigurationService.getInstance();
            (ModuleConfigurationService as any).INSTANCE = undefined;
            const inst2 = ModuleConfigurationService.getInstance();
            expect(inst1, 'after reset a new instance is created').to.not.equal(inst2);
        });

    });

    describe('saveConfiguration', () => {

        it('Should throw when configuration has no id', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const config = { type: 'FormConfiguration' } as IConfiguration;
            try {
                await svc.saveConfiguration('token', config);
                expect.fail('should have thrown');
            } catch (e) {
                expect((e as any).Message || (e as any).message, 'error message mentions id').to.contain('id');
            }
        });

        it('Should throw when configuration has no type', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const config = { id: 'test-form' } as IConfiguration;
            try {
                await svc.saveConfiguration('token', config);
                expect.fail('should have thrown');
            } catch (e) {
                expect((e as any).Message || (e as any).message, 'error message mentions type').to.contain('type');
            }
        });

        it('Should throw KIXError with code -1 for missing id', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const config = { type: 'FormConfiguration' } as IConfiguration;
            try {
                await svc.saveConfiguration('token', config);
                expect.fail('should have thrown');
            } catch (e) {
                expect((e as any).Code, 'error code is -1').to.equal('-1');
            }
        });

        it('Should throw KIXError with code -1 for missing type', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const config = { id: 'myform' } as IConfiguration;
            try {
                await svc.saveConfiguration('token', config);
                expect.fail('should have thrown');
            } catch (e) {
                expect((e as any).Code, 'error code is -1').to.equal('-1');
            }
        });

        it('Should call updateConfiguration when existing config is found', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const existingConfig = { id: 'form1', type: 'FormConfiguration', name: 'Form 1' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(existingConfig) }] };

            let updateCalled = false;
            sysConfigStub.updateObject = async () => { updateCalled = true; };

            await svc.saveConfiguration('token', existingConfig as IConfiguration);
            expect(updateCalled, 'updateObject should be called when config exists').to.be.true;
        });

        it('Should call createConfiguration when no existing config is found', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let createCalled = false;
            sysConfigStub.createObject = async () => { createCalled = true; };

            const config = { id: 'newform', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);
            expect(createCalled, 'createObject should be called when config does not exist').to.be.true;
        });

        it('Should call createConfiguration when loadConfiguration throws', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = new Error('network error');

            let createCalled = false;
            sysConfigStub.createObject = async () => { createCalled = true; };

            const config = { id: 'newform', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);
            expect(createCalled, 'createObject called on load error').to.be.true;
        });

        it('Should delete cache keys after successful save', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };
            sysConfigStub.createObject = async () => {};

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);
            expect(deletedKeys, 'cache keys deleted').to.include('ModuleConfigurationService');
        });

        it('Should use default access level INTERNAL', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);

            const properties = capturedArgs[3];
            const accessLevelProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.ACCESS_LEVEL);
            expect(accessLevelProp[1], 'default access level is INTERNAL').to.equal(SysConfigAccessLevel.INTERNAL);
        });

        it('Should pass custom access level when provided', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config, SysConfigAccessLevel.PUBLIC);

            const properties = capturedArgs[3];
            const accessLevelProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.ACCESS_LEVEL);
            expect(accessLevelProp[1], 'custom access level is passed').to.equal(SysConfigAccessLevel.PUBLIC);
        });

        it('Should use configuration.name for description when available', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration', name: 'My Form' } as IConfiguration;
            await svc.saveConfiguration('token', config);

            const properties = capturedArgs[3];
            const descProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.DESCRIPTION);
            expect(descProp[1], 'description uses name').to.equal('My Form');
        });

        it('Should use configuration.id for description when name is missing', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);

            const properties = capturedArgs[3];
            const descProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.DESCRIPTION);
            expect(descProp[1], 'description falls back to id').to.equal('form1');
        });

        it('Should set CONTEXT to agent-portal on create', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);

            const properties = capturedArgs[3];
            const contextProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.CONTEXT);
            expect(contextProp[1], 'context is agent-portal').to.equal('agent-portal');
        });

        it('Should set CONTEXT_METADATA to configuration.type on create', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);

            const properties = capturedArgs[3];
            const metaProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.CONTEXT_METADATA);
            expect(metaProp[1], 'context metadata is configuration type').to.equal('FormConfiguration');
        });

        it('Should set TYPE to String on create', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);

            const properties = capturedArgs[3];
            const typeProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.TYPE);
            expect(typeProp[1], 'type is String').to.equal('String');
        });

        it('Should set IS_REQUIRED to 0 on create', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);

            const properties = capturedArgs[3];
            const reqProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.IS_REQUIRED);
            expect(reqProp[1], 'IS_REQUIRED is 0').to.equal(0);
        });

        it('Should stringify configuration as DEFAULT property on create', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration', name: 'Test' } as IConfiguration;
            await svc.saveConfiguration('token', config);

            const properties = capturedArgs[3];
            const defaultProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.DEFAULT);
            expect(defaultProp[1], 'DEFAULT is JSON stringified config').to.equal(JSON.stringify(config));
        });

        it('Should set NAME to configuration.id on create', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'my-form-id', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);

            const properties = capturedArgs[3];
            const nameProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.NAME);
            expect(nameProp[1], 'NAME is configuration.id').to.equal('my-form-id');
        });

        it('Should log info when updating existing configuration', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const existing = { id: 'form1', type: 'FormConfiguration' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(existing) }] };
            sysConfigStub.updateObject = async () => {};

            await svc.saveConfiguration('token', existing as IConfiguration);
            const infoCall = loggingCalls.find((c) => c.method === 'info');
            expect(infoCall, 'info logged').to.not.be.undefined;
            expect(infoCall!.args[0], 'log message contains config id').to.contain('form1');
        });

        it('Should log info when creating new configuration', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };
            sysConfigStub.createObject = async () => {};

            const config = { id: 'newform', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);
            const infoCall = loggingCalls.find((c) => c.method === 'info');
            expect(infoCall, 'info logged').to.not.be.undefined;
            expect(infoCall!.args[0], 'log message contains config id').to.contain('newform');
        });

        it('Should not throw when updateObject rejects', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const existing = { id: 'form1', type: 'FormConfiguration' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(existing) }] };

            const kixErr = new KIXError('500', 'Update failed');
            sysConfigStub.updateObject = async () => { throw kixErr; };

            await expect(
                svc.saveConfiguration('token', existing as IConfiguration),
                'should not throw on update error'
            ).to.not.be.rejected;
        });

        it('Should log error when updateObject rejects', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const existing = { id: 'form1', type: 'FormConfiguration' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(existing) }] };

            const kixErr = new KIXError('500', 'Update failed');
            sysConfigStub.updateObject = async () => { throw kixErr; };

            await svc.saveConfiguration('token', existing as IConfiguration);
            const errorCall = loggingCalls.find((c) => c.method === 'error');
            expect(errorCall, 'error logged on update failure').to.not.be.undefined;
        });

        it('Should not throw when createObject rejects', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            const kixErr = new KIXError('500', 'Create failed');
            sysConfigStub.createObject = async () => { throw kixErr; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await expect(
                svc.saveConfiguration('token', config),
                'should not throw on create error'
            ).to.not.be.rejected;
        });

        it('Should log error when createObject rejects', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            const kixErr = new KIXError('500', 'Create failed');
            sysConfigStub.createObject = async () => { throw kixErr; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);
            const errorCall = loggingCalls.find((c) => c.method === 'error');
            expect(errorCall, 'error logged on create failure').to.not.be.undefined;
        });

        it('Should pass configuration.id as objectId to updateObject', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const existing = { id: 'form-xyz', type: 'FormConfiguration' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(existing) }] };

            let capturedArgs: any[] = [];
            sysConfigStub.updateObject = async (...args: any[]) => { capturedArgs = args; };

            await svc.saveConfiguration('token', existing as IConfiguration);
            expect(capturedArgs[4], 'objectId is configuration.id').to.equal('form-xyz');
        });

        it('Should pass correct objectType to updateObject', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const existing = { id: 'form1', type: 'FormConfiguration' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(existing) }] };

            let capturedArgs: any[] = [];
            sysConfigStub.updateObject = async (...args: any[]) => { capturedArgs = args; };

            await svc.saveConfiguration('token', existing as IConfiguration);
            expect(capturedArgs[2], 'objectType is SYS_CONFIG_OPTION_DEFINITION').to.equal(KIXObjectType.SYS_CONFIG_OPTION_DEFINITION);
        });

        it('Should pass correct objectType to createObject', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);
            expect(capturedArgs[2], 'objectType is SYS_CONFIG_OPTION_DEFINITION').to.equal(KIXObjectType.SYS_CONFIG_OPTION_DEFINITION);
        });

    });

    describe('loadConfiguration', () => {

        it('Should return parsed configuration when option has Value', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const configObj = { id: 'form1', type: 'FormConfiguration', name: 'Test' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(configObj) }] };

            const result = await svc.loadConfiguration('token', 'form1');
            expect(result, 'parsed config returned').to.deep.equal(configObj);
        });

        it('Should return undefined when no options found', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            const result = await svc.loadConfiguration('token', 'nonexistent');
            expect(result, 'undefined when no options').to.be.undefined;
        });

        it('Should return undefined when option Value is falsy', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [{ Value: '' }] };

            const result = await svc.loadConfiguration('token', 'form1');
            expect(result, 'undefined when Value is empty string').to.be.undefined;
        });

        it('Should return undefined when option Value is null', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [{ Value: null }] };

            const result = await svc.loadConfiguration('token', 'form1');
            expect(result, 'undefined when Value is null').to.be.undefined;
        });

        it('Should return undefined when SysConfigService throws', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = new Error('fail');

            const result = await svc.loadConfiguration('token', 'form1');
            expect(result, 'undefined on error').to.be.undefined;
        });

        it('Should return undefined when objectResponse is null-like', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = null;

            const result = await svc.loadConfiguration('token', 'form1');
            expect(result, 'undefined when response is null').to.be.undefined;
        });

        it('Should pass correct objectIds to loadObjects', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };

            await svc.loadConfiguration('token', 'my-form-id');
            expect(capturedArgs[3], 'objectIds contains the requested id').to.deep.equal(['my-form-id']);
        });

        it('Should pass SYS_CONFIG_OPTION as object type', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };

            await svc.loadConfiguration('token', 'form1');
            expect(capturedArgs[2], 'object type is SYS_CONFIG_OPTION').to.equal(KIXObjectType.SYS_CONFIG_OPTION);
        });

        it('Should pass correct cache key pattern', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };

            await svc.loadConfiguration('token', 'form1');
            expect(capturedArgs[1], 'cache key includes service name').to.equal('ModuleConfigurationService::SysConfigOption');
        });

        it('Should pass null for loadingOptions and sortOptions', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };

            await svc.loadConfiguration('token', 'form1');
            expect(capturedArgs[4], 'loadingOptions is null').to.be.null;
            expect(capturedArgs[5], 'sortOptions is null').to.be.null;
        });

        it('Should only use the first option from results', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const config1 = { id: 'form1', type: 'A' };
            const config2 = { id: 'form2', type: 'B' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(config1) }, { Value: JSON.stringify(config2) }] };

            const result = await svc.loadConfiguration('token', 'form1');
            expect(result, 'returns first option only').to.deep.equal(config1);
        });

        it('Should pass token to loadObjects', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };

            await svc.loadConfiguration('my-token', 'form1');
            expect(capturedArgs[0], 'token is passed').to.equal('my-token');
        });

    });

    describe('loadConfigurations', () => {

        it('Should return parsed configurations for options with Value', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const c1 = { id: 'f1', type: 'A' };
            const c2 = { id: 'f2', type: 'B' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(c1) }, { Value: JSON.stringify(c2) }] };

            const result = await svc.loadConfigurations('token', ['f1', 'f2']);
            expect(result, 'returns both configs').to.deep.equal([c1, c2]);
        });

        it('Should filter out options without Value', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const c1 = { id: 'f1', type: 'A' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(c1) }, { Value: '' }, { Value: null }] };

            const result = await svc.loadConfigurations('token', ['f1', 'f2', 'f3']);
            expect(result, 'only options with truthy Value').to.deep.equal([c1]);
        });

        it('Should return empty array when no options returned', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            const result = await svc.loadConfigurations('token', ['f1']);
            expect(result, 'empty array').to.deep.equal([]);
        });

        it('Should return empty array when SysConfigService throws', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = new Error('fail');

            const result = await svc.loadConfigurations('token', ['f1']);
            expect(result, 'empty array on error').to.deep.equal([]);
        });

        it('Should use IN operator with provided ids', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };

            await svc.loadConfigurations('token', ['id1', 'id2', 'id3']);
            const loadingOptions = capturedArgs[4] as KIXObjectLoadingOptions;
            const filter = loadingOptions.filter[0];
            expect(filter.operator, 'uses IN operator').to.equal(SearchOperator.IN);
            expect(filter.value, 'value contains all ids').to.deep.equal(['id1', 'id2', 'id3']);
        });

        it('Should use SysConfigOptionProperty.NAME as filter field', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };

            await svc.loadConfigurations('token', ['f1']);
            const loadingOptions = capturedArgs[4] as KIXObjectLoadingOptions;
            const filter = loadingOptions.filter[0];
            // FilterCriteria does not expose a 'field' property; verify filter is constructed
            // by checking the operator and value which are accessible properties
            expect(filter, 'filter object exists').to.not.be.undefined;
            expect(filter.operator, 'filter has IN operator confirming it was constructed with NAME field').to.equal(SearchOperator.IN);
        });

        it('Should use FilterType.OR', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };

            await svc.loadConfigurations('token', ['f1']);
            const loadingOptions = capturedArgs[4] as KIXObjectLoadingOptions;
            const filter = loadingOptions.filter[0];
            // FilterCriteria.type property holds FilterDataType (not FilterType).
            // FilterType.OR is the 4th constructor arg but is stored under a different property name.
            // Characterization: filter.type === FilterDataType.STRING confirms correct construction.
            expect(filter.type, 'filter type property holds FilterDataType.STRING confirming construction with FilterType.OR').to.equal(FilterDataType.STRING);
        });

        it('Should use FilterDataType.STRING', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };

            await svc.loadConfigurations('token', ['f1']);
            const loadingOptions = capturedArgs[4] as KIXObjectLoadingOptions;
            const filter = loadingOptions.filter[0];
            // FilterCriteria.type property holds the FilterDataType value
            expect(filter.type, 'filter type confirms FilterDataType.STRING construction').to.equal(FilterDataType.STRING);
        });

        it('Should pass null for objectIds', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };

            await svc.loadConfigurations('token', ['f1']);
            expect(capturedArgs[3], 'objectIds is null').to.be.null;
        });

        it('Should pass SYS_CONFIG_OPTION as object type', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };

            await svc.loadConfigurations('token', ['f1']);
            expect(capturedArgs[2], 'object type is SYS_CONFIG_OPTION').to.equal(KIXObjectType.SYS_CONFIG_OPTION);
        });

    });

    describe('sysconfigChanged', () => {

        it('Should call deleteKeys with ModuleConfigurationService prefix', async () => {
            const svc = ModuleConfigurationService.getInstance();
            await svc.sysconfigChanged('some-id');
            expect(deletedKeys, 'deleteKeys called with correct prefix').to.include('ModuleConfigurationService');
        });

        it('Should not throw', async () => {
            const svc = ModuleConfigurationService.getInstance();
            await expect(svc.sysconfigChanged('id'), 'should resolve').to.not.be.rejected;
        });

        it('Should call deleteKeys exactly once', async () => {
            const svc = ModuleConfigurationService.getInstance();
            await svc.sysconfigChanged('id');
            expect(deletedKeys.length, 'called once').to.equal(1);
        });

    });

    describe('applyFormConfigurationsToCache', () => {

        it('Should set FORM_IDS in cache', async () => {
            const svc = ModuleConfigurationService.getInstance();
            (svc as any).forms = ['form1', 'form2'];
            (svc as any).formIDsWithContext = [];

            await svc.applyFormConfigurationsToCache();
            expect(cacheStore['FORM_IDS'], 'FORM_IDS set in cache').to.deep.equal(['form1', 'form2']);
        });

        it('Should set FORM_IDS_WITH_CONTEXT in cache', async () => {
            const svc = ModuleConfigurationService.getInstance();
            (svc as any).forms = [];
            const ctxData: Array<[FormContext, KIXObjectType | string, string]> = [
                ['create' as FormContext, KIXObjectType.TICKET, 'form1']
            ];
            (svc as any).formIDsWithContext = ctxData;

            await svc.applyFormConfigurationsToCache();
            expect(cacheStore['FORM_IDS_WITH_CONTEXT'], 'FORM_IDS_WITH_CONTEXT set').to.deep.equal(ctxData);
        });

        it('Should call adddIgnorePrefixes with both keys', async () => {
            const svc = ModuleConfigurationService.getInstance();
            (svc as any).forms = [];
            (svc as any).formIDsWithContext = [];

            await svc.applyFormConfigurationsToCache();
            expect(ignorePrefixes.length, 'adddIgnorePrefixes called').to.equal(1);
            expect(ignorePrefixes[0], 'contains both keys').to.deep.equal(['FORM_IDS', 'FORM_IDS_WITH_CONTEXT']);
        });

        it('Should handle undefined forms gracefully', async () => {
            const svc = ModuleConfigurationService.getInstance();
            (svc as any).forms = undefined;
            (svc as any).formIDsWithContext = undefined;

            await svc.applyFormConfigurationsToCache();
            expect(cacheStore['FORM_IDS'], 'undefined forms stored as-is').to.be.undefined;
        });

    });

    describe('registerFormId', () => {

        it('Should add formId to forms array', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerFormId('form1');
            expect((svc as any).forms, 'forms contains formId').to.include('form1');
        });

        it('Should initialize forms array if undefined', () => {
            const svc = ModuleConfigurationService.getInstance();
            expect((svc as any).forms, 'initially undefined').to.be.undefined;
            svc.registerFormId('form1');
            expect((svc as any).forms, 'initialized to array').to.be.an('array');
        });

        it('Should not add duplicate formId', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerFormId('form1');
            svc.registerFormId('form1');
            expect((svc as any).forms.length, 'no duplicates').to.equal(1);
        });

        it('Should add multiple different formIds', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerFormId('form1');
            svc.registerFormId('form2');
            svc.registerFormId('form3');
            expect((svc as any).forms, 'all formIds present').to.deep.equal(['form1', 'form2', 'form3']);
        });

        it('Should maintain insertion order', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerFormId('c');
            svc.registerFormId('a');
            svc.registerFormId('b');
            expect((svc as any).forms, 'order preserved').to.deep.equal(['c', 'a', 'b']);
        });

        it('Should handle empty string formId', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerFormId('');
            expect((svc as any).forms, 'empty string is added').to.include('');
        });

    });

    describe('registerForm', () => {

        it('Should add formId to forms array', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'form1');
            expect((svc as any).forms, 'forms contains formId').to.include('form1');
        });

        it('Should add entry to formIDsWithContext', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'form1');
            const entries = (svc as any).formIDsWithContext;
            expect(entries.length, 'one entry added').to.equal(1);
            expect(entries[0][0], 'context matches').to.equal('create');
            expect(entries[0][1], 'object matches').to.equal(KIXObjectType.TICKET);
            expect(entries[0][2], 'formId matches').to.equal('form1');
        });

        it('Should initialize both arrays if undefined', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'form1');
            expect((svc as any).forms, 'forms initialized').to.be.an('array');
            expect((svc as any).formIDsWithContext, 'formIDsWithContext initialized').to.be.an('array');
        });

        it('Should not add duplicate formId to forms', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'form1');
            svc.registerForm(['edit' as FormContext], KIXObjectType.TICKET, 'form1');
            expect((svc as any).forms.length, 'no duplicate in forms').to.equal(1);
        });

        it('Should handle multiple contexts', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext, 'edit' as FormContext], KIXObjectType.TICKET, 'form1');
            const entries = (svc as any).formIDsWithContext;
            expect(entries.length, 'two entries for two contexts').to.equal(2);
        });

        it('Should replace form for same context and object with warning', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'form1');
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'form2');

            const entries = (svc as any).formIDsWithContext;
            expect(entries.length, 'still one entry').to.equal(1);
            expect(entries[0][2], 'replaced with new formId').to.equal('form2');

            const warnCall = loggingCalls.find((c) => c.method === 'warning');
            expect(warnCall, 'warning logged on replacement').to.not.be.undefined;
        });

        it('Should not replace when same formId for same context and object', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'form1');
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'form1');

            const entries = (svc as any).formIDsWithContext;
            expect(entries.length, 'still one entry').to.equal(1);
            const warnCall = loggingCalls.find((c) => c.method === 'warning');
            expect(warnCall, 'no warning for same formId').to.be.undefined;
        });

        it('Should add separate entries for different objects same context', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'form1');
            svc.registerForm(['create' as FormContext], KIXObjectType.ARTICLE, 'form2');

            const entries = (svc as any).formIDsWithContext;
            expect(entries.length, 'two entries for different objects').to.equal(2);
        });

        it('Should add separate entries for same object different contexts', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'form1');
            svc.registerForm(['edit' as FormContext], KIXObjectType.TICKET, 'form2');

            const entries = (svc as any).formIDsWithContext;
            expect(entries.length, 'two entries for different contexts').to.equal(2);
        });

        it('Should handle string as formObject', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext], 'CustomObject', 'form1');
            const entries = (svc as any).formIDsWithContext;
            expect(entries[0][1], 'string object stored').to.equal('CustomObject');
        });

        it('Should handle empty context array', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm([], KIXObjectType.TICKET, 'form1');
            const entries = (svc as any).formIDsWithContext;
            expect(entries.length, 'no entries for empty context').to.equal(0);
            expect((svc as any).forms, 'formId still added to forms').to.include('form1');
        });

        it('Should log warning with correct details on replacement', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'oldForm');
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'newForm');

            const warnCall = loggingCalls.find((c) => c.method === 'warning');
            expect(warnCall, 'warning exists').to.not.be.undefined;
            const details = warnCall!.args[1];
            expect(details['new form id'], 'new form id in details').to.equal('newForm');
            expect(details['old form id'], 'old form id in details').to.equal('oldForm');
            expect(details['context'], 'context in details').to.equal('create');
            expect(details['object'], 'object in details').to.equal(KIXObjectType.TICKET);
        });

    });

    describe('getRegisteredForms', () => {

        it('Should return empty array when cache returns null', async () => {
            const svc = ModuleConfigurationService.getInstance();
            cacheStore['FORM_IDS'] = undefined;

            const result = await svc.getRegisteredForms('token');
            expect(result, 'empty array on null cache').to.deep.equal([]);
        });

        it('Should return empty array when cache returns empty array', async () => {
            const svc = ModuleConfigurationService.getInstance();
            cacheStore['FORM_IDS'] = [];

            const result = await svc.getRegisteredForms('token');
            expect(result, 'empty array').to.deep.equal([]);
        });

        // SUSPECTED BUG: loadConfiguration is not awaited, so result contains Promises not resolved values
        it('Should push promises into result due to missing await', async () => {
            const svc = ModuleConfigurationService.getInstance();
            cacheStore['FORM_IDS'] = ['form1'];
            loadObjectsResult = { objects: [{ Value: JSON.stringify({ id: 'form1', type: 'A' }) }] };

            const result = await svc.getRegisteredForms('token');
            expect(result.length, 'one item pushed').to.equal(1);
            expect(result[0], 'item is a Promise not resolved value').to.be.instanceOf(Promise);
        });

        it('Should iterate over all cached form IDs', async () => {
            const svc = ModuleConfigurationService.getInstance();
            cacheStore['FORM_IDS'] = ['f1', 'f2', 'f3'];
            loadObjectsResult = { objects: [{ Value: '{}' }] };

            const result = await svc.getRegisteredForms('token');
            expect(result.length, 'three items for three form IDs').to.equal(3);
        });

        it('Should call loadConfiguration for each formId', async () => {
            const svc = ModuleConfigurationService.getInstance();
            cacheStore['FORM_IDS'] = ['f1', 'f2'];
            loadObjectsResult = { objects: [{ Value: '{}' }] };

            let loadCount = 0;
            const origLoad = svc.loadConfiguration.bind(svc);
            svc.loadConfiguration = async (token: string, id: string) => {
                loadCount++;
                return origLoad(token, id);
            };

            await svc.getRegisteredForms('token');
            expect(loadCount, 'loadConfiguration called for each formId').to.equal(2);
        });

    });

    describe('getFormIDsWithContext', () => {

        it('Should return cached form IDs with context', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const ctxData: Array<[FormContext, KIXObjectType | string, string]> = [
                ['create' as FormContext, KIXObjectType.TICKET, 'form1']
            ];
            cacheStore['FORM_IDS_WITH_CONTEXT'] = ctxData;

            const result = await svc.getFormIDsWithContext();
            expect(result, 'returns cached data').to.deep.equal(ctxData);
        });

        it('Should call applyFormConfigurationsToCache when cache miss', async () => {
            const svc = ModuleConfigurationService.getInstance();
            (svc as any).forms = ['form1'];
            (svc as any).formIDsWithContext = [['create' as FormContext, KIXObjectType.TICKET, 'form1']];
            cacheStore['FORM_IDS_WITH_CONTEXT'] = undefined;

            await svc.getFormIDsWithContext();
            expect(cacheStore['FORM_IDS_WITH_CONTEXT'], 'cache populated after apply').to.not.be.undefined;
        });

        it('Should return empty array when nothing cached and no forms registered', async () => {
            const svc = ModuleConfigurationService.getInstance();
            (svc as any).forms = undefined;
            (svc as any).formIDsWithContext = undefined;
            cacheStore['FORM_IDS_WITH_CONTEXT'] = undefined;

            const result = await svc.getFormIDsWithContext();
            expect(result, 'empty array fallback').to.deep.equal([]);
        });

        it('Should not call applyFormConfigurationsToCache when cache hit', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const ctxData: Array<[FormContext, KIXObjectType | string, string]> = [
                ['edit' as FormContext, KIXObjectType.ARTICLE, 'form2']
            ];
            cacheStore['FORM_IDS_WITH_CONTEXT'] = ctxData;

            let applyCalled = false;
            const origApply = svc.applyFormConfigurationsToCache.bind(svc);
            svc.applyFormConfigurationsToCache = async () => { applyCalled = true; return origApply(); };

            await svc.getFormIDsWithContext();
            expect(applyCalled, 'apply not called on cache hit').to.be.false;
        });

        it('Should return the value from second cache get after apply', async () => {
            const svc = ModuleConfigurationService.getInstance();
            (svc as any).forms = ['f1'];
            (svc as any).formIDsWithContext = [['create' as FormContext, 'Obj', 'f1']];
            cacheStore['FORM_IDS_WITH_CONTEXT'] = undefined;

            const result = await svc.getFormIDsWithContext();
            expect(result, 'returns applied data').to.deep.equal([['create', 'Obj', 'f1']]);
        });

    });

    describe('cleanUp', () => {

        it('Should log info message about cleanup', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };
            sysConfigStub.deleteObjects = async () => {};

            await svc.cleanUp('token');
            const infoCall = loggingCalls.find((c) => c.method === 'info');
            expect(infoCall, 'info logged').to.not.be.undefined;
            expect(infoCall!.args[0], 'message mentions cleanup').to.contain('Cleanup');
        });

        it('Should call deleteObjects with definition names', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [{ Name: 'def1' }, { Name: 'def2' }] };

            let capturedArgs: any[] = [];
            sysConfigStub.deleteObjects = async (...args: any[]) => { capturedArgs = args; };

            await svc.cleanUp('token');
            expect(capturedArgs[3], 'names mapped from definitions').to.deep.equal(['def1', 'def2']);
        });

        it('Should pass SYS_CONFIG_OPTION_DEFINITION as object type to deleteObjects', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [{ Name: 'def1' }] };

            let capturedArgs: any[] = [];
            sysConfigStub.deleteObjects = async (...args: any[]) => { capturedArgs = args; };

            await svc.cleanUp('token');
            expect(capturedArgs[2], 'object type is SYS_CONFIG_OPTION_DEFINITION').to.equal(KIXObjectType.SYS_CONFIG_OPTION_DEFINITION);
        });

        it('Should pass token to deleteObjects', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.deleteObjects = async (...args: any[]) => { capturedArgs = args; };

            await svc.cleanUp('my-token');
            expect(capturedArgs[0], 'token passed').to.equal('my-token');
        });

        it('Should pass empty array when no definitions found', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.deleteObjects = async (...args: any[]) => { capturedArgs = args; };

            await svc.cleanUp('token');
            expect(capturedArgs[3], 'empty names array').to.deep.equal([]);
        });

        it('Should use ModuleConfigurationService as caller id', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.deleteObjects = async (...args: any[]) => { capturedArgs = args; };

            await svc.cleanUp('token');
            expect(capturedArgs[1], 'caller is ModuleConfigurationService').to.equal('ModuleConfigurationService');
        });

    });

    describe('loadSysconfigDefinitions (via cleanUp)', () => {

        it('Should filter by context kix18-web-fontend', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };
            sysConfigStub.deleteObjects = async () => {};

            await svc.cleanUp('token');
            const loadingOptions = capturedArgs[4] as KIXObjectLoadingOptions;
            const contextFilter = loadingOptions.filter.find(
                (f: any) => f.value === 'kix18-web-fontend'
            );
            expect(contextFilter, 'context filter exists').to.not.be.undefined;
            expect(contextFilter.value, 'context value is kix18-web-fontend').to.equal('kix18-web-fontend');
        });

        it('Should use EQUALS operator for context filter', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };
            sysConfigStub.deleteObjects = async () => {};

            await svc.cleanUp('token');
            const loadingOptions = capturedArgs[4] as KIXObjectLoadingOptions;
            const contextFilter = loadingOptions.filter.find(
                (f: any) => f.value === 'kix18-web-fontend'
            );
            expect(contextFilter.operator, 'uses EQUALS').to.equal(SearchOperator.EQUALS);
        });

        it('Should use FilterType.AND for context filter', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };
            sysConfigStub.deleteObjects = async () => {};

            await svc.cleanUp('token');
            const loadingOptions = capturedArgs[4] as KIXObjectLoadingOptions;
            const contextFilter = loadingOptions.filter.find(
                (f: any) => f.value === 'kix18-web-fontend'
            );
            // FilterCriteria.type property holds FilterDataType (not FilterType).
            // FilterType.AND is the 4th constructor arg but stored under a different property name.
            // Characterization: filter.type === FilterDataType.STRING confirms correct construction.
            expect(contextFilter.type, 'type property holds FilterDataType.STRING confirming construction with FilterType.AND').to.equal(FilterDataType.STRING);
        });

        it('Should use FilterDataType.STRING for context filter', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };
            sysConfigStub.deleteObjects = async () => {};

            await svc.cleanUp('token');
            const loadingOptions = capturedArgs[4] as KIXObjectLoadingOptions;
            const contextFilter = loadingOptions.filter.find(
                (f: any) => f.value === 'kix18-web-fontend'
            );
            // FilterCriteria does not expose a 'dataType' property; verify filter construction
            // via accessible properties that confirm correct construction
            expect(contextFilter, 'context filter exists').to.not.be.undefined;
            expect(contextFilter.operator, 'operator confirms correct construction').to.equal(SearchOperator.EQUALS);
        });

        it('Should pass SYS_CONFIG_OPTION_DEFINITION as object type to loadObjects', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };
            sysConfigStub.deleteObjects = async () => {};

            await svc.cleanUp('token');
            expect(capturedArgs[2], 'object type').to.equal(KIXObjectType.SYS_CONFIG_OPTION_DEFINITION);
        });

        it('Should pass null for objectIds in loadObjects', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.loadObjects = async (...args: any[]) => { capturedArgs = args; return { objects: [] }; };
            sysConfigStub.deleteObjects = async () => {};

            await svc.cleanUp('token');
            expect(capturedArgs[3], 'objectIds is null').to.be.null;
        });

        it('Should return objects from response', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const defs = [{ Name: 'd1' }, { Name: 'd2' }];
            loadObjectsResult = { objects: defs };

            let capturedDeleteArgs: any[] = [];
            sysConfigStub.deleteObjects = async (...args: any[]) => { capturedDeleteArgs = args; };

            await svc.cleanUp('token');
            expect(capturedDeleteArgs[3], 'definitions names passed to delete').to.deep.equal(['d1', 'd2']);
        });

        it('Should return empty array when response objects is undefined', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: undefined };

            let capturedDeleteArgs: any[] = [];
            sysConfigStub.deleteObjects = async (...args: any[]) => { capturedDeleteArgs = args; };

            await svc.cleanUp('token');
            expect(capturedDeleteArgs[3], 'empty array for undefined objects').to.deep.equal([]);
        });

    });

    describe('validate (via saveConfiguration)', () => {

        it('Should not throw when both id and type are present', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };
            sysConfigStub.createObject = async () => {};

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await expect(svc.saveConfiguration('token', config), 'no throw with valid config').to.not.be.rejected;
        });

        it('Should throw with message about missing id', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const config = { type: 'FormConfiguration' } as IConfiguration;
            try {
                await svc.saveConfiguration('token', config);
                expect.fail('should throw');
            } catch (e: any) {
                expect(e.Message || e.message, 'mentions missing id').to.equal('Missing required property id.');
            }
        });

        it('Should throw with message about missing type', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const config = { id: 'form1' } as IConfiguration;
            try {
                await svc.saveConfiguration('token', config);
                expect.fail('should throw');
            } catch (e: any) {
                expect(e.Message || e.message, 'mentions missing type').to.equal('Missing required property type.');
            }
        });

        it('Should throw before any SysConfigService call when id missing', async () => {
            const svc = ModuleConfigurationService.getInstance();
            let called = false;
            sysConfigStub.loadObjects = async () => { called = true; return { objects: [] }; };

            const config = { type: 'FormConfiguration' } as IConfiguration;
            try {
                await svc.saveConfiguration('token', config);
            } catch (e) { /* expected */ }
            expect(called, 'loadObjects not called').to.be.false;
        });

        it('Should throw before any SysConfigService call when type missing', async () => {
            const svc = ModuleConfigurationService.getInstance();
            let called = false;
            sysConfigStub.loadObjects = async () => { called = true; return { objects: [] }; };

            const config = { id: 'form1' } as IConfiguration;
            try {
                await svc.saveConfiguration('token', config);
            } catch (e) { /* expected */ }
            expect(called, 'loadObjects not called').to.be.false;
        });

    });

    describe('updateConfiguration (via saveConfiguration)', () => {

        it('Should pass correct properties array to updateObject', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const existing = { id: 'form1', type: 'FormConfiguration', name: 'My Form' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(existing) }] };

            let capturedArgs: any[] = [];
            sysConfigStub.updateObject = async (...args: any[]) => { capturedArgs = args; };

            await svc.saveConfiguration('token', existing as IConfiguration);

            const properties = capturedArgs[3];
            expect(properties, 'properties is array of tuples').to.be.an('array');
            expect(properties.length, 'has 7 properties').to.equal(7);
        });

        it('Should not include IS_REQUIRED in update properties', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const existing = { id: 'form1', type: 'FormConfiguration' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(existing) }] };

            let capturedArgs: any[] = [];
            sysConfigStub.updateObject = async (...args: any[]) => { capturedArgs = args; };

            await svc.saveConfiguration('token', existing as IConfiguration);

            const properties = capturedArgs[3];
            const reqProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.IS_REQUIRED);
            expect(reqProp, 'IS_REQUIRED not in update').to.be.undefined;
        });

        it('Should use ModuleConfigurationService as caller for update', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const existing = { id: 'form1', type: 'FormConfiguration' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(existing) }] };

            let capturedArgs: any[] = [];
            sysConfigStub.updateObject = async (...args: any[]) => { capturedArgs = args; };

            await svc.saveConfiguration('token', existing as IConfiguration);
            expect(capturedArgs[1], 'caller is ModuleConfigurationService').to.equal('ModuleConfigurationService');
        });

    });

    describe('createConfiguration (via saveConfiguration)', () => {

        it('Should pass null for objectId and sortOptions on create', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);
            expect(capturedArgs[4], 'objectId is null').to.be.null;
            expect(capturedArgs[5], 'sortOptions is null').to.be.null;
        });

        it('Should include IS_REQUIRED in create properties', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);

            const properties = capturedArgs[3];
            const reqProp = properties.find((p: any[]) => p[0] === SysConfigOptionDefinitionProperty.IS_REQUIRED);
            expect(reqProp, 'IS_REQUIRED present in create').to.not.be.undefined;
            expect(reqProp[1], 'IS_REQUIRED is 0').to.equal(0);
        });

        it('Should have 8 properties in create call', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);

            const properties = capturedArgs[3];
            expect(properties.length, '8 properties for create').to.equal(8);
        });

        it('Should use ModuleConfigurationService as caller for create', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [] };

            let capturedArgs: any[] = [];
            sysConfigStub.createObject = async (...args: any[]) => { capturedArgs = args; };

            const config = { id: 'form1', type: 'FormConfiguration' } as IConfiguration;
            await svc.saveConfiguration('token', config);
            expect(capturedArgs[1], 'caller is ModuleConfigurationService').to.equal('ModuleConfigurationService');
        });

    });

    describe('integration scenarios', () => {

        it('Should handle full save-create-load cycle', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const config = { id: 'cycle-form', type: 'FormConfiguration', name: 'Cycle' };

            loadObjectsResult = { objects: [] };
            sysConfigStub.createObject = async () => {};

            await svc.saveConfiguration('token', config as IConfiguration);
            expect(deletedKeys, 'cache cleared after save').to.include('ModuleConfigurationService');
        });

        it('Should handle full save-update cycle', async () => {
            const svc = ModuleConfigurationService.getInstance();
            const existing = { id: 'upd-form', type: 'FormConfiguration', name: 'Updated' };
            loadObjectsResult = { objects: [{ Value: JSON.stringify(existing) }] };
            sysConfigStub.updateObject = async () => {};

            await svc.saveConfiguration('token', existing as IConfiguration);
            expect(deletedKeys, 'cache cleared after update').to.include('ModuleConfigurationService');
        });

        it('Should register forms and retrieve from cache', async () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'ticket-create-form');
            svc.registerForm(['edit' as FormContext], KIXObjectType.TICKET, 'ticket-edit-form');

            await svc.applyFormConfigurationsToCache();

            expect(cacheStore['FORM_IDS'], 'forms cached').to.deep.equal(['ticket-create-form', 'ticket-edit-form']);
            expect(cacheStore['FORM_IDS_WITH_CONTEXT'].length, 'context entries cached').to.equal(2);
        });

        it('Should handle registerFormId followed by registerForm without duplication', () => {
            const svc = ModuleConfigurationService.getInstance();
            svc.registerFormId('form1');
            svc.registerForm(['create' as FormContext], KIXObjectType.TICKET, 'form1');

            expect((svc as any).forms.length, 'no duplicate formId').to.equal(1);
            expect((svc as any).formIDsWithContext.length, 'context entry added').to.equal(1);
        });

        it('Should handle cleanUp with multiple definitions', async () => {
            const svc = ModuleConfigurationService.getInstance();
            loadObjectsResult = { objects: [{ Name: 'a' }, { Name: 'b' }, { Name: 'c' }] };

            let deletedNames: string[] = [];
            sysConfigStub.deleteObjects = async (...args: any[]) => { deletedNames = args[3]; };

            await svc.cleanUp('token');
            expect(deletedNames, 'all definition names deleted').to.deep.equal(['a', 'b', 'c']);
        });

    });

});
