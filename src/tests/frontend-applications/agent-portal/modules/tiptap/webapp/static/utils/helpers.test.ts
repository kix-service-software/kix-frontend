/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

/* tslint:disable */

/**
 * KIX-17673 regression guard.
 *
 * NOTE: these unit tests only assert which chain commands are invoked (and
 * that focus() is NOT invoked). They do NOT prove the resulting focus / caret /
 * scroll behaviour in the rendered Agent Portal, because the stub editor does
 * not implement the real delayedFocus() / view.focus() semantics of tiptap
 * v3.19.0 and this repo has no browser/E2E test framework.
 *
 * The actual behaviour must additionally be verified manually in the Agent
 * Portal (tiptap configured as default editor):
 *   - ticket creation using a long template with a channel field near the
 *     bottom -> scroll position stays at the beginning of the template AND the
 *     caret does NOT jump into the editor (keyboard users can start at the top)
 *   - FAQ creation -> focus stays at the top of the page, not in the editor
 *   - job with "create Article" -> focus stays at the top of the page
 *   - regression: typing into an empty paragraph still picks up the stored
 *     font family / font size / bold defaults
 */

import * as chai from 'chai';
import {
    DOMParser as ProseMirrorDOMParser,
    Schema,
    Slice,
} from '@tiptap/pm/model';
import { EditorState, Selection, TextSelection } from '@tiptap/pm/state';
import type { Transaction } from '@tiptap/pm/state';
import { JSDOM } from 'jsdom';

import {
    applyDefaultsIntoEmptyBlock,
    applyLastUsedMarks,
    findTextmoduleSuggestionMatch,
    insertTextmoduleAfterHardBreak,
} from '../../../../../../../../frontend-applications/agent-portal/modules/tiptap/webapp/static/utils/helpers';

const expect = chai.expect;

interface RecordedFocusCall {
    position: unknown;
    options: unknown;
}

interface RecordedMarkCall {
    command: string;
    args: unknown[];
}

interface EditorStub {
    ed: any;
    focusCalls: RecordedFocusCall[];
    markCalls: RecordedMarkCall[];
    runCount: () => number;
}

/**
 * Returns a view stub whose domAtPos() resolves to nothing, so
 * isSelectionInsideQuotedContent() reports false without needing a DOM
 * implementation in the unit test runtime.
 */
function createPlainViewStub(): any {
    return {
        domAtPos: (): null => null,
    };
}

/**
 * Returns a view stub that makes isSelectionInsideQuotedContent() report true
 * by resolving the selection into a blockquote ancestor.
 */
function createQuotedViewStub(): any {
    return {
        domAtPos: (): any => ({
            node: {
                nodeType: 1,
                parentElement: {
                    closest: (selector: string): unknown =>
                        selector.indexOf('blockquote') !== -1 ? { tagName: 'BLOCKQUOTE' } : null,
                },
            },
        }),
    };
}

function createEditorStub(config: {
    isEmptyTextblock?: boolean;
    isTextblock?: boolean;
    quotedSelection?: boolean;
    storage?: Record<string, unknown>;
}): EditorStub {
    const isTextblock = config.isTextblock !== false;
    const contentSize = config.isEmptyTextblock ? 0 : 7;

    const focusCalls: RecordedFocusCall[] = [];
    const markCalls: RecordedMarkCall[] = [];
    let runs = 0;

    const chain: any = {
        focus(position?: unknown, options?: unknown): any {
            focusCalls.push({ position, options });
            return chain;
        },
        setFontFamily(...args: unknown[]): any {
            markCalls.push({ command: 'setFontFamily', args });
            return chain;
        },
        setFontSize(...args: unknown[]): any {
            markCalls.push({ command: 'setFontSize', args });
            return chain;
        },
        setColor(...args: unknown[]): any {
            markCalls.push({ command: 'setColor', args });
            return chain;
        },
        setMark(...args: unknown[]): any {
            markCalls.push({ command: 'setMark', args });
            return chain;
        },
        run(): boolean {
            runs++;
            return true;
        },
    };

    const ed: any = {
        state: {
            selection: {
                from: 1,
                to: 1,
                $from: {
                    parent: {
                        isTextblock,
                        content: { size: contentSize },
                    },
                },
            },
        },
        view: config.quotedSelection ? createQuotedViewStub() : createPlainViewStub(),
        storage: Object.assign({}, config.storage),
        chain: (): any => chain,
    };

    return {
        ed,
        focusCalls,
        markCalls,
        runCount: (): number => runs,
    };
}

describe('Agent Portal / Modules / Tiptap / helpers', () => {

    describe('findTextmoduleSuggestionMatch (KIX-17741)', () => {

        const schema = new Schema({
            nodes: {
                doc: { content: 'block+' },
                paragraph: {
                    content: 'inline*',
                    group: 'block',
                },
                text: { group: 'inline' },
                hardBreak: {
                    inline: true,
                    group: 'inline',
                    selectable: false,
                },
                inlineAtom: {
                    inline: true,
                    group: 'inline',
                    atom: true,
                },
            },
        });

        function findMatch(...parts: string[]): ReturnType<typeof findTextmoduleSuggestionMatch> {
            return findMatchWithTrigger('::', ...parts);
        }

        function findMatchWithTrigger(char: string, ...parts: string[]): ReturnType<typeof findTextmoduleSuggestionMatch> {
            const content = parts.map((part) => {
                if (part === '\n') {
                    return schema.node('hardBreak');
                }

                if (part === '\uFFFC') {
                    return schema.node('inlineAtom');
                }

                return schema.text(part);
            });

            const paragraph = schema.node('paragraph', null, content);
            const doc = schema.node('doc', null, [paragraph]);

            return findTextmoduleSuggestionMatch({
                char,
                $position: doc.resolve(1 + paragraph.content.size),
            });
        }

        it('Should match the trigger at the beginning of a paragraph', () => {
            expect(findMatch('::')).to.deep.equal({
                range: { from: 1, to: 3 },
                query: '',
                text: '::',
            });
        });

        it('Should match the trigger after whitespace', () => {
            expect(findMatch('Hello ::')).to.deep.equal({
                range: { from: 7, to: 9 },
                query: '',
                text: '::',
            });
        });

        it('Should match the trigger after a hard break', () => {
            expect(findMatch('Hello', '\n', '::')).to.deep.equal({
                range: { from: 7, to: 9 },
                query: '',
                text: '::',
            });
        });

        it('Should match the trigger after multiple hard breaks', () => {
            expect(findMatch('Hello', '\n', '\n', '\n', '::')).to.deep.equal({
                range: { from: 9, to: 11 },
                query: '',
                text: '::',
            });
        });

        it('Should extract the query after a hard break', () => {
            expect(findMatch('Hello', '\n', '::search')).to.deep.equal({
                range: { from: 7, to: 15 },
                query: 'search',
                text: '::search',
            });
        });

        it('Should not match the trigger directly after text', () => {
            expect(findMatch('Hello::')).to.equal(null);
        });

        it('Should not match a single colon', () => {
            expect(findMatch(':')).to.equal(null);
        });

        it('Should not match a trigger split by a hard break', () => {
            expect(findMatch(':', '\n', ':')).to.equal(null);
        });

        it('Should match the trigger after an inline atom followed by whitespace', () => {
            expect(findMatch('A', '\uFFFC', ' ::')).to.deep.equal({
                range: { from: 4, to: 6 },
                query: '',
                text: '::',
            });
        });

        it('Should not match the trigger directly after an inline atom', () => {
            expect(findMatch('A', '\uFFFC', '::')).to.equal(null);
        });

        it('Should not match a query spanning an inline atom', () => {
            expect(findMatch('::sea', '\uFFFC', 'rch')).to.equal(null);
        });

        it('Should not match a trigger split by an inline atom', () => {
            expect(findMatch(':', '\uFFFC', ':')).to.equal(null);
        });

        it('Should match the trigger after a hard break and non-breaking space', () => {
            expect(findMatch('x', '\n', '\u00a0::')).to.deep.equal({
                range: { from: 4, to: 6 },
                query: '',
                text: '::',
            });
        });

        it('Should not match in an empty paragraph', () => {
            expect(findMatch()).to.equal(null);
        });

        it('Should not match when the trigger is empty', () => {
            expect(findMatchWithTrigger('', '::')).to.equal(null);
        });

        it('Should not match when the cursor parent is not a textblock', () => {
            const paragraph = schema.node('paragraph');
            const doc = schema.node('doc', null, [paragraph]);

            expect(findTextmoduleSuggestionMatch({
                char: '::',
                $position: doc.resolve(0),
            })).to.equal(null);
        });

        it('Should escape regex metacharacters in the trigger', () => {
            expect(findMatchWithTrigger('*x', 'a *xy')).to.deep.equal({
                range: { from: 3, to: 6 },
                query: 'y',
                text: '*xy',
            });
        });

        it('Should match the trigger between existing content after a hard break', () => {
            const paragraph = schema.node('paragraph', null, [
                schema.text('Hello'),
                schema.node('hardBreak'),
                schema.text('::search'),
                schema.node('hardBreak'),
                schema.text('Signature'),
            ]);

            const doc = schema.node('doc', null, [paragraph]);

            expect(findTextmoduleSuggestionMatch({
                char: '::',
                $position: doc.resolve(15),
            })).to.deep.equal({
                range: { from: 7, to: 15 },
                query: 'search',
                text: '::search',
            });
        });

    });

    describe('insertTextmoduleAfterHardBreak (KIX-17741)', () => {

        const dependencies = {
            ProseMirrorDOMParser,
            Slice,
            Selection,
        };

        const schema = new Schema({
            nodes: {
                doc: { content: 'block+' },
                paragraph: {
                    content: 'inline*',
                    group: 'block',
                    attrs: {
                        textAlign: { default: null },
                        style: { default: null },
                    },
                    parseDOM: [{
                        tag: 'p',
                        getAttrs: (element: HTMLElement) => ({
                            textAlign: element.style.textAlign || null,
                            style: (element.getAttribute('style') || '')
                                .split(';')
                                .map((style) => style.trim())
                                .filter((style) =>
                                    style && !/^text-align\s*:/i.test(style)
                                )
                                .join('; ') || null,
                        }),
                    }],
                },
                text: {
                    group: 'inline',
                },
                hardBreak: {
                    inline: true,
                    group: 'inline',
                    selectable: false,
                    parseDOM: [{ tag: 'br' }],
                },
            },
            marks: {
                bold: {
                    parseDOM: [{ tag: 'strong' }, { tag: 'b' }],
                },
                textStyle: {
                    attrs: {
                        color: { default: '' },
                        fontFamily: { default: null },
                        fontSize: { default: null },
                    },
                    parseDOM: [{
                        tag: 'span[style]',
                        getAttrs: (element: HTMLElement) => ({
                            color: element.style.color || '',
                            fontFamily: element.style.fontFamily || null,
                            fontSize: element.style.fontSize
                                .replace(/px$/i, '') || null,
                        }),
                    }],
                },
            },
        });

        let dom: JSDOM;
        let originalDocument: PropertyDescriptor | undefined;

        beforeEach(() => {
            originalDocument = Object.getOwnPropertyDescriptor(
                globalThis,
                'document',
            );

            dom = new JSDOM('');

            Object.defineProperty(globalThis, 'document', {
                configurable: true,
                writable: true,
                value: dom.window.document,
            });
        });

        afterEach(() => {
            dom.window.close();

            if (originalDocument) {
                Object.defineProperty(
                    globalThis,
                    'document',
                    originalDocument,
                );
            } else {
                Reflect.deleteProperty(globalThis, 'document');
            }
        });

        function createTransaction(
            parts: string[],
            position: number,
        ): Transaction {
            const content = parts.map((part) =>
                part === '\n'
                    ? schema.node('hardBreak')
                    : schema.text(part)
            );

            const paragraph = schema.node('paragraph', null, content);
            const doc = schema.node('doc', null, [paragraph]);

            return EditorState.create({
                schema,
                doc,
                selection: TextSelection.create(doc, position),
            }).tr;
        }

        it('Should insert a text module after a hard break without creating another paragraph', () => {
            const tr = createTransaction(['Hello', '\n', '::'], 9);

            tr.deleteRange(7, 9);
            tr.setStoredMarks(null);

            expect(
                insertTextmoduleAfterHardBreak(tr, '<p>Module</p>', 7, dependencies),
            ).to.equal(true);

            expect(tr.doc.toString()).to.equal(
                'doc(paragraph("Hello", hardBreak, "Module"))',
            );

            expect(tr.doc.childCount).to.equal(1);
            expect(tr.selection.from).to.equal(13);
            expect(tr.selection.empty).to.equal(true);
        });

        it('Should preserve multiple existing hard breaks', () => {
            const tr = createTransaction(
                ['Hello', '\n', '\n', '\n'],
                9,
            );

            expect(
                insertTextmoduleAfterHardBreak(tr, '<p>Module</p>', 9, dependencies),
            ).to.equal(true);

            expect(tr.doc.toString()).to.equal(
                'doc(paragraph("Hello", hardBreak, hardBreak, hardBreak, "Module"))',
            );

            expect(tr.doc.childCount).to.equal(1);
        });

        it('Should preserve existing content after the insertion position', () => {
            const tr = createTransaction(
                ['Hello', '\n', '\n', 'Signature'],
                7,
            );

            expect(
                insertTextmoduleAfterHardBreak(tr, '<p>Module</p>', 7, dependencies),
            ).to.equal(true);

            expect(tr.doc.toString()).to.equal(
                'doc(paragraph("Hello", hardBreak, "Module", hardBreak, "Signature"))',
            );

            expect(tr.selection.from).to.equal(13);
            expect(tr.selection.empty).to.equal(true);
        });

        it('Should preserve inline formatting and intentional paragraphs', () => {
            const tr = createTransaction(['Hello', '\n'], 7);

            expect(
                insertTextmoduleAfterHardBreak(
                    tr,
                    '<p><strong>First</strong></p><p>Second</p>',
                    7,
                    dependencies,
                ),
            ).to.equal(true);

            expect(tr.doc.toString()).to.equal(
                'doc(paragraph("Hello", hardBreak, bold("First")), paragraph("Second"))',
            );

            expect(tr.doc.childCount).to.equal(2);
        });

        it('Should not modify the transaction when no hard break precedes the insertion', () => {
            const tr = createTransaction(['Hello'], 6);
            const originalDoc = tr.doc;

            expect(
                insertTextmoduleAfterHardBreak(tr, '<p>Module</p>', 6, dependencies),
            ).to.equal(false);

            expect(tr.doc.eq(originalDoc)).to.equal(true);
            expect(tr.steps.length).to.equal(0);
            expect(tr.selection.from).to.equal(6);
        });

        it('Should not merge incompatible paragraph formatting', () => {
            const tr = createTransaction(['Hello', '\n'], 7);
            const originalDoc = tr.doc;

            expect(
                insertTextmoduleAfterHardBreak(
                    tr,
                    '<p style="text-align: center">Module</p>',
                    7,
                    dependencies,
                ),
            ).to.equal(false);

            expect(tr.doc.eq(originalDoc)).to.equal(true);
            expect(tr.steps.length).to.equal(0);
            expect(tr.selection.from).to.equal(7);
        });

        it('Should merge redundant paragraph typography after a hard break', () => {
            const tr = createTransaction(['Hello', '\n'], 7);

            const html =
                '<p style="font-family:Arial; font-size:12px">' +
                '<span style="font-family:Arial; font-size:12px">' +
                'Module</span></p>';

            expect(
                insertTextmoduleAfterHardBreak(
                    tr, html, 7, dependencies,
                ),
            ).to.equal(true);

            expect(tr.doc.childCount).to.equal(1);
            expect(tr.doc.firstChild.attrs.style).to.equal(null);
            expect(tr.doc.firstChild.textContent).to.equal('HelloModule');

            const inserted = tr.doc.firstChild.lastChild;

            expect(inserted.marks[0].attrs.fontFamily).to.equal('Arial');
            expect(inserted.marks[0].attrs.fontSize).to.equal('12');
        });

        it('Should merge the first paragraph of a styled multiline KIX text module', () => {
            const tr = createTransaction(['Hello', '\n'], 7);

            const firstText =
                '\n\n+++ Textbaustein Asset-Platzhalter +++\n\n';

            const html =
                '<p style="font-family:Arial; font-size:12px">' +
                '<span style="font-family:Arial; font-size:12px">' +
                firstText +
                '</span></p>' +
                '<p style="font-family:Arial; font-size:12px">' +
                '<span style="font-family:Arial; font-size:12px">' +
                'KIX_TICKET_DynamicField_AffectAsset_Object_0_SectionGeneral_0_Criticality_0: ' +
                '</span></p>';

            expect(
                insertTextmoduleAfterHardBreak(
                    tr, html, 7, dependencies,
                ),
            ).to.equal(true);

            expect(tr.doc.childCount).to.equal(2);

            expect(tr.doc.child(0).child(1).type.name)
                .to.equal('hardBreak');

            expect(tr.doc.child(0).lastChild.text)
                .to.equal(firstText);

            expect(tr.doc.child(1).attrs.style)
                .to.equal('font-family:Arial; font-size:12px');

            expect(tr.doc.child(1).textContent).to.equal(
                'KIX_TICKET_DynamicField_AffectAsset_Object_0_SectionGeneral_0_Criticality_0: ',
            );
        });

        it('Should not merge paragraph typography missing from inline marks', () => {
            const tr = createTransaction(['Hello', '\n'], 7);
            const originalDoc = tr.doc;

            const html =
                '<p style="font-family:Arial; font-size:12px">' +
                'Module</p>';

            expect(
                insertTextmoduleAfterHardBreak(
                    tr, html, 7, dependencies,
                ),
            ).to.equal(false);

            expect(tr.doc.eq(originalDoc)).to.equal(true);
            expect(tr.steps.length).to.equal(0);
        });

        it('Should not merge incompatible inline font sizes', () => {
            const tr = createTransaction(['Hello', '\n'], 7);
            const originalDoc = tr.doc;

            const html =
                '<p style="font-family:Arial; font-size:12px">' +
                '<span style="font-family:Arial; font-size:16px">' +
                'Module</span></p>';

            expect(
                insertTextmoduleAfterHardBreak(
                    tr, html, 7, dependencies,
                ),
            ).to.equal(false);

            expect(tr.doc.eq(originalDoc)).to.equal(true);
            expect(tr.steps.length).to.equal(0);
        });

        it('Should not discard additional paragraph background styling', () => {
            const tr = createTransaction(['Hello', '\n'], 7);
            const originalDoc = tr.doc;

            const html =
                '<p style="font-family:Arial; font-size:12px; background-color:yellow">' +
                '<span style="font-family:Arial; font-size:12px">' +
                'Module</span></p>';

            expect(
                insertTextmoduleAfterHardBreak(
                    tr, html, 7, dependencies,
                ),
            ).to.equal(false);

            expect(tr.doc.eq(originalDoc)).to.equal(true);
            expect(tr.steps.length).to.equal(0);
        });

        it('Should preserve paragraph alignment despite redundant typography', () => {
            const tr = createTransaction(['Hello', '\n'], 7);
            const originalDoc = tr.doc;

            const html =
                '<p style="font-family:Arial; font-size:12px; text-align:center">' +
                '<span style="font-family:Arial; font-size:12px">' +
                'Module</span></p>';

            expect(
                insertTextmoduleAfterHardBreak(
                    tr, html, 7, dependencies,
                ),
            ).to.equal(false);

            expect(tr.doc.eq(originalDoc)).to.equal(true);
            expect(tr.steps.length).to.equal(0);
        });

    });

    describe('applyDefaultsIntoEmptyBlock', () => {

        it('Should NOT focus the editor when applying defaults (KIX-17673)', () => {
            // The editor must not steal focus on mount: other form fields may
            // precede it, and keyboard users must be able to start at the top.
            // tiptap's focus() always calls view.focus(), so it must not be
            // part of this chain at all.
            const stub = createEditorStub({ isEmptyTextblock: true });

            applyDefaultsIntoEmptyBlock(stub.ed);

            expect(
                stub.focusCalls.length,
                'focus() must not be called, otherwise the caret is pulled into the editor on form open'
            ).to.equal(0);
            expect(stub.runCount(), 'the chain is still executed so the stored marks take effect').to.equal(1);
        });

        it('Should run the chain once even when no typography defaults are stored', () => {
            const stub = createEditorStub({ isEmptyTextblock: true });

            applyDefaultsIntoEmptyBlock(stub.ed);

            expect(stub.markCalls.length, 'no marks are applied when the editor storage is empty').to.equal(0);
            expect(stub.runCount(), 'the chain is still executed so the defaults take effect').to.equal(1);
        });

        it('Should still apply the stored typography defaults into the empty block', () => {
            const stub = createEditorStub({
                isEmptyTextblock: true,
                storage: {
                    lastFontFamily: 'Verdana',
                    lastFontSize: '14',
                    lastBold: true,
                },
            });

            applyDefaultsIntoEmptyBlock(stub.ed);

            expect(
                stub.markCalls.map((call: RecordedMarkCall): string => `${call.command}:${String(call.args[0])}`),
                'stored font family, font size and bold mark are applied in order as stored marks'
            ).to.deep.equal(['setFontFamily:Verdana', 'setFontSize:14', 'setMark:bold']);
            expect(stub.focusCalls.length, 'no focus is set while applying the defaults').to.equal(0);
            expect(stub.runCount(), 'the chain is executed once').to.equal(1);
        });

        describe('empty textblock guard', () => {

            it('Should not run a chain when the empty block already has content', () => {
                const stub = createEditorStub({ isEmptyTextblock: false });

                applyDefaultsIntoEmptyBlock(stub.ed);

                expect(stub.focusCalls.length, 'blocks with content are left untouched').to.equal(0);
                expect(stub.runCount(), 'no chain is executed for blocks with content').to.equal(0);
            });

            it('Should not run a chain when the selection parent is not a textblock', () => {
                // Boundary case: a selection whose parent node is not a
                // textblock (for example a table cell selection) even though
                // its content size is zero. Only the content.size branch of
                // the guard would let this through.
                const stub = createEditorStub({ isEmptyTextblock: true, isTextblock: false });

                applyDefaultsIntoEmptyBlock(stub.ed);

                expect(stub.focusCalls.length, 'non textblock parents must not be touched').to.equal(0);
                expect(stub.runCount(), 'no chain is executed for non textblock parents').to.equal(0);
            });

        });

        describe('quoted content guard', () => {

            const globalAny = globalThis as any;
            let installedHTMLElement = false;
            let installedNode = false;

            beforeEach(() => {
                if (typeof globalAny.HTMLElement === 'undefined') {
                    globalAny.HTMLElement = class HTMLElementStub { };
                    installedHTMLElement = true;
                }
                if (typeof globalAny.Node === 'undefined') {
                    globalAny.Node = { ELEMENT_NODE: 1, TEXT_NODE: 3 };
                    installedNode = true;
                }
            });

            afterEach(() => {
                if (installedHTMLElement) {
                    delete globalAny.HTMLElement;
                    installedHTMLElement = false;
                }
                if (installedNode) {
                    delete globalAny.Node;
                    installedNode = false;
                }
            });

            it('Should not run a chain when the selection is inside quoted content', () => {
                const stub = createEditorStub({ isEmptyTextblock: true, quotedSelection: true });

                applyDefaultsIntoEmptyBlock(stub.ed);

                expect(stub.focusCalls.length, 'quoted reply content must not be restyled').to.equal(0);
                expect(stub.runCount(), 'no chain is executed for quoted content').to.equal(0);
            });

        });

    });

    describe('applyLastUsedMarks', () => {

        it('Should keep calling focus() without options (KIX-17673 design decision)', () => {
            // applyLastUsedMarks runs only on active user interaction
            // (handleKeyDown, handleTextInput, beforeinput), where the editor
            // is already focused and visible, so a plain focus() resolves to a
            // no-op and scrolling to the caret is what the user expects. This
            // is the deliberate contrast to applyDefaultsIntoEmptyBlock above,
            // which must NOT focus on mount.
            const stub = createEditorStub({});

            applyLastUsedMarks(stub.ed);

            expect(stub.focusCalls.length, 'focus is called exactly once').to.equal(1);
            expect(
                stub.focusCalls[0].options,
                'no options are passed: the plain focus() call is intentional in applyLastUsedMarks'
            ).to.equal(undefined);
            expect(
                stub.focusCalls[0].position,
                'no position is passed, so tiptap keeps the current selection'
            ).to.equal(undefined);
            expect(stub.runCount(), 'the chain is executed once').to.equal(1);
        });

        it('Should apply the stored marks and run the chain once', () => {
            const stub = createEditorStub({
                storage: {
                    lastFontFamily: 'Verdana',
                    lastFontSize: '14',
                    lastFontColor: '#ff0000',
                    lastItalic: true,
                },
            });

            applyLastUsedMarks(stub.ed);

            expect(
                stub.markCalls.map((call: RecordedMarkCall): string => `${call.command}:${String(call.args[0])}`),
                'stored font family, font size, color and italic mark are applied in order'
            ).to.deep.equal([
                'setFontFamily:Verdana',
                'setFontSize:14',
                'setColor:#ff0000',
                'setMark:italic',
            ]);
            expect(stub.runCount(), 'the chain is executed once').to.equal(1);
        });

    });

});
