/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { AbstractAction } from '../../../../../modules/base-components/webapp/core/AbstractAction';
import { UIComponentPermission } from '../../../../../model/UIComponentPermission';
import { TranslationService } from '../../../../translation/webapp/core/TranslationService';
import { PlaceholderService } from '../../../../base-components/webapp/core/PlaceholderService';
import { KIXModulesService } from '../../../../base-components/webapp/core/KIXModulesService';

declare const bootstrap: any;

export class ObjectLinkModalAction extends AbstractAction {

    public permissions: UIComponentPermission[] = [];

    public async initAction(): Promise<void> {
        await super.initAction();
        this.icon = 'kix-icon-link';

        const object = await this.context?.getObject();

        const linkCount = await PlaceholderService.getInstance().replacePlaceholders(
            '<KIX_OBJECT_LinkCount>', object
        );
        const linksText = await TranslationService.translate('Translatable#Show Links');

        this.text = `${linksText} (${linkCount})`;
    }

    public async run(event: any): Promise<void> {
        this.openLinksModal();
    }

    // eslint-disable-next-line max-lines-per-function
    public openLinksModal(): void {
        const modalArea = document.getElementById('kix-modal-area');
        if (modalArea) {
            const focusOnCloseElement = document.activeElement;
            const template = KIXModulesService.getComponentTemplate('object-links-modal');
            if (!template) {
                console.error('ObjectLinkModalAction: Template "object-links-modal" nicht verfügbar');
                return;
            }

            const content = template?.default?.renderSync({});
            if (!content) {
                console.error('ObjectLinkModalAction: Template "object-links-modal" nicht verfügbar');
                return;
            }

            content?.appendTo(modalArea);

            const handleEsc = (event: any): void => {
                if (event.key === 'Escape') {
                    templateModal?.hide();
                }
            };
            document.addEventListener('keydown', handleEsc);

            let templateModal: any;
            try {
                templateModal = new bootstrap.Modal('#object-links-modal', {});
                templateModal.show();
            } catch (e) {
                document.removeEventListener('keydown', handleEsc);
                throw e;
            }

            const modalElement = document.getElementById('object-links-modal');
            if (!modalElement) {
                document.removeEventListener('keydown', handleEsc);
                return;
            }

            modalElement.addEventListener('hidden.bs.modal', (event) => {
                modalElement?.remove();
                document.removeEventListener('keydown', handleEsc);
                if (focusOnCloseElement instanceof HTMLElement) {
                    if (focusOnCloseElement !== document.activeElement) {
                        (focusOnCloseElement as any).focus({ focusVisible: true });
                    }
                }
            });
        }
    }
}
