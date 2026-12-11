/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { IAction } from './IAction';
import { IActionListener } from './IActionListener';
import { WidgetType } from '../../../../model/configuration/WidgetType';
import { KIXObject } from '../../../../model/kix/KIXObject';
import { Context } from '../../../../model/Context';
import { ConfiguredWidget } from '../../../../model/configuration/ConfiguredWidget';
import { EventService } from './EventService';
import { TabContainerEvent } from './TabContainerEvent';
import { TabContainerEventData } from './TabContainerEventData';
import { ObjectIcon } from '../../../icon/model/ObjectIcon';
import { Table } from '../../../table/model/Table';
import { TranslationService } from '../../../translation/webapp/core/TranslationService';
import { SysConfigService } from '../../../sysconfig/webapp/core/SysConfigService';

export class WidgetService {

    private static INSTANCE: WidgetService;

    private readonly widgetActions: Map<string, [IAction[], boolean]> = new Map();
    private readonly widgetClasses: Map<string, string[]> = new Map();
    private readonly widgetTitle: Map<string, string> = new Map();
    private readonly actionListenerListeners: IActionListener[] = [];

    public static getInstance(): WidgetService {
        if (!WidgetService.INSTANCE) {
            WidgetService.INSTANCE = new WidgetService();
        }
        return WidgetService.INSTANCE;
    }

    private readonly widgetTypes: Map<string, WidgetType> = new Map();

    public setWidgetTitle(instanceId: string, title: string, icon?: ObjectIcon | string): void {
        this.widgetTitle.set(instanceId, title);
        EventService.getInstance().publish(
            TabContainerEvent.CHANGE_TITLE, new TabContainerEventData(instanceId, title, icon)
        );
    }

    public getWidgetTitle(instanceId: string): string {
        return this.widgetTitle.get(instanceId);
    }

    public async resolveWidgetTitle(widget: ConfiguredWidget): Promise<string> {
        const cached = this.widgetTitle.get(widget.instanceId);
        if (cached) {
            return cached;
        }

        let title = await TranslationService.translate(widget.configuration?.title);

        // fall back to the UI configuration of the widget
        if (!title && widget.configurationId) {
            try {
                const config = await SysConfigService.getInstance()
                    .getUIConfiguration<{ title?: string }>(widget.configurationId, true);
                title = await TranslationService.translate(config?.title ?? '');
            } catch (e) {
                console.warn(
                    `[WidgetService] Could not load UI configuration for widget "${widget.configurationId}".`
                );
            }
        }

        const returnTitle = title || widget.instanceId;
        this.widgetTitle.set(widget.instanceId, returnTitle);
        return returnTitle;
    }

    public setWidgetType(instanceId: string, widgetType: WidgetType): void {
        this.widgetTypes.set(instanceId, widgetType);
    }

    public getWidgetClasses(instanceId: string): string[] {
        if (this.widgetClasses.has(instanceId)) {
            return this.widgetClasses.get(instanceId);
        }
        return [];
    }

    public setWidgetClasses(instanceId: string, classes: string[]): void {
        this.widgetClasses.set(instanceId, classes);
    }

    public getWidgetType(instanceId: string, context?: Context): WidgetType {
        let widgetType = context ? context.getContextSpecificWidgetType(instanceId) : undefined;

        if (!widgetType && this.widgetTypes.has(instanceId)) {
            widgetType = this.widgetTypes.get(instanceId);
        }

        if (!widgetType && !Object.is(this, WidgetService.INSTANCE)) {
            return WidgetService.INSTANCE.getWidgetType(instanceId, context);
        }

        return widgetType || WidgetType.CONTENT;
    }

    public registerActions(instanceId: string, actions: IAction[], displayText?: boolean): void {
        this.widgetActions.set(instanceId, [actions, displayText]);
        const listener = this.actionListenerListeners.find((l) => l.listenerInstanceId === instanceId);
        if (listener) {
            listener.actionsChanged();
        }
    }

    public unregisterActions(instanceId: string): void {
        this.widgetActions.delete(instanceId);
        const listener = this.actionListenerListeners.find((l) => l.listenerInstanceId === instanceId);
        if (listener) {
            listener.actionsChanged();
        }
    }

    public getRegisteredActions(instanceId: string): [IAction[], boolean] {
        return this.widgetActions.get(instanceId);
    }

    public registerActionListener(listener: IActionListener): void {
        const exists = this.actionListenerListeners.some(
            (l) => l.listenerInstanceId === listener.listenerInstanceId
        );
        if (!exists) {
            this.actionListenerListeners.push(listener);
        }
    }

    public unregisterActionListener(listenerId: string): void {
        const existingListenerIndex = this.actionListenerListeners.findIndex(
            (l) => l.listenerInstanceId === listenerId
        );
        if (existingListenerIndex !== -1) {
            this.actionListenerListeners.splice(existingListenerIndex, 1);
        }
    }

    public setActionData(instanceId: string, data: KIXObject[] | Table): void {
        if (this.widgetActions.has(instanceId)) {
            this.widgetActions.get(instanceId)[0].forEach((a) => a.setData(data));
            const listener = this.actionListenerListeners.find((l) => l.listenerInstanceId === instanceId);
            if (listener) {
                listener.actionDataChanged(data);
            }
        }
    }

    public updateActions(instanceId: string): void {
        const listener = this.actionListenerListeners.find((l) => l.listenerInstanceId === instanceId);
        if (listener) {
            listener.actionDataChanged();
        }
    }
}
