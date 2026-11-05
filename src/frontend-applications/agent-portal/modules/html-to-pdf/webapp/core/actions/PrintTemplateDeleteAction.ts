/**
 * Copyright (C) 2006-2024 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { AbstractAction } from '../../../../../modules/base-components/webapp/core/AbstractAction';
import { Table } from '../../../../../modules/table/model/Table';
import { TranslationService } from '../../../../../modules/translation/webapp/core/TranslationService';
import { ComponentContent } from '../../../../../modules/base-components/webapp/core/ComponentContent';
import { ConfirmOverlayContent } from '../../../../../modules/base-components/webapp/core/ConfirmOverlayContent';
import { OverlayService } from '../../../../../modules/base-components/webapp/core/OverlayService';
import { OverlayType } from '../../../../../modules/base-components/webapp/core/OverlayType';
import { EventService } from '../../../../../modules/base-components/webapp/core/EventService';
import { ApplicationEvent } from '../../../../../modules/base-components/webapp/core/ApplicationEvent';
import { KIXObjectService } from '../../../../../modules/base-components/webapp/core/KIXObjectService';
import { KIXObjectType } from '../../../../../model/kix/KIXObjectType';
import { ToastContent } from '../../../../../modules/base-components/webapp/core/ToastContent';
import { Row } from '../../../../../modules/table/model/Row';
import { UIComponentPermission } from '../../../../../model/UIComponentPermission';
import { CRUD } from '../../../../../../../server/model/rest/CRUD';
import { SessionAPIClient } from '../../../../../api-client/session/Session';

export class PrintTemplateTableDeleteAction extends AbstractAction<Table> {

    public hasLink: boolean = false;

    public async initAction(): Promise<void> {
        await super.initAction();
        this.text = 'Translatable#Delete';
        this.icon = 'kix-icon-trash';
    }

    public async canShow(): Promise<boolean> {
        let show = false;

        const permissions = [
            new UIComponentPermission('system/htmltopdf/templates', [CRUD.DELETE])
        ];

        show = await SessionAPIClient.checkPermissions(permissions);
        return show;
    }

    public canRun(): boolean {
        let canRun: boolean = false;
        if (this.data) {
            const selectedRows = this.data.getSelectedRows();
            canRun = selectedRows && !!selectedRows.length;
        }
        return canRun;
    }

    public async run(event: any): Promise<void> {
        if (this.canRun()) {
            const selectedRows = this.data.getSelectedRows();
            const question = await TranslationService.translate(
                'Translatable#Please ensure that the following {0} PDF templates are not used by any object action or automation. Deleting a PDF template anyway will cause failure of such. Are you sure?',
                [selectedRows.length]
            );
            const content = new ComponentContent(
                'confirm-overlay',
                new ConfirmOverlayContent(question, this.deleteTemplates.bind(this, selectedRows))
            );

            OverlayService.getInstance().openOverlay(
                OverlayType.CONFIRM,
                null,
                content,
                'Translatable#Remove Print Templates',
                null,
                false
            );
        }
    }

    public async deleteTemplates(selectedRows: Row[]): Promise<void> {
        if (selectedRows && !!selectedRows.length) {
            EventService.getInstance().publish(ApplicationEvent.APP_LOADING, {
                loading: true, hint: 'Translatable#Remove Print Templates'
            });
            try {
                const failIds = await KIXObjectService.deleteObject(
                    KIXObjectType.HTML_TO_PDF_TEMPLATE,
                    selectedRows.map((sR) => sR.getRowObject().getObject().ObjectId)
                );

                this.data.reload(true);

                if (!failIds || failIds.length === 0) {
                    const content = new ComponentContent(
                        'toast',
                        new ToastContent('kix-icon-check', 'Translatable#Print Templates successfully removed.')
                    );
                    OverlayService.getInstance().openOverlay(OverlayType.SUCCESS_TOAST, null, content, '');
                }
                else {
                    const content = new ComponentContent(
                        'toast',
                        new ToastContent('kix-icon-close', 'Translatable#Not all Print Templates could be removed.')
                    );
                    OverlayService.getInstance().openOverlay(OverlayType.ERROR_TOAST, null, content, '');
                }
            } catch (error) {
                const message = (error && error.message) ? error.message
                    : 'Translatable#An error occurred while removing the print templates.';
                const content = new ComponentContent(
                    'toast',
                    new ToastContent('kix-icon-close', message)
                );
                OverlayService.getInstance().openOverlay(OverlayType.ERROR_TOAST, null, content, '');
            } finally {
                EventService.getInstance().publish(ApplicationEvent.APP_LOADING, { loading: false });
            }

        }
    }

}
