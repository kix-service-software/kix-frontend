/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

// tslint:disable
import * as chai from 'chai';
import chaiAsPromised from 'chai-as-promised';

import { FAQReadUIModule, FAQLabelProvider, FAQCategoryLabelProvider, FAQArticleHistoryLabelProvider, FAQArticleTableFactory, FAQArticleHistoryTableFactory, FAQArticleFormService, FAQArticleSearchDefinition } from '../webapp/core';
import { ActionFactory } from '../../base-components/webapp/core/ActionFactory';
import { LabelService } from '../../base-components/webapp/core/LabelService';
import { KIXObjectType } from '../../../model/kix/KIXObjectType';
import { ServiceRegistry } from '../../base-components/webapp/core/ServiceRegistry';
import { ServiceType } from '../../base-components/webapp/core/ServiceType';
import { TranslationService } from '../../translation/webapp/core/TranslationService';
import { TableFactoryService } from '../../table/webapp/core/factory/TableFactoryService';
import { SearchService } from '../../search/webapp/core/SearchService';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('FAQReadUIModule', () => {

    let faqModule: FAQReadUIModule;

    before(() => {
        faqModule = new FAQReadUIModule();
    });

    describe('Should register the edit module for faq', () => {

        it('should register', async () => {
            TranslationService.getUserLanguage = async (): Promise<string> => {
                return 'de';
            };
            await faqModule.register();
        });

        it('should register the context for FAQContext', () => {
            // const descriptor = ContextService.getInstance().getContextDescriptor(FAQContext.CONTEXT_ID);
            // expect(descriptor).exist;
        });

        it('should register the context for FAQDetailsContext', () => {
            // const descriptor = ContextService.getInstance().getContextDescriptor(FAQDetailsContext.CONTEXT_ID);
            // expect(descriptor).exist;
        });

        it('should register the context for FAQArticleSearchContext', () => {
            // const descriptor = ContextService.getInstance().getContextDescriptor(FAQArticleSearchContext.CONTEXT_ID);
            // expect(descriptor).exist;
        });

        it('should register FAQArticleVoteAction', () => {
            expect(ActionFactory.getInstance().hasAction('faq-article-vote-action')).true;
        });

        it('should register LoadFAQAricleAction', () => {
            expect(ActionFactory.getInstance().hasAction('load-faq-article-action')).true;
        });

        it('should register FAQPrintAction', () => {
            expect(ActionFactory.getInstance().hasAction('faq-print-action')).true;
        });

        it('Should register the FAQLabelProvider', () => {
            const provider = LabelService.getInstance().getLabelProviderForType(KIXObjectType.FAQ_ARTICLE);
            expect(provider).exist;
            expect(provider).instanceof(FAQLabelProvider);
        });

        it('Should register the FAQCategoryLabelProvider', () => {
            const provider = LabelService.getInstance().getLabelProviderForType(KIXObjectType.FAQ_CATEGORY);
            expect(provider).exist;
            expect(provider).instanceof(FAQCategoryLabelProvider);
        });

        it('Should register the FAQArticleHistoryLabelProvider', () => {
            const provider = LabelService.getInstance().getLabelProviderForType(KIXObjectType.FAQ_ARTICLE_HISTORY);
            expect(provider).exist;
            expect(provider).instanceof(FAQArticleHistoryLabelProvider);
        });

        it('Should register the FAQArticleTableFactory', () => {
            const factory = TableFactoryService.getInstance().getTableFactory(KIXObjectType.FAQ_ARTICLE);
            expect(factory).exist;
            expect(factory).instanceof(FAQArticleTableFactory);
        });

        it('Should register the FAQArticleHistoryTableFactory', () => {
            const factory = TableFactoryService.getInstance().getTableFactory(KIXObjectType.FAQ_ARTICLE_HISTORY);
            expect(factory).exist;
            expect(factory).instanceof(FAQArticleHistoryTableFactory);
        });

        it('Should register the FAQArticleFormService', () => {
            const service = ServiceRegistry.getServiceInstance(KIXObjectType.FAQ_ARTICLE, ServiceType.FORM);
            expect(service).exist;
            expect(service).instanceof(FAQArticleFormService);
        });

        it('Should register the FAQArticleSearchDefinition', () => {
            const definition = SearchService.getInstance().getSearchDefinition(KIXObjectType.FAQ_ARTICLE);
            expect(definition).exist;
            expect(definition).instanceof(FAQArticleSearchDefinition);
        });

    });

});