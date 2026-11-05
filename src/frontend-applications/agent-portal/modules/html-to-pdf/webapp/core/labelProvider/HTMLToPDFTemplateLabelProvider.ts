/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { KIXObject } from '../../../../../model/kix/KIXObject';
import { KIXObjectProperty } from '../../../../../model/kix/KIXObjectProperty';
import { KIXObjectType } from '../../../../../model/kix/KIXObjectType';
import { LabelProvider } from '../../../../base-components/webapp/core/LabelProvider';
import { TranslationService } from '../../../../translation/webapp/core/TranslationService';
import { HTMLToPDFTemplate } from '../../../model/HTMLToPDFTemplate';
import { HTMLToPDFTemplateObject } from '../../../model/HTMLToPDFTemplateObject';
import { HTMLToPDFTemplateProperty } from '../../../model/HTMLToPDFTemplateProperty';

export class HTMLToPDFTemplateLabelProvider extends LabelProvider<HTMLToPDFTemplate> {

    public kixObjectType: KIXObjectType | string = KIXObjectType.HTML_TO_PDF_TEMPLATE;

    public async getPropertyText(
        property: string, short: boolean = false, translatable: boolean = true
    ): Promise<string> {
        let displayValue = property;

        switch (property) {
            case HTMLToPDFTemplateProperty.NAME:
                displayValue = 'Translatable#Name';
                break;
            case HTMLToPDFTemplateProperty.OBJECT:
                displayValue = 'Translatable#Object';
                break;
            case HTMLToPDFTemplateProperty.DESCRIPTION:
                displayValue = 'Translatable#Comment';
                break;
            case HTMLToPDFTemplateProperty.DEFINITION:
                displayValue = 'Translatable#Definition';
                break;
            case HTMLToPDFTemplateProperty.IS_INTERNAL:
                displayValue = 'Translatable#Internal';
                break;
            default:
                displayValue = await super.getPropertyText(property, short, translatable);
        }

        if (displayValue) {
            displayValue = await TranslationService.translate(
                displayValue.toString(), undefined, undefined, !translatable
            );
        }

        return displayValue;
    }

    public async getDisplayText(
        template: HTMLToPDFTemplate, property: string, defaultValue?: string, translatable: boolean = true
    ): Promise<string> {
        let displayValue = template[property];

        switch (property) {
            case KIXObjectProperty.VALID_ID:
                displayValue = await this.getPropertyValueDisplayText(
                    KIXObjectProperty.VALID_ID, template.ValidID, translatable
                );
                break;
            case HTMLToPDFTemplateProperty.DEFINITION:
                // the definition is a (possibly large) JSON object - never render
                // it into a table cell or a details view as is
                displayValue = '';
                break;
            case HTMLToPDFTemplateProperty.IS_INTERNAL:
                displayValue = !template?.IsInternal ? 'Translatable#No' : 'Translatable#Yes';
                break;
            default:
                displayValue = await super.getDisplayText(template, property, displayValue, translatable);
        }

        if (displayValue) {
            displayValue = await TranslationService.translate(
                displayValue.toString(), undefined, undefined, !translatable
            );
        }

        return displayValue ? displayValue.toString() : '';
    }

    public isLabelProviderFor(object: HTMLToPDFTemplate | KIXObject): boolean {
        return object instanceof HTMLToPDFTemplate
            || object?.KIXObjectType === this.kixObjectType
            || object?.KIXObjectType === KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT;
    }

    public async getObjectName(plural?: boolean, translatable: boolean = true): Promise<string> {
        if (translatable) {
            return await TranslationService.translate(
                plural ? 'Translatable#Print Templates' : 'Translatable#Print Template'
            );
        }
        return plural ? 'Print Templates' : 'Print Template';
    }

    public async getObjectText(
        object: HTMLToPDFTemplate | HTMLToPDFTemplateObject, id?: boolean, title?: boolean,
        translatable: boolean = true
    ): Promise<string> {
        let text = object?.Name || '';
        if (object?.KIXObjectType === KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT) {
            text = (object as HTMLToPDFTemplateObject)?.Label || object?.Name;
        }
        if (translatable && text) {
            text = await TranslationService.translate(text);
        }

        return text;
    }

}
