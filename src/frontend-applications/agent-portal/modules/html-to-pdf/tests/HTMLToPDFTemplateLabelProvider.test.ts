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
import { TranslationService } from '../../translation/webapp/core/TranslationService';
import { HTMLToPDFTemplate } from '../model/HTMLToPDFTemplate';
import { HTMLToPDFTemplateObject } from '../model/HTMLToPDFTemplateObject';
import { HTMLToPDFTemplateProperty } from '../model/HTMLToPDFTemplateProperty';
import { HTMLToPDFTemplateLabelProvider } from '../webapp/core/labelProvider/HTMLToPDFTemplateLabelProvider';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('HTMLToPDFTemplateLabelProvider', () => {

    let provider: HTMLToPDFTemplateLabelProvider;
    let originalTranslate: any;

    before(() => {
        provider = new HTMLToPDFTemplateLabelProvider();
        // Stub the static translate so no real translation lookup / singleton lifecycle runs.
        originalTranslate = TranslationService.translate;
        (TranslationService as any).translate = async (text: string): Promise<string> => text;
    });

    after(() => {
        (TranslationService as any).translate = originalTranslate;
    });

    describe('isLabelProviderFor', () => {

        it('Should match template instances', () => {
            expect(provider.isLabelProviderFor(new HTMLToPDFTemplate({ ID: 1 } as any))).equals(true);
        });

        it('Should match plain objects of the template type', () => {
            expect(provider.isLabelProviderFor({ KIXObjectType: KIXObjectType.HTML_TO_PDF_TEMPLATE } as any)).equals(true);
        });

        it('Should match plain objects of the template-object type', () => {
            expect(provider.isLabelProviderFor({ KIXObjectType: KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT } as any)).equals(true);
        });

        it('Should not match other object types', () => {
            expect(provider.isLabelProviderFor({ KIXObjectType: KIXObjectType.TICKET } as any)).equals(false);
        });

    });

    describe('getPropertyText', () => {

        it('Should map known properties to translatable keys', async () => {
            expect(await provider.getPropertyText(HTMLToPDFTemplateProperty.NAME)).equals('Translatable#Name');
            expect(await provider.getPropertyText(HTMLToPDFTemplateProperty.OBJECT)).equals('Translatable#Object');
            expect(await provider.getPropertyText(HTMLToPDFTemplateProperty.DESCRIPTION)).equals('Translatable#Comment');
            expect(await provider.getPropertyText(HTMLToPDFTemplateProperty.DEFINITION)).equals('Translatable#Definition');
            expect(await provider.getPropertyText(HTMLToPDFTemplateProperty.IS_INTERNAL)).equals('Translatable#Internal');
        });

    });

    describe('getDisplayText', () => {

        it('Should never render the Definition into a display value', async () => {
            const template = new HTMLToPDFTemplate({ ID: 1, Definition: { Page: { Top: '15' } } } as any);
            const text = await provider.getDisplayText(template, HTMLToPDFTemplateProperty.DEFINITION);
            expect(text).equals('');
        });

        it('Should render IsInternal as Yes/No', async () => {
            const internal = new HTMLToPDFTemplate({ ID: 1, IsInternal: true } as any);
            const external = new HTMLToPDFTemplate({ ID: 2, IsInternal: false } as any);
            expect(await provider.getDisplayText(internal, HTMLToPDFTemplateProperty.IS_INTERNAL)).equals('Translatable#Yes');
            expect(await provider.getDisplayText(external, HTMLToPDFTemplateProperty.IS_INTERNAL)).equals('Translatable#No');
        });

    });

    describe('getObjectName', () => {

        it('Should return the singular name', async () => {
            expect(await provider.getObjectName(false)).equals('Translatable#Print Template');
        });

        it('Should return the plural name', async () => {
            expect(await provider.getObjectName(true)).equals('Translatable#Print Templates');
        });

        it('Should return untranslated names when translatable is false', async () => {
            expect(await provider.getObjectName(false, false)).equals('Print Template');
            expect(await provider.getObjectName(true, false)).equals('Print Templates');
        });

    });

    describe('getObjectText', () => {

        it('Should return the name for a template', async () => {
            const template = new HTMLToPDFTemplate({ Name: 'Ticket PDF' } as any);
            expect(await provider.getObjectText(template)).equals('Ticket PDF');
        });

        it('Should prefer the label for a template object', async () => {
            const obj = new HTMLToPDFTemplateObject({ Name: 'Ticket', Label: 'Work Order' } as any);
            expect(await provider.getObjectText(obj)).equals('Work Order');
        });

    });

});