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
import { ConfigurationService } from '../../../../../server/services/ConfigurationService';
import { PluginService } from '../../../../../server/services/PluginService';
import { ReleaseInfoUtil } from '../../../../../server/ReleaseInfoUtil';
import { TranslationAPIService } from '../../../../../frontend-applications/agent-portal/modules/translation/server/TranslationService';
import { AgentPortalExtensions } from '../../../../../frontend-applications/agent-portal/server/extensions/AgentPortalExtensions';
import { ModuleConfigurationService } from '../../../../../frontend-applications/agent-portal/server/services/configuration/ModuleConfigurationService';
import { IdService } from '../../../../../frontend-applications/agent-portal/model/IdService';
import { SysConfigAccessLevel } from '../../../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigAccessLevel';
import { SysConfigKey } from '../../../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigKey';
import { CreateClientRegistration } from '../../../../../frontend-applications/agent-portal/server/model/CreateClientRegistration';
import { CreateClientRegistrationRequest } from '../../../../../frontend-applications/agent-portal/server/model/CreateClientRegistrationRequest';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Server / Services / ClientRegistrationService', () => {

    let service: ClientRegistrationService;
    let restoreFns: Array<() => void> = [];

    let loggingCalls: { debug: any[][]; info: any[][]; error: any[][] };
    let exitCodes: Array<number | undefined>;
    let extensionResults: Map<any, any>;
    let extensionCalls: any[];
    let availablePlugins: any[];
    let moduleConfigCalls: number;
    let poDefinitionsResult: any;
    let getPODefinitionsCalls: number;
    let systemInfoSet: any[];
    let generatedIdCalls: number;
    let configEnvCalls: string[];
    let backendTokenCalls: number;

    let getObjectsCalls: any[][];
    let getObjectsResult: any;
    let buildUriCalls: any[][];
    let buildUriResult: string;
    let sendDeleteCalls: any[][];
    let sendDeleteResult: any;
    let sendDeleteError: any;
    let sendCreateCalls: any[][];
    let sendCreateResult: any;
    let sendCreateError: any;

    function replace(target: any, property: string, value: any): void {
        const hadOwn = Object.prototype.hasOwnProperty.call(target, property);
        const descriptor = Object.getOwnPropertyDescriptor(target, property);
        const original = target[property];

        try {
            target[property] = value;
        } catch (e) {
            Object.defineProperty(target, property, {
                value,
                writable: true,
                configurable: true,
                enumerable: descriptor ? descriptor.enumerable : true
            });
        }

        restoreFns.push(() => {
            if (descriptor) {
                Object.defineProperty(target, property, descriptor);
            } else if (hadOwn) {
                target[property] = original;
            } else {
                delete target[property];
            }
        });
    }

    async function expectRejected(promise: Promise<any>, message: string): Promise<any> {
        let caught: any;
        try {
            await promise;
        } catch (e) {
            caught = e;
        }
        expect(caught, message).to.not.be.undefined;
        return caught;
    }

    function expectThrows(fn: () => any, message: string): any {
        let caught: any;
        try {
            fn();
        } catch (e) {
            caught = e;
        }
        expect(caught, message).to.not.be.undefined;
        return caught;
    }

    function configExtension(form: any, defaults: any): any {
        return {
            getFormConfigurations: async () => {
                if (form && form.__reject) {
                    throw form.__reject;
                }
                return form;
            },
            getDefaultConfiguration: async () => {
                if (defaults && defaults.__reject) {
                    throw defaults.__reject;
                }
                return defaults;
            }
        };
    }

    function stubCreationInternals(options?: { configs?: any[]; deps?: any[]; plugins?: any[] }): any {
        const calls = { createDefault: 0, backend: 0, plugins: 0 };

        replace(service, 'createDefaultConfigurations', async () => {
            calls.createDefault++;
            return options && options.configs !== undefined ? options.configs : [];
        });
        replace(service, 'getBackendDependencies', () => {
            calls.backend++;
            return options && options.deps !== undefined ? options.deps : [];
        });
        replace(service, 'getPlugins', () => {
            calls.plugins++;
            return options && options.plugins !== undefined ? options.plugins : [];
        });

        return calls;
    }

    function stubRegistrationCalls(options?: { deleteError?: any; submitError?: any; submitResult?: any }): any {
        const deleteCalls: any[][] = [];
        const submitCalls: any[][] = [];
        const order: string[] = [];

        replace(service, 'deleteClientRegistration', async (...args: any[]) => {
            deleteCalls.push(args);
            order.push('delete');
            if (options && options.deleteError) {
                throw options.deleteError;
            }
        });

        replace(service, 'submitClientRegistration', async (...args: any[]) => {
            submitCalls.push(args);
            order.push('submit');
            if (options && options.submitError) {
                throw options.submitError;
            }
            return options && options.submitResult !== undefined
                ? options.submitResult
                : { Version: 'stub-system-info' };
        });

        return { deleteCalls, submitCalls, order };
    }

    beforeEach(() => {
        restoreFns = [];

        loggingCalls = { debug: [], info: [], error: [] };
        exitCodes = [];
        extensionResults = new Map<any, any>();
        extensionCalls = [];
        availablePlugins = [];
        moduleConfigCalls = 0;
        poDefinitionsResult = [{ name: 'po' }];
        getPODefinitionsCalls = 0;
        systemInfoSet = [];
        generatedIdCalls = 0;
        configEnvCalls = [];
        backendTokenCalls = 0;

        getObjectsCalls = [];
        getObjectsResult = { responseData: { ClientRegistration: [{ ID: 1 }] } };
        buildUriCalls = [];
        buildUriResult = 'built-uri';
        sendDeleteCalls = [];
        sendDeleteResult = undefined;
        sendDeleteError = null;
        sendCreateCalls = [];
        sendCreateResult = { SystemInfo: { Version: '1' } };
        sendCreateError = null;

        replace(ConfigurationService, 'getEnvString', (key: string) => {
            configEnvCalls.push(key);
            return 'notification-client';
        });
        replace(ConfigurationService, 'getBackendAPIToken', () => {
            backendTokenCalls++;
            return 'backend-token';
        });
        replace(process, 'exit', ((code?: number) => {
            exitCodes.push(code);
        }) as any);

        const loggingMock = {
            debug: (...args: any[]) => loggingCalls.debug.push(args),
            info: (...args: any[]) => loggingCalls.info.push(args),
            error: (...args: any[]) => loggingCalls.error.push(args)
        };
        replace(LoggingService, 'getInstance', () => loggingMock);

        const pluginMock = {
            availablePlugins,
            getExtensions: async (extension: any) => {
                extensionCalls.push(extension);
                if (!extensionResults.has(extension)) {
                    return [];
                }
                const value = extensionResults.get(extension);
                if (value && value.__reject) {
                    throw value.__reject;
                }
                if (typeof value === 'function') {
                    return value();
                }
                return value;
            }
        };
        replace(PluginService, 'getInstance', () => pluginMock);

        const moduleConfigMock = {
            applyFormConfigurationsToCache: async () => {
                moduleConfigCalls++;
            }
        };
        replace(ModuleConfigurationService, 'getInstance', () => moduleConfigMock);

        const translationMock = {
            getPODefinitions: async () => {
                getPODefinitionsCalls++;
                return poDefinitionsResult;
            }
        };
        replace(TranslationAPIService, 'getInstance', () => translationMock);

        const releaseMock = {
            setSysteminfo: (info: any) => {
                systemInfoSet.push(info);
            }
        };
        replace(ReleaseInfoUtil, 'getInstance', () => releaseMock);

        replace(IdService, 'generateDateBasedId', () => {
            generatedIdCalls++;
            return 'generated-id';
        });

        service = ClientRegistrationService.getInstance();

        replace(service, 'getObjects', async (...args: any[]) => {
            getObjectsCalls.push(args);
            return getObjectsResult;
        });
        replace(service, 'buildUri', (...args: any[]) => {
            buildUriCalls.push(args);
            return buildUriResult;
        });
        replace(service, 'sendDeleteRequest', async (...args: any[]) => {
            sendDeleteCalls.push(args);
            if (sendDeleteError) {
                throw sendDeleteError;
            }
            return sendDeleteResult;
        });
        replace(service, 'sendCreateRequest', async (...args: any[]) => {
            sendCreateCalls.push(args);
            if (sendCreateError) {
                throw sendCreateError;
            }
            return sendCreateResult;
        });
    });

    afterEach(() => {
        while (restoreFns.length) {
            restoreFns.pop()();
        }
    });

    describe('getInstance', () => {

        it('Should return an instance of ClientRegistrationService', () => {
            expect(service, 'the singleton must be constructible').to.be.instanceOf(ClientRegistrationService);
        });

        it('Should return the same instance on repeated calls', () => {
            const second = ClientRegistrationService.getInstance();
            expect(second, 'singleton must always return the same object').to.equal(service);
        });

        it('Should expose the clientregistrations resource uri', () => {
            expect((service as any).RESOURCE_URI, 'resource uri is fixed by source').to.equal('clientregistrations');
        });

        it('Should expose the client registration object type', () => {
            expect(service.objectType, 'object type is fixed by source').to.equal(KIXObjectType.CLIENT_REGISTRATION);
        });

    });

    describe('isServiceFor', () => {

        it('Should return true for CLIENT_REGISTRATION', () => {
            const result = service.isServiceFor(KIXObjectType.CLIENT_REGISTRATION);
            expect(result, 'service is responsible for client registrations').to.be.true;
        });

        it('Should return false for another object type', () => {
            const result = service.isServiceFor('SomeOtherType');
            expect(result, 'other types must not match').to.be.false;
        });

        it('Should return false for undefined', () => {
            const result = service.isServiceFor(undefined as any);
            expect(result, 'undefined must not match').to.be.false;
        });

        it('Should return false for empty string', () => {
            const result = service.isServiceFor('');
            expect(result, 'empty string must not match').to.be.false;
        });

    });

    describe('getClientRegistrations', () => {

        it('Should call getObjects with all parameters', async () => {
            const order = { Direction: 'ASC' } as any;
            const query = { q: 1 } as any;

            await service.getClientRegistrations('token', 10, order, 'changed', query);

            expect(
                getObjectsCalls[0],
                'all parameters must be forwarded to KIXObjectAPIService.getObjects'
            ).to.deep.equal(['token', 10, order, 'changed', query]);
        });

        it('Should return ClientRegistration array from response', async () => {
            const result = await service.getClientRegistrations('token');

            expect(
                result,
                'response data must be unwrapped from ClientRegistrationsResponse'
            ).to.deep.equal([{ ID: 1 }]);
        });

        it('Should return undefined when http response is null', async () => {
            getObjectsResult = null;

            const result = await service.getClientRegistrations('token');

            expect(result, 'optional chaining must return undefined for null response').to.be.undefined;
        });

        it('Should return undefined when responseData is missing', async () => {
            getObjectsResult = {};

            const result = await service.getClientRegistrations('token');

            expect(result, 'optional chaining must return undefined for missing responseData').to.be.undefined;
        });

        it('Should return undefined when ClientRegistration is missing', async () => {
            getObjectsResult = { responseData: {} };

            const result = await service.getClientRegistrations('token');

            expect(result, 'optional chaining must return undefined for missing ClientRegistration').to.be.undefined;
        });

        it('Should propagate getObjects rejection', async () => {
            replace(service, 'getObjects', async () => {
                throw new Error('get-objects-fail');
            });

            const caught = await expectRejected(
                service.getClientRegistrations('token'),
                'getObjects errors must not be swallowed'
            );

            expect(caught.message, 'the original error must be propagated').to.equal('get-objects-fail');
        });

    });

    describe('submitClientRegistration', () => {

        function createRegistration(): CreateClientRegistration {
            return new CreateClientRegistration('client', [], [], [], [], { SystemInfo: 1 } as any);
        }

        it('Should build the uri for the client id', async () => {
            await service.submitClientRegistration('token', 'req', createRegistration());

            expect(
                buildUriCalls[0],
                'uri must be built from resource uri and ClientID'
            ).to.deep.equal(['clientregistrations', 'client']);
        });

        it('Should delete an existing registration before creating', async () => {
            await service.submitClientRegistration('token', 'req', createRegistration());

            expect(sendDeleteCalls, 'delete must be attempted before create').to.have.length(1);
            expect(
                sendDeleteCalls[0],
                'delete must use the built uri and request metadata'
            ).to.deep.equal(['token', 'req', ['built-uri'], null]);
            expect(sendCreateCalls, 'create must be called after delete').to.have.length(1);
        });

        it('Should log debug and continue when delete fails', async () => {
            sendDeleteError = new Error('delete-fail');

            await service.submitClientRegistration('token', 'req', createRegistration());

            expect(
                loggingCalls.debug[0][0],
                'delete failures are logged as debug only'
            ).to.equal('Could not delete client registration: client');
            expect(sendCreateCalls, 'create must still be attempted after delete failure').to.have.length(1);
        });

        it('Should send a create request with a CreateClientRegistrationRequest', async () => {
            const registration = createRegistration();

            await service.submitClientRegistration('token', 'req', registration);

            expect(sendCreateCalls[0][0], 'token must be forwarded').to.equal('token');
            expect(sendCreateCalls[0][1], 'client request id must be forwarded').to.equal('req');
            expect(sendCreateCalls[0][2], 'resource uri must be used').to.equal('clientregistrations');
            expect(sendCreateCalls[0][3], 'request body must be wrapped in CreateClientRegistrationRequest')
                .to.be.instanceOf(CreateClientRegistrationRequest);
            expect(sendCreateCalls[0][4], 'query must be null').to.be.null;
        });

        it('Should return SystemInfo from create response', async () => {
            sendCreateResult = { SystemInfo: { Version: 'sys' } };

            const result = await service.submitClientRegistration('token', 'req', createRegistration());

            expect(result, 'SystemInfo must be returned from create response').to.deep.equal({ Version: 'sys' });
        });

        it('Should return undefined when response has no SystemInfo', async () => {
            sendCreateResult = {};

            const result = await service.submitClientRegistration('token', 'req', createRegistration());

            expect(result, 'missing SystemInfo must result in undefined').to.be.undefined;
        });

        it('Should reject when create request rejects', async () => {
            sendCreateError = new Error('create-fail');

            const caught = await expectRejected(
                service.submitClientRegistration('token', 'req', createRegistration()),
                'create errors must be propagated'
            );

            expect(caught.message, 'the original create error must be propagated').to.equal('create-fail');
        });

        it('Should reject when create response is null', async () => {
            sendCreateResult = null;

            const caught = await expectRejected(
                service.submitClientRegistration('token', 'req', createRegistration()),
                'accessing SystemInfo on null must throw'
            );

            expect(caught, 'null response causes a TypeError').to.be.instanceOf(TypeError);
        });

    });

    describe('deleteClientRegistration', () => {

        it('Should build the uri for the client id', async () => {
            await service.deleteClientRegistration('token', 'req', 'client');

            expect(
                buildUriCalls[0],
                'uri must be built from resource uri and client id'
            ).to.deep.equal(['clientregistrations', 'client']);
        });

        it('Should send a delete request with the built uri', async () => {
            await service.deleteClientRegistration('token', 'req', 'client');

            expect(
                sendDeleteCalls[0],
                'delete request must contain built uri and null query'
            ).to.deep.equal(['token', 'req', ['built-uri'], null]);
        });

        it('Should propagate delete request rejection', async () => {
            sendDeleteError = new Error('delete-fail');

            const caught = await expectRejected(
                service.deleteClientRegistration('token', 'req', 'client'),
                'delete errors must be propagated'
            );

            expect(caught.message, 'the original delete error must be propagated').to.equal('delete-fail');
        });

    });

    describe('createClientRegistration', () => {

        it('Should load PO definitions from translation service', async () => {
            stubCreationInternals();
            stubRegistrationCalls();

            await service.createClientRegistration();

            expect(getPODefinitionsCalls, 'PO definitions must be loaded once').to.equal(1);
        });

        it('Should log PO definition count', async () => {
            poDefinitionsResult = [1, 2, 3];
            stubCreationInternals();
            stubRegistrationCalls();

            await service.createClientRegistration();

            const messages = loggingCalls.info.map((args: any[]) => args[0]);
            expect(
                messages,
                'PO definition count must be logged'
            ).to.include('[Clientregistration run - 3 PO definitions');
        });

        it('Should create default configurations', async () => {
            const calls = stubCreationInternals();
            stubRegistrationCalls();

            await service.createClientRegistration();

            expect(calls.createDefault, 'default configurations must be created once').to.equal(1);
        });

        it('Should log configuration count', async () => {
            stubCreationInternals({ configs: [{ id: 'c1' }, { id: 'c2' }] });
            stubRegistrationCalls();

            await service.createClientRegistration();

            const messages = loggingCalls.info.map((args: any[]) => args[0]);
            expect(
                messages,
                'configuration count must be logged'
            ).to.include('[Clientregistration run - 2 configurations');
        });

        it('Should collect backend dependencies and plugins', async () => {
            const calls = stubCreationInternals();
            stubRegistrationCalls();

            await service.createClientRegistration();

            expect(calls.backend, 'backend dependencies must be collected once').to.equal(1);
            expect(calls.plugins, 'plugins must be collected once').to.equal(1);
        });

        it('Should read notification client id from configuration', async () => {
            stubCreationInternals();
            stubRegistrationCalls();

            await service.createClientRegistration();

            expect(
                configEnvCalls,
                'NOTIFICATION_CLIENT_ID must be read from configuration'
            ).to.include('NOTIFICATION_CLIENT_ID');
        });

        it('Should submit a client registration with the collected data', async () => {
            stubCreationInternals();
            const calls = stubRegistrationCalls();

            await service.createClientRegistration();

            expect(calls.submitCalls, 'submission must happen').to.have.length(1);
            expect(
                calls.submitCalls[0][2],
                'payload must be a CreateClientRegistration instance'
            ).to.be.instanceOf(CreateClientRegistration);
        });

        it('Should delete an existing registration before submitting', async () => {
            stubCreationInternals();
            const calls = stubRegistrationCalls();

            await service.createClientRegistration();

            expect(calls.order, 'delete must be attempted before submit').to.deep.equal(['delete', 'submit']);
        });

        it('Should swallow deletion errors', async () => {
            stubCreationInternals();
            const calls = stubRegistrationCalls({ deleteError: new Error('delete-fail') });

            await service.createClientRegistration();

            expect(calls.submitCalls, 'submission must still happen after failed deletion').to.have.length(1);
        });

        it('Should exit when submission fails', async () => {
            stubCreationInternals();
            stubRegistrationCalls({ submitError: new Error('submit-fail') });

            await service.createClientRegistration();

            expect(exitCodes, 'process.exit must be called with 1 on submission failure').to.deep.equal([1]);
        });

        it('Should log submission failure', async () => {
            const submitError = new Error('submit-fail');
            stubCreationInternals();
            stubRegistrationCalls({ submitError });

            await service.createClientRegistration();

            expect(loggingCalls.error, 'two error log entries must be written').to.have.length(2);
            expect(loggingCalls.error[0][0], 'the original error must be logged first').to.equal(submitError);
            expect(
                loggingCalls.error[1][0],
                'the fixed failure message must be logged second'
            ).to.equal('Failed to register frontent server at backend (ClientRegistration). See errors above.');
        });

        it('Should pass null client request id to delete and submit', async () => {
            stubCreationInternals();
            const calls = stubRegistrationCalls();

            await service.createClientRegistration();

            expect(calls.deleteCalls[0][1], 'delete client request id must be null').to.be.null;
            expect(calls.submitCalls[0][1], 'submit client request id must be null').to.be.null;
        });

    });

    describe('setSystemInfo', () => {

        it('Should log start', async () => {
            stubRegistrationCalls();

            await service.setSystemInfo();

            const messages = loggingCalls.info.map((args: any[]) => args[0]);
            expect(messages, 'start message must be logged').to.include('[SERVER] start - get system info');
        });

        it('Should generate a date based client id', async () => {
            stubRegistrationCalls();

            await service.setSystemInfo();

            expect(generatedIdCalls, 'a date based id must be generated once').to.equal(1);
        });

        it('Should submit a registration for the generated client id', async () => {
            const calls = stubRegistrationCalls();

            await service.setSystemInfo();

            expect(calls.submitCalls, 'submission must happen').to.have.length(1);
            expect(
                calls.submitCalls[0][2].ClientID,
                'generated client id must be used in payload'
            ).to.equal('generated-id');
        });

        it('Should set release system info from submission', async () => {
            const submitResult = { Version: 'system-info' };
            stubRegistrationCalls({ submitResult });

            await service.setSystemInfo();

            expect(systemInfoSet[0], 'submitted SystemInfo must be stored in ReleaseInfoUtil')
                .to.deep.equal(submitResult);
        });

        it('Should delete the temporary registration', async () => {
            const calls = stubRegistrationCalls();

            await service.setSystemInfo();

            expect(
                calls.deleteCalls[0],
                'temporary registration must be deleted with backend token and generated id'
            ).to.deep.equal(['backend-token', 'ClientregsitrationService', 'generated-id']);
        });

        it('Should log finish', async () => {
            stubRegistrationCalls();

            await service.setSystemInfo();

            const messages = loggingCalls.info.map((args: any[]) => args[0]);
            expect(
                messages,
                'finish message must be logged'
            ).to.include('[SERVER] start - get system info finished');
        });

        it('Should exit when submission fails', async () => {
            stubRegistrationCalls({ submitError: new Error('submit-fail') });

            await service.setSystemInfo();

            expect(exitCodes, 'process.exit must be called with 1 on submission failure').to.deep.equal([1]);
        });

        it('Should log submission failure', async () => {
            const submitError = new Error('submit-fail');
            stubRegistrationCalls({ submitError });

            await service.setSystemInfo();

            expect(loggingCalls.error, 'two error log entries must be written').to.have.length(2);
            expect(loggingCalls.error[0][0], 'the original error must be logged first').to.equal(submitError);
            expect(
                loggingCalls.error[1][0],
                'the fixed failure message must be logged second'
            ).to.equal('Failed to register frontent server at backend (ClientRegistration). See errors above.');
        });

        it('Should propagate delete failure', async () => {
            stubRegistrationCalls({ deleteError: new Error('delete-fail') });

            const caught = await expectRejected(
                service.setSystemInfo(),
                'delete errors after successful submit must be propagated'
            );

            expect(caught.message, 'the original delete error must be propagated').to.equal('delete-fail');
        });

    });

    describe('createDefaultConfigurations', () => {

        it('Should log creation start', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, []);

            await (service as any).createDefaultConfigurations();

            const messages = loggingCalls.info.map((args: any[]) => args[0]);
            expect(messages, 'start message must be logged').to.include('Create Default Configurations');
        });

        it('Should return undefined when extensions are null', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, null);

            const result = await (service as any).createDefaultConfigurations();

            expect(result, 'null extensions bypass the whole block').to.be.undefined;
        });

        it('Should not apply cache when extensions are null', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, null);

            await (service as any).createDefaultConfigurations();

            expect(moduleConfigCalls, 'cache apply must not run when extensions are null').to.equal(0);
        });

        it('Should return two static definitions when extensions are empty', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, []);

            const result = await (service as any).createDefaultConfigurations();

            expect(result, 'only the two static definitions must be returned').to.have.length(2);
        });

        it('Should return two static definitions when extension lookup rejects', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, { __reject: new Error('lookup-fail') });

            const result = await (service as any).createDefaultConfigurations();

            expect(result, 'lookup rejection is replaced by empty extensions, leaving static definitions')
                .to.have.length(2);
        });

        it('Should log found extension count', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [
                configExtension([], []),
                configExtension([], [])
            ]);

            await (service as any).createDefaultConfigurations();

            const messages = loggingCalls.info.map((args: any[]) => args[0]);
            expect(messages, 'number of found extensions must be logged')
                .to.include('Found 2 configuration extensions');
        });

        it('Should concatenate form and default configurations', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [
                configExtension([{ id: 'c1' }], [{ id: 'c2' }])
            ]);

            const result = await (service as any).createDefaultConfigurations();

            expect(result, 'two configurations plus two static definitions must be returned').to.have.length(4);
            expect(result[0].Name, 'form configuration must come first').to.equal('c1');
            expect(result[1].Name, 'default configuration must come second').to.equal('c2');
        });

        it('Should use empty array when form configurations reject', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [
                configExtension({ __reject: { Message: 'form-fail' } }, [{ id: 'c2' }])
            ]);

            const result = await (service as any).createDefaultConfigurations();

            expect(result, 'only default configuration plus static definitions must remain').to.have.length(3);
            expect(result[0].Name, 'default configuration must survive form rejection').to.equal('c2');
        });

        it('Should log form configuration error message', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [
                configExtension({ __reject: { Message: 'form-fail' } }, [])
            ]);

            await (service as any).createDefaultConfigurations();

            const errors = loggingCalls.error.map((args: any[]) => args[0]);
            expect(errors, 'form rejection message must be logged').to.include('form-fail');
        });

        it('Should use empty array when default configurations reject', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [
                configExtension([{ id: 'c1' }], { __reject: { Message: 'default-fail' } })
            ]);

            const result = await (service as any).createDefaultConfigurations();

            expect(result, 'only form configuration plus static definitions must remain').to.have.length(3);
            expect(result[0].Name, 'form configuration must survive default rejection').to.equal('c1');
        });

        it('Should log default configuration error message', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [
                configExtension([], { __reject: { Message: 'default-fail' } })
            ]);

            await (service as any).createDefaultConfigurations();

            const errors = loggingCalls.error.map((args: any[]) => args[0]);
            expect(errors, 'default rejection message must be logged').to.include('default-fail');
        });

        it('Should use empty array when form configurations resolve null', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [
                configExtension(null, [{ id: 'c2' }])
            ]);

            const result = await (service as any).createDefaultConfigurations();

            expect(result, 'null form configurations must be coerced to empty array').to.have.length(3);
            expect(result[0].Name, 'default configuration must be mapped').to.equal('c2');
        });

        it('Should use empty array when default configurations resolve null', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [
                configExtension([{ id: 'c1' }], null)
            ]);

            const result = await (service as any).createDefaultConfigurations();

            expect(result, 'null default configurations must be coerced to empty array').to.have.length(3);
            expect(result[0].Name, 'form configuration must be mapped').to.equal('c1');
        });

        it('Should apply form configurations to cache', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, []);

            await (service as any).createDefaultConfigurations();

            expect(moduleConfigCalls, 'cache apply must run once for truthy extensions').to.equal(1);
        });

        it('Should call extendFormConfigurations with collected configurations', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [
                configExtension([{ id: 'c1' }], [])
            ]);
            const extendCalls: any[] = [];
            replace(service, 'extendFormConfigurations', async (configs: any[]) => {
                extendCalls.push(configs);
            });

            await (service as any).createDefaultConfigurations();

            expect(extendCalls[0], 'collected configurations must be passed to extension step')
                .to.have.length(1);
        });

        it('Should use modified configurations returned by handleConfigurationExtensions', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [
                configExtension([{ id: 'c1' }], [])
            ]);
            replace(service, 'handleConfigurationExtensions', async () => [{ id: 'modified' }]);

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0].Name, 'modified configurations must be used for mapping').to.equal('modified');
        });

        it('Should map agent portal configuration to internal access level', async () => {
            const config = { id: 'c1', name: 'Nice', application: 'agent-portal', type: 'form' };
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [configExtension([config], [])]);

            const result = await (service as any).createDefaultConfigurations();

            expect(
                result[0].AccessLevel,
                'agent-portal configurations must be internal'
            ).to.equal(SysConfigAccessLevel.INTERNAL);
        });

        it('Should use configuration name as description', async () => {
            const config = { id: 'c1', name: 'Nice', application: 'agent-portal', type: 'form' };
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [configExtension([config], [])]);

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0].Description, 'name must be used when present').to.equal('Nice');
        });

        it('Should use id as description when name is missing', async () => {
            const config = { id: 'c1', application: 'agent-portal', type: 'form' };
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [configExtension([config], [])]);

            const result = await (service as any).createDefaultConfigurations();

            expect(result[0].Description, 'id must be used when name is missing').to.equal('c1');
        });

        it('Should map non agent portal configuration to external access level', async () => {
            const config = { id: 'c1', name: 'Nice', application: 'customer-portal', type: 'form' };
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [configExtension([config], [])]);

            const result = await (service as any).createDefaultConfigurations();

            expect(
                result[0].AccessLevel,
                'non agent-portal configurations must be external'
            ).to.equal(SysConfigAccessLevel.EXTERNAL);
        });

        it('Should use unknown context when application is missing', async () => {
            const config = { id: 'c1', type: 'form' };
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [configExtension([config], [])]);

            const result = await (service as any).createDefaultConfigurations();

            expect(
                result[0].Context,
                'missing application must fall back to unknown frontend context'
            ).to.equal('kix-frontend-unknown');
        });

        it('Should serialize configuration as default string', async () => {
            const config = { id: 'c1', name: 'Nice', application: 'agent-portal', type: 'form' };
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, [configExtension([config], [])]);

            const result = await (service as any).createDefaultConfigurations();

            expect(
                result[0].Default,
                'configuration must be JSON serialized into Default'
            ).to.equal(JSON.stringify(config));
        });

        it('Should append browser socket timeout configuration', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, []);

            const result = await (service as any).createDefaultConfigurations();
            const browserConfig = result[0];

            expect(browserConfig.Name, 'browser timeout key must be appended')
                .to.equal(SysConfigKey.BROWSER_SOCKET_TIMEOUT_CONFIG);
            expect(browserConfig.Default, 'browser timeout default must be 30000').to.equal('30000');
            expect(browserConfig.AccessLevel, 'browser timeout must be internal')
                .to.equal(SysConfigAccessLevel.INTERNAL);
            expect(browserConfig.Context, 'browser timeout context must be agent-portal').to.equal('agent-portal');
            expect(browserConfig.ContextMetadata, 'browser timeout metadata must be agent-portal-configuration')
                .to.equal('agent-portal-configuration');
            expect(browserConfig.Type, 'browser timeout type must be String').to.equal('String');
            expect(browserConfig.IsRequired, 'browser timeout must not be required').to.equal(0);
        });

        it('Should append setup assistant configuration', async () => {
            extensionResults.set(AgentPortalExtensions.CONFIGURATION, []);

            const result = await (service as any).createDefaultConfigurations();
            const setupConfig = result[1];

            expect(setupConfig.Name, 'setup assistant key must be appended')
                .to.equal(SysConfigKey.SETUP_ASSISTANT_STATE);
            expect(setupConfig.Default, 'setup assistant default must be empty JSON array').to.equal('[]');
            expect(setupConfig.AccessLevel, 'setup assistant must be internal')
                .to.equal(SysConfigAccessLevel.INTERNAL);
            expect(setupConfig.Context, 'setup assistant context must be agent-portal').to.equal('agent-portal');
            expect(setupConfig.ContextMetadata, 'setup assistant metadata must be agent-portal-configuration')
                .to.equal('agent-portal-configuration');
            expect(setupConfig.Type, 'setup assistant type must be String').to.equal('String');
            expect(setupConfig.IsRequired, 'setup assistant must not be required').to.equal(0);
        });

    });

    describe('getBackendDependencies', () => {

        it('Should return empty array when no plugins are available', () => {
            (PluginService.getInstance() as any).availablePlugins = [];

            const result = (service as any).getBackendDependencies();

            expect(result, 'no plugins means no dependencies').to.deep.equal([]);
        });

        it('Should map backend dependencies', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', { dependencies: [['backend::KIX', '>=', '123']] }]
            ];

            const result = (service as any).getBackendDependencies();

            expect(result, 'backend dependencies must be mapped to product/operator/build').to.deep.equal([{
                Product: 'KIX',
                Operator: '>=',
                BuildNumber: 123
            }]);
        });

        it('Should filter non backend dependencies', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', { dependencies: [['frontend::X', '>=', '1'], ['backend::KIX', '>=', '2']] }]
            ];

            const result = (service as any).getBackendDependencies();

            expect(result, 'only backend:: dependencies must be included').to.have.length(1);
            expect(result[0].Product, 'backend product must be extracted').to.equal('KIX');
        });

        it('Should convert build number to number', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', { dependencies: [['backend::KIX', '>=', '123.25']] }]
            ];

            const result = (service as any).getBackendDependencies();

            expect(result[0].BuildNumber, 'build number must be numeric').to.equal(123.25);
        });

        it('Should aggregate dependencies from multiple plugins', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', { dependencies: [['backend::A', '>=', '1']] }],
                ['p2', { dependencies: [['backend::B', '>=', '2']] }]
            ];

            const result = (service as any).getBackendDependencies();

            expect(result, 'dependencies from all plugins must be aggregated').to.have.length(2);
            expect(result[0].Product, 'first plugin product must be mapped').to.equal('A');
            expect(result[1].Product, 'second plugin product must be mapped').to.equal('B');
        });

        it('Should return empty array when plugin dependencies are empty', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', { dependencies: [] }]
            ];

            const result = (service as any).getBackendDependencies();

            expect(result, 'empty dependency list yields empty result').to.deep.equal([]);
        });

        it('Should throw when plugin dependencies are missing', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', {}]
            ];

            const caught = expectThrows(
                () => (service as any).getBackendDependencies(),
                'missing dependencies array causes runtime TypeError'
            );

            expect(caught, 'missing dependencies must throw TypeError').to.be.instanceOf(TypeError);
        });

        it('Should produce NaN build number for non numeric value', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', { dependencies: [['backend::KIX', '>=', 'abc']] }]
            ];

            const result = (service as any).getBackendDependencies();

            expect(Number.isNaN(result[0].BuildNumber), 'Number conversion of non-numeric yields NaN').to.be.true;
        });

    });

    describe('extendFormConfigurations', () => {

        it('Should not request extensions when no form configurations exist', async () => {
            await (service as any).extendFormConfigurations([]);

            expect(extensionCalls, 'no form configurations means no extension lookup').to.have.length(0);
        });

        it('Should request extended form configuration extensions', async () => {
            extensionResults.set(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION, []);

            await (service as any).extendFormConfigurations([{ id: 'g' }]);

            expect(
                extensionCalls,
                'extended form configuration extensions must be requested'
            ).to.include(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION);
        });

        it('Should initialize field configuration ids when missing', async () => {
            const configuration: any = { id: 'g' };
            extensionResults.set(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION, [{
                getFormFieldExtensions: async () => [{
                    groupId: 'g',
                    afterFieldId: 'missing',
                    configuration: { id: 'f' }
                }]
            }]);

            await (service as any).extendFormConfigurations([configuration]);

            expect(configuration.fieldConfigurationIds, 'missing ids must be initialized and extended')
                .to.deep.equal(['f']);
        });

        it('Should insert extension after matching field', async () => {
            const configuration: any = { id: 'g', fieldConfigurationIds: ['a', 'b'] };
            extensionResults.set(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION, [{
                getFormFieldExtensions: async () => [{
                    groupId: 'g',
                    afterFieldId: 'a',
                    configuration: { id: 'f' }
                }]
            }]);

            await (service as any).extendFormConfigurations([configuration]);

            expect(
                configuration.fieldConfigurationIds,
                'extension must be inserted directly after the referenced field'
            ).to.deep.equal(['a', 'f', 'b']);
        });

        it('Should append extension when after field is not found', async () => {
            const configuration: any = { id: 'g', fieldConfigurationIds: ['a'] };
            extensionResults.set(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION, [{
                getFormFieldExtensions: async () => [{
                    groupId: 'g',
                    afterFieldId: 'missing',
                    configuration: { id: 'f' }
                }]
            }]);

            await (service as any).extendFormConfigurations([configuration]);

            expect(
                configuration.fieldConfigurationIds,
                'extension must be appended when referenced field is absent'
            ).to.deep.equal(['a', 'f']);
        });

        it('Should add extension configuration to form configurations', async () => {
            const configuration: any = { id: 'g' };
            const fieldConfiguration = { id: 'f' };
            const input: any[] = [configuration];
            extensionResults.set(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION, [{
                getFormFieldExtensions: async () => [{
                    groupId: 'g',
                    afterFieldId: 'missing',
                    configuration: fieldConfiguration
                }]
            }]);

            await (service as any).extendFormConfigurations(input);

            expect(input, 'extension configuration must be appended to input list').to.have.length(2);
            expect(input[1], 'the exact extension configuration must be appended').to.equal(fieldConfiguration);
        });

        it('Should ignore field extension without matching group', async () => {
            const configuration: any = { id: 'other' };
            const input: any[] = [configuration];
            extensionResults.set(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION, [{
                getFormFieldExtensions: async () => [{
                    groupId: 'g',
                    afterFieldId: 'missing',
                    configuration: { id: 'f' }
                }]
            }]);

            await (service as any).extendFormConfigurations(input);

            expect(input, 'non matching group must not add configuration').to.have.length(1);
            expect(
                configuration.fieldConfigurationIds,
                'non matching group must not create field ids'
            ).to.be.undefined;
        });

        it('Should process multiple field extensions', async () => {
            const configuration: any = { id: 'g' };
            extensionResults.set(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION, [{
                getFormFieldExtensions: async () => [
                    { groupId: 'g', afterFieldId: 'missing', configuration: { id: 'f1' } },
                    { groupId: 'g', afterFieldId: 'missing', configuration: { id: 'f2' } }
                ]
            }]);

            await (service as any).extendFormConfigurations([configuration]);

            expect(
                configuration.fieldConfigurationIds,
                'all matching field extensions must be applied'
            ).to.deep.equal(['f1', 'f2']);
        });

        it('Should process multiple extensions', async () => {
            const configuration: any = { id: 'g' };
            extensionResults.set(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION, [
                {
                    getFormFieldExtensions: async () => [
                        { groupId: 'g', afterFieldId: 'missing', configuration: { id: 'f1' } }
                    ]
                },
                {
                    getFormFieldExtensions: async () => [
                        { groupId: 'g', afterFieldId: 'missing', configuration: { id: 'f2' } }
                    ]
                }
            ]);

            await (service as any).extendFormConfigurations([configuration]);

            expect(
                configuration.fieldConfigurationIds,
                'extensions must be processed sequentially'
            ).to.deep.equal(['f1', 'f2']);
        });

        it('Should propagate getFormFieldExtensions rejection', async () => {
            extensionResults.set(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION, [{
                getFormFieldExtensions: async () => {
                    throw new Error('field-fail');
                }
            }]);

            const caught = await expectRejected(
                (service as any).extendFormConfigurations([{ id: 'g' }]),
                'field extension errors are not caught by the service'
            );

            expect(caught.message, 'the original field extension error must be propagated').to.equal('field-fail');
        });

        it('Should reject when extensions is undefined', async () => {
            extensionResults.set(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION, undefined);

            const caught = await expectRejected(
                (service as any).extendFormConfigurations([{ id: 'g' }]),
                'undefined extensions cannot be iterated'
            );

            expect(caught, 'iterating undefined extensions throws TypeError').to.be.instanceOf(TypeError);
        });

        it('Should preserve existing field configuration ids when appending', async () => {
            const configuration: any = { id: 'g', fieldConfigurationIds: ['x'] };
            extensionResults.set(AgentPortalExtensions.EXTENDED_FORM_CONFIGURATION, [{
                getFormFieldExtensions: async () => [{
                    groupId: 'g',
                    afterFieldId: 'missing',
                    configuration: { id: 'f' }
                }]
            }]);

            await (service as any).extendFormConfigurations([configuration]);

            expect(
                configuration.fieldConfigurationIds,
                'existing ids must remain before appended extension'
            ).to.deep.equal(['x', 'f']);
        });

    });

    describe('handleConfigurationExtensions', () => {

        it('Should return configurations unchanged when empty', async () => {
            const result = await (service as any).handleConfigurationExtensions([]);

            expect(result, 'empty input must be returned unchanged').to.deep.equal([]);
            expect(extensionCalls, 'empty input must not request extensions').to.have.length(0);
        });

        it('Should request modify configuration extensions', async () => {
            extensionResults.set(AgentPortalExtensions.MODIFY_CONFIGURATION, []);

            await (service as any).handleConfigurationExtensions([{ id: 'c' }]);

            expect(
                extensionCalls,
                'modify configuration extensions must be requested'
            ).to.include(AgentPortalExtensions.MODIFY_CONFIGURATION);
        });

        it('Should return original configurations when no extensions exist', async () => {
            const input = [{ id: 'c' }];
            extensionResults.set(AgentPortalExtensions.MODIFY_CONFIGURATION, []);

            const result = await (service as any).handleConfigurationExtensions(input);

            expect(result, 'without extensions the same array must be returned').to.equal(input);
        });

        it('Should apply modifier extensions', async () => {
            extensionResults.set(AgentPortalExtensions.MODIFY_CONFIGURATION, [{
                modifyConfigurations: async (configs: any[]) => [...configs, { id: 'new' }]
            }]);

            const result = await (service as any).handleConfigurationExtensions([{ id: 'c' }]);

            expect(result, 'modifier result must replace original configurations').to.have.length(2);
            expect(result[1].id, 'modifier added configuration must be present').to.equal('new');
        });

        it('Should pass modified configurations to next extension', async () => {
            let secondInput: any[] = [];
            extensionResults.set(AgentPortalExtensions.MODIFY_CONFIGURATION, [
                {
                    modifyConfigurations: async () => [{ id: 'first' }]
                },
                {
                    modifyConfigurations: async (configs: any[]) => {
                        secondInput = configs;
                        return configs;
                    }
                }
            ]);

            await (service as any).handleConfigurationExtensions([{ id: 'initial' }]);

            expect(secondInput, 'second extension must receive first extension result').to.have.length(1);
            expect(secondInput[0].id, 'second extension must see modified configuration').to.equal('first');
        });

        it('Should propagate modify rejection', async () => {
            extensionResults.set(AgentPortalExtensions.MODIFY_CONFIGURATION, [{
                modifyConfigurations: async () => {
                    throw new Error('modify-fail');
                }
            }]);

            const caught = await expectRejected(
                (service as any).handleConfigurationExtensions([{ id: 'c' }]),
                'modifier errors are not caught by the service'
            );

            expect(caught.message, 'the original modifier error must be propagated').to.equal('modify-fail');
        });

        it('Should reject when extensions is undefined', async () => {
            extensionResults.set(AgentPortalExtensions.MODIFY_CONFIGURATION, undefined);

            const caught = await expectRejected(
                (service as any).handleConfigurationExtensions([{ id: 'c' }]),
                'undefined extensions cannot be iterated'
            );

            expect(caught, 'iterating undefined extensions throws TypeError').to.be.instanceOf(TypeError);
        });

    });

    describe('getPlugins', () => {

        it('Should return empty array when no plugins are available', () => {
            (PluginService.getInstance() as any).availablePlugins = [];

            const result = (service as any).getPlugins();

            expect(result, 'no plugins means empty plugin list').to.deep.equal([]);
        });

        it('Should map plugin metadata', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', {
                    product: 'product',
                    requires: 'requires',
                    buildNumber: 1,
                    patchNumber: 2,
                    version: '1.0',
                    buildDate: 'date'
                }]
            ];

            const result = (service as any).getPlugins();

            expect(result[0], 'plugin metadata must be mapped to backend payload').to.deep.equal({
                Product: 'product',
                Requires: 'requires',
                Description: 'product',
                BuildNumber: 1,
                PatchNumber: 2,
                Version: '1.0',
                ExtendedData: {
                    BuildDate: 'date'
                }
            });
        });

        it('Should map multiple plugins', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', { product: 'a' }],
                ['p2', { product: 'b' }]
            ];

            const result = (service as any).getPlugins();

            expect(result, 'all plugins must be mapped').to.have.length(2);
            expect(result[0].Product, 'first plugin product must be mapped').to.equal('a');
            expect(result[1].Product, 'second plugin product must be mapped').to.equal('b');
        });

        it('Should include build date in extended data', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', { product: 'product', buildDate: 'date' }]
            ];

            const result = (service as any).getPlugins();

            expect(result[0].ExtendedData.BuildDate, 'build date must be nested in ExtendedData').to.equal('date');
        });

        it('Should use product as description', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', { product: 'product' }]
            ];

            const result = (service as any).getPlugins();

            expect(result[0].Description, 'description is duplicated from product').to.equal('product');
        });

        it('Should handle missing plugin metadata', () => {
            (PluginService.getInstance() as any).availablePlugins = [
                ['p1', {}]
            ];

            const result = (service as any).getPlugins();

            expect(result[0].Product, 'missing product becomes undefined').to.be.undefined;
            expect(result[0].BuildNumber, 'missing build number becomes undefined').to.be.undefined;
            expect(result[0].ExtendedData.BuildDate, 'missing build date becomes undefined').to.be.undefined;
        });

    });

    describe('cross method characterization', () => {

        it('Should use backend token for createClientRegistration delete and submit', async () => {
            stubCreationInternals();
            const calls = stubRegistrationCalls();

            await service.createClientRegistration();

            expect(calls.deleteCalls[0][0], 'delete must receive backend token').to.equal('backend-token');
            expect(calls.submitCalls[0][0], 'submit must receive backend token').to.equal('backend-token');
        });

        it('Should use backend token for setSystemInfo submit and delete', async () => {
            const calls = stubRegistrationCalls();

            await service.setSystemInfo();

            expect(calls.submitCalls[0][0], 'submit must receive backend token').to.equal('backend-token');
            expect(calls.deleteCalls[0][0], 'delete must receive backend token').to.equal('backend-token');
        });

        it('Should use generated client id for setSystemInfo deletion', async () => {
            const calls = stubRegistrationCalls();

            await service.setSystemInfo();

            expect(calls.deleteCalls[0][2], 'generated id must be deleted again').to.equal('generated-id');
        });

        it('Should use the misspelled client request id in setSystemInfo deletion', async () => {
            const calls = stubRegistrationCalls();

            await service.setSystemInfo();

            // SUSPECTED BUG: client request id string is misspelled ("ClientregsitrationService").
            expect(
                calls.deleteCalls[0][1],
                'current implementation passes the misspelled literal'
            ).to.equal('ClientregsitrationService');
        });

        it('Should delete existing registration before submitting during createClientRegistration', async () => {
            stubCreationInternals();
            const calls = stubRegistrationCalls();

            await service.createClientRegistration();

            expect(calls.order, 'createClientRegistration deletes before submitting')
                .to.deep.equal(['delete', 'submit']);
        });

        it('Should submit before deleting during setSystemInfo', async () => {
            const calls = stubRegistrationCalls();

            await service.setSystemInfo();

            expect(calls.order, 'setSystemInfo submits before deleting temporary registration')
                .to.deep.equal(['submit', 'delete']);
        });

        it('Should create a CreateClientRegistration instance in createClientRegistration', async () => {
            stubCreationInternals();
            const calls = stubRegistrationCalls();

            await service.createClientRegistration();

            expect(
                calls.submitCalls[0][2],
                'payload must be constructed as CreateClientRegistration'
            ).to.be.instanceOf(CreateClientRegistration);
        });

        it('Should create a CreateClientRegistration instance in setSystemInfo', async () => {
            const calls = stubRegistrationCalls();

            await service.setSystemInfo();

            expect(
                calls.submitCalls[0][2],
                'payload must be constructed as CreateClientRegistration'
            ).to.be.instanceOf(CreateClientRegistration);
        });

        it('Should pass the notification client id to the createClientRegistration payload', async () => {
            stubCreationInternals();
            const calls = stubRegistrationCalls();

            await service.createClientRegistration();

            expect(
                calls.submitCalls[0][2].ClientID,
                'configured NOTIFICATION_CLIENT_ID must become payload ClientID'
            ).to.equal('notification-client');
        });

    });

});
