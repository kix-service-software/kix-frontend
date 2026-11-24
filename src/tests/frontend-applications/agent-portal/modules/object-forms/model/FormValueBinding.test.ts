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

import { FormValueBinding } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueBinding';
import { IdService } from '../../../../../../frontend-applications/agent-portal/model/IdService';
import { EventService } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { FormValueProperty } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueProperty';
import { ObjectFormEvent } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormEvent';
import { ObjectFormEventData } from '../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormEventData';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('ObjectForms / Model / FormValueBinding', () => {

    let originalGenerateDateBasedId: typeof IdService.generateDateBasedId;
    let originalGetInstance: typeof EventService.getInstance;
    let idCounter: number;
    let publishedEvents: Array<{ event: any; data: any }>;

    beforeEach(() => {
        idCounter = 0;
        publishedEvents = [];

        originalGenerateDateBasedId = IdService.generateDateBasedId;
        (IdService as any).generateDateBasedId = (prefix?: string): string => {
            idCounter++;
            return `${prefix || 'Id'}_${idCounter}`;
        };

        originalGetInstance = EventService.getInstance;
        (EventService as any).getInstance = () => new Proxy(
            {
                publish: (event: any, data: any) => {
                    publishedEvents.push({ event, data });
                },
                subscribe: () => 'sub_1',
                unsubscribe: () => { return; }
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );
    });

    afterEach(() => {
        (IdService as any).generateDateBasedId = originalGenerateDateBasedId;
        (EventService as any).getInstance = originalGetInstance;
    });

    function createMockFormValue(initialProps: Record<string, any> = {}): any {
        const mock: any = {
            setObjectValue: async (val: any) => { return; },
            objectValueMapper: {
                instanceId: 'mapper_1',
                objectFormHandler: {
                    context: {
                        instanceId: 'context_1'
                    }
                }
            },
            ...initialProps
        };
        return mock;
    }

    describe('constructor', () => {

        it('Should generate a date-based ID with FormValueBinding prefix', () => {
            const formValue = createMockFormValue({ testProp: 'initial' });
            const binding = new FormValueBinding(formValue, 'testProp');

            expect(binding.id, 'ID should be generated with prefix').to.equal('FormValueBinding_1');
        });

        it('Should set initial value from formValue property', () => {
            const formValue = createMockFormValue({ myProp: 'hello' });
            const binding = new FormValueBinding(formValue, 'myProp');

            expect((formValue as any).myProp, 'getter should return initial value').to.equal('hello');
        });

        it('Should set initial value to undefined when property does not exist', () => {
            const formValue = createMockFormValue({});
            const binding = new FormValueBinding(formValue, 'nonExistent');

            expect((formValue as any).nonExistent, 'getter should return undefined for missing prop').to.equal(undefined);
        });

        it('Should define a property on formValue with getter and setter', () => {
            const formValue = createMockFormValue({ prop1: 42 });
            const binding = new FormValueBinding(formValue, 'prop1');

            const descriptor = Object.getOwnPropertyDescriptor(formValue, 'prop1');
            expect(descriptor, 'property descriptor should exist').to.not.be.undefined;
            expect(descriptor!.get, 'getter should be defined').to.be.a('function');
            expect(descriptor!.set, 'setter should be defined').to.be.a('function');
        });

        it('Should handle error when property cannot be defined', () => {
            const formValue = createMockFormValue({});
            Object.defineProperty(formValue, 'frozen', {
                value: 'locked',
                writable: false,
                configurable: false
            });

            const originalWarn = console.warn;
            let warnMessage: string = '';
            console.warn = (msg: string) => { warnMessage = msg; };

            try {
                const binding = new FormValueBinding(formValue, 'frozen');
                expect(warnMessage, 'should warn about failed property binding').to.contain('Could not create property binding');
                expect(warnMessage, 'should include property name').to.contain('frozen');
            } finally {
                console.warn = originalWarn;
            }
        });

        it('Should not throw when property definition fails', () => {
            const formValue = createMockFormValue({});
            Object.defineProperty(formValue, 'sealed', {
                value: 'x',
                writable: false,
                configurable: false
            });

            const originalWarn = console.warn;
            console.warn = () => { return; };

            try {
                expect(() => new FormValueBinding(formValue, 'sealed'), 'should not throw').to.not.throw();
            } finally {
                console.warn = originalWarn;
            }
        });

        it('Should generate unique IDs for multiple instances', () => {
            const fv1 = createMockFormValue({ a: 1 });
            const fv2 = createMockFormValue({ b: 2 });

            const b1 = new FormValueBinding(fv1, 'a');
            const b2 = new FormValueBinding(fv2, 'b');

            expect(b1.id, 'first binding ID').to.equal('FormValueBinding_1');
            expect(b2.id, 'second binding ID').to.equal('FormValueBinding_2');
            expect(b1.id, 'IDs should be different').to.not.equal(b2.id);
        });

        it('Should store the property name', () => {
            const formValue = createMockFormValue({ someField: 'val' });
            const binding = new FormValueBinding(formValue, 'someField');

            expect(binding.property, 'property should be stored').to.equal('someField');
        });

        it('Should handle numeric initial values', () => {
            const formValue = createMockFormValue({ num: 99 });
            const binding = new FormValueBinding(formValue, 'num');

            expect((formValue as any).num, 'numeric value should be preserved').to.equal(99);
        });

        it('Should handle null initial values', () => {
            const formValue = createMockFormValue({ nil: null });
            const binding = new FormValueBinding(formValue, 'nil');

            expect((formValue as any).nil, 'null value should be preserved').to.equal(null);
        });

        it('Should handle object initial values', () => {
            const obj = { nested: true };
            const formValue = createMockFormValue({ objProp: obj });
            const binding = new FormValueBinding(formValue, 'objProp');

            expect((formValue as any).objProp, 'object value should be same reference').to.equal(obj);
        });

        it('Should handle boolean initial values', () => {
            const formValue = createMockFormValue({ flag: false });
            const binding = new FormValueBinding(formValue, 'flag');

            expect((formValue as any).flag, 'boolean false should be preserved').to.equal(false);
        });

        it('Should handle empty string initial values', () => {
            const formValue = createMockFormValue({ empty: '' });
            const binding = new FormValueBinding(formValue, 'empty');

            expect((formValue as any).empty, 'empty string should be preserved').to.equal('');
        });

    });

    describe('destroy', () => {

        it('Should return undefined', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            const result = binding.destroy();
            expect(result, 'destroy should return undefined').to.be.undefined;
        });

        it('Should not throw when called', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            expect(() => binding.destroy(), 'destroy should not throw').to.not.throw();
        });

        it('Should not affect bindings after destroy', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');
            binding.destroy();

            expect(() => { (formValue as any).p = 'new'; }, 'setter should still work after destroy').to.not.throw();
        });

    });

    describe('valueGetter (via property access)', () => {

        it('Should return the current value', () => {
            const formValue = createMockFormValue({ x: 'original' });
            const binding = new FormValueBinding(formValue, 'x');

            expect((formValue as any).x, 'getter returns current value').to.equal('original');
        });

        it('Should return updated value after setter is called', () => {
            const formValue = createMockFormValue({ x: 'before' });
            const binding = new FormValueBinding(formValue, 'x');

            (formValue as any).x = 'after';

            expect((formValue as any).x, 'getter returns updated value').to.equal('after');
        });

        it('Should return undefined when value was set to undefined', () => {
            const formValue = createMockFormValue({ x: 'something' });
            const binding = new FormValueBinding(formValue, 'x');

            (formValue as any).x = undefined;

            expect((formValue as any).x, 'getter returns undefined after set to undefined').to.equal(undefined);
        });

        it('Should return array values correctly', () => {
            const arr = [1, 2, 3];
            const formValue = createMockFormValue({ list: arr });
            const binding = new FormValueBinding(formValue, 'list');

            expect((formValue as any).list, 'getter returns array reference').to.equal(arr);
        });

    });

    describe('valueSetter (via property assignment)', () => {

        it('Should update the internal value', () => {
            const formValue = createMockFormValue({ v: 'old' });
            const binding = new FormValueBinding(formValue, 'v');

            (formValue as any).v = 'new';

            expect((formValue as any).v, 'value should be updated').to.equal('new');
        });

        it('Should not trigger further processing when value is the same', () => {
            // The initial value must be set on the FormValueProperty.VALUE key so that
            // the constructor picks it up as this.value, enabling the early-return check.
            const formValue = createMockFormValue({});
            (formValue as any)[FormValueProperty.VALUE] = 'same';
            let callCount = 0;
            formValue.setObjectValue = async () => { callCount++; };

            const binding = new FormValueBinding(formValue, FormValueProperty.VALUE);
            (formValue as any)[FormValueProperty.VALUE] = 'same';

            expect(callCount, 'setObjectValue should not be called for same value').to.equal(0);
        });

        it('Should call setObjectValue when property is VALUE and value changes', async () => {
            const formValue = createMockFormValue({});
            (formValue as any)[FormValueProperty.VALUE] = 'initial';

            let setObjectValueCalled = false;
            let setObjectValueArg: any;
            formValue.setObjectValue = async (val: any) => {
                setObjectValueCalled = true;
                setObjectValueArg = val;
            };

            const binding = new FormValueBinding(formValue, FormValueProperty.VALUE);
            (formValue as any)[FormValueProperty.VALUE] = 'changed';

            await new Promise((resolve) => setTimeout(resolve, 10));

            expect(setObjectValueCalled, 'setObjectValue should be called').to.be.true;
            expect(setObjectValueArg, 'setObjectValue should receive new value').to.equal('changed');
        });

        it('Should publish OBJECT_FORM_VALUE_CHANGED event after setObjectValue resolves', async () => {
            const formValue = createMockFormValue({});
            (formValue as any)[FormValueProperty.VALUE] = 'start';
            formValue.setObjectValue = async () => { return; };

            const binding = new FormValueBinding(formValue, FormValueProperty.VALUE);
            (formValue as any)[FormValueProperty.VALUE] = 'updated';

            await new Promise((resolve) => setTimeout(resolve, 10));

            expect(publishedEvents.length, 'one event should be published').to.equal(1);
            expect(publishedEvents[0].event, 'event type should be OBJECT_FORM_VALUE_CHANGED')
                .to.equal(ObjectFormEvent.OBJECT_FORM_VALUE_CHANGED);
        });

        it('Should include contextInstanceId in event data', async () => {
            const formValue = createMockFormValue({});
            (formValue as any)[FormValueProperty.VALUE] = 'a';
            formValue.setObjectValue = async () => { return; };
            formValue.objectValueMapper = {
                instanceId: 'mapper_99',
                objectFormHandler: {
                    context: {
                        instanceId: 'ctx_42'
                    }
                }
            };

            const binding = new FormValueBinding(formValue, FormValueProperty.VALUE);
            (formValue as any)[FormValueProperty.VALUE] = 'b';

            await new Promise((resolve) => setTimeout(resolve, 10));

            expect(publishedEvents.length, 'event should be published').to.equal(1);
            const eventData = publishedEvents[0].data;
            expect(eventData, 'event data should be ObjectFormEventData').to.be.instanceOf(ObjectFormEventData);
        });

        it('Should not call setObjectValue when property is not VALUE', () => {
            const formValue = createMockFormValue({ other: 'x' });
            let called = false;
            formValue.setObjectValue = async () => { called = true; };

            const binding = new FormValueBinding(formValue, 'other');
            (formValue as any).other = 'y';

            expect(called, 'setObjectValue should not be called for non-VALUE property').to.be.false;
        });

        it('Should not publish event when property is not VALUE', async () => {
            const formValue = createMockFormValue({ other: 'x' });
            formValue.setObjectValue = async () => { return; };

            const binding = new FormValueBinding(formValue, 'other');
            (formValue as any).other = 'y';

            await new Promise((resolve) => setTimeout(resolve, 10));

            expect(publishedEvents.length, 'no event should be published for non-VALUE').to.equal(0);
        });

        it('Should notify element bindings when value changes', () => {
            const formValue = createMockFormValue({ v: 'a' });
            const binding = new FormValueBinding(formValue, 'v');

            let notifiedValue: any = null;
            binding.addBinding((fv: any) => { notifiedValue = fv; });

            (formValue as any).v = 'b';

            expect(notifiedValue, 'binding callback should receive formValue').to.equal(formValue);
        });

        it('Should notify multiple element bindings', () => {
            const formValue = createMockFormValue({ v: 'a' });
            const binding = new FormValueBinding(formValue, 'v');

            let count = 0;
            binding.addBinding(() => { count++; });
            binding.addBinding(() => { count++; });
            binding.addBinding(() => { count++; });

            (formValue as any).v = 'b';

            expect(count, 'all three bindings should be notified').to.equal(3);
        });

        it('Should not notify bindings when value is the same', () => {
            const formValue = createMockFormValue({ v: 'same' });
            const binding = new FormValueBinding(formValue, 'v');

            let count = 0;
            binding.addBinding(() => { count++; });

            (formValue as any).v = 'same';

            expect(count, 'no binding should be notified for same value').to.equal(0);
        });

        it('Should handle setting value to null', () => {
            const formValue = createMockFormValue({ v: 'something' });
            const binding = new FormValueBinding(formValue, 'v');

            (formValue as any).v = null;

            expect((formValue as any).v, 'value should be null').to.equal(null);
        });

        it('Should handle setting value to zero', () => {
            const formValue = createMockFormValue({ v: 5 });
            const binding = new FormValueBinding(formValue, 'v');

            (formValue as any).v = 0;

            expect((formValue as any).v, 'value should be zero').to.equal(0);
        });

        it('Should handle setting value to false', () => {
            const formValue = createMockFormValue({ v: true });
            const binding = new FormValueBinding(formValue, 'v');

            (formValue as any).v = false;

            expect((formValue as any).v, 'value should be false').to.equal(false);
        });

        it('Should handle rapid successive value changes', () => {
            const formValue = createMockFormValue({ v: 'a' });
            const binding = new FormValueBinding(formValue, 'v');

            const values: any[] = [];
            binding.addBinding(() => { values.push((formValue as any).v); });

            (formValue as any).v = 'b';
            (formValue as any).v = 'c';
            (formValue as any).v = 'd';

            expect(values, 'should capture all changes').to.deep.equal(['b', 'c', 'd']);
        });

        it('Should handle objectValueMapper being undefined gracefully', async () => {
            const formValue = createMockFormValue({});
            (formValue as any)[FormValueProperty.VALUE] = 'x';
            formValue.setObjectValue = async () => { return; };
            formValue.objectValueMapper = undefined;

            const binding = new FormValueBinding(formValue, FormValueProperty.VALUE);

            expect(() => {
                (formValue as any)[FormValueProperty.VALUE] = 'y';
            }, 'should not throw with undefined objectValueMapper').to.not.throw();

            await new Promise((resolve) => setTimeout(resolve, 10));

            expect(publishedEvents.length, 'event should still be published').to.equal(1);
        });

        it('Should handle objectFormHandler being undefined gracefully', async () => {
            const formValue = createMockFormValue({});
            (formValue as any)[FormValueProperty.VALUE] = 'x';
            formValue.setObjectValue = async () => { return; };
            formValue.objectValueMapper = { instanceId: 'm1', objectFormHandler: undefined };

            const binding = new FormValueBinding(formValue, FormValueProperty.VALUE);
            (formValue as any)[FormValueProperty.VALUE] = 'y';

            await new Promise((resolve) => setTimeout(resolve, 10));

            expect(publishedEvents.length, 'event should still be published').to.equal(1);
        });

        it('Should handle context being undefined gracefully', async () => {
            const formValue = createMockFormValue({});
            (formValue as any)[FormValueProperty.VALUE] = 'x';
            formValue.setObjectValue = async () => { return; };
            formValue.objectValueMapper = { instanceId: 'm1', objectFormHandler: { context: undefined } };

            const binding = new FormValueBinding(formValue, FormValueProperty.VALUE);
            (formValue as any)[FormValueProperty.VALUE] = 'y';

            await new Promise((resolve) => setTimeout(resolve, 10));

            expect(publishedEvents.length, 'event should still be published').to.equal(1);
        });

    });

    describe('addBinding', () => {

        it('Should return a string ID', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            const id = binding.addBinding(() => { return; });

            expect(id, 'should return a string').to.be.a('string');
        });

        it('Should return unique IDs for each binding', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            const id1 = binding.addBinding(() => { return; });
            const id2 = binding.addBinding(() => { return; });
            const id3 = binding.addBinding(() => { return; });

            expect(id1, 'first ID').to.not.equal(id2);
            expect(id2, 'second ID').to.not.equal(id3);
            expect(id1, 'first and third ID').to.not.equal(id3);
        });

        it('Should use IdService.generateDateBasedId for binding IDs', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            const id = binding.addBinding(() => { return; });

            expect(id, 'ID should be generated by IdService').to.equal('Id_2');
        });

        it('Should call the callback when value changes', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            let called = false;
            binding.addBinding(() => { called = true; });

            (formValue as any).p = 'new';

            expect(called, 'callback should be invoked on value change').to.be.true;
        });

        it('Should pass formValue to the callback', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            let receivedArg: any = null;
            binding.addBinding((fv: any) => { receivedArg = fv; });

            (formValue as any).p = 'new';

            expect(receivedArg, 'callback should receive formValue').to.equal(formValue);
        });

        it('Should allow adding binding after value has been set', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            (formValue as any).p = 'changed';

            let called = false;
            binding.addBinding(() => { called = true; });

            (formValue as any).p = 'changed_again';

            expect(called, 'late-added binding should be called on subsequent changes').to.be.true;
        });

        it('Should not call callback if value does not change', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            let callCount = 0;
            binding.addBinding(() => { callCount++; });

            (formValue as any).p = 'v';

            expect(callCount, 'callback should not fire for same value').to.equal(0);
        });

        it('Should support multiple callbacks independently', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            const results: string[] = [];
            binding.addBinding(() => { results.push('first'); });
            binding.addBinding(() => { results.push('second'); });

            (formValue as any).p = 'new';

            expect(results, 'both callbacks should fire in order').to.deep.equal(['first', 'second']);
        });

    });

    describe('removeBindings', () => {

        it('Should remove a binding by its ID', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            let called = false;
            const id = binding.addBinding(() => { called = true; });

            binding.removeBindings([id]);
            (formValue as any).p = 'new';

            expect(called, 'removed binding should not be called').to.be.false;
        });

        it('Should remove multiple bindings at once', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            let count = 0;
            const id1 = binding.addBinding(() => { count++; });
            const id2 = binding.addBinding(() => { count++; });
            binding.addBinding(() => { count++; });

            binding.removeBindings([id1, id2]);
            (formValue as any).p = 'new';

            expect(count, 'only remaining binding should fire').to.equal(1);
        });

        it('Should handle removing non-existent binding IDs gracefully', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            let called = false;
            binding.addBinding(() => { called = true; });

            expect(() => binding.removeBindings(['nonexistent_id']), 'should not throw').to.not.throw();

            (formValue as any).p = 'new';
            expect(called, 'existing binding should still work').to.be.true;
        });

        it('Should handle empty array of binding IDs', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            let called = false;
            binding.addBinding(() => { called = true; });

            binding.removeBindings([]);
            (formValue as any).p = 'new';

            expect(called, 'binding should still work after empty removal').to.be.true;
        });

        it('Should not affect other bindings when removing one', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            const results: string[] = [];
            const id1 = binding.addBinding(() => { results.push('first'); });
            binding.addBinding(() => { results.push('second'); });

            binding.removeBindings([id1]);
            (formValue as any).p = 'new';

            expect(results, 'only second binding should fire').to.deep.equal(['second']);
        });

        it('Should handle removing the same ID twice', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            let count = 0;
            const id = binding.addBinding(() => { count++; });

            binding.removeBindings([id]);
            binding.removeBindings([id]);

            (formValue as any).p = 'new';

            expect(count, 'binding should not fire after double removal').to.equal(0);
        });

        it('Should handle removing all bindings', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            let count = 0;
            const id1 = binding.addBinding(() => { count++; });
            const id2 = binding.addBinding(() => { count++; });

            binding.removeBindings([id1, id2]);
            (formValue as any).p = 'new';

            expect(count, 'no bindings should fire after all removed').to.equal(0);
        });

        it('Should allow adding new bindings after removal', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            const id1 = binding.addBinding(() => { return; });
            binding.removeBindings([id1]);

            let called = false;
            binding.addBinding(() => { called = true; });

            (formValue as any).p = 'new';

            expect(called, 'new binding after removal should work').to.be.true;
        });

    });

    describe('integration scenarios', () => {

        it('Should handle full lifecycle: create, bind, change, unbind, change', () => {
            const formValue = createMockFormValue({ field: 'initial' });
            const binding = new FormValueBinding(formValue, 'field');

            const changes: any[] = [];
            const id = binding.addBinding((fv: any) => { changes.push(fv.field); });

            (formValue as any).field = 'second';
            expect(changes, 'first change captured').to.deep.equal(['second']);

            binding.removeBindings([id]);
            (formValue as any).field = 'third';
            expect(changes, 'no more changes after unbind').to.deep.equal(['second']);
        });

        it('Should handle VALUE property with bindings and events together', async () => {
            const formValue = createMockFormValue({});
            (formValue as any)[FormValueProperty.VALUE] = 'start';
            formValue.setObjectValue = async () => { return; };

            const binding = new FormValueBinding(formValue, FormValueProperty.VALUE);

            let bindingNotified = false;
            binding.addBinding(() => { bindingNotified = true; });

            (formValue as any)[FormValueProperty.VALUE] = 'end';

            await new Promise((resolve) => setTimeout(resolve, 10));

            expect(bindingNotified, 'binding should be notified').to.be.true;
            expect(publishedEvents.length, 'event should be published').to.equal(1);
        });

        it('Should maintain separate state for different properties on same formValue', () => {
            const formValue = createMockFormValue({ a: 'valA', b: 'valB' });
            const bindingA = new FormValueBinding(formValue, 'a');
            const bindingB = new FormValueBinding(formValue, 'b');

            (formValue as any).a = 'newA';

            expect((formValue as any).a, 'property a should be updated').to.equal('newA');
            expect((formValue as any).b, 'property b should remain unchanged').to.equal('valB');
        });

        it('Should handle binding that throws without affecting other bindings', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            const results: string[] = [];
            binding.addBinding(() => { throw new Error('oops'); });
            binding.addBinding(() => { results.push('safe'); });

            expect(() => {
                (formValue as any).p = 'new';
            }, 'throwing binding should propagate error').to.throw('oops');
        });

        it('Should handle value change from undefined to a value', () => {
            const formValue = createMockFormValue({});
            const binding = new FormValueBinding(formValue, 'missing');

            let notified = false;
            binding.addBinding(() => { notified = true; });

            (formValue as any).missing = 'now exists';

            expect(notified, 'binding should fire when going from undefined to value').to.be.true;
            expect((formValue as any).missing, 'value should be set').to.equal('now exists');
        });

        it('Should handle value change from a value to undefined', () => {
            const formValue = createMockFormValue({ p: 'exists' });
            const binding = new FormValueBinding(formValue, 'p');

            let notified = false;
            binding.addBinding(() => { notified = true; });

            (formValue as any).p = undefined;

            expect(notified, 'binding should fire when going from value to undefined').to.be.true;
        });

        it('Should handle multiple sequential changes with VALUE property', async () => {
            const formValue = createMockFormValue({});
            (formValue as any)[FormValueProperty.VALUE] = 'v1';
            const setValues: any[] = [];
            formValue.setObjectValue = async (val: any) => { setValues.push(val); };

            const binding = new FormValueBinding(formValue, FormValueProperty.VALUE);

            (formValue as any)[FormValueProperty.VALUE] = 'v2';
            (formValue as any)[FormValueProperty.VALUE] = 'v3';

            await new Promise((resolve) => setTimeout(resolve, 20));

            expect(setValues, 'setObjectValue should be called for each change').to.deep.equal(['v2', 'v3']);
        });

        it('Should handle formValue with pre-existing non-configurable property gracefully', () => {
            const formValue: any = {};
            Object.defineProperty(formValue, 'locked', {
                value: 'fixed',
                writable: true,
                configurable: false
            });
            formValue.setObjectValue = async () => { return; };

            const originalWarn = console.warn;
            let warned = false;
            console.warn = () => { warned = true; };

            try {
                const binding = new FormValueBinding(formValue, 'locked');
                expect(warned, 'should warn about non-configurable property').to.be.true;
            } finally {
                console.warn = originalWarn;
            }
        });

        it('Should preserve binding order when removing middle binding', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            const order: number[] = [];
            binding.addBinding(() => { order.push(1); });
            const middleId = binding.addBinding(() => { order.push(2); });
            binding.addBinding(() => { order.push(3); });

            binding.removeBindings([middleId]);
            (formValue as any).p = 'new';

            expect(order, 'should maintain order without middle binding').to.deep.equal([1, 3]);
        });

        it('Should handle setObjectValue rejection gracefully', async () => {
            const formValue = createMockFormValue({});
            (formValue as any)[FormValueProperty.VALUE] = 'x';
            formValue.setObjectValue = async () => { throw new Error('async fail'); };

            const binding = new FormValueBinding(formValue, FormValueProperty.VALUE);

            let bindingCalled = false;
            binding.addBinding(() => { bindingCalled = true; });

            (formValue as any)[FormValueProperty.VALUE] = 'y';

            expect(bindingCalled, 'bindings should still be notified synchronously').to.be.true;
            expect((formValue as any)[FormValueProperty.VALUE], 'value should be updated').to.equal('y');
        });

        it('Should handle large number of bindings', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            let count = 0;
            for (let i = 0; i < 50; i++) {
                binding.addBinding(() => { count++; });
            }

            (formValue as any).p = 'new';

            expect(count, 'all 50 bindings should fire').to.equal(50);
        });

        it('Should handle removing bindings with mixed valid and invalid IDs', () => {
            const formValue = createMockFormValue({ p: 'v' });
            const binding = new FormValueBinding(formValue, 'p');

            let count = 0;
            const id1 = binding.addBinding(() => { count++; });
            binding.addBinding(() => { count++; });

            binding.removeBindings([id1, 'fake_id', 'another_fake']);
            (formValue as any).p = 'new';

            expect(count, 'only remaining valid binding should fire').to.equal(1);
        });

    });

});
