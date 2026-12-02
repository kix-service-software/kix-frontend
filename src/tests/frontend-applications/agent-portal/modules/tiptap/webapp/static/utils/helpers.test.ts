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
    applyDefaultsIntoEmptyBlock,
    applyLastUsedMarks,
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
