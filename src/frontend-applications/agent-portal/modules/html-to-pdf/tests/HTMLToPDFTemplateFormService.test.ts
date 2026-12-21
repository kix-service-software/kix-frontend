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
import { FormContext } from '../../../model/configuration/FormContext';
import { FormFieldValue } from '../../../model/configuration/FormFieldValue';
import { KIXObjectProperty } from '../../../model/kix/KIXObjectProperty';
import { KIXObjectType } from '../../../model/kix/KIXObjectType';
import { HTMLToPDFTemplate } from '../model/HTMLToPDFTemplate';
import { HTMLToPDFTemplateProperty } from '../model/HTMLToPDFTemplateProperty';
import { HTMLToPDFTemplateFormService } from '../webapp/core/form/HTMLToPDFTemplateFormService';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('HTMLToPDFTemplateFormService', () => {

    let service: HTMLToPDFTemplateFormService;

    before(() => {
        service = HTMLToPDFTemplateFormService.getInstance();
    });

    describe('isServiceFor', () => {

        it('Should only serve the template object type', () => {
            expect(service.isServiceFor(KIXObjectType.HTML_TO_PDF_TEMPLATE)).equals(true);
            expect(service.isServiceFor(KIXObjectType.TICKET)).equals(false);
        });

    });

    describe('prePrepareForm', () => {

        const buildFormInstance = (fields: any[]): any => ({
            getFormFieldByProperty: (property: string) => fields.find((f) => f.property === property)
        });

        it('Should make name, object and validity readonly for internal templates in EDIT', async () => {
            const fields = [
                { property: KIXObjectProperty.VALID_ID, readonly: false },
                { property: HTMLToPDFTemplateProperty.NAME, readonly: false },
                { property: HTMLToPDFTemplateProperty.OBJECT, readonly: false },
                { property: HTMLToPDFTemplateProperty.DESCRIPTION, readonly: false }
            ];
            const form = { formContext: FormContext.EDIT } as any;
            const template = new HTMLToPDFTemplate({ ID: 1, IsInternal: true } as any);

            await (service as any).prePrepareForm(form, template, buildFormInstance(fields));

            expect(fields.find((f) => f.property === KIXObjectProperty.VALID_ID).readonly).equals(true);
            expect(fields.find((f) => f.property === HTMLToPDFTemplateProperty.NAME).readonly).equals(true);
            expect(fields.find((f) => f.property === HTMLToPDFTemplateProperty.OBJECT).readonly).equals(true);
            // Untouched field must stay editable.
            expect(fields.find((f) => f.property === HTMLToPDFTemplateProperty.DESCRIPTION).readonly).equals(false);
        });

        it('Should not touch fields for non-internal templates', async () => {
            const fields = [
                { property: KIXObjectProperty.VALID_ID, readonly: false },
                { property: HTMLToPDFTemplateProperty.NAME, readonly: false }
            ];
            const form = { formContext: FormContext.EDIT } as any;
            const template = new HTMLToPDFTemplate({ ID: 1, IsInternal: false } as any);

            await (service as any).prePrepareForm(form, template, buildFormInstance(fields));

            expect(fields[0].readonly).equals(false);
            expect(fields[1].readonly).equals(false);
        });

        it('Should not touch fields outside the EDIT context', async () => {
            const fields = [{ property: HTMLToPDFTemplateProperty.NAME, readonly: false }];
            const form = { formContext: FormContext.NEW } as any;
            const template = new HTMLToPDFTemplate({ ID: 1, IsInternal: true } as any);

            await (service as any).prePrepareForm(form, template, buildFormInstance(fields));

            expect(fields[0].readonly).equals(false);
        });

    });

    describe('postPrepareForm', () => {

        const buildFormInstance = (fields: any[]): any => ({
            getFormFieldByProperty: (property: string) => fields.find((f) => f.property === property)
        });

        it('Should pretty-print object definitions into the form field values', async () => {
            const fields = [
                { instanceId: 'field-page', property: HTMLToPDFTemplateProperty.PAGE },
                { instanceId: 'field-content', property: HTMLToPDFTemplateProperty.CONTENT }
            ];
            const formFieldValues = new Map<string, FormFieldValue<any>>();
            const template = new HTMLToPDFTemplate({
                ID: 1,
                Definition: {
                    Page: { Top: '15', Left: '20' },
                    Content: [{ Type: 'Text' }]
                }
            } as any);

            await (service as any).postPrepareForm({} as any, buildFormInstance(fields), formFieldValues, template);

            const pageValue = formFieldValues.get('field-page')?.value;
            const contentValue = formFieldValues.get('field-content')?.value;
            expect(pageValue).to.be.a('string');
            expect(contentValue).to.be.a('string');
            expect(JSON.parse(pageValue)).deep.equals({ Top: '15', Left: '20' });
            expect(JSON.parse(contentValue)).deep.equals([{ Type: 'Text' }]);
        });

        it('Should pass string definitions through unchanged', async () => {
            const fields = [{ instanceId: 'field-expands', property: HTMLToPDFTemplateProperty.EXPANDS }];
            const formFieldValues = new Map<string, FormFieldValue<any>>();
            const template = new HTMLToPDFTemplate({
                ID: 1,
                Definition: { Expands: '["a","b"]' }
            } as any);

            await (service as any).postPrepareForm({} as any, buildFormInstance(fields), formFieldValues, template);

            expect(formFieldValues.get('field-expands')?.value).equal('["a","b"]');
        });

        it('Should do nothing when the template has no definition', async () => {
            const fields = [{ instanceId: 'field-page', property: HTMLToPDFTemplateProperty.PAGE }];
            const formFieldValues = new Map<string, FormFieldValue<any>>();
            const template = new HTMLToPDFTemplate({ ID: 1 } as any);

            await (service as any).postPrepareForm({} as any, buildFormInstance(fields), formFieldValues, template);

            expect(formFieldValues.size).equals(0);
        });

    });

    describe('postPrepareValues', () => {

        it('Should assemble the split definition fields into a single Definition entry', async () => {
            const parameter: Array<[string, any]> = [
                [HTMLToPDFTemplateProperty.EXPANDS, '["x"]'],
                [HTMLToPDFTemplateProperty.PAGE, '{ "Top": "15" }'],
                [HTMLToPDFTemplateProperty.CONTENT, '[{ "Type": "Text" }]'],
                [HTMLToPDFTemplateProperty.NAME, 'My Template']
            ];

            const result = await service.postPrepareValues(parameter, null, FormContext.EDIT, null as any);

            const definition = result.find((p) => p[0] === HTMLToPDFTemplateProperty.DEFINITION);
            expect(definition).to.exist;
            const parsed = JSON.parse(definition[1]);
            expect(parsed.Expands).eqls(["x"]);
            expect(parsed.Page).eqls({ "Top": "15" });
            expect(parsed.Content).eqls([{ "Type": "Text" }]);

            // The split fields must be removed from the parameter list.
            const properties = result.map((p) => p[0]);
            expect(properties).to.not.include(HTMLToPDFTemplateProperty.EXPANDS);
            expect(properties).to.not.include(HTMLToPDFTemplateProperty.PAGE);
            expect(properties).to.not.include(HTMLToPDFTemplateProperty.CONTENT);
            expect(properties).to.include(HTMLToPDFTemplateProperty.NAME);
        });

        it('Should default missing split fields to empty arrays (object for Page)', async () => {
            const parameter: Array<[string, any]> = [
                [HTMLToPDFTemplateProperty.NAME, 'My Template']
            ];

            const result = await service.postPrepareValues(parameter, null, FormContext.NEW, null as any);

            const definition = result.find((p) => p[0] === HTMLToPDFTemplateProperty.DEFINITION);
            const parsed = JSON.parse(definition[1]);
            expect(parsed.Page).deep.equals({});
            expect(parsed.Expands).deep.equals([]);
            expect(parsed.Header).deep.equals([]);
            expect(parsed.Content).deep.equals([]);
            expect(parsed.Footer).deep.equals([]);
        });

        it('Should overwrite an existing Definition entry instead of appending a duplicate', async () => {
            const parameter: Array<[string, any]> = [
                [HTMLToPDFTemplateProperty.DEFINITION, 'stale'],
                [HTMLToPDFTemplateProperty.PAGE, '{ "Top": "1" }']
            ];

            const result = await service.postPrepareValues(parameter, null, FormContext.EDIT, null as any);

            const definitions = result.filter((p) => p[0] === HTMLToPDFTemplateProperty.DEFINITION);
            expect(definitions).to.have.length(1);
            expect(JSON.parse(definitions[0][1]).Page).eqls({ "Top": "1" });
        });

    });

});