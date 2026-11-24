/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { FormConfiguration } from '../../../../../model/configuration/FormConfiguration';
import { FormContext } from '../../../../../model/configuration/FormContext';
import { FormFieldValue } from '../../../../../model/configuration/FormFieldValue';
import { KIXObjectProperty } from '../../../../../model/kix/KIXObjectProperty';
import { KIXObjectType } from '../../../../../model/kix/KIXObjectType';
import { KIXObjectSpecificCreateOptions } from '../../../../../model/KIXObjectSpecificCreateOptions';
import { FormInstance } from '../../../../base-components/webapp/core/FormInstance';
import { KIXObjectFormService } from '../../../../base-components/webapp/core/KIXObjectFormService';
import { HTMLToPDFTemplate } from '../../../model/HTMLToPDFTemplate';
import { HTMLToPDFTemplateProperty } from '../../../model/HTMLToPDFTemplateProperty';

export class HTMLToPDFTemplateFormService extends KIXObjectFormService {

    private static INSTANCE: HTMLToPDFTemplateFormService = null;

    public static getInstance(): HTMLToPDFTemplateFormService {
        if (!HTMLToPDFTemplateFormService.INSTANCE) {
            HTMLToPDFTemplateFormService.INSTANCE = new HTMLToPDFTemplateFormService();
        }
        return HTMLToPDFTemplateFormService.INSTANCE;
    }

    private constructor() {
        super();
    }

    public isServiceFor(kixObjectType: KIXObjectType | string): boolean {
        return kixObjectType === KIXObjectType.HTML_TO_PDF_TEMPLATE;
    }

    protected async prePrepareForm(
        form: FormConfiguration, object: HTMLToPDFTemplate, formInstance: FormInstance
    ): Promise<void> {
        if (form.formContext === FormContext.EDIT && object.IsInternal) {
            [
                KIXObjectProperty.VALID_ID,
                HTMLToPDFTemplateProperty.NAME,
                HTMLToPDFTemplateProperty.OBJECT
            ].forEach((property) => {
                const field = formInstance.getFormFieldByProperty(property);
                if (field && !field.readonly) {
                    field.readonly = true;
                }
            });
        }
    }

    protected async postPrepareForm(
        form: FormConfiguration, formInstance: FormInstance,
        formFieldValues: Map<string, FormFieldValue<any>>, template: HTMLToPDFTemplate
    ): Promise<void> {
        if (!template) {
            return;
        }
        else if (template?.Definition) {

            if (typeof template.Definition === 'string') {
                try { template.Definition = JSON.parse(template.Definition); }
                catch (error) {
                    console.warn('Could not parse (json) template definition:', error);
                }
            }

            // the API delivers Definition as a JSON object, the json-input component
            // works on a string - pretty print it so it stays readable/editable
            [
                HTMLToPDFTemplateProperty.EXPANDS,
                HTMLToPDFTemplateProperty.PAGE,
                HTMLToPDFTemplateProperty.HEADER,
                HTMLToPDFTemplateProperty.CONTENT,
                HTMLToPDFTemplateProperty.FOOTER
            ].forEach((property) => {
                const definitionField = formInstance.getFormFieldByProperty(property);
                if (definitionField && template.Definition[property]) {
                    const valueString = typeof template.Definition[property] === 'string'
                        ? template.Definition[property]
                        : JSON.stringify(template.Definition[property], null, 4);

                    formFieldValues.set(definitionField.instanceId, new FormFieldValue(valueString));
                }
            });
        }
    }

    public async postPrepareValues(
        parameter: Array<[string, any]>, createOptions: KIXObjectSpecificCreateOptions,
        formContext: FormContext, formInstance: FormInstance
    ): Promise<Array<[string, any]>> {
        if (!parameter) {
            parameter = [];
        }

        const definitionFields: string[] = [
            HTMLToPDFTemplateProperty.EXPANDS,
            HTMLToPDFTemplateProperty.PAGE,
            HTMLToPDFTemplateProperty.HEADER,
            HTMLToPDFTemplateProperty.CONTENT,
            HTMLToPDFTemplateProperty.FOOTER
        ];
        const newParameter: Array<[string, any]> = [];
        const newDefinition = {};
        const definitionField = parameter?.find((p) => p[0] === HTMLToPDFTemplateProperty.DEFINITION);

        parameter.forEach((p) => {
            if (definitionFields.includes(p[0])) {
                if (p[1] !== null && p[1] !== undefined && p[1] !== '') {
                    try {
                        newDefinition[p[0]] = JSON.parse(p[1]);
                    } catch (error) {
                        console.warn('Could not parse (json) definition field', p[0], error);
                        newDefinition[p[0]] = p[0] === HTMLToPDFTemplateProperty.PAGE ? {} : [];
                    }
                }
            }
            else {
                newParameter.push(p);
            }
        });

        definitionFields.forEach((property) => {
            if (!(property in newDefinition)) {
                newDefinition[property] = property === HTMLToPDFTemplateProperty.PAGE ? {} : [];
            }
        });

        if (Array.isArray(definitionField) && definitionField?.length) {
            definitionField[1] = JSON.stringify(newDefinition);
        }
        else {
            newParameter.push([HTMLToPDFTemplateProperty.DEFINITION, JSON.stringify(newDefinition)]);
        }

        return super.postPrepareValues(newParameter, createOptions, formContext, formInstance);
    }

}
