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

import { FormFieldConfiguration } from '../../../../../frontend-applications/agent-portal/model/configuration/FormFieldConfiguration';
import { BrowserUtil } from '../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/BrowserUtil';
import { FormFieldValue } from '../../../../../frontend-applications/agent-portal/model/configuration/FormFieldValue';
import { ConfigurationType } from '../../../../../frontend-applications/agent-portal/model/configuration/ConfigurationType';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Frontend Applications / Agent Portal / Model / Configuration / FormFieldConfiguration', () => {

    let originalIsBooleanTrue: any;
    let booleanTrueCalls: any[] = [];
    let booleanTrueImpl: (value: any) => boolean;

    const PARAMETER_NAMES: string[] = [
        'id',
        'label',
        'property',
        'inputComponent',
        'required',
        'hint',
        'options',
        'defaultValue',
        'fieldConfigurationIds',
        'children',
        'parentInstanceId',
        'countDefault',
        'countMax',
        'countMin',
        'maxLength',
        'regEx',
        'regExErrorMessage',
        'empty',
        'asStructure',
        'readonly',
        'placeholder',
        'existingFieldId',
        'showLabel',
        'name',
        'draggableFields',
        'defaultHint',
        'type',
        'visible',
        'translateLabel',
        'valid',
        'countSeparatorString',
        'description',
        'fieldDependencies'
    ];

    const MANDATORY_DEFAULTS: any[] = [
        'field-id',
        'field-label',
        'field-property',
        'input-component'
    ];

    function createConfiguration(args: any = {}): FormFieldConfiguration {
        const values: any[] = [];

        PARAMETER_NAMES.forEach((name: string, index: number) => {
            if (Object.prototype.hasOwnProperty.call(args, name)) {
                values.push(args[name]);
            } else if (index < MANDATORY_DEFAULTS.length) {
                values.push(MANDATORY_DEFAULTS[index]);
            } else {
                values.push(undefined);
            }
        });

        return new (FormFieldConfiguration as any)(...values);
    }

    beforeEach(() => {
        originalIsBooleanTrue = (BrowserUtil as any).isBooleanTrue;
        booleanTrueCalls = [];
        booleanTrueImpl = (value: any) => value === true;

        (BrowserUtil as any).isBooleanTrue = (value: any): boolean => {
            booleanTrueCalls.push(value);
            return booleanTrueImpl(value);
        };
    });

    afterEach(() => {
        (BrowserUtil as any).isBooleanTrue = originalIsBooleanTrue;
        booleanTrueCalls = [];
        booleanTrueImpl = (value: any) => value === true;
    });

    describe('constructor', () => {

        it('Should assign the four mandatory constructor values', () => {
            const config = createConfiguration({
                id: 'my-id',
                label: 'my-label',
                property: 'my-property',
                inputComponent: 'my-input'
            });

            expect(config.id, 'id must be taken from the constructor argument').to.equal('my-id');
            expect(config.label, 'label must be taken from the constructor argument').to.equal('my-label');
            expect(config.property, 'property must be taken from the constructor argument').to.equal('my-property');
            expect(config.inputComponent, 'inputComponent must be taken from the constructor argument').to.equal('my-input');
        });

        it('Should initialize application with agent-portal', () => {
            const config = createConfiguration();

            expect(config.application, 'application must default to the agent portal identifier').to.equal('agent-portal');
        });

        it('Should initialize roleIds as an empty array', () => {
            const config = createConfiguration();

            expect(config.roleIds, 'roleIds must default to an empty array').to.deep.equal([]);
        });

        it('Should leave parent undefined until assigned', () => {
            const config = createConfiguration();

            expect(config.parent, 'parent must be undefined before assignment').to.be.undefined;

            const parent = createConfiguration({ id: 'parent' });
            config.parent = parent;

            expect(config.parent, 'parent must be assignable after construction').to.equal(parent);
        });

        it('Should initialize instanceId as null when existingFieldId is omitted', () => {
            const config = createConfiguration();

            expect(config.instanceId, 'instanceId must default to null without existingFieldId').to.be.null;
        });

        it('Should default hint to undefined', () => {
            const config = createConfiguration();

            expect(config.hint, 'hint must be undefined when omitted').to.be.undefined;
        });

        it('Should default options to an empty array', () => {
            const config = createConfiguration();

            expect(config.options, 'options must default to an empty array').to.deep.equal([]);
        });

        it('Should default defaultValue to a new FormFieldValue', () => {
            const config = createConfiguration();

            expect(config.defaultValue, 'defaultValue must default to a FormFieldValue instance').to.be.instanceOf(FormFieldValue);
        });

        it('Should default fieldConfigurationIds to an empty array', () => {
            const config = createConfiguration();

            expect(config.fieldConfigurationIds, 'fieldConfigurationIds must default to an empty array').to.deep.equal([]);
        });

        it('Should default children to an empty array', () => {
            const config = createConfiguration();

            expect(config.children, 'children must default to an empty array').to.deep.equal([]);
        });

        it('Should default parentInstanceId to null', () => {
            const config = createConfiguration();

            expect(config.parentInstanceId, 'parentInstanceId must default to null').to.be.null;
        });

        it('Should default countDefault to null', () => {
            const config = createConfiguration();

            expect(config.countDefault, 'countDefault must default to null').to.be.null;
        });

        it('Should default countMax to null', () => {
            const config = createConfiguration();

            expect(config.countMax, 'countMax must default to null').to.be.null;
        });

        it('Should default countMin to null', () => {
            const config = createConfiguration();

            expect(config.countMin, 'countMin must default to null').to.be.null;
        });

        it('Should default maxLength to null', () => {
            const config = createConfiguration();

            expect(config.maxLength, 'maxLength must default to null').to.be.null;
        });

        it('Should default regEx to null', () => {
            const config = createConfiguration();

            expect(config.regEx, 'regEx must default to null').to.be.null;
        });

        it('Should default regExErrorMessage to null', () => {
            const config = createConfiguration();

            expect(config.regExErrorMessage, 'regExErrorMessage must default to null').to.be.null;
        });

        it('Should default empty to false', () => {
            const config = createConfiguration();

            expect(config.empty, 'empty must default to false after boolean normalization').to.be.false;
        });

        it('Should default asStructure to false', () => {
            const config = createConfiguration();

            expect(config.asStructure, 'asStructure must default to false after boolean normalization').to.be.false;
        });

        it('Should default readonly to false', () => {
            const config = createConfiguration();

            expect(config.readonly, 'readonly must default to false after boolean normalization').to.be.false;
        });

        it('Should default placeholder to null', () => {
            const config = createConfiguration();

            expect(config.placeholder, 'placeholder must default to null').to.be.null;
        });

        it('Should default existingFieldId to null', () => {
            const config = createConfiguration();

            expect(config.existingFieldId, 'existingFieldId must default to null').to.be.null;
        });

        it('Should default showLabel to true', () => {
            const config = createConfiguration();

            expect(config.showLabel, 'showLabel must default to true after boolean normalization').to.be.true;
        });

        it('Should default name to the label parameter', () => {
            const config = createConfiguration({ label: 'Custom Label' });

            expect(config.name, 'name must fall back to label when omitted').to.equal('Custom Label');
        });

        it('Should default draggableFields to false', () => {
            const config = createConfiguration();

            expect(config.draggableFields, 'draggableFields must default to false after boolean normalization').to.be.false;
        });

        it('Should default defaultHint to the hint parameter', () => {
            const config = createConfiguration({ hint: 'Custom Hint' });

            expect(config.defaultHint, 'defaultHint must fall back to hint when omitted').to.equal('Custom Hint');
        });

        it('Should default type to ConfigurationType.FormField', () => {
            const config = createConfiguration();

            expect(config.type, 'type must default to ConfigurationType.FormField').to.equal(ConfigurationType.FormField);
        });

        it('Should default visible to true', () => {
            const config = createConfiguration();

            expect(config.visible, 'visible must default to true after boolean normalization').to.be.true;
        });

        it('Should default translateLabel to true', () => {
            const config = createConfiguration();

            expect(config.translateLabel, 'translateLabel must default to true after boolean normalization').to.be.true;
        });

        it('Should default valid to true', () => {
            const config = createConfiguration();

            expect(config.valid, 'valid must default to true after boolean normalization').to.be.true;
        });

        it('Should default countSeparatorString to null', () => {
            const config = createConfiguration();

            expect(config.countSeparatorString, 'countSeparatorString must default to null').to.be.null;
        });

        it('Should default description to undefined', () => {
            const config = createConfiguration();

            expect(config.description, 'description must be undefined when omitted').to.be.undefined;
        });

        it('Should default fieldDependencies to an empty array', () => {
            const config = createConfiguration();

            expect(config.fieldDependencies, 'fieldDependencies must default to an empty array').to.deep.equal([]);
        });

        it('Should create independent roleIds arrays for separate instances', () => {
            const config1 = createConfiguration();
            const config2 = createConfiguration();

            config1.roleIds.push(1);

            expect(config2.roleIds, 'roleIds must not be shared between instances').to.deep.equal([]);
        });

        it('Should create independent default options arrays for separate instances', () => {
            const config1 = createConfiguration();
            const config2 = createConfiguration();

            config1.options.push({} as any);

            expect(config2.options, 'default options must not be shared between instances').to.deep.equal([]);
        });

        it('Should create independent default fieldConfigurationIds arrays for separate instances', () => {
            const config1 = createConfiguration();
            const config2 = createConfiguration();

            config1.fieldConfigurationIds.push('id');

            expect(config2.fieldConfigurationIds, 'default fieldConfigurationIds must not be shared between instances').to.deep.equal([]);
        });

        it('Should create independent default children arrays for separate instances', () => {
            const config1 = createConfiguration();
            const config2 = createConfiguration();

            config1.children.push({} as any);

            expect(config2.children, 'default children must not be shared between instances').to.deep.equal([]);
        });

        it('Should create independent default fieldDependencies arrays for separate instances', () => {
            const config1 = createConfiguration();
            const config2 = createConfiguration();

            config1.fieldDependencies.push('dependency');

            expect(config2.fieldDependencies, 'default fieldDependencies must not be shared between instances').to.deep.equal([]);
        });

        it('Should create independent default FormFieldValue instances for separate instances', () => {
            const config1 = createConfiguration();
            const config2 = createConfiguration();

            expect(config1.defaultValue, 'default defaultValue instances must not be shared').to.not.equal(config2.defaultValue);
        });

        it('Should set instanceId to existingFieldId when provided', () => {
            const config = createConfiguration({ existingFieldId: 'existing-id' });

            expect(config.instanceId, 'instanceId must copy a truthy existingFieldId').to.equal('existing-id');
            expect(config.existingFieldId, 'existingFieldId must retain the provided value').to.equal('existing-id');
        });

        it('Should set instanceId to null when existingFieldId is empty string', () => {
            const config = createConfiguration({ existingFieldId: '' });

            expect(config.instanceId, 'instanceId must be null for an empty existingFieldId').to.be.null;
            expect(config.existingFieldId, 'existingFieldId must retain the empty string').to.equal('');
        });

        it('Should set instanceId to null when existingFieldId is null', () => {
            const config = createConfiguration({ existingFieldId: null });

            expect(config.instanceId, 'instanceId must be null when existingFieldId is null').to.be.null;
            expect(config.existingFieldId, 'existingFieldId must retain null').to.be.null;
        });

        it('Should use provided hint', () => {
            const config = createConfiguration({ hint: 'Hint' });

            expect(config.hint, 'hint must be taken from the constructor argument').to.equal('Hint');
        });

        it('Should deep clone provided options array', () => {
            const original = [{ id: 1 }] as any;
            const config = createConfiguration({ options: original });

            expect(config.options, 'options must not keep the original array reference').to.not.equal(original);
            expect(config.options, 'options must contain the same data as the original').to.deep.equal(original);
        });

        it('Should not mutate the original options array when the configuration options are mutated', () => {
            const original = [{ value: 'original', nested: { value: 'original' } }] as any;
            const config = createConfiguration({ options: original });

            (config.options as any)[0].value = 'changed';
            (config.options as any)[0].nested.value = 'changed';

            expect(original[0].value, 'original top level option value must remain unchanged').to.equal('original');
            expect(original[0].nested.value, 'original nested option value must remain unchanged').to.equal('original');
        });

        it('Should deep clone nested option objects', () => {
            const original = [{ nested: { value: 'nested' } }] as any;
            const config = createConfiguration({ options: original });

            expect((config.options as any)[0].nested, 'nested option objects must not keep the original reference').to.not.equal(original[0].nested);
            expect((config.options as any)[0].nested, 'nested option objects must keep the original data').to.deep.equal(original[0].nested);
        });

        it('Should keep options null when options is null', () => {
            const config = createConfiguration({ options: null });

            expect(config.options as any, 'null options must remain null because the clone guard is skipped').to.be.null;
        });

        it('Should keep options false when options is false', () => {
            const config = createConfiguration({ options: false as any });

            expect(config.options as any, 'false options must remain false because the clone guard is skipped').to.be.false;
        });

        it('Should convert undefined entries in options to null during JSON cloning', () => {
            const original = [undefined, { value: undefined }] as any;
            const config = createConfiguration({ options: original });

            expect((config.options as any)[0], 'undefined array entries must become null after JSON cloning').to.be.null;
            expect((config.options as any)[1], 'undefined object properties must be omitted after JSON cloning').to.deep.equal({});
        });

        it('Should throw when provided options contain a circular structure', () => {
            const circular: any = {};
            circular.self = circular;

            expect(
                () => createConfiguration({ options: [circular] as any }),
                'JSON cloning must throw on circular option structures'
            ).to.throw();
        });

        it('Should use provided defaultValue reference without cloning', () => {
            const defaultValue = new FormFieldValue(null);
            const config = createConfiguration({ defaultValue });

            expect(config.defaultValue, 'defaultValue must keep the provided reference').to.equal(defaultValue);
        });

        it('Should use provided fieldConfigurationIds reference without cloning', () => {
            const ids = ['a', 'b'];
            const config = createConfiguration({ fieldConfigurationIds: ids });

            expect(config.fieldConfigurationIds, 'fieldConfigurationIds must keep the provided reference').to.equal(ids);
        });

        it('Should use provided children reference without cloning', () => {
            const child = createConfiguration({ id: 'child' });
            const children = [child];
            const config = createConfiguration({ children });

            expect(config.children, 'children must keep the provided array reference').to.equal(children);
            expect(config.children[0], 'children must keep the provided child reference').to.equal(child);
        });

        it('Should use provided parentInstanceId', () => {
            const config = createConfiguration({ parentInstanceId: 'parent-instance' });

            expect(config.parentInstanceId, 'parentInstanceId must be taken from the constructor argument').to.equal('parent-instance');
        });

        it('Should use provided countDefault', () => {
            const config = createConfiguration({ countDefault: 5 });

            expect(config.countDefault, 'countDefault must be taken from the constructor argument').to.equal(5);
        });

        it('Should use provided countMax', () => {
            const config = createConfiguration({ countMax: 7 });

            expect(config.countMax, 'countMax must be taken from the constructor argument').to.equal(7);
        });

        it('Should use provided countMin', () => {
            const config = createConfiguration({ countMin: 2 });

            expect(config.countMin, 'countMin must be taken from the constructor argument').to.equal(2);
        });

        it('Should use provided maxLength', () => {
            const config = createConfiguration({ maxLength: 42 });

            expect(config.maxLength, 'maxLength must be taken from the constructor argument').to.equal(42);
        });

        it('Should use provided regEx and regExErrorMessage', () => {
            const config = createConfiguration({
                regEx: '^[a-z]+$',
                regExErrorMessage: 'Invalid'
            });

            expect(config.regEx, 'regEx must be taken from the constructor argument').to.equal('^[a-z]+$');
            expect(config.regExErrorMessage, 'regExErrorMessage must be taken from the constructor argument').to.equal('Invalid');
        });

        it('Should use provided placeholder', () => {
            const config = createConfiguration({ placeholder: 'placeholder' });

            expect(config.placeholder, 'placeholder must be taken from the constructor argument').to.equal('placeholder');
        });

        it('Should use provided name', () => {
            const config = createConfiguration({ label: 'Label', name: 'Name' });

            expect(config.name, 'name must prefer the provided value over label').to.equal('Name');
        });

        it('Should use provided defaultHint independent from hint', () => {
            const config = createConfiguration({ hint: 'Hint', defaultHint: 'Default Hint' });

            expect(config.hint, 'hint must retain the provided value').to.equal('Hint');
            expect(config.defaultHint, 'defaultHint must prefer the provided value over hint').to.equal('Default Hint');
        });

        it('Should use provided type', () => {
            const config = createConfiguration({ type: 'CustomType' as any });

            expect(config.type as any, 'type must be taken from the constructor argument').to.equal('CustomType');
        });

        it('Should use provided description', () => {
            const config = createConfiguration({ description: 'Description' });

            expect(config.description, 'description must be taken from the constructor argument').to.equal('Description');
        });

        it('Should use provided fieldDependencies reference', () => {
            const deps = ['dep1'];
            const config = createConfiguration({ fieldDependencies: deps });

            expect(config.fieldDependencies, 'fieldDependencies must keep the provided reference').to.equal(deps);
        });

        it('Should use provided countSeparatorString', () => {
            const config = createConfiguration({ countSeparatorString: ';' });

            expect(config.countSeparatorString, 'countSeparatorString must be taken from the constructor argument').to.equal(';');
        });

    });

    describe('required handling', () => {

        it('Should normalize required through BrowserUtil when required is true', () => {
            const config = createConfiguration({ required: true });

            expect(booleanTrueCalls[0], 'required must be the first boolean value passed to BrowserUtil').to.equal(true);
            expect(config.required, 'required must be normalized to true when BrowserUtil returns true').to.be.true;
        });

        it('Should normalize required to false when BrowserUtil returns false', () => {
            booleanTrueImpl = () => false;
            const config = createConfiguration({ required: true });

            expect(config.required, 'required must be normalized to false when BrowserUtil returns false').to.be.false;
        });

        it('Should normalize required to true for a truthy marker when BrowserUtil returns true', () => {
            booleanTrueImpl = (value: any) => value === 'yes';
            const config = createConfiguration({ required: 'yes' as any });

            expect(booleanTrueCalls, 'the provided required value must be passed to BrowserUtil').to.include('yes');
            expect(config.required, 'required must be normalized according to BrowserUtil').to.be.true;
        });

        it('Should call BrowserUtil for required when required is false', () => {
            const config = createConfiguration({ required: false });

            expect(booleanTrueCalls[0], 'false required must still be passed to BrowserUtil').to.equal(false);
            expect(config.required, 'required must remain false when BrowserUtil returns false').to.be.false;
        });

        it('Should call BrowserUtil for required when required is zero', () => {
            booleanTrueImpl = (value: any) => value === 0;
            const config = createConfiguration({ required: 0 as any });

            expect(booleanTrueCalls[0], 'zero required must be passed to BrowserUtil').to.equal(0);
            expect(config.required, 'required must be normalized according to BrowserUtil').to.be.true;
        });

        it('Should call BrowserUtil for required when required is empty string', () => {
            booleanTrueImpl = (value: any) => value === '';
            const config = createConfiguration({ required: '' as any });

            expect(booleanTrueCalls[0], 'empty string required must be passed to BrowserUtil').to.equal('');
            expect(config.required, 'required must be normalized according to BrowserUtil').to.be.true;
        });

        it('Should not call BrowserUtil for required when required is null', () => {
            createConfiguration({ required: null });

            expect(booleanTrueCalls.indexOf(null), 'null required must not be passed to BrowserUtil').to.equal(-1);
            expect(booleanTrueCalls.length, 'only the remaining boolean fields must be normalized').to.equal(8);
        });

        it('Should leave required null when required is null', () => {
            const config = createConfiguration({ required: null });

            // SUSPECTED BUG: typeof required !== undefined is always true; only null prevents normalization, so null remains null.
            expect(config.required as any, 'required must remain null when null is passed').to.be.null;
        });

        it('Should use default false and normalize it when required is undefined', () => {
            const config = createConfiguration({ required: undefined });

            expect(booleanTrueCalls[0], 'undefined required must be replaced by the default false before normalization').to.equal(false);
            expect(config.required, 'required must be normalized to false for the default value').to.be.false;
        });

    });

    describe('boolean normalization', () => {

        it('Should normalize valid using BrowserUtil', () => {
            booleanTrueImpl = (value: any) => value === 'valid-marker';
            const config = createConfiguration({ valid: 'valid-marker' as any });

            expect(booleanTrueCalls, 'valid must be passed to BrowserUtil').to.include('valid-marker');
            expect(config.valid, 'valid must be normalized according to BrowserUtil').to.be.true;
        });

        it('Should set valid to false when BrowserUtil returns false', () => {
            booleanTrueImpl = () => false;
            const config = createConfiguration({ valid: true });

            expect(config.valid, 'valid must become false when BrowserUtil returns false').to.be.false;
        });

        it('Should normalize readonly using BrowserUtil', () => {
            booleanTrueImpl = (value: any) => value === 'readonly-marker';
            const config = createConfiguration({ readonly: 'readonly-marker' as any });

            expect(booleanTrueCalls, 'readonly must be passed to BrowserUtil').to.include('readonly-marker');
            expect(config.readonly, 'readonly must be normalized according to BrowserUtil').to.be.true;
        });

        it('Should set readonly to false when BrowserUtil returns false', () => {
            booleanTrueImpl = () => false;
            const config = createConfiguration({ readonly: true });

            expect(config.readonly, 'readonly must become false when BrowserUtil returns false').to.be.false;
        });

        it('Should normalize visible using BrowserUtil', () => {
            booleanTrueImpl = (value: any) => value === 'visible-marker';
            const config = createConfiguration({ visible: 'visible-marker' as any });

            expect(booleanTrueCalls, 'visible must be passed to BrowserUtil').to.include('visible-marker');
            expect(config.visible, 'visible must be normalized according to BrowserUtil').to.be.true;
        });

        it('Should set visible to false when BrowserUtil returns false', () => {
            booleanTrueImpl = () => false;
            const config = createConfiguration({ visible: true });

            expect(config.visible, 'visible must become false when BrowserUtil returns false').to.be.false;
        });

        it('Should normalize translateLabel using BrowserUtil', () => {
            booleanTrueImpl = (value: any) => value === 'translateLabel-marker';
            const config = createConfiguration({ translateLabel: 'translateLabel-marker' as any });

            expect(booleanTrueCalls, 'translateLabel must be passed to BrowserUtil').to.include('translateLabel-marker');
            expect(config.translateLabel, 'translateLabel must be normalized according to BrowserUtil').to.be.true;
        });

        it('Should set translateLabel to false when BrowserUtil returns false', () => {
            booleanTrueImpl = () => false;
            const config = createConfiguration({ translateLabel: true });

            expect(config.translateLabel, 'translateLabel must become false when BrowserUtil returns false').to.be.false;
        });

        it('Should normalize empty using BrowserUtil', () => {
            booleanTrueImpl = (value: any) => value === 'empty-marker';
            const config = createConfiguration({ empty: 'empty-marker' as any });

            expect(booleanTrueCalls, 'empty must be passed to BrowserUtil').to.include('empty-marker');
            expect(config.empty, 'empty must be normalized according to BrowserUtil').to.be.true;
        });

        it('Should set empty to false when BrowserUtil returns false', () => {
            booleanTrueImpl = () => false;
            const config = createConfiguration({ empty: true });

            expect(config.empty, 'empty must become false when BrowserUtil returns false').to.be.false;
        });

        it('Should normalize showLabel using BrowserUtil', () => {
            booleanTrueImpl = (value: any) => value === 'showLabel-marker';
            const config = createConfiguration({ showLabel: 'showLabel-marker' as any });

            expect(booleanTrueCalls, 'showLabel must be passed to BrowserUtil').to.include('showLabel-marker');
            expect(config.showLabel, 'showLabel must be normalized according to BrowserUtil').to.be.true;
        });

        it('Should set showLabel to false when BrowserUtil returns false', () => {
            booleanTrueImpl = () => false;
            const config = createConfiguration({ showLabel: true });

            expect(config.showLabel, 'showLabel must become false when BrowserUtil returns false').to.be.false;
        });

        it('Should normalize asStructure using BrowserUtil', () => {
            booleanTrueImpl = (value: any) => value === 'asStructure-marker';
            const config = createConfiguration({ asStructure: 'asStructure-marker' as any });

            expect(booleanTrueCalls, 'asStructure must be passed to BrowserUtil').to.include('asStructure-marker');
            expect(config.asStructure, 'asStructure must be normalized according to BrowserUtil').to.be.true;
        });

        it('Should set asStructure to false when BrowserUtil returns false', () => {
            booleanTrueImpl = () => false;
            const config = createConfiguration({ asStructure: true });

            expect(config.asStructure, 'asStructure must become false when BrowserUtil returns false').to.be.false;
        });

        it('Should normalize draggableFields using BrowserUtil', () => {
            booleanTrueImpl = (value: any) => value === 'draggableFields-marker';
            const config = createConfiguration({ draggableFields: 'draggableFields-marker' as any });

            expect(booleanTrueCalls, 'draggableFields must be passed to BrowserUtil').to.include('draggableFields-marker');
            expect(config.draggableFields, 'draggableFields must be normalized according to BrowserUtil').to.be.true;
        });

        it('Should set draggableFields to false when BrowserUtil returns false', () => {
            booleanTrueImpl = () => false;
            const config = createConfiguration({ draggableFields: true });

            expect(config.draggableFields, 'draggableFields must become false when BrowserUtil returns false').to.be.false;
        });

    });

    describe('BrowserUtil call sequence', () => {

        it('Should call BrowserUtil nine times for a minimal configuration with non-null required', () => {
            booleanTrueImpl = (value: any) => value === true;
            createConfiguration();

            expect(booleanTrueCalls.length, 'all boolean constructor flags must be normalized').to.equal(9);
        });

        it('Should call BrowserUtil in the implemented order for default boolean values', () => {
            booleanTrueImpl = (value: any) => value === true;
            createConfiguration();

            expect(booleanTrueCalls, 'boolean values must be normalized in source order').to.deep.equal([
                false,
                true,
                false,
                true,
                true,
                false,
                true,
                false,
                false
            ]);
        });

        it('Should call BrowserUtil eight times when required is null', () => {
            createConfiguration({ required: null });

            expect(booleanTrueCalls.length, 'null required must skip only the required normalization').to.equal(8);
            expect(booleanTrueCalls, 'remaining boolean values must keep source order').to.deep.equal([
                true,
                false,
                true,
                true,
                false,
                true,
                false,
                false
            ]);
        });

        it('Should pass provided boolean parameters to BrowserUtil in the implemented order', () => {
            booleanTrueImpl = () => true;

            createConfiguration({
                required: 'required-marker' as any,
                valid: 'valid-marker' as any,
                readonly: 'readonly-marker' as any,
                visible: 'visible-marker' as any,
                translateLabel: 'translateLabel-marker' as any,
                empty: 'empty-marker' as any,
                showLabel: 'showLabel-marker' as any,
                asStructure: 'asStructure-marker' as any,
                draggableFields: 'draggableFields-marker' as any
            });

            expect(booleanTrueCalls, 'provided boolean values must be passed in source order').to.deep.equal([
                'required-marker',
                'valid-marker',
                'readonly-marker',
                'visible-marker',
                'translateLabel-marker',
                'empty-marker',
                'showLabel-marker',
                'asStructure-marker',
                'draggableFields-marker'
            ]);
        });

    });

    describe('getPropertyName', () => {

        it('Should return Id for id', () => {
            expect(FormFieldConfiguration.getPropertyName('id'), 'id must map to Id').to.equal('Id');
        });

        it('Should return Label for label', () => {
            expect(FormFieldConfiguration.getPropertyName('label'), 'label must map to Label').to.equal('Label');
        });

        it('Should return Property for property', () => {
            expect(FormFieldConfiguration.getPropertyName('property'), 'property must map to Property').to.equal('Property');
        });

        it('Should return Input Component for inputComponent', () => {
            expect(FormFieldConfiguration.getPropertyName('inputComponent'), 'inputComponent must map to Input Component').to.equal('Input Component');
        });

        it('Should return Required for required', () => {
            expect(FormFieldConfiguration.getPropertyName('required'), 'required must map to Required').to.equal('Required');
        });

        it('Should return Hint for hint', () => {
            expect(FormFieldConfiguration.getPropertyName('hint'), 'hint must map to Hint').to.equal('Hint');
        });

        it('Should return Options for options', () => {
            expect(FormFieldConfiguration.getPropertyName('options'), 'options must map to Options').to.equal('Options');
        });

        it('Should return Default Value for defaultValue', () => {
            expect(FormFieldConfiguration.getPropertyName('defaultValue'), 'defaultValue must map to Default Value').to.equal('Default Value');
        });

        it('Should return Max Length for maxLength', () => {
            expect(FormFieldConfiguration.getPropertyName('maxLength'), 'maxLength must map to Max Length').to.equal('Max Length');
        });

        it('Should return Validation - Regex for regEx', () => {
            expect(FormFieldConfiguration.getPropertyName('regEx'), 'regEx must map to Validation - Regex').to.equal('Validation - Regex');
        });

        it('Should return Validation - Regex Error Message for regExErrorMessage', () => {
            expect(
                FormFieldConfiguration.getPropertyName('regExErrorMessage'),
                'regExErrorMessage must map to Validation - Regex Error Message'
            ).to.equal('Validation - Regex Error Message');
        });

        it('Should return Empty Field (Dummy/Container) for empty', () => {
            expect(
                FormFieldConfiguration.getPropertyName('empty'),
                'empty must map to Empty Field (Dummy/Container)'
            ).to.equal('Empty Field (Dummy/Container)');
        });

        it('Should return Readonly for readonly', () => {
            expect(FormFieldConfiguration.getPropertyName('readonly'), 'readonly must map to Readonly').to.equal('Readonly');
        });

        it('Should return Visible for visible', () => {
            expect(FormFieldConfiguration.getPropertyName('visible'), 'visible must map to Visible').to.equal('Visible');
        });

        it('Should return Valid for valid', () => {
            expect(FormFieldConfiguration.getPropertyName('valid'), 'valid must map to Valid').to.equal('Valid');
        });

        it('Should return Field Description for description', () => {
            expect(FormFieldConfiguration.getPropertyName('description'), 'description must map to Field Description').to.equal('Field Description');
        });

        it('Should return the input for an unknown property', () => {
            expect(FormFieldConfiguration.getPropertyName('customProperty'), 'unknown properties must be returned unchanged').to.equal('customProperty');
        });

        it('Should return empty string for empty string', () => {
            expect(FormFieldConfiguration.getPropertyName(''), 'empty string must be returned unchanged').to.equal('');
        });

        it('Should return null for null', () => {
            expect(FormFieldConfiguration.getPropertyName(null as any), 'null must be returned unchanged').to.be.null;
        });

        it('Should return undefined for undefined', () => {
            expect(FormFieldConfiguration.getPropertyName(undefined as any), 'undefined must be returned unchanged').to.be.undefined;
        });

        it('Should return the input for a property with whitespace', () => {
            expect(FormFieldConfiguration.getPropertyName(' id '), 'whitespace must not be trimmed').to.equal(' id ');
        });

        it('Should return the input for an upper-case known property', () => {
            expect(FormFieldConfiguration.getPropertyName('ID'), 'mapping must be case sensitive').to.equal('ID');
        });

    });

});
