/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

/* eslint-disable max-lines-per-function */

import { TranslationService } from '../../../../translation/webapp/core/TranslationService';
import { AbstractMarkoComponent } from '../../core/AbstractMarkoComponent';
import { ApplicationEvent } from '../../core/ApplicationEvent';
import { ContextEvents } from '../../core/ContextEvents';
import { ContextService } from '../../core/ContextService';
import { KIXModulesService } from '../../core/KIXModulesService';
import { KIXStyle } from '../../../model/KIXStyle';
import { ComponentState } from './ComponentState';

class Component extends AbstractMarkoComponent<ComponentState> {

    private isLeft: boolean;
    private hasSidebars: boolean;

    public onCreate(input: any): void {
        super.onCreate(input, 'sidebar');
        this.state = new ComponentState();
        this.isLeft = Boolean(input?.isLeft);
        this.hasSidebars = false;
        this.state.showSidebarArea = false;
        this.state.showSidebarAreaByContext = {};
        this.state.contextList = [];
    }

    public onInput(input: any): void {
        super.onInput(input);
        this.isLeft = Boolean(input?.isLeft);
    }

    public async onMount(): Promise<void> {
        await super.onMount();
        await this.syncActiveSidebarState();

        super.registerEventSubscriber(
            async function (data: any, eventId: string): Promise<void> {
                if (eventId === ContextEvents.CONTEXT_REMOVED) {
                    this.removeContext(data?.instanceId);
                } else if (eventId === ContextEvents.CONTEXT_CHANGED) {
                    if (data?.instanceId && !this.state.contextList.some((c) => c.instanceId === data.instanceId)) {
                        this.state.contextList.push(data);
                    }
                    await this.syncActiveSidebarState();
                } else if (eventId === ApplicationEvent.REFRESH_CONTENT) {
                    this.state.reloadSidebarId = data;
                    await this.syncActiveSidebarState();

                    setTimeout(() => {
                        this.state.reloadSidebarId = null;
                        (this as any).setStateDirty('reloadSidebarId');
                    }, 25);
                }

                (this as any).setStateDirty('contextList');
                (this as any).setStateDirty('showSidebarArea');
                (this as any).setStateDirty('showSidebarAreaByContext');
            },
            [
                ApplicationEvent.REFRESH_CONTENT,
                ContextEvents.CONTEXT_CHANGED,
                ContextEvents.CONTEXT_REMOVED
            ]
        );

        this.state.translations = await TranslationService.createTranslationObject([
            'Translatable#Left Sidebar', 'Translatable#Right Sidebar'
        ]);
    }

    private removeContext(instanceId: string): void {
        if (!instanceId) {
            return;
        }

        const index = this.state.contextList.findIndex((c) => c.instanceId === instanceId);
        if (index !== -1) {
            this.state.contextList.splice(index, 1);
        }

        delete this.state.showSidebarAreaByContext[instanceId];
    }

    private async syncActiveSidebarState(): Promise<void> {
        const activeContext = ContextService.getInstance().getActiveContext();

        if (!activeContext?.instanceId) {
            this.hasSidebars = false;
            this.state.showSidebarArea = false;
            return;
        }

        if (!this.state.contextList.some((c) => c.instanceId === activeContext.instanceId)) {
            this.state.contextList.push(activeContext);
        }

        const sidebars = this.isLeft
            ? await activeContext.getSidebarsLeft() || []
            : await activeContext.getSidebarsRight() || [];

        this.hasSidebars = Array.isArray(sidebars) && sidebars.length > 0;

        // The instance applies the same rule. Keeping them apart would expand the
        // section while the widgets stay hidden.
        const isOpen = KIXStyle.isSmallViewport(this.isLeft)
            ? activeContext.isSidebarOpenTransient(this.isLeft)
            : activeContext.isSidebarOpen(this.isLeft);

        this.setSidebarShown(activeContext.instanceId, this.hasSidebars ? Boolean(isOpen) : false);
    }

    /**
     * Write access for per-context open state transitions. The state is kept per
     * context instance because the template renders one section per context. The
     * legacy `showSidebarArea` field is mirrored for the active context only; it is
     * initialised in onCreate(), reset in syncActiveSidebarState() when no context is
     * active, and is no longer read by the template.
     */
    private setSidebarShown(contextInstanceId: string, shown: boolean): void {
        if (!contextInstanceId) {
            return;
        }

        this.state.showSidebarAreaByContext[contextInstanceId] = shown;

        const activeContext = ContextService.getInstance().getActiveContext();
        if (activeContext?.instanceId === contextInstanceId) {
            this.state.showSidebarArea = shown;
        }

        (this as any).setStateDirty('showSidebarAreaByContext');
        (this as any).setStateDirty('showSidebarArea');
    }

    public sidebarToggled(data: { contextInstanceId: string; showSidebarArea: boolean }): void {
        // Deliberately no check against the active context: the template renders an
        // instance for every context in contextList, so an emit of an inactive
        // instance is valid and must be stored in its own slot.
        if (!data?.contextInstanceId) {
            return;
        }

        this.setSidebarShown(data.contextInstanceId, Boolean(data.showSidebarArea));
    }

    public onDestroy(): void {
        super.onDestroy();
    }

    public isActiveContext(instanceId: string): boolean {
        const activeContext = ContextService.getInstance().getActiveContext();
        return activeContext?.instanceId === instanceId && this.hasSidebars;
    }

    public getSidebarTemplate(): any {
        return KIXModulesService.getComponentTemplate('context-sidebar');
    }
}

module.exports = Component;
