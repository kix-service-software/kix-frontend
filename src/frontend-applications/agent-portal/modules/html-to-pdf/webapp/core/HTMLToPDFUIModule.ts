/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { CRUD } from '../../../../../../server/model/rest/CRUD';
import { ContextDescriptor } from '../../../../model/ContextDescriptor';
import { ContextMode } from '../../../../model/ContextMode';
import { ContextType } from '../../../../model/ContextType';
import { IUIModule } from '../../../../model/IUIModule';
import { KIXObjectType } from '../../../../model/kix/KIXObjectType';
import { UIComponentPermission } from '../../../../model/UIComponentPermission';
import { ActionFactory } from '../../../base-components/webapp/core/ActionFactory';
import { ContextService } from '../../../base-components/webapp/core/ContextService';
import { LabelService } from '../../../base-components/webapp/core/LabelService';
import { ServiceRegistry } from '../../../base-components/webapp/core/ServiceRegistry';
import { TableFactoryService } from '../../../table/webapp/core/factory/TableFactoryService';
import { PrintTemplateCreateAction } from './actions/PrintTemplateCreateAction';
import { PrintTemplateTableDeleteAction } from './actions/PrintTemplateDeleteAction';
import { EditPrintTemplateDialogContext } from './context/EditPrintTemplateDialogContext';
import { NewPrintTemplateDialogContext } from './context/NewPrintTemplateDialogContext';
import { HTMLToPDFTemplateFormService } from './form/HTMLToPDFTemplateFormService';
import { HTMLToPDFConvertService } from './HTMLToPDFConvertService';
import { HTMLToPDFTemplateService } from './HTMLToPDFTemplateService';
import { HTMLToPDFTemplateLabelProvider } from './labelProvider/HTMLToPDFTemplateLabelProvider';
import { HTMLToPDFTemplateTableFactory } from './table/HTMLToPDFTemplateTableFactory';

export class UIModule implements IUIModule {

    public name: string = 'HTMLToPDFUIModule';

    public priority: number = 800;

    public async register(): Promise<void> {
        this.registerServices();
        this.registerTables();
        this.registerLabelSerivces();
        this.registerActions();
        this.registerContexts();
    }

    public async registerExtensions(): Promise<void> {
        return;
    }

    private registerServices(): void {
        ServiceRegistry.registerServiceInstance(HTMLToPDFConvertService.getInstance());
        ServiceRegistry.registerServiceInstance(HTMLToPDFTemplateService.getInstance());

        ServiceRegistry.registerServiceInstance(HTMLToPDFTemplateFormService.getInstance());
    }

    private registerTables(): void {
        TableFactoryService.getInstance().registerFactory(new HTMLToPDFTemplateTableFactory());
    }

    private registerLabelSerivces(): void {
        LabelService.getInstance().registerLabelProvider(new HTMLToPDFTemplateLabelProvider());
    }

    private registerActions(): void {
        ActionFactory.getInstance().registerAction('admin-print-template-create', PrintTemplateCreateAction);
        ActionFactory.getInstance().registerAction('admin-print-template-delete', PrintTemplateTableDeleteAction);
    }

    private registerContexts(): void {
        const newPrintTemplateDialogContext = new ContextDescriptor(
            NewPrintTemplateDialogContext.CONTEXT_ID, [KIXObjectType.HTML_TO_PDF_TEMPLATE],
            ContextType.DIALOG, ContextMode.CREATE_ADMIN,
            true, 'object-dialog', ['printtemplates'], NewPrintTemplateDialogContext,
            [
                new UIComponentPermission('system/htmltopdf/templates', [CRUD.CREATE])
            ],
            'Translatable#New Print Template', 'kix-icon-print'
        );
        ContextService.getInstance().registerContext(newPrintTemplateDialogContext);

        // CRUD.CREATE, not CRUD.UPDATE: opening an EDIT_ADMIN dialog is gated by
        // CREATE on the collection resource in every existing admin module
        // (Ticket States/Types/Priorities, General Catalog). Using UPDATE here
        // made the permission check fail with 403 and the row click silently
        // did nothing.
        const editPrintTemplateDialogContext = new ContextDescriptor(
            EditPrintTemplateDialogContext.CONTEXT_ID, [KIXObjectType.HTML_TO_PDF_TEMPLATE],
            ContextType.DIALOG, ContextMode.EDIT_ADMIN,
            true, 'object-dialog', ['printtemplates'], EditPrintTemplateDialogContext,
            [
                new UIComponentPermission('system/htmltopdf/templates', [CRUD.CREATE])
            ],
            'Translatable#Edit Print Template', 'kix-icon-print'
        );
        ContextService.getInstance().registerContext(editPrintTemplateDialogContext);
    }

}
