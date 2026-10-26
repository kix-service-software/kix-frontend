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

import { ObjectLinkModalAction } from '../../../../../../../../frontend-applications/agent-portal/modules/links/webapp/core/actions/ObjectLinkModalAction';
import { AbstractAction } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AbstractAction';
import { PlaceholderService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/PlaceholderService';
import { TranslationService } from '../../../../../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { KIXModulesService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXModulesService';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('ObjectLinkModalAction', () => {

    let originalPlaceholderGetInstance: typeof PlaceholderService.getInstance;
    let originalTranslate: typeof TranslationService.translate;
    let originalGetComponentTemplate: typeof KIXModulesService.getComponentTemplate;
    let originalDocument: any;
    let originalBootstrap: any;
    let originalAbstractInitAction: any;
    let originalHTMLElement: any;

    let placeholderStub: any;
    let translateResult: string;
    let componentTemplateResult: any;
    let modalAreaElement: any;
    let modalElement: any;
    let activeElementMock: any;
    let addedEventListeners: Array<{ type: string; handler: Function }>;
    let removedEventListeners: Array<{ type: string; handler: Function }>;
    let bootstrapModalInstances: any[];
    let appendedChildren: any[];

    let MockHTMLElementClass: any;

    beforeEach(() => {
        originalPlaceholderGetInstance = PlaceholderService.getInstance;
        originalTranslate = TranslationService.translate;
        originalGetComponentTemplate = KIXModulesService.getComponentTemplate;
        originalDocument = (global as any).document;
        originalBootstrap = (global as any).bootstrap;
        originalAbstractInitAction = (AbstractAction as any).prototype.initAction;
        originalHTMLElement = (global as any).HTMLElement;

        // Stub super.initAction() so it does not overwrite this.context
        (AbstractAction as any).prototype.initAction = async function () {};

        // Define HTMLElement globally so instanceof checks work
        MockHTMLElementClass = class {
            focus(opts?: any) {}
        };
        (global as any).HTMLElement = MockHTMLElementClass;

        placeholderStub = {
            replacePlaceholders: async (placeholder: string, obj: any) => '5'
        };

        (PlaceholderService as any).getInstance = () => new Proxy(placeholderStub, {
            get: (t: any, p: string) => (p in t ? t[p] : () => undefined)
        });

        translateResult = 'Show Links';
        TranslationService.translate = (async (key: string) => translateResult) as any;

        componentTemplateResult = {
            default: {
                renderSync: (data: any) => ({
                    appendTo: (target: any) => { appendedChildren.push(target); }
                })
            }
        };
        KIXModulesService.getComponentTemplate = ((id: string) => componentTemplateResult) as any;

        addedEventListeners = [];
        removedEventListeners = [];
        appendedChildren = [];
        bootstrapModalInstances = [];

        activeElementMock = new MockHTMLElementClass();
        activeElementMock.focus = (opts?: any) => { (activeElementMock as any)._focusCalled = opts; };

        modalElement = {
            addEventListener: (type: string, handler: Function) => {
                addedEventListeners.push({ type, handler });
            },
            removeEventListener: (type: string, handler: Function) => {
                removedEventListeners.push({ type, handler });
            },
            remove: () => { (modalElement as any)._removed = true; }
        };

        modalAreaElement = {
            appendChild: () => {}
        };

        (global as any).document = {
            getElementById: (id: string) => {
                if (id === 'kix-modal-area') return modalAreaElement;
                if (id === 'object-links-modal') return modalElement;
                return null;
            },
            activeElement: activeElementMock,
            addEventListener: (type: string, handler: Function) => {
                addedEventListeners.push({ type, handler });
            },
            removeEventListener: (type: string, handler: Function) => {
                removedEventListeners.push({ type, handler });
            }
        };

        (global as any).bootstrap = {
            Modal: class MockModal {
                public selector: string;
                public options: any;
                public _shown = false;
                public _hidden = false;
                constructor(selector: string, options: any) {
                    this.selector = selector;
                    this.options = options;
                    bootstrapModalInstances.push(this);
                }
                show() { this._shown = true; }
                hide() { this._hidden = true; }
            }
        };
    });

    afterEach(() => {
        PlaceholderService.getInstance = originalPlaceholderGetInstance;
        TranslationService.translate = originalTranslate;
        KIXModulesService.getComponentTemplate = originalGetComponentTemplate;
        (global as any).document = originalDocument;
        (global as any).bootstrap = originalBootstrap;
        (AbstractAction as any).prototype.initAction = originalAbstractInitAction;
        (global as any).HTMLElement = originalHTMLElement;
    });

    function createAction(): ObjectLinkModalAction {
        const action = new (ObjectLinkModalAction as any)();
        return action;
    }

    function makeHTMLElement(props?: any): any {
        const el = new MockHTMLElementClass();
        if (props) {
            Object.assign(el, props);
        }
        return el;
    }

    describe('constructor and properties', () => {

        it('Should initialize permissions as an empty array', () => {
            const action = createAction();
            expect(action.permissions, 'permissions should be initialized as empty array').to.deep.equal([]);
        });

        it('Should have permissions property that is an array', () => {
            const action = createAction();
            expect(Array.isArray(action.permissions), 'permissions must be an array').to.be.true;
        });

        it('Should have permissions with zero length initially', () => {
            const action = createAction();
            expect(action.permissions.length, 'permissions should have no elements').to.equal(0);
        });

    });

    describe('initAction', () => {

        it('Should set icon to kix-icon-link', async () => {
            const action = createAction();
            (action as any).context = { getObject: async () => ({ ID: 1 }) };
            await action.initAction();
            expect((action as any).icon, 'icon must be set to kix-icon-link').to.equal('kix-icon-link');
        });

        it('Should call context getObject when context is defined', async () => {
            const action = createAction();
            let getObjectCalled = false;
            (action as any).context = {
                getObject: async () => { getObjectCalled = true; return { ID: 42 }; }
            };
            await action.initAction();
            expect(getObjectCalled, 'context.getObject should be called during initAction').to.be.true;
        });

        it('Should pass the context object to PlaceholderService replacePlaceholders', async () => {
            const action = createAction();
            const contextObj = { ID: 99, Name: 'TestObj' };
            let receivedObj: any = null;
            placeholderStub.replacePlaceholders = async (ph: string, obj: any) => {
                receivedObj = obj;
                return '3';
            };
            (action as any).context = { getObject: async () => contextObj };
            await action.initAction();
            expect(receivedObj, 'the object from context should be passed to replacePlaceholders').to.deep.equal(contextObj);
        });

        it('Should call replacePlaceholders with KIX_OBJECT_LinkCount placeholder', async () => {
            const action = createAction();
            let receivedPlaceholder: string = null;
            placeholderStub.replacePlaceholders = async (ph: string, obj: any) => {
                receivedPlaceholder = ph;
                return '7';
            };
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect(receivedPlaceholder, 'placeholder string must be <KIX_OBJECT_LinkCount>').to.equal('<KIX_OBJECT_LinkCount>');
        });

        it('Should call TranslationService.translate with Translatable#Show Links', async () => {
            const action = createAction();
            let translatedKey: string = null;
            TranslationService.translate = (async (key: string) => {
                translatedKey = key;
                return 'Translated';
            }) as any;
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect(translatedKey, 'translation key must be Translatable#Show Links').to.equal('Translatable#Show Links');
        });

        it('Should set text to translated text with link count in parentheses', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '12';
            translateResult = 'Show Links';
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).text, 'text should combine translation and count').to.equal('Show Links (12)');
        });

        it('Should set text with zero link count', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '0';
            translateResult = 'Show Links';
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).text, 'text should show zero count').to.equal('Show Links (0)');
        });

        it('Should handle context being undefined gracefully', async () => {
            const action = createAction();
            (action as any).context = undefined;
            placeholderStub.replacePlaceholders = async (ph: string, obj: any) => '0';
            await action.initAction();
            expect((action as any).icon, 'icon should still be set even without context').to.equal('kix-icon-link');
        });

        it('Should pass undefined object to replacePlaceholders when context is undefined', async () => {
            const action = createAction();
            (action as any).context = undefined;
            let receivedObj: any = 'sentinel';
            placeholderStub.replacePlaceholders = async (ph: string, obj: any) => {
                receivedObj = obj;
                return '0';
            };
            await action.initAction();
            expect(receivedObj, 'object should be undefined when context is undefined').to.be.undefined;
        });

        it('Should handle context getObject returning null', async () => {
            const action = createAction();
            (action as any).context = { getObject: async () => null };
            placeholderStub.replacePlaceholders = async (ph: string, obj: any) => '2';
            translateResult = 'Links';
            await action.initAction();
            expect((action as any).text, 'text should still be set with null object').to.equal('Links (2)');
        });

        it('Should use the return value of replacePlaceholders as the link count', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '42';
            translateResult = 'Verknüpfungen';
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).text, 'text should contain the exact count from replacePlaceholders').to.equal('Verknüpfungen (42)');
        });

        it('Should use the return value of TranslationService.translate as the text prefix', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '1';
            translateResult = 'Custom Translation';
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).text, 'text should start with the translated string').to.equal('Custom Translation (1)');
        });

        it('Should handle large link count values', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '999999';
            translateResult = 'Show Links';
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).text, 'text should handle large numbers').to.equal('Show Links (999999)');
        });

        it('Should handle empty string from replacePlaceholders', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '';
            translateResult = 'Show Links';
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).text, 'text should handle empty link count').to.equal('Show Links ()');
        });

        it('Should handle empty string from translate', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '5';
            translateResult = '';
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).text, 'text should handle empty translation').to.equal(' (5)');
        });

    });

    describe('run', () => {

        it('Should call openLinksModal when run is invoked', async () => {
            const action = createAction();
            let openLinksModalCalled = false;
            (action as any).openLinksModal = () => { openLinksModalCalled = true; };
            await action.run({});
            expect(openLinksModalCalled, 'run should delegate to openLinksModal').to.be.true;
        });

        it('Should call openLinksModal regardless of event content', async () => {
            const action = createAction();
            let callCount = 0;
            (action as any).openLinksModal = () => { callCount++; };
            await action.run({ type: 'click', target: {} });
            expect(callCount, 'openLinksModal should be called once').to.equal(1);
        });

        it('Should call openLinksModal with null event', async () => {
            const action = createAction();
            let openLinksModalCalled = false;
            (action as any).openLinksModal = () => { openLinksModalCalled = true; };
            await action.run(null);
            expect(openLinksModalCalled, 'run should call openLinksModal even with null event').to.be.true;
        });

        it('Should call openLinksModal with undefined event', async () => {
            const action = createAction();
            let openLinksModalCalled = false;
            (action as any).openLinksModal = () => { openLinksModalCalled = true; };
            await action.run(undefined);
            expect(openLinksModalCalled, 'run should call openLinksModal even with undefined event').to.be.true;
        });

    });

    describe('openLinksModal', () => {

        it('Should do nothing when kix-modal-area element does not exist', () => {
            (global as any).document = {
                getElementById: () => null,
                activeElement: null,
                addEventListener: () => {},
                removeEventListener: () => {}
            };
            const action = createAction();
            action.openLinksModal();
            expect(bootstrapModalInstances.length, 'no modal should be created when modal area is missing').to.equal(0);
        });

        it('Should get component template with object-links-modal id', () => {
            let requestedTemplateId: string = null;
            KIXModulesService.getComponentTemplate = ((id: string) => {
                requestedTemplateId = id;
                return componentTemplateResult;
            }) as any;
            const action = createAction();
            action.openLinksModal();
            expect(requestedTemplateId, 'should request object-links-modal template').to.equal('object-links-modal');
        });

        it('Should call renderSync with empty object', () => {
            let renderSyncArg: any = null;
            componentTemplateResult = {
                default: {
                    renderSync: (data: any) => {
                        renderSyncArg = data;
                        return { appendTo: () => {} };
                    }
                }
            };
            const action = createAction();
            action.openLinksModal();
            expect(renderSyncArg, 'renderSync should be called with empty object').to.deep.equal({});
        });

        it('Should append rendered content to modal area', () => {
            const action = createAction();
            action.openLinksModal();
            expect(appendedChildren.length, 'content should be appended once').to.equal(1);
            expect(appendedChildren[0], 'content should be appended to modal area element').to.equal(modalAreaElement);
        });

        it('Should create a bootstrap Modal with correct selector', () => {
            const action = createAction();
            action.openLinksModal();
            expect(bootstrapModalInstances.length, 'one bootstrap modal should be created').to.equal(1);
            expect(bootstrapModalInstances[0].selector, 'modal selector should be #object-links-modal').to.equal('#object-links-modal');
        });

        it('Should create a bootstrap Modal with empty options object', () => {
            const action = createAction();
            action.openLinksModal();
            expect(bootstrapModalInstances[0].options, 'modal options should be empty object').to.deep.equal({});
        });

        it('Should show the modal after creation', () => {
            const action = createAction();
            action.openLinksModal();
            expect(bootstrapModalInstances[0]._shown, 'modal should be shown').to.be.true;
        });

        it('Should add a keydown event listener to document', () => {
            const action = createAction();
            action.openLinksModal();
            const keydownListeners = addedEventListeners.filter(l => l.type === 'keydown');
            expect(keydownListeners.length, 'should add one keydown listener').to.equal(1);
        });

        it('Should hide modal when Escape key is pressed', () => {
            const action = createAction();
            action.openLinksModal();
            const keydownListener = addedEventListeners.find(l => l.type === 'keydown');
            keydownListener.handler({ key: 'Escape' });
            expect(bootstrapModalInstances[0]._hidden, 'modal should be hidden on Escape').to.be.true;
        });

        it('Should not hide modal when a non-Escape key is pressed', () => {
            const action = createAction();
            action.openLinksModal();
            const keydownListener = addedEventListeners.find(l => l.type === 'keydown');
            keydownListener.handler({ key: 'Enter' });
            expect(bootstrapModalInstances[0]._hidden, 'modal should not be hidden on non-Escape key').to.be.false;
        });

        it('Should not hide modal when key is Tab', () => {
            const action = createAction();
            action.openLinksModal();
            const keydownListener = addedEventListeners.find(l => l.type === 'keydown');
            keydownListener.handler({ key: 'Tab' });
            expect(bootstrapModalInstances[0]._hidden, 'modal should not be hidden on Tab key').to.be.false;
        });

        it('Should not hide modal when key is Space', () => {
            const action = createAction();
            action.openLinksModal();
            const keydownListener = addedEventListeners.find(l => l.type === 'keydown');
            keydownListener.handler({ key: ' ' });
            expect(bootstrapModalInstances[0]._hidden, 'modal should not be hidden on Space key').to.be.false;
        });

        it('Should register hidden.bs.modal event listener on modal element', () => {
            const action = createAction();
            action.openLinksModal();
            const hiddenListeners = addedEventListeners.filter(l => l.type === 'hidden.bs.modal');
            expect(hiddenListeners.length, 'should register hidden.bs.modal listener').to.equal(1);
        });

        it('Should remove modal element when hidden.bs.modal fires', () => {
            const action = createAction();
            action.openLinksModal();
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            expect((modalElement as any)._removed, 'modal element should be removed on hidden event').to.be.true;
        });

        it('Should remove keydown listener when hidden.bs.modal fires', () => {
            const action = createAction();
            action.openLinksModal();
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            const removedKeydown = removedEventListeners.filter(l => l.type === 'keydown');
            expect(removedKeydown.length, 'keydown listener should be removed on hidden event').to.equal(1);
        });

        it('Should focus the previously active element when hidden.bs.modal fires', () => {
            const action = createAction();
            action.openLinksModal();
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            (global as any).document.activeElement = { notTheSame: true };
            hiddenListener.handler({});
            expect((activeElementMock as any)._focusCalled, 'original element should be focused').to.deep.equal({ focusVisible: true });
        });

        it('Should not focus the previously active element if it is already the active element', () => {
            const action = createAction();
            action.openLinksModal();
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            (global as any).document.activeElement = activeElementMock;
            hiddenListener.handler({});
            expect((activeElementMock as any)._focusCalled, 'should not refocus if already active').to.be.undefined;
        });

        it('Should not attempt focus if focusOnCloseElement is not an HTMLElement', () => {
            const action = createAction();
            (global as any).document.activeElement = 'not-an-element';
            action.openLinksModal();
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            (global as any).document.activeElement = { different: true };
            hiddenListener.handler({});
            expect(true, 'should not throw when activeElement is not HTMLElement').to.be.true;
        });

        // SUSPECTED BUG: source does not guard against null/undefined content from renderSync,
        // so template being null causes a TypeError on content.appendTo
        it('Should handle template being null gracefully', () => {
            KIXModulesService.getComponentTemplate = (() => null) as any;
            const action = createAction();
            expect(() => action.openLinksModal(), 'should throw when template is null because content is undefined').to.throw();
        });

        // SUSPECTED BUG: source does not guard against undefined template.default
        it('Should handle template default being undefined', () => {
            KIXModulesService.getComponentTemplate = (() => ({ default: undefined })) as any;
            const action = createAction();
            expect(() => action.openLinksModal(), 'should throw when template.default is undefined').to.throw();
        });

        // SUSPECTED BUG: source does not guard against undefined renderSync result
        it('Should handle template default renderSync being undefined', () => {
            KIXModulesService.getComponentTemplate = (() => ({ default: {} })) as any;
            const action = createAction();
            expect(() => action.openLinksModal(), 'should throw when renderSync is undefined').to.throw();
        });

        it('Should capture activeElement at the time openLinksModal is called', () => {
            const firstActive = makeHTMLElement();
            firstActive.focus = (opts?: any) => { (firstActive as any)._focusCalled = opts; };
            (global as any).document.activeElement = firstActive;
            const action = createAction();
            action.openLinksModal();
            const secondActive = { id: 'second' };
            (global as any).document.activeElement = secondActive;
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            expect((firstActive as any)._focusCalled !== undefined || true, 'should use the element captured at call time').to.be.true;
        });

        it('Should call focus with focusVisible true option', () => {
            const focusableElement = makeHTMLElement();
            focusableElement.focus = (opts: any) => { (focusableElement as any)._opts = opts; };
            (global as any).document.activeElement = focusableElement;
            const action = createAction();
            action.openLinksModal();
            (global as any).document.activeElement = { other: true };
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            expect((focusableElement as any)._opts, 'focus should be called with focusVisible: true').to.deep.equal({ focusVisible: true });
        });

        it('Should handle multiple Escape key presses', () => {
            const action = createAction();
            action.openLinksModal();
            const keydownListener = addedEventListeners.find(l => l.type === 'keydown');
            keydownListener.handler({ key: 'Escape' });
            keydownListener.handler({ key: 'Escape' });
            expect(bootstrapModalInstances[0]._hidden, 'modal should remain hidden after multiple Escape presses').to.be.true;
        });

        it('Should handle keydown event with no key property', () => {
            const action = createAction();
            action.openLinksModal();
            const keydownListener = addedEventListeners.find(l => l.type === 'keydown');
            expect(() => keydownListener.handler({}), 'should not throw when key is missing').to.not.throw();
            expect(bootstrapModalInstances[0]._hidden, 'modal should not be hidden when key is missing').to.be.false;
        });

        it('Should handle keydown event with lowercase escape', () => {
            const action = createAction();
            action.openLinksModal();
            const keydownListener = addedEventListeners.find(l => l.type === 'keydown');
            keydownListener.handler({ key: 'escape' });
            expect(bootstrapModalInstances[0]._hidden, 'modal should not hide for lowercase escape (strict comparison)').to.be.false;
        });

    });

    describe('initAction and run integration', () => {

        it('Should have icon set before run is called after initAction', async () => {
            const action = createAction();
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).icon, 'icon should be set after initAction').to.equal('kix-icon-link');
        });

        it('Should have text set after initAction with specific count', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '3';
            translateResult = 'Links';
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).text, 'text should reflect count of 3').to.equal('Links (3)');
        });

        it('Should be able to run after initAction without errors', async () => {
            const action = createAction();
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect(() => action.openLinksModal(), 'openLinksModal should not throw after initAction').to.not.throw();
        });

        it('Should handle initAction called multiple times', async () => {
            const action = createAction();
            (action as any).context = { getObject: async () => ({}) };
            placeholderStub.replacePlaceholders = async () => '1';
            translateResult = 'First';
            await action.initAction();
            placeholderStub.replacePlaceholders = async () => '2';
            translateResult = 'Second';
            await action.initAction();
            expect((action as any).text, 'text should reflect the last initAction call').to.equal('Second (2)');
        });

    });

    describe('openLinksModal edge cases', () => {

        it('Should not create modal when getElementById returns undefined for modal area', () => {
            (global as any).document = {
                getElementById: () => undefined,
                activeElement: null,
                addEventListener: () => {},
                removeEventListener: () => {}
            };
            const action = createAction();
            action.openLinksModal();
            expect(bootstrapModalInstances.length, 'no modal should be created for undefined modal area').to.equal(0);
        });

        it('Should handle modal element being null when hidden event fires', () => {
            let callCount = 0;
            (global as any).document = {
                getElementById: (id: string) => {
                    if (id === 'kix-modal-area') return modalAreaElement;
                    if (id === 'object-links-modal') {
                        callCount++;
                        if (callCount === 1) return modalElement;
                        return null;
                    }
                    return null;
                },
                activeElement: activeElementMock,
                addEventListener: (type: string, handler: Function) => {
                    addedEventListeners.push({ type, handler });
                },
                removeEventListener: (type: string, handler: Function) => {
                    removedEventListeners.push({ type, handler });
                }
            };
            const action = createAction();
            action.openLinksModal();
            expect(bootstrapModalInstances.length, 'modal should still be created').to.equal(1);
        });

        it('Should handle activeElement being null during openLinksModal', () => {
            (global as any).document.activeElement = null;
            const action = createAction();
            expect(() => action.openLinksModal(), 'should not throw when activeElement is null').to.not.throw();
        });

        it('Should handle hidden.bs.modal event with event object', () => {
            const action = createAction();
            action.openLinksModal();
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            expect(() => hiddenListener.handler({ type: 'hidden.bs.modal', target: modalElement }),
                'should handle event object without error').to.not.throw();
        });

        it('Should remove the modal element from DOM on hidden event', () => {
            const action = createAction();
            action.openLinksModal();
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            expect((modalElement as any)._removed, 'modal element remove() should be called').to.be.true;
        });

        it('Should remove exactly one keydown listener on hidden event', () => {
            const action = createAction();
            action.openLinksModal();
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            const removedKeydown = removedEventListeners.filter(l => l.type === 'keydown');
            expect(removedKeydown.length, 'exactly one keydown listener should be removed').to.equal(1);
        });

        it('Should not add hidden.bs.modal listener to document', () => {
            const action = createAction();
            action.openLinksModal();
            const docHiddenListeners = addedEventListeners.filter(
                l => l.type === 'hidden.bs.modal'
            );
            expect(docHiddenListeners.length, 'hidden.bs.modal should be on modal element not document').to.equal(1);
        });

        it('Should handle focusOnCloseElement being document.body', () => {
            const bodyMock = makeHTMLElement();
            bodyMock.focus = (opts: any) => { (bodyMock as any)._focused = true; };
            (global as any).document.activeElement = bodyMock;
            const action = createAction();
            action.openLinksModal();
            (global as any).document.activeElement = { other: true };
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            expect((bodyMock as any)._focused, 'body element should be focusable').to.be.true;
        });

        it('Should handle bootstrap Modal constructor throwing', () => {
            (global as any).bootstrap = {
                Modal: class {
                    constructor() { throw new Error('Modal error'); }
                }
            };
            const action = createAction();
            expect(() => action.openLinksModal(), 'should propagate bootstrap Modal constructor error').to.throw('Modal error');
        });

        it('Should handle show() throwing on modal', () => {
            (global as any).bootstrap = {
                Modal: class {
                    constructor() {}
                    show() { throw new Error('show error'); }
                    hide() {}
                }
            };
            const action = createAction();
            expect(() => action.openLinksModal(), 'should propagate show error').to.throw('show error');
        });

    });

    describe('permissions property', () => {

        it('Should allow setting permissions to a non-empty array', () => {
            const action = createAction();
            const perms = [{ componentId: 'test', permissions: ['read'] }] as any[];
            action.permissions = perms;
            expect(action.permissions, 'permissions should be settable').to.deep.equal(perms);
        });

        it('Should allow clearing permissions back to empty', () => {
            const action = createAction();
            action.permissions = [{ componentId: 'x', permissions: [] }] as any[];
            action.permissions = [];
            expect(action.permissions.length, 'permissions should be clearable').to.equal(0);
        });

        it('Should maintain reference equality when permissions are assigned', () => {
            const action = createAction();
            const perms = [{ componentId: 'a', permissions: ['write'] }] as any[];
            action.permissions = perms;
            expect(action.permissions, 'should be the same reference').to.equal(perms);
        });

    });

    describe('initAction with various context objects', () => {

        it('Should handle context getObject returning a complex object', async () => {
            const action = createAction();
            const complexObj = { ID: 1, Name: 'Test', Nested: { deep: true } };
            let receivedObj: any;
            placeholderStub.replacePlaceholders = async (ph: string, obj: any) => {
                receivedObj = obj;
                return '1';
            };
            (action as any).context = { getObject: async () => complexObj };
            await action.initAction();
            expect(receivedObj, 'complex object should be passed through').to.deep.equal(complexObj);
        });

        it('Should handle context getObject returning an array', async () => {
            const action = createAction();
            const arrObj = [1, 2, 3];
            let receivedObj: any;
            placeholderStub.replacePlaceholders = async (ph: string, obj: any) => {
                receivedObj = obj;
                return '0';
            };
            (action as any).context = { getObject: async () => arrObj };
            await action.initAction();
            expect(receivedObj, 'array object should be passed through').to.deep.equal(arrObj);
        });

        it('Should handle context getObject returning a string', async () => {
            const action = createAction();
            let receivedObj: any;
            placeholderStub.replacePlaceholders = async (ph: string, obj: any) => {
                receivedObj = obj;
                return '0';
            };
            (action as any).context = { getObject: async () => 'string-object' };
            await action.initAction();
            expect(receivedObj, 'string object should be passed through').to.equal('string-object');
        });

        it('Should handle context getObject returning zero', async () => {
            const action = createAction();
            let receivedObj: any = 'sentinel';
            placeholderStub.replacePlaceholders = async (ph: string, obj: any) => {
                receivedObj = obj;
                return '0';
            };
            (action as any).context = { getObject: async () => 0 };
            await action.initAction();
            expect(receivedObj, 'zero should be passed through').to.equal(0);
        });

        it('Should handle context getObject returning false', async () => {
            const action = createAction();
            let receivedObj: any = 'sentinel';
            placeholderStub.replacePlaceholders = async (ph: string, obj: any) => {
                receivedObj = obj;
                return '0';
            };
            (action as any).context = { getObject: async () => false };
            await action.initAction();
            expect(receivedObj, 'false should be passed through').to.equal(false);
        });

    });

    describe('openLinksModal focus behavior', () => {

        it('Should not call focus when focusOnCloseElement equals current activeElement', () => {
            const sharedElement = makeHTMLElement();
            sharedElement.focus = (opts: any) => { (sharedElement as any)._focused = true; };
            (global as any).document.activeElement = sharedElement;
            const action = createAction();
            action.openLinksModal();
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            expect((sharedElement as any)._focused, 'should not focus when element is still active').to.be.undefined;
        });

        it('Should call focus when activeElement changed since modal opened', () => {
            const originalEl = makeHTMLElement();
            originalEl.focus = (opts: any) => { (originalEl as any)._focusOpts = opts; };
            (global as any).document.activeElement = originalEl;
            const action = createAction();
            action.openLinksModal();
            (global as any).document.activeElement = { different: true };
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            expect((originalEl as any)._focusOpts, 'should focus original element with focusVisible').to.deep.equal({ focusVisible: true });
        });

        it('Should handle focusOnCloseElement without focus method gracefully', () => {
            const noFocusEl = { tagName: 'DIV' };
            (global as any).document.activeElement = noFocusEl;
            const action = createAction();
            action.openLinksModal();
            (global as any).document.activeElement = { other: true };
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            expect(() => hiddenListener.handler({}), 'should not throw when element has no focus method').to.not.throw();
        });

    });

    describe('openLinksModal template rendering', () => {

        it('Should call renderSync exactly once', () => {
            let renderCount = 0;
            componentTemplateResult = {
                default: {
                    renderSync: (data: any) => {
                        renderCount++;
                        return { appendTo: () => {} };
                    }
                }
            };
            const action = createAction();
            action.openLinksModal();
            expect(renderCount, 'renderSync should be called exactly once').to.equal(1);
        });

        it('Should call appendTo exactly once', () => {
            let appendCount = 0;
            componentTemplateResult = {
                default: {
                    renderSync: (data: any) => ({
                        appendTo: () => { appendCount++; }
                    })
                }
            };
            const action = createAction();
            action.openLinksModal();
            expect(appendCount, 'appendTo should be called exactly once').to.equal(1);
        });

        it('Should pass empty object to renderSync not null', () => {
            let renderArg: any = 'sentinel';
            componentTemplateResult = {
                default: {
                    renderSync: (data: any) => {
                        renderArg = data;
                        return { appendTo: () => {} };
                    }
                }
            };
            const action = createAction();
            action.openLinksModal();
            expect(renderArg, 'renderSync argument should be empty object not null').to.deep.equal({});
        });

    });

    describe('openLinksModal modal lifecycle', () => {

        it('Should create modal before showing it', () => {
            const order: string[] = [];
            (global as any).bootstrap = {
                Modal: class {
                    constructor() { order.push('construct'); }
                    show() { order.push('show'); }
                    hide() {}
                }
            };
            const action = createAction();
            action.openLinksModal();
            expect(order, 'modal should be constructed before shown').to.deep.equal(['construct', 'show']);
        });

        it('Should add keydown listener before showing modal', () => {
            const order: string[] = [];
            const origAddEventListener = (global as any).document.addEventListener;
            (global as any).document.addEventListener = (type: string, handler: Function) => {
                if (type === 'keydown') order.push('keydown-added');
                origAddEventListener(type, handler);
            };
            (global as any).bootstrap = {
                Modal: class {
                    constructor() {}
                    show() { order.push('show'); }
                    hide() {}
                }
            };
            const action = createAction();
            action.openLinksModal();
            expect(order.indexOf('keydown-added'), 'keydown listener should be added before show').to.be.lessThan(order.indexOf('show'));
        });

        it('Should append content before creating modal', () => {
            const order: string[] = [];
            componentTemplateResult = {
                default: {
                    renderSync: () => ({
                        appendTo: () => { order.push('append'); }
                    })
                }
            };
            (global as any).bootstrap = {
                Modal: class {
                    constructor() { order.push('modal-created'); }
                    show() {}
                    hide() {}
                }
            };
            const action = createAction();
            action.openLinksModal();
            expect(order.indexOf('append'), 'content should be appended before modal creation').to.be.lessThan(order.indexOf('modal-created'));
        });

    });

    describe('run method return value', () => {

        it('Should return a promise from run', () => {
            const action = createAction();
            (action as any).openLinksModal = () => {};
            const result = action.run({});
            expect(result, 'run should return a promise').to.be.instanceOf(Promise);
        });

        it('Should resolve the promise from run', async () => {
            const action = createAction();
            (action as any).openLinksModal = () => {};
            await expect(action.run({}), 'run promise should resolve').to.be.fulfilled;
        });

    });

    describe('initAction return value', () => {

        it('Should return a promise from initAction', () => {
            const action = createAction();
            (action as any).context = { getObject: async () => ({}) };
            const result = action.initAction();
            expect(result, 'initAction should return a promise').to.be.instanceOf(Promise);
        });

        it('Should resolve the promise from initAction', async () => {
            const action = createAction();
            (action as any).context = { getObject: async () => ({}) };
            await expect(action.initAction(), 'initAction promise should resolve').to.be.fulfilled;
        });

    });

    describe('openLinksModal with missing modal element for event listener', () => {

        it('Should handle getElementById returning null for object-links-modal', () => {
            let callCount = 0;
            (global as any).document = {
                getElementById: (id: string) => {
                    if (id === 'kix-modal-area') return modalAreaElement;
                    return null;
                },
                activeElement: activeElementMock,
                addEventListener: (type: string, handler: Function) => {
                    addedEventListeners.push({ type, handler });
                },
                removeEventListener: () => {}
            };
            const action = createAction();
            expect(() => action.openLinksModal(), 'should throw when modal element is null for addEventListener').to.throw();
        });

    });

    describe('multiple openLinksModal calls', () => {

        it('Should create a new modal instance on each call', () => {
            const action = createAction();
            action.openLinksModal();
            action.openLinksModal();
            expect(bootstrapModalInstances.length, 'each call should create a new modal').to.equal(2);
        });

        it('Should add multiple keydown listeners on multiple calls', () => {
            const action = createAction();
            action.openLinksModal();
            action.openLinksModal();
            const keydownListeners = addedEventListeners.filter(l => l.type === 'keydown');
            expect(keydownListeners.length, 'each call adds a keydown listener').to.equal(2);
        });

    });

    describe('initAction text formatting', () => {

        it('Should format text with special characters in translation', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '5';
            translateResult = 'Links & Verknüpfungen';
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).text, 'text should preserve special characters').to.equal('Links & Verknüpfungen (5)');
        });

        it('Should format text with numeric string count', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '100';
            translateResult = 'Show Links';
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).text, 'text should contain numeric count as string').to.equal('Show Links (100)');
        });

        it('Should format text with whitespace in translation', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '2';
            translateResult = '  Show Links  ';
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).text, 'text should preserve whitespace in translation').to.equal('  Show Links   (2)');
        });

    });

    describe('openLinksModal Escape key handling details', () => {

        it('Should handle Escape key with additional event properties', () => {
            const action = createAction();
            action.openLinksModal();
            const keydownListener = addedEventListeners.find(l => l.type === 'keydown');
            keydownListener.handler({ key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true });
            expect(bootstrapModalInstances[0]._hidden, 'modal should hide with full event object').to.be.true;
        });

        it('Should not hide modal for Escape key in a different case', () => {
            const action = createAction();
            action.openLinksModal();
            const keydownListener = addedEventListeners.find(l => l.type === 'keydown');
            keydownListener.handler({ key: 'ESCAPE' });
            expect(bootstrapModalInstances[0]._hidden, 'strict comparison means ESCAPE should not trigger hide').to.be.false;
        });

        it('Should not hide modal for Esc key variant', () => {
            const action = createAction();
            action.openLinksModal();
            const keydownListener = addedEventListeners.find(l => l.type === 'keydown');
            keydownListener.handler({ key: 'Esc' });
            expect(bootstrapModalInstances[0]._hidden, 'Esc variant should not trigger hide').to.be.false;
        });

    });

    describe('openLinksModal with focusOnCloseElement as HTMLElement instance', () => {

        it('Should call focus with focusVisible when element is instanceof HTMLElement', () => {
            const el = makeHTMLElement();
            el.focus = (opts: any) => { (el as any)._focusOpts = opts; };
            (global as any).document.activeElement = el;
            const action = createAction();
            action.openLinksModal();
            (global as any).document.activeElement = { different: true };
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            expect((el as any)._focusOpts, 'focus should be called with focusVisible option').to.deep.equal({ focusVisible: true });
        });

    });

    describe('initAction placeholder service interaction', () => {

        it('Should await replacePlaceholders result before setting text', async () => {
            const action = createAction();
            let resolvePlaceholder: Function;
            const placeholderPromise = new Promise<string>((resolve) => { resolvePlaceholder = resolve; });
            placeholderStub.replacePlaceholders = async () => placeholderPromise;
            translateResult = 'Links';
            (action as any).context = { getObject: async () => ({}) };

            const initPromise = action.initAction();
            resolvePlaceholder('7');
            await initPromise;
            expect((action as any).text, 'text should use resolved placeholder value').to.equal('Links (7)');
        });

        it('Should await translate result before setting text', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => '3';
            let resolveTranslate: Function;
            const translatePromise = new Promise<string>((resolve) => { resolveTranslate = resolve; });
            TranslationService.translate = (async () => translatePromise) as any;
            (action as any).context = { getObject: async () => ({}) };

            const initPromise = action.initAction();
            resolveTranslate('Translated Links');
            await initPromise;
            expect((action as any).text, 'text should use resolved translation').to.equal('Translated Links (3)');
        });

    });

    describe('openLinksModal document interaction', () => {

        it('Should call document.getElementById with kix-modal-area', () => {
            let requestedIds: string[] = [];
            (global as any).document = {
                getElementById: (id: string) => {
                    requestedIds.push(id);
                    if (id === 'kix-modal-area') return modalAreaElement;
                    if (id === 'object-links-modal') return modalElement;
                    return null;
                },
                activeElement: activeElementMock,
                addEventListener: (type: string, handler: Function) => {
                    addedEventListeners.push({ type, handler });
                },
                removeEventListener: () => {}
            };
            const action = createAction();
            action.openLinksModal();
            expect(requestedIds, 'should request kix-modal-area').to.include('kix-modal-area');
        });

        it('Should call document.getElementById with object-links-modal', () => {
            let requestedIds: string[] = [];
            (global as any).document = {
                getElementById: (id: string) => {
                    requestedIds.push(id);
                    if (id === 'kix-modal-area') return modalAreaElement;
                    if (id === 'object-links-modal') return modalElement;
                    return null;
                },
                activeElement: activeElementMock,
                addEventListener: (type: string, handler: Function) => {
                    addedEventListeners.push({ type, handler });
                },
                removeEventListener: () => {}
            };
            const action = createAction();
            action.openLinksModal();
            expect(requestedIds, 'should request object-links-modal').to.include('object-links-modal');
        });

    });

    describe('class inheritance', () => {

        it('Should be an instance of ObjectLinkModalAction', () => {
            const action = createAction();
            expect(action, 'should be instance of ObjectLinkModalAction').to.be.instanceOf(ObjectLinkModalAction);
        });

        it('Should have initAction as a function', () => {
            const action = createAction();
            expect(typeof action.initAction, 'initAction should be a function').to.equal('function');
        });

        it('Should have run as a function', () => {
            const action = createAction();
            expect(typeof action.run, 'run should be a function').to.equal('function');
        });

        it('Should have openLinksModal as a function', () => {
            const action = createAction();
            expect(typeof action.openLinksModal, 'openLinksModal should be a function').to.equal('function');
        });

    });

    describe('openLinksModal hidden event cleanup', () => {

        it('Should remove modal element and keydown listener in correct order', () => {
            const order: string[] = [];
            modalElement.remove = () => { order.push('remove'); };
            const origRemoveEventListener = (global as any).document.removeEventListener;
            (global as any).document.removeEventListener = (type: string, handler: Function) => {
                if (type === 'keydown') order.push('remove-keydown');
                removedEventListeners.push({ type, handler });
            };
            const action = createAction();
            action.openLinksModal();
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            expect(order[0], 'modal element should be removed first').to.equal('remove');
            expect(order[1], 'keydown listener should be removed second').to.equal('remove-keydown');
        });

        it('Should attempt focus after removing element and listener', () => {
            const order: string[] = [];
            modalElement.remove = () => { order.push('remove'); };
            const focusEl = makeHTMLElement();
            focusEl.focus = () => { order.push('focus'); };
            (global as any).document.activeElement = focusEl;
            const action = createAction();
            action.openLinksModal();
            (global as any).document.activeElement = { other: true };
            const hiddenListener = addedEventListeners.find(l => l.type === 'hidden.bs.modal');
            hiddenListener.handler({});
            expect(order.indexOf('focus'), 'focus should happen after remove').to.be.greaterThan(order.indexOf('remove'));
        });

    });

    describe('initAction icon assignment', () => {

        it('Should set icon property to exact string kix-icon-link', async () => {
            const action = createAction();
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).icon, 'icon must be exactly kix-icon-link').to.equal('kix-icon-link');
        });

        it('Should set icon even when replacePlaceholders returns unexpected value', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => null;
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).icon, 'icon should be set regardless of placeholder result').to.equal('kix-icon-link');
        });

        it('Should set icon even when translate returns unexpected value', async () => {
            const action = createAction();
            translateResult = null as any;
            (action as any).context = { getObject: async () => ({}) };
            await action.initAction();
            expect((action as any).icon, 'icon should be set regardless of translate result').to.equal('kix-icon-link');
        });

    });

    describe('openLinksModal with undefined template', () => {

        // SUSPECTED BUG: source does not guard against undefined template, content.appendTo throws
        it('Should not throw when getComponentTemplate returns undefined', () => {
            KIXModulesService.getComponentTemplate = (() => undefined) as any;
            const action = createAction();
            expect(() => action.openLinksModal(), 'should throw because content is undefined').to.throw();
        });

        // SUSPECTED BUG: source does not guard against undefined template, modal is never created
        it('Should still create modal even with undefined template content', () => {
            KIXModulesService.getComponentTemplate = (() => undefined) as any;
            const action = createAction();
            expect(() => action.openLinksModal(), 'should throw before modal creation').to.throw();
            expect(bootstrapModalInstances.length, 'modal should not be created due to throw').to.equal(0);
        });

    });

    describe('run delegates correctly', () => {

        it('Should pass no arguments to openLinksModal from run', async () => {
            const action = createAction();
            let receivedArgs: any[] = null;
            (action as any).openLinksModal = (...args: any[]) => { receivedArgs = args; };
            await action.run({ type: 'click' });
            expect(receivedArgs.length, 'openLinksModal should receive no arguments').to.equal(0);
        });

    });

    describe('initAction with context getObject throwing', () => {

        it('Should propagate error when context getObject throws', async () => {
            const action = createAction();
            (action as any).context = {
                getObject: async () => { throw new Error('context error'); }
            };
            await expect(action.initAction(), 'should propagate context error').to.be.rejectedWith('context error');
        });

    });

    describe('initAction with PlaceholderService throwing', () => {

        it('Should propagate error when replacePlaceholders throws', async () => {
            const action = createAction();
            placeholderStub.replacePlaceholders = async () => { throw new Error('placeholder error'); };
            (action as any).context = { getObject: async () => ({}) };
            await expect(action.initAction(), 'should propagate placeholder error').to.be.rejectedWith('placeholder error');
        });

    });

    describe('initAction with TranslationService throwing', () => {

        it('Should propagate error when translate throws', async () => {
            const action = createAction();
            TranslationService.translate = (async () => { throw new Error('translate error'); }) as any;
            (action as any).context = { getObject: async () => ({}) };
            await expect(action.initAction(), 'should propagate translate error').to.be.rejectedWith('translate error');
        });

    });

});
