/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { WidgetConfiguration } from '../../../../model/configuration/WidgetConfiguration';
import { AbstractAction } from './AbstractAction';
import { IAction } from './IAction';

export abstract class ActionProvider {

    public constructor(public ID: string) { }

    public isProviderForWidget(configuration: WidgetConfiguration): boolean {
        return false;
    }

    public abstract loadActions(contextInstanceId?: string, data?: unknown): Promise<AbstractAction[]>;

}