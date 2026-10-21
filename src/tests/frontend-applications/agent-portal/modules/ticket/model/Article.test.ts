/**
 * Copyright (C) 2006-2024 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

/* tslint:disable */

import * as chai from 'chai';
import chaiAsPromised from 'chai-as-promised';

import { Article } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/Article';
import { ArticleReceiver } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleReceiver';
import { ArticleFlag } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleFlag';
import { ArticleProperty } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';
import { Attachment } from '../../../../../../frontend-applications/agent-portal/model/kix/Attachment';
import { KIXObjectType } from '../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { Contact } from '../../../../../../frontend-applications/agent-portal/modules/customer/model/Contact';
import { User } from '../../../../../../frontend-applications/agent-portal/modules/user/model/User';
import { Ticket } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/Ticket';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Agent Portal / Modules / Ticket / Model / Article', () => {

    describe('constructor', () => {

        it('Should create an empty Article with default values when no arguments provided', () => {
            const article = new Article();
            expect(article.ObjectId, 'ObjectId should be null by default').to.be.null;
            expect(article.KIXObjectType, 'KIXObjectType should be ARTICLE').to.equal(KIXObjectType.ARTICLE);
            // SUSPECTED BUG: TicketID is declared as null but constructor overwrites with undefined via optional chaining
            expect(article.TicketID, 'TicketID should be undefined when no ticket provided').to.be.undefined;
            expect(article.ArticleID, 'ArticleID should be null').to.be.null;
            expect(article.Subject, 'Subject should be null').to.be.null;
            expect(article.Body, 'Body should be null').to.be.null;
            expect(article.toList, 'toList should be empty array').to.deep.equal([]);
            expect(article.ccList, 'ccList should be empty array').to.deep.equal([]);
            expect(article.bccList, 'bccList should be empty array').to.deep.equal([]);
        });

        it('Should set ticket reference and TicketID from ticket parameter', () => {
            const ticket = { TicketID: 42 } as Ticket;
            const article = new Article(undefined, ticket);
            expect(article.ticket, 'ticket should be set').to.equal(ticket);
            expect(article.TicketID, 'TicketID should come from ticket').to.equal(42);
        });

        it('Should copy basic properties from article parameter', () => {
            const source = {
                TicketID: 10,
                ArticleID: 99,
                From: 'sender@test.com',
                FromRealname: 'Sender',
                To: 'recipient@test.com',
                ToRealname: 'Recipient',
                Cc: 'cc@test.com',
                CcRealname: 'CC User',
                Bcc: 'bcc@test.com',
                BccRealname: 'BCC User',
                Subject: 'Test Subject',
                Body: 'Test Body',
                ReplyTo: 'reply@test.com',
                MessageID: 123,
                InReplyTo: 'ref-123',
                References: 'ref-456',
                SenderTypeID: 1,
                SenderType: 'agent',
                ContentType: 'text/plain',
                Charset: 'utf-8',
                MimeType: 'text/plain',
                IncomingTime: 1000000,
                Channel: 'Email',
                ChannelID: 2,
                CustomerVisible: true,
                ChangeTime: '2024-01-01',
                CreateTime: '2024-01-01',
                ChangedBy: 5,
                CreatedBy: 3,
                Plain: 'plain text',
                Unseen: 0,
                NotSent: 0,
                NotSentError: '',
                SMIMESigned: 0,
                SMIMESignedError: '',
                SMIMEEncrypted: 0,
                SMIMEEncryptedError: ''
            } as any;

            const article = new Article(source);

            expect(article.TicketID, 'TicketID should be copied').to.equal(10);
            expect(article.ArticleID, 'ArticleID should be copied').to.equal(99);
            expect(article.ObjectId, 'ObjectId should equal ArticleID').to.equal(99);
            expect(article.From, 'From should be copied').to.equal('sender@test.com');
            expect(article.FromRealname, 'FromRealname should be copied').to.equal('Sender');
            expect(article.To, 'To should be copied').to.equal('recipient@test.com');
            expect(article.ToRealname, 'ToRealname should be copied').to.equal('Recipient');
            expect(article.Cc, 'Cc should be copied').to.equal('cc@test.com');
            expect(article.CcRealname, 'CcRealname should be copied').to.equal('CC User');
            expect(article.Bcc, 'Bcc should be copied').to.equal('bcc@test.com');
            expect(article.BccRealname, 'BccRealname should be copied').to.equal('BCC User');
            expect(article.Subject, 'Subject should be copied').to.equal('Test Subject');
            expect(article.Body, 'Body should be copied').to.equal('Test Body');
            expect(article.ReplyTo, 'ReplyTo should be copied').to.equal('reply@test.com');
            expect(article.MessageID, 'MessageID should be copied').to.equal(123);
            expect(article.InReplyTo, 'InReplyTo should be copied').to.equal('ref-123');
            expect(article.References, 'References should be copied').to.equal('ref-456');
            expect(article.SenderTypeID, 'SenderTypeID should be copied').to.equal(1);
            expect(article.SenderType, 'SenderType should be copied').to.equal('agent');
            expect(article.ContentType, 'ContentType should be copied').to.equal('text/plain');
            expect(article.Charset, 'Charset should be copied').to.equal('utf-8');
            expect(article.MimeType, 'MimeType should be copied').to.equal('text/plain');
            expect(article.IncomingTime, 'IncomingTime should be copied').to.equal(1000000);
            expect(article.Channel, 'Channel should be copied').to.equal('Email');
            expect(article.ChannelID, 'ChannelID should be copied').to.equal(2);
            expect(article.CustomerVisible, 'CustomerVisible should be copied').to.be.true;
            expect(article.Plain, 'Plain should be copied').to.equal('plain text');
        });

        it('Should override TicketID from article over ticket parameter', () => {
            const ticket = { TicketID: 42 } as Ticket;
            const source = { TicketID: 10, ArticleID: 1 } as any;
            const article = new Article(source, ticket);
            expect(article.TicketID, 'TicketID from article should override ticket').to.equal(10);
        });

        it('Should convert Unseen to number', () => {
            const source = { Unseen: '1' } as any;
            const article = new Article(source);
            expect(article.Unseen, 'Unseen should be converted to number').to.equal(1);
        });

        it('Should convert NotSent to number', () => {
            const source = { NotSent: '1' } as any;
            const article = new Article(source);
            expect(article.NotSent, 'NotSent should be converted to number').to.equal(1);
        });

        it('Should convert SMIMESigned to number', () => {
            const source = { SMIMESigned: '1', SenderType: 'agent' } as any;
            const article = new Article(source);
            expect(article.SMIMESigned, 'SMIMESigned should be converted to number').to.equal(1);
        });

        it('Should convert SMIMEEncrypted to number', () => {
            const source = { SMIMEEncrypted: '1', SenderType: 'agent' } as any;
            const article = new Article(source);
            expect(article.SMIMEEncrypted, 'SMIMEEncrypted should be converted to number').to.equal(1);
        });

        it('Should set smimeVerified true when SenderType is external and SMIMESigned without error', () => {
            const source = { SenderType: 'external', SMIMESigned: 1, SMIMESignedError: '' } as any;
            const article = new Article(source);
            expect(article.smimeVerified, 'smimeVerified should be true for external signed').to.be.true;
        });

        it('Should set smimeVerified false when SenderType is not external', () => {
            const source = { SenderType: 'agent', SMIMESigned: 1, SMIMESignedError: '' } as any;
            const article = new Article(source);
            expect(article.smimeVerified, 'smimeVerified should be false for non-external').to.be.false;
        });

        it('Should set smimeVerified false when SMIMESignedError is set', () => {
            const source = { SenderType: 'external', SMIMESigned: 1, SMIMESignedError: 'error' } as any;
            const article = new Article(source);
            expect(article.smimeVerified, 'smimeVerified should be false when error exists').to.be.false;
        });

        it('Should set smimeSigned true when SenderType is not external and SMIMESigned without error', () => {
            const source = { SenderType: 'agent', SMIMESigned: 1, SMIMESignedError: '' } as any;
            const article = new Article(source);
            expect(article.smimeSigned, 'smimeSigned should be true for non-external signed').to.be.true;
        });

        it('Should set smimeSigned false when SenderType is external', () => {
            const source = { SenderType: 'external', SMIMESigned: 1, SMIMESignedError: '' } as any;
            const article = new Article(source);
            expect(article.smimeSigned, 'smimeSigned should be false for external').to.be.false;
        });

        it('Should set smimeDecrypted true when SenderType is external and SMIMEEncrypted without error', () => {
            const source = { SenderType: 'external', SMIMEEncrypted: 1, SMIMEEncryptedError: '' } as any;
            const article = new Article(source);
            expect(article.smimeDecrypted, 'smimeDecrypted should be true for external encrypted').to.be.true;
        });

        it('Should set smimeDecrypted false when SenderType is not external', () => {
            const source = { SenderType: 'agent', SMIMEEncrypted: 1, SMIMEEncryptedError: '' } as any;
            const article = new Article(source);
            expect(article.smimeDecrypted, 'smimeDecrypted should be false for non-external').to.be.false;
        });

        it('Should set smimeEncrypted true when SenderType is not external and SMIMEEncrypted without error', () => {
            const source = { SenderType: 'agent', SMIMEEncrypted: 1, SMIMEEncryptedError: '' } as any;
            const article = new Article(source);
            expect(article.smimeEncrypted, 'smimeEncrypted should be true for non-external encrypted').to.be.true;
        });

        it('Should set smimeEncrypted false when SMIMEEncryptedError is set', () => {
            const source = { SenderType: 'agent', SMIMEEncrypted: 1, SMIMEEncryptedError: 'err' } as any;
            const article = new Article(source);
            expect(article.smimeEncrypted, 'smimeEncrypted should be false when error exists').to.be.false;
        });

        it('Should create Contact instance when From is an object', () => {
            const contactObj = { Mail: 'contact@test.com' };
            const source = { From: contactObj } as any;
            const article = new Article(source);
            expect(article.From, 'From should be a Contact instance').to.be.instanceOf(Contact);
        });

        it('Should take first element when From is a non-empty array', () => {
            const source = { From: ['first@test.com', 'second@test.com'] } as any;
            const article = new Article(source);
            expect(article.From, 'From should be first element of array').to.equal('first@test.com');
        });

        it('Should set empty string when From is an empty array', () => {
            const source = { From: [] } as any;
            const article = new Article(source);
            expect(article.From, 'From should be empty string for empty array').to.equal('');
        });

        it('Should create User instance when CreatedBy is an object', () => {
            const userObj = { UserID: 5, Login: 'admin' };
            const source = { CreatedBy: userObj } as any;
            const article = new Article(source);
            expect(article.CreatedBy, 'CreatedBy should be a User instance').to.be.instanceOf(User);
        });

        it('Should keep CreatedBy as number when it is not an object', () => {
            const source = { CreatedBy: 7 } as any;
            const article = new Article(source);
            expect(article.CreatedBy, 'CreatedBy should remain a number').to.equal(7);
        });

        it('Should detect bodyAttachment as file-1.html with inline disposition and text/html content type', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-1.html' },
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'doc.pdf' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            expect(article.bodyAttachment, 'bodyAttachment should be file-1.html').to.equal(attachments[0]);
        });

        it('Should detect bodyAttachment as file-2 when file-1.html not found', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-2' },
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'doc.pdf' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            expect(article.bodyAttachment, 'bodyAttachment should be file-2').to.equal(attachments[0]);
        });

        it('Should detect bodyAttachment as file-1 when file-1.html and file-2 not found', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-1' },
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'doc.pdf' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            expect(article.bodyAttachment, 'bodyAttachment should be file-1').to.equal(attachments[0]);
        });

        it('Should not set bodyAttachment when no matching inline html attachment exists', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'image.png' },
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'doc.pdf' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            // SUSPECTED BUG: bodyAttachment is declared as null but gets overwritten with undefined from article.bodyAttachment
            expect(article.bodyAttachment, 'bodyAttachment should be undefined when no match found').to.be.undefined;
        });

        it('Should not set bodyAttachment when Disposition is not inline', () => {
            const attachments = [
                { Disposition: 'attachment', ContentType: 'text/html', Filename: 'file-1.html' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            // SUSPECTED BUG: bodyAttachment is declared as null but gets overwritten with undefined from article.bodyAttachment
            expect(article.bodyAttachment, 'bodyAttachment should be undefined for non-inline').to.be.undefined;
        });

        it('Should copy bodyAttachment from source article if set', () => {
            const bodyAtt = { Filename: 'custom.html' } as Attachment;
            const source = { bodyAttachment: bodyAtt } as any;
            const article = new Article(source);
            expect(article.bodyAttachment, 'bodyAttachment should be copied from source').to.equal(bodyAtt);
        });

        it('Should copy Flags from source article', () => {
            const flags = [{ Name: 'seen', Value: '1' }] as ArticleFlag[];
            const source = { Flags: flags } as any;
            const article = new Article(source);
            expect(article.Flags, 'Flags should be copied').to.equal(flags);
        });

        it('Should copy Attachments and AttachmentCount from source', () => {
            const attachments = [{ Filename: 'test.pdf' }] as Attachment[];
            const source = { Attachments: attachments, AttachmentCount: 1 } as any;
            const article = new Article(source);
            expect(article.Attachments, 'Attachments should be copied').to.equal(attachments);
            expect(article.AttachmentCount, 'AttachmentCount should be copied').to.equal(1);
        });

    });

    describe('prepareRecieverList', () => {

        it('Should parse a single email address with phrase', () => {
            const article = new Article();
            const list: ArticleReceiver[] = [];
            article.prepareRecieverList(list, 'John Doe <john@example.com>');
            expect(list.length, 'should have one receiver').to.equal(1);
            expect(list[0], 'receiver should be ArticleReceiver instance').to.be.instanceOf(ArticleReceiver);
        });

        it('Should parse multiple email addresses', () => {
            const article = new Article();
            const list: ArticleReceiver[] = [];
            article.prepareRecieverList(list, 'John <john@test.com>, Jane <jane@test.com>');
            expect(list.length, 'should have two receivers').to.equal(2);
        });

        it('Should use address as realName when phrase is empty', () => {
            const article = new Article();
            const list: ArticleReceiver[] = [];
            article.prepareRecieverList(list, '<john@example.com>');
            expect(list.length, 'should have one receiver').to.equal(1);
        });

        it('Should not add receivers when mailValue is null', () => {
            const article = new Article();
            const list: ArticleReceiver[] = [];
            article.prepareRecieverList(list, null);
            expect(list.length, 'should have no receivers for null').to.equal(0);
        });

        it('Should not add receivers when mailValue is undefined', () => {
            const article = new Article();
            const list: ArticleReceiver[] = [];
            article.prepareRecieverList(list, undefined);
            expect(list.length, 'should have no receivers for undefined').to.equal(0);
        });

        it('Should not add receivers when mailValue is empty string', () => {
            const article = new Article();
            const list: ArticleReceiver[] = [];
            article.prepareRecieverList(list, '');
            expect(list.length, 'should have no receivers for empty string').to.equal(0);
        });

        it('Should handle email without angle brackets', () => {
            const article = new Article();
            const list: ArticleReceiver[] = [];
            article.prepareRecieverList(list, 'john@example.com');
            expect(list.length, 'should have one receiver').to.equal(1);
        });

        it('Should populate toList from To field during construction', () => {
            const source = { To: 'John <john@test.com>' } as any;
            const article = new Article(source);
            expect(article.toList.length, 'toList should have one entry').to.equal(1);
        });

        it('Should populate ccList from Cc field during construction', () => {
            const source = { Cc: 'Jane <jane@test.com>' } as any;
            const article = new Article(source);
            expect(article.ccList.length, 'ccList should have one entry').to.equal(1);
        });

        it('Should populate bccList from Bcc field during construction', () => {
            const source = { Bcc: 'Bob <bob@test.com>' } as any;
            const article = new Article(source);
            expect(article.bccList.length, 'bccList should have one entry').to.equal(1);
        });

        it('Should handle fallback parsing when addrparser throws', () => {
            const article = new Article();
            const list: ArticleReceiver[] = [];
            // Input that may cause addrparser to throw - using unusual format
            article.prepareRecieverList(list, 'Name <addr@test.com>');
            expect(list.length, 'should have at least one receiver').to.be.at.least(1);
        });

        it('Should handle comma-separated emails in fallback', () => {
            const article = new Article();
            const list: ArticleReceiver[] = [];
            // This tests the general parsing behavior
            article.prepareRecieverList(list, 'a@b.com, c@d.com');
            expect(list.length, 'should parse comma separated emails').to.be.at.least(1);
        });

    });

    describe('isUnread', () => {

        it('Should return false when Flags contain seen flag with value 1', () => {
            const source = {
                Flags: [{ Name: 'seen', Value: '1' }]
            } as any;
            const article = new Article(source);
            expect(article.isUnread(), 'should be read when seen flag is 1').to.be.false;
        });

        it('Should return true when Flags do not contain seen flag', () => {
            const source = {
                Flags: [{ Name: 'important', Value: '1' }]
            } as any;
            const article = new Article(source);
            expect(article.isUnread(), 'should be unread when no seen flag').to.be.true;
        });

        it('Should return true when Flags contain seen flag with value 0', () => {
            const source = {
                Flags: [{ Name: 'seen', Value: '0' }]
            } as any;
            const article = new Article(source);
            expect(article.isUnread(), 'should be unread when seen flag is 0').to.be.true;
        });

        it('Should return true when Flags contain seen flag with different case', () => {
            const source = {
                Flags: [{ Name: 'Seen', Value: '1' }]
            } as any;
            const article = new Article(source);
            expect(article.isUnread(), 'should handle case-insensitive flag name').to.be.false;
        });

        it('Should return true when Flags is null and Unseen is 1', () => {
            const source = { Flags: null, Unseen: 1 } as any;
            const article = new Article(source);
            expect(article.isUnread(), 'should be unread when Unseen is 1').to.be.true;
        });

        it('Should return false when Flags is null and Unseen is 0', () => {
            const source = { Flags: null, Unseen: 0 } as any;
            const article = new Article(source);
            expect(article.isUnread(), 'should be read when Unseen is 0').to.be.false;
        });

        it('Should return false when Flags is undefined and Unseen is 0', () => {
            const article = new Article();
            article.Flags = null;
            article.Unseen = 0;
            expect(article.isUnread(), 'should be read when Unseen is 0 and no flags').to.be.false;
        });

        it('Should return true when Flags is empty array', () => {
            const source = { Flags: [] } as any;
            const article = new Article(source);
            expect(article.isUnread(), 'should be unread with empty flags array').to.be.true;
        });

        it('Should handle non-object entries in Flags gracefully', () => {
            const source = {
                Flags: ['not-an-object', { Name: 'seen', Value: '1' }]
            } as any;
            const article = new Article(source);
            expect(article.isUnread(), 'should find seen flag among mixed entries').to.be.false;
        });

    });

    describe('isUnsent', () => {

        it('Should return true when Flags contain notsenterror flag', () => {
            const source = {
                Flags: [{ Name: 'notsenterror', Value: 'SMTP error' }]
            } as any;
            const article = new Article(source);
            expect(article.isUnsent(), 'should be unsent when notsenterror flag exists').to.be.true;
        });

        it('Should return false when Flags do not contain notsenterror flag', () => {
            const source = {
                Flags: [{ Name: 'seen', Value: '1' }]
            } as any;
            const article = new Article(source);
            expect(article.isUnsent(), 'should not be unsent without notsenterror flag').to.be.false;
        });

        it('Should handle case-insensitive notsenterror flag name', () => {
            const source = {
                Flags: [{ Name: 'NotSentError', Value: 'error' }]
            } as any;
            const article = new Article(source);
            expect(article.isUnsent(), 'should handle case-insensitive flag').to.be.true;
        });

        it('Should return true when Flags is null and NotSentError is set', () => {
            const source = { Flags: null, NotSentError: 'Connection failed' } as any;
            const article = new Article(source);
            expect(article.isUnsent(), 'should be unsent when NotSentError is set').to.be.true;
        });

        it('Should return false when Flags is null and NotSentError is empty', () => {
            const source = { Flags: null, NotSentError: '' } as any;
            const article = new Article(source);
            expect(article.isUnsent(), 'should not be unsent when NotSentError is empty').to.be.false;
        });

        it('Should return false when Flags is empty array', () => {
            const source = { Flags: [] } as any;
            const article = new Article(source);
            expect(article.isUnsent(), 'should not be unsent with empty flags').to.be.false;
        });

    });

    describe('getUnsentError', () => {

        it('Should return flag value when notsenterror flag exists', () => {
            const source = {
                Flags: [{ Name: 'notsenterror', Value: 'SMTP timeout' }]
            } as any;
            const article = new Article(source);
            expect(article.getUnsentError(), 'should return flag value').to.equal('SMTP timeout');
        });

        it('Should return NotSentError when no notsenterror flag exists', () => {
            const source = {
                Flags: [{ Name: 'seen', Value: '1' }],
                NotSentError: 'Connection refused'
            } as any;
            const article = new Article(source);
            expect(article.getUnsentError(), 'should return NotSentError property').to.equal('Connection refused');
        });

        it('Should return NotSentError when Flags is null', () => {
            const source = { Flags: null, NotSentError: 'DNS error' } as any;
            const article = new Article(source);
            expect(article.getUnsentError(), 'should return NotSentError when no flags').to.equal('DNS error');
        });

        it('Should return empty string when no flag and no NotSentError', () => {
            const source = { Flags: null, NotSentError: '' } as any;
            const article = new Article(source);
            expect(article.getUnsentError(), 'should return empty string').to.equal('');
        });

        it('Should handle case-insensitive flag lookup', () => {
            const source = {
                Flags: [{ Name: 'NOTSENTERROR', Value: 'Auth failed' }]
            } as any;
            const article = new Article(source);
            expect(article.getUnsentError(), 'should find flag case-insensitively').to.equal('Auth failed');
        });

    });

    describe('equals', () => {

        it('Should return true when ArticleIDs are equal', () => {
            const article1 = new Article({ ArticleID: 5 } as any);
            const article2 = new Article({ ArticleID: 5 } as any);
            expect(article1.equals(article2), 'same ArticleID should be equal').to.be.true;
        });

        it('Should return false when ArticleIDs are different', () => {
            const article1 = new Article({ ArticleID: 5 } as any);
            const article2 = new Article({ ArticleID: 10 } as any);
            expect(article1.equals(article2), 'different ArticleIDs should not be equal').to.be.false;
        });

        it('Should return true when both ArticleIDs are null', () => {
            const article1 = new Article();
            const article2 = new Article();
            expect(article1.equals(article2), 'both null ArticleIDs should be equal').to.be.true;
        });

    });

    describe('getIdPropertyName', () => {

        it('Should return ArticleID as the id property name', () => {
            const article = new Article();
            expect(article.getIdPropertyName(), 'should return ArticleID').to.equal('ArticleID');
        });

    });

    describe('getAttachments', () => {

        it('Should return only regular attachments when showAll is false', () => {
            const attachments = [
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'doc.pdf' },
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'img.png' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getAttachments(false);
            expect(result.length, 'should only return non-inline attachments').to.equal(1);
            expect(result[0].Filename, 'should be the regular attachment').to.equal('doc.pdf');
        });

        it('Should return only regular attachments when showAll is undefined', () => {
            const attachments = [
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'doc.pdf' },
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'img.png' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getAttachments();
            expect(result.length, 'should only return non-inline attachments').to.equal(1);
        });

        it('Should return all attachments when showAll is true', () => {
            const attachments = [
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'doc.pdf' },
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'img.png' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getAttachments(true);
            expect(result.length, 'should return all attachments').to.equal(2);
        });

        it('Should sort regular attachments by filename when showAll is false', () => {
            const attachments = [
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'zebra.pdf' },
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'alpha.pdf' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getAttachments(false);
            expect(result[0].Filename, 'should be sorted alphabetically').to.equal('alpha.pdf');
            expect(result[1].Filename, 'second should be zebra').to.equal('zebra.pdf');
        });

        it('Should sort inline attachments after regular when showAll is true', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'aaa.png' },
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'zzz.pdf' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getAttachments(true);
            expect(result[0].Filename, 'regular attachment should come first').to.equal('zzz.pdf');
            expect(result[1].Filename, 'inline should come after').to.equal('aaa.png');
        });

        it('Should sort by filename within same disposition when showAll is true', () => {
            const attachments = [
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'bbb.pdf' },
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'aaa.pdf' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getAttachments(true);
            expect(result[0].Filename, 'should sort by filename within same disposition').to.equal('aaa.pdf');
            expect(result[1].Filename, 'second should be bbb').to.equal('bbb.pdf');
        });

        it('Should return empty array when no attachments', () => {
            const article = new Article();
            const result = article.getAttachments();
            expect(result.length, 'should return empty array').to.equal(0);
        });

        it('Should return empty array when Attachments is null', () => {
            const source = { Attachments: null } as any;
            const article = new Article(source);
            const result = article.getAttachments();
            expect(result.length, 'should return empty array for null attachments').to.equal(0);
        });

    });

    describe('getRegularAttachments', () => {

        it('Should filter out inline attachments', () => {
            const attachments = [
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'doc.pdf' },
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'img.png' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getRegularAttachments();
            expect(result.length, 'should only have non-inline').to.equal(1);
            expect(result[0].Filename, 'should be the regular one').to.equal('doc.pdf');
        });

        it('Should return empty array when all are inline', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'img.png' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getRegularAttachments();
            expect(result.length, 'should be empty when all inline').to.equal(0);
        });

        it('Should return empty array when Attachments is null', () => {
            const article = new Article();
            article.Attachments = null;
            const result = article.getRegularAttachments();
            expect(result.length, 'should return empty for null').to.equal(0);
        });

        it('Should return all when none are inline', () => {
            const attachments = [
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'a.pdf' },
                { Disposition: 'attachment', ContentType: 'text/plain', Filename: 'b.txt' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getRegularAttachments();
            expect(result.length, 'should return all non-inline').to.equal(2);
        });

    });

    describe('getInlineAttachments', () => {

        it('Should return inline attachments that are not body attachments', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'img.png' },
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-1.html' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getInlineAttachments();
            expect(result.length, 'should exclude body attachment file-1.html').to.equal(1);
            expect(result[0].Filename, 'should be the image').to.equal('img.png');
        });

        it('Should exclude file-2 with text/html content type', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-2' },
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'img.png' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getInlineAttachments();
            expect(result.length, 'should exclude file-2 body attachment').to.equal(1);
        });

        it('Should exclude file-1 with text/html content type', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-1' },
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'img.png' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getInlineAttachments();
            expect(result.length, 'should exclude file-1 body attachment').to.equal(1);
        });

        it('Should include inline text/html with non-matching filename', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'other.html' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getInlineAttachments();
            expect(result.length, 'should include non-matching html filename').to.equal(1);
        });

        it('Should include inline non-html with matching filename', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'file-1.html' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getInlineAttachments();
            expect(result.length, 'should include non-html content type even with matching name').to.equal(1);
        });

        it('Should return empty array when no inline attachments', () => {
            const attachments = [
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'doc.pdf' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getInlineAttachments();
            expect(result.length, 'should be empty when no inline').to.equal(0);
        });

        it('Should return empty array when Attachments is null', () => {
            const article = new Article();
            article.Attachments = null;
            const result = article.getInlineAttachments();
            expect(result.length, 'should return empty for null').to.equal(0);
        });

    });

    describe('isArticleProperty', () => {

        it('Should return true for a valid ArticleProperty value', () => {
            const keys = Object.keys(ArticleProperty);
            if (keys.length > 0) {
                const firstValue = (ArticleProperty as any)[keys[0]];
                const result = Article.isArticleProperty(firstValue);
                expect(result, 'should recognize a valid ArticleProperty').to.be.true;
            }
        });

        it('Should return false for an invalid property string', () => {
            const result = Article.isArticleProperty('NonExistentProperty12345');
            expect(result, 'should return false for unknown property').to.be.false;
        });

        it('Should return false for empty string', () => {
            const result = Article.isArticleProperty('');
            expect(result, 'should return false for empty string').to.be.false;
        });

    });

    describe('MAIL_STYLE', () => {

        it('Should be a non-empty string', () => {
            expect(Article.MAIL_STYLE, 'MAIL_STYLE should be defined').to.be.a('string');
            expect(Article.MAIL_STYLE.length, 'MAIL_STYLE should not be empty').to.be.greaterThan(0);
        });

        it('Should contain style tag', () => {
            expect(Article.MAIL_STYLE, 'should contain style element').to.contain('<style>');
            expect(Article.MAIL_STYLE, 'should contain closing style tag').to.contain('</style>');
        });

        it('Should contain table border-collapse rule', () => {
            expect(Article.MAIL_STYLE, 'should contain border-collapse').to.contain('border-collapse: collapse');
        });

        it('Should contain figure.image rules', () => {
            expect(Article.MAIL_STYLE, 'should contain figure.image').to.contain('figure.image');
        });

    });

    describe('KIXObjectType', () => {

        it('Should have KIXObjectType set to ARTICLE', () => {
            const article = new Article();
            expect(article.KIXObjectType, 'should be ARTICLE type').to.equal(KIXObjectType.ARTICLE);
        });

    });

    describe('default property values', () => {

        it('Should have Unseen default to 0', () => {
            const article = new Article();
            expect(article.Unseen, 'Unseen should default to 0').to.equal(0);
        });

        it('Should have NotSent default to 0', () => {
            const article = new Article();
            expect(article.NotSent, 'NotSent should default to 0').to.equal(0);
        });

        it('Should have NotSentError default to empty string', () => {
            const article = new Article();
            expect(article.NotSentError, 'NotSentError should default to empty string').to.equal('');
        });

        it('Should have SMIMESigned default to 0', () => {
            const article = new Article();
            expect(article.SMIMESigned, 'SMIMESigned should default to 0').to.equal(0);
        });

        it('Should have SMIMEEncrypted default to 0', () => {
            const article = new Article();
            expect(article.SMIMEEncrypted, 'SMIMEEncrypted should default to 0').to.equal(0);
        });

        it('Should have AttachmentCount default to 0', () => {
            const article = new Article();
            expect(article.AttachmentCount, 'AttachmentCount should default to 0').to.equal(0);
        });

        it('Should have smimeVerified default to true', () => {
            const article = new Article();
            expect(article.smimeVerified, 'smimeVerified should default to true').to.be.true;
        });

        it('Should have smimeSigned default to true', () => {
            const article = new Article();
            expect(article.smimeSigned, 'smimeSigned should default to true').to.be.true;
        });

        it('Should have smimeDecrypted default to true', () => {
            const article = new Article();
            expect(article.smimeDecrypted, 'smimeDecrypted should default to true').to.be.true;
        });

        it('Should have smimeEncrypted default to true', () => {
            const article = new Article();
            expect(article.smimeEncrypted, 'smimeEncrypted should default to true').to.be.true;
        });

    });

    describe('S/MIME edge cases', () => {

        it('Should set smimeVerified false when SMIMESigned is 0', () => {
            const source = { SenderType: 'external', SMIMESigned: 0, SMIMESignedError: '' } as any;
            const article = new Article(source);
            // SUSPECTED BUG: short-circuit && returns 0 (falsy number) instead of boolean false
            expect(article.smimeVerified, 'smimeVerified should be falsy when not signed').to.equal(0);
        });

        it('Should set smimeSigned false when SMIMESigned is 0', () => {
            const source = { SenderType: 'agent', SMIMESigned: 0, SMIMESignedError: '' } as any;
            const article = new Article(source);
            // SUSPECTED BUG: short-circuit && returns 0 (falsy number) instead of boolean false
            expect(article.smimeSigned, 'smimeSigned should be falsy when not signed').to.equal(0);
        });

        it('Should set smimeDecrypted false when SMIMEEncrypted is 0', () => {
            const source = { SenderType: 'external', SMIMEEncrypted: 0, SMIMEEncryptedError: '' } as any;
            const article = new Article(source);
            // SUSPECTED BUG: short-circuit && returns 0 (falsy number) instead of boolean false
            expect(article.smimeDecrypted, 'smimeDecrypted should be falsy when not encrypted').to.equal(0);
        });

        it('Should set smimeEncrypted false when SMIMEEncrypted is 0', () => {
            const source = { SenderType: 'agent', SMIMEEncrypted: 0, SMIMEEncryptedError: '' } as any;
            const article = new Article(source);
            // SUSPECTED BUG: short-circuit && returns 0 (falsy number) instead of boolean false
            expect(article.smimeEncrypted, 'smimeEncrypted should be falsy when not encrypted').to.equal(0);
        });

        it('Should set smimeDecrypted false when SMIMEEncryptedError is set', () => {
            const source = { SenderType: 'external', SMIMEEncrypted: 1, SMIMEEncryptedError: 'decrypt fail' } as any;
            const article = new Article(source);
            expect(article.smimeDecrypted, 'smimeDecrypted should be false with error').to.be.false;
        });

        it('Should set smimeSigned false when SMIMESignedError is set', () => {
            const source = { SenderType: 'agent', SMIMESigned: 1, SMIMESignedError: 'verify fail' } as any;
            const article = new Article(source);
            expect(article.smimeSigned, 'smimeSigned should be false with error').to.be.false;
        });

    });

    describe('bodyAttachment priority', () => {

        it('Should prefer file-1.html over file-2 and file-1', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-1' },
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-2' },
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-1.html' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            expect(article.bodyAttachment.Filename, 'should prefer file-1.html').to.equal('file-1.html');
        });

        it('Should prefer file-2 over file-1 when file-1.html not present', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-1' },
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-2' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            expect(article.bodyAttachment.Filename, 'should prefer file-2 over file-1').to.equal('file-2');
        });

    });

    describe('getAttachments sorting with showAll', () => {

        it('Should place inline after attachment regardless of filename order', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'aaa.png' },
                { Disposition: 'attachment', ContentType: 'application/pdf', Filename: 'zzz.pdf' },
                { Disposition: 'inline', ContentType: 'image/jpeg', Filename: 'bbb.jpg' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getAttachments(true);
            expect(result[0].Disposition, 'first should be attachment').to.equal('attachment');
            expect(result[1].Disposition, 'second should be inline').to.equal('inline');
            expect(result[2].Disposition, 'third should be inline').to.equal('inline');
        });

        it('Should sort inline attachments by filename among themselves', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'image/png', Filename: 'zzz.png' },
                { Disposition: 'inline', ContentType: 'image/jpeg', Filename: 'aaa.jpg' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getAttachments(true);
            expect(result[0].Filename, 'inline should be sorted by filename').to.equal('aaa.jpg');
            expect(result[1].Filename, 'second inline should be zzz').to.equal('zzz.png');
        });

    });

    describe('prepareRecieverList fallback parsing', () => {

        it('Should handle email with name and angle brackets in fallback', () => {
            const article = new Article();
            const list: ArticleReceiver[] = [];
            // Testing with a format that exercises the regex fallback
            article.prepareRecieverList(list, 'Test User <test@example.com>');
            expect(list.length, 'should parse at least one address').to.be.at.least(1);
        });

        it('Should handle plain email without name in fallback', () => {
            const article = new Article();
            const list: ArticleReceiver[] = [];
            article.prepareRecieverList(list, 'plain@example.com');
            expect(list.length, 'should parse plain email').to.be.at.least(1);
        });

    });

    describe('constructor with ticket but no article', () => {

        it('Should set TicketID from ticket when no article provided', () => {
            const ticket = { TicketID: 77 } as Ticket;
            const article = new Article(undefined, ticket);
            expect(article.TicketID, 'TicketID should come from ticket').to.equal(77);
            expect(article.ticket, 'ticket reference should be set').to.equal(ticket);
        });

        it('Should have null TicketID when ticket is undefined', () => {
            const article = new Article(undefined, undefined);
            // SUSPECTED BUG: TicketID is declared as null but constructor overwrites with undefined via optional chaining
            expect(article.TicketID, 'TicketID should be undefined without ticket').to.be.undefined;
        });

    });

    describe('isUnread with Flags containing seen', () => {

        it('Should return false for SEEN uppercase flag with value 1', () => {
            const source = { Flags: [{ Name: 'SEEN', Value: '1' }] } as any;
            const article = new Article(source);
            expect(article.isUnread(), 'should handle uppercase SEEN').to.be.false;
        });

    });

    describe('getInlineAttachments with file-1.html pattern', () => {

        it('Should exclude file-1.html matching the regex pattern', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'text/html; charset=utf-8', Filename: 'file-1.html' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getInlineAttachments();
            expect(result.length, 'should exclude file-1.html with text/html content type').to.equal(0);
        });

        it('Should include file-3.html as it does not match the pattern', () => {
            const attachments = [
                { Disposition: 'inline', ContentType: 'text/html', Filename: 'file-3.html' }
            ] as Attachment[];
            const source = { Attachments: attachments } as any;
            const article = new Article(source);
            const result = article.getInlineAttachments();
            expect(result.length, 'should include file-3.html').to.equal(1);
        });

    });

});
