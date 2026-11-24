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
import { HTMLToPDFTemplateTableFactory } from '../webapp/core/table/HTMLToPDFTemplateTableFactory';
import { KIXObjectType } from '../../../model/kix/KIXObjectType';
import { ContextMode } from '../../../model/ContextMode';
import { HTMLToPDFTemplateProperty } from '../model/HTMLToPDFTemplateProperty';
import { EditPrintTemplateDialogContext } from '../webapp/core/context/EditPrintTemplateDialogContext';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('HTMLToPDFTemplateTableFactory', () => {

    let factory: HTMLToPDFTemplateTableFactory;

    before(() => {
        factory = new HTMLToPDFTemplateTableFactory();
    });

    describe('objectType', () => {

        it('Should be the template object type', () => {
            expect(factory.objectType).equals(KIXObjectType.HTML_TO_PDF_TEMPLATE);
        });

    });

    describe('default configuration', () => {

        it('Should build a default table configuration when none is given', () => {
            const config = (factory as any).setDefaultTableConfiguration(null, true, true);
            expect(config.objectType).equals(KIXObjectType.HTML_TO_PDF_TEMPLATE);
            expect(config.tableColumns).to.be.an('array');
            expect(config.tableColumns.length).to.be.greaterThan(0);
        });

        it('Should wire the row-click routing to the edit dialog context', () => {
            const config = (factory as any).setDefaultTableConfiguration(null, true, true);
            const routing = config.routingConfiguration;
            expect(routing).to.exist;
            expect(routing.contextId).equals(EditPrintTemplateDialogContext.CONTEXT_ID);
            expect(routing.objectType).equals(KIXObjectType.HTML_TO_PDF_TEMPLATE);
            expect(routing.contextMode).equals(ContextMode.EDIT);
        });

        it('Should not set routing when defaultRouting is false', () => {
            const provided = { tableColumns: [] } as any;
            const config = (factory as any).setDefaultTableConfiguration(provided, false, false);
            expect(config.routingConfiguration).to.equal(undefined);
        });

        it('Should keep provided columns and not overwrite them', () => {
            const provided = { tableColumns: [{ property: 'Custom' }] } as any;
            const config = (factory as any).setDefaultTableConfiguration(provided, false, false);
            expect(config.tableColumns).to.have.length(1);
            expect(config.tableColumns[0].property).equals('Custom');
        });

        it('Should fill in default columns when the provided config has none', () => {
            const provided = {} as any;
            const config = (factory as any).setDefaultTableConfiguration(provided, false, false);
            expect(config.tableColumns).to.be.an('array');
            expect(config.tableColumns.length).to.be.greaterThan(0);
        });

    });

    describe('getDefaultColumnConfiguration', () => {

        it('Should configure the Name column', () => {
            const col = factory.getDefaultColumnConfiguration(HTMLToPDFTemplateProperty.NAME);
            expect(col.property).equals(HTMLToPDFTemplateProperty.NAME);
        });

        it('Should configure the Object column', () => {
            const col = factory.getDefaultColumnConfiguration(HTMLToPDFTemplateProperty.OBJECT);
            expect(col.property).equals(HTMLToPDFTemplateProperty.OBJECT);
        });

        it('Should configure the IsInternal column', () => {
            const col = factory.getDefaultColumnConfiguration(HTMLToPDFTemplateProperty.IS_INTERNAL);
            expect(col.property).equals(HTMLToPDFTemplateProperty.IS_INTERNAL);
        });

    });

});