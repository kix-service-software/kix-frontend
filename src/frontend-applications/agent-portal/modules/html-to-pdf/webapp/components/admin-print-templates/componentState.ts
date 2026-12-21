/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { WidgetConfiguration } from '../../../../../model/configuration/WidgetConfiguration';
import { TableWidgetConfiguration } from '../../../../../model/configuration/TableWidgetConfiguration';
import { KIXObjectType } from '../../../../../model/kix/KIXObjectType';
import { SortOrder } from '../../../../../model/SortOrder';
import { AbstractComponentState } from '../../../../base-components/webapp/core/AbstractComponentState';
import { HTMLToPDFTemplateProperty } from '../../../model/HTMLToPDFTemplateProperty';

export class ComponentState extends AbstractComponentState {

    public constructor(
        public instanceId: string = 'admin-print-templates-list',
        public widgetConfiguration: WidgetConfiguration = new WidgetConfiguration(null, null, null,
            'table-widget', 'Translatable#Print Templates',
            [
                'admin-print-template-create', 'admin-print-template-delete'
            ], null,
            new TableWidgetConfiguration(
                null, null, null,
                KIXObjectType.HTML_TO_PDF_TEMPLATE,
                [HTMLToPDFTemplateProperty.NAME, SortOrder.UP],
                undefined, undefined, undefined, false
            ), false, false, 'kix-icon-print')
    ) {
        super();
    }

}
