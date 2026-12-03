/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import * as chai from 'chai';
import chaiAsPromised from 'chai-as-promised';

import { KIXObjectType } from '../../../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectService } from '../../../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { Article } from '../../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Article';
import { ArticleProperty } from '../../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';
import { ArticleReceiver } from '../../../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleReceiver';
import { ReplyAllFormValueAction } from '../../../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/form-values/actions/ReplyAllFormValueAction';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('ReplyAllFormValueAction', () => {

    // Recipient form value stub capturing what reply-all writes into the TO/CC field.
    function createFormValueStub(): any {
        return {
            enabled: true,
            visible: false,
            value: [] as string[],
            setFormValue(newValue: string[]): void {
                this.value = newValue;
            },
            setNewInitialState(): void {
                // no-op
            }
        };
    }

    // Mapper stub returning a dedicated form value per article property.
    function createMapperStub(): { mapper: any, to: any, cc: any } {
        const to = createFormValueStub();
        const cc = createFormValueStub();
        const mapper = {
            findFormValue(property: string): any {
                if (property === ArticleProperty.TO) {
                    return to;
                }
                if (property === ArticleProperty.CC) {
                    return cc;
                }
                return null;
            }
        };
        return { mapper, to, cc };
    }

    describe('run', () => {

        let originalLoadObjects: typeof KIXObjectService.loadObjects;

        beforeEach(() => {
            originalLoadObjects = KIXObjectService.loadObjects;
        });

        afterEach(() => {
            // Restore the shared static loader so the stub never leaks into other suites.
            KIXObjectService.loadObjects = originalLoadObjects;
        });

        // Wires an action whose context resolves to the given ticket and referenced article.
        function createAction(
            mapper: any, referencedArticleId: number, formTicket: any
        ): ReplyAllFormValueAction {
            const action = new ReplyAllFormValueAction(null as any, mapper);
            (action as any).referencedArticleId = referencedArticleId;
            (action as any).context = {
                getObjectId: async (): Promise<number> => 1,
                getObject: async (): Promise<any> => formTicket
            };
            return action;
        }

        // Stubs the object loader for system addresses and the referenced article.
        function stubLoader(systemAddresses: any[], replyArticle: Article): void {
            KIXObjectService.loadObjects = (async (objectType: any): Promise<any[]> => {
                if (objectType === KIXObjectType.SYSTEM_ADDRESS) {
                    return systemAddresses;
                }
                if (objectType === KIXObjectType.ARTICLE) {
                    return [replyArticle];
                }
                return [];
            }) as any;
        }

        it('Should filter a system address that differs only in capitalization', async () => {
            const replyArticle = new Article(
                { ArticleID: 5, To: 'replytest@email.org, colleague@test.com' } as any
            );
            const formTicket = { Articles: [new Article({ To: '' } as any)] };
            stubLoader([{ Name: 'ReplyTest@email.org' }], replyArticle);

            const stubs = createMapperStub();
            await createAction(stubs.mapper, 5, formTicket).run({});

            const added: string[] = stubs.to.value;
            expect(
                added.some((v) => v.toLowerCase().includes('replytest@email.org')),
                'system address must not be added regardless of capitalization'
            ).to.be.false;
            expect(
                added.some((v) => v.toLowerCase().includes('colleague@test.com')),
                'regular recipient must be added'
            ).to.be.true;
        });

        it('Should filter a system address from the CC list as well', async () => {
            const replyArticle = new Article(
                { ArticleID: 7, Cc: 'support@company.org, partner@external.com' } as any
            );
            const formTicket = { Articles: [new Article({ Cc: '' } as any)] };
            stubLoader([{ Name: 'Support@Company.org' }], replyArticle);

            const stubs = createMapperStub();
            await createAction(stubs.mapper, 7, formTicket).run({});

            const added: string[] = stubs.cc.value;
            expect(
                added.some((v) => v.toLowerCase().includes('support@company.org')),
                'system address must not be added to CC'
            ).to.be.false;
            expect(
                added.some((v) => v.toLowerCase().includes('partner@external.com')),
                'regular CC recipient must be added'
            ).to.be.true;
        });

        it('Should keep the original capitalization of an added recipient', async () => {
            const replyArticle = new Article({ ArticleID: 9, To: 'John.Doe@Example.com' } as any);
            const formTicket = { Articles: [new Article({ To: '' } as any)] };
            stubLoader([{ Name: 'ReplyTest@email.org' }], replyArticle);

            const stubs = createMapperStub();
            await createAction(stubs.mapper, 9, formTicket).run({});

            const added: string[] = stubs.to.value;
            expect(added.length, 'one recipient should be added').to.equal(1);
            expect(added[0], 'original capitalization is preserved').to.include('John.Doe@Example.com');
        });

        it('Should ignore system addresses without a name', async () => {
            const replyArticle = new Article(
                { ArticleID: 11, To: 'replytest@email.org, colleague@test.com' } as any
            );
            const formTicket = { Articles: [new Article({ To: '' } as any)] };
            stubLoader([{ Name: undefined }, { Name: 'ReplyTest@email.org' }], replyArticle);

            const stubs = createMapperStub();
            await createAction(stubs.mapper, 11, formTicket).run({});

            const added: string[] = stubs.to.value;
            expect(
                added.some((v) => v.toLowerCase().includes('replytest@email.org')),
                'named system address must still be filtered'
            ).to.be.false;
            expect(
                added.some((v) => v.toLowerCase().includes('colleague@test.com')),
                'regular recipient must be added'
            ).to.be.true;
        });

        it('Should deduplicate across the shared TO and CC filter lists case-insensitively', async () => {
            // TO and CC share one mutable filter list inside run(); added addresses
            // are filtered from the following list as well.
            const replyArticle = new Article({
                ArticleID: 13,
                To: 'John.Doe@Example.com',
                Cc: 'JOHN.DOE@example.com'
            } as any);
            const formTicket = { Articles: [new Article({ To: '', Cc: '' } as any)] };
            stubLoader([], replyArticle);

            const stubs = createMapperStub();
            await createAction(stubs.mapper, 13, formTicket).run({});

            expect(stubs.to.value.length, 'TO recipient is added once').to.equal(1);
            expect(stubs.to.value[0], 'TO recipient keeps original capitalization')
                .to.include('John.Doe@Example.com');
            expect(
                stubs.cc.value.length,
                'CC duplicate differing only in case must not be added again'
            ).to.equal(0);
        });

        it('Should ignore a system address whose name is an empty string', async () => {
            const replyArticle = new Article({
                ArticleID: 15,
                To: 'replytest@email.org, colleague@test.com'
            } as any);
            const formTicket = { Articles: [new Article({ To: '' } as any)] };
            stubLoader([{ Name: '' }, { Name: 'ReplyTest@email.org' }], replyArticle);

            const stubs = createMapperStub();
            await createAction(stubs.mapper, 15, formTicket).run({});

            const added: string[] = stubs.to.value;
            expect(
                added.some((v) => v.toLowerCase().includes('replytest@email.org')),
                'named system address must still be filtered'
            ).to.be.false;
            expect(
                added.some((v) => v.toLowerCase().includes('colleague@test.com')),
                'regular recipient must be added'
            ).to.be.true;
            expect(
                added.some((v) => v.includes('undefined')),
                'empty system address name must not leak into recipients'
            ).to.be.false;
        });
    });

    describe('setNewObjectValue', () => {

        // Reaches the private method directly to cover the comparison logic in isolation.
        function callSetNewObjectValue(
            action: ReplyAllFormValueAction,
            referenceList: ArticleReceiver[],
            filterList: string[],
            article: Article,
            property: ArticleProperty
        ): void {
            (action as any).setNewObjectValue(referenceList, filterList, article, property);
        }

        function createAction(mapper: any): ReplyAllFormValueAction {
            return new ReplyAllFormValueAction(null as any, mapper);
        }

        it('Should not add a recipient already present with different capitalization', () => {
            const stubs = createMapperStub();
            const article = new Article({ To: 'Existing@Test.com' } as any);
            const referenceList = [new ArticleReceiver('existing@test.com', 'Existing')];

            callSetNewObjectValue(
                createAction(stubs.mapper), referenceList, [], article, ArticleProperty.TO
            );

            expect(stubs.to.value.length, 'duplicate recipient must not be added').to.equal(0);
        });

        it('Should not add a recipient contained in the case-insensitive filter list', () => {
            const stubs = createMapperStub();
            const article = new Article({ To: '' } as any);
            const referenceList = [new ArticleReceiver('Blocked@System.org', 'Blocked')];

            callSetNewObjectValue(
                createAction(stubs.mapper), referenceList, ['blocked@system.org'], article, ArticleProperty.TO
            );

            expect(stubs.to.value.length, 'filtered recipient must not be added').to.equal(0);
        });

        it('Should add a recipient that is neither present nor filtered', () => {
            const stubs = createMapperStub();
            const article = new Article({ To: '' } as any);
            const referenceList = [new ArticleReceiver('new@test.com', 'New')];

            callSetNewObjectValue(
                createAction(stubs.mapper), referenceList, [], article, ArticleProperty.TO
            );

            expect(stubs.to.value.length, 'new recipient must be added').to.equal(1);
            expect(stubs.to.value[0], 'added value keeps the address').to.include('new@test.com');
        });

        it('Should skip a recipient without an email address', () => {
            const stubs = createMapperStub();
            const article = new Article({ To: '' } as any);
            const referenceList = [
                new ArticleReceiver(undefined, 'No Email'),
                new ArticleReceiver('colleague@test.com', 'Colleague')
            ];

            callSetNewObjectValue(
                createAction(stubs.mapper), referenceList, [], article, ArticleProperty.TO
            );

            const added: string[] = stubs.to.value;
            expect(added.length, 'only the recipient with an email is added').to.equal(1);
            expect(
                added.some((v) => v.includes('undefined')),
                'recipient without email must never be rendered'
            ).to.be.false;
            expect(added[0], 'added recipient keeps the display format')
                .to.equal('"Colleague" <colleague@test.com>');
        });

        it('Should deduplicate recipients of the same list that differ only in capitalization', () => {
            const stubs = createMapperStub();
            const article = new Article({ To: '' } as any);
            const referenceList = [
                new ArticleReceiver('John.Doe@Example.com', 'John Doe'),
                new ArticleReceiver('john.doe@example.com', 'J Doe')
            ];

            callSetNewObjectValue(
                createAction(stubs.mapper), referenceList, [], article, ArticleProperty.TO
            );

            const added: string[] = stubs.to.value;
            expect(added.length, 'same address in different case must appear once').to.equal(1);
            expect(added[0], 'first occurrence keeps its original capitalization')
                .to.equal('"John Doe" <John.Doe@Example.com>');
        });
    });
});
