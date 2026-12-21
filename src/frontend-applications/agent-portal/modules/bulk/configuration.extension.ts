/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { IConfigurationExtension } from '../../server/extensions/IConfigurationExtension';
import { BulkDialogContext } from './webapp/core/BulkDialogContext';
import { IConfiguration } from '../../model/configuration/IConfiguration';
import { WidgetConfiguration } from '../../model/configuration/WidgetConfiguration';
import { ConfigurationType } from '../../model/configuration/ConfigurationType';
import { ContextConfiguration } from '../../model/configuration/ContextConfiguration';
import { ConfiguredDialogWidget } from '../../model/configuration/ConfiguredDialogWidget';
import { KIXObjectType } from '../../model/kix/KIXObjectType';
import { ContextMode } from '../../model/ContextMode';

import { KIXExtension } from '../../../../server/model/KIXExtension';
import { BulkConfigurationItem, BulkConfiguration } from './model/BulkConfiguration';

class Extension extends KIXExtension implements IConfigurationExtension {

    public getModuleId(): string {
        return BulkDialogContext.CONTEXT_ID;
    }

    public async getDefaultConfiguration(): Promise<IConfiguration[]> {
        const configurations = [];
        const widget = new WidgetConfiguration(
            'bulk-dialog-widget', 'Dialog Widget', ConfigurationType.Widget,
            'bulk-dialog', 'Translatable#Edit Objects', [], null, null, false, false, 'kix-icon-edit'
        );
        configurations.push(widget);

        configurations.push(
            new ContextConfiguration(
                this.getModuleId(), this.getModuleId(), ConfigurationType.Context,
                this.getModuleId(), [], [], [],
                [
                    new ConfiguredDialogWidget(
                        'bulk-dialog-widget', 'bulk-dialog-widget',
                        KIXObjectType.ANY, ContextMode.EDIT_BULK
                    )
                ], [], [], [], []
            )
        );

        const bulkConfiguration = new BulkConfiguration(
            [
                new BulkConfigurationItem(KIXObjectType.TICKET, true),
                new BulkConfigurationItem(KIXObjectType.CONFIG_ITEM, true)
            ]
        );
        configurations.push(bulkConfiguration);

        return configurations;
    }

    public async getFormConfigurations(): Promise<IConfiguration[]> {
        return [];
    }
}

module.exports = (data, host, options): Extension => {
    return new Extension();
};
