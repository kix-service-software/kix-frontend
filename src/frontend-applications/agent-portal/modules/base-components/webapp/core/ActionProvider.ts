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