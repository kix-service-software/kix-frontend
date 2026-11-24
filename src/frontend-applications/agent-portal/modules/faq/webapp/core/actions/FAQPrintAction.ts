/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { AbstractAction } from '../../../../base-components/webapp/core/AbstractAction';
import { UIComponentPermission } from '../../../../../model/UIComponentPermission';
import { CRUD } from '../../../../../../../server/model/rest/CRUD';
import { SessionAPIClient } from '../../../../../api-client/session/Session';
import { KIXObjectService } from '../../../../base-components/webapp/core/KIXObjectService';
import { KIXObjectType } from '../../../../../model/kix/KIXObjectType';
import { KIXObjectLoadingOptions } from '../../../../../model/KIXObjectLoadingOptions';
import { BrowserUtil } from '../../../../base-components/webapp/core/BrowserUtil';

export class FAQPrintAction extends AbstractAction {

    public hasLink: boolean = false;
    private faqArticleId: number | string;

    public async initAction(): Promise<void> {
        await super.initAction();
        this.text = 'Translatable#Print';
        this.icon = 'kix-icon-print';
    }

    public async canShow(): Promise<boolean> {
        let show = false;
        const objectId = this.context?.getObjectId();
        if (objectId) {
            const permissions = [
                new UIComponentPermission(`faq/articles/${objectId}`, [CRUD.READ])
            ];

            show = await SessionAPIClient.checkPermissions(permissions);
        }
        return show;
    }

    public canRun(): boolean {
        let canRun = false;
        if (this.context) {
            const faqArticleId = this.context?.getObjectId();
            if (faqArticleId) {
                this.faqArticleId = faqArticleId;
                canRun = true;
            }
        }

        return canRun;
    }

    public async run(event: any): Promise<void> {
        BrowserUtil.openInfoOverlay('Translatable#Prepare FAQ Article for print');

        if (this.canRun()) {
            let file: any[] = [];
            try {
                file = await KIXObjectService.loadObjects(
                    KIXObjectType.HTML_TO_PDF, null,
                    new KIXObjectLoadingOptions(
                        null, null, null, null, null,
                        [
                            ['TemplateName', 'FAQArticle'],
                            ['IdentifierType', 'IDKey'],
                            ['IdentifierIDorNumber', this.faqArticleId?.toString()],
                            ['Filename', 'FAQ_<KIX_FAQ_NUMBER>_<TIME_YYMMDD_hhmm>']
                        ]
                    ), null, null, false
                );
            } catch {
                BrowserUtil.openErrorOverlay('Translatable#FAQ Article could not be printed');
                return;
            }

            if (Array.isArray(file) && file?.length && file[0]) {
                BrowserUtil.openSuccessOverlay('Translatable#FAQ Article has printed');
                BrowserUtil.startBrowserDownload(
                    file[0]['Filename'], file[0]['Content'], file[0]['ContentType'], true
                );
            }
            else {
                BrowserUtil.openInfoOverlay('Translatable#No PDF generated for this FAQ Article');
                return;
            }
        }
    }
}
