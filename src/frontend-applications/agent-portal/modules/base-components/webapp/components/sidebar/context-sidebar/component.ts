/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { ComponentState } from './ComponentState';
import { IdService } from '../../../../../../model/IdService';
import { KIXModulesService } from '../../../core/KIXModulesService';
import { TranslationService } from '../../../../../translation/webapp/core/TranslationService';
import { MobileShowEvent } from '../../../../../agent-portal/model/MobileShowEvent';
import { MobileShowEventData } from '../../../../../agent-portal/model/MobileShowEventData';
import { KIXStyle } from '../../../../model/KIXStyle';
import { AbstractMarkoComponent } from '../../../core/AbstractMarkoComponent';
import { ContextEvents } from '../../../core/ContextEvents';

class Component extends AbstractMarkoComponent<ComponentState> {

    private boundResizeHandler: () => void;
    private sidebarContextInstanceId: string;
    private sidebarRetryTimeout: number | null = null;
    private sidebarRetryCount = 0;
    private sidebarLoadGeneration = 0;
    private resizeDebounceTimeout: number | null = null;

    public onCreate(input: any): void {
        super.onCreate(input, `sidebar/context-sidebar-${input?.isLeft ? 'left' : 'right'}`);
        this.state = new ComponentState();
        this.state.isLeft = Boolean(input?.isLeft);
        this.sidebarContextInstanceId = typeof input?.contextInstanceId === 'string'
            ? input.contextInstanceId
            : '';
        this.boundResizeHandler = this.resizeHandling.bind(this);
        this.sidebarLoadGeneration = 0;
    }

    public onInput(input: any): void {
        super.onInput(input);
        const isLeft = Boolean(input?.isLeft);

        if (isLeft !== this.state.isLeft) {
            this.state.isLeft = isLeft;
            this.sidebarRetryCount = 0;

            // Breakpoints and the read source depend on the side, so refresh both
            // before reloading the widgets. Otherwise isSmall/showSidebarArea keep the
            // previous side's values until the next resize or CONTEXT_CHANGED.
            this.updateViewportFlags();
            this.applySidebarState();
            this.prepareSidebars();
        }
        this.sidebarContextInstanceId = typeof input?.contextInstanceId === 'string'
            ? input.contextInstanceId
            : this.sidebarContextInstanceId;
    }

    public async onMount(): Promise<void> {
        await super.onMount();

        // The viewport flags must be known BEFORE the persisted state is applied,
        // because the default open state depends on isSmall. resizeHandling() is
        // debounced and would set them too late for the first render.
        this.updateViewportFlags();

        // Apply the state before the async widget loading, otherwise the container
        // already renders the section expanded while this instance still holds the
        // ComponentState default and shows an empty sidebar.
        this.applySidebarState();

        // Report the initial state so the container's per-context slot is populated
        // for every rendered section, not only after the first toggle or a
        // CONTEXT_CHANGED. Keeps the container map the single render truth.
        this.emitSidebarState();

        this.registerSidebarSubscribers();

        await this.prepareSidebars();

        this.state.translations = await TranslationService.createTranslationObject(
            ['Translatable#Close Sidebar', 'Translatable#Open Sidebar']
        );

        window.addEventListener('resize', this.boundResizeHandler, false);
        this.resizeHandling();
    }

    private registerSidebarSubscribers(): void {
        super.registerEventSubscriber(
            function (data: any, eventId: string): void {
                if (eventId === MobileShowEvent.SHOW_MOBILE) {
                    this.handleMobileShowEvent(data);
                    return;
                }

                // The container re-reads the state on CONTEXT_CHANGED. This instance
                // has to do the same, otherwise both diverge after a tab switch.
                if (eventId === ContextEvents.CONTEXT_CHANGED && this.isOwnContext(data)) {
                    // A context activated after a window resize must not apply a stale
                    // isSmall, so refresh the flags before reading the state.
                    this.updateViewportFlags();
                    this.applySidebarState();
                    this.emitSidebarState();
                }
            },
            [MobileShowEvent.SHOW_MOBILE, ContextEvents.CONTEXT_CHANGED]
        );
    }

    private handleMobileShowEvent(data: any): void {
        this.state.showMobile =
            (this.state.isLeft && data === MobileShowEventData.SHOW_LEFT_SIDEBAR)
            || (!this.state.isLeft && data === MobileShowEventData.SHOW_RIGHT_SIDEBAR);

        (this as any).setStateDirty('showMobile');
    }

    private getOwnContextInstanceId(): string {
        return this.sidebarContextInstanceId || this.contextInstanceId || '';
    }

    private isOwnContext(data: any): boolean {
        const ownInstanceId = this.getOwnContextInstanceId();
        return Boolean(ownInstanceId) && data?.instanceId === ownInstanceId;
    }

    public onDestroy(): void {
        super.onDestroy();
        this.sidebarLoadGeneration += 1; // neutralize running prepareSidebars-Runs

        if (this.sidebarRetryTimeout) {
            window.clearTimeout(this.sidebarRetryTimeout);
            this.sidebarRetryTimeout = null;
        }
        if (this.resizeDebounceTimeout) {
            window.clearTimeout(this.resizeDebounceTimeout);
            this.resizeDebounceTimeout = null;
        }
        window.removeEventListener('resize', this.boundResizeHandler, false);
    }

    private resizeHandling(): void {
        if (this.resizeDebounceTimeout) {
            window.clearTimeout(this.resizeDebounceTimeout);
        }
        this.resizeDebounceTimeout = window.setTimeout(() => {
            this.resizeDebounceTimeout = null;

            const wasSmall = this.state.isSmall;
            this.updateViewportFlags();
            this.handleViewportModeChange(wasSmall);
        }, 100);
    }

    private updateViewportFlags(): void {
        // Guard window: onInput() can run during server rendering where window is
        // undefined. isSmallViewport() is already SSR-safe.
        const width = typeof window === 'undefined' ? 0 : window.innerWidth;
        this.state.isMobile = Boolean(width && width <= KIXStyle.MOBILE_BREAKPOINT);
        this.state.isSmall = KIXStyle.isSmallViewport(this.state.isLeft);
    }

    /**
     * Crossing the overlay breakpoint drives the sidebar automatically: it collapses
     * when it becomes an overlay and expands when it becomes inline again.
     * Deliberately NOT persisted - the overlay state is transient by design.
     */
    private handleViewportModeChange(wasSmall: boolean): void {
        if (wasSmall === this.state.isSmall) {
            this.applySidebarState();
            return;
        }

        this.setSidebarOpen(!this.state.isSmall, false);
    }

    private applySidebarState(): void {
        if (!this.context) {
            return;
        }

        // In overlay mode the state is transient and is never read from localStorage,
        // so a stored wide screen preference cannot leak into a newly opened context.
        this.state.showSidebarArea = this.state.isSmall
            ? this.context.isSidebarOpenTransient(this.state.isLeft)
            : this.context.isSidebarOpen(this.state.isLeft);

        (this as any).setStateDirty('showSidebarArea');

        this.scheduleRetryIfRequired();
    }

    /**
     * Single write access to the open state. `persist` is false for every state that
     * is derived from the viewport instead of an explicit user decision.
     */
    private setSidebarOpen(open: boolean, persist: boolean): void {
        this.state.showSidebarArea = open;
        this.context?.toggleSidebar(open, this.state.isLeft, persist);

        this.emitSidebarState();
        (this as any).setStateDirty('showSidebarArea');

        this.scheduleRetryIfRequired();
    }

    private scheduleRetryIfRequired(): void {
        if (!this.state.isLeft && this.state.showSidebarArea && !this.state.sidebars?.length) {
            this.scheduleRightSidebarRetry();
        }
    }

    private emitSidebarState(): void {
        (this as any).emit('sidebarToggled', {
            contextInstanceId: this.getOwnContextInstanceId(),
            showSidebarArea: this.state.showSidebarArea
        });
    }

    // eslint-disable-next-line max-lines-per-function
    private async prepareSidebars(): Promise<void> {
        const generation = ++this.sidebarLoadGeneration;
        const previousSidebars = this.state.sidebars;

        this.state.sidebars = [];

        try {
            const sidebars = this.state.isLeft
                ? await this.context?.getSidebarsLeft().catch(() => [])
                : await this.context?.getSidebarsRight().catch(() => []);

            if (generation !== this.sidebarLoadGeneration || !this.context) {
                return; // component destroyed or new prepareSidebar-run
            }

            const seen = new Set<string>();
            if (Array.isArray(sidebars)) {
                for (const cw of sidebars) {
                    if (!cw?.instanceId || seen.has(cw.instanceId)) {
                        continue;
                    }
                    seen.add(cw.instanceId);

                    const config = await this.context.getWidgetConfiguration(cw.instanceId);
                    if (!config?.widgetId) {
                        console.warn(`[context-sidebar] No widget configuration for instance ${cw.instanceId}`);
                        continue;
                    }
                    const template = await KIXModulesService.getComponentTemplate(config.widgetId);
                    if (!template) {
                        console.warn(`[context-sidebar] No template for widget ${config.widgetId}`);
                        continue;
                    }
                    this.state.sidebars.push(
                        [cw.instanceId, template, IdService.generateDateBasedId(cw.instanceId)]
                    );
                }
            }
        } catch (error) {
            console.error('[context-sidebar] Failed to load sidebars', error);
            this.state.sidebars = [];
        }

        if (generation !== this.sidebarLoadGeneration) {
            return;
        }

        if (!this.state.isLeft && !this.state.sidebars.length && previousSidebars?.length) {
            this.state.sidebars = previousSidebars;
        }

        if (!this.state.isLeft && this.state.sidebars.length) {
            this.sidebarRetryCount = 0;
        }

        this.scheduleRetryIfRequired();

        (this as any).setStateDirty('sidebars');
    }

    private scheduleRightSidebarRetry(): void {
        if (this.state.isLeft || this.sidebarRetryTimeout || this.sidebarRetryCount >= 5) {
            return;
        }

        this.sidebarRetryCount += 1;

        this.sidebarRetryTimeout = window.setTimeout(async () => {
            this.sidebarRetryTimeout = null;

            if (!this.state.isLeft && this.state.showSidebarArea && !this.state.sidebars?.length) {
                await this.prepareSidebars();
            }
        }, 250);
    }

    public toggleSidebarArea(): void {
        if (!this.context) {
            console.error('[context-sidebar] No context available, cannot toggle sidebar');
            return;
        }

        // Only a real user decision re-arms the retry budget. Viewport driven
        // transitions go through setSidebarOpen() as well and must not reset it,
        // otherwise repeated resizing would re-trigger the capped widget retries.
        this.sidebarRetryCount = 0;

        // An explicit toggle is only persisted while the sidebar is inline. In
        // overlay mode both sides share one type level option key, so writing there
        // would overwrite the wide screen preference.
        this.setSidebarOpen(!this.state.showSidebarArea, !this.state.isSmall);

        this.restoreSidebarToggleFocus();
    }

    private restoreSidebarToggleFocus(): void {
        const toggleButtonId = `${this.state.componentId}-togglesidebar`;

        window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
                document.getElementById(toggleButtonId)?.focus();
            });
        });
    }

    public async getSidebarTemplate(instanceId: string): Promise<any> {
        const config = await this.context?.getWidgetConfiguration(instanceId);
        return KIXModulesService.getComponentTemplate(config?.widgetId);
    }

}

module.exports = Component;
