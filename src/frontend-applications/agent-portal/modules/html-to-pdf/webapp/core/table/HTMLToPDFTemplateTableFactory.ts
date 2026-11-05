/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { TableFactory } from '../../../../table/webapp/core/factory/TableFactory';
import { KIXObjectType } from '../../../../../model/kix/KIXObjectType';
import { TableConfiguration } from '../../../../../model/configuration/TableConfiguration';
import { Table } from '../../../../table/model/Table';
import { IColumnConfiguration } from '../../../../../model/configuration/IColumnConfiguration';
import { DefaultColumnConfiguration } from '../../../../../model/configuration/DefaultColumnConfiguration';
import { DataType } from '../../../../../model/DataType';
import { TableHeaderHeight } from '../../../../../model/configuration/TableHeaderHeight';
import { TableRowHeight } from '../../../../../model/configuration/TableRowHeight';
import { RoutingConfiguration } from '../../../../../model/configuration/RoutingConfiguration';
import { ContextMode } from '../../../../../model/ContextMode';
import { KIXObjectProperty } from '../../../../../model/kix/KIXObjectProperty';
import { HTMLToPDFTemplateProperty } from '../../../model/HTMLToPDFTemplateProperty';
import { HTMLToPDFTemplateTableContentProvider } from './HTMLToPDFTemplateTableContentProvider';
import { EditPrintTemplateDialogContext } from '../context/EditPrintTemplateDialogContext';

export class HTMLToPDFTemplateTableFactory extends TableFactory {

    public objectType: KIXObjectType | string = KIXObjectType.HTML_TO_PDF_TEMPLATE;

    public async createTable(
        tableKey: string, tableConfiguration?: TableConfiguration, objectIds?: Array<number | string>,
        contextInstanceId?: string, defaultRouting?: boolean, defaultToggle?: boolean
    ): Promise<Table> {

        tableConfiguration = this.setDefaultTableConfiguration(tableConfiguration, defaultRouting, defaultToggle);
        const table = new Table(tableKey, tableConfiguration, contextInstanceId);

        table.setContentProvider(new HTMLToPDFTemplateTableContentProvider(
            table, objectIds, tableConfiguration.loadingOptions, contextInstanceId
        ));
        table.setColumnConfiguration(tableConfiguration.tableColumns);

        return table;
    }

    private setDefaultTableConfiguration(
        tableConfiguration: TableConfiguration, defaultRouting?: boolean, defaultToggle?: boolean
    ): TableConfiguration {
        // Definition is intentionally not a column - it is a large JSON document
        const tableColumns = [
            this.getDefaultColumnConfiguration(HTMLToPDFTemplateProperty.NAME),
            this.getDefaultColumnConfiguration(HTMLToPDFTemplateProperty.OBJECT),
            this.getDefaultColumnConfiguration(HTMLToPDFTemplateProperty.IS_INTERNAL),
            this.getDefaultColumnConfiguration(HTMLToPDFTemplateProperty.DESCRIPTION),
            this.getDefaultColumnConfiguration(KIXObjectProperty.VALID_ID),
            this.getDefaultColumnConfiguration(HTMLToPDFTemplateProperty.CREATED),
            this.getDefaultColumnConfiguration(HTMLToPDFTemplateProperty.CREATED_BY),
            this.getDefaultColumnConfiguration(HTMLToPDFTemplateProperty.CHANGED),
            this.getDefaultColumnConfiguration(HTMLToPDFTemplateProperty.CHANGED_BY)
        ];

        if (!tableConfiguration) {
            tableConfiguration = new TableConfiguration(null, null, null,
                KIXObjectType.HTML_TO_PDF_TEMPLATE, null, 20, tableColumns, [], true, false, null, null,
                TableHeaderHeight.LARGE, TableRowHeight.LARGE
            );
            defaultRouting = true;
        } else if (!tableConfiguration.tableColumns) {
            tableConfiguration.tableColumns = tableColumns;
        }

        if (defaultRouting) {
            // objectType and contextMode are required - compare TicketStateTableFactory.
            // Passing null for both leaves the row click without a resolvable target.
            tableConfiguration.routingConfiguration = new RoutingConfiguration(
                EditPrintTemplateDialogContext.CONTEXT_ID, KIXObjectType.HTML_TO_PDF_TEMPLATE,
                ContextMode.EDIT, HTMLToPDFTemplateProperty.ID
            );
        }

        return tableConfiguration;
    }

    public getDefaultColumnConfiguration(property: string): IColumnConfiguration {
        let config;
        switch (property) {
            case HTMLToPDFTemplateProperty.NAME:
                config = new DefaultColumnConfiguration(null, null, null,
                    property, true, false, true, false, 200, true, true,
                    false, DataType.STRING, true, null, null, false
                );
                break;
            case HTMLToPDFTemplateProperty.OBJECT:
                config = new DefaultColumnConfiguration(null, null, null,
                    property, true, false, true, false, 150, true, true,
                    false, DataType.STRING, true, null, null, false
                );
                break;
            case HTMLToPDFTemplateProperty.IS_INTERNAL:
                config = new DefaultColumnConfiguration(null, null, null,
                    property, true, false, true, false, 150, true, true,
                    false, DataType.STRING, true, null, null, false
                );
                break;
            default:
                config = super.getDefaultColumnConfiguration(property);
        }
        return config;
    }

}
