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

import { ClientRegistrationService } from '../../../../../frontend-applications/agent-portal/server/services/ClientRegistrationService';
import { KIXObjectType } from '../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { LoggingService } from '../../../../../server/services/LoggingService';
import { TranslationAPIService } from '../../../../../frontend-applications/agent-portal/modules/translation/server/TranslationService';
import { PluginService } from '../../../../../server/services/PluginService';
import { ConfigurationService } from '../../../../../server/services/ConfigurationService';
import { ModuleConfigurationService } from '../../../../../frontend-applications/agent-portal/server/services/configuration/ModuleConfigurationService';
import { ReleaseInfoUtil } from '../../../../../server/ReleaseInfoUtil';
import { IdService } from '../../../../../frontend-applications/agent-portal/model/IdService';
import { CreateClientRegistration } from '../../../../../frontend-applications/agent-portal/server/model/CreateClientRegistration';
import { CreateClientRegistrationRequest } from '../../../../../frontend-applications/agent-portal/server/model/CreateClientRegistrationRequest';
import { SysConfigAccessLevel } from '../../../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigAccessLevel';
import { SysConfigKey } from '../../../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigKey';
import { AgentPortalExtensions } from '../../../../../frontend-applications/agent-portal/server/extensions/AgentPortalExtensions';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Server / Services / ClientRegistrationService', () => {

    let service: ClientRegistrationService;

    let originalLoggingGetInstance: any;
    let originalTranslationGetInstance: any;
    let originalPluginGetInstance: any;
    let originalModuleConfigurationGetInstance: any;
    let originalReleaseInfoGetInstance: any;
    let originalConfigurationGetEnvString: any;
    let originalConfigurationGetBackendAPIToken: any;
    let originalIdGenerateDateBasedId: any;
    let originalProcessExit: any;
    let originalServiceMethods: any;

    let logMessages: Array<{ level: string; message: any }>;
    let poDefinitionsResult: any;
    let pluginExtensionsMap: any;
    let availablePlugins: any;
    let applyFormCacheCalls: number;
    let applyFormCacheShouldReject: boolean;
    let setSystemInfoCalls: any[];
    let envStrings: { [key: string]: string };
    let backendToken: string;
    let generatedId: string;
    let processExitCalls: number[];
    let processExitShouldThrow: boolean;
    let getExtensionsCalls: any[];

    const containsLog = (level: string, text: string): boolean => {
        return logMessages.some((entry) => entry.level === level && String(entry.message).includes(text));
    };

    const getRejection = async (promise: Promise<any>): Promise<any> => {
        try {
            await promise;
            return null;
        } catch (error) {
            return error;
        }
    };

    const createRegistration = () => new CreateClientRegistration(
        'cid', [], [], [], [], { SystemInfo: 1 }
    );

    const browserDefinition = () => ({
        AccessLevel: SysConfigAccessLevel.INTERNAL,
        Name: SysConfigKey.BROWSER_SOCKET_TIMEOUT_CONFIG,
        Description: 'Timeout (in ms) configuration for socket requests.',
        Default: '30000',
        Context: 'agent-portal',
        ContextMetadata: 'agent-portal-configuration',
        Type: 'String',
        IsRequired: 0
    });

    const setupDefinition = () => ({
        AccessLevel: SysConfigAccessLevel.INTERNAL,
        Name: SysConfigKey.SETUP_ASSISTANT_STATE,
        Description: 'The state of the setup steps for the agent portal setup assistant.',
        Default: JSON.stringify([]),
        Context: 'agent-portal',
        ContextMetadata: 'agent-portal-configuration',
        Type: 'String',
        IsRequired: 0
    });

    beforeEach(() => {
        logMessages = [];
        poDefinitionsResult = [];
        pluginExtensionsMap = {};
        availablePlugins = [];
        applyFormCacheCalls = 0;
        applyFormCacheShouldReject = false;
        setSystemInfoCalls = [];
        envStrings = { NOTIFICATION_CLIENT_ID: 'client-id' };
        backendToken = 'backend-token';
        generatedId = 'generated-id';
        processExitCalls = [];
        processExitShouldThrow = false;
        getExtensionsCalls = [];

        originalLoggingGetInstance = (LoggingService as any).getInstance;
        (LoggingService as any).getInstance = () => ({
            debug: (message: any) => logMessages.push({ level: 'debug', message }),
            info: (message: any) => logMessages.push({ level: 'info', message }),
            error: (message: any) => logMessages.push({ level: 'error', message })
        });

        originalTranslationGetInstance = (TranslationAPIService as any).getInstance;
        (TranslationAPIService as any).getInstance = () => ({
            getPODefinitions: async () => {
                if (poDefinitionsResult instanceof Error) {
                    throw poDefinitionsResult;
                }
                return poDefinitionsResult;
            }
        });

        originalPluginGetInstance = (PluginService as any).getInstance;
        (PluginService as any).getInstance = () => ({
            get availablePlugins() {
                return availablePlugins;
            },
            getExtensions: async (extension: any) => {
                getExtensionsCalls.push(extension);
                if (extension in pluginExtensionsMap) {
                    const value = pluginExtensionsMap[extension];
                    if (value instanceof Error) {
                        throw value;
                    }
                    return value;
                }
                return [];
            }
        });

        originalModuleConfigurationGetInstance = (ModuleConfigurationService as any).getInstance;
        (ModuleConfigurationService as any).getInstance = () => ({
            applyFormConfigurationsToCache: async () => {
                if (applyFormCacheShouldReject) {
                    throw new Error('apply cache rejected');
                }
                applyFormCacheCalls++;
            }
        });

        originalReleaseInfoGetInstance = (ReleaseInfoUtil as any).getInstance;
        (ReleaseInfoUtil as any).getInstance = () => ({
            setSysteminfo: (info: any) => setSystemInfoCalls.push(info)
        });

        originalConfigurationGetEnvString = (ConfigurationService as any).getEnvString;
        (ConfigurationService as any).getEnvString = (key: string) => envStrings[key];

        originalConfigurationGetBackendAPIToken = (ConfigurationService as any).getBackendAPIToken;
        (ConfigurationService as any).getBackendAPIToken = () => backendToken;

        originalIdGenerateDateBasedId = (IdService as any).generateDateBasedId;
        (IdService as any).generateDateBasedId = () => generatedId;

        originalProcessExit = (process as any).exit;
        (process as any).exit = (code?: number) => {
            processExitCalls.push(code);
            if (processExitShouldThrow) {
                throw new Error('process exit');
            }
        };

        service = ClientRegistrationService.getInstance();

        originalServiceMethods = {
            getObjects: (service as any).getObjects,
            buildUri: (service as any).buildUri,
            sendDeleteRequest: (service as any).sendDeleteRequest,
            sendCreateRequest: (service as any).sendCreateRequest,
            deleteClientRegistration: service.deleteClientRegistration,
            submitClientRegistration: service.submitClientRegistration,
            createDefaultConfigurations: (service as any).createDefaultConfigurations,
            getBackendDependencies: (service as any).getBackendDependencies,
            getPlugins: (service as any).getPlugins,
            extendFormConfigurations: (service as any).extendFormConfigurations,
            handleConfigurationExtensions: (service as any).handleConfigurationExtensions
        };

        (service as any).buildUri = (resource: string, id: string) => `${resource}/${id}`;
        (service as any).getObjects = async () => ({ responseData: { ClientRegistration: [] } });
        (service as any).sendDeleteRequest = async () => undefined;
        (service as any).sendCreateRequest = async () => ({ SystemInfo: { Version: 'default' } });
    });

    afterEach(() => {
        if (service && originalServiceMethods) {
            Object.keys(originalServiceMethods).forEach((key) => {
                (service as any)[key] = originalServiceMethods[key];
            });
        }

        (LoggingService as any).getInstance = originalLoggingGetInstance;
        (TranslationAPIService as any).getInstance = originalTranslationGetInstance;
        (PluginService as any).getInstance = originalPluginGetInstance;
        (ModuleConfigurationService as any).getInstance = originalModuleConfigurationGetInstance;
        (ReleaseInfoUtil as any).getInstance = originalReleaseInfoGetInstance;
        (ConfigurationService as any).getEnvString = originalConfigurationGetEnvString;
        (ConfigurationService as any).getBackendAPIToken = originalConfigurationGetBackendAPIToken;
        (IdService as any).generateDateBasedId = originalIdGenerateDateBasedId;
        (process as any).exit = originalProcessExit;
    });

    describe('singleton', () => {

        it('Should return an instance of ClientRegistrationService', () => {
            expect(service, 'getInstance must return the service class').to.be.instanceOf(ClientRegistrationService);
        });

        it('Should return the same instance on repeated calls', () => {
            expect(ClientRegistrationService.getInstance(), 'singleton must be stable').to.equal(service);
        });

        it('Should expose the client registration object type', () => {
            expect(service.objectType, 'object type must be pinned to CLIENT_REGISTRATION').to.equal(KIXObjectType.CLIENT_REGISTRATION);
        });

        it('Should define the clientregistrations resource URI', () => {
            expect((service as any).RESOURCE_URI, 'resource URI must remain clientregistrations').to.equal('clientregistrations');
        });

    });

    describe('isServiceFor', () => {

        it('Should accept CLIENT_REGISTRATION', () => {
            expect(service.isServiceFor(KIXObjectType.CLIENT_REGISTRATION), 'service must match its object type').to.be.true;
        });

        it('Should reject a different object type', () => {
            expect(service.isServiceFor('some-other-type'), 'service must not match other types').to.be.false;
        });

        it('Should reject undefined', () => {
            expect(service.isServiceFor(undefined as any), 'undefined must not match').to.be.false;
        });

    });

    describe('getClientRegistrations', () => {

        it('Should forward all parameters to getObjects', async () => {
            let args: any[] = [];
            (service as any).getObjects = async (...passed: any[]) => {
                args = passed;
                return { responseData: { ClientRegistration: [] } };
            };

            const order = { Field: 'Changed' } as any;
            await service.getClientRegistrations('token', 7, order, 'changed-after', { q: 1 });

            expect(args, 'all query parameters must be passed through').to.deep.equal(['token', 7, order, 'changed-after', { q: 1 }]);
        });

        it('Should return the ClientRegistration array from response', async () => {
            (service as any).getObjects = async () => ({ responseData: { ClientRegistration: [{ ID: 1 }] } });

            const result = await service.getClientRegistrations('token');

            expect(result, 'response data must be unwrapped').to.deep.equal([{ ID: 1 }]);
        });

        it('Should return undefined when getObjects returns undefined', async () => {
            (service as any).getObjects = async () => undefined;

            const result = await service.getClientRegistrations('token');

            expect(result, 'missing HTTP response must resolve undefined').to.be.undefined;
        });

        it('Should return undefined when responseData is missing', async () => {
            (service as any).getObjects = async () => ({});

            const result = await service.getClientRegistrations('token');

            expect(result, 'missing responseData must resolve undefined').to.be.undefined;
        });

        it('Should return undefined when ClientRegistration is missing', async () => {
            (service as any).getObjects = async () => ({ responseData: {} });

            const result = await service.getClientRegistrations('token');

            expect(result, 'missing ClientRegistration property must resolve undefined').to.be.undefined;
        });

        it('Should return null when ClientRegistration is null', async () => {
            (service as any).getObjects = async () => ({ responseData: { ClientRegistration: null } });

            const result = await service.getClientRegistrations('token');

            expect(result, 'null ClientRegistration must be returned as null').to.be.null;
        });

    });

    describe('submitClientRegistration', () => {

        it('Should build the registration URI from resource and client id', async () => {
            const buildUriCalls: any[] = [];
            (service as any).buildUri = (resource: string, id: string) => {
                buildUriCalls.push({ resource, id });
                return `${resource}/${id}`;
            };

            await service.submitClientRegistration('token', 'request-id', createRegistration());

            expect(buildUriCalls[0], 'URI must be built from resource and ClientID').to.deep.equal({
                resource: 'clientregistrations',
                id: 'cid'
            });
        });

        it('Should delete an existing registration before creating', async () => {
            const sequence: string[] = [];
            (service as any).sendDeleteRequest = async () => { sequence.push('delete'); };
            (service as any).sendCreateRequest = async () => { sequence.push('create'); return { SystemInfo: {} }; };

            await service.submitClientRegistration('token', 'request-id', createRegistration());

            expect(sequence, 'delete must precede create').to.deep.equal(['delete', 'create']);
        });

        it('Should pass null body to delete request', async () => {
            let deleteCall: any = null;
            (service as any).sendDeleteRequest = async (token: string, clientRequestId: string, uris: string[], body: any) => {
                deleteCall = { token, clientRequestId, uris, body };
            };

            await service.submitClientRegistration('token', 'request-id', createRegistration());

            expect(deleteCall.body, 'delete request body must be null').to.be.null;
        });

        it('Should create a registration with CreateClientRegistrationRequest and null body', async () => {
            let createCall: any = null;
            (service as any).sendCreateRequest = async (
                token: string, clientRequestId: string, resource: string, request: any, body: any
            ) => {
                createCall = { token, clientRequestId, resource, request, body };
                return { SystemInfo: {} };
            };

            await service.submitClientRegistration('token', 'request-id', createRegistration());

            expect(createCall.request, 'create request must wrap CreateClientRegistrationRequest').to.be.instanceOf(CreateClientRegistrationRequest);
            expect(createCall.resource, 'create request must use the resource URI').to.equal('clientregistrations');
            expect(createCall.body, 'create request body must be null').to.be.null;
        });

        it('Should return SystemInfo from create response', async () => {
            (service as any).sendCreateRequest = async () => ({ SystemInfo: { Version: 'v1' } });

            const result = await service.submitClientRegistration('token', 'request-id', createRegistration());

            expect(result, 'SystemInfo must be returned from create response').to.deep.equal({ Version: 'v1' });
        });

        it('Should continue when delete fails and log debug', async () => {
            (service as any).sendDeleteRequest = async () => { throw new Error('delete failed'); };
            (service as any).sendCreateRequest = async () => ({ SystemInfo: { Version: 'v1' } });

            const result = await service.submitClientRegistration('token', 'request-id', createRegistration());

            expect(result, 'create must still run after delete failure').to.deep.equal({ Version: 'v1' });
            expect(containsLog('debug', 'Could not delete client registration: cid'), 'delete failure must be logged as debug').to.be.true;
        });

        it('Should propagate create failure', async () => {
            (service as any).sendCreateRequest = async () => { throw new Error('create failed'); };

            const error = await getRejection(service.submitClientRegistration('token', 'request-id', createRegistration()));

            expect(error, 'create failure must reject').to.be.instanceOf(Error);
            expect((error as Error).message, 'original create error must propagate').to.equal('create failed');
        });

        it('Should return undefined when response has no SystemInfo', async () => {
            (service as any).sendCreateRequest = async () => ({});

            const result = await service.submitClientRegistration('token', 'request-id', createRegistration());

            expect(result, 'missing SystemInfo must resolve undefined').to.be.undefined;
        });

        it('Should reject when create response is undefined', async () => {
            (service as any).sendCreateRequest = async () => undefined;

            const error = await getRejection(service.submitClientRegistration('token', 'request-id', createRegistration()));

            expect(error, 'undefined create response must throw while reading SystemInfo').to.be.instanceOf(TypeError);
        });

    });

    describe('deleteClientRegistration', () => {

        it('Should build uri and send delete request', async () => {
            const buildUriCalls: any[] = [];
            (service as any).buildUri = (resource: string, id: string) => {
                buildUriCalls.push({ resource, id });
                return `${resource}/${id}`;
            };

            let deleteCall: any = null;
            (service as any).sendDeleteRequest = async (token: string, clientRequestId: string, uris: string[], body: any) => {
                deleteCall = { token, clientRequestId, uris, body };
            };

            await service.deleteClientRegistration('token', 'request-id', 'client-1');

            expect(buildUriCalls[0], 'delete URI must be built from resource and client id').to.deep.equal({
                resource: 'clientregistrations',
                id: 'client-1'
            });
            expect(deleteCall.uris, 'delete must target the built URI').to.deep.equal(['clientregistrations/client-1']);
        });

        it('Should pass token clientRequestId uri and null body', async () => {
            let deleteCall: any = null;
            (service as any).sendDeleteRequest = async (token: string, clientRequestId: string, uris: string[], body: any) => {
                deleteCall = { token, clientRequestId, uris, body };
            };

            await service.deleteClientRegistration('token', 'request-id', 'client-1');

            expect(deleteCall, 'delete request arguments must be pinned').to.deep.equal({
                token: 'token',
                clientRequestId: 'request-id',
                uris: ['clientregistrations/client-1'],
                body: null
            });
        });

        it('Should propagate delete failure', async () => {
            (service as any).sendDeleteRequest = async () => { throw new Error('delete failed'); };

            const error = await getRejection(service.deleteClientRegistration('token', 'request-id', 'client-1'));

            expect(error, 'delete failure must reject').to.be.instanceOf(Error);
        });

    });

    describe('createClientRegistration', () => {

        let createDefaultCalled: boolean;
        let backendCalled: boolean;
        let pluginsCalled: boolean;
        let deleteCalls: any[];
        let submitCalls: any[];
        let callSequence: string[];

        beforeEach(() => {
            createDefaultCalled = false;
            backendCalled = false;
            pluginsCalled = false;
            deleteCalls = [];
            submitCalls = [];
            callSequence = [];

            (service as any).createDefaultConfigurations = async () => {
                createDefaultCalled = true;
                return [{ id: 'config' }];
            };
            (service as any).getBackendDependencies = () => {
                backendCalled = true;
                return [];
            };
            (service as any).getPlugins = () => {
                pluginsCalled = true;
                return [];
            };
            service.deleteClientRegistration = async (token: string, clientRequestId: string, clientId: string) => {
                callSequence.push('delete');
                deleteCalls.push({ token, clientRequestId, clientId });
            };
            service.submitClientRegistration = async (token: string, clientRequestId: string, payload: CreateClientRegistration) => {
                callSequence.push('submit');
                submitCalls.push({ token, clientRequestId, payload });
                return { Version: 'sys' } as any;
            };
        });

        it('Should load PO definitions and create default configurations', async () => {
            poDefinitionsResult = ['po1'];

            await service.createClientRegistration();

            expect(createDefaultCalled, 'default configurations must be created').to.be.true;
            expect(submitCalls.length, 'registration must be submitted').to.equal(1);
        });

        it('Should submit a registration with the configured client id', async () => {
            envStrings.NOTIFICATION_CLIENT_ID = 'env-client';

            await service.createClientRegistration();

            expect(submitCalls[0].payload.ClientID, 'client id must come from environment configuration').to.equal('env-client');
        });

        it('Should create a CreateClientRegistration instance', async () => {
            await service.createClientRegistration();

            expect(submitCalls[0].payload, 'payload must be a CreateClientRegistration model').to.be.instanceOf(CreateClientRegistration);
        });

        it('Should delete an existing registration before submitting', async () => {
            await service.createClientRegistration();

            expect(callSequence, 'delete must be attempted before submit').to.deep.equal(['delete', 'submit']);
        });

        it('Should ignore delete failures', async () => {
            service.deleteClientRegistration = async () => {
                callSequence.push('delete');
                throw new Error('delete failed');
            };

            await service.createClientRegistration();

            expect(submitCalls.length, 'submit must still run when delete fails').to.equal(1);
        });

        it('Should log the PO definition count', async () => {
            poDefinitionsResult = ['po1', 'po2'];

            await service.createClientRegistration();

            expect(containsLog('info', '[Clientregistration run - 2 PO definitions'), 'PO count must be logged').to.be.true;
        });

        it('Should log the configuration count when configurations are undefined', async () => {
            // SUSPECTED BUG: createDefaultConfigurations can resolve undefined instead of an empty array.
            (service as any).createDefaultConfigurations = async () => undefined;

            await service.createClientRegistration();

            expect(containsLog('info', '[Clientregistration run - undefined configurations'), 'undefined configuration count must be logged as implemented').to.be.true;
        });

        it('Should call backend dependency and plugin helpers', async () => {
            await service.createClientRegistration();

            expect(backendCalled, 'backend dependencies must be collected').to.be.true;
            expect(pluginsCalled, 'plugins must be collected').to.be.true;
        });

        it('Should use the backend token and null client request id when submitting', async () => {
            await service.createClientRegistration();

            expect(submitCalls[0].token, 'backend token must be used').to.equal(backendToken);
            expect(submitCalls[0].clientRequestId, 'client request id must be null').to.be.null;
        });

        it('Should exit when submission fails', async () => {
            processExitShouldThrow = true;
            service.submitClientRegistration = async () => {
                callSequence.push('submit');
                throw new Error('submit failed');
            };

            const error = await getRejection(service.createClientRegistration());

            expect(processExitCalls, 'process exit must be requested with code 1').to.deep.equal([1]);
            expect(error, 'stubbed process exit must interrupt the flow').to.be.instanceOf(Error);
            expect(containsLog('error', 'submit failed'), 'submission error must be logged').to.be.true;
            expect(containsLog('error', 'Failed to register frontent server'), 'final registration failure must be logged').to.be.true;
        });

        it('Should propagate PO definition failures', async () => {
            poDefinitionsResult = new Error('po failed');

            const error = await getRejection(service.createClientRegistration());

            expect(error, 'PO definition failure must reject').to.be.instanceOf(Error);
            expect((error as Error).message, 'original PO error must propagate').to.equal('po failed');
        });

        it('Should propagate default configuration failures', async () => {
            (service as any).createDefaultConfigurations = async () => {
                throw new Error('default failed');
            };

            const error = await getRejection(service.createClientRegistration());

            expect(error, 'default configuration failure must reject').to.be.instanceOf(Error);
            expect((error as Error).message, 'original default configuration error must propagate').to.equal('default failed');
        });

        it('Should propagate backend dependency failures', async () => {
            (service as any).getBackendDependencies = () => {
                throw new Error('backend failed');
            };

            const error = await getRejection(service.createClientRegistration());

            expect(error, 'backend dependency failure must reject').to.be.instanceOf(Error);
            expect((error as Error).message, 'original backend error must propagate').to.equal('backend failed');
        });

        it('Should propagate plugin failures', async () => {
            (service as any).getPlugins = () => {
                throw new Error('plugin failed');
            };

            const error = await getRejection(service.createClientRegistration());

            expect(error, 'plugin failure must reject').to.be.instanceOf(Error);
            expect((error as Error).message, 'original plugin error must propagate').to.equal('plugin failed');
        });

    });

    describe('setSystemInfo', () => {

        let submitCalls: any[];
        let deleteCalls: any[];

        beforeEach(() => {
            submitCalls = [];
            deleteCalls = [];

            service.submitClientRegistration = async (token: string, clientRequestId: string, payload: CreateClientRegistration) => {
                submitCalls.push({ token, clientRequestId, payload });
                return { Version: 'sys' } as any;
            };
            service.deleteClientRegistration = async (token: string, clientRequestId: string, clientId: string) => {
                deleteCalls.push({ token, clientRequestId, clientId });
            };
        });

        it('Should log start and finish', async () => {
            await service.setSystemInfo();

            expect(containsLog('info', '[SERVER] start - get system info'), 'start log must be emitted').to.be.true;
            expect(containsLog('info', '[SERVER] start - get system info finished'), 'finish log must be emitted').to.be.true;
        });

        it('Should generate a date based client id', async () => {
            generatedId = 'date-based-id';

            await service.setSystemInfo();

            expect(submitCalls[0].payload.ClientID, 'generated id must be used for the temporary registration').to.equal('date-based-id');
        });

        it('Should create a CreateClientRegistration instance', async () => {
            await service.setSystemInfo();

            expect(submitCalls[0].payload, 'payload must be a CreateClientRegistration model').to.be.instanceOf(CreateClientRegistration);
        });

        it('Should use backend token and null client request id', async () => {
            await service.setSystemInfo();

            expect(submitCalls[0].token, 'backend token must be used').to.equal(backendToken);
            expect(submitCalls[0].clientRequestId, 'client request id must be null').to.be.null;
        });

        it('Should set system info from submission response', async () => {
            service.submitClientRegistration = async () => ({ Version: 'info' } as any);

            await service.setSystemInfo();

            expect(setSystemInfoCalls[0], 'system info must be stored from response').to.deep.equal({ Version: 'info' });
        });

        it('Should delete the temporary registration with the typo client request id', async () => {
            generatedId = 'temp-id';

            await service.setSystemInfo();

            expect(deleteCalls[0], 'delete must use the exact current arguments').to.deep.equal({
                token: backendToken,
                clientRequestId: 'ClientregsitrationService',
                clientId: 'temp-id'
            });
        });

        it('Should exit when submission fails', async () => {
            processExitShouldThrow = true;
            service.submitClientRegistration = async () => {
                throw new Error('submit failed');
            };

            const error = await getRejection(service.setSystemInfo());

            expect(processExitCalls, 'process exit must be requested with code 1').to.deep.equal([1]);
            expect(error, 'stubbed process exit must interrupt the flow').to.be.instanceOf(Error);
            expect(containsLog('error', 'submit failed'), 'submission error must be logged').to.be.true;
        });

        it('Should propagate delete failure', async () => {
            service.deleteClientRegistration = async () => {
                throw new Error('delete failed');
            };

            const error = await getRejection(service.setSystemInfo());

            expect(error, 'delete failure must reject').to.be.instanceOf(Error);
            expect((error as Error).message, 'original delete error must propagate').to.equal('delete failed');
        });

        it('Should set undefined system info when submission returns undefined', async () => {
            service.submitClientRegistration = async () => undefined as any;

            await service.setSystemInfo();

            expect(setSystemInfoCalls[0], 'undefined SystemInfo must be passed through as implemented').to.be.undefined;
        });

    });

    describe('createDefaultConfigurations', () => {

        it('Should log the creation start', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [];

            await (service as any).createDefaultConfigurations();

            expect(containsLog('info', 'Create Default Configurations'), 'creation start must be logged').to.be.true;
        });

        it('Should return undefined when extensions are undefined', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = undefined;

            const result = await (service as any).createDefaultConfigurations();

            // SUSPECTED BUG: falsy extensions resolve undefined instead of an empty array.
            expect(result, 'undefined extensions must resolve undefined as implemented').to.be.undefined;
        });

        it('Should return undefined when extensions are null', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = null;

            const result = await (service as any).createDefaultConfigurations();

            // SUSPECTED BUG: falsy extensions resolve undefined instead of an empty array.
            expect(result, 'null extensions must resolve undefined as implemented').to.be.undefined;
        });

        it('Should return undefined when extensions are false', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = false;

            const result = await (service as any).createDefaultConfigurations();

            // SUSPECTED BUG: falsy extensions resolve undefined instead of an empty array.
            expect(result, 'false extensions must resolve undefined as implemented').to.be.undefined;
        });

        it('Should not apply the form cache when extensions are falsy', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = undefined;

            await (service as any).createDefaultConfigurations();

            expect(applyFormCacheCalls, 'form cache must not be applied for falsy extensions').to.equal(0);
        });

        it('Should return the two built-in definitions for empty extensions', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [];

            const result = await (service as any).createDefaultConfigurations();

            expect(result.length, 'empty extensions must still produce built-in definitions').to.equal(2);
        });

        it('Should apply the form cache when extensions are truthy', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [];

            await (service as any).createDefaultConfigurations();

            expect(applyFormCacheCalls, 'form cache must be applied for truthy extensions').to.equal(1);
        });

        it('Should log the number of found extensions', async () => {
            const emptyExtension = {
                getFormConfigurations: async () => [],
                getDefaultConfiguration: async () => []
            };
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [emptyExtension, emptyExtension];

            await (service as any).createDefaultConfigurations();

            expect(containsLog('info', 'Found 2 configuration extensions'), 'extension count must be logged').to.be.true;
        });

        it('Should collect form and default configurations', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [{ id: 'form-config', application: 'agent-portal' }],
                getDefaultConfiguration: async () => [{ id: 'default-config', application: 'agent-portal' }]
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(result.length, 'form and default configurations must be mapped plus built-ins').to.equal(4);
            expect(result[0].Name, 'form configuration must come first').to.equal('form-config');
            expect(result[1].Name, 'default configuration must follow').to.equal('default-config');
        });

        it('Should treat null form configurations as empty', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => null,
                getDefaultConfiguration: async () => []
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(result.length, 'null form configurations must not add definitions').to.equal(2);
        });

        it('Should treat null default configurations as empty', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [],
                getDefaultConfiguration: async () => null
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(result.length, 'null default configurations must not add definitions').to.equal(2);
        });

        it('Should log form configuration errors', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => { throw { Message: 'form failure' }; },
                getDefaultConfiguration: async () => []
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(containsLog('error', 'form failure'), 'form extension error Message must be logged').to.be.true;
            expect(result.length, 'failed form configurations must fall back to empty').to.equal(2);
        });

        it('Should log default configuration errors', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [],
                getDefaultConfiguration: async () => { throw { Message: 'default failure' }; }
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(containsLog('error', 'default failure'), 'default extension error Message must be logged').to.be.true;
            expect(result.length, 'failed default configurations must fall back to empty').to.equal(2);
        });

        it('Should map agent-portal configurations to internal access', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [{ id: 'c1', application: 'agent-portal' }],
                getDefaultConfiguration: async () => []
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0].AccessLevel, 'agent-portal configurations must be internal').to.equal(SysConfigAccessLevel.INTERNAL);
        });

        it('Should map other applications to external access', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [{ id: 'c1', application: 'customer-portal' }],
                getDefaultConfiguration: async () => []
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0].AccessLevel, 'non agent-portal configurations must be external').to.equal(SysConfigAccessLevel.EXTERNAL);
        });

        it('Should use the configuration name as description when present', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [{ id: 'c1', name: 'Config Name', application: 'agent-portal' }],
                getDefaultConfiguration: async () => []
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0].Description, 'name must be used as description').to.equal('Config Name');
        });

        it('Should use the configuration id as description when name is missing', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [{ id: 'c1', application: 'agent-portal' }],
                getDefaultConfiguration: async () => []
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0].Description, 'id must be used when name is missing').to.equal('c1');
        });

        it('Should fall back to kix-frontend-unknown when application is missing', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [{ id: 'c1' }],
                getDefaultConfiguration: async () => []
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0].Context, 'missing application must fall back to unknown frontend context').to.equal('kix-frontend-unknown');
        });

        it('Should serialize the configuration as the default value', async () => {
            const config = { id: 'c1', application: 'agent-portal', type: 'form' };
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [config],
                getDefaultConfiguration: async () => []
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0].Default, 'configuration must be serialized into Default').to.equal(JSON.stringify(config));
        });

        it('Should include the configuration type as context metadata', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [{ id: 'c1', application: 'agent-portal', type: 'special-type' }],
                getDefaultConfiguration: async () => []
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0].ContextMetadata, 'configuration type must be used as context metadata').to.equal('special-type');
        });

        it('Should append the browser socket timeout definition', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [];

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0], 'browser timeout definition must be appended first').to.deep.equal(browserDefinition());
        });

        it('Should append the setup assistant definition', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [];

            const result = await (service as any).createDefaultConfigurations();

            expect(result[1], 'setup assistant definition must be appended second').to.deep.equal(setupDefinition());
        });

        it('Should not include ValidID on built-in definitions', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [];

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0], 'browser timeout definition must not contain ValidID').to.not.have.property('ValidID');
            expect(result[1], 'setup assistant definition must not contain ValidID').to.not.have.property('ValidID');
        });

        it('Should reject when applyFormConfigurationsToCache rejects', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [];
            applyFormCacheShouldReject = true;

            const error = await getRejection((service as any).createDefaultConfigurations());

            expect(error, 'form cache failure must reject').to.be.instanceOf(Error);
            expect((error as Error).message, 'original cache error must propagate').to.equal('apply cache rejected');
        });

        it('Should use modified configurations from modify extensions', async () => {
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [{ id: 'original', application: 'agent-portal' }],
                getDefaultConfiguration: async () => []
            }];
            pluginExtensionsMap[AgentPortalExtensions.MODIFY_CONFIGURATION] = [{
                modifyConfigurations: async () => [{ id: 'modified', application: 'agent-portal', type: 'modified' }]
            }];

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0].Name, 'modified configurations must replace original configurations').to.equal('modified');
            expect(result.length, 'modified configurations plus built-ins must be returned').to.equal(3);
        });

        it('Should include extended form field configurations', async () => {
            const group = {
                id: 'group1',
                application: 'agent-portal',
                type: 'group',
                fieldConfigurationIds: ['field1']
            };
            pluginExtensionsMap[AgentPortalExtensions.CONFIGURATION] = [{
                getFormConfigurations: async () => [group],
                getDefaultConfiguration: async () => []
            }];
            pluginExtensionsMap[AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION] = [{
                getFormFieldExtensions: async () => [{
                    groupId: 'group1',
                    afterFieldId: 'field1',
                    configuration: { id: 'field2', application: 'agent-portal', type: 'field' }
                }]
            }];

            const result = await (service as any).createDefaultConfigurations();
            const groupDefinition = JSON.parse(result[0].Default);

            expect(result.length, 'group and inserted field plus built-ins must be returned').to.equal(4);
            expect(groupDefinition.fieldConfigurationIds, 'field extension must be inserted into group').to.deep.equal(['field1', 'field2']);
            expect(result[1].Name, 'inserted field configuration must be mapped').to.equal('field2');
        });

    });

    describe('getBackendDependencies', () => {

        it('Should return empty array without plugins', () => {
            availablePlugins = [];

            const result = (service as any).getBackendDependencies();

            expect(result, 'no plugins must produce no dependencies').to.deep.equal([]);
        });

        it('Should map backend dependencies', () => {
            availablePlugins = [['p1', {
                dependencies: [['backend::KIX', 'ge', '123']]
            }]];

            const result = (service as any).getBackendDependencies();

            expect(result, 'backend dependencies must be mapped').to.deep.equal([{
                Product: 'KIX',
                Operator: 'ge',
                BuildNumber: 123
            }]);
        });

        it('Should filter non backend dependencies', () => {
            availablePlugins = [['p1', {
                dependencies: [['frontend::UI', 'ge', '1'], ['backend::KIX', 'ge', '2']]
            }]];

            const result = (service as any).getBackendDependencies();

            expect(result.length, 'only backend dependencies must be included').to.equal(1);
            expect(result[0].Product, 'backend product must be extracted').to.equal('KIX');
        });

        it('Should convert build number to number', () => {
            availablePlugins = [['p1', {
                dependencies: [['backend::KIX', 'ge', '1.5']]
            }]];

            const result = (service as any).getBackendDependencies();

            expect(result[0].BuildNumber, 'build number must be numeric').to.equal(1.5);
        });

        it('Should concatenate dependencies from multiple plugins', () => {
            availablePlugins = [
                ['p1', { dependencies: [['backend::A', 'ge', '1']] }],
                ['p2', { dependencies: [['backend::B', 'ge', '2']] }]
            ];

            const result = (service as any).getBackendDependencies();

            expect(result.length, 'dependencies from all plugins must be concatenated').to.equal(2);
            expect(result.map((d: any) => d.Product), 'products must preserve plugin order').to.deep.equal(['A', 'B']);
        });

        it('Should return empty array when plugin has no matching dependencies', () => {
            availablePlugins = [['p1', {
                dependencies: [['frontend::UI', 'ge', '1']]
            }]];

            const result = (service as any).getBackendDependencies();

            expect(result, 'non matching dependencies must produce empty array').to.deep.equal([]);
        });

        it('Should support Map plugin collections', () => {
            availablePlugins = new Map([
                ['p1', { dependencies: [['backend::KIX', 'ge', '3']] }]
            ]) as any;

            const result = (service as any).getBackendDependencies();

            expect(result.length, 'Map entries must be iterated').to.equal(1);
            expect(result[0].BuildNumber, 'Map dependency values must be mapped').to.equal(3);
        });

        it('Should preserve operator and product values', () => {
            availablePlugins = [['p1', {
                dependencies: [['backend::Product', 'lt', '4']]
            }]];

            const result = (service as any).getBackendDependencies();

            expect(result[0].Operator, 'operator must be preserved').to.equal('lt');
            expect(result[0].Product, 'product must be preserved after prefix removal').to.equal('Product');
        });

        it('Should remove only first backend:: prefix', () => {
            availablePlugins = [['p1', {
                dependencies: [['backend::backend::Product', 'ge', '2']]
            }]];

            const result = (service as any).getBackendDependencies();

            expect(result[0].Product, 'only the first prefix must be removed by replace').to.equal('backend::Product');
        });

    });

    describe('getPlugins', () => {

        it('Should return empty array without plugins', () => {
            availablePlugins = [];

            const result = (service as any).getPlugins();

            expect(result, 'no plugins must produce empty array').to.deep.equal([]);
        });

        it('Should map plugin metadata', () => {
            availablePlugins = [['p1', {
                product: 'Product',
                requires: ['dep'],
                buildNumber: 1,
                patchNumber: 2,
                version: '1.0',
                buildDate: '2024-01-01'
            }]];

            const result = (service as any).getPlugins();

            expect(result[0], 'plugin metadata must be mapped exactly').to.deep.equal({
                Product: 'Product',
                Requires: ['dep'],
                Description: 'Product',
                BuildNumber: 1,
                PatchNumber: 2,
                Version: '1.0',
                ExtendedData: { BuildDate: '2024-01-01' }
            });
        });

        it('Should use product as description', () => {
            availablePlugins = [['p1', {
                product: 'Product',
                requires: [],
                buildNumber: 0,
                patchNumber: 0,
                version: '0',
                buildDate: ''
            }]];

            const result = (service as any).getPlugins();

            expect(result[0].Description, 'description must duplicate product').to.equal('Product');
        });

        it('Should include build date in extended data', () => {
            availablePlugins = [['p1', {
                product: 'Product',
                requires: [],
                buildNumber: 0,
                patchNumber: 0,
                version: '0',
                buildDate: 'date-value'
            }]];

            const result = (service as any).getPlugins();

            expect(result[0].ExtendedData.BuildDate, 'build date must be nested in ExtendedData').to.equal('date-value');
        });

        it('Should map multiple plugins', () => {
            availablePlugins = [
                ['p1', { product: 'A', requires: [], buildNumber: 1, patchNumber: 1, version: '1', buildDate: 'd1' }],
                ['p2', { product: 'B', requires: [], buildNumber: 2, patchNumber: 2, version: '2', buildDate: 'd2' }]
            ];

            const result = (service as any).getPlugins();

            expect(result.length, 'all plugins must be mapped').to.equal(2);
            expect(result.map((p: any) => p.Product), 'plugin order must be preserved').to.deep.equal(['A', 'B']);
        });

        it('Should preserve numeric build and patch values', () => {
            availablePlugins = [['p1', {
                product: 'Product',
                requires: [],
                buildNumber: 123,
                patchNumber: 4,
                version: '1',
                buildDate: 'd'
            }]];

            const result = (service as any).getPlugins();

            expect(result[0].BuildNumber, 'build number must remain numeric').to.equal(123);
            expect(result[0].PatchNumber, 'patch number must remain numeric').to.equal(4);
        });

        it('Should include requires value', () => {
            availablePlugins = [['p1', {
                product: 'Product',
                requires: ['r1', 'r2'],
                buildNumber: 0,
                patchNumber: 0,
                version: '0',
                buildDate: 'd'
            }]];

            const result = (service as any).getPlugins();

            expect(result[0].Requires, 'requires must be copied from plugin descriptor').to.deep.equal(['r1', 'r2']);
        });

    });

    describe('extendFormConfigurations', () => {

        it('Should not load extensions for empty form configurations', async () => {
            await (service as any).extendFormConfigurations([]);

            expect(getExtensionsCalls.length, 'no extensions must be loaded for empty configurations').to.equal(0);
        });

        it('Should load extensions when form configurations exist', async () => {
            await (service as any).extendFormConfigurations([{ id: 'g1' }]);

            expect(getExtensionsCalls, 'extended form configuration extensions must be loaded').to.include(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION);
        });

        it('Should leave configurations unchanged without extensions', async () => {
            const formConfigurations: any[] = [{ id: 'g1' }];

            await (service as any).extendFormConfigurations(formConfigurations);

            expect(formConfigurations.length, 'no extensions must not add configurations').to.equal(1);
            expect(formConfigurations[0], 'existing configuration must remain unchanged').to.deep.equal({ id: 'g1' });
        });

        it('Should initialize missing field configuration ids', async () => {
            const group: any = { id: 'g1' };
            pluginExtensionsMap[AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION] = [{
                getFormFieldExtensions: async () => [{
                    groupId: 'g1',
                    afterFieldId: 'missing',
                    configuration: { id: 'f1' }
                }]
            }];

            await (service as any).extendFormConfigurations([group]);

            expect(group.fieldConfigurationIds, 'missing fieldConfigurationIds must be initialized and appended').to.deep.equal(['f1']);
        });

        it('Should append field id when after field is missing', async () => {
            const group: any = { id: 'g1', fieldConfigurationIds: ['existing'] };
            pluginExtensionsMap[AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION] = [{
                getFormFieldExtensions: async () => [{
                    groupId: 'g1',
                    afterFieldId: 'missing',
                    configuration: { id: 'f1' }
                }]
            }];

            await (service as any).extendFormConfigurations([group]);

            expect(group.fieldConfigurationIds, 'missing anchor must append the field id').to.deep.equal(['existing', 'f1']);
        });

        it('Should insert field id after matching field', async () => {
            const group: any = { id: 'g1', fieldConfigurationIds: ['a', 'b'] };
            pluginExtensionsMap[AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION] = [{
                getFormFieldExtensions: async () => [{
                    groupId: 'g1',
                    afterFieldId: 'a',
                    configuration: { id: 'f1' }
                }]
            }];

            await (service as any).extendFormConfigurations([group]);

            expect(group.fieldConfigurationIds, 'field id must be inserted after anchor').to.deep.equal(['a', 'f1', 'b']);
        });

        it('Should push field configuration to form configurations', async () => {
            const group: any = { id: 'g1', fieldConfigurationIds: [] };
            const fieldConfiguration = { id: 'f1' };
            pluginExtensionsMap[AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION] = [{
                getFormFieldExtensions: async () => [{
                    groupId: 'g1',
                    afterFieldId: 'missing',
                    configuration: fieldConfiguration
                }]
            }];

            const formConfigurations: any[] = [group];
            await (service as any).extendFormConfigurations(formConfigurations);

            expect(formConfigurations.length, 'field configuration must be added to configurations').to.equal(2);
            expect(formConfigurations[1], 'added configuration must be the extension configuration').to.equal(fieldConfiguration);
        });

        it('Should ignore field extensions for unknown groups', async () => {
            const formConfigurations: any[] = [{ id: 'other' }];
            pluginExtensionsMap[AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION] = [{
                getFormFieldExtensions: async () => [{
                    groupId: 'unknown',
                    afterFieldId: 'x',
                    configuration: { id: 'f1' }
                }]
            }];

            await (service as any).extendFormConfigurations(formConfigurations);

            expect(formConfigurations.length, 'unknown group must not add configurations').to.equal(1);
            expect(formConfigurations[0], 'unknown group configuration must remain unchanged').to.deep.equal({ id: 'other' });
        });

        it('Should process multiple field extensions in order', async () => {
            const group: any = { id: 'g1', fieldConfigurationIds: [] };
            pluginExtensionsMap[AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION] = [{
                getFormFieldExtensions: async () => [
                    { groupId: 'g1', afterFieldId: 'missing', configuration: { id: 'f1' } },
                    { groupId: 'g1', afterFieldId: 'missing', configuration: { id: 'f2' } }
                ]
            }];

            const formConfigurations: any[] = [group];
            await (service as any).extendFormConfigurations(formConfigurations);

            expect(group.fieldConfigurationIds, 'field ids must be appended in extension order').to.deep.equal(['f1', 'f2']);
            expect(formConfigurations.length, 'both field configurations must be pushed').to.equal(3);
        });

        it('Should insert after first duplicate match', async () => {
            const group: any = { id: 'g1', fieldConfigurationIds: ['a', 'a'] };
            pluginExtensionsMap[AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION] = [{
                getFormFieldExtensions: async () => [{
                    groupId: 'g1',
                    afterFieldId: 'a',
                    configuration: { id: 'f1' }
                }]
            }];

            await (service as any).extendFormConfigurations([group]);

            expect(group.fieldConfigurationIds, 'first matching anchor must be used').to.deep.equal(['a', 'f1', 'a']);
        });

        it('Should propagate getFormFieldExtensions failures', async () => {
            pluginExtensionsMap[AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION] = [{
                getFormFieldExtensions: async () => { throw new Error('field extension failed'); }
            }];

            const error = await getRejection((service as any).extendFormConfigurations([{ id: 'g1' }]));

            expect(error, 'field extension failure must reject').to.be.instanceOf(Error);
            expect((error as Error).message, 'original field extension error must propagate').to.equal('field extension failed');
        });

        it('Should propagate extension loading failures', async () => {
            pluginExtensionsMap[AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION] = new Error('extension load failed');

            const error = await getRejection((service as any).extendFormConfigurations([{ id: 'g1' }]));

            expect(error, 'extension loading failure must reject').to.be.instanceOf(Error);
            expect((error as Error).message, 'original extension loading error must propagate').to.equal('extension load failed');
        });

    });

    describe('handleConfigurationExtensions', () => {

        it('Should return empty configurations without loading extensions', async () => {
            const result = await (service as any).handleConfigurationExtensions([]);

            expect(result, 'empty input must be returned unchanged').to.deep.equal([]);
            expect(getExtensionsCalls.length, 'no extensions must be loaded for empty input').to.equal(0);
        });

        it('Should return same configurations when no extensions exist', async () => {
            const configurations: any[] = [{ id: 'c1' }];

            const result = await (service as any).handleConfigurationExtensions(configurations);

            expect(result, 'configurations must be returned unchanged without extensions').to.equal(configurations);
        });

        it('Should return modified configurations', async () => {
            pluginExtensionsMap[AgentPortalExtensions.MODIFY_CONFIGURATION] = [{
                modifyConfigurations: async () => [{ id: 'modified' }]
            }];

            const result = await (service as any).handleConfigurationExtensions([{ id: 'original' }]);

            expect(result, 'modified configurations must replace input').to.deep.equal([{ id: 'modified' }]);
        });

        it('Should chain multiple extensions', async () => {
            pluginExtensionsMap[AgentPortalExtensions.MODIFY_CONFIGURATION] = [
                {
                    modifyConfigurations: async (configs: any[]) => [...configs, { id: 'first' }]
                },
                {
                    modifyConfigurations: async (configs: any[]) => [...configs, { id: 'second' }]
                }
            ];

            const result = await (service as any).handleConfigurationExtensions([{ id: 'base' }]);

            expect(result.map((c: any) => c.id), 'extensions must be applied sequentially').to.deep.equal(['base', 'first', 'second']);
        });

        it('Should propagate modifyConfigurations failures', async () => {
            pluginExtensionsMap[AgentPortalExtensions.MODIFY_CONFIGURATION] = [{
                modifyConfigurations: async () => { throw new Error('modify failed'); }
            }];

            const error = await getRejection((service as any).handleConfigurationExtensions([{ id: 'c1' }]));

            expect(error, 'modify failure must reject').to.be.instanceOf(Error);
            expect((error as Error).message, 'original modify error must propagate').to.equal('modify failed');
        });

        it('Should propagate extension loading failures', async () => {
            pluginExtensionsMap[AgentPortalExtensions.MODIFY_CONFIGURATION] = new Error('extension load failed');

            const error = await getRejection((service as any).handleConfigurationExtensions([{ id: 'c1' }]));

            expect(error, 'extension loading failure must reject').to.be.instanceOf(Error);
            expect((error as Error).message, 'original extension loading error must propagate').to.equal('extension load failed');
        });

        it('Should allow an extension to return undefined', async () => {
            pluginExtensionsMap[AgentPortalExtensions.MODIFY_CONFIGURATION] = [{
                modifyConfigurations: async () => undefined
            }];

            const result = await (service as any).handleConfigurationExtensions([{ id: 'c1' }]);

            expect(result, 'undefined extension result must be returned as implemented').to.be.undefined;
        });

        it('Should pass current configurations to each extension', async () => {
            let received: any = null;
            pluginExtensionsMap[AgentPortalExtensions.MODIFY_CONFIGURATION] = [{
                modifyConfigurations: async (configs: any[]) => {
                    received = configs;
                    return configs;
                }
            }];
            const configurations: any[] = [{ id: 'c1' }];

            await (service as any).handleConfigurationExtensions(configurations);

            expect(received, 'current configurations must be passed to the extension').to.equal(configurations);
        });

    });

});
