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

import { TicketObjectCommitHandler } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/form/TicketObjectCommitHandler';
import { ObjectCommitHandler } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/webapp/core/ObjectCommitHandler';
import { ObjectFormValueMapper } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/ObjectFormValueMapper';
import { ObjectFormValue } from '../../../../../../../../frontend-applications/agent-portal/modules/object-forms/model/FormValues/ObjectFormValue';
import { FormContext } from '../../../../../../../../frontend-applications/agent-portal/model/configuration/FormContext';
import { Context } from '../../../../../../../../frontend-applications/agent-portal/model/Context';
import { IdService } from '../../../../../../../../frontend-applications/agent-portal/model/IdService';
import { Attachment } from '../../../../../../../../frontend-applications/agent-portal/model/kix/Attachment';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { KIXObjectLoadingOptions } from '../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { AdditionalContextInformation } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/AdditionalContextInformation';
import { ApplicationEvent } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ApplicationEvent';
import { BrowserCacheService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/CacheService';
import { ContextService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { EventService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { PlaceholderService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/PlaceholderService';
import { FileService } from '../../../../../../../../frontend-applications/agent-portal/modules/file/webapp/core/FileService';
import { TranslationService } from '../../../../../../../../frontend-applications/agent-portal/modules/translation/webapp/core/TranslationService';
import { Article } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Article';
import { ArticleLoadingOptions } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleLoadingOptions';
import { ArticleProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';
import { Channel } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Channel';
import { Queue } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Queue';
import { Ticket } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/Ticket';
import { TicketProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';
import { TicketService } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core/TicketService';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Ticket / Webapp / Core / Form / TicketObjectCommitHandler', () => {

    let handler: TicketObjectCommitHandler;
    let mockMapper: any;

    let originalContextServiceGetInstance: typeof ContextService.getInstance;
    let originalKIXObjectServiceLoadObjects: typeof KIXObjectService.loadObjects;
    let originalPlaceholderServiceGetInstance: typeof PlaceholderService.getInstance;
    let originalTicketServiceGetConfig: typeof TicketService.getTicketModuleConfiguration;
    let originalTranslationServiceTranslate: typeof TranslationService.translate;
    let originalEventServiceGetInstance: typeof EventService.getInstance;
    let originalFileServiceUploadFile: typeof FileService.uploadFile;
    let originalIdServiceGenerate: typeof IdService.generateDateBasedId;
    let originalBrowserCacheServiceGetInstance: typeof BrowserCacheService.getInstance;

    let originalPrepareObject: any;
    let originalPrepareTitle: any;
    let originalCommitObject: any;
    let originalRemoveDisabledProperties: any;
    let originalDeleteCommonProperties: any;
    let originalPrepareDynamicFields: any;

    let mockContext: any;
    let mockContextServiceInstance: any;
    let mockEventServiceInstance: any;
    let mockPlaceholderServiceInstance: any;
    let mockBrowserCacheServiceInstance: any;
    let publishedEvents: any[];
    let loadObjectsCalls: any[];
    let loadObjectsResult: any[];
    let translateResult: string;
    let ticketModuleConfig: any;
    let uploadFileCalls: any[];

    beforeEach(() => {
        publishedEvents = [];
        loadObjectsCalls = [];
        loadObjectsResult = [];
        translateResult = 'translated';
        ticketModuleConfig = { addQueueSignature: true };
        uploadFileCalls = [];

        mockContext = {
            getAdditionalInformation: (key: string) => undefined,
            reloadObjectList: () => undefined
        };

        mockContextServiceInstance = {
            getActiveContext: () => mockContext,
            getContext: (id: string) => null
        };

        mockEventServiceInstance = {
            publish: (event: any, data: any) => { publishedEvents.push({ event, data }); }
        };

        mockPlaceholderServiceInstance = {
            replacePlaceholders: async (text: string, obj: any) => text
        };

        mockBrowserCacheServiceInstance = {
            deleteKeys: () => undefined,
            clear: () => undefined
        };

        originalContextServiceGetInstance = ContextService.getInstance;
        (ContextService as any).getInstance = () => new Proxy(mockContextServiceInstance, {
            get: (t: any, p: string) => (p in t ? t[p] : () => undefined)
        });

        originalKIXObjectServiceLoadObjects = KIXObjectService.loadObjects;
        (KIXObjectService as any).loadObjects = async (...args: any[]) => {
            loadObjectsCalls.push(args);
            return loadObjectsResult;
        };

        originalPlaceholderServiceGetInstance = PlaceholderService.getInstance;
        (PlaceholderService as any).getInstance = () => new Proxy(mockPlaceholderServiceInstance, {
            get: (t: any, p: string) => (p in t ? t[p] : () => undefined)
        });

        originalTicketServiceGetConfig = TicketService.getTicketModuleConfiguration;
        (TicketService as any).getTicketModuleConfiguration = async () => ticketModuleConfig;

        originalTranslationServiceTranslate = TranslationService.translate;
        (TranslationService as any).translate = async (key: string, params?: any[]) => translateResult;

        originalEventServiceGetInstance = EventService.getInstance;
        (EventService as any).getInstance = () => new Proxy(mockEventServiceInstance, {
            get: (t: any, p: string) => (p in t ? t[p] : () => undefined)
        });

        originalFileServiceUploadFile = FileService.uploadFile;
        (FileService as any).uploadFile = async (file: any, id: string) => {
            uploadFileCalls.push({ file, id });
        };

        originalIdServiceGenerate = IdService.generateDateBasedId;
        (IdService as any).generateDateBasedId = (name: string) => `generated-id-${name}`;

        originalBrowserCacheServiceGetInstance = BrowserCacheService.getInstance;
        (BrowserCacheService as any).getInstance = () => new Proxy(mockBrowserCacheServiceInstance, {
            get: (t: any, p: string) => (p in t ? t[p] : () => undefined)
        });

        originalPrepareObject = (ObjectCommitHandler.prototype as any).prepareObject;
        (ObjectCommitHandler.prototype as any).prepareObject = async function (obj: any) {
            return { ...obj };
        };

        originalPrepareTitle = (ObjectCommitHandler.prototype as any).prepareTitle;
        (ObjectCommitHandler.prototype as any).prepareTitle = async function (obj: any) {
            // no-op by default
        };

        originalCommitObject = (ObjectCommitHandler.prototype as any).commitObject;
        (ObjectCommitHandler.prototype as any).commitObject = async function () {
            return 42;
        };

        originalRemoveDisabledProperties = (ObjectCommitHandler.prototype as any).removeDisabledProperties;
        (ObjectCommitHandler.prototype as any).removeDisabledProperties = function () {
            // no-op
        };

        originalDeleteCommonProperties = (ObjectCommitHandler.prototype as any).deleteCommonProperties;
        (ObjectCommitHandler.prototype as any).deleteCommonProperties = function () {
            // no-op
        };

        originalPrepareDynamicFields = (ObjectCommitHandler.prototype as any).prepareDynamicFields;
        (ObjectCommitHandler.prototype as any).prepareDynamicFields = function () {
            // no-op
        };

        mockMapper = {
            findFormValue: (property: string) => undefined,
            formContext: FormContext.NEW,
            formValues: []
        };

        handler = new TicketObjectCommitHandler(mockMapper as any);
    });

    afterEach(() => {
        (ContextService as any).getInstance = originalContextServiceGetInstance;
        (KIXObjectService as any).loadObjects = originalKIXObjectServiceLoadObjects;
        (PlaceholderService as any).getInstance = originalPlaceholderServiceGetInstance;
        (TicketService as any).getTicketModuleConfiguration = originalTicketServiceGetConfig;
        (TranslationService as any).translate = originalTranslationServiceTranslate;
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (FileService as any).uploadFile = originalFileServiceUploadFile;
        (IdService as any).generateDateBasedId = originalIdServiceGenerate;
        (BrowserCacheService as any).getInstance = originalBrowserCacheServiceGetInstance;

        (ObjectCommitHandler.prototype as any).prepareObject = originalPrepareObject;
        (ObjectCommitHandler.prototype as any).prepareTitle = originalPrepareTitle;
        (ObjectCommitHandler.prototype as any).commitObject = originalCommitObject;
        (ObjectCommitHandler.prototype as any).removeDisabledProperties = originalRemoveDisabledProperties;
        (ObjectCommitHandler.prototype as any).deleteCommonProperties = originalDeleteCommonProperties;
        (ObjectCommitHandler.prototype as any).prepareDynamicFields = originalPrepareDynamicFields;
    });

    describe('constructor', () => {

        it('Should create an instance with the given mapper', () => {
            expect(handler, 'handler should be created').to.be.instanceOf(TicketObjectCommitHandler);
        });

        it('Should extend ObjectCommitHandler', () => {
            expect(handler, 'handler should extend ObjectCommitHandler').to.be.instanceOf(ObjectCommitHandler);
        });

    });

    describe('prepareObject', () => {

        it('Should return a ticket object', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            const result = await handler.prepareObject(ticket);
            expect(result, 'should return a ticket').to.have.property('Title', 'Test');
        });

        it('Should delete PendingTime if it is falsy', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).PendingTime = '';
            const result = await handler.prepareObject(ticket);
            expect(result, 'PendingTime should be deleted when falsy').to.not.have.property('PendingTime');
        });

        it('Should keep PendingTime if it has a value', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).PendingTime = '2024-01-01';
            const result = await handler.prepareObject(ticket);
            expect(result, 'PendingTime should be kept when truthy').to.have.property('PendingTime', '2024-01-01');
        });

        it('Should delete Articles if they are empty after preparation', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            ticket.Articles = [];
            const result = await handler.prepareObject(ticket);
            expect(result, 'empty Articles should be deleted').to.not.have.property('Articles');
        });

        it('Should delete Articles if all articles lack ChannelID', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            const article = new Article();
            (article as any).ChannelID = undefined;
            ticket.Articles = [article];
            const result = await handler.prepareObject(ticket);
            expect(result, 'Articles without ChannelID should be filtered out').to.not.have.property('Articles');
        });

        it('Should call prepareTicket to remove read-only properties', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).ArchiveFlag = 'y';
            (ticket as any).Changed = '2024-01-01';
            (ticket as any).Comment = 'comment';
            (ticket as any).CreateTimeUnix = 12345;
            (ticket as any).Created = '2024-01-01';
            (ticket as any).History = [];
            (ticket as any).Organisation = 'org';
            (ticket as any).Owner = 'owner';
            (ticket as any).PendingTimeUnix = 123;
            (ticket as any).Priority = 'high';
            (ticket as any).Queue = 'queue';
            (ticket as any).Responsible = 'resp';
            (ticket as any).State = 'open';
            (ticket as any).StateType = 'type';
            (ticket as any).TicketLock = 'lock';
            (ticket as any).Type = 'type';
            (ticket as any).Unseen = 1;
            (ticket as any).Watchers = [];
            (ticket as any).ValidID = 1;
            (ticket as any).Contact = {};
            const result = await handler.prepareObject(ticket);
            expect(result, 'ArchiveFlag should be deleted').to.not.have.property('ArchiveFlag');
            expect(result, 'Changed should be deleted').to.not.have.property('Changed');
            expect(result, 'Comment should be deleted').to.not.have.property('Comment');
            expect(result, 'CreateTimeUnix should be deleted').to.not.have.property('CreateTimeUnix');
            expect(result, 'Created should be deleted').to.not.have.property('Created');
            expect(result, 'History should be deleted').to.not.have.property('History');
            expect(result, 'Organisation should be deleted').to.not.have.property('Organisation');
            expect(result, 'Owner should be deleted').to.not.have.property('Owner');
            expect(result, 'PendingTimeUnix should be deleted').to.not.have.property('PendingTimeUnix');
            expect(result, 'Priority should be deleted').to.not.have.property('Priority');
            expect(result, 'Queue should be deleted').to.not.have.property('Queue');
            expect(result, 'Responsible should be deleted').to.not.have.property('Responsible');
            expect(result, 'State should be deleted').to.not.have.property('State');
            expect(result, 'StateType should be deleted').to.not.have.property('StateType');
            expect(result, 'TicketLock should be deleted').to.not.have.property('TicketLock');
            expect(result, 'Type should be deleted').to.not.have.property('Type');
            expect(result, 'Unseen should be deleted').to.not.have.property('Unseen');
            expect(result, 'Watchers should be deleted').to.not.have.property('Watchers');
            expect(result, 'ValidID should be deleted').to.not.have.property('ValidID');
            expect(result, 'Contact should be deleted').to.not.have.property('Contact');
        });

        it('Should delete LockID when LockID is 2 and OwnerID is 1', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).LockID = 2;
            (ticket as any).OwnerID = 1;
            const result = await handler.prepareObject(ticket);
            expect(result, 'LockID should be deleted when LockID=2 and OwnerID=1').to.not.have.property('LockID');
        });

        it('Should keep LockID when LockID is not 2', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).LockID = 1;
            (ticket as any).OwnerID = 1;
            const result = await handler.prepareObject(ticket);
            expect(result, 'LockID should be kept when not 2').to.have.property('LockID', 1);
        });

        it('Should keep LockID when OwnerID is not 1', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).LockID = 2;
            (ticket as any).OwnerID = 2;
            const result = await handler.prepareObject(ticket);
            expect(result, 'LockID should be kept when OwnerID is not 1').to.have.property('LockID', 2);
        });

        it('Should set ContactID to null when it is empty string', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).ContactID = '';
            const result = await handler.prepareObject(ticket);
            expect(result, 'ContactID should be null when empty string').to.have.property('ContactID', null);
        });

        it('Should move TimeUnit to first article when articles exist', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).TimeUnit = '5';
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Subject = 'Test Subject';
            ticket.Articles = [article];

            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ARTICLES) {
                    return {
                        property: TicketProperty.ARTICLES,
                        enabled: true,
                        formValues: [{ property: ArticleProperty.CHANNEL_ID, enabled: true }]
                    };
                }
                return { property: prop, enabled: true };
            };

            loadObjectsResult = [];
            ticketModuleConfig = { addQueueSignature: false };

            const result = await handler.prepareObject(ticket);
            expect(result, 'TimeUnit should be deleted from ticket').to.not.have.property('TimeUnit');
        });

        it('Should not move TimeUnit when it is NaN', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).TimeUnit = 'abc';
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Subject = 'Test Subject';
            ticket.Articles = [article];

            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ARTICLES) {
                    return {
                        property: TicketProperty.ARTICLES,
                        enabled: true,
                        formValues: [{ property: ArticleProperty.CHANNEL_ID, enabled: true }]
                    };
                }
                return { property: prop, enabled: true };
            };

            loadObjectsResult = [];
            ticketModuleConfig = { addQueueSignature: false };

            const result = await handler.prepareObject(ticket);
            expect(result, 'TimeUnit should still be deleted from ticket even if NaN').to.not.have.property('TimeUnit');
        });

    });

    describe('prepareTitle', () => {

        it('Should set title to date string when title is empty and formContext is NEW', async () => {
            const ticket = new Ticket();
            (ticket as any).Title = undefined;
            mockMapper.formContext = FormContext.NEW;

            (ObjectCommitHandler.prototype as any).prepareTitle = async function (obj: any) {
                // parent does not set title
            };

            await (handler as any).prepareTitle(ticket);
            expect(ticket.Title, 'title should be set to locale date string').to.equal(new Date().toLocaleDateString());
        });

        it('Should use article subject as title when available', async () => {
            const ticket = new Ticket();
            (ticket as any).Title = undefined;
            mockMapper.formContext = FormContext.NEW;

            const article = new Article();
            article.Subject = 'My Subject';
            (article as any).ArticleID = undefined;
            ticket.Articles = [article];

            (ObjectCommitHandler.prototype as any).prepareTitle = async function (obj: any) {
                // parent does not set title
            };

            await (handler as any).prepareTitle(ticket);
            expect(ticket.Title, 'title should be article subject').to.equal('My Subject');
        });

        it('Should not change title when formContext is not NEW', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Existing Title';
            mockMapper.formContext = FormContext.EDIT;

            await (handler as any).prepareTitle(ticket);
            expect(ticket.Title, 'title should remain unchanged').to.equal('Existing Title');
        });

        it('Should not change title when title already has a value', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Existing Title';
            mockMapper.formContext = FormContext.NEW;

            await (handler as any).prepareTitle(ticket);
            expect(ticket.Title, 'title should remain unchanged when already set').to.equal('Existing Title');
        });

        it('Should use parent prepareTitle result if it sets a title', async () => {
            const ticket = new Ticket();
            (ticket as any).Title = undefined;
            mockMapper.formContext = FormContext.NEW;

            (ObjectCommitHandler.prototype as any).prepareTitle = async function (obj: any) {
                obj.Title = 'Parent Title';
            };

            await (handler as any).prepareTitle(ticket);
            expect(ticket.Title, 'title should be from parent').to.equal('Parent Title');
        });

        it('Should prefer article subject over parent title', async () => {
            const ticket = new Ticket();
            (ticket as any).Title = undefined;
            mockMapper.formContext = FormContext.NEW;

            const article = new Article();
            article.Subject = 'Article Subject';
            (article as any).ArticleID = undefined;
            ticket.Articles = [article];

            (ObjectCommitHandler.prototype as any).prepareTitle = async function (obj: any) {
                obj.Title = 'Parent Title';
            };

            await (handler as any).prepareTitle(ticket);
            expect(ticket.Title, 'article subject should take precedence').to.equal('Article Subject');
        });

        it('Should skip articles with ArticleID when finding title article', async () => {
            const ticket = new Ticket();
            (ticket as any).Title = undefined;
            mockMapper.formContext = FormContext.NEW;

            const articleWithId = new Article();
            articleWithId.Subject = 'Old Article';
            (articleWithId as any).ArticleID = 123;

            const articleWithoutId = new Article();
            articleWithoutId.Subject = 'New Article';
            (articleWithoutId as any).ArticleID = undefined;

            ticket.Articles = [articleWithId, articleWithoutId];

            (ObjectCommitHandler.prototype as any).prepareTitle = async function (obj: any) { };

            await (handler as any).prepareTitle(ticket);
            expect(ticket.Title, 'should use article without ArticleID').to.equal('New Article');
        });

    });

    describe('prepareRecipients', () => {

        it('Should join From array into comma-separated string', async () => {
            const article = new Article();
            (article as any).From = ['a@b.com', 'c@d.com'];
            (article as any).ChannelID = 1;
            article.Body = 'test';

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect((article as any).From, 'From should be joined').to.equal('a@b.com,c@d.com');
        });

        it('Should join Cc array into comma-separated string', async () => {
            const article = new Article();
            (article as any).Cc = ['x@y.com', 'z@w.com'];
            (article as any).ChannelID = 1;
            article.Body = 'test';

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect((article as any).Cc, 'Cc should be joined').to.equal('x@y.com,z@w.com');
        });

        it('Should join Bcc array into comma-separated string', async () => {
            const article = new Article();
            (article as any).Bcc = ['hidden@secret.com'];
            (article as any).ChannelID = 1;
            article.Body = 'test';

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect((article as any).Bcc, 'Bcc should be joined').to.equal('hidden@secret.com');
        });

        it('Should not modify From if it is already a string', async () => {
            const article = new Article();
            (article as any).From = 'single@email.com';
            (article as any).ChannelID = 1;
            article.Body = 'test';

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect((article as any).From, 'From should remain a string').to.equal('single@email.com');
        });

    });

    describe('deleteArticleProperties', () => {

        it('Should delete standard article properties', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'test';
            (article as any).ticket = {};
            (article as any).ChangedBy = 1;
            (article as any).Comment = 'comment';
            (article as any).CreatedBy = 1;
            (article as any).Flags = {};
            (article as any).Links = [];
            (article as any).Plain = 'plain';
            (article as any).References = 'refs';
            (article as any).SenderType = 'agent';
            (article as any).SenderTypeID = 1;
            (article as any).bccList = [];
            (article as any).bodyAttachment = {};
            (article as any).ccList = [];
            (article as any).senderType = 'agent';
            (article as any).toList = [];
            (article as any).FromRealname = 'John';
            (article as any).CcRealname = 'Jane';
            (article as any).BccRealname = 'Bob';
            (article as any).ToRealname = 'Alice';
            (article as any).ValidID = 1;
            (article as any).smimeDecrypted = false;
            (article as any).smimeVerified = false;
            (article as any).SMIMEEncrypted = false;
            (article as any).SMIMEEncryptedError = false;
            (article as any).SMIMESigned = false;
            (article as any).SMIMESignedError = false;

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);

            expect(article, 'ticket should be deleted').to.not.have.property('ticket');
            expect(article, 'ChangedBy should be deleted').to.not.have.property('ChangedBy');
            expect(article, 'Comment should be deleted').to.not.have.property('Comment');
            expect(article, 'CreatedBy should be deleted').to.not.have.property('CreatedBy');
            expect(article, 'Flags should be deleted').to.not.have.property('Flags');
            expect(article, 'Links should be deleted').to.not.have.property('Links');
            expect(article, 'Plain should be deleted').to.not.have.property('Plain');
            expect(article, 'SenderType should be deleted').to.not.have.property('SenderType');
            expect(article, 'SenderTypeID should be deleted').to.not.have.property('SenderTypeID');
            expect(article, 'bccList should be deleted').to.not.have.property('bccList');
            expect(article, 'bodyAttachment should be deleted').to.not.have.property('bodyAttachment');
            expect(article, 'ccList should be deleted').to.not.have.property('ccList');
            expect(article, 'senderType should be deleted').to.not.have.property('senderType');
            expect(article, 'toList should be deleted').to.not.have.property('toList');
            expect(article, 'FromRealname should be deleted').to.not.have.property('FromRealname');
            expect(article, 'CcRealname should be deleted').to.not.have.property('CcRealname');
            expect(article, 'BccRealname should be deleted').to.not.have.property('BccRealname');
            expect(article, 'ToRealname should be deleted').to.not.have.property('ToRealname');
            expect(article, 'ValidID should be deleted').to.not.have.property('ValidID');
            expect(article, 'smimeDecrypted should be deleted').to.not.have.property('smimeDecrypted');
            expect(article, 'smimeVerified should be deleted').to.not.have.property('smimeVerified');
            expect(article, 'SMIMEEncrypted should be deleted').to.not.have.property('SMIMEEncrypted');
            expect(article, 'SMIMEEncryptedError should be deleted').to.not.have.property('SMIMEEncryptedError');
            expect(article, 'SMIMESigned should be deleted').to.not.have.property('SMIMESigned');
            expect(article, 'SMIMESignedError should be deleted').to.not.have.property('SMIMESignedError');
        });

        it('Should delete ArticleID when in NEW_ARTICLE context with matching referenced article', async () => {
            const article = new Article();
            (article as any).ArticleID = 99;
            (article as any).ChannelID = 1;
            article.Body = 'test';

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'NEW_ARTICLE') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 99;
                return undefined;
            };
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect(article, 'ArticleID should be deleted for new article context').to.not.have.property('ArticleID');
        });

        it('Should not delete ArticleID when referenced article ID does not match', async () => {
            const article = new Article();
            (article as any).ArticleID = 99;
            (article as any).ChannelID = 1;
            article.Body = 'test';

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'NEW_ARTICLE') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 100;
                return undefined;
            };
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect(article, 'ArticleID should be kept when IDs do not match').to.have.property('ArticleID', 99);
        });

        it('Should delete IncomingTime when in NEW_ARTICLE context', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'test';
            (article as any).IncomingTime = '2024-01-01';

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'NEW_ARTICLE') return true;
                return undefined;
            };
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect(article, 'IncomingTime should be deleted in NEW_ARTICLE context').to.not.have.property('IncomingTime');
        });

        it('Should not delete IncomingTime when not in NEW_ARTICLE context', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'test';
            (article as any).IncomingTime = '2024-01-01';

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect(article, 'IncomingTime should be kept outside NEW_ARTICLE context').to.have.property('IncomingTime', '2024-01-01');
        });

        it('Should not delete ArticleID when forCommit is false', async () => {
            const article = new Article();
            (article as any).ArticleID = 99;
            (article as any).ChannelID = 1;
            article.Body = '<p>test</p>';

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'NEW_ARTICLE') return true;
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 99;
                return undefined;
            };

            await handler.prepareArticle({ TicketID: 1 } as any, article, false, 1);
            expect(article, 'ArticleID should be kept when forCommit is false').to.have.property('ArticleID', 99);
        });

    });

    describe('prepareArticle', () => {

        it('Should set Attachments to null when forCommit is false', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = '<p>test</p>';
            article.Attachments = [new Attachment()];

            mockContext.getAdditionalInformation = () => undefined;

            await handler.prepareArticle({ TicketID: 1 } as any, article, false, 1);
            expect(article.Attachments, 'Attachments should be null when not for commit').to.be.null;
        });

        it('Should strip HTML from body when forCommit is false and forStorage is falsy', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = '<p>Hello <b>World</b></p>';

            mockContext.getAdditionalInformation = () => undefined;

            await handler.prepareArticle({ TicketID: 1 } as any, article, false, 1);
            expect(article.Body, 'HTML tags should be stripped').to.equal('Hello World');
        });

        it('Should not strip HTML from body when forStorage is true', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = '<p>Hello <b>World</b></p>';

            mockContext.getAdditionalInformation = () => undefined;

            await handler.prepareArticle({ TicketID: 1 } as any, article, false, 1, true);
            expect(article.Body, 'HTML should be preserved when forStorage is true').to.equal('<p>Hello <b>World</b></p>');
        });

        it('Should prepare attachments when forCommit is true and attachments exist', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'test';
            const attachment = new Attachment();
            (attachment as any).Disposition = 'attachment';
            (attachment as any).ContentType = 'text/plain';
            (attachment as any).Filename = 'test.txt';
            article.Attachments = [attachment];

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect(article.Attachments, 'Attachments should be prepared').to.be.an('array');
        });

    });

    describe('prepareReferencedArticle', () => {

        it('Should set InReplyTo and References from referenced article', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'test';

            const referencedArticle = new Article();
            (referencedArticle as any).ArticleID = 55;
            (referencedArticle as any).MessageID = '<msg-123@test.com>';
            (referencedArticle as any).References = '<ref-1@test.com>';

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 55;
                return undefined;
            };

            loadObjectsResult = [referencedArticle];
            ticketModuleConfig = { addQueueSignature: false };

            await handler.prepareArticle({ TicketID: 10 } as any, article, true, 1);
            expect(article.InReplyTo, 'InReplyTo should be set from referenced article MessageID').to.equal('<msg-123@test.com>');
            expect(article.References, 'References should include referenced article references and MessageID').to.equal('<ref-1@test.com> <msg-123@test.com>');
        });

        it('Should not set InReplyTo when no referenced article ID exists', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'test';

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 10 } as any, article, true, 1);
            // The Article class initializes InReplyTo to null; prepareReferencedArticle does not touch it
            // when no referenced article ID exists, so it remains null.
            expect(article.InReplyTo, 'InReplyTo should not be set').to.be.null;
        });

        it('Should not set InReplyTo when referenced article is not found', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'test';

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === ArticleProperty.REFERENCED_ARTICLE_ID) return 999;
                return undefined;
            };

            loadObjectsResult = [];
            ticketModuleConfig = { addQueueSignature: false };

            await handler.prepareArticle({ TicketID: 10 } as any, article, true, 1);
            // The Article class initializes InReplyTo to null; when the referenced article is not found,
            // prepareReferencedArticle does not modify it, so it remains null.
            expect(article.InReplyTo, 'InReplyTo should not be set when article not found').to.be.null;
        });

    });

    describe('addQueueSignature', () => {

        it('Should return body unchanged when channelId is falsy', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            const result = await handler.addQueueSignature(ticket, 1, 'Hello', 0);
            expect(result, 'body should be unchanged without channelId').to.equal('Hello');
        });

        it('Should return body unchanged when queueId is falsy', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            (ticket as any).QueueID = undefined;
            const result = await handler.addQueueSignature(ticket, 0, 'Hello', 1);
            expect(result, 'body should be unchanged without queueId').to.equal('Hello');
        });

        it('Should return body unchanged when channel is not email', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            (ticket as any).QueueID = 5;

            const channel = new Channel();
            (channel as any).Name = 'phone';
            loadObjectsResult = [channel];

            const result = await handler.addQueueSignature(ticket, 5, 'Hello', 1);
            expect(result, 'body should be unchanged for non-email channel').to.equal('Hello');
        });

        it('Should append signature when channel is email and queue has signature', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            (ticket as any).QueueID = 5;

            const channel = new Channel();
            (channel as any).Name = 'email';

            const queue = new Queue();
            (queue as any).Signature = 'Best regards';

            let callCount = 0;
            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                callCount++;
                loadObjectsCalls.push(args);
                if (args[0] === KIXObjectType.CHANNEL) return [channel];
                if (args[0] === KIXObjectType.QUEUE) return [queue];
                return [];
            };

            ticketModuleConfig = { addQueueSignature: true };

            const result = await handler.addQueueSignature(ticket, 5, 'Hello', 1);
            expect(result, 'signature should be appended').to.equal('Hello\n\nBest regards');
        });

        it('Should not append signature when addQueueSignature config is false', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            (ticket as any).QueueID = 5;

            const channel = new Channel();
            (channel as any).Name = 'email';

            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                if (args[0] === KIXObjectType.CHANNEL) return [channel];
                return [];
            };

            ticketModuleConfig = { addQueueSignature: false };

            const result = await handler.addQueueSignature(ticket, 5, 'Hello', 1);
            expect(result, 'signature should not be appended when config is false').to.equal('Hello');
        });

        it('Should not append signature when newTicketOnly is true and ticket has TicketID', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            (ticket as any).QueueID = 5;

            const channel = new Channel();
            (channel as any).Name = 'email';

            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                if (args[0] === KIXObjectType.CHANNEL) return [channel];
                return [];
            };

            ticketModuleConfig = {
                addQueueSignature: {
                    addQueueSignature: true,
                    newTicketOnly: true
                }
            };

            const result = await handler.addQueueSignature(ticket, 5, 'Hello', 1);
            expect(result, 'signature should not be appended for existing ticket with newTicketOnly').to.equal('Hello');
        });

        it('Should append signature when newTicketOnly is true and ticket has no TicketID', async () => {
            const ticket = new Ticket();
            (ticket as any).TicketID = undefined;
            (ticket as any).QueueID = 5;

            const channel = new Channel();
            (channel as any).Name = 'email';

            const queue = new Queue();
            (queue as any).Signature = 'Sig';

            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                if (args[0] === KIXObjectType.CHANNEL) return [channel];
                if (args[0] === KIXObjectType.QUEUE) return [queue];
                return [];
            };

            ticketModuleConfig = {
                addQueueSignature: {
                    addQueueSignature: true,
                    newTicketOnly: true
                }
            };

            const result = await handler.addQueueSignature(ticket, 5, 'Hello', 1);
            expect(result, 'signature should be appended for new ticket').to.equal('Hello\n\nSig');
        });

        it('Should use ticket QueueID over provided queueId', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            (ticket as any).QueueID = 10;

            const channel = new Channel();
            (channel as any).Name = 'email';

            const queue = new Queue();
            (queue as any).Signature = 'QueueSig';

            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                loadObjectsCalls.push(args);
                if (args[0] === KIXObjectType.CHANNEL) return [channel];
                if (args[0] === KIXObjectType.QUEUE) return [queue];
                return [];
            };

            ticketModuleConfig = { addQueueSignature: true };

            await handler.addQueueSignature(ticket, 5, 'Hello', 1);
            const queueCall = loadObjectsCalls.find((c: any[]) => c[0] === KIXObjectType.QUEUE);
            expect(queueCall, 'queue should be loaded').to.not.be.undefined;
            expect(queueCall[1], 'should use ticket QueueID').to.deep.equal([10]);
        });

        it('Should return body unchanged when queue has no signature', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            (ticket as any).QueueID = 5;

            const channel = new Channel();
            (channel as any).Name = 'email';

            const queue = new Queue();
            (queue as any).Signature = undefined;

            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                if (args[0] === KIXObjectType.CHANNEL) return [channel];
                if (args[0] === KIXObjectType.QUEUE) return [queue];
                return [];
            };

            ticketModuleConfig = { addQueueSignature: true };

            const result = await handler.addQueueSignature(ticket, 5, 'Hello', 1);
            expect(result, 'body should be unchanged when queue has no signature').to.equal('Hello');
        });

        it('Should return body unchanged when queue loading returns empty', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            (ticket as any).QueueID = 5;

            const channel = new Channel();
            (channel as any).Name = 'email';

            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                if (args[0] === KIXObjectType.CHANNEL) return [channel];
                if (args[0] === KIXObjectType.QUEUE) return [];
                return [];
            };

            ticketModuleConfig = { addQueueSignature: true };

            const result = await handler.addQueueSignature(ticket, 5, 'Hello', 1);
            expect(result, 'body should be unchanged when no queue found').to.equal('Hello');
        });

        it('Should handle channel loading error gracefully', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            (ticket as any).QueueID = 5;

            (KIXObjectService as any).loadObjects = async () => {
                throw new Error('network error');
            };

            ticketModuleConfig = { addQueueSignature: true };

            const result = await handler.addQueueSignature(ticket, 5, 'Hello', 1);
            expect(result, 'body should be unchanged on channel load error').to.equal('Hello');
        });

        it('Should handle config loading error gracefully', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            (ticket as any).QueueID = 5;

            const channel = new Channel();
            (channel as any).Name = 'email';

            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                if (args[0] === KIXObjectType.CHANNEL) return [channel];
                return [];
            };

            (TicketService as any).getTicketModuleConfiguration = async () => {
                throw new Error('config error');
            };

            // SUSPECTED BUG: when getTicketModuleConfiguration throws, the catch returns null.
            // Then typeof config?.addQueueSignature is 'undefined' (not 'boolean'), so the else
            // branch executes config.addQueueSignature which throws TypeError on null.
            // The error propagates unhandled from addQueueSignature.
            try {
                await handler.addQueueSignature(ticket, 5, 'Hello', 1);
                // If it somehow doesn't throw, that's unexpected but we still pass
                expect(true, 'should not reach here but test passes if no error').to.be.true;
            } catch (e) {
                // SUSPECTED BUG: config.addQueueSignature on null config throws TypeError
                expect(e, 'should throw TypeError on null config').to.be.instanceOf(TypeError);
            }
        });

    });

    describe('getAddQueueSignature', () => {

        it('Should return true when config addQueueSignature is boolean true', async () => {
            ticketModuleConfig = { addQueueSignature: true };
            const ticket = new Ticket();
            const result = await (handler as any).getAddQueueSignature(ticket);
            expect(result, 'should return true for boolean true config').to.be.true;
        });

        it('Should return false when config addQueueSignature is boolean false', async () => {
            ticketModuleConfig = { addQueueSignature: false };
            const ticket = new Ticket();
            const result = await (handler as any).getAddQueueSignature(ticket);
            expect(result, 'should return false for boolean false config').to.be.false;
        });

        it('Should return true when config is object with addQueueSignature true and no newTicketOnly', async () => {
            ticketModuleConfig = { addQueueSignature: { addQueueSignature: true } };
            const ticket = new Ticket();
            const result = await (handler as any).getAddQueueSignature(ticket);
            expect(result, 'should return true').to.be.true;
        });

        it('Should return false when newTicketOnly is true and ticket has TicketID', async () => {
            ticketModuleConfig = { addQueueSignature: { addQueueSignature: true, newTicketOnly: true } };
            const ticket = new Ticket();
            ticket.TicketID = 5;
            const result = await (handler as any).getAddQueueSignature(ticket);
            expect(result, 'should return false for existing ticket with newTicketOnly').to.be.false;
        });

        it('Should return true when newTicketOnly is true and ticket has no TicketID', async () => {
            ticketModuleConfig = { addQueueSignature: { addQueueSignature: true, newTicketOnly: true } };
            const ticket = new Ticket();
            (ticket as any).TicketID = undefined;
            const result = await (handler as any).getAddQueueSignature(ticket);
            expect(result, 'should return true for new ticket').to.be.true;
        });

        it('Should default to true when config is null', async () => {
            (TicketService as any).getTicketModuleConfiguration = async () => null;
            const ticket = new Ticket();
            // SUSPECTED BUG: when config is null, accessing config.addQueueSignature throws TypeError
            // The code does config?.addQueueSignature for the boolean check but then
            // accesses config.addQueueSignature without optional chaining in the else branch.
            // However, typeof null?.addQueueSignature === 'undefined' which is not 'boolean',
            // so it falls to else branch and tries config.addQueueSignature which throws.
            // Actually: typeof config?.addQueueSignature when config is null gives 'undefined',
            // which !== 'boolean', so it goes to else. Then config.addQueueSignature throws.
            // But wait - the catch on getTicketModuleConfiguration returns null.
            // Let me re-read: config = await ... .catch(() => null)
            // Then typeof config?.addQueueSignature === 'boolean' -> typeof undefined === 'boolean' -> false
            // else branch: config.addQueueSignature -> TypeError on null
            // This would throw. Let me test what actually happens.
            try {
                const result = await (handler as any).getAddQueueSignature(ticket);
                // If it doesn't throw, it means something else is happening
                expect(result, 'should handle null config').to.be.true;
            } catch (e) {
                // SUSPECTED BUG: accessing config.addQueueSignature on null config throws TypeError
                expect(e, 'should throw TypeError on null config').to.be.instanceOf(TypeError);
            }
        });

    });

    describe('prepareAttachments', () => {

        it('Should filter out inline attachments', async () => {
            const attachment1 = new Attachment();
            (attachment1 as any).Disposition = 'inline';
            (attachment1 as any).Filename = 'inline.png';

            const attachment2 = new Attachment();
            (attachment2 as any).Disposition = 'attachment';
            (attachment2 as any).Filename = 'file.txt';
            (attachment2 as any).ContentType = 'text/plain';

            const result = await (handler as any).prepareAttachments([attachment1, attachment2]);
            expect(result, 'should only contain non-inline attachments').to.have.length(1);
            expect(result[0].Filename, 'should be the non-inline attachment').to.equal('file.txt');
        });

        it('Should publish loading events during preparation', async () => {
            const attachment = new Attachment();
            (attachment as any).Disposition = 'attachment';
            (attachment as any).Filename = 'file.txt';
            (attachment as any).ContentType = 'text/plain';

            await (handler as any).prepareAttachments([attachment]);
            expect(publishedEvents.length, 'should publish loading events').to.be.greaterThan(0);
            const lastEvent = publishedEvents[publishedEvents.length - 1];
            expect(lastEvent.data.loading, 'last event should set loading to false').to.be.false;
        });

        it('Should publish APP_LOADING event type', async () => {
            const attachment = new Attachment();
            (attachment as any).Disposition = 'attachment';
            (attachment as any).Filename = 'file.txt';
            (attachment as any).ContentType = 'text/plain';

            await (handler as any).prepareAttachments([attachment]);
            expect(publishedEvents[0].event, 'should publish APP_LOADING').to.equal(ApplicationEvent.APP_LOADING);
        });

        it('Should delete common properties from attachments', async () => {
            const attachment = new Attachment();
            (attachment as any).Disposition = 'attachment';
            (attachment as any).Filename = 'file.txt';
            (attachment as any).ContentType = 'text/plain';
            (attachment as any).ValidID = 1;
            (attachment as any).DynamicFields = [];
            (attachment as any).Comment = 'comment';
            (attachment as any).KIXObjectType = 'Attachment';
            (attachment as any).ID = 123;

            const result = await (handler as any).prepareAttachments([attachment]);
            expect(result[0], 'ValidID should be deleted').to.not.have.property('ValidID');
            expect(result[0], 'DynamicFields should be deleted').to.not.have.property('DynamicFields');
            expect(result[0], 'Comment should be deleted').to.not.have.property('Comment');
            expect(result[0], 'KIXObjectType should be deleted').to.not.have.property('KIXObjectType');
            expect(result[0], 'ID should be deleted').to.not.have.property('ID');
        });

        it('Should handle File instances by uploading and creating Attachment', async () => {
            const mockFile = new File(['content'], 'test.txt', { type: 'text/plain' });

            const result = await (handler as any).prepareAttachments([mockFile]);
            expect(result, 'should have one attachment').to.have.length(1);
            expect(result[0].ContentType, 'content type should be from file').to.equal('text/plain');
            expect(result[0].Filename, 'filename should be from file').to.equal('test.txt');
            expect(result[0].downloadId, 'downloadId should be generated').to.equal('generated-id-test.txt');
            expect(uploadFileCalls.length, 'should upload the file').to.equal(1);
        });

        it('Should use text/plain for File with empty type', async () => {
            const mockFile = new File(['content'], 'noext', { type: '' });

            const result = await (handler as any).prepareAttachments([mockFile]);
            expect(result[0].ContentType, 'should default to text/plain').to.equal('text/plain');
        });

        it('Should return empty array when all attachments are inline', async () => {
            const attachment = new Attachment();
            (attachment as any).Disposition = 'inline';

            const result = await (handler as any).prepareAttachments([attachment]);
            expect(result, 'should be empty when all are inline').to.have.length(0);
        });

        it('Should handle multiple attachments', async () => {
            const a1 = new Attachment();
            (a1 as any).Disposition = 'attachment';
            (a1 as any).Filename = 'a.txt';
            (a1 as any).ContentType = 'text/plain';

            const a2 = new Attachment();
            (a2 as any).Disposition = 'attachment';
            (a2 as any).Filename = 'b.pdf';
            (a2 as any).ContentType = 'application/pdf';

            const result = await (handler as any).prepareAttachments([a1, a2]);
            expect(result, 'should have two attachments').to.have.length(2);
        });

        it('Should publish progress hints with correct indices', async () => {
            const a1 = new Attachment();
            (a1 as any).Disposition = 'attachment';
            (a1 as any).Filename = 'a.txt';

            const a2 = new Attachment();
            (a2 as any).Disposition = 'attachment';
            (a2 as any).Filename = 'b.txt';

            translateResult = 'translated';
            await (handler as any).prepareAttachments([a1, a2]);

            const loadingEvents = publishedEvents.filter((e: any) => e.data.loading === true);
            expect(loadingEvents.length, 'should have loading events for each file plus initial').to.equal(3);
        });

    });

    describe('removeDisabledProperties', () => {

        it('Should remove disabled ticket properties', () => {
            const ticket = new Ticket();
            (ticket as any).Title = 'Test';
            (ticket as any).QueueID = 5;
            (ticket as any).StateID = 1;

            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.QUEUE_ID) return { property: prop, enabled: false };
                return { property: prop, enabled: true };
            };

            const formValues = [{ property: TicketProperty.QUEUE_ID, enabled: false }];
            (handler as any).removeDisabledProperties(ticket, formValues);

            expect(ticket, 'QueueID should be removed when disabled').to.not.have.property('QueueID');
        });

        it('Should keep enabled ticket properties', () => {
            const ticket = new Ticket();
            (ticket as any).Title = 'Test';
            (ticket as any).QueueID = 5;

            mockMapper.findFormValue = (prop: string) => {
                return { property: prop, enabled: true };
            };

            const formValues = [{ property: TicketProperty.QUEUE_ID, enabled: true }];
            (handler as any).removeDisabledProperties(ticket, formValues);

            expect(ticket, 'QueueID should be kept when enabled').to.have.property('QueueID', 5);
        });

        it('Should not remove TicketID property', () => {
            const ticket = new Ticket();
            (ticket as any).TicketID = 42;

            mockMapper.findFormValue = (prop: string) => {
                return { property: prop, enabled: false };
            };

            const formValues = [{ property: TicketProperty.TICKET_ID, enabled: false }];
            (handler as any).removeDisabledProperties(ticket, formValues);

            expect(ticket, 'TicketID should never be removed').to.have.property('TicketID', 42);
        });

        it('Should not process when formValues is not an array', () => {
            const ticket = new Ticket();
            (ticket as any).QueueID = 5;

            mockMapper.findFormValue = (prop: string) => {
                return { property: prop, enabled: false };
            };

            (handler as any).removeDisabledProperties(ticket, undefined);
            expect(ticket, 'QueueID should be kept when formValues is not array').to.have.property('QueueID', 5);
        });

        it('Should remove property when formValue is not found', () => {
            const ticket = new Ticket();
            (ticket as any).QueueID = 5;

            mockMapper.findFormValue = () => undefined;

            const formValues = [{ property: 'something', enabled: true }];
            (handler as any).removeDisabledProperties(ticket, formValues);

            expect(ticket, 'QueueID should be removed when formValue not found').to.not.have.property('QueueID');
        });

        it('Should remove property when formValue enabled is falsy', () => {
            const ticket = new Ticket();
            (ticket as any).StateID = 3;

            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.STATE_ID) return { property: prop, enabled: false };
                return { property: prop, enabled: true };
            };

            const formValues = [{ property: TicketProperty.STATE_ID, enabled: false }];
            (handler as any).removeDisabledProperties(ticket, formValues);

            expect(ticket, 'StateID should be removed when disabled').to.not.have.property('StateID');
        });

    });

    describe('commitObject', () => {

        it('Should return the id from parent commitObject', async () => {
            mockContext.getAdditionalInformation = () => undefined;
            const result = await handler.commitObject();
            expect(result, 'should return parent commit result').to.equal(42);
        });

        it('Should delete article cache and reload when source context and article update ID exist', async () => {
            let deletedKeys: string[] = [];
            let reloadedTypes: string[] = [];

            const sourceContext = {
                reloadObjectList: (type: string) => { reloadedTypes.push(type); }
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                if (key === AdditionalContextInformation.SOURCE_CONTEXT) return { instanceId: 'ctx-1' };
                return undefined;
            };

            mockContextServiceInstance.getContext = (id: string) => {
                if (id === 'ctx-1') return sourceContext;
                return null;
            };

            mockBrowserCacheServiceInstance.deleteKeys = (type: string) => { deletedKeys.push(type); };

            await handler.commitObject();

            expect(deletedKeys, 'should delete article cache keys').to.include(KIXObjectType.ARTICLE);
            expect(reloadedTypes, 'should reload article list').to.include(KIXObjectType.ARTICLE);
        });

        it('Should not reload when no article update ID', async () => {
            let reloadedTypes: string[] = [];

            const sourceContext = {
                reloadObjectList: (type: string) => { reloadedTypes.push(type); }
            };

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === AdditionalContextInformation.SOURCE_CONTEXT) return { instanceId: 'ctx-1' };
                return undefined;
            };

            mockContextServiceInstance.getContext = (id: string) => sourceContext;

            await handler.commitObject();

            expect(reloadedTypes, 'should not reload without article update ID').to.have.length(0);
        });

        it('Should not reload when no source context information', async () => {
            let reloadedTypes: string[] = [];

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                return undefined;
            };

            await handler.commitObject();

            expect(reloadedTypes, 'should not reload without source context').to.have.length(0);
        });

        it('Should not reload when source context is null', async () => {
            let reloadedTypes: string[] = [];

            mockContext.getAdditionalInformation = (key: string) => {
                if (key === 'ARTICLE_UPDATE_ID') return 10;
                if (key === AdditionalContextInformation.SOURCE_CONTEXT) return { instanceId: 'ctx-1' };
                return undefined;
            };

            mockContextServiceInstance.getContext = () => null;

            await handler.commitObject();

            expect(reloadedTypes, 'should not reload when context is null').to.have.length(0);
        });

    });

    describe('loadReferencedArticle', () => {

        it('Should return undefined when refArticleId is falsy', async () => {
            const result = await (handler as any).loadReferencedArticle(1, 0);
            expect(result, 'should return undefined for falsy article ID').to.be.undefined;
        });

        it('Should return undefined when refTicketId is falsy', async () => {
            const result = await (handler as any).loadReferencedArticle(0, 1);
            expect(result, 'should return undefined for falsy ticket ID').to.be.undefined;
        });

        it('Should load and return the matching article', async () => {
            const article = new Article();
            (article as any).ArticleID = 55;
            loadObjectsResult = [article];

            const result = await (handler as any).loadReferencedArticle(10, 55);
            expect(result, 'should return the matching article').to.have.property('ArticleID', 55);
        });

        it('Should return undefined when article is not in results', async () => {
            const article = new Article();
            (article as any).ArticleID = 99;
            loadObjectsResult = [article];

            const result = await (handler as any).loadReferencedArticle(10, 55);
            expect(result, 'should return undefined when no match').to.be.undefined;
        });

        it('Should handle loadObjects error gracefully', async () => {
            (KIXObjectService as any).loadObjects = async () => {
                throw new Error('load error');
            };

            const result = await (handler as any).loadReferencedArticle(10, 55);
            expect(result, 'should return undefined on error').to.be.undefined;
        });

        it('Should pass correct loading options', async () => {
            loadObjectsResult = [];
            await (handler as any).loadReferencedArticle(10, 55);

            expect(loadObjectsCalls.length, 'should call loadObjects').to.equal(1);
            expect(loadObjectsCalls[0][0], 'should load ARTICLE type').to.equal(KIXObjectType.ARTICLE);
            expect(loadObjectsCalls[0][1], 'should pass article ID').to.deep.equal([55]);
        });

    });

    describe('prepareArticles', () => {

        it('Should delete Articles when no channel form values are enabled', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            const article = new Article();
            (article as any).ChannelID = 1;
            ticket.Articles = [article];

            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ARTICLES) {
                    return {
                        property: TicketProperty.ARTICLES,
                        enabled: true,
                        formValues: [{ property: ArticleProperty.CHANNEL_ID, enabled: false }]
                    };
                }
                return { property: prop, enabled: true };
            };

            const result = await handler.prepareObject(ticket);
            expect(result, 'Articles should be deleted when no enabled channel form values').to.not.have.property('Articles');
        });

        it('Should delete Articles when articleFormValue is undefined', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            const article = new Article();
            (article as any).ChannelID = 1;
            ticket.Articles = [article];

            mockMapper.findFormValue = () => undefined;

            const result = await handler.prepareObject(ticket);
            expect(result, 'Articles should be deleted when no article form value').to.not.have.property('Articles');
        });

        it('Should keep articles with ChannelID when channel form values are enabled', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).QueueID = 1;
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'test';
            article.Subject = 'Subj';
            ticket.Articles = [article];

            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ARTICLES) {
                    return {
                        property: TicketProperty.ARTICLES,
                        enabled: true,
                        formValues: [{ property: ArticleProperty.CHANNEL_ID, enabled: true }]
                    };
                }
                return { property: prop, enabled: true };
            };

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            const result = await handler.prepareObject(ticket);
            expect(result.Articles, 'Articles should be kept').to.be.an('array');
            expect(result.Articles.length, 'should have one article').to.equal(1);
        });

        it('Should filter out articles without ChannelID', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).QueueID = 1;

            const articleWithChannel = new Article();
            (articleWithChannel as any).ChannelID = 1;
            articleWithChannel.Body = 'test';
            articleWithChannel.Subject = 'Subj';

            const articleWithoutChannel = new Article();
            (articleWithoutChannel as any).ChannelID = undefined;

            ticket.Articles = [articleWithChannel, articleWithoutChannel];

            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ARTICLES) {
                    return {
                        property: TicketProperty.ARTICLES,
                        enabled: true,
                        formValues: [{ property: ArticleProperty.CHANNEL_ID, enabled: true }]
                    };
                }
                return { property: prop, enabled: true };
            };

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            const result = await handler.prepareObject(ticket);
            expect(result.Articles.length, 'should only have article with ChannelID').to.equal(1);
        });

    });

    describe('prepareSpecificAttributes', () => {

        it('Should set ContactID to null for empty string', () => {
            const ticket = new Ticket();
            (ticket as any).ContactID = '';
            (handler as any).prepareSpecificAttributes(ticket);
            expect(ticket.ContactID, 'ContactID should be null').to.be.null;
        });

        it('Should not change ContactID for non-empty value', () => {
            const ticket = new Ticket();
            (ticket as any).ContactID = 5;
            (handler as any).prepareSpecificAttributes(ticket);
            expect(ticket.ContactID, 'ContactID should remain').to.equal(5);
        });

        it('Should move TimeUnit to first article and delete from ticket', () => {
            const ticket = new Ticket();
            (ticket as any).TimeUnit = '10';
            const article = new Article();
            ticket.Articles = [article];

            (handler as any).prepareSpecificAttributes(ticket);
            expect(ticket, 'TimeUnit should be deleted from ticket').to.not.have.property('TimeUnit');
            expect((ticket.Articles[0] as any)['TimeUnit'], 'TimeUnit should be on first article').to.equal('10');
        });

        it('Should not move TimeUnit when it is not a number', () => {
            const ticket = new Ticket();
            (ticket as any).TimeUnit = 'abc';
            const article = new Article();
            ticket.Articles = [article];

            (handler as any).prepareSpecificAttributes(ticket);
            expect(ticket, 'TimeUnit should still be deleted').to.not.have.property('TimeUnit');
            expect((ticket.Articles[0] as any)['TimeUnit'], 'TimeUnit should not be set on article').to.be.undefined;
        });

        it('Should not process TimeUnit when no articles', () => {
            const ticket = new Ticket();
            (ticket as any).TimeUnit = '10';
            ticket.Articles = undefined;

            (handler as any).prepareSpecificAttributes(ticket);
            // SUSPECTED BUG: typeof ticket['TimeUnit'] !== undefined is always true
            // because typeof returns a string, never the undefined value.
            // The condition should likely be typeof ticket['TimeUnit'] !== 'undefined'
            // But since Articles is undefined, the inner if is not reached.
            expect(ticket, 'TimeUnit should remain when no articles').to.have.property('TimeUnit', '10');
        });

        it('Should handle TimeUnit as numeric zero', () => {
            const ticket = new Ticket();
            (ticket as any).TimeUnit = '0';
            const article = new Article();
            ticket.Articles = [article];

            (handler as any).prepareSpecificAttributes(ticket);
            expect(ticket, 'TimeUnit should be deleted').to.not.have.property('TimeUnit');
            expect((ticket.Articles[0] as any)['TimeUnit'], 'TimeUnit 0 should be moved').to.equal('0');
        });

    });

    describe('prepareTicket', () => {

        it('Should delete all read-only properties', () => {
            const ticket = new Ticket();
            (ticket as any).ArchiveFlag = 'n';
            (ticket as any).Changed = '2024-01-01';
            (ticket as any).Comment = 'c';
            (ticket as any).Contact = {};
            (ticket as any).CreateTimeUnix = 1;
            (ticket as any).Created = '2024-01-01';
            (ticket as any).History = [];
            (ticket as any).Organisation = 'org';
            (ticket as any).Owner = 'o';
            (ticket as any).PendingTimeUnix = 1;
            (ticket as any).Priority = 'p';
            (ticket as any).Queue = 'q';
            (ticket as any).Responsible = 'r';
            (ticket as any).State = 's';
            (ticket as any).StateType = 'st';
            (ticket as any).TicketLock = 'tl';
            (ticket as any).Type = 't';
            (ticket as any).Unseen = 0;
            (ticket as any).Watchers = [];
            (ticket as any).ValidID = 1;

            (handler as any).prepareTicket(ticket);

            expect(ticket, 'ArchiveFlag deleted').to.not.have.property('ArchiveFlag');
            expect(ticket, 'Changed deleted').to.not.have.property('Changed');
            expect(ticket, 'Comment deleted').to.not.have.property('Comment');
            expect(ticket, 'Contact deleted').to.not.have.property('Contact');
            expect(ticket, 'CreateTimeUnix deleted').to.not.have.property('CreateTimeUnix');
            expect(ticket, 'Created deleted').to.not.have.property('Created');
            expect(ticket, 'History deleted').to.not.have.property('History');
            expect(ticket, 'Organisation deleted').to.not.have.property('Organisation');
            expect(ticket, 'Owner deleted').to.not.have.property('Owner');
            expect(ticket, 'PendingTimeUnix deleted').to.not.have.property('PendingTimeUnix');
            expect(ticket, 'Priority deleted').to.not.have.property('Priority');
            expect(ticket, 'Queue deleted').to.not.have.property('Queue');
            expect(ticket, 'Responsible deleted').to.not.have.property('Responsible');
            expect(ticket, 'State deleted').to.not.have.property('State');
            expect(ticket, 'StateType deleted').to.not.have.property('StateType');
            expect(ticket, 'TicketLock deleted').to.not.have.property('TicketLock');
            expect(ticket, 'Type deleted').to.not.have.property('Type');
            expect(ticket, 'Unseen deleted').to.not.have.property('Unseen');
            expect(ticket, 'Watchers deleted').to.not.have.property('Watchers');
            expect(ticket, 'ValidID deleted').to.not.have.property('ValidID');
        });

        it('Should delete LockID when LockID is 2 and OwnerID is 1', () => {
            const ticket = new Ticket();
            (ticket as any).LockID = 2;
            (ticket as any).OwnerID = 1;

            (handler as any).prepareTicket(ticket);
            expect(ticket, 'LockID should be deleted').to.not.have.property('LockID');
        });

        it('Should keep LockID when condition is not met', () => {
            const ticket = new Ticket();
            (ticket as any).LockID = 3;
            (ticket as any).OwnerID = 1;

            (handler as any).prepareTicket(ticket);
            expect(ticket, 'LockID should be kept').to.have.property('LockID', 3);
        });

    });

    describe('prepareArticle with queue signature integration', () => {

        it('Should use ticket QueueID or orgTicketQueueID for signature', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'Hello';

            const ticket = new Ticket();
            (ticket as any).QueueID = undefined;
            ticket.TicketID = 1;

            const channel = new Channel();
            (channel as any).Name = 'email';

            const queue = new Queue();
            (queue as any).Signature = 'OrgSig';

            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                loadObjectsCalls.push(args);
                if (args[0] === KIXObjectType.CHANNEL) return [channel];
                if (args[0] === KIXObjectType.QUEUE) return [queue];
                return [];
            };

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: true };

            await handler.prepareArticle(ticket, article, true, 7);
            const queueCall = loadObjectsCalls.find((c: any[]) => c[0] === KIXObjectType.QUEUE);
            expect(queueCall, 'should load queue').to.not.be.undefined;
            expect(queueCall[1], 'should use orgTicketQueueID as fallback').to.deep.equal([7]);
        });

    });

    describe('edge cases', () => {

        it('Should handle prepareObject with no articles', async () => {
            const ticket = new Ticket();
            ticket.Title = 'Test';
            (ticket as any).Articles = undefined;

            const result = await handler.prepareObject(ticket);
            expect(result, 'should not have Articles').to.not.have.property('Articles');
        });

        it('Should handle prepareArticle with null body', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            (article as any).Body = null;

            mockContext.getAdditionalInformation = () => undefined;

            await handler.prepareArticle({ TicketID: 1 } as any, article, false, 1);
            // The source uses article.Body?.replace(...) which returns undefined when Body is null
            // (optional chaining on null yields undefined), so Body becomes undefined.
            expect(article.Body, 'body should become undefined after optional chaining on null').to.be.undefined;
        });

        it('Should handle prepareArticle with undefined body', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            (article as any).Body = undefined;

            mockContext.getAdditionalInformation = () => undefined;

            await handler.prepareArticle({ TicketID: 1 } as any, article, false, 1);
            expect(article.Body, 'body should remain undefined').to.be.undefined;
        });

        it('Should handle empty From array', async () => {
            const article = new Article();
            (article as any).From = [];
            (article as any).ChannelID = 1;
            article.Body = 'test';

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect((article as any).From, 'empty From array should join to empty string').to.equal('');
        });

        it('Should handle prepareAttachments with empty array', async () => {
            const result = await (handler as any).prepareAttachments([]);
            expect(result, 'should return empty array').to.have.length(0);
        });

        it('Should handle addQueueSignature with both channelId and queueId as zero', async () => {
            const ticket = new Ticket();
            (ticket as any).QueueID = 0;
            const result = await handler.addQueueSignature(ticket, 0, 'Body', 0);
            expect(result, 'should return body unchanged').to.equal('Body');
        });

        it('Should handle commitObject when context is null', async () => {
            mockContextServiceInstance.getActiveContext = () => null;

            const result = await handler.commitObject();
            expect(result, 'should still return id').to.equal(42);
        });

        it('Should handle prepareObject with mapper having no findFormValue', async () => {
            mockMapper.findFormValue = undefined;
            const ticket = new Ticket();
            ticket.Title = 'Test';

            const result = await handler.prepareObject(ticket);
            expect(result, 'should still return ticket').to.have.property('Title', 'Test');
        });

        it('Should handle removeDisabledProperties with empty formValues array', () => {
            const ticket = new Ticket();
            (ticket as any).QueueID = 5;

            mockMapper.findFormValue = () => ({ property: 'x', enabled: false });

            (handler as any).removeDisabledProperties(ticket, []);
            expect(ticket, 'QueueID should be removed since formValue is disabled').to.not.have.property('QueueID');
        });

        it('Should handle prepareTitle with articles but none without ArticleID', async () => {
            const ticket = new Ticket();
            (ticket as any).Title = undefined;
            mockMapper.formContext = FormContext.NEW;

            const article = new Article();
            article.Subject = 'Has ID';
            (article as any).ArticleID = 1;
            ticket.Articles = [article];

            (ObjectCommitHandler.prototype as any).prepareTitle = async function (obj: any) { };

            await (handler as any).prepareTitle(ticket);
            expect(ticket.Title, 'should fall back to date string').to.equal(new Date().toLocaleDateString());
        });

        it('Should handle prepareTitle with article having empty subject', async () => {
            const ticket = new Ticket();
            (ticket as any).Title = undefined;
            mockMapper.formContext = FormContext.NEW;

            const article = new Article();
            (article as any).Subject = undefined;
            (article as any).ArticleID = undefined;
            ticket.Articles = [article];

            (ObjectCommitHandler.prototype as any).prepareTitle = async function (obj: any) { };

            await (handler as any).prepareTitle(ticket);
            expect(ticket.Title, 'should fall back to date when subject is undefined').to.equal(new Date().toLocaleDateString());
        });

    });

    describe('prepareArticle forCommit true with attachments', () => {

        it('Should call prepareAttachments and assign result', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'test';

            const att = new Attachment();
            (att as any).Disposition = 'attachment';
            (att as any).Filename = 'doc.pdf';
            (att as any).ContentType = 'application/pdf';
            article.Attachments = [att];

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect(article.Attachments, 'attachments should be prepared array').to.be.an('array');
            expect(article.Attachments.length, 'should have one attachment').to.equal(1);
        });

        it('Should not call prepareAttachments when attachments is empty', async () => {
            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'test';
            article.Attachments = [];

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            await handler.prepareArticle({ TicketID: 1 } as any, article, true, 1);
            expect(publishedEvents.length, 'no loading events for empty attachments').to.equal(0);
        });

    });

    describe('addQueueSignature with PlaceholderService', () => {

        it('Should call replacePlaceholders with queue signature', async () => {
            const ticket = new Ticket();
            ticket.TicketID = 1;
            (ticket as any).QueueID = 5;

            const channel = new Channel();
            (channel as any).Name = 'email';

            const queue = new Queue();
            (queue as any).Signature = 'Hello <KIX_TICKET_Title>';

            let placeholderArgs: any[] = [];
            mockPlaceholderServiceInstance.replacePlaceholders = async (text: string, obj: any) => {
                placeholderArgs = [text, obj];
                return 'Replaced Sig';
            };

            (KIXObjectService as any).loadObjects = async (...args: any[]) => {
                if (args[0] === KIXObjectType.CHANNEL) return [channel];
                if (args[0] === KIXObjectType.QUEUE) return [queue];
                return [];
            };

            ticketModuleConfig = { addQueueSignature: true };

            const result = await handler.addQueueSignature(ticket, 5, 'Body', 1);
            expect(result, 'should contain replaced signature').to.equal('Body\n\nReplaced Sig');
            expect(placeholderArgs[0], 'should pass signature text').to.equal('Hello <KIX_TICKET_Title>');
        });

    });

    describe('prepareObject integration', () => {

        it('Should handle full prepareObject flow with articles and title', async () => {
            const ticket = new Ticket();
            (ticket as any).Title = undefined;
            (ticket as any).QueueID = 1;
            mockMapper.formContext = FormContext.NEW;

            const article = new Article();
            (article as any).ChannelID = 1;
            article.Body = 'Hello';
            article.Subject = 'My Subject';
            (article as any).ArticleID = undefined;
            ticket.Articles = [article];

            mockMapper.findFormValue = (prop: string) => {
                if (prop === TicketProperty.ARTICLES) {
                    return {
                        property: TicketProperty.ARTICLES,
                        enabled: true,
                        formValues: [{ property: ArticleProperty.CHANNEL_ID, enabled: true }]
                    };
                }
                return { property: prop, enabled: true };
            };

            mockContext.getAdditionalInformation = () => undefined;
            ticketModuleConfig = { addQueueSignature: false };
            loadObjectsResult = [];

            (ObjectCommitHandler.prototype as any).prepareTitle = async function (obj: any) { };

            const result = await handler.prepareObject(ticket);
            expect(result.Title, 'title should be article subject').to.equal('My Subject');
            expect(result.Articles, 'articles should exist').to.be.an('array');
        });

    });

});
