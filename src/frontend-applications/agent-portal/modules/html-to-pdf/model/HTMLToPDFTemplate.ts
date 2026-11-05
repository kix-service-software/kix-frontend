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
import { User } from '../../user/model/User';

export class HTMLToPDFTemplate extends KIXObject {

    public ObjectId: string | number;

    public KIXObjectType: KIXObjectType | string = KIXObjectType.HTML_TO_PDF_TEMPLATE;

    public ID: number;

    public Name: string;

    public Object: string;

    public Definition: string[];

    public Description: string;

    public IsInternal: boolean;

    public ValidID: number;

    public CreatedBy: number;

    public Created: string;

    public ChangedBy: number;

    public Changed: string;

    public createdBy: User;

    public changedBy: User;

    public constructor(htmlToPDFTemplate?: HTMLToPDFTemplate) {
        super(htmlToPDFTemplate);

        if (htmlToPDFTemplate) {
            this.ID = Number(htmlToPDFTemplate.ID);
            this.ObjectId = this.ID;
            this.Name = htmlToPDFTemplate.Name;
            this.Object = htmlToPDFTemplate.Object;
            this.Definition = htmlToPDFTemplate.Definition;
            this.Description = htmlToPDFTemplate.Description;
            this.IsInternal = Boolean(htmlToPDFTemplate?.IsInternal);

            this.ValidID = Number(htmlToPDFTemplate.ValidID);
            this.CreatedBy = htmlToPDFTemplate.CreatedBy;
            this.Created = htmlToPDFTemplate.Created;
            this.ChangedBy = htmlToPDFTemplate.ChangedBy;
            this.Changed = htmlToPDFTemplate.Changed;

            this.createdBy = htmlToPDFTemplate.createdBy;
            this.changedBy = htmlToPDFTemplate.changedBy;
        }
    }

    public equals(template: HTMLToPDFTemplate): boolean {
        return template.ID === this.ID;
    }

    public getIdPropertyName(): string {
        return 'ID';
    }

    public toString(): string {
        return this.Name;
    }
}
