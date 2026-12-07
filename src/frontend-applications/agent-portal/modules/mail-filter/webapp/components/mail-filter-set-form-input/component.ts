/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { ComponentState } from './ComponentState';
import { FormInputComponent } from '../../../../../modules/base-components/webapp/core/FormInputComponent';
import { IdService } from '../../../../../model/IdService';
import { MailFilterSetManager } from '../../core';
import { MailFilterSet } from '../../../model/MailFilterSet';
import { ObjectPropertyValue } from '../../../../../model/ObjectPropertyValue';
import { TranslationService } from '../../../../../modules/translation/webapp/core/TranslationService';

class Component extends FormInputComponent<any[], ComponentState> {

    private formListenerId: string;
    private matchFormTimeout: any;

    public onCreate(input: any): void {
        super.onCreate(input);
        this.state = new ComponentState();
        this.formListenerId = IdService.generateDateBasedId('mail-filter-set-form-listener-');
    }

    public onInput(input: any): void {
        super.onInput(input);
    }

    public async onMount(): Promise<void> {
        await super.onMount();

        this.state.translations = await TranslationService.createTranslationObject([
            'Translatable#Set Email Header', 'Translatable#Helptext_Admin_MailFilter_SetEmailHeader_EmailHeader',
            'Translatable#Set Value', 'Translatable#Helptext_Admin_MailFilter_SetEmailHeader_Value',
        ]);
    }

    protected async prepareMount(): Promise<void> {
        await super.prepareMount();
        this.state.setManager = new MailFilterSetManager();
        this.state.setManager.reset();
        this.state.setManager.init();
        this.state.setManager.registerListener(this.formListenerId, () => {
            if (this.matchFormTimeout) {
                clearTimeout(this.matchFormTimeout);
            }
            this.matchFormTimeout = setTimeout(async () => {
                const setValues: MailFilterSet[] = [];
                if (await this.state.setManager.hasDefinedValues()) {
                    const values = await this.state.setManager.getEditableValues();
                    values.forEach((v) => {
                        // do not check value just use it, validator will reject if necessary
                        if (v.property) {
                            setValues.push(
                                new MailFilterSet(
                                    v.property,
                                    v.value
                                )
                            );
                        }
                    });
                }
                super.provideValue(setValues);
            }, 200);
        });
    }

    public onDestroy(): void {
        super.onDestroy();
        if (this.state.setManager) {
            this.state.setManager.unregisterListener(this.formListenerId);
        }
    }

    public async setCurrentValue(): Promise<void> {
        const formInstance = this.context?.getFormManager()?.getFormInstance();
        const value = (await formInstance).getFormFieldValue<string>(this.state.field?.instanceId);
        if (value && Array.isArray(value.value)) {
            value.value.forEach((set: MailFilterSet) => {
                this.state.setManager.setValue(
                    new ObjectPropertyValue(set.Key, null, set.Value, [], false, true, null, null, null, set.Key)
                );
            });
        }
    }
}

module.exports = Component;
