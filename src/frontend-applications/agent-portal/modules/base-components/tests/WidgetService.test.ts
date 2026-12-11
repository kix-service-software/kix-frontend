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

import { SysConfigService } from '../../sysconfig/webapp/core';
import { ConfiguredWidget } from '../../../model/configuration/ConfiguredWidget';
import { TranslationService } from '../../translation/webapp/core/TranslationService';
import { WidgetService } from '../webapp/core/WidgetService';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Agent Portal / Widget Service / resolveWidgetTitle', () => {

    let originalSysConfigServiceGetInstance: typeof SysConfigService.getInstance;
    let originalTranslationServiceTranslate: typeof TranslationService.translate;

    let getUIConfigurationCalls: string[];
    let getUIConfigurationResult: any;
    let getUIConfigurationSilentFlag: boolean;

    function createWidget(instanceId: string, configurationId: string, title?: string): ConfiguredWidget {
        return {
            instanceId,
            configurationId,
            configuration: { title }
        } as any;
    }
    before(() => {
        originalSysConfigServiceGetInstance = SysConfigService.getInstance;
        originalTranslationServiceTranslate = TranslationService.translate;

        SysConfigService.getInstance = () => ({
            getUIConfiguration: async (configurationId: string, silent?: boolean) => {
                getUIConfigurationCalls.push(configurationId);
                getUIConfigurationSilentFlag = silent;
                if (getUIConfigurationResult instanceof Error) {
                    throw getUIConfigurationResult;
                }
                return getUIConfigurationResult;
            }
        }) as any;

        // Realistic translation behaviour: the 'Translatable#' prefix is
        // stripped, an empty pattern stays empty (falsy).
        TranslationService.translate = async (text: string) => {
            if (!text) {
                return '';
            }
            return text.startsWith('Translatable#') ? text.substring('Translatable#'.length) : text;
        };
    })

    beforeEach(() => {
        getUIConfigurationCalls = [];
        getUIConfigurationResult = undefined;
        getUIConfigurationSilentFlag = false;
        WidgetService.getInstance()['widgetTitle'].clear();
    });

    after(() => {
        SysConfigService.getInstance = originalSysConfigServiceGetInstance;
        TranslationService.translate = originalTranslationServiceTranslate;
    });

    describe('resolveWidgetTitle', () => {

        it('Should use the inline title and not query sysconfig when title is set', async () => {
            const widget = createWidget('widget-1', 'some-config-id', 'Translatable#My Widget');

            const title = await WidgetService.getInstance().resolveWidgetTitle(widget);

            expect(getUIConfigurationCalls, 'sysconfig must not be queried').to.have.lengthOf(0);
            expect(title, 'title must be the inline title').to.equal('My Widget');
            expect(getUIConfigurationSilentFlag, 'lookup not needed => silent not set').to.be.false;
        });

        it('Should fall back to sysconfig title when inline title is empty', async () => {
            getUIConfigurationResult = { title: 'Configured Title' };
            const widget = createWidget('widget-1', 'some-config-id', '');

            const title = await WidgetService.getInstance().resolveWidgetTitle(widget);

            expect(getUIConfigurationCalls, 'sysconfig must be queried once').to.deep.equal(['some-config-id']);
            expect(title, 'title must come from sysconfig').to.equal('Configured Title');
            expect(getUIConfigurationSilentFlag, 'lookup must be silent').to.be.true;

            // next call should return cached title
            const title2 = await WidgetService.getInstance().resolveWidgetTitle(widget);
            expect(getUIConfigurationCalls.length, 'no new sysconfig call').to.equal(1);
            expect(title2, 'title should be cached title').to.equal(title);
        });

        it('Should fall back to instanceId when sysconfig option does not exist (KIX-17787)', async () => {
            getUIConfigurationResult = undefined;
            const widget = createWidget('ticket-views', 'ticket-views', '');

            const title = await WidgetService.getInstance().resolveWidgetTitle(widget);

            expect(getUIConfigurationCalls, 'sysconfig must be queried once').to.deep.equal(['ticket-views']);
            expect(title, 'title must fall back to instanceId').to.equal('ticket-views');
            expect(getUIConfigurationSilentFlag, 'lookup must be silent').to.be.true;
        });

        it('Should not query sysconfig for widgets without configurationId', async () => {
            const widget = createWidget('kanban', null, '');

            const title = await WidgetService.getInstance().resolveWidgetTitle(widget);

            expect(getUIConfigurationCalls, 'sysconfig must not be queried').to.have.lengthOf(0);
            expect(title, 'title must fall back to instanceId').to.equal('kanban');
            expect(getUIConfigurationSilentFlag, 'lookup not needed => silent not set').to.be.false;
        });

        it('Should fall back to instanceId when sysconfig lookup rejects', async () => {
            getUIConfigurationResult = new Error('Object.NotFound: Config option "ticket-views" does not exist');
            const widget = createWidget('ticket-views', 'ticket-views', '');

            const title = await WidgetService.getInstance().resolveWidgetTitle(widget);

            expect(title, 'must not throw and fall back to instanceId').to.equal('ticket-views');
            expect(getUIConfigurationSilentFlag, 'lookup must be silent').to.be.true;
        });

        it('Should fall back to instanceId when sysconfig config has no title', async () => {
            getUIConfigurationResult = { someOtherProperty: true };
            const widget = createWidget('widget-1', 'some-config-id', '');

            const title = await WidgetService.getInstance().resolveWidgetTitle(widget);

            expect(title, 'title must fall back to instanceId').to.equal('widget-1');
            expect(getUIConfigurationSilentFlag, 'lookup must be silent').to.be.true;
        });

    });

});
