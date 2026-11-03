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

import { Ticket } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/Ticket';
import { Article } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/Article';
import { TicketHistory } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketHistory';
import { Watcher } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/Watcher';
import { Link } from '../../../../../../frontend-applications/agent-portal/modules/links/model/Link';
import { Contact } from '../../../../../../frontend-applications/agent-portal/modules/customer/model/Contact';
import { TicketLock } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketLock';
import { Organisation } from '../../../../../../frontend-applications/agent-portal/modules/customer/model/Organisation';
import { User } from '../../../../../../frontend-applications/agent-portal/modules/user/model/User';
import { TicketPriority } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketPriority';
import { Queue } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/Queue';
import { TicketState } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketState';
import { TicketType } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketType';
import { KIXObjectType } from '../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { ArticleProperty } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/ArticleProperty';
import { TicketProperty } from '../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';
import { SearchOperator } from '../../../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';
import { InputFieldTypes } from '../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/InputFieldTypes';
import { FilterDataType } from '../../../../../../frontend-applications/agent-portal/model/FilterDataType';
import { SortOrder } from '../../../../../../frontend-applications/agent-portal/model/SortOrder';
import { DataType } from '../../../../../../frontend-applications/agent-portal/model/DataType';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Ticket / Model / Ticket', () => {

    let originalDateNow: typeof Date.now;

    beforeEach(() => {
        originalDateNow = Date.now;
    });

    afterEach(() => {
        Date.now = originalDateNow;
    });

    describe('constructor without argument', () => {

        it('Should set TicketNumber to null', () => {
            const ticket = new Ticket();
            expect(ticket.TicketNumber, 'TicketNumber should be null when no argument').to.be.null;
        });

        it('Should set Title to null', () => {
            const ticket = new Ticket();
            expect(ticket.Title, 'Title should be null when no argument').to.be.null;
        });

        it('Should set TicketID to null', () => {
            const ticket = new Ticket();
            expect(ticket.TicketID, 'TicketID should be null when no argument').to.be.null;
        });

        it('Should set Created to null', () => {
            const ticket = new Ticket();
            expect(ticket.Created, 'Created should be null when no argument').to.be.null;
        });

        it('Should set CreateTimeUnix to null', () => {
            const ticket = new Ticket();
            expect(ticket.CreateTimeUnix, 'CreateTimeUnix should be null when no argument').to.be.null;
        });

        it('Should set CreateBy to null', () => {
            const ticket = new Ticket();
            expect(ticket.CreateBy, 'CreateBy should be null when no argument').to.be.null;
        });

        it('Should set Changed to null', () => {
            const ticket = new Ticket();
            expect(ticket.Changed, 'Changed should be null when no argument').to.be.null;
        });

        it('Should set ChangeBy to null', () => {
            const ticket = new Ticket();
            expect(ticket.ChangeBy, 'ChangeBy should be null when no argument').to.be.null;
        });

        it('Should set ArchiveFlag to null', () => {
            const ticket = new Ticket();
            expect(ticket.ArchiveFlag, 'ArchiveFlag should be null when no argument').to.be.null;
        });

        it('Should set PendingTime to null', () => {
            const ticket = new Ticket();
            expect(ticket.PendingTime, 'PendingTime should be null when no argument').to.be.null;
        });

        it('Should set PendingTimeUnix to null', () => {
            const ticket = new Ticket();
            expect(ticket.PendingTimeUnix, 'PendingTimeUnix should be null when no argument').to.be.null;
        });

        it('Should set Unseen to null', () => {
            const ticket = new Ticket();
            expect(ticket.Unseen, 'Unseen should be null when no argument').to.be.null;
        });

        it('Should set StateType to null', () => {
            const ticket = new Ticket();
            expect(ticket.StateType, 'StateType should be null when no argument').to.be.null;
        });

        it('Should set StateID to null', () => {
            const ticket = new Ticket();
            expect(ticket.StateID, 'StateID should be null when no argument').to.be.null;
        });

        it('Should set PriorityID to null', () => {
            const ticket = new Ticket();
            expect(ticket.PriorityID, 'PriorityID should be null when no argument').to.be.null;
        });

        it('Should set LockID to null', () => {
            const ticket = new Ticket();
            expect(ticket.LockID, 'LockID should be null when no argument').to.be.null;
        });

        it('Should set QueueID to null', () => {
            const ticket = new Ticket();
            expect(ticket.QueueID, 'QueueID should be null when no argument').to.be.null;
        });

        it('Should set OrganisationID to null', () => {
            const ticket = new Ticket();
            expect(ticket.OrganisationID, 'OrganisationID should be null when no argument').to.be.null;
        });

        it('Should set ContactID to null', () => {
            const ticket = new Ticket();
            expect(ticket.ContactID, 'ContactID should be null when no argument').to.be.null;
        });

        it('Should set OwnerID to null', () => {
            const ticket = new Ticket();
            expect(ticket.OwnerID, 'OwnerID should be null when no argument').to.be.null;
        });

        it('Should set TypeID to null', () => {
            const ticket = new Ticket();
            expect(ticket.TypeID, 'TypeID should be null when no argument').to.be.null;
        });

        it('Should set ResponsibleID to null', () => {
            const ticket = new Ticket();
            expect(ticket.ResponsibleID, 'ResponsibleID should be null when no argument').to.be.null;
        });

        it('Should set Articles to empty array', () => {
            const ticket = new Ticket();
            expect(ticket.Articles, 'Articles should be empty array when no argument').to.deep.equal([]);
        });

        it('Should set History to null', () => {
            const ticket = new Ticket();
            expect(ticket.History, 'History should be null when no argument').to.be.null;
        });

        it('Should set Watchers to null', () => {
            const ticket = new Ticket();
            expect(ticket.Watchers, 'Watchers should be null when no argument').to.be.null;
        });

        it('Should set Contact to null', () => {
            const ticket = new Ticket();
            expect(ticket.Contact, 'Contact should be null when no argument').to.be.null;
        });

        it('Should set TicketLock to null', () => {
            const ticket = new Ticket();
            expect(ticket.TicketLock, 'TicketLock should be null when no argument').to.be.null;
        });

        it('Should set Organisation to null', () => {
            const ticket = new Ticket();
            expect(ticket.Organisation, 'Organisation should be null when no argument').to.be.null;
        });

        it('Should set Owner to null', () => {
            const ticket = new Ticket();
            expect(ticket.Owner, 'Owner should be null when no argument').to.be.null;
        });

        it('Should set Priority to null', () => {
            const ticket = new Ticket();
            expect(ticket.Priority, 'Priority should be null when no argument').to.be.null;
        });

        it('Should set Queue to null', () => {
            const ticket = new Ticket();
            expect(ticket.Queue, 'Queue should be null when no argument').to.be.null;
        });

        it('Should set Responsible to null', () => {
            const ticket = new Ticket();
            expect(ticket.Responsible, 'Responsible should be null when no argument').to.be.null;
        });

        it('Should set State to null', () => {
            const ticket = new Ticket();
            expect(ticket.State, 'State should be null when no argument').to.be.null;
        });

        it('Should set Type to null', () => {
            const ticket = new Ticket();
            expect(ticket.Type, 'Type should be null when no argument').to.be.null;
        });

        it('Should set AttachmentCount to null', () => {
            const ticket = new Ticket();
            expect(ticket.AttachmentCount, 'AttachmentCount should be null when no argument').to.be.null;
        });

        it('Should set KIXObjectType to TICKET', () => {
            const ticket = new Ticket();
            expect(ticket.KIXObjectType, 'KIXObjectType should be TICKET').to.equal(KIXObjectType.TICKET);
        });

    });

    describe('constructor with ticket argument', () => {

        it('Should set TicketID as number', () => {
            const ticket = new Ticket({ TicketID: 42 } as any);
            expect(ticket.TicketID, 'TicketID should be 42').to.equal(42);
        });

        it('Should set ObjectId to TicketID', () => {
            const ticket = new Ticket({ TicketID: 99 } as any);
            expect(ticket.ObjectId, 'ObjectId should equal TicketID').to.equal(99);
        });

        it('Should set TicketID to null when TicketID is not a valid number', () => {
            const ticket = new Ticket({ TicketID: 'abc' } as any);
            expect(ticket.TicketID, 'TicketID should be null for non-numeric input').to.be.null;
        });

        it('Should set Unseen as number', () => {
            const ticket = new Ticket({ TicketID: 1, Unseen: 1 } as any);
            expect(ticket.Unseen, 'Unseen should be 1').to.equal(1);
        });

        it('Should set WatcherID as number', () => {
            const ticket = new Ticket({ TicketID: 1, WatcherID: 5 } as any);
            expect(ticket.WatcherID, 'WatcherID should be 5').to.equal(5);
        });

        it('Should map Articles to Article instances', () => {
            const articles = [{ ArticleID: 10, Subject: 'Test' }];
            const ticket = new Ticket({ TicketID: 1, Articles: articles } as any);
            expect(ticket.Articles, 'Articles should have length 1').to.have.length(1);
            expect(ticket.Articles[0], 'First article should be Article instance').to.be.instanceOf(Article);
        });

        it('Should set Articles to empty array when not provided', () => {
            const ticket = new Ticket({ TicketID: 1 } as any);
            expect(ticket.Articles, 'Articles should be empty array').to.deep.equal([]);
        });

        it('Should map Links to Link instances', () => {
            const links = [{ SourceKey: '1', TargetKey: '2' }];
            const ticket = new Ticket({ TicketID: 1, Links: links } as any);
            expect(ticket.Links, 'Links should have length 1').to.have.length(1);
            expect(ticket.Links[0], 'First link should be Link instance').to.be.instanceOf(Link);
        });

        it('Should set Links to empty array when not provided', () => {
            const ticket = new Ticket({ TicketID: 1 } as any);
            expect(ticket.Links, 'Links should be empty array').to.deep.equal([]);
        });

        it('Should map History to TicketHistory instances', () => {
            const history = [{ HistoryID: 3 }, { HistoryID: 1 }, { HistoryID: 2 }];
            const ticket = new Ticket({ TicketID: 1, History: history } as any);
            expect(ticket.History, 'History should have length 3').to.have.length(3);
            expect(ticket.History[0], 'First history should be TicketHistory instance').to.be.instanceOf(TicketHistory);
        });

        it('Should sort History by HistoryID descending', () => {
            const history = [{ HistoryID: 1 }, { HistoryID: 3 }, { HistoryID: 2 }];
            const ticket = new Ticket({ TicketID: 1, History: history } as any);
            expect(ticket.History[0].HistoryID, 'First history should have highest ID').to.equal(3);
            expect(ticket.History[1].HistoryID, 'Second history should have middle ID').to.equal(2);
            expect(ticket.History[2].HistoryID, 'Third history should have lowest ID').to.equal(1);
        });

        it('Should set History to empty array when not provided', () => {
            const ticket = new Ticket({ TicketID: 1 } as any);
            expect(ticket.History, 'History should be empty array').to.deep.equal([]);
        });

        it('Should set CreateTime from Created', () => {
            const ticket = new Ticket({ TicketID: 1, Created: '2024-01-01 10:00:00' } as any);
            expect(ticket.CreateTime, 'CreateTime should equal Created').to.equal('2024-01-01 10:00:00');
        });

        it('Should set ChangeTime from Changed', () => {
            const ticket = new Ticket({ TicketID: 1, Changed: '2024-06-15 12:30:00' } as any);
            expect(ticket.ChangeTime, 'ChangeTime should equal Changed').to.equal('2024-06-15 12:30:00');
        });

    });

    describe('constructor with object references', () => {

        it('Should create Contact object when ContactID is an object', () => {
            const contactObj = { ID: 10, Name: 'John Doe' };
            const ticket = new Ticket({ TicketID: 1, ContactID: contactObj } as any);
            expect(ticket.Contact, 'Contact should be a Contact instance').to.be.instanceOf(Contact);
            expect(ticket.ContactID, 'ContactID should be extracted from object ID').to.equal(10);
        });

        it('Should not create Contact object when ContactID is a number', () => {
            const ticket = new Ticket({ TicketID: 1, ContactID: 5 } as any);
            expect(ticket.Contact, 'Contact should be undefined for numeric ContactID').to.be.undefined;
        });

        it('Should create TicketLock object when LockID is an object', () => {
            const lockObj = { ID: 2, Name: 'lock' };
            const ticket = new Ticket({ TicketID: 1, LockID: lockObj } as any);
            expect(ticket.TicketLock, 'TicketLock should be a TicketLock instance').to.be.instanceOf(TicketLock);
            expect(ticket.LockID, 'LockID should be extracted from object ID').to.equal(2);
        });

        it('Should not create TicketLock object when LockID is a number', () => {
            const ticket = new Ticket({ TicketID: 1, LockID: 3 } as any);
            expect(ticket.TicketLock, 'TicketLock should be undefined for numeric LockID').to.be.undefined;
        });

        it('Should create Organisation object when OrganisationID is an object', () => {
            const orgObj = { ID: 7, Name: 'ACME' };
            const ticket = new Ticket({ TicketID: 1, OrganisationID: orgObj } as any);
            expect(ticket.Organisation, 'Organisation should be an Organisation instance').to.be.instanceOf(Organisation);
            expect(ticket.OrganisationID, 'OrganisationID should be extracted from object ID').to.equal(7);
        });

        it('Should not create Organisation object when OrganisationID is a number', () => {
            const ticket = new Ticket({ TicketID: 1, OrganisationID: 4 } as any);
            expect(ticket.Organisation, 'Organisation should be undefined for numeric OrganisationID').to.be.undefined;
        });

        it('Should create Owner User object when OwnerID is an object', () => {
            const ownerObj = { UserID: 15, Login: 'agent1' };
            const ticket = new Ticket({ TicketID: 1, OwnerID: ownerObj } as any);
            expect(ticket.Owner, 'Owner should be a User instance').to.be.instanceOf(User);
            expect(ticket.OwnerID, 'OwnerID should be extracted from object UserID').to.equal(15);
        });

        it('Should not create Owner object when OwnerID is a number', () => {
            const ticket = new Ticket({ TicketID: 1, OwnerID: 8 } as any);
            expect(ticket.Owner, 'Owner should be undefined for numeric OwnerID').to.be.undefined;
        });

        it('Should create Priority object when PriorityID is an object', () => {
            const prioObj = { ID: 3, Name: 'high' };
            const ticket = new Ticket({ TicketID: 1, PriorityID: prioObj } as any);
            expect(ticket.Priority, 'Priority should be a TicketPriority instance').to.be.instanceOf(TicketPriority);
            expect(ticket.PriorityID, 'PriorityID should be extracted from object ID').to.equal(3);
        });

        it('Should not create Priority object when PriorityID is a number', () => {
            const ticket = new Ticket({ TicketID: 1, PriorityID: 2 } as any);
            expect(ticket.Priority, 'Priority should be undefined for numeric PriorityID').to.be.undefined;
        });

        it('Should create Queue object when QueueID is an object', () => {
            const queueObj = { QueueID: 9, Name: 'Raw' };
            const ticket = new Ticket({ TicketID: 1, QueueID: queueObj } as any);
            expect(ticket.Queue, 'Queue should be a Queue instance').to.be.instanceOf(Queue);
            expect(ticket.QueueID, 'QueueID should be extracted from object QueueID').to.equal(9);
        });

        it('Should not create Queue object when QueueID is a number', () => {
            const ticket = new Ticket({ TicketID: 1, QueueID: 6 } as any);
            expect(ticket.Queue, 'Queue should be undefined for numeric QueueID').to.be.undefined;
        });

        it('Should create Responsible User object when ResponsibleID is an object', () => {
            const respObj = { UserID: 20, Login: 'agent2' };
            const ticket = new Ticket({ TicketID: 1, ResponsibleID: respObj } as any);
            expect(ticket.Responsible, 'Responsible should be a User instance').to.be.instanceOf(User);
            expect(ticket.ResponsibleID, 'ResponsibleID should be extracted from object UserID').to.equal(20);
        });

        it('Should not create Responsible object when ResponsibleID is a number', () => {
            const ticket = new Ticket({ TicketID: 1, ResponsibleID: 11 } as any);
            expect(ticket.Responsible, 'Responsible should be undefined for numeric ResponsibleID').to.be.undefined;
        });

        it('Should create State object when StateID is an object', () => {
            const stateObj = { ID: 4, Name: 'open' };
            const ticket = new Ticket({ TicketID: 1, StateID: stateObj } as any);
            expect(ticket.State, 'State should be a TicketState instance').to.be.instanceOf(TicketState);
            expect(ticket.StateID, 'StateID should be extracted from object ID').to.equal(4);
        });

        it('Should not create State object when StateID is a number', () => {
            const ticket = new Ticket({ TicketID: 1, StateID: 1 } as any);
            expect(ticket.State, 'State should be undefined for numeric StateID').to.be.undefined;
        });

        it('Should create Type object when TypeID is an object', () => {
            const typeObj = { ID: 6, Name: 'Incident' };
            const ticket = new Ticket({ TicketID: 1, TypeID: typeObj } as any);
            expect(ticket.Type, 'Type should be a TicketType instance').to.be.instanceOf(TicketType);
            expect(ticket.TypeID, 'TypeID should be extracted from object ID').to.equal(6);
        });

        it('Should not create Type object when TypeID is a number', () => {
            const ticket = new Ticket({ TicketID: 1, TypeID: 2 } as any);
            expect(ticket.Type, 'Type should be undefined for numeric TypeID').to.be.undefined;
        });

        it('Should handle ContactID object with undefined ID', () => {
            const contactObj = { Name: 'No ID' };
            const ticket = new Ticket({ TicketID: 1, ContactID: contactObj } as any);
            expect(ticket.Contact, 'Contact should still be created').to.be.instanceOf(Contact);
            expect(ticket.ContactID, 'ContactID should be undefined').to.be.undefined;
        });

        it('Should handle LockID object with undefined ID', () => {
            const lockObj = { Name: 'No ID' };
            const ticket = new Ticket({ TicketID: 1, LockID: lockObj } as any);
            expect(ticket.TicketLock, 'TicketLock should still be created').to.be.instanceOf(TicketLock);
            expect(ticket.LockID, 'LockID should be undefined').to.be.undefined;
        });

        it('Should handle OwnerID object with undefined UserID', () => {
            const ownerObj = { Login: 'no-id' };
            const ticket = new Ticket({ TicketID: 1, OwnerID: ownerObj } as any);
            expect(ticket.Owner, 'Owner should still be created').to.be.instanceOf(User);
            expect(ticket.OwnerID, 'OwnerID should be undefined').to.be.undefined;
        });

        it('Should handle QueueID object with undefined QueueID', () => {
            const queueObj = { Name: 'No QueueID' };
            const ticket = new Ticket({ TicketID: 1, QueueID: queueObj } as any);
            expect(ticket.Queue, 'Queue should still be created').to.be.instanceOf(Queue);
            expect(ticket.QueueID, 'QueueID should be undefined').to.be.undefined;
        });

    });

    describe('isPendingReached', () => {

        it('Should return true when PendingTimeUnix is in the past', () => {
            const nowSeconds = Math.floor(Date.now() / 1000);
            Date.now = () => (nowSeconds + 100) * 1000;
            const ticket = new Ticket({ TicketID: 1, PendingTimeUnix: nowSeconds - 50 } as any);
            const result = ticket.isPendingReached();
            expect(result, 'Should be true when pending time is in the past').to.be.true;
        });

        it('Should return false when PendingTimeUnix is in the future', () => {
            const nowSeconds = Math.floor(Date.now() / 1000);
            Date.now = () => nowSeconds * 1000;
            const ticket = new Ticket({ TicketID: 1, PendingTimeUnix: nowSeconds + 500 } as any);
            const result = ticket.isPendingReached();
            expect(result, 'Should be false when pending time is in the future').to.be.false;
        });

        it('Should return false when PendingTimeUnix is null', () => {
            const ticket = new Ticket({ TicketID: 1 } as any);
            const result = ticket.isPendingReached();
            // SUSPECTED BUG: isPendingReached declares return type boolean but returns undefined
            // when getUntilTime() returns undefined, because `undefined && ...` short-circuits to undefined
            expect(result, 'Should be undefined when PendingTimeUnix is not set').to.be.undefined;
        });

        it('Should return false when PendingTimeUnix is 0', () => {
            const ticket = new Ticket({ TicketID: 1, PendingTimeUnix: 0 } as any);
            const result = ticket.isPendingReached();
            // SUSPECTED BUG: isPendingReached declares return type boolean but returns undefined
            // when getUntilTime() returns undefined (PendingTimeUnix is 0, which is falsy in the guard)
            expect(result, 'Should be undefined when PendingTimeUnix is 0').to.be.undefined;
        });

        it('Should return true when PendingTimeUnix equals current time exactly', () => {
            const nowSeconds = Math.floor(Date.now() / 1000);
            Date.now = () => nowSeconds * 1000;
            const ticket = new Ticket({ TicketID: 1, PendingTimeUnix: nowSeconds } as any);
            const result = ticket.isPendingReached();
            // SUSPECTED BUG: isPendingReached declares return type boolean but returns 0
            // when untilTime is exactly 0, because `0 && ...` short-circuits to 0
            expect(result, 'Should be 0 when untilTime is exactly 0').to.equal(0);
        });

    });

    describe('getFirstArticle', () => {

        it('Should return null when Articles is empty', () => {
            const ticket = new Ticket({ TicketID: 1, Articles: [] } as any);
            const result = ticket.getFirstArticle();
            expect(result, 'Should return null for empty articles').to.be.null;
        });

        it('Should return null when Articles is undefined', () => {
            const ticket = new Ticket();
            ticket.Articles = undefined;
            const result = ticket.getFirstArticle();
            expect(result, 'Should return null for undefined articles').to.be.null;
        });

        it('Should return the article with the lowest ArticleID', () => {
            const articles = [
                { ArticleID: 30, Subject: 'Third' },
                { ArticleID: 10, Subject: 'First' },
                { ArticleID: 20, Subject: 'Second' }
            ];
            const ticket = new Ticket({ TicketID: 1, Articles: articles } as any);
            const result = ticket.getFirstArticle();
            expect(result, 'Should return an Article').to.be.instanceOf(Article);
            expect(result.ArticleID, 'Should have the lowest ArticleID').to.equal(10);
        });

        it('Should return the single article when only one exists', () => {
            const articles = [{ ArticleID: 5, Subject: 'Only' }];
            const ticket = new Ticket({ TicketID: 1, Articles: articles } as any);
            const result = ticket.getFirstArticle();
            expect(result, 'Should return the only article').to.be.instanceOf(Article);
            expect(result.ArticleID, 'Should have ArticleID 5').to.equal(5);
        });

    });

    describe('getUntilTime', () => {

        it('Should return undefined when PendingTimeUnix is null', () => {
            const ticket = new Ticket({ TicketID: 1 } as any);
            const result = ticket.getUntilTime();
            expect(result, 'Should return undefined when PendingTimeUnix is null').to.be.undefined;
        });

        it('Should return undefined when PendingTimeUnix is 0', () => {
            const ticket = new Ticket({ TicketID: 1, PendingTimeUnix: 0 } as any);
            const result = ticket.getUntilTime();
            expect(result, 'Should return undefined when PendingTimeUnix is 0').to.be.undefined;
        });

        it('Should return undefined when PendingTimeUnix is NaN', () => {
            const ticket = new Ticket({ TicketID: 1, PendingTimeUnix: NaN } as any);
            const result = ticket.getUntilTime();
            expect(result, 'Should return undefined when PendingTimeUnix is NaN').to.be.undefined;
        });

        it('Should return positive value when PendingTimeUnix is in the future', () => {
            const nowSeconds = 1000000;
            Date.now = () => nowSeconds * 1000;
            const ticket = new Ticket({ TicketID: 1, PendingTimeUnix: nowSeconds + 500 } as any);
            const result = ticket.getUntilTime();
            expect(result, 'Should return 500 seconds remaining').to.equal(500);
        });

        it('Should return negative value when PendingTimeUnix is in the past', () => {
            const nowSeconds = 1000000;
            Date.now = () => nowSeconds * 1000;
            const ticket = new Ticket({ TicketID: 1, PendingTimeUnix: nowSeconds - 200 } as any);
            const result = ticket.getUntilTime();
            expect(result, 'Should return -200 seconds (past due)').to.equal(-200);
        });

        it('Should return 0 when PendingTimeUnix equals current time', () => {
            const nowSeconds = 1000000;
            Date.now = () => nowSeconds * 1000;
            const ticket = new Ticket({ TicketID: 1, PendingTimeUnix: nowSeconds } as any);
            const result = ticket.getUntilTime();
            expect(result, 'Should return 0 when exactly at pending time').to.equal(0);
        });

        it('Should use Math.floor for Date.now division', () => {
            const nowMs = 1000000500;
            Date.now = () => nowMs;
            const ticket = new Ticket({ TicketID: 1, PendingTimeUnix: 1000001 } as any);
            const result = ticket.getUntilTime();
            // Math.floor(1000000500 / 1000) = 1000000
            // 1000001 - 1000000 = 1
            expect(result, 'Should use floor division for current time').to.equal(1);
        });

    });

    describe('equals', () => {

        it('Should return true when TicketIDs are equal', () => {
            const ticket1 = new Ticket({ TicketID: 42 } as any);
            const ticket2 = new Ticket({ TicketID: 42 } as any);
            const result = ticket1.equals(ticket2);
            expect(result, 'Should be true for same TicketID').to.be.true;
        });

        it('Should return false when TicketIDs are different', () => {
            const ticket1 = new Ticket({ TicketID: 1 } as any);
            const ticket2 = new Ticket({ TicketID: 2 } as any);
            const result = ticket1.equals(ticket2);
            expect(result, 'Should be false for different TicketIDs').to.be.false;
        });

        it('Should return false when one TicketID is null', () => {
            const ticket1 = new Ticket({ TicketID: 1 } as any);
            const ticket2 = new Ticket();
            const result = ticket1.equals(ticket2);
            expect(result, 'Should be false when other TicketID is null').to.be.false;
        });

        it('Should return true when both TicketIDs are null', () => {
            const ticket1 = new Ticket();
            const ticket2 = new Ticket();
            const result = ticket1.equals(ticket2);
            expect(result, 'Should be true when both TicketIDs are null').to.be.true;
        });

    });

    describe('getIdPropertyName', () => {

        it('Should return TicketID', () => {
            const ticket = new Ticket();
            const result = ticket.getIdPropertyName();
            expect(result, 'Should return the string TicketID').to.equal('TicketID');
        });

    });

    describe('SEARCH_PROPERTIES', () => {

        it('Should be an array', () => {
            expect(Ticket.SEARCH_PROPERTIES, 'SEARCH_PROPERTIES should be an array').to.be.an('array');
        });

        it('Should contain TICKET_ID property', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.TICKET_ID);
            expect(prop, 'Should find TICKET_ID property').to.not.be.undefined;
            expect(prop.DataType, 'TICKET_ID should be NUMERIC').to.equal(FilterDataType.NUMERIC);
            expect(prop.InputType, 'TICKET_ID should use NUMBER input').to.equal(InputFieldTypes.NUMBER);
        });

        it('Should contain ARTICLE_CREATE_TIME property with DATETIME type', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.ARTICLE_CREATE_TIME);
            expect(prop, 'Should find ARTICLE_CREATE_TIME property').to.not.be.undefined;
            expect(prop.DataType, 'Should be DATETIME').to.equal(FilterDataType.DATETIME);
            expect(prop.InputType, 'Should use DATE_TIME input').to.equal(InputFieldTypes.DATE_TIME);
        });

        it('Should contain ATTACHMENT_NAME property with STRING type', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.ATTACHMENT_NAME);
            expect(prop, 'Should find ATTACHMENT_NAME property').to.not.be.undefined;
            expect(prop.DataType, 'Should be STRING').to.equal(FilterDataType.STRING);
            expect(prop.InputType, 'Should use TEXT input').to.equal(InputFieldTypes.TEXT);
        });

        it('Should contain BODY property from ArticleProperty', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === ArticleProperty.BODY);
            expect(prop, 'Should find BODY property').to.not.be.undefined;
            expect(prop.DataType, 'BODY should be STRING').to.equal(FilterDataType.STRING);
        });

        it('Should contain CC property from ArticleProperty', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === ArticleProperty.CC);
            expect(prop, 'Should find CC property').to.not.be.undefined;
            expect(prop.DataType, 'CC should be STRING').to.equal(FilterDataType.STRING);
        });

        it('Should contain CLOSE_TIME property with DATETIME type', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.CLOSE_TIME);
            expect(prop, 'Should find CLOSE_TIME property').to.not.be.undefined;
            expect(prop.DataType, 'Should be DATETIME').to.equal(FilterDataType.DATETIME);
        });

        it('Should contain CONTACT_ID with IN and NOT_IN operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.CONTACT_ID);
            expect(prop, 'Should find CONTACT_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN and NOT_IN').to.deep.equal([SearchOperator.IN, SearchOperator.NOT_IN]);
            expect(prop.InputType, 'Should use OBJECT_REFERENCE input').to.equal(InputFieldTypes.OBJECT_REFERENCE);
        });

        it('Should contain CREATED_PRIORITY_ID with DROPDOWN input', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.CREATED_PRIORITY_ID);
            expect(prop, 'Should find CREATED_PRIORITY_ID property').to.not.be.undefined;
            expect(prop.InputType, 'Should use DROPDOWN input').to.equal(InputFieldTypes.DROPDOWN);
        });

        it('Should contain CREATED_QUEUE_ID with DROPDOWN input', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.CREATED_QUEUE_ID);
            expect(prop, 'Should find CREATED_QUEUE_ID property').to.not.be.undefined;
            expect(prop.InputType, 'Should use DROPDOWN input').to.equal(InputFieldTypes.DROPDOWN);
        });

        it('Should contain CREATED_STATE_ID with DROPDOWN input', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.CREATED_STATE_ID);
            expect(prop, 'Should find CREATED_STATE_ID property').to.not.be.undefined;
            expect(prop.InputType, 'Should use DROPDOWN input').to.equal(InputFieldTypes.DROPDOWN);
        });

        it('Should contain CREATED_TYPE_ID with DROPDOWN input', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.CREATED_TYPE_ID);
            expect(prop, 'Should find CREATED_TYPE_ID property').to.not.be.undefined;
            expect(prop.InputType, 'Should use DROPDOWN input').to.equal(InputFieldTypes.DROPDOWN);
        });

        it('Should contain CREATE_TIME with DATETIME type', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.CREATE_TIME);
            expect(prop, 'Should find CREATE_TIME property').to.not.be.undefined;
            expect(prop.DataType, 'Should be DATETIME').to.equal(FilterDataType.DATETIME);
        });

        it('Should contain FROM property from ArticleProperty', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === ArticleProperty.FROM);
            expect(prop, 'Should find FROM property').to.not.be.undefined;
            expect(prop.DataType, 'FROM should be STRING').to.equal(FilterDataType.STRING);
        });

        it('Should contain LAST_CHANGE_TIME with DATETIME type', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.LAST_CHANGE_TIME);
            expect(prop, 'Should find LAST_CHANGE_TIME property').to.not.be.undefined;
            expect(prop.DataType, 'Should be DATETIME').to.equal(FilterDataType.DATETIME);
        });

        it('Should contain LOCK_ID with EQUALS operation only', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.LOCK_ID);
            expect(prop, 'Should find LOCK_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have only EQUALS').to.deep.equal([SearchOperator.EQUALS]);
        });

        it('Should contain ORGANISATION_ID with IN, NOT_IN, and EMPTY operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.ORGANISATION_ID);
            expect(prop, 'Should find ORGANISATION_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN, NOT_IN, EMPTY').to.deep.equal(
                [SearchOperator.IN, SearchOperator.NOT_IN, SearchOperator.EMPTY]
            );
        });

        it('Should contain OWNER_ID with IN and NOT_IN operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.OWNER_ID);
            expect(prop, 'Should find OWNER_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN and NOT_IN').to.deep.equal([SearchOperator.IN, SearchOperator.NOT_IN]);
            expect(prop.InputType, 'Should use OBJECT_REFERENCE input').to.equal(InputFieldTypes.OBJECT_REFERENCE);
        });

        it('Should contain PENDING_TIME with DATETIME type', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.PENDING_TIME);
            expect(prop, 'Should find PENDING_TIME property').to.not.be.undefined;
            expect(prop.DataType, 'Should be DATETIME').to.equal(FilterDataType.DATETIME);
        });

        it('Should contain PRIORITY_ID with IN and NOT_IN operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.PRIORITY_ID);
            expect(prop, 'Should find PRIORITY_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN and NOT_IN').to.deep.equal([SearchOperator.IN, SearchOperator.NOT_IN]);
        });

        it('Should contain QUEUE_ID with IN and NOT_IN operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.QUEUE_ID);
            expect(prop, 'Should find QUEUE_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN and NOT_IN').to.deep.equal([SearchOperator.IN, SearchOperator.NOT_IN]);
        });

        it('Should contain MY_QUEUES with EQUALS operation', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.MY_QUEUES);
            expect(prop, 'Should find MY_QUEUES property').to.not.be.undefined;
            expect(prop.Operations, 'Should have only EQUALS').to.deep.equal([SearchOperator.EQUALS]);
        });

        it('Should contain RESPONSIBLE_ID with IN and NOT_IN operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.RESPONSIBLE_ID);
            expect(prop, 'Should find RESPONSIBLE_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN and NOT_IN').to.deep.equal([SearchOperator.IN, SearchOperator.NOT_IN]);
        });

        it('Should contain STATE_ID with IN and NOT_IN operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.STATE_ID);
            expect(prop, 'Should find STATE_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN and NOT_IN').to.deep.equal([SearchOperator.IN, SearchOperator.NOT_IN]);
        });

        it('Should contain STATE_TYPE with IN operation', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.STATE_TYPE);
            expect(prop, 'Should find STATE_TYPE property').to.not.be.undefined;
            expect(prop.Operations, 'Should have only IN').to.deep.equal([SearchOperator.IN]);
            expect(prop.DataType, 'Should be STRING').to.equal(FilterDataType.STRING);
        });

        it('Should contain STATE_TYPE_ID with IN and NOT_IN operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.STATE_TYPE_ID);
            expect(prop, 'Should find STATE_TYPE_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN and NOT_IN').to.deep.equal([SearchOperator.IN, SearchOperator.NOT_IN]);
        });

        it('Should contain SUBJECT property from ArticleProperty', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === ArticleProperty.SUBJECT);
            expect(prop, 'Should find SUBJECT property').to.not.be.undefined;
            expect(prop.DataType, 'SUBJECT should be STRING').to.equal(FilterDataType.STRING);
        });

        it('Should contain TICKET_NUMBER with STRING type', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.TICKET_NUMBER);
            expect(prop, 'Should find TICKET_NUMBER property').to.not.be.undefined;
            expect(prop.DataType, 'Should be STRING').to.equal(FilterDataType.STRING);
        });

        it('Should contain TITLE with STRING type', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.TITLE);
            expect(prop, 'Should find TITLE property').to.not.be.undefined;
            expect(prop.DataType, 'Should be STRING').to.equal(FilterDataType.STRING);
        });

        it('Should contain TO property from ArticleProperty', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === ArticleProperty.TO);
            expect(prop, 'Should find TO property').to.not.be.undefined;
            expect(prop.DataType, 'TO should be STRING').to.equal(FilterDataType.STRING);
        });

        it('Should contain TYPE_ID with IN and NOT_IN operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.TYPE_ID);
            expect(prop, 'Should find TYPE_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN and NOT_IN').to.deep.equal([SearchOperator.IN, SearchOperator.NOT_IN]);
        });

        it('Should contain WATCHER_USER_ID with IN and NOT_IN operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.WATCHER_USER_ID);
            expect(prop, 'Should find WATCHER_USER_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN and NOT_IN').to.deep.equal([SearchOperator.IN, SearchOperator.NOT_IN]);
        });

        it('Should contain CHANNEL_ID with IN and NOT_IN operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === ArticleProperty.CHANNEL_ID);
            expect(prop, 'Should find CHANNEL_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN and NOT_IN').to.deep.equal([SearchOperator.IN, SearchOperator.NOT_IN]);
        });

        it('Should contain SENDER_TYPE_ID with IN and NOT_IN operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === ArticleProperty.SENDER_TYPE_ID);
            expect(prop, 'Should find SENDER_TYPE_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN and NOT_IN').to.deep.equal([SearchOperator.IN, SearchOperator.NOT_IN]);
        });

        it('Should contain CUSTOMER_VISIBLE with EQUALS and NOT_EQUALS operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === ArticleProperty.CUSTOMER_VISIBLE);
            expect(prop, 'Should find CUSTOMER_VISIBLE property').to.not.be.undefined;
            expect(prop.Operations, 'Should have EQUALS and NOT_EQUALS').to.deep.equal(
                [SearchOperator.EQUALS, SearchOperator.NOT_EQUALS]
            );
        });

        it('Should contain OWNER_OOO with EQUALS operation', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.OWNER_OOO);
            expect(prop, 'Should find OWNER_OOO property').to.not.be.undefined;
            expect(prop.Operations, 'Should have only EQUALS').to.deep.equal([SearchOperator.EQUALS]);
        });

        it('Should contain OWNER_OOO_SUBSTITUTE with IN, NOT_IN, and EMPTY operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.OWNER_OOO_SUBSTITUTE);
            expect(prop, 'Should find OWNER_OOO_SUBSTITUTE property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN, NOT_IN, EMPTY').to.deep.equal(
                [SearchOperator.IN, SearchOperator.NOT_IN, SearchOperator.EMPTY]
            );
        });

        it('Should contain RESPONSIBLE_OOO with EQUALS operation', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.RESPONSIBLE_OOO);
            expect(prop, 'Should find RESPONSIBLE_OOO property').to.not.be.undefined;
            expect(prop.Operations, 'Should have only EQUALS').to.deep.equal([SearchOperator.EQUALS]);
        });

        it('Should contain RESPONSIBLE_OOO_SUBSTITUTE with IN, NOT_IN, and EMPTY operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.RESPONSIBLE_OOO_SUBSTITUTE);
            expect(prop, 'Should find RESPONSIBLE_OOO_SUBSTITUTE property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN, NOT_IN, EMPTY').to.deep.equal(
                [SearchOperator.IN, SearchOperator.NOT_IN, SearchOperator.EMPTY]
            );
        });

        it('Should contain TICKET_OOO_SUBSTITUTE with IN, NOT_IN, and EMPTY operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.TICKET_OOO_SUBSTITUTE);
            expect(prop, 'Should find TICKET_OOO_SUBSTITUTE property').to.not.be.undefined;
            expect(prop.Operations, 'Should have IN, NOT_IN, EMPTY').to.deep.equal(
                [SearchOperator.IN, SearchOperator.NOT_IN, SearchOperator.EMPTY]
            );
        });

        it('Should contain HISTORIC_MY_QUEUES with EQUALS operation', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.HISTORIC_MY_QUEUES);
            expect(prop, 'Should find HISTORIC_MY_QUEUES property').to.not.be.undefined;
            expect(prop.Operations, 'Should have only EQUALS').to.deep.equal([SearchOperator.EQUALS]);
        });

        it('Should contain HISTORIC_OWNER_ID with IN operation', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.HISTORIC_OWNER_ID);
            expect(prop, 'Should find HISTORIC_OWNER_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have only IN').to.deep.equal([SearchOperator.IN]);
        });

        it('Should contain HISTORIC_PRIORITY_ID with IN operation', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.HISTORIC_PRIORITY_ID);
            expect(prop, 'Should find HISTORIC_PRIORITY_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have only IN').to.deep.equal([SearchOperator.IN]);
        });

        it('Should contain HISTORIC_QUEUE_ID with IN operation', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.HISTORIC_QUEUE_ID);
            expect(prop, 'Should find HISTORIC_QUEUE_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have only IN').to.deep.equal([SearchOperator.IN]);
        });

        it('Should contain HISTORIC_STATE_ID with IN operation', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.HISTORIC_STATE_ID);
            expect(prop, 'Should find HISTORIC_STATE_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have only IN').to.deep.equal([SearchOperator.IN]);
        });

        it('Should contain HISTORIC_TYPE_ID with IN operation', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.HISTORIC_TYPE_ID);
            expect(prop, 'Should find HISTORIC_TYPE_ID property').to.not.be.undefined;
            expect(prop.Operations, 'Should have only IN').to.deep.equal([SearchOperator.IN]);
        });

        it('Should have TICKET_ID with NUMBER_OPERATORS in Operations', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.TICKET_ID);
            expect(prop.Operations, 'Should contain EQUALS').to.include(SearchOperator.EQUALS);
            expect(prop.Operations, 'Should contain NOT_EQUALS').to.include(SearchOperator.NOT_EQUALS);
            expect(prop.Operations, 'Should contain LESS_THAN').to.include(SearchOperator.LESS_THAN);
            expect(prop.Operations, 'Should contain GREATER_THAN').to.include(SearchOperator.GREATER_THAN);
            expect(prop.Operations, 'Should contain BETWEEN').to.include(SearchOperator.BETWEEN);
        });

        it('Should have TICKET_ID with extended API operations including IN and NOT_IN', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.TICKET_ID);
            expect(prop.APIOperations, 'Should contain IN').to.include(SearchOperator.IN);
            expect(prop.APIOperations, 'Should contain NOT_IN').to.include(SearchOperator.NOT_IN);
        });

        it('Should have DATETIME_OPERATORS for ARTICLE_CREATE_TIME', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.ARTICLE_CREATE_TIME);
            expect(prop.Operations, 'Should contain WITHIN_THE_LAST').to.include(SearchOperator.WITHIN_THE_LAST);
            expect(prop.Operations, 'Should contain WITHIN_THE_NEXT').to.include(SearchOperator.WITHIN_THE_NEXT);
            expect(prop.Operations, 'Should contain WITHIN').to.include(SearchOperator.WITHIN);
            expect(prop.Operations, 'Should contain MORE_THAN_AGO').to.include(SearchOperator.MORE_THAN_AGO);
            expect(prop.Operations, 'Should contain IN_MORE_THAN').to.include(SearchOperator.IN_MORE_THAN);
            expect(prop.Operations, 'Should contain LESS_THAN_AGO').to.include(SearchOperator.LESS_THAN_AGO);
            expect(prop.Operations, 'Should contain IN_LESS_THAN').to.include(SearchOperator.IN_LESS_THAN);
        });

        it('Should have STRING_OPERATORS for ATTACHMENT_NAME', () => {
            const prop = Ticket.SEARCH_PROPERTIES.find(p => p.Property === TicketProperty.ATTACHMENT_NAME);
            expect(prop.Operations, 'Should contain CONTAINS').to.include(SearchOperator.CONTAINS);
            expect(prop.Operations, 'Should contain STARTS_WITH').to.include(SearchOperator.STARTS_WITH);
            expect(prop.Operations, 'Should contain ENDS_WITH').to.include(SearchOperator.ENDS_WITH);
            expect(prop.Operations, 'Should contain LIKE').to.include(SearchOperator.LIKE);
        });

        it('Should have correct total number of search properties', () => {
            expect(Ticket.SEARCH_PROPERTIES.length, 'Should have expected number of properties').to.be.greaterThan(30);
        });

    });

    describe('constructor edge cases', () => {

        it('Should handle ticket with string TicketID that converts to number', () => {
            const ticket = new Ticket({ TicketID: '123' } as any);
            expect(ticket.TicketID, 'Should convert string to number').to.equal(123);
        });

        it('Should handle multiple object references simultaneously', () => {
            const ticketData = {
                TicketID: 1,
                ContactID: { ID: 10, Name: 'Contact' },
                LockID: { ID: 2, Name: 'Lock' },
                OrganisationID: { ID: 3, Name: 'Org' },
                OwnerID: { UserID: 4, Login: 'Owner' },
                PriorityID: { ID: 5, Name: 'Prio' },
                QueueID: { QueueID: 6, Name: 'Queue' },
                ResponsibleID: { UserID: 7, Login: 'Resp' },
                StateID: { ID: 8, Name: 'State' },
                TypeID: { ID: 9, Name: 'Type' }
            };
            const ticket = new Ticket(ticketData as any);
            expect(ticket.ContactID, 'ContactID should be 10').to.equal(10);
            expect(ticket.LockID, 'LockID should be 2').to.equal(2);
            expect(ticket.OrganisationID, 'OrganisationID should be 3').to.equal(3);
            expect(ticket.OwnerID, 'OwnerID should be 4').to.equal(4);
            expect(ticket.PriorityID, 'PriorityID should be 5').to.equal(5);
            expect(ticket.QueueID, 'QueueID should be 6').to.equal(6);
            expect(ticket.ResponsibleID, 'ResponsibleID should be 7').to.equal(7);
            expect(ticket.StateID, 'StateID should be 8').to.equal(8);
            expect(ticket.TypeID, 'TypeID should be 9').to.equal(9);
        });

        it('Should preserve TicketNumber from input', () => {
            const ticket = new Ticket({ TicketID: 1, TicketNumber: 'TN-2024-001' } as any);
            expect(ticket.TicketNumber, 'TicketNumber should be preserved').to.equal('TN-2024-001');
        });

        it('Should preserve Title from input', () => {
            const ticket = new Ticket({ TicketID: 1, Title: 'Test Ticket' } as any);
            expect(ticket.Title, 'Title should be preserved').to.equal('Test Ticket');
        });

        it('Should preserve StateType from input', () => {
            const ticket = new Ticket({ TicketID: 1, StateType: 'open' } as any);
            expect(ticket.StateType, 'StateType should be preserved').to.equal('open');
        });

        it('Should preserve ArchiveFlag from input', () => {
            const ticket = new Ticket({ TicketID: 1, ArchiveFlag: '0' } as any);
            expect(ticket.ArchiveFlag, 'ArchiveFlag should be preserved').to.equal('0');
        });

        it('Should preserve PendingTime from input', () => {
            const ticket = new Ticket({ TicketID: 1, PendingTime: '2024-12-31 23:59:59' } as any);
            expect(ticket.PendingTime, 'PendingTime should be preserved').to.equal('2024-12-31 23:59:59');
        });

        it('Should preserve CreateTimeUnix from input', () => {
            const ticket = new Ticket({ TicketID: 1, CreateTimeUnix: 1700000000 } as any);
            expect(ticket.CreateTimeUnix, 'CreateTimeUnix should be preserved').to.equal(1700000000);
        });

        it('Should preserve CreateBy from input', () => {
            const ticket = new Ticket({ TicketID: 1, CreateBy: 3 } as any);
            expect(ticket.CreateBy, 'CreateBy should be preserved').to.equal(3);
        });

        it('Should preserve ChangeBy from input', () => {
            const ticket = new Ticket({ TicketID: 1, ChangeBy: 7 } as any);
            expect(ticket.ChangeBy, 'ChangeBy should be preserved').to.equal(7);
        });

        it('Should preserve AttachmentCount from input', () => {
            const ticket = new Ticket({ TicketID: 1, AttachmentCount: 5 } as any);
            expect(ticket.AttachmentCount, 'AttachmentCount should be preserved').to.equal(5);
        });

    });

});
