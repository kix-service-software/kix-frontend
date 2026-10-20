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

import { SelectObjectFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/SelectObjectFormValue';
import { ObjectFormValue } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/ObjectFormValue';
import { TreeHandler, TreeService, TreeUtil } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/tree';
import { KIXObjectService } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { ObjectReferenceUtil } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/components/object-reference-input/ObjectReferenceUtil';
import { LabelService } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/LabelService';
import { ServiceRegistry } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ServiceRegistry';
import { SortUtil } from '../../../../../../../frontend-applications/agent-portal/model/SortUtil';
import { DataType } from '../../../../../../../frontend-applications/agent-portal/model/DataType';
import { KIXObjectType } from '../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectLoadingOptions } from '../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { AutoCompleteConfiguration } from '../../../../../../../frontend-applications/agent-portal/model/configuration/AutoCompleteConfiguration';
import { ObjectReferenceOptions } from '../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ObjectReferenceOptions';
import { FormFieldOptions } from '../../../../../../../frontend-applications/agent-portal/model/configuration/FormFieldOptions';
import { SearchProperty } from '../../../../../../../frontend-applications/agent-portal/modules/search/model/SearchProperty';
import { FormValueProperty } from '../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueProperty';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('ObjectForms / Model / FormValues / SelectObjectFormValue', () => {

    let originals: any = {};
    let superOriginals: any = {};

    let loadObjectsCalls: any[];
    let loadObjectsResult: any[];
    let loadObjectsShouldReject: boolean;
    let loadObjectsImpl: (...args: any[]) => Promise<any>;

    let prepareObjectTreeCalls: any[];
    let prepareObjectTreeResult: any[];
    let prepareObjectTreeImpl: (...args: any[]) => Promise<any>;

    let createTreeNodeCalls: any[];
    let createTreeNodeImpl: (...args: any[]) => Promise<any>;

    let prepareLoadingOptionsCalls: any[];
    let sortCalls: any[];

    let serviceRegistryCalls: any[];
    let serviceRegistryResult: any;
    let servicePrepareFilterCalls: any[];

    let labelCalls: any[];
    let labelOverlayResult: any;
    let labelServiceMock: any;

    let treeServiceCalls: any;
    let treeServiceMock: any;

    let selectionListenerRegistrations: any[];

    const superMethodNames = [
        'setInitialState',
        'reset',
        'setFormValue',
        'setObjectValue',
        'initFormValue',
        'initFormValueByField',
        'addPropertyBinding',
        'setNewInitialState',
        'addPossibleValues',
        'removePossibleValues',
        'setDefaultValue',
        'destroy'
    ];

    const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

    function createTreeHandlerStub(): any {
        const calls: any = {
            setTree: [],
            setMultiSelect: [],
            registerSelectionListener: [],
            setSelection: [],
            filter: [],
            selectNone: [],
            selectAll: []
        };

        return {
            calls,
            tree: [] as any[],
            selection: [] as any[],
            selectedNodes: [] as any[],
            multiSelect: false,
            setTree(...args: any[]) {
                calls.setTree.push(args);
                this.tree = args[0] || [];
            },
            getTree() {
                return this.tree;
            },
            setMultiSelect(...args: any[]) {
                calls.setMultiSelect.push(args);
                this.multiSelect = args[0];
            },
            registerSelectionListener(...args: any[]) {
                calls.registerSelectionListener.push(args);
            },
            getSelection() {
                return this.selection;
            },
            setSelection(...args: any[]) {
                calls.setSelection.push(args);
                this.selection = args[0] || [];
            },
            filter(...args: any[]) {
                calls.filter.push(args);
            },
            selectNone(...args: any[]) {
                calls.selectNone.push(args);
            },
            getSelectedNodes() {
                return this.selectedNodes;
            },
            selectAll(...args: any[]) {
                calls.selectAll.push(args);
            }
        };
    }

    function createInstance(overrides: any = {}): any {
        const instance: any = new (SelectObjectFormValue as any)(
            'TestProperty',
            { TestProperty: null },
            {} as any,
            null
        );

        instance.instanceId = 'test-instance';
        instance.enabled = true;
        instance.readonly = false;
        instance.objectType = 'TestObject';

        Object.assign(instance, overrides);
        return instance;
    }

    function getBinding(instance: any, property: any): any {
        return instance.propertyBindings.find((b: any) => b.property === property);
    }

    beforeEach(() => {
        originals = {};
        superOriginals = {};

        loadObjectsCalls = [];
        loadObjectsResult = [];
        loadObjectsShouldReject = false;
        loadObjectsImpl = async () => {
            if (loadObjectsShouldReject) {
                throw new Error('rejected');
            }
            return loadObjectsResult;
        };

        originals.kixLoad = (KIXObjectService as any).loadObjects;
        (KIXObjectService as any).loadObjects = async (...args: any[]) => {
            loadObjectsCalls.push(args);
            return loadObjectsImpl(...args);
        };

        prepareObjectTreeCalls = [];
        prepareObjectTreeResult = [];
        prepareObjectTreeImpl = async () => prepareObjectTreeResult;

        originals.kixPrepare = (KIXObjectService as any).prepareObjectTree;
        (KIXObjectService as any).prepareObjectTree = async (...args: any[]) => {
            prepareObjectTreeCalls.push(args);
            return prepareObjectTreeImpl(...args);
        };

        createTreeNodeCalls = [];
        createTreeNodeImpl = async (object: any) => ({
            id: object.ObjectId,
            label: object.Label || String(object.ObjectId),
            selected: false
        });

        originals.refCreate = (ObjectReferenceUtil as any).createTreeNode;
        (ObjectReferenceUtil as any).createTreeNode = async (...args: any[]) => {
            createTreeNodeCalls.push(args);
            return createTreeNodeImpl(...args);
        };

        prepareLoadingOptionsCalls = [];
        originals.refPrepare = (ObjectReferenceUtil as any).prepareLoadingOptions;
        (ObjectReferenceUtil as any).prepareLoadingOptions = async (options: any, searchValue: any) => {
            prepareLoadingOptionsCalls.push([options, searchValue]);
            if (!options) {
                options = new KIXObjectLoadingOptions();
            }
            options.prepared = true;
            return options;
        };

        sortCalls = [];
        originals.sort = (SortUtil as any).sortObjects;
        (SortUtil as any).sortObjects = (nodes: any[], property: string, dataType: any) => {
            sortCalls.push([property, dataType]);
            nodes.sort((a, b) => String(a.label).localeCompare(String(b.label)));
        };

        originals.findNode = (TreeUtil as any).findNode;
        (TreeUtil as any).findNode = (tree: any[], id: any) => {
            if (!Array.isArray(tree)) {
                return null;
            }
            return tree.find((n) => String(n.id) === String(id)) || null;
        };

        serviceRegistryCalls = [];
        servicePrepareFilterCalls = [];
        serviceRegistryResult = {
            prepareFullTextFilter: async (...args: any[]) => {
                servicePrepareFilterCalls.push(args);
                return [];
            }
        };

        originals.serviceRegistry = (ServiceRegistry as any).getServiceInstance;
        (ServiceRegistry as any).getServiceInstance = (...args: any[]) => {
            serviceRegistryCalls.push(args);
            return serviceRegistryResult;
        };

        labelCalls = [];
        labelOverlayResult = { cssClass: 'overlay' };
        labelServiceMock = {
            getOverlayIconByProperty: async (...args: any[]) => {
                labelCalls.push(args);
                return labelOverlayResult;
            }
        };

        originals.labelGetInstance = (LabelService as any).getInstance;
        (LabelService as any).getInstance = () => labelServiceMock;

        treeServiceCalls = { register: [], remove: [] };
        const treeServiceTarget: any = {
            registerTreeHandler: (...args: any[]) => {
                treeServiceCalls.register.push(args);
            },
            removeTreeHandler: (...args: any[]) => {
                treeServiceCalls.remove.push(args);
            }
        };

        treeServiceMock = new Proxy(treeServiceTarget, {
            get: (target: any, prop: string) => {
                if (prop in target) {
                    return target[prop];
                }
                return (...args: any[]) => undefined;
            }
        });

        originals.treeGetInstance = (TreeService as any).getInstance;
        (TreeService as any).getInstance = () => treeServiceMock;

        selectionListenerRegistrations = [];
        originals.treeHandlerRegister = (TreeHandler.prototype as any).registerSelectionListener;
        (TreeHandler.prototype as any).registerSelectionListener = function (this: any, id: string, cb: any) {
            selectionListenerRegistrations.push({ handler: this, id, cb });
        };

        superMethodNames.forEach((name) => {
            superOriginals[name] = (ObjectFormValue.prototype as any)[name];
        });

        (ObjectFormValue.prototype as any).setInitialState = function (this: any) {
            if (!this.initialState) {
                this.initialState = new Map();
            }
        };

        (ObjectFormValue.prototype as any).reset = async function (this: any, ...args: any[]) {
            this.superResetArgs = args;
        };

        (ObjectFormValue.prototype as any).setFormValue = async function (this: any, value: any, force?: boolean) {
            this.value = value;
            if (!this.superSetFormValueCalls) {
                this.superSetFormValueCalls = [];
            }
            this.superSetFormValueCalls.push({ value, force });
        };

        (ObjectFormValue.prototype as any).setObjectValue = async function (this: any, value: any) {
            this.objectValue = value;
            if (!this.superSetObjectValueCalls) {
                this.superSetObjectValueCalls = [];
            }
            this.superSetObjectValueCalls.push(value);
        };

        (ObjectFormValue.prototype as any).initFormValue = async function (this: any) {
            this.superInitFormValueCalled = true;
        };

        (ObjectFormValue.prototype as any).initFormValueByField = async function (this: any, field: any) {
            if (!this.superInitFormValueByFieldCalls) {
                this.superInitFormValueByFieldCalls = [];
            }
            this.superInitFormValueByFieldCalls.push(field);
        };

        (ObjectFormValue.prototype as any).addPropertyBinding = function (this: any, property: any, callback: any) {
            if (!this.propertyBindings) {
                this.propertyBindings = [];
            }
            this.propertyBindings.push({ property, callback });
        };

        (ObjectFormValue.prototype as any).setNewInitialState = function (this: any, key: string, value: any) {
            if (!this.newInitialStateCalls) {
                this.newInitialStateCalls = [];
            }
            this.newInitialStateCalls.push({ key, value });
        };

        (ObjectFormValue.prototype as any).addPossibleValues = async function (this: any, values: any) {
            if (!this.superAddPossibleValuesCalls) {
                this.superAddPossibleValuesCalls = [];
            }
            this.superAddPossibleValuesCalls.push(values);
            this.possibleValues = values;
        };

        (ObjectFormValue.prototype as any).removePossibleValues = async function (this: any, values: any) {
            if (!this.superRemovePossibleValuesCalls) {
                this.superRemovePossibleValuesCalls = [];
            }
            this.superRemovePossibleValuesCalls.push(values);
        };

        (ObjectFormValue.prototype as any).setDefaultValue = async function (this: any, field: any) {
            if (!this.superSetDefaultValueCalls) {
                this.superSetDefaultValueCalls = [];
            }
            this.superSetDefaultValueCalls.push(field);
            this.defaultValue = field?.defaultValue?.value;
        };

        (ObjectFormValue.prototype as any).destroy = function (this: any) {
            this.superDestroyCalled = true;
        };
    });

    afterEach(() => {
        (KIXObjectService as any).loadObjects = originals.kixLoad;
        (KIXObjectService as any).prepareObjectTree = originals.kixPrepare;
        (ObjectReferenceUtil as any).createTreeNode = originals.refCreate;
        (ObjectReferenceUtil as any).prepareLoadingOptions = originals.refPrepare;
        (SortUtil as any).sortObjects = originals.sort;
        (TreeUtil as any).findNode = originals.findNode;
        (ServiceRegistry as any).getServiceInstance = originals.serviceRegistry;
        (LabelService as any).getInstance = originals.labelGetInstance;
        (TreeService as any).getInstance = originals.treeGetInstance;

        if (originals.treeHandlerRegister !== undefined) {
            (TreeHandler.prototype as any).registerSelectionListener = originals.treeHandlerRegister;
        }

        superMethodNames.forEach((name) => {
            if (superOriginals[name] === undefined) {
                delete (ObjectFormValue.prototype as any)[name];
            } else {
                (ObjectFormValue.prototype as any)[name] = superOriginals[name];
            }
        });
    });

    describe('constructor', () => {

        it('Should set the select input component id', () => {
            const instance = createInstance();

            expect(instance.inputComponentId, 'select form value must use select input').to.equal('select-form-input');
        });

        it('Should add the select specific bindings', () => {
            const instance = createInstance();

            expect(instance.bindings, 'bindings must be created by super constructor').to.be.an('array');
            expect(instance.bindings.length, 'four select bindings are added').to.be.at.least(4);
        });

        it('Should initialize default configuration flags', () => {
            const instance = createInstance();

            expect(instance.isAutoComplete, 'autocomplete is disabled by default').to.be.false;
            expect(instance.uniqueNodes, 'unique nodes are enabled by default').to.be.true;
            expect(instance.translatable, 'translatable is enabled by default').to.be.true;
            expect(instance.structureOption, 'structure option is enabled by default').to.be.true;
            expect(instance.hasFilter, 'filter flag is enabled by default').to.be.true;
            expect(instance.isEmpty, 'empty flag is false by default').to.be.false;
            expect(instance.preloadPattern, 'preload pattern is undefined by default').to.be.undefined;
        });

    });

    describe('destroy', () => {

        it('Should remove the tree handler and call super destroy', () => {
            const instance = createInstance();

            instance.destroy();

            expect(treeServiceCalls.remove.length, 'tree handler removal must be requested').to.equal(1);
            expect(treeServiceCalls.remove[0][0], 'instance id must be removed').to.equal('test-instance');
            expect(instance.superDestroyCalled, 'super destroy must be called').to.be.true;
        });

    });

    describe('setInitialState', () => {

        it('Should pin all select specific initial state values', () => {
            const instance = createInstance({
                autoCompleteConfiguration: { charCount: 2 },
                isAutoComplete: true,
                loadingOptions: { limit: 3 },
                specificLoadingOptions: { special: true },
                uniqueNodes: false,
                objectIds: [1, 2],
                showInvalidNodes: true,
                isInvalidClickable: true,
                useTextAsId: true,
                multiselect: true,
                freeText: true,
                translatable: false,
                structureOption: false,
                fieldOptions: [{ option: 'x', value: 'y' }],
                minSelectCount: 1,
                maxSelectCount: 5,
                preloadPattern: 'someValue'
            });

            instance.setInitialState();
            const state = instance.initialState;

            expect(state, 'initial state map must exist').to.be.an.instanceOf(Map);
            expect(state.size, 'all select properties are pinned').to.equal(17);
            expect(state.get('autoCompleteConfiguration'), 'autocomplete configuration is pinned').to.deep.equal({ charCount: 2 });
            expect(state.get('isAutoComplete'), 'autocomplete flag is pinned').to.be.true;
            expect(state.get('loadingOptions'), 'loading options are pinned').to.deep.equal({ limit: 3 });
            expect(state.get('specificLoadingOptions'), 'specific loading options are pinned').to.deep.equal({ special: true });
            expect(state.get('uniqueNodes'), 'unique nodes are pinned').to.be.false;
            expect(state.get('objectIds'), 'object ids are pinned').to.deep.equal([1, 2]);
            expect(state.get('showInvalidNodes'), 'invalid nodes flag is pinned').to.be.true;
            expect(state.get('isInvalidClickable'), 'invalid clickable flag is pinned').to.be.true;
            expect(state.get('useTextAsId'), 'text as id flag is pinned').to.be.true;
            expect(state.get('multiselect'), 'multiselect flag is pinned').to.be.true;
            expect(state.get('freeText'), 'free text flag is pinned').to.be.true;
            expect(state.get('translatable'), 'translatable flag is pinned').to.be.false;
            expect(state.get('structureOption'), 'structure option is pinned').to.be.false;
            expect(state.get('fieldOptions'), 'field options are pinned').to.deep.equal([{ option: 'x', value: 'y' }]);
            expect(state.get('minSelectCount'), 'min select count is pinned').to.equal(1);
            expect(state.get('maxSelectCount'), 'max select count is pinned').to.equal(5);
            expect(state.get('preloadPattern'), 'preload pattern is pinned').to.equal('someValue');
        });

    });

    describe('reset', () => {

        it('Should call super reset and reload selectable values when enabled', async () => {
            const instance = createInstance();
            let loadSelectableCalls = 0;

            instance.loadSelectableValues = async () => {
                loadSelectableCalls++;
            };

            await instance.reset(['a'], ['b'], ['c']);

            expect(instance.superResetArgs, 'super reset receives ignore lists').to.deep.equal([['a'], ['b'], ['c']]);
            expect(loadSelectableCalls, 'selectable values are reloaded when enabled').to.equal(1);
        });

        it('Should not reload selectable values when disabled', async () => {
            const instance = createInstance({ enabled: false });
            let loadSelectableCalls = 0;

            instance.loadSelectableValues = async () => {
                loadSelectableCalls++;
            };

            await instance.reset();

            expect(loadSelectableCalls, 'disabled form value must not reload selectable values').to.equal(0);
        });

    });

    describe('resetSearch', () => {

        it('Should clear the tree when autocomplete is active', () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ isAutoComplete: true, treeHandler: handler });

            instance.resetSearch();

            expect(handler.calls.setTree.length, 'tree must be reset in autocomplete mode').to.equal(1);
            expect(handler.calls.setTree[0][0], 'tree is cleared').to.deep.equal([]);
        });

        it('Should call search when autocomplete is not active', () => {
            const instance = createInstance({ isAutoComplete: false });
            let searchCalled: any = 'not-called';

            instance.search = async (value?: string) => {
                searchCalled = value;
            };

            instance.resetSearch();

            expect(searchCalled, 'search must be called without explicit value').to.be.undefined;
        });

    });

    describe('setFormValue', () => {

        it('Should wrap a scalar value when force is true', async () => {
            const instance = createInstance();
            instance.loadSelectedValues = async () => undefined;

            await instance.setFormValue(5, true);

            expect(instance.superSetFormValueCalls[0].value, 'scalar value is wrapped for forced update').to.deep.equal([5]);
        });

        it('Should keep an array unchanged when force is true', async () => {
            const instance = createInstance();
            instance.loadSelectedValues = async () => undefined;

            await instance.setFormValue([1, 2], true);

            expect(instance.superSetFormValueCalls[0].value, 'forced array remains an array').to.deep.equal([1, 2]);
        });

        it('Should keep null unchanged when force is true', async () => {
            const instance = createInstance();
            instance.loadSelectedValues = async () => undefined;

            await instance.setFormValue(null, true);

            expect(instance.superSetFormValueCalls[0].value, 'forced null remains null').to.be.null;
        });

        it('Should filter array values against the current tree when not free text or autocomplete', async () => {
            const handler = createTreeHandlerStub();
            handler.tree = [{ id: '1' }, { id: '2' }];

            const instance = createInstance({
                freeText: false,
                isAutoComplete: false,
                treeHandler: handler
            });
            instance.loadSelectedValues = async () => undefined;

            await instance.setFormValue(['1', '3']);

            expect(instance.superSetFormValueCalls[0].value, 'only values present in tree remain').to.deep.equal(['1']);
        });

        it('Should convert an unknown scalar value to an empty array', async () => {
            const handler = createTreeHandlerStub();
            handler.tree = [];

            const instance = createInstance({
                freeText: false,
                isAutoComplete: false,
                treeHandler: handler
            });
            instance.loadSelectedValues = async () => undefined;

            await instance.setFormValue('missing');

            expect(instance.superSetFormValueCalls[0].value, 'unknown scalar is discarded').to.deep.equal([]);
        });

        it('Should keep a known scalar value unchanged', async () => {
            const handler = createTreeHandlerStub();
            handler.tree = [{ id: 'known' }];

            const instance = createInstance({
                freeText: false,
                isAutoComplete: false,
                treeHandler: handler
            });
            instance.loadSelectedValues = async () => undefined;

            await instance.setFormValue('known');

            expect(instance.superSetFormValueCalls[0].value, 'known scalar is preserved').to.equal('known');
        });

        it('Should keep null unchanged in normal mode', async () => {
            const instance = createInstance({ freeText: false, isAutoComplete: false });
            instance.loadSelectedValues = async () => undefined;

            await instance.setFormValue(null);

            expect(instance.superSetFormValueCalls[0].value, 'null is passed to super unchanged').to.be.null;
        });

        it('Should remove empty values when free text and multiselect are active', async () => {
            const instance = createInstance({ freeText: true, multiselect: true });
            instance.loadSelectedValues = async () => undefined;

            await instance.setFormValue([' a ', '', 'x*y', null]);

            expect(instance.superSetFormValueCalls[0].value, 'empty and wildcard values are removed').to.deep.equal(['a']);
        });

        it('Should not filter values when free text is active but multiselect is not', async () => {
            const instance = createInstance({ freeText: true, multiselect: false });
            instance.loadSelectedValues = async () => undefined;

            await instance.setFormValue([' a ', '']);

            expect(instance.superSetFormValueCalls[0].value, 'single select free text keeps original value').to.deep.equal([' a ', '']);
        });

        it('Should not load selected values when readonly and not forced', async () => {
            const instance = createInstance({ readonly: true, freeText: true, multiselect: false });
            let loadSelectedCalls = 0;

            instance.loadSelectedValues = async () => {
                loadSelectedCalls++;
            };

            await instance.setFormValue('a');

            expect(loadSelectedCalls, 'readonly without force must not reload selected values').to.equal(0);
        });

        it('Should load selected values when readonly but forced', async () => {
            const instance = createInstance({ readonly: true });
            let loadSelectedCalls = 0;

            instance.loadSelectedValues = async () => {
                loadSelectedCalls++;
            };

            await instance.setFormValue('a', true);

            expect(loadSelectedCalls, 'force overrides readonly restriction').to.equal(1);
        });

    });

    describe('removeEmptyValues', () => {

        it('Should trim strings and remove empty, falsy and wildcard values', () => {
            const instance = createInstance();

            const result = instance.removeEmptyValues([' a ', '', 'x*y', 0, 1, true, false]);

            expect(result, 'only meaningful values remain').to.deep.equal(['a', 1, true]);
        });

        it('Should return an empty array for an empty string', () => {
            const instance = createInstance();

            const result = instance.removeEmptyValues('');

            expect(result, 'empty string is converted to empty array').to.deep.equal([]);
        });

        it('Should return undefined for null, undefined, empty array and non-string scalars', () => {
            const instance = createInstance();

            expect(instance.removeEmptyValues(null), 'null falls through').to.be.undefined;
            expect(instance.removeEmptyValues(undefined), 'undefined falls through').to.be.undefined;
            expect(instance.removeEmptyValues([]), 'empty array falls through').to.be.undefined;
            expect(instance.removeEmptyValues(5), 'number falls through').to.be.undefined;
        });

    });

    describe('setObjectValue', () => {

        it('Should use the first array entry for single select', async () => {
            const instance = createInstance({ multiselect: false });

            await instance.setObjectValue([1, 2]);

            expect(instance.objectValue, 'single select object value is scalar').to.equal(1);
        });

        it('Should keep an array for multiselect', async () => {
            const instance = createInstance({ multiselect: true });

            await instance.setObjectValue([1, 2]);

            expect(instance.objectValue, 'multiselect object value remains array').to.deep.equal([1, 2]);
        });

        it('Should keep empty arrays and scalar values unchanged', async () => {
            const instance = createInstance({ multiselect: false });

            await instance.setObjectValue([]);
            expect(instance.objectValue, 'empty array is not shortened').to.deep.equal([]);

            await instance.setObjectValue('x');
            expect(instance.objectValue, 'scalar value is passed through').to.equal('x');
        });

    });

    describe('initFormValue', () => {

        it('Should derive multiselect and required flags and initialize tree handler', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ maxSelectCount: 2, minSelectCount: 1, treeHandler: undefined });

            let initTreeCalled = 0;
            let loadSelectableCalls = 0;
            let loadSelectedCalls = 0;

            instance.initTreeHandler = async () => {
                initTreeCalled++;
                instance.treeHandler = handler;
            };
            instance.loadSelectableValues = async () => {
                loadSelectableCalls++;
            };
            instance.loadSelectedValues = async () => {
                loadSelectedCalls++;
            };

            await instance.initFormValue();
            await tick();

            expect(instance.multiselect, 'max select count > 1 enables multiselect').to.be.true;
            expect(instance.required, 'min select count > 0 makes field required').to.be.true;
            expect(initTreeCalled, 'missing tree handler is initialized').to.equal(1);
            expect(handler.calls.setMultiSelect.length, 'tree handler receives multiselect flag').to.equal(1);
            expect(handler.calls.setMultiSelect[0][0], 'multiselect flag is forwarded').to.be.true;
            expect(instance.superInitFormValueCalled, 'super initialization is called').to.be.true;
            expect(instance.isInitialized(), 'form value is initialized').to.be.true;
            expect(loadSelectableCalls, 'selectable values are loaded').to.equal(1);
            expect(loadSelectedCalls, 'selected values are loaded').to.equal(1);
        });

        it('Should not require values or recreate an existing tree handler', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ maxSelectCount: 1, minSelectCount: 0, treeHandler: handler });

            instance.initTreeHandler = async () => {
                throw new Error('tree handler must not be recreated');
            };
            instance.loadSelectableValues = async () => undefined;
            instance.loadSelectedValues = async () => undefined;

            await instance.initFormValue();
            await tick();

            expect(instance.multiselect, 'max select count 1 disables multiselect').to.be.false;
            expect(instance.required, 'min select count 0 does not force required').to.not.be.true;
            expect(handler.calls.setMultiSelect.length, 'existing handler is updated').to.equal(1);
            expect(handler.calls.setMultiSelect[0][0], 'single select flag is forwarded').to.be.false;
        });

    });

    describe('postInitFormValue', () => {

        it('Should register bindings for possible values, multiselect, max count and enabled', async () => {
            const instance = createInstance();
            const existingBindings = Array.isArray(instance.propertyBindings) ? instance.propertyBindings.length : 0;

            await instance.postInitFormValue();

            // The base class may already register a binding; postInitFormValue adds these four.
            expect(instance.propertyBindings.length - existingBindings, 'four bindings are registered by postInitFormValue').to.equal(4);
            expect(getBinding(instance, FormValueProperty.POSSIBLE_VALUES), 'possible values binding exists').to.exist;
            expect(getBinding(instance, 'multiselect'), 'multiselect binding exists').to.exist;
            expect(getBinding(instance, 'maxSelectCount'), 'max select count binding exists').to.exist;
            expect(getBinding(instance, FormValueProperty.ENABLED), 'enabled binding exists').to.exist;
        });

        it('Should disable autocomplete and reload selectable values when possible values arrive', async () => {
            const instance = createInstance({ isAutoComplete: true, possibleValues: [1] });
            let loadSelectableCalls = 0;

            instance.loadSelectableValues = async () => {
                loadSelectableCalls++;
            };

            await instance.postInitFormValue();
            const binding = getBinding(instance, FormValueProperty.POSSIBLE_VALUES);
            binding.callback(instance);
            await tick();

            expect(instance.isAutoComplete, 'possible values replace autocomplete').to.be.false;
            expect(loadSelectableCalls, 'selectable values are reloaded').to.equal(1);
        });

        it('Should reduce value to first entry when multiselect is disabled', async () => {
            const instance = createInstance({ multiselect: false, value: [1, 2] });
            const setFormValueCalls: any[] = [];

            instance.setFormValue = async (value: any, force?: boolean) => {
                setFormValueCalls.push({ value, force });
            };

            await instance.postInitFormValue();
            const binding = getBinding(instance, 'multiselect');
            binding.callback(instance);

            expect(setFormValueCalls.length, 'value is corrected').to.equal(1);
            expect(setFormValueCalls[0].value, 'only first value remains').to.deep.equal([1]);
            expect(setFormValueCalls[0].force, 'correction is forced').to.be.true;
        });

        it('Should update multiselect and slice values when max select count changes', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({
                maxSelectCount: 2,
                value: [1, 2, 3],
                treeHandler: handler
            });
            const setFormValueCalls: any[] = [];

            instance.setFormValue = async (value: any, force?: boolean) => {
                setFormValueCalls.push({ value, force });
            };

            await instance.postInitFormValue();
            const binding = getBinding(instance, 'maxSelectCount');
            binding.callback(instance);

            expect(instance.multiselect, 'max count > 1 enables multiselect').to.be.true;
            expect(handler.calls.setMultiSelect[0][0], 'tree handler is switched to multiselect').to.be.true;
            expect(setFormValueCalls.length, 'excess values are corrected').to.equal(1);
            expect(setFormValueCalls[0].value, 'value is sliced to max count').to.deep.equal([1, 2]);
            expect(setFormValueCalls[0].force, 'correction is forced').to.be.true;
        });

        it('Should switch to single select when max select count becomes one', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({
                maxSelectCount: 1,
                value: [1, 2],
                treeHandler: handler
            });
            const setFormValueCalls: any[] = [];

            instance.setFormValue = async (value: any, force?: boolean) => {
                setFormValueCalls.push({ value, force });
            };

            await instance.postInitFormValue();
            const binding = getBinding(instance, 'maxSelectCount');
            binding.callback(instance);

            expect(instance.multiselect, 'max count 1 disables multiselect').to.be.false;
            expect(handler.calls.setMultiSelect[0][0], 'tree handler is switched to single select').to.be.false;
            expect(setFormValueCalls.length, 'no slicing happens for single select in this binding').to.equal(0);
        });

        it('Should reload selectable values when enabled changes', async () => {
            const instance = createInstance();
            let loadSelectableCalls = 0;

            instance.loadSelectableValues = async () => {
                loadSelectableCalls++;
            };

            await instance.postInitFormValue();
            const binding = getBinding(instance, FormValueProperty.ENABLED);
            binding.callback(instance);
            await tick();

            expect(loadSelectableCalls, 'enabled change reloads selectable values').to.equal(1);
        });

    });

    describe('initFormValueByField', () => {

        it('Should call super initialization when no field is given', async () => {
            const instance = createInstance();

            await instance.initFormValueByField(null);

            expect(instance.superInitFormValueByFieldCalls.length, 'super field initialization is called').to.equal(1);
            expect(instance.superInitFormValueByFieldCalls[0], 'field is forwarded as null').to.be.null;
        });

        it('Should apply all relevant field options', async () => {
            const loadingValue = { limit: 5, sortOrder: 'ASC' };
            const specificValue = { special: true };
            const autoValue = { charCount: 3 };

            const field: any = {
                options: [
                    { option: ObjectReferenceOptions.OBJECT, value: 'Ticket' },
                    { option: ObjectReferenceOptions.LOADINGOPTIONS, value: loadingValue },
                    { option: ObjectReferenceOptions.OBJECT_SPECIFIC_LOADINGOPTIONS, value: specificValue },
                    { option: ObjectReferenceOptions.OBJECT_IDS, value: [1, 2] },
                    { option: ObjectReferenceOptions.UNIQUE, value: false },
                    { option: FormFieldOptions.SHOW_INVALID, value: true },
                    { option: FormFieldOptions.INVALID_CLICKABLE, value: true },
                    { option: ObjectReferenceOptions.TEXT_AS_ID, value: 1 },
                    { option: ObjectReferenceOptions.AUTOCOMPLETE, value: autoValue },
                    { option: ObjectReferenceOptions.MULTISELECT, value: false },
                    { option: ObjectReferenceOptions.COUNT_MAX, value: 2 },
                    { option: ObjectReferenceOptions.COUNT_MIN, value: 2 },
                    { option: ObjectReferenceOptions.FREETEXT, value: true },
                    { option: ObjectReferenceOptions.TRANSLATABLE, value: false },
                    { option: ObjectReferenceOptions.USE_OBJECT_SERVICE, value: false }
                ],
                countMax: 2,
                empty: true
            };

            const instance = createInstance();
            await instance.initFormValueByField(field);

            expect(instance.objectType, 'object option overrides object type').to.equal('Ticket');
            expect(instance.loadingOptions, 'loading options are applied').to.deep.equal(loadingValue);
            expect(instance.loadingOptions === loadingValue, 'loading options are deep cloned').to.be.false;
            expect(instance.specificLoadingOptions, 'specific loading options are applied').to.equal(specificValue);
            expect(instance.objectIds, 'object ids are applied').to.deep.equal([1, 2]);
            expect(instance.uniqueNodes, 'unique option is applied when count max allows it').to.be.false;
            expect(instance.showInvalidNodes, 'show invalid option is applied').to.be.true;
            expect(instance.isInvalidClickable, 'invalid clickable option is applied').to.be.true;
            expect(instance.useTextAsId, 'text as id option is booleanized').to.be.true;
            expect(instance.isAutoComplete, 'autocomplete object enables autocomplete').to.be.true;
            expect(instance.autoCompleteConfiguration, 'autocomplete configuration object is reused').to.equal(autoValue);
            expect(instance.multiselect, 'multiselect option wins').to.be.false;
            expect(instance.maxSelectCount, 'count max option is applied').to.equal(2);
            expect(instance.minSelectCount, 'count min option is applied').to.equal(2);
            expect(instance.freeText, 'free text option is applied').to.be.true;
            expect(instance.translatable, 'translatable option is applied').to.be.false;
            expect(instance.structureOption, 'structure option is applied').to.be.false;
            expect(instance.isEmpty, 'empty flag is applied').to.be.true;
            expect(instance.fieldOptions, 'field options are stored').to.equal(field.options);
            expect(instance.newInitialStateCalls.some((c: any) => c.key === 'multiselect'), 'multiselect initial state is updated').to.be.true;
        });

        it('Should force single select for count max one and ignore zero counts', async () => {
            const instance = createInstance({ maxSelectCount: 5, minSelectCount: 5 });

            const field: any = {
                options: [
                    { option: ObjectReferenceOptions.MULTISELECT, value: true },
                    { option: ObjectReferenceOptions.COUNT_MAX, value: 1 },
                    { option: ObjectReferenceOptions.COUNT_MIN, value: 1 }
                ]
            };

            await instance.initFormValueByField(field);

            expect(instance.maxSelectCount, 'count max one is applied').to.equal(1);
            expect(instance.minSelectCount, 'count min one is applied').to.equal(1);
            expect(instance.multiselect, 'count max one forces single select').to.be.false;

            const zeroField: any = {
                options: [
                    { option: ObjectReferenceOptions.COUNT_MAX, value: 0 },
                    { option: ObjectReferenceOptions.COUNT_MIN, value: 0 }
                ]
            };

            await instance.initFormValueByField(zeroField);

            expect(instance.maxSelectCount, 'zero count max is ignored by OR fallback').to.equal(1);
            expect(instance.minSelectCount, 'zero count min is ignored by OR fallback').to.equal(1);
        });

        it('Should create a default autocomplete configuration for boolean true', async () => {
            const instance = createInstance();

            const field: any = {
                options: [
                    { option: ObjectReferenceOptions.AUTOCOMPLETE, value: true }
                ]
            };

            await instance.initFormValueByField(field);

            expect(instance.isAutoComplete, 'boolean true enables autocomplete').to.be.true;
            expect(instance.autoCompleteConfiguration, 'default autocomplete configuration is created').to.be.instanceOf(AutoCompleteConfiguration);
        });

        it('Should map deprecated object reference input component', async () => {
            const instance = createInstance({ inputComponentId: 'object-reference-input' });

            await instance.initFormValueByField({ options: [] });

            expect(instance.inputComponentId, 'deprecated component is mapped to select input').to.equal('select-form-input');
        });

        it('Should keep invalid clickable true when option value is false', async () => {
            const instance = createInstance({ isInvalidClickable: true });

            const field: any = {
                options: [
                    { option: FormFieldOptions.INVALID_CLICKABLE, value: false }
                ]
            };

            await instance.initFormValueByField(field);

            // SUSPECTED BUG: false option value cannot reset isInvalidClickable because the code uses ||.
            expect(instance.isInvalidClickable, 'current behaviour keeps true when option is false').to.be.true;
        });

        it('Should apply defaults when options are absent', async () => {
            const instance = createInstance({ specificLoadingOptions: { keep: true } });

            await instance.initFormValueByField({ options: [] });

            expect(instance.freeText, 'free text defaults to false').to.be.false;
            expect(instance.translatable, 'translatable defaults to true').to.be.true;
            expect(instance.structureOption, 'structure option defaults to true').to.be.true;
            expect(instance.objectIds, 'object ids default to null').to.be.null;
            expect(instance.specificLoadingOptions, 'previous specific loading options are kept').to.deep.equal({ keep: true });
        });

    });

    describe('initTreeHandler', () => {

        it('Should create a tree handler, register it and add a selection listener', async () => {
            const instance = createInstance({ multiselect: true });

            await (instance as any).initTreeHandler();

            expect(treeServiceCalls.register.length, 'tree handler is registered').to.equal(1);
            expect(treeServiceCalls.register[0][0], 'registration uses instance id').to.equal('test-instance');
            expect(treeServiceCalls.register[0][1], 'registration passes tree handler').to.equal(instance.treeHandler);
            expect(selectionListenerRegistrations.length, 'selection listener is registered').to.equal(1);
            expect(instance.treeHandler, 'tree handler is created').to.be.instanceOf(TreeHandler);
        });

        it('Should call setSelectedNodes from selection listener only when initialized and single select', async () => {
            const instance = createInstance({ multiselect: false });

            await (instance as any).initTreeHandler();

            let setSelectedCalls = 0;
            instance.setSelectedNodes = async () => {
                setSelectedCalls++;
            };

            const registration = selectionListenerRegistrations[0];

            instance.initialized = false;
            await registration.cb([]);
            expect(setSelectedCalls, 'uninitialized listener must not set selected nodes').to.equal(0);

            instance.initialized = true;
            instance.multiselect = true;
            await registration.cb([]);
            expect(setSelectedCalls, 'multiselect listener must not set selected nodes').to.equal(0);

            instance.multiselect = false;
            await registration.cb([]);
            expect(setSelectedCalls, 'initialized single select listener sets selected nodes').to.equal(1);
        });

    });

    describe('setSelectedNodes', () => {

        it('Should use the first selected node in single select mode', async () => {
            const handler = createTreeHandlerStub();
            handler.selection = [{ id: 5 }];

            const instance = createInstance({ multiselect: false, treeHandler: handler, value: null });
            const setFormValueCalls: any[] = [];
            instance.setFormValue = async (value: any) => {
                setFormValueCalls.push(value);
            };

            await instance.setSelectedNodes();

            expect(setFormValueCalls.length, 'form value is updated').to.equal(1);
            expect(setFormValueCalls[0], 'selected node id becomes value').to.deep.equal([5]);
        });

        it('Should fall back to the current value in single select mode when nothing is selected', async () => {
            const handler = createTreeHandlerStub();
            handler.selection = [];

            const instance = createInstance({ multiselect: false, treeHandler: handler, value: '7' });
            const setFormValueCalls: any[] = [];
            instance.setFormValue = async (value: any) => {
                setFormValueCalls.push(value);
            };

            await instance.setSelectedNodes();

            expect(setFormValueCalls[0], 'current value is preserved as single value').to.deep.equal(['7']);
        });

        it('Should keep untree values, keep selected tree values and drop unselected tree values in multiselect', async () => {
            const handler = createTreeHandlerStub();
            handler.tree = [{ id: 1 }, { id: 2 }, { id: 3 }];
            handler.selection = [{ id: 2 }, { id: 4 }];

            const instance = createInstance({ multiselect: true, treeHandler: handler, value: [1, 2, 5] });
            const setFormValueCalls: any[] = [];
            instance.setFormValue = async (value: any) => {
                setFormValueCalls.push(value);
            };

            await instance.setSelectedNodes();

            expect(setFormValueCalls[0], 'value combines kept, selected and new selected ids').to.deep.equal([2, 5, 4]);
        });

        it('Should set null when no value and no selection exist', async () => {
            const handler = createTreeHandlerStub();
            handler.tree = [];
            handler.selection = [];

            const instance = createInstance({ multiselect: true, treeHandler: handler, value: null });
            const setFormValueCalls: any[] = [];
            instance.setFormValue = async (value: any) => {
                setFormValueCalls.push(value);
            };

            await instance.setSelectedNodes();

            expect(setFormValueCalls[0], 'empty selection becomes null').to.be.null;
        });

    });

    describe('loadSelectableValues', () => {

        it('Should do nothing when the form value is disabled', async () => {
            const instance = createInstance({ enabled: false });
            let prepareCalls: any[] = [];

            instance.prepareSelectableNodes = async (...args: any[]) => {
                prepareCalls.push(args);
            };

            await instance.loadSelectableValues();

            expect(loadObjectsCalls.length, 'disabled value must not load objects').to.equal(0);
            expect(prepareCalls.length, 'disabled value must not prepare nodes').to.equal(0);
        });

        it('Should use search objects in autocomplete mode', async () => {
            const instance = createInstance({ isAutoComplete: true });
            let searchCalls = 0;
            let prepareCalls: any[] = [];

            instance.searchObjects = async () => {
                searchCalls++;
                return [{ ObjectId: 1 }];
            };
            instance.prepareSelectableNodes = async (...args: any[]) => {
                prepareCalls.push(args);
            };

            await instance.loadSelectableValues();

            expect(searchCalls, 'autocomplete searches objects').to.equal(1);
            expect(prepareCalls[0][0], 'search result is prepared').to.deep.equal([{ ObjectId: 1 }]);
        });

        it('Should load possible values when they are defined', async () => {
            const instance = createInstance({ possibleValues: [1, 2] });
            let prepareCalls: any[] = [];

            instance.prepareSelectableNodes = async (...args: any[]) => {
                prepareCalls.push(args);
            };

            await instance.loadSelectableValues();

            expect(loadObjectsCalls.length, 'objects are loaded').to.equal(1);
            expect(loadObjectsCalls[0][1], 'possible values are used as object ids').to.deep.equal([1, 2]);
            expect(prepareCalls.length, 'loaded objects are prepared').to.equal(1);
        });

        it('Should load all objects when allowed and no possible values exist', async () => {
            const instance = createInstance();
            let prepareCalls: any[] = [];

            instance.prepareSelectableNodes = async (...args: any[]) => {
                prepareCalls.push(args);
            };

            await instance.loadSelectableValues(true);

            expect(loadObjectsCalls[0][1], 'null object ids load all objects').to.be.null;
            expect(prepareCalls.length, 'loaded objects are prepared').to.equal(1);
        });

        it('Should not load all objects when allowAll is false', async () => {
            const instance = createInstance();
            let prepareCalls: any[] = [];

            instance.prepareSelectableNodes = async (...args: any[]) => {
                prepareCalls.push(args);
            };

            await instance.loadSelectableValues(false);

            expect(loadObjectsCalls.length, 'no loading happens without possible values').to.equal(0);
            expect(prepareCalls[0][0], 'empty object list is prepared').to.deep.equal([]);
        });

        it('Should add additional values and swallow additional loading errors', async () => {
            const instance = createInstance({ additionalValues: [3] });
            let prepareCalls: any[] = [];

            loadObjectsImpl = async (type: any, ids: any) => {
                if (Array.isArray(ids) && ids.includes(3)) {
                    throw new Error('reject additional');
                }
                return [{ ObjectId: 1 }];
            };

            instance.prepareSelectableNodes = async (...args: any[]) => {
                prepareCalls.push(args);
            };

            await instance.loadSelectableValues();

            expect(loadObjectsCalls.length, 'base and additional values are requested').to.equal(2);
            expect(prepareCalls[0][0], 'failed additional values are ignored').to.deep.equal([{ ObjectId: 1 }]);
        });

        it('Should filter forbidden values', async () => {
            const instance = createInstance({ forbiddenValues: [2] });
            let prepareCalls: any[] = [];

            loadObjectsResult = [{ ObjectId: 1 }, { ObjectId: 2 }];

            instance.prepareSelectableNodes = async (...args: any[]) => {
                prepareCalls.push(args);
            };

            await instance.loadSelectableValues();

            expect(prepareCalls[0][0], 'forbidden object is removed').to.deep.equal([{ ObjectId: 1 }]);
        });

        it('Should forward the sort order flag to node preparation', async () => {
            const instance = createInstance({ loadingOptions: { sortOrder: 'ASC' } });
            let prepareCalls: any[] = [];

            instance.prepareSelectableNodes = async (...args: any[]) => {
                prepareCalls.push(args);
            };

            await instance.loadSelectableValues();

            expect(prepareCalls[0][1], 'existing sort order keeps node order').to.be.true;
        });

    });

    describe('prepareSelectableNodes', () => {

        it('Should abort a previous preparation controller', async () => {
            const instance = createInstance();
            let aborted = false;

            instance.prepareSelectableController = {
                abort: () => {
                    aborted = true;
                },
                signal: { aborted: false }
            };

            await (instance as any).prepareSelectableNodes([]);

            expect(aborted, 'previous preparation is aborted').to.be.true;
            expect(instance.prepareSelectableController, 'controller is reset afterwards').to.be.null;
        });

        it('Should use the object service tree preparation when structure option is enabled', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({
                structureOption: true,
                treeHandler: handler,
                showInvalidNodes: true,
                isInvalidClickable: true,
                translatable: false
            });

            prepareObjectTreeResult = [{ id: 1, label: 'A' }];

            await (instance as any).prepareSelectableNodes([{ ObjectId: 1 }], false);

            expect(prepareObjectTreeCalls.length, 'object tree service is used').to.equal(1);
            expect(prepareObjectTreeCalls[0][0], 'object type is forwarded').to.equal('TestObject');
            expect(prepareObjectTreeCalls[0][1], 'objects are forwarded').to.deep.equal([{ ObjectId: 1 }]);
            expect(prepareObjectTreeCalls[0][2], 'show invalid nodes is forwarded').to.be.true;
            expect(prepareObjectTreeCalls[0][3], 'invalid clickable is forwarded').to.be.true;
            expect(prepareObjectTreeCalls[0][4], 'no parent node is forwarded').to.be.null;
            expect(prepareObjectTreeCalls[0][5], 'translatable flag is forwarded').to.be.false;
            expect(handler.calls.setTree.length, 'tree is set').to.equal(1);
        });

        it('Should create flat tree nodes when structure option is disabled', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ structureOption: false, treeHandler: handler });

            loadObjectsResult = [];
            createTreeNodeImpl = async (object: any) => ({ id: object.ObjectId, label: `label-${object.ObjectId}` });

            await (instance as any).prepareSelectableNodes([{ ObjectId: 1 }, { ObjectId: 2 }], false);

            expect(createTreeNodeCalls.length, 'each object creates a node').to.equal(2);
            expect(handler.calls.setTree[0][0].length, 'two nodes are set').to.equal(2);
        });

        it('Should filter duplicate nodes and sort by label when sort order is not kept', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ structureOption: true, treeHandler: handler });

            prepareObjectTreeResult = [
                { id: 1, label: 'b' },
                { id: 1, label: 'a' },
                { id: 2, label: 'c' }
            ];

            await (instance as any).prepareSelectableNodes([{}], false);

            const nodes = handler.calls.setTree[0][0];

            expect(nodes.length, 'duplicate ids are removed').to.equal(2);
            expect(sortCalls.length, 'nodes are sorted').to.equal(1);
            expect(sortCalls[0][0], 'sorting uses label').to.equal('label');
            expect(sortCalls[0][1], 'sorting uses string data type').to.equal(DataType.STRING);
        });

        it('Should not sort nodes when keepSortOrder is true', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ structureOption: true, treeHandler: handler });

            prepareObjectTreeResult = [
                { id: 2, label: 'b' },
                { id: 1, label: 'a' }
            ];

            await (instance as any).prepareSelectableNodes([{}], true);

            expect(sortCalls.length, 'sort util is not used').to.equal(0);
            expect(handler.calls.setTree[0][0][0].id, 'original order is kept').to.equal(2);
        });

        it('Should mark nodes matching the current value as selected', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ structureOption: true, treeHandler: handler, value: [2] });

            prepareObjectTreeResult = [
                { id: 1, label: 'a' },
                { id: 2, label: 'b' }
            ];

            await (instance as any).prepareSelectableNodes([{}], false);

            const nodes = handler.calls.setTree[0][0];
            const selected = nodes.find((n: any) => n.id === 2);

            expect(selected.selected, 'current value node is selected').to.be.true;
        });

        it('Should not set the tree when the current preparation is aborted', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ structureOption: true, treeHandler: handler });

            prepareObjectTreeImpl = async () => {
                instance.prepareSelectableController.abort();
                return [];
            };

            await (instance as any).prepareSelectableNodes([{}], false);

            expect(handler.calls.setTree.length, 'aborted preparation does not set tree').to.equal(0);
        });

        it('Should set an empty tree when no objects are given', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ treeHandler: handler });

            await (instance as any).prepareSelectableNodes([], false);

            expect(handler.calls.setTree.length, 'tree handler is updated').to.equal(1);
            expect(handler.calls.setTree[0][0], 'empty node list is set').to.deep.equal([]);
        });

    });

    describe('search', () => {

        it('Should load selectable values for autocomplete search', async () => {
            const instance = createInstance({
                isAutoComplete: true,
                autoCompleteConfiguration: new AutoCompleteConfiguration()
            });
            let loadSelectableCalls = 0;

            instance.loadSelectableValues = async () => {
                loadSelectableCalls++;
            };

            await instance.search('abc');

            expect(instance.searchValue, 'search value is stored').to.equal('abc');
            expect(loadSelectableCalls, 'autocomplete reloads selectable values').to.equal(1);
        });

        it('Should filter the tree handler for normal search', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ isAutoComplete: false, treeHandler: handler });

            await instance.search('abc');

            expect(handler.calls.filter.length, 'tree handler filter is called').to.equal(1);
            expect(handler.calls.filter[0][0], 'search value is forwarded').to.equal('abc');
        });

        it('Should reset the tree filter when search value is empty', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ treeHandler: handler });

            await instance.search();

            expect(handler.calls.filter[0][0], 'filter is reset with null').to.be.null;
        });

    });

    describe('searchObjects and cloneLoadingOptions', () => {

        it('Should return no objects when the search value is too short', async () => {
            const instance = createInstance({
                searchValue: 'ab',
                autoCompleteConfiguration: { charCount: 3, limit: 5 }
            });

            const result = await (instance as any).searchObjects();

            expect(result, 'short search value does not search').to.deep.equal([]);
            expect(loadObjectsCalls.length, 'no object loading happens').to.equal(0);
        });

        it('Should return no objects for placeholder search values', async () => {
            const instance = createInstance({
                searchValue: '<KIX placeholder>',
                autoCompleteConfiguration: { charCount: 1, limit: 5 }
            });

            const result = await (instance as any).searchObjects();

            expect(result, 'placeholder search value is ignored').to.deep.equal([]);
            expect(loadObjectsCalls.length, 'no object loading happens').to.equal(0);
        });

        it('Should load objects with cloned loading options when a service exists', async () => {
            const instance = createInstance({
                searchValue: 'abc',
                autoCompleteConfiguration: { charCount: 3, limit: 7 },
                specificLoadingOptions: { special: true }
            });

            loadObjectsResult = [{ ObjectId: 1 }];

            const result = await (instance as any).searchObjects();

            expect(result, 'loaded objects are returned').to.deep.equal([{ ObjectId: 1 }]);
            expect(loadObjectsCalls.length, 'object loading happens').to.equal(1);
            expect(loadObjectsCalls[0][0], 'object type is forwarded').to.equal('TestObject');
            expect(loadObjectsCalls[0][1], 'no explicit ids are forwarded').to.be.null;
            expect(loadObjectsCalls[0][2].limit, 'autocomplete limit is applied').to.equal(7);
            expect(loadObjectsCalls[0][2].searchLimit, 'search limit is applied').to.equal(7);
            expect(loadObjectsCalls[0][3], 'specific loading options are forwarded').to.deep.equal({ special: true });
            expect(loadObjectsCalls[0][4], 'ignore errors flag is false').to.be.false;
            expect(loadObjectsCalls[0][5], 'search flag is true').to.be.true;
            expect(loadObjectsCalls[0][6], 'no third parameter is forwarded').to.be.undefined;
            expect(loadObjectsCalls[0][7], 'instance id is forwarded').to.equal('test-instance');
        });

        it('Should return an empty array when object loading rejects', async () => {
            const instance = createInstance({
                searchValue: 'abc',
                autoCompleteConfiguration: { charCount: 3, limit: 5 }
            });

            loadObjectsImpl = async () => {
                throw new Error('reject');
            };

            const result = await (instance as any).searchObjects();

            expect(result, 'loading errors are swallowed').to.deep.equal([]);
        });

        it('Should return no objects when no object service is registered', async () => {
            serviceRegistryResult = undefined;

            const instance = createInstance({
                searchValue: 'abc',
                autoCompleteConfiguration: { charCount: 3, limit: 5 }
            });

            const result = await (instance as any).searchObjects();

            expect(result, 'without service no objects are loaded').to.deep.equal([]);
            expect(loadObjectsCalls.length, 'without service no loading is attempted').to.equal(0);
        });

        it('Should clone existing loading options safely', async () => {
            const instance = createInstance({
                searchValue: 'abc',
                autoCompleteConfiguration: { limit: 2 },
                loadingOptions: {
                    includes: ['Inc'],
                    expands: ['Exp'],
                    query: ['Q'],
                    sortOrder: 'ASC'
                }
            });

            const options = await (instance as any).cloneLoadingOptions();

            expect(options.limit, 'autocomplete limit is applied').to.equal(2);
            expect(options.searchLimit, 'autocomplete search limit is applied').to.equal(2);
            expect(options.includes, 'includes are copied').to.deep.equal(['Inc']);
            expect(options.expands, 'expands are copied').to.deep.equal(['Exp']);
            expect(options.query, 'query is copied').to.deep.equal(['Q']);
            expect(options.sortOrder, 'sort order is copied').to.equal('ASC');
            expect(prepareLoadingOptionsCalls.length, 'loading options are prepared for search').to.equal(1);
            expect(prepareLoadingOptionsCalls[0][1], 'search value is forwarded').to.equal('abc');
        });

        it('Should create empty option arrays when no loading options exist', async () => {
            const instance = createInstance({
                searchValue: 'abc',
                autoCompleteConfiguration: { limit: 2 },
                loadingOptions: undefined
            });

            const options = await (instance as any).cloneLoadingOptions();

            expect(options.includes, 'includes default to empty array').to.deep.equal([]);
            expect(options.expands, 'expands default to empty array').to.deep.equal([]);
            expect(options.query, 'query defaults to empty array').to.deep.equal([]);
            expect(options.sortOrder, 'sort order remains undefined').to.be.undefined;
        });

    });

    describe('getSelectableTreeNodeValues', () => {

        it('Should return tree nodes or an empty array', () => {
            const handler = createTreeHandlerStub();
            handler.tree = [{ id: 1 }];

            const instance = createInstance({ treeHandler: handler });

            expect(instance.getSelectableTreeNodeValues(), 'tree values are returned').to.deep.equal([{ id: 1 }]);

            instance.treeHandler = undefined;
            expect(instance.getSelectableTreeNodeValues(), 'missing handler returns empty array').to.deep.equal([]);
        });

    });

    describe('getSelectedTreeNodes', () => {

        it('Should reload selected nodes on demand and return them', async () => {
            const instance = createInstance();
            let loadSelectedCalls = 0;

            instance.loadSelectedValues = async () => {
                loadSelectedCalls++;
                instance.selectedNodes = [{ id: 1 }];
            };

            const nodes = await instance.getSelectedTreeNodes(true);

            expect(loadSelectedCalls, 'reload triggers loading').to.equal(1);
            expect(nodes, 'selected nodes are returned').to.deep.equal([{ id: 1 }]);
        });

    });

    describe('loadSelectedValues', () => {

        it('Should deselect everything when no value is defined', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ treeHandler: handler, value: undefined });

            await instance.loadSelectedValues();

            expect(handler.calls.selectNone.length, 'selection is cleared').to.equal(1);
            expect(handler.calls.selectNone[0][0], 'clear selection is silent').to.be.true;
            expect(instance.selectedNodes, 'no selected nodes remain').to.deep.equal([]);
        });

        it('Should handle a defined value without tree handler gracefully', async () => {
            const instance = createInstance({ treeHandler: undefined, value: 1 });

            await instance.loadSelectedValues();

            expect(instance.selectedNodes, 'without handler no nodes can be selected').to.deep.equal([]);
        });

        it('Should load numeric ids and add non numeric ids as free text nodes', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({
                treeHandler: handler,
                objectType: 'Ticket',
                useTextAsId: false,
                freeText: false,
                value: [1, '2', 'x']
            });

            const loadNodesCalls: any[] = [];
            instance.loadNodes = async (ids: any[]) => {
                loadNodesCalls.push(ids);
                return [{ id: 1 }, { id: 2 }];
            };

            await instance.loadSelectedValues();

            expect(loadNodesCalls.length, 'loadable ids are loaded').to.equal(1);
            expect(loadNodesCalls[0], 'numeric ids are selected for loading').to.deep.equal([1, '2']);
            expect(instance.selectedNodes.length, 'non numeric value becomes free text node').to.equal(3);
            expect(instance.selectedNodes.some((n: any) => String(n.id) === 'x'), 'free text node is added').to.be.true;
            expect(handler.calls.setSelection.length, 'selection is applied').to.equal(1);
        });

        it('Should load text ids when useTextAsId is active and keep placeholders as free text', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({
                treeHandler: handler,
                objectType: 'Ticket',
                useTextAsId: true,
                value: ['abc', '<KIX_X>']
            });

            const loadNodesCalls: any[] = [];
            instance.loadNodes = async (ids: any[]) => {
                loadNodesCalls.push(ids);
                return [{ id: 'abc' }];
            };

            await instance.loadSelectedValues();

            expect(loadNodesCalls[0], 'text id is loaded').to.deep.equal(['abc']);
            expect(instance.selectedNodes.some((n: any) => String(n.id) === '<KIX_X>'), 'placeholder is kept as free text').to.be.true;
        });

        it('Should filter values by possible and additional values', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({
                treeHandler: handler,
                objectType: 'Ticket',
                possibleValues: [1],
                additionalValues: [2],
                value: [1, 2, 3]
            });

            const loadNodesCalls: any[] = [];
            instance.loadNodes = async (ids: any[]) => {
                loadNodesCalls.push(ids);
                return [{ id: 1 }, { id: 2 }];
            };

            await instance.loadSelectedValues();

            expect(loadNodesCalls[0], 'only allowed values are loaded').to.deep.equal([1, 2]);
            expect(instance.selectedNodes.length, 'filtered value 3 is not added').to.equal(2);

            // SUSPECTED BUG: additionalValues are pushed into possibleValues, mutating the original array.
            expect(instance.possibleValues, 'current implementation mutates possible values').to.deep.equal([1, 2]);
        });

        it('Should add free text nodes when free text is enabled', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({
                treeHandler: handler,
                objectType: 'Ticket',
                freeText: true,
                value: ['a']
            });

            let loadNodesCalls = 0;
            instance.loadNodes = async () => {
                loadNodesCalls++;
                return [];
            };

            await instance.loadSelectedValues();

            expect(loadNodesCalls, 'no loadable ids exist').to.equal(0);
            expect(instance.selectedNodes.length, 'free text node is created').to.equal(1);
            expect(String(instance.selectedNodes[0].id), 'free text value is used as id').to.equal('a');
        });

        it('Should deduplicate selected nodes', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({
                treeHandler: handler,
                objectType: 'Ticket',
                value: [1]
            });

            instance.loadNodes = async () => [{ id: 1 }, { id: 1 }];

            await instance.loadSelectedValues();

            expect(instance.selectedNodes.length, 'duplicate nodes are removed').to.equal(1);
        });

        it('Should sort selected nodes numerically', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({
                treeHandler: handler,
                objectType: 'Ticket',
                value: [1, 2]
            });

            instance.loadNodes = async () => [{ id: 2 }, { id: 1 }];

            await instance.loadSelectedValues();

            expect(instance.selectedNodes.map((n: any) => n.id), 'nodes are sorted by numeric id').to.deep.equal([1, 2]);
        });

        it('Should reuse a running load promise', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({
                treeHandler: handler,
                objectType: 'Ticket',
                value: [1]
            });

            let loadNodesCalls = 0;
            instance.loadNodes = async () => {
                loadNodesCalls++;
                await tick();
                return [{ id: 1 }];
            };

            const p1 = instance.loadSelectedValues();
            const p2 = instance.loadSelectedValues();

            await Promise.all([p1, p2]);

            expect(loadNodesCalls, 'concurrent calls share one load run').to.equal(1);
        });

    });

    describe('loadNodes', () => {

        it('Should load objects without loading options when autocomplete is disabled', async () => {
            const instance = createInstance({ isAutoComplete: false, showInvalidNodes: false });

            loadObjectsResult = [{ ObjectId: 1, Label: 'One' }];

            const nodes = await (instance as any).loadNodes([1], false);

            expect(loadObjectsCalls.length, 'objects are loaded').to.equal(1);
            expect(loadObjectsCalls[0][1], 'ids are forwarded').to.deep.equal([1]);
            expect(loadObjectsCalls[0][2], 'no loading options are used').to.be.null;
            expect(loadObjectsCalls[0][3], 'no specific loading options are used').to.be.null;
            expect(loadObjectsCalls[0][4], 'single object loading flag is true').to.be.true;
            expect(loadObjectsCalls[0][5], 'second flag is null').to.be.null;
            expect(loadObjectsCalls[0][6], 'third flag is true').to.be.true;
            expect(nodes.length, 'one node is created').to.equal(1);
            expect(nodes[0].selected, 'node is selected').to.be.true;
        });

        it('Should use cloned loading options when autocomplete is enabled', async () => {
            const instance = createInstance({
                isAutoComplete: true,
                autoCompleteConfiguration: { limit: 5 },
                searchValue: 'abc',
                specificLoadingOptions: { spec: true }
            });

            loadObjectsResult = [{ ObjectId: 1 }];

            await (instance as any).loadNodes([1], true);

            expect(loadObjectsCalls.length, 'objects are loaded').to.equal(1);
            expect(loadObjectsCalls[0][2].limit, 'cloned autocomplete limit is used').to.equal(5);
            expect(loadObjectsCalls[0][3], 'specific loading options are forwarded').to.deep.equal({ spec: true });
        });

        it('Should use separate loading when loadObjectsSeparately is enabled', async () => {
            const instance = createInstance({ isAutoComplete: false });
            instance.loadObjectsSeparately = true;

            const separateCalls: any[] = [];
            instance.getObjectsSeparately = async (ids: any[]) => {
                separateCalls.push(ids);
                return [{ ObjectId: 9 }];
            };

            const nodes = await (instance as any).loadNodes([9], false);

            expect(separateCalls.length, 'separate loading is used').to.equal(1);
            expect(loadObjectsCalls.length, 'central loading is skipped').to.equal(0);
            expect(nodes[0].id, 'separately loaded object becomes node').to.equal(9);
        });

        it('Should return an empty array when loading rejects', async () => {
            const instance = createInstance({ isAutoComplete: false });

            loadObjectsImpl = async () => {
                throw new Error('reject');
            };

            const nodes = await (instance as any).loadNodes([1], false);

            expect(nodes, 'errors are swallowed').to.deep.equal([]);
        });

        it('Should skip null nodes and use instance showInvalidNodes by default', async () => {
            const instance = createInstance({ isAutoComplete: false, showInvalidNodes: true });

            loadObjectsResult = [{ ObjectId: 1 }];
            createTreeNodeImpl = async () => null;

            const nodes = await (instance as any).loadNodes([1]);

            expect(nodes, 'null nodes are skipped').to.deep.equal([]);
            expect(createTreeNodeCalls[0][1], 'default show invalid nodes comes from instance').to.be.true;
        });

    });

    describe('getObjectsSeparately', () => {

        it('Should wrap scalar ids and load each id separately', async () => {
            const instance = createInstance({ loadingOptions: { filter: [] }, specificLoadingOptions: { spec: 1 } });

            loadObjectsImpl = async (type: any, ids: any[]) => [{ ObjectId: ids[0] }];

            const objects = await (instance as any).getObjectsSeparately(5);

            expect(loadObjectsCalls.length, 'one request is made').to.equal(1);
            expect(loadObjectsCalls[0][1], 'scalar id is wrapped').to.deep.equal([5]);
            expect(objects, 'loaded objects are returned').to.deep.equal([{ ObjectId: 5 }]);
        });

        it('Should return only fulfilled loading results', async () => {
            const instance = createInstance();

            loadObjectsImpl = async (type: any, ids: any[]) => {
                if (ids[0] === 1) {
                    return [{ ObjectId: 1 }];
                }
                throw new Error('reject');
            };

            const objects = await (instance as any).getObjectsSeparately([1, 2]);

            expect(objects, 'rejected loads are filtered out').to.deep.equal([{ ObjectId: 1 }]);
        });

    });

    describe('removeValue', () => {

        it('Should deselect the removed node and update the multiselect value', async () => {
            const handler = createTreeHandlerStub();
            handler.selectedNodes = [{ id: 1 }];

            const instance = createInstance({ multiselect: true, treeHandler: handler, value: [1, 2] });
            const setFormValueCalls: any[] = [];

            instance.setFormValue = async (value: any, force?: boolean) => {
                setFormValueCalls.push({ value, force });
            };

            await instance.removeValue(1);

            expect(handler.calls.setSelection.length, 'node is deselected before value update').to.equal(1);
            expect(handler.calls.setSelection[0][1], 'selection is not added').to.be.false;
            expect(setFormValueCalls.length, 'value is updated').to.equal(1);
            expect(setFormValueCalls[0].value, 'removed value is missing').to.deep.equal([2]);
            expect(setFormValueCalls[0].force, 'update is forced').to.be.true;
        });

        it('Should not update the value when the value is not part of the current array', async () => {
            const handler = createTreeHandlerStub();
            handler.selectedNodes = [];

            const instance = createInstance({ multiselect: true, treeHandler: handler, value: [2] });
            const setFormValueCalls: any[] = [];

            instance.setFormValue = async (value: any, force?: boolean) => {
                setFormValueCalls.push({ value, force });
            };

            await instance.removeValue(1);

            expect(setFormValueCalls.length, 'unknown value does not change form value').to.equal(0);
        });

        it('Should clear the value in single select mode', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ multiselect: false, treeHandler: handler, value: [1] });
            const setFormValueCalls: any[] = [];

            instance.setFormValue = async (value: any, force?: boolean) => {
                setFormValueCalls.push({ value, force });
            };

            await instance.removeValue(1);

            expect(handler.calls.selectNone.length, 'selection is cleared').to.equal(1);
            expect(setFormValueCalls[0].value, 'value becomes null').to.be.null;
            expect(setFormValueCalls[0].force, 'clearing is forced').to.be.true;
        });

        it('Should clear the value when multiselect is active but value is not an array', async () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ multiselect: true, treeHandler: handler, value: '1' });
            const setFormValueCalls: any[] = [];

            instance.setFormValue = async (value: any, force?: boolean) => {
                setFormValueCalls.push({ value, force });
            };

            await instance.removeValue(1);

            expect(handler.calls.selectNone.length, 'selection is cleared').to.equal(1);
            expect(setFormValueCalls[0].value, 'value becomes null').to.be.null;
        });

    });

    describe('selectAll and update', () => {

        it('Should forward select all to the tree handler', () => {
            const handler = createTreeHandlerStub();
            const instance = createInstance({ treeHandler: handler });

            instance.selectAll();

            expect(handler.calls.selectAll.length, 'tree handler selects all').to.equal(1);
        });

        it('Should reload selectable and selected values on update', async () => {
            const instance = createInstance();
            const calls: string[] = [];

            instance.loadSelectableValues = async () => {
                calls.push('selectable');
            };
            instance.loadSelectedValues = async () => {
                calls.push('selected');
            };

            await instance.update();

            expect(calls, 'both reload steps are executed').to.deep.equal(['selectable', 'selected']);
        });

    });

    describe('prepareOverlayIcons', () => {

        it('Should add overlay icons for ticket forms', async () => {
            const instance = createInstance({
                context: {
                    getFormManager: () => ({
                        getForm: () => ({ objectType: KIXObjectType.TICKET })
                    })
                }
            });

            const nodes: any[] = [{ id: 1 }];
            const result = await (instance as any).prepareOverlayIcons(nodes);

            expect(labelCalls.length, 'label service is asked for overlay').to.equal(1);
            expect(labelCalls[0][0], 'ticket object type is used').to.equal(KIXObjectType.TICKET);
            expect(labelCalls[0][1], 'property is used').to.equal('TestProperty');
            expect(labelCalls[0][2], 'node id is used').to.equal(1);
            expect(result[0].overlay, 'overlay is assigned').to.deep.equal({ cssClass: 'overlay' });
        });

        it('Should not add overlay icons for non ticket forms', async () => {
            const instance = createInstance({
                context: {
                    getFormManager: () => ({
                        getForm: () => ({ objectType: 'Other' })
                    })
                }
            });

            const nodes: any[] = [{ id: 1 }];
            await (instance as any).prepareOverlayIcons(nodes);

            expect(labelCalls.length, 'label service is not used').to.equal(0);
            expect(nodes[0].overlay, 'no overlay is assigned').to.be.undefined;
        });

        it('Should return the input unchanged when no nodes or no overlay are given', async () => {
            const instance = createInstance({
                context: {
                    getFormManager: () => ({
                        getForm: () => ({ objectType: KIXObjectType.TICKET })
                    })
                }
            });

            labelOverlayResult = null;
            const nodes: any[] = [{ id: 1 }];
            const result = await (instance as any).prepareOverlayIcons(nodes);

            expect(result[0].overlay, 'no overlay is assigned when service returns nothing').to.be.undefined;

            const nullResult = await (instance as any).prepareOverlayIcons(null);
            expect(nullResult, 'null input is returned as null').to.be.null;
        });

    });

    describe('addPossibleValues and removePossibleValues', () => {

        it('Should call super and reload selectable values when adding possible values', async () => {
            const instance = createInstance();
            let loadSelectableCalls = 0;

            instance.loadSelectableValues = async () => {
                loadSelectableCalls++;
            };

            await instance.addPossibleValues([1]);

            expect(instance.superAddPossibleValuesCalls[0], 'super receives values').to.deep.equal([1]);
            expect(loadSelectableCalls, 'selectable values are reloaded').to.equal(1);
        });

        it('Should call super and reload selectable values when removing possible values', async () => {
            const instance = createInstance();
            let loadSelectableCalls = 0;

            instance.loadSelectableValues = async () => {
                loadSelectableCalls++;
            };

            await instance.removePossibleValues([1]);

            expect(instance.superRemovePossibleValuesCalls[0], 'super receives values').to.deep.equal([1]);
            expect(loadSelectableCalls, 'selectable values are reloaded').to.equal(1);
        });

    });

    describe('prepareFilter', () => {

        it('Should clone existing filter and append full text filter', async () => {
            const instance = createInstance({
                loadingOptions: { filter: [{ field: 'a', value: 'b' }] },
                searchValue: 'abc'
            });

            const service = {
                prepareFullTextFilter: async (...args: any[]) => {
                    servicePrepareFilterCalls.push(args);
                    return [{ field: 'full' }];
                }
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            await (instance as any).prepareFilter(loadingOptions, service);

            expect(loadingOptions.filter, 'existing and full text filters are combined').to.deep.equal([
                { field: 'a', value: 'b' },
                { field: 'full' }
            ]);
            expect(instance.loadingOptions.filter.length, 'original filter is not mutated').to.equal(1);
            expect(servicePrepareFilterCalls.length, 'full text filter is requested').to.equal(1);
        });

        it('Should not append full text filter when a string criterion contains the search placeholder', async () => {
            const token = typeof (SearchProperty as any).SEARCH_VALUE === 'string'
                ? (SearchProperty as any).SEARCH_VALUE
                : '<KIX_SEARCH_VALUE>';

            const instance = createInstance({
                loadingOptions: { filter: [{ value: token }] },
                searchValue: 'abc'
            });

            const service = {
                prepareFullTextFilter: async (...args: any[]) => {
                    servicePrepareFilterCalls.push(args);
                    return [{ field: 'full' }];
                }
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            await (instance as any).prepareFilter(loadingOptions, service);

            expect(servicePrepareFilterCalls.length, 'placeholder prevents additional full text filter').to.equal(0);
            expect(loadingOptions.filter.length, 'existing filter is kept').to.equal(1);
        });

        it('Should not append full text filter when an array criterion contains the search placeholder', async () => {
            const instance = createInstance({
                loadingOptions: { filter: [{ value: ['other', (SearchProperty as any).SEARCH_VALUE] }] },
                searchValue: 'abc'
            });

            const service = {
                prepareFullTextFilter: async (...args: any[]) => {
                    servicePrepareFilterCalls.push(args);
                    return [{ field: 'full' }];
                }
            };

            const loadingOptions = new KIXObjectLoadingOptions();
            await (instance as any).prepareFilter(loadingOptions, service);

            expect(servicePrepareFilterCalls.length, 'placeholder in array prevents full text filter').to.equal(0);
        });

        it('Should create an empty filter when no service is available', async () => {
            const instance = createInstance({
                loadingOptions: { filter: [] },
                searchValue: 'abc'
            });

            const loadingOptions = new KIXObjectLoadingOptions();
            await (instance as any).prepareFilter(loadingOptions, null);

            expect(loadingOptions.filter, 'filter remains empty').to.deep.equal([]);
        });

    });

    describe('setDefaultValue', () => {

        it('Should set the default value in non-restored admin context', async () => {
            const instance = createInstance({
                context: {
                    descriptor: { contextMode: 'Admin' },
                    getAdditionalInformation: () => false
                }
            });

            const field: any = { defaultValue: { value: 7 } };
            await (instance as any).setDefaultValue(field);

            expect(instance.defaultValue, 'default value is set directly').to.equal(7);
            // superSetDefaultValueCalls is only created by the super stub when super is called.
            expect((instance.superSetDefaultValueCalls || []).length, 'super default handling is skipped').to.equal(0);
        });

        it('Should not set the default value in restored admin context', async () => {
            const instance = createInstance({
                context: {
                    descriptor: { contextMode: 'Admin' },
                    getAdditionalInformation: () => true
                }
            });

            const field: any = { defaultValue: { value: 7 } };
            await (instance as any).setDefaultValue(field);

            expect(instance.defaultValue, 'restored context keeps current value').to.be.undefined;
            // superSetDefaultValueCalls is only created by the super stub when super is called.
            expect((instance.superSetDefaultValueCalls || []).length, 'super default handling is skipped').to.equal(0);
        });

        it('Should call super default handling outside admin context', async () => {
            const instance = createInstance({
                context: {
                    descriptor: { contextMode: 'Agent' },
                    getAdditionalInformation: () => false
                }
            });

            const field: any = { defaultValue: { value: 7 } };
            await (instance as any).setDefaultValue(field);

            expect(instance.superSetDefaultValueCalls.length, 'super default handling is used').to.equal(1);
            expect(instance.defaultValue, 'super stub applies default value').to.equal(7);
        });

    });

    describe('isInitialized and dependencyValueChanged', () => {

        it('Should expose the initialization state', () => {
            const instance = createInstance();

            expect(instance.isInitialized(), 'initial state is false').to.be.false;

            instance.initialized = true;
            expect(instance.isInitialized(), 'state follows internal flag').to.be.true;
        });

        it('Should reload selectable and selected values when a dependency changes', () => {
            const instance = createInstance();
            const calls: string[] = [];

            instance.loadSelectableValues = async () => {
                calls.push('selectable');
            };
            instance.loadSelectedValues = async () => {
                calls.push('selected');
            };

            instance.dependencyValueChanged({} as any);

            return tick().then(() => {
                expect(calls, 'dependency change reloads both value sets').to.deep.equal(['selectable', 'selected']);
            });
        });

    });

});
