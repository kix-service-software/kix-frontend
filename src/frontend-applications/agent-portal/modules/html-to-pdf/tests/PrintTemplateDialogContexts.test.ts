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
import { KIXObjectType } from '../../../model/kix/KIXObjectType';
import { KIXObjectService } from '../../base-components/webapp/core/KIXObjectService';
import { HTMLToPDFTemplate } from '../model/HTMLToPDFTemplate';
import { EditPrintTemplateDialogContext } from '../webapp/core/context/EditPrintTemplateDialogContext';
import { NewPrintTemplateDialogContext } from '../webapp/core/context/NewPrintTemplateDialogContext';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('PrintTemplateDialogContexts', () => {

    describe('context ids', () => {

        it('Should expose stable context ids', () => {
            expect(EditPrintTemplateDialogContext.CONTEXT_ID).to.be.a('string');
            expect(NewPrintTemplateDialogContext.CONTEXT_ID).to.be.a('string');
            expect(EditPrintTemplateDialogContext.CONTEXT_ID).to.not.equal(NewPrintTemplateDialogContext.CONTEXT_ID);
        });

    });

    describe('EditPrintTemplateDialogContext.getObject', () => {

        let originalLoadObjects: any;

        before(() => {
            originalLoadObjects = KIXObjectService.loadObjects;
        });

        after(() => {
            (KIXObjectService as any).loadObjects = originalLoadObjects;
        });

        // Bypass the heavy Context constructor (singletons, form/storage managers)
        // and exercise the overridden getObject logic in isolation.
        const makeContext = (objectId: string | number): EditPrintTemplateDialogContext => {
            const ctx = Object.create(EditPrintTemplateDialogContext.prototype) as EditPrintTemplateDialogContext;
            (ctx as any).objectId = objectId;
            return ctx;
        };

        it('Should load the template when an object id is present', async () => {
            const loaded: any[] = [];
            (KIXObjectService as any).loadObjects = async (type: string, ids: any[]) => {
                loaded.push({ type, ids });
                return [new HTMLToPDFTemplate({ ID: ids[0], Name: 'A' } as any)];
            };

            const ctx = makeContext(5);
            const object = await ctx.getObject(KIXObjectType.HTML_TO_PDF_TEMPLATE);

            expect(loaded).to.have.length(1);
            expect(loaded[0].type).equals(KIXObjectType.HTML_TO_PDF_TEMPLATE);
            expect(loaded[0].ids).deep.equals([5]);
            expect(object).to.be.an.instanceof(HTMLToPDFTemplate);
        });

        it('Should return null when no object id is present', async () => {
            let called = false;
            (KIXObjectService as any).loadObjects = async () => {
                called = true;
                return [];
            };

            const ctx = makeContext(null);
            const object = await ctx.getObject(KIXObjectType.HTML_TO_PDF_TEMPLATE);

            expect(called).equals(false);
            expect(object).to.not.exist;
        });

    });

});