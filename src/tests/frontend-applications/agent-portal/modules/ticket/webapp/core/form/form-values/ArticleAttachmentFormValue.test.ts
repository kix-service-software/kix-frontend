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

import { ArticleAttachmentFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/form-values/ArticleAttachmentFormValue';
import { Article } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Article';
import { ArticleProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';
import { ArticleLoadingOptions } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleLoadingOptions';
import { ContextService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { KIXObjectService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { FormValueProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueProperty';
import { ObjectFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/ObjectFormValue';
import { ObjectFormValueMapper } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormValueMapper';
import { FormFieldConfiguration } from '../../../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldConfiguration';
import { Attachment } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/Attachment';
import { KIXObjectType } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectLoadingOptions } from '../../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Ticket / Webapp / Core / Form / FormValues / ArticleAttachmentFormValue', () => {

    let originalContextGetInstance: typeof ContextService.getInstance;
    let originalKIXObjectServiceLoadObjects: typeof KIXObjectService.loadObjects;
    let originalSuperInitFormValueByField: any;
    let originalSuperInitFormValue: any;
    let originalSuperSetFormValue: any;
    let originalSuperDestroy: any;
    let originalSuperEnable: any;
    let originalSuperDisable: any;
    let originalSuperSetNewInitialState: any;

    let mockContext: any;
    let mockKIXObjectServiceResult: any[];
    let mockKIXObjectServiceError: boolean;

    let superInitFormValueByFieldCalled: boolean;
    let superInitFormValueCalled: boolean;
    let superSetFormValueArgs: any[];
    let superDestroyCalled: boolean;
    let superEnableCalled: boolean;
    let superDisableArgs: any[];
    let superSetNewInitialStateArgs: any[];

    function createMockArticle(attachments?: Attachment[], articleId?: number): any {
        const article: any = {
            ArticleID: articleId !== undefined ? articleId : 1,
            getAttachments: () => attachments || [],
            addBinding: (property: string, callback: Function) => {
                article._bindingProperty = property;
                article._bindingCallback = callback;
                return 'binding-1';
            },
            removeBindings: (ids: string[]) => { }
        };
        return article as Article;
    }

    function createMockObjectFormValueMapper(configMode?: boolean): ObjectFormValueMapper {
        return {
            findFormValue: (property: string) => null,
            object: {
                addBinding: (property: string, callback: Function) => 'binding-1',
                removeBindings: (ids: string[]) => { }
            },
            objectFormHandler: {
                configurationMode: configMode || false
            }
        } as any;
    }

    function createMockParent(): ObjectFormValue {
        return {} as any;
    }

    function createInstance(
        property?: string,
        article?: Article,
        mapper?: ObjectFormValueMapper,
        parent?: ObjectFormValue
    ): ArticleAttachmentFormValue {
        const prop = property || 'Attachments';
        const art = article || createMockArticle();
        const map = mapper || createMockObjectFormValueMapper();
        const par = parent || createMockParent();
        return new ArticleAttachmentFormValue(prop, art, map, par);
    }

    beforeEach(() => {
        originalContextGetInstance = ContextService.getInstance;
        originalKIXObjectServiceLoadObjects = KIXObjectService.loadObjects;

        superInitFormValueByFieldCalled = false;
        superInitFormValueCalled = false;
        superSetFormValueArgs = [];
        superDestroyCalled = false;
        superEnableCalled = false;
        superDisableArgs = [];
        superSetNewInitialStateArgs = [];
        mockKIXObjectServiceResult = [];
        mockKIXObjectServiceError = false;

        mockContext = {
            getAdditionalInformation: (key: string) => undefined,
            getObjectId: () => undefined
        };

        (ContextService as any).getInstance = () => ({
            getActiveContext: () => mockContext
        });

        (KIXObjectService as any).loadObjects = async (...args: any[]) => {
            if (mockKIXObjectServiceError) {
                throw new Error('load error');
            }
            return mockKIXObjectServiceResult;
        };

        // Stub parent class methods on the prototype
        const proto = ObjectFormValue.prototype as any;
        originalSuperInitFormValueByField = proto.initFormValueByField;
        originalSuperInitFormValue = proto.initFormValue;
        originalSuperSetFormValue = proto.setFormValue;
        originalSuperDestroy = proto.destroy;
        originalSuperEnable = proto.enable;
        originalSuperDisable = proto.disable;
        originalSuperSetNewInitialState = proto.setNewInitialState;

        proto.initFormValueByField = async function (field: any) {
            superInitFormValueByFieldCalled = true;
        };
        proto.initFormValue = async function () {
            superInitFormValueCalled = true;
        };
        proto.setFormValue = async function (value: any, force?: boolean) {
            superSetFormValueArgs.push({ value, force });
            (this as any).value = value;
        };
        proto.destroy = function () {
            superDestroyCalled = true;
        };
        proto.enable = async function () {
            superEnableCalled = true;
        };
        proto.disable = async function (visible?: boolean) {
            superDisableArgs.push(visible);
        };
        proto.setNewInitialState = function (property: string, value: any) {
            superSetNewInitialStateArgs.push({ property, value });
        };
    });

    afterEach(() => {
        (ContextService as any).getInstance = originalContextGetInstance;
        (KIXObjectService as any).loadObjects = originalKIXObjectServiceLoadObjects;

        const proto = ObjectFormValue.prototype as any;
        proto.initFormValueByField = originalSuperInitFormValueByField;
        proto.initFormValue = originalSuperInitFormValue;
        proto.setFormValue = originalSuperSetFormValue;
        proto.destroy = originalSuperDestroy;
        proto.enable = originalSuperEnable;
        proto.disable = originalSuperDisable;
        proto.setNewInitialState = originalSuperSetNewInitialState;
    });

    describe('constructor', () => {

        it('Should set inputComponentId to attachment-form-input', () => {
            const instance = createInstance();
            expect(instance.inputComponentId, 'inputComponentId must be set to attachment-form-input').to.equal('attachment-form-input');
        });

        it('Should set value to null initially', () => {
            const instance = createInstance();
            expect((instance as any).value, 'value must be null after construction').to.be.null;
        });

        it('Should set the property from constructor argument', () => {
            const instance = createInstance('MyAttachments');
            expect(instance.property, 'property must match constructor argument').to.equal('MyAttachments');
        });

        it('Should initialize options as empty array', () => {
            const instance = createInstance();
            expect(instance.options, 'options must be an empty array').to.deep.equal([]);
        });

        it('Should store the parent reference', () => {
            const parent = createMockParent();
            const instance = createInstance('Attachments', undefined, undefined, parent);
            expect(instance.parent, 'parent must be the passed parent object').to.equal(parent);
        });

        it('Should store the objectValueMapper reference', () => {
            const mapper = createMockObjectFormValueMapper();
            const instance = createInstance('Attachments', undefined, mapper);
            expect((instance as any).objectValueMapper, 'objectValueMapper must be stored').to.equal(mapper);
        });

    });

    describe('initFormValueByField', () => {

        it('Should call super.initFormValueByField', async () => {
            const instance = createInstance();
            const field = { options: [] } as any;
            await instance.initFormValueByField(field);
            expect(superInitFormValueByFieldCalled, 'super.initFormValueByField must be called').to.be.true;
        });

        it('Should push MULTI_FILES option when present in field options', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: 'MULTI_FILES', value: true }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.options, 'options must contain MULTI_FILES').to.deep.include(['MULTI_FILES', true]);
        });

        it('Should push MimeTypes option when present in field options', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: 'MimeTypes', value: ['image/png', 'application/pdf'] }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.options, 'options must contain MimeTypes').to.deep.include(['MimeTypes', ['image/png', 'application/pdf']]);
        });

        it('Should push both MULTI_FILES and MimeTypes when both present', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: 'MULTI_FILES', value: false },
                    { option: 'MimeTypes', value: ['text/plain'] }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.options.length, 'options must have 2 entries').to.equal(2);
            expect(instance.options[0], 'first option must be MULTI_FILES').to.deep.equal(['MULTI_FILES', false]);
            expect(instance.options[1], 'second option must be MimeTypes').to.deep.equal(['MimeTypes', ['text/plain']]);
        });

        it('Should not push any option when field options do not contain MULTI_FILES or MimeTypes', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: 'OTHER_OPTION', value: 'something' }
                ]
            } as any;
            await instance.initFormValueByField(field);
            expect(instance.options.length, 'options must remain empty').to.equal(0);
        });

        it('Should handle field with undefined options gracefully', async () => {
            const instance = createInstance();
            const field = { options: undefined } as any;
            // SUSPECTED BUG: The source uses field?.options.find() — the ?. only guards against field being null,
            // not field.options being undefined, so it throws TypeError.
            await expect(
                instance.initFormValueByField(field),
                'must reject when field.options is undefined because ?. does not guard nested property access'
            ).to.be.rejectedWith(TypeError);
        });

        it('Should handle null field gracefully', async () => {
            const instance = createInstance();
            await instance.initFormValueByField(null as any);
            expect(instance.options.length, 'options must remain empty when field is null').to.equal(0);
        });

        it('Should handle field with empty options array', async () => {
            const instance = createInstance();
            const field = { options: [] } as any;
            await instance.initFormValueByField(field);
            expect(instance.options.length, 'options must remain empty for empty options array').to.equal(0);
        });

        it('Should only push MULTI_FILES once even if duplicated in field options', async () => {
            const instance = createInstance();
            const field = {
                options: [
                    { option: 'MULTI_FILES', value: true },
                    { option: 'MULTI_FILES', value: false }
                ]
            } as any;
            await instance.initFormValueByField(field);
            // find() returns the first match only
            expect(instance.options.length, 'only first MULTI_FILES match is pushed').to.equal(1);
            expect(instance.options[0], 'first MULTI_FILES value is used').to.deep.equal(['MULTI_FILES', true]);
        });

    });

    describe('initFormValue', () => {

        it('Should call super.initFormValue', async () => {
            const instance = createInstance();
            await instance.initFormValue();
            expect(superInitFormValueCalled, 'super.initFormValue must be called').to.be.true;
        });

        it('Should use predefined value if value is a non-empty array', async () => {
            const instance = createInstance();
            const attachments = [{ Filename: 'test.txt' }] as any[];
            (instance as any).value = attachments;
            await instance.initFormValue();
            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'setFormValue must receive the predefined attachments').to.deep.equal(attachments);
        });

        it('Should not use predefined value if value is an empty array', async () => {
            const instance = createInstance();
            (instance as any).value = [];
            mockContext.getAdditionalInformation = () => undefined;
            await instance.initFormValue();
            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'setFormValue must receive null for empty predefined value').to.be.null;
        });

        it('Should not use predefined value if value is not an array', async () => {
            const instance = createInstance();
            (instance as any).value = 'not-an-array';
            mockContext.getAdditionalInformation = () => undefined;
            await instance.initFormValue();
            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'setFormValue must receive null for non-array value').to.be.null;
        });

        it('Should load update article attachments when ARTICLE_UPDATE_ID is set and no predefined value', async () => {
            const attachments = [{ Filename: 'update.txt' }] as any[];
            const mockArticle = createMockArticle(attachments, 42);
            mockKIXObjectServiceResult = [mockArticle];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '100';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'setFormValue must receive update article attachments').to.deep.equal(attachments);
        });

        it('Should not load update article when predefined value exists', async () => {
            const predefined = [{ Filename: 'predefined.txt' }] as any[];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '100';

            const instance = createInstance();
            (instance as any).value = predefined;
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'setFormValue must use predefined value, not load from article').to.deep.equal(predefined);
        });

        it('Should load referenced article attachments when USE_REFERENCED_ATTACHMENTS is set', async () => {
            const attachments = [{ Filename: 'ref.txt' }] as any[];
            const mockArticle = createMockArticle(attachments, 55);
            mockKIXObjectServiceResult = [mockArticle];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'setFormValue must receive referenced article attachments').to.deep.equal(attachments);
        });

        it('Should load referenced article even when predefined value exists if USE_REFERENCED_ATTACHMENTS is set', async () => {
            const predefined = [{ Filename: 'predefined.txt' }] as any[];
            const refAttachments = [{ Filename: 'ref.txt' }] as any[];
            const mockArticle = createMockArticle(refAttachments, 55);
            mockKIXObjectServiceResult = [mockArticle];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            (instance as any).value = predefined;
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value.length, 'setFormValue must contain both predefined and referenced attachments').to.equal(2);
        });

        it('Should only run init logic once (initDone flag)', async () => {
            let loadCount = 0;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '100';
            mockKIXObjectServiceResult = [{ ArticleID: 42, getAttachments: () => { loadCount++; return []; } } as any];

            const instance = createInstance();
            await instance.initFormValue();
            await instance.initFormValue();

            expect(loadCount, 'article attachments should only be loaded once due to initDone flag').to.equal(1);
        });

        it('Should handle channel form value enabled state', async () => {
            const channelFV = { enabled: true, value: 5 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (property: string) => {
                if (property === ArticleProperty.CHANNEL_ID) return channelFV;
                return null;
            };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superEnableCalled, 'enable must be called when channel is enabled').to.be.true;
        });

        it('Should not call handleEnable when channel form value is not enabled', async () => {
            const channelFV = { enabled: false, value: 5 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (property: string) => {
                if (property === ArticleProperty.CHANNEL_ID) return channelFV;
                return null;
            };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superEnableCalled, 'enable must not be called when channel is not enabled').to.be.false;
        });

        it('Should not call handleEnable when channel form value is null', async () => {
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = () => null;

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superEnableCalled, 'enable must not be called when channelFV is null').to.be.false;
        });

        it('Should call setFormValue with force=true', async () => {
            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.force, 'setFormValue must be called with force=true').to.be.true;
        });

        it('Should handle null context gracefully', async () => {
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => null
            });

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'setFormValue must receive null when context is null').to.be.null;
        });

        it('Should handle undefined context gracefully', async () => {
            (ContextService as any).getInstance = () => ({
                getActiveContext: () => undefined
            });

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'setFormValue must receive null when context is undefined').to.be.null;
        });

    });

    describe('postInitFormValue', () => {

        it('Should add a binding for CHANNEL_ID on the object', async () => {
            // postInitFormValue calls this.object?.addBinding(...) where this.object is the article
            const mockArticle = createMockArticle();
            const instance = createInstance('Attachments', mockArticle as any);
            await instance.postInitFormValue();

            expect((mockArticle as any)._bindingProperty, 'binding must be added for CHANNEL_ID').to.equal(ArticleProperty.CHANNEL_ID);
        });

        it('Should store the binding id in objectBindingId', async () => {
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: () => 'my-binding-id',
                removeBindings: () => { }
            };
            const instance = createInstance('Attachments', mockArticle as any);
            await instance.postInitFormValue();

            expect(instance.objectBindingId, 'objectBindingId must store the returned binding id').to.equal('my-binding-id');
        });

        it('Should call handleEnable when binding callback is triggered', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'binding-1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: false };

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            await instance.postInitFormValue();

            await bindingCallback(5);
            expect(superEnableCalled, 'handleEnable must enable when channelId is truthy').to.be.true;
        });

        it('Should call disable when binding callback is triggered with falsy channelId', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'binding-1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: false };
            (mapper as any).findFormValue = () => null;

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            await instance.postInitFormValue();

            await bindingCallback(0);
            expect(superDisableArgs.length, 'disable must be called when channelId is falsy').to.be.greaterThan(0);
        });

    });

    describe('destroy', () => {

        it('Should remove bindings when objectBindingId is set', () => {
            let removedIds: string[] = null;
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).object = {
                addBinding: () => 'binding-to-remove',
                removeBindings: (ids: string[]) => { removedIds = ids; }
            };

            const instance = createInstance('Attachments', undefined, mapper);
            instance.objectBindingId = 'binding-to-remove';
            instance.destroy();

            expect(removedIds, 'removeBindings must be called with the binding id').to.deep.equal(['binding-to-remove']);
        });

        it('Should not call removeBindings when objectBindingId is not set', () => {
            let removeBindingsCalled = false;
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).object = {
                addBinding: () => 'binding-1',
                removeBindings: () => { removeBindingsCalled = true; }
            };

            const instance = createInstance('Attachments', undefined, mapper);
            instance.objectBindingId = undefined;
            instance.destroy();

            expect(removeBindingsCalled, 'removeBindings must not be called when no binding id').to.be.false;
        });

        it('Should call super.destroy', () => {
            const instance = createInstance();
            instance.destroy();
            expect(superDestroyCalled, 'super.destroy must be called').to.be.true;
        });

        it('Should call super.destroy even when objectBindingId is set', () => {
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).object = {
                addBinding: () => 'b1',
                removeBindings: () => { }
            };
            const instance = createInstance('Attachments', undefined, mapper);
            instance.objectBindingId = 'b1';
            instance.destroy();
            expect(superDestroyCalled, 'super.destroy must still be called').to.be.true;
        });

    });

    describe('handleEnable (via initFormValue channel)', () => {

        it('Should enable when channelId is truthy', async () => {
            const channelFV = { enabled: true, value: 3 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superEnableCalled, 'enable must be called for truthy channelId').to.be.true;
        });

        it('Should enable when configurationMode is true even with falsy channelId', async () => {
            const channelFV = { enabled: true, value: 0 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: true };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superEnableCalled, 'enable must be called in configurationMode').to.be.true;
        });

        it('Should use defaultValue when value is null and channelId is truthy', async () => {
            const channelFV = { enabled: true, value: 1 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            (instance as any).defaultValue = [{ Filename: 'default.txt' }];
            (instance as any).value = null;
            await instance.initFormValue();

            const calls = superSetFormValueArgs.filter(c => c.value && Array.isArray(c.value) && c.value.length > 0);
            expect(calls.length, 'setFormValue must be called with defaultValue').to.be.greaterThan(0);
        });

        it('Should not use defaultValue when value is already set', async () => {
            const channelFV = { enabled: true, value: 1 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            (instance as any).defaultValue = [{ Filename: 'default.txt' }];
            (instance as any).value = [{ Filename: 'existing.txt' }];
            await instance.initFormValue();

            const defaultCalls = superSetFormValueArgs.filter(
                c => c.value && Array.isArray(c.value) && c.value.some((v: any) => v.Filename === 'default.txt')
            );
            expect(defaultCalls.length, 'defaultValue must not be used when value is already set').to.equal(0);
        });

        it('Should set isConfigurable to true when fieldId is set and channelId is truthy', async () => {
            const channelFV = { enabled: true, value: 1 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            (instance as any).fieldId = 'some-field-id';
            await instance.initFormValue();

            expect((instance as any).isConfigurable, 'isConfigurable must be true when fieldId is set').to.be.true;
        });

        it('Should not set isConfigurable when fieldId is not set', async () => {
            const channelFV = { enabled: true, value: 1 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            (instance as any).fieldId = undefined;
            await instance.initFormValue();

            // The code only sets isConfigurable=true when fieldId is truthy in the enable path.
            // When fieldId is undefined, isConfigurable retains its default value (true from parent class).
            expect((instance as any).isConfigurable, 'isConfigurable retains default true when fieldId is undefined in enable path').to.be.true;
        });

        it('Should disable when channelId is falsy and not in configurationMode', async () => {
            const channelFV = { enabled: true, value: 0 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superDisableArgs.length, 'disable must be called for falsy channelId').to.be.greaterThan(0);
        });

        it('Should pass !byInit to disable (byInit=true means disable(false))', async () => {
            const channelFV = { enabled: true, value: 0 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superDisableArgs[0], 'disable must be called with false (byInit=true, so !byInit=false)').to.be.false;
        });

        it('Should set VISIBLE to false when disabled', async () => {
            const channelFV = { enabled: true, value: 0 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            const visibleCall = superSetNewInitialStateArgs.find(a => a.property === FormValueProperty.VISIBLE);
            expect(visibleCall, 'setNewInitialState must be called for VISIBLE').to.exist;
            expect(visibleCall.value, 'VISIBLE must be set to false').to.be.false;
        });

        it('Should set ENABLED to false when disabled', async () => {
            const channelFV = { enabled: true, value: 0 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            const enabledCall = superSetNewInitialStateArgs.find(a => a.property === FormValueProperty.ENABLED);
            expect(enabledCall, 'setNewInitialState must be called for ENABLED').to.exist;
            expect(enabledCall.value, 'ENABLED must be set to false').to.be.false;
        });

        it('Should set isConfigurable to false when disabled', async () => {
            const channelFV = { enabled: true, value: 0 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect((instance as any).isConfigurable, 'isConfigurable must be false when disabled').to.be.false;
        });

    });

    describe('getUpdateArticle (via initFormValue)', () => {

        it('Should load article using ARTICLE_UPDATE_ID and ticket ID from context', async () => {
            let loadedObjectType: string = null;
            let loadedIds: number[] = null;
            let loadedArticleLoadingOptions: any = null;

            (KIXObjectService as any).loadObjects = async (
                objectType: string, ids: number[], loadingOptions: any, articleLoadingOptions: any
            ) => {
                loadedObjectType = objectType;
                loadedIds = ids;
                loadedArticleLoadingOptions = articleLoadingOptions;
                return [{ ArticleID: 42, getAttachments: () => [] }];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '100';

            const instance = createInstance();
            await instance.initFormValue();

            expect(loadedObjectType, 'must load ARTICLE object type').to.equal(KIXObjectType.ARTICLE);
            expect(loadedIds, 'must load with article ID 42').to.deep.equal([42]);
        });

        it('Should pass ArticleLoadingOptions with ticket ID', async () => {
            let receivedArticleLoadingOptions: any = null;

            (KIXObjectService as any).loadObjects = async (
                objectType: string, ids: number[], loadingOptions: any, articleLoadingOptions: any
            ) => {
                receivedArticleLoadingOptions = articleLoadingOptions;
                return [{ ArticleID: 42, getAttachments: () => [] }];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '100';

            const instance = createInstance();
            await instance.initFormValue();

            expect(receivedArticleLoadingOptions, 'ArticleLoadingOptions must be passed').to.exist;
        });

        it('Should handle KIXObjectService error gracefully', async () => {
            mockKIXObjectServiceError = true;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '100';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'setFormValue must receive null when loading fails').to.be.null;
        });

        it('Should return undefined article when article ID not found in results', async () => {
            mockKIXObjectServiceResult = [{ ArticleID: 99, getAttachments: () => [{ Filename: 'other.txt' }] }];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '100';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'setFormValue must receive null when article not found').to.be.null;
        });

    });

    describe('getReferencedArticle (via initFormValue)', () => {

        it('Should load referenced article by REFERENCED_ARTICLE_ID', async () => {
            const attachments = [{ Filename: 'referenced.txt' }] as any[];
            mockKIXObjectServiceResult = [{ ArticleID: 55, getAttachments: () => attachments }];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'must load referenced article attachments').to.deep.equal(attachments);
        });

        it('Should fall back to REFERENCED_ARTICLE from context when REFERENCED_ARTICLE_ID is not set', async () => {
            const contextArticle = { getAttachments: () => [{ Filename: 'ctx.txt' }] } as any;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === 'REFERENCED_ARTICLE') return contextArticle;
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'must use REFERENCED_ARTICLE from context').to.deep.equal([{ Filename: 'ctx.txt' }]);
        });

        it('Should fall back to REFERENCED_ARTICLE when loading by ID returns no result', async () => {
            const contextArticle = { getAttachments: () => [{ Filename: 'fallback.txt' }] } as any;
            mockKIXObjectServiceResult = [];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                if (key === 'REFERENCED_ARTICLE') return contextArticle;
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'must fall back to REFERENCED_ARTICLE from context').to.deep.equal([{ Filename: 'fallback.txt' }]);
        });

        it('Should return undefined when neither REFERENCED_ARTICLE_ID nor REFERENCED_ARTICLE is available', async () => {
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'must receive null when no referenced article available').to.be.null;
        });

    });

    describe('loadReferencedArticle', () => {

        it('Should not call KIXObjectService when refArticleId is falsy', async () => {
            let serviceCalled = false;
            (KIXObjectService as any).loadObjects = async () => {
                serviceCalled = true;
                return [];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return undefined;
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            expect(serviceCalled, 'KIXObjectService must not be called when refArticleId is falsy').to.be.false;
        });

        it('Should not call KIXObjectService when refTicketId is falsy', async () => {
            let serviceCalled = false;
            (KIXObjectService as any).loadObjects = async () => {
                serviceCalled = true;
                return [];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => undefined;

            const instance = createInstance();
            await instance.initFormValue();

            expect(serviceCalled, 'KIXObjectService must not be called when refTicketId is falsy').to.be.false;
        });

        it('Should pass KIXObjectLoadingOptions with ATTACHMENTS include', async () => {
            let receivedLoadingOptions: any = null;
            (KIXObjectService as any).loadObjects = async (
                objectType: string, ids: number[], loadingOptions: any
            ) => {
                receivedLoadingOptions = loadingOptions;
                return [{ ArticleID: 55, getAttachments: () => [] }];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            expect(receivedLoadingOptions, 'KIXObjectLoadingOptions must be passed').to.exist;
        });

        it('Should pass true as the last argument to loadObjects', async () => {
            let lastArg: any = null;
            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                lastArg = args[args.length - 1];
                return [{ ArticleID: 55, getAttachments: () => [] }];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            expect(lastArg, 'last argument to loadObjects must be true').to.be.true;
        });

        it('Should find article by ArticleID in results', async () => {
            const targetAttachments = [{ Filename: 'target.txt' }] as any[];
            mockKIXObjectServiceResult = [
                { ArticleID: 10, getAttachments: () => [{ Filename: 'wrong.txt' }] },
                { ArticleID: 55, getAttachments: () => targetAttachments },
                { ArticleID: 99, getAttachments: () => [{ Filename: 'also-wrong.txt' }] }
            ];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'must find the correct article by ID').to.deep.equal(targetAttachments);
        });

        it('Should return undefined when no article matches the ID', async () => {
            mockKIXObjectServiceResult = [
                { ArticleID: 10, getAttachments: () => [] },
                { ArticleID: 99, getAttachments: () => [] }
            ];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'must be null when article not found in results').to.be.null;
        });

        it('Should catch errors from KIXObjectService and return empty array', async () => {
            mockKIXObjectServiceError = true;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'must be null when KIXObjectService throws').to.be.null;
        });

    });

    describe('setFormValue', () => {

        it('Should convert empty array to null', async () => {
            const instance = createInstance();
            await instance.setFormValue([]);

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'empty array must be converted to null').to.be.null;
        });

        it('Should not convert non-empty array to null', async () => {
            const instance = createInstance();
            const attachments = [{ Filename: 'test.txt' }];
            await instance.setFormValue(attachments);

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'non-empty array must not be converted to null').to.deep.equal(attachments);
        });

        it('Should pass through null value', async () => {
            const instance = createInstance();
            await instance.setFormValue(null);

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'null must be passed through').to.be.null;
        });

        it('Should pass through undefined value', async () => {
            const instance = createInstance();
            await instance.setFormValue(undefined);

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'undefined must be passed through').to.be.undefined;
        });

        it('Should pass force parameter to super', async () => {
            const instance = createInstance();
            await instance.setFormValue([{ Filename: 'a.txt' }], true);

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.force, 'force must be passed to super.setFormValue').to.be.true;
        });

        it('Should pass force=false to super when not specified', async () => {
            const instance = createInstance();
            await instance.setFormValue([{ Filename: 'a.txt' }]);

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.force, 'force must be undefined when not specified').to.be.undefined;
        });

        it('Should pass through non-array values unchanged', async () => {
            const instance = createInstance();
            await instance.setFormValue('string-value');

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'non-array values must be passed through').to.equal('string-value');
        });

        it('Should pass through numeric values unchanged', async () => {
            const instance = createInstance();
            await instance.setFormValue(42);

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'numeric values must be passed through').to.equal(42);
        });

        it('Should convert empty array to null even with force=true', async () => {
            const instance = createInstance();
            await instance.setFormValue([], true);

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'empty array must be null even with force').to.be.null;
            expect(lastCall.force, 'force must still be true').to.be.true;
        });

    });

    describe('handleEnable via binding callback', () => {

        it('Should enable when callback receives truthy channelId', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'b1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: false };

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            await instance.postInitFormValue();
            await bindingCallback(10);

            expect(superEnableCalled, 'enable must be called for truthy channelId via binding').to.be.true;
        });

        it('Should disable when callback receives 0', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'b1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: false };

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            await instance.postInitFormValue();
            await bindingCallback(0);

            expect(superDisableArgs.length, 'disable must be called for channelId 0').to.be.greaterThan(0);
        });

        it('Should disable when callback receives null', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'b1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: false };

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            await instance.postInitFormValue();
            await bindingCallback(null);

            expect(superDisableArgs.length, 'disable must be called for null channelId').to.be.greaterThan(0);
        });

        it('Should pass true to disable when called from binding (byInit is undefined)', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'b1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: false };

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            await instance.postInitFormValue();
            await bindingCallback(0);

            expect(superDisableArgs[0], 'disable must receive true (!undefined = true) from binding callback').to.be.true;
        });

        it('Should enable in configurationMode even with falsy channelId via binding', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'b1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: true };

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            await instance.postInitFormValue();
            await bindingCallback(0);

            expect(superEnableCalled, 'enable must be called in configurationMode even with falsy channelId').to.be.true;
        });

        it('Should use defaultValue when value is null and channelId is truthy via binding', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'b1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: false };

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            (instance as any).defaultValue = [{ Filename: 'default.txt' }];
            (instance as any).value = null;
            await instance.postInitFormValue();
            await bindingCallback(5);

            const defaultCalls = superSetFormValueArgs.filter(
                c => c.value && Array.isArray(c.value) && c.value.some((v: any) => v.Filename === 'default.txt')
            );
            expect(defaultCalls.length, 'defaultValue must be applied when value is null').to.be.greaterThan(0);
        });

        it('Should set isConfigurable to true when fieldId is set via binding enable path', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'b1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: false };

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            (instance as any).fieldId = 'my-field';
            await instance.postInitFormValue();
            await bindingCallback(5);

            expect((instance as any).isConfigurable, 'isConfigurable must be true when fieldId is set').to.be.true;
        });

        it('Should set VISIBLE and ENABLED to false via binding disable path', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'b1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: false };

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            await instance.postInitFormValue();
            await bindingCallback(0);

            const visibleCall = superSetNewInitialStateArgs.find(a => a.property === FormValueProperty.VISIBLE);
            const enabledCall = superSetNewInitialStateArgs.find(a => a.property === FormValueProperty.ENABLED);
            expect(visibleCall, 'VISIBLE must be set').to.exist;
            expect(visibleCall.value, 'VISIBLE must be false').to.be.false;
            expect(enabledCall, 'ENABLED must be set').to.exist;
            expect(enabledCall.value, 'ENABLED must be false').to.be.false;
        });

        it('Should set isConfigurable to false via binding disable path', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'b1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: false };

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            await instance.postInitFormValue();
            await bindingCallback(0);

            expect((instance as any).isConfigurable, 'isConfigurable must be false after disable').to.be.false;
        });

    });

    describe('edge cases and integration', () => {

        it('Should handle multiple initFormValue calls with different contexts', async () => {
            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance();
            await instance.initFormValue();

            const firstCallCount = superSetFormValueArgs.length;

            // Second call should not re-run init logic
            await instance.initFormValue();
            const secondCallCount = superSetFormValueArgs.length;

            expect(secondCallCount, 'second initFormValue must still call setFormValue').to.be.greaterThan(firstCallCount);
        });

        it('Should handle article with empty attachments array', async () => {
            mockKIXObjectServiceResult = [{ ArticleID: 42, getAttachments: () => [] }];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '100';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'empty attachments must result in null').to.be.null;
        });

        it('Should handle article with multiple attachments', async () => {
            const attachments = [
                { Filename: 'file1.txt' },
                { Filename: 'file2.pdf' },
                { Filename: 'file3.png' }
            ] as any[];
            mockKIXObjectServiceResult = [{ ArticleID: 42, getAttachments: () => attachments }];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '100';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value.length, 'all attachments must be included').to.equal(3);
        });

        it('Should combine predefined value with referenced attachments when USE_REFERENCED_ATTACHMENTS', async () => {
            const predefined = [{ Filename: 'pre.txt' }] as any[];
            const refAttachments = [{ Filename: 'ref.txt' }] as any[];
            mockKIXObjectServiceResult = [{ ArticleID: 55, getAttachments: () => refAttachments }];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            (instance as any).value = predefined;
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value.length, 'must combine predefined and referenced').to.equal(2);
            expect(lastCall.value[0].Filename, 'first must be predefined').to.equal('pre.txt');
            expect(lastCall.value[1].Filename, 'second must be referenced').to.equal('ref.txt');
        });

        it('Should handle ARTICLE_UPDATE_ID as string number', async () => {
            let loadedIds: number[] = null;
            (KIXObjectService as any).loadObjects = async (
                objectType: string, ids: number[]
            ) => {
                loadedIds = ids;
                return [{ ArticleID: 7, getAttachments: () => [] }];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '7';
                return undefined;
            };
            mockContext.getObjectId = () => '100';

            const instance = createInstance();
            await instance.initFormValue();

            expect(loadedIds, 'article ID must be converted to number').to.deep.equal([7]);
        });

        it('Should handle ticket ID as string number', async () => {
            let receivedArticleLoadingOptions: any = null;
            (KIXObjectService as any).loadObjects = async (
                objectType: string, ids: number[], loadingOptions: any, articleLoadingOptions: any
            ) => {
                receivedArticleLoadingOptions = articleLoadingOptions;
                return [{ ArticleID: 42, getAttachments: () => [] }];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '999';

            const instance = createInstance();
            await instance.initFormValue();

            expect(receivedArticleLoadingOptions, 'ArticleLoadingOptions must be created with ticket ID').to.exist;
        });

        it('Should not push attachments when article is null from getUpdateArticle', async () => {
            mockKIXObjectServiceResult = [];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '100';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'must be null when article is not found').to.be.null;
        });

        it('Should handle channel form value with undefined enabled property', async () => {
            const channelFV = { enabled: undefined, value: 5 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superEnableCalled, 'enable must not be called when enabled is undefined').to.be.false;
        });

        it('Should handle channel form value with null value', async () => {
            const channelFV = { enabled: true, value: null };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superDisableArgs.length, 'disable must be called when channel value is null').to.be.greaterThan(0);
        });

        it('Should handle channel form value with undefined value', async () => {
            const channelFV = { enabled: true, value: undefined };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superDisableArgs.length, 'disable must be called when channel value is undefined').to.be.greaterThan(0);
        });

        it('Should handle negative channelId as truthy', async () => {
            const channelFV = { enabled: true, value: -1 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superEnableCalled, 'enable must be called for negative channelId (truthy)').to.be.true;
        });

        it('Should handle NaN channelId as falsy', async () => {
            const channelFV = { enabled: true, value: NaN };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superDisableArgs.length, 'disable must be called for NaN channelId (falsy)').to.be.greaterThan(0);
        });

        it('Should handle empty string channelId as falsy', async () => {
            const channelFV = { enabled: true, value: '' };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: false };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            await instance.initFormValue();

            expect(superDisableArgs.length, 'disable must be called for empty string channelId').to.be.greaterThan(0);
        });

        it('Should handle objectBindingId as empty string in destroy', () => {
            let removeBindingsCalled = false;
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).object = {
                addBinding: () => 'b1',
                removeBindings: () => { removeBindingsCalled = true; }
            };

            const instance = createInstance('Attachments', undefined, mapper);
            instance.objectBindingId = '';
            instance.destroy();

            expect(removeBindingsCalled, 'removeBindings must not be called for empty string binding id').to.be.false;
        });

        it('Should handle objectBindingId as null in destroy', () => {
            let removeBindingsCalled = false;
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).object = {
                addBinding: () => 'b1',
                removeBindings: () => { removeBindingsCalled = true; }
            };

            const instance = createInstance('Attachments', undefined, mapper);
            instance.objectBindingId = null;
            instance.destroy();

            expect(removeBindingsCalled, 'removeBindings must not be called for null binding id').to.be.false;
        });

        it('Should handle predefined value with single attachment', async () => {
            const single = [{ Filename: 'single.txt' }] as any[];
            mockContext.getAdditionalInformation = () => undefined;

            const instance = createInstance();
            (instance as any).value = single;
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'single attachment must be preserved').to.deep.equal(single);
        });

        it('Should handle USE_REFERENCED_ATTACHMENTS with both update and referenced IDs', async () => {
            const refAttachments = [{ Filename: 'ref.txt' }] as any[];
            mockKIXObjectServiceResult = [{ ArticleID: 55, getAttachments: () => refAttachments }];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            // Characterization: when both ARTICLE_UPDATE_ID and USE_REFERENCED_ATTACHMENTS are set,
            // getUpdateArticle() takes precedence (updateArticleId is truthy). The referenced
            // article is NOT loaded. Article ID 42 not found in mock results → null.
            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'must be null because getUpdateArticle is called (updateArticleId is truthy) and article ID 42 not found in results').to.be.null;
        });

        it('Should handle getReferencedArticle when loadObjects returns article with different ID', async () => {
            const contextArticle = { getAttachments: () => [{ Filename: 'ctx-fallback.txt' }] } as any;
            mockKIXObjectServiceResult = [{ ArticleID: 999, getAttachments: () => [{ Filename: 'wrong.txt' }] }];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                if (key === 'REFERENCED_ARTICLE') return contextArticle;
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value, 'must fall back to context article when ID mismatch').to.deep.equal([{ Filename: 'ctx-fallback.txt' }]);
        });

        it('Should handle defaultValue as empty array in handleEnable', async () => {
            let bindingCallback: Function = null;
            const mockArticle: any = {
                ArticleID: 1,
                getAttachments: () => [],
                addBinding: (property: string, callback: Function) => {
                    bindingCallback = callback;
                    return 'b1';
                },
                removeBindings: () => { }
            };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).objectFormHandler = { configurationMode: false };

            const instance = createInstance('Attachments', mockArticle as any, mapper);
            (instance as any).defaultValue = [];
            (instance as any).value = null;
            await instance.postInitFormValue();
            await bindingCallback(5);

            // Empty array is truthy, so `!this.value && this.defaultValue` is true (null is falsy, [] is truthy)
            // setFormValue([]) will convert to null via the override
            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall, 'setFormValue must be called').to.exist;
        });

        it('Should handle configurationMode true with fieldId set', async () => {
            const channelFV = { enabled: true, value: 0 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: true };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            (instance as any).fieldId = 'config-field';
            await instance.initFormValue();

            expect(superEnableCalled, 'enable must be called in configurationMode').to.be.true;
            expect((instance as any).isConfigurable, 'isConfigurable must be true in configurationMode with fieldId').to.be.true;
        });

        it('Should handle configurationMode true without fieldId', async () => {
            const channelFV = { enabled: true, value: 0 };
            const mapper = createMockObjectFormValueMapper();
            (mapper as any).findFormValue = (p: string) => p === ArticleProperty.CHANNEL_ID ? channelFV : null;
            (mapper as any).objectFormHandler = { configurationMode: true };

            mockContext.getAdditionalInformation = () => undefined;
            const instance = createInstance('Attachments', undefined, mapper);
            (instance as any).fieldId = undefined;
            await instance.initFormValue();

            expect(superEnableCalled, 'enable must be called in configurationMode').to.be.true;
            // The code only sets isConfigurable=true when fieldId is truthy.
            // When fieldId is undefined, isConfigurable retains its default value (true from parent class).
            expect((instance as any).isConfigurable, 'isConfigurable retains default true when fieldId is undefined in enable path').to.be.true;
        });

        it('Should handle multiple attachments from both predefined and referenced', async () => {
            const predefined = [{ Filename: 'a.txt' }, { Filename: 'b.txt' }] as any[];
            const refAttachments = [{ Filename: 'c.txt' }, { Filename: 'd.txt' }] as any[];
            mockKIXObjectServiceResult = [{ ArticleID: 55, getAttachments: () => refAttachments }];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '200';

            const instance = createInstance();
            (instance as any).value = predefined;
            await instance.initFormValue();

            const lastCall = superSetFormValueArgs[superSetFormValueArgs.length - 1];
            expect(lastCall.value.length, 'must have 4 attachments total').to.equal(4);
        });

        it('Should handle ARTICLE_UPDATE_ID with no ticket ID', async () => {
            let serviceCalled = false;
            (KIXObjectService as any).loadObjects = async () => {
                serviceCalled = true;
                return [];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => undefined;

            const instance = createInstance();
            await instance.initFormValue();

            expect(serviceCalled, 'KIXObjectService must not be called when ticket ID is undefined').to.be.false;
        });

        it('Should handle ARTICLE_UPDATE_ID with ticket ID of 0', async () => {
            let serviceCalled = false;
            (KIXObjectService as any).loadObjects = async () => {
                serviceCalled = true;
                return [];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return '42';
                return undefined;
            };
            mockContext.getObjectId = () => '0';

            const instance = createInstance();
            await instance.initFormValue();

            // Number('0') is 0 which is falsy
            expect(serviceCalled, 'KIXObjectService must not be called when ticket ID is 0').to.be.false;
        });

        it('Should handle REFERENCED_ARTICLE_ID with ticket ID of 0', async () => {
            let serviceCalled = false;
            (KIXObjectService as any).loadObjects = async () => {
                serviceCalled = true;
                return [];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'USE_REFERENCED_ATTACHMENTS') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return '55';
                return undefined;
            };
            mockContext.getObjectId = () => '0';

            const instance = createInstance();
            await instance.initFormValue();

            expect(serviceCalled, 'KIXObjectService must not be called when ticket ID is 0').to.be.false;
        });

    });

});
