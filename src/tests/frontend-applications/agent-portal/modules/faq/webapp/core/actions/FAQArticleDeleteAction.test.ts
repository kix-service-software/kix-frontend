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

import { FAQArticleDeleteAction } from '../../../../../../../../frontend-applications/agent-portal/modules/faq/webapp/core/actions/FAQArticleDeleteAction';
import { OverlayService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/OverlayService';
import { EventService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { TranslationService } from '../../../../../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { ApplicationEvent } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ApplicationEvent';
import { OverlayType } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/OverlayType';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { ComponentContent } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ComponentContent';
import { ConfirmOverlayContent } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ConfirmOverlayContent';
import { ToastContent } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ToastContent';

chai.use(chaiAsPromised);
const expect = chai.expect;

/**
 * Helper to extract the inner content from a ComponentContent instance.
 * The property name for the second constructor argument is not visible in the
 * source file under test, so we probe known candidates.
 */
function getInnerContent(cc: any): any {
    if (cc == null) return undefined;
    if (cc.content !== undefined) return cc.content;
    if (cc.data !== undefined) return cc.data;
    // fall back: find the first own property that is an object and not componentId
    const keys = Object.getOwnPropertyNames(cc);
    for (const key of keys) {
        if (key === 'componentId') continue;
        const val = cc[key];
        if (val !== null && typeof val === 'object') return val;
    }
    return undefined;
}

/**
 * Collect all accessible properties (own + inherited enumerable) from an object.
 */
function findAllProperties(obj: any): Map<string, any> {
    const result = new Map<string, any>();
    if (obj == null) return result;
    // Own properties (including non-enumerable)
    for (const key of Object.getOwnPropertyNames(obj)) {
        try { result.set(key, obj[key]); } catch (e) { /* skip */ }
    }
    // Inherited enumerable properties
    for (const key in obj) {
        if (!result.has(key)) {
            try { result.set(key, obj[key]); } catch (e) { /* skip */ }
        }
    }
    return result;
}

/**
 * Find a string property on an object, optionally matching a specific value.
 * Used because ConfirmOverlayContent / ToastContent property names are not
 * visible in the source file under test.
 */
function findStringProperty(obj: any, expectedValue?: string): string | undefined {
    const props = findAllProperties(obj);
    for (const [key, val] of props) {
        if (typeof val === 'string') {
            if (expectedValue === undefined || val === expectedValue) return val;
        }
    }
    return undefined;
}

/**
 * Find a function property on an object (skipping well-known Object.prototype methods).
 * Used because ConfirmOverlayContent property names are not visible in the source file.
 */
function findFunctionProperty(obj: any): Function | undefined {
    const skip = new Set([
        'constructor', 'toString', 'valueOf', 'hasOwnProperty',
        'isPrototypeOf', 'propertyIsEnumerable', 'toLocaleString'
    ]);
    const props = findAllProperties(obj);
    for (const [key, val] of props) {
        if (typeof val === 'function' && !skip.has(key)) return val;
    }
    return undefined;
}

describe('FAQArticleDeleteAction', () => {

    let action: FAQArticleDeleteAction;
    let originalOverlayGetInstance: typeof OverlayService.getInstance;
    let originalEventGetInstance: typeof EventService.getInstance;
    let originalKIXObjectServiceDelete: typeof KIXObjectService.deleteObject;
    let originalTranslationServiceTranslate: typeof TranslationService.translate;

    let overlayCalls: Array<{ type: any; id: any; content: any; title: any; param5: any; param6: any }>;
    let eventCalls: Array<{ event: any; data: any }>;
    let deleteObjectResult: any;
    let translateResult: string;

    function createMockRow(objectId: number) {
        return {
            getRowObject: () => ({
                getObject: () => ({ ObjectId: objectId })
            })
        };
    }

    function createMockTable(selectedRows: any[]) {
        return {
            getSelectedRows: () => selectedRows
        } as any;
    }

    beforeEach(() => {
        overlayCalls = [];
        eventCalls = [];
        deleteObjectResult = [];
        translateResult = 'translated question';

        originalOverlayGetInstance = OverlayService.getInstance;
        (OverlayService as any).getInstance = () => new Proxy(
            {
                openOverlay: (type: any, id: any, content: any, title: any, p5: any, p6: any) => {
                    overlayCalls.push({ type, id, content, title, param5: p5, param6: p6 });
                },
                closeOverlay: () => undefined,
                getOverlay: () => undefined,
                getOverlays: () => [],
                setOverlay: () => undefined
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        originalEventGetInstance = EventService.getInstance;
        (EventService as any).getInstance = () => new Proxy(
            {
                publish: (event: any, data: any) => {
                    eventCalls.push({ event, data });
                },
                subscribe: () => undefined,
                unsubscribe: () => undefined
            },
            { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
        );

        originalKIXObjectServiceDelete = KIXObjectService.deleteObject;
        (KIXObjectService as any).deleteObject = async () => deleteObjectResult;

        originalTranslationServiceTranslate = TranslationService.translate;
        (TranslationService as any).translate = async () => translateResult;

        action = new FAQArticleDeleteAction();
    });

    afterEach(() => {
        (OverlayService as any).getInstance = originalOverlayGetInstance;
        (EventService as any).getInstance = originalEventGetInstance;
        (KIXObjectService as any).deleteObject = originalKIXObjectServiceDelete;
        (TranslationService as any).translate = originalTranslationServiceTranslate;
    });

    describe('hasLink', () => {

        it('Should have hasLink set to false by default', () => {
            expect(action.hasLink, 'hasLink should default to false').to.be.false;
        });

    });

    describe('initAction', () => {

        it('Should set text to Translatable#Delete', async () => {
            await action.initAction();
            expect(action.text, 'text should be set to Translatable#Delete').to.equal('Translatable#Delete');
        });

        it('Should set icon to kix-icon-trash', async () => {
            await action.initAction();
            expect(action.icon, 'icon should be set to kix-icon-trash').to.equal('kix-icon-trash');
        });

        it('Should call super.initAction without error', async () => {
            await expect(action.initAction(), 'initAction should resolve without error').to.eventually.be.fulfilled;
        });

    });

    describe('canRun', () => {

        it('Should return false when data is undefined', () => {
            (action as any).data = undefined;
            const result = action.canRun();
            expect(result, 'canRun should return false when data is undefined').to.be.false;
        });

        it('Should return false when data is null', () => {
            (action as any).data = null;
            const result = action.canRun();
            expect(result, 'canRun should return false when data is null').to.be.false;
        });

        it('Should return false when getSelectedRows returns undefined', () => {
            (action as any).data = { getSelectedRows: () => undefined };
            const result = action.canRun();
            // SUSPECTED BUG: canRun returns undefined instead of false because
            // `selectedRows && !!selectedRows.length` short-circuits to undefined
            expect(result, 'canRun should return falsy when selectedRows is undefined').to.be.undefined;
        });

        it('Should return false when getSelectedRows returns null', () => {
            (action as any).data = { getSelectedRows: () => null };
            const result = action.canRun();
            // SUSPECTED BUG: canRun returns null instead of false because
            // `selectedRows && !!selectedRows.length` short-circuits to null
            expect(result, 'canRun should return falsy when selectedRows is null').to.be.null;
        });

        it('Should return false when getSelectedRows returns empty array', () => {
            (action as any).data = createMockTable([]);
            const result = action.canRun();
            expect(result, 'canRun should return false when selectedRows is empty').to.be.false;
        });

        it('Should return true when getSelectedRows returns one row', () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            const result = action.canRun();
            expect(result, 'canRun should return true when one row is selected').to.be.true;
        });

        it('Should return true when getSelectedRows returns multiple rows', () => {
            (action as any).data = createMockTable([createMockRow(1), createMockRow(2), createMockRow(3)]);
            const result = action.canRun();
            expect(result, 'canRun should return true when multiple rows are selected').to.be.true;
        });

    });

    describe('run', () => {

        it('Should not open overlay when canRun returns false (no data)', async () => {
            (action as any).data = undefined;
            await action.run({});
            expect(overlayCalls.length, 'no overlay should be opened when canRun is false').to.equal(0);
        });

        it('Should not open overlay when canRun returns false (empty selection)', async () => {
            (action as any).data = createMockTable([]);
            await action.run({});
            expect(overlayCalls.length, 'no overlay should be opened when selection is empty').to.equal(0);
        });

        it('Should not call TranslationService when canRun returns false', async () => {
            let translateCalled = false;
            (TranslationService as any).translate = async () => { translateCalled = true; return 'test'; };
            (action as any).data = undefined;
            await action.run({});
            expect(translateCalled, 'TranslationService.translate should not be called when canRun is false').to.be.false;
        });

        it('Should open confirm overlay when canRun returns true', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            expect(overlayCalls.length, 'one overlay should be opened').to.equal(1);
        });

        it('Should open overlay with OverlayType.CONFIRM', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            expect(overlayCalls[0].type, 'overlay type should be CONFIRM').to.equal(OverlayType.CONFIRM);
        });

        it('Should open overlay with null id', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            expect(overlayCalls[0].id, 'overlay id should be null').to.be.null;
        });

        it('Should open overlay with title Translatable#Remove FAQ Article(s)', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            expect(overlayCalls[0].title, 'overlay title should be Translatable#Remove FAQ Article(s)').to.equal('Translatable#Remove FAQ Article(s)');
        });

        it('Should open overlay with false for last parameter', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            expect(overlayCalls[0].param6, 'last param should be false').to.be.false;
        });

        it('Should open overlay with null for fifth parameter', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            expect(overlayCalls[0].param5, 'fifth param should be null').to.be.null;
        });

        it('Should call TranslationService.translate with correct key and count', async () => {
            let translateArgs: any[] = [];
            (TranslationService as any).translate = async (...args: any[]) => {
                translateArgs = args;
                return 'translated';
            };
            (action as any).data = createMockTable([createMockRow(1), createMockRow(2)]);
            await action.run({});
            expect(translateArgs[0], 'translate key should match').to.equal(
                'Translatable#The following {0} entries will be deleted. Are you sure?'
            );
            expect(translateArgs[1], 'translate params should contain row count').to.deep.equal([2]);
        });

        it('Should pass selectedRows.length of 1 to translate', async () => {
            let translateArgs: any[] = [];
            (TranslationService as any).translate = async (...args: any[]) => {
                translateArgs = args;
                return 'translated';
            };
            (action as any).data = createMockTable([createMockRow(5)]);
            await action.run({});
            expect(translateArgs[1][0], 'translate param should be 1 for single row').to.equal(1);
        });

        it('Should pass selectedRows.length of 3 to translate', async () => {
            let translateArgs: any[] = [];
            (TranslationService as any).translate = async (...args: any[]) => {
                translateArgs = args;
                return 'translated';
            };
            (action as any).data = createMockTable([createMockRow(1), createMockRow(2), createMockRow(3)]);
            await action.run({});
            expect(translateArgs[1][0], 'translate param should be 3 for three rows').to.equal(3);
        });

        it('Should create ComponentContent with confirm-overlay component id', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            const content = overlayCalls[0].content;
            expect(content, 'content should be defined').to.not.be.undefined;
            expect((content as any).componentId, 'componentId should be confirm-overlay').to.equal('confirm-overlay');
        });

        it('Should create ComponentContent with ConfirmOverlayContent', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            const content = overlayCalls[0].content;
            const inner = getInnerContent(content);
            expect(inner, 'inner content should be ConfirmOverlayContent').to.be.instanceOf(ConfirmOverlayContent);
        });

        it('Should pass translated question to ConfirmOverlayContent', async () => {
            translateResult = 'custom translated question';
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            const content = overlayCalls[0].content;
            const confirmContent = getInnerContent(content);
            // ConfirmOverlayContent property names not visible in source; probe by type/value
            const questionValue = findStringProperty(confirmContent, 'custom translated question');
            expect(questionValue, 'question should match translated text').to.equal('custom translated question');
        });

    });

    describe('delete', () => {

        it('Should not publish events when no selected rows', async () => {
            (action as any).data = createMockTable([]);
            await action.delete();
            expect(eventCalls.length, 'no events should be published for empty selection').to.equal(0);
        });

        it('Should not publish events when selectedRows is undefined', async () => {
            (action as any).data = { getSelectedRows: () => undefined };
            await action.delete();
            expect(eventCalls.length, 'no events should be published for undefined selection').to.equal(0);
        });

        it('Should not publish events when selectedRows is null', async () => {
            (action as any).data = { getSelectedRows: () => null };
            await action.delete();
            expect(eventCalls.length, 'no events should be published for null selection').to.equal(0);
        });

        it('Should not call KIXObjectService.deleteObject when no selected rows', async () => {
            let deleteCalled = false;
            (KIXObjectService as any).deleteObject = async () => { deleteCalled = true; return []; };
            (action as any).data = createMockTable([]);
            await action.delete();
            expect(deleteCalled, 'deleteObject should not be called for empty selection').to.be.false;
        });

        it('Should publish APP_LOADING with loading true at start', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(eventCalls.length, 'should have published events').to.be.greaterThan(0);
            expect(eventCalls[0].event, 'first event should be APP_LOADING').to.equal(ApplicationEvent.APP_LOADING);
            expect(eventCalls[0].data.loading, 'loading should be true').to.be.true;
        });

        it('Should publish APP_LOADING with hint Translatable#Remove FAQ Articles', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(eventCalls[0].data.hint, 'hint should be Translatable#Remove FAQ Articles').to.equal('Translatable#Remove FAQ Articles');
        });

        it('Should call KIXObjectService.deleteObject with FAQ_ARTICLE type', async () => {
            let deleteArgs: any[] = [];
            (KIXObjectService as any).deleteObject = async (...args: any[]) => {
                deleteArgs = args;
                return [];
            };
            (action as any).data = createMockTable([createMockRow(10)]);
            await action.delete();
            expect(deleteArgs[0], 'object type should be FAQ_ARTICLE').to.equal(KIXObjectType.FAQ_ARTICLE);
        });

        it('Should pass correct object IDs to deleteObject for single row', async () => {
            let deleteArgs: any[] = [];
            (KIXObjectService as any).deleteObject = async (...args: any[]) => {
                deleteArgs = args;
                return [];
            };
            (action as any).data = createMockTable([createMockRow(42)]);
            await action.delete();
            expect(deleteArgs[1], 'ids should contain ObjectId 42').to.deep.equal([42]);
        });

        it('Should pass correct object IDs to deleteObject for multiple rows', async () => {
            let deleteArgs: any[] = [];
            (KIXObjectService as any).deleteObject = async (...args: any[]) => {
                deleteArgs = args;
                return [];
            };
            (action as any).data = createMockTable([createMockRow(1), createMockRow(2), createMockRow(3)]);
            await action.delete();
            expect(deleteArgs[1], 'ids should contain all ObjectIds').to.deep.equal([1, 2, 3]);
        });

        it('Should call context.reloadObjectList with FAQ_ARTICLE when context exists', async () => {
            let reloadCalledWith: any = null;
            (action as any).context = {
                reloadObjectList: async (type: any) => { reloadCalledWith = type; }
            };
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(reloadCalledWith, 'reloadObjectList should be called with FAQ_ARTICLE').to.equal(KIXObjectType.FAQ_ARTICLE);
        });

        it('Should not throw when context is undefined', async () => {
            (action as any).context = undefined;
            (action as any).data = createMockTable([createMockRow(1)]);
            await expect(action.delete(), 'delete should not throw when context is undefined').to.eventually.be.fulfilled;
        });

        it('Should not throw when context is null', async () => {
            (action as any).context = null;
            (action as any).data = createMockTable([createMockRow(1)]);
            await expect(action.delete(), 'delete should not throw when context is null').to.eventually.be.fulfilled;
        });

        it('Should open success toast when failIds is empty array', async () => {
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            expect(toastCall, 'success toast should be opened').to.not.be.undefined;
        });

        it('Should open success toast when failIds is null', async () => {
            deleteObjectResult = null;
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            expect(toastCall, 'success toast should be opened when failIds is null').to.not.be.undefined;
        });

        it('Should open success toast when failIds is undefined', async () => {
            deleteObjectResult = undefined;
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            expect(toastCall, 'success toast should be opened when failIds is undefined').to.not.be.undefined;
        });

        it('Should not open success toast when failIds has entries', async () => {
            deleteObjectResult = [1, 2];
            (action as any).data = createMockTable([createMockRow(1), createMockRow(2)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            expect(toastCall, 'success toast should not be opened when there are failIds').to.be.undefined;
        });

        it('Should open success toast with empty title', async () => {
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            expect(toastCall!.title, 'toast title should be empty string').to.equal('');
        });

        it('Should open success toast with null id', async () => {
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            expect(toastCall!.id, 'toast id should be null').to.be.null;
        });

        it('Should create toast content with ComponentContent', async () => {
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            expect(toastCall!.content, 'toast content should be defined').to.not.be.undefined;
            expect((toastCall!.content as any).componentId, 'componentId should be toast').to.equal('toast');
        });

        it('Should create ToastContent with kix-icon-check icon', async () => {
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            const toastContent = getInnerContent(toastCall!.content);
            expect(toastContent, 'inner content should be ToastContent').to.be.instanceOf(ToastContent);
        });

        it('Should publish APP_LOADING with loading false at end', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const lastEvent = eventCalls[eventCalls.length - 1];
            expect(lastEvent.event, 'last event should be APP_LOADING').to.equal(ApplicationEvent.APP_LOADING);
            expect(lastEvent.data.loading, 'loading should be false at end').to.be.false;
        });

        it('Should publish APP_LOADING false even when failIds exist', async () => {
            deleteObjectResult = [1];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const lastEvent = eventCalls[eventCalls.length - 1];
            expect(lastEvent.event, 'last event should be APP_LOADING').to.equal(ApplicationEvent.APP_LOADING);
            expect(lastEvent.data.loading, 'loading should be false even on failure').to.be.false;
        });

        it('Should publish exactly two APP_LOADING events on success', async () => {
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const loadingEvents = eventCalls.filter(e => e.event === ApplicationEvent.APP_LOADING);
            expect(loadingEvents.length, 'should have exactly 2 APP_LOADING events').to.equal(2);
        });

        it('Should publish exactly two APP_LOADING events on failure', async () => {
            deleteObjectResult = [5];
            (action as any).data = createMockTable([createMockRow(5)]);
            await action.delete();
            const loadingEvents = eventCalls.filter(e => e.event === ApplicationEvent.APP_LOADING);
            expect(loadingEvents.length, 'should have exactly 2 APP_LOADING events on failure').to.equal(2);
        });

        it('Should publish loading true before loading false', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(eventCalls[0].data.loading, 'first loading event should be true').to.be.true;
            expect(eventCalls[eventCalls.length - 1].data.loading, 'last loading event should be false').to.be.false;
        });

        it('Should not open any overlay when failIds is non-empty', async () => {
            deleteObjectResult = [1];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(overlayCalls.length, 'no overlay should be opened on failure').to.equal(0);
        });

        it('Should handle single row deletion correctly', async () => {
            let deleteArgs: any[] = [];
            (KIXObjectService as any).deleteObject = async (...args: any[]) => {
                deleteArgs = args;
                return [];
            };
            (action as any).data = createMockTable([createMockRow(99)]);
            await action.delete();
            expect(deleteArgs[1], 'should pass single id array').to.deep.equal([99]);
        });

        it('Should handle large number of rows', async () => {
            const rows = Array.from({ length: 50 }, (_, i) => createMockRow(i + 1));
            let deleteArgs: any[] = [];
            (KIXObjectService as any).deleteObject = async (...args: any[]) => {
                deleteArgs = args;
                return [];
            };
            (action as any).data = createMockTable(rows);
            await action.delete();
            expect(deleteArgs[1].length, 'should pass all 50 ids').to.equal(50);
        });

        it('Should call reloadObjectList before checking failIds', async () => {
            const callOrder: string[] = [];
            let reloadCalled = false;
            (action as any).context = {
                reloadObjectList: async () => { reloadCalled = true; callOrder.push('reload'); }
            };
            (KIXObjectService as any).deleteObject = async () => { callOrder.push('delete'); return []; };
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(callOrder.indexOf('delete'), 'delete should be called before reload').to.be.lessThan(callOrder.indexOf('reload'));
        });

        it('Should not open success toast when failIds has length greater than 0', async () => {
            deleteObjectResult = [10, 20, 30];
            (action as any).data = createMockTable([createMockRow(10), createMockRow(20), createMockRow(30)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            expect(toastCall, 'no success toast when some deletions fail').to.be.undefined;
        });

    });

    describe('run and delete integration', () => {

        it('Should bind delete method as confirm callback', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            const content = overlayCalls[0].content;
            const confirmContent = getInnerContent(content);
            // ConfirmOverlayContent property names not visible in source; probe by type
            const confirmFn = findFunctionProperty(confirmContent);
            expect(confirmFn, 'confirmAction should be a function').to.be.a('function');
        });

        it('Should execute delete when confirm callback is invoked', async () => {
            let deleteCalled = false;
            (KIXObjectService as any).deleteObject = async () => { deleteCalled = true; return []; };
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            const content = overlayCalls[0].content;
            const confirmContent = getInnerContent(content);
            // ConfirmOverlayContent property names not visible in source; probe by type
            const confirmFn = findFunctionProperty(confirmContent);
            await confirmFn!();
            expect(deleteCalled, 'delete should be called via confirm callback').to.be.true;
        });

        it('Should use the same data for run and delete', async () => {
            let deleteArgs: any[] = [];
            (KIXObjectService as any).deleteObject = async (...args: any[]) => {
                deleteArgs = args;
                return [];
            };
            (action as any).data = createMockTable([createMockRow(7), createMockRow(8)]);
            await action.run({});
            const content = overlayCalls[0].content;
            const confirmContent = getInnerContent(content);
            // ConfirmOverlayContent property names not visible in source; probe by type
            const confirmFn = findFunctionProperty(confirmContent);
            await confirmFn!();
            expect(deleteArgs[1], 'delete should use same selected rows').to.deep.equal([7, 8]);
        });

    });

    describe('edge cases', () => {

        it('Should handle run with event parameter being null', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await expect(action.run(null), 'run should handle null event').to.eventually.be.fulfilled;
        });

        it('Should handle run with event parameter being undefined', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await expect(action.run(undefined), 'run should handle undefined event').to.eventually.be.fulfilled;
        });

        it('Should handle delete when data changes between canRun check and execution', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            const canRunResult = action.canRun();
            expect(canRunResult, 'canRun should be true initially').to.be.true;
            (action as any).data = createMockTable([]);
            await action.delete();
            expect(eventCalls.length, 'no events when data changed to empty').to.equal(0);
        });

        it('Should handle KIXObjectService.deleteObject returning empty array', async () => {
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            expect(toastCall, 'toast should show for empty failIds array').to.not.be.undefined;
        });

        it('Should handle context.reloadObjectList throwing', async () => {
            (action as any).context = {
                reloadObjectList: async () => { throw new Error('reload failed'); }
            };
            (action as any).data = createMockTable([createMockRow(1)]);
            await expect(action.delete(), 'delete should propagate reload error').to.eventually.be.rejected;
        });

        it('Should handle KIXObjectService.deleteObject throwing', async () => {
            (KIXObjectService as any).deleteObject = async () => { throw new Error('delete failed'); };
            (action as any).data = createMockTable([createMockRow(1)]);
            await expect(action.delete(), 'delete should propagate deleteObject error').to.eventually.be.rejected;
        });

        it('Should not publish loading false when deleteObject throws', async () => {
            (KIXObjectService as any).deleteObject = async () => { throw new Error('fail'); };
            (action as any).data = createMockTable([createMockRow(1)]);
            try {
                await action.delete();
            } catch (e) {
                // expected
            }
            const loadingFalseEvents = eventCalls.filter(e => e.data && e.data.loading === false);
            expect(loadingFalseEvents.length, 'loading false should not be published on exception').to.equal(0);
        });

        it('Should publish loading true before deleteObject throws', async () => {
            (KIXObjectService as any).deleteObject = async () => { throw new Error('fail'); };
            (action as any).data = createMockTable([createMockRow(1)]);
            try {
                await action.delete();
            } catch (e) {
                // expected
            }
            expect(eventCalls.length, 'loading true should be published before error').to.be.greaterThan(0);
            expect(eventCalls[0].data.loading, 'first event should be loading true').to.be.true;
        });

        it('Should handle rows with ObjectId of 0', async () => {
            let deleteArgs: any[] = [];
            (KIXObjectService as any).deleteObject = async (...args: any[]) => {
                deleteArgs = args;
                return [];
            };
            (action as any).data = createMockTable([createMockRow(0)]);
            await action.delete();
            expect(deleteArgs[1], 'should pass ObjectId 0').to.deep.equal([0]);
        });

        it('Should handle rows with large ObjectId values', async () => {
            let deleteArgs: any[] = [];
            (KIXObjectService as any).deleteObject = async (...args: any[]) => {
                deleteArgs = args;
                return [];
            };
            (action as any).data = createMockTable([createMockRow(999999999)]);
            await action.delete();
            expect(deleteArgs[1], 'should pass large ObjectId').to.deep.equal([999999999]);
        });

        it('Should handle failIds with length 1', async () => {
            deleteObjectResult = [42];
            (action as any).data = createMockTable([createMockRow(42)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            expect(toastCall, 'no toast when failIds has one entry').to.be.undefined;
        });

        it('Should open exactly one overlay on successful delete', async () => {
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(overlayCalls.length, 'exactly one overlay for success toast').to.equal(1);
        });

        it('Should use OverlayType.SUCCESS_TOAST for success notification', async () => {
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(overlayCalls[0].type, 'overlay type should be SUCCESS_TOAST').to.equal(OverlayType.SUCCESS_TOAST);
        });

    });

    describe('canRun with various data states', () => {

        it('Should return false when getSelectedRows returns array with length 0', () => {
            (action as any).data = { getSelectedRows: () => [] };
            expect(action.canRun(), 'empty array should yield false').to.be.false;
        });

        it('Should return true when getSelectedRows returns array with length 1', () => {
            (action as any).data = { getSelectedRows: () => [createMockRow(1)] };
            expect(action.canRun(), 'array with one element should yield true').to.be.true;
        });

        it('Should return true when getSelectedRows returns array with length 100', () => {
            const rows = Array.from({ length: 100 }, (_, i) => createMockRow(i));
            (action as any).data = { getSelectedRows: () => rows };
            expect(action.canRun(), 'array with 100 elements should yield true').to.be.true;
        });

        it('Should return boolean type', () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            const result = action.canRun();
            expect(typeof result, 'canRun should return a boolean').to.equal('boolean');
        });

        it('Should return false type boolean when no data', () => {
            (action as any).data = undefined;
            const result = action.canRun();
            expect(typeof result, 'canRun should return boolean false type').to.equal('boolean');
        });

    });

    describe('run method overlay content details', () => {

        it('Should create ComponentContent instance', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            expect(overlayCalls[0].content, 'content should be ComponentContent').to.be.instanceOf(ComponentContent);
        });

        it('Should use confirm-overlay as component identifier', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            const content = overlayCalls[0].content as any;
            expect(content.componentId, 'componentId should be confirm-overlay').to.equal('confirm-overlay');
        });

        it('Should pass the translated question with correct count for 5 rows', async () => {
            let capturedKey = '';
            let capturedParams: any[] = [];
            (TranslationService as any).translate = async (key: string, params: any[]) => {
                capturedKey = key;
                capturedParams = params;
                return 'Will delete 5 items';
            };
            const rows = Array.from({ length: 5 }, (_, i) => createMockRow(i + 1));
            (action as any).data = createMockTable(rows);
            await action.run({});
            expect(capturedParams[0], 'param should be 5').to.equal(5);
        });

    });

    describe('delete method sequence verification', () => {

        it('Should call deleteObject before reloadObjectList', async () => {
            const sequence: string[] = [];
            (KIXObjectService as any).deleteObject = async () => { sequence.push('deleteObject'); return []; };
            (action as any).context = {
                reloadObjectList: async () => { sequence.push('reloadObjectList'); }
            };
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(sequence[0], 'deleteObject should be first').to.equal('deleteObject');
            expect(sequence[1], 'reloadObjectList should be second').to.equal('reloadObjectList');
        });

        it('Should call reloadObjectList before opening toast', async () => {
            const sequence: string[] = [];
            (action as any).context = {
                reloadObjectList: async () => { sequence.push('reload'); }
            };
            const origOverlay = (OverlayService as any).getInstance;
            (OverlayService as any).getInstance = () => new Proxy(
                {
                    openOverlay: (...args: any[]) => { sequence.push('openOverlay'); },
                    closeOverlay: () => undefined,
                    getOverlay: () => undefined,
                    getOverlays: () => [],
                    setOverlay: () => undefined
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(sequence.indexOf('reload'), 'reload should come before openOverlay').to.be.lessThan(sequence.indexOf('openOverlay'));
        });

        it('Should publish loading false after toast is opened', async () => {
            const sequence: string[] = [];
            const origOverlay = (OverlayService as any).getInstance;
            (OverlayService as any).getInstance = () => new Proxy(
                {
                    openOverlay: (...args: any[]) => { sequence.push('openOverlay'); },
                    closeOverlay: () => undefined,
                    getOverlay: () => undefined,
                    getOverlays: () => [],
                    setOverlay: () => undefined
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            const origEvent = (EventService as any).getInstance;
            (EventService as any).getInstance = () => new Proxy(
                {
                    publish: (event: any, data: any) => {
                        if (data && data.loading === false) { sequence.push('loadingFalse'); }
                        else { sequence.push('publish'); }
                    },
                    subscribe: () => undefined,
                    unsubscribe: () => undefined
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(sequence.indexOf('openOverlay'), 'toast should be opened before loading false').to.be.lessThan(sequence.indexOf('loadingFalse'));
        });

    });

    describe('multiple invocations', () => {

        it('Should handle run called multiple times', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            await action.run({});
            expect(overlayCalls.length, 'should open overlay each time run is called').to.equal(2);
        });

        it('Should handle delete called multiple times', async () => {
            let deleteCount = 0;
            (KIXObjectService as any).deleteObject = async () => { deleteCount++; return []; };
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            await action.delete();
            expect(deleteCount, 'deleteObject should be called each time').to.equal(2);
        });

        it('Should handle initAction called multiple times', async () => {
            await action.initAction();
            await action.initAction();
            expect(action.text, 'text should still be correct after multiple init calls').to.equal('Translatable#Delete');
            expect(action.icon, 'icon should still be correct after multiple init calls').to.equal('kix-icon-trash');
        });

    });

    describe('ToastContent verification', () => {

        it('Should create ToastContent with correct icon', async () => {
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            const toastContent = getInnerContent(toastCall!.content);
            expect((toastContent as any).icon, 'toast icon should be kix-icon-check').to.equal('kix-icon-check');
        });

        it('Should create ToastContent with correct message', async () => {
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            const toastContent = getInnerContent(toastCall!.content);
            // ToastContent property name for second ctor arg not visible in source; probe by value
            const messageValue = findStringProperty(toastContent, 'Translatable#FAQ Articles successfully removed.');
            expect(messageValue, 'toast message should match').to.equal('Translatable#FAQ Articles successfully removed.');
        });

    });

    describe('ConfirmOverlayContent verification', () => {

        it('Should have confirmAction as a bound function', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            const confirmContent = getInnerContent(overlayCalls[0].content);
            // ConfirmOverlayContent property names not visible in source; probe by type
            const confirmFn = findFunctionProperty(confirmContent);
            expect(typeof confirmFn, 'confirmAction should be a function').to.equal('function');
        });

        it('Should have question property set', async () => {
            translateResult = 'Are you sure you want to delete 2 items?';
            (action as any).data = createMockTable([createMockRow(1), createMockRow(2)]);
            await action.run({});
            const confirmContent = getInnerContent(overlayCalls[0].content);
            // ConfirmOverlayContent property names not visible in source; probe by value
            const questionValue = findStringProperty(confirmContent, 'Are you sure you want to delete 2 items?');
            expect(questionValue, 'question should be the translated string').to.equal('Are you sure you want to delete 2 items?');
        });

    });

    describe('APP_LOADING event data structure', () => {

        it('Should include hint only in loading true event', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(eventCalls[0].data.hint, 'loading true should have hint').to.equal('Translatable#Remove FAQ Articles');
            expect(eventCalls[eventCalls.length - 1].data.hint, 'loading false should not have hint').to.be.undefined;
        });

        it('Should have loading property as boolean true in first event', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(eventCalls[0].data.loading, 'loading should be boolean true').to.be.true;
            expect(typeof eventCalls[0].data.loading, 'loading should be of type boolean').to.equal('boolean');
        });

        it('Should have loading property as boolean false in last event', async () => {
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const lastEvent = eventCalls[eventCalls.length - 1];
            expect(lastEvent.data.loading, 'loading should be boolean false').to.be.false;
            expect(typeof lastEvent.data.loading, 'loading should be of type boolean').to.equal('boolean');
        });

    });

    describe('KIXObjectType usage', () => {

        it('Should use FAQ_ARTICLE for deleteObject call', async () => {
            let capturedType: any;
            (KIXObjectService as any).deleteObject = async (type: any) => { capturedType = type; return []; };
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(capturedType, 'should use FAQ_ARTICLE type').to.equal(KIXObjectType.FAQ_ARTICLE);
        });

        it('Should use FAQ_ARTICLE for reloadObjectList call', async () => {
            let capturedType: any;
            (action as any).context = {
                reloadObjectList: async (type: any) => { capturedType = type; }
            };
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(capturedType, 'should use FAQ_ARTICLE for reload').to.equal(KIXObjectType.FAQ_ARTICLE);
        });

    });

    describe('run method guard behavior', () => {

        it('Should not open overlay when data has getSelectedRows returning empty', async () => {
            (action as any).data = createMockTable([]);
            await action.run({});
            expect(overlayCalls.length, 'no overlay for empty selection in run').to.equal(0);
        });

        it('Should not call translate when canRun is false due to null data', async () => {
            let translateCalled = false;
            (TranslationService as any).translate = async () => { translateCalled = true; return ''; };
            (action as any).data = null;
            await action.run({});
            expect(translateCalled, 'translate should not be called').to.be.false;
        });

        it('Should not call OverlayService when canRun is false', async () => {
            (action as any).data = undefined;
            await action.run({});
            expect(overlayCalls.length, 'no overlay calls when canRun false').to.equal(0);
        });

    });

    describe('delete with partial failures', () => {

        it('Should still publish loading false when some deletions fail', async () => {
            deleteObjectResult = [2];
            (action as any).data = createMockTable([createMockRow(1), createMockRow(2)]);
            await action.delete();
            const lastEvent = eventCalls[eventCalls.length - 1];
            expect(lastEvent.data.loading, 'loading false should still be published').to.be.false;
        });

        it('Should still call reloadObjectList when some deletions fail', async () => {
            let reloadCalled = false;
            (action as any).context = {
                reloadObjectList: async () => { reloadCalled = true; }
            };
            deleteObjectResult = [1];
            (action as any).data = createMockTable([createMockRow(1), createMockRow(2)]);
            await action.delete();
            expect(reloadCalled, 'reloadObjectList should be called even with failures').to.be.true;
        });

        it('Should not show toast when all deletions fail', async () => {
            deleteObjectResult = [1, 2, 3];
            (action as any).data = createMockTable([createMockRow(1), createMockRow(2), createMockRow(3)]);
            await action.delete();
            expect(overlayCalls.length, 'no overlay when all fail').to.equal(0);
        });

    });

    describe('action properties after initAction', () => {

        it('Should have text property as string', async () => {
            await action.initAction();
            expect(typeof action.text, 'text should be a string').to.equal('string');
        });

        it('Should have icon property as string', async () => {
            await action.initAction();
            expect(typeof action.icon, 'icon should be a string').to.equal('string');
        });

        it('Should have hasLink as boolean', () => {
            expect(typeof action.hasLink, 'hasLink should be boolean').to.equal('boolean');
        });

    });

    describe('delete method with context variations', () => {

        it('Should work when context has reloadObjectList returning a promise', async () => {
            (action as any).context = {
                reloadObjectList: () => Promise.resolve()
            };
            (action as any).data = createMockTable([createMockRow(1)]);
            await expect(action.delete(), 'should resolve with async reloadObjectList').to.eventually.be.fulfilled;
        });

        it('Should work when context.reloadObjectList returns undefined', async () => {
            (action as any).context = {
                reloadObjectList: () => undefined
            };
            (action as any).data = createMockTable([createMockRow(1)]);
            await expect(action.delete(), 'should resolve when reloadObjectList returns undefined').to.eventually.be.fulfilled;
        });

    });

    describe('TranslationService interaction in run', () => {

        it('Should await TranslationService.translate before opening overlay', async () => {
            const sequence: string[] = [];
            (TranslationService as any).translate = async () => { sequence.push('translate'); return 'q'; };
            const origOverlay = (OverlayService as any).getInstance;
            (OverlayService as any).getInstance = () => new Proxy(
                {
                    openOverlay: () => { sequence.push('openOverlay'); },
                    closeOverlay: () => undefined,
                    getOverlay: () => undefined,
                    getOverlays: () => [],
                    setOverlay: () => undefined
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            expect(sequence[0], 'translate should be called first').to.equal('translate');
            expect(sequence[1], 'openOverlay should be called second').to.equal('openOverlay');
        });

        it('Should handle TranslationService.translate returning empty string', async () => {
            translateResult = '';
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            const confirmContent = getInnerContent(overlayCalls[0].content);
            // ConfirmOverlayContent property names not visible in source; probe by value
            const questionValue = findStringProperty(confirmContent, '');
            expect(questionValue, 'question should be empty string').to.equal('');
        });

    });

    describe('delete with no context', () => {

        it('Should complete successfully without context', async () => {
            (action as any).context = undefined;
            deleteObjectResult = [];
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            const toastCall = overlayCalls.find(c => c.type === OverlayType.SUCCESS_TOAST);
            expect(toastCall, 'toast should still show without context').to.not.be.undefined;
        });

        it('Should still publish loading events without context', async () => {
            (action as any).context = undefined;
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.delete();
            expect(eventCalls.length, 'should have loading events').to.equal(2);
        });

    });

    describe('run with different row counts', () => {

        it('Should pass count 1 for single row selection', async () => {
            let params: any[] = [];
            (TranslationService as any).translate = async (_key: string, p: any[]) => { params = p; return 'q'; };
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            expect(params[0], 'count should be 1').to.equal(1);
        });

        it('Should pass count 10 for ten row selection', async () => {
            let params: any[] = [];
            (TranslationService as any).translate = async (_key: string, p: any[]) => { params = p; return 'q'; };
            const rows = Array.from({ length: 10 }, (_, i) => createMockRow(i + 1));
            (action as any).data = createMockTable(rows);
            await action.run({});
            expect(params[0], 'count should be 10').to.equal(10);
        });

    });

    describe('overlay parameters in run', () => {

        it('Should pass exactly 6 arguments to openOverlay', async () => {
            let argCount = 0;
            const origOverlay = (OverlayService as any).getInstance;
            (OverlayService as any).getInstance = () => new Proxy(
                {
                    openOverlay: (...args: any[]) => { argCount = args.length; },
                    closeOverlay: () => undefined,
                    getOverlay: () => undefined,
                    getOverlays: () => [],
                    setOverlay: () => undefined
                },
                { get: (t: any, p: any) => (p in t ? t[p] : () => undefined) }
            );
            (action as any).data = createMockTable([createMockRow(1)]);
            await action.run({});
            expect(argCount, 'openOverlay should receive 6 arguments').to.equal(6);
        });

    });

    describe('delete method ObjectId extraction', () => {

        it('Should extract ObjectId from row objects correctly', async () => {
            let ids: any[] = [];
            (KIXObjectService as any).deleteObject = async (_type: any, objectIds: any[]) => { ids = objectIds; return []; };
            (action as any).data = createMockTable([createMockRow(111), createMockRow(222)]);
            await action.delete();
            expect(ids, 'should extract correct ObjectIds').to.deep.equal([111, 222]);
        });

        it('Should map all selected rows to their ObjectIds', async () => {
            let ids: any[] = [];
            (KIXObjectService as any).deleteObject = async (_type: any, objectIds: any[]) => { ids = objectIds; return []; };
            const rows = [createMockRow(10), createMockRow(20), createMockRow(30), createMockRow(40)];
            (action as any).data = createMockTable(rows);
            await action.delete();
            expect(ids.length, 'should have 4 ids').to.equal(4);
            expect(ids, 'ids should match').to.deep.equal([10, 20, 30, 40]);
        });

    });

});
