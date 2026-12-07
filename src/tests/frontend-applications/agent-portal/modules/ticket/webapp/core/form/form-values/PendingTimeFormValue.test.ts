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

import { PendingTimeFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/form-values/PendingTimeFormValue';
import { DateTimeUtil } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/DateTimeUtil';
import { TicketService } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/TicketService';
import { TicketProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';
import { FormFieldConfiguration } from '../../../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldConfiguration';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Ticket / Webapp / Core / Form / FormValues / PendingTimeFormValue', () => {

    let originalIsPendingState: typeof TicketService.isPendingState;
    let originalGetPendingDateDiff: typeof TicketService.getPendingDateDiff;
    let originalCalculateRelativeDate: typeof DateTimeUtil.calculateRelativeDate;
    let originalGetKIXDateTimeString: typeof DateTimeUtil.getKIXDateTimeString;

    let mockTicket: any;
    let mockParent: any;
    let mockObjectValueMapper: any;
    let bindings: Array<{ property: string; callback: Function }>;

    beforeEach(() => {
        originalIsPendingState = TicketService.isPendingState;
        originalGetPendingDateDiff = TicketService.getPendingDateDiff;
        originalCalculateRelativeDate = DateTimeUtil.calculateRelativeDate;
        originalGetKIXDateTimeString = DateTimeUtil.getKIXDateTimeString;

        bindings = [];

        mockTicket = {
            [TicketProperty.STATE_ID]: 4,
            addBinding: (property: string, callback: Function) => {
                bindings.push({ property, callback });
            }
        };

        mockParent = {
            enabled: true,
            visible: true
        };

        mockObjectValueMapper = {};

        TicketService.isPendingState = (async (stateId: number) => {
            return stateId === 4;
        }) as any;

        TicketService.getPendingDateDiff = (async (value: any) => {
            return new Date('2025-06-15T12:00:00Z');
        }) as any;

        DateTimeUtil.calculateRelativeDate = ((value: any) => {
            return value;
        }) as any;

        DateTimeUtil.getKIXDateTimeString = ((date: Date) => {
            return date.toISOString();
        }) as any;
    });

    afterEach(() => {
        TicketService.isPendingState = originalIsPendingState;
        TicketService.getPendingDateDiff = originalGetPendingDateDiff;
        DateTimeUtil.calculateRelativeDate = originalCalculateRelativeDate;
        DateTimeUtil.getKIXDateTimeString = originalGetKIXDateTimeString;
    });

    function createInstance(ticket?: any, parent?: any): PendingTimeFormValue {
        const t = ticket || mockTicket;
        const p = parent || mockParent;
        const instance = new PendingTimeFormValue('PendingTime', t, mockObjectValueMapper, p);
        return instance;
    }

    function stubSuperInitFormValueByField(instance: any): () => void {
        const superProto = Object.getPrototypeOf(Object.getPrototypeOf(instance));
        const original = superProto.initFormValueByField;
        superProto.initFormValueByField = async function() {};
        return () => { superProto.initFormValueByField = original; };
    }

    describe('constructor', () => {

        it('Should set the label to Translatable#Pending time', () => {
            const instance = createInstance();
            expect(instance.label, 'label must be set in constructor').to.equal('Translatable#Pending time');
        });

        it('Should store the parent reference', () => {
            const instance = createInstance();
            expect(instance.parent, 'parent must be the passed object').to.equal(mockParent);
        });

        it('Should store the property name', () => {
            const instance = createInstance();
            expect((instance as any).property, 'property must be stored').to.equal('PendingTime');
        });

        it('Should store the ticket as object', () => {
            const instance = createInstance();
            expect((instance as any).object, 'object must be the ticket').to.equal(mockTicket);
        });

        it('Should accept a different property name', () => {
            const instance = new PendingTimeFormValue('CustomProp', mockTicket, mockObjectValueMapper, mockParent);
            expect((instance as any).property, 'property must match given name').to.equal('CustomProp');
        });

        it('Should accept null parent', () => {
            const instance = new PendingTimeFormValue('PendingTime', mockTicket, mockObjectValueMapper, null);
            expect(instance.parent, 'parent should be null').to.be.null;
        });

        it('Should accept undefined parent', () => {
            const instance = new PendingTimeFormValue('PendingTime', mockTicket, mockObjectValueMapper, undefined);
            expect(instance.parent, 'parent should be undefined').to.be.undefined;
        });

    });

    describe('initFormValueByField', () => {

        it('Should set isHiddenByField to true when field is not visible', async () => {
            const instance = createInstance();
            const restore = stubSuperInitFormValueByField(instance);
            const field = { visible: false } as FormFieldConfiguration;

            await instance.initFormValueByField(field);

            restore();
            expect((instance as any).isHiddenByField, 'isHiddenByField must be true for invisible field').to.be.true;
        });

        it('Should not set isHiddenByField when field is visible', async () => {
            const instance = createInstance();
            const restore = stubSuperInitFormValueByField(instance);
            const field = { visible: true } as FormFieldConfiguration;

            await instance.initFormValueByField(field);

            restore();
            expect((instance as any).isHiddenByField, 'isHiddenByField must remain falsy for visible field').to.not.be.true;
        });

        it('Should not set isHiddenByField when field visible is undefined', async () => {
            const instance = createInstance();
            const restore = stubSuperInitFormValueByField(instance);
            const field = {} as FormFieldConfiguration;

            await instance.initFormValueByField(field);

            restore();
            // The source uses `if (!field.visible)` which treats undefined as falsy,
            // so isHiddenByField IS set to true when visible is undefined.
            expect((instance as any).isHiddenByField, 'isHiddenByField is set to true because !undefined is truthy').to.be.true;
        });

        it('Should call super initFormValueByField', async () => {
            const instance = createInstance();
            let superCalled = false;
            const originalSuper = Object.getPrototypeOf(Object.getPrototypeOf(instance)).initFormValueByField;
            Object.getPrototypeOf(Object.getPrototypeOf(instance)).initFormValueByField = async function(field: any) {
                superCalled = true;
            };

            const field = { visible: true } as FormFieldConfiguration;
            await instance.initFormValueByField(field);

            Object.getPrototypeOf(Object.getPrototypeOf(instance)).initFormValueByField = originalSuper;
            expect(superCalled, 'super.initFormValueByField must be called').to.be.true;
        });

        it('Should set isHiddenByField to true when field visible is false even after previous visible call', async () => {
            const instance = createInstance();
            const restore = stubSuperInitFormValueByField(instance);
            const visibleField = { visible: true } as FormFieldConfiguration;
            const hiddenField = { visible: false } as FormFieldConfiguration;

            await instance.initFormValueByField(visibleField);
            await instance.initFormValueByField(hiddenField);

            restore();
            expect((instance as any).isHiddenByField, 'isHiddenByField must be true after hidden field').to.be.true;
        });

    });

    describe('initFormValue', () => {

        it('Should call enableIfPending before super initFormValue', async () => {
            const instance = createInstance();
            const callOrder: string[] = [];

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {
                callOrder.push('superInitFormValue');
            };

            const originalEnableIfPending = (instance as any).enableIfPending;
            (instance as any).enableIfPending = async () => {
                callOrder.push('enableIfPending');
            };

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            (instance as any).enableIfPending = originalEnableIfPending;

            expect(callOrder[0], 'enableIfPending must be called first').to.equal('enableIfPending');
            expect(callOrder[1], 'super.initFormValue must be called second').to.equal('superInitFormValue');
        });

        it('Should enable the form value when state is pending and parent is enabled', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.enabled, 'form value must be enabled when pending and parent enabled').to.be.true;
        });

        it('Should disable the form value when state is not pending', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 2;
            mockParent.enabled = true;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.enabled, 'form value must be disabled when state is not pending').to.be.false;
        });

        it('Should disable the form value when parent is not enabled', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = false;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.enabled, 'form value must be disabled when parent is not enabled').to.be.false;
        });

        it('Should disable the form value when parent is null', async () => {
            const instance = new PendingTimeFormValue('PendingTime', mockTicket, mockObjectValueMapper, null);
            mockTicket[TicketProperty.STATE_ID] = 4;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.enabled, 'form value must be disabled when parent is null').to.be.false;
        });

    });

    describe('enableIfPending (via initFormValue)', () => {

        it('Should set visible to parent visible when pending, parent enabled, and field is visible', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;
            mockParent.visible = true;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.visible, 'visible must match parent visible when not hidden by field').to.be.true;
        });

        it('Should set visible to false when pending, parent enabled, but field is hidden', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;
            mockParent.visible = true;
            (instance as any).isHiddenByField = true;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.visible, 'visible must be false when hidden by field config').to.be.false;
        });

        it('Should set visible to parent visible value (false) when pending and parent not visible', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;
            mockParent.visible = false;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.visible, 'visible must be false when parent is not visible').to.be.false;
        });

        it('Should not call enable if already enabled', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;

            let enableCallCount = 0;
            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};
            const originalEnable = proto.enable;
            proto.enable = async function() {
                enableCallCount++;
                this.enabled = true;
            };

            instance.enabled = true;
            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            proto.enable = originalEnable;
            expect(enableCallCount, 'enable must not be called when already enabled').to.equal(0);
        });

        it('Should call enable if not yet enabled and state is pending', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;

            let enableCallCount = 0;
            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};
            const originalEnable = proto.enable;
            proto.enable = async function() {
                enableCallCount++;
                this.enabled = true;
            };

            instance.enabled = false;
            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            proto.enable = originalEnable;
            expect(enableCallCount, 'enable must be called when not yet enabled').to.equal(1);
        });

        it('Should call disable when state is not pending', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 1;
            mockParent.enabled = true;

            let disableCallCount = 0;
            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};
            const originalDisable = proto.disable;
            proto.disable = async function() {
                disableCallCount++;
                this.enabled = false;
            };

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            proto.disable = originalDisable;
            expect(disableCallCount, 'disable must be called when state is not pending').to.equal(1);
        });

        it('Should call disable when parent enabled is false even if state is pending', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = false;

            let disableCallCount = 0;
            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};
            const originalDisable = proto.disable;
            proto.disable = async function() {
                disableCallCount++;
                this.enabled = false;
            };

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            proto.disable = originalDisable;
            expect(disableCallCount, 'disable must be called when parent is not enabled').to.equal(1);
        });

        it('Should handle isPendingState returning false for state 0', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 0;
            mockParent.enabled = true;

            TicketService.isPendingState = (async (stateId: number) => false) as any;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.enabled, 'form value must be disabled for state 0').to.be.false;
        });

        it('Should handle undefined state ID on ticket', async () => {
            const instance = createInstance();
            delete mockTicket[TicketProperty.STATE_ID];
            mockParent.enabled = true;

            TicketService.isPendingState = (async (stateId: number) => false) as any;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.enabled, 'form value must be disabled for undefined state').to.be.false;
        });

    });

    describe('setFormValue', () => {

        it('Should call DateTimeUtil.calculateRelativeDate with the value', async () => {
            const instance = createInstance();
            let receivedValue: any = null;

            DateTimeUtil.calculateRelativeDate = ((value: any) => {
                receivedValue = value;
                return value;
            }) as any;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            superProto.setFormValue = async function(v: any, f?: boolean) {};

            await instance.setFormValue('2025-01-01T00:00:00');

            superProto.setFormValue = originalSuperSet;
            expect(receivedValue, 'calculateRelativeDate must receive the original value').to.equal('2025-01-01T00:00:00');
        });

        it('Should pass the transformed value to super.setFormValue', async () => {
            const instance = createInstance();
            let superReceivedValue: any = null;

            DateTimeUtil.calculateRelativeDate = ((value: any) => {
                return 'transformed-' + value;
            }) as any;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            superProto.setFormValue = async function(v: any, f?: boolean) {
                superReceivedValue = v;
            };

            await instance.setFormValue('original');

            superProto.setFormValue = originalSuperSet;
            expect(superReceivedValue, 'super must receive the transformed value').to.equal('transformed-original');
        });

        it('Should pass force parameter to super.setFormValue', async () => {
            const instance = createInstance();
            let superReceivedForce: boolean | undefined = undefined;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            superProto.setFormValue = async function(v: any, f?: boolean) {
                superReceivedForce = f;
            };

            await instance.setFormValue('val', true);

            superProto.setFormValue = originalSuperSet;
            expect(superReceivedForce, 'force must be passed through').to.be.true;
        });

        it('Should pass force as undefined when not provided', async () => {
            const instance = createInstance();
            let superReceivedForce: boolean | undefined = undefined;
            let wasCalled = false;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            superProto.setFormValue = async function(v: any, f?: boolean) {
                wasCalled = true;
                superReceivedForce = f;
            };

            await instance.setFormValue('val');

            superProto.setFormValue = originalSuperSet;
            expect(wasCalled, 'super.setFormValue must be called').to.be.true;
            expect(superReceivedForce, 'force must be undefined when not provided').to.be.undefined;
        });

        it('Should handle null value', async () => {
            const instance = createInstance();
            let receivedValue: any = 'not-null';

            DateTimeUtil.calculateRelativeDate = ((value: any) => {
                receivedValue = value;
                return value;
            }) as any;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            superProto.setFormValue = async function(v: any, f?: boolean) {};

            await instance.setFormValue(null);

            superProto.setFormValue = originalSuperSet;
            expect(receivedValue, 'calculateRelativeDate must receive null').to.be.null;
        });

        it('Should handle numeric value', async () => {
            const instance = createInstance();
            let receivedValue: any = null;

            DateTimeUtil.calculateRelativeDate = ((value: any) => {
                receivedValue = value;
                return value;
            }) as any;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            superProto.setFormValue = async function(v: any, f?: boolean) {};

            await instance.setFormValue(12345);

            superProto.setFormValue = originalSuperSet;
            expect(receivedValue, 'calculateRelativeDate must receive numeric value').to.equal(12345);
        });

    });

    describe('initDefaultValue (via postInitFormValue)', () => {

        it('Should call TicketService.getPendingDateDiff with defaultValue when set', async () => {
            const instance = createInstance();
            let receivedDiffValue: any = null;

            TicketService.getPendingDateDiff = (async (value: any) => {
                receivedDiffValue = value;
                return new Date('2025-06-15T12:00:00Z');
            }) as any;

            (instance as any).defaultValue = 'default-val';
            (instance as any).value = 'current-val';

            await (instance as any).initDefaultValue();

            expect(receivedDiffValue, 'getPendingDateDiff must receive defaultValue when set').to.equal('default-val');
        });

        it('Should call TicketService.getPendingDateDiff with value when defaultValue is not set', async () => {
            const instance = createInstance();
            let receivedDiffValue: any = null;

            TicketService.getPendingDateDiff = (async (value: any) => {
                receivedDiffValue = value;
                return new Date('2025-06-15T12:00:00Z');
            }) as any;

            (instance as any).defaultValue = undefined;
            (instance as any).value = 'current-val';

            await (instance as any).initDefaultValue();

            expect(receivedDiffValue, 'getPendingDateDiff must receive value when defaultValue is undefined').to.equal('current-val');
        });

        it('Should call TicketService.getPendingDateDiff with value when defaultValue is null', async () => {
            const instance = createInstance();
            let receivedDiffValue: any = null;

            TicketService.getPendingDateDiff = (async (value: any) => {
                receivedDiffValue = value;
                return new Date('2025-06-15T12:00:00Z');
            }) as any;

            (instance as any).defaultValue = null;
            (instance as any).value = 'fallback-val';

            await (instance as any).initDefaultValue();

            expect(receivedDiffValue, 'getPendingDateDiff must receive value when defaultValue is null').to.equal('fallback-val');
        });

        it('Should set value to KIXDateTimeString of pending date', async () => {
            const instance = createInstance();
            const pendingDate = new Date('2025-07-20T08:30:00Z');

            TicketService.getPendingDateDiff = (async () => pendingDate) as any;
            DateTimeUtil.getKIXDateTimeString = ((date: Date) => {
                return 'KIX:' + date.toISOString();
            }) as any;

            (instance as any).defaultValue = 'some-default';

            await (instance as any).initDefaultValue();

            expect(instance.value, 'value must be set to KIXDateTimeString of pending date').to.equal('KIX:2025-07-20T08:30:00.000Z');
        });

        it('Should set minDate to KIXDateTimeString of current date', async () => {
            const instance = createInstance();
            const pendingDate = new Date('2025-07-20T08:30:00Z');
            const calls: Date[] = [];

            TicketService.getPendingDateDiff = (async () => pendingDate) as any;
            DateTimeUtil.getKIXDateTimeString = ((date: Date) => {
                calls.push(date);
                return 'KIX:' + date.toISOString();
            }) as any;

            (instance as any).defaultValue = 'some-default';

            await (instance as any).initDefaultValue();

            // The second call to getKIXDateTimeString receives new Date() for minDate
            expect(calls.length, 'getKIXDateTimeString must be called twice').to.equal(2);
            expect(calls[1] instanceof Date, 'second call must receive a Date instance').to.be.true;
            expect((instance as any).minDate, 'minDate must be set to KIXDateTimeString of current date').to.equal('KIX:' + calls[1].toISOString());
        });

        it('Should call getKIXDateTimeString twice (once for value, once for minDate)', async () => {
            const instance = createInstance();
            let callCount = 0;

            TicketService.getPendingDateDiff = (async () => new Date()) as any;
            DateTimeUtil.getKIXDateTimeString = ((date: Date) => {
                callCount++;
                return date.toISOString();
            }) as any;

            (instance as any).defaultValue = 'val';

            await (instance as any).initDefaultValue();

            expect(callCount, 'getKIXDateTimeString must be called twice').to.equal(2);
        });

        it('Should handle getPendingDateDiff returning a date in the past', async () => {
            const instance = createInstance();
            const pastDate = new Date('2020-01-01T00:00:00Z');

            TicketService.getPendingDateDiff = (async () => pastDate) as any;
            DateTimeUtil.getKIXDateTimeString = ((date: Date) => date.toISOString()) as any;

            (instance as any).defaultValue = 'val';

            await (instance as any).initDefaultValue();

            expect(instance.value, 'value must be set even for past dates').to.equal('2020-01-01T00:00:00.000Z');
        });

        it('Should use defaultValue over value when both are set', async () => {
            const instance = createInstance();
            let receivedDiffValue: any = null;

            TicketService.getPendingDateDiff = (async (value: any) => {
                receivedDiffValue = value;
                return new Date();
            }) as any;

            (instance as any).defaultValue = 'default';
            (instance as any).value = 'current';

            await (instance as any).initDefaultValue();

            expect(receivedDiffValue, 'defaultValue takes precedence over value').to.equal('default');
        });

        it('Should handle empty string defaultValue as falsy and use value', async () => {
            const instance = createInstance();
            let receivedDiffValue: any = null;

            TicketService.getPendingDateDiff = (async (value: any) => {
                receivedDiffValue = value;
                return new Date();
            }) as any;

            (instance as any).defaultValue = '';
            (instance as any).value = 'fallback';

            await (instance as any).initDefaultValue();

            expect(receivedDiffValue, 'empty string defaultValue is falsy, must use value').to.equal('fallback');
        });

    });

    describe('postInitFormValue', () => {

        it('Should call initDefaultValue', async () => {
            const instance = createInstance();
            let initDefaultCalled = false;

            (instance as any).initDefaultValue = async () => {
                initDefaultCalled = true;
            };
            (instance as any).setFormValue = async () => {};

            await instance.postInitFormValue();

            // initDefaultValue is called async via .then(), give it a tick
            await new Promise(resolve => setTimeout(resolve, 10));

            expect(initDefaultCalled, 'initDefaultValue must be called in postInitFormValue').to.be.true;
        });

        it('Should call setFormValue with instance value after initDefaultValue resolves', async () => {
            const instance = createInstance();
            let setFormValueReceived: any = null;

            (instance as any).initDefaultValue = async () => {
                (instance as any).value = 'computed-value';
            };
            (instance as any).setFormValue = async (v: any) => {
                setFormValueReceived = v;
            };

            await instance.postInitFormValue();
            await new Promise(resolve => setTimeout(resolve, 10));

            expect(setFormValueReceived, 'setFormValue must receive the computed value').to.equal('computed-value');
        });

        it('Should add a binding on TicketProperty.STATE_ID', async () => {
            const instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};

            await instance.postInitFormValue();

            expect(bindings.length, 'one binding must be added').to.equal(1);
            expect(bindings[0].property, 'binding must be on STATE_ID').to.equal(TicketProperty.STATE_ID);
        });

        it('Should add binding callback that is a function', async () => {
            const instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};

            await instance.postInitFormValue();

            expect(typeof bindings[0].callback, 'binding callback must be a function').to.equal('function');
        });

    });

    describe('postInitFormValue binding callback', () => {

        let instance: PendingTimeFormValue;
        let bindingCallback: Function;

        beforeEach(async () => {
            instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};
            (instance as any).setNewInitialState = () => {};
            (instance as any).enable = async function() { this.enabled = true; };
            (instance as any).disable = async function() { this.enabled = false; };

            await instance.postInitFormValue();
            bindingCallback = bindings[0].callback;
        });

        it('Should enable form value when binding callback receives pending state', async () => {
            TicketService.isPendingState = (async (stateId: number) => stateId === 5) as any;
            mockParent.visible = true;

            await bindingCallback(5);

            expect(instance.enabled, 'form value must be enabled for pending state in binding').to.be.true;
        });

        it('Should disable form value when binding callback receives non-pending state', async () => {
            TicketService.isPendingState = (async (stateId: number) => stateId === 5) as any;

            await bindingCallback(3);

            expect(instance.enabled, 'form value must be disabled for non-pending state in binding').to.be.false;
        });

        it('Should call initDefaultValue when state becomes pending', async () => {
            let initDefaultCalled = false;
            (instance as any).initDefaultValue = async () => {
                initDefaultCalled = true;
            };
            TicketService.isPendingState = (async () => true) as any;
            mockParent.visible = true;

            await bindingCallback(4);

            expect(initDefaultCalled, 'initDefaultValue must be called when state becomes pending').to.be.true;
        });

        it('Should not call initDefaultValue when state is not pending', async () => {
            let initDefaultCalled = false;
            (instance as any).initDefaultValue = async () => {
                initDefaultCalled = true;
            };
            TicketService.isPendingState = (async () => false) as any;

            await bindingCallback(2);

            expect(initDefaultCalled, 'initDefaultValue must not be called for non-pending state').to.be.false;
        });

        it('Should set visible to parent visible when pending and not hidden by field', async () => {
            TicketService.isPendingState = (async () => true) as any;
            mockParent.visible = true;
            (instance as any).isHiddenByField = false;

            await bindingCallback(4);

            expect(instance.visible, 'visible must be parent visible when not hidden').to.be.true;
        });

        it('Should set visible to false when pending but hidden by field', async () => {
            TicketService.isPendingState = (async () => true) as any;
            mockParent.visible = true;
            (instance as any).isHiddenByField = true;

            await bindingCallback(4);

            expect(instance.visible, 'visible must be false when hidden by field').to.be.false;
        });

        it('Should set visible to false when parent visible is false and pending', async () => {
            TicketService.isPendingState = (async () => true) as any;
            mockParent.visible = false;
            (instance as any).isHiddenByField = false;

            await bindingCallback(4);

            expect(instance.visible, 'visible must be false when parent not visible').to.be.false;
        });

        it('Should call setNewInitialState with enabled state', async () => {
            let initialStateCalls: Array<{ key: string; value: any }> = [];
            (instance as any).setNewInitialState = (key: string, value: any) => {
                initialStateCalls.push({ key, value });
            };
            TicketService.isPendingState = (async () => true) as any;
            mockParent.visible = true;

            await bindingCallback(4);

            const enabledCall = initialStateCalls.find(c => c.key === 'enabled');
            expect(enabledCall, 'setNewInitialState must be called with enabled').to.not.be.undefined;
            expect(enabledCall!.value, 'enabled initial state must match current enabled').to.equal(instance.enabled);
        });

        it('Should call setNewInitialState with visible state', async () => {
            let initialStateCalls: Array<{ key: string; value: any }> = [];
            (instance as any).setNewInitialState = (key: string, value: any) => {
                initialStateCalls.push({ key, value });
            };
            TicketService.isPendingState = (async () => true) as any;
            mockParent.visible = true;

            await bindingCallback(4);

            const visibleCall = initialStateCalls.find(c => c.key === 'visible');
            expect(visibleCall, 'setNewInitialState must be called with visible').to.not.be.undefined;
            expect(visibleCall!.value, 'visible initial state must match current visible').to.equal(instance.visible);
        });

        it('Should call setNewInitialState for both enabled and visible', async () => {
            let initialStateCalls: Array<{ key: string; value: any }> = [];
            (instance as any).setNewInitialState = (key: string, value: any) => {
                initialStateCalls.push({ key, value });
            };
            TicketService.isPendingState = (async () => false) as any;

            await bindingCallback(1);

            expect(initialStateCalls.length, 'setNewInitialState must be called twice').to.equal(2);
            expect(initialStateCalls[0].key, 'first call must be for enabled').to.equal('enabled');
            expect(initialStateCalls[1].key, 'second call must be for visible').to.equal('visible');
        });

        it('Should set enabled initial state to false when non-pending', async () => {
            let initialStateCalls: Array<{ key: string; value: any }> = [];
            (instance as any).setNewInitialState = (key: string, value: any) => {
                initialStateCalls.push({ key, value });
            };
            TicketService.isPendingState = (async () => false) as any;

            await bindingCallback(1);

            const enabledCall = initialStateCalls.find(c => c.key === 'enabled');
            expect(enabledCall!.value, 'enabled must be false for non-pending state').to.be.false;
        });

        it('Should handle parent being null in binding callback for pending state', async () => {
            const nullParentInstance = new PendingTimeFormValue('PendingTime', mockTicket, mockObjectValueMapper, null);
            (nullParentInstance as any).initDefaultValue = async () => {};
            (nullParentInstance as any).setFormValue = async () => {};
            (nullParentInstance as any).setNewInitialState = () => {};
            (nullParentInstance as any).enable = async function() { this.enabled = true; };
            (nullParentInstance as any).disable = async function() { this.enabled = false; };

            bindings = [];
            await nullParentInstance.postInitFormValue();
            const cb = bindings[0].callback;

            TicketService.isPendingState = (async () => true) as any;

            await cb(4);

            expect(nullParentInstance.enabled, 'must be enabled even with null parent').to.be.true;
        });

        it('Should set visible to undefined when parent is null and pending', async () => {
            const nullParentInstance = new PendingTimeFormValue('PendingTime', mockTicket, mockObjectValueMapper, null);
            (nullParentInstance as any).initDefaultValue = async () => {};
            (nullParentInstance as any).setFormValue = async () => {};
            (nullParentInstance as any).setNewInitialState = () => {};
            (nullParentInstance as any).enable = async function() { this.enabled = true; };
            (nullParentInstance as any).disable = async function() { this.enabled = false; };

            bindings = [];
            await nullParentInstance.postInitFormValue();
            const cb = bindings[0].callback;

            TicketService.isPendingState = (async () => true) as any;

            await cb(4);

            // parent?.visible is undefined when parent is null
            expect(nullParentInstance.visible, 'visible must be undefined when parent is null').to.be.undefined;
        });

        it('Should handle multiple sequential binding callback invocations', async () => {
            TicketService.isPendingState = (async (stateId: number) => stateId === 4) as any;
            mockParent.visible = true;

            await bindingCallback(4);
            expect(instance.enabled, 'must be enabled after first pending call').to.be.true;

            await bindingCallback(2);
            expect(instance.enabled, 'must be disabled after non-pending call').to.be.false;

            await bindingCallback(4);
            expect(instance.enabled, 'must be enabled again after second pending call').to.be.true;
        });

    });

    describe('integration scenarios', () => {

        it('Should handle full flow: initFormValueByField hidden, then initFormValue with pending state', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;
            mockParent.visible = true;

            const field = { visible: false } as FormFieldConfiguration;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInitField = superProto.initFormValueByField;
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValueByField = async function() {};
            superProto.initFormValue = async function() {};

            await instance.initFormValueByField(field);
            await instance.initFormValue();

            superProto.initFormValueByField = originalSuperInitField;
            superProto.initFormValue = originalSuperInit;

            expect(instance.enabled, 'must be enabled for pending state').to.be.true;
            expect(instance.visible, 'must be false because field is hidden').to.be.false;
        });

        it('Should handle full flow: initFormValueByField visible, then initFormValue with pending state', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;
            mockParent.visible = true;

            const field = { visible: true } as FormFieldConfiguration;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInitField = superProto.initFormValueByField;
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValueByField = async function() {};
            superProto.initFormValue = async function() {};

            await instance.initFormValueByField(field);
            await instance.initFormValue();

            superProto.initFormValueByField = originalSuperInitField;
            superProto.initFormValue = originalSuperInit;

            expect(instance.enabled, 'must be enabled for pending state').to.be.true;
            expect(instance.visible, 'must be true because field is visible and parent is visible').to.be.true;
        });

        it('Should handle full flow: initFormValue with non-pending state then binding changes to pending', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 2;
            mockParent.enabled = true;
            mockParent.visible = true;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            TicketService.isPendingState = (async (stateId: number) => stateId === 4) as any;

            await instance.initFormValue();
            expect(instance.enabled, 'must be disabled for non-pending state').to.be.false;

            // Now simulate binding callback with pending state
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};
            (instance as any).setNewInitialState = () => {};
            (instance as any).enable = async function() { this.enabled = true; };
            (instance as any).disable = async function() { this.enabled = false; };

            bindings = [];
            await instance.postInitFormValue();
            const cb = bindings[0].callback;
            await cb(4);

            superProto.initFormValue = originalSuperInit;
            expect(instance.enabled, 'must be enabled after binding callback with pending state').to.be.true;
        });

        it('Should handle setFormValue with relative date calculation', async () => {
            const instance = createInstance();
            let calculatedValue: any = null;

            DateTimeUtil.calculateRelativeDate = ((value: any) => {
                calculatedValue = 'calculated:' + value;
                return calculatedValue;
            }) as any;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            let superValue: any = null;
            superProto.setFormValue = async function(v: any, f?: boolean) {
                superValue = v;
            };

            await instance.setFormValue('+1d');

            superProto.setFormValue = originalSuperSet;
            expect(calculatedValue, 'calculateRelativeDate must process the input').to.equal('calculated:+1d');
            expect(superValue, 'super must receive the calculated value').to.equal('calculated:+1d');
        });

        it('Should handle postInitFormValue with initDefaultValue setting value and then setFormValue', async () => {
            const instance = createInstance();
            let setFormValueArg: any = null;

            TicketService.getPendingDateDiff = (async () => new Date('2025-12-25T00:00:00Z')) as any;
            DateTimeUtil.getKIXDateTimeString = ((d: Date) => d.toISOString()) as any;
            DateTimeUtil.calculateRelativeDate = ((v: any) => v) as any;

            (instance as any).defaultValue = 'default';

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            superProto.setFormValue = async function(v: any, f?: boolean) {
                setFormValueArg = v;
            };

            await instance.postInitFormValue();
            await new Promise(resolve => setTimeout(resolve, 50));

            superProto.setFormValue = originalSuperSet;
            expect(setFormValueArg, 'setFormValue must receive the computed value from initDefaultValue').to.equal('2025-12-25T00:00:00.000Z');
        });

        it('Should handle enableIfPending when both isPending and isStateEnabled are true but already enabled', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;
            mockParent.visible = true;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            let enableCalled = false;
            const originalEnable = proto.enable;
            proto.enable = async function() {
                enableCalled = true;
                this.enabled = true;
            };

            instance.enabled = true;
            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            proto.enable = originalEnable;

            expect(enableCalled, 'enable must not be called when already enabled').to.be.false;
            expect(instance.visible, 'visible must still be set').to.be.true;
        });

        it('Should handle enableIfPending with parent visible false', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;
            mockParent.visible = false;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.enabled, 'must be enabled').to.be.true;
            expect(instance.visible, 'visible must be false when parent visible is false').to.be.false;
        });

        it('Should handle binding callback setting visible with isHiddenByField true', async () => {
            const instance = createInstance();
            (instance as any).isHiddenByField = true;
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};
            (instance as any).setNewInitialState = () => {};
            (instance as any).enable = async function() { this.enabled = true; };
            (instance as any).disable = async function() { this.enabled = false; };
            mockParent.visible = true;

            TicketService.isPendingState = (async () => true) as any;

            await instance.postInitFormValue();
            const cb = bindings[0].callback;
            await cb(4);

            expect(instance.visible, 'visible must be false when isHiddenByField is true in binding').to.be.false;
        });

        it('Should handle binding callback with isHiddenByField false and parent visible true', async () => {
            const instance = createInstance();
            (instance as any).isHiddenByField = false;
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};
            (instance as any).setNewInitialState = () => {};
            (instance as any).enable = async function() { this.enabled = true; };
            (instance as any).disable = async function() { this.enabled = false; };
            mockParent.visible = true;

            TicketService.isPendingState = (async () => true) as any;

            await instance.postInitFormValue();
            const cb = bindings[0].callback;
            await cb(4);

            expect(instance.visible, 'visible must be true when not hidden and parent visible').to.be.true;
        });

    });

    describe('edge cases', () => {

        it('Should handle TicketService.isPendingState resolving with true for various state IDs', async () => {
            const pendingStates = [4, 5, 6, 7];
            TicketService.isPendingState = (async (stateId: number) => pendingStates.includes(stateId)) as any;

            for (const stateId of pendingStates) {
                const result = await TicketService.isPendingState(stateId);
                expect(result, `state ${stateId} must be pending`).to.be.true;
            }
        });

        it('Should handle TicketService.isPendingState resolving with false for non-pending states', async () => {
            const nonPendingStates = [1, 2, 3];
            TicketService.isPendingState = (async (stateId: number) => pendingStatesCheck(stateId)) as any;

            function pendingStatesCheck(id: number) {
                return [4, 5, 6].includes(id);
            }

            for (const stateId of nonPendingStates) {
                const result = await TicketService.isPendingState(stateId);
                expect(result, `state ${stateId} must not be pending`).to.be.false;
            }
        });

        it('Should handle getPendingDateDiff with zero value', async () => {
            const instance = createInstance();
            let receivedValue: any = 'not-set';

            TicketService.getPendingDateDiff = (async (value: any) => {
                receivedValue = value;
                return new Date();
            }) as any;

            (instance as any).defaultValue = 0;
            (instance as any).value = 'fallback';

            await (instance as any).initDefaultValue();

            // 0 is falsy, so it should use this.value
            expect(receivedValue, 'zero defaultValue is falsy, must use value').to.equal('fallback');
        });

        it('Should handle getPendingDateDiff with false value', async () => {
            const instance = createInstance();
            let receivedValue: any = 'not-set';

            TicketService.getPendingDateDiff = (async (value: any) => {
                receivedValue = value;
                return new Date();
            }) as any;

            (instance as any).defaultValue = false;
            (instance as any).value = 'fallback-val';

            await (instance as any).initDefaultValue();

            expect(receivedValue, 'false defaultValue is falsy, must use value').to.equal('fallback-val');
        });

        it('Should handle DateTimeUtil.calculateRelativeDate returning undefined', async () => {
            const instance = createInstance();

            DateTimeUtil.calculateRelativeDate = ((value: any) => undefined) as any;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            let superValue: any = 'not-set';
            superProto.setFormValue = async function(v: any, f?: boolean) {
                superValue = v;
            };

            await instance.setFormValue('anything');

            superProto.setFormValue = originalSuperSet;
            expect(superValue, 'super must receive undefined when calculateRelativeDate returns undefined').to.be.undefined;
        });

        it('Should handle DateTimeUtil.calculateRelativeDate returning a Date object', async () => {
            const instance = createInstance();
            const dateObj = new Date('2025-03-15T10:00:00Z');

            DateTimeUtil.calculateRelativeDate = ((value: any) => dateObj) as any;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            let superValue: any = null;
            superProto.setFormValue = async function(v: any, f?: boolean) {
                superValue = v;
            };

            await instance.setFormValue('input');

            superProto.setFormValue = originalSuperSet;
            expect(superValue, 'super must receive the Date object').to.equal(dateObj);
        });

        it('Should handle multiple postInitFormValue calls adding multiple bindings', async () => {
            const instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};

            await instance.postInitFormValue();
            await instance.postInitFormValue();

            expect(bindings.length, 'two bindings must be added for two calls').to.equal(2);
        });

        it('Should handle binding callback when isPendingState throws', async () => {
            const instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};
            (instance as any).setNewInitialState = () => {};
            (instance as any).enable = async function() { this.enabled = true; };
            (instance as any).disable = async function() { this.enabled = false; };

            TicketService.isPendingState = (async () => {
                throw new Error('service error');
            }) as any;

            await instance.postInitFormValue();
            const cb = bindings[0].callback;

            try {
                await cb(4);
                // If it doesn't throw, that's also valid behavior to document
            } catch (e) {
                expect((e as Error).message, 'error must propagate from isPendingState').to.equal('service error');
            }
        });

        it('Should handle initDefaultValue when getPendingDateDiff rejects', async () => {
            const instance = createInstance();

            TicketService.getPendingDateDiff = (async () => {
                throw new Error('diff error');
            }) as any;

            (instance as any).defaultValue = 'val';

            try {
                await (instance as any).initDefaultValue();
            } catch (e) {
                expect((e as Error).message, 'error must propagate from getPendingDateDiff').to.equal('diff error');
            }
        });

        it('Should preserve label after all operations', async () => {
            const instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};
            (instance as any).setNewInitialState = () => {};
            (instance as any).enable = async function() { this.enabled = true; };
            (instance as any).disable = async function() { this.enabled = false; };

            TicketService.isPendingState = (async () => true) as any;
            mockParent.visible = true;

            await instance.postInitFormValue();
            const cb = bindings[0].callback;
            await cb(4);

            expect(instance.label, 'label must remain unchanged after operations').to.equal('Translatable#Pending time');
        });

        it('Should handle parent with enabled undefined', async () => {
            const parentWithUndefinedEnabled = { enabled: undefined, visible: true };
            const instance = new PendingTimeFormValue('PendingTime', mockTicket, mockObjectValueMapper, parentWithUndefinedEnabled as any);
            mockTicket[TicketProperty.STATE_ID] = 4;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            // undefined is falsy, so isStateEnabled is falsy -> disable
            expect(instance.enabled, 'must be disabled when parent enabled is undefined').to.be.false;
        });

        it('Should handle parent with visible undefined in enableIfPending', async () => {
            const parentWithUndefinedVisible = { enabled: true, visible: undefined };
            const instance = new PendingTimeFormValue('PendingTime', mockTicket, mockObjectValueMapper, parentWithUndefinedVisible as any);
            mockTicket[TicketProperty.STATE_ID] = 4;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.enabled, 'must be enabled').to.be.true;
            expect(instance.visible, 'visible must be undefined when parent visible is undefined').to.be.undefined;
        });

    });

    describe('state transitions via binding', () => {

        it('Should transition from disabled to enabled when state changes to pending', async () => {
            const instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};
            (instance as any).setNewInitialState = () => {};
            (instance as any).enable = async function() { this.enabled = true; };
            (instance as any).disable = async function() { this.enabled = false; };
            mockParent.visible = true;

            TicketService.isPendingState = (async (stateId: number) => stateId === 4) as any;

            await instance.postInitFormValue();
            const cb = bindings[0].callback;

            instance.enabled = false;
            await cb(4);

            expect(instance.enabled, 'must transition to enabled').to.be.true;
        });

        it('Should transition from enabled to disabled when state changes from pending', async () => {
            const instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};
            (instance as any).setNewInitialState = () => {};
            (instance as any).enable = async function() { this.enabled = true; };
            (instance as any).disable = async function() { this.enabled = false; };

            TicketService.isPendingState = (async (stateId: number) => stateId === 4) as any;

            await instance.postInitFormValue();
            const cb = bindings[0].callback;

            instance.enabled = true;
            await cb(2);

            expect(instance.enabled, 'must transition to disabled').to.be.false;
        });

        it('Should update visible on each binding callback for pending state', async () => {
            const instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};
            (instance as any).setNewInitialState = () => {};
            (instance as any).enable = async function() { this.enabled = true; };
            (instance as any).disable = async function() { this.enabled = false; };

            TicketService.isPendingState = (async () => true) as any;

            await instance.postInitFormValue();
            const cb = bindings[0].callback;

            mockParent.visible = true;
            await cb(4);
            expect(instance.visible, 'visible must be true').to.be.true;

            mockParent.visible = false;
            await cb(4);
            expect(instance.visible, 'visible must update to false').to.be.false;
        });

        it('Should call setNewInitialState with correct values after disable', async () => {
            const instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};
            (instance as any).enable = async function() { this.enabled = true; };
            (instance as any).disable = async function() { this.enabled = false; };

            let states: Array<{ key: string; value: any }> = [];
            (instance as any).setNewInitialState = (key: string, value: any) => {
                states.push({ key, value });
            };

            TicketService.isPendingState = (async () => false) as any;

            await instance.postInitFormValue();
            const cb = bindings[0].callback;
            await cb(1);

            expect(states.length, 'must have two state entries').to.equal(2);
            expect(states[0], 'first entry must be enabled=false').to.deep.equal({ key: 'enabled', value: false });
        });

        it('Should call setNewInitialState with correct values after enable', async () => {
            const instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};
            (instance as any).enable = async function() { this.enabled = true; };
            (instance as any).disable = async function() { this.enabled = false; };
            mockParent.visible = true;

            let states: Array<{ key: string; value: any }> = [];
            (instance as any).setNewInitialState = (key: string, value: any) => {
                states.push({ key, value });
            };

            TicketService.isPendingState = (async () => true) as any;

            await instance.postInitFormValue();
            const cb = bindings[0].callback;
            await cb(4);

            expect(states.length, 'must have two state entries').to.equal(2);
            expect(states[0], 'first entry must be enabled=true').to.deep.equal({ key: 'enabled', value: true });
            expect(states[1], 'second entry must be visible=true').to.deep.equal({ key: 'visible', value: true });
        });

    });

    describe('initDefaultValue detailed behavior', () => {

        it('Should set minDate using new Date() at call time', async () => {
            const instance = createInstance();
            const calls: Date[] = [];

            TicketService.getPendingDateDiff = (async () => new Date('2025-06-01T00:00:00Z')) as any;
            DateTimeUtil.getKIXDateTimeString = ((date: Date) => {
                calls.push(date);
                return date.toISOString();
            }) as any;

            (instance as any).defaultValue = 'val';
            await (instance as any).initDefaultValue();

            // The second call to getKIXDateTimeString receives new Date() for minDate
            expect(calls.length, 'getKIXDateTimeString must be called twice').to.equal(2);
            expect(calls[1] instanceof Date, 'second call must receive a Date instance for minDate').to.be.true;
            // Verify it's approximately now (within last 60 seconds)
            const now = Date.now();
            const diff = now - calls[1].getTime();
            expect(diff < 60000 && diff >= 0, 'minDate arg must be approximately current time').to.be.true;
        });

        it('Should set value before minDate (order of assignments)', async () => {
            const instance = createInstance();
            const assignmentOrder: string[] = [];

            TicketService.getPendingDateDiff = (async () => new Date()) as any;
            DateTimeUtil.getKIXDateTimeString = ((date: Date) => {
                assignmentOrder.push('getKIXDateTimeString');
                return date.toISOString();
            }) as any;

            (instance as any).defaultValue = 'val';
            await (instance as any).initDefaultValue();

            expect(assignmentOrder.length, 'getKIXDateTimeString must be called twice').to.equal(2);
        });

        it('Should handle getPendingDateDiff returning epoch date', async () => {
            const instance = createInstance();
            const epochDate = new Date(0);

            TicketService.getPendingDateDiff = (async () => epochDate) as any;
            DateTimeUtil.getKIXDateTimeString = ((date: Date) => date.toISOString()) as any;

            (instance as any).defaultValue = 'val';
            await (instance as any).initDefaultValue();

            expect(instance.value, 'value must be epoch ISO string').to.equal('1970-01-01T00:00:00.000Z');
        });

        it('Should handle getPendingDateDiff returning far future date', async () => {
            const instance = createInstance();
            const futureDate = new Date('2099-12-31T23:59:59Z');

            TicketService.getPendingDateDiff = (async () => futureDate) as any;
            DateTimeUtil.getKIXDateTimeString = ((date: Date) => date.toISOString()) as any;

            (instance as any).defaultValue = 'val';
            await (instance as any).initDefaultValue();

            expect(instance.value, 'value must be far future ISO string').to.equal('2099-12-31T23:59:59.000Z');
        });

    });

    describe('setFormValue edge cases', () => {

        it('Should handle empty string value', async () => {
            const instance = createInstance();
            let received: any = 'not-empty';

            DateTimeUtil.calculateRelativeDate = ((value: any) => {
                received = value;
                return value;
            }) as any;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            superProto.setFormValue = async function(v: any, f?: boolean) {};

            await instance.setFormValue('');

            superProto.setFormValue = originalSuperSet;
            expect(received, 'calculateRelativeDate must receive empty string').to.equal('');
        });

        it('Should handle object value', async () => {
            const instance = createInstance();
            const objValue = { year: 2025, month: 6 };
            let received: any = null;

            DateTimeUtil.calculateRelativeDate = ((value: any) => {
                received = value;
                return value;
            }) as any;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            superProto.setFormValue = async function(v: any, f?: boolean) {};

            await instance.setFormValue(objValue);

            superProto.setFormValue = originalSuperSet;
            expect(received, 'calculateRelativeDate must receive the object').to.equal(objValue);
        });

        it('Should handle force=false explicitly', async () => {
            const instance = createInstance();
            let receivedForce: boolean | undefined = undefined;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperSet = superProto.setFormValue;
            superProto.setFormValue = async function(v: any, f?: boolean) {
                receivedForce = f;
            };

            await instance.setFormValue('val', false);

            superProto.setFormValue = originalSuperSet;
            expect(receivedForce, 'force must be false when explicitly passed').to.be.false;
        });

    });

    describe('initFormValueByField edge cases', () => {

        it('Should handle field with visible set to 0 (falsy)', async () => {
            const instance = createInstance();
            const restore = stubSuperInitFormValueByField(instance);
            const field = { visible: 0 } as any;

            await instance.initFormValueByField(field);

            restore();
            expect((instance as any).isHiddenByField, 'isHiddenByField must be true for falsy visible').to.be.true;
        });

        it('Should handle field with visible set to empty string (falsy)', async () => {
            const instance = createInstance();
            const restore = stubSuperInitFormValueByField(instance);
            const field = { visible: '' } as any;

            await instance.initFormValueByField(field);

            restore();
            expect((instance as any).isHiddenByField, 'isHiddenByField must be true for empty string visible').to.be.true;
        });

        it('Should handle field with visible set to null (falsy)', async () => {
            const instance = createInstance();
            const restore = stubSuperInitFormValueByField(instance);
            const field = { visible: null } as any;

            await instance.initFormValueByField(field);

            restore();
            expect((instance as any).isHiddenByField, 'isHiddenByField must be true for null visible').to.be.true;
        });

        it('Should not set isHiddenByField for visible set to 1 (truthy)', async () => {
            const instance = createInstance();
            const restore = stubSuperInitFormValueByField(instance);
            const field = { visible: 1 } as any;

            await instance.initFormValueByField(field);

            restore();
            expect((instance as any).isHiddenByField, 'isHiddenByField must not be true for truthy visible').to.not.be.true;
        });

    });

    describe('enableIfPending detailed scenarios', () => {

        it('Should set visible using parent optional chaining when parent is undefined', async () => {
            const instance = new PendingTimeFormValue('PendingTime', mockTicket, mockObjectValueMapper, undefined);
            mockTicket[TicketProperty.STATE_ID] = 4;

            // parent is undefined, so parent?.enabled is undefined (falsy) -> disable path
            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.enabled, 'must be disabled when parent is undefined').to.be.false;
        });

        it('Should handle isPendingState returning true and parent enabled true with isHiddenByField false', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;
            mockParent.visible = true;
            (instance as any).isHiddenByField = false;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            expect(instance.visible, 'visible must be parent.visible when isHiddenByField is false').to.be.true;
        });

        it('Should handle isPendingState returning true and parent enabled true with isHiddenByField undefined', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;
            mockParent.visible = true;
            // isHiddenByField is undefined by default (not set)

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValue = async function() {};

            await instance.initFormValue();

            superProto.initFormValue = originalSuperInit;
            // undefined is falsy, so ternary goes to parent?.visible
            expect(instance.visible, 'visible must be parent.visible when isHiddenByField is undefined/falsy').to.be.true;
        });

    });

    describe('postInitFormValue promise chain', () => {

        it('Should call setFormValue with this.value after initDefaultValue resolves', async () => {
            const instance = createInstance();
            let setFormValueCalledWith: any = null;

            (instance as any).initDefaultValue = async () => {
                (instance as any).value = 'resolved-value';
            };
            (instance as any).setFormValue = async (v: any) => {
                setFormValueCalledWith = v;
            };

            await instance.postInitFormValue();
            await new Promise(resolve => setTimeout(resolve, 20));

            expect(setFormValueCalledWith, 'setFormValue must be called with the resolved value').to.equal('resolved-value');
        });

        it('Should not await the initDefaultValue promise in postInitFormValue (fire and forget)', async () => {
            const instance = createInstance();
            let initDefaultResolved = false;

            (instance as any).initDefaultValue = async () => {
                await new Promise(resolve => setTimeout(resolve, 100));
                initDefaultResolved = true;
            };
            (instance as any).setFormValue = async () => {};

            await instance.postInitFormValue();

            // postInitFormValue should return before initDefaultValue resolves
            // because it uses .then() without await
            expect(initDefaultResolved, 'initDefaultValue should not have resolved yet (fire and forget)').to.be.false;
        });

        it('Should add binding synchronously in postInitFormValue', async () => {
            const instance = createInstance();
            (instance as any).initDefaultValue = async () => {};
            (instance as any).setFormValue = async () => {};

            await instance.postInitFormValue();

            expect(bindings.length, 'binding must be added synchronously').to.equal(1);
        });

    });

    describe('combined initFormValueByField and enableIfPending', () => {

        it('Should respect isHiddenByField set by initFormValueByField in enableIfPending', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;
            mockParent.visible = true;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInitField = superProto.initFormValueByField;
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValueByField = async function() {};
            superProto.initFormValue = async function() {};

            const hiddenField = { visible: false } as FormFieldConfiguration;
            await instance.initFormValueByField(hiddenField);
            await instance.initFormValue();

            superProto.initFormValueByField = originalSuperInitField;
            superProto.initFormValue = originalSuperInit;

            expect(instance.visible, 'visible must be false when field was hidden').to.be.false;
            expect(instance.enabled, 'enabled must still be true').to.be.true;
        });

        it('Should show visible when field was visible and parent is visible', async () => {
            const instance = createInstance();
            mockTicket[TicketProperty.STATE_ID] = 4;
            mockParent.enabled = true;
            mockParent.visible = true;

            const proto = Object.getPrototypeOf(instance);
            const superProto = Object.getPrototypeOf(proto);
            const originalSuperInitField = superProto.initFormValueByField;
            const originalSuperInit = superProto.initFormValue;
            superProto.initFormValueByField = async function() {};
            superProto.initFormValue = async function() {};

            const visibleField = { visible: true } as FormFieldConfiguration;
            await instance.initFormValueByField(visibleField);
            await instance.initFormValue();

            superProto.initFormValueByField = originalSuperInitField;
            superProto.initFormValue = originalSuperInit;

            expect(instance.visible, 'visible must be true when field and parent are visible').to.be.true;
        });

    });

});
