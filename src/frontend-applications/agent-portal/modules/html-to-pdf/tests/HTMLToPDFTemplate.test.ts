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
import { HTMLToPDFTemplate } from '../model/HTMLToPDFTemplate';
import { KIXObjectType } from '../../../model/kix/KIXObjectType';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('HTMLToPDFTemplate', () => {

    describe('constructor', () => {

        it('Should default the object type when constructed without arguments', () => {
            const template = new HTMLToPDFTemplate();
            expect(template.KIXObjectType).equals(KIXObjectType.HTML_TO_PDF_TEMPLATE);
        });

        it('Should copy all properties from the source object', () => {
            const source = {
                ID: 42,
                Name: 'Ticket PDF',
                Object: 'Ticket',
                Definition: ['Expands'],
                Description: 'A comment',
                IsInternal: true,
                ValidID: 1,
                CreatedBy: 7,
                Created: '2026-01-01T00:00:00Z',
                ChangedBy: 8,
                Changed: '2026-01-02T00:00:00Z',
                createdBy: { ID: 7 },
                changedBy: { ID: 8 }
            };
            const template = new HTMLToPDFTemplate(source as any);

            expect(template.ID).equals(42);
            expect(template.ObjectId).equals(42);
            expect(template.Name).equals('Ticket PDF');
            expect(template.Object).equals('Ticket');
            expect(template.Definition).deep.equals(['Expands']);
            expect(template.Description).equals('A comment');
            expect(template.IsInternal).equals(true);
            expect(template.ValidID).equals(1);
            expect(template.CreatedBy).equals(7);
            expect(template.Created).equals('2026-01-01T00:00:00Z');
            expect(template.ChangedBy).equals(8);
            expect(template.Changed).equals('2026-01-02T00:00:00Z');
        });

        it('Should coerce ID and ValidID to numbers and IsInternal to a boolean', () => {
            const template = new HTMLToPDFTemplate({
                ID: '42', ValidID: '1', IsInternal: '1'
            } as any);

            expect(template.ID).equals(42);
            expect(template.ObjectId).equals(42);
            expect(template.ValidID).equals(1);
            expect(template.IsInternal).equals(true);
        });

        it('Should leave IsInternal false when the source value is falsy', () => {
            const template = new HTMLToPDFTemplate({ ID: 1, IsInternal: null } as any);
            expect(template.IsInternal).equals(false);
        });

    });

    describe('equals', () => {

        it('Should return true for the same ID', () => {
            const a = new HTMLToPDFTemplate({ ID: 1 } as any);
            const b = new HTMLToPDFTemplate({ ID: 1 } as any);
            expect(a.equals(b)).equals(true);
        });

        it('Should return false for a different ID', () => {
            const a = new HTMLToPDFTemplate({ ID: 1 } as any);
            const b = new HTMLToPDFTemplate({ ID: 2 } as any);
            expect(a.equals(b)).equals(false);
        });

    });

    describe('getIdPropertyName', () => {

        it('Should return ID', () => {
            const template = new HTMLToPDFTemplate();
            expect(template.getIdPropertyName()).equals('ID');
        });

    });

    describe('toString', () => {

        it('Should return the name', () => {
            const template = new HTMLToPDFTemplate({ Name: 'My Template' } as any);
            expect(template.toString()).equals('My Template');
        });

    });

});