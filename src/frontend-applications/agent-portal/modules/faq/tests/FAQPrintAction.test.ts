/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

/* tslint:disable */

import * as chai from 'chai';
import chaiAsPromised from 'chai-as-promised';

import { CRUD } from '../../../../../server/model/rest/CRUD';
import { BrowserUtil } from '../../base-components/webapp/core/BrowserUtil';
import { SessionAPIClient } from '../../../api-client/session/Session';
import { KIXObjectType } from '../../../model/kix/KIXObjectType';
import { KIXObjectLoadingOptions } from '../../../model/KIXObjectLoadingOptions';
import { UIComponentPermission } from '../../../model/UIComponentPermission';
import { ContextService } from '../../base-components/webapp/core/ContextService';
import { KIXObjectService } from '../../base-components/webapp/core/KIXObjectService';
import { FAQPrintAction } from '../webapp/core';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('FAQPrintAction', () => {

    let action: FAQPrintAction;

    let originalCheckPermissions: typeof SessionAPIClient.checkPermissions;
    let originalLoadObjects: typeof KIXObjectService.loadObjects;
    let originalOpenInfoOverlay: typeof BrowserUtil.openInfoOverlay;
    let originalOpenErrorOverlay: typeof BrowserUtil.openErrorOverlay;
    let originalOpenSuccessOverlay: typeof BrowserUtil.openSuccessOverlay;
    let originalStartBrowserDownload: typeof BrowserUtil.startBrowserDownload;
    let originalContextGetInstance: typeof ContextService.getInstance;

    let infoOverlays: string[];
    let errorOverlays: string[];
    let successOverlays: string[];
    let downloads: Array<{ fileName: string, content: string, contentType: string, base64: boolean }>;
    let checkPermissionCalls: UIComponentPermission[][];
    let loadObjectsCalls: any[][];

    beforeEach(() => {
        action = new FAQPrintAction();
        infoOverlays = [];
        errorOverlays = [];
        successOverlays = [];
        downloads = [];
        checkPermissionCalls = [];
        loadObjectsCalls = [];

        originalCheckPermissions = SessionAPIClient.checkPermissions;
        SessionAPIClient.checkPermissions = async (permissions: UIComponentPermission[]): Promise<boolean> => {
            checkPermissionCalls.push(permissions);
            return true;
        };

        originalLoadObjects = KIXObjectService.loadObjects;
        KIXObjectService.loadObjects = (async (...args: any[]): Promise<any[]> => {
            loadObjectsCalls.push(args);
            return [];
        }) as any;

        originalOpenInfoOverlay = BrowserUtil.openInfoOverlay;
        BrowserUtil.openInfoOverlay = async (message: string): Promise<void> => {
            infoOverlays.push(message);
        };
        originalOpenErrorOverlay = BrowserUtil.openErrorOverlay;
        BrowserUtil.openErrorOverlay = (message: string): void => {
            errorOverlays.push(message);
        };
        originalOpenSuccessOverlay = BrowserUtil.openSuccessOverlay;
        BrowserUtil.openSuccessOverlay = async (message: string): Promise<void> => {
            successOverlays.push(message);
        };
        originalStartBrowserDownload = BrowserUtil.startBrowserDownload;
        BrowserUtil.startBrowserDownload = (
            fileName: string, content: string, contentType: string, base64: boolean
        ): void => {
            downloads.push({ fileName, content, contentType, base64 });
        };

        // Proxy-basierter Stub: jede nicht explizit abgedeckte Methode ist ein No-Op,
        // damit async-Caller außerhalb dieses Tests die Suite nicht brechen (KB U.1).
        originalContextGetInstance = ContextService.getInstance;
        (ContextService as any).getInstance = () => new Proxy(
            { getActiveContext: () => null, getContext: () => null },
            { get: (target: any, prop: string) => (prop in target ? target[prop] : () => undefined) }
        );
    });

    afterEach(() => {
        SessionAPIClient.checkPermissions = originalCheckPermissions;
        KIXObjectService.loadObjects = originalLoadObjects;
        BrowserUtil.openInfoOverlay = originalOpenInfoOverlay;
        BrowserUtil.openErrorOverlay = originalOpenErrorOverlay;
        BrowserUtil.openSuccessOverlay = originalOpenSuccessOverlay;
        BrowserUtil.startBrowserDownload = originalStartBrowserDownload;
        ContextService.getInstance = originalContextGetInstance;
    });

    describe('initAction', () => {

        it('should set the print label', async () => {
            await action.initAction();
            expect(action.text).to.equal('Translatable#Print');
        });

        it('should set the print icon', async () => {
            await action.initAction();
            expect(action.icon).to.equal('kix-icon-print');
        });

        it('should not expose a link', async () => {
            await action.initAction();
            expect(action.hasLink).to.equal(false);
        });

    });

    describe('canShow', () => {

        it('should hide the action when the context has no object id', async () => {
            (action as any).context = { getObjectId: () => null };
            const show = await action.canShow();
            expect(show).to.equal(false);
            expect(checkPermissionCalls).to.have.length(0);
        });

        it('should hide the action when no context is set', async () => {
            (action as any).context = undefined;
            const show = await action.canShow();
            expect(show).to.equal(false);
            expect(checkPermissionCalls).to.have.length(0);
        });

        it('should show the action when the READ permission is granted', async () => {
            (action as any).context = { getObjectId: () => 123 };
            const show = await action.canShow();
            expect(show).to.equal(true);
            expect(checkPermissionCalls).to.have.length(1);
        });

        it('should check the READ permission for the faq article', async () => {
            (action as any).context = { getObjectId: () => 123 };
            await action.canShow();
            const permission = checkPermissionCalls[0][0];
            expect(permission).to.be.instanceOf(UIComponentPermission);
            expect(permission.target).to.equal('faq/articles/123');
            expect(permission.permissions).to.deep.equal([CRUD.READ]);
        });

        it('should hide the action when the READ permission is denied', async () => {
            SessionAPIClient.checkPermissions = (async (): Promise<boolean> => false) as any;
            (action as any).context = { getObjectId: () => 123 };
            const show = await action.canShow();
            expect(show).to.equal(false);
        });

    });

    describe('run', () => {

        const pdfFile = {
            Filename: 'FAQ_123_261019_1030.pdf',
            Content: 'JVBERi0xLjQKJcOkw7zDtsOfCg==',
            ContentType: 'application/pdf'
        };

        it('should show a progress overlay while preparing the PDF', async () => {
            (action as any).context = { getObjectId: () => 123 };
            await action.run({});
            expect(infoOverlays).to.include('Translatable#Prepare FAQ Article for print');
        });

        it('should not load objects when the context has no object id', async () => {
            (action as any).context = { getObjectId: () => null };
            await action.run({});
            expect(loadObjectsCalls).to.have.length(0);
            expect(downloads).to.have.length(0);
        });

        it('should request the FAQArticle template for the object id', async () => {
            (action as any).context = { getObjectId: () => 123 };
            await action.run({});
            expect(loadObjectsCalls).to.have.length(1);
            const [objectType, objectIds, loadingOptions] = loadObjectsCalls[0];
            expect(objectType).to.equal(KIXObjectType.HTML_TO_PDF);
            expect(objectIds).to.equal(null);
            expect(loadingOptions).to.be.instanceOf(KIXObjectLoadingOptions);
            const expectedQuery: Array<[string, string]> = [
                ['TemplateName', 'FAQArticle'],
                ['IdentifierType', 'IDKey'],
                ['IdentifierIDorNumber', '123'],
                ['Filename', 'FAQ_<KIX_FAQ_NUMBER>_<TIME_YYMMDD_hhmm>']
            ];
            expect(JSON.stringify(loadingOptions.query)).to.equal(JSON.stringify(expectedQuery));
        });

        it('should download the generated PDF', async () => {
            (action as any).context = { getObjectId: () => 123 };
            KIXObjectService.loadObjects = (async (): Promise<any[]> => [pdfFile]) as any;
            await action.run({});
            expect(successOverlays).to.include('Translatable#FAQ Article has printed');
            expect(downloads).to.have.length(1);
            expect(downloads[0].fileName).to.equal(pdfFile.Filename);
            expect(downloads[0].content).to.equal(pdfFile.Content);
            expect(downloads[0].contentType).to.equal(pdfFile.ContentType);
            expect(downloads[0].base64).to.equal(true);
        });

        it('should show an error overlay when the PDF generation fails', async () => {
            (action as any).context = { getObjectId: () => 123 };
            KIXObjectService.loadObjects = (async (): Promise<any[]> => {
                throw new Error('backend failure');
            }) as any;
            await action.run({});
            expect(errorOverlays).to.include('Translatable#FAQ Article could not be printed');
            expect(successOverlays).to.have.length(0);
            expect(downloads).to.have.length(0);
        });

        it('should show an info overlay when no PDF was generated', async () => {
            (action as any).context = { getObjectId: () => 123 };
            // Standard-Stub aus beforeEach liefert ein leeres Array
            await action.run({});
            expect(infoOverlays).to.include('Translatable#No PDF generated for this FAQ Article');
            expect(successOverlays).to.have.length(0);
            expect(downloads).to.have.length(0);
        });

    });

});
