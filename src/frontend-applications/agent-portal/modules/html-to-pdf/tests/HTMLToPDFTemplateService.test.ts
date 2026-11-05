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
import { HttpService } from '../../../server/services/HttpService';
import { PermissionService } from '../../../server/services/PermissionService';
import { HTMLToPDFTemplateService } from '../server/HTMLToPDFTemplateService';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('HTMLToPDFTemplateService (server)', () => {

    let service: HTMLToPDFTemplateService;

    // The service delegates all HTTP to its protected `httpService` instance
    // (KIXObjectAPIService.httpService), which is assigned from
    // HttpService.getInstance() at construction time. We stub that factory
    // BEFORE the singleton is created so the service holds our double - this
    // keeps the seam on public methods (get/post/patch) and avoids touching
    // the protected `load` / `executeUpdateOrCreateRequest` members.
    let originalHttpGetInstance: any;
    let originalPermissionGetInstance: any;

    // Per-test implementations for the HTTP double.
    let getImpl: (...args: any[]) => any;
    let postImpl: (...args: any[]) => any;
    let patchImpl: (...args: any[]) => any;

    const httpDouble = {
        get: (...args: any[]) => getImpl(...args),
        post: (...args: any[]) => postImpl(...args),
        patch: (...args: any[]) => patchImpl(...args)
    };

    before(() => {
        originalHttpGetInstance = HttpService.getInstance;
        originalPermissionGetInstance = PermissionService.getInstance;

        (HttpService as any).getInstance = () => httpDouble;
        // canCommit() -> PermissionService.getInstance().checkPermissions();
        // returning false keeps commitObjectTag a no-op (no tag service calls).
        (PermissionService as any).getInstance = () => ({
            checkPermissions: async (): Promise<boolean> => false
        });

        service = HTMLToPDFTemplateService.getInstance();
    });

    after(() => {
        (HttpService as any).getInstance = originalHttpGetInstance;
        (PermissionService as any).getInstance = originalPermissionGetInstance;
    });

    describe('service registration', () => {

        it('Should be a singleton', () => {
            expect(HTMLToPDFTemplateService.getInstance()).to.equal(service);
        });

        it('Should serve both template object types', () => {
            expect(service.isServiceFor(KIXObjectType.HTML_TO_PDF_TEMPLATE)).equals(true);
            expect(service.isServiceFor(KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT)).equals(true);
            expect(service.isServiceFor(KIXObjectType.TICKET)).equals(false);
        });

        it('Should resolve the correct object class per type', () => {
            expect(service.getObjectClass(KIXObjectType.HTML_TO_PDF_TEMPLATE)).to.not.equal(undefined);
            expect(service.getObjectClass(KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT)).to.not.equal(undefined);
            expect(service.getObjectClass(KIXObjectType.TICKET)).to.equal(undefined);
        });

    });

    describe('loadObjects', () => {

        it('Should load templates through the base service for the template type', async () => {
            let capturedUri: string;
            getImpl = async (uri: string): Promise<any> => {
                capturedUri = uri;
                return {
                    responseData: { [KIXObjectType.HTML_TO_PDF_TEMPLATE]: [{ ID: 1, Name: 'A' }] },
                    objectCounts: { [KIXObjectType.HTML_TO_PDF_TEMPLATE.toLocaleLowerCase()]: 1 }
                };
            };
            postImpl = async (): Promise<any> => ({});
            patchImpl = async (): Promise<any> => ({});

            const response = await service.loadObjects<any>(
                'token', 'req', KIXObjectType.HTML_TO_PDF_TEMPLATE, [1], null, null
            );

            expect(response.objects).to.have.length(1);
            expect(response.objects[0].ID).equals(1);
            expect(capturedUri).to.contain('system');
            expect(capturedUri).to.contain('htmltopdf');
            expect(capturedUri).to.contain('templates');
        });

        it('Should return an empty list for template objects when no ids are requested', async () => {
            let getCalled = false;
            getImpl = async (): Promise<any> => {
                getCalled = true;
                return { responseData: {}, objectCounts: {} };
            };
            postImpl = async (): Promise<any> => ({});
            patchImpl = async (): Promise<any> => ({});

            const response = await service.loadObjects<any>(
                'token', 'req', KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT, null, null, null
            );
            expect(getCalled).equals(true);
            expect(response.objects).to.have.length(0);
        });

        it('Should filter the object list down to the requested ids by Name', async () => {
            getImpl = async (): Promise<any> => {
                return {
                    responseData: {
                        [KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT]: [
                            { Name: 'Ticket' },
                            { Name: 'Contact' },
                            { Name: 'Asset' }
                        ]
                    },
                    objectCounts: {}
                };
            };
            postImpl = async (): Promise<any> => ({});
            patchImpl = async (): Promise<any> => ({});

            const response = await service.loadObjects<any>(
                'token', 'req', KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT, ['Ticket', 'Asset'], null, null
            );

            expect(response.objects).to.have.length(2);
            const names = response.objects.map((o: any) => o.Name);
            expect(names).to.include('Ticket');
            expect(names).to.include('Asset');
            expect(names).to.not.include('Contact');
        });

        it('Should also match on ObjectId when Name does not match', async () => {
            getImpl = async (): Promise<any> => {
                return {
                    responseData: {
                        [KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT]: [
                            { Name: 'Ticket', ObjectId: 'Ticket' },
                            { ObjectId: 'Legacy' }
                        ]
                    },
                    objectCounts: {}
                };
            };
            postImpl = async (): Promise<any> => ({});
            patchImpl = async (): Promise<any> => ({});

            const response = await service.loadObjects<any>(
                'token', 'req', KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT, ['Legacy'], null, null
            );

            expect(response.objects).to.have.length(1);
            expect(response.objects[0].ObjectId).equals('Legacy');
        });

    });

    describe('createObject / updateObject', () => {

        it('Should create via the collection resource and return the new id', async () => {
            let capturedUri: string;
            getImpl = async (): Promise<any> => ({ responseData: {}, objectCounts: {} });
            postImpl = async (uri: string): Promise<any> => {
                capturedUri = uri;
                return { TemplateID: 99 };
            };
            patchImpl = async (): Promise<any> => ({});

            const id = await service.createObject(
                'token', 'req', KIXObjectType.HTML_TO_PDF_TEMPLATE, [['Name', 'A']]
            );

            expect(id).equals(99);
            expect(capturedUri).to.contain('templates');
            expect(capturedUri).to.not.contain('templates/');
        });

        it('Should update via the per-object resource and return the id', async () => {
            let capturedUri: string;
            getImpl = async (): Promise<any> => ({ responseData: {}, objectCounts: {} });
            postImpl = async (): Promise<any> => ({});
            patchImpl = async (uri: string): Promise<any> => {
                capturedUri = uri;
                return { TemplateID: 7 };
            };

            const id = await service.updateObject(
                'token', 'req', KIXObjectType.HTML_TO_PDF_TEMPLATE, [['Name', 'B']], 7
            );

            expect(id).equals(7);
            expect(capturedUri).to.contain('templates');
            expect(capturedUri).to.contain('7');
        });

    });

});