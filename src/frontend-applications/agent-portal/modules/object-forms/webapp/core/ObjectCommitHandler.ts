/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { Error } from '../../../../../../server/model/Error';
import { ObjectAPIClient } from '../../../../api-client/object/Object';
import { FormContext } from '../../../../model/configuration/FormContext';
import { KIXObject } from '../../../../model/kix/KIXObject';
import { KIXObjectProperty } from '../../../../model/kix/KIXObjectProperty';
import { KIXObjectType } from '../../../../model/kix/KIXObjectType';
import { KIXObjectLoadingOptions } from '../../../../model/KIXObjectLoadingOptions';
import { BrowserUtil } from '../../../base-components/webapp/core/BrowserUtil';
import { KIXObjectService } from '../../../base-components/webapp/core/KIXObjectService';
import { PlaceholderService } from '../../../base-components/webapp/core/PlaceholderService';
import { PartialBulkError } from '../../../bulk/model/PartialBulkError';
import { BulkRunner } from '../../../bulk/webapp/core/BulkRunner';
import { DynamicFieldValue } from '../../../dynamic-fields/model/DynamicFieldValue';
import { ObjectFormValue } from '../../model/FormValues/ObjectFormValue';
import { ObjectFormValueMapper } from '../../model/ObjectFormValueMapper';
import { ObjectCommitHandlerExtension } from './ObjectCommitHandlerExtension';
import { ObjectFormRegistry } from './ObjectFormRegistry';

export class ObjectCommitHandler<T extends KIXObject = KIXObject> {

    public extensions: ObjectCommitHandlerExtension[] = [];
    protected kixObjectType: KIXObjectType | string = null;

    public constructor(protected objectValueMapper: ObjectFormValueMapper, kixObjectType?: KIXObjectType) {
        if (kixObjectType) {
            const extensions = ObjectFormRegistry.getInstance().getObjectCommitHandlerExtensions(kixObjectType);

            for (const mapperExtension of extensions) {
                this.extensions?.push(new mapperExtension(objectValueMapper));
            }
        }
    }

    public destroy(): void {
        for (const handlerExtension of this.extensions || []) {
            handlerExtension.destroy();
        }
    }

    public async commitObject(objectIds?: Array<number | string>): Promise<number | string> {
        let id: number | string;

        if (Array.isArray(objectIds)) {
            const { total, succeeded, failed } = await this.processObjectIds(objectIds);
            if (failed > 0) {
                throw new PartialBulkError(total, succeeded, failed);
            }
        } else {
            id = await this.commitSingleObject();
        }

        return id;
    }

    // eslint-disable-next-line max-lines-per-function
    protected async processObjectIds(
        objectIds: Array<number | string>
    ): Promise<{ total: number, succeeded: number, failed: number }> {
        let finishedCount = 0;
        let succeeded = 0;
        let failed = 0;
        let cancelBulkProcess = false;
        const cancelBulk = (): void => {
            cancelBulkProcess = true;
        };

        BrowserUtil.toggleLoadingShield(
            'COMMIT_BULK_SHIELD', true, `0/${objectIds.length}`, 0, cancelBulk.bind(this)
        );

        for (const oid of objectIds) {
            try {
                await this.commitSingleObject(oid);
                succeeded++;
            } catch (e) {
                const errorMsg = e instanceof Error ? e.Message : e.toString();
                await BulkRunner.handleObjectEditError(null, finishedCount, objectIds.length, cancelBulk, errorMsg);
                failed++;
            }

            if (cancelBulkProcess) {
                break;
            }

            finishedCount++;

            BrowserUtil.toggleLoadingShield(
                'COMMIT_BULK_SHIELD', true, `${finishedCount}/${objectIds.length}`, 0, cancelBulk.bind(this)
            );
        }

        BrowserUtil.toggleLoadingShield('COMMIT_BULK_SHIELD', false);

        return { total: objectIds.length, succeeded, failed };
    }

    protected async commitSingleObject(sourceObjectId?: number | string): Promise<number | string> {
        const newObject = await this.prepareObject(this.objectValueMapper.object as any, this.objectValueMapper);
        if (sourceObjectId) {
            this.setObjectId(sourceObjectId, newObject);
        }

        const id = await ObjectAPIClient.commitObject(newObject);
        for (const extension of this.extensions || []) {
            await extension.postCommitHandling(id, newObject);
        }
        return id;
    }

    protected setObjectId(objectId: number | string, object: KIXObject): void {
        object.ObjectId = objectId;
    }

    public registerObjectCommitHandlerExtension(
        extension: ObjectCommitHandlerExtension
    ): void {
        this.extensions?.push(extension);
    }

    public async prepareObject(
        object: T, objectValueMapper?: ObjectFormValueMapper, forCommit: boolean = true, forStorage?: boolean
    ): Promise<T> {
        const newObject = this.cloneObject(object);

        this.deleteCommonProperties(newObject, forCommit);
        this.prepareDynamicFields(newObject, forCommit);
        if (forCommit) {
            this.removeDisabledProperties(newObject, objectValueMapper?.getFormValues());
        }

        if (this.extensions?.length) {
            for (const commitExtension of this.extensions || []) {
                await commitExtension.prepareObject(newObject, objectValueMapper, forCommit);
            }
        }

        return newObject;
    }

    protected async prepareTitle(object: T): Promise<void> {
        if (this.extensions?.length) {
            for (const extension of this.extensions || []) {
                await extension.prepareTitle(object);
            }
        }
    }

    protected cloneObject(object: T, level: number = 0): T {
        level++;

        if (level === 3 || object === null || typeof object === 'undefined') {
            return object;
        }

        // create new object (do not change original)
        const newObject: T = {} as T;
        for (const key of Object.getOwnPropertyNames(object)) {
            const objectValue = object[key];

            if (typeof objectValue !== 'undefined') {
                if (Array.isArray(objectValue)) {
                    const newArray = [];
                    for (const arrVal of objectValue) {
                        let newVal = arrVal;
                        if (typeof arrVal === 'object') {
                            newVal = this.cloneObject(arrVal, level);
                        }
                        newArray.push(newVal);
                    }
                    newObject[key] = newArray;
                } else if (typeof objectValue === 'object') {
                    newObject[key] = this.cloneObject(objectValue, level);
                } else {
                    newObject[key] = objectValue;
                }
            }
        }

        return newObject;
    }

    protected deleteCommonProperties(object: KIXObject, forCommit: boolean): void {
        delete object['propertyBindings'];
        delete object['displayValues'];
        delete object['displayIcons'];
        delete object.ChangeBy;
        delete object.ChangeTime;
        delete object.CreateBy;
        delete object.CreateTime;
        delete object.LinkTypeName;
        delete object.Links;
        delete object.ObjectId;

        if (forCommit) {
            delete object['temp'];
        }
    }

    protected prepareDynamicFields(object: KIXObject, forCommit: boolean): void {
        const dfValues: DynamicFieldValue[] = [];
        if (Array.isArray(object.DynamicFields)) {
            const isNewContext = this.objectValueMapper?.formContext === FormContext.NEW;

            for (const dfv of object.DynamicFields) {
                const formValue = this.objectValueMapper?.findFormValue(`DynamicFields.${dfv.Name}`);

                if (!forCommit || formValue?.enabled) {
                    const dfValue = new DynamicFieldValue(dfv);
                    delete dfValue['propertyBindings'];
                    delete dfValue['displayValues'];

                    this.setDynamicFieldValue(dfValue, isNewContext);

                    if (dfValue.Value) {
                        dfValues.push(dfValue);
                    }
                }
            }

            object.DynamicFields = dfValues;
        }

        if (!Array.isArray(object.DynamicFields) || !object.DynamicFields?.length) {
            delete object.DynamicFields;
        }
    }

    protected setDynamicFieldValue(dfv: DynamicFieldValue, isNewContext: boolean): void {
        if (typeof dfv.Value !== 'undefined' && dfv.Value !== null) {
            if (!Array.isArray(dfv.Value)) {
                dfv.Value = [dfv.Value];
            }
        } else if (!Array.isArray(dfv.Value) && dfv.Value) {
            dfv.Value = [dfv.Value];
        }

        if (Array.isArray(dfv.Value)) {
            dfv.Value = dfv.Value.filter((v) => typeof v !== 'undefined' && v !== null);
        }

        if (!dfv.Value && !isNewContext) {
            dfv.Value = [];
        }
    }

    protected removeDisabledProperties(
        newObject: KIXObject, formValues: ObjectFormValue[] = this.objectValueMapper?.getFormValues()
    ): void {
        if (Array.isArray(formValues)) {
            for (const fv of formValues) {
                if (!fv.enabled && fv.property !== KIXObjectProperty.DYNAMIC_FIELDS) {
                    fv.deleteObjectValue(newObject);
                }
            }
        }
    }

}