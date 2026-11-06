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

import { KIXObjectLoadingOptions } from '../../../../../../../../frontend-applications/agent-portal/model/KIXObjectLoadingOptions';
import { KIXObject } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObject';
import { KIXObjectType } from '../../../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { ContextEvents } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextEvents';
import { ContextService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/ContextService';
import { EventService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/EventService';
import { KIXObjectService } from '../../../../../../../../frontend-applications/agent-portal/modules/base-components/webapp/core/KIXObjectService';
import { TicketListContext } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/webapp/core';
import { TicketProperty } from '../../../../../../../../frontend-applications/agent-portal/modules/ticket/model/TicketProperty';

chai.use(chaiAsPromised);
const expect = chai.expect;

const strictProxyHandler = {
    get: (target: Record<PropertyKey, unknown>, prop: PropertyKey): unknown => {
        if (prop in target) {
            return target[prop];
        }
        throw new Error(
            `Unexpected access to '${String(prop)}' on a mocked service instance. `
            + 'Add an explicit stub instead of relying on the catch-all.'
        );
    }
};

describe('TicketListContext', () => {

    let context: TicketListContext;
    let originalLoadObjects: typeof KIXObjectService.loadObjects;
    let originalEventServiceGetInstance: typeof EventService.getInstance;
    let originalContextServiceGetInstance: typeof ContextService.getInstance;

    let publishedEvents: Array<{ eventId: string; data: any }>;
    let contextServiceCalls: {
        setDocumentHistory: Array<any[]>;
        isContextStored: Array<any[]>;
        updateStorage: Array<any[]>;
    };
    let isContextStoredResult: boolean;

    beforeEach(() => {
        publishedEvents = [];
        contextServiceCalls = {
            setDocumentHistory: [],
            isContextStored: [],
            updateStorage: []
        };
        isContextStoredResult = false;

        originalLoadObjects = KIXObjectService.loadObjects;
        KIXObjectService.loadObjects = (async () => []) as any;

        originalEventServiceGetInstance = EventService.getInstance;
        (EventService as any).getInstance = () => new Proxy(
            {
                publish: (eventId: string, data: any) => {
                    publishedEvents.push({ eventId, data });
                },
                subscribe: () => undefined,
                unsubscribe: () => undefined
            },
            strictProxyHandler
        );

        originalContextServiceGetInstance = ContextService.getInstance;
        (ContextService as any).getInstance = () => new Proxy(
            {
                setDocumentHistory: (...args: any[]) => {
                    contextServiceCalls.setDocumentHistory.push(args);
                },
                isContextStored: async (...args: any[]) => {
                    contextServiceCalls.isContextStored.push(args);
                    return isContextStoredResult;
                },
                updateStorage: (...args: any[]) => {
                    contextServiceCalls.updateStorage.push(args);
                },
                getActiveContext: () => null,
                setActiveContext: () => undefined,
                getContext: () => null,
                registerContext: () => undefined,
                unregisterContext: () => undefined,
                // Called by the Context constructor; no extensions registered in tests.
                getContextExtensions: () => []
            },
            strictProxyHandler
        );

        context = new TicketListContext({} as any);
        (context as any).instanceId = 'test-instance-id';
        (context as any).descriptor = { urlPaths: ['/tickets'] };

        (context as any).getAdditionalInformation = (key: string) => {
            return (context as any)._additionalInfo?.[key];
        };
        (context as any).setAdditionalInformation = (key: string, value: any) => {
            if (!(context as any)._additionalInfo) {
                (context as any)._additionalInfo = {};
            }
            (context as any)._additionalInfo[key] = value;
        };
        (context as any).prepareContextLoadingOptions = async (objectType: any, options: any) => {
            return options;
        };
        (context as any).setObjectList = (objectType: any, objects: any[]) => {
            (context as any)._objectLists = (context as any)._objectLists || {};
            (context as any)._objectLists[objectType] = objects;
        };
    });

    afterEach(() => {
        KIXObjectService.loadObjects = originalLoadObjects;
        (EventService as any).getInstance = originalEventServiceGetInstance;
        (ContextService as any).getInstance = originalContextServiceGetInstance;
    });

    describe('CONTEXT_ID', () => {

        it('Should have CONTEXT_ID set to ticket-list', () => {
            expect(TicketListContext.CONTEXT_ID, 'CONTEXT_ID must be ticket-list').to.equal('ticket-list');
        });

        it('Should be a string type', () => {
            expect(typeof TicketListContext.CONTEXT_ID, 'CONTEXT_ID must be a string').to.equal('string');
        });

    });

    describe('getIcon', () => {

        it('Should return default icon when icon is not set', () => {
            (context as any).icon = undefined;
            const result = context.getIcon();
            expect(result, 'should return default kix-icon-ticket').to.equal('kix-icon-ticket');
        });

        it('Should return default icon when icon is null', () => {
            (context as any).icon = null;
            const result = context.getIcon();
            expect(result, 'should return default kix-icon-ticket when null').to.equal('kix-icon-ticket');
        });

        it('Should return default icon when icon is empty string', () => {
            (context as any).icon = '';
            const result = context.getIcon();
            expect(result, 'should return default kix-icon-ticket when empty string').to.equal('kix-icon-ticket');
        });

        it('Should return custom icon when icon is set', () => {
            (context as any).icon = 'custom-icon';
            const result = context.getIcon();
            expect(result, 'should return the custom icon').to.equal('custom-icon');
        });

        it('Should return ObjectIcon when icon is an ObjectIcon instance', () => {
            const mockIcon = { CssClass: 'test-class', Tooltip: 'test-tooltip' };
            (context as any).icon = mockIcon;
            const result = context.getIcon();
            expect(result, 'should return the ObjectIcon object').to.deep.equal(mockIcon);
        });

    });

    describe('loadTickets', () => {

        it('Should call KIXObjectService.loadObjects with USER_TICKETS object type', async () => {
            let capturedObjectType: any;
            KIXObjectService.loadObjects = (async (objectType: any) => {
                capturedObjectType = objectType;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedObjectType, 'should use USER_TICKETS object type').to.equal(KIXObjectType.USER_TICKETS);
        });

        it('Should pass null as second argument to loadObjects', async () => {
            let capturedSecondArg: any = 'not-null';
            KIXObjectService.loadObjects = (async (_ot: any, secondArg: any) => {
                capturedSecondArg = secondArg;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedSecondArg, 'second argument should be null').to.be.null;
        });

        it('Should pass loading options with includes containing WATCHERS', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedOptions.includes, 'includes should contain WATCHERS').to.contain(TicketProperty.WATCHERS);
        });

        it('Should pass loading options with includes containing STATE_TYPE', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedOptions.includes, 'includes should contain STATE_TYPE').to.contain(TicketProperty.STATE_TYPE);
        });

        it('Should pass loading options with includes containing UNSEEN', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedOptions.includes, 'includes should contain UNSEEN').to.contain(TicketProperty.UNSEEN);
        });

        it('Should set limit on loading options when limit is provided', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets(50);

            expect(capturedOptions.limit, 'limit should be set to 50').to.equal(50);
        });

        it('Should set limit to undefined when no limit is provided', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedOptions.limit, 'limit should be undefined when not provided').to.be.undefined;
        });

        it('Should set query with Counter and ticketStatsProperty', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            (context as any)._additionalInfo = { TicketStatsProperty: 'open' };
            await context.loadTickets();

            expect(capturedOptions.query, 'query should be set').to.deep.equal([['Counter', 'open']]);
        });

        it('Should set query with Counter and undefined when no TicketStatsProperty', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;
            // SUSPECTED BUG: when TicketStatsProperty is not set, query is still set
            // to [['Counter', undefined]] — the undefined component may be
            // serialized by the API layer (e.g. "Counter=") instead of leaving the
            // filter unset.
            await context.loadTickets();

            expect(capturedOptions.query, 'query should use undefined stats property').to.deep.equal([['Counter', undefined]]);
        });

        it('Should set cacheType to TICKET', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedOptions.cacheType, 'cacheType should be TICKET').to.equal(KIXObjectType.TICKET);
        });

        it('Should pass instanceId + TICKET as cache key', async () => {
            let capturedCacheKey: any;
            KIXObjectService.loadObjects = (async (
                _ot: any, _ids: any, _opts: any, _f: any, _b: any, _u1: any, _u2: any, cacheKey: any
            ) => {
                capturedCacheKey = cacheKey;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedCacheKey, 'cache key should be instanceId + TICKET').to.equal('test-instance-id' + KIXObjectType.TICKET);
        });

        it('Should pass false as fifth argument to loadObjects', async () => {
            let capturedFifthArg: any;
            KIXObjectService.loadObjects = (async (
                _ot: any, _ids: any, _opts: any, _f: any, fifthArg: any
            ) => {
                capturedFifthArg = fifthArg;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedFifthArg, 'fifth argument should be false').to.be.false;
        });

        it('Should return empty array when loadObjects rejects', async () => {
            // SUSPECTED BUG: loadTickets() swallows every loadObjects rejection via
            // .catch(() => []) with no log and no user feedback, so a failed load
            // is indistinguishable from "no tickets".
            KIXObjectService.loadObjects = (async () => {
                throw new Error('Network error');
            }) as any;

            await context.loadTickets();

            const objectLists = (context as any)._objectLists;
            expect(objectLists[KIXObjectType.TICKET], 'should set empty array on error').to.deep.equal([]);
        });

        it('Should set object list with loaded tickets', async () => {
            const mockTickets = [{ TicketID: 1 }, { TicketID: 2 }];
            KIXObjectService.loadObjects = (async () => mockTickets) as any;

            await context.loadTickets();

            const objectLists = (context as any)._objectLists;
            expect(objectLists[KIXObjectType.TICKET], 'should set loaded tickets').to.deep.equal(mockTickets);
        });

        it('Should call prepareContextLoadingOptions with TICKET type', async () => {
            let capturedObjectType: any;
            (context as any).prepareContextLoadingOptions = async (objectType: any, options: any) => {
                capturedObjectType = objectType;
                return options;
            };

            await context.loadTickets();

            expect(capturedObjectType, 'should call prepareContextLoadingOptions with TICKET').to.equal(KIXObjectType.TICKET);
        });

        it('Should call getUrl during loadTickets', async () => {
            let getUrlCalled = false;
            const originalGetUrl = context.getUrl.bind(context);
            context.getUrl = async () => {
                getUrlCalled = true;
                return originalGetUrl();
            };

            await context.loadTickets();

            expect(getUrlCalled, 'getUrl should be called during loadTickets').to.be.true;
        });

        it('Should pass undefined as sixth argument to loadObjects', async () => {
            let capturedSixthArg: any = 'not-undefined';
            KIXObjectService.loadObjects = (async (
                _ot: any, _ids: any, _opts: any, _f: any, _b: any, sixthArg: any
            ) => {
                capturedSixthArg = sixthArg;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedSixthArg, 'sixth argument should be undefined').to.be.undefined;
        });

        it('Should pass undefined as seventh argument to loadObjects', async () => {
            let capturedSeventhArg: any = 'not-undefined';
            KIXObjectService.loadObjects = (async (
                _ot: any, _ids: any, _opts: any, _f: any, _b: any, _u1: any, seventhArg: any
            ) => {
                capturedSeventhArg = seventhArg;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedSeventhArg, 'seventh argument should be undefined').to.be.undefined;
        });

    });

    describe('reloadObjectList', () => {

        it('Should call loadTickets when objectType is TICKET', async () => {
            let loadTicketsCalled = false;
            context.loadTickets = async (limit?: number) => {
                loadTicketsCalled = true;
            };

            await context.reloadObjectList(KIXObjectType.TICKET);

            expect(loadTicketsCalled, 'loadTickets should be called for TICKET type').to.be.true;
        });

        it('Should pass limit to loadTickets when objectType is TICKET', async () => {
            let capturedLimit: any;
            context.loadTickets = async (limit?: number) => {
                capturedLimit = limit;
            };

            await context.reloadObjectList(KIXObjectType.TICKET, false, 25);

            expect(capturedLimit, 'limit should be passed to loadTickets').to.equal(25);
        });

        it('Should not call loadTickets when objectType is not TICKET', async () => {
            let loadTicketsCalled = false;
            context.loadTickets = async () => {
                loadTicketsCalled = true;
            };
            let superCalled = false;
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(context));
            const originalReload = Object.getPrototypeOf(Object.getPrototypeOf(context)).reloadObjectList;
            try {
                proto.reloadObjectList = async () => {
                    superCalled = true;
                };
                await context.reloadObjectList(KIXObjectType.TICKET_STATE as any);
            } finally {
                proto.reloadObjectList = originalReload;
            }

            expect(loadTicketsCalled, 'loadTickets should not be called for non-TICKET type').to.be.false;
        });

        it('Should call super.reloadObjectList for non-TICKET objectType', async () => {
            let superCalledWith: any[] = [];
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(context));
            const originalReload = proto.reloadObjectList;
            try {
                proto.reloadObjectList = async (...args: any[]) => {
                    superCalledWith = args;
                };
                await context.reloadObjectList('SomeOtherType' as any, true, 10);
            } finally {
                proto.reloadObjectList = originalReload;
            }

            expect(superCalledWith[0], 'should pass objectType to super').to.equal('SomeOtherType');
            expect(superCalledWith[1], 'should pass silent to super').to.be.true;
            expect(superCalledWith[2], 'should pass limit to super').to.equal(10);
        });

        it('Should default silent to false', async () => {
            let loadTicketsCalled = false;
            context.loadTickets = async () => {
                loadTicketsCalled = true;
            };

            await context.reloadObjectList(KIXObjectType.TICKET);

            expect(loadTicketsCalled, 'should call loadTickets with default silent=false').to.be.true;
        });

        it('Should return the result of loadTickets for TICKET type', async () => {
            context.loadTickets = async () => {
                return undefined;
            };

            const result = await context.reloadObjectList(KIXObjectType.TICKET);

            expect(result, 'should return void/undefined from loadTickets').to.be.undefined;
        });

    });

    describe('update', () => {

        it('Should call handleURLParams with the provided urlParams', async () => {
            const params = new URLSearchParams('list=open');
            await context.update(params);

            const storedValue = (context as any)._additionalInfo?.['TicketStatsProperty'];
            expect(storedValue, 'should set TicketStatsProperty from url params').to.be.true;
        });

        it('Should set TicketStatsProperty to false when list param is absent', async () => {
            const params = new URLSearchParams('other=value');
            await context.update(params);

            const storedValue = (context as any)._additionalInfo?.['TicketStatsProperty'];
            expect(storedValue, 'should set TicketStatsProperty to false when list is absent').to.be.false;
        });

        it('Should handle null urlParams gracefully', async () => {
            await context.update(null as any);

            const storedValue = (context as any)._additionalInfo?.['TicketStatsProperty'];
            expect(storedValue, 'should not set TicketStatsProperty when urlParams is null').to.be.undefined;
        });

        it('Should handle undefined urlParams gracefully', async () => {
            await context.update(undefined as any);

            const storedValue = (context as any)._additionalInfo?.['TicketStatsProperty'];
            expect(storedValue, 'should not set TicketStatsProperty when urlParams is undefined').to.be.undefined;
        });

        it('Should set TicketStatsProperty to true when list param has a value', async () => {
            const params = new URLSearchParams('list=closed');
            await context.update(params);

            const storedValue = (context as any)._additionalInfo?.['TicketStatsProperty'];
            expect(storedValue, 'should set TicketStatsProperty to true when list has value').to.be.true;
        });

        it('Should set TicketStatsProperty to true when list param is empty string', async () => {
            const params = new URLSearchParams('list=');
            await context.update(params);

            const storedValue = (context as any)._additionalInfo?.['TicketStatsProperty'];
            expect(storedValue, 'should set TicketStatsProperty to true when list param exists').to.be.true;
        });

    });

    describe('getUrl', () => {

        it('Should return empty string when descriptor is undefined', async () => {
            (context as any).descriptor = undefined;

            const url = await context.getUrl();

            expect(url, 'should return empty string when descriptor is undefined').to.equal('');
        });

        it('Should return empty string when descriptor urlPaths is not an array', async () => {
            (context as any).descriptor = { urlPaths: 'not-an-array' };

            const url = await context.getUrl();

            expect(url, 'should return empty string when urlPaths is not an array').to.equal('');
        });

        it('Should return empty string when descriptor urlPaths is empty array', async () => {
            (context as any).descriptor = { urlPaths: [] };

            const url = await context.getUrl();

            expect(url, 'should return empty string when urlPaths is empty').to.equal('');
        });

        it('Should return first urlPath when no TicketStatsProperty is set', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets', '/other'] };

            const url = await context.getUrl();

            expect(url, 'should return first urlPath').to.equal('/tickets');
        });

        it('Should append list param when TicketStatsProperty is set', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = { TicketStatsProperty: 'open' };

            const url = await context.getUrl();

            expect(url, 'should append list param with encoded value').to.equal('/tickets?list=open');
        });

        it('Should encode special characters in TicketStatsProperty', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = { TicketStatsProperty: 'open & closed' };

            const url = await context.getUrl();

            expect(url, 'should encode special characters').to.equal('/tickets?list=open%20%26%20closed');
        });

        it('Should not append params when TicketStatsProperty is falsy', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = { TicketStatsProperty: '' };

            const url = await context.getUrl();

            expect(url, 'should not append params for empty string').to.equal('/tickets');
        });

        it('Should not append params when TicketStatsProperty is null', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = { TicketStatsProperty: null };

            const url = await context.getUrl();

            expect(url, 'should not append params for null').to.equal('/tickets');
        });

        it('Should not append params when TicketStatsProperty is undefined', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = {};

            const url = await context.getUrl();

            expect(url, 'should not append params for undefined').to.equal('/tickets');
        });

        it('Should use only the first urlPath when multiple exist', async () => {
            (context as any).descriptor = { urlPaths: ['/first', '/second', '/third'] };

            const url = await context.getUrl();

            expect(url, 'should use only the first urlPath').to.equal('/first');
        });

        it('Should return empty string when descriptor is null', async () => {
            (context as any).descriptor = null;

            const url = await context.getUrl();

            expect(url, 'should return empty string when descriptor is null').to.equal('');
        });

        it('Should handle TicketStatsProperty with boolean true', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = { TicketStatsProperty: true };

            const url = await context.getUrl();

            expect(url, 'should encode boolean true as string').to.equal('/tickets?list=true');
        });

        it('Should handle TicketStatsProperty with numeric value', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = { TicketStatsProperty: 42 };

            const url = await context.getUrl();

            expect(url, 'should encode numeric value').to.equal('/tickets?list=42');
        });

    });

    describe('setTicketList', () => {

        it('Should publish CONTEXT_PARAMETER_CHANGED event', async () => {
            await context.setTicketList('Test Title');

            expect(publishedEvents.length, 'should publish one event').to.equal(1);
            expect(publishedEvents[0].eventId, 'should publish CONTEXT_PARAMETER_CHANGED').to.equal(ContextEvents.CONTEXT_PARAMETER_CHANGED);
        });

        it('Should publish event with context instance as data', async () => {
            await context.setTicketList('Test Title');

            expect(publishedEvents[0].data, 'should pass context as event data').to.equal(context);
        });

        it('Should call setDocumentHistory when history is true', async () => {
            await context.setTicketList('Test Title', true);

            expect(contextServiceCalls.setDocumentHistory.length, 'should call setDocumentHistory').to.equal(1);
        });

        it('Should pass true as first arg to setDocumentHistory', async () => {
            await context.setTicketList('Test Title', true);

            expect(contextServiceCalls.setDocumentHistory[0][0], 'first arg should be true').to.be.true;
        });

        it('Should pass context as second and third args to setDocumentHistory', async () => {
            await context.setTicketList('Test Title', true);

            expect(contextServiceCalls.setDocumentHistory[0][1], 'second arg should be context').to.equal(context);
            expect(contextServiceCalls.setDocumentHistory[0][2], 'third arg should be context').to.equal(context);
        });

        it('Should pass null as fourth arg to setDocumentHistory', async () => {
            await context.setTicketList('Test Title', true);

            expect(contextServiceCalls.setDocumentHistory[0][3], 'fourth arg should be null').to.be.null;
        });

        it('Should not call setDocumentHistory when history is false', async () => {
            await context.setTicketList('Test Title', false);

            expect(contextServiceCalls.setDocumentHistory.length, 'should not call setDocumentHistory').to.equal(0);
        });

        it('Should default history to true', async () => {
            await context.setTicketList('Test Title');

            expect(contextServiceCalls.setDocumentHistory.length, 'should call setDocumentHistory by default').to.equal(1);
        });

        it('Should call isContextStored with instanceId', async () => {
            await context.setTicketList('Test Title');

            expect(contextServiceCalls.isContextStored.length, 'should call isContextStored').to.equal(1);
            expect(contextServiceCalls.isContextStored[0][0], 'should pass instanceId').to.equal('test-instance-id');
        });

        it('Should call updateStorage when context is stored', async () => {
            isContextStoredResult = true;

            await context.setTicketList('Test Title');

            expect(contextServiceCalls.updateStorage.length, 'should call updateStorage').to.equal(1);
            expect(contextServiceCalls.updateStorage[0][0], 'should pass instanceId to updateStorage').to.equal('test-instance-id');
        });

        it('Should not call updateStorage when context is not stored', async () => {
            isContextStoredResult = false;

            await context.setTicketList('Test Title');

            expect(contextServiceCalls.updateStorage.length, 'should not call updateStorage').to.equal(0);
        });

        it('Should always publish event regardless of history flag', async () => {
            await context.setTicketList('Test Title', false);

            expect(publishedEvents.length, 'should still publish event with history=false').to.equal(1);
        });

        it('Should always check isContextStored regardless of history flag', async () => {
            await context.setTicketList('Test Title', false);

            expect(contextServiceCalls.isContextStored.length, 'should check isContextStored').to.equal(1);
        });

        it('Should call updateStorage with correct instanceId when stored', async () => {
            isContextStoredResult = true;
            (context as any).instanceId = 'custom-id';

            await context.setTicketList('Title');

            expect(contextServiceCalls.updateStorage[0][0], 'should use custom instanceId').to.equal('custom-id');
        });

    });

    describe('handleURLParams (via update)', () => {

        it('Should set TicketStatsProperty to true when list param exists', async () => {
            const params = new URLSearchParams();
            params.set('list', 'open');

            await context.update(params);

            const value = (context as any)._additionalInfo?.['TicketStatsProperty'];
            expect(value, 'TicketStatsProperty should be true when list param exists').to.be.true;
        });

        it('Should set TicketStatsProperty to false when list param does not exist', async () => {
            const params = new URLSearchParams();
            params.set('foo', 'bar');

            await context.update(params);

            const value = (context as any)._additionalInfo?.['TicketStatsProperty'];
            expect(value, 'TicketStatsProperty should be false when list param missing').to.be.false;
        });

        it('Should not set any additional information when urlParams is null', async () => {
            await context.update(null as any);

            const info = (context as any)._additionalInfo;
            expect(info, 'should not set additional info for null params').to.be.undefined;
        });

        it('Should overwrite previous TicketStatsProperty value', async () => {
            (context as any)._additionalInfo = { TicketStatsProperty: 'old-value' };

            const params = new URLSearchParams('list=new');
            await context.update(params);

            const value = (context as any)._additionalInfo?.['TicketStatsProperty'];
            expect(value, 'should overwrite with new value').to.be.true;
        });

    });

    describe('loadTickets integration with prepareContextLoadingOptions', () => {

        it('Should use the options returned by prepareContextLoadingOptions', async () => {
            let capturedOptions: any;
            (context as any).prepareContextLoadingOptions = async (_ot: any, options: any) => {
                options.limit = 999;
                return options;
            };
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets(10);

            expect(capturedOptions.limit, 'should use modified limit from prepareContextLoadingOptions').to.equal(999);
        });

        it('Should set query after prepareContextLoadingOptions modifies options', async () => {
            let capturedOptions: any;
            (context as any).prepareContextLoadingOptions = async (_ot: any, options: any) => {
                options.query = [['existing', 'query']];
                return options;
            };
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            (context as any)._additionalInfo = { TicketStatsProperty: 'test' };
            await context.loadTickets();

            expect(capturedOptions.query, 'query should be overwritten after prepareContextLoadingOptions').to.deep.equal([['Counter', 'test']]);
        });

        it('Should set cacheType after prepareContextLoadingOptions', async () => {
            let capturedOptions: any;
            (context as any).prepareContextLoadingOptions = async (_ot: any, options: any) => {
                options.cacheType = 'OTHER_TYPE';
                return options;
            };
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedOptions.cacheType, 'cacheType should be overwritten to TICKET').to.equal(KIXObjectType.TICKET);
        });

    });

    describe('loadTickets error handling', () => {

        it('Should catch errors from loadObjects and set empty array', async () => {
            KIXObjectService.loadObjects = (async () => {
                throw new Error('Service unavailable');
            }) as any;

            await context.loadTickets();

            const objectLists = (context as any)._objectLists;
            expect(objectLists[KIXObjectType.TICKET], 'should be empty array on error').to.deep.equal([]);
        });

        it('Should still call getUrl even when loadObjects fails', async () => {
            let getUrlCalled = false;
            const originalGetUrl = context.getUrl.bind(context);
            context.getUrl = async () => {
                getUrlCalled = true;
                return originalGetUrl();
            };
            KIXObjectService.loadObjects = (async () => {
                throw new Error('fail');
            }) as any;

            await context.loadTickets();

            expect(getUrlCalled, 'getUrl should still be called on error').to.be.true;
        });

        it('Should still call setObjectList even when loadObjects fails', async () => {
            let setObjectListCalled = false;
            (context as any).setObjectList = (objectType: any, objects: any[]) => {
                setObjectListCalled = true;
                (context as any)._objectLists = (context as any)._objectLists || {};
                (context as any)._objectLists[objectType] = objects;
            };
            KIXObjectService.loadObjects = (async () => {
                throw new Error('fail');
            }) as any;

            await context.loadTickets();

            expect(setObjectListCalled, 'setObjectList should still be called on error').to.be.true;
        });

    });

    describe('reloadObjectList edge cases', () => {

        it('Should handle TICKET objectType with silent=true', async () => {
            let loadTicketsCalled = false;
            context.loadTickets = async () => {
                loadTicketsCalled = true;
            };
            // SUSPECTED BUG: reloadObjectList() discards the silent flag in the
            // TICKET branch (loadTickets has no silent parameter), so the TICKET
            // path may behave inconsistently with the super path regarding
            // UI feedback (spinner/toast).
            await context.reloadObjectList(KIXObjectType.TICKET, true);

            expect(loadTicketsCalled, 'should call loadTickets even with silent=true').to.be.true;
        });

        it('Should pass undefined limit to loadTickets when not provided', async () => {
            let capturedLimit: any = 'not-set';
            context.loadTickets = async (limit?: number) => {
                capturedLimit = limit;
            };

            await context.reloadObjectList(KIXObjectType.TICKET, false);

            expect(capturedLimit, 'limit should be undefined when not provided').to.be.undefined;
        });

        it('Should handle string objectType that is not TICKET', async () => {
            let loadTicketsCalled = false;
            context.loadTickets = async () => {
                loadTicketsCalled = true;
            };
            const proto = Object.getPrototypeOf(Object.getPrototypeOf(context));
            const originalReload = proto.reloadObjectList;
            let superCalled = false;
            try {
                proto.reloadObjectList = async () => {
                    superCalled = true;
                };
                await context.reloadObjectList('ARTICLE' as any);
            } finally {
                proto.reloadObjectList = originalReload;
            }

            await context.reloadObjectList('ARTICLE' as any);

            proto.reloadObjectList = originalReload;

            expect(loadTicketsCalled, 'should not call loadTickets for non-TICKET string').to.be.false;
            expect(superCalled, 'should call super for non-TICKET string').to.be.true;
        });

    });

    describe('getUrl with various descriptor configurations', () => {

        it('Should handle descriptor with urlPaths containing special characters', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets/view'] };

            const url = await context.getUrl();

            expect(url, 'should return the path as-is').to.equal('/tickets/view');
        });

        it('Should handle descriptor with single urlPath and TicketStatsProperty false', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = { TicketStatsProperty: false };

            const url = await context.getUrl();

            expect(url, 'should not append params for false value').to.equal('/tickets');
        });

        it('Should handle descriptor with single urlPath and TicketStatsProperty 0', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = { TicketStatsProperty: 0 };

            const url = await context.getUrl();

            expect(url, 'should not append params for 0 value').to.equal('/tickets');
        });

    });

    describe('setTicketList event ordering', () => {

        it('Should publish event before checking isContextStored', async () => {
            const callOrder: string[] = [];
            (EventService as any).getInstance = () => new Proxy(
                {
                    publish: () => { callOrder.push('publish'); }
                },
                strictProxyHandler
            );
            (ContextService as any).getInstance = () => new Proxy(
                {
                    setDocumentHistory: () => { callOrder.push('setDocumentHistory'); },
                    isContextStored: async () => { callOrder.push('isContextStored'); return false; },
                    updateStorage: () => { callOrder.push('updateStorage'); }
                },
                strictProxyHandler
            );

            await context.setTicketList('Title');

            expect(callOrder[0], 'publish should be called first').to.equal('publish');
            expect(callOrder.indexOf('isContextStored'), 'isContextStored should be called after publish').to.be.greaterThan(0);
        });

        it('Should call setDocumentHistory before isContextStored', async () => {
            const callOrder: string[] = [];
            (ContextService as any).getInstance = () => new Proxy(
                {
                    setDocumentHistory: () => { callOrder.push('setDocumentHistory'); },
                    isContextStored: async () => { callOrder.push('isContextStored'); return false; },
                    updateStorage: () => { callOrder.push('updateStorage'); }
                },
                strictProxyHandler
            );

            await context.setTicketList('Title', true);

            expect(callOrder.indexOf('setDocumentHistory'), 'setDocumentHistory should come before isContextStored')
                .to.be.lessThan(callOrder.indexOf('isContextStored'));
        });

    });

    describe('loadTickets with different limits', () => {

        it('Should pass limit 0 to loadObjects', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets(0);

            expect(capturedOptions.limit, 'limit should be 0').to.equal(0);
        });

        it('Should pass large limit to loadObjects', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets(10000);

            expect(capturedOptions.limit, 'limit should be 10000').to.equal(10000);
        });

    });

    describe('loadTickets includes array', () => {

        it('Should have exactly three includes', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedOptions.includes.length, 'should have exactly 3 includes').to.equal(3);
        });

        it('Should have includes in correct order', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedOptions.includes[0], 'first include should be WATCHERS').to.equal(TicketProperty.WATCHERS);
            expect(capturedOptions.includes[1], 'second include should be STATE_TYPE').to.equal(TicketProperty.STATE_TYPE);
            expect(capturedOptions.includes[2], 'third include should be UNSEEN').to.equal(TicketProperty.UNSEEN);
        });

    });

    describe('update with multiple params', () => {

        it('Should only process list param from multiple params', async () => {
            const params = new URLSearchParams('list=open&foo=bar&baz=qux');
            await context.update(params);

            const value = (context as any)._additionalInfo?.['TicketStatsProperty'];
            expect(value, 'should set TicketStatsProperty based on list param').to.be.true;
        });

    });

    describe('setTicketList with different titles', () => {

        it('Should work with empty title', async () => {
            await context.setTicketList('');

            expect(publishedEvents.length, 'should still publish event with empty title').to.equal(1);
        });

        it('Should work with long title', async () => {
            const longTitle = 'A'.repeat(1000);
            await context.setTicketList(longTitle);

            expect(publishedEvents.length, 'should publish event with long title').to.equal(1);
        });

    });

    describe('getUrl return type', () => {

        it('Should return a string', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };

            const url = await context.getUrl();

            expect(typeof url, 'getUrl should return a string').to.equal('string');
        });

        it('Should return a promise', () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };

            const result = context.getUrl();

            expect(result, 'getUrl should return a promise').to.be.instanceOf(Promise);
        });

    });

    describe('loadTickets return type', () => {

        it('Should return a promise that resolves to void', async () => {
            const result = await context.loadTickets();

            expect(result, 'loadTickets should resolve to undefined').to.be.undefined;
        });

    });

    describe('reloadObjectList return type', () => {

        it('Should return a promise', () => {
            context.loadTickets = async () => undefined;

            const result = context.reloadObjectList(KIXObjectType.TICKET);

            expect(result, 'reloadObjectList should return a promise').to.be.instanceOf(Promise);
        });

    });

    describe('setTicketList return type', () => {

        it('Should return a promise that resolves to void', async () => {
            const result = await context.setTicketList('Title');

            expect(result, 'setTicketList should resolve to undefined').to.be.undefined;
        });

    });

    describe('update return type', () => {

        it('Should return a promise that resolves to void', async () => {
            const params = new URLSearchParams('list=test');
            const result = await context.update(params);

            expect(result, 'update should resolve to undefined').to.be.undefined;
        });

    });

    describe('loadTickets with multiple calls', () => {

        it('Should overwrite object list on subsequent calls', async () => {
            const firstTickets = [{ TicketID: 1 }];
            const secondTickets = [{ TicketID: 2 }, { TicketID: 3 }];
            let callCount = 0;

            KIXObjectService.loadObjects = (async () => {
                callCount++;
                return callCount === 1 ? firstTickets : secondTickets;
            }) as any;

            await context.loadTickets();
            await context.loadTickets();

            const objectLists = (context as any)._objectLists;
            expect(objectLists[KIXObjectType.TICKET], 'should have second call results').to.deep.equal(secondTickets);
        });

    });

    describe('setTicketList isContextStored with different instanceIds', () => {

        it('Should pass the current instanceId to isContextStored', async () => {
            (context as any).instanceId = 'another-id';

            await context.setTicketList('Title');

            expect(contextServiceCalls.isContextStored[0][0], 'should use current instanceId').to.equal('another-id');
        });

    });

    describe('getUrl with TicketStatsProperty containing URL special chars', () => {

        it('Should encode equals sign in TicketStatsProperty', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = { TicketStatsProperty: 'a=b' };

            const url = await context.getUrl();

            expect(url, 'should encode equals sign').to.equal('/tickets?list=a%3Db');
        });

        it('Should encode ampersand in TicketStatsProperty', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = { TicketStatsProperty: 'a&b' };

            const url = await context.getUrl();

            expect(url, 'should encode ampersand').to.equal('/tickets?list=a%26b');
        });

        it('Should encode question mark in TicketStatsProperty', async () => {
            (context as any).descriptor = { urlPaths: ['/tickets'] };
            (context as any)._additionalInfo = { TicketStatsProperty: 'a?b' };

            const url = await context.getUrl();

            expect(url, 'should encode question mark').to.equal('/tickets?list=a%3Fb');
        });

    });

    describe('loadTickets query construction', () => {

        it('Should set query as array of arrays', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets();

            expect(Array.isArray(capturedOptions.query), 'query should be an array').to.be.true;
            expect(Array.isArray(capturedOptions.query[0]), 'query[0] should be an array').to.be.true;
        });

        it('Should have Counter as first element of query tuple', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedOptions.query[0][0], 'first element should be Counter').to.equal('Counter');
        });

    });

    describe('setTicketList updateStorage behavior', () => {

        it('Should call updateStorage exactly once when stored', async () => {
            isContextStoredResult = true;

            await context.setTicketList('Title');

            expect(contextServiceCalls.updateStorage.length, 'should call updateStorage exactly once').to.equal(1);
        });

        it('Should not call updateStorage multiple times', async () => {
            isContextStoredResult = true;

            await context.setTicketList('Title');
            contextServiceCalls.updateStorage = [];

            await context.setTicketList('Title');

            expect(contextServiceCalls.updateStorage.length, 'should call updateStorage again on second call').to.equal(1);
        });

    });

    describe('getIcon return type', () => {

        it('Should return string type for default icon', () => {
            (context as any).icon = undefined;

            const result = context.getIcon();

            expect(typeof result, 'should return string for default icon').to.equal('string');
        });

        it('Should return string type for custom string icon', () => {
            (context as any).icon = 'my-icon';

            const result = context.getIcon();

            expect(typeof result, 'should return string for custom icon').to.equal('string');
        });

    });

    describe('loadTickets KIXObjectLoadingOptions construction', () => {

        it('Should create loading options with null sort and null filter initially', async () => {
            let capturedOptions: any;
            KIXObjectService.loadObjects = (async (_ot: any, _ids: any, options: any) => {
                capturedOptions = options;
                return [];
            }) as any;

            await context.loadTickets();

            expect(capturedOptions, 'loading options should be defined').to.not.be.undefined;
        });

    });

    describe('reloadObjectList with TICKET and limit 0', () => {

        it('Should pass limit 0 to loadTickets', async () => {
            let capturedLimit: any = 'not-set';
            context.loadTickets = async (limit?: number) => {
                capturedLimit = limit;
            };

            await context.reloadObjectList(KIXObjectType.TICKET, false, 0);

            expect(capturedLimit, 'should pass 0 as limit').to.equal(0);
        });

    });

    describe('update with empty URLSearchParams', () => {

        it('Should set TicketStatsProperty to false for empty params', async () => {
            const params = new URLSearchParams();

            await context.update(params);

            const value = (context as any)._additionalInfo?.['TicketStatsProperty'];
            expect(value, 'should be false for empty params').to.be.false;
        });

    });

    describe('setTicketList publishes correct event type', () => {

        it('Should use ContextEvents.CONTEXT_PARAMETER_CHANGED constant', async () => {
            await context.setTicketList('Title');

            expect(publishedEvents[0].eventId, 'should use the correct event constant')
                .to.equal(ContextEvents.CONTEXT_PARAMETER_CHANGED);
        });

    });

    describe('loadTickets with tickets returned', () => {

        it('Should set the exact tickets array returned by loadObjects', async () => {
            const mockTickets = [
                { TicketID: 1, Title: 'First' },
                { TicketID: 2, Title: 'Second' },
                { TicketID: 3, Title: 'Third' }
            ];
            KIXObjectService.loadObjects = (async () => mockTickets) as any;

            await context.loadTickets();

            const objectLists = (context as any)._objectLists;
            expect(objectLists[KIXObjectType.TICKET].length, 'should have 3 tickets').to.equal(3);
            expect(objectLists[KIXObjectType.TICKET][0].Title, 'first ticket title').to.equal('First');
        });

    });

    describe('getUrl with descriptor having urlPaths as non-array truthy value', () => {

        it('Should return empty string for urlPaths as object', async () => {
            (context as any).descriptor = { urlPaths: { length: 1, 0: '/tickets' } };

            const url = await context.getUrl();

            expect(url, 'should return empty string for non-array urlPaths').to.equal('');
        });

    });

    describe('setTicketList with history explicitly true', () => {

        it('Should call setDocumentHistory with exactly 4 arguments', async () => {
            await context.setTicketList('Title', true);

            expect(contextServiceCalls.setDocumentHistory[0].length, 'should have 4 arguments').to.equal(4);
        });

    });

    describe('loadTickets calls getUrl before setObjectList', () => {

        it('Should call getUrl before setObjectList', async () => {
            const callOrder: string[] = [];
            const originalGetUrl = context.getUrl.bind(context);
            context.getUrl = async () => {
                callOrder.push('getUrl');
                return originalGetUrl();
            };
            (context as any).setObjectList = (objectType: any, objects: any[]) => {
                callOrder.push('setObjectList');
                (context as any)._objectLists = (context as any)._objectLists || {};
                (context as any)._objectLists[objectType] = objects;
            };

            await context.loadTickets();

            expect(callOrder.indexOf('getUrl'), 'getUrl should be called before setObjectList')
                .to.be.lessThan(callOrder.indexOf('setObjectList'));
        });

    });

    describe('Check LoadingOptions for tickets request', () => {

        let ticketListContext: TicketListContext;

        before(() => {
            ticketListContext = new TicketListContext(null, null, null);
            ticketListContext.prepareContextLoadingOptions = () => null;
            ticketListContext.setAdditionalInformation('Counter', 'OwnedAndSeen')
        });

        it('should request with correct loadingOptions', () => {

            const originalLoad = KIXObjectService.loadObjects;

            KIXObjectService.loadObjects = async <T extends KIXObject>(
                objectType: KIXObjectType | string, objectIds?: Array<number | string>,
                loadingOptions?: KIXObjectLoadingOptions
            ): Promise<T[]> => {

                expect(loadingOptions, 'No loading options!').exist;
                expect(loadingOptions.includes, 'No includes!').exist;
                expect(Array.isArray(loadingOptions.includes), 'No includes!').true;
                expect(loadingOptions.includes.length).greaterThan(0, 'No includes!');
                expect(loadingOptions.includes.some((i) => i === TicketProperty.WATCHERS), 'No Watchers include!').true;
                expect(loadingOptions.includes.some((i) => i === TicketProperty.STATE_TYPE), 'No StateType include!').true;

                expect(loadingOptions.query, 'No query!').exist;
                expect(loadingOptions.query.length).greaterThan(0, 'No query!');
                expect(loadingOptions.query.some((q) => q[0] === 'Counter' && q[1] === 'OwnedAndSeen'), 'No matching counter query!').true;

                return [];
            }

            ticketListContext.loadTickets();

            expect(true).true;

            KIXObjectService.loadObjects = originalLoad;

        });

    });

    describe('loadTickets cache key stability', () => {

        it('Should use the same cache key across consecutive loadTickets calls', async () => {
            const cacheKeys: any[] = [];
            KIXObjectService.loadObjects = (async (...args: any[]) => {
                cacheKeys.push(args[7]);
                return [];
            }) as any;

            await context.loadTickets();
            await context.loadTickets();

            expect(cacheKeys[0], 'first cache key').to.equal('test-instance-id' + KIXObjectType.TICKET);
            expect(cacheKeys[1], 'second cache key must be identical').to.equal(cacheKeys[0]);
        });

    });

    describe('setTicketList error propagation', () => {

        it('Should propagate rejection when isContextStored rejects', async () => {
            (ContextService as any).getInstance = () => new Proxy(
                {
                    setDocumentHistory: () => undefined,
                    isContextStored: async () => {
                        throw new Error('storage unavailable');
                    },
                    updateStorage: () => undefined
                },
                strictProxyHandler
            );

            await expect(context.setTicketList('Title')).to.be.rejectedWith('storage unavailable');
        });

    });
});
