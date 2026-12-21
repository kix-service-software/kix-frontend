/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import * as chai from 'chai';
import { BrowserUtil } from '../webapp/core/BrowserUtil';

const { JSDOM } = require('jsdom');
const TreeNodeComponent = require('../webapp/components/form-list-tree/form-list-tree-node/component');
const expect = chai.expect;

describe('FormListTreeNodeComponent onUpdate', () => {

    let originalScroll: typeof BrowserUtil.scrollIntoViewIfNeeded;
    let originalDocument: Document;
    let dom: any;
    let scrollCalls: Array<{ element: Element; options: any }>;

    const createComponent = (element: Element | null, navigationNode = true): any => {
        const component = new TreeNodeComponent();
        component.state = {
            nodeId: 'test-tree-node-1',
            node: { id: 1, navigationNode }
        };
        component.treeId = 'test-tree';
        component.focusField = 'test-focus';
        component.getEl = (): Element | null => element;
        return component;
    };

    beforeEach(() => {
        originalScroll = BrowserUtil.scrollIntoViewIfNeeded;
        originalDocument = (global as any).document;
        dom = new JSDOM('<!doctype html><html><body></body></html>');
        (global as any).document = dom.window.document;
        scrollCalls = [];
        BrowserUtil.scrollIntoViewIfNeeded = ((element: Element, options: any = {}) => {
            scrollCalls.push({ element, options });
        }) as typeof BrowserUtil.scrollIntoViewIfNeeded;
    });

    afterEach(() => {
        BrowserUtil.scrollIntoViewIfNeeded = originalScroll;
        (global as any).document = originalDocument;
        dom.window.close();
    });

    it('does not scroll when the node is not the navigation node', () => {
        const element = document.createElement('div');
        createComponent(element, false).onUpdate();

        expect(scrollCalls).to.have.lengthOf(0);
    });

    it('does not scroll when the node element is missing', () => {
        createComponent(null).onUpdate();

        expect(scrollCalls).to.have.lengthOf(0);
    });

    it('uses default options when the node is outside a dropdown', () => {
        const element = document.createElement('div');
        document.body.appendChild(element);

        createComponent(element).onUpdate();

        expect(scrollCalls).to.have.lengthOf(1);
        expect(scrollCalls[0].element).to.equal(element);
        expect(scrollCalls[0].options).to.deep.equal({});
    });

    it('uses the dropdown parent element as the scroll boundary', () => {
        const wrapper = document.createElement('div');
        const dropdown = document.createElement('div');
        const element = document.createElement('div');
        dropdown.className = 'select-input-list';
        dropdown.appendChild(element);
        wrapper.appendChild(dropdown);
        document.body.appendChild(wrapper);

        createComponent(element).onUpdate();

        expect(scrollCalls).to.have.lengthOf(1);
        expect(scrollCalls[0].element).to.equal(element);
        expect(scrollCalls[0].options.boundary).to.equal(wrapper);
    });

    it('keeps the same boundary for a node nested inside the dropdown', () => {
        const wrapper = document.createElement('div');
        const dropdown = document.createElement('div');
        const inner = document.createElement('div');
        const element = document.createElement('div');
        dropdown.className = 'select-input-list';
        inner.appendChild(element);
        dropdown.appendChild(inner);
        wrapper.appendChild(dropdown);
        document.body.appendChild(wrapper);

        createComponent(element).onUpdate();

        expect(scrollCalls).to.have.lengthOf(1);
        expect(scrollCalls[0].options.boundary).to.equal(wrapper);
    });

    it('uses default options if the dropdown has no parent element', () => {
        const dropdown = document.createElement('div');
        const element = document.createElement('div');
        dropdown.className = 'select-input-list';
        dropdown.appendChild(element);

        createComponent(element).onUpdate();

        expect(scrollCalls).to.have.lengthOf(1);
        expect(scrollCalls[0].options).to.deep.equal({});
    });
});
