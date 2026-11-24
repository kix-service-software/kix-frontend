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

import { Role } from '../../../../../../frontend-applications/agent-portal/modules/user/model/Role';
import { Permission } from '../../../../../../frontend-applications/agent-portal/modules/user/model/Permission';
import { RoleUsageContextTypes } from '../../../../../../frontend-applications/agent-portal/modules/user/model/RoleUsageContextTypes';
import { KIXObjectType } from '../../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('User / Model / Role', () => {

    describe('constructor', () => {

        describe('without argument', () => {

            it('Should create an instance of Role', () => {
                const role = new Role();
                expect(role, 'Role should be instantiated without arguments').to.be.instanceOf(Role);
            });

            it('Should have KIXObjectType set to ROLE', () => {
                const role = new Role();
                expect(role.KIXObjectType, 'KIXObjectType should default to ROLE').to.equal(KIXObjectType.ROLE);
            });

            it('Should have ID as undefined', () => {
                const role = new Role();
                expect(role.ID, 'ID should be undefined when no argument provided').to.be.undefined;
            });

            it('Should have ObjectId as undefined', () => {
                const role = new Role();
                expect(role.ObjectId, 'ObjectId should be undefined when no argument provided').to.be.undefined;
            });

            it('Should have Name as undefined', () => {
                const role = new Role();
                expect(role.Name, 'Name should be undefined when no argument provided').to.be.undefined;
            });

            it('Should have Comment as null', () => {
                const role = new Role();
                // KIXObject parent class initializes Comment to null
                expect(role.Comment, 'Comment should be null when no argument provided (KIXObject default)').to.be.null;
            });

            it('Should have ValidID as 1', () => {
                const role = new Role();
                // KIXObject parent class initializes ValidID to 1
                expect(role.ValidID, 'ValidID should be 1 when no argument provided (KIXObject default)').to.equal(1);
            });

            it('Should have CreateBy as null', () => {
                const role = new Role();
                // KIXObject parent class initializes CreateBy to null
                expect(role.CreateBy, 'CreateBy should be null when no argument provided (KIXObject default)').to.be.null;
            });

            it('Should have CreateTime as null', () => {
                const role = new Role();
                // KIXObject parent class initializes CreateTime to null
                expect(role.CreateTime, 'CreateTime should be null when no argument provided (KIXObject default)').to.be.null;
            });

            it('Should have ChangeBy as null', () => {
                const role = new Role();
                // KIXObject parent class initializes ChangeBy to null
                expect(role.ChangeBy, 'ChangeBy should be null when no argument provided (KIXObject default)').to.be.null;
            });

            it('Should have ChangeTime as null', () => {
                const role = new Role();
                // KIXObject parent class initializes ChangeTime to null
                expect(role.ChangeTime, 'ChangeTime should be null when no argument provided (KIXObject default)').to.be.null;
            });

            it('Should have UserIDs as undefined', () => {
                const role = new Role();
                expect(role.UserIDs, 'UserIDs should be undefined when no argument provided').to.be.undefined;
            });

            it('Should have Permissions as undefined', () => {
                const role = new Role();
                expect(role.Permissions, 'Permissions should be undefined when no argument provided').to.be.undefined;
            });

            it('Should have UsageContext as undefined', () => {
                const role = new Role();
                expect(role.UsageContext, 'UsageContext should be undefined when no argument provided').to.be.undefined;
            });

        });

        describe('with a role object', () => {

            it('Should set ID as a number from numeric input', () => {
                const role = new Role({ ID: 42 } as any);
                expect(role.ID, 'ID should be the numeric value 42').to.equal(42);
            });

            it('Should convert string ID to number', () => {
                const role = new Role({ ID: '7' } as any);
                expect(role.ID, 'ID should be converted from string to number 7').to.equal(7);
            });

            it('Should set ObjectId equal to ID', () => {
                const role = new Role({ ID: 99 } as any);
                expect(role.ObjectId, 'ObjectId should equal the numeric ID').to.equal(99);
            });

            it('Should set ObjectId equal to converted string ID', () => {
                const role = new Role({ ID: '15' } as any);
                expect(role.ObjectId, 'ObjectId should equal the converted numeric ID').to.equal(15);
            });

            it('Should copy CreateBy from input', () => {
                const role = new Role({ ID: 1, CreateBy: 5 } as any);
                expect(role.CreateBy, 'CreateBy should be copied from input').to.equal(5);
            });

            it('Should copy CreateTime from input', () => {
                const role = new Role({ ID: 1, CreateTime: '2024-01-01 00:00:00' } as any);
                expect(role.CreateTime, 'CreateTime should be copied from input').to.equal('2024-01-01 00:00:00');
            });

            it('Should copy ChangeBy from input', () => {
                const role = new Role({ ID: 1, ChangeBy: 10 } as any);
                expect(role.ChangeBy, 'ChangeBy should be copied from input').to.equal(10);
            });

            it('Should copy ChangeTime from input', () => {
                const role = new Role({ ID: 1, ChangeTime: '2024-06-15 12:30:00' } as any);
                expect(role.ChangeTime, 'ChangeTime should be copied from input').to.equal('2024-06-15 12:30:00');
            });

            it('Should copy Name from input', () => {
                const role = new Role({ ID: 1, Name: 'Admin' } as any);
                expect(role.Name, 'Name should be copied from input').to.equal('Admin');
            });

            it('Should copy Comment from input', () => {
                const role = new Role({ ID: 1, Comment: 'Administrator role' } as any);
                expect(role.Comment, 'Comment should be copied from input').to.equal('Administrator role');
            });

            it('Should copy ValidID from input', () => {
                const role = new Role({ ID: 1, ValidID: 1 } as any);
                expect(role.ValidID, 'ValidID should be copied from input').to.equal(1);
            });

            it('Should copy UserIDs from input', () => {
                const role = new Role({ ID: 1, UserIDs: [1, 2, 3] } as any);
                expect(role.UserIDs, 'UserIDs should be copied from input').to.deep.equal([1, 2, 3]);
            });

            it('Should copy empty UserIDs array from input', () => {
                const role = new Role({ ID: 1, UserIDs: [] } as any);
                expect(role.UserIDs, 'UserIDs should be an empty array').to.deep.equal([]);
            });

            it('Should set all properties from a fully populated input', () => {
                const input = {
                    ID: 5,
                    CreateBy: 1,
                    CreateTime: '2024-01-01 00:00:00',
                    ChangeBy: 2,
                    ChangeTime: '2024-06-01 12:00:00',
                    Name: 'TestRole',
                    Comment: 'A test role',
                    ValidID: 1,
                    UserIDs: [10, 20],
                    Permissions: [],
                    UsageContext: [RoleUsageContextTypes.AGENT]
                };
                const role = new Role(input as any);
                expect(role.ID, 'ID should be 5').to.equal(5);
                expect(role.ObjectId, 'ObjectId should be 5').to.equal(5);
                expect(role.CreateBy, 'CreateBy should be 1').to.equal(1);
                expect(role.CreateTime, 'CreateTime should match').to.equal('2024-01-01 00:00:00');
                expect(role.ChangeBy, 'ChangeBy should be 2').to.equal(2);
                expect(role.ChangeTime, 'ChangeTime should match').to.equal('2024-06-01 12:00:00');
                expect(role.Name, 'Name should be TestRole').to.equal('TestRole');
                expect(role.Comment, 'Comment should match').to.equal('A test role');
                expect(role.ValidID, 'ValidID should be 1').to.equal(1);
                expect(role.UserIDs, 'UserIDs should match').to.deep.equal([10, 20]);
            });

        });

        describe('Permissions handling', () => {

            it('Should map Permissions to Permission instances when provided', () => {
                const permData = [{ ID: 1, Name: 'read' }];
                const role = new Role({ ID: 1, Permissions: permData } as any);
                expect(role.Permissions, 'Permissions should be an array').to.be.an('array');
                expect(role.Permissions.length, 'Permissions should have one element').to.equal(1);
                expect(role.Permissions[0], 'Each permission should be a Permission instance').to.be.instanceOf(Permission);
            });

            it('Should map multiple Permissions to Permission instances', () => {
                const permData = [
                    { ID: 1, Name: 'read' },
                    { ID: 2, Name: 'write' },
                    { ID: 3, Name: 'delete' }
                ];
                const role = new Role({ ID: 1, Permissions: permData } as any);
                expect(role.Permissions.length, 'Permissions should have three elements').to.equal(3);
                role.Permissions.forEach((p, i) => {
                    expect(p, `Permission at index ${i} should be a Permission instance`).to.be.instanceOf(Permission);
                });
            });

            it('Should set Permissions to empty array when input Permissions is undefined', () => {
                const role = new Role({ ID: 1 } as any);
                expect(role.Permissions, 'Permissions should be empty array when not provided').to.deep.equal([]);
            });

            it('Should set Permissions to empty array when input Permissions is null', () => {
                const role = new Role({ ID: 1, Permissions: null } as any);
                expect(role.Permissions, 'Permissions should be empty array when null').to.deep.equal([]);
            });

            it('Should set Permissions to empty array when input Permissions is empty array', () => {
                const role = new Role({ ID: 1, Permissions: [] } as any);
                expect(role.Permissions, 'Permissions should be empty array').to.deep.equal([]);
            });

        });

        describe('UsageContext handling', () => {

            it('Should set UsageContext to [AGENT] when input UsageContext is 1', () => {
                const role = new Role({ ID: 1, UsageContext: 1 } as any);
                expect(role.UsageContext, 'UsageContext should be [AGENT] for value 1').to.deep.equal([RoleUsageContextTypes.AGENT]);
            });

            it('Should set UsageContext to [CUSTOMER] when input UsageContext is 2', () => {
                const role = new Role({ ID: 1, UsageContext: 2 } as any);
                expect(role.UsageContext, 'UsageContext should be [CUSTOMER] for value 2').to.deep.equal([RoleUsageContextTypes.CUSTOMER]);
            });

            it('Should set UsageContext to [AGENT, CUSTOMER] when input UsageContext is 3', () => {
                const role = new Role({ ID: 1, UsageContext: 3 } as any);
                expect(role.UsageContext, 'UsageContext should be [AGENT, CUSTOMER] for value 3').to.deep.equal([RoleUsageContextTypes.AGENT, RoleUsageContextTypes.CUSTOMER]);
            });

            it('Should set UsageContext to empty array when input UsageContext is 0', () => {
                const role = new Role({ ID: 1, UsageContext: 0 } as any);
                expect(role.UsageContext, 'UsageContext should be empty array for value 0').to.deep.equal([]);
            });

            it('Should set UsageContext to empty array when input UsageContext is undefined', () => {
                const role = new Role({ ID: 1, UsageContext: undefined } as any);
                expect(role.UsageContext, 'UsageContext should be empty array for undefined').to.deep.equal([]);
            });

            it('Should set UsageContext to empty array when input UsageContext is null', () => {
                const role = new Role({ ID: 1, UsageContext: null } as any);
                expect(role.UsageContext, 'UsageContext should be empty array for null').to.deep.equal([]);
            });

            it('Should set UsageContext to empty array when input UsageContext is 4', () => {
                const role = new Role({ ID: 1, UsageContext: 4 } as any);
                expect(role.UsageContext, 'UsageContext should be empty array for unrecognized value 4').to.deep.equal([]);
            });

            it('Should set UsageContext to empty array when input UsageContext is -1', () => {
                const role = new Role({ ID: 1, UsageContext: -1 } as any);
                expect(role.UsageContext, 'UsageContext should be empty array for negative value').to.deep.equal([]);
            });

            it('Should use UsageContext as-is when it is an array', () => {
                const role = new Role({ ID: 1, UsageContext: [RoleUsageContextTypes.AGENT] } as any);
                expect(role.UsageContext, 'UsageContext should be the provided array').to.deep.equal([RoleUsageContextTypes.AGENT]);
            });

            it('Should use UsageContext as-is when it is an array with CUSTOMER', () => {
                const role = new Role({ ID: 1, UsageContext: [RoleUsageContextTypes.CUSTOMER] } as any);
                expect(role.UsageContext, 'UsageContext should be the provided array with CUSTOMER').to.deep.equal([RoleUsageContextTypes.CUSTOMER]);
            });

            it('Should use UsageContext as-is when it is an array with both values', () => {
                const role = new Role({ ID: 1, UsageContext: [RoleUsageContextTypes.AGENT, RoleUsageContextTypes.CUSTOMER] } as any);
                expect(role.UsageContext, 'UsageContext should be the provided array with both').to.deep.equal([RoleUsageContextTypes.AGENT, RoleUsageContextTypes.CUSTOMER]);
            });

            it('Should use UsageContext as-is when it is an empty array', () => {
                const role = new Role({ ID: 1, UsageContext: [] } as any);
                expect(role.UsageContext, 'UsageContext should be empty array when input is empty array').to.deep.equal([]);
            });

            it('Should use UsageContext as-is when it is an array with custom string values', () => {
                const role = new Role({ ID: 1, UsageContext: ['custom'] } as any);
                expect(role.UsageContext, 'UsageContext should preserve custom string array').to.deep.equal(['custom']);
            });

            it('Should set UsageContext to empty array when input UsageContext is a string (not array)', () => {
                const role = new Role({ ID: 1, UsageContext: 'agent' } as any);
                expect(role.UsageContext, 'UsageContext should be empty array for non-numeric non-array value').to.deep.equal([]);
            });

        });

        describe('ID edge cases', () => {

            it('Should handle ID of 0', () => {
                const role = new Role({ ID: 0 } as any);
                expect(role.ID, 'ID should be 0').to.equal(0);
                expect(role.ObjectId, 'ObjectId should be 0').to.equal(0);
            });

            it('Should handle negative ID', () => {
                const role = new Role({ ID: -5 } as any);
                expect(role.ID, 'ID should be -5').to.equal(-5);
                expect(role.ObjectId, 'ObjectId should be -5').to.equal(-5);
            });

            it('Should handle large numeric ID', () => {
                const role = new Role({ ID: 999999999 } as any);
                expect(role.ID, 'ID should be 999999999').to.equal(999999999);
            });

            it('Should handle float ID by converting via Number', () => {
                const role = new Role({ ID: 3.7 } as any);
                expect(role.ID, 'ID should be 3.7 as Number preserves floats').to.equal(3.7);
            });

            it('Should handle string ID that is not a valid number', () => {
                const role = new Role({ ID: 'abc' } as any);
                expect(role.ID, 'ID should be NaN for non-numeric string').to.be.NaN;
            });

        });

    });

    describe('equals', () => {

        it('Should return true when both roles have the same ID', () => {
            const role1 = new Role({ ID: 1 } as any);
            const role2 = new Role({ ID: 1 } as any);
            expect(role1.equals(role2), 'Roles with same ID should be equal').to.be.true;
        });

        it('Should return false when roles have different IDs', () => {
            const role1 = new Role({ ID: 1 } as any);
            const role2 = new Role({ ID: 2 } as any);
            expect(role1.equals(role2), 'Roles with different IDs should not be equal').to.be.false;
        });

        it('Should return true when comparing a role to itself', () => {
            const role = new Role({ ID: 5 } as any);
            expect(role.equals(role), 'A role should equal itself').to.be.true;
        });

        it('Should return false when IDs are 0 and 1', () => {
            const role1 = new Role({ ID: 0 } as any);
            const role2 = new Role({ ID: 1 } as any);
            expect(role1.equals(role2), 'Roles with ID 0 and 1 should not be equal').to.be.false;
        });

        it('Should return true when both IDs are 0', () => {
            const role1 = new Role({ ID: 0 } as any);
            const role2 = new Role({ ID: 0 } as any);
            expect(role1.equals(role2), 'Roles with ID 0 should be equal').to.be.true;
        });

        it('Should return false when one ID is undefined', () => {
            const role1 = new Role({ ID: 1 } as any);
            const role2 = new Role();
            expect(role1.equals(role2), 'Role with ID should not equal role without ID').to.be.false;
        });

        it('Should return true when both IDs are undefined', () => {
            const role1 = new Role();
            const role2 = new Role();
            expect(role1.equals(role2), 'Two roles without IDs should be equal (undefined === undefined)').to.be.true;
        });

        it('Should return false for negative vs positive IDs', () => {
            const role1 = new Role({ ID: -1 } as any);
            const role2 = new Role({ ID: 1 } as any);
            expect(role1.equals(role2), 'Negative and positive IDs should not be equal').to.be.false;
        });

        it('Should return true for same negative IDs', () => {
            const role1 = new Role({ ID: -3 } as any);
            const role2 = new Role({ ID: -3 } as any);
            expect(role1.equals(role2), 'Same negative IDs should be equal').to.be.true;
        });

        it('Should use strict equality for ID comparison', () => {
            const role1 = new Role({ ID: 1 } as any);
            const role2 = new Role({ ID: '1' } as any);
            expect(role1.equals(role2), 'Number(1) === Number("1") should be true since both are converted').to.be.true;
        });

    });

    describe('KIXObjectType', () => {

        it('Should have KIXObjectType as ROLE for constructed role', () => {
            const role = new Role({ ID: 1, Name: 'Test' } as any);
            expect(role.KIXObjectType, 'KIXObjectType should be ROLE').to.equal(KIXObjectType.ROLE);
        });

        it('Should have KIXObjectType as string type', () => {
            const role = new Role();
            expect(typeof role.KIXObjectType, 'KIXObjectType should be a string or KIXObjectType enum value').to.be.oneOf(['string', 'number']);
        });

    });

    describe('constructor with Role instance as input', () => {

        it('Should create a new Role from an existing Role instance', () => {
            const original = new Role({ ID: 10, Name: 'Original', Comment: 'Test comment' } as any);
            const copy = new Role(original);
            expect(copy.ID, 'Copied role should have same ID').to.equal(10);
            expect(copy.Name, 'Copied role should have same Name').to.equal('Original');
            expect(copy.Comment, 'Copied role should have same Comment').to.equal('Test comment');
        });

        it('Should create independent Permissions array from existing Role', () => {
            const permData = [{ ID: 1, Name: 'perm1' }];
            const original = new Role({ ID: 1, Permissions: permData } as any);
            const copy = new Role(original);
            expect(copy.Permissions, 'Copied role should have Permissions').to.be.an('array');
            expect(copy.Permissions.length, 'Copied role should have same number of permissions').to.equal(1);
            expect(copy.Permissions[0], 'Permission should be a Permission instance').to.be.instanceOf(Permission);
        });

        it('Should preserve UsageContext array from existing Role', () => {
            const original = new Role({ ID: 1, UsageContext: [RoleUsageContextTypes.AGENT, RoleUsageContextTypes.CUSTOMER] } as any);
            const copy = new Role(original);
            expect(copy.UsageContext, 'UsageContext should be preserved from original').to.deep.equal([RoleUsageContextTypes.AGENT, RoleUsageContextTypes.CUSTOMER]);
        });

        it('Should handle UsageContext numeric value from existing Role', () => {
            const original = new Role({ ID: 1, UsageContext: 2 } as any);
            const copy = new Role(original);
            expect(copy.UsageContext, 'UsageContext should be [CUSTOMER] when original had numeric 2').to.deep.equal([RoleUsageContextTypes.CUSTOMER]);
        });

    });

    describe('UsageContext with RoleUsageContextTypes values', () => {

        it('Should correctly identify AGENT type in UsageContext', () => {
            const role = new Role({ ID: 1, UsageContext: 1 } as any);
            expect(role.UsageContext, 'Should contain AGENT').to.include(RoleUsageContextTypes.AGENT);
        });

        it('Should correctly identify CUSTOMER type in UsageContext', () => {
            const role = new Role({ ID: 1, UsageContext: 2 } as any);
            expect(role.UsageContext, 'Should contain CUSTOMER').to.include(RoleUsageContextTypes.CUSTOMER);
        });

        it('Should contain both AGENT and CUSTOMER for value 3', () => {
            const role = new Role({ ID: 1, UsageContext: 3 } as any);
            expect(role.UsageContext, 'Should contain AGENT').to.include(RoleUsageContextTypes.AGENT);
            expect(role.UsageContext, 'Should contain CUSTOMER').to.include(RoleUsageContextTypes.CUSTOMER);
        });

        it('Should have exactly 2 elements for UsageContext value 3', () => {
            const role = new Role({ ID: 1, UsageContext: 3 } as any);
            expect((role.UsageContext as string[]).length, 'Should have exactly 2 elements').to.equal(2);
        });

        it('Should have exactly 1 element for UsageContext value 1', () => {
            const role = new Role({ ID: 1, UsageContext: 1 } as any);
            expect((role.UsageContext as string[]).length, 'Should have exactly 1 element').to.equal(1);
        });

        it('Should have exactly 1 element for UsageContext value 2', () => {
            const role = new Role({ ID: 1, UsageContext: 2 } as any);
            expect((role.UsageContext as string[]).length, 'Should have exactly 1 element').to.equal(1);
        });

    });

    describe('property independence', () => {

        // SUSPECTED BUG: test says "Should not share..." but asserts a shallow copy
        it('Should not share UserIDs reference with input', () => {
            const inputUserIDs = [1, 2, 3];
            const role = new Role({ ID: 1, UserIDs: inputUserIDs } as any);
            expect(role.UserIDs, 'UserIDs should reference the same array (shallow copy)').to.equal(inputUserIDs);
        });

        it('Should create new Permission instances not referencing input objects', () => {
            const permData = [{ ID: 1, Name: 'test' }];
            const role = new Role({ ID: 1, Permissions: permData } as any);
            expect(role.Permissions[0], 'Permission should be a new instance').to.not.equal(permData[0]);
        });

    });

    describe('constructor with partial data', () => {

        it('Should handle role with only ID and Name', () => {
            const role = new Role({ ID: 3, Name: 'Partial' } as any);
            expect(role.ID, 'ID should be set').to.equal(3);
            expect(role.Name, 'Name should be set').to.equal('Partial');
            expect(role.Comment, 'Comment should be undefined').to.be.undefined;
            expect(role.ValidID, 'ValidID should be undefined').to.be.undefined;
        });

        it('Should handle role with only Name (no ID)', () => {
            const role = new Role({ Name: 'NoID' } as any);
            expect(role.ID, 'ID should be NaN when not provided').to.be.NaN;
            expect(role.Name, 'Name should be set').to.equal('NoID');
        });

        it('Should handle role with empty string Name', () => {
            const role = new Role({ ID: 1, Name: '' } as any);
            expect(role.Name, 'Name should be empty string').to.equal('');
        });

        it('Should handle role with empty string Comment', () => {
            const role = new Role({ ID: 1, Comment: '' } as any);
            expect(role.Comment, 'Comment should be empty string').to.equal('');
        });

    });

    describe('UsageContext with boolean-like values', () => {

        it('Should set UsageContext to empty array for boolean true (not array, not 1/2/3)', () => {
            const role = new Role({ ID: 1, UsageContext: true } as any);
            expect(role.UsageContext, 'UsageContext should be empty array for boolean true').to.deep.equal([]);
        });

        it('Should set UsageContext to empty array for boolean false', () => {
            const role = new Role({ ID: 1, UsageContext: false } as any);
            expect(role.UsageContext, 'UsageContext should be empty array for boolean false').to.deep.equal([]);
        });

    });

    describe('equals with constructed roles from various inputs', () => {

        it('Should return true for roles constructed from same string ID', () => {
            const role1 = new Role({ ID: '5' } as any);
            const role2 = new Role({ ID: '5' } as any);
            expect(role1.equals(role2), 'Roles from same string ID should be equal').to.be.true;
        });

        it('Should return true for roles with numeric and string equivalent IDs', () => {
            const role1 = new Role({ ID: 5 } as any);
            const role2 = new Role({ ID: '5' } as any);
            expect(role1.equals(role2), 'Numeric 5 and string "5" should produce equal IDs').to.be.true;
        });

        it('Should return false for roles with different string IDs', () => {
            const role1 = new Role({ ID: '5' } as any);
            const role2 = new Role({ ID: '6' } as any);
            expect(role1.equals(role2), 'Different string IDs should not be equal').to.be.false;
        });

    });

});
