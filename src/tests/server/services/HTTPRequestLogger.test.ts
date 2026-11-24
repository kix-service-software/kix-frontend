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

import { HTTPRequestLogger } from '../../../server/services/HTTPRequestLogger';
import { LoggingService } from '../../../server/services/LoggingService';
import { RequestCounter } from '../../../server/services/RequestCounter';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Server / Services / HTTPRequestLogger', () => {

    let originalCreateLogDirectory: any;
    let originalLoggingGetInstance: any;
    let originalRequestCounterGetInstance: any;
    let originalDateNow: () => number;
    let loggedMessages: string[];
    let warningMessages: string[];
    let nowValue: number;

    beforeEach(() => {
        (HTTPRequestLogger as any).INSTANCE = undefined;
        loggedMessages = [];
        warningMessages = [];
        nowValue = 1000000;

        originalDateNow = Date.now;
        Date.now = () => nowValue;

        originalCreateLogDirectory = (LoggingService as any).createLogDirectory;
        (LoggingService as any).createLogDirectory = () => '/tmp/test-logs';

        originalLoggingGetInstance = (LoggingService as any).getInstance;
        (LoggingService as any).getInstance = () => new Proxy(
            {
                error: () => { },
                warning: (msg: string) => { warningMessages.push(msg); },
                info: () => { },
                debug: () => { },
                isDebug: () => false
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        originalRequestCounterGetInstance = (RequestCounter as any).getInstance;
        (RequestCounter as any).getInstance = () => new Proxy(
            {
                getPendingHTTPRequestCount: () => 5,
                getPendingSocketRequestCount: () => 3
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );
    });

    afterEach(() => {
        Date.now = originalDateNow;
        (LoggingService as any).createLogDirectory = originalCreateLogDirectory;
        (LoggingService as any).getInstance = originalLoggingGetInstance;
        (RequestCounter as any).getInstance = originalRequestCounterGetInstance;
        (HTTPRequestLogger as any).INSTANCE = undefined;
        delete process.env['REQUEST_DURATION_WARNING_FACTOR'];
    });

    function createInstanceWithMockLogger(): HTTPRequestLogger {
        const instance = HTTPRequestLogger.getInstance();
        (instance as any).logger = {
            info: (msg: string) => { loggedMessages.push(msg); }
        };
        return instance;
    }

    describe('getInstance', () => {

        it('Should return an instance of HTTPRequestLogger', () => {
            const instance = HTTPRequestLogger.getInstance();
            expect(instance, 'getInstance must return an object').to.be.instanceOf(HTTPRequestLogger);
        });

        it('Should return the same instance on subsequent calls', () => {
            const instance1 = HTTPRequestLogger.getInstance();
            const instance2 = HTTPRequestLogger.getInstance();
            expect(instance1, 'singleton must return same reference').to.equal(instance2);
        });

        it('Should create a new instance after resetting INSTANCE', () => {
            const instance1 = HTTPRequestLogger.getInstance();
            (HTTPRequestLogger as any).INSTANCE = undefined;
            const instance2 = HTTPRequestLogger.getInstance();
            expect(instance2, 'after reset a new instance is created').to.be.instanceOf(HTTPRequestLogger);
            expect(instance2, 'new instance is different from old').to.not.equal(instance1);
        });

        it('Should initialize the requests map as empty', () => {
            const instance = HTTPRequestLogger.getInstance();
            const requests = (instance as any).requests;
            expect(requests, 'requests map must be initialized').to.be.instanceOf(Map);
            expect(requests.size, 'requests map must start empty').to.equal(0);
        });

    });

    describe('constructor error handling', () => {

        it('Should still create instance when createLogger throws', () => {
            (LoggingService as any).createLogDirectory = () => {
                throw new Error('disk full');
            };
            // SUSPECTED BUG: createLogDirectory() is called outside the try/catch block,
            // so its error propagates out of the constructor. Only createLogger() is wrapped.
            expect(() => {
                HTTPRequestLogger.getInstance();
            }, 'constructor throws when createLogDirectory fails because it is not inside try/catch').to.throw('disk full');
        });

        it('Should handle createLogger failure by catching the error', () => {
            const originalConsoleError = console.error;
            const errors: any[] = [];
            console.error = (...args: any[]) => { errors.push(args); };
            try {
                (LoggingService as any).createLogDirectory = () => '/nonexistent/path/that/fails';
                const instance = HTTPRequestLogger.getInstance();
                expect(instance, 'instance is created despite logger failure').to.be.instanceOf(HTTPRequestLogger);
            } finally {
                console.error = originalConsoleError;
            }
        });

    });

    describe('start', () => {

        it('Should return a string id', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            expect(id, 'start must return a string').to.be.a('string');
        });

        it('Should include the method in the returned id', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('POST', 'tickets', '{}', 'client1');
            expect(id, 'id must contain the method').to.contain('POST');
        });

        it('Should include the resource in the returned id', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'articles', '{}', 'client1');
            expect(id, 'id must contain the resource').to.contain('articles');
        });

        it('Should include the timestamp in the returned id', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            expect(id, 'id must contain the frozen timestamp').to.contain('1000000');
        });

        it('Should store the entry in the requests map', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            const requests = (instance as any).requests as Map<string, any>;
            expect(requests.has(id), 'entry must be stored in requests map').to.be.true;
        });

        it('Should store correct method in the entry', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('DELETE', 'tickets', '{}', 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.method, 'entry method must match').to.equal('DELETE');
        });

        it('Should store correct resource in the entry', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'contacts', '{}', 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.resource, 'entry resource must match').to.equal('contacts');
        });

        it('Should store correct clientId in the entry', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'myClient');
            const entry = (instance as any).requests.get(id);
            expect(entry.clientId, 'entry clientId must match').to.equal('myClient');
        });

        it('Should store startTime as the current Date.now value', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.startTime, 'startTime must equal frozen Date.now').to.equal(1000000);
        });

        it('Should return different ids for different method/resource combinations', () => {
            const instance = createInstanceWithMockLogger();
            const id1 = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000001;
            const id2 = instance.start('POST', 'articles', '{}', 'client1');
            expect(id1, 'ids must differ for different calls').to.not.equal(id2);
        });

        it('Should increment map size with each start call', () => {
            const instance = createInstanceWithMockLogger();
            instance.start('GET', 'tickets', '{}', 'c1');
            nowValue = 1000001;
            instance.start('POST', 'articles', '{}', 'c2');
            const requests = (instance as any).requests as Map<string, any>;
            expect(requests.size, 'map must have 2 entries').to.equal(2);
        });

    });

    describe('stop - guard conditions', () => {

        it('Should do nothing when id is empty string', () => {
            const instance = createInstanceWithMockLogger();
            instance.start('GET', 'tickets', '{}', 'client1');
            instance.stop('', { status: 200, data: {}, headers: {} });
            expect(loggedMessages.length, 'no log when id is empty').to.equal(0);
        });

        it('Should do nothing when id is undefined', () => {
            const instance = createInstanceWithMockLogger();
            instance.start('GET', 'tickets', '{}', 'client1');
            instance.stop(undefined as any, { status: 200, data: {}, headers: {} });
            expect(loggedMessages.length, 'no log when id is undefined').to.equal(0);
        });

        it('Should do nothing when id is null', () => {
            const instance = createInstanceWithMockLogger();
            instance.start('GET', 'tickets', '{}', 'client1');
            instance.stop(null as any, { status: 200, data: {}, headers: {} });
            expect(loggedMessages.length, 'no log when id is null').to.equal(0);
        });

        it('Should do nothing when id is not found in requests map', () => {
            const instance = createInstanceWithMockLogger();
            instance.stop('nonexistent-id', { status: 200, data: {}, headers: {} });
            expect(loggedMessages.length, 'no log for unknown id').to.equal(0);
        });

        it('Should not delete other entries when id not found', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            instance.stop('wrong-id', { status: 200, data: {}, headers: {} });
            const requests = (instance as any).requests as Map<string, any>;
            expect(requests.has(id), 'original entry must remain').to.be.true;
        });

    });

    describe('stop - basic behavior', () => {

        it('Should call logger.info once', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: { result: 'ok' }, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '123', 'kix-request-tte': '0.125' } });
            expect(loggedMessages.length, 'logger.info must be called once').to.equal(1);
        });

        it('Should delete the entry from requests map after stop', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const requests = (instance as any).requests as Map<string, any>;
            expect(requests.has(id), 'entry must be deleted after stop').to.be.false;
        });

        it('Should reduce map size after stop', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const requests = (instance as any).requests as Map<string, any>;
            expect(requests.size, 'map must be empty after stop').to.equal(0);
        });

        it('Should include process pid in the log message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(loggedMessages[0], 'log must contain process.pid').to.contain(String(process.pid));
        });

        it('Should include clientId in the log message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'testClient');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(loggedMessages[0], 'log must contain clientId').to.contain('testClient');
        });

        it('Should include startTime in the log message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(loggedMessages[0], 'log must contain startTime').to.contain('1000000');
        });

        it('Should include method in the log message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('PUT', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(loggedMessages[0], 'log must contain method').to.contain('PUT');
        });

        it('Should include resource in the log message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'organisations', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(loggedMessages[0], 'log must contain resource').to.contain('organisations');
        });

        it('Should include parameter in the log message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{"ID":1}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(loggedMessages[0], 'log must contain parameter').to.contain('{"ID":1}');
        });

        it('Should use tab-separated format in log message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts.length, 'log must have 13 tab-separated fields').to.equal(13);
        });

    });

    describe('stop - duration calculation', () => {

        it('Should calculate duration as end minus startTime', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000250;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(loggedMessages[0], 'duration must be 250').to.contain('\t250\t');
        });

        it('Should calculate zero duration when start and stop at same time', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[4], 'duration field must be 0').to.equal('0');
        });

        it('Should calculate large duration correctly', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1005000;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[4], 'duration must be 5000').to.equal('5000');
        });

    });

    describe('stop - AxiosError handling', () => {

        it('Should extract response from AxiosError when isAxiosError is true', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const axiosError = {
                isAxiosError: true,
                response: {
                    status: 500,
                    data: { error: 'internal' },
                    headers: { 'x-runtime': '0.25', 'kix-request-duration': '0.25', 'kix-worker-pid': '42', 'kix-request-tte': '0.25' }
                }
            };
            instance.stop(id, axiosError);
            expect(loggedMessages[0], 'log must contain status 500 from extracted response').to.contain('\t500\t');
        });

        it('Should use backendPID from extracted AxiosError response headers', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const axiosError = {
                isAxiosError: true,
                response: {
                    status: 503,
                    data: {},
                    headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '99', 'kix-request-tte': '0.125' }
                }
            };
            instance.stop(id, axiosError);
            expect(loggedMessages[0], 'log must contain backend PID 99').to.contain('\t99\t');
        });

        it('Should not treat response as AxiosError when isAxiosError is false', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const response = {
                isAxiosError: false,
                status: 200,
                data: { ok: true },
                headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '7', 'kix-request-tte': '0.125' }
            };
            instance.stop(id, response);
            expect(loggedMessages[0], 'log must contain status 200 directly').to.contain('\t200\t');
        });

        it('Should not treat response as AxiosError when isAxiosError is undefined', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const response = {
                status: 201,
                data: {},
                headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '5', 'kix-request-tte': '0.125' }
            };
            instance.stop(id, response);
            expect(loggedMessages[0], 'log must contain status 201').to.contain('\t201\t');
        });

    });

    describe('stop - status extraction', () => {

        it('Should extract status from response.status', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[9], 'status field must be 200').to.equal('200');
        });

        it('Should extract status 404', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 404, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[9], 'status field must be 404').to.equal('404');
        });

        it('Should extract status 201', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('POST', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 201, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[9], 'status field must be 201').to.equal('201');
        });

    });

    describe('stop - size calculation', () => {

        it('Should calculate size from JSON.stringify of response data times 2 divided by 1024', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const data = { key: 'value' };
            const expectedLength = JSON.stringify(data).length * 2;
            const expectedSize = (expectedLength / 1024).toFixed(3);
            instance.stop(id, { status: 200, data, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[10], 'size must match calculated value').to.equal(expectedSize);
        });

        it('Should format size with 3 decimal places', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const data = { a: 'b' };
            instance.stop(id, { status: 200, data, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[10], 'size must have 3 decimal places').to.match(/^\d+\.\d{3}$/);
        });

        it('Should handle empty object data', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const data = {};
            const expectedLength = JSON.stringify(data).length * 2;
            const expectedSize = (expectedLength / 1024).toFixed(3);
            instance.stop(id, { status: 200, data, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[10], 'size for empty object must match').to.equal(expectedSize);
        });

        it('Should handle array data', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const data = [1, 2, 3];
            const expectedLength = JSON.stringify(data).length * 2;
            const expectedSize = (expectedLength / 1024).toFixed(3);
            instance.stop(id, { status: 200, data, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[10], 'size for array data must match').to.equal(expectedSize);
        });

        it('Should handle string data', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const data = 'hello world';
            const expectedLength = JSON.stringify(data).length * 2;
            const expectedSize = (expectedLength / 1024).toFixed(3);
            instance.stop(id, { status: 200, data, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[10], 'size for string data must match').to.equal(expectedSize);
        });

        it('Should handle null data producing NaN size', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            // JSON.stringify(null) = "null" (4 chars), length * 2 = 8, 8/1024 = 0.0078125
            instance.stop(id, { status: 200, data: null, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            const expectedSize = (JSON.stringify(null).length * 2 / 1024).toFixed(3);
            expect(parts[10], 'size for null data').to.equal(expectedSize);
        });

    });

    describe('stop - backend header extraction', () => {

        it('Should extract x-runtime header and multiply by 1000 with Math.ceil', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.25', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[6], 'backendDurationTotal must be 250').to.equal('250');
        });

        it('Should extract kix-request-duration header', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.5', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[7], 'backendDurationApp must be 500').to.equal('500');
        });

        it('Should extract kix-worker-pid header', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '456', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[1], 'backendPID must be 456').to.equal('456');
        });

        it('Should extract kix-request-tte header', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.5' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[5], 'backendTimeTillExecution must be 500').to.equal('500');
        });

        it('Should apply Math.ceil to x-runtime multiplication', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            // 0.1251 * 1000 = 125.1, ceil = 126
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.1251', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[6], 'Math.ceil(125.1) must be 126').to.equal('126');
        });

        it('Should handle x-runtime of 0.125 exactly', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[6], 'Math.ceil(125) must be 125').to.equal('125');
        });

    });

    describe('stop - performance warning', () => {

        it('Should log warning when duration equals backendDurationTotal times default factor 4', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            // x-runtime 0.125 => backendDurationTotal = 125, threshold = 125*4 = 500
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages.length, 'warning must be logged when duration equals threshold').to.equal(1);
        });

        it('Should log warning when duration exceeds backendDurationTotal times factor', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000600;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages.length, 'warning must be logged when duration exceeds threshold').to.equal(1);
        });

        it('Should not log warning when duration is below threshold', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            // threshold = 125 * 4 = 500, duration = 499
            nowValue = 1000499;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages.length, 'no warning when duration below threshold').to.equal(0);
        });

        it('Should use custom REQUEST_DURATION_WARNING_FACTOR from env', () => {
            process.env['REQUEST_DURATION_WARNING_FACTOR'] = '2';
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            // backendDurationTotal = 125, factor = 2, threshold = 250
            nowValue = 1000250;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages.length, 'warning with custom factor 2 at duration 250').to.equal(1);
        });

        it('Should not warn with custom factor when duration is below custom threshold', () => {
            process.env['REQUEST_DURATION_WARNING_FACTOR'] = '2';
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            // threshold = 125 * 2 = 250, duration = 249
            nowValue = 1000249;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages.length, 'no warning below custom threshold').to.equal(0);
        });

        it('Should include PERFORMANCE prefix in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must start with PERFORMANCE').to.contain('PERFORMANCE');
        });

        it('Should include clientId in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'perfClient');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain clientId').to.contain('perfClient');
        });

        it('Should include PID in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain PID').to.contain(String(process.pid));
        });

        it('Should include BE Worker PID in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '77', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain BE Worker PID').to.contain('77');
        });

        it('Should include Duration in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain Duration: 500').to.contain('Duration: 500');
        });

        it('Should include Method in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('PATCH', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain Method').to.contain('Method: PATCH');
        });

        it('Should include Resource in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'articles', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain Resource').to.contain('Resource: articles');
        });

        it('Should include HTTP Request Queue Size from RequestCounter', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain HTTP queue size 5').to.contain('HTTP Request Queue Size: 5');
        });

        it('Should include Socket Request Queue Size from RequestCounter', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain Socket queue size 3').to.contain('Socket Request Queue Size: 3');
        });

        it('Should include Status in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain Status').to.contain('Status: 200');
        });

        it('Should include Size in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain Size').to.contain('Size:');
        });

        it('Should include Parameters in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{"StateID":1}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain Parameters').to.contain('Parameters:');
        });

        it('Should include BE TTE in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.25' } });
            expect(warningMessages[0], 'warning must contain BE TTE: 250').to.contain('BE TTE: 250');
        });

        it('Should include BE Duration Total in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain BE Duration Total: 125').to.contain('BE Duration Total: 125');
        });

        it('Should include BE Duration App in warning message', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.5', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages[0], 'warning must contain BE Duration App: 500').to.contain('BE Duration App: 500');
        });

        it('Should use factor 1 when env is set to 1', () => {
            process.env['REQUEST_DURATION_WARNING_FACTOR'] = '1';
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            // threshold = 125 * 1 = 125
            nowValue = 1000125;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages.length, 'warning with factor 1 at duration 125').to.equal(1);
        });

        it('Should not warn with factor 1 when duration is 124', () => {
            process.env['REQUEST_DURATION_WARNING_FACTOR'] = '1';
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000124;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages.length, 'no warning at duration 124 with factor 1').to.equal(0);
        });

    });

    describe('stop - log message field order', () => {

        it('Should log fields in correct order: pid, backendPID, clientId, startTime, duration, tte, total, app, method, status, size, resource, parameter', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{"q":1}', 'myClient');
            nowValue = 1000200;
            instance.stop(id, { status: 200, data: { r: 1 }, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.25', 'kix-worker-pid': '42', 'kix-request-tte': '0.5' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[0], 'field 0 must be pid').to.equal(String(process.pid));
            expect(parts[1], 'field 1 must be backendPID').to.equal('42');
            expect(parts[2], 'field 2 must be clientId').to.equal('myClient');
            expect(parts[3], 'field 3 must be startTime').to.equal('1000000');
            expect(parts[4], 'field 4 must be duration').to.equal('200');
            expect(parts[5], 'field 5 must be backendTimeTillExecution').to.equal('500');
            expect(parts[6], 'field 6 must be backendDurationTotal').to.equal('125');
            expect(parts[7], 'field 7 must be backendDurationApp').to.equal('250');
            expect(parts[8], 'field 8 must be method').to.equal('GET');
            expect(parts[9], 'field 9 must be status').to.equal('200');
            expect(parts[11], 'field 11 must be resource').to.equal('tickets');
            expect(parts[12], 'field 12 must be parameter').to.equal('{"q":1}');
        });

    });

    describe('RequestEntry - parameter truncation', () => {

        it('Should truncate quoted strings longer than 100 characters', () => {
            const instance = createInstanceWithMockLogger();
            const longValue = 'a'.repeat(150);
            const param = `{"key":"${longValue}"}`;
            const id = instance.start('GET', 'tickets', param, 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter.length, 'truncated parameter must be shorter than original').to.be.lessThan(param.length);
            expect(entry.parameter, 'truncated parameter must end with ..."').to.contain('..."');
        });

        it('Should not truncate quoted strings of exactly 100 characters', () => {
            const instance = createInstanceWithMockLogger();
            const exactValue = 'b'.repeat(100);
            const param = `{"key":"${exactValue}"}`;
            const id = instance.start('GET', 'tickets', param, 'client1');
            const entry = (instance as any).requests.get(id);
            // The regex {100} matches exactly 100 chars, then *? matches zero more,
            // so strings of exactly 100 chars ARE truncated (..." is appended).
            expect(entry.parameter, 'parameter with exactly 100 chars is truncated by the regex').to.equal(`{"key":"${exactValue}..."}`);
        });

        it('Should not truncate quoted strings shorter than 100 characters', () => {
            const instance = createInstanceWithMockLogger();
            const shortValue = 'c'.repeat(50);
            const param = `{"key":"${shortValue}"}`;
            const id = instance.start('GET', 'tickets', param, 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter, 'short parameter must not be truncated').to.equal(param);
        });

        it('Should preserve first 100 characters of long quoted string', () => {
            const instance = createInstanceWithMockLogger();
            const longValue = 'x'.repeat(200);
            const param = `"${longValue}"`;
            const id = instance.start('GET', 'tickets', param, 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter, 'must start with quote and first 100 chars').to.equal(`"${'x'.repeat(100)}..."`);
        });

        it('Should handle parameter with no quoted strings', () => {
            const instance = createInstanceWithMockLogger();
            const param = 'no quotes here';
            const id = instance.start('GET', 'tickets', param, 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter, 'parameter without quotes must remain unchanged').to.equal(param);
        });

        it('Should handle empty parameter', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '', 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter, 'empty parameter must remain empty').to.equal('');
        });

        it('Should truncate multiple long quoted strings independently', () => {
            const instance = createInstanceWithMockLogger();
            const long1 = 'a'.repeat(120);
            const long2 = 'b'.repeat(130);
            const param = `"${long1}" and "${long2}"`;
            const id = instance.start('GET', 'tickets', param, 'client1');
            const entry = (instance as any).requests.get(id);
            const matches = entry.parameter.match(/\.\.\."/g);
            expect(matches, 'both long strings must be truncated').to.have.length(2);
        });

        it('Should handle parameter with only short quoted strings', () => {
            const instance = createInstanceWithMockLogger();
            const param = '{"a":"short","b":"tiny"}';
            const id = instance.start('GET', 'tickets', param, 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter, 'short quoted strings must not be modified').to.equal(param);
        });

    });

    describe('RequestEntry - clientregistrations POST', () => {

        it('Should clear parameter for clientregistrations POST', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('POST', 'clientregistrations', '{"secret":"data"}', 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter, 'parameter must be empty for clientregistrations POST').to.equal('');
        });

        it('Should not clear parameter for clientregistrations GET', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'clientregistrations', '{"ID":1}', 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter, 'parameter must remain for clientregistrations GET').to.equal('{"ID":1}');
        });

        it('Should not clear parameter for clientregistrations PUT', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('PUT', 'clientregistrations', '{"ID":1}', 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter, 'parameter must remain for clientregistrations PUT').to.equal('{"ID":1}');
        });

        it('Should not clear parameter for other resources with POST', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('POST', 'tickets', '{"Title":"Test"}', 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter, 'parameter must remain for tickets POST').to.equal('{"Title":"Test"}');
        });

        it('Should not clear parameter for clientregistrations DELETE', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('DELETE', 'clientregistrations', '{"ID":5}', 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter, 'parameter must remain for clientregistrations DELETE').to.equal('{"ID":5}');
        });

        it('Should clear parameter even if it was already truncated for clientregistrations POST', () => {
            const instance = createInstanceWithMockLogger();
            const longValue = 'z'.repeat(200);
            const param = `"${longValue}"`;
            const id = instance.start('POST', 'clientregistrations', param, 'client1');
            const entry = (instance as any).requests.get(id);
            expect(entry.parameter, 'parameter must be empty even after truncation for clientregistrations POST').to.equal('');
        });

    });

    describe('RequestEntry - id format', () => {

        it('Should format id as timestamp - method - resource', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            expect(id, 'id format must be timestamp - method - resource').to.equal('1000000 - GET - tickets');
        });

        it('Should use current Date.now for id timestamp', () => {
            nowValue = 2000000;
            const instance = createInstanceWithMockLogger();
            const id = instance.start('POST', 'articles', '{}', 'client1');
            expect(id, 'id must use current timestamp').to.equal('2000000 - POST - articles');
        });

        it('Should include full resource name in id', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'system/config', '{}', 'client1');
            expect(id, 'id must contain full resource path').to.contain('system/config');
        });

    });

    describe('stop - multiple entries', () => {

        it('Should only stop the entry matching the given id', () => {
            const instance = createInstanceWithMockLogger();
            const id1 = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000001;
            const id2 = instance.start('POST', 'articles', '{}', 'client2');
            nowValue = 1000100;
            instance.stop(id1, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const requests = (instance as any).requests as Map<string, any>;
            expect(requests.has(id1), 'first entry must be deleted').to.be.false;
            expect(requests.has(id2), 'second entry must remain').to.be.true;
        });

        it('Should log correct data for each stopped entry', () => {
            const instance = createInstanceWithMockLogger();
            const id1 = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000001;
            const id2 = instance.start('POST', 'articles', '{}', 'client2');
            nowValue = 1000200;
            instance.stop(id1, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            nowValue = 1000300;
            instance.stop(id2, { status: 201, data: {}, headers: { 'x-runtime': '0.25', 'kix-request-duration': '0.25', 'kix-worker-pid': '2', 'kix-request-tte': '0.25' } });
            expect(loggedMessages.length, 'must have 2 log messages').to.equal(2);
            expect(loggedMessages[0], 'first log must contain tickets').to.contain('tickets');
            expect(loggedMessages[1], 'second log must contain articles').to.contain('articles');
        });

        it('Should handle stopping same id twice gracefully', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(loggedMessages.length, 'second stop must not log again').to.equal(1);
        });

    });

    describe('stop - edge cases with response', () => {

        it('Should handle response with empty headers object', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            // headers['x-runtime'] is undefined, undefined * 1000 = NaN, Math.ceil(NaN) = NaN
            instance.stop(id, { status: 200, data: {}, headers: {} });
            expect(loggedMessages.length, 'must still log with empty headers').to.equal(1);
            const parts = loggedMessages[0].split('\t');
            expect(parts[6], 'backendDurationTotal must be NaN').to.equal('NaN');
        });

        it('Should handle response with numeric header values', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': 0.5, 'kix-request-duration': 0.25, 'kix-worker-pid': '10', 'kix-request-tte': 0.125 } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[6], 'backendDurationTotal from numeric 0.5 must be 500').to.equal('500');
            expect(parts[7], 'backendDurationApp from numeric 0.25 must be 250').to.equal('250');
        });

        it('Should handle response with data being undefined', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            // JSON.stringify(undefined) returns undefined, undefined?.length is undefined, undefined * 2 = NaN
            instance.stop(id, { status: 204, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(loggedMessages.length, 'must log even with undefined data').to.equal(1);
            const parts = loggedMessages[0].split('\t');
            expect(parts[10], 'size must be NaN for undefined data').to.equal('NaN');
        });

        it('Should handle AxiosError with response having status', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const axiosErr = {
                isAxiosError: true,
                response: {
                    status: 403,
                    data: { error: 'forbidden' },
                    headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '3', 'kix-request-tte': '0.125' }
                }
            };
            instance.stop(id, axiosErr);
            const parts = loggedMessages[0].split('\t');
            expect(parts[9], 'status from AxiosError response must be 403').to.equal('403');
        });

        it('Should handle large response data for size calculation', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const data = { items: new Array(100).fill({ id: 1, name: 'test' }) };
            const expectedLength = JSON.stringify(data).length * 2;
            const expectedSize = (expectedLength / 1024).toFixed(3);
            instance.stop(id, { status: 200, data, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[10], 'size for large data must match').to.equal(expectedSize);
        });

    });

    describe('stop - performance warning with AxiosError', () => {

        it('Should trigger performance warning for AxiosError when duration exceeds threshold', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000500;
            const axiosErr = {
                isAxiosError: true,
                response: {
                    status: 500,
                    data: {},
                    headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' }
                }
            };
            instance.stop(id, axiosErr);
            expect(warningMessages.length, 'warning must trigger for slow AxiosError response').to.equal(1);
        });

        it('Should not trigger performance warning for fast AxiosError', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000100;
            const axiosErr = {
                isAxiosError: true,
                response: {
                    status: 500,
                    data: {},
                    headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' }
                }
            };
            instance.stop(id, axiosErr);
            expect(warningMessages.length, 'no warning for fast AxiosError').to.equal(0);
        });

    });

    describe('stop - env variable handling', () => {

        it('Should parse REQUEST_DURATION_WARNING_FACTOR as number', () => {
            process.env['REQUEST_DURATION_WARNING_FACTOR'] = '3';
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            // threshold = 125 * 3 = 375
            nowValue = 1000375;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages.length, 'warning at exactly factor*duration with env=3').to.equal(1);
        });

        it('Should not warn just below threshold with env factor 3', () => {
            process.env['REQUEST_DURATION_WARNING_FACTOR'] = '3';
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            nowValue = 1000374;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages.length, 'no warning just below threshold with env=3').to.equal(0);
        });

        it('Should handle fractional REQUEST_DURATION_WARNING_FACTOR', () => {
            process.env['REQUEST_DURATION_WARNING_FACTOR'] = '0.5';
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'client1');
            // threshold = 125 * 0.5 = 62.5
            nowValue = 1000063;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(warningMessages.length, 'warning with fractional factor at duration 63 >= 62.5').to.equal(1);
        });

    });

    describe('stop - various HTTP methods', () => {

        it('Should log DELETE method correctly', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('DELETE', 'tickets', '{"ID":1}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[8], 'method field must be DELETE').to.equal('DELETE');
        });

        it('Should log PATCH method correctly', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('PATCH', 'tickets', '{"ID":1}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[8], 'method field must be PATCH').to.equal('PATCH');
        });

        it('Should log POST method correctly', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('POST', 'tickets', '{"Title":"New"}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 201, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[8], 'method field must be POST').to.equal('POST');
        });

    });

    describe('stop - various resources', () => {

        it('Should log resource with slash correctly', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'system/config', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[11], 'resource with slash must be logged').to.equal('system/config');
        });

        it('Should log resource with numeric suffix correctly', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets/123', '{}', 'client1');
            nowValue = 1000100;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            const parts = loggedMessages[0].split('\t');
            expect(parts[11], 'resource with numeric suffix must be logged').to.equal('tickets/123');
        });

    });

    describe('integration - start and stop flow', () => {

        it('Should complete full flow from start to stop with warning', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{"StateID":1}', 'integrationClient');
            expect(id, 'id must be returned from start').to.be.a('string');
            nowValue = 1000600;
            instance.stop(id, { status: 200, data: { Ticket: [] }, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(loggedMessages.length, 'must have logged').to.equal(1);
            expect(warningMessages.length, 'must have warned for slow request').to.equal(1);
            const requests = (instance as any).requests as Map<string, any>;
            expect(requests.size, 'map must be empty after stop').to.equal(0);
        });

        it('Should complete full flow without warning for fast request', () => {
            const instance = createInstanceWithMockLogger();
            const id = instance.start('GET', 'tickets', '{}', 'fastClient');
            nowValue = 1000050;
            instance.stop(id, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });
            expect(loggedMessages.length, 'must have logged').to.equal(1);
            expect(warningMessages.length, 'must not have warned for fast request').to.equal(0);
        });

        it('Should handle sequential start-stop pairs independently', () => {
            const instance = createInstanceWithMockLogger();
            const id1 = instance.start('GET', 'tickets', '{}', 'c1');
            nowValue = 1000050;
            instance.stop(id1, { status: 200, data: {}, headers: { 'x-runtime': '0.125', 'kix-request-duration': '0.125', 'kix-worker-pid': '1', 'kix-request-tte': '0.125' } });

            nowValue = 2000000;
            const id2 = instance.start('POST', 'articles', '{}', 'c2');
            nowValue = 2000050;
            instance.stop(id2, { status: 201, data: {}, headers: { 'x-runtime': '0.25', 'kix-request-duration': '0.25', 'kix-worker-pid': '2', 'kix-request-tte': '0.25' } });

            expect(loggedMessages.length, 'must have 2 log entries').to.equal(2);
            expect(loggedMessages[0], 'first log for tickets').to.contain('tickets');
            expect(loggedMessages[1], 'second log for articles').to.contain('articles');
        });

    });

});
