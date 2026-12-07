/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { KIXObjectType } from '../../../../model/kix/KIXObjectType';
import { KIXObjectService } from '../../../base-components/webapp/core/KIXObjectService';
import { HTMLToPDFTemplate } from '../../model/HTMLToPDFTemplate';
import { HTMLToPDFTemplateObject } from '../../model/HTMLToPDFTemplateObject';

export class HTMLToPDFTemplateService extends KIXObjectService {

    private static INSTANCE: HTMLToPDFTemplateService = null;

    public static getInstance(): HTMLToPDFTemplateService {
        if (!HTMLToPDFTemplateService.INSTANCE) {
            HTMLToPDFTemplateService.INSTANCE = new HTMLToPDFTemplateService();
        }

        return HTMLToPDFTemplateService.INSTANCE;
    }

    private constructor() {
        super(KIXObjectType.HTML_TO_PDF_TEMPLATE);
        this.objectConstructors.set(KIXObjectType.HTML_TO_PDF_TEMPLATE, [HTMLToPDFTemplate]);
        this.objectConstructors.set(KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT, [HTMLToPDFTemplateObject]);
    }

    public isServiceFor(kixObjectType: KIXObjectType | string): boolean {
        return kixObjectType === KIXObjectType.HTML_TO_PDF_TEMPLATE
            || kixObjectType === KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT;
    }

    public getLinkObjectName(): string {
        return 'HTMLToPDFTemplate';
    }

}
