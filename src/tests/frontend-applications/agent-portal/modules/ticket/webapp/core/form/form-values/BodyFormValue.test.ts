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

import { BodyFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/form-values/BodyFormValue';
import { EventService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { PlaceholderService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/PlaceholderService';
import { FormValueProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueProperty';
import { ObjectFormEvent } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormEvent';
import { ArticleProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Ticket / Webapp / Core / Form / FormValues / BodyFormValue', () => {

    let originalEventServiceGetInstance: typeof EventService.getInstance;
    let originalPlaceholderServiceGetInstance: typeof PlaceholderService.getInstance;
    let eventServiceStub: any;
    let placeholderServiceStub: any;

    beforeEach(() => {
        originalEventServiceGetInstance = EventService.getInstance;
        originalPlaceholderServiceGetInstance = PlaceholderService.getInstance;

        eventServiceStub = {
            unsubscribe: () => undefined,
            subscribe: () => undefined,
            publish: () => undefined
        };
        (EventService as any).getInstance = () => new Proxy(eventServiceStub, {
            get: (t: any, p: string) => (p in t ? t[p] : () => undefined)
        });

        placeholderServiceStub = {
            extractPlaceholders: () => null,
            replacePlaceholders: async (text: string) => text,
            getPlaceholders: () => []
        };
        (PlaceholderService as any).getInstance = () => new Proxy(placeholderServiceStub, {
            get: (t: any, p: string) => (p in t ? t[p] : () => undefined)
        });
    });

    afterEach(() => {
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (PlaceholderService as any).getInstance = originalPlaceholderServiceGetInstance;
    });

    function createInstance(overrides?: Record<string, any>): BodyFormValue {
        const instance = new (BodyFormValue as any)('body-field');
        const defaults: Record<string, any> = {
            objectValueMapper: {
                findFormValue: () => undefined,
                object: {
                    addBinding: () => 'binding-1',
                    removeBindings: () => undefined
                },
                objectFormHandler: {
                    configurationMode: false
                }
            },
            object: {
                addBinding: () => 'binding-1',
                removeBindings: () => undefined
            },
            applyPlaceholders: true,
            defaultValue: '',
            value: '',
            fieldId: '',
            required: false,
            isConfigurable: false,
            enabled: true,
            setFormValue: async () => undefined,
            enable: async () => undefined,
            disable: async () => undefined,
            setNewInitialState: () => undefined,
            initFormValue: async () => undefined,
            postInitFormValue: async () => undefined,
            destroy: () => undefined
        };
        const merged = { ...defaults, ...overrides };
        for (const key of Object.keys(merged)) {
            (instance as any)[key] = merged[key];
        }
        return instance;
    }

    function stubParentInitFormValue(instance: any): () => void {
        const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
        const original = proto.initFormValue;
        proto.initFormValue = async () => undefined;
        return () => { proto.initFormValue = original; };
    }

    function stubParentPostInitFormValue(instance: any): () => void {
        const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
        const original = proto.postInitFormValue;
        proto.postInitFormValue = async () => undefined;
        return () => { proto.postInitFormValue = original; };
    }

    describe('initFormValue', () => {

        it('Should call super.initFormValue', async () => {
            let superCalled = false;
            const instance = createInstance();
            (instance as any).initFormValue = BodyFormValue.prototype.initFormValue.bind(instance);
            const originalSuper = Object.getPrototypeOf(
                Object.getPrototypeOf(instance)
            ).initFormValue;
            Object.getPrototypeOf(Object.getPrototypeOf(instance)).initFormValue = async () => {
                superCalled = true;
            };

            await instance.initFormValue();

            Object.getPrototypeOf(Object.getPrototypeOf(instance)).initFormValue = originalSuper;
            expect(superCalled, 'super.initFormValue must be called').to.be.true;
        });

        it('Should call handleEnable when channel form value exists and is enabled', async () => {
            let handleEnableCalled = false;
            let handleEnableArgs: any[] = [];
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 3 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).handleEnable = async (channelId: number, byInit?: boolean) => {
                handleEnableCalled = true;
                handleEnableArgs = [channelId, byInit];
            };

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(handleEnableCalled, 'handleEnable should be called when channel is enabled').to.be.true;
            expect(handleEnableArgs[0], 'channelId should be passed').to.equal(3);
            expect(handleEnableArgs[1], 'byInit should be true').to.be.true;
        });

        it('Should not call handleEnable when channel form value does not exist', async () => {
            let handleEnableCalled = false;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).handleEnable = async () => { handleEnableCalled = true; };

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(handleEnableCalled, 'handleEnable should not be called when no channel FV').to.be.false;
        });

        it('Should not call handleEnable when channel form value exists but is not enabled', async () => {
            let handleEnableCalled = false;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: false, value: 1 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).handleEnable = async () => { handleEnableCalled = true; };

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(handleEnableCalled, 'handleEnable should not be called when channel is disabled').to.be.false;
        });

        it('Should not call handleEnable when channel form value is null', async () => {
            let handleEnableCalled = false;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => null,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).handleEnable = async () => { handleEnableCalled = true; };

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(handleEnableCalled, 'handleEnable should not be called for null channel FV').to.be.false;
        });

        it('Should pass the channel value to handleEnable', async () => {
            let receivedChannelId: number = -1;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 42 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).handleEnable = async (channelId: number) => { receivedChannelId = channelId; };

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(receivedChannelId, 'should pass the channel value 42').to.equal(42);
        });

    });

    describe('postInitFormValue', () => {

        it('Should add a binding for CHANNEL_ID on the object', async () => {
            let bindingProperty: string = '';
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingProperty = prop; return 'bind-123'; },
                    removeBindings: () => undefined
                },
                applyPlaceholders: true
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            expect(bindingProperty, 'should bind to CHANNEL_ID').to.equal(ArticleProperty.CHANNEL_ID);
        });

        it('Should store the binding id returned by addBinding', async () => {
            const instance = createInstance({
                object: {
                    addBinding: () => 'my-binding-id',
                    removeBindings: () => undefined
                },
                applyPlaceholders: true
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            expect((instance as any).objectBindingId, 'should store the binding id').to.equal('my-binding-id');
        });

        it('Should set applyPlaceholders to true when it is false', async () => {
            const instance = createInstance({
                object: {
                    addBinding: () => 'b1',
                    removeBindings: () => undefined
                },
                applyPlaceholders: false,
                defaultValue: 'some default',
                setFormValue: async () => undefined
            });
            (instance as any).handlePlaceholders = async (val: string) => val;

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            expect((instance as any).applyPlaceholders, 'applyPlaceholders should be set to true').to.be.true;
        });

        it('Should call handlePlaceholders on defaultValue when applyPlaceholders is false', async () => {
            let handlePlaceholdersCalled = false;
            let receivedValue: string = '';
            const instance = createInstance({
                object: {
                    addBinding: () => 'b1',
                    removeBindings: () => undefined
                },
                applyPlaceholders: false,
                defaultValue: 'Hello <placeholder>'
            });
            (instance as any).handlePlaceholders = async (val: string) => {
                handlePlaceholdersCalled = true;
                receivedValue = val;
                return 'resolved';
            };
            (instance as any).setFormValue = async () => undefined;

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            expect(handlePlaceholdersCalled, 'handlePlaceholders should be called').to.be.true;
            expect(receivedValue, 'should pass defaultValue to handlePlaceholders').to.equal('Hello <placeholder>');
        });

        it('Should call setFormValue with the resolved default when applyPlaceholders is false', async () => {
            let setFormValueArgs: any[] = [];
            const instance = createInstance({
                object: {
                    addBinding: () => 'b1',
                    removeBindings: () => undefined
                },
                applyPlaceholders: false,
                defaultValue: 'original'
            });
            (instance as any).handlePlaceholders = async () => 'resolved-value';
            (instance as any).setFormValue = async (val: any, silent?: boolean) => {
                setFormValueArgs = [val, silent];
            };

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            expect(setFormValueArgs[0], 'should set form value to resolved default').to.equal('resolved-value');
            expect(setFormValueArgs[1], 'should pass true as silent flag').to.be.true;
        });

        it('Should not call handlePlaceholders when applyPlaceholders is already true', async () => {
            let handlePlaceholdersCalled = false;
            const instance = createInstance({
                object: {
                    addBinding: () => 'b1',
                    removeBindings: () => undefined
                },
                applyPlaceholders: true,
                defaultValue: 'some value'
            });
            (instance as any).handlePlaceholders = async () => { handlePlaceholdersCalled = true; return ''; };

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            expect(handlePlaceholdersCalled, 'handlePlaceholders should not be called when already true').to.be.false;
        });

        it('Should update defaultValue with the result of handlePlaceholders', async () => {
            const instance = createInstance({
                object: {
                    addBinding: () => 'b1',
                    removeBindings: () => undefined
                },
                applyPlaceholders: false,
                defaultValue: 'before'
            });
            (instance as any).handlePlaceholders = async () => 'after';
            (instance as any).setFormValue = async () => undefined;

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            expect((instance as any).defaultValue, 'defaultValue should be updated').to.equal('after');
        });

        it('Should call the binding callback with the channel value when triggered', async () => {
            let bindingCallback: any = null;
            let handleEnableCalledWith: any[] = [];
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                applyPlaceholders: true
            });
            (instance as any).handleEnable = async (val: number) => { handleEnableCalledWith.push(val); };

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            expect(bindingCallback, 'binding callback should be stored').to.not.be.null;
            await bindingCallback(7);
            expect(handleEnableCalledWith[0], 'callback should invoke handleEnable with value').to.equal(7);
        });

    });

    describe('destroy', () => {

        it('Should remove bindings when objectBindingId is set', async () => {
            let removedBindings: string[] = [];
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: {
                        addBinding: () => 'b1',
                        removeBindings: (ids: string[]) => { removedBindings = ids; }
                    },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).objectBindingId = 'binding-to-remove';

            BodyFormValue.prototype.destroy.call(instance);

            expect(removedBindings, 'should call removeBindings with the binding id').to.deep.equal(['binding-to-remove']);
        });

        it('Should not call removeBindings when objectBindingId is not set', async () => {
            let removeBindingsCalled = false;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: {
                        addBinding: () => 'b1',
                        removeBindings: () => { removeBindingsCalled = true; }
                    },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).objectBindingId = undefined;

            BodyFormValue.prototype.destroy.call(instance);

            expect(removeBindingsCalled, 'removeBindings should not be called without binding id').to.be.false;
        });

        it('Should unsubscribe from OBJECT_FORM_VALUE_MAPPER_INITIALIZED when initSubscriber is set', async () => {
            let unsubscribeArgs: any[] = [];
            eventServiceStub.unsubscribe = (event: any, subscriber: any) => {
                unsubscribeArgs = [event, subscriber];
            };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            const mockSubscriber = { handler: () => undefined };
            (instance as any).initSubscriber = mockSubscriber;

            BodyFormValue.prototype.destroy.call(instance);

            expect(unsubscribeArgs[0], 'should unsubscribe from correct event').to.equal(ObjectFormEvent.OBJECT_FORM_VALUE_MAPPER_INITIALIZED);
            expect(unsubscribeArgs[1], 'should pass the subscriber').to.equal(mockSubscriber);
        });

        it('Should not unsubscribe when initSubscriber is not set', async () => {
            let unsubscribeCalled = false;
            eventServiceStub.unsubscribe = () => { unsubscribeCalled = true; };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).initSubscriber = undefined;

            BodyFormValue.prototype.destroy.call(instance);

            expect(unsubscribeCalled, 'unsubscribe should not be called without subscriber').to.be.false;
        });

        it('Should call super.destroy', async () => {
            let superDestroyCalled = false;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalDestroy = proto.destroy;
            proto.destroy = () => { superDestroyCalled = true; };

            BodyFormValue.prototype.destroy.call(instance);

            proto.destroy = originalDestroy;
            expect(superDestroyCalled, 'super.destroy must be called').to.be.true;
        });

        it('Should handle both objectBindingId and initSubscriber being set', async () => {
            let removedBindings: string[] = [];
            let unsubscribeCalled = false;
            eventServiceStub.unsubscribe = () => { unsubscribeCalled = true; };
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: {
                        addBinding: () => 'b1',
                        removeBindings: (ids: string[]) => { removedBindings = ids; }
                    },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).objectBindingId = 'bind-x';
            (instance as any).initSubscriber = { handler: () => undefined };

            BodyFormValue.prototype.destroy.call(instance);

            expect(removedBindings, 'should remove bindings').to.deep.equal(['bind-x']);
            expect(unsubscribeCalled, 'should unsubscribe').to.be.true;
        });

    });

    describe('handleEnable (via initFormValue)', () => {

        it('Should enable the form value when channelId is truthy', async () => {
            let enableCalled = false;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 1 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                value: 'existing',
                enable: async () => { enableCalled = true; },
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(enableCalled, 'enable should be called for truthy channelId').to.be.true;
        });

        it('Should set required to true when channelId is truthy and not in configurationMode', async () => {
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 5 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                value: 'existing',
                required: false,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect((instance as any).required, 'required should be set to true').to.be.true;
        });

        it('Should not set required when in configurationMode', async () => {
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 5 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: true }
                },
                value: 'existing',
                required: false,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect((instance as any).required, 'required should remain false in configurationMode').to.be.false;
        });

        it('Should set isConfigurable to true when fieldId is set and channelId is truthy', async () => {
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 2 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                value: 'existing',
                fieldId: 'body-field-id',
                isConfigurable: false,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect((instance as any).isConfigurable, 'isConfigurable should be true when fieldId is set').to.be.true;
        });

        it('Should not set isConfigurable when fieldId is empty', async () => {
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 2 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                value: 'existing',
                fieldId: '',
                isConfigurable: false,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect((instance as any).isConfigurable, 'isConfigurable should remain false when fieldId is empty').to.be.false;
        });

        it('Should set form value to defaultValue when value is empty and defaultValue exists', async () => {
            let setFormValueArgs: any[] = [];
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 1 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                value: '',
                defaultValue: 'default body text',
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async (val: any) => { setFormValueArgs.push(val); },
                setNewInitialState: () => undefined
            });

            // Stub parent initFormValue to prevent it from modifying this.value
            const restore = stubParentInitFormValue(instance);
            try {
                await BodyFormValue.prototype.initFormValue.call(instance);
            } finally {
                restore();
            }

            expect(setFormValueArgs[0], 'should set form value to defaultValue').to.equal('default body text');
        });

        it('Should not set form value to defaultValue when value already exists', async () => {
            let setFormValueCalled = false;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 1 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                value: 'already has value',
                defaultValue: 'default body text',
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => { setFormValueCalled = true; },
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(setFormValueCalled, 'setFormValue should not be called when value exists').to.be.false;
        });

        it('Should disable the form value when channelId is falsy and not in configurationMode', async () => {
            let disableCalled = false;
            let disableArgs: any[] = [];
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 0 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                value: '',
                enable: async () => undefined,
                disable: async (arg?: boolean) => { disableCalled = true; disableArgs.push(arg); },
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(disableCalled, 'disable should be called for falsy channelId').to.be.true;
        });

        it('Should pass !byInit to disable when channelId is falsy', async () => {
            let disableArg: any = undefined;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 0 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                value: '',
                enable: async () => undefined,
                disable: async (arg?: boolean) => { disableArg = arg; },
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            // byInit is true from initFormValue, so !byInit = false
            expect(disableArg, 'disable should receive !byInit which is false').to.be.false;
        });

        it('Should set VISIBLE initial state to false when channelId is falsy', async () => {
            let initialStateCalls: any[] = [];
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 0 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                value: '',
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: (prop: any, val: any) => { initialStateCalls.push([prop, val]); }
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            const visibleCall = initialStateCalls.find((c: any[]) => c[0] === FormValueProperty.VISIBLE);
            expect(visibleCall, 'should set VISIBLE initial state').to.not.be.undefined;
            expect(visibleCall![1], 'VISIBLE should be set to false').to.be.false;
        });

        it('Should set ENABLED initial state to false when channelId is falsy', async () => {
            let initialStateCalls: any[] = [];
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 0 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                value: '',
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: (prop: any, val: any) => { initialStateCalls.push([prop, val]); }
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            const enabledCall = initialStateCalls.find((c: any[]) => c[0] === FormValueProperty.ENABLED);
            expect(enabledCall, 'should set ENABLED initial state').to.not.be.undefined;
            expect(enabledCall![1], 'ENABLED should be set to false').to.be.false;
        });

        it('Should set isConfigurable to false when channelId is falsy', async () => {
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 0 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                value: '',
                isConfigurable: true,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect((instance as any).isConfigurable, 'isConfigurable should be false when channelId is falsy').to.be.false;
        });

        it('Should enable when in configurationMode even if channelId is falsy', async () => {
            let enableCalled = false;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 0 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: true }
                },
                value: 'existing',
                enable: async () => { enableCalled = true; },
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(enableCalled, 'enable should be called in configurationMode even with falsy channelId').to.be.true;
        });

        it('Should not set required in configurationMode even when channelId is truthy', async () => {
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 10 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: true }
                },
                value: 'existing',
                required: false,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect((instance as any).required, 'required should not be set in configurationMode').to.be.false;
        });

    });

    describe('handleEnable (via binding callback)', () => {

        it('Should enable when binding callback receives truthy channelId', async () => {
            let enableCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: 'existing',
                enable: async () => { enableCalled = true; },
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(5);

            expect(enableCalled, 'enable should be called via binding callback with truthy value').to.be.true;
        });

        it('Should disable when binding callback receives falsy channelId', async () => {
            let disableCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                enable: async () => undefined,
                disable: async () => { disableCalled = true; },
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(0);

            expect(disableCalled, 'disable should be called via binding callback with falsy value').to.be.true;
        });

        it('Should pass true to disable when called from binding (byInit is undefined)', async () => {
            let disableArg: any = undefined;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                enable: async () => undefined,
                disable: async (arg?: boolean) => { disableArg = arg; },
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(0);

            // byInit is undefined from binding callback, so !byInit = true
            expect(disableArg, 'disable should receive !undefined = true from binding').to.be.true;
        });

        it('Should set required to true via binding when not in configurationMode', async () => {
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: 'existing',
                required: false,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(3);

            expect((instance as any).required, 'required should be true after binding with truthy channelId').to.be.true;
        });

        it('Should set isConfigurable to false via binding when channelId is falsy', async () => {
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                isConfigurable: true,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(0);

            expect((instance as any).isConfigurable, 'isConfigurable should be false after binding with falsy channelId').to.be.false;
        });

        it('Should set defaultValue when value is empty and defaultValue exists via binding', async () => {
            let bindingCallback: any = null;
            let setFormValueArgs: any[] = [];
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                defaultValue: 'default content',
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async (val: any) => { setFormValueArgs.push(val); },
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(1);

            expect(setFormValueArgs[0], 'should set form value to defaultValue via binding').to.equal('default content');
        });

    });

    describe('initFormValueByField', () => {

        it('Should set applyPlaceholders to false when field has placeholders in defaultValue', async () => {
            placeholderServiceStub.extractPlaceholders = (val: string) => {
                if (val && val.includes('<')) return ['<placeholder>'];
                return null;
            };
            const instance = createInstance({
                applyPlaceholders: true
            });
            const field = {
                defaultValue: { value: 'Hello <KIX_TICKET_Number>' }
            } as any;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalInitByField = proto.initFormValueByField;
            proto.initFormValueByField = async () => undefined;

            await BodyFormValue.prototype.initFormValueByField.call(instance, field);

            proto.initFormValueByField = originalInitByField;
            expect((instance as any).applyPlaceholders, 'applyPlaceholders should be false when placeholders found').to.be.false;
        });

        it('Should not change applyPlaceholders when field has no placeholders', async () => {
            placeholderServiceStub.extractPlaceholders = () => null;
            const instance = createInstance({
                applyPlaceholders: true
            });
            const field = {
                defaultValue: { value: 'No placeholders here' }
            } as any;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalInitByField = proto.initFormValueByField;
            proto.initFormValueByField = async () => undefined;

            await BodyFormValue.prototype.initFormValueByField.call(instance, field);

            proto.initFormValueByField = originalInitByField;
            expect((instance as any).applyPlaceholders, 'applyPlaceholders should remain true when no placeholders').to.be.true;
        });

        it('Should call super.initFormValueByField with the field', async () => {
            placeholderServiceStub.extractPlaceholders = () => null;
            let superCalledWith: any = null;
            const instance = createInstance({
                applyPlaceholders: true
            });
            const field = { defaultValue: { value: 'test' } } as any;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalInitByField = proto.initFormValueByField;
            proto.initFormValueByField = async (f: any) => { superCalledWith = f; };

            await BodyFormValue.prototype.initFormValueByField.call(instance, field);

            proto.initFormValueByField = originalInitByField;
            expect(superCalledWith, 'super.initFormValueByField should receive the field').to.equal(field);
        });

        it('Should handle field with undefined defaultValue', async () => {
            placeholderServiceStub.extractPlaceholders = (val: any) => {
                if (!val) return null;
                return ['placeholder'];
            };
            const instance = createInstance({
                applyPlaceholders: true
            });
            const field = { defaultValue: undefined } as any;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalInitByField = proto.initFormValueByField;
            proto.initFormValueByField = async () => undefined;

            await BodyFormValue.prototype.initFormValueByField.call(instance, field);

            proto.initFormValueByField = originalInitByField;
            expect((instance as any).applyPlaceholders, 'applyPlaceholders should remain true for undefined defaultValue').to.be.true;
        });

        it('Should handle field with null defaultValue value', async () => {
            placeholderServiceStub.extractPlaceholders = (val: any) => {
                if (!val) return null;
                return ['placeholder'];
            };
            const instance = createInstance({
                applyPlaceholders: true
            });
            const field = { defaultValue: { value: null } } as any;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalInitByField = proto.initFormValueByField;
            proto.initFormValueByField = async () => undefined;

            await BodyFormValue.prototype.initFormValueByField.call(instance, field);

            proto.initFormValueByField = originalInitByField;
            expect((instance as any).applyPlaceholders, 'applyPlaceholders should remain true for null value').to.be.true;
        });

        it('Should set applyPlaceholders to false when extractPlaceholders returns non-empty array', async () => {
            placeholderServiceStub.extractPlaceholders = () => ['<KIX_AGENT_Firstname>'];
            const instance = createInstance({
                applyPlaceholders: true
            });
            const field = { defaultValue: { value: 'Hello <KIX_AGENT_Firstname>' } } as any;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalInitByField = proto.initFormValueByField;
            proto.initFormValueByField = async () => undefined;

            await BodyFormValue.prototype.initFormValueByField.call(instance, field);

            proto.initFormValueByField = originalInitByField;
            expect((instance as any).applyPlaceholders, 'applyPlaceholders should be false for non-empty placeholders array').to.be.false;
        });

        it('Should not set applyPlaceholders to false when extractPlaceholders returns empty array', async () => {
            placeholderServiceStub.extractPlaceholders = () => [];
            const instance = createInstance({
                applyPlaceholders: true
            });
            const field = { defaultValue: { value: 'no placeholders' } } as any;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalInitByField = proto.initFormValueByField;
            proto.initFormValueByField = async () => undefined;

            await BodyFormValue.prototype.initFormValueByField.call(instance, field);

            proto.initFormValueByField = originalInitByField;
            // empty array is truthy in JS, so the if condition is true
            expect((instance as any).applyPlaceholders, 'empty array is truthy so applyPlaceholders should be false').to.be.false;
        });

        it('Should return the result of super.initFormValueByField', async () => {
            placeholderServiceStub.extractPlaceholders = () => null;
            const instance = createInstance({
                applyPlaceholders: true
            });
            const field = { defaultValue: { value: 'test' } } as any;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalInitByField = proto.initFormValueByField;
            proto.initFormValueByField = async () => undefined;

            const result = await BodyFormValue.prototype.initFormValueByField.call(instance, field);

            proto.initFormValueByField = originalInitByField;
            expect(result, 'should return undefined from super').to.be.undefined;
        });

    });

    describe('edge cases and integration', () => {

        it('Should handle channelId of null in handleEnable as falsy', async () => {
            let disableCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                enable: async () => undefined,
                disable: async () => { disableCalled = true; },
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(null);

            expect(disableCalled, 'null channelId should trigger disable').to.be.true;
        });

        it('Should handle channelId of undefined in handleEnable as falsy', async () => {
            let disableCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                enable: async () => undefined,
                disable: async () => { disableCalled = true; },
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(undefined);

            expect(disableCalled, 'undefined channelId should trigger disable').to.be.true;
        });

        it('Should handle negative channelId as truthy', async () => {
            let enableCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: 'existing',
                enable: async () => { enableCalled = true; },
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(-1);

            expect(enableCalled, 'negative channelId is truthy and should trigger enable').to.be.true;
        });

        it('Should handle empty string defaultValue in postInitFormValue', async () => {
            let handlePlaceholdersCalled = false;
            const instance = createInstance({
                object: {
                    addBinding: () => 'b1',
                    removeBindings: () => undefined
                },
                applyPlaceholders: false,
                defaultValue: ''
            });
            (instance as any).handlePlaceholders = async (val: string) => {
                handlePlaceholdersCalled = true;
                return val;
            };
            (instance as any).setFormValue = async () => undefined;

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            expect(handlePlaceholdersCalled, 'handlePlaceholders should be called even with empty defaultValue').to.be.true;
        });

        it('Should handle objectValueMapper.objectFormHandler being undefined gracefully in handleEnable', async () => {
            let enableCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: undefined
                },
                applyPlaceholders: true,
                value: 'existing',
                enable: async () => { enableCalled = true; },
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(5);

            expect(enableCalled, 'should still enable with truthy channelId even without objectFormHandler').to.be.true;
        });

        it('Should not set required when objectFormHandler is undefined', async () => {
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: undefined
                },
                applyPlaceholders: true,
                value: 'existing',
                required: false,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(5);

            // objectValueMapper?.objectFormHandler?.configurationMode is undefined (falsy)
            // so the condition !this.objectValueMapper?.objectFormHandler?.configurationMode is true
            // and required should be set to true
            expect((instance as any).required, 'required should be true when objectFormHandler is undefined').to.be.true;
        });

        it('Should handle multiple sequential binding calls', async () => {
            let enableCount = 0;
            let disableCount = 0;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: 'existing',
                enable: async () => { enableCount++; },
                disable: async () => { disableCount++; },
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(1);
            await bindingCallback(0);
            await bindingCallback(2);

            expect(enableCount, 'enable should be called twice for truthy values').to.equal(2);
            expect(disableCount, 'disable should be called once for falsy value').to.equal(1);
        });

        it('Should handle destroy when objectValueMapper.object is undefined', async () => {
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: undefined,
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).objectBindingId = 'some-binding';

            // This should throw because object is undefined
            let threw = false;
            try {
                BodyFormValue.prototype.destroy.call(instance);
            } catch (e) {
                threw = true;
            }
            expect(threw, 'should throw when object is undefined and binding exists').to.be.true;
        });

        it('Should handle destroy when objectBindingId is empty string', async () => {
            let removeBindingsCalled = false;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: {
                        addBinding: () => 'b1',
                        removeBindings: () => { removeBindingsCalled = true; }
                    },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).objectBindingId = '';

            BodyFormValue.prototype.destroy.call(instance);

            // empty string is falsy, so removeBindings should not be called
            expect(removeBindingsCalled, 'removeBindings should not be called for empty string binding id').to.be.false;
        });

        it('Should handle initFormValue when channelFV.value is undefined', async () => {
            let handleEnableArgs: any[] = [];
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: undefined };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).handleEnable = async (channelId: number, byInit?: boolean) => {
                handleEnableArgs = [channelId, byInit];
            };

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(handleEnableArgs[0], 'should pass undefined as channelId').to.be.undefined;
            expect(handleEnableArgs[1], 'byInit should be true').to.be.true;
        });

        it('Should handle postInitFormValue when object is undefined', async () => {
            const instance = createInstance({
                object: undefined,
                applyPlaceholders: true
            });

            // The source uses optional chaining: this.object?.addBinding(...)
            // So it does NOT throw when object is undefined; objectBindingId is set to undefined.
            const restore = stubParentPostInitFormValue(instance);
            let threw = false;
            try {
                await BodyFormValue.prototype.postInitFormValue.call(instance);
            } catch (e) {
                threw = true;
            } finally {
                restore();
            }
            expect(threw, 'should not throw when object is undefined due to optional chaining').to.be.false;
        });

        it('Should handle configurationMode true with channelId 0 in handleEnable', async () => {
            let enableCalled = false;
            let disableCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: true }
                },
                applyPlaceholders: true,
                value: 'existing',
                enable: async () => { enableCalled = true; },
                disable: async () => { disableCalled = true; },
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(0);

            expect(enableCalled, 'configurationMode should cause enable even with channelId 0').to.be.true;
            expect(disableCalled, 'disable should not be called in configurationMode').to.be.false;
        });

        it('Should set isConfigurable when fieldId is set in configurationMode with channelId 0', async () => {
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: true }
                },
                applyPlaceholders: true,
                value: 'existing',
                fieldId: 'some-field',
                isConfigurable: false,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(0);

            expect((instance as any).isConfigurable, 'isConfigurable should be true in configurationMode with fieldId').to.be.true;
        });

        it('Should handle value being null in handleEnable', async () => {
            let setFormValueCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: null,
                defaultValue: 'default',
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => { setFormValueCalled = true; },
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(1);

            // null is falsy, so !this.value is true, and defaultValue exists
            expect(setFormValueCalled, 'should set form value when value is null and defaultValue exists').to.be.true;
        });

        it('Should not set form value when both value and defaultValue are empty', async () => {
            let setFormValueCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                defaultValue: '',
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => { setFormValueCalled = true; },
                setNewInitialState: () => undefined
            });

            // Stub parent postInitFormValue to prevent it from calling setFormValue
            const restore = stubParentPostInitFormValue(instance);
            try {
                await BodyFormValue.prototype.postInitFormValue.call(instance);
                await bindingCallback(1);
            } finally {
                restore();
            }

            // value is '' (falsy) but defaultValue is also '' (falsy), so condition fails
            expect(setFormValueCalled, 'should not set form value when defaultValue is also empty').to.be.false;
        });

        it('Should handle initFormValueByField with field having no defaultValue property', async () => {
            placeholderServiceStub.extractPlaceholders = (val: any) => {
                if (!val) return null;
                return ['p'];
            };
            const instance = createInstance({
                applyPlaceholders: true
            });
            const field = {} as any;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalInitByField = proto.initFormValueByField;
            proto.initFormValueByField = async () => undefined;

            await BodyFormValue.prototype.initFormValueByField.call(instance, field);

            proto.initFormValueByField = originalInitByField;
            expect((instance as any).applyPlaceholders, 'should remain true when field has no defaultValue').to.be.true;
        });

        it('Should handle initFormValueByField with field.defaultValue.value being empty string', async () => {
            placeholderServiceStub.extractPlaceholders = (val: any) => {
                if (!val) return null;
                return ['p'];
            };
            const instance = createInstance({
                applyPlaceholders: true
            });
            const field = { defaultValue: { value: '' } } as any;

            const proto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
            const originalInitByField = proto.initFormValueByField;
            proto.initFormValueByField = async () => undefined;

            await BodyFormValue.prototype.initFormValueByField.call(instance, field);

            proto.initFormValueByField = originalInitByField;
            expect((instance as any).applyPlaceholders, 'should remain true for empty string value').to.be.true;
        });

        it('Should handle large channelId value', async () => {
            let enableCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: 'existing',
                enable: async () => { enableCalled = true; },
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(999999);

            expect(enableCalled, 'large channelId should trigger enable').to.be.true;
        });

        it('Should handle NaN channelId as falsy', async () => {
            let disableCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                enable: async () => undefined,
                disable: async () => { disableCalled = true; },
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(NaN);

            expect(disableCalled, 'NaN is falsy and should trigger disable').to.be.true;
        });

        it('Should handle destroy called multiple times', async () => {
            let removeBindingsCount = 0;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: {
                        addBinding: () => 'b1',
                        removeBindings: () => { removeBindingsCount++; }
                    },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).objectBindingId = 'bind-1';

            BodyFormValue.prototype.destroy.call(instance);
            BodyFormValue.prototype.destroy.call(instance);

            expect(removeBindingsCount, 'removeBindings should be called each time destroy is called').to.equal(2);
        });

        it('Should handle postInitFormValue with applyPlaceholders false and handlePlaceholders returning same value', async () => {
            const instance = createInstance({
                object: {
                    addBinding: () => 'b1',
                    removeBindings: () => undefined
                },
                applyPlaceholders: false,
                defaultValue: 'unchanged'
            });
            (instance as any).handlePlaceholders = async (val: string) => val;
            (instance as any).setFormValue = async () => undefined;

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            expect((instance as any).defaultValue, 'defaultValue should remain unchanged').to.equal('unchanged');
            expect((instance as any).applyPlaceholders, 'applyPlaceholders should be true after processing').to.be.true;
        });

        it('Should handle initFormValue when findFormValue throws', async () => {
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: () => { throw new Error('find error'); },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });

            let threw = false;
            try {
                await BodyFormValue.prototype.initFormValue.call(instance);
            } catch (e) {
                threw = true;
            }
            expect(threw, 'should propagate error from findFormValue').to.be.true;
        });

        it('Should handle enable throwing in handleEnable', async () => {
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: 'existing',
                enable: async () => { throw new Error('enable failed'); },
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            // The binding callback does NOT await handleEnable (fire-and-forget),
            // so errors from handleEnable do not propagate to the caller.
            let threw = false;
            try {
                await bindingCallback(1);
            } catch (e) {
                threw = true;
            }
            expect(threw, 'error from enable does not propagate because binding callback does not await handleEnable').to.be.false;
        });

        it('Should handle disable throwing in handleEnable', async () => {
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                enable: async () => undefined,
                disable: async () => { throw new Error('disable failed'); },
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            // The binding callback does NOT await handleEnable (fire-and-forget),
            // so errors from handleEnable do not propagate to the caller.
            let threw = false;
            try {
                await bindingCallback(0);
            } catch (e) {
                threw = true;
            }
            expect(threw, 'error from disable does not propagate because binding callback does not await handleEnable').to.be.false;
        });

        it('Should handle setFormValue throwing in handleEnable', async () => {
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                defaultValue: 'default',
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => { throw new Error('setFormValue failed'); },
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);

            // The binding callback does NOT await handleEnable (fire-and-forget),
            // so errors from handleEnable do not propagate to the caller.
            let threw = false;
            try {
                await bindingCallback(1);
            } catch (e) {
                threw = true;
            }
            expect(threw, 'error from setFormValue does not propagate because binding callback does not await handleEnable').to.be.false;
        });

        it('Should handle handlePlaceholders throwing in postInitFormValue', async () => {
            const instance = createInstance({
                object: {
                    addBinding: () => 'b1',
                    removeBindings: () => undefined
                },
                applyPlaceholders: false,
                defaultValue: 'test'
            });
            (instance as any).handlePlaceholders = async () => { throw new Error('placeholder error'); };

            let threw = false;
            try {
                await BodyFormValue.prototype.postInitFormValue.call(instance);
            } catch (e) {
                threw = true;
            }
            expect(threw, 'should propagate error from handlePlaceholders').to.be.true;
        });

        it('Should handle channelId as string "0" which is truthy', async () => {
            let enableCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: 'existing',
                enable: async () => { enableCalled = true; },
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback('0' as any);

            // '0' is a truthy string in JS
            expect(enableCalled, 'string "0" is truthy and should trigger enable').to.be.true;
        });

        it('Should handle channelId as empty string which is falsy', async () => {
            let disableCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                enable: async () => undefined,
                disable: async () => { disableCalled = true; },
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback('' as any);

            expect(disableCalled, 'empty string is falsy and should trigger disable').to.be.true;
        });

        it('Should handle initFormValue when channelFV.enabled is truthy but value is 0', async () => {
            let handleEnableArgs: any[] = [];
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: true, value: 0 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).handleEnable = async (channelId: number, byInit?: boolean) => {
                handleEnableArgs = [channelId, byInit];
            };

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(handleEnableArgs[0], 'should pass 0 as channelId').to.equal(0);
            expect(handleEnableArgs[1], 'byInit should be true').to.be.true;
        });

        it('Should handle initFormValue when channelFV.enabled is a truthy non-boolean', async () => {
            let handleEnableCalled = false;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: 1, value: 5 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).handleEnable = async () => { handleEnableCalled = true; };

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(handleEnableCalled, 'truthy enabled value should trigger handleEnable').to.be.true;
        });

        it('Should not call handleEnable when channelFV.enabled is 0', async () => {
            let handleEnableCalled = false;
            const instance = createInstance({
                objectValueMapper: {
                    findFormValue: (prop: string) => {
                        if (prop === ArticleProperty.CHANNEL_ID) {
                            return { enabled: 0, value: 5 };
                        }
                        return undefined;
                    },
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                }
            });
            (instance as any).handleEnable = async () => { handleEnableCalled = true; };

            await BodyFormValue.prototype.initFormValue.call(instance);

            expect(handleEnableCalled, 'falsy enabled (0) should not trigger handleEnable').to.be.false;
        });

        it('Should handle setNewInitialState calls in correct order when disabling', async () => {
            let calls: any[] = [];
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: (prop: any, val: any) => { calls.push({ prop, val }); }
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(0);

            expect(calls.length, 'should have two setNewInitialState calls').to.equal(2);
            expect(calls[0].prop, 'first call should be VISIBLE').to.equal(FormValueProperty.VISIBLE);
            expect(calls[0].val, 'VISIBLE should be false').to.be.false;
            expect(calls[1].prop, 'second call should be ENABLED').to.equal(FormValueProperty.ENABLED);
            expect(calls[1].val, 'ENABLED should be false').to.be.false;
        });

        it('Should handle value being whitespace string as truthy in handleEnable', async () => {
            let setFormValueCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '   ',
                defaultValue: 'default',
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => { setFormValueCalled = true; },
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(1);

            // '   ' is truthy, so !this.value is false
            expect(setFormValueCalled, 'whitespace value is truthy, should not set default').to.be.false;
        });

        it('Should handle defaultValue being null in handleEnable', async () => {
            let setFormValueCalled = false;
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: '',
                defaultValue: null,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => { setFormValueCalled = true; },
                setNewInitialState: () => undefined
            });

            // Stub parent postInitFormValue to prevent it from calling setFormValue
            const restore = stubParentPostInitFormValue(instance);
            try {
                await BodyFormValue.prototype.postInitFormValue.call(instance);
                await bindingCallback(1);
            } finally {
                restore();
            }

            // null is falsy, so this.defaultValue is falsy, condition fails
            expect(setFormValueCalled, 'null defaultValue should not trigger setFormValue').to.be.false;
        });

        it('Should handle fieldId being null in handleEnable', async () => {
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: 'existing',
                fieldId: null,
                isConfigurable: false,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(1);

            expect((instance as any).isConfigurable, 'null fieldId should not set isConfigurable').to.be.false;
        });

        it('Should handle fieldId being undefined in handleEnable', async () => {
            let bindingCallback: any = null;
            const instance = createInstance({
                object: {
                    addBinding: (prop: string, cb: any) => { bindingCallback = cb; return 'b1'; },
                    removeBindings: () => undefined
                },
                objectValueMapper: {
                    findFormValue: () => undefined,
                    object: { addBinding: () => 'b1', removeBindings: () => undefined },
                    objectFormHandler: { configurationMode: false }
                },
                applyPlaceholders: true,
                value: 'existing',
                fieldId: undefined,
                isConfigurable: false,
                enable: async () => undefined,
                disable: async () => undefined,
                setFormValue: async () => undefined,
                setNewInitialState: () => undefined
            });

            await BodyFormValue.prototype.postInitFormValue.call(instance);
            await bindingCallback(1);

            expect((instance as any).isConfigurable, 'undefined fieldId should not set isConfigurable').to.be.false;
        });

    });

});
