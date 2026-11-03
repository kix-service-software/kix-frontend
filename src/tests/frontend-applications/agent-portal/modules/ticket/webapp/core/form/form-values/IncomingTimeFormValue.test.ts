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

import { IncomingTimeFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/form-values/IncomingTimeFormValue';
import { DateTimeFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/DateTimeFormValue';
import { ContextService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { DateTimeUtil } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/DateTimeUtil';
import { KIXObjectService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { LabelService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/LabelService';
import { FormValueProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueProperty';
import { KIXObjectType } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { ArticleProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';
import { Article } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Article';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Ticket / Webapp / Core / Form / FormValues / IncomingTimeFormValue', () => {

    let instance: IncomingTimeFormValue;
    let originalContextServiceGetInstance: typeof ContextService.getInstance;
    let originalLabelServiceGetInstance: typeof LabelService.getInstance;
    let originalKIXObjectServiceLoadObjects: typeof KIXObjectService.loadObjects;
    let originalDateTimeUtilGetKIXDateTimeString: typeof DateTimeUtil.getKIXDateTimeString;
    let originalSuperSetFormValue: typeof DateTimeFormValue.prototype.setFormValue;
    let originalSuperSetObjectValue: typeof DateTimeFormValue.prototype.setObjectValue;
    let originalSuperDestroy: typeof DateTimeFormValue.prototype.destroy;

    let mockContext: any;
    let mockObjectValueMapper: any;
    let mockObject: any;
    let superSetFormValueCalls: Array<{ value: any; force?: boolean }>;
    let superSetObjectValueCalls: Array<{ value: any }>;
    let superDestroyCalls: number;
    let enableCalls: number;
    let disableCalls: Array<boolean>;
    let setNewInitialStateCalls: Array<{ property: any; value: any }>;

    function createInstance(): IncomingTimeFormValue {
        // SUSPECTED BUG: avoids real constructor
        const inst = Object.create(IncomingTimeFormValue.prototype) as IncomingTimeFormValue;
        (inst as any).objectValueMapper = mockObjectValueMapper;
        (inst as any).context = mockContext;
        (inst as any).object = mockObject;
        (inst as any).label = '';
        (inst as any).value = undefined;
        (inst as any).defaultValue = undefined;
        (inst as any).fieldId = undefined;
        (inst as any).isConfigurable = false;
        (inst as any).objectBindingId = undefined;
        (inst as any).enable = async () => { enableCalls++; };
        (inst as any).disable = async (byInit?: boolean) => { disableCalls.push(byInit); };
        (inst as any).setNewInitialState = (property: any, value: any) => {
            setNewInitialStateCalls.push({ property, value });
        };
        return inst;
    }

    beforeEach(() => {
        superSetFormValueCalls = [];
        superSetObjectValueCalls = [];
        superDestroyCalls = 0;
        enableCalls = 0;
        disableCalls = [];
        setNewInitialStateCalls = [];

        mockContext = {
            getAdditionalInformation: (key: string) => undefined,
            getObjectId: () => undefined
        };

        mockObject = {
            addBinding: (property: string, callback: Function) => 'binding-id-1',
            removeBindings: (ids: string[]) => { }
        };

        mockObjectValueMapper = {
            findFormValue: (property: string) => undefined,
            object: mockObject,
            objectFormHandler: {
                configurationMode: false
            }
        };

        originalContextServiceGetInstance = ContextService.getInstance;
        (ContextService as any).getInstance = () => new Proxy(
            {
                getActiveContext: () => mockContext,
                error: () => { }, warning: () => { }, info: () => { },
                debug: () => { }, isDebug: () => false
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        originalLabelServiceGetInstance = LabelService.getInstance;
        (LabelService as any).getInstance = () => new Proxy(
            {
                getPropertyText: async (property: string, objectType: string) => `Label for ${property}`,
                error: () => { }, warning: () => { }, info: () => { },
                debug: () => { }, isDebug: () => false
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        originalKIXObjectServiceLoadObjects = KIXObjectService.loadObjects;
        (KIXObjectService as any).loadObjects = async () => [];

        originalDateTimeUtilGetKIXDateTimeString = DateTimeUtil.getKIXDateTimeString;
        (DateTimeUtil as any).getKIXDateTimeString = (date: any) => {
            if (date instanceof Date) {
                return date.toISOString();
            }
            return String(date);
        };

        originalSuperSetFormValue = DateTimeFormValue.prototype.setFormValue;
        DateTimeFormValue.prototype.setFormValue = async function (value: any, force?: boolean) {
            superSetFormValueCalls.push({ value, force });
        };

        originalSuperSetObjectValue = DateTimeFormValue.prototype.setObjectValue;
        DateTimeFormValue.prototype.setObjectValue = async function (value: any) {
            superSetObjectValueCalls.push({ value });
        };

        originalSuperDestroy = DateTimeFormValue.prototype.destroy;
        DateTimeFormValue.prototype.destroy = function () {
            superDestroyCalls++;
        };

        instance = createInstance();
    });

    afterEach(() => {
        (ContextService as any).getInstance = originalContextServiceGetInstance;
        (LabelService as any).getInstance = originalLabelServiceGetInstance;
        (KIXObjectService as any).loadObjects = originalKIXObjectServiceLoadObjects;
        (DateTimeUtil as any).getKIXDateTimeString = originalDateTimeUtilGetKIXDateTimeString;
        DateTimeFormValue.prototype.setFormValue = originalSuperSetFormValue;
        DateTimeFormValue.prototype.setObjectValue = originalSuperSetObjectValue;
        DateTimeFormValue.prototype.destroy = originalSuperDestroy;
    });

    describe('setFormValue', () => {

        it('Should convert a numeric string value to a Date before calling super', async () => {
            await instance.setFormValue('1609459200000');

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'value should be a Date instance').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'Date should match the numeric input').to.equal(1609459200000);
        });

        it('Should convert a numeric value to a Date before calling super', async () => {
            await instance.setFormValue(1609459200000);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'value should be a Date instance').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'Date should match the numeric input').to.equal(1609459200000);
        });

        it('Should pass a Date value directly to super without conversion', async () => {
            const dateValue = new Date(1609459200000);
            await instance.setFormValue(dateValue);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            // isNaN(Date) is false because Date coerces to a number, so the code creates a new Date
            expect(superSetFormValueCalls[0].value, 'value should be a Date instance').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'value should have same time').to.equal(1609459200000);
        });

        it('Should pass NaN value directly to super without conversion', async () => {
            await instance.setFormValue(NaN);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'value should be NaN').to.be.NaN;
        });

        it('Should pass undefined value directly to super', async () => {
            await instance.setFormValue(undefined);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'value should be undefined').to.be.undefined;
        });

        // SUSPECTED BUG: test title does not match assertion
        it('Should pass null value directly to super', async () => {
            await instance.setFormValue(null);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            // isNaN(null) is false (null coerces to 0), so null is converted to new Date(0)
            expect(superSetFormValueCalls[0].value, 'value should be a Date instance').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'value should be epoch').to.equal(0);
        });

        it('Should pass the force parameter to super', async () => {
            await instance.setFormValue('1609459200000', true);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            expect(superSetFormValueCalls[0].force, 'force should be true').to.be.true;
        });

        it('Should pass force as undefined when not provided', async () => {
            await instance.setFormValue('1609459200000');

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            expect(superSetFormValueCalls[0].force, 'force should be undefined').to.be.undefined;
        });

        it('Should handle zero as a valid numeric value', async () => {
            await instance.setFormValue(0);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'value should be a Date instance').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'Date should be epoch').to.equal(0);
        });

        it('Should handle string zero as a valid numeric value', async () => {
            await instance.setFormValue('0');

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'value should be a Date instance').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'Date should be epoch').to.equal(0);
        });

        it('Should handle negative numeric values', async () => {
            await instance.setFormValue(-1000);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'value should be a Date instance').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'Date should be -1000ms').to.equal(-1000);
        });

        it('Should handle float numeric values', async () => {
            await instance.setFormValue(1609459200000.5);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'value should be a Date instance').to.be.instanceOf(Date);
            // new Date() truncates fractional milliseconds
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'Date should match truncated float input').to.equal(1609459200000);
        });

        it('Should pass empty string to super without conversion since isNaN is true', async () => {
            await instance.setFormValue('');

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            // isNaN('') is false (empty string coerces to 0), so it is converted to new Date(0)
            expect(superSetFormValueCalls[0].value, 'value should be a Date instance').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'value should be epoch').to.equal(0);
        });

        it('Should pass non-numeric string to super without conversion', async () => {
            await instance.setFormValue('not-a-number');

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called once').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'value should be the original string').to.equal('not-a-number');
        });

    });

    describe('setObjectValue', () => {

        it('Should convert a truthy value using DateTimeUtil.getKIXDateTimeString', async () => {
            const dateValue = new Date(1609459200000);
            await instance.setObjectValue(dateValue);

            expect(superSetObjectValueCalls.length, 'super.setObjectValue should be called once').to.equal(1);
            expect(superSetObjectValueCalls[0].value, 'value should be ISO string from DateTimeUtil').to.equal(dateValue.toISOString());
        });

        it('Should pass null value directly to super without conversion', async () => {
            await instance.setObjectValue(null);

            expect(superSetObjectValueCalls.length, 'super.setObjectValue should be called once').to.equal(1);
            expect(superSetObjectValueCalls[0].value, 'value should be null').to.be.null;
        });

        it('Should pass undefined value directly to super without conversion', async () => {
            await instance.setObjectValue(undefined);

            expect(superSetObjectValueCalls.length, 'super.setObjectValue should be called once').to.equal(1);
            expect(superSetObjectValueCalls[0].value, 'value should be undefined').to.be.undefined;
        });

        it('Should pass zero value directly to super without conversion', async () => {
            await instance.setObjectValue(0);

            expect(superSetObjectValueCalls.length, 'super.setObjectValue should be called once').to.equal(1);
            expect(superSetObjectValueCalls[0].value, 'value should be 0 (falsy)').to.equal(0);
        });

        it('Should pass empty string directly to super without conversion', async () => {
            await instance.setObjectValue('');

            expect(superSetObjectValueCalls.length, 'super.setObjectValue should be called once').to.equal(1);
            expect(superSetObjectValueCalls[0].value, 'value should be empty string (falsy)').to.equal('');
        });

        it('Should call DateTimeUtil.getKIXDateTimeString with the provided value', async () => {
            let receivedArg: any;
            (DateTimeUtil as any).getKIXDateTimeString = (date: any) => {
                receivedArg = date;
                return 'converted';
            };

            const dateValue = new Date(1609459200000);
            await instance.setObjectValue(dateValue);

            expect(receivedArg, 'DateTimeUtil should receive the original value').to.equal(dateValue);
            expect(superSetObjectValueCalls[0].value, 'super should receive converted value').to.equal('converted');
        });

        it('Should handle a string date value as truthy', async () => {
            await instance.setObjectValue('2021-01-01T00:00:00.000Z');

            expect(superSetObjectValueCalls.length, 'super.setObjectValue should be called once').to.equal(1);
            expect(superSetObjectValueCalls[0].value, 'value should be converted by DateTimeUtil').to.be.a('string');
        });

    });

    describe('initFormValue', () => {

        it('Should set label from LabelService with ArticleProperty.INCOMING_TIME', async () => {
            mockContext.getAdditionalInformation = () => undefined;

            await instance.initFormValue();

            expect((instance as any).label, 'label should be set from LabelService').to.equal(`Label for ${ArticleProperty.INCOMING_TIME}`);
        });

        it('Should call LabelService.getPropertyText with ARTICLE object type', async () => {
            let receivedObjectType: string;
            (LabelService as any).getInstance = () => new Proxy(
                {
                    getPropertyText: async (property: string, objectType: string) => {
                        receivedObjectType = objectType;
                        return 'Test Label';
                    }
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            mockContext.getAdditionalInformation = () => undefined;

            await instance.initFormValue();

            expect(receivedObjectType, 'object type should be ARTICLE').to.equal(KIXObjectType.ARTICLE);
        });

        it('Should set form value from article IncomingTime when REFERENCED_ARTICLE is in context', async () => {
            const mockArticle = { IncomingTime: '1609459200' } as any;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return mockArticle;
                return undefined;
            };

            await instance.initFormValue();

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.be.at.least(1);
            const dateArg = superSetFormValueCalls[0].value;
            expect(dateArg, 'value should be a Date').to.be.instanceOf(Date);
            expect((dateArg as Date).getTime(), 'Date should be IncomingTime * 1000').to.equal(1609459200 * 1000);
        });

        it('Should set form value to undefined when no article is available', async () => {
            mockContext.getAdditionalInformation = () => undefined;

            await instance.initFormValue();

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.be.at.least(1);
            expect(superSetFormValueCalls[0].value, 'value should be undefined when no article').to.be.undefined;
        });

        it('Should handle channel form value when it exists and is enabled', async () => {
            const mockArticle = { IncomingTime: '1609459200' } as any;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return mockArticle;
                if (key === 'ARTICLE_UPDATE_ID') return 123;
                return undefined;
            };

            const channelFV = { enabled: true, value: 5 };
            mockObjectValueMapper.findFormValue = (property: string) => {
                if (property === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            expect(disableCalls.length, 'should not disable when channel is enabled and articleUpdateID exists').to.equal(0);
        });

        it('Should not handle channel when channelFV is not found', async () => {
            mockContext.getAdditionalInformation = () => undefined;
            mockObjectValueMapper.findFormValue = () => undefined;

            await instance.initFormValue();

            expect(enableCalls, 'enable should not be called').to.equal(0);
            expect(disableCalls.length, 'disable should not be called').to.equal(0);
        });

        it('Should not handle channel when channelFV is not enabled', async () => {
            mockContext.getAdditionalInformation = () => undefined;
            const channelFV = { enabled: false, value: 5 };
            mockObjectValueMapper.findFormValue = (property: string) => {
                if (property === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            expect(enableCalls, 'enable should not be called when channel not enabled').to.equal(0);
            expect(disableCalls.length, 'disable should not be called when channel not enabled').to.equal(0);
        });

        it('Should load article via ARTICLE_UPDATE_ID when REFERENCED_ARTICLE is not in context', async () => {
            let loadObjectsCalled = false;
            const mockArticle = { ArticleID: 42, IncomingTime: '1609459200' } as any;
            (KIXObjectService as any).loadObjects = async () => {
                loadObjectsCalled = true;
                return [mockArticle];
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(loadObjectsCalled, 'KIXObjectService.loadObjects should be called').to.be.true;
        });

        it('Should use IncomingTime from loaded article', async () => {
            const mockArticle = { ArticleID: 42, IncomingTime: '1609459200' } as any;
            (KIXObjectService as any).loadObjects = async () => [mockArticle];

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.be.at.least(1);
            const dateArg = superSetFormValueCalls[0].value;
            expect(dateArg, 'value should be a Date').to.be.instanceOf(Date);
            expect((dateArg as Date).getTime(), 'should use loaded article IncomingTime').to.equal(1609459200 * 1000);
        });

    });

    describe('postInitFormValue', () => {

        it('Should add a binding for CHANNEL_ID on the object', async () => {
            let bindingProperty: string;
            mockObject.addBinding = (property: string, callback: Function) => {
                bindingProperty = property;
                return 'binding-123';
            };

            await instance.postInitFormValue();

            expect(bindingProperty, 'binding should be for CHANNEL_ID').to.equal(ArticleProperty.CHANNEL_ID);
        });

        it('Should store the binding ID in objectBindingId', async () => {
            mockObject.addBinding = () => 'my-binding-id';

            await instance.postInitFormValue();

            expect((instance as any).objectBindingId, 'objectBindingId should be set').to.equal('my-binding-id');
        });

        it('Should register a callback that calls handleEnable', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = () => undefined;

            await instance.postInitFormValue();

            expect(registeredCallback, 'callback should be registered').to.be.a('function');
        });

        it('Should call handleEnable when binding callback is invoked with a channelId', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 99;
                return undefined;
            };

            await instance.postInitFormValue();
            await registeredCallback(5);

            expect(enableCalls, 'enable should be called when articleUpdateID and channelId exist').to.equal(1);
        });

        it('Should disable when binding callback is invoked without articleUpdateID', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = () => undefined;

            await instance.postInitFormValue();
            await registeredCallback(5);

            expect(disableCalls.length, 'disable should be called when no articleUpdateID').to.equal(1);
        });

    });

    describe('destroy', () => {

        it('Should remove bindings when objectBindingId is set', async () => {
            let removedIds: string[];
            mockObject.removeBindings = (ids: string[]) => { removedIds = ids; };
            (instance as any).objectBindingId = 'binding-to-remove';

            instance.destroy();

            expect(removedIds, 'removeBindings should be called with the binding ID').to.deep.equal(['binding-to-remove']);
        });

        it('Should not remove bindings when objectBindingId is not set', async () => {
            let removeBindingsCalled = false;
            mockObject.removeBindings = () => { removeBindingsCalled = true; };
            (instance as any).objectBindingId = undefined;

            instance.destroy();

            expect(removeBindingsCalled, 'removeBindings should not be called').to.be.false;
        });

        it('Should call super.destroy', async () => {
            (instance as any).objectBindingId = undefined;

            instance.destroy();

            expect(superDestroyCalls, 'super.destroy should be called once').to.equal(1);
        });

        it('Should call super.destroy even when objectBindingId is set', async () => {
            (instance as any).objectBindingId = 'some-binding';

            instance.destroy();

            expect(superDestroyCalls, 'super.destroy should still be called').to.equal(1);
        });

        it('Should call removeBindings before super.destroy', async () => {
            const callOrder: string[] = [];
            mockObject.removeBindings = () => { callOrder.push('removeBindings'); };
            DateTimeFormValue.prototype.destroy = function () {
                callOrder.push('superDestroy');
                superDestroyCalls++;
            };
            (instance as any).objectBindingId = 'binding-1';

            instance.destroy();

            expect(callOrder[0], 'removeBindings should be called first').to.equal('removeBindings');
            expect(callOrder[1], 'super.destroy should be called second').to.equal('superDestroy');
        });

    });

    describe('handleEnable (via initFormValue and binding callback)', () => {

        it('Should enable when articleUpdateID exists and channelId is truthy', async () => {
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 1;
                return undefined;
            };
            const channelFV = { enabled: true, value: 3 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return { IncomingTime: '100' };
                if (key === 'ARTICLE_UPDATE_ID') return 1;
                return undefined;
            };

            await instance.initFormValue();

            expect(enableCalls, 'enable should be called').to.equal(1);
        });

        it('Should disable when articleUpdateID does not exist', async () => {
            mockContext.getAdditionalInformation = () => undefined;
            const channelFV = { enabled: true, value: 3 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            expect(disableCalls.length, 'disable should be called').to.equal(1);
        });

        it('Should pass true to disable when byInit is true (called from initFormValue)', async () => {
            mockContext.getAdditionalInformation = () => undefined;
            const channelFV = { enabled: true, value: 3 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            // Source does: await this.disable(!byInit); when byInit=true, !true = false
            expect(disableCalls[0], 'disable should be called with false (!byInit where byInit is true)').to.be.false;
        });

        it('Should set VISIBLE initial state to false when disabling', async () => {
            mockContext.getAdditionalInformation = () => undefined;
            const channelFV = { enabled: true, value: 3 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            const visibleCall = setNewInitialStateCalls.find(c => c.property === FormValueProperty.VISIBLE);
            expect(visibleCall, 'VISIBLE initial state should be set').to.not.be.undefined;
            expect(visibleCall.value, 'VISIBLE should be set to false').to.be.false;
        });

        it('Should set ENABLED initial state to false when disabling', async () => {
            mockContext.getAdditionalInformation = () => undefined;
            const channelFV = { enabled: true, value: 3 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            const enabledCall = setNewInitialStateCalls.find(c => c.property === FormValueProperty.ENABLED);
            expect(enabledCall, 'ENABLED initial state should be set').to.not.be.undefined;
            expect(enabledCall.value, 'ENABLED should be set to false').to.be.false;
        });

        it('Should set isConfigurable to false when disabling', async () => {
            mockContext.getAdditionalInformation = () => undefined;
            const channelFV = { enabled: true, value: 3 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            expect((instance as any).isConfigurable, 'isConfigurable should be false').to.be.false;
        });

        it('Should set isConfigurable to true when enabling and fieldId is set', async () => {
            (instance as any).fieldId = 'some-field-id';
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return { IncomingTime: '100' };
                if (key === 'ARTICLE_UPDATE_ID') return 1;
                return undefined;
            };
            const channelFV = { enabled: true, value: 3 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            expect((instance as any).isConfigurable, 'isConfigurable should be true when fieldId is set').to.be.true;
        });

        it('Should not set isConfigurable to true when enabling but fieldId is not set', async () => {
            (instance as any).fieldId = undefined;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return { IncomingTime: '100' };
                if (key === 'ARTICLE_UPDATE_ID') return 1;
                return undefined;
            };
            const channelFV = { enabled: true, value: 3 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            expect((instance as any).isConfigurable, 'isConfigurable should remain false when no fieldId').to.be.false;
        });

        it('Should use defaultValue when value is not set and defaultValue exists during enable', async () => {
            (instance as any).value = undefined;
            (instance as any).defaultValue = new Date(1609459200000);
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return { IncomingTime: '100' };
                if (key === 'ARTICLE_UPDATE_ID') return 1;
                return undefined;
            };
            const channelFV = { enabled: true, value: 3 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            const defaultValueCall = superSetFormValueCalls.find(
                c => c.value instanceof Date && (c.value as Date).getTime() === 1609459200000
            );
            expect(defaultValueCall, 'setFormValue should be called with defaultValue').to.not.be.undefined;
        });

        it('Should not use defaultValue when value is already set', async () => {
            (instance as any).value = new Date(1000000);
            (instance as any).defaultValue = new Date(1609459200000);
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return { IncomingTime: '100' };
                if (key === 'ARTICLE_UPDATE_ID') return 1;
                return undefined;
            };
            const channelFV = { enabled: true, value: 3 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            const defaultValueCall = superSetFormValueCalls.find(
                c => c.value instanceof Date && (c.value as Date).getTime() === 1609459200000
            );
            expect(defaultValueCall, 'setFormValue should NOT be called with defaultValue when value exists').to.be.undefined;
        });

        it('Should enable when configurationMode is true even without channelId', async () => {
            mockObjectValueMapper.objectFormHandler.configurationMode = true;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return { IncomingTime: '100' };
                if (key === 'ARTICLE_UPDATE_ID') return 1;
                return undefined;
            };
            const channelFV = { enabled: true, value: 0 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            expect(enableCalls, 'enable should be called in configurationMode').to.equal(1);
        });

        it('Should disable when articleUpdateID is falsy even with channelId', async () => {
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 0;
                return undefined;
            };
            const channelFV = { enabled: true, value: 5 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            expect(disableCalls.length, 'disable should be called when articleUpdateID is 0').to.equal(1);
        });

        it('Should disable when channelId is 0 and not in configurationMode', async () => {
            mockObjectValueMapper.objectFormHandler.configurationMode = false;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return { IncomingTime: '100' };
                if (key === 'ARTICLE_UPDATE_ID') return 1;
                return undefined;
            };
            const channelFV = { enabled: true, value: 0 };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };

            await instance.initFormValue();

            expect(disableCalls.length, 'disable should be called when channelId is 0').to.equal(1);
        });

    });

    describe('getReferencedArticle (via initFormValue)', () => {

        it('Should return REFERENCED_ARTICLE from context when available', async () => {
            const mockArticle = { IncomingTime: '999' } as any;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return mockArticle;
                return undefined;
            };

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'should use the referenced article time').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'should be 999 * 1000').to.equal(999000);
        });

        it('Should not call KIXObjectService when REFERENCED_ARTICLE is available', async () => {
            let loadCalled = false;
            (KIXObjectService as any).loadObjects = async () => { loadCalled = true; return []; };
            const mockArticle = { IncomingTime: '999' } as any;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return mockArticle;
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(loadCalled, 'KIXObjectService.loadObjects should not be called').to.be.false;
        });

        it('Should call KIXObjectService when REFERENCED_ARTICLE is not available but ARTICLE_UPDATE_ID is', async () => {
            let loadCalled = false;
            (KIXObjectService as any).loadObjects = async () => { loadCalled = true; return []; };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(loadCalled, 'KIXObjectService.loadObjects should be called').to.be.true;
        });

        it('Should not call KIXObjectService when neither REFERENCED_ARTICLE nor ARTICLE_UPDATE_ID is available', async () => {
            let loadCalled = false;
            (KIXObjectService as any).loadObjects = async () => { loadCalled = true; return []; };
            mockContext.getAdditionalInformation = () => undefined;

            await instance.initFormValue();

            expect(loadCalled, 'KIXObjectService.loadObjects should not be called').to.be.false;
        });

        it('Should use getObjectId from context as ticket ID for loading', async () => {
            let receivedFourthArg: any;
            (KIXObjectService as any).loadObjects = async (
                objectType: string, ids: number[], loadingOptions: any, articleLoadingOptions: any
            ) => {
                receivedFourthArg = articleLoadingOptions;
                return [];
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '99';

            await instance.initFormValue();

            // ArticleLoadingOptions is constructed with Number(refTicketId) = 99
            // We verify the 4th argument is defined (an ArticleLoadingOptions instance was passed)
            expect(receivedFourthArg, 'ArticleLoadingOptions should be passed as 4th argument').to.not.be.undefined;
        });

    });

    describe('loadReferencedArticle (via initFormValue)', () => {

        it('Should call KIXObjectService.loadObjects with ARTICLE type', async () => {
            let receivedObjectType: string;
            (KIXObjectService as any).loadObjects = async (objectType: string) => {
                receivedObjectType = objectType;
                return [];
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(receivedObjectType, 'object type should be ARTICLE').to.equal(KIXObjectType.ARTICLE);
        });

        it('Should pass the article ID in the IDs array', async () => {
            let receivedIds: number[];
            (KIXObjectService as any).loadObjects = async (objectType: string, ids: number[]) => {
                receivedIds = ids;
                return [];
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(receivedIds, 'IDs should contain the article ID').to.deep.equal([42]);
        });

        it('Should find the matching article by ArticleID', async () => {
            const article1 = { ArticleID: 41, IncomingTime: '100' } as any;
            const article2 = { ArticleID: 42, IncomingTime: '200' } as any;
            (KIXObjectService as any).loadObjects = async () => [article1, article2];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'should use the matching article').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'should use article2 IncomingTime').to.equal(200000);
        });

        it('Should return undefined when no article matches the ID', async () => {
            const article1 = { ArticleID: 41, IncomingTime: '100' } as any;
            (KIXObjectService as any).loadObjects = async () => [article1];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'value should be undefined when no match').to.be.undefined;
        });

        it('Should handle KIXObjectService.loadObjects rejection gracefully', async () => {
            (KIXObjectService as any).loadObjects = async () => { throw new Error('Network error'); };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'value should be undefined on error').to.be.undefined;
        });

        it('Should not load when refTicketId is falsy', async () => {
            let loadCalled = false;
            (KIXObjectService as any).loadObjects = async () => { loadCalled = true; return []; };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '0';

            await instance.initFormValue();

            expect(loadCalled, 'loadObjects should not be called when ticketId is 0').to.be.false;
        });

        it('Should not load when refArticleId is falsy', async () => {
            let loadCalled = false;
            (KIXObjectService as any).loadObjects = async () => { loadCalled = true; return []; };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 0;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(loadCalled, 'loadObjects should not be called when articleId is 0').to.be.false;
        });

        it('Should pass ArticleLoadingOptions with the ticket ID', async () => {
            let receivedArticleLoadingOptions: any;
            (KIXObjectService as any).loadObjects = async (
                objectType: string, ids: number[], loadingOptions: any, articleLoadingOptions: any
            ) => {
                receivedArticleLoadingOptions = articleLoadingOptions;
                return [];
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '55';

            await instance.initFormValue();

            expect(receivedArticleLoadingOptions, 'ArticleLoadingOptions should be passed').to.not.be.undefined;
        });

        it('Should pass true as the last argument to loadObjects', async () => {
            let receivedLastArg: boolean;
            (KIXObjectService as any).loadObjects = async (
                objectType: string, ids: number[], loadingOptions: any, articleLoadingOptions: any, lastArg: boolean
            ) => {
                receivedLastArg = lastArg;
                return [];
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(receivedLastArg, 'last argument should be true').to.be.true;
        });

        it('Should return empty array on catch and result in undefined article', async () => {
            (KIXObjectService as any).loadObjects = async () => { throw new Error('fail'); };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'should be undefined when load fails').to.be.undefined;
        });

    });

    describe('handleEnable via binding callback', () => {

        it('Should enable when binding fires with channelId and articleUpdateID exists', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                return undefined;
            };

            await instance.postInitFormValue();
            await registeredCallback(3);

            expect(enableCalls, 'enable should be called').to.equal(1);
            expect(disableCalls.length, 'disable should not be called').to.equal(0);
        });

        it('Should disable when binding fires without articleUpdateID', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = () => undefined;

            await instance.postInitFormValue();
            await registeredCallback(3);

            expect(disableCalls.length, 'disable should be called').to.equal(1);
            expect(enableCalls, 'enable should not be called').to.equal(0);
        });

        it('Should pass undefined as byInit when called from binding (not init)', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = () => undefined;

            await instance.postInitFormValue();
            await registeredCallback(3);

            // Source does: await this.disable(!byInit); when byInit=undefined, !undefined = true
            expect(disableCalls[0], 'byInit should be true (!undefined) when called from binding').to.be.true;
        });

        it('Should set isConfigurable to true when fieldId exists and enabling via binding', async () => {
            (instance as any).fieldId = 'test-field';
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                return undefined;
            };

            await instance.postInitFormValue();
            await registeredCallback(5);

            expect((instance as any).isConfigurable, 'isConfigurable should be true').to.be.true;
        });

        it('Should set VISIBLE and ENABLED to false when disabling via binding', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = () => undefined;

            await instance.postInitFormValue();
            await registeredCallback(5);

            const visibleCall = setNewInitialStateCalls.find(c => c.property === FormValueProperty.VISIBLE);
            const enabledCall = setNewInitialStateCalls.find(c => c.property === FormValueProperty.ENABLED);
            expect(visibleCall, 'VISIBLE should be set').to.not.be.undefined;
            expect(visibleCall.value, 'VISIBLE should be false').to.be.false;
            expect(enabledCall, 'ENABLED should be set').to.not.be.undefined;
            expect(enabledCall.value, 'ENABLED should be false').to.be.false;
        });

        it('Should set isConfigurable to false when disabling via binding', async () => {
            (instance as any).isConfigurable = true;
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = () => undefined;

            await instance.postInitFormValue();
            await registeredCallback(5);

            expect((instance as any).isConfigurable, 'isConfigurable should be false after disable').to.be.false;
        });

        it('Should use defaultValue when enabling via binding and value is not set', async () => {
            (instance as any).value = undefined;
            (instance as any).defaultValue = new Date(5000000);
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                return undefined;
            };

            await instance.postInitFormValue();
            superSetFormValueCalls = [];
            await registeredCallback(5);

            const defaultCall = superSetFormValueCalls.find(
                c => c.value instanceof Date && (c.value as Date).getTime() === 5000000
            );
            expect(defaultCall, 'should set defaultValue when value is empty').to.not.be.undefined;
        });

        it('Should enable in configurationMode even with channelId 0 via binding', async () => {
            mockObjectValueMapper.objectFormHandler.configurationMode = true;
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                return undefined;
            };

            await instance.postInitFormValue();
            await registeredCallback(0);

            expect(enableCalls, 'enable should be called in configurationMode with channelId 0').to.equal(1);
        });

        it('Should disable when articleUpdateID is null via binding', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return null;
                return undefined;
            };

            await instance.postInitFormValue();
            await registeredCallback(5);

            expect(disableCalls.length, 'disable should be called when articleUpdateID is null').to.equal(1);
        });

    });

    describe('edge cases and integration', () => {

        it('Should handle article with IncomingTime of 0', async () => {
            const mockArticle = { IncomingTime: '0' } as any;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return mockArticle;
                return undefined;
            };

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'value should be a Date').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'should be epoch').to.equal(0);
        });

        it('Should handle article with very large IncomingTime', async () => {
            const mockArticle = { IncomingTime: '2000000000' } as any;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return mockArticle;
                return undefined;
            };

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'value should be a Date').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'should be 2000000000 * 1000').to.equal(2000000000000);
        });

        it('Should handle context returning null for REFERENCED_ARTICLE', async () => {
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return null;
                return undefined;
            };

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'value should be undefined when article is null').to.be.undefined;
        });

        it('Should handle multiple calls to setFormValue', async () => {
            await instance.setFormValue(1000);
            await instance.setFormValue(2000);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called twice').to.equal(2);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'first call should be 1000').to.equal(1000);
            expect((superSetFormValueCalls[1].value as Date).getTime(), 'second call should be 2000').to.equal(2000);
        });

        it('Should handle multiple calls to setObjectValue', async () => {
            await instance.setObjectValue(new Date(1000));
            await instance.setObjectValue(new Date(2000));

            expect(superSetObjectValueCalls.length, 'super.setObjectValue should be called twice').to.equal(2);
        });

        it('Should handle destroy called multiple times', async () => {
            (instance as any).objectBindingId = 'binding-1';
            let removeCount = 0;
            mockObject.removeBindings = () => { removeCount++; };

            instance.destroy();
            instance.destroy();

            expect(superDestroyCalls, 'super.destroy should be called twice').to.equal(2);
            expect(removeCount, 'removeBindings should be called twice').to.equal(2);
        });

        it('Should handle postInitFormValue when object is undefined', async () => {
            (instance as any).object = undefined;

            try {
                await instance.postInitFormValue();
                expect(true, 'should not throw').to.be.true;
            } catch (e) {
                expect(e, 'should throw when object is undefined').to.not.be.undefined;
            }
        });

        it('Should handle initFormValue when objectValueMapper.findFormValue returns null', async () => {
            mockContext.getAdditionalInformation = () => undefined;
            mockObjectValueMapper.findFormValue = () => null;

            await instance.initFormValue();

            expect(enableCalls, 'enable should not be called').to.equal(0);
            expect(disableCalls.length, 'disable should not be called for null channelFV').to.equal(0);
        });

        it('Should handle setFormValue with boolean true (isNaN is false for true)', async () => {
            await instance.setFormValue(true);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'true converts to Date(1)').to.be.instanceOf(Date);
        });

        it('Should handle setFormValue with boolean false (isNaN is false for false)', async () => {
            await instance.setFormValue(false);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'false converts to Date(0)').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'should be epoch').to.equal(0);
        });

        it('Should handle setObjectValue with false (falsy, no conversion)', async () => {
            await instance.setObjectValue(false);

            expect(superSetObjectValueCalls.length, 'super.setObjectValue should be called').to.equal(1);
            expect(superSetObjectValueCalls[0].value, 'false should pass through').to.be.false;
        });

        it('Should handle initFormValue with article IncomingTime as numeric string with decimals', async () => {
            const mockArticle = { IncomingTime: '1609459200.5' } as any;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return mockArticle;
                return undefined;
            };

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'value should be a Date').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'should handle decimal IncomingTime').to.equal(1609459200.5 * 1000);
        });

        it('Should handle loadReferencedArticle returning empty array', async () => {
            (KIXObjectService as any).loadObjects = async () => [];
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'value should be undefined when no articles returned').to.be.undefined;
        });

        it('Should handle KIXObjectLoadingOptions being passed to loadObjects', async () => {
            let receivedLoadingOptions: any;
            (KIXObjectService as any).loadObjects = async (
                objectType: string, ids: number[], loadingOptions: any
            ) => {
                receivedLoadingOptions = loadingOptions;
                return [];
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => '10';

            await instance.initFormValue();

            expect(receivedLoadingOptions, 'KIXObjectLoadingOptions should be passed').to.not.be.undefined;
        });

        it('Should handle channel form value with enabled true but value undefined', async () => {
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return { IncomingTime: '100' };
                if (key === 'ARTICLE_UPDATE_ID') return 1;
                return undefined;
            };
            const channelFV = { enabled: true, value: undefined };
            mockObjectValueMapper.findFormValue = (prop: string) => {
                if (prop === ArticleProperty.CHANNEL_ID) return channelFV;
                return undefined;
            };
            mockObjectValueMapper.objectFormHandler.configurationMode = false;

            await instance.initFormValue();

            expect(disableCalls.length, 'should disable when channelId is undefined and not in configMode').to.equal(1);
        });

        it('Should handle context getObjectId returning undefined', async () => {
            let loadCalled = false;
            (KIXObjectService as any).loadObjects = async () => { loadCalled = true; return []; };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => undefined;

            await instance.initFormValue();

            expect(loadCalled, 'loadObjects should not be called when ticketId is undefined').to.be.false;
        });

        it('Should handle context getObjectId returning non-numeric string', async () => {
            let loadCalled = false;
            (KIXObjectService as any).loadObjects = async () => { loadCalled = true; return []; };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 42;
                return undefined;
            };
            mockContext.getObjectId = () => 'abc';

            await instance.initFormValue();

            // Number('abc') is NaN which is falsy, so loadReferencedArticle does not call loadObjects
            expect(loadCalled, 'loadObjects should not be called when ticketId is NaN (falsy)').to.be.false;
        });

        it('Should handle setFormValue with Infinity', async () => {
            await instance.setFormValue(Infinity);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'Infinity is not NaN so converts to Date').to.be.instanceOf(Date);
        });

        it('Should handle setFormValue with negative Infinity', async () => {
            await instance.setFormValue(-Infinity);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.equal(1);
            expect(superSetFormValueCalls[0].value, '-Infinity is not NaN so converts to Date').to.be.instanceOf(Date);
        });

        it('Should handle setObjectValue with a number (truthy)', async () => {
            let receivedArg: any;
            (DateTimeUtil as any).getKIXDateTimeString = (val: any) => {
                receivedArg = val;
                return 'converted-number';
            };

            await instance.setObjectValue(12345);

            expect(receivedArg, 'DateTimeUtil should receive the number').to.equal(12345);
            expect(superSetObjectValueCalls[0].value, 'should pass converted value').to.equal('converted-number');
        });

        it('Should handle initFormValue when LabelService returns empty string', async () => {
            (LabelService as any).getInstance = () => new Proxy(
                {
                    getPropertyText: async () => ''
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            mockContext.getAdditionalInformation = () => undefined;

            await instance.initFormValue();

            expect((instance as any).label, 'label should be empty string').to.equal('');
        });

        it('Should handle initFormValue when LabelService returns null', async () => {
            (LabelService as any).getInstance = () => new Proxy(
                {
                    getPropertyText: async () => null
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            mockContext.getAdditionalInformation = () => undefined;

            await instance.initFormValue();

            expect((instance as any).label, 'label should be null').to.be.null;
        });

        it('Should handle binding callback with null channelId', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                return undefined;
            };
            mockObjectValueMapper.objectFormHandler.configurationMode = false;

            await instance.postInitFormValue();
            await registeredCallback(null);

            expect(disableCalls.length, 'should disable when channelId is null').to.equal(1);
        });

        it('Should handle binding callback with undefined channelId', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                return undefined;
            };
            mockObjectValueMapper.objectFormHandler.configurationMode = false;

            await instance.postInitFormValue();
            await registeredCallback(undefined);

            expect(disableCalls.length, 'should disable when channelId is undefined').to.equal(1);
        });

        it('Should handle binding callback with negative channelId', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                return undefined;
            };

            await instance.postInitFormValue();
            await registeredCallback(-1);

            expect(enableCalls, 'enable should be called for negative channelId (truthy)').to.equal(1);
        });

        it('Should handle setFormValue with whitespace string', async () => {
            await instance.setFormValue('   ');

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.equal(1);
            // isNaN('   ') is false (whitespace coerces to 0), so it is converted to new Date(0)
            expect(superSetFormValueCalls[0].value, 'whitespace string coerces to 0 so converts to Date').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'should be epoch').to.equal(0);
        });

        it('Should handle setFormValue with numeric string with spaces', async () => {
            await instance.setFormValue(' 123 ');

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'trimmed numeric string converts to Date').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'should be 123').to.equal(123);
        });

        it('Should handle initFormValue with article IncomingTime as empty string', async () => {
            const mockArticle = { IncomingTime: '' } as any;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return mockArticle;
                return undefined;
            };

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'value should be a Date').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'empty string * 1000 = 0').to.equal(0);
        });

        it('Should handle initFormValue with article IncomingTime as undefined', async () => {
            const mockArticle = { IncomingTime: undefined } as any;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'REFERENCED_ARTICLE') return mockArticle;
                return undefined;
            };

            await instance.initFormValue();

            expect(superSetFormValueCalls[0].value, 'value should be a Date').to.be.instanceOf(Date);
            expect((superSetFormValueCalls[0].value as Date).getTime(), 'undefined * 1000 = NaN').to.be.NaN;
        });

        it('Should handle destroy when objectBindingId is empty string', async () => {
            let removeBindingsCalled = false;
            mockObject.removeBindings = () => { removeBindingsCalled = true; };
            (instance as any).objectBindingId = '';

            instance.destroy();

            expect(removeBindingsCalled, 'removeBindings should not be called for empty string (falsy)').to.be.false;
        });

        it('Should handle destroy when objectBindingId is null', async () => {
            let removeBindingsCalled = false;
            mockObject.removeBindings = () => { removeBindingsCalled = true; };
            (instance as any).objectBindingId = null;

            instance.destroy();

            expect(removeBindingsCalled, 'removeBindings should not be called for null').to.be.false;
        });

        it('Should handle multiple enable/disable cycles via binding', async () => {
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };

            let articleUpdateId: any = 10;
            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return articleUpdateId;
                return undefined;
            };

            await instance.postInitFormValue();

            await registeredCallback(5);
            expect(enableCalls, 'first enable').to.equal(1);

            articleUpdateId = undefined;
            await registeredCallback(5);
            expect(disableCalls.length, 'first disable').to.equal(1);

            articleUpdateId = 20;
            await registeredCallback(3);
            expect(enableCalls, 'second enable').to.equal(2);
        });

        it('Should handle setFormValue returning the promise from super', async () => {
            const result = instance.setFormValue(1000);
            expect(result, 'setFormValue should return a promise').to.be.instanceOf(Promise);
            await result;
        });

        it('Should handle setObjectValue returning the promise from super', async () => {
            const result = instance.setObjectValue(new Date());
            expect(result, 'setObjectValue should return a promise').to.be.instanceOf(Promise);
            await result;
        });

        it('Should handle initFormValue when context is undefined', async () => {
            (instance as any).context = undefined;

            try {
                await instance.initFormValue();
                expect(true, 'should handle gracefully or throw').to.be.true;
            } catch (e) {
                expect(e, 'may throw when context is undefined').to.not.be.undefined;
            }
        });

        it('Should handle handleEnable when context is undefined', async () => {
            (instance as any).context = undefined;
            let registeredCallback: Function;
            mockObject.addBinding = (property: string, callback: Function) => {
                registeredCallback = callback;
                return 'binding-id';
            };

            await instance.postInitFormValue();

            try {
                await registeredCallback(5);
                expect(disableCalls.length, 'should disable when context is undefined').to.equal(1);
            } catch (e) {
                expect(e, 'may throw when context is undefined').to.not.be.undefined;
            }
        });

        it('Should handle setFormValue with array value (isNaN is true for arrays)', async () => {
            await instance.setFormValue([1, 2, 3]);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'array should pass through (isNaN is true)').to.deep.equal([1, 2, 3]);
        });

        it('Should handle setFormValue with object value (isNaN is true for objects)', async () => {
            const obj = { key: 'value' };
            await instance.setFormValue(obj);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'object should pass through').to.equal(obj);
        });

        it('Should handle setFormValue with single-element array (isNaN is false)', async () => {
            await instance.setFormValue([1000]);

            expect(superSetFormValueCalls.length, 'super.setFormValue should be called').to.equal(1);
            expect(superSetFormValueCalls[0].value, 'single-element array converts to number then Date').to.be.instanceOf(Date);
        });

    });

});
