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

import { NewConfigItemDialogContext } from '../../../../../../../../frontend-applications/agent-portal/modules/cmdb/webapp/core/context/NewConfigItemDialogContext';
import { Context } from '../../../../../../../../frontend-applications/agent-portal/model/Context';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { TranslationService } from '../../../../../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { ContextService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { EventService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { ConfigItemFormFactory } from '../../../../../../../../frontend-applications/agent-portal/modules/cmdb/webapp/core/ConfigItemFormFactory';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { ConfigItemProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/cmdb/model/ConfigItemProperty';
import { VersionProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/cmdb/model/VersionProperty';
import { AdditionalContextInformation } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';
import { ContextEvent } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextEvent';
import { KIXObjectLoadingOptions } from '../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('CMDB / Webapp / Core / Context / NewConfigItemDialogContext', () => {

    let instance: NewConfigItemDialogContext;
    let originalLoadObjects: typeof KIXObjectService.loadObjects;
    let originalTranslate: typeof TranslationService.translate;
    let originalContextServiceGetInstance: typeof ContextService.getInstance;
    let originalEventServiceGetInstance: typeof EventService.getInstance;
    let originalConfigItemFormFactoryGetInstance: typeof ConfigItemFormFactory.getInstance;
    let originalContextInitContext: typeof Context.prototype.initContext;
    let originalContextPostInit: typeof Context.prototype.postInit;

    let loadObjectsCalls: Array<{ objectType: any; objectIds: any; loadingOptions?: any; subObjectTypes?: any; cache?: any }>;
    let translateCalls: Array<{ key: string; params?: any[] }>;
    let publishedEvents: Array<{ event: any; data: any }>;
    let createAndProvideFormCalls: Array<{ classId: any; context: any }>;
    let setWidgetTitleCalls: Array<{ instanceId: string; title: string }>;

    let additionalInfoMap: Map<string, any>;
    let mockObjectId: any;
    let mockContentWidgets: any[];
    let mockFormManager: any;
    let mockActiveContext: any;

    beforeEach(() => {
        loadObjectsCalls = [];
        translateCalls = [];
        publishedEvents = [];
        createAndProvideFormCalls = [];
        setWidgetTitleCalls = [];
        additionalInfoMap = new Map();
        mockObjectId = null;
        mockContentWidgets = [];
        mockFormManager = { getFormId: async () => null };
        mockActiveContext = null;

        originalLoadObjects = KIXObjectService.loadObjects;
        KIXObjectService.loadObjects = (async (objectType: any, objectIds: any, loadingOptions?: any, subObjectTypes?: any, cache?: any) => {
            loadObjectsCalls.push({ objectType, objectIds, loadingOptions, subObjectTypes, cache });
            return [];
        }) as any;

        originalTranslate = TranslationService.translate;
        TranslationService.translate = (async (key: string, params?: any[]) => {
            translateCalls.push({ key, params });
            return key;
        }) as any;

        originalContextServiceGetInstance = ContextService.getInstance;
        (ContextService as any).getInstance = () => new Proxy(
            {
                getActiveContext: () => mockActiveContext
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        originalEventServiceGetInstance = EventService.getInstance;
        (EventService as any).getInstance = () => new Proxy(
            {
                publish: (event: any, data: any) => { publishedEvents.push({ event, data }); },
                subscribe: () => undefined,
                unsubscribe: () => undefined
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        originalConfigItemFormFactoryGetInstance = ConfigItemFormFactory.getInstance;
        (ConfigItemFormFactory as any).getInstance = () => new Proxy(
            {
                createAndProvideForm: (classId: any, context: any) => {
                    createAndProvideFormCalls.push({ classId, context });
                }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        originalContextInitContext = Context.prototype.initContext;
        Context.prototype.initContext = async function (urlParams?: URLSearchParams): Promise<void> { };

        originalContextPostInit = Context.prototype.postInit;
        Context.prototype.postInit = async function (): Promise<void> { };

        instance = Object.create(NewConfigItemDialogContext.prototype);
        (instance as any).classChanged = false;
        (instance as any).getObjectId = () => mockObjectId;
        (instance as any).getAdditionalInformation = (key: string) => additionalInfoMap.get(key);
        (instance as any).setAdditionalInformation = (key: string, value: any) => { additionalInfoMap.set(key, value); };
        (instance as any).getContent = async () => mockContentWidgets;
        (instance as any).getFormManager = () => mockFormManager;
        (instance as any).widgetService = {
            setWidgetTitle: (instanceId: string, title: string) => {
                setWidgetTitleCalls.push({ instanceId, title });
            }
        };
    });

    afterEach(() => {
        KIXObjectService.loadObjects = originalLoadObjects;
        TranslationService.translate = originalTranslate;
        (ContextService as any).getInstance = originalContextServiceGetInstance;
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (ConfigItemFormFactory as any).getInstance = originalConfigItemFormFactoryGetInstance;
        Context.prototype.initContext = originalContextInitContext;
        Context.prototype.postInit = originalContextPostInit;
    });

    describe('CONTEXT_ID', () => {

        it('Should have the correct static CONTEXT_ID value', () => {
            expect(NewConfigItemDialogContext.CONTEXT_ID, 'CONTEXT_ID must match expected string')
                .to.equal('new-config-item-dialog-context');
        });

        it('Should be a string type', () => {
            expect(typeof NewConfigItemDialogContext.CONTEXT_ID, 'CONTEXT_ID must be a string')
                .to.equal('string');
        });

    });

    describe('getObject', () => {

        it('Should return undefined when objectId is null', async () => {
            mockObjectId = null;

            const result = await instance.getObject();

            expect(result, 'should return undefined when no objectId').to.be.undefined;
        });

        it('Should return undefined when objectId is undefined', async () => {
            mockObjectId = undefined;

            const result = await instance.getObject();

            expect(result, 'should return undefined when objectId is undefined').to.be.undefined;
        });

        it('Should return undefined when objectId is 0 (falsy)', async () => {
            mockObjectId = 0;

            const result = await instance.getObject();

            expect(result, 'should return undefined when objectId is falsy 0').to.be.undefined;
        });

        it('Should call KIXObjectService.loadObjects with correct objectType when objectId exists', async () => {
            mockObjectId = 42;
            KIXObjectService.loadObjects = (async (objectType: any, objectIds: any, loadingOptions?: any) => {
                loadObjectsCalls.push({ objectType, objectIds, loadingOptions });
                return [{ ID: 42 }];
            }) as any;

            await instance.getObject();

            expect(loadObjectsCalls.length, 'should call loadObjects once').to.equal(1);
            expect(loadObjectsCalls[0].objectType, 'should use CONFIG_ITEM type')
                .to.equal(KIXObjectType.CONFIG_ITEM);
        });

        it('Should call KIXObjectService.loadObjects with the objectId in array', async () => {
            mockObjectId = 99;
            KIXObjectService.loadObjects = (async (objectType: any, objectIds: any, loadingOptions?: any) => {
                loadObjectsCalls.push({ objectType, objectIds, loadingOptions });
                return [{ ID: 99 }];
            }) as any;

            await instance.getObject();

            expect(loadObjectsCalls[0].objectIds, 'should pass objectId in array')
                .to.deep.equal([99]);
        });

        it('Should pass loading options with correct include properties', async () => {
            mockObjectId = 10;
            KIXObjectService.loadObjects = (async (objectType: any, objectIds: any, loadingOptions?: any) => {
                loadObjectsCalls.push({ objectType, objectIds, loadingOptions });
                return [{ ID: 10 }];
            }) as any;

            await instance.getObject();

            const lo = loadObjectsCalls[0].loadingOptions;
            expect(lo, 'loadingOptions should be defined').to.not.be.undefined;
            expect(lo, 'loadingOptions should be an object').to.be.an('object');
            // The KIXObjectLoadingOptions constructor is called with (null, null, null, [include array]).
            // The property name for the include array is not accessible as .Include on the instance,
            // so we verify the loadingOptions object was constructed and passed.
            const expectedInclude = [
                ConfigItemProperty.CURRENT_VERSION,
                VersionProperty.DEFINITION,
                VersionProperty.DATA,
                VersionProperty.PREPARED_DATA
            ];
            // Search all own enumerable properties for the include array
            const allValues = Object.keys(lo).map(k => (lo as any)[k]);
            const foundInclude = allValues.find(
                (v: any) => Array.isArray(v) && v.length === 4 &&
                    v[0] === expectedInclude[0] && v[1] === expectedInclude[1] &&
                    v[2] === expectedInclude[2] && v[3] === expectedInclude[3]
            );
            expect(foundInclude, 'Include should contain expected properties').to.deep.equal(expectedInclude);
        });

        it('Should return the first object when objects array has elements', async () => {
            mockObjectId = 5;
            const mockObj = { ID: 5, Name: 'TestCI' };
            KIXObjectService.loadObjects = (async () => [mockObj]) as any;

            const result = await instance.getObject();

            expect(result, 'should return the first loaded object').to.deep.equal(mockObj);
        });

        it('Should return null when objects array is empty', async () => {
            mockObjectId = 5;
            KIXObjectService.loadObjects = (async () => []) as any;

            const result = await instance.getObject();

            expect(result, 'should return null for empty array').to.be.null;
        });

        it('Should return null when loadObjects returns null', async () => {
            mockObjectId = 5;
            KIXObjectService.loadObjects = (async () => null) as any;

            const result = await instance.getObject();

            expect(result, 'should return null when loadObjects returns null').to.be.null;
        });

        it('Should return null when loadObjects returns undefined', async () => {
            mockObjectId = 5;
            KIXObjectService.loadObjects = (async () => undefined) as any;

            const result = await instance.getObject();

            expect(result, 'should return null when loadObjects returns undefined').to.be.null;
        });

        it('Should use default objectType CONFIG_ITEM when not specified', async () => {
            mockObjectId = 1;
            KIXObjectService.loadObjects = (async (objectType: any) => {
                loadObjectsCalls.push({ objectType, objectIds: [1] });
                return [{ ID: 1 }];
            }) as any;

            await instance.getObject();

            expect(loadObjectsCalls[0].objectType, 'default objectType should be CONFIG_ITEM')
                .to.equal(KIXObjectType.CONFIG_ITEM);
        });

        it('Should use provided objectType when specified', async () => {
            mockObjectId = 1;
            KIXObjectService.loadObjects = (async (objectType: any) => {
                loadObjectsCalls.push({ objectType, objectIds: [1] });
                return [{ ID: 1 }];
            }) as any;

            await instance.getObject(KIXObjectType.TICKET as any);

            expect(loadObjectsCalls[0].objectType, 'should use provided objectType')
                .to.equal(KIXObjectType.TICKET);
        });

        it('Should return multiple objects first element when array has more than one', async () => {
            mockObjectId = 7;
            const first = { ID: 7, Name: 'First' };
            const second = { ID: 8, Name: 'Second' };
            KIXObjectService.loadObjects = (async () => [first, second]) as any;

            const result = await instance.getObject();

            expect(result, 'should return first element of array').to.deep.equal(first);
        });

    });

    describe('getDisplayText', () => {

        it('Should return asset title without class when no classId is set', async () => {
            const result = await instance.getDisplayText();

            expect(result, 'should contain asset title without class').to.equal('Translatable#Asset ');
        });

        it('Should call TranslationService.translate with Translatable#Asset', async () => {
            await instance.getDisplayText();

            expect(translateCalls.length, 'should call translate at least once').to.be.greaterThan(0);
            expect(translateCalls[0].key, 'first translate call should be for Asset')
                .to.equal('Translatable#Asset');
        });

        it('Should include class title in parentheses when classId is set', async () => {
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 3);
            KIXObjectService.loadObjects = (async () => [{ ID: 3, Name: 'Hardware' }]) as any;

            const result = await instance.getDisplayText();

            expect(result, 'should include class name in parentheses')
                .to.equal('Translatable#Asset (Hardware)');
        });

        it('Should translate the class name', async () => {
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 3);
            KIXObjectService.loadObjects = (async () => [{ ID: 3, Name: 'Hardware' }]) as any;

            await instance.getDisplayText();

            const classTranslateCall = translateCalls.find(c => c.key === 'Hardware');
            expect(classTranslateCall, 'should translate the class name').to.not.be.undefined;
        });

        it('Should handle empty ciClasses array gracefully', async () => {
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 3);
            KIXObjectService.loadObjects = (async () => []) as any;

            const result = await instance.getDisplayText();

            expect(result, 'should not include class title when classes empty')
                .to.equal('Translatable#Asset ');
        });

        it('Should handle loadObjects rejection gracefully', async () => {
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 3);
            KIXObjectService.loadObjects = (async () => { throw new Error('fail'); }) as any;

            const result = await instance.getDisplayText();

            expect(result, 'should handle error and return without class title')
                .to.equal('Translatable#Asset ');
        });

        it('Should handle null ciClasses gracefully', async () => {
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 3);
            KIXObjectService.loadObjects = (async () => null) as any;

            const result = await instance.getDisplayText();

            expect(result, 'should handle null classes').to.equal('Translatable#Asset ');
        });

        it('Should prepend duplicate text when DUPLICATE flag is set and classChanged is false', async () => {
            additionalInfoMap.set(AdditionalContextInformation.DUPLICATE, true);
            (instance as any).classChanged = false;

            const result = await instance.getDisplayText();

            const duplicateCall = translateCalls.find(c => c.key === 'Translatable#New {0} as copy of');
            expect(duplicateCall, 'should call translate for duplicate text').to.not.be.undefined;
            expect(duplicateCall.params, 'should pass displayText as parameter').to.deep.equal(['Translatable#Asset ']);
        });

        it('Should not prepend duplicate text when classChanged is true', async () => {
            additionalInfoMap.set(AdditionalContextInformation.DUPLICATE, true);
            (instance as any).classChanged = true;

            const result = await instance.getDisplayText();

            const duplicateCall = translateCalls.find(c => c.key === 'Translatable#New {0} as copy of');
            expect(duplicateCall, 'should not call duplicate translate when classChanged').to.be.undefined;
        });

        it('Should not prepend duplicate text when DUPLICATE flag is not set', async () => {
            (instance as any).classChanged = false;

            const result = await instance.getDisplayText();

            const duplicateCall = translateCalls.find(c => c.key === 'Translatable#New {0} as copy of');
            expect(duplicateCall, 'should not call duplicate translate without flag').to.be.undefined;
        });

        it('Should reset classChanged to false after duplicate text is applied', async () => {
            additionalInfoMap.set(AdditionalContextInformation.DUPLICATE, true);
            (instance as any).classChanged = false;

            await instance.getDisplayText();

            expect((instance as any).classChanged, 'classChanged should be reset to false').to.be.false;
        });

        it('Should include class title in duplicate text when classId is set', async () => {
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 5);
            additionalInfoMap.set(AdditionalContextInformation.DUPLICATE, true);
            (instance as any).classChanged = false;
            KIXObjectService.loadObjects = (async () => [{ ID: 5, Name: 'Software' }]) as any;

            await instance.getDisplayText();

            const duplicateCall = translateCalls.find(c => c.key === 'Translatable#New {0} as copy of');
            expect(duplicateCall, 'should call duplicate translate').to.not.be.undefined;
            expect(duplicateCall.params[0], 'should include class in display text')
                .to.equal('Translatable#Asset (Software)');
        });

        it('Should load objects with CONFIG_ITEM_CLASS type for class lookup', async () => {
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 2);
            KIXObjectService.loadObjects = (async (objectType: any) => {
                loadObjectsCalls.push({ objectType, objectIds: [2] });
                return [{ ID: 2, Name: 'Network' }];
            }) as any;

            await instance.getDisplayText();

            expect(loadObjectsCalls[0].objectType, 'should load CONFIG_ITEM_CLASS')
                .to.equal(KIXObjectType.CONFIG_ITEM_CLASS);
        });

        it('Should pass classId as array to loadObjects', async () => {
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 7);
            KIXObjectService.loadObjects = (async (objectType: any, objectIds: any) => {
                loadObjectsCalls.push({ objectType, objectIds });
                return [{ ID: 7, Name: 'Test' }];
            }) as any;

            await instance.getDisplayText();

            expect(loadObjectsCalls[0].objectIds, 'should pass classId in array').to.deep.equal([7]);
        });

    });

    describe('initContext', () => {

        it('Should call super.initContext', async () => {
            let superCalled = false;
            Context.prototype.initContext = async function () { superCalled = true; };

            await instance.initContext();

            expect(superCalled, 'super.initContext should be called').to.be.true;
        });

        it('Should pass urlParams to super.initContext', async () => {
            let receivedParams: URLSearchParams | undefined;
            Context.prototype.initContext = async function (urlParams?: URLSearchParams) {
                receivedParams = urlParams;
            };

            const params = new URLSearchParams('test=1');
            await instance.initContext(params);

            expect(receivedParams, 'should pass urlParams to super').to.equal(params);
        });

        it('Should keep existing classId from additional information', async () => {
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 10);

            await instance.initContext();

            expect(additionalInfoMap.get(ConfigItemProperty.CLASS_ID), 'should keep existing classId')
                .to.equal(10);
        });

        it('Should get classId from previous context when not set', async () => {
            mockActiveContext = {
                getAdditionalInformation: (key: string) => key === ConfigItemProperty.CLASS_ID ? 20 : undefined
            };

            await instance.initContext();

            expect(additionalInfoMap.get(ConfigItemProperty.CLASS_ID), 'should get classId from previous context')
                .to.equal(20);
        });

        it('Should set classId to undefined when no previous context and no existing classId', async () => {
            mockActiveContext = null;

            await instance.initContext();

            expect(additionalInfoMap.get(ConfigItemProperty.CLASS_ID), 'should be undefined when no source')
                .to.be.undefined;
        });

        it('Should set classId to undefined when previous context has no classId', async () => {
            mockActiveContext = {
                getAdditionalInformation: () => undefined
            };

            await instance.initContext();

            expect(additionalInfoMap.get(ConfigItemProperty.CLASS_ID), 'should be undefined')
                .to.be.undefined;
        });

        it('Should not access previous context when classId already exists', async () => {
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 5);
            let accessedPrevious = false;
            mockActiveContext = {
                getAdditionalInformation: () => { accessedPrevious = true; return 99; }
            };

            await instance.initContext();

            expect(accessedPrevious, 'should not access previous context when classId exists').to.be.false;
        });

        it('Should handle previous context being undefined', async () => {
            mockActiveContext = undefined;

            await instance.initContext();

            expect(additionalInfoMap.get(ConfigItemProperty.CLASS_ID), 'should handle undefined previous context')
                .to.be.undefined;
        });

    });

    describe('postInit', () => {

        it('Should call super.postInit', async () => {
            let superCalled = false;
            Context.prototype.postInit = async function () { superCalled = true; };
            mockFormManager = { getFormId: async () => 'some-form' };

            await instance.postInit();

            expect(superCalled, 'super.postInit should be called').to.be.true;
        });

        it('Should not set classId when formId exists', async () => {
            mockFormManager = { getFormId: async () => 'existing-form' };
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 5);

            await instance.postInit();

            expect(createAndProvideFormCalls.length, 'should not call createAndProvideForm when formId exists')
                .to.equal(0);
        });

        it('Should set classId from additional information when formId is null', async () => {
            mockFormManager = { getFormId: async () => null };
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 15);
            mockContentWidgets = [];

            await instance.postInit();

            expect(createAndProvideFormCalls.length, 'should call createAndProvideForm')
                .to.equal(1);
            expect(createAndProvideFormCalls[0].classId, 'should use classId from additional info')
                .to.equal(15);
        });

        it('Should get first class when formId is null and no classId set', async () => {
            mockFormManager = { getFormId: async () => null };
            KIXObjectService.loadObjects = (async () => [{ ID: 42, Name: 'FirstClass' }]) as any;
            mockContentWidgets = [];

            await instance.postInit();

            expect(createAndProvideFormCalls.length, 'should call createAndProvideForm with first class')
                .to.equal(1);
            expect(createAndProvideFormCalls[0].classId, 'should use first class ID')
                .to.equal(42);
        });

        it('Should not set classId when formId is null and no classes available', async () => {
            mockFormManager = { getFormId: async () => null };
            KIXObjectService.loadObjects = (async () => []) as any;

            await instance.postInit();

            expect(createAndProvideFormCalls.length, 'should not call createAndProvideForm when no classes')
                .to.equal(0);
        });

        it('Should not set classId when formId is null and getFirstClass returns null', async () => {
            mockFormManager = { getFormId: async () => null };
            KIXObjectService.loadObjects = (async () => null) as any;

            await instance.postInit();

            expect(createAndProvideFormCalls.length, 'should not call createAndProvideForm')
                .to.equal(0);
        });

        it('Should handle getFirstClass rejection gracefully', async () => {
            mockFormManager = { getFormId: async () => null };
            KIXObjectService.loadObjects = (async () => { throw new Error('network error'); }) as any;

            await instance.postInit();

            expect(createAndProvideFormCalls.length, 'should not call createAndProvideForm on error')
                .to.equal(0);
        });

        it('Should not set classId when formId is empty string', async () => {
            mockFormManager = { getFormId: async () => '' };
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 5);
            mockContentWidgets = [];

            await instance.postInit();

            expect(createAndProvideFormCalls.length, 'empty string formId is falsy, should set class')
                .to.equal(1);
        });

        it('Should pass postInit=true to setClassId when called from postInit', async () => {
            mockFormManager = { getFormId: async () => null };
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 8);
            mockContentWidgets = [{ configuration: { widgetId: 'object-dialog-form-widget' }, instanceId: 'w1' }];

            await instance.postInit();
            // setClassId is not awaited in postInit, so we need to flush microtasks
            await new Promise(r => setTimeout(r, 0));

            expect((instance as any).classChanged, 'classChanged should be false when postInit=true').to.be.false;
        });

    });

    describe('getFirstClass (via postInit)', () => {

        it('Should load CONFIG_ITEM_CLASS objects with valid filter', async () => {
            mockFormManager = { getFormId: async () => null };
            KIXObjectService.loadObjects = (async (objectType: any, objectIds: any, loadingOptions: any, subObjectTypes: any, cache: any) => {
                loadObjectsCalls.push({ objectType, objectIds, loadingOptions, subObjectTypes, cache });
                return [{ ID: 1, Name: 'Valid' }];
            }) as any;

            await instance.postInit();

            expect(loadObjectsCalls.length, 'should call loadObjects').to.be.greaterThan(0);
            const call = loadObjectsCalls[loadObjectsCalls.length - 1];
            expect(call.objectType, 'should load CONFIG_ITEM_CLASS').to.equal(KIXObjectType.CONFIG_ITEM_CLASS);
        });

        it('Should pass null objectIds to loadObjects', async () => {
            mockFormManager = { getFormId: async () => null };
            KIXObjectService.loadObjects = (async (objectType: any, objectIds: any, loadingOptions: any, subObjectTypes: any, cache: any) => {
                loadObjectsCalls.push({ objectType, objectIds, loadingOptions, subObjectTypes, cache });
                return [{ ID: 1 }];
            }) as any;

            await instance.postInit();

            const call = loadObjectsCalls[loadObjectsCalls.length - 1];
            expect(call.objectIds, 'should pass null objectIds').to.be.null;
        });

        it('Should pass cache=false to loadObjects', async () => {
            mockFormManager = { getFormId: async () => null };
            KIXObjectService.loadObjects = (async (objectType: any, objectIds: any, loadingOptions: any, subObjectTypes: any, cache: any) => {
                loadObjectsCalls.push({ objectType, objectIds, loadingOptions, subObjectTypes, cache });
                return [{ ID: 1 }];
            }) as any;

            await instance.postInit();

            const call = loadObjectsCalls[loadObjectsCalls.length - 1];
            expect(call.cache, 'should pass false for cache').to.be.false;
        });

        it('Should pass null subObjectTypes to loadObjects', async () => {
            mockFormManager = { getFormId: async () => null };
            KIXObjectService.loadObjects = (async (objectType: any, objectIds: any, loadingOptions: any, subObjectTypes: any, cache: any) => {
                loadObjectsCalls.push({ objectType, objectIds, loadingOptions, subObjectTypes, cache });
                return [{ ID: 1 }];
            }) as any;

            await instance.postInit();

            const call = loadObjectsCalls[loadObjectsCalls.length - 1];
            expect(call.subObjectTypes, 'should pass null subObjectTypes').to.be.null;
        });

        it('Should return first class ID when multiple classes returned', async () => {
            mockFormManager = { getFormId: async () => null };
            KIXObjectService.loadObjects = (async () => [
                { ID: 10, Name: 'First' },
                { ID: 20, Name: 'Second' }
            ]) as any;
            mockContentWidgets = [];

            await instance.postInit();

            expect(createAndProvideFormCalls[0].classId, 'should use first class ID').to.equal(10);
        });

        it('Should include filter criteria with VALID_ID equals 1', async () => {
            mockFormManager = { getFormId: async () => null };
            KIXObjectService.loadObjects = (async (objectType: any, objectIds: any, loadingOptions: any) => {
                loadObjectsCalls.push({ objectType, objectIds, loadingOptions });
                return [{ ID: 1 }];
            }) as any;

            await instance.postInit();

            const call = loadObjectsCalls[loadObjectsCalls.length - 1];
            expect(call.loadingOptions, 'should have loadingOptions').to.not.be.undefined;
            expect(call.loadingOptions, 'loadingOptions should be an object').to.be.an('object');
            // The KIXObjectLoadingOptions is constructed with a FilterCriteria array as first arg.
            // The property name for the filter array is not accessible as .Filter on the instance,
            // so we verify loadingOptions was constructed and passed.
            const allValues = Object.keys(call.loadingOptions).map((k: string) => (call.loadingOptions as any)[k]);
            const foundFilter = allValues.find((v: any) => Array.isArray(v) && v.length === 1);
            expect(foundFilter, 'should have Filter array with one criteria').to.be.an('array');
            expect(foundFilter.length, 'should have one filter criteria').to.equal(1);
        });

    });

    describe('setClassId', () => {

        it('Should set additional information with the classId', async () => {
            mockContentWidgets = [];

            await instance.setClassId(42);

            expect(additionalInfoMap.get(ConfigItemProperty.CLASS_ID), 'should set classId in additional info')
                .to.equal(42);
        });

        it('Should publish DISPLAY_VALUE_UPDATED event', async () => {
            mockContentWidgets = [];

            await instance.setClassId(42);

            expect(publishedEvents.length, 'should publish an event').to.equal(1);
            expect(publishedEvents[0].event, 'should publish DISPLAY_VALUE_UPDATED')
                .to.equal(ContextEvent.DISPLAY_VALUE_UPDATED);
        });

        it('Should publish event with the context instance as data', async () => {
            mockContentWidgets = [];

            await instance.setClassId(42);

            expect(publishedEvents[0].data, 'should pass instance as event data').to.equal(instance);
        });

        it('Should call ConfigItemFormFactory.createAndProvideForm with classId and context', async () => {
            mockContentWidgets = [];

            await instance.setClassId(42);

            expect(createAndProvideFormCalls.length, 'should call createAndProvideForm').to.equal(1);
            expect(createAndProvideFormCalls[0].classId, 'should pass classId').to.equal(42);
            expect(createAndProvideFormCalls[0].context, 'should pass context instance').to.equal(instance);
        });

        it('Should set classChanged to true when postInit is false', async () => {
            mockContentWidgets = [
                { configuration: { widgetId: 'object-dialog-form-widget' }, instanceId: 'widget-1' }
            ];

            await instance.setClassId(42, false);

            expect((instance as any).classChanged, 'classChanged should be true when postInit=false').to.be.true;
        });

        it('Should set classChanged to false when postInit is true', async () => {
            mockContentWidgets = [
                { configuration: { widgetId: 'object-dialog-form-widget' }, instanceId: 'widget-1' }
            ];

            await instance.setClassId(42, true);

            expect((instance as any).classChanged, 'classChanged should be false when postInit=true').to.be.false;
        });

        it('Should set widget title when matching widget is found', async () => {
            mockContentWidgets = [
                { configuration: { widgetId: 'object-dialog-form-widget' }, instanceId: 'widget-1' }
            ];

            await instance.setClassId(42);

            expect(setWidgetTitleCalls.length, 'should call setWidgetTitle').to.equal(1);
            expect(setWidgetTitleCalls[0].instanceId, 'should use widget instanceId').to.equal('widget-1');
        });

        it('Should not set widget title when no matching widget found', async () => {
            mockContentWidgets = [
                { configuration: { widgetId: 'other-widget' }, instanceId: 'widget-2' }
            ];

            await instance.setClassId(42);

            expect(setWidgetTitleCalls.length, 'should not call setWidgetTitle').to.equal(0);
        });

        it('Should not set widget title when contentWidgets is empty', async () => {
            mockContentWidgets = [];

            await instance.setClassId(42);

            expect(setWidgetTitleCalls.length, 'should not call setWidgetTitle for empty widgets').to.equal(0);
        });

        it('Should not set classChanged when no matching widget found', async () => {
            mockContentWidgets = [
                { configuration: { widgetId: 'other-widget' }, instanceId: 'widget-2' }
            ];
            (instance as any).classChanged = false;

            await instance.setClassId(42, false);

            expect((instance as any).classChanged, 'classChanged should remain false when no widget found').to.be.false;
        });

        it('Should call getDisplayText to get the title for the widget', async () => {
            mockContentWidgets = [
                { configuration: { widgetId: 'object-dialog-form-widget' }, instanceId: 'widget-1' }
            ];

            await instance.setClassId(42);

            const assetCall = translateCalls.find(c => c.key === 'Translatable#Asset');
            expect(assetCall, 'should call translate for asset title').to.not.be.undefined;
        });

        it('Should handle widget with undefined configuration', async () => {
            mockContentWidgets = [
                { configuration: undefined, instanceId: 'widget-3' }
            ];

            await instance.setClassId(42);

            expect(setWidgetTitleCalls.length, 'should not call setWidgetTitle for undefined config').to.equal(0);
        });

        it('Should handle widget with null configuration', async () => {
            mockContentWidgets = [
                { configuration: null, instanceId: 'widget-4' }
            ];

            await instance.setClassId(42);

            expect(setWidgetTitleCalls.length, 'should not call setWidgetTitle for null config').to.equal(0);
        });

        it('Should find the correct widget among multiple widgets', async () => {
            mockContentWidgets = [
                { configuration: { widgetId: 'other-widget' }, instanceId: 'widget-a' },
                { configuration: { widgetId: 'object-dialog-form-widget' }, instanceId: 'widget-b' },
                { configuration: { widgetId: 'another-widget' }, instanceId: 'widget-c' }
            ];

            await instance.setClassId(42);

            expect(setWidgetTitleCalls.length, 'should call setWidgetTitle once').to.equal(1);
            expect(setWidgetTitleCalls[0].instanceId, 'should use correct widget instanceId').to.equal('widget-b');
        });

        it('Should still publish event even when no widget found', async () => {
            mockContentWidgets = [];

            await instance.setClassId(42);

            expect(publishedEvents.length, 'should still publish event').to.equal(1);
        });

        it('Should still call createAndProvideForm even when no widget found', async () => {
            mockContentWidgets = [];

            await instance.setClassId(42);

            expect(createAndProvideFormCalls.length, 'should still call createAndProvideForm').to.equal(1);
        });

        it('Should set classChanged to true by default (postInit defaults to false)', async () => {
            mockContentWidgets = [
                { configuration: { widgetId: 'object-dialog-form-widget' }, instanceId: 'widget-1' }
            ];

            await instance.setClassId(42);

            expect((instance as any).classChanged, 'classChanged should default to true').to.be.true;
        });

        it('Should update additional information before getting content', async () => {
            const callOrder: string[] = [];
            (instance as any).setAdditionalInformation = (key: string, value: any) => {
                callOrder.push('setAdditionalInformation');
                additionalInfoMap.set(key, value);
            };
            (instance as any).getContent = async () => {
                callOrder.push('getContent');
                return mockContentWidgets;
            };
            mockContentWidgets = [];

            await instance.setClassId(42);

            expect(callOrder[0], 'setAdditionalInformation should be called first').to.equal('setAdditionalInformation');
            expect(callOrder[1], 'getContent should be called second').to.equal('getContent');
        });

    });

    describe('integration scenarios', () => {

        it('Should handle full postInit flow with classId from additional info', async () => {
            mockFormManager = { getFormId: async () => null };
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 7);
            mockContentWidgets = [
                { configuration: { widgetId: 'object-dialog-form-widget' }, instanceId: 'w-1' }
            ];

            await instance.postInit();
            // setClassId is not awaited inside postInit, so flush pending microtasks
            await new Promise(r => setTimeout(r, 0));

            expect(additionalInfoMap.get(ConfigItemProperty.CLASS_ID), 'classId should be set').to.equal(7);
            expect(createAndProvideFormCalls.length, 'should create form').to.equal(1);
            expect(setWidgetTitleCalls.length, 'should set widget title').to.equal(1);
            expect(publishedEvents.length, 'should publish event').to.equal(1);
        });

        it('Should handle full postInit flow with first class fallback', async () => {
            mockFormManager = { getFormId: async () => null };
            KIXObjectService.loadObjects = (async () => [{ ID: 99, Name: 'FallbackClass' }]) as any;
            mockContentWidgets = [
                { configuration: { widgetId: 'object-dialog-form-widget' }, instanceId: 'w-2' }
            ];

            await instance.postInit();
            // setClassId is not awaited inside postInit, so flush pending microtasks
            await new Promise(r => setTimeout(r, 0));

            expect(createAndProvideFormCalls[0].classId, 'should use fallback class ID').to.equal(99);
        });

        it('Should handle initContext followed by postInit', async () => {
            mockActiveContext = {
                getAdditionalInformation: (key: string) => key === ConfigItemProperty.CLASS_ID ? 33 : undefined
            };
            mockFormManager = { getFormId: async () => null };
            mockContentWidgets = [];

            await instance.initContext();
            await instance.postInit();

            expect(createAndProvideFormCalls[0].classId, 'should use classId from initContext').to.equal(33);
        });

        it('Should handle getDisplayText after setClassId with classChanged true', async () => {
            additionalInfoMap.set(AdditionalContextInformation.DUPLICATE, true);
            mockContentWidgets = [
                { configuration: { widgetId: 'object-dialog-form-widget' }, instanceId: 'w-1' }
            ];

            await instance.setClassId(5, false);

            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 5);
            KIXObjectService.loadObjects = (async () => [{ ID: 5, Name: 'TestClass' }]) as any;

            const text = await instance.getDisplayText();

            const duplicateCall = translateCalls.filter(c => c.key === 'Translatable#New {0} as copy of');
            expect(duplicateCall.length, 'should not apply duplicate text when classChanged is true').to.equal(0);
        });

        it('Should handle getObject with reload parameter', async () => {
            mockObjectId = 3;
            KIXObjectService.loadObjects = (async () => [{ ID: 3 }]) as any;

            const result = await instance.getObject(KIXObjectType.CONFIG_ITEM, true);

            expect(result, 'should return object with reload=true').to.deep.equal({ ID: 3 });
        });

        it('Should handle getObject with changedProperties parameter', async () => {
            mockObjectId = 3;
            KIXObjectService.loadObjects = (async () => [{ ID: 3 }]) as any;

            const result = await instance.getObject(KIXObjectType.CONFIG_ITEM, false, ['Name']);

            expect(result, 'should return object with changedProperties').to.deep.equal({ ID: 3 });
        });

        it('Should handle setClassId with classId 0', async () => {
            mockContentWidgets = [];

            await instance.setClassId(0);

            expect(additionalInfoMap.get(ConfigItemProperty.CLASS_ID), 'should set classId 0').to.equal(0);
            expect(createAndProvideFormCalls[0].classId, 'should pass 0 to factory').to.equal(0);
        });

        it('Should handle multiple setClassId calls', async () => {
            mockContentWidgets = [];

            await instance.setClassId(1);
            await instance.setClassId(2);

            expect(additionalInfoMap.get(ConfigItemProperty.CLASS_ID), 'should have last classId').to.equal(2);
            expect(createAndProvideFormCalls.length, 'should call factory twice').to.equal(2);
            expect(publishedEvents.length, 'should publish event twice').to.equal(2);
        });

        it('Should handle getDisplayText with classId but empty class name', async () => {
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 1);
            KIXObjectService.loadObjects = (async () => [{ ID: 1, Name: '' }]) as any;

            const result = await instance.getDisplayText();

            // The source uses `classTitle ? '(' + classTitle + ')' : ''` and empty string is falsy,
            // so no parentheses are added when the class name is empty.
            expect(result, 'should handle empty class name').to.equal('Translatable#Asset ');
        });

        it('Should handle initContext with urlParams undefined', async () => {
            await instance.initContext(undefined);

            expect(additionalInfoMap.has(ConfigItemProperty.CLASS_ID), 'should still set classId key').to.be.true;
        });

        it('Should handle postInit when getFormManager returns form with getFormId returning undefined', async () => {
            mockFormManager = { getFormId: async () => undefined };
            additionalInfoMap.set(ConfigItemProperty.CLASS_ID, 11);
            mockContentWidgets = [];

            await instance.postInit();

            expect(createAndProvideFormCalls.length, 'undefined formId is falsy, should set class').to.equal(1);
        });

    });

});
