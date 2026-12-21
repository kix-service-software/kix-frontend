/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { FormFieldConfiguration } from '../../../../../../model/configuration/FormFieldConfiguration';
import { EventService } from '../../../../../base-components/webapp/core/EventService';
import { IEventSubscriber } from '../../../../../base-components/webapp/core/IEventSubscriber';
import { PlaceholderService } from '../../../../../base-components/webapp/core/PlaceholderService';
import { FormValueProperty } from '../../../../../object-forms/model/FormValueProperty';
import { RichTextFormValue } from '../../../../../object-forms/model/FormValues/RichTextFormValue';
import { ObjectFormEvent } from '../../../../../object-forms/model/ObjectFormEvent';
import { ObjectFormEventData } from '../../../../../object-forms/model/ObjectFormEventData';
import { ArticleProperty } from '../../../../model/ArticleProperty';

export class BodyFormValue extends RichTextFormValue {

    private objectBindingId: string;
    private initSubscriber: IEventSubscriber;

    public async initFormValue(): Promise<void> {
        await super.initFormValue();

        const channelFV = this.objectValueMapper.findFormValue(ArticleProperty.CHANNEL_ID);
        if (channelFV?.enabled) {
            await this.handleEnable(channelFV.value, true);
        }
    }

    public async postInitFormValue(): Promise<void> {
        this.objectBindingId = this.object?.addBinding(ArticleProperty.CHANNEL_ID, async (value: number) => {
            this.handleEnable(value);
        });

        if (!this.applyPlaceholders) {
            this.applyPlaceholders = true;
            this.defaultValue = await this.handlePlaceholders(this.defaultValue);
            this.setFormValue(this.defaultValue, true);

        }
        return super.postInitFormValue();
    }

    public destroy(): void {
        if (this.objectBindingId) {
            this.objectValueMapper.object.removeBindings([this.objectBindingId]);
        }
        if (this.initSubscriber) {
            EventService.getInstance().unsubscribe(
                ObjectFormEvent.OBJECT_FORM_VALUE_MAPPER_INITIALIZED,
                this.initSubscriber
            );
        }
        super.destroy();
    }

    private async handleEnable(channelId: number, byInit?: boolean): Promise<void> {
        if (channelId || this.objectValueMapper.objectFormHandler.configurationMode) {

            // use default if given
            if (!this.value && this.defaultValue) {
                await this.setFormValue(this.defaultValue);
            }

            await this.enable();

            // body is always required
            if (!this.objectValueMapper?.objectFormHandler?.configurationMode) {
                this.required = true;
            }

            if (this.fieldId) {
                this.isConfigurable = true;
            }
        } else {
            await this.disable(!byInit);
            this.setNewInitialState(FormValueProperty.VISIBLE, false);
            this.setNewInitialState(FormValueProperty.ENABLED, false);
            this.isConfigurable = false;
        }
    }

    public async initFormValueByField(field: FormFieldConfiguration): Promise<void> {
        // replace placeholders when all other values are initialized (in postInit)
        // TODO: wait for rules also?
        if (PlaceholderService.getInstance().extractPlaceholders(field.defaultValue?.value)) {
            this.applyPlaceholders = false;
        }
        return super.initFormValueByField(field);
    }
}