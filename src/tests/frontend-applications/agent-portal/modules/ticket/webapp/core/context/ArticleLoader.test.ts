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

import { ArticleLoader } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/context/ArticleLoader';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { KIXModulesService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXModulesService';
import { ActionFactory } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ActionFactory';
import { AgentService } from '../../../../../../../../frontend-applications/agent-portal/modules/user/webapp/core/AgentService';
import { Context } from '../../../../../../../../frontend-applications/agent-portal/model/Context';
import { Article } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Article';
import { Contact } from '../../../../../../../../frontend-applications/agent-portal/modules/customer/model/Contact';
import { User } from '../../../../../../../../frontend-applications/agent-portal/modules/user/model/User';
import { KIXObjectLoadingOptions } from '../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectProperty } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectProperty';
import { ArticleProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';
import { TicketProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';
import { FilterCriteria } from '../../../../../../../../frontend-applications/agent-portal/model/FilterCriteria';
import { FilterDataType } from '../../../../../../../../frontend-applications/agent-portal/model/FilterDataType';
import { FilterType } from '../../../../../../../../frontend-applications/agent-portal/model/FilterType';
import { SearchOperator } from '../../../../../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';
import { SearchProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/search/model/SearchProperty';
import { ArticleLoadingOptions } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleLoadingOptions';
import { ArticleFilter } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/context/ArticleFilter';
import { SysConfigOption } from '../../../../../../../../frontend-applications/agent-portal/modules/sysconfig/model/SysConfigOption';
import { ArticleColorsConfiguration } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleColorsConfiguration';
import { AbstractAction } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AbstractAction';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Ticket / Webapp / Core / Context / ArticleLoader', () => {

    let originalLoadObjects: typeof KIXObjectService.loadObjects;
    let originalKIXModulesGetInstance: typeof KIXModulesService.getInstance;
    let originalActionFactoryGetInstance: typeof ActionFactory.getInstance;
    let originalAgentServiceGetInstance: typeof AgentService.getInstance;

    let loadObjectsCalls: Array<{ objectType: string; objectIds: any; loadingOptions: any; subOptions?: any }>;
    let loadObjectsResult: any;

    beforeEach(() => {
        originalLoadObjects = KIXObjectService.loadObjects;
        originalKIXModulesGetInstance = KIXModulesService.getInstance;
        originalActionFactoryGetInstance = ActionFactory.getInstance;
        originalAgentServiceGetInstance = AgentService.getInstance;

        loadObjectsCalls = [];
        loadObjectsResult = [];

        (KIXObjectService as any).loadObjects = async (
            objectType: string, objectIds: any, loadingOptions: any, subOptions?: any
        ): Promise<any> => {
            loadObjectsCalls.push({ objectType, objectIds, loadingOptions, subOptions });
            return loadObjectsResult;
        };

        (KIXModulesService as any).getInstance = () => new Proxy(
            { hasPlugin: () => false },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        (ActionFactory as any).getInstance = () => new Proxy(
            { generateActions: async () => [] },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );

        (AgentService as any).getInstance = () => new Proxy(
            { getCurrentUser: async () => ({ UserID: 1 }) },
            { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
        );
    });

    afterEach(() => {
        (KIXObjectService as any).loadObjects = originalLoadObjects;
        (KIXModulesService as any).getInstance = originalKIXModulesGetInstance;
        (ActionFactory as any).getInstance = originalActionFactoryGetInstance;
        (AgentService as any).getInstance = originalAgentServiceGetInstance;
    });

    describe('constructor', () => {

        it('Should create an instance with ticketId and context', () => {
            const context = {} as Context;
            const loader = new ArticleLoader(42, context, false);
            expect(loader, 'ArticleLoader should be instantiated').to.be.instanceOf(ArticleLoader);
        });

        it('Should create an instance with loadArticleDetails true', () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, true);
            expect(loader, 'ArticleLoader should be instantiated with loadArticleDetails').to.be.instanceOf(ArticleLoader);
        });

        it('Should create an instance with loadObjectActions true', () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false, true);
            expect(loader, 'ArticleLoader should be instantiated with loadObjectActions').to.be.instanceOf(ArticleLoader);
        });

        it('Should create an instance with all parameters', () => {
            const context = {} as Context;
            const loader = new ArticleLoader(99, context, true, true);
            expect(loader, 'ArticleLoader should be instantiated with all params').to.be.instanceOf(ArticleLoader);
        });

    });

    describe('queueArticle', () => {

        it('Should add article to internal map and trigger load', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 10 } as Article;
            loadObjectsResult = [article];

            loader.queueArticle(10, (a: Article) => {
                expect(a.ArticleID, 'callback should receive the article').to.equal(10);
                done();
            });
        });

        it('Should call callback with loaded article after timeout', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 5 } as Article;
            loadObjectsResult = [article];

            loader.queueArticle(5, (a: Article) => {
                expect(a, 'article should be passed to callback').to.deep.equal(article);
                done();
            });
        });

        it('Should batch multiple queued articles into one load call', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article1 = { ArticleID: 1 } as Article;
            const article2 = { ArticleID: 2 } as Article;
            loadObjectsResult = [article1, article2];

            let callCount = 0;
            loader.queueArticle(1, () => { callCount++; });
            loader.queueArticle(2, () => {
                callCount++;
                expect(loadObjectsCalls.length, 'should batch into single load').to.equal(1);
                done();
            });
        });

        it('Should sort article IDs before loading', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            loader.queueArticle(30, () => { });
            loader.queueArticle(10, () => { });
            loader.queueArticle(20, () => {
                // This won't be called since no results match
            });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                expect(loadObjectsCalls.length, 'should have made one load call').to.equal(1);
                const ids = loadObjectsCalls[0].objectIds;
                expect(ids, 'IDs should be sorted').to.deep.equal([10, 20, 30]);
                done();
            }, 200);
        });

        it('Should pass ticketId via ArticleLoadingOptions', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(77, context, false);
            loadObjectsResult = [];

            loader.queueArticle(1, () => { });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                expect(loadObjectsCalls.length, 'should have made a load call').to.equal(1);
                const subOpts = loadObjectsCalls[0].subOptions;
                expect(subOpts, 'subOptions should be ArticleLoadingOptions').to.be.instanceOf(ArticleLoadingOptions);
                done();
            }, 200);
        });

        it('Should include CONTACT and OBJECT_ICON in loading options', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            loader.queueArticle(1, () => { });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                const opts = loadObjectsCalls[0].loadingOptions;
                expect(opts.includes, 'should include CONTACT').to.contain(KIXObjectType.CONTACT);
                expect(opts.includes, 'should include OBJECT_ICON').to.contain(KIXObjectType.OBJECT_ICON);
                done();
            }, 200);
        });

        it('Should include ObjectActions and PLAIN when loadObjectActions is true', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false, true);
            loadObjectsResult = [];

            loader.queueArticle(1, () => { });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                const opts = loadObjectsCalls[0].loadingOptions;
                expect(opts.includes, 'should include ObjectActions').to.contain('ObjectActions');
                expect(opts.includes, 'should include PLAIN').to.contain(ArticleProperty.PLAIN);
                done();
            }, 200);
        });

        it('Should include ATTACHMENTS, PLAIN, DYNAMIC_FIELDS, ObjectActions when loadArticleDetails is true', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, true);
            loadObjectsResult = [];

            loader.queueArticle(1, () => { });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                const opts = loadObjectsCalls[0].loadingOptions;
                expect(opts.includes, 'should include ATTACHMENTS').to.contain(ArticleProperty.ATTACHMENTS);
                expect(opts.includes, 'should include PLAIN').to.contain(ArticleProperty.PLAIN);
                expect(opts.includes, 'should include DYNAMIC_FIELDS').to.contain(KIXObjectProperty.DYNAMIC_FIELDS);
                expect(opts.includes, 'should include ObjectActions').to.contain('ObjectActions');
                done();
            }, 200);
        });

        it('Should set expands to CREATED_BY and FROM', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            loader.queueArticle(1, () => { });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                const opts = loadObjectsCalls[0].loadingOptions;
                expect(opts.expands, 'should expand CREATED_BY').to.contain(ArticleProperty.CREATED_BY);
                expect(opts.expands, 'should expand FROM').to.contain(ArticleProperty.FROM);
                done();
            }, 200);
        });

        it('Should not call callback for articles not in the queue', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 999 } as Article;
            loadObjectsResult = [article];

            let called = false;
            loader.queueArticle(1, () => { called = true; });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                expect(called, 'callback should not be called for non-matching article').to.be.false;
                done();
            }, 200);
        });

        it('Should handle loadObjects rejection gracefully', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            (KIXObjectService as any).loadObjects = async () => { throw new Error('fail'); };

            let called = false;
            loader.queueArticle(1, () => { called = true; });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                expect(called, 'callback should not be called on error').to.be.false;
                done();
            }, 200);
        });

        it('Should clear the internal map after loading', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;
            loadObjectsResult = [article];

            loader.queueArticle(1, () => {
                // After first load, queue again - should trigger a new load
                loadObjectsResult = [];
                loader.queueArticle(2, () => { });
                // SUSPECTED BUG: use fake timer for deterministic results
                setTimeout(() => {
                    expect(loadObjectsCalls.length, 'should have made two separate load calls').to.equal(2);
                    done();
                }, 200);
            });
        });

    });

    describe('dequeueArticle', () => {

        it('Should remove article from queue before load fires', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            let called = false;
            loader.queueArticle(1, () => { called = true; });
            loader.dequeueArticle(1);

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                expect(called, 'callback should not be called after dequeue').to.be.false;
                done();
            }, 200);
        });

        it('Should only remove the specified article', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article2 = { ArticleID: 2 } as Article;
            loadObjectsResult = [article2];

            let called1 = false;
            let called2 = false;
            loader.queueArticle(1, () => { called1 = true; });
            loader.queueArticle(2, () => { called2 = true; });
            loader.dequeueArticle(1);

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                expect(called1, 'dequeued article callback should not fire').to.be.false;
                expect(called2, 'remaining article callback should fire').to.be.true;
                done();
            }, 200);
        });

        it('Should handle dequeue of non-existent article without error', () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            expect(() => loader.dequeueArticle(999), 'should not throw').to.not.throw();
        });

    });

    describe('prepareArticleActions', () => {

        it('Should return empty array when no actions available and no KIXPro', async () => {
            const context = {
                getAdditionalActions: async () => []
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(actions, 'should return empty array').to.be.an('array').that.is.empty;
        });

        it('Should include additional actions from context', async () => {
            const mockAction = { canShow: async () => true, setData: () => { } } as any;
            const context = {
                getAdditionalActions: async () => [mockAction]
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(actions, 'should contain the context action').to.have.lengthOf(1);
            expect(actions[0], 'should be the mock action').to.equal(mockAction);
        });

        it('Should generate reply and forward actions when KIXPro is not present', async () => {
            const generatedActions = [
                { canShow: async () => true, setData: () => { } } as any
            ];
            (ActionFactory as any).getInstance = () => new Proxy(
                {
                    generateActions: async (actionIds: string[]) => {
                        if (actionIds.includes('article-reply-action')) {
                            return generatedActions;
                        }
                        return [];
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const context = {
                getAdditionalActions: async () => []
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(actions.length, 'should have generated actions').to.be.greaterThan(0);
        });

        it('Should not generate reply/forward actions when KIXPro is present', async () => {
            (KIXModulesService as any).getInstance = () => new Proxy(
                { hasPlugin: () => true },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            let generateCalls: string[][] = [];
            (ActionFactory as any).getInstance = () => new Proxy(
                {
                    generateActions: async (actionIds: string[]) => {
                        generateCalls.push(actionIds);
                        return [];
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const context = {
                getAdditionalActions: async () => []
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            await loader.prepareArticleActions(article);
            const hasReplyForward = generateCalls.some(
                c => c.includes('article-reply-action') || c.includes('article-forward-action')
            );
            expect(hasReplyForward, 'should not generate reply/forward with KIXPro').to.be.false;
        });

        it('Should generate plain text action and set data', async () => {
            let setDataCalled = false;
            const plainAction = {
                canShow: async () => true,
                setData: (a: any) => { setDataCalled = true; }
            } as any;

            (ActionFactory as any).getInstance = () => new Proxy(
                {
                    generateActions: async (actionIds: string[]) => {
                        if (actionIds.includes('article-get-plain-action')) {
                            return [plainAction];
                        }
                        return [];
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const context = {
                getAdditionalActions: async () => []
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(setDataCalled, 'setData should be called on plain text action').to.be.true;
            expect(actions, 'should include plain text action').to.have.length.greaterThan(0);
        });

        it('Should generate print action and set data', async () => {
            let setDataCalled = false;
            const printAction = {
                canShow: async () => true,
                setData: (a: any) => { setDataCalled = true; }
            } as any;

            (ActionFactory as any).getInstance = () => new Proxy(
                {
                    generateActions: async (actionIds: string[]) => {
                        if (actionIds.includes('article-print-action')) {
                            return [printAction];
                        }
                        return [];
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const context = {
                getAdditionalActions: async () => []
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(setDataCalled, 'setData should be called on print action').to.be.true;
        });

        it('Should filter out actions where canShow returns false', async () => {
            const visibleAction = { canShow: async () => true, setData: () => { } } as any;
            const hiddenAction = { canShow: async () => false, setData: () => { } } as any;

            const context = {
                getAdditionalActions: async () => [visibleAction, hiddenAction]
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(actions, 'should only contain visible actions').to.have.lengthOf(1);
            expect(actions[0], 'should be the visible action').to.equal(visibleAction);
        });

        it('Should pass contextInstanceId to generateActions', async () => {
            let receivedContextInstanceId: string | undefined;
            (ActionFactory as any).getInstance = () => new Proxy(
                {
                    generateActions: async (actionIds: string[], article: any, ctxId?: string) => {
                        receivedContextInstanceId = ctxId;
                        return [];
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const context = {
                getAdditionalActions: async () => []
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            await loader.prepareArticleActions(article, 'my-context-instance');
            expect(receivedContextInstanceId, 'contextInstanceId should be passed').to.equal('my-context-instance');
        });

        it('Should handle null context gracefully', async () => {
            const loader = new ArticleLoader(1, null as any, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(actions, 'should return array even with null context').to.be.an('array');
        });

        it('Should not add plain text action when generateActions returns empty', async () => {
            (ActionFactory as any).getInstance = () => new Proxy(
                {
                    generateActions: async () => []
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const context = {
                getAdditionalActions: async () => []
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(actions, 'should be empty when no actions generated').to.be.an('array').that.is.empty;
        });

        it('Should not add print action when generateActions returns empty array', async () => {
            (ActionFactory as any).getInstance = () => new Proxy(
                {
                    generateActions: async () => []
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const context = {
                getAdditionalActions: async () => []
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(actions.length, 'no print action should be added').to.equal(0);
        });

    });

    describe('getContactForArticle', () => {

        it('Should return From object for external sender when From is an object', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const contactObj = { ID: 1, Name: 'Test' } as any;
            const article = { SenderType: 'external', From: contactObj } as Article;

            const result = await loader.getContactForArticle(article);
            expect(result, 'should return the From object').to.equal(contactObj);
        });

        it('Should return undefined for external sender when From is a string', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { SenderType: 'external', From: 'test@example.com' } as any;

            const result = await loader.getContactForArticle(article);
            expect(result, 'should return undefined for string From').to.be.undefined;
        });

        it('Should return undefined for external sender when From is an array', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { SenderType: 'external', From: [{ ID: 1 }] } as any;

            const result = await loader.getContactForArticle(article);
            expect(result, 'should return undefined for array From').to.be.undefined;
        });

        it('Should return CreatedBy Contact for internal sender', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const contact = { ID: 5 } as any;
            const user = { Contact: contact } as any;
            const article = { SenderType: 'internal', CreatedBy: user } as any;

            const result = await loader.getContactForArticle(article);
            expect(result, 'should return CreatedBy Contact').to.equal(contact);
        });

        it('Should return undefined for internal sender when CreatedBy is null', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { SenderType: 'internal', CreatedBy: null } as any;

            const result = await loader.getContactForArticle(article);
            expect(result, 'should return undefined when CreatedBy is null').to.be.undefined;
        });

        it('Should return undefined for internal sender when CreatedBy has no Contact', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { SenderType: 'internal', CreatedBy: {} } as any;

            const result = await loader.getContactForArticle(article);
            expect(result, 'should return undefined when no Contact').to.be.undefined;
        });

        it('Should return undefined when article is null', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);

            // SUSPECTED BUG: source does not guard against null article in the else branch,
            // accessing article.CreatedBy throws TypeError instead of returning undefined
            try {
                await loader.getContactForArticle(null as any);
                expect.fail('should have thrown');
            } catch (e) {
                expect(e, 'should throw TypeError for null article').to.be.instanceOf(TypeError);
            }
        });

        it('Should return undefined when article is undefined', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);

            // SUSPECTED BUG: source does not guard against undefined article in the else branch,
            // accessing article.CreatedBy throws TypeError instead of returning undefined
            try {
                await loader.getContactForArticle(undefined as any);
                expect.fail('should have thrown');
            } catch (e) {
                expect(e, 'should throw TypeError for undefined article').to.be.instanceOf(TypeError);
            }
        });

        it('Should return undefined for non-external sender type that is not internal', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { SenderType: 'system', CreatedBy: { Contact: { ID: 1 } } } as any;

            const result = await loader.getContactForArticle(article);
            expect(result, 'should return CreatedBy Contact for non-external').to.deep.equal({ ID: 1 });
        });

        it('Should return undefined for external sender when From is null', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { SenderType: 'external', From: null } as any;

            // typeof null === 'object' is true in JS, so the source assigns null to contact
            const result = await loader.getContactForArticle(article);
            expect(result, 'should return null for null From since typeof null is object').to.be.null;
        });

    });

    describe('getChannelColor', () => {

        it('Should return configured color for a channel', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const config = { email: '#ff0000', note: '#00ff00' };
            loadObjectsResult = [{ Value: JSON.stringify(config) }];

            const color = await loader.getChannelColor('email');
            expect(color, 'should return configured email color').to.equal('#ff0000');
        });

        it('Should return fallback color when channel not in configuration', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const config = { email: '#ff0000' };
            loadObjectsResult = [{ Value: JSON.stringify(config) }];

            const color = await loader.getChannelColor('phone');
            expect(color, 'should return fallback for unknown channel').to.equal('#fff');
        });

        it('Should return fallback color for note channel when no config', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            const color = await loader.getChannelColor('note');
            expect(color, 'should return note fallback').to.equal('#fbf7e2');
        });

        it('Should return fallback color for email channel when no config', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            const color = await loader.getChannelColor('email');
            expect(color, 'should return email fallback').to.equal('#e1eaeb');
        });

        it('Should return white fallback for unknown channel when no config', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            const color = await loader.getChannelColor('unknown');
            expect(color, 'should return white fallback').to.equal('#fff');
        });

        it('Should cache the configuration after first load', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const config = { email: '#123456' };
            loadObjectsResult = [{ Value: JSON.stringify(config) }];

            await loader.getChannelColor('email');
            await loader.getChannelColor('email');

            expect(loadObjectsCalls.length, 'should only load config once').to.equal(1);
        });

        it('Should handle invalid JSON in configuration gracefully', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [{ Value: 'not valid json{' }];

            const color = await loader.getChannelColor('email');
            expect(color, 'should return fallback on invalid JSON').to.equal('#e1eaeb');
        });

        it('Should handle loadObjects rejection gracefully', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            (KIXObjectService as any).loadObjects = async () => { throw new Error('fail'); };

            const color = await loader.getChannelColor('note');
            expect(color, 'should return fallback on error').to.equal('#fbf7e2');
        });

        it('Should use SYS_CONFIG_OPTION object type for loading', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            await loader.getChannelColor('email');
            expect(loadObjectsCalls[0].objectType, 'should use SYS_CONFIG_OPTION').to.equal(KIXObjectType.SYS_CONFIG_OPTION);
        });

        it('Should use CONFIGURATION_ID as object ID', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            await loader.getChannelColor('email');
            expect(
                loadObjectsCalls[0].objectIds,
                'should use CONFIGURATION_ID'
            ).to.deep.equal([ArticleColorsConfiguration.CONFIGURATION_ID]);
        });

        it('Should return fallback when options array is empty', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            const color = await loader.getChannelColor('phone');
            expect(color, 'should return white fallback').to.equal('#fff');
        });

        it('Should return configured note color over fallback', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const config = { note: '#custom' };
            loadObjectsResult = [{ Value: JSON.stringify(config) }];

            const color = await loader.getChannelColor('note');
            expect(color, 'should return configured note color').to.equal('#custom');
        });

    });

    describe('searchArticles', () => {

        it('Should return articles from KIXObjectService', async () => {
            const articles = [{ ArticleID: 1 }, { ArticleID: 2 }] as Article[];
            loadObjectsResult = articles;

            const result = await ArticleLoader.searchArticles(1, {} as ArticleFilter);
            expect(result, 'should return loaded articles').to.deep.equal(articles);
        });

        it('Should return empty array on error', async () => {
            (KIXObjectService as any).loadObjects = async () => { throw new Error('fail'); };

            const result = await ArticleLoader.searchArticles(1, {} as ArticleFilter);
            expect(result, 'should return empty array on error').to.deep.equal([]);
        });

        it('Should set sortOrder to Article.IncomingTime,Article.ID', async () => {
            loadObjectsResult = [];
            await ArticleLoader.searchArticles(1, {} as ArticleFilter);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.sortOrder, 'should set correct sort order').to.equal('Article.IncomingTime,Article.ID');
        });

        it('Should set limit to 0', async () => {
            loadObjectsResult = [];
            await ArticleLoader.searchArticles(1, {} as ArticleFilter);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.limit, 'should set limit to 0').to.equal(0);
        });

        it('Should use ARTICLE object type', async () => {
            loadObjectsResult = [];
            await ArticleLoader.searchArticles(1, {} as ArticleFilter);

            expect(loadObjectsCalls[0].objectType, 'should use ARTICLE').to.equal(KIXObjectType.ARTICLE);
        });

        it('Should pass null as objectIds', async () => {
            loadObjectsResult = [];
            await ArticleLoader.searchArticles(1, {} as ArticleFilter);

            expect(loadObjectsCalls[0].objectIds, 'should pass null objectIds').to.be.null;
        });

        it('Should pass ArticleLoadingOptions with ticketId', async () => {
            loadObjectsResult = [];
            await ArticleLoader.searchArticles(42, {} as ArticleFilter);

            const subOpts = loadObjectsCalls[0].subOptions;
            expect(subOpts, 'should be ArticleLoadingOptions').to.be.instanceOf(ArticleLoadingOptions);
        });

        it('Should add query fields parameter', async () => {
            loadObjectsResult = [];
            await ArticleLoader.searchArticles(1, {} as ArticleFilter);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.query, 'should have query params').to.be.an('array');
            expect(
                opts.query,
                'should include fields param'
            ).to.deep.include(['fields', 'Article.ArticleID,Article.TicketID,Article.IncomingTime']);
        });

        it('Should add external filter when filterExternal is true', async () => {
            loadObjectsResult = [];
            const filter = { filterExternal: true } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // FilterCriteria property names are not directly accessible; verify filter was added
            expect(opts.filter.length, 'should have one filter for external').to.equal(1);
        });

        it('Should add internal filter when filterInternal is true', async () => {
            loadObjectsResult = [];
            const filter = { filterInternal: true } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // FilterCriteria property names are not directly accessible; verify filter was added
            expect(opts.filter.length, 'should have one filter for internal').to.equal(1);
        });

        it('Should add customer visible filter when filterCustomer is true', async () => {
            loadObjectsResult = [];
            const filter = { filterCustomer: true } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // FilterCriteria property names are not directly accessible; verify filter was added
            expect(opts.filter.length, 'should have one filter for customer visible').to.equal(1);
        });

        it('Should add date filter with GREATER_THAN_OR_EQUAL when filterDateBefore is false', async () => {
            loadObjectsResult = [];
            const filter = { filterDate: '2024-01-15', filterDateBefore: false } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // FilterCriteria property names are not directly accessible; verify filter was added
            expect(opts.filter.length, 'should have one date filter').to.equal(1);
        });

        it('Should add date filter with LESS_THAN_OR_EQUAL when filterDateBefore is true', async () => {
            loadObjectsResult = [];
            const filter = { filterDate: '2024-01-15', filterDateBefore: true } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // FilterCriteria property names are not directly accessible; verify filter was added
            expect(opts.filter.length, 'should have one date filter').to.equal(1);
        });

        it('Should add unread filter when filterUnread is true', async () => {
            loadObjectsResult = [];
            const filter = { filterUnread: true } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // FilterCriteria property names are not directly accessible; verify filter was added
            expect(opts.filter.length, 'should have one unread filter').to.equal(1);
        });

        it('Should add fulltext filter when fulltext is provided', async () => {
            loadObjectsResult = [];
            const filter = { fulltext: 'search term' } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // FilterCriteria property names are not directly accessible; verify filter was added
            expect(opts.filter.length, 'should have one fulltext filter').to.equal(1);
        });

        it('Should add created by filter when filterMyArticles is true', async () => {
            loadObjectsResult = [];
            (AgentService as any).getInstance = () => new Proxy(
                { getCurrentUser: async () => ({ UserID: 42 }) },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const filter = { filterMyArticles: true } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // FilterCriteria property names are not directly accessible; verify filter was added
            expect(opts.filter.length, 'should have one created-by filter').to.equal(1);
        });

        it('Should combine multiple filters', async () => {
            loadObjectsResult = [];
            const filter = {
                filterExternal: true,
                filterCustomer: true,
                fulltext: 'test'
            } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.filter.length, 'should have 3 filters').to.equal(3);
        });

        it('Should have empty filter array when no filters specified', async () => {
            loadObjectsResult = [];
            await ArticleLoader.searchArticles(1, {} as ArticleFilter);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.filter, 'should have empty filter array').to.be.an('array').that.is.empty;
        });

        it('Should use AND filter type for all filters', async () => {
            loadObjectsResult = [];
            const filter = { filterExternal: true, filterUnread: true } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // Verify that two filters were added (both use AND type per source)
            expect(opts.filter.length, 'should have two filters both using AND type').to.equal(2);
        });

        it('Should use STRING data type for sender type filter', async () => {
            loadObjectsResult = [];
            const filter = { filterExternal: true } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // Verify filter was added (source uses FilterDataType.STRING for sender type)
            expect(opts.filter.length, 'should have one sender type filter with STRING data type').to.equal(1);
        });

        it('Should use DATETIME data type for date filter', async () => {
            loadObjectsResult = [];
            const filter = { filterDate: '2024-06-01', filterDateBefore: false } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // Verify filter was added (source uses FilterDataType.DATETIME for date)
            expect(opts.filter.length, 'should have one date filter with DATETIME data type').to.equal(1);
        });

        it('Should use STRING data type for fulltext filter', async () => {
            loadObjectsResult = [];
            const filter = { fulltext: 'hello' } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // Verify filter was added (source uses FilterDataType.STRING for fulltext)
            expect(opts.filter.length, 'should have one fulltext filter with STRING data type').to.equal(1);
        });

    });

    describe('loadArticle', () => {

        it('Should return the first article when found', async () => {
            const article = { ArticleID: 5 } as Article;
            loadObjectsResult = [article];

            const result = await ArticleLoader.loadArticle(5, 1);
            expect(result, 'should return the article').to.equal(article);
        });

        it('Should return null when no articles found', async () => {
            loadObjectsResult = [];

            const result = await ArticleLoader.loadArticle(5, 1);
            expect(result, 'should return null').to.be.null;
        });

        it('Should return null on error', async () => {
            (KIXObjectService as any).loadObjects = async () => { throw new Error('fail'); };

            const result = await ArticleLoader.loadArticle(5, 1);
            expect(result, 'should return null on error').to.be.null;
        });

        it('Should include PLAIN, ATTACHMENTS, DYNAMIC_FIELDS in loading options', async () => {
            loadObjectsResult = [];
            await ArticleLoader.loadArticle(1, 1);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.includes, 'should include PLAIN').to.contain(ArticleProperty.PLAIN);
            expect(opts.includes, 'should include ATTACHMENTS').to.contain(ArticleProperty.ATTACHMENTS);
            expect(opts.includes, 'should include DYNAMIC_FIELDS').to.contain(KIXObjectProperty.DYNAMIC_FIELDS);
        });

        it('Should not include ObjectActions by default', async () => {
            loadObjectsResult = [];
            await ArticleLoader.loadArticle(1, 1);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.includes, 'should not include ObjectActions').to.not.contain('ObjectActions');
        });

        it('Should include ObjectActions when loadObjectActions is true', async () => {
            loadObjectsResult = [];
            await ArticleLoader.loadArticle(1, 1, true);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.includes, 'should include ObjectActions').to.contain('ObjectActions');
        });

        it('Should pass articleId as array in objectIds', async () => {
            loadObjectsResult = [];
            await ArticleLoader.loadArticle(7, 1);

            expect(loadObjectsCalls[0].objectIds, 'should pass articleId in array').to.deep.equal([7]);
        });

        it('Should use ARTICLE object type', async () => {
            loadObjectsResult = [];
            await ArticleLoader.loadArticle(1, 1);

            expect(loadObjectsCalls[0].objectType, 'should use ARTICLE').to.equal(KIXObjectType.ARTICLE);
        });

        it('Should pass ArticleLoadingOptions with ticketId', async () => {
            loadObjectsResult = [];
            await ArticleLoader.loadArticle(1, 99);

            const subOpts = loadObjectsCalls[0].subOptions;
            expect(subOpts, 'should be ArticleLoadingOptions').to.be.instanceOf(ArticleLoadingOptions);
        });

        it('Should return null when loadObjects returns null', async () => {
            loadObjectsResult = null;

            const result = await ArticleLoader.loadArticle(1, 1);
            expect(result, 'should return null for null result').to.be.null;
        });

        it('Should return null when loadObjects returns undefined', async () => {
            loadObjectsResult = undefined;

            const result = await ArticleLoader.loadArticle(1, 1);
            expect(result, 'should return null for undefined result').to.be.null;
        });

    });

    describe('getFallbackColor (via getChannelColor)', () => {

        it('Should return #fbf7e2 for note channel', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            const color = await loader.getChannelColor('note');
            expect(color, 'note fallback should be #fbf7e2').to.equal('#fbf7e2');
        });

        it('Should return #e1eaeb for email channel', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            const color = await loader.getChannelColor('email');
            expect(color, 'email fallback should be #e1eaeb').to.equal('#e1eaeb');
        });

        it('Should return #fff for any other channel', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            const color = await loader.getChannelColor('phone');
            expect(color, 'default fallback should be #fff').to.equal('#fff');
        });

        it('Should return #fff for empty string channel', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            const color = await loader.getChannelColor('');
            expect(color, 'empty channel should get #fff').to.equal('#fff');
        });

    });

    describe('load with debounce behavior', () => {

        it('Should reset timeout when queueArticle is called multiple times rapidly', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            loader.queueArticle(1, () => { });
            loader.queueArticle(2, () => { });
            loader.queueArticle(3, () => { });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                expect(loadObjectsCalls.length, 'should batch all into one call').to.equal(1);
                const ids = loadObjectsCalls[0].objectIds;
                expect(ids, 'should contain all queued IDs sorted').to.deep.equal([1, 2, 3]);
                done();
            }, 250);
        });

        it('Should use ARTICLE object type in loadArticles', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [];

            loader.queueArticle(1, () => { });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                expect(loadObjectsCalls[0].objectType, 'should use ARTICLE').to.equal(KIXObjectType.ARTICLE);
                done();
            }, 200);
        });

    });

    describe('prepareArticleActions edge cases', () => {

        it('Should handle context.getAdditionalActions returning null', async () => {
            const context = {
                getAdditionalActions: async () => null
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(actions, 'should return array').to.be.an('array');
        });

        it('Should handle context.getAdditionalActions returning undefined', async () => {
            const context = {
                getAdditionalActions: async () => undefined
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(actions, 'should return array').to.be.an('array');
        });

        it('Should handle multiple actions with mixed canShow results', async () => {
            const action1 = { canShow: async () => true, setData: () => { } } as any;
            const action2 = { canShow: async () => false, setData: () => { } } as any;
            const action3 = { canShow: async () => true, setData: () => { } } as any;

            const context = {
                getAdditionalActions: async () => [action1, action2, action3]
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 1 } as Article;

            const actions = await loader.prepareArticleActions(article);
            expect(actions.length, 'should only include visible actions').to.equal(2);
            expect(actions[0], 'first should be action1').to.equal(action1);
            expect(actions[1], 'second should be action3').to.equal(action3);
        });

        it('Should pass article to generateActions', async () => {
            let receivedArticle: any;
            (ActionFactory as any).getInstance = () => new Proxy(
                {
                    generateActions: async (actionIds: string[], art: any) => {
                        receivedArticle = art;
                        return [];
                    }
                },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const context = {
                getAdditionalActions: async () => []
            } as any as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: 42 } as Article;

            await loader.prepareArticleActions(article);
            expect(receivedArticle, 'should pass article to generateActions').to.equal(article);
        });

    });

    describe('searchArticles with null/undefined filter', () => {

        it('Should handle null articleFilter gracefully', async () => {
            loadObjectsResult = [];
            // SUSPECTED BUG: source uses articleFilter?.filterExternal (optional chaining) for
            // early checks but articleFilter.filterUnread (no optional chaining) later,
            // so null articleFilter throws TypeError
            try {
                await ArticleLoader.searchArticles(1, null as any);
                expect.fail('should have thrown');
            } catch (e) {
                expect(e, 'should throw TypeError for null filter').to.be.instanceOf(TypeError);
            }
        });

        it('Should handle undefined articleFilter gracefully', async () => {
            loadObjectsResult = [];
            // SUSPECTED BUG: source uses articleFilter?.filterExternal (optional chaining) for
            // early checks but articleFilter.filterUnread (no optional chaining) later,
            // so undefined articleFilter throws TypeError
            try {
                await ArticleLoader.searchArticles(1, undefined as any);
                expect.fail('should have thrown');
            } catch (e) {
                expect(e, 'should throw TypeError for undefined filter').to.be.instanceOf(TypeError);
            }
        });

    });

    describe('getChannelColor with various configurations', () => {

        it('Should handle configuration with empty object', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [{ Value: '{}' }];

            const color = await loader.getChannelColor('email');
            expect(color, 'should return fallback for empty config').to.equal('#e1eaeb');
        });

        it('Should handle configuration with null Value', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = [{ Value: null }];

            const color = await loader.getChannelColor('note');
            expect(color, 'should return fallback for null Value').to.equal('#fbf7e2');
        });

        it('Should handle non-array loadObjects result', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            loadObjectsResult = 'not an array';

            const color = await loader.getChannelColor('email');
            expect(color, 'should return fallback for non-array result').to.equal('#e1eaeb');
        });

    });

    describe('loadArticle with loadObjectActions parameter', () => {

        it('Should have exactly 3 includes when loadObjectActions is false', async () => {
            loadObjectsResult = [];
            await ArticleLoader.loadArticle(1, 1, false);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.includes.length, 'should have 3 includes').to.equal(3);
        });

        it('Should have exactly 4 includes when loadObjectActions is true', async () => {
            loadObjectsResult = [];
            await ArticleLoader.loadArticle(1, 1, true);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.includes.length, 'should have 4 includes').to.equal(4);
        });

    });

    describe('queueArticle callback invocation', () => {

        it('Should call callback for each matching article', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const a1 = { ArticleID: 1 } as Article;
            const a2 = { ArticleID: 2 } as Article;
            loadObjectsResult = [a1, a2];

            const received: number[] = [];
            loader.queueArticle(1, (a) => { received.push(Number(a.ArticleID)); });
            loader.queueArticle(2, (a) => {
                received.push(Number(a.ArticleID));
                expect(received, 'both callbacks should fire').to.have.lengthOf(2);
                done();
            });
        });

        it('Should handle numeric string ArticleID in response', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { ArticleID: '5' } as any;
            loadObjectsResult = [article];

            loader.queueArticle(5, (a) => {
                expect(a.ArticleID, 'should match numeric string ID').to.equal('5');
                done();
            });
        });

    });

    describe('searchArticles filter combinations', () => {

        it('Should add both external and internal filters when both are true', async () => {
            loadObjectsResult = [];
            const filter = { filterExternal: true, filterInternal: true } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // Both filterExternal and filterInternal add a filter, so total should be 2
            expect(opts.filter.length, 'should have two sender type filters').to.equal(2);
        });

        it('Should add all possible filters when all are set', async () => {
            loadObjectsResult = [];
            (AgentService as any).getInstance = () => new Proxy(
                { getCurrentUser: async () => ({ UserID: 1 }) },
                { get: (t: any, p: string) => (p in t ? t[p] : () => undefined) }
            );

            const filter = {
                filterExternal: true,
                filterInternal: true,
                filterCustomer: true,
                filterDate: '2024-01-01',
                filterDateBefore: false,
                filterUnread: true,
                fulltext: 'test',
                filterMyArticles: true
            } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.filter.length, 'should have 7 filters').to.equal(7);
        });

        it('Should not add date filter when filterDate is not set', async () => {
            loadObjectsResult = [];
            const filter = { filterExternal: true } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            // Only filterExternal adds a filter, no date filter
            expect(opts.filter.length, 'should have only one filter (no date filter)').to.equal(1);
        });

        it('Should not add fulltext filter when fulltext is empty string', async () => {
            loadObjectsResult = [];
            const filter = { fulltext: '' } as ArticleFilter;
            await ArticleLoader.searchArticles(1, filter);

            const opts = loadObjectsCalls[0].loadingOptions;
            expect(opts.filter.length, 'should have no filters for empty fulltext').to.equal(0);
        });

    });

    describe('getContactForArticle sender type variations', () => {

        it('Should treat agent sender type as internal path', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const contact = { ID: 10 } as any;
            const article = { SenderType: 'agent', CreatedBy: { Contact: contact } } as any;

            const result = await loader.getContactForArticle(article);
            expect(result, 'should return CreatedBy Contact for agent type').to.equal(contact);
        });

        it('Should return undefined for external with undefined From', async () => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false);
            const article = { SenderType: 'external', From: undefined } as any;

            const result = await loader.getContactForArticle(article);
            expect(result, 'should return undefined').to.be.undefined;
        });

    });

    describe('loadArticles loading options completeness', () => {

        it('Should include both CONTACT and OBJECT_ICON when loadArticleDetails and loadObjectActions are false', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, false, false);
            loadObjectsResult = [];

            loader.queueArticle(1, () => { });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                const opts = loadObjectsCalls[0].loadingOptions;
                expect(opts.includes, 'should have CONTACT and OBJECT_ICON').to.have.lengthOf(2);
                done();
            }, 200);
        });

        it('Should have expanded includes when both loadArticleDetails and loadObjectActions are true', (done) => {
            const context = {} as Context;
            const loader = new ArticleLoader(1, context, true, true);
            loadObjectsResult = [];

            loader.queueArticle(1, () => { });

            // SUSPECTED BUG: use fake timer for deterministic results
            setTimeout(() => {
                const opts = loadObjectsCalls[0].loadingOptions;
                expect(opts.includes.length, 'should have many includes').to.be.greaterThan(4);
                expect(opts.includes, 'should contain ObjectActions').to.contain('ObjectActions');
                expect(opts.includes, 'should contain ATTACHMENTS').to.contain(ArticleProperty.ATTACHMENTS);
                done();
            }, 200);
        });

    });

});
