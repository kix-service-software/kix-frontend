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
import { HTMLToPDFTemplateObject } from '../model/HTMLToPDFTemplateObject';
import { KIXObjectType } from '../../../model/kix/KIXObjectType';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('HTMLToPDFTemplateObject', () => {

    describe('constructor', () => {

        it('Should default the object type', () => {
            const obj = new HTMLToPDFTemplateObject();
            expect(obj.KIXObjectType).equals(KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT);
        });

        it('Should set ObjectId to the object name', () => {
            const obj = new HTMLToPDFTemplateObject({ Name: 'Ticket', Label: 'Ticket' } as any);
            expect(obj.ObjectId).equals('Ticket');
            expect(obj.Name).equals('Ticket');
            expect(obj.Label).equals('Ticket');
        });

    });

    describe('toString', () => {

        it('Should prefer the label over the name', () => {
            const obj = new HTMLToPDFTemplateObject({ Name: 'Ticket', Label: 'Work Order' } as any);
            expect(obj.toString()).equals('Work Order');
        });

        it('Should fall back to the name when no label is set', () => {
            const obj = new HTMLToPDFTemplateObject({ Name: 'Ticket' } as any);
            expect(obj.toString()).equals('Ticket');
        });

    });

});