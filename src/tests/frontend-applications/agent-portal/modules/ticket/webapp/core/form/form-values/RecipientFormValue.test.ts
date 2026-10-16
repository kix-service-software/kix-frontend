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

import { RecipientFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/form-values/RecipientFormValue';
import { SelectObjectFormValue } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/SelectObjectFormValue';
import { KIXObjectService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { LabelService } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/LabelService';
import { TreeNode, TreeUtil } from '../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/tree';
import { SortUtil } from '../../../../../../../../../frontend-applications/agent-portal/model/SortUtil';
import { DataType } from '../../../../../../../../../frontend-applications/agent-portal/model/DataType';
import { KIXObjectType } from '../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { AutoCompleteConfiguration } from '../../../../../../../../../frontend-applications/agent-portal/model/configuration/AutoCompleteConfiguration';
import { FormContext } from '../../../../../../../../../frontend-applications/agent-portal/model/configuration/FormContext';
import { ArticleProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';
import { FormValueProperty } from '../../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValueProperty';
import addrparser from 'address-rfc2822';

chai.use(chaiAsPromised);
const expect = chai.expect;

const NON_EDIT_CONTEXT: any = 'NEW';

describe('frontend-applications / agent-portal / modules / ticket / webapp / core / form / form-values / RecipientFormValue', () => {

    const selectProto: any = SelectObjectFormValue.prototype;

    const originalProto: any = {
        initFormValue: selectProto.initFormValue,
        destroy: selectProto.destroy,
        enable: selectProto.enable,
        disable: selectProto.disable,
        setFormValue: selectProto.setFormValue,
        setNewInitialState: selectProto.setNewInitialState,
        searchObjects: selectProto.searchObjects,
        setObjectValue: selectProto.setObjectValue,
        initFormValueByField: selectProto.initFormValueByField,
        handlePlaceholders: selectProto.handlePlaceholders
    };

    const originalLoadObjects = (KIXObjectService as any).loadObjects;
    const originalLabelGetInstance = (LabelService as any).getInstance;
    const originalSortObjects = (SortUtil as any).sortObjects;
    const originalFindNode = (TreeUtil as any).findNode;
    const originalAddrParse = (addrparser as any).parse;

    let baseCalls: string[] = [];
    let enableCalls = 0;
    let disableCalls: any[][] = [];
    let setFormValueCalls: any[] = [];
    let setNewInitialStateCalls: Array<{ property: any; value: any }> = [];
    let superSearchResult: any[] = [];
    let superSetObjectValueCalls: any[] = [];
    let superInitFormValueByFieldCalls: any[] = [];
    let superHandlePlaceholdersCalls: any[] = [];
    let superHandlePlaceholdersReturnInput = true;
    let superHandlePlaceholdersResult: any;

    let loadObjectsCalls: any[][] = [];
    let loadObjectsResults: any[] = [];
    let loadObjectsImpl: ((...args: any[]) => Promise<any>) | null = null;

    let labelObjectName = 'Contact';
    let labelObjectTextImpl: ((obj: any) => string) | null = null;
    let labelObjectIcon = 'test-icon';
    let labelCalls = {
        getObjectName: [] as any[][],
        getObjectText: [] as any[][],
        getObjectIcon: [] as any[]
    };

    let sortCalls: any[] = [];
    let findNodeCalls: any[] = [];
    let parseCalls: string[] = [];
    let parseImpl: ((value: string) => any) | null = null;

    // Some base-class properties may already be defined as non-configurable.
    // In that case, redefining them with configurable: true throws. Fall back
    // to assignment or a value-only definition instead of aborting every test.
    function defineProp(target: any, property: string, value: any): void {
        const descriptor = Object.getOwnPropertyDescriptor(target, property);

        if (!descriptor || descriptor.configurable) {
            try {
                Object.defineProperty(target, property, {
                    value,
                    writable: true,
                    configurable: true,
                    enumerable: true
                });
                return;
            } catch (error) {
                // fall through to alternative assignment
            }
        }

        if (descriptor && typeof descriptor.set === 'function') {
            try {
                descriptor.set.call(target, value);
                return;
            } catch (error) {
                // fall through
            }
        }

        if (descriptor && descriptor.writable) {
            try {
                Object.defineProperty(target, property, { value });
                return;
            } catch (error) {
                // fall through
            }
        }

        try {
            target[property] = value;
        } catch (error) {
            // If the property cannot be written, keep the test running and let
            // the assertions characterize the observable behaviour.
        }
    }

    function createTreeHandler(): any {
        return {
            setTreeCalls: [] as any[][],
            setSelectionCalls: [] as any[][],
            selectNoneCalls: [] as any[][],
            setTree(...args: any[]): void {
                this.setTreeCalls.push(args);
            },
            setSelection(...args: any[]): void {
                this.setSelectionCalls.push(args);
            },
            selectNone(...args: any[]): void {
                this.selectNoneCalls.push(args);
            }
        };
    }

    function createMapper(options: any = {}): { mapper: any; object: any } {
        const objectTarget: any = {
            addBindingCalls: [] as any[][],
            removeBindingsCalls: [] as any[][],
            addBinding(...args: any[]): string {
                this.addBindingCalls.push(args);
                return options.bindingId ?? 'binding-id';
            },
            removeBindings(...args: any[]): void {
                this.removeBindingsCalls.push(args);
            }
        };

        const objectProxy: any = new Proxy(objectTarget, {
            get(target: any, property: any): any {
                if (property === 'then') {
                    return undefined;
                }
                if (typeof property === 'symbol') {
                    return target[property];
                }
                if (property in target) {
                    return target[property];
                }
                return () => undefined;
            },
            set(target: any, property: any, value: any): boolean {
                target[property] = value;
                return true;
            }
        });

        const mapperTarget: any = {
            object: objectProxy,
            findFormValue: options.findFormValue ?? (() => undefined),
            formContext: options.formContext ?? NON_EDIT_CONTEXT,
            objectFormHandler: {
                configurationMode: options.configurationMode ?? false
            }
        };

        const mapperProxy: any = new Proxy(mapperTarget, {
            get(target: any, property: any): any {
                if (property === 'then') {
                    return undefined;
                }
                if (typeof property === 'symbol') {
                    return target[property];
                }
                if (property in target) {
                    return target[property];
                }
                return () => undefined;
            },
            set(target: any, property: any, value: any): boolean {
                target[property] = value;
                return true;
            }
        });

        return { mapper: mapperProxy, object: objectProxy };
    }

    function createInstance(property: any = ArticleProperty.TO, options: any = {}): RecipientFormValue {
        const { mapper, object } = createMapper(options);
        const parent: any = {
            addFormValue: () => undefined,
            removeFormValue: () => undefined
        };

        const instance = new RecipientFormValue(property, object, mapper, parent);

        defineProp(instance, 'formValues', options.formValues ?? []);
        defineProp(instance, 'value', options.value);
        defineProp(instance, 'defaultValue', options.defaultValue);
        defineProp(instance, 'visible', options.visible ?? false);
        defineProp(instance, 'required', options.required ?? false);
        defineProp(instance, 'enabled', options.enabled ?? false);
        defineProp(instance, 'fieldId', options.fieldId);
        defineProp(instance, 'isConfigurable', options.isConfigurable ?? false);
        defineProp(instance, 'treeHandler', options.treeHandler);
        defineProp(instance, 'selectedNodes', options.selectedNodes ?? []);

        return instance;
    }

    function initialStateCalls(property: any, value: any): number {
        return setNewInitialStateCalls.filter((c) => c.property === property && c.value === value).length;
    }

    beforeEach(() => {
        baseCalls = [];
        enableCalls = 0;
        disableCalls = [];
        setFormValueCalls = [];
        setNewInitialStateCalls = [];
        superSearchResult = [];
        superSetObjectValueCalls = [];
        superInitFormValueByFieldCalls = [];
        superHandlePlaceholdersCalls = [];
        superHandlePlaceholdersReturnInput = true;
        superHandlePlaceholdersResult = undefined;

        loadObjectsCalls = [];
        loadObjectsResults = [];
        loadObjectsImpl = null;

        labelObjectName = 'Contact';
        labelObjectTextImpl = null;
        labelObjectIcon = 'test-icon';
        labelCalls = {
            getObjectName: [],
            getObjectText: [],
            getObjectIcon: []
        };

        sortCalls = [];
        findNodeCalls = [];
        parseCalls = [];
        parseImpl = null;

        selectProto.initFormValue = async function (this: any): Promise<void> {
            baseCalls.push('initFormValue');
        };

        selectProto.destroy = function (this: any): void {
            baseCalls.push('destroy');
        };

        selectProto.enable = async function (this: any): Promise<void> {
            enableCalls++;
            this.enabled = true;
        };

        selectProto.disable = async function (this: any, ...args: any[]): Promise<void> {
            disableCalls.push(args);
            this.enabled = false;
        };

        selectProto.setFormValue = async function (this: any, value: any): Promise<void> {
            setFormValueCalls.push(value);
            this.value = value;
        };

        selectProto.setNewInitialState = function (this: any, property: any, value: any): void {
            setNewInitialStateCalls.push({ property, value });
        };

        selectProto.searchObjects = async function (this: any): Promise<any[]> {
            baseCalls.push('searchObjects');
            return superSearchResult;
        };

        selectProto.setObjectValue = async function (this: any, value: any): Promise<void> {
            superSetObjectValueCalls.push(value);
        };

        selectProto.initFormValueByField = async function (this: any, field: any): Promise<void> {
            superInitFormValueByFieldCalls.push(field);
        };

        selectProto.handlePlaceholders = async function (this: any, value: any): Promise<any> {
            superHandlePlaceholdersCalls.push(value);
            return superHandlePlaceholdersReturnInput ? value : superHandlePlaceholdersResult;
        };

        (KIXObjectService as any).loadObjects = async (...args: any[]): Promise<any> => {
            loadObjectsCalls.push(args);
            if (loadObjectsImpl) {
                return loadObjectsImpl(...args);
            }
            if (loadObjectsResults.length) {
                return loadObjectsResults.shift();
            }
            return [];
        };

        (LabelService as any).getInstance = () => ({
            getObjectName: async (...args: any[]): Promise<string> => {
                labelCalls.getObjectName.push(args);
                return labelObjectName;
            },
            getObjectText: async (...args: any[]): Promise<string> => {
                labelCalls.getObjectText.push(args);
                const obj = args[0];
                if (labelObjectTextImpl) {
                    return labelObjectTextImpl(obj);
                }
                return `${obj?.Firstname} ${obj?.Lastname}`;
            },
            getObjectIcon: (...args: any[]): string => {
                labelCalls.getObjectIcon.push(args);
                return labelObjectIcon;
            }
        });

        (SortUtil as any).sortObjects = (objects: any[], field: string, dataType: any): void => {
            sortCalls.push({ objects, field, dataType });
            if (Array.isArray(objects)) {
                objects.sort((a, b) => String(a[field] ?? '').localeCompare(String(b[field] ?? '')));
            }
        };

        (TreeUtil as any).findNode = (nodes: any[], id: any): any => {
            findNodeCalls.push({ nodes, id });
            return nodes.find((n) => n.id === id);
        };

        (addrparser as any).parse = (value: string): any => {
            parseCalls.push(value);
            if (parseImpl) {
                return parseImpl(value);
            }
            if (!value) {
                return [];
            }
            return value.split(',').map((part) => {
                const trimmed = part.trim();
                const match = trimmed.match(/^"?(.*?)"?\s*<(.+)>$/);
                if (match) {
                    return { phrase: match[1], address: match[2] };
                }
                return { phrase: undefined, address: trimmed };
            });
        };
    });

    afterEach(() => {
        selectProto.initFormValue = originalProto.initFormValue;
        selectProto.destroy = originalProto.destroy;
        selectProto.enable = originalProto.enable;
        selectProto.disable = originalProto.disable;
        selectProto.setFormValue = originalProto.setFormValue;
        selectProto.setNewInitialState = originalProto.setNewInitialState;
        selectProto.searchObjects = originalProto.searchObjects;
        selectProto.setObjectValue = originalProto.setObjectValue;
        selectProto.initFormValueByField = originalProto.initFormValueByField;
        selectProto.handlePlaceholders = originalProto.handlePlaceholders;

        (KIXObjectService as any).loadObjects = originalLoadObjects;
        (LabelService as any).getInstance = originalLabelGetInstance;
        (SortUtil as any).sortObjects = originalSortObjects;
        (TreeUtil as any).findNode = originalFindNode;
        (addrparser as any).parse = originalAddrParse;
    });

    describe('constructor', () => {

        it('Should initialize select and autocomplete defaults', () => {
            const formValue = createInstance();

            expect(formValue.maxSelectCount, 'maximum select count must be unlimited').to.equal(-1);
            expect(formValue.freeText, 'free text must be enabled').to.be.true;
            expect(formValue.objectType, 'object type must default to contact').to.equal(KIXObjectType.CONTACT);
            expect(formValue.isAutoComplete, 'autocomplete must be enabled').to.be.true;
            expect(formValue.multiselect, 'multiselect must be enabled').to.be.true;
            expect(formValue.property, 'constructor property must be stored').to.equal(ArticleProperty.TO);
        });

        it('Should create an autocomplete configuration for contacts', () => {
            const formValue = createInstance();

            expect(formValue.autoCompleteConfiguration, 'autocomplete configuration must exist').to.be.instanceOf(AutoCompleteConfiguration);
            expect(formValue.autoCompleteConfiguration, 'autocomplete configuration must be assigned').to.not.be.undefined;
        });

    });

    describe('initFormValue', () => {

        it('Should call base initialisation', async () => {
            const formValue = createInstance();

            await formValue.initFormValue();

            expect(baseCalls, 'base initFormValue must be called').to.include('initFormValue');
        });

        it('Should fill missing autocomplete result object name from label service', async () => {
            const formValue = createInstance();
            formValue.autoCompleteConfiguration.noResultsObjectName = undefined;
            labelObjectName = 'Contacts';

            await formValue.initFormValue();

            expect(formValue.autoCompleteConfiguration.noResultsObjectName, 'missing object name must be filled').to.equal('Contacts');
            expect(labelCalls.getObjectName.length, 'label service must be asked once').to.equal(1);
            expect(labelCalls.getObjectName[0][0], 'contact object type must be requested').to.equal(KIXObjectType.CONTACT);
        });

        it('Should not overwrite an existing autocomplete result object name', async () => {
            const formValue = createInstance();
            formValue.autoCompleteConfiguration.noResultsObjectName = 'Existing';

            await formValue.initFormValue();

            expect(formValue.autoCompleteConfiguration.noResultsObjectName, 'existing object name must remain').to.equal('Existing');
            expect(labelCalls.getObjectName.length, 'label service must not be asked').to.equal(0);
        });

        it('Should set autocomplete limit to 10 when limit is missing', async () => {
            const formValue = createInstance();
            formValue.autoCompleteConfiguration.limit = undefined;

            await formValue.initFormValue();

            expect(formValue.autoCompleteConfiguration.limit, 'missing limit must default to 10').to.equal(10);
        });

        it('Should keep autocomplete limit 0', async () => {
            const formValue = createInstance();
            formValue.autoCompleteConfiguration.limit = 0;

            await formValue.initFormValue();

            expect(formValue.autoCompleteConfiguration.limit, 'explicit zero limit must remain').to.equal(0);
        });

        it('Should keep an existing autocomplete limit', async () => {
            const formValue = createInstance();
            formValue.autoCompleteConfiguration.limit = 5;

            await formValue.initFormValue();

            expect(formValue.autoCompleteConfiguration.limit, 'existing limit must remain').to.equal(5);
        });

        it('Should call handleEnable for an enabled channel form value', async () => {
            const formValue = createInstance();
            const handleEnableCalls: any[] = [];
            (formValue as any).handleEnable = async (...args: any[]) => {
                handleEnableCalls.push(args);
            };
            (formValue.objectValueMapper as any).findFormValue = () => ({ enabled: true, value: 7 });

            await formValue.initFormValue();

            expect(handleEnableCalls.length, 'handleEnable must be called once').to.equal(1);
            expect(handleEnableCalls[0], 'channel value and init flag must be forwarded').to.deep.equal([7, true]);
        });

        it('Should not call handleEnable when channel form value is missing or disabled', async () => {
            const formValue = createInstance();
            const handleEnableCalls: any[] = [];
            (formValue as any).handleEnable = async (...args: any[]) => {
                handleEnableCalls.push(args);
            };

            (formValue.objectValueMapper as any).findFormValue = () => undefined;
            await formValue.initFormValue();
            expect(handleEnableCalls.length, 'missing channel form value must not trigger handleEnable').to.equal(0);

            (formValue.objectValueMapper as any).findFormValue = () => ({ enabled: false, value: 1 });
            await formValue.initFormValue();
            expect(handleEnableCalls.length, 'disabled channel form value must not trigger handleEnable').to.equal(0);
        });

    });

    describe('postInitFormValue', () => {

        it('Should add a channel binding to the form object', async () => {
            const formValue = createInstance();

            await formValue.postInitFormValue();

            expect(((formValue as any).object as any).addBindingCalls.length, 'object binding must be added').to.equal(1);
            expect(((formValue as any).object as any).addBindingCalls[0][0], 'binding must be for channel id').to.equal(ArticleProperty.CHANNEL_ID);
        });

        it('Should store the binding id and call handleEnable from the binding callback', async () => {
            const formValue = createInstance();
            const handleEnableCalls: any[] = [];

            await formValue.postInitFormValue();
            const callback = ((formValue as any).object as any).addBindingCalls[0][1];
            (formValue as any).handleEnable = async (...args: any[]) => {
                handleEnableCalls.push(args);
            };

            await callback(5);

            expect(formValue.objectBindingId, 'binding id must be stored').to.equal('binding-id');
            expect(handleEnableCalls.length, 'binding callback must call handleEnable').to.equal(1);
            expect(handleEnableCalls[0][0], 'binding callback must forward channel value').to.equal(5);
        });

        it('Should not fail when no form object is available', async () => {
            const formValue = createInstance();
            defineProp(formValue, 'object', undefined);

            await formValue.postInitFormValue();

            expect(formValue.objectBindingId, 'no binding id may be stored without object').to.be.undefined;
        });

    });

    describe('destroy', () => {

        it('Should remove the stored object binding', () => {
            const formValue = createInstance();
            formValue.objectBindingId = 'binding-1';

            formValue.destroy();

            const removeCalls = ((formValue.objectValueMapper as any).object as any).removeBindingsCalls;
            expect(removeCalls.length, 'binding removal must be requested').to.equal(1);
            expect(removeCalls[0][0], 'stored binding id must be removed').to.deep.equal(['binding-1']);
        });

        it('Should not remove bindings when no binding id exists', () => {
            const formValue = createInstance();

            formValue.destroy();

            const removeCalls = ((formValue.objectValueMapper as any).object as any).removeBindingsCalls;
            expect(removeCalls.length, 'no binding removal may happen without binding id').to.equal(0);
        });

        it('Should call base destroy', () => {
            const formValue = createInstance();

            formValue.destroy();

            expect(baseCalls, 'base destroy must be called').to.include('destroy');
        });

    });

    describe('handleEnable', () => {

        it('Should not load a channel when channel id is falsy', async () => {
            const formValue = createInstance();

            await (formValue as any).handleEnable(0);

            expect(loadObjectsCalls.length, 'no channel load must happen for falsy id').to.equal(0);
            expect(disableCalls.length, 'form value must be disabled without email channel').to.equal(1);
        });

        it('Should load the channel by id', async () => {
            const formValue = createInstance();
            loadObjectsResults.push([{ ID: 2, Name: 'email' }]);

            await (formValue as any).handleEnable(2);

            expect(loadObjectsCalls.length, 'channel load must happen').to.equal(1);
            expect(loadObjectsCalls[0][0], 'channel object type must be requested').to.equal(KIXObjectType.CHANNEL);
            expect(loadObjectsCalls[0][1], 'requested channel id must match').to.deep.equal([2]);
        });

        it('Should enable the form value when channel name is email', async () => {
            const formValue = createInstance();
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            expect(enableCalls, 'enable must be called for email channel').to.equal(1);
            expect(disableCalls.length, 'disable must not be called for email channel').to.equal(0);
        });

        it('Should disable the form value when channel name is not email', async () => {
            const formValue = createInstance();
            loadObjectsResults.push([{ ID: 1, Name: 'phone' }]);

            await (formValue as any).handleEnable(1);

            expect(enableCalls, 'enable must not be called for non-email channel').to.equal(0);
            expect(disableCalls.length, 'disable must be called for non-email channel').to.equal(1);
        });

        it('Should disable the form value when channel loading fails', async () => {
            const formValue = createInstance();
            loadObjectsImpl = async () => {
                throw new Error('load failed');
            };

            await (formValue as any).handleEnable(1);

            expect(disableCalls.length, 'failed channel load must lead to disable').to.equal(1);
            expect(enableCalls, 'failed channel load must not enable').to.equal(0);
        });

        it('Should enable the form value in configuration mode without email channel', async () => {
            const formValue = createInstance(ArticleProperty.TO, { configurationMode: true });

            await (formValue as any).handleEnable(undefined);

            expect(loadObjectsCalls.length, 'no channel load is needed in configuration mode').to.equal(0);
            expect(enableCalls, 'configuration mode must enable the form value').to.equal(1);
        });

        it('Should apply default value when current value is empty', async () => {
            const formValue = createInstance(ArticleProperty.TO, { defaultValue: 'default@example.com' });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            expect(setFormValueCalls, 'default value must be set').to.deep.equal(['default@example.com']);
            expect(formValue.value, 'value must be updated by default').to.equal('default@example.com');
        });

        it('Should not apply default value when a value already exists', async () => {
            const formValue = createInstance(ArticleProperty.TO, {
                value: 'existing@example.com',
                defaultValue: 'default@example.com'
            });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            expect(setFormValueCalls.length, 'default value must not overwrite existing value').to.equal(0);
            expect(formValue.value, 'existing value must remain').to.equal('existing@example.com');
        });

        it('Should set TO visible and initial states in edit mode', async () => {
            const formValue = createInstance(ArticleProperty.TO, { formContext: FormContext.EDIT });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            expect(formValue.visible, 'TO must become visible in edit mode').to.be.true;
            expect(initialStateCalls(FormValueProperty.VISIBLE, true), 'visible initial state must be true').to.equal(1);
            expect(initialStateCalls(FormValueProperty.ENABLED, true), 'enabled initial state must be true').to.equal(1);
        });

        it('Should not set TO initial states outside edit mode', async () => {
            const formValue = createInstance(ArticleProperty.TO);
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            expect(formValue.visible, 'TO visibility must not be forced outside edit').to.be.false;
            expect(initialStateCalls(FormValueProperty.VISIBLE, true), 'no visible initial state must be set').to.equal(0);
            expect(initialStateCalls(FormValueProperty.ENABLED, true), 'no enabled initial state must be set').to.equal(0);
        });

        it('Should show CC when TO is disabled and context is not edit', async () => {
            const toValue = { property: ArticleProperty.TO, enabled: false, visible: true };
            const formValue = createInstance(ArticleProperty.CC, { formValues: [toValue] });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            expect(formValue.visible, 'CC must be visible when TO is disabled').to.be.true;
        });

        it('Should show CC when TO is invisible and context is not edit', async () => {
            const toValue = { property: ArticleProperty.TO, enabled: true, visible: false };
            const formValue = createInstance(ArticleProperty.CC, { formValues: [toValue] });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            expect(formValue.visible, 'CC must be visible when TO is invisible').to.be.true;
        });

        it('Should hide CC when TO is enabled and visible without other reason', async () => {
            const toValue = { property: ArticleProperty.TO, enabled: true, visible: true };
            const formValue = createInstance(ArticleProperty.CC, { formValues: [toValue] });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            // SUSPECTED BUG: handleEnable sets visible to undefined instead of false when canShow short-circuits and byInit is omitted.
            expect(formValue.visible, 'CC visibility is currently undefined when TO is active and no value exists').to.be.undefined;
        });

        it('Should show CC when a value exists', async () => {
            const toValue = { property: ArticleProperty.TO, enabled: true, visible: true };
            const formValue = createInstance(ArticleProperty.CC, {
                formValues: [toValue],
                value: ['cc@example.com']
            });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            // SUSPECTED BUG: handleEnable assigns the truthy value array to visible instead of coercing it to true.
            expect(formValue.visible, 'CC visibility is currently the value array when a value exists').to.deep.equal(['cc@example.com']);
        });

        it('Should show CC in configuration mode', async () => {
            const toValue = { property: ArticleProperty.TO, enabled: true, visible: true };
            const formValue = createInstance(ArticleProperty.CC, {
                formValues: [toValue],
                configurationMode: true
            });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            expect(formValue.visible, 'CC must be visible in configuration mode').to.be.true;
        });

        it('Should show CC on init when already visible', async () => {
            const toValue = { property: ArticleProperty.TO, enabled: true, visible: true };
            const formValue = createInstance(ArticleProperty.CC, {
                formValues: [toValue],
                visible: true
            });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1, true);

            expect(formValue.visible, 'CC must stay visible during init when already visible').to.be.true;
        });

        it('Should show BCC when a value exists', async () => {
            const formValue = createInstance(ArticleProperty.BCC, { value: ['bcc@example.com'] });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            // SUSPECTED BUG: handleEnable assigns the truthy value array to visible instead of coercing it to true.
            expect(formValue.visible, 'BCC visibility is currently the value array when a value exists').to.deep.equal(['bcc@example.com']);
        });

        it('Should show BCC in configuration mode', async () => {
            const formValue = createInstance(ArticleProperty.BCC, { configurationMode: true });

            await (formValue as any).handleEnable(undefined);

            expect(formValue.visible, 'BCC must be visible in configuration mode').to.be.true;
        });

        it('Should show BCC on init when already visible', async () => {
            const formValue = createInstance(ArticleProperty.BCC, { visible: true });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1, true);

            expect(formValue.visible, 'BCC must stay visible during init when already visible').to.be.true;
        });

        it('Should hide BCC without value, configuration mode or init visibility', async () => {
            const formValue = createInstance(ArticleProperty.BCC);
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            // SUSPECTED BUG: handleEnable sets visible to undefined instead of false when canShow short-circuits and byInit is omitted.
            expect(formValue.visible, 'BCC visibility is currently undefined without special reasons').to.be.undefined;
        });

        it('Should set TO required in edit mode when not already required', async () => {
            const formValue = createInstance(ArticleProperty.TO, {
                formContext: FormContext.EDIT,
                required: false
            });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);

            await (formValue as any).handleEnable(1);

            expect(formValue.required, 'TO must become required when visible in edit mode').to.be.true;
        });

        it('Should not change required when already required or in configuration mode', async () => {
            const requiredFormValue = createInstance(ArticleProperty.TO, {
                formContext: FormContext.EDIT,
                required: true
            });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);
            await (requiredFormValue as any).handleEnable(1);
            expect(requiredFormValue.required, 'already required must remain required').to.be.true;

            const configFormValue = createInstance(ArticleProperty.TO, {
                formContext: FormContext.EDIT,
                required: false,
                configurationMode: true
            });
            await (configFormValue as any).handleEnable(undefined);
            expect(configFormValue.required, 'configuration mode must not force required').to.be.false;
        });

        it('Should call enable and set configurable when field id exists', async () => {
            const withField = createInstance(ArticleProperty.TO, { fieldId: 'field' });
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);
            await (withField as any).handleEnable(1);
            expect(enableCalls, 'enable must be called in email branch').to.equal(1);
            expect(withField.isConfigurable, 'field id must make value configurable').to.be.true;

            const withoutField = createInstance(ArticleProperty.TO);
            loadObjectsResults.push([{ ID: 1, Name: 'email' }]);
            await (withoutField as any).handleEnable(1);
            expect(withoutField.isConfigurable, 'without field id configurability must not be enabled').to.be.false;
        });

        it('Should call disable with byInit flag and reset configurability', async () => {
            const formValue = createInstance(ArticleProperty.TO, {
                fieldId: 'field',
                isConfigurable: true
            });
            loadObjectsResults.push([{ ID: 1, Name: 'phone' }]);

            await (formValue as any).handleEnable(1);

            expect(disableCalls[0][0], 'disable must be called with true when not init').to.be.true;
            expect(formValue.isConfigurable, 'disable branch must reset configurability').to.be.false;
            expect(initialStateCalls(FormValueProperty.VISIBLE, false), 'visible initial state must be false').to.equal(1);
            expect(initialStateCalls(FormValueProperty.ENABLED, false), 'enabled initial state must be false').to.equal(1);

            const initFormValue = createInstance(ArticleProperty.TO);
            loadObjectsResults.push([{ ID: 1, Name: 'phone' }]);
            await (initFormValue as any).handleEnable(1, true);
            expect(disableCalls[1][0], 'disable must be called with false when init').to.be.false;
        });

    });

    describe('prepareSelectableNodes', () => {

        it('Should build sorted contact nodes and set the tree', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, { treeHandler });
            const contacts = [
                { ID: 2, Firstname: 'B', Lastname: 'B', Email: 'b@example.com' },
                { ID: 1, Firstname: 'A', Lastname: 'A', Email: 'a@example.com' }
            ];

            await (formValue as any).prepareSelectableNodes(contacts);

            expect(sortCalls.length, 'nodes must be sorted').to.equal(1);
            expect(sortCalls[0].field, 'sorting must use label').to.equal('label');
            expect(sortCalls[0].dataType, 'sorting must use string data type').to.equal(DataType.STRING);
            expect(treeHandler.setTreeCalls.length, 'tree must be set').to.equal(1);
            expect(treeHandler.setTreeCalls[0][0][0].label, 'nodes must be sorted ascending').to.equal('A A');
            expect(treeHandler.setTreeCalls[0][1], 'no parent node must be passed').to.be.undefined;
            expect(treeHandler.setTreeCalls[0][2], 'expansion flag must be false').to.be.false;
            expect(treeHandler.setTreeCalls[0][3], 'replace flag must be true').to.be.true;
        });

        it('Should mark selected nodes from array values', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: [1]
            });
            const contacts = [{ ID: 1, Firstname: 'A', Lastname: 'A', Email: 'a@example.com' }];

            await (formValue as any).prepareSelectableNodes(contacts);

            const nodes = treeHandler.setTreeCalls[0][0];
            expect(nodes[0].selected, 'matching node must be selected').to.be.true;
        });

        it('Should not mark unknown values as selected', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: [99]
            });
            const contacts = [{ ID: 1, Firstname: 'A', Lastname: 'A', Email: 'a@example.com' }];

            await (formValue as any).prepareSelectableNodes(contacts);

            const nodes = treeHandler.setTreeCalls[0][0];
            expect(nodes[0].selected, 'unknown value must not select node').to.not.be.true;
        });

        it('Should not search selection when value is not an array', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: '1'
            });
            const contacts = [{ ID: 1, Firstname: 'A', Lastname: 'A', Email: 'a@example.com' }];

            await (formValue as any).prepareSelectableNodes(contacts);

            expect(findNodeCalls.length, 'node search must not happen for scalar value').to.equal(0);
        });

        it('Should handle missing tree handler', async () => {
            const formValue = createInstance(ArticleProperty.TO, { treeHandler: undefined });
            const contacts = [{ ID: 1, Firstname: 'A', Lastname: 'A', Email: 'a@example.com' }];

            await (formValue as any).prepareSelectableNodes(contacts);

            expect(sortCalls.length, 'sorting must still happen without tree handler').to.equal(1);
        });

        it('Should handle empty contact list', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, { treeHandler });

            await (formValue as any).prepareSelectableNodes([]);

            expect(treeHandler.setTreeCalls[0][0].length, 'empty node list must be set').to.equal(0);
        });

    });

    describe('loadSelectedValues', () => {

        it('Should select none when value is undefined', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: undefined
            });

            await formValue.loadSelectedValues();

            expect(treeHandler.selectNoneCalls.length, 'selection must be cleared').to.equal(1);
            expect(treeHandler.selectNoneCalls[0][0], 'select none must be called with true').to.be.true;
            expect((formValue as any).selectedNodes, 'selected nodes must be empty').to.deep.equal([]);
        });

        it('Should select none when value is null', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: null
            });

            await formValue.loadSelectedValues();

            expect(treeHandler.selectNoneCalls.length, 'selection must be cleared for null').to.equal(1);
            expect((formValue as any).selectedNodes, 'selected nodes must be empty for null').to.deep.equal([]);
        });

        it('Should not load email values when no tree handler exists', async () => {
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler: undefined,
                value: [1]
            });
            let getEmailValuesCalled = false;
            (formValue as any).getEmailValues = async () => {
                getEmailValuesCalled = true;
                return [[], [], []];
            };

            await formValue.loadSelectedValues();

            expect(getEmailValuesCalled, 'email values must not be loaded without tree handler').to.be.false;
            expect((formValue as any).selectedNodes, 'selected nodes must remain empty').to.deep.equal([]);
        });

        it('Should convert contact values into contact nodes and update value', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: [1, 2]
            });
            (formValue as any).getEmailValues = async () => [[{ ID: 1 }, { ID: 2 }], [], []];
            (formValue as any).getContactNodes = async (contacts: any[]) => contacts.map((c) => new TreeNode(c.ID, `Contact ${c.ID}`, 'icon'));

            await formValue.loadSelectedValues();

            expect(formValue.value, 'value must be reduced to node ids').to.deep.equal([1, 2]);
            expect((formValue as any).selectedNodes.length, 'selected nodes must match contacts').to.equal(2);
        });

        it('Should add email address nodes for email values', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: ['a@example.com']
            });
            const addEmailCalls: any[] = [];
            (formValue as any).getEmailValues = async () => [[], ['a@example.com'], []];
            (formValue as any).getContactNodes = async () => [];
            (formValue as any).addEmailAddressNodes = async (emails: string[], nodes: TreeNode[]) => {
                addEmailCalls.push({ emails, nodes });
                return [...nodes, ...emails.map((e) => new TreeNode(e, e, 'mail'))];
            };

            await formValue.loadSelectedValues();

            expect(addEmailCalls.length, 'email addresses must be added').to.equal(1);
            expect(addEmailCalls[0].emails, 'email values must be forwarded').to.deep.equal(['a@example.com']);
            expect(formValue.value, 'value must contain email node id').to.deep.equal(['a@example.com']);
        });

        it('Should create placeholder nodes for placeholder values', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: ['<KIX_PLACEHOLDER>']
            });
            (formValue as any).getEmailValues = async () => [[], [], ['<KIX_PLACEHOLDER>']];
            (formValue as any).getContactNodes = async () => [];

            await formValue.loadSelectedValues();

            expect((formValue as any).selectedNodes.length, 'placeholder node must be created').to.equal(1);
            expect((formValue as any).selectedNodes[0].id, 'placeholder id must be kept').to.equal('<KIX_PLACEHOLDER>');
            expect((formValue as any).selectedNodes[0].icon, 'placeholder icon must be used').to.equal('kix-icon-man-bubble');
            expect(formValue.value, 'value must contain placeholder id').to.deep.equal(['<KIX_PLACEHOLDER>']);
        });

        it('Should remove duplicate selected nodes case-insensitively', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: ['dup']
            });
            (formValue as any).getEmailValues = async () => [[{ ID: 'dup@example.com' }], ['dup@example.com'], ['DUP@example.com']];
            (formValue as any).getContactNodes = async () => [new TreeNode('dup@example.com', 'Contact', 'contact')];
            (formValue as any).addEmailAddressNodes = async (_emails: string[], nodes: TreeNode[]) => [
                ...nodes,
                new TreeNode('DUP@example.com', 'Email', 'mail')
            ];

            await formValue.loadSelectedValues();

            expect((formValue as any).selectedNodes.length, 'duplicates must be removed').to.equal(1);
            expect(formValue.value, 'first duplicate node id must win').to.deep.equal(['dup@example.com']);
        });

        it('Should call tree selection with selected nodes and true flags', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: [1]
            });
            (formValue as any).getEmailValues = async () => [[{ ID: 1 }], [], []];
            (formValue as any).getContactNodes = async () => [new TreeNode(1, 'Contact', 'icon')];

            await formValue.loadSelectedValues();

            expect(treeHandler.setSelectionCalls.length, 'selection must be set').to.equal(1);
            expect(treeHandler.setSelectionCalls[0][0].length, 'selected nodes must be passed').to.equal(1);
            expect(treeHandler.setSelectionCalls[0][1], 'second flag must be true').to.be.true;
            expect(treeHandler.setSelectionCalls[0][2], 'third flag must be true').to.be.true;
        });

        it('Should handle an empty array value', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: []
            });
            (formValue as any).getEmailValues = async () => [[], [], []];

            await formValue.loadSelectedValues();

            expect(formValue.value, 'value must become empty array').to.deep.equal([]);
            expect(treeHandler.setSelectionCalls[0][0].length, 'selection must be empty').to.equal(0);
        });

        it('Should pass contact nodes to email address node extension', async () => {
            const treeHandler = createTreeHandler();
            const formValue = createInstance(ArticleProperty.TO, {
                treeHandler,
                value: [1, 'a@example.com']
            });
            const addEmailCalls: any[] = [];
            (formValue as any).getEmailValues = async () => [[{ ID: 1 }], ['a@example.com'], []];
            (formValue as any).getContactNodes = async () => [new TreeNode(1, 'Contact', 'icon')];
            (formValue as any).addEmailAddressNodes = async (emails: string[], nodes: TreeNode[]) => {
                addEmailCalls.push({ emails, nodes });
                return [...nodes, new TreeNode('a@example.com', 'a@example.com', 'mail')];
            };

            await formValue.loadSelectedValues();

            expect(addEmailCalls[0].nodes.length, 'existing contact nodes must be passed').to.equal(1);
            expect((formValue as any).selectedNodes.length, 'contact and email nodes must be selected').to.equal(2);
        });

    });

    describe('searchObjects', () => {

        it('Should filter objects to valid contacts only', async () => {
            const formValue = createInstance();
            superSearchResult = [
                { ID: 1, ValidID: 1 },
                { ID: 2, ValidID: 2 }
            ];

            const result = await (formValue as any).searchObjects();

            expect(result.length, 'only valid contacts must remain').to.equal(1);
            expect(result[0].ID, 'valid contact must be returned').to.equal(1);
        });

        it('Should return an empty array when base search returns nothing', async () => {
            const formValue = createInstance();
            superSearchResult = [];

            const result = await (formValue as any).searchObjects();

            expect(result, 'empty base result must stay empty').to.deep.equal([]);
        });

    });

    describe('addEmailAddressNodes', () => {

        it('Should query valid contacts for extracted email addresses', async () => {
            const formValue = createInstance();

            await (formValue as any).addEmailAddressNodes(['John <john@example.com>'], []);

            expect(loadObjectsCalls.length, 'contacts must be loaded').to.equal(1);
            expect(loadObjectsCalls[0][0], 'contact object type must be requested').to.equal(KIXObjectType.CONTACT);
            expect(loadObjectsCalls[0][1], 'no object ids must be requested').to.be.null;
            expect(loadObjectsCalls[0][2].limit, 'loading limit must be 1').to.equal(1);
            expect(loadObjectsCalls[0][2].searchLimit, 'search limit must be 1').to.equal(1);
            expect(loadObjectsCalls[0][3], 'no additional parameter must be passed').to.be.null;
            expect(loadObjectsCalls[0][4], 'ignore cache flag must be true').to.be.true;
        });

        it('Should add contact nodes for found mail contacts', async () => {
            const formValue = createInstance();
            loadObjectsResults.push([{ ID: 10, Firstname: 'John', Lastname: 'Doe', Email: 'john@example.com' }]);

            const result = await (formValue as any).addEmailAddressNodes(['John <john@example.com>'], []);

            expect(result.some((n: any) => n.id === 10), 'found contact node must be added').to.be.true;
        });

        it('Should not duplicate mail nodes already present', async () => {
            const formValue = createInstance();
            const existing = [new TreeNode(10, 'Existing', 'icon')];
            loadObjectsResults.push([{ ID: 10, Firstname: 'John', Lastname: 'Doe', Email: 'john@example.com' }]);

            const result = await (formValue as any).addEmailAddressNodes(['John <john@example.com>'], existing);

            expect(result.length, 'no duplicate node may be added').to.equal(1);
            expect(result[0].label, 'existing node must remain').to.equal('Existing');
        });

        it('Should add unknown address nodes when no contact is found', async () => {
            const formValue = createInstance();
            loadObjectsResults.push([]);

            const result = await (formValue as any).addEmailAddressNodes(['John <john@example.com>'], []);

            const unknown = result.find((n: any) => n.id === 'john@example.com');
            expect(unknown, 'unknown mail node must be added').to.not.be.undefined;
            expect(unknown.label, 'unknown mail label must be original value').to.equal('John <john@example.com>');
            expect(unknown.icon, 'unknown mail icon must be placeholder icon').to.equal('kix-icon-man-bubble');
        });

        it('Should not add unknown address node when existing node id matches case-insensitively', async () => {
            const formValue = createInstance();
            const existing = [new TreeNode('JOHN@example.com', 'Existing', 'icon')];
            loadObjectsResults.push([]);

            const result = await (formValue as any).addEmailAddressNodes(['John <john@example.com>'], existing);

            expect(result.length, 'existing case-insensitive node must prevent unknown node').to.equal(1);
        });

        it('Should not add unknown address node when mail contact email matches case-insensitively', async () => {
            const formValue = createInstance();
            loadObjectsResults.push([{ ID: 10, Firstname: 'John', Lastname: 'Doe', Email: 'JOHN@example.com' }]);

            const result = await (formValue as any).addEmailAddressNodes(['John <john@example.com>'], []);

            expect(result.length, 'contact node must be added but unknown node must be suppressed').to.equal(1);
            expect(result.some((n: any) => n.id === 10), 'contact node must exist').to.be.true;
            expect(result.some((n: any) => n.id === 'john@example.com'), 'unknown node must not exist').to.be.false;
        });

        it('Should keep existing nodes before added nodes', async () => {
            const formValue = createInstance();
            const existing = [new TreeNode('existing', 'Existing', 'icon')];
            loadObjectsResults.push([]);

            const result = await (formValue as any).addEmailAddressNodes(['other@example.com'], existing);

            expect(result[0].id, 'existing nodes must stay first').to.equal('existing');
        });

        it('Should handle an empty email address list', async () => {
            const formValue = createInstance();
            const existing = [new TreeNode('existing', 'Existing', 'icon')];
            loadObjectsResults.push([]);

            const result = await (formValue as any).addEmailAddressNodes([], existing);

            expect(result.length, 'existing nodes must be returned').to.equal(1);
            expect(loadObjectsCalls.length, 'loadObjects is still called').to.equal(1);
        });

        it('Should use label service for found mail contact nodes', async () => {
            const formValue = createInstance();
            loadObjectsResults.push([{ ID: 10, Firstname: 'John', Lastname: 'Doe', Email: 'john@example.com' }]);

            await (formValue as any).addEmailAddressNodes(['John <john@example.com>'], []);

            expect(labelCalls.getObjectText.length, 'label service must build contact label').to.equal(1);
            expect(labelCalls.getObjectText[0][0].ID, 'contact must be passed to label service').to.equal(10);
        });

    });

    describe('getContactNodes', () => {

        it('Should return empty array for undefined contacts', async () => {
            const formValue = createInstance();

            const result = await (formValue as any).getContactNodes(undefined);

            expect(result, 'undefined contacts must produce no nodes').to.deep.equal([]);
        });

        it('Should return empty array for empty contacts', async () => {
            const formValue = createInstance();

            const result = await (formValue as any).getContactNodes([]);

            expect(result, 'empty contacts must produce no nodes').to.deep.equal([]);
        });

        it('Should create nodes with id, label and icon', async () => {
            const formValue = createInstance();
            const contacts = [{ ID: 1, Firstname: 'John', Lastname: 'Doe', Email: 'john@example.com' }];

            const result = await (formValue as any).getContactNodes(contacts);

            expect(result.length, 'one node must be created').to.equal(1);
            expect(result[0].id, 'node id must be contact id').to.equal(1);
            expect(result[0].label, 'node label must come from label service').to.equal('John Doe');
            expect(result[0].icon, 'node icon must come from label service').to.equal('test-icon');
        });

        it('Should ask label service with contact and false flag', async () => {
            const formValue = createInstance();
            const contacts = [{ ID: 1, Firstname: 'John', Lastname: 'Doe', Email: 'john@example.com' }];

            await (formValue as any).getContactNodes(contacts);

            expect(labelCalls.getObjectText.length, 'label service must be called').to.equal(1);
            expect(labelCalls.getObjectText[0][3], 'fourth label parameter must be false').to.be.false;
        });

    });

    describe('setObjectValue', () => {

        it('Should pass non-array values to base implementation', async () => {
            const formValue = createInstance();

            await formValue.setObjectValue('single@example.com');

            expect(superSetObjectValueCalls, 'base must receive unchanged value').to.deep.equal(['single@example.com']);
        });

        it('Should join string array values with comma', async () => {
            const formValue = createInstance();

            await formValue.setObjectValue(['a@example.com', 'b@example.com']);

            expect(superSetObjectValueCalls, 'strings must be joined').to.deep.equal(['a@example.com,b@example.com']);
        });

        it('Should resolve contact ids to email addresses', async () => {
            const formValue = createInstance();
            loadObjectsImpl = async (_type: any, ids: any[]) => {
                if (ids[0] === 1) {
                    return [{ Email: 'one@example.com' }];
                }
                if (ids[0] === 2) {
                    return [{ Email: 'two@example.com' }];
                }
                return [];
            };

            await formValue.setObjectValue([1, 2]);

            expect(superSetObjectValueCalls, 'contact emails must be joined').to.deep.equal(['one@example.com,two@example.com']);
        });

        it('Should combine strings and resolved contact emails', async () => {
            const formValue = createInstance();
            loadObjectsImpl = async (_type: any, ids: any[]) => {
                if (ids[0] === 1) {
                    return [{ Email: 'one@example.com' }];
                }
                return [];
            };

            await formValue.setObjectValue(['manual@example.com', 1]);

            expect(superSetObjectValueCalls, 'mixed values must preserve order').to.deep.equal(['manual@example.com,one@example.com']);
        });

        it('Should ignore unresolvable contact ids', async () => {
            const formValue = createInstance();
            loadObjectsImpl = async () => [];

            await formValue.setObjectValue([99]);

            expect(superSetObjectValueCalls, 'unresolvable ids must produce empty string').to.deep.equal(['']);
        });

        it('Should call base with empty string for empty array', async () => {
            const formValue = createInstance();

            await formValue.setObjectValue([]);

            expect(superSetObjectValueCalls, 'empty array must become empty string').to.deep.equal(['']);
        });

    });

    describe('initFormValueByField', () => {

        function stubHandlePlaceholders(formValue: any): any[] {
            const calls: any[] = [];
            formValue.handlePlaceholders = async (value: any) => {
                calls.push(value);
                return value;
            };
            return calls;
        }

        it('Should call base field initialisation', async () => {
            const formValue = createInstance();
            const field = { defaultValue: undefined, empty: false };
            stubHandlePlaceholders(formValue);

            await formValue.initFormValueByField(field as any);

            expect(superInitFormValueByFieldCalls.length, 'base initialisation must be called').to.equal(1);
            expect(superInitFormValueByFieldCalls[0], 'field must be forwarded').to.equal(field);
        });

        it('Should set default value when value is missing and field is not empty', async () => {
            const formValue = createInstance();
            const field = { defaultValue: { value: 'default@example.com' }, empty: false };
            stubHandlePlaceholders(formValue);

            await formValue.initFormValueByField(field as any);

            expect(setFormValueCalls, 'default value must be set').to.deep.equal(['default@example.com']);
        });

        it('Should call handlePlaceholders for default value', async () => {
            const formValue = createInstance();
            const field = { defaultValue: { value: 'default@example.com' }, empty: false };
            const placeholderCalls = stubHandlePlaceholders(formValue);

            await formValue.initFormValueByField(field as any);

            expect(placeholderCalls, 'placeholder handling must be called').to.deep.equal(['default@example.com']);
        });

        it('Should set default value in edit mode even when value exists', async () => {
            const formValue = createInstance(ArticleProperty.TO, {
                formContext: FormContext.EDIT,
                value: 'existing@example.com'
            });
            const field = { defaultValue: { value: 'default@example.com' }, empty: false };
            stubHandlePlaceholders(formValue);

            await formValue.initFormValueByField(field as any);

            expect(setFormValueCalls, 'edit mode must apply default despite existing value').to.deep.equal(['default@example.com']);
        });

        it('Should set null when field is empty even if default exists', async () => {
            const formValue = createInstance();
            const field = { defaultValue: { value: 'default@example.com' }, empty: true };
            stubHandlePlaceholders(formValue);

            await formValue.initFormValueByField(field as any);

            // Characterization: when field.empty is true the implementation skips the default value and only sets null.
            expect(setFormValueCalls.length, 'empty flag must set value once').to.equal(1);
            expect(setFormValueCalls[0], 'empty flag must win with null').to.be.null;
        });

        it('Should not set value when no default exists and field is not empty', async () => {
            const formValue = createInstance();
            const field = { empty: false };
            stubHandlePlaceholders(formValue);

            await formValue.initFormValueByField(field as any);

            expect(setFormValueCalls.length, 'no value must be set without default').to.equal(0);
        });

        it('Should enable TO outside edit context', async () => {
            const formValue = createInstance(ArticleProperty.TO);
            const field = { empty: false };
            stubHandlePlaceholders(formValue);

            await formValue.initFormValueByField(field as any);

            expect(formValue.enabled, 'TO must be enabled in new context').to.be.true;
        });

        it('Should not enable TO in edit context', async () => {
            const formValue = createInstance(ArticleProperty.TO, { formContext: FormContext.EDIT });
            const field = { empty: false };
            stubHandlePlaceholders(formValue);

            await formValue.initFormValueByField(field as any);

            expect(formValue.enabled, 'TO must not be forced enabled in edit').to.be.false;
        });

        it('Should not enable non-TO properties outside edit context', async () => {
            const formValue = createInstance(ArticleProperty.CC);
            const field = { empty: false };
            stubHandlePlaceholders(formValue);

            await formValue.initFormValueByField(field as any);

            expect(formValue.enabled, 'CC must not be forced enabled').to.be.false;
        });

        it('Should always set free text to true', async () => {
            const formValue = createInstance();
            formValue.freeText = false;
            const field = { empty: false };
            stubHandlePlaceholders(formValue);

            await formValue.initFormValueByField(field as any);

            expect(formValue.freeText, 'free text must be forced true').to.be.true;
        });

    });

    describe('handlePlaceholders', () => {

        it('Should return base result for falsy value', async () => {
            const formValue = createInstance();

            const result = await (formValue as any).handlePlaceholders(undefined);

            expect(result, 'falsy value must be returned unchanged').to.be.undefined;
            expect(superHandlePlaceholdersCalls, 'base placeholder handling must be called').to.deep.equal([undefined]);
        });

        it('Should call base placeholder handling with original value', async () => {
            const formValue = createInstance();

            await (formValue as any).handlePlaceholders(['a@example.com']);

            expect(superHandlePlaceholdersCalls, 'original value must be forwarded').to.deep.equal([['a@example.com']]);
        });

        it('Should map contact ids to lowercased contact emails', async () => {
            const formValue = createInstance();
            loadObjectsImpl = async (objectType: any) => {
                if (objectType === KIXObjectType.CONTACT) {
                    return [{ ID: 1, Email: 'Contact@Example.com' }];
                }
                return [];
            };

            const result = await (formValue as any).handlePlaceholders([1]);

            expect(result, 'contact email must be lowercased').to.deep.equal(['contact@example.com']);
        });

        it('Should lower parsed email addresses', async () => {
            const formValue = createInstance();
            loadObjectsImpl = async () => [];

            const result = await (formValue as any).handlePlaceholders('User@Example.com');

            expect(result, 'email address must be lowercased').to.deep.equal(['user@example.com']);
        });

        it('Should remove duplicate emails case-insensitively', async () => {
            const formValue = createInstance();
            loadObjectsImpl = async () => [];

            const result = await (formValue as any).handlePlaceholders(['One@Example.com', 'one@example.com']);

            expect(result.length, 'duplicates must be removed').to.equal(1);
            expect(result[0], 'first lowercased email must remain').to.equal('one@example.com');
        });

        it('Should remove system addresses case-insensitively', async () => {
            const formValue = createInstance();
            loadObjectsImpl = async (objectType: any) => {
                if (objectType === KIXObjectType.SYSTEM_ADDRESS) {
                    return [{ Name: 'System@Example.com' }];
                }
                return [];
            };

            const result = await (formValue as any).handlePlaceholders(['system@example.com', 'other@example.com']);

            expect(result, 'system address must be removed').to.deep.equal(['other@example.com']);
        });

        it('Should ignore placeholder values', async () => {
            const formValue = createInstance();
            loadObjectsImpl = async () => [];

            // SUSPECTED BUG: getEmailValues extracts placeholders, but handlePlaceholders never re-adds them.
            const result = await (formValue as any).handlePlaceholders(['<KIX_PLACEHOLDER>']);

            expect(result, 'placeholders are currently dropped by implementation').to.deep.equal([]);
        });

        it('Should return an array for a single string value', async () => {
            const formValue = createInstance();
            loadObjectsImpl = async () => [];

            const result = await (formValue as any).handlePlaceholders('single@example.com');

            expect(Array.isArray(result), 'single value must be normalized to array').to.be.true;
            expect(result[0], 'single email must be included').to.equal('single@example.com');
        });

        it('Should use the value returned by base placeholder handling', async () => {
            const formValue = createInstance();
            superHandlePlaceholdersReturnInput = false;
            superHandlePlaceholdersResult = ['Transform@Example.com'];
            loadObjectsImpl = async () => [];

            const result = await (formValue as any).handlePlaceholders('original@example.com');

            expect(result, 'transformed base value must be processed').to.deep.equal(['transform@example.com']);
        });

        it('Should return empty array when no emails can be extracted', async () => {
            const formValue = createInstance();
            loadObjectsImpl = async () => [];

            const result = await (formValue as any).handlePlaceholders([]);

            expect(result, 'empty input must result in empty array').to.deep.equal([]);
        });

    });

    describe('getEmailValues', () => {

        it('Should return empty tuples for undefined value', async () => {
            const formValue = createInstance();

            const result = await (formValue as any).getEmailValues(undefined);

            expect(result, 'undefined must produce empty tuple').to.deep.equal([[], [], []]);
        });

        it('Should return empty tuples for null value', async () => {
            const formValue = createInstance();

            const result = await (formValue as any).getEmailValues(null);

            expect(result, 'null must produce empty tuple').to.deep.equal([[], [], []]);
        });

        it('Should load contacts for numeric ids', async () => {
            const formValue = createInstance();
            loadObjectsResults.push([{ ID: 1 }, { ID: 2 }]);

            const result = await (formValue as any).getEmailValues([1, 2]);

            expect(result[0].length, 'contacts must be loaded').to.equal(2);
            expect(loadObjectsCalls[0][1], 'contact ids must be forwarded').to.deep.equal([1, 2]);
        });

        it('Should load contacts for numeric string ids', async () => {
            const formValue = createInstance();
            loadObjectsResults.push([{ ID: 123 }]);

            const result = await (formValue as any).getEmailValues(['123']);

            expect(result[0].length, 'numeric string must be treated as id').to.equal(1);
            expect(loadObjectsCalls[0][1], 'numeric string must be converted').to.deep.equal([123]);
        });

        it('Should parse non-numeric strings as email addresses', async () => {
            const formValue = createInstance();

            const result = await (formValue as any).getEmailValues('a@example.com');

            expect(result[1], 'email address must be parsed').to.deep.equal(['a@example.com']);
            expect(parseCalls.length, 'address parser must be used').to.equal(1);
        });

        it('Should collect placeholders with KIX token in angle brackets', async () => {
            const formValue = createInstance();

            const result = await (formValue as any).getEmailValues('<KIX_PLACEHOLDER>');

            expect(result[2], 'placeholder must be collected').to.deep.equal(['<KIX_PLACEHOLDER>']);
            expect(result[1].length, 'placeholder must not be parsed as email').to.equal(0);
        });

        it('Should collect placeholders with HTML encoded angle brackets', async () => {
            const formValue = createInstance();

            const result = await (formValue as any).getEmailValues('&lt;KIX_PLACEHOLDER&gt;');

            expect(result[2], 'encoded placeholder must be collected').to.deep.equal(['&lt;KIX_PLACEHOLDER&gt;']);
        });

        it('Should strip trailing comma before parsing non-numeric strings', async () => {
            const formValue = createInstance();

            const result = await (formValue as any).getEmailValues('a@example.com,');

            expect(parseCalls[0], 'parser must receive stripped value').to.equal('a@example.com');
            expect(result[1], 'stripped email must be collected').to.deep.equal(['a@example.com']);
        });

        it('Should ignore empty string values', async () => {
            const formValue = createInstance();

            const result = await (formValue as any).getEmailValues('');

            expect(result, 'empty string must not produce values').to.deep.equal([[], [], []]);
            expect(loadObjectsCalls.length, 'empty string must not load contacts').to.equal(0);
        });

        it('Should treat string zero as contact id', async () => {
            const formValue = createInstance();
            loadObjectsResults.push([{ ID: 0 }]);

            const result = await (formValue as any).getEmailValues('0');

            expect(result[0].length, 'zero string must load contact').to.equal(1);
            expect(loadObjectsCalls[0][1], 'zero id must be forwarded').to.deep.equal([0]);
        });

    });

    describe('parseAddresses', () => {

        it('Should return plain addresses without phrase', () => {
            const formValue = createInstance();
            parseImpl = () => [{ address: 'a@example.com' }];

            const result = (formValue as any).parseAddresses('a@example.com');

            expect(result, 'plain address must be returned').to.deep.equal(['a@example.com']);
        });

        it('Should wrap addresses when phrase differs', () => {
            const formValue = createInstance();
            parseImpl = () => [{ phrase: 'John', address: 'a@example.com' }];

            const result = (formValue as any).parseAddresses('John <a@example.com>');

            expect(result, 'phrase must be wrapped').to.deep.equal(['"John" <a@example.com>']);
        });

        it('Should not wrap addresses when phrase equals address', () => {
            const formValue = createInstance();
            parseImpl = () => [{ phrase: 'a@example.com', address: 'a@example.com' }];

            const result = (formValue as any).parseAddresses('a@example.com');

            expect(result, 'address must remain plain when phrase equals address').to.deep.equal(['a@example.com']);
        });

        it('Should return multiple parsed addresses', () => {
            const formValue = createInstance();
            parseImpl = () => [
                { address: 'a@example.com' },
                { phrase: 'B', address: 'b@example.com' }
            ];

            const result = (formValue as any).parseAddresses('a@example.com, B <b@example.com>');

            expect(result, 'all parsed addresses must be returned').to.deep.equal([
                'a@example.com',
                '"B" <b@example.com>'
            ]);
        });

        it('Should return empty array when parser throws', () => {
            const formValue = createInstance();
            parseImpl = () => {
                throw new Error('parse error');
            };

            const result = (formValue as any).parseAddresses('invalid');

            expect(result, 'parser errors must be swallowed').to.deep.equal([]);
        });

        it('Should pass original value to parser', () => {
            const formValue = createInstance();
            let passed: string | null = null;
            parseImpl = (value: string) => {
                passed = value;
                return [];
            };

            (formValue as any).parseAddresses('test-value');

            expect(passed, 'parser must receive original value').to.equal('test-value');
        });

    });

});
