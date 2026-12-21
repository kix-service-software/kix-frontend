/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { KIXObject } from '../../../model/kix/KIXObject';
import { KIXObjectType } from '../../../model/kix/KIXObjectType';

/**
 * An object a print template can be bound to. The list is provided by the
 * backend resource GET /system/htmltopdf/template/objects, which reflects the sysconfig
 * 'HTMLToPDF::Module###<Object>'.
 */
export class HTMLToPDFTemplateObject extends KIXObject {

    public ObjectId: string | number;

    public KIXObjectType: KIXObjectType | string = KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT;

    public Name: string;

    public Label: string;

    public constructor(templateObject?: HTMLToPDFTemplateObject) {
        super(templateObject);
        if (templateObject) {
            this.ObjectId = templateObject.Name;
            this.Name = templateObject.Name;
            this.Label = templateObject.Label;
        }
    }

    public toString(): string {
        return this.Label || this.Name;
    }

}
