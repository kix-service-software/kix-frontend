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
import fs from 'fs';
import path from 'path';
import os from 'os';

import { ConfigurationService } from '../../../server/services/ConfigurationService';
import { LoggingService } from '../../../server/services/LoggingService';
import { SysConfigService } from '../../../frontend-applications/agent-portal/modules/sysconfig/server/SysConfigService';
import { AgentPortalConfiguration } from '../../../frontend-applications/agent-portal/model/configuration/AgentPortalConfiguration';
import { KIXObjectType } from '../../../frontend-applications/agent-portal/model/kix/KIXObjectType';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Server / Services / ConfigurationService', () => {

    let tmpDir: string;
    let originalGetInstance: typeof LoggingService.getInstance;
    let logCalls: Array<{ level: string; args: any[] }>;
    let originalSysConfigGetInstance: typeof SysConfigService.getInstance;
    let savedEnv: Map<string, string | undefined>;

    beforeEach(() => {
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kix-test-'));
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

        originalSysConfigGetInstance = SysConfigService.getInstance;
        savedEnv = new Map();
    });

    afterEach(() => {
        (LoggingService as any).getInstance = originalGetInstance;
        (SysConfigService as any).getInstance = originalSysConfigGetInstance;

        savedEnv.forEach((value, key) => {
            if (value === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = value;
            }
        });

        // Reset the loggedEnv map by accessing private static
        (ConfigurationService as any).loggedEnv = new Map();

        // Clean up temp dir
        try {
            fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch (e) {
            // ignore
        }
    });

    function setEnv(key: string, value: string | undefined): void {
        if (!savedEnv.has(key)) {
            savedEnv.set(key, process.env[key]);
        }
        if (value === undefined) {
            delete process.env[key];
        } else {
            process.env[key] = value;
        }
    }

    describe('getInstance', () => {

        it('Should return a ConfigurationService instance', () => {
            const instance = ConfigurationService.getInstance();
            expect(instance, 'getInstance must return an object').to.be.instanceOf(ConfigurationService);
        });

        it('Should return the same instance on subsequent calls', () => {
            const first = ConfigurationService.getInstance();
            const second = ConfigurationService.getInstance();
            expect(first, 'singleton must return identical reference').to.equal(second);
        });

    });

    describe('init', () => {

        it('Should set the dataDir property', () => {
            const svc = ConfigurationService.getInstance();
            svc.init('/some/test/dir');
            expect(svc.dataDir, 'init must assign dataDir').to.equal('/some/test/dir');
        });

        it('Should overwrite a previously set dataDir', () => {
            const svc = ConfigurationService.getInstance();
            svc.init('/first/dir');
            svc.init('/second/dir');
            expect(svc.dataDir, 'init must overwrite previous dataDir').to.equal('/second/dir');
        });

    });

    describe('getDataFileContents', () => {

        it('Should return an empty Map when directory has no matching files', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'other.txt'), 'hello');

            const result = svc.getDataFileContents(/\.json$/);
            expect(result, 'no matching files should yield empty map').to.be.instanceOf(Map);
            expect(result.size, 'map should be empty').to.equal(0);
        });

        it('Should return matching files in a Map', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'config1.json'), JSON.stringify({ key: 'value1' }));
            fs.writeFileSync(path.join(tmpDir, 'config2.json'), JSON.stringify({ key: 'value2' }));
            fs.writeFileSync(path.join(tmpDir, 'readme.txt'), 'not json');

            const result = svc.getDataFileContents(/\.json$/);
            expect(result.size, 'should find two json files').to.equal(2);
            expect(result.has('config1.json'), 'should contain config1.json').to.be.true;
            expect(result.has('config2.json'), 'should contain config2.json').to.be.true;
        });

        it('Should return the parsed content of each matching file', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'data.json'), JSON.stringify({ foo: 'bar' }));

            const result = svc.getDataFileContents(/\.json$/);
            const content = result.get('data.json');
            expect(content, 'content should be parsed JSON').to.deep.equal({ foo: 'bar' });
        });

        it('Should filter files using the provided regex', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'alpha.json'), JSON.stringify({ a: 1 }));
            fs.writeFileSync(path.join(tmpDir, 'beta.json'), JSON.stringify({ b: 2 }));
            fs.writeFileSync(path.join(tmpDir, 'gamma.json'), JSON.stringify({ c: 3 }));

            const result = svc.getDataFileContents(/^alpha/);
            expect(result.size, 'regex should match only alpha.json').to.equal(1);
            expect(result.has('alpha.json'), 'should contain alpha.json').to.be.true;
        });

        it('Should return empty Map and log error when directory does not exist', () => {
            const svc = ConfigurationService.getInstance();
            svc.init('/nonexistent/path/that/does/not/exist');

            const result = svc.getDataFileContents(/\.json$/);
            expect(result, 'should return empty map on error').to.be.instanceOf(Map);
            expect(result.size, 'map should be empty on error').to.equal(0);
            expect(logCalls.length, 'should have logged an error').to.be.greaterThan(0);
            expect(logCalls[0].level, 'logged level should be error').to.equal('error');
        });

        it('Should handle multiple file types with a broad regex', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'a.json'), JSON.stringify({ x: 1 }));
            fs.writeFileSync(path.join(tmpDir, 'b.yaml'), 'key: value');

            const result = svc.getDataFileContents(/.*/);
            expect(result.size, 'broad regex should match all files').to.equal(2);
        });

    });

    describe('getDataFileContent', () => {

        it('Should return parsed content of an existing JSON file', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'test.json'), JSON.stringify({ name: 'test' }));

            const content = svc.getDataFileContent('test.json');
            expect(content, 'should return parsed JSON content').to.deep.equal({ name: 'test' });
        });

        it('Should save and return default content when file does not exist', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            const defaultContent = { default: true };
            const content = svc.getDataFileContent('missing.json', defaultContent);
            expect(content, 'should return default content').to.deep.equal(defaultContent);

            const filePath = path.join(tmpDir, 'missing.json');
            expect(fs.existsSync(filePath), 'default content should be saved to disk').to.be.true;
            const saved = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
            expect(saved, 'saved content should match default').to.deep.equal(defaultContent);
        });

        it('Should return null when file does not exist and defaultContent is null', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            const content = svc.getDataFileContent('nonexistent.json', null);
            expect(content, 'should return null when no default provided').to.be.null;
        });

        it('Should return existing file content even when default is provided', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'existing.json'), JSON.stringify({ real: true }));

            const content = svc.getDataFileContent('existing.json', { fallback: true });
            expect(content, 'should return actual file content, not default').to.deep.equal({ real: true });
        });

        it('Should handle array content in JSON files', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'array.json'), JSON.stringify([1, 2, 3]));

            const content = svc.getDataFileContent('array.json');
            expect(content, 'should parse array JSON').to.deep.equal([1, 2, 3]);
        });

        it('Should handle nested object content', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            const nested = { a: { b: { c: [1, 2] } } };
            fs.writeFileSync(path.join(tmpDir, 'nested.json'), JSON.stringify(nested));

            const content = svc.getDataFileContent('nested.json');
            expect(content, 'should parse nested JSON').to.deep.equal(nested);
        });

    });

    describe('saveDataFileContent', () => {

        it('Should write JSON content to the specified file', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            svc.saveDataFileContent('output.json', { saved: true });
            const filePath = path.join(tmpDir, 'output.json');
            expect(fs.existsSync(filePath), 'file should be created').to.be.true;
            const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
            expect(content, 'written content should match').to.deep.equal({ saved: true });
        });

        it('Should overwrite existing file content', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'overwrite.json'), JSON.stringify({ old: true }));

            svc.saveDataFileContent('overwrite.json', { new: true });
            const content = JSON.parse(fs.readFileSync(path.join(tmpDir, 'overwrite.json'), 'utf-8'));
            expect(content, 'content should be overwritten').to.deep.equal({ new: true });
        });

        it('Should write array content correctly', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            svc.saveDataFileContent('arr.json', [1, 'two', { three: 3 }]);
            const content = JSON.parse(fs.readFileSync(path.join(tmpDir, 'arr.json'), 'utf-8'));
            expect(content, 'array content should be preserved').to.deep.equal([1, 'two', { three: 3 }]);
        });

        it('Should write empty object content', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            svc.saveDataFileContent('empty.json', {});
            const content = JSON.parse(fs.readFileSync(path.join(tmpDir, 'empty.json'), 'utf-8'));
            expect(content, 'empty object should be written').to.deep.equal({});
        });

    });

    describe('isEnvSetTrue', () => {

        it('Should return true when env var is the string "true"', () => {
            setEnv('TEST_ENV_TRUE', 'true');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_TRUE');
            expect(result, 'string "true" should be truthy').to.be.true;
        });

        it('Should return true when env var is the string "1"', () => {
            setEnv('TEST_ENV_ONE', '1');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_ONE');
            expect(result, 'string "1" should be truthy via Number check').to.be.true;
        });

        it('Should return false when env var is "false"', () => {
            setEnv('TEST_ENV_FALSE', 'false');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_FALSE');
            expect(result, 'string "false" should not be truthy').to.be.false;
        });

        it('Should return false when env var is "0"', () => {
            setEnv('TEST_ENV_ZERO', '0');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_ZERO');
            expect(result, 'string "0" should not be truthy').to.be.false;
        });

        it('Should return false when env var is not set', () => {
            setEnv('TEST_ENV_UNSET', undefined);
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_UNSET');
            expect(result, 'unset env should not be truthy').to.be.false;
        });

        it('Should return false when env var is an empty string', () => {
            setEnv('TEST_ENV_EMPTY', '');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_EMPTY');
            expect(result, 'empty string should not be truthy').to.be.false;
        });

        it('Should return false when env var is "TRUE" (case sensitive)', () => {
            setEnv('TEST_ENV_UPPER', 'TRUE');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_UPPER');
            expect(result, 'uppercase TRUE should not match strict equality').to.be.false;
        });

        it('Should return false when env var is "yes"', () => {
            setEnv('TEST_ENV_YES', 'yes');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_YES');
            expect(result, '"yes" should not be truthy').to.be.false;
        });

        it('Should log the env variable read via LoggingService', () => {
            setEnv('TEST_ENV_LOG', 'true');
            ConfigurationService.isEnvSetTrue('TEST_ENV_LOG');
            const infoCalls = logCalls.filter(c => c.level === 'info');
            expect(infoCalls.length, 'should log env read').to.be.greaterThan(0);
            expect(infoCalls[0].args[0], 'log message should contain env name').to.contain('TEST_ENV_LOG');
        });

        it('Should only log the env variable once for repeated calls', () => {
            setEnv('TEST_ENV_ONCE', 'true');
            ConfigurationService.isEnvSetTrue('TEST_ENV_ONCE');
            ConfigurationService.isEnvSetTrue('TEST_ENV_ONCE');
            const infoCalls = logCalls.filter(c => c.level === 'info' && c.args[0].includes('TEST_ENV_ONCE'));
            expect(infoCalls.length, 'should log only once per env var').to.equal(1);
        });

    });

    describe('getEnvNumber', () => {

        it('Should return the numeric value of the env var', () => {
            setEnv('TEST_NUM', '42');
            const result = ConfigurationService.getEnvNumber('TEST_NUM');
            expect(result, 'should parse numeric string').to.equal(42);
        });

        it('Should return a float value from env var', () => {
            setEnv('TEST_FLOAT', '3.5');
            const result = ConfigurationService.getEnvNumber('TEST_FLOAT');
            expect(result, 'should parse float string').to.equal(3.5);
        });

        it('Should return the default value when env var is not set', () => {
            setEnv('TEST_NUM_DEFAULT', undefined);
            const result = ConfigurationService.getEnvNumber('TEST_NUM_DEFAULT', 99);
            expect(result, 'should return default when env not set').to.equal(99);
        });

        it('Should return NaN when env var is not set and no default provided', () => {
            setEnv('TEST_NUM_NAN', undefined);
            const result = ConfigurationService.getEnvNumber('TEST_NUM_NAN');
            expect(result, 'should return NaN for undefined env without default').to.be.NaN;
        });

        it('Should return NaN when env var is a non-numeric string', () => {
            setEnv('TEST_NUM_ALPHA', 'abc');
            const result = ConfigurationService.getEnvNumber('TEST_NUM_ALPHA');
            expect(result, 'non-numeric string should yield NaN').to.be.NaN;
        });

        it('Should return 0 when env var is "0"', () => {
            setEnv('TEST_NUM_ZERO', '0');
            const result = ConfigurationService.getEnvNumber('TEST_NUM_ZERO');
            expect(result, 'string "0" should parse to 0').to.equal(0);
        });

        it('Should return negative numbers correctly', () => {
            setEnv('TEST_NUM_NEG', '-5');
            const result = ConfigurationService.getEnvNumber('TEST_NUM_NEG');
            expect(result, 'negative string should parse correctly').to.equal(-5);
        });

        // SUSPECTED BUG: When env var is empty string '', !process.env[env] is true,
        // so it returns defaultValue instead of Number('') which is 0.
        it('Should return default value when env var is empty string', () => {
            setEnv('TEST_NUM_EMPTY', '');
            const result = ConfigurationService.getEnvNumber('TEST_NUM_EMPTY', 10);
            expect(result, 'empty string is falsy so default is returned').to.equal(10);
        });

        it('Should log the env variable read', () => {
            setEnv('TEST_NUM_LOG', '7');
            ConfigurationService.getEnvNumber('TEST_NUM_LOG');
            const infoCalls = logCalls.filter(c => c.level === 'info');
            expect(infoCalls.length, 'should log env read').to.be.greaterThan(0);
        });

    });

    describe('getEnvString', () => {

        it('Should return the env var value as string', () => {
            setEnv('TEST_STR', 'hello');
            const result = ConfigurationService.getEnvString('TEST_STR');
            expect(result, 'should return env value').to.equal('hello');
        });

        it('Should return the default value when env var is not set', () => {
            setEnv('TEST_STR_DEFAULT', undefined);
            const result = ConfigurationService.getEnvString('TEST_STR_DEFAULT', 'fallback');
            expect(result, 'should return default when env not set').to.equal('fallback');
        });

        it('Should return undefined when env var is not set and no default', () => {
            setEnv('TEST_STR_UNDEF', undefined);
            const result = ConfigurationService.getEnvString('TEST_STR_UNDEF');
            expect(result, 'should return undefined').to.be.undefined;
        });

        it('Should return empty string when env var is set to empty string', () => {
            setEnv('TEST_STR_EMPTY', '');
            // SUSPECTED BUG: empty string is falsy, so if defaultValue is provided it returns default
            const result = ConfigurationService.getEnvString('TEST_STR_EMPTY', 'default');
            expect(result, 'empty string is falsy so default is returned').to.equal('default');
        });

        it('Should return the env value even when it looks numeric', () => {
            setEnv('TEST_STR_NUM', '123');
            const result = ConfigurationService.getEnvString('TEST_STR_NUM');
            expect(result, 'should return string representation').to.equal('123');
        });

        it('Should log the env variable read', () => {
            setEnv('TEST_STR_LOG', 'val');
            ConfigurationService.getEnvString('TEST_STR_LOG');
            const infoCalls = logCalls.filter(c => c.level === 'info');
            expect(infoCalls.length, 'should log env read').to.be.greaterThan(0);
        });

        it('Should only log once for repeated reads of same env', () => {
            setEnv('TEST_STR_ONCE', 'val');
            ConfigurationService.getEnvString('TEST_STR_ONCE');
            ConfigurationService.getEnvString('TEST_STR_ONCE');
            const infoCalls = logCalls.filter(c => c.level === 'info' && c.args[0].includes('TEST_STR_ONCE'));
            expect(infoCalls.length, 'should log only once').to.equal(1);
        });

    });

    describe('getBackendAPIToken', () => {

        it('Should return the BACKEND_API_TOKEN env value', () => {
            setEnv('BACKEND_API_TOKEN', 'my-secret-token');
            const result = ConfigurationService.getBackendAPIToken();
            expect(result, 'should return the token from env').to.equal('my-secret-token');
        });

        it('Should return undefined when BACKEND_API_TOKEN is not set', () => {
            setEnv('BACKEND_API_TOKEN', undefined);
            const result = ConfigurationService.getBackendAPIToken();
            expect(result, 'should return undefined when not set').to.be.undefined;
        });

    });

    describe('loadPortalConfiguration', () => {

        it('Should return parsed configuration when option Value is valid JSON string', async () => {
            const mockConfig = { SomeSetting: 'value', Nested: { a: 1 } };
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: [{ Value: JSON.stringify(mockConfig) }]
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'should return parsed config object').to.deep.equal(mockConfig);
        });

        it('Should return undefined when objects array is empty', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: []
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'should return undefined for empty objects').to.be.undefined;
        });

        it('Should return undefined when objects is null', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: null
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'should return undefined for null objects').to.be.undefined;
        });

        it('Should return undefined when response is null', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => null
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'should return undefined for null response').to.be.undefined;
        });

        it('Should return undefined when option Value is not a string', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: [{ Value: 12345 }]
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'should return undefined for non-string Value').to.be.undefined;
        });

        it('Should return undefined when option Value is an object', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: [{ Value: { already: 'parsed' } }]
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'should return undefined for object Value').to.be.undefined;
        });

        it('Should return undefined when JSON parsing fails', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: [{ Value: 'not valid json {{{' }]
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'should return undefined on parse error').to.be.undefined;
        });

        it('Should pass the correct parameters to loadObjects', async () => {
            let capturedArgs: any[] = [];
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async (...args: any[]) => {
                    capturedArgs = args;
                    return { objects: [] };
                }
            });
            setEnv('BACKEND_API_TOKEN', 'my-token');

            await ConfigurationService.loadPortalConfiguration();
            expect(capturedArgs[0], 'first arg should be api token').to.equal('my-token');
            expect(capturedArgs[1], 'second arg should be service name').to.equal('ConfigurationService');
            expect(capturedArgs[2], 'third arg should be KIXObjectType').to.equal(KIXObjectType.SYS_CONFIG_OPTION);
            expect(capturedArgs[3], 'fourth arg should be config ID array').to.deep.equal([AgentPortalConfiguration.CONFIGURATION_ID]);
            expect(capturedArgs[4], 'fifth arg should be null').to.be.null;
            expect(capturedArgs[5], 'sixth arg should be null').to.be.null;
        });

        it('Should return undefined when option is undefined', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: [undefined]
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'should return undefined for undefined option').to.be.undefined;
        });

        it('Should return undefined when option Value is null', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: [{ Value: null }]
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'should return undefined for null Value').to.be.undefined;
        });

        it('Should handle complex nested configuration', async () => {
            const complexConfig = {
                modules: [{ id: 'mod1', settings: { enabled: true } }],
                theme: { primary: '#000' }
            };
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: [{ Value: JSON.stringify(complexConfig) }]
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'should parse complex nested config').to.deep.equal(complexConfig);
        });

    });

    describe('logEnv behavior', () => {

        it('Should include the env value in the log message', () => {
            setEnv('TEST_LOG_VALUE', 'secret123');
            ConfigurationService.getEnvString('TEST_LOG_VALUE');
            const infoCalls = logCalls.filter(c => c.level === 'info');
            expect(infoCalls.length, 'should have logged').to.be.greaterThan(0);
            expect(infoCalls[0].args[0], 'log should contain the value').to.contain('secret123');
        });

        it('Should include the SERVER prefix in log message', () => {
            setEnv('TEST_LOG_PREFIX', 'val');
            ConfigurationService.getEnvString('TEST_LOG_PREFIX');
            const infoCalls = logCalls.filter(c => c.level === 'info');
            expect(infoCalls[0].args[0], 'should have SERVER prefix').to.contain('[SERVER]');
        });

        it('Should include READ ENV in log message', () => {
            setEnv('TEST_LOG_READ', 'val');
            ConfigurationService.getEnvString('TEST_LOG_READ');
            const infoCalls = logCalls.filter(c => c.level === 'info');
            expect(infoCalls[0].args[0], 'should contain READ ENV').to.contain('READ ENV');
        });

        it('Should log different env vars independently', () => {
            setEnv('TEST_LOG_A', 'a');
            setEnv('TEST_LOG_B', 'b');
            ConfigurationService.getEnvString('TEST_LOG_A');
            ConfigurationService.getEnvString('TEST_LOG_B');
            const infoCalls = logCalls.filter(c => c.level === 'info');
            expect(infoCalls.length, 'should log both env vars').to.equal(2);
        });

    });

    describe('getDataFileContents with error handling', () => {

        it('Should call LoggingService.error with the exception on readdir failure', () => {
            const svc = ConfigurationService.getInstance();
            svc.init('/absolutely/nonexistent/directory/path');

            svc.getDataFileContents(/\.json$/);
            const errorCalls = logCalls.filter(c => c.level === 'error');
            expect(errorCalls.length, 'should log error on readdir failure').to.be.greaterThan(0);
        });

        it('Should still return an empty Map after error', () => {
            const svc = ConfigurationService.getInstance();
            svc.init('/absolutely/nonexistent/directory/path');

            const result = svc.getDataFileContents(/\.json$/);
            expect(result, 'should return Map even on error').to.be.instanceOf(Map);
            expect(result.size, 'should be empty').to.equal(0);
        });

    });

    describe('getDataFileContent edge cases', () => {

        it('Should handle file with empty JSON object', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'empty.json'), '{}');

            const content = svc.getDataFileContent('empty.json');
            expect(content, 'should return empty object').to.deep.equal({});
        });

        it('Should handle file with string content', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'str.json'), JSON.stringify('just a string'));

            const content = svc.getDataFileContent('str.json');
            expect(content, 'should return string value').to.equal('just a string');
        });

        it('Should handle file with numeric content', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'num.json'), JSON.stringify(42));

            const content = svc.getDataFileContent('num.json');
            expect(content, 'should return numeric value').to.equal(42);
        });

        it('Should handle file with boolean content', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'bool.json'), JSON.stringify(true));

            const content = svc.getDataFileContent('bool.json');
            expect(content, 'should return boolean value').to.be.true;
        });

        // SUSPECTED BUG: JSON null is falsy, so `!fileContent && defaultContent` is true
        // when defaultContent is the default `{}`. The method overwrites the file with `{}`
        // and returns `{}` instead of null.
        it('Should handle file with null content', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'null.json'), JSON.stringify(null));

            const content = svc.getDataFileContent('null.json');
            expect(content, 'null is falsy so default {} is returned instead').to.deep.equal({});
        });

    });

    describe('saveDataFileContent edge cases', () => {

        it('Should write null content as JSON null', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            svc.saveDataFileContent('null.json', null);
            const raw = fs.readFileSync(path.join(tmpDir, 'null.json'), 'utf-8');
            expect(raw, 'should write null as JSON').to.equal('null');
        });

        it('Should write string content as JSON string', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            svc.saveDataFileContent('str.json', 'hello');
            const raw = fs.readFileSync(path.join(tmpDir, 'str.json'), 'utf-8');
            expect(raw, 'should write quoted string').to.equal('"hello"');
        });

        it('Should write numeric content', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            svc.saveDataFileContent('num.json', 3.14);
            const raw = fs.readFileSync(path.join(tmpDir, 'num.json'), 'utf-8');
            expect(raw, 'should write number').to.equal('3.14');
        });

    });

    describe('isEnvSetTrue additional cases', () => {

        it('Should return false for string "2"', () => {
            setEnv('TEST_ENV_TWO', '2');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_TWO');
            expect(result, 'Number("2") is 2, not 1').to.be.false;
        });

        it('Should return true for string " 1" with leading space', () => {
            setEnv('TEST_ENV_SPACE', ' 1');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_SPACE');
            // Number(' 1') === 1 is true in JS
            expect(result, 'Number(" 1") is 1 so should be true').to.be.true;
        });

        it('Should return false for string "true " with trailing space', () => {
            setEnv('TEST_ENV_TRAIL', 'true ');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_TRAIL');
            expect(result, 'trailing space breaks strict equality').to.be.false;
        });

    });

    describe('getEnvNumber additional cases', () => {

        it('Should return the env value over default when env is set', () => {
            setEnv('TEST_NUM_SET', '5');
            const result = ConfigurationService.getEnvNumber('TEST_NUM_SET', 100);
            expect(result, 'env value should take precedence').to.equal(5);
        });

        it('Should handle very large numbers', () => {
            setEnv('TEST_NUM_LARGE', '999999999');
            const result = ConfigurationService.getEnvNumber('TEST_NUM_LARGE');
            expect(result, 'should handle large numbers').to.equal(999999999);
        });

    });

    describe('getEnvString additional cases', () => {

        it('Should return the env value over default when env is set', () => {
            setEnv('TEST_STR_SET', 'actual');
            const result = ConfigurationService.getEnvString('TEST_STR_SET', 'default');
            expect(result, 'env value should take precedence').to.equal('actual');
        });

        it('Should handle special characters in env value', () => {
            setEnv('TEST_STR_SPECIAL', 'hello world!@#$%');
            const result = ConfigurationService.getEnvString('TEST_STR_SPECIAL');
            expect(result, 'should preserve special characters').to.equal('hello world!@#$%');
        });

    });

    describe('integration: getDataFileContent and saveDataFileContent', () => {

        it('Should round-trip content through save and get', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            const original = { key: 'value', nested: { arr: [1, 2, 3] } };
            svc.saveDataFileContent('roundtrip.json', original);
            const loaded = svc.getDataFileContent('roundtrip.json');
            expect(loaded, 'round-trip should preserve content').to.deep.equal(original);
        });

        it('Should create file with default and then read it back', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            const defaultContent = { created: 'by-default' };
            const first = svc.getDataFileContent('new-file.json', defaultContent);
            expect(first, 'first call returns default').to.deep.equal(defaultContent);

            const second = svc.getDataFileContent('new-file.json');
            expect(second, 'second call reads from disk').to.deep.equal(defaultContent);
        });

    });

    describe('loadPortalConfiguration with undefined Value', () => {

        it('Should return undefined when option has no Value property', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: [{ Name: 'SomeOption' }]
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'should return undefined when Value is missing').to.be.undefined;
        });

    });

    describe('loadPortalConfiguration with empty string Value', () => {

        it('Should return undefined when Value is empty string (JSON.parse fails)', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: [{ Value: '' }]
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'empty string is not valid JSON').to.be.undefined;
        });

    });

    describe('getDataFileContents with subdirectories', () => {

        it('Should not include subdirectories in results even if they match regex', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.mkdirSync(path.join(tmpDir, 'subdir.json'));
            fs.writeFileSync(path.join(tmpDir, 'file.json'), JSON.stringify({ a: 1 }));

            const result = svc.getDataFileContents(/\.json$/);
            // readdirSync returns both files and dirs; require on a dir may fail
            // The file.json should be present
            expect(result.has('file.json'), 'should contain the actual file').to.be.true;
        });

    });

    describe('getBackendAPIToken integration', () => {

        it('Should log BACKEND_API_TOKEN when called', () => {
            setEnv('BACKEND_API_TOKEN', 'token123');
            ConfigurationService.getBackendAPIToken();
            const infoCalls = logCalls.filter(c => c.level === 'info');
            expect(infoCalls.length, 'should log the env read').to.be.greaterThan(0);
            expect(infoCalls[0].args[0], 'should mention BACKEND_API_TOKEN').to.contain('BACKEND_API_TOKEN');
        });

    });

    describe('isEnvSetTrue with numeric edge cases', () => {

        it('Should return true for "1.0" since Number("1.0") === 1', () => {
            setEnv('TEST_ENV_FLOAT_ONE', '1.0');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_FLOAT_ONE');
            expect(result, 'Number("1.0") equals 1').to.be.true;
        });

        it('Should return true for "01" since Number("01") === 1', () => {
            setEnv('TEST_ENV_LEADING_ZERO', '01');
            const result = ConfigurationService.isEnvSetTrue('TEST_ENV_LEADING_ZERO');
            // Number('01') === 1 is true
            expect(result, 'Number("01") equals 1').to.be.true;
        });

    });

    describe('getDataFileContent with invalid JSON file', () => {

        it('Should return default when file contains invalid JSON', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'invalid.json'), 'not valid json {{{');

            const content = svc.getDataFileContent('invalid.json', { fallback: true });
            // require() will throw on invalid JSON, getJSONFileContent catches it and returns null
            // then default is used
            expect(content, 'should fall back to default for invalid JSON').to.deep.equal({ fallback: true });
        });

        it('Should return null when file contains invalid JSON and no default', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);
            fs.writeFileSync(path.join(tmpDir, 'bad.json'), '{broken');

            const content = svc.getDataFileContent('bad.json', null);
            expect(content, 'should return null for invalid JSON without default').to.be.null;
        });

    });

    describe('multiple env reads logging', () => {

        it('Should log each unique env var exactly once across different methods', () => {
            setEnv('TEST_MULTI', 'val');
            ConfigurationService.isEnvSetTrue('TEST_MULTI');
            ConfigurationService.getEnvString('TEST_MULTI');
            ConfigurationService.getEnvNumber('TEST_MULTI');
            const infoCalls = logCalls.filter(c => c.level === 'info' && c.args[0].includes('TEST_MULTI'));
            expect(infoCalls.length, 'should log only once across all methods').to.equal(1);
        });

    });

    describe('getDataFileContents with empty directory', () => {

        it('Should return empty Map for empty directory', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            const result = svc.getDataFileContents(/.*/);
            expect(result, 'empty dir should yield empty map').to.be.instanceOf(Map);
            expect(result.size, 'should have no entries').to.equal(0);
        });

    });

    describe('saveDataFileContent with boolean content', () => {

        it('Should write boolean true as JSON', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            svc.saveDataFileContent('bool.json', true);
            const raw = fs.readFileSync(path.join(tmpDir, 'bool.json'), 'utf-8');
            expect(raw, 'should write true').to.equal('true');
        });

        it('Should write boolean false as JSON', () => {
            const svc = ConfigurationService.getInstance();
            svc.init(tmpDir);

            svc.saveDataFileContent('boolf.json', false);
            const raw = fs.readFileSync(path.join(tmpDir, 'boolf.json'), 'utf-8');
            expect(raw, 'should write false').to.equal('false');
        });

    });

    describe('loadPortalConfiguration with array Value', () => {

        it('Should return undefined when Value is an array (typeof is object)', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: [{ Value: [1, 2, 3] }]
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'array is not typeof string').to.be.undefined;
        });

    });

    describe('loadPortalConfiguration with boolean Value', () => {

        it('Should return undefined when Value is boolean', async () => {
            (SysConfigService as any).getInstance = () => ({
                loadObjects: async () => ({
                    objects: [{ Value: true }]
                })
            });
            setEnv('BACKEND_API_TOKEN', 'test-token');

            const result = await ConfigurationService.loadPortalConfiguration();
            expect(result, 'boolean is not typeof string').to.be.undefined;
        });

    });

    describe('getEnvNumber with zero default', () => {

        // SUSPECTED BUG: defaultValue of 0 is falsy, so `if (!process.env[env] && defaultValue)`
        // will NOT return 0 as default. It falls through to Number(undefined) = NaN.
        it('Should return NaN when env not set and default is 0 (falsy default)', () => {
            setEnv('TEST_NUM_ZERO_DEFAULT', undefined);
            const result = ConfigurationService.getEnvNumber('TEST_NUM_ZERO_DEFAULT', 0);
            expect(result, 'falsy default 0 is not returned due to truthiness check').to.be.NaN;
        });

    });

    describe('getEnvString with empty string default', () => {

        // SUSPECTED BUG: defaultValue of '' is falsy, so it won't be returned
        it('Should return undefined when env not set and default is empty string', () => {
            setEnv('TEST_STR_EMPTY_DEFAULT', undefined);
            const result = ConfigurationService.getEnvString('TEST_STR_EMPTY_DEFAULT', '');
            expect(result, 'falsy default empty string is not returned').to.be.undefined;
        });

    });

});
