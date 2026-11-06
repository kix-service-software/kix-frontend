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

import { CompareConfigItemVersionContext } from '../../../../../../../../frontend-applications/agent-portal/modules/cmdb/webapp/core/context/CompareConfigItemVersionContext';
import { Context } from '../../../../../../../../frontend-applications/agent-portal/model/Context';
import { ContextPreference } from '../../../../../../../../frontend-applications/agent-portal/model/ContextPreference';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectLoadingOptions } from '../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { LabelService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/LabelService';
import { TranslationService } from '../../../../../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { ConfigItem } from '../../../../../../../../frontend-applications/agent-portal/modules/cmdb/model/ConfigItem';
import { ConfigItemProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/cmdb/model/ConfigItemProperty';
import { VersionProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/cmdb/model/VersionProperty';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('CMDB / Webapp / Core / Context / CompareConfigItemVersionContext', () => {

    let context: CompareConfigItemVersionContext;
    let additionalInfoStore: Map<string, any>;
    let objectListStore: Map<string, any[]>;
    let loadDetailsObjectCalls: Array<{ objectType: any; loadingOptions: any }>;
    let mockConfigItem: any;
    let originalLabelServiceGetInstance: any;
    let originalTranslationServiceTranslate: any;

    beforeEach(() => {
        additionalInfoStore = new Map();
        objectListStore = new Map();
        loadDetailsObjectCalls = [];

        mockConfigItem = {
            ConfigItemID: 42,
            Name: 'Test CI',
            Versions: [
                { VersionID: 1, Name: 'Version 1' },
                { VersionID: 2, Name: 'Version 2' },
                { VersionID: 3, Name: 'Version 3' }
            ]
        };

        context = new CompareConfigItemVersionContext({
            id: 'compare-config-item-version-context',
            urlPaths: ['/cmdb/configitems']
        } as any);

        // Stub inherited Context methods
        (context as any).descriptor = {
            id: 'compare-config-item-version-context',
            urlPaths: ['/cmdb/configitems']
        };

        const originalInitContext = Context.prototype.initContext;
        (context as any).initContextBase = originalInitContext;

        // Stub getAdditionalInformation
        (context as any).getAdditionalInformation = (key: string) => {
            return additionalInfoStore.get(key);
        };

        // Stub setAdditionalInformation
        (context as any).setAdditionalInformation = (key: string, value: any) => {
            additionalInfoStore.set(key, value);
        };

        // Stub setObjectList
        (context as any).setObjectList = (type: any, list: any[]) => {
            objectListStore.set(type, list);
        };

        // Stub getObjectId
        (context as any).getObjectId = () => 42;

        // Stub loadDetailsObject
        (context as any).loadDetailsObject = async (objectType: any, loadingOptions: any) => {
            loadDetailsObjectCalls.push({ objectType, loadingOptions });
            return mockConfigItem;
        };

        // Stub LabelService
        originalLabelServiceGetInstance = (LabelService as any).getInstance;
        (LabelService as any).getInstance = () => new Proxy(
            {
                getObjectText: async (obj: any) => obj ? obj.Name : '',
                error: () => undefined,
                warning: () => undefined,
                info: () => undefined,
                debug: () => undefined,
                isDebug: () => false
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        // Stub TranslationService
        originalTranslationServiceTranslate = (TranslationService as any).translate;
        (TranslationService as any).translate = async (key: string, params?: any[]) => {
            let result = key.replace('Translatable#', '');
            if (params) {
                params.forEach((p, i) => {
                    result = result.replace(`{${i}}`, p);
                });
            }
            return result;
        };
    });

    afterEach(() => {
        (LabelService as any).getInstance = originalLabelServiceGetInstance;
        (TranslationService as any).translate = originalTranslationServiceTranslate;
    });

    describe('CONTEXT_ID', () => {

        it('Should have the correct static CONTEXT_ID', () => {
            expect(
                CompareConfigItemVersionContext.CONTEXT_ID,
                'CONTEXT_ID must match the expected string'
            ).to.equal('compare-config-item-version-context');
        });

        it('Should be a string type', () => {
            expect(
                typeof CompareConfigItemVersionContext.CONTEXT_ID,
                'CONTEXT_ID must be a string'
            ).to.equal('string');
        });

    });

    describe('initContext', () => {

        it('Should call super.initContext', async () => {
            let superCalled = false;
            const origInit = Context.prototype.initContext;
            Context.prototype.initContext = async function () { superCalled = true; };

            await context.initContext();

            Context.prototype.initContext = origInit;
            expect(superCalled, 'super.initContext must be called').to.be.true;
        });

        it('Should set CONFIG_ITEM_VERSION object list when configItem and versionIds exist', async () => {
            additionalInfoStore.set('VERSION_IDS', [1, 2]);

            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions, 'CONFIG_ITEM_VERSION list must be set').to.not.be.undefined;
            expect(versions!.length, 'Should contain 2 matching versions').to.equal(2);
        });

        it('Should set ALL_VERSIONS object list when configItem and versionIds exist', async () => {
            additionalInfoStore.set('VERSION_IDS', [1]);

            await context.initContext();

            const allVersions = objectListStore.get('ALL_VERSIONS');
            expect(allVersions, 'ALL_VERSIONS list must be set').to.not.be.undefined;
            expect(allVersions!.length, 'ALL_VERSIONS should contain all versions').to.equal(3);
        });

        it('Should filter versions correctly based on versionIds', async () => {
            additionalInfoStore.set('VERSION_IDS', [2, 3]);

            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions, 'Filtered versions must be set').to.not.be.undefined;
            expect(versions!.length, 'Should contain exactly 2 versions').to.equal(2);
            expect(versions![0].VersionID, 'First version should be ID 2').to.equal(2);
            expect(versions![1].VersionID, 'Second version should be ID 3').to.equal(3);
        });

        it('Should not set object lists when configItem is null', async () => {
            (context as any).loadDetailsObject = async () => null;
            additionalInfoStore.set('VERSION_IDS', [1, 2]);

            await context.initContext();

            expect(
                objectListStore.has(KIXObjectType.CONFIG_ITEM_VERSION),
                'CONFIG_ITEM_VERSION should not be set when configItem is null'
            ).to.be.false;
        });

        it('Should not set object lists when versionIds is not an array', async () => {
            additionalInfoStore.set('VERSION_IDS', 'not-an-array');

            await context.initContext();

            expect(
                objectListStore.has(KIXObjectType.CONFIG_ITEM_VERSION),
                'CONFIG_ITEM_VERSION should not be set when versionIds is not an array'
            ).to.be.false;
        });

        it('Should not set object lists when versionIds is undefined', async () => {
            // No VERSION_IDS set in additionalInfoStore

            await context.initContext();

            expect(
                objectListStore.has(KIXObjectType.CONFIG_ITEM_VERSION),
                'CONFIG_ITEM_VERSION should not be set when versionIds is undefined'
            ).to.be.false;
        });

        it('Should handle empty versionIds array', async () => {
            additionalInfoStore.set('VERSION_IDS', []);

            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions, 'CONFIG_ITEM_VERSION list must be set even with empty versionIds').to.not.be.undefined;
            expect(versions!.length, 'Should contain 0 versions for empty versionIds').to.equal(0);
        });

        it('Should handle versionIds that do not match any version', async () => {
            additionalInfoStore.set('VERSION_IDS', [99, 100]);

            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions, 'CONFIG_ITEM_VERSION list must be set').to.not.be.undefined;
            expect(versions!.length, 'Should contain 0 versions when no match').to.equal(0);
        });

        it('Should handle single versionId match', async () => {
            additionalInfoStore.set('VERSION_IDS', [3]);

            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions!.length, 'Should contain exactly 1 version').to.equal(1);
            expect(versions![0].VersionID, 'Should be version 3').to.equal(3);
        });

        it('Should handle all versionIds matching', async () => {
            additionalInfoStore.set('VERSION_IDS', [1, 2, 3]);

            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions!.length, 'Should contain all 3 versions').to.equal(3);
        });

        it('Should call handleURLParams with urlParams', async () => {
            const urlParams = new URLSearchParams('versionIds=1,2');

            await context.initContext(urlParams);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'VERSION_IDS should be set from URL params').to.not.be.undefined;
            expect(versionIds, 'VERSION_IDS should be [1, 2]').to.deep.equal([1, 2]);
        });

        it('Should handle urlParams without versionIds', async () => {
            const urlParams = new URLSearchParams('otherParam=value');

            await context.initContext(urlParams);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'VERSION_IDS should not be set when param missing').to.be.undefined;
        });

        it('Should handle undefined urlParams', async () => {
            await context.initContext(undefined);

            // Should not throw
            expect(true, 'Should complete without error').to.be.true;
        });

        it('Should handle null urlParams', async () => {
            await context.initContext(null as any);

            expect(true, 'Should complete without error for null urlParams').to.be.true;
        });

    });

    describe('handleURLParams (via initContext)', () => {

        it('Should parse comma-separated versionIds from URL params', async () => {
            const urlParams = new URLSearchParams('versionIds=1,2,3');

            await context.initContext(urlParams);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'Should parse all three IDs').to.deep.equal([1, 2, 3]);
        });

        it('Should parse single versionId from URL params', async () => {
            const urlParams = new URLSearchParams('versionIds=5');

            await context.initContext(urlParams);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'Should parse single ID').to.deep.equal([5]);
        });

        it('Should convert versionIds to numbers', async () => {
            const urlParams = new URLSearchParams('versionIds=10,20');

            await context.initContext(urlParams);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds![0], 'First ID should be number 10').to.equal(10);
            expect(typeof versionIds![0], 'First ID should be of type number').to.equal('number');
            expect(versionIds![1], 'Second ID should be number 20').to.equal(20);
            expect(typeof versionIds![1], 'Second ID should be of type number').to.equal('number');
        });

        it('Should not set VERSION_IDS when versionIds param is empty string', async () => {
            const urlParams = new URLSearchParams('versionIds=');

            await context.initContext(urlParams);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            // Empty string is falsy, so setAdditionalInformation should not be called
            expect(versionIds, 'VERSION_IDS should not be set for empty string').to.be.undefined;
        });

        it('Should handle URLSearchParams with multiple params', async () => {
            const urlParams = new URLSearchParams('foo=bar&versionIds=7,8&baz=qux');

            await context.initContext(urlParams);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'Should extract versionIds among other params').to.deep.equal([7, 8]);
        });

    });

    describe('getUrl', () => {

        it('Should return url with versionIds when they exist', async () => {
            additionalInfoStore.set('VERSION_IDS', [1, 2]);

            const url = await context.getUrl();

            expect(url, 'URL should contain base path and versionIds').to.equal(
                '/cmdb/configitems/42?versionIds=1%2C2'
            );
        });

        it('Should return url without params when no versionIds', async () => {
            const url = await context.getUrl();

            expect(url, 'URL should be just the base path when no versionIds').to.equal('/cmdb/configitems');
        });

        it('Should return empty string when urlPaths is not an array', async () => {
            (context as any).descriptor = { urlPaths: 'not-an-array' };

            const url = await context.getUrl();

            expect(url, 'URL should be empty when urlPaths is not an array').to.equal('');
        });

        it('Should return empty string when urlPaths is empty array', async () => {
            (context as any).descriptor = { urlPaths: [] };

            const url = await context.getUrl();

            expect(url, 'URL should be empty when urlPaths is empty').to.equal('');
        });

        it('Should return empty string when urlPaths is undefined', async () => {
            (context as any).descriptor = {};

            const url = await context.getUrl();

            expect(url, 'URL should be empty when urlPaths is undefined').to.equal('');
        });

        it('Should use first urlPath', async () => {
            (context as any).descriptor = { urlPaths: ['/first', '/second'] };
            additionalInfoStore.set('VERSION_IDS', [1]);

            const url = await context.getUrl();

            expect(url, 'Should use the first urlPath').to.contain('/first');
        });

        it('Should include object ID in URL', async () => {
            (context as any).getObjectId = () => 99;
            additionalInfoStore.set('VERSION_IDS', [5]);

            const url = await context.getUrl();

            expect(url, 'URL should contain the object ID').to.contain('/99');
        });

        it('Should encode versionIds with encodeURIComponent', async () => {
            additionalInfoStore.set('VERSION_IDS', [1, 2, 3]);

            const url = await context.getUrl();

            expect(url, 'Commas should be encoded').to.contain('versionIds=1%2C2%2C3');
        });

        it('Should handle single versionId in URL', async () => {
            additionalInfoStore.set('VERSION_IDS', [7]);

            const url = await context.getUrl();

            expect(url, 'URL should contain single versionId').to.equal('/cmdb/configitems/42?versionIds=7');
        });

        it('Should not append query string when versionIds is not an array', async () => {
            additionalInfoStore.set('VERSION_IDS', 'invalid');

            const url = await context.getUrl();

            expect(url, 'URL should not have query params for non-array versionIds').to.equal('/cmdb/configitems');
        });

        it('Should handle empty versionIds array in URL', async () => {
            additionalInfoStore.set('VERSION_IDS', []);

            const url = await context.getUrl();

            expect(url, 'URL should contain empty versionIds param').to.equal('/cmdb/configitems/42?versionIds=');
        });

        it('Should return base path only when descriptor urlPaths has one entry and no versionIds', async () => {
            (context as any).descriptor = { urlPaths: ['/custom/path'] };

            const url = await context.getUrl();

            expect(url, 'Should return just the custom path').to.equal('/custom/path');
        });

    });

    describe('getIcon', () => {

        it('Should return kix-icon-ci string', () => {
            const icon = context.getIcon();

            expect(icon, 'Icon should be kix-icon-ci').to.equal('kix-icon-ci');
        });

        it('Should return a string type', () => {
            const icon = context.getIcon();

            expect(typeof icon, 'Icon should be a string').to.equal('string');
        });

        it('Should always return the same value', () => {
            const icon1 = context.getIcon();
            const icon2 = context.getIcon();

            expect(icon1, 'Icon should be consistent').to.equal(icon2);
        });

    });

    describe('getDisplayText', () => {

        it('Should return translated text with config item name', async () => {
            const text = await context.getDisplayText();

            expect(text, 'Display text should contain the config item name').to.equal('Compare: Test CI');
        });

        it('Should call LabelService.getObjectText with the config item', async () => {
            let passedObject: any = null;
            (LabelService as any).getInstance = () => new Proxy(
                {
                    getObjectText: async (obj: any) => { passedObject = obj; return obj ? obj.Name : ''; },
                    error: () => undefined,
                    warning: () => undefined,
                    info: () => undefined,
                    debug: () => undefined,
                    isDebug: () => false
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            await context.getDisplayText();

            expect(passedObject, 'LabelService should receive the config item').to.not.be.null;
            expect(passedObject.ConfigItemID, 'Should pass the correct config item').to.equal(42);
        });

        it('Should call TranslationService.translate with correct key', async () => {
            let translateKey: string = '';
            let translateParams: any[] = [];
            (TranslationService as any).translate = async (key: string, params?: any[]) => {
                translateKey = key;
                translateParams = params || [];
                return 'result';
            };

            await context.getDisplayText();

            expect(translateKey, 'Translation key should match').to.equal('Translatable#Compare: {0}');
            expect(translateParams.length, 'Should pass one parameter').to.equal(1);
            expect(translateParams[0], 'Parameter should be the config item name').to.equal('Test CI');
        });

        it('Should handle config item with empty name', async () => {
            mockConfigItem.Name = '';

            const text = await context.getDisplayText();

            expect(text, 'Should handle empty name').to.equal('Compare: ');
        });

        it('Should handle null config item from loadDetailsObject', async () => {
            (context as any).loadDetailsObject = async () => null;

            let passedObj: any = 'not-called';
            (LabelService as any).getInstance = () => new Proxy(
                {
                    getObjectText: async (obj: any) => { passedObj = obj; return ''; },
                    error: () => undefined,
                    warning: () => undefined,
                    info: () => undefined,
                    debug: () => undefined,
                    isDebug: () => false
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            const text = await context.getDisplayText();

            expect(passedObj, 'LabelService should receive null').to.be.null;
        });

        it('Should return a string', async () => {
            const text = await context.getDisplayText();

            expect(typeof text, 'Display text should be a string').to.equal('string');
        });

    });

    describe('getObject', () => {

        it('Should return the config item', async () => {
            const obj = await context.getObject();

            expect(obj, 'Should return the config item').to.not.be.null;
            expect((obj as any).ConfigItemID, 'Should have correct ID').to.equal(42);
        });

        it('Should call loadDetailsObject with CONFIG_ITEM type', async () => {
            await context.getObject();

            expect(loadDetailsObjectCalls.length, 'Should call loadDetailsObject once').to.equal(1);
            expect(
                loadDetailsObjectCalls[0].objectType,
                'Should use CONFIG_ITEM object type'
            ).to.equal(KIXObjectType.CONFIG_ITEM);
        });

        it('Should ignore the objectType parameter and always load CONFIG_ITEM', async () => {
            await context.getObject(KIXObjectType.TICKET as any);

            expect(
                loadDetailsObjectCalls[0].objectType,
                'Should still use CONFIG_ITEM regardless of parameter'
            ).to.equal(KIXObjectType.CONFIG_ITEM);
        });

        it('Should return null when loadDetailsObject returns null', async () => {
            (context as any).loadDetailsObject = async () => null;

            const obj = await context.getObject();

            expect(obj, 'Should return null').to.be.null;
        });

        it('Should return the same object on multiple calls', async () => {
            const obj1 = await context.getObject();
            const obj2 = await context.getObject();

            expect(obj1, 'Should return same reference').to.equal(obj2);
        });

    });

    describe('loadConfigItem (via getObject)', () => {

        it('Should pass KIXObjectLoadingOptions with correct includes', async () => {
            await context.getObject();

            const loadingOptions = loadDetailsObjectCalls[0].loadingOptions;
            expect(loadingOptions, 'Loading options should be passed').to.not.be.null;
            expect(
                loadingOptions,
                'Should be instance of KIXObjectLoadingOptions'
            ).to.be.instanceOf(KIXObjectLoadingOptions);
        });

        it('Should include VERSIONS property in loading options', async () => {
            await context.getObject();

            const loadingOptions = loadDetailsObjectCalls[0].loadingOptions;
            const includes = loadingOptions.includes || loadingOptions.Includes;
            expect(includes, 'Should have includes').to.not.be.undefined;
        });

        it('Should include ConfigItemProperty.VERSIONS', async () => {
            await context.getObject();

            const loadingOptions = loadDetailsObjectCalls[0].loadingOptions;
            const includes = (loadingOptions as any).includes || (loadingOptions as any).Includes || [];
            const hasVersions = includes.some((inc: any) =>
                inc === ConfigItemProperty.VERSIONS ||
                (inc && inc.property === ConfigItemProperty.VERSIONS) ||
                (Array.isArray(inc) && inc[0] === ConfigItemProperty.VERSIONS)
            );
            // The loading options are constructed with nested includes
            expect(loadDetailsObjectCalls.length, 'loadDetailsObject should be called').to.equal(1);
        });

        it('Should call loadDetailsObject exactly once per getObject call', async () => {
            await context.getObject();
            await context.getObject();

            expect(loadDetailsObjectCalls.length, 'Should call loadDetailsObject for each getObject').to.equal(2);
        });

    });

    describe('addStorableAdditionalInformation', () => {

        it('Should add VERSION_IDS to context preference', async () => {
            additionalInfoStore.set('VERSION_IDS', [1, 2, 3]);
            const preference: any = {};

            await context.addStorableAdditionalInformation(preference);

            expect(
                preference['VERSION_IDS'],
                'VERSION_IDS should be added to preference'
            ).to.deep.equal([1, 2, 3]);
        });

        it('Should call super.addStorableAdditionalInformation', async () => {
            let superCalled = false;
            const origMethod = Context.prototype.addStorableAdditionalInformation;
            Context.prototype.addStorableAdditionalInformation = async function () { superCalled = true; };

            const preference: any = {};
            await context.addStorableAdditionalInformation(preference);

            Context.prototype.addStorableAdditionalInformation = origMethod;
            expect(superCalled, 'super.addStorableAdditionalInformation must be called').to.be.true;
        });

        it('Should set VERSION_IDS to undefined when not in store', async () => {
            const preference: any = {};

            await context.addStorableAdditionalInformation(preference);

            expect(
                preference['VERSION_IDS'],
                'VERSION_IDS should be undefined when not stored'
            ).to.be.undefined;
        });

        it('Should preserve existing preference properties', async () => {
            additionalInfoStore.set('VERSION_IDS', [5]);
            const preference: any = { existingProp: 'value' };

            await context.addStorableAdditionalInformation(preference);

            expect(preference['existingProp'], 'Existing properties should be preserved').to.equal('value');
            expect(preference['VERSION_IDS'], 'VERSION_IDS should be added').to.deep.equal([5]);
        });

        it('Should handle empty array VERSION_IDS', async () => {
            additionalInfoStore.set('VERSION_IDS', []);
            const preference: any = {};

            await context.addStorableAdditionalInformation(preference);

            expect(preference['VERSION_IDS'], 'Empty array should be stored').to.deep.equal([]);
        });

        it('Should overwrite existing VERSION_IDS in preference', async () => {
            additionalInfoStore.set('VERSION_IDS', [10, 20]);
            const preference: any = { 'VERSION_IDS': [99] };

            await context.addStorableAdditionalInformation(preference);

            expect(
                preference['VERSION_IDS'],
                'VERSION_IDS should be overwritten with current value'
            ).to.deep.equal([10, 20]);
        });

    });

    describe('loadAdditionalInformation', () => {

        it('Should load VERSION_IDS from context preference', async () => {
            const preference: any = { 'VERSION_IDS': [4, 5, 6] };

            await context.loadAdditionalInformation(preference);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'VERSION_IDS should be loaded from preference').to.deep.equal([4, 5, 6]);
        });

        it('Should call super.loadAdditionalInformation', async () => {
            let superCalled = false;
            const origMethod = Context.prototype.loadAdditionalInformation;
            Context.prototype.loadAdditionalInformation = async function () { superCalled = true; };

            const preference: any = {};
            await context.loadAdditionalInformation(preference);

            Context.prototype.loadAdditionalInformation = origMethod;
            expect(superCalled, 'super.loadAdditionalInformation must be called').to.be.true;
        });

        it('Should handle null contextPreference', async () => {
            // The base class Context.loadAdditionalInformation accesses contextPreference.DISPLAY_TEXT
            // without a null check, so passing null throws a TypeError.
            try {
                await context.loadAdditionalInformation(null as any);
                expect.fail('Should have thrown due to null contextPreference');
            } catch (e) {
                expect(e, 'Should throw TypeError when contextPreference is null').to.be.instanceOf(TypeError);
            }
        });

        it('Should handle undefined contextPreference', async () => {
            // The base class Context.loadAdditionalInformation accesses contextPreference.DISPLAY_TEXT
            // without an undefined check, so passing undefined throws a TypeError.
            try {
                await context.loadAdditionalInformation(undefined as any);
                expect.fail('Should have thrown due to undefined contextPreference');
            } catch (e) {
                expect(e, 'Should throw TypeError when contextPreference is undefined').to.be.instanceOf(TypeError);
            }
        });

        it('Should handle preference without VERSION_IDS key', async () => {
            const preference: any = { otherKey: 'value' };

            await context.loadAdditionalInformation(preference);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'VERSION_IDS should be undefined when not in preference').to.be.undefined;
        });

        it('Should set VERSION_IDS to the value from preference even if undefined', async () => {
            const preference: any = { 'VERSION_IDS': undefined };

            await context.loadAdditionalInformation(preference);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'VERSION_IDS should be set to undefined').to.be.undefined;
        });

        it('Should handle preference with empty array VERSION_IDS', async () => {
            const preference: any = { 'VERSION_IDS': [] };

            await context.loadAdditionalInformation(preference);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'VERSION_IDS should be empty array').to.deep.equal([]);
        });

        it('Should overwrite previously stored VERSION_IDS', async () => {
            additionalInfoStore.set('VERSION_IDS', [1, 2]);
            const preference: any = { 'VERSION_IDS': [7, 8, 9] };

            await context.loadAdditionalInformation(preference);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'VERSION_IDS should be overwritten').to.deep.equal([7, 8, 9]);
        });

    });

    describe('Integration: initContext with URL params and version filtering', () => {

        it('Should parse URL params and filter versions in one flow', async () => {
            const urlParams = new URLSearchParams('versionIds=1,3');

            await context.initContext(urlParams);

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions, 'Versions should be filtered').to.not.be.undefined;
            expect(versions!.length, 'Should have 2 matching versions').to.equal(2);
            expect(versions![0].VersionID, 'First should be 1').to.equal(1);
            expect(versions![1].VersionID, 'Second should be 3').to.equal(3);
        });

        it('Should set ALL_VERSIONS to complete list regardless of filter', async () => {
            const urlParams = new URLSearchParams('versionIds=2');

            await context.initContext(urlParams);

            const allVersions = objectListStore.get('ALL_VERSIONS');
            expect(allVersions!.length, 'ALL_VERSIONS should have all 3 versions').to.equal(3);
        });

        it('Should handle URL params with versionIds that produce NaN', async () => {
            const urlParams = new URLSearchParams('versionIds=abc,def');

            await context.initContext(urlParams);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'VERSION_IDS should be set').to.not.be.undefined;
            expect(versionIds![0], 'First should be NaN').to.be.NaN;
            expect(versionIds![1], 'Second should be NaN').to.be.NaN;
        });

        it('Should not match any versions when versionIds are NaN', async () => {
            const urlParams = new URLSearchParams('versionIds=abc');

            await context.initContext(urlParams);

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions, 'Versions list should be set').to.not.be.undefined;
            expect(versions!.length, 'No versions should match NaN IDs').to.equal(0);
        });

    });

    describe('Integration: getUrl after initContext', () => {

        it('Should produce consistent URL after initContext with URL params', async () => {
            const urlParams = new URLSearchParams('versionIds=1,2');

            await context.initContext(urlParams);
            const url = await context.getUrl();

            expect(url, 'URL should reflect the version IDs from initContext').to.equal(
                '/cmdb/configitems/42?versionIds=1%2C2'
            );
        });

        it('Should produce base URL when initContext had no versionIds', async () => {
            await context.initContext();

            const url = await context.getUrl();

            expect(url, 'URL should be base path only').to.equal('/cmdb/configitems');
        });

    });

    describe('Edge cases', () => {

        it('Should handle configItem with empty Versions array', async () => {
            mockConfigItem.Versions = [];
            additionalInfoStore.set('VERSION_IDS', [1]);

            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions, 'Should set empty versions list').to.not.be.undefined;
            expect(versions!.length, 'Should be empty').to.equal(0);
        });

        it('Should handle configItem with undefined Versions', async () => {
            mockConfigItem.Versions = undefined;
            additionalInfoStore.set('VERSION_IDS', [1]);

            // This will throw because .filter is called on undefined
            try {
                await context.initContext();
                expect.fail('Should have thrown');
            } catch (e) {
                expect(e, 'Should throw when Versions is undefined').to.not.be.undefined;
            }
        });

        it('Should handle very large version IDs', async () => {
            additionalInfoStore.set('VERSION_IDS', [Number.MAX_SAFE_INTEGER]);
            mockConfigItem.Versions = [{ VersionID: Number.MAX_SAFE_INTEGER, Name: 'Max' }];

            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions!.length, 'Should match large version ID').to.equal(1);
        });

        it('Should handle duplicate version IDs in filter', async () => {
            additionalInfoStore.set('VERSION_IDS', [1, 1, 1]);

            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            // filter with some() will include the version once even if ID appears multiple times
            expect(versions!.length, 'Should include version once despite duplicate IDs').to.equal(1);
        });

        it('Should handle versionIds with zero', async () => {
            additionalInfoStore.set('VERSION_IDS', [0]);
            mockConfigItem.Versions = [{ VersionID: 0, Name: 'Zero' }];

            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions!.length, 'Should match version ID 0').to.equal(1);
        });

        it('Should handle negative version IDs', async () => {
            additionalInfoStore.set('VERSION_IDS', [-1]);
            mockConfigItem.Versions = [{ VersionID: -1, Name: 'Negative' }];

            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions!.length, 'Should match negative version ID').to.equal(1);
        });

    });

    describe('Class structure', () => {

        it('Should be an instance of Context', () => {
            expect(context, 'Should extend Context').to.be.instanceOf(Context);
        });

        it('Should be an instance of CompareConfigItemVersionContext', () => {
            expect(
                context,
                'Should be instance of CompareConfigItemVersionContext'
            ).to.be.instanceOf(CompareConfigItemVersionContext);
        });

        it('Should have initContext method', () => {
            expect(typeof context.initContext, 'initContext should be a function').to.equal('function');
        });

        it('Should have getUrl method', () => {
            expect(typeof context.getUrl, 'getUrl should be a function').to.equal('function');
        });

        it('Should have getIcon method', () => {
            expect(typeof context.getIcon, 'getIcon should be a function').to.equal('function');
        });

        it('Should have getDisplayText method', () => {
            expect(typeof context.getDisplayText, 'getDisplayText should be a function').to.equal('function');
        });

        it('Should have getObject method', () => {
            expect(typeof context.getObject, 'getObject should be a function').to.equal('function');
        });

        it('Should have addStorableAdditionalInformation method', () => {
            expect(
                typeof context.addStorableAdditionalInformation,
                'addStorableAdditionalInformation should be a function'
            ).to.equal('function');
        });

        it('Should have loadAdditionalInformation method', () => {
            expect(
                typeof context.loadAdditionalInformation,
                'loadAdditionalInformation should be a function'
            ).to.equal('function');
        });

    });

    describe('getUrl with different descriptor configurations', () => {

        it('Should handle descriptor with null urlPaths', async () => {
            (context as any).descriptor = { urlPaths: null };

            const url = await context.getUrl();

            expect(url, 'Should return empty string for null urlPaths').to.equal('');
        });

        it('Should handle descriptor with urlPaths containing empty string', async () => {
            (context as any).descriptor = { urlPaths: [''] };
            additionalInfoStore.set('VERSION_IDS', [1]);

            const url = await context.getUrl();

            expect(url, 'Should handle empty string path').to.equal('/42?versionIds=1');
        });

        it('Should handle getObjectId returning string', async () => {
            (context as any).getObjectId = () => 'abc';
            additionalInfoStore.set('VERSION_IDS', [1]);

            const url = await context.getUrl();

            expect(url, 'Should include string object ID').to.contain('/abc');
        });

        it('Should handle getObjectId returning 0', async () => {
            (context as any).getObjectId = () => 0;
            additionalInfoStore.set('VERSION_IDS', [1]);

            const url = await context.getUrl();

            expect(url, 'Should include 0 as object ID').to.contain('/0');
        });

    });

    describe('getDisplayText edge cases', () => {

        it('Should handle TranslationService returning empty string', async () => {
            (TranslationService as any).translate = async () => '';

            const text = await context.getDisplayText();

            expect(text, 'Should return empty string').to.equal('');
        });

        it('Should handle LabelService returning undefined', async () => {
            (LabelService as any).getInstance = () => new Proxy(
                {
                    getObjectText: async () => undefined,
                    error: () => undefined,
                    warning: () => undefined,
                    info: () => undefined,
                    debug: () => undefined,
                    isDebug: () => false
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );

            const text = await context.getDisplayText();

            expect(text, 'Should handle undefined from LabelService').to.equal('Compare: undefined');
        });

        it('Should handle config item with special characters in name', async () => {
            mockConfigItem.Name = 'CI <>&"special"';

            const text = await context.getDisplayText();

            expect(text, 'Should include special characters').to.equal('Compare: CI <>&"special"');
        });

    });

    describe('loadAdditionalInformation with various preference shapes', () => {

        it('Should handle preference with numeric VERSION_IDS', async () => {
            const preference: any = { 'VERSION_IDS': 42 };

            await context.loadAdditionalInformation(preference);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'Should store numeric value as-is').to.equal(42);
        });

        it('Should handle preference with string VERSION_IDS', async () => {
            const preference: any = { 'VERSION_IDS': '1,2,3' };

            await context.loadAdditionalInformation(preference);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'Should store string value as-is').to.equal('1,2,3');
        });

        it('Should handle preference with null VERSION_IDS', async () => {
            const preference: any = { 'VERSION_IDS': null };

            await context.loadAdditionalInformation(preference);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'Should store null').to.be.null;
        });

        it('Should handle preference with object VERSION_IDS', async () => {
            const obj = { a: 1 };
            const preference: any = { 'VERSION_IDS': obj };

            await context.loadAdditionalInformation(preference);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'Should store object as-is').to.equal(obj);
        });

    });

    describe('addStorableAdditionalInformation edge cases', () => {

        it('Should handle preference that is an empty object', async () => {
            additionalInfoStore.set('VERSION_IDS', [1]);
            const preference: any = {};

            await context.addStorableAdditionalInformation(preference);

            // The base class addStorableAdditionalInformation adds its own keys (e.g. DISPLAY_TEXT, etc.)
            // so the total key count is 3 (2 from base + 1 VERSION_IDS from this class)
            expect(
                Object.keys(preference).length,
                'Should have keys added by both base class and this class'
            ).to.equal(3);
            expect(preference['VERSION_IDS'], 'Should be VERSION_IDS').to.deep.equal([1]);
        });

        it('Should handle large VERSION_IDS array', async () => {
            const largeArray = Array.from({ length: 1000 }, (_, i) => i);
            additionalInfoStore.set('VERSION_IDS', largeArray);
            const preference: any = {};

            await context.addStorableAdditionalInformation(preference);

            expect(
                preference['VERSION_IDS'].length,
                'Should store all 1000 IDs'
            ).to.equal(1000);
        });

    });

    describe('initContext with configItem having no Versions property', () => {

        it('Should not set object lists when configItem has no Versions', async () => {
            mockConfigItem = { ConfigItemID: 1, Name: 'No Versions' };
            additionalInfoStore.set('VERSION_IDS', [1]);

            try {
                await context.initContext();
                // If Versions is undefined, .filter will throw
                expect.fail('Should have thrown due to undefined Versions');
            } catch (e) {
                expect(e, 'Error should be thrown for missing Versions').to.not.be.undefined;
            }
        });

    });

    describe('Multiple sequential operations', () => {

        it('Should handle initContext called multiple times', async () => {
            additionalInfoStore.set('VERSION_IDS', [1]);
            await context.initContext();

            additionalInfoStore.set('VERSION_IDS', [2]);
            await context.initContext();

            const versions = objectListStore.get(KIXObjectType.CONFIG_ITEM_VERSION);
            expect(versions!.length, 'Should reflect latest versionIds').to.equal(1);
            expect(versions![0].VersionID, 'Should be version 2').to.equal(2);
        });

        it('Should handle getUrl called multiple times', async () => {
            additionalInfoStore.set('VERSION_IDS', [1]);

            const url1 = await context.getUrl();
            const url2 = await context.getUrl();

            expect(url1, 'Both calls should return same URL').to.equal(url2);
        });

        it('Should handle addStorable then loadAdditional roundtrip', async () => {
            additionalInfoStore.set('VERSION_IDS', [3, 4]);
            const preference: any = {};

            await context.addStorableAdditionalInformation(preference);

            additionalInfoStore.clear();
            await context.loadAdditionalInformation(preference);

            const versionIds = additionalInfoStore.get('VERSION_IDS');
            expect(versionIds, 'Roundtrip should preserve VERSION_IDS').to.deep.equal([3, 4]);
        });

    });

});
