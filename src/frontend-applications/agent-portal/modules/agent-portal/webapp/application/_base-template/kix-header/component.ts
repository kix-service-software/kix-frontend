/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { KIXStyle } from '../../../../../base-components/model/KIXStyle';
import { AbstractMarkoComponent } from '../../../../../base-components/webapp/core/AbstractMarkoComponent';
import { TranslationService } from '../../../../../translation/webapp/core/TranslationService';
import { ComponentState } from './ComponentState';

class Component extends AbstractMarkoComponent<ComponentState> {

    public state: ComponentState;
    private resizeListener: EventListener;

    public onCreate(input: any): void {
        super.onCreate(input);
        this.state = new ComponentState();
    }

    public async onMount(): Promise<void> {
        await super.onMount();
        this.resizeListener = (): void => { this.resizeHandling(); };
        window.addEventListener('resize', this.resizeListener, false);
        this.resizeHandling();

        this.state.translations = await TranslationService.createTranslationObject([
            'Translatable#Header'
        ]);
    }

    public onDestroy(): void {
        window.removeEventListener('resize', this.resizeListener, false);
    }

    private resizeHandling(): void {
        this.state.isMobile = Boolean(window.innerWidth <= KIXStyle.MOBILE_BREAKPOINT);
    }

    public onInput(input: any): void {
        super.onInput(input);
    }

    public skipToMain(event: any): void {
        if (event.key === 'Enter' || event.button === 0) {
            event.preventDefault();
            const el = document.getElementById('main-content');
            el?.focus();
        }
    }
}

module.exports = Component;
