/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { KIXExtension } from '../../../../../server/model/KIXExtension';
import { ConfigurationType } from '../../../model/configuration/ConfigurationType';
import { ConfiguredDialogWidget } from '../../../model/configuration/ConfiguredDialogWidget';
import { ContextConfiguration } from '../../../model/configuration/ContextConfiguration';
import { FormConfiguration } from '../../../model/configuration/FormConfiguration';
import { FormContext } from '../../../model/configuration/FormContext';
import { FormFieldConfiguration } from '../../../model/configuration/FormFieldConfiguration';
import { FormFieldOption } from '../../../model/configuration/FormFieldOption';
import { FormFieldOptions } from '../../../model/configuration/FormFieldOptions';
import { FormFieldValue } from '../../../model/configuration/FormFieldValue';
import { FormGroupConfiguration } from '../../../model/configuration/FormGroupConfiguration';
import { FormPageConfiguration } from '../../../model/configuration/FormPageConfiguration';
import { IConfiguration } from '../../../model/configuration/IConfiguration';
import { WidgetConfiguration } from '../../../model/configuration/WidgetConfiguration';
import { ContextMode } from '../../../model/ContextMode';
import { KIXObjectProperty } from '../../../model/kix/KIXObjectProperty';
import { KIXObjectType } from '../../../model/kix/KIXObjectType';
import { IConfigurationExtension } from '../../../server/extensions/IConfigurationExtension';
import { ModuleConfigurationService } from '../../../server/services/configuration/ModuleConfigurationService';
import { ObjectReferenceOptions } from '../../base-components/webapp/core/ObjectReferenceOptions';
import { HTMLToPDFTemplateProperty } from '../model/HTMLToPDFTemplateProperty';
import { NewPrintTemplateDialogContext } from '../webapp/core/context/NewPrintTemplateDialogContext';

class Extension extends KIXExtension implements IConfigurationExtension {

    public getModuleId(): string {
        return NewPrintTemplateDialogContext.CONTEXT_ID;
    }

    public async getDefaultConfiguration(): Promise<IConfiguration[]> {
        const configurations = [];
        const widget = new WidgetConfiguration(
            'print-template-new-dialog-widget', 'Dialog Widget', ConfigurationType.Widget,
            'object-dialog-form-widget', 'Translatable#New Print Template', [], null, null, false, false,
            'kix-icon-print'
        );
        configurations.push(widget);

        configurations.push(
            new ContextConfiguration(
                this.getModuleId(), this.getModuleId(), ConfigurationType.Context,
                this.getModuleId(), [], [], [],
                [
                    new ConfiguredDialogWidget(
                        'print-template-new-dialog-widget', 'print-template-new-dialog-widget',
                        KIXObjectType.HTML_TO_PDF_TEMPLATE, ContextMode.CREATE_ADMIN
                    )
                ], [], [], [], [],
            )
        );
        return configurations;
    }

    public async getFormConfigurations(): Promise<IConfiguration[]> {

        const formId = 'print-template-new-form';
        const configurations = [];
        const regEx = {
            asStringArray: [
                '^\\[\\s*(?:"[^"\\\\]*(?:\\\\.[^"\\\\]*)*"\\s*,\\s*)*"[^"\\\\]*(?:\\\\.[^"\\\\]*)*"\\s*\\]$|^\\[\\s*\\]$',
                'Translatable#It is not an array of strings, or the field is empty!'
            ],
            asArrayOfHash: [
                '^\\[\\s*\\]$|^\\[\\s*\\{[\\s\\S]*\\}\\s*\\]$',
                'Translatable#It is not an array of hashs, or the field is empty!'
            ],
            asHash: [
                '^\\{\\s*\\}$|^\\{\\s*(?:["]?\\w+["]?\\s*(?::)\\s*[^,{}]+(?:\\s*,\\s*)?)*["]?\\w+["]?\\s*(?::)\\s*[^,{}]+\\s*\\}$',
                'Translatable#It is not an hash, or the field is empty!'
            ]
        };

        configurations.push(
            new FormFieldConfiguration(
                'print-template-new-form-field-name',
                'Translatable#Name', HTMLToPDFTemplateProperty.NAME, null, true,
                'Translatable#Helptext_Admin_HTMLToPDF_Template_Name', null, null, null,
                null, null, null, null, null, 100
            )
        );

        configurations.push(
            new FormFieldConfiguration(
                'print-template-new-form-field-object',
                'Translatable#Object', HTMLToPDFTemplateProperty.OBJECT, 'object-reference-input', true,
                'Translatable#Helptext_Admin_HTMLToPDF_Template_Object',
                [
                    new FormFieldOption(
                        ObjectReferenceOptions.OBJECT, KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT
                    ),
                    new FormFieldOption(ObjectReferenceOptions.USE_OBJECT_SERVICE, true),
                    new FormFieldOption(ObjectReferenceOptions.MULTISELECT, false)
                ], null, null, null, null, null, null, null, 100
            )
        );
        configurations.push(
            new FormFieldConfiguration(
                'print-template-new-form-field-comment',
                'Translatable#Comment', HTMLToPDFTemplateProperty.DESCRIPTION, 'text-area-input', false,
                'Translatable#Helptext_Admin_HTMLToPDF_Template_Comment', null, null, null,
                null, null, null, null, null, 250
            )
        );
        configurations.push(
            new FormFieldConfiguration(
                'print-template-new-form-field-valid',
                'Translatable#Validity', KIXObjectProperty.VALID_ID,
                'object-reference-input', true, 'Translatable#Helptext_Admin_HTMLToPDF_Template_Validity', [
                new FormFieldOption(ObjectReferenceOptions.OBJECT, KIXObjectType.VALID_OBJECT)
            ], new FormFieldValue(1)
            )
        );
        // CodeMirror JSON editor: LANGUAGE activates the editor (without it
        // text-area-input falls back to a plain <textarea>), ROWS defines its
        // height. The skeleton default gives the editor real content height and
        // shows the expected structure. maxLength must stay unset: definitions
        // are 1-3 KB of JSON and a limit would silently truncate them on save.
        configurations.push(
            new FormFieldConfiguration(
                'print-template-new-form-field-definition-expands',
                HTMLToPDFTemplateProperty.EXPANDS, HTMLToPDFTemplateProperty.EXPANDS, 'text-area-input', false,
                'Translatable#Helptext_Admin_HTMLToPDF_Template_Definition_Expands',
                [
                    new FormFieldOption(FormFieldOptions.LANGUAGE, 'json'),
                    new FormFieldOption(FormFieldOptions.ROWS, 25)
                ],
                new FormFieldValue(this.getDefintionDefault(HTMLToPDFTemplateProperty.EXPANDS)),
                null, null, null,
                null, null, null, null,
                regEx.asStringArray[0], regEx.asStringArray[1]
            )
        );

        configurations.push(
            new FormFieldConfiguration(
                'print-template-new-form-field-definition-page',
                HTMLToPDFTemplateProperty.PAGE, HTMLToPDFTemplateProperty.PAGE, 'text-area-input', true,
                'Translatable#Helptext_Admin_HTMLToPDF_Template_Definition_Page',
                [
                    new FormFieldOption(FormFieldOptions.LANGUAGE, 'json'),
                    new FormFieldOption(FormFieldOptions.ROWS, 25)
                ],
                new FormFieldValue(this.getDefintionDefault(HTMLToPDFTemplateProperty.PAGE)),
                null, null, null,
                null, null, null, null,
                regEx.asHash[0], regEx.asHash[1]
            )
        );

        configurations.push(
            new FormFieldConfiguration(
                'print-template-new-form-field-definition-header',
                HTMLToPDFTemplateProperty.HEADER, HTMLToPDFTemplateProperty.HEADER, 'text-area-input', false,
                'Translatable#Helptext_Admin_HTMLToPDF_Template_Definition_Header',
                [
                    new FormFieldOption(FormFieldOptions.LANGUAGE, 'json'),
                    new FormFieldOption(FormFieldOptions.ROWS, 25)
                ],
                new FormFieldValue(this.getDefintionDefault(HTMLToPDFTemplateProperty.HEADER)),
                null, null, null,
                null, null, null, null,
                regEx.asArrayOfHash[0], regEx.asArrayOfHash[1]
            )
        );

        configurations.push(
            new FormFieldConfiguration(
                'print-template-new-form-field-definition-content',
                HTMLToPDFTemplateProperty.CONTENT, HTMLToPDFTemplateProperty.CONTENT, 'text-area-input', true,
                'Translatable#Helptext_Admin_HTMLToPDF_Template_Definition_Content',
                [
                    new FormFieldOption(FormFieldOptions.LANGUAGE, 'json'),
                    new FormFieldOption(FormFieldOptions.ROWS, 25)
                ],
                new FormFieldValue(this.getDefintionDefault(HTMLToPDFTemplateProperty.CONTENT)),
                null, null, null,
                null, null, null, null,
                regEx.asArrayOfHash[0], regEx.asArrayOfHash[1]
            )
        );

        configurations.push(
            new FormFieldConfiguration(
                'print-template-new-form-field-definition-footer',
                HTMLToPDFTemplateProperty.FOOTER, HTMLToPDFTemplateProperty.FOOTER, 'text-area-input', false,
                'Translatable#Helptext_Admin_HTMLToPDF_Template_Definition_footer',
                [
                    new FormFieldOption(FormFieldOptions.LANGUAGE, 'json'),
                    new FormFieldOption(FormFieldOptions.ROWS, 25)
                ],
                new FormFieldValue(this.getDefintionDefault(HTMLToPDFTemplateProperty.FOOTER)),
                null, null, null,
                null, null, null, null,
                regEx.asArrayOfHash[0], regEx.asArrayOfHash[1]
            )
        );

        configurations.push(
            new FormGroupConfiguration(
                'print-template-new-form-group-information', 'Translatable#Print Template',
                [
                    'print-template-new-form-field-name',
                    'print-template-new-form-field-object',
                    'print-template-new-form-field-comment',
                    'print-template-new-form-field-valid',
                    'print-template-new-form-field-definition-expands',
                    'print-template-new-form-field-definition-page',
                    'print-template-new-form-field-definition-header',
                    'print-template-new-form-field-definition-content',
                    'print-template-new-form-field-definition-footer'
                ]
            )
        );

        configurations.push(
            new FormPageConfiguration(
                'print-template-new-form-page', 'Translatable#New Print Template',
                ['print-template-new-form-group-information']
            )
        );

        configurations.push(
            new FormConfiguration(
                formId, 'Translatable#New Print Template',
                ['print-template-new-form-page'],
                KIXObjectType.HTML_TO_PDF_TEMPLATE
            )
        );
        ModuleConfigurationService.getInstance().registerForm(
            [FormContext.NEW], KIXObjectType.HTML_TO_PDF_TEMPLATE, formId
        );

        return configurations;
    }

    private getDefintionDefault(property: HTMLToPDFTemplateProperty): string {
        let defaultValue: string;
        switch(property) {
            case HTMLToPDFTemplateProperty.PAGE:
                defaultValue = JSON.stringify({
                    Top: '15',
                    Left: '20',
                    Right: '15',
                    Bottom: '15',
                    SpacingHeader: '12',
                    SpacingFooter: '5'
                }, null, 4);
                break;
            default:
                defaultValue = JSON.stringify([], null, 4);
                break;
        }
        return defaultValue;
    }
}

module.exports = (data, host, options): Extension => {
    return new Extension();
};
