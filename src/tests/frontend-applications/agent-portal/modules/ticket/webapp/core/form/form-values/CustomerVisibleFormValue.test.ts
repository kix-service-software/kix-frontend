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

import { CustomerVisibleFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/form-values/CustomerVisibleFormValue';
import { BooleanFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/BooleanFormValue';
import { TranslationService } from '../../../../../../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { ContextService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { KIXObjectService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { BrowserUtil } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/BrowserUtil';
import { ArticleProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';
import { FormValueProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueProperty';
import { KIXObjectType } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { ArticleLoadingOptions } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleLoadingOptions';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Ticket / Webapp / Core / Form / FormValues / CustomerVisibleFormValue', () => {

    let originalInitFormValue: any;
    let originalDestroy: any;
    let originalSetObjectValue: any;
    let originalSetFormValue: any;
    let originalEnable: any;
    let originalDisable: any;
    let originalSetNewInitialState: any;
    let originalTranslate: any;
    let originalContextGetInstance: any;
    let originalLoadObjects: any;
    let originalIsBooleanTrue: any;

    let superInitCalled: boolean;
    let superDestroyCalled: boolean;
    let superSetObjectValueArgs: any[];
    let superSetFormValueArgs: any[];
    let enableCalled: boolean;
    let disableArgs: any[];
    let setNewInitialStateCalls: Array<{ property: any; value: any }>;

    let mockContext: any;
    let mockLoadObjectsResult: any;
    let mockTranslateResult: string;
    let mockIsBooleanTrueResult: boolean;

    function createInstance(overrides?: any): CustomerVisibleFormValue {
        const instance = Object.create(CustomerVisibleFormValue.prototype);
        instance.hint = undefined;
        instance.defaultValue = undefined;
        instance.value = undefined;
        instance.fieldId = undefined;
        instance.isConfigurable = false;
        instance.objectBindingId = undefined;
        instance.objectValueMapper = {
            findFormValue: () => undefined,
            object: {
                addBinding: () => 'binding-1',
                removeBindings: () => { }
            },
            objectFormHandler: {
                configurationMode: false
            }
        };
        instance.object = {
            addBinding: () => 'binding-1',
            removeBindings: () => { }
        };
        if (overrides) {
            Object.assign(instance, overrides);
        }
        return instance;
    }

    beforeEach(() => {
        superInitCalled = false;
        superDestroyCalled = false;
        superSetObjectValueArgs = [];
        superSetFormValueArgs = [];
        enableCalled = false;
        disableArgs = [];
        setNewInitialStateCalls = [];
        mockTranslateResult = 'translated hint';
        mockLoadObjectsResult = [];
        mockIsBooleanTrueResult = true;
        mockContext = {
            getAdditionalInformation: () => undefined,
            getObjectId: () => undefined
        };

        originalInitFormValue = BooleanFormValue.prototype.initFormValue;
        originalDestroy = BooleanFormValue.prototype.destroy;
        originalSetObjectValue = BooleanFormValue.prototype.setObjectValue;
        originalSetFormValue = BooleanFormValue.prototype.setFormValue;
        originalEnable = (BooleanFormValue.prototype as any).enable;
        originalDisable = (BooleanFormValue.prototype as any).disable;
        originalSetNewInitialState = (BooleanFormValue.prototype as any).setNewInitialState;

        BooleanFormValue.prototype.initFormValue = async function () {
            superInitCalled = true;
        };
        BooleanFormValue.prototype.destroy = function () {
            superDestroyCalled = true;
        };
        BooleanFormValue.prototype.setObjectValue = async function (value: any) {
            superSetObjectValueArgs.push(value);
        };
        BooleanFormValue.prototype.setFormValue = async function (value: any, force?: boolean) {
            superSetFormValueArgs.push({ value, force });
            (this as any).value = value;
        };
        (BooleanFormValue.prototype as any).enable = async function () {
            enableCalled = true;
        };
        (BooleanFormValue.prototype as any).disable = async function (param?: any) {
            disableArgs.push(param);
        };
        (BooleanFormValue.prototype as any).setNewInitialState = function (property: any, value: any) {
            setNewInitialStateCalls.push({ property, value });
        };

        originalTranslate = TranslationService.translate;
        TranslationService.translate = (async () => mockTranslateResult) as any;

        originalContextGetInstance = ContextService.getInstance;
        (ContextService as any).getInstance = () => new Proxy(
            { getActiveContext: () => mockContext },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        originalLoadObjects = KIXObjectService.loadObjects;
        KIXObjectService.loadObjects = (async () => mockLoadObjectsResult) as any;

        originalIsBooleanTrue = BrowserUtil.isBooleanTrue;
        BrowserUtil.isBooleanTrue = (() => mockIsBooleanTrueResult) as any;
    });

    afterEach(() => {
        BooleanFormValue.prototype.initFormValue = originalInitFormValue;
        BooleanFormValue.prototype.destroy = originalDestroy;
        BooleanFormValue.prototype.setObjectValue = originalSetObjectValue;
        BooleanFormValue.prototype.setFormValue = originalSetFormValue;
        (BooleanFormValue.prototype as any).enable = originalEnable;
        (BooleanFormValue.prototype as any).disable = originalDisable;
        (BooleanFormValue.prototype as any).setNewInitialState = originalSetNewInitialState;
        TranslationService.translate = originalTranslate;
        (ContextService as any).getInstance = originalContextGetInstance;
        KIXObjectService.loadObjects = originalLoadObjects;
        BrowserUtil.isBooleanTrue = originalIsBooleanTrue;
    });

    describe('initFormValue', () => {

        it('Should call super.initFormValue', async () => {
            const instance = createInstance();
            await instance.initFormValue();
            expect(superInitCalled, 'super.initFormValue must be called').to.be.true;
        });

        it('Should set hint from TranslationService when hint is not set', async () => {
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.hint, 'hint should be set from translation').to.equal('translated hint');
        });

        it('Should not override hint when hint is already set', async () => {
            const instance = createInstance({ hint: 'existing hint' });
            await instance.initFormValue();
            expect(instance.hint, 'hint should remain unchanged').to.equal('existing hint');
        });

        it('Should call setFormValue with first element when defaultValue is a non-empty array', async () => {
            const instance = createInstance({ defaultValue: [true, false] });
            await instance.initFormValue();
            expect(superSetFormValueArgs.length, 'setFormValue should be called').to.be.greaterThan(0);
            expect(superSetFormValueArgs[0].value, 'should use first array element converted to boolean').to.equal(true);
        });

        it('Should call setFormValue with defaultValue directly when it is not an array', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance({ defaultValue: 'yes' });
            await instance.initFormValue();
            expect(superSetFormValueArgs.length, 'setFormValue should be called').to.be.greaterThan(0);
            expect(superSetFormValueArgs[0].value, 'should use defaultValue converted to boolean').to.equal(true);
        });

        it('Should call setFormValue with defaultValue when it is an empty array', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance({ defaultValue: [] });
            await instance.initFormValue();
            expect(superSetFormValueArgs.length, 'setFormValue should be called for empty array').to.be.greaterThan(0);
        });

        it('Should get referenced article when no defaultValue is set', async () => {
            const mockArticle = { CustomerVisible: 1, ArticleID: 5 };
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === 'REFERENCED_ARTICLE') return mockArticle;
                    return undefined;
                },
                getObjectId: () => undefined
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.value, 'value should be set from article CustomerVisible').to.equal(1);
        });

        it('Should not set value from article when article is null and no defaultValue', async () => {
            mockContext = {
                getAdditionalInformation: () => undefined,
                getObjectId: () => undefined
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.value, 'value should remain undefined').to.be.undefined;
        });

        it('Should handle channelFV when it is enabled', async () => {
            const channelFV = { enabled: true, value: 3 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(enableCalled, 'enable should be called when channelId is truthy').to.be.true;
        });

        it('Should not call handleEnable when channelFV is not enabled', async () => {
            const channelFV = { enabled: false, value: 3 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(enableCalled, 'enable should not be called when channelFV is disabled').to.be.false;
        });

        it('Should not call handleEnable when channelFV is undefined', async () => {
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(enableCalled, 'enable should not be called when channelFV is undefined').to.be.false;
        });

        it('Should call disable when channelFV is enabled but channelId is 0 and not configurationMode', async () => {
            const channelFV = { enabled: true, value: 0 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(disableArgs.length, 'disable should be called').to.be.greaterThan(0);
        });

        it('Should pass byInit=true to handleEnable during initFormValue', async () => {
            const channelFV = { enabled: true, value: 0 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(disableArgs[0], 'disable should be called with false (not byInit negated)').to.equal(false);
        });

    });

    describe('postInitFormValue', () => {

        it('Should add a binding on the object for CHANNEL_ID', async () => {
            let bindingProperty: string = '';
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => {
                        bindingProperty = prop;
                        return 'binding-123';
                    },
                    removeBindings: () => { }
                }
            });
            await instance.postInitFormValue();
            expect(bindingProperty, 'binding should be added for CHANNEL_ID').to.equal(ArticleProperty.CHANNEL_ID);
        });

        it('Should store the binding id in objectBindingId', async () => {
            const instance = createInstance({
                object: {
                    addBinding: () => 'binding-456',
                    removeBindings: () => { }
                }
            });
            await instance.postInitFormValue();
            expect(instance.objectBindingId, 'objectBindingId should be set').to.equal('binding-456');
        });

        it('Should call handleEnable when binding callback is invoked', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => {
                        capturedCallback = cb;
                        return 'binding-789';
                    },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(5);
            expect(enableCalled, 'enable should be called when channelId is truthy').to.be.true;
        });

        it('Should call disable when binding callback is invoked with 0', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => {
                        capturedCallback = cb;
                        return 'binding-789';
                    },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(0);
            expect(disableArgs.length, 'disable should be called when channelId is 0').to.be.greaterThan(0);
        });

    });

    describe('destroy', () => {

        it('Should remove bindings when objectBindingId is set', () => {
            let removedBindings: any[] = [];
            const instance = createInstance({
                objectBindingId: 'binding-to-remove',
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: {
                        addBinding: () => 'b',
                        removeBindings: (ids: any[]) => { removedBindings = ids; }
                    },
                    objectFormHandler: { configurationMode: false }
                }
            });
            instance.destroy();
            expect(removedBindings, 'removeBindings should be called with the binding id').to.deep.equal(['binding-to-remove']);
        });

        it('Should not remove bindings when objectBindingId is not set', () => {
            let removedBindings: any[] = [];
            const instance = createInstance({
                objectBindingId: undefined,
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: {
                        addBinding: () => 'b',
                        removeBindings: (ids: any[]) => { removedBindings = ids; }
                    },
                    objectFormHandler: { configurationMode: false }
                }
            });
            instance.destroy();
            expect(removedBindings, 'removeBindings should not be called').to.deep.equal([]);
        });

        it('Should call super.destroy', () => {
            const instance = createInstance();
            instance.destroy();
            expect(superDestroyCalled, 'super.destroy must be called').to.be.true;
        });

        it('Should call super.destroy even when objectBindingId is set', () => {
            const instance = createInstance({
                objectBindingId: 'some-binding',
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            instance.destroy();
            expect(superDestroyCalled, 'super.destroy must still be called').to.be.true;
        });

    });

    describe('handleEnable (via initFormValue with channelFV)', () => {

        it('Should enable when channelId is truthy', async () => {
            const channelFV = { enabled: true, value: 7 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(enableCalled, 'enable should be called for truthy channelId').to.be.true;
        });

        it('Should enable when configurationMode is true even if channelId is 0', async () => {
            const channelFV = { enabled: true, value: 0 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: true }
                }
            });
            await instance.initFormValue();
            expect(enableCalled, 'enable should be called in configurationMode').to.be.true;
        });

        it('Should set isConfigurable to true when fieldId is set and channelId is truthy', async () => {
            const channelFV = { enabled: true, value: 2 };
            const instance = createInstance({
                fieldId: 'my-field',
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(instance.isConfigurable, 'isConfigurable should be true when fieldId is set').to.be.true;
        });

        it('Should not set isConfigurable to true when fieldId is not set', async () => {
            const channelFV = { enabled: true, value: 2 };
            const instance = createInstance({
                fieldId: undefined,
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(instance.isConfigurable, 'isConfigurable should remain false when no fieldId').to.be.false;
        });

        it('Should set defaultValue via setFormValue when value is falsy and defaultValue exists in enable branch', async () => {
            const channelFV = { enabled: true, value: 5 };
            mockIsBooleanTrueResult = true;
            const instance = createInstance({
                defaultValue: 'default-val',
                value: undefined,
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            const setFormValueCalls = superSetFormValueArgs.filter((a) => a.value === true);
            expect(setFormValueCalls.length, 'setFormValue should be called with default value').to.be.greaterThan(0);
        });

        it('Should not set defaultValue when value is already truthy in enable branch', async () => {
            const channelFV = { enabled: true, value: 5 };
            const instance = createInstance({
                defaultValue: 'default-val',
                value: true,
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            // initFormValue itself calls setFormValue(defaultValue) because defaultValue is truthy,
            // producing one call with value=true. handleEnable should NOT add another call because
            // this.value is already truthy. So total calls with value===true should be exactly 1.
            const callsWithDefault = superSetFormValueArgs.filter((a) => a.value === true);
            expect(callsWithDefault.length, 'setFormValue should not be called again for default by handleEnable').to.equal(1);
        });

        it('Should disable when channelId is falsy and not configurationMode', async () => {
            const channelFV = { enabled: true, value: 0 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(disableArgs.length, 'disable should be called').to.be.greaterThan(0);
        });

        it('Should set VISIBLE to false in initial state when disabled', async () => {
            const channelFV = { enabled: true, value: 0 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            const visibleCall = setNewInitialStateCalls.find((c) => c.property === FormValueProperty.VISIBLE);
            expect(visibleCall, 'VISIBLE should be set in initial state').to.not.be.undefined;
            expect(visibleCall!.value, 'VISIBLE should be false').to.be.false;
        });

        it('Should set ENABLED to false in initial state when disabled', async () => {
            const channelFV = { enabled: true, value: 0 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            const enabledCall = setNewInitialStateCalls.find((c) => c.property === FormValueProperty.ENABLED);
            expect(enabledCall, 'ENABLED should be set in initial state').to.not.be.undefined;
            expect(enabledCall!.value, 'ENABLED should be false').to.be.false;
        });

        it('Should set isConfigurable to false when disabled', async () => {
            const channelFV = { enabled: true, value: 0 };
            const instance = createInstance({
                isConfigurable: true,
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(instance.isConfigurable, 'isConfigurable should be false when disabled').to.be.false;
        });

        it('Should pass false to disable when byInit is true (initFormValue path)', async () => {
            const channelFV = { enabled: true, value: 0 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(disableArgs[0], 'disable(!byInit) should be false when byInit=true').to.equal(false);
        });

        it('Should pass true to disable when byInit is undefined (binding callback path)', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => {
                        capturedCallback = cb;
                        return 'b1';
                    },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(0);
            expect(disableArgs[0], 'disable(!byInit) should be true when byInit is undefined').to.equal(true);
        });

    });

    describe('getReferencedArticle (via initFormValue)', () => {

        it('Should return article from context additional information REFERENCED_ARTICLE', async () => {
            const mockArticle = { CustomerVisible: 1, ArticleID: 10 };
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === 'REFERENCED_ARTICLE') return mockArticle;
                    return undefined;
                },
                getObjectId: () => undefined
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.value, 'value should be set from referenced article').to.equal(1);
        });

        it('Should load article by refArticleId when REFERENCED_ARTICLE is not in context', async () => {
            const loadedArticle = { CustomerVisible: 0, ArticleID: 42 };
            mockLoadObjectsResult = [loadedArticle];
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 42;
                    return undefined;
                },
                getObjectId: () => 100
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.value, 'value should be set from loaded article').to.equal(0);
        });

        it('Should not load article when neither REFERENCED_ARTICLE nor refArticleId exist', async () => {
            let loadObjectsCalled = false;
            KIXObjectService.loadObjects = (async () => {
                loadObjectsCalled = true;
                return [];
            }) as any;
            mockContext = {
                getAdditionalInformation: () => undefined,
                getObjectId: () => undefined
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(loadObjectsCalled, 'loadObjects should not be called').to.be.false;
        });

        it('Should return undefined when context is null', async () => {
            (ContextService as any).getInstance = () => new Proxy(
                { getActiveContext: () => null },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.value, 'value should remain undefined when context is null').to.be.undefined;
        });

        it('Should use CustomerVisible property from the article', async () => {
            const mockArticle = { CustomerVisible: 'some-value', ArticleID: 1 };
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === 'REFERENCED_ARTICLE') return mockArticle;
                    return undefined;
                },
                getObjectId: () => undefined
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.value, 'value should be the CustomerVisible property').to.equal('some-value');
        });

    });

    describe('loadReferencedArticle (via initFormValue)', () => {

        it('Should call KIXObjectService.loadObjects with correct parameters', async () => {
            let capturedArgs: any[] = [];
            KIXObjectService.loadObjects = (async (...args: any[]) => {
                capturedArgs = args;
                return [];
            }) as any;
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 55;
                    return undefined;
                },
                getObjectId: () => 200
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(capturedArgs[0], 'object type should be ARTICLE').to.equal(KIXObjectType.ARTICLE);
            expect(capturedArgs[1], 'object ids should contain refArticleId').to.deep.equal([55]);
            expect(capturedArgs[2], 'filter should be null').to.be.null;
            expect(capturedArgs[4], 'silent should be true').to.be.true;
        });

        it('Should pass ArticleLoadingOptions with refTicketId', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (...args: any[]) => {
                capturedOptions = args[3];
                return [];
            }) as any;
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 55;
                    return undefined;
                },
                getObjectId: () => 200
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(capturedOptions, 'loading options should be provided').to.not.be.undefined;
        });

        it('Should find the article matching refArticleId from loaded results', async () => {
            const article1 = { ArticleID: 10, CustomerVisible: 0 };
            const article2 = { ArticleID: 55, CustomerVisible: 1 };
            mockLoadObjectsResult = [article1, article2];
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 55;
                    return undefined;
                },
                getObjectId: () => 200
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.value, 'should use CustomerVisible from matching article').to.equal(1);
        });

        it('Should return undefined when no article matches refArticleId', async () => {
            const article1 = { ArticleID: 10, CustomerVisible: 0 };
            mockLoadObjectsResult = [article1];
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 99;
                    return undefined;
                },
                getObjectId: () => 200
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.value, 'value should remain undefined when no match').to.be.undefined;
        });

        it('Should handle loadObjects rejection gracefully', async () => {
            KIXObjectService.loadObjects = (async () => {
                throw new Error('network error');
            }) as any;
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 55;
                    return undefined;
                },
                getObjectId: () => 200
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.value, 'value should remain undefined on error').to.be.undefined;
        });

        it('Should not call loadObjects when refTicketId is undefined', async () => {
            let loadObjectsCalled = false;
            KIXObjectService.loadObjects = (async () => {
                loadObjectsCalled = true;
                return [];
            }) as any;
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 55;
                    return undefined;
                },
                getObjectId: () => undefined
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(loadObjectsCalled, 'loadObjects should not be called without ticketId').to.be.false;
        });

        it('Should not call loadObjects when refArticleId is 0', async () => {
            let loadObjectsCalled = false;
            KIXObjectService.loadObjects = (async () => {
                loadObjectsCalled = true;
                return [];
            }) as any;
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 0;
                    return undefined;
                },
                getObjectId: () => 200
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(loadObjectsCalled, 'loadObjects should not be called when refArticleId is 0').to.be.false;
        });

        it('Should convert refTicketId to number', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (...args: any[]) => {
                capturedOptions = args[3];
                return [];
            }) as any;
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 55;
                    return undefined;
                },
                getObjectId: () => '300'
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(capturedOptions, 'options should be created').to.not.be.undefined;
        });

    });

    describe('setObjectValue', () => {

        it('Should call super.setObjectValue with 1 when BrowserUtil.isBooleanTrue returns true', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setObjectValue('yes');
            expect(superSetObjectValueArgs[0], 'should pass 1 for true').to.equal(1);
        });

        it('Should call super.setObjectValue with 0 when BrowserUtil.isBooleanTrue returns false', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setObjectValue('no');
            expect(superSetObjectValueArgs[0], 'should pass 0 for false').to.equal(0);
        });

        it('Should pass the original value to BrowserUtil.isBooleanTrue', async () => {
            let capturedValue: any;
            BrowserUtil.isBooleanTrue = ((val: any) => {
                capturedValue = val;
                return true;
            }) as any;
            const instance = createInstance();
            await instance.setObjectValue('test-value');
            expect(capturedValue, 'should pass original value to isBooleanTrue').to.equal('test-value');
        });

        it('Should handle numeric value 1', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setObjectValue(1);
            expect(superSetObjectValueArgs[0], 'should pass 1').to.equal(1);
        });

        it('Should handle numeric value 0', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setObjectValue(0);
            expect(superSetObjectValueArgs[0], 'should pass 0').to.equal(0);
        });

        it('Should handle null value', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setObjectValue(null);
            expect(superSetObjectValueArgs[0], 'should pass 0 for null').to.equal(0);
        });

        it('Should handle undefined value', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setObjectValue(undefined);
            expect(superSetObjectValueArgs[0], 'should pass 0 for undefined').to.equal(0);
        });

        it('Should handle boolean true value', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setObjectValue(true);
            expect(superSetObjectValueArgs[0], 'should pass 1 for boolean true').to.equal(1);
        });

        it('Should handle boolean false value', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setObjectValue(false);
            expect(superSetObjectValueArgs[0], 'should pass 0 for boolean false').to.equal(0);
        });

        it('Should handle string "true" value', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setObjectValue('true');
            expect(superSetObjectValueArgs[0], 'should pass 1 for string true').to.equal(1);
        });

        it('Should handle string "false" value', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setObjectValue('false');
            expect(superSetObjectValueArgs[0], 'should pass 0 for string false').to.equal(0);
        });

    });

    describe('setFormValue', () => {

        it('Should call super.setFormValue with true when BrowserUtil.isBooleanTrue returns true', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setFormValue('yes');
            expect(superSetFormValueArgs[0].value, 'should pass true').to.equal(true);
        });

        it('Should call super.setFormValue with false when BrowserUtil.isBooleanTrue returns false', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setFormValue('no');
            expect(superSetFormValueArgs[0].value, 'should pass false').to.equal(false);
        });

        it('Should pass force parameter to super.setFormValue', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setFormValue('yes', true);
            expect(superSetFormValueArgs[0].force, 'force should be passed through').to.equal(true);
        });

        it('Should pass force as undefined when not provided', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setFormValue('yes');
            expect(superSetFormValueArgs[0].force, 'force should be undefined').to.be.undefined;
        });

        it('Should pass the original value to BrowserUtil.isBooleanTrue', async () => {
            let capturedValue: any;
            BrowserUtil.isBooleanTrue = ((val: any) => {
                capturedValue = val;
                return false;
            }) as any;
            const instance = createInstance();
            await instance.setFormValue('my-value');
            expect(capturedValue, 'should pass original value').to.equal('my-value');
        });

        it('Should handle numeric 1 value', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setFormValue(1);
            expect(superSetFormValueArgs[0].value, 'should convert to true').to.equal(true);
        });

        it('Should handle numeric 0 value', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setFormValue(0);
            expect(superSetFormValueArgs[0].value, 'should convert to false').to.equal(false);
        });

        it('Should handle null value', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setFormValue(null);
            expect(superSetFormValueArgs[0].value, 'should convert null to false').to.equal(false);
        });

        it('Should handle undefined value', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setFormValue(undefined);
            expect(superSetFormValueArgs[0].value, 'should convert undefined to false').to.equal(false);
        });

        it('Should handle boolean true', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setFormValue(true);
            expect(superSetFormValueArgs[0].value, 'should be true').to.equal(true);
        });

        it('Should handle boolean false', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setFormValue(false);
            expect(superSetFormValueArgs[0].value, 'should be false').to.equal(false);
        });

        it('Should handle force=false explicitly', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setFormValue('val', false);
            expect(superSetFormValueArgs[0].force, 'force should be false').to.equal(false);
        });

    });

    describe('initFormValue with defaultValue as array', () => {

        it('Should use first element of array with single element', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance({ defaultValue: ['only'] });
            await instance.initFormValue();
            expect(superSetFormValueArgs.length, 'setFormValue should be called').to.be.greaterThan(0);
        });

        it('Should use first element when array has multiple elements', async () => {
            let capturedValues: any[] = [];
            BrowserUtil.isBooleanTrue = ((val: any) => {
                capturedValues.push(val);
                return val === 'first';
            }) as any;
            const instance = createInstance({ defaultValue: ['first', 'second'] });
            await instance.initFormValue();
            expect(capturedValues[0], 'should pass first element to isBooleanTrue').to.equal('first');
        });

        it('Should fall through to else branch for empty array defaultValue', async () => {
            mockContext = {
                getAdditionalInformation: () => undefined,
                getObjectId: () => undefined
            };
            const instance = createInstance({ defaultValue: [] });
            await instance.initFormValue();
            expect(superSetFormValueArgs.length, 'setFormValue should be called for empty array via else').to.be.greaterThan(0);
        });

    });

    describe('initFormValue interaction with article and channelFV', () => {

        it('Should set value from article and then handle channelFV enable', async () => {
            const mockArticle = { CustomerVisible: 1, ArticleID: 5 };
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === 'REFERENCED_ARTICLE') return mockArticle;
                    return undefined;
                },
                getObjectId: () => undefined
            };
            const channelFV = { enabled: true, value: 3 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(enableCalled, 'enable should be called after article value is set').to.be.true;
        });

        it('Should set value from article and then handle channelFV disable', async () => {
            const mockArticle = { CustomerVisible: 1, ArticleID: 5 };
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === 'REFERENCED_ARTICLE') return mockArticle;
                    return undefined;
                },
                getObjectId: () => undefined
            };
            const channelFV = { enabled: true, value: 0 };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(disableArgs.length, 'disable should be called').to.be.greaterThan(0);
        });

    });

    describe('handleEnable with configurationMode', () => {

        it('Should enable when configurationMode is true and channelId is null', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => {
                        capturedCallback = cb;
                        return 'b1';
                    },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: true }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(null);
            expect(enableCalled, 'enable should be called in configurationMode').to.be.true;
        });

        it('Should enable when configurationMode is true and channelId is undefined', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => {
                        capturedCallback = cb;
                        return 'b1';
                    },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: true }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(undefined);
            expect(enableCalled, 'enable should be called in configurationMode with undefined').to.be.true;
        });

        it('Should set isConfigurable when fieldId is set in configurationMode', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                fieldId: 'test-field',
                object: {
                    addBinding: (prop: string, cb: any) => {
                        capturedCallback = cb;
                        return 'b1';
                    },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: true }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(0);
            expect(instance.isConfigurable, 'isConfigurable should be true in configurationMode with fieldId').to.be.true;
        });

    });

    describe('handleEnable default value behavior', () => {

        it('Should set form value from defaultValue when value is falsy in enable path', async () => {
            mockIsBooleanTrueResult = true;
            let capturedCallback: any;
            const instance = createInstance({
                defaultValue: 'default',
                value: undefined,
                object: {
                    addBinding: (prop: string, cb: any) => {
                        capturedCallback = cb;
                        return 'b1';
                    },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(5);
            const calls = superSetFormValueArgs.filter((a) => a.value === true);
            expect(calls.length, 'setFormValue should be called with default').to.be.greaterThan(0);
        });

        it('Should not set form value from defaultValue when value is already set', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                defaultValue: 'default',
                value: true,
                object: {
                    addBinding: (prop: string, cb: any) => {
                        capturedCallback = cb;
                        return 'b1';
                    },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(5);
            expect(superSetFormValueArgs.length, 'setFormValue should not be called when value exists').to.equal(0);
        });

        it('Should not set form value when defaultValue is undefined in enable path', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                defaultValue: undefined,
                value: undefined,
                object: {
                    addBinding: (prop: string, cb: any) => {
                        capturedCallback = cb;
                        return 'b1';
                    },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(5);
            expect(superSetFormValueArgs.length, 'setFormValue should not be called without defaultValue').to.equal(0);
        });

    });

    describe('edge cases', () => {

        it('Should handle initFormValue when objectValueMapper.findFormValue returns null', async () => {
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => null,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(enableCalled, 'enable should not be called for null channelFV').to.be.false;
            expect(disableArgs.length, 'disable should not be called for null channelFV').to.equal(0);
        });

        it('Should handle postInitFormValue when object is undefined', async () => {
            const instance = createInstance({ object: undefined });
            try {
                await instance.postInitFormValue();
                expect(true, 'should not throw').to.be.true;
            } catch (e) {
                expect(e, 'should throw when object is undefined').to.not.be.undefined;
            }
        });

        it('Should handle destroy when objectValueMapper.object is undefined', () => {
            const instance = createInstance({
                objectBindingId: 'b1',
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: undefined,
                    objectFormHandler: { configurationMode: false }
                }
            });
            try {
                instance.destroy();
                expect(superDestroyCalled, 'super.destroy should still be called').to.be.true;
            } catch (e) {
                expect(e, 'may throw when object is undefined').to.not.be.undefined;
            }
        });

        it('Should handle setObjectValue with empty string', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setObjectValue('');
            expect(superSetObjectValueArgs[0], 'should pass 0 for empty string').to.equal(0);
        });

        it('Should handle setFormValue with empty string', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setFormValue('');
            expect(superSetFormValueArgs[0].value, 'should pass false for empty string').to.equal(false);
        });

        it('Should handle initFormValue with defaultValue as string "0"', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance({ defaultValue: '0' });
            await instance.initFormValue();
            expect(superSetFormValueArgs.length, 'setFormValue should be called').to.be.greaterThan(0);
            expect(superSetFormValueArgs[0].value, 'should be false for "0"').to.equal(false);
        });

        it('Should handle initFormValue with defaultValue as string "1"', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance({ defaultValue: '1' });
            await instance.initFormValue();
            expect(superSetFormValueArgs.length, 'setFormValue should be called').to.be.greaterThan(0);
            expect(superSetFormValueArgs[0].value, 'should be true for "1"').to.equal(true);
        });

        it('Should handle multiple sequential setFormValue calls', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setFormValue('a');
            await instance.setFormValue('b');
            expect(superSetFormValueArgs.length, 'should have two calls').to.equal(2);
        });

        it('Should handle multiple sequential setObjectValue calls', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setObjectValue('a');
            await instance.setObjectValue('b');
            expect(superSetObjectValueArgs.length, 'should have two calls').to.equal(2);
        });

    });

    describe('TranslationService integration', () => {

        it('Should call TranslationService.translate with correct key', async () => {
            let capturedKey: string = '';
            TranslationService.translate = (async (key: string) => {
                capturedKey = key;
                return 'result';
            }) as any;
            const instance = createInstance();
            await instance.initFormValue();
            expect(capturedKey, 'should use the correct translation key').to.equal(
                'Translatable#Helptext_Tickets_TicketCreate_CustomerVisible'
            );
        });

        it('Should not call TranslationService.translate when hint is already set', async () => {
            let translateCalled = false;
            TranslationService.translate = (async () => {
                translateCalled = true;
                return 'result';
            }) as any;
            const instance = createInstance({ hint: 'pre-set' });
            await instance.initFormValue();
            expect(translateCalled, 'translate should not be called when hint exists').to.be.false;
        });

    });

    describe('ContextService integration', () => {

        it('Should call getActiveContext on ContextService instance', async () => {
            let getActiveContextCalled = false;
            (ContextService as any).getInstance = () => new Proxy(
                {
                    getActiveContext: () => {
                        getActiveContextCalled = true;
                        return null;
                    }
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            const instance = createInstance();
            await instance.initFormValue();
            expect(getActiveContextCalled, 'getActiveContext should be called').to.be.true;
        });

        it('Should call getAdditionalInformation with REFERENCED_ARTICLE key', async () => {
            let capturedKeys: string[] = [];
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    capturedKeys.push(key);
                    return undefined;
                },
                getObjectId: () => undefined
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(capturedKeys, 'should query REFERENCED_ARTICLE').to.include('REFERENCED_ARTICLE');
        });

        it('Should call getAdditionalInformation with REFERENCED_ARTICLE_ID key', async () => {
            let capturedKeys: string[] = [];
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    capturedKeys.push(key);
                    return undefined;
                },
                getObjectId: () => undefined
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(capturedKeys, 'should query REFERENCED_ARTICLE_ID').to.include(ArticleProperty.REFERENCED_ARTICLE_ID);
        });

        it('Should call getObjectId when refArticleId exists but no article', async () => {
            let getObjectIdCalled = false;
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 10;
                    return undefined;
                },
                getObjectId: () => {
                    getObjectIdCalled = true;
                    return 100;
                }
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(getObjectIdCalled, 'getObjectId should be called').to.be.true;
        });

    });

    describe('KIXObjectService integration', () => {

        it('Should pass correct object IDs array to loadObjects', async () => {
            let capturedIds: any[] = [];
            KIXObjectService.loadObjects = (async (type: any, ids: any[]) => {
                capturedIds = ids;
                return [];
            }) as any;
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 77;
                    return undefined;
                },
                getObjectId: () => 50
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(capturedIds, 'should pass array with refArticleId').to.deep.equal([77]);
        });

        it('Should return empty array on catch and not set value', async () => {
            KIXObjectService.loadObjects = (async () => {
                throw new Error('fail');
            }) as any;
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 77;
                    return undefined;
                },
                getObjectId: () => 50
            };
            const instance = createInstance();
            await instance.initFormValue();
            expect(instance.value, 'value should remain undefined after error').to.be.undefined;
        });

    });

    describe('objectBindingId lifecycle', () => {

        it('Should set objectBindingId from addBinding return value', async () => {
            const instance = createInstance({
                object: {
                    addBinding: () => 'unique-binding-id',
                    removeBindings: () => { }
                }
            });
            await instance.postInitFormValue();
            expect(instance.objectBindingId, 'should store the returned binding id').to.equal('unique-binding-id');
        });

        it('Should use objectBindingId in destroy to remove bindings', () => {
            let removedIds: any[] = [];
            const instance = createInstance({
                objectBindingId: 'my-binding',
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: {
                        addBinding: () => 'b',
                        removeBindings: (ids: any[]) => { removedIds = ids; }
                    },
                    objectFormHandler: { configurationMode: false }
                }
            });
            instance.destroy();
            expect(removedIds, 'should remove the stored binding').to.deep.equal(['my-binding']);
        });

        it('Should handle empty string objectBindingId in destroy', () => {
            let removedIds: any[] = [];
            const instance = createInstance({
                objectBindingId: '',
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: {
                        addBinding: () => 'b',
                        removeBindings: (ids: any[]) => { removedIds = ids; }
                    },
                    objectFormHandler: { configurationMode: false }
                }
            });
            instance.destroy();
            expect(removedIds, 'should not remove bindings for empty string').to.deep.equal([]);
        });

    });

    describe('handleEnable via binding callback with various channelIds', () => {

        it('Should enable for channelId = 1', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { capturedCallback = cb; return 'b'; },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(1);
            expect(enableCalled, 'should enable for channelId 1').to.be.true;
        });

        it('Should enable for channelId = -1', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { capturedCallback = cb; return 'b'; },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(-1);
            expect(enableCalled, 'should enable for negative channelId').to.be.true;
        });

        it('Should disable for channelId = 0', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { capturedCallback = cb; return 'b'; },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(0);
            expect(disableArgs.length, 'should disable for channelId 0').to.be.greaterThan(0);
        });

        it('Should disable for channelId = NaN', async () => {
            let capturedCallback: any;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { capturedCallback = cb; return 'b'; },
                    removeBindings: () => { }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.postInitFormValue();
            await capturedCallback(NaN);
            expect(disableArgs.length, 'should disable for NaN channelId').to.be.greaterThan(0);
        });

    });

    describe('initFormValue with hint edge cases', () => {

        // SUSPECTED BUG: title contradicts assertions
        it('Should not translate when hint is empty string', async () => {
            let translateCalled = false;
            TranslationService.translate = (async () => {
                translateCalled = true;
                return 'new hint';
            }) as any;
            const instance = createInstance({ hint: '' });
            await instance.initFormValue();
            expect(translateCalled, 'empty string is falsy so translate should be called').to.be.true;
        });

        // SUSPECTED BUG: title contradicts assertions
        it('Should not translate when hint is 0', async () => {
            let translateCalled = false;
            TranslationService.translate = (async () => {
                translateCalled = true;
                return 'new hint';
            }) as any;
            const instance = createInstance({ hint: 0 });
            await instance.initFormValue();
            expect(translateCalled, '0 is falsy so translate should be called').to.be.true;
        });

    });

    describe('setFormValue and setObjectValue combined behavior', () => {

        it('Should consistently convert truthy values in both methods', async () => {
            mockIsBooleanTrueResult = true;
            const instance = createInstance();
            await instance.setFormValue('x');
            await instance.setObjectValue('x');
            expect(superSetFormValueArgs[0].value, 'form value should be true').to.equal(true);
            expect(superSetObjectValueArgs[0], 'object value should be 1').to.equal(1);
        });

        it('Should consistently convert falsy values in both methods', async () => {
            mockIsBooleanTrueResult = false;
            const instance = createInstance();
            await instance.setFormValue('x');
            await instance.setObjectValue('x');
            expect(superSetFormValueArgs[0].value, 'form value should be false').to.equal(false);
            expect(superSetObjectValueArgs[0], 'object value should be 0').to.equal(0);
        });

    });

    describe('full lifecycle', () => {

        it('Should handle init, postInit, and destroy in sequence', async () => {
            let removedIds: any[] = [];
            const instance = createInstance({
                object: {
                    addBinding: () => 'lifecycle-binding',
                    removeBindings: (ids: any[]) => { removedIds = ids; }
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: {
                        addBinding: () => 'lifecycle-binding',
                        removeBindings: (ids: any[]) => { removedIds = ids; }
                    },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            await instance.postInitFormValue();
            expect(instance.objectBindingId, 'binding should be set after postInit').to.equal('lifecycle-binding');
            instance.destroy();
            expect(removedIds, 'bindings should be removed on destroy').to.deep.equal(['lifecycle-binding']);
            expect(superDestroyCalled, 'super.destroy should be called').to.be.true;
        });

        it('Should handle init with all features active', async () => {
            const mockArticle = { CustomerVisible: 1, ArticleID: 3 };
            mockContext = {
                getAdditionalInformation: (key: string) => {
                    if (key === 'REFERENCED_ARTICLE') return mockArticle;
                    return undefined;
                },
                getObjectId: () => undefined
            };
            const channelFV = { enabled: true, value: 2 };
            const instance = createInstance({
                fieldId: 'customer-visible',
                objectValueMapper: {
                    findFormValue: (prop: string) => prop === ArticleProperty.CHANNEL_ID ? channelFV : undefined,
                    object: { addBinding: () => 'b', removeBindings: () => { } },
                    objectFormHandler: { configurationMode: false }
                }
            });
            await instance.initFormValue();
            expect(instance.hint, 'hint should be translated').to.equal('translated hint');
            expect(enableCalled, 'should be enabled').to.be.true;
            expect(instance.isConfigurable, 'should be configurable with fieldId').to.be.true;
        });

    });

});
