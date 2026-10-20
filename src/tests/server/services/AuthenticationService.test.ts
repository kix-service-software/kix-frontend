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

import { AuthenticationService } from '../../../server/services/AuthenticationService';
import { ConfigurationService } from '../../../server/services/ConfigurationService';
import { HttpService } from '../../../frontend-applications/agent-portal/server/services/HttpService';
import { LoggingService } from '../../../server/services/LoggingService';
import { ClientNotificationService } from '../../../frontend-applications/agent-portal/server/services/ClientNotificationService';
import { CacheService } from '../../../frontend-applications/agent-portal/server/services/cache';
import { SocketAuthenticationError } from '../../../server/model/SocketAuthenticationError';
import { UserType } from '../../../frontend-applications/agent-portal/modules/user/model/UserType';
import { AuthMethod } from '../../../frontend-applications/agent-portal/model/AuthMethod';
import { PasswordResetState } from '../../../frontend-applications/agent-portal/model/PasswordResetState';
import { SysConfigKey } from '../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigKey';
import { HTTPResponse } from '../../../frontend-applications/agent-portal/server/services/HTTPResponse';

import jwt from 'jsonwebtoken';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Server / Services / AuthenticationService', () => {

    let originalAuthGetInstance: any;
    let originalGetEnvString: any;
    let originalGetBackendAPIToken: any;
    let originalHttpGetInstance: any;
    let originalLoggingGetInstance: any;
    let originalClientNotificationGetInstance: any;
    let originalCacheGetInstance: any;

    let httpStub: any;
    let cacheStub: any;
    let registeredListener: Function | null;
    let registeredListenerName: string | null;

    const noopFn = () => undefined;

    function createHttpStub() {
        return {
            get: async () => ({ responseData: {} }),
            post: async () => ({ Token: 'backend-token-123' }),
            delete: async () => undefined,
            getUserByToken: async () => ({ Contact: { ID: 1 } }),
            setUserRoleIds: noopFn,
            options: async () => ({ data: {} }),
            patch: async () => ({ Code: 'OK' })
        };
    }

    function createCacheStub() {
        return {
            deleteKeys: async () => undefined
        };
    }

    function resetSingleton() {
        (AuthenticationService as any).INSTANCE = null;
    }

    function setupBaseStubs(tokenSecret?: string, tokenSalt?: string) {
        (ConfigurationService as any).getEnvString = (key: string) => {
            if (key === 'TOKEN_SECRET') return tokenSecret !== undefined ? tokenSecret : 'test-secret';
            if (key === 'TOKEN_SALT') return tokenSalt !== undefined ? tokenSalt : 'test-salt';
            return '';
        };
        (ConfigurationService as any).getBackendAPIToken = () => 'backend-api-token';
        (ClientNotificationService as any).getInstance = () => ({
            registerNotificationListener: (name: string, listener: Function) => {
                registeredListenerName = name;
                registeredListener = listener;
            }
        });
        (HttpService as any).getInstance = () => httpStub;
        (LoggingService as any).getInstance = () => new Proxy(
            { error: noopFn, warning: noopFn, info: noopFn, debug: noopFn, isDebug: () => false },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );
        (CacheService as any).getInstance = () => cacheStub;
    }

    function createInstance(tokenSecret?: string, tokenSalt?: string): AuthenticationService {
        resetSingleton();
        setupBaseStubs(tokenSecret, tokenSalt);
        return AuthenticationService.getInstance();
    }

    beforeEach(() => {
        originalAuthGetInstance = (AuthenticationService as any).getInstance;
        originalGetEnvString = (ConfigurationService as any).getEnvString;
        originalGetBackendAPIToken = (ConfigurationService as any).getBackendAPIToken;
        originalHttpGetInstance = (HttpService as any).getInstance;
        originalLoggingGetInstance = (LoggingService as any).getInstance;
        originalClientNotificationGetInstance = (ClientNotificationService as any).getInstance;
        originalCacheGetInstance = (CacheService as any).getInstance;

        httpStub = createHttpStub();
        cacheStub = createCacheStub();
        registeredListener = null;
        registeredListenerName = null;
    });

    afterEach(() => {
        (AuthenticationService as any).getInstance = originalAuthGetInstance;
        (ConfigurationService as any).getEnvString = originalGetEnvString;
        (ConfigurationService as any).getBackendAPIToken = originalGetBackendAPIToken;
        (HttpService as any).getInstance = originalHttpGetInstance;
        (LoggingService as any).getInstance = originalLoggingGetInstance;
        (ClientNotificationService as any).getInstance = originalClientNotificationGetInstance;
        (CacheService as any).getInstance = originalCacheGetInstance;
        resetSingleton();
    });

    describe('getInstance', () => {

        it('Should return an instance of AuthenticationService', () => {
            const instance = createInstance();
            expect(instance, 'getInstance must return an AuthenticationService').to.be.instanceOf(AuthenticationService);
        });

        it('Should return the same instance on subsequent calls', () => {
            const instance1 = createInstance();
            const instance2 = AuthenticationService.getInstance();
            expect(instance1, 'singleton must return same reference').to.equal(instance2);
        });

        it('Should create a new instance after resetting INSTANCE', () => {
            const instance1 = createInstance();
            resetSingleton();
            setupBaseStubs();
            const instance2 = AuthenticationService.getInstance();
            expect(instance1, 'after reset a new instance should be created').to.not.equal(instance2);
        });

    });

    describe('constructor / token initialization', () => {

        it('Should use TOKEN_SECRET from environment when provided', () => {
            const instance = createInstance('my-secret-key');
            expect(instance.tokenSecret, 'tokenSecret should come from env').to.equal('my-secret-key');
        });

        it('Should generate a random tokenSecret when env is empty', () => {
            const instance = createInstance('', 'salt');
            expect(instance.tokenSecret, 'tokenSecret should be a non-empty hex string').to.be.a('string');
            expect(instance.tokenSecret.length, 'random secret should be 64 hex chars').to.equal(64);
        });

        it('Should use TOKEN_SALT from environment when provided', () => {
            const instance = createInstance('secret', 'my-salt-value');
            expect(instance.tokenSalt, 'tokenSalt should come from env').to.equal('my-salt-value');
        });

        it('Should truncate tokenSalt to 16 characters when longer', () => {
            const instance = createInstance('secret', 'this-is-a-very-long-salt-value');
            expect(instance.tokenSalt.length, 'tokenSalt must be truncated to 16').to.equal(16);
            expect(instance.tokenSalt, 'tokenSalt should be first 16 chars').to.equal('this-is-a-very-l');
        });

        it('Should not truncate tokenSalt when exactly 16 characters', () => {
            const instance = createInstance('secret', '1234567890123456');
            expect(instance.tokenSalt, 'tokenSalt of exactly 16 chars should remain unchanged').to.equal('1234567890123456');
        });

        it('Should generate a random tokenSalt when env is empty', () => {
            const instance = createInstance('secret', '');
            expect(instance.tokenSalt, 'tokenSalt should be a non-empty string').to.be.a('string');
            expect(instance.tokenSalt.length, 'random salt should be at most 16 chars').to.be.at.most(16);
        });

        it('Should register a notification listener with ClientNotificationService', () => {
            createInstance();
            expect(registeredListenerName, 'listener name should be AuthenticationService').to.equal('AuthenticationService');
            expect(registeredListener, 'listener function should be registered').to.be.a('function');
        });

    });

    describe('createToken', () => {

        it('Should return a string token', () => {
            const instance = createInstance('test-secret');
            const token = instance.createToken('user1', 'backend-tok');
            expect(token, 'createToken must return a string').to.be.a('string');
        });

        it('Should create a token that contains userLogin in payload', () => {
            const instance = createInstance('test-secret');
            const token = instance.createToken('agent@kix', 'be-token');
            const decoded = jwt.decode(token) as any;
            expect(decoded.userLogin, 'payload must contain userLogin').to.equal('agent@kix');
        });

        it('Should create a token that contains backendToken in payload', () => {
            const instance = createInstance('test-secret');
            const token = instance.createToken('user1', 'my-backend-token');
            const decoded = jwt.decode(token) as any;
            expect(decoded.backendToken, 'payload must contain backendToken').to.equal('my-backend-token');
        });

        it('Should create a token that contains a created timestamp', () => {
            const instance = createInstance('test-secret');
            const before = Date.now();
            const token = instance.createToken('user1', 'tok');
            const after = Date.now();
            const decoded = jwt.decode(token) as any;
            expect(decoded.created, 'payload must contain created timestamp').to.be.at.least(before);
            expect(decoded.created, 'created must not be in the future').to.be.at.most(after);
        });

        it('Should produce different tokens for different inputs', () => {
            const instance = createInstance('test-secret');
            const token1 = instance.createToken('user1', 'tok1');
            const token2 = instance.createToken('user2', 'tok2');
            expect(token1, 'different inputs must produce different tokens').to.not.equal(token2);
        });

    });

    describe('decodeToken', () => {

        it('Should decode a valid JWT token', () => {
            const instance = createInstance('test-secret');
            const token = jwt.sign({ userLogin: 'testuser', backendToken: 'bt' }, 'test-secret');
            const decoded = instance.decodeToken(token);
            expect(decoded.userLogin, 'decoded payload must contain userLogin').to.equal('testuser');
        });

        it('Should return null for an invalid token string', () => {
            const instance = createInstance('test-secret');
            const decoded = instance.decodeToken('not-a-valid-token');
            expect(decoded, 'invalid token must decode to null').to.be.null;
        });

        it('Should decode token payload fields correctly', () => {
            const instance = createInstance('test-secret');
            const payload = { userLogin: 'admin', backendToken: 'secret-bt', created: 12345 };
            const token = jwt.sign(payload, 'test-secret');
            const decoded = instance.decodeToken(token);
            expect(decoded.backendToken, 'backendToken must match').to.equal('secret-bt');
            expect(decoded.created, 'created must match').to.equal(12345);
        });

        it('Should accept a custom secret parameter without error', () => {
            const instance = createInstance('test-secret');
            const token = jwt.sign({ data: 'value' }, 'other-secret');
            // jwt.decode ignores the secret parameter (it does not verify)
            const decoded = instance.decodeToken(token, 'other-secret');
            expect(decoded.data, 'decode with custom secret should still work').to.equal('value');
        });

    });

    describe('getBackendToken', () => {

        it('Should return the token directly when it matches the backend API token', () => {
            const instance = createInstance('test-secret');
            (ConfigurationService as any).getBackendAPIToken = () => 'matching-token';
            const result = instance.getBackendToken('matching-token');
            expect(result, 'must return the token when it matches backend API token').to.equal('matching-token');
        });

        it('Should decode and return backendToken from a JWT', () => {
            const instance = createInstance('test-secret');
            (ConfigurationService as any).getBackendAPIToken = () => 'different-token';
            const token = jwt.sign({ userLogin: 'u', backendToken: 'extracted-bt' }, 'test-secret');
            const result = instance.getBackendToken(token);
            expect(result, 'must return backendToken from decoded JWT').to.equal('extracted-bt');
        });

        it('Should return null when token cannot be decoded', () => {
            const instance = createInstance('test-secret');
            (ConfigurationService as any).getBackendAPIToken = () => 'different-token';
            const result = instance.getBackendToken('invalid-token');
            expect(result, 'must return null for undecodable token').to.be.null;
        });

        it('Should return null when decoded token has no backendToken field', () => {
            const instance = createInstance('test-secret');
            (ConfigurationService as any).getBackendAPIToken = () => 'different-token';
            const token = jwt.sign({ userLogin: 'u', otherField: 'x' }, 'test-secret');
            const result = instance.getBackendToken(token);
            expect(result, 'must return null when backendToken is missing').to.be.null;
        });

        it('Should return null when decoded token is null', () => {
            const instance = createInstance('test-secret');
            (ConfigurationService as any).getBackendAPIToken = () => 'different-token';
            const result = instance.getBackendToken('garbage');
            expect(result, 'null decode result must yield null').to.be.null;
        });

        it('Should return the token when backend API token is empty string and token is empty string', () => {
            const instance = createInstance('test-secret');
            (ConfigurationService as any).getBackendAPIToken = () => '';
            const result = instance.getBackendToken('');
            expect(result, 'empty string matches empty backend token').to.equal('');
        });

    });

    describe('validateToken', () => {

        it('Should resolve true when response has a defined non-null Session', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({ responseData: { Session: 'session-data' } });
            const result = await instance.validateToken('tok', 'req-id');
            expect(result, 'valid session must resolve true').to.be.true;
        });

        it('Should resolve false when Session is undefined', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({ responseData: {} });
            const result = await instance.validateToken('tok', 'req-id');
            expect(result, 'undefined Session must resolve false').to.be.false;
        });

        it('Should resolve false when Session is null', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({ responseData: { Session: null } });
            const result = await instance.validateToken('tok', 'req-id');
            expect(result, 'null Session must resolve false').to.be.false;
        });

        it('Should resolve false when HttpService.get rejects', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => { throw new Error('network error'); };
            const result = await instance.validateToken('tok', 'req-id');
            expect(result, 'error must resolve false').to.be.false;
        });

        it('Should resolve false when responseData is undefined', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({ responseData: undefined });
            const result = await instance.validateToken('tok', 'req-id');
            expect(result, 'undefined responseData must resolve false').to.be.false;
        });

        it('Should resolve false when response itself is null', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => null;
            const result = await instance.validateToken('tok', 'req-id');
            expect(result, 'null response must resolve false').to.be.false;
        });

        it('Should pass token and clientRequestId to HttpService.get', async () => {
            const instance = createInstance('test-secret');
            let capturedArgs: any[] = [];
            httpStub.get = async (...args: any[]) => {
                capturedArgs = args;
                return { responseData: { Session: 'x' } };
            };
            await instance.validateToken('my-token', 'my-request-id');
            expect(capturedArgs[0], 'first arg must be session').to.equal('session');
            expect(capturedArgs[2], 'third arg must be the token').to.equal('my-token');
            expect(capturedArgs[3], 'fourth arg must be clientRequestId').to.equal('my-request-id');
        });

    });

    describe('login', () => {

        it('Should return a token on successful login', async () => {
            const instance = createInstance('test-secret');
            httpStub.post = async () => ({ Token: 'backend-tok' });
            httpStub.getUserByToken = async () => ({ Contact: { ID: 42 } });
            const token = await instance.login(
                'user1', 'pass', UserType.AGENT, 'neg-tok', null, 'req-id', {}
            );
            expect(token, 'login must return a token string').to.be.a('string');
        });

        it('Should return the raw response token for fakeLogin', async () => {
            const instance = createInstance('test-secret');
            httpStub.post = async () => ({ Token: 'raw-backend-token' });
            httpStub.getUserByToken = async () => ({ Contact: { ID: 1 } });
            const token = await instance.login(
                'user1', 'pass', UserType.AGENT, 'neg', null, 'req-id', {}, true
            );
            expect(token, 'fakeLogin must return the raw backend token').to.equal('raw-backend-token');
        });

        it('Should create a JWT token for non-fakeLogin', async () => {
            const instance = createInstance('test-secret');
            httpStub.post = async () => ({ Token: 'backend-tok' });
            httpStub.getUserByToken = async () => ({ Contact: { ID: 1 } });
            const token = await instance.login(
                'user1', 'pass', UserType.AGENT, 'neg', null, 'req-id', {}, false
            );
            const decoded = jwt.decode(token) as any;
            expect(decoded.userLogin, 'JWT must contain userLogin').to.equal('user1');
            expect(decoded.backendToken, 'JWT must contain backendToken').to.equal('backend-tok');
        });

        it('Should apply additionalData to userLogin', async () => {
            const instance = createInstance('test-secret');
            let postedBody: any;
            httpStub.post = async (_url: string, body: any) => {
                postedBody = body;
                return { Token: 'tok' };
            };
            httpStub.getUserByToken = async () => ({ Contact: { ID: 1 } });
            await instance.login(
                'user1', 'pass', UserType.AGENT, 'neg', null, 'req-id', {}, false,
                { CustomField: 'custom-value' }
            );
            expect(postedBody.CustomField, 'additionalData must be applied').to.equal('custom-value');
        });

        it('Should not apply falsy additionalData values', async () => {
            const instance = createInstance('test-secret');
            let postedBody: any;
            httpStub.post = async (_url: string, body: any) => {
                postedBody = body;
                return { Token: 'tok' };
            };
            httpStub.getUserByToken = async () => ({ Contact: { ID: 1 } });
            await instance.login(
                'user1', 'pass', UserType.AGENT, 'neg', null, 'req-id', {}, false,
                { EmptyField: '', NullField: null }
            );
            expect(postedBody.EmptyField, 'falsy value must not be applied').to.be.undefined;
            expect(postedBody.NullField, 'null value must not be applied').to.be.undefined;
        });

        it('Should delete MFAToken from userLogin when mfaToken is null', async () => {
            const instance = createInstance('test-secret');
            let postedBody: any;
            httpStub.post = async (_url: string, body: any) => {
                postedBody = body;
                return { Token: 'tok' };
            };
            httpStub.getUserByToken = async () => ({ Contact: { ID: 1 } });
            await instance.login(
                'user1', 'pass', UserType.AGENT, 'neg', null, 'req-id', {}
            );
            expect(postedBody.MFAToken, 'MFAToken must be deleted when null').to.be.undefined;
        });

        it('Should keep MFAToken when mfaToken is provided', async () => {
            const instance = createInstance('test-secret');
            let postedBody: any;
            httpStub.post = async (_url: string, body: any) => {
                postedBody = body;
                return { Token: 'tok' };
            };
            httpStub.getUserByToken = async () => ({ Contact: { ID: 1 } });
            const mfaToken = { Token: 'mfa-123' } as any;
            await instance.login(
                'user1', 'pass', UserType.AGENT, 'neg', mfaToken, 'req-id', {}
            );
            expect(postedBody.MFAToken, 'MFAToken must be present when provided').to.deep.equal(mfaToken);
        });

        it('Should throw SocketAuthenticationError when user has no Contact ID', async () => {
            const instance = createInstance('test-secret');
            httpStub.post = async () => ({ Token: 'tok' });
            httpStub.getUserByToken = async () => ({ Contact: {} });
            try {
                await instance.login('user1', 'pass', UserType.AGENT, 'neg', null, 'req-id', {});
                expect.fail('should have thrown');
            } catch (e) {
                expect(e, 'must throw SocketAuthenticationError').to.be.instanceOf(SocketAuthenticationError);
            }
        });

        it('Should call logout when user has no Contact ID', async () => {
            const instance = createInstance('test-secret');
            httpStub.post = async () => ({ Token: 'tok' });
            httpStub.getUserByToken = async () => ({ Contact: null });
            let deleteCalled = false;
            httpStub.delete = async () => { deleteCalled = true; };
            try {
                await instance.login('user1', 'pass', UserType.AGENT, 'neg', null, 'req-id', {});
            } catch (e) { /* expected */ }
            expect(deleteCalled, 'logout must be called when no contact').to.be.true;
        });

        it('Should call setUserRoleIds on successful login', async () => {
            const instance = createInstance('test-secret');
            httpStub.post = async () => ({ Token: 'tok' });
            const userObj = { Contact: { ID: 5 } };
            httpStub.getUserByToken = async () => userObj;
            let roleIdsSet = false;
            httpStub.setUserRoleIds = (u: any) => { roleIdsSet = true; };
            await instance.login('user1', 'pass', UserType.AGENT, 'neg', null, 'req-id', {});
            expect(roleIdsSet, 'setUserRoleIds must be called').to.be.true;
        });

        it('Should throw SocketAuthenticationError when user is null', async () => {
            const instance = createInstance('test-secret');
            httpStub.post = async () => ({ Token: 'tok' });
            httpStub.getUserByToken = async () => null;
            try {
                await instance.login('user1', 'pass', UserType.AGENT, 'neg', null, 'req-id', {});
                expect.fail('should have thrown');
            } catch (e) {
                expect(e, 'must throw SocketAuthenticationError for null user').to.be.instanceOf(SocketAuthenticationError);
            }
        });

        it('Should post to auth endpoint with correct parameters', async () => {
            const instance = createInstance('test-secret');
            let capturedUrl: string;
            let capturedBody: any;
            httpStub.post = async (url: string, body: any) => {
                capturedUrl = url;
                capturedBody = body;
                return { Token: 'tok' };
            };
            httpStub.getUserByToken = async () => ({ Contact: { ID: 1 } });
            await instance.login('agent1', 'pw', UserType.AGENT, 'neg', null, 'req-1', { 'x-custom': 'val' });
            expect(capturedUrl, 'must post to auth').to.equal('auth');
            expect(capturedBody.UserLogin, 'body must contain UserLogin').to.equal('agent1');
            expect(capturedBody.Password, 'body must contain Password').to.equal('pw');
        });

        it('Should pass headers to HttpService.post', async () => {
            const instance = createInstance('test-secret');
            let capturedHeaders: any;
            httpStub.post = async (...args: any[]) => {
                capturedHeaders = args[7];
                return { Token: 'tok' };
            };
            httpStub.getUserByToken = async () => ({ Contact: { ID: 1 } });
            const headers = { 'x-forwarded-for': '1.2.3.4' };
            await instance.login('u', 'p', UserType.AGENT, 'n', null, 'r', headers);
            expect(capturedHeaders, 'headers must be passed through').to.deep.equal(headers);
        });

    });

    describe('logout', () => {

        it('Should return true on successful delete', async () => {
            const instance = createInstance('test-secret');
            httpStub.delete = async () => undefined;
            const result = await instance.logout('some-token');
            expect(result, 'logout must return true').to.be.true;
        });

        it('Should return true even when delete throws', async () => {
            const instance = createInstance('test-secret');
            httpStub.delete = async () => { throw new Error('fail'); };
            const result = await instance.logout('some-token');
            expect(result, 'logout must return true even on error').to.be.true;
        });

        it('Should call HttpService.delete with session array and token', async () => {
            const instance = createInstance('test-secret');
            let capturedArgs: any[] = [];
            httpStub.delete = async (...args: any[]) => { capturedArgs = args; };
            await instance.logout('my-token');
            expect(capturedArgs[0], 'first arg must be [session]').to.deep.equal(['session']);
            expect(capturedArgs[1], 'second arg must be the token').to.equal('my-token');
        });

        it('Should pass null as third argument to delete', async () => {
            const instance = createInstance('test-secret');
            let capturedArgs: any[] = [];
            httpStub.delete = async (...args: any[]) => { capturedArgs = args; };
            await instance.logout('tok');
            expect(capturedArgs[2], 'third arg must be null').to.be.null;
        });

    });

    describe('getUsageContext', () => {

        it('Should return UserType from decoded backend token', () => {
            const instance = createInstance('test-secret');
            (ConfigurationService as any).getBackendAPIToken = () => 'different';
            const backendToken = jwt.sign({ UserType: 'agent' }, 'some-secret');
            const token = jwt.sign({ userLogin: 'u', backendToken }, 'test-secret');
            const result = instance.getUsageContext(token);
            expect(result, 'must return UserType from decoded backend token').to.equal('agent');
        });

        it('Should return UserType when token matches backend API token directly', () => {
            const instance = createInstance('test-secret');
            const backendToken = jwt.sign({ UserType: 'customer' }, 'some-secret');
            (ConfigurationService as any).getBackendAPIToken = () => backendToken;
            const result = instance.getUsageContext(backendToken);
            expect(result, 'must return UserType from direct backend token').to.equal('customer');
        });

        it('Should return undefined when decoded token has no UserType', () => {
            const instance = createInstance('test-secret');
            (ConfigurationService as any).getBackendAPIToken = () => 'different';
            const backendToken = jwt.sign({ other: 'data' }, 'some-secret');
            const token = jwt.sign({ userLogin: 'u', backendToken }, 'test-secret');
            const result = instance.getUsageContext(token);
            expect(result, 'must return undefined when UserType is missing').to.be.undefined;
        });

    });

    describe('getAuthMethods', () => {

        it('Should return an array of AuthMethod objects', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({
                responseData: {
                    AuthMethods: [
                        { Type: 'password', PreAuth: true, Data: {}, Name: 'Default', MFA: false }
                    ]
                }
            });
            const methods = await instance.getAuthMethods();
            expect(methods, 'must return an array').to.be.an('array');
            expect(methods.length, 'must contain one method').to.equal(1);
            expect(methods[0], 'must be an AuthMethod instance').to.be.instanceOf(AuthMethod);
        });

        it('Should return empty array when responseData is null', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({ responseData: null });
            const methods = await instance.getAuthMethods();
            expect(methods, 'must return empty array for null responseData').to.deep.equal([]);
        });

        it('Should return empty array when AuthMethods is not an array', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({ responseData: { AuthMethods: 'not-array' } });
            const methods = await instance.getAuthMethods();
            expect(methods, 'must return empty array for non-array AuthMethods').to.deep.equal([]);
        });

        it('Should return empty array on HttpService error', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => { throw new Error('fail'); };
            const methods = await instance.getAuthMethods();
            expect(methods, 'must return empty array on error').to.deep.equal([]);
        });

        it('Should map method fields correctly to AuthMethod', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({
                responseData: {
                    AuthMethods: [
                        { Type: 'token', PreAuth: false, Data: { key: 'val' }, Name: 'TokenAuth', MFA: true }
                    ]
                }
            });
            const methods = await instance.getAuthMethods();
            const m = methods[0];
            expect(m.type, 'type must be mapped').to.equal('token');
            expect(m.preAuth, 'preAuth must be mapped').to.be.false;
            expect(m.name, 'name must be mapped').to.equal('TokenAuth');
        });

        it('Should pass UserType parameter to HttpService.get', async () => {
            const instance = createInstance('test-secret');
            let capturedQuery: any;
            httpStub.get = async (_url: string, query: any) => {
                capturedQuery = query;
                return { responseData: { AuthMethods: [] } };
            };
            await instance.getAuthMethods(UserType.CUSTOMER);
            expect(capturedQuery.UserType, 'must pass UserType in query').to.equal(UserType.CUSTOMER);
        });

        it('Should default to UserType.AGENT when no userType provided', async () => {
            const instance = createInstance('test-secret');
            let capturedQuery: any;
            httpStub.get = async (_url: string, query: any) => {
                capturedQuery = query;
                return { responseData: { AuthMethods: [] } };
            };
            await instance.getAuthMethods();
            expect(capturedQuery.UserType, 'must default to AGENT').to.equal(UserType.AGENT);
        });

        it('Should handle multiple auth methods', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({
                responseData: {
                    AuthMethods: [
                        { Type: 'password', PreAuth: true, Data: null, Name: 'PW', MFA: false },
                        { Type: 'token', PreAuth: false, Data: null, Name: 'TK', MFA: true }
                    ]
                }
            });
            const methods = await instance.getAuthMethods();
            expect(methods.length, 'must return two methods').to.equal(2);
            expect(methods[0].name, 'first method name').to.equal('PW');
            expect(methods[1].name, 'second method name').to.equal('TK');
        });

    });

    describe('getAuthMethod', () => {

        it('Should find an auth method by name', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({
                responseData: {
                    AuthMethods: [
                        { Type: 'password', PreAuth: true, Data: null, Name: 'Default', MFA: false },
                        { Type: 'token', PreAuth: false, Data: null, Name: 'TokenAuth', MFA: true }
                    ]
                }
            });
            const method = await instance.getAuthMethod('TokenAuth');
            expect(method, 'must find the method').to.not.be.undefined;
            expect(method!.name, 'name must match').to.equal('TokenAuth');
        });

        it('Should return undefined when method name is not found', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({
                responseData: {
                    AuthMethods: [
                        { Type: 'password', PreAuth: true, Data: null, Name: 'Default', MFA: false }
                    ]
                }
            });
            const method = await instance.getAuthMethod('NonExistent');
            expect(method, 'must return undefined for non-existent name').to.be.undefined;
        });

        it('Should pass userType to getAuthMethods', async () => {
            const instance = createInstance('test-secret');
            let capturedQuery: any;
            httpStub.get = async (_url: string, query: any) => {
                capturedQuery = query;
                return { responseData: { AuthMethods: [] } };
            };
            await instance.getAuthMethod('test', UserType.CUSTOMER);
            expect(capturedQuery.UserType, 'must pass userType through').to.equal(UserType.CUSTOMER);
        });

        it('Should return undefined when methods array is empty', async () => {
            const instance = createInstance('test-secret');
            httpStub.get = async () => ({ responseData: { AuthMethods: [] } });
            const method = await instance.getAuthMethod('anything');
            expect(method, 'must return undefined for empty methods').to.be.undefined;
        });

    });

    describe('createUserPasswordResetRequest', () => {

        it('Should post to auth/password-reset with UserLogin and UserType', async () => {
            const instance = createInstance('test-secret');
            let capturedUrl: string;
            let capturedBody: any;
            httpStub.post = async (url: string, body: any) => {
                capturedUrl = url;
                capturedBody = body;
                return { result: 'ok' };
            };
            await instance.createUserPasswordResetRequest('testuser');
            expect(capturedUrl, 'must post to auth/password-reset').to.equal('auth/password-reset');
            expect(capturedBody.UserLogin, 'must include UserLogin').to.equal('testuser');
            expect(capturedBody.UserType, 'must default to AGENT').to.equal(UserType.AGENT);
        });

        it('Should pass custom userType', async () => {
            const instance = createInstance('test-secret');
            let capturedBody: any;
            httpStub.post = async (_url: string, body: any) => {
                capturedBody = body;
                return {};
            };
            await instance.createUserPasswordResetRequest('user1', UserType.CUSTOMER);
            expect(capturedBody.UserType, 'must use provided userType').to.equal(UserType.CUSTOMER);
        });

        it('Should return the response from HttpService', async () => {
            const instance = createInstance('test-secret');
            httpStub.post = async () => ({ status: 'created' });
            const result = await instance.createUserPasswordResetRequest('user1');
            expect(result, 'must return HttpService response').to.deep.equal({ status: 'created' });
        });

    });

    describe('getUserPasswordResetEnabled', () => {

        it('Should return true when userType is in OneOf list', async () => {
            const instance = createInstance('test-secret');
            httpStub.options = async () => ({
                data: {
                    Methods: {
                        POST: {
                            Parameters: {
                                UserType: {
                                    OneOf: [UserType.AGENT, UserType.CUSTOMER]
                                }
                            }
                        }
                    }
                }
            });
            const result = await instance.getUserPasswordResetEnabled(UserType.AGENT);
            expect(result, 'must return true when userType is in OneOf').to.be.true;
        });

        it('Should return false when userType is not in OneOf list', async () => {
            const instance = createInstance('test-secret');
            httpStub.options = async () => ({
                data: {
                    Methods: {
                        POST: {
                            Parameters: {
                                UserType: {
                                    OneOf: [UserType.CUSTOMER]
                                }
                            }
                        }
                    }
                }
            });
            const result = await instance.getUserPasswordResetEnabled(UserType.AGENT);
            expect(result, 'must return false when userType is not in OneOf').to.be.false;
        });

        it('Should return false on HttpService error', async () => {
            const instance = createInstance('test-secret');
            httpStub.options = async () => { throw new Error('fail'); };
            const result = await instance.getUserPasswordResetEnabled();
            expect(result, 'must return false on error').to.be.false;
        });

        it('Should return false when response is null', async () => {
            const instance = createInstance('test-secret');
            httpStub.options = async () => null;
            const result = await instance.getUserPasswordResetEnabled();
            expect(result, 'must return false for null response').to.be.false;
        });

        it('Should return false when OneOf is empty array', async () => {
            const instance = createInstance('test-secret');
            httpStub.options = async () => ({
                data: {
                    Methods: {
                        POST: {
                            Parameters: {
                                UserType: {
                                    OneOf: []
                                }
                            }
                        }
                    }
                }
            });
            const result = await instance.getUserPasswordResetEnabled(UserType.AGENT);
            expect(result, 'must return false for empty OneOf').to.be.false;
        });

        it('Should default to UserType.AGENT', async () => {
            const instance = createInstance('test-secret');
            httpStub.options = async () => ({
                data: {
                    Methods: {
                        POST: {
                            Parameters: {
                                UserType: {
                                    OneOf: [UserType.AGENT]
                                }
                            }
                        }
                    }
                }
            });
            const result = await instance.getUserPasswordResetEnabled();
            expect(result, 'must default to AGENT and find it').to.be.true;
        });

    });

    describe('sendUserPasswordResetRequestConfirmation', () => {

        it('Should return CONFIRMED when response Code is OK', async () => {
            const instance = createInstance('test-secret');
            httpStub.patch = async () => ({ Code: 'OK' });
            const result = await instance.sendUserPasswordResetRequestConfirmation('reset-tok');
            expect(result, 'must return CONFIRMED for Code OK').to.equal(PasswordResetState.CONFIRMED);
        });

        it('Should return ERROR when response Code is not OK', async () => {
            const instance = createInstance('test-secret');
            httpStub.patch = async () => ({ Code: 'FAILED' });
            const result = await instance.sendUserPasswordResetRequestConfirmation('reset-tok');
            expect(result, 'must return ERROR for non-OK Code').to.equal(PasswordResetState.ERROR);
        });

        it('Should return ERROR when resetToken is falsy', async () => {
            const instance = createInstance('test-secret');
            const result = await instance.sendUserPasswordResetRequestConfirmation('');
            expect(result, 'must return ERROR for empty token').to.equal(PasswordResetState.ERROR);
        });

        it('Should return ERROR when resetToken is null', async () => {
            const instance = createInstance('test-secret');
            const result = await instance.sendUserPasswordResetRequestConfirmation(null as any);
            expect(result, 'must return ERROR for null token').to.equal(PasswordResetState.ERROR);
        });

        it('Should return ERROR when patch throws', async () => {
            const instance = createInstance('test-secret');
            httpStub.patch = async () => { throw new Error('network'); };
            const result = await instance.sendUserPasswordResetRequestConfirmation('tok');
            expect(result, 'must return ERROR on patch failure').to.equal(PasswordResetState.ERROR);
        });

        it('Should call patch with correct URL including resetToken', async () => {
            const instance = createInstance('test-secret');
            let capturedUrl: string;
            httpStub.patch = async (url: string) => {
                capturedUrl = url;
                return { Code: 'OK' };
            };
            await instance.sendUserPasswordResetRequestConfirmation('my-reset-token');
            expect(capturedUrl, 'must include resetToken in URL').to.equal('auth/password-reset/my-reset-token');
        });

        it('Should pass userType in patch body', async () => {
            const instance = createInstance('test-secret');
            let capturedBody: any;
            httpStub.patch = async (_url: string, body: any) => {
                capturedBody = body;
                return { Code: 'OK' };
            };
            await instance.sendUserPasswordResetRequestConfirmation('tok', UserType.CUSTOMER);
            expect(capturedBody.UserType, 'must pass userType in body').to.equal(UserType.CUSTOMER);
        });

    });

    describe('setSessionCookie', () => {

        it('Should set secure to true when x-forwarded-proto is https', () => {
            const req: any = {
                headers: { 'x-forwarded-proto': 'https' },
                protocol: 'http',
                'myapp-session': {
                    set: noopFn,
                    options: noopFn
                }
            };
            let optionsArg: any;
            req['myapp-session'].options = (opts: any) => { optionsArg = opts; };
            AuthenticationService.setSessionCookie(req, 'myapp', 'token123');
            expect(optionsArg.secure, 'secure must be true for https x-forwarded-proto').to.be.true;
        });

        it('Should set secure to true when protocol is https and no x-forwarded-proto', () => {
            const req: any = {
                headers: {},
                protocol: 'https',
                'myapp-session': {
                    set: noopFn,
                    options: noopFn
                }
            };
            let optionsArg: any;
            req['myapp-session'].options = (opts: any) => { optionsArg = opts; };
            AuthenticationService.setSessionCookie(req, 'myapp', 'token123');
            expect(optionsArg.secure, 'secure must be true for https protocol').to.be.true;
        });

        it('Should set secure to false when protocol is http and no x-forwarded-proto', () => {
            const req: any = {
                headers: {},
                protocol: 'http',
                'myapp-session': {
                    set: noopFn,
                    options: noopFn
                }
            };
            let optionsArg: any;
            req['myapp-session'].options = (opts: any) => { optionsArg = opts; };
            AuthenticationService.setSessionCookie(req, 'myapp', 'token123');
            expect(optionsArg.secure, 'secure must be false for http').to.be.false;
        });

        it('Should set secure to false when x-forwarded-proto is http', () => {
            const req: any = {
                headers: { 'x-forwarded-proto': 'http' },
                protocol: 'https',
                'myapp-session': {
                    set: noopFn,
                    options: noopFn
                }
            };
            let optionsArg: any;
            req['myapp-session'].options = (opts: any) => { optionsArg = opts; };
            AuthenticationService.setSessionCookie(req, 'myapp', 'token123');
            expect(optionsArg.secure, 'secure must be false when x-forwarded-proto is http').to.be.false;
        });

        it('Should call set with session key and token value', () => {
            const req: any = {
                headers: {},
                protocol: 'http',
                'app-session': {
                    set: noopFn,
                    options: noopFn
                }
            };
            let setArgs: any[] = [];
            req['app-session'].set = (...args: any[]) => { setArgs = args; };
            AuthenticationService.setSessionCookie(req, 'app', 'my-token');
            expect(setArgs[0], 'first arg must be session').to.equal('session');
            expect(setArgs[1], 'second arg must be the token').to.equal('my-token');
        });

        it('Should use the application name to construct the session property key', () => {
            const req: any = {
                headers: {},
                protocol: 'http',
                'customapp-session': {
                    set: noopFn,
                    options: noopFn
                }
            };
            let setCalled = false;
            req['customapp-session'].set = () => { setCalled = true; };
            AuthenticationService.setSessionCookie(req, 'customapp', 'tok');
            expect(setCalled, 'must use application-specific session property').to.be.true;
        });

    });

    describe('deleteSessionCookie', () => {

        it('Should call delete on the session cookie', () => {
            const req: any = {
                'myapp-session': {
                    delete: noopFn
                }
            };
            let deleteCalled = false;
            req['myapp-session'].delete = () => { deleteCalled = true; };
            AuthenticationService.deleteSessionCookie(req, 'myapp');
            expect(deleteCalled, 'must call delete on session cookie').to.be.true;
        });

        it('Should use the application name to construct the session property key', () => {
            const req: any = {
                'otherapp-session': {
                    delete: noopFn
                }
            };
            let deleteCalled = false;
            req['otherapp-session'].delete = () => { deleteCalled = true; };
            AuthenticationService.deleteSessionCookie(req, 'otherapp');
            expect(deleteCalled, 'must use application-specific session property').to.be.true;
        });

    });

    describe('handleBackendNotification (via registered listener)', () => {

        it('Should delete cache keys when SysConfigOption event matches USER_PASSWORD_RESET_ENABLED', async () => {
            const instance = createInstance('test-secret');
            let deletedKeys: string | null = null;
            cacheStub.deleteKeys = async (key: string) => { deletedKeys = key; };

            const events = [
                { Namespace: 'SysConfigOption', ObjectID: SysConfigKey.USER_PASSWORD_RESET_ENABLED }
            ] as any[];

            await registeredListener!(events);
            expect(deletedKeys, 'must delete OPTION_COLLECTION keys').to.equal('OPTION_COLLECTION');
        });

        it('Should not delete cache keys when no SysConfigOption events', async () => {
            const instance = createInstance('test-secret');
            let deletedKeys: string | null = null;
            cacheStub.deleteKeys = async (key: string) => { deletedKeys = key; };

            const events = [
                { Namespace: 'OtherNamespace', ObjectID: SysConfigKey.USER_PASSWORD_RESET_ENABLED }
            ] as any[];

            await registeredListener!(events);
            expect(deletedKeys, 'must not delete keys for non-SysConfigOption events').to.be.null;
        });

        it('Should not delete cache keys when ObjectID does not match', async () => {
            const instance = createInstance('test-secret');
            let deletedKeys: string | null = null;
            cacheStub.deleteKeys = async (key: string) => { deletedKeys = key; };

            const events = [
                { Namespace: 'SysConfigOption', ObjectID: 'SomeOtherKey' }
            ] as any[];

            await registeredListener!(events);
            expect(deletedKeys, 'must not delete keys for non-matching ObjectID').to.be.null;
        });

        it('Should handle null events gracefully', async () => {
            const instance = createInstance('test-secret');
            let deletedKeys: string | null = null;
            cacheStub.deleteKeys = async (key: string) => { deletedKeys = key; };

            await registeredListener!(null as any);
            expect(deletedKeys, 'must not delete keys for null events').to.be.null;
        });

        it('Should handle empty events array', async () => {
            const instance = createInstance('test-secret');
            let deletedKeys: string | null = null;
            cacheStub.deleteKeys = async (key: string) => { deletedKeys = key; };

            await registeredListener!([]);
            expect(deletedKeys, 'must not delete keys for empty events').to.be.null;
        });

        it('Should delete cache keys when multiple events include a matching one', async () => {
            const instance = createInstance('test-secret');
            let deletedKeys: string | null = null;
            cacheStub.deleteKeys = async (key: string) => { deletedKeys = key; };

            const events = [
                { Namespace: 'Other', ObjectID: 'x' },
                { Namespace: 'SysConfigOption', ObjectID: SysConfigKey.USER_PASSWORD_RESET_ENABLED },
                { Namespace: 'SysConfigOption', ObjectID: 'other' }
            ] as any[];

            await registeredListener!(events);
            expect(deletedKeys, 'must delete keys when one event matches').to.equal('OPTION_COLLECTION');
        });

    });

});
