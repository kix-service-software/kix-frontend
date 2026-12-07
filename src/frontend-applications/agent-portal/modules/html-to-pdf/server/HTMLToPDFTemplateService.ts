/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { KIXObjectType } from '../../../model/kix/KIXObjectType';
import { KIXObjectLoadingOptions } from '../../../model/KIXObjectLoadingOptions';
import { KIXObjectSpecificLoadingOptions } from '../../../model/KIXObjectSpecificLoadingOptions';
import { KIXObjectSpecificCreateOptions } from '../../../model/KIXObjectSpecificCreateOptions';
import { KIXObjectAPIService } from '../../../server/services/KIXObjectAPIService';
import { KIXObjectServiceRegistry } from '../../../server/services/KIXObjectServiceRegistry';
import { ObjectResponse } from '../../../server/services/ObjectResponse';
import { KIXObject } from '../../../model/kix/KIXObject';
import { HTMLToPDFTemplate } from '../model/HTMLToPDFTemplate';
import { HTMLToPDFTemplateObject } from '../model/HTMLToPDFTemplateObject';

export class HTMLToPDFTemplateService extends KIXObjectAPIService {

    private static INSTANCE: HTMLToPDFTemplateService;

    public static getInstance(): HTMLToPDFTemplateService {
        if (!HTMLToPDFTemplateService.INSTANCE) {
            HTMLToPDFTemplateService.INSTANCE = new HTMLToPDFTemplateService();
        }
        return HTMLToPDFTemplateService.INSTANCE;
    }

    protected RESOURCE_URI: string = this.buildUri('system', 'htmltopdf', 'templates');

    public objectType: KIXObjectType | string = KIXObjectType.HTML_TO_PDF_TEMPLATE;

    private constructor() {
        super();
        KIXObjectServiceRegistry.registerServiceInstance(this);
    }

    public isServiceFor(kixObjectType: KIXObjectType | string): boolean {
        return kixObjectType === KIXObjectType.HTML_TO_PDF_TEMPLATE
            || kixObjectType === KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT;
    }

    public getObjectClass(objectType: KIXObjectType | string): new (object: KIXObject) => KIXObject {
        if (objectType === KIXObjectType.HTML_TO_PDF_TEMPLATE) {
            return HTMLToPDFTemplate;
        } else if (objectType === KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT) {
            return HTMLToPDFTemplateObject;
        }
        return undefined;
    }

    public async loadObjects<T>(
        token: string, clientRequestId: string, objectType: KIXObjectType | string,
        objectIds: Array<number | string>, loadingOptions: KIXObjectLoadingOptions,
        objectLoadingOptions: KIXObjectSpecificLoadingOptions
    ): Promise<ObjectResponse<T>> {
        let objectResponse = new ObjectResponse([], 0);

        if (objectType === KIXObjectType.HTML_TO_PDF_TEMPLATE) {
            objectResponse = await super.load(
                token, objectType, this.RESOURCE_URI, loadingOptions, objectIds,
                KIXObjectType.HTML_TO_PDF_TEMPLATE, clientRequestId
            );
        }
        else if (objectType === KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT) {
            const uri = this.buildUri(this.RESOURCE_URI, 'objects');
            objectResponse = await super.load<HTMLToPDFTemplateObject>(
                token, objectType, uri, loadingOptions, null,
                KIXObjectType.HTML_TO_PDF_TEMPLATE_OBJECT, clientRequestId, HTMLToPDFTemplateObject
            );

            if (objectIds && objectIds.length) {
                // NOTE: super.load() does not instantiate PrintObject (the
                // constructor mapping in KIXObjectAPIService.load is commented
                // out), so the entries are plain API JSON and have no ObjectId.
                // Match on Name, keep ObjectId as a fallback.
                objectResponse.objects = objectResponse.objects?.filter(
                    (o) => objectIds.some(
                        (id) => id?.toString() === (o as any)?.Name?.toString()
                            || id?.toString() === o?.ObjectId?.toString()
                    )
                );
            }
        }

        return objectResponse as ObjectResponse<T>;
    }

    public async createObject(
        token: string, clientRequestId: string, objectType: KIXObjectType | string,
        parameter: Array<[string, any]>, createOptions?: KIXObjectSpecificCreateOptions
    ): Promise<number> {
        const id = await super.executeUpdateOrCreateRequest(
            token, clientRequestId, parameter, this.RESOURCE_URI,
            KIXObjectType.HTML_TO_PDF_TEMPLATE, 'TemplateID', true
        );

        return id;
    }

    public async updateObject(
        token: string, clientRequestId: string, objectType: KIXObjectType | string,
        parameter: Array<[string, any]>, objectId: number | string
    ): Promise<number> {
        const uri = this.buildUri(this.RESOURCE_URI, objectId);

        const id = await super.executeUpdateOrCreateRequest<number>(
            token, clientRequestId, parameter, uri,
            KIXObjectType.HTML_TO_PDF_TEMPLATE, 'TemplateID'
        );

        return id;
    }

}
