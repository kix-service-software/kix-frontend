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
import { KIXObjectType } from '../../../model/kix/KIXObjectType';
import { FormContext } from '../../../model/configuration/FormContext';
import { ConfigurationType } from '../../../model/configuration/ConfigurationType';
import { ContextMode } from '../../../model/ContextMode';
import { ModuleConfigurationService } from '../../../server/services/configuration/ModuleConfigurationService';
import { HTMLToPDFTemplateProperty } from '../model/HTMLToPDFTemplateProperty';
import { EditPrintTemplateDialogContext } from '../webapp/core/context/EditPrintTemplateDialogContext';
import { NewPrintTemplateDialogContext } from '../webapp/core/context/NewPrintTemplateDialogContext'
import { FormConfiguration } from '../../../model/configuration/FormConfiguration';

chai.use(chaiAsPromised);
const expect = chai.expect;

// Load the extension factories (module.exports = (data, host, options) => new Extension()).
const newConfigFactory = require('../configuration/new-print-template-dialog-configuration.extension');
const editConfigFactory = require('../configuration/edit-print-template-dialog-configuration.extension');

describe('PrintTemplateDialogConfiguration', () => {

    let originalGetInstance: any;
    let registeredForms: Array<[FormContext[], KIXObjectType | string, string]>;

    before(() => {
        originalGetInstance = ModuleConfigurationService.getInstance;
        registeredForms = [];
        (ModuleConfigurationService as any).getInstance = () => ({
            registerForm: (contexts: FormContext[], type: KIXObjectType | string, formId: string) => {
                registeredForms.push([contexts, type, formId]);
            }
        });
    });

    after(() => {
        (ModuleConfigurationService as any).getInstance = originalGetInstance;
    });

    const findField = (configs: any[], id: string) => configs.find((c: any) => c.instanceId === id || c.id === id);

    describe('new dialog configuration', () => {

        let extension: any;
        let defaultConfigs: any[];
        let formConfigs: any[];

        before(async () => {
            extension = newConfigFactory(null, null, null);
            defaultConfigs = await extension.getDefaultConfiguration();
            formConfigs = await extension.getFormConfigurations();
        });

        it('Should use the new-dialog context id as the module id', () => {
            expect(extension.getModuleId()).equals(NewPrintTemplateDialogContext.CONTEXT_ID);
        });

        it('Should register a widget and a context for CREATE_ADMIN', () => {
            const widget = defaultConfigs.find((c: any) => c.type === ConfigurationType.Widget);
            const context = defaultConfigs.find((c: any) => c.type === ConfigurationType.Context);
            expect(widget).to.exist;
            expect(context).to.exist;
            const dialogWidget = context.content?.[0];
            expect(dialogWidget).to.exist;
            expect(dialogWidget.contextMode).equals(ContextMode.CREATE_ADMIN);
            expect(dialogWidget.kixObjectType).equals(KIXObjectType.HTML_TO_PDF_TEMPLATE);
        });

        it('Should define a form bound to the template object type', () => {
            const formConfig = formConfigs.find((c: any) => c.id === 'print-template-new-form');
            expect(formConfig).to.exist;
            expect(formConfig).to.be.instanceof(FormConfiguration);
            expect(formConfig.objectType).equals(KIXObjectType.HTML_TO_PDF_TEMPLATE);
        });

        it('Should make the object field reference the template-object type', () => {
            const objectField = findField(formConfigs, 'print-template-new-form-field-object');
            expect(objectField).to.exist;
            expect(objectField.property).equals(HTMLToPDFTemplateProperty.OBJECT);
        });

        it('Should give the Page definition a hash skeleton default', () => {
            const pageField = findField(formConfigs, 'print-template-new-form-field-definition-page');
            const defaultValue = pageField.defaultValue?.value;
            expect(defaultValue).to.be.a('string');
            const parsed = JSON.parse(defaultValue);
            expect(parsed.Top).to.exist;
            expect(parsed.Left).to.exist;
        });

        it('Should give the Expands definition an empty-array default', () => {
            const expandsField = findField(formConfigs, 'print-template-new-form-field-definition-expands');
            const defaultValue = expandsField.defaultValue?.value;
            expect(JSON.parse(defaultValue)).deep.equals([]);
        });

        it('Should register the form for the NEW context', () => {
            expect(registeredForms.some(
                ([contexts, type, formId]) =>
                    type === KIXObjectType.HTML_TO_PDF_TEMPLATE
                    && contexts.includes(FormContext.NEW)
                    && formId === 'print-template-new-form'
            )).equals(true);
        });

    });

    describe('edit dialog configuration', () => {

        let extension: any;
        let formConfigs: any[];

        before(async () => {
            extension = editConfigFactory(null, null, null);
            formConfigs = await extension.getFormConfigurations();
        });

        it('Should use the edit-dialog context id as the module id', () => {
            expect(extension.getModuleId()).equals(EditPrintTemplateDialogContext.CONTEXT_ID);
        });

        it('Should make the object field readonly on edit', () => {
            const objectField = findField(formConfigs, 'print-template-edit-form-field-object');
            expect(objectField).to.exist;
            // readonly is the last positional argument of FormFieldConfiguration.
            expect(objectField.readonly).equals(true);
        });

        it('Should register the form for the EDIT context', () => {
            expect(registeredForms.some(
                ([contexts, type, formId]) =>
                    type === KIXObjectType.HTML_TO_PDF_TEMPLATE
                    && contexts.includes(FormContext.EDIT)
                    && formId === 'print-template-edit-form'
            )).equals(true);
        });

    });

});