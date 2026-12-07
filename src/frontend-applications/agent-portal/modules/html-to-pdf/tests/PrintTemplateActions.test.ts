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
import { ContextService } from '../../base-components/webapp/core/ContextService';
import { PrintTemplateCreateAction } from '../webapp/core/actions/PrintTemplateCreateAction';
import { PrintTemplateTableDeleteAction } from '../webapp/core/actions/PrintTemplateDeleteAction';
import { NewPrintTemplateDialogContext } from '../webapp/core/context/NewPrintTemplateDialogContext';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('PrintTemplateActions', () => {

    describe('PrintTemplateCreateAction', () => {

        let originalGetInstance: any;
        let activeContext: string | null;

        before(() => {
            originalGetInstance = ContextService.getInstance;
            activeContext = null;
            (ContextService as any).getInstance = () => ({
                // AbstractAction.initAction() calls getActiveContext(); run() calls setActiveContext().
                getActiveContext: () => null,
                getContext: () => null,
                setActiveContext: (id: string) => { activeContext = id; }
            });
        });

        after(() => {
            (ContextService as any).getInstance = originalGetInstance;
        });

        it('Should declare the CREATE permission on the templates resource', () => {
            const action = new PrintTemplateCreateAction();
            expect(action.permissions).to.have.length(1);
            expect(action.permissions[0].target).equals('system/htmltopdf/templates');
            expect(action.permissions[0].permissions).to.include(CRUD.CREATE);
        });

        it('Should set text and icon on init', async () => {
            const action = new PrintTemplateCreateAction();
            await action.initAction();
            expect(action.text).equals('Translatable#New Print Template');
            expect(action.icon).equals('kix-icon-new-gear');
        });

        it('Should activate the new-template dialog context on run', async () => {
            const action = new PrintTemplateCreateAction();
            await action.initAction();
            await action.run(null);
            expect(activeContext).equals(NewPrintTemplateDialogContext.CONTEXT_ID);
        });

    });

    describe('PrintTemplateTableDeleteAction', () => {

        it('Should set text and icon on init', async () => {
            const action = new PrintTemplateTableDeleteAction();
            await action.initAction();
            expect(action.text).equals('Translatable#Delete');
            expect(action.icon).equals('kix-icon-trash');
        });

        it('Should not be runnable without data', () => {
            const action = new PrintTemplateTableDeleteAction();
            (action as any).data = null;
            expect(action.canRun()).equals(false);
        });

        it('Should not be runnable without selected rows', () => {
            const action = new PrintTemplateTableDeleteAction();
            (action as any).data = { getSelectedRows: () => [] };
            expect(action.canRun()).equals(false);
        });

        it('Should be runnable when rows are selected', () => {
            const action = new PrintTemplateTableDeleteAction();
            (action as any).data = { getSelectedRows: () => [{}, {}] };
            expect(action.canRun()).equals(true);
        });

        it('Should do nothing on run when nothing is selected', async () => {
            const action = new PrintTemplateTableDeleteAction();
            (action as any).data = { getSelectedRows: () => [] };
            // Must resolve without throwing and without touching any service.
            await action.run(null);
        });

    });

});