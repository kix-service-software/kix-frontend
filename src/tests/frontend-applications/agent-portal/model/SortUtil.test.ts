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

import { SortUtil } from '../../../../frontend-applications/agent-portal/model/SortUtil';
import { SortOrder } from '../../../../frontend-applications/agent-portal/model/SortOrder';
import { DataType } from '../../../../frontend-applications/agent-portal/model/DataType';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Agent Portal / Model / SortUtil', () => {

    describe('sortObjects', () => {

        it('Should return undefined when objects is undefined', () => {
            const result = SortUtil.sortObjects(undefined as any, 'value');

            expect(result, 'sortObjects returns the input unchanged when it is undefined').to.be.undefined;
        });

        it('Should return null when objects is null', () => {
            const result = SortUtil.sortObjects(null as any, 'value');

            expect(result, 'sortObjects returns the input unchanged when it is null').to.be.null;
        });

        it('Should return empty array unchanged', () => {
            const objects: any[] = [];

            const result = SortUtil.sortObjects(objects, 'value');

            expect(result, 'empty array is returned unchanged').to.equal(objects);
            expect(result.length, 'empty array remains empty').to.equal(0);
        });

        it('Should return the same array reference after sorting', () => {
            const objects = [{ value: 'b' }, { value: 'a' }];

            const result = SortUtil.sortObjects(objects, 'value');

            expect(result, 'sortObjects sorts in place and returns the same reference').to.equal(objects);
            expect(result.map((o: any) => o.value), 'values are sorted ascending').to.deep.equal(['a', 'b']);
        });

        it('Should sort string values ascending by default', () => {
            const objects = [{ value: 'b' }, { value: 'a' }];

            const result = SortUtil.sortObjects(objects, 'value');

            expect(result.map((o: any) => o.value), 'default sorting uses ascending string order').to.deep.equal(['a', 'b']);
        });

        it('Should sort string values descending when SortOrder.DOWN is given', () => {
            const objects = [{ value: 'a' }, { value: 'b' }];

            const result = SortUtil.sortObjects(objects, 'value', DataType.STRING, SortOrder.DOWN);

            expect(result.map((o: any) => o.value), 'descending string order reverses ascending order').to.deep.equal(['b', 'a']);
        });

        it('Should sort numeric values as numbers when DataType.NUMBER is given', () => {
            const objects = [{ value: 10 }, { value: 2 }];

            const result = SortUtil.sortObjects(objects, 'value', DataType.NUMBER);

            expect(result.map((o: any) => o.value), 'numeric sorting orders 2 before 10').to.deep.equal([2, 10]);
        });

        it('Should sort integer values when DataType.INTEGER is given', () => {
            const objects = [{ value: 10 }, { value: 2 }];

            const result = SortUtil.sortObjects(objects, 'value', DataType.INTEGER);

            expect(result.map((o: any) => o.value), 'integer sorting orders 2 before 10').to.deep.equal([2, 10]);
        });

        it('Should sort date values ascending when DataType.DATE is given', () => {
            const objects = [
                { value: '2024-01-02T00:00:00Z' },
                { value: '2024-01-01T00:00:00Z' }
            ];

            const result = SortUtil.sortObjects(objects, 'value', DataType.DATE);

            expect(
                result.map((o: any) => o.value),
                'date sorting orders the earlier date first'
            ).to.deep.equal(['2024-01-01T00:00:00Z', '2024-01-02T00:00:00Z']);
        });

        it('Should sort date time values when DataType.DATE_TIME is given', () => {
            const objects = [
                { value: '2024-01-01T02:00:00Z' },
                { value: '2024-01-01T01:00:00Z' }
            ];

            const result = SortUtil.sortObjects(objects, 'value', DataType.DATE_TIME);

            expect(
                result.map((o: any) => o.value),
                'date time sorting orders the earlier timestamp first'
            ).to.deep.equal(['2024-01-01T01:00:00Z', '2024-01-01T02:00:00Z']);
        });

        it('Should treat values as strings when dataType is omitted', () => {
            const objects = [{ value: '10' }, { value: '2' }];

            const result = SortUtil.sortObjects(objects, 'value');

            expect(
                result.map((o: any) => o.value),
                'omitted dataType uses string comparison, so "10" sorts before "2"'
            ).to.deep.equal(['10', '2']);
        });

        it('Should sort missing string properties before present properties', () => {
            const objects = [{ value: 'a' }, {}] as any[];

            const result = SortUtil.sortObjects(objects, 'value', DataType.STRING);

            expect(
                result.map((o: any) => o.value),
                'undefined property values are treated as non-string values and sorted first'
            ).to.deep.equal([undefined, 'a']);
        });

        it('Should break ties for equal dates by ObjectId ascending', () => {
            const objects = [
                { value: '2024-01-01T00:00:00Z', ObjectId: 2 },
                { value: '2024-01-01T00:00:00Z', ObjectId: 1 }
            ];

            const result = SortUtil.sortObjects(objects, 'value', DataType.DATE, SortOrder.UP);

            expect(
                result.map((o: any) => o.ObjectId),
                'equal date values are ordered by numeric ObjectId ascending'
            ).to.deep.equal([1, 2]);
        });

        it('Should break ties for equal dates by ObjectId descending when descending sort is requested', () => {
            const objects = [
                { value: '2024-01-01T00:00:00Z', ObjectId: 2 },
                { value: '2024-01-01T00:00:00Z', ObjectId: 1 }
            ];

            const result = SortUtil.sortObjects(objects, 'value', DataType.DATE, SortOrder.DOWN);

            expect(
                result.map((o: any) => o.ObjectId),
                'equal date values use the requested descending ObjectId tie break'
            ).to.deep.equal([2, 1]);
        });

        it('Should preserve original order for equal strings because no ObjectId tie break is applied', () => {
            const objects = [
                { value: 'a', ObjectId: 2 },
                { value: 'a', ObjectId: 1 }
            ];

            const result = SortUtil.sortObjects(objects, 'value', DataType.STRING, SortOrder.UP);

            expect(
                result.map((o: any) => o.ObjectId),
                'equal string values do not trigger ObjectId tie breaking'
            ).to.deep.equal([2, 1]);
        });

    });

    describe('multiSortObjects', () => {

        it('Should return undefined when objects is undefined', () => {
            const result = SortUtil.multiSortObjects(undefined as any, ['value']);

            expect(result, 'multiSortObjects returns the input unchanged when it is undefined').to.be.undefined;
        });

        it('Should return null when objects is null', () => {
            const result = SortUtil.multiSortObjects(null as any, ['value']);

            expect(result, 'multiSortObjects returns the input unchanged when it is null').to.be.null;
        });

        it('Should return empty array unchanged', () => {
            const objects: any[] = [];

            const result = SortUtil.multiSortObjects(objects, ['value']);

            expect(result, 'empty array is returned unchanged').to.equal(objects);
            expect(result.length, 'empty array remains empty').to.equal(0);
        });

        it('Should return the same array reference after sorting', () => {
            const objects = [{ value: 'b' }, { value: 'a' }];

            const result = SortUtil.multiSortObjects(objects, ['value']);

            expect(result, 'multiSortObjects sorts in place and returns the same reference').to.equal(objects);
            expect(result.map((o: any) => o.value), 'values are sorted ascending').to.deep.equal(['a', 'b']);
        });

        it('Should sort by a single property', () => {
            const objects = [{ value: 'b' }, { value: 'a' }];

            const result = SortUtil.multiSortObjects(objects, ['value']);

            expect(result.map((o: any) => o.value), 'single property sorting uses ascending string order').to.deep.equal(['a', 'b']);
        });

        it('Should sort by multiple string properties', () => {
            const objects = [
                { first: 'x', second: 'b' },
                { first: 'x', second: 'a' },
                { first: 'a', second: 'z' }
            ];

            const result = SortUtil.multiSortObjects(objects, ['first', 'second']);

            expect(
                result.map((o: any) => [o.first, o.second]),
                'later properties are used when earlier properties are equal'
            ).to.deep.equal([
                ['a', 'z'],
                ['x', 'a'],
                ['x', 'b']
            ]);
        });

        it('Should apply data types per property', () => {
            const objects = [
                { first: 'x', second: 10 },
                { first: 'x', second: 2 }
            ];

            const result = SortUtil.multiSortObjects(
                objects,
                ['first', 'second'],
                [DataType.STRING, DataType.NUMBER]
            );

            expect(
                result.map((o: any) => o.second),
                'second property is sorted numerically when DataType.NUMBER is configured'
            ).to.deep.equal([2, 10]);
        });

        it('Should apply sort orders per property', () => {
            const objects = [
                { first: 'x', second: 2 },
                { first: 'x', second: 10 }
            ];

            const result = SortUtil.multiSortObjects(
                objects,
                ['first', 'second'],
                [DataType.STRING, DataType.NUMBER],
                [SortOrder.UP, SortOrder.DOWN]
            );

            expect(
                result.map((o: any) => o.second),
                'second property is sorted descending when SortOrder.DOWN is configured'
            ).to.deep.equal([10, 2]);
        });

        it('Should default missing data types to string', () => {
            const objects = [
                { first: 'x', second: '10' },
                { first: 'x', second: '2' }
            ];

            const result = SortUtil.multiSortObjects(
                objects,
                ['first', 'second'],
                [DataType.STRING]
            );

            expect(
                result.map((o: any) => o.second),
                'missing dataType entries fall back to string comparison'
            ).to.deep.equal(['10', '2']);
        });

        it('Should default missing sort orders to ascending', () => {
            const objects = [
                { first: 'x', second: 10 },
                { first: 'x', second: 2 }
            ];

            const result = SortUtil.multiSortObjects(
                objects,
                ['first', 'second'],
                [DataType.STRING, DataType.NUMBER],
                [SortOrder.UP]
            );

            expect(
                result.map((o: any) => o.second),
                'missing sortOrder entries fall back to ascending order'
            ).to.deep.equal([2, 10]);
        });

    });

    describe('multiSort', () => {

        it('Should compare string properties by default', () => {
            const result = SortUtil.multiSort(
                { value: 'b' } as any,
                { value: 'a' } as any,
                0,
                ['value']
            );

            expect(result, 'default multiSort uses ascending string comparison').to.be.above(0);
        });

        it('Should compare date properties when DataType.DATE is given', () => {
            const result = SortUtil.multiSort(
                { value: '2024-01-02T00:00:00Z' } as any,
                { value: '2024-01-01T00:00:00Z' } as any,
                0,
                ['value'],
                [DataType.DATE],
                [SortOrder.UP]
            );

            expect(result, 'date comparison returns the positive day difference for a later date').to.equal(86400000);
        });

        it('Should compare date time properties when DataType.DATE_TIME is given', () => {
            const result = SortUtil.multiSort(
                { value: '2024-01-01T02:00:00Z' } as any,
                { value: '2024-01-01T01:00:00Z' } as any,
                0,
                ['value'],
                [DataType.DATE_TIME],
                [SortOrder.UP]
            );

            expect(result, 'date time comparison returns the positive hour difference for a later timestamp').to.equal(3600000);
        });

        it('Should compare number properties when DataType.NUMBER is given', () => {
            const result = SortUtil.multiSort(
                { value: 10 } as any,
                { value: 2 } as any,
                0,
                ['value'],
                [DataType.NUMBER],
                [SortOrder.UP]
            );

            expect(result, 'number comparison returns the arithmetic difference').to.equal(8);
        });

        it('Should compare integer properties when DataType.INTEGER is given', () => {
            const result = SortUtil.multiSort(
                { value: 10 } as any,
                { value: 2 } as any,
                0,
                ['value'],
                [DataType.INTEGER],
                [SortOrder.UP]
            );

            expect(result, 'integer comparison uses numeric comparison').to.equal(8);
        });

        it('Should fall back to string for unknown, undefined, empty, missing, or falsy dataType entries', () => {
            const a = { value: '10' } as any;
            const b = { value: '2' } as any;

            const unknownType = SortUtil.multiSort(a, b, 0, ['value'], ['unknown' as any], [SortOrder.UP]);
            expect(unknownType, 'unknown data types fall back to string comparison').to.be.below(0);

            const undefinedTypes = SortUtil.multiSort(a, b, 0, ['value'], undefined, [SortOrder.UP]);
            expect(undefinedTypes, 'undefined dataType array falls back to string comparison').to.be.below(0);

            const emptyTypes = SortUtil.multiSort(a, b, 0, ['value'], [], [SortOrder.UP]);
            expect(emptyTypes, 'empty dataType array falls back to string comparison').to.be.below(0);

            const falsyEntry = SortUtil.multiSort(a, b, 0, ['value'], [undefined] as any, [SortOrder.UP]);
            expect(falsyEntry, 'falsy dataType entry falls back to string comparison').to.be.below(0);
        });

        it('Should fall back to ascending for undefined, empty, missing, or falsy sortOrder entries', () => {
            const a = { value: 'b' } as any;
            const b = { value: 'a' } as any;

            const undefinedOrder = SortUtil.multiSort(a, b, 0, ['value'], [DataType.STRING], undefined);
            expect(undefinedOrder, 'undefined sortOrder array falls back to ascending order').to.be.above(0);

            const emptyOrder = SortUtil.multiSort(a, b, 0, ['value'], [DataType.STRING], []);
            expect(emptyOrder, 'empty sortOrder array falls back to ascending order').to.be.above(0);

            const falsyEntry = SortUtil.multiSort(a, b, 0, ['value'], [DataType.STRING], [undefined] as any);
            expect(falsyEntry, 'falsy sortOrder entry falls back to ascending order').to.be.above(0);
        });

        it('Should apply descending order for the current property', () => {
            const result = SortUtil.multiSort(
                { value: 'b' } as any,
                { value: 'a' } as any,
                0,
                ['value'],
                [DataType.STRING],
                [SortOrder.DOWN]
            );

            expect(result, 'descending order reverses the string comparison').to.be.below(0);
        });

        it('Should recurse to the next property when current comparison is equal', () => {
            const result = SortUtil.multiSort(
                { first: 'x', second: 'b' } as any,
                { first: 'x', second: 'a' } as any,
                0,
                ['first', 'second'],
                [DataType.STRING, DataType.STRING],
                [SortOrder.UP, SortOrder.UP]
            );

            expect(result, 'equal first properties cause comparison of the second property').to.be.above(0);
        });

        it('Should return 0 when all compared properties are equal', () => {
            const result = SortUtil.multiSort(
                { first: 'x', second: 'a' } as any,
                { first: 'x', second: 'a' } as any,
                0,
                ['first', 'second'],
                [DataType.STRING, DataType.STRING],
                [SortOrder.UP, SortOrder.UP]
            );

            expect(result, 'all equal properties produce an equal comparison').to.equal(0);
        });

        it('Should stop at the last property and return 0 when equal', () => {
            const result = SortUtil.multiSort(
                { first: 'x' } as any,
                { first: 'x' } as any,
                0,
                ['first'],
                [DataType.STRING],
                [SortOrder.UP]
            );

            expect(result, 'the final property is not recursed beyond its index').to.equal(0);
        });

        it('Should place non-numbers after numbers for number sorting because notNumberBefore is false', () => {
            const nonNumberFirst = SortUtil.multiSort(
                { value: 'x' } as any,
                { value: 1 } as any,
                0,
                ['value'],
                [DataType.NUMBER],
                [SortOrder.UP]
            );
            expect(nonNumberFirst, 'non-numeric first value is sorted after numeric second value').to.equal(1);

            const numberFirst = SortUtil.multiSort(
                { value: 1 } as any,
                { value: 'x' } as any,
                0,
                ['value'],
                [DataType.NUMBER],
                [SortOrder.UP]
            );
            expect(numberFirst, 'numeric first value is sorted before non-numeric second value').to.equal(-1);
        });

        it('Should reverse non-number placement for descending number sorting', () => {
            const nonNumberFirst = SortUtil.multiSort(
                { value: 'x' } as any,
                { value: 1 } as any,
                0,
                ['value'],
                [DataType.NUMBER],
                [SortOrder.DOWN]
            );
            expect(nonNumberFirst, 'descending order reverses non-numeric placement').to.equal(-1);

            const numberFirst = SortUtil.multiSort(
                { value: 1 } as any,
                { value: 'x' } as any,
                0,
                ['value'],
                [DataType.NUMBER],
                [SortOrder.DOWN]
            );
            expect(numberFirst, 'descending order reverses numeric versus non-numeric placement').to.equal(1);
        });

        it('Should return a non-zero string comparison for an empty property list', () => {
            const result = SortUtil.multiSort({} as any, {} as any, 0, []);

            expect(result, 'missing property values are compared as non-strings').to.equal(-1);
        });

        it('Should use later property types and directions on recursion', () => {
            const result = SortUtil.multiSort(
                { first: 'x', second: 10 } as any,
                { first: 'x', second: 2 } as any,
                0,
                ['first', 'second'],
                [DataType.STRING, DataType.NUMBER],
                [SortOrder.UP, SortOrder.DOWN]
            );

            expect(result, 'recursive comparison uses the data type and sort order of the second property').to.equal(-8);
        });

        it('Should return current non-zero result without evaluating later properties', () => {
            const result = SortUtil.multiSort(
                { first: 'b', second: 'a' } as any,
                { first: 'a', second: 'z' } as any,
                0,
                ['first', 'second'],
                [DataType.STRING, DataType.STRING],
                [SortOrder.UP, SortOrder.UP]
            );

            expect(result, 'a non-zero first comparison short-circuits later properties').to.be.above(0);
        });

    });

    describe('compareObjects', () => {

        it('Should compare date values and ignore ObjectId when dates differ', () => {
            const result = SortUtil.compareObjects(
                { value: '2024-01-01T00:00:00Z', ObjectId: 2 } as any,
                { value: '2024-01-02T00:00:00Z', ObjectId: 1 } as any,
                'value',
                DataType.DATE,
                SortOrder.UP
            );

            expect(result, 'unequal dates are decided by the date difference alone').to.equal(-86400000);
        });

        it('Should compare date values descending when requested', () => {
            const result = SortUtil.compareObjects(
                { value: '2024-01-01T00:00:00Z', ObjectId: 1 } as any,
                { value: '2024-01-02T00:00:00Z', ObjectId: 2 } as any,
                'value',
                DataType.DATE,
                SortOrder.DOWN
            );

            expect(result, 'descending date comparison reverses the date difference').to.equal(86400000);
        });

        it('Should break equal date comparisons by numeric ObjectId', () => {
            const result = SortUtil.compareObjects(
                { value: '2024-01-01T00:00:00Z', ObjectId: 2 } as any,
                { value: '2024-01-01T00:00:00Z', ObjectId: 1 } as any,
                'value',
                DataType.DATE,
                SortOrder.UP
            );

            expect(result, 'equal dates fall back to numeric ObjectId comparison').to.equal(1);
        });

        it('Should break equal date comparisons by string ObjectId', () => {
            const result = SortUtil.compareObjects(
                { value: '2024-01-01T00:00:00Z', ObjectId: 'b' } as any,
                { value: '2024-01-01T00:00:00Z', ObjectId: 'a' } as any,
                'value',
                DataType.DATE,
                SortOrder.UP
            );

            expect(result, 'equal dates fall back to string ObjectId comparison').to.be.above(0);
        });

        it('Should break equal date time comparisons by ObjectId', () => {
            const result = SortUtil.compareObjects(
                { value: '2024-01-01T00:00:00Z', ObjectId: 1 } as any,
                { value: '2024-01-01T00:00:00Z', ObjectId: 2 } as any,
                'value',
                DataType.DATE_TIME,
                SortOrder.UP
            );

            expect(result, 'equal date time values fall back to ObjectId comparison').to.equal(-1);
        });

        it('Should compare number values and ignore ObjectId when numbers differ', () => {
            const result = SortUtil.compareObjects(
                { value: 1, ObjectId: 2 } as any,
                { value: 2, ObjectId: 1 } as any,
                'value',
                DataType.NUMBER,
                SortOrder.UP
            );

            expect(result, 'unequal numbers are decided by the numeric difference alone').to.equal(-1);
        });

        it('Should break equal number comparisons by ObjectId', () => {
            const result = SortUtil.compareObjects(
                { value: 5, ObjectId: 2 } as any,
                { value: 5, ObjectId: 1 } as any,
                'value',
                DataType.NUMBER,
                SortOrder.UP
            );

            expect(result, 'equal numbers fall back to ObjectId comparison').to.equal(1);
        });

        it('Should break equal integer comparisons by ObjectId', () => {
            const result = SortUtil.compareObjects(
                { value: 5, ObjectId: 'b' } as any,
                { value: 5, ObjectId: 'a' } as any,
                'value',
                DataType.INTEGER,
                SortOrder.UP
            );

            expect(result, 'equal integers fall back to ObjectId comparison').to.be.above(0);
        });

        it('Should compare string values without ObjectId tie break when equal', () => {
            const result = SortUtil.compareObjects(
                { value: 'a', ObjectId: 2 } as any,
                { value: 'a', ObjectId: 1 } as any,
                'value',
                DataType.STRING,
                SortOrder.UP
            );

            expect(result, 'equal strings do not trigger ObjectId tie breaking').to.equal(0);
        });

        it('Should fall back to string for unknown and undefined dataType', () => {
            const unknownType = SortUtil.compareObjects(
                { value: 'b' } as any,
                { value: 'a' } as any,
                'value',
                'unknown' as any,
                SortOrder.UP
            );
            expect(unknownType, 'unknown dataType uses string comparison').to.be.above(0);

            const undefinedType = SortUtil.compareObjects(
                { value: 'b' } as any,
                { value: 'a' } as any,
                'value',
                undefined as any,
                SortOrder.UP
            );
            expect(undefinedType, 'undefined dataType uses string comparison').to.be.above(0);
        });

        it('Should sort missing string property before present string property', () => {
            const result = SortUtil.compareObjects(
                {} as any,
                { value: 'a' } as any,
                'value',
                DataType.STRING,
                SortOrder.UP
            );

            expect(result, 'undefined property values are treated as non-string values').to.equal(-1);
        });

        it('Should use descending order for ObjectId tie break when date comparison is equal and descending requested', () => {
            const result = SortUtil.compareObjects(
                { value: '2024-01-01T00:00:00Z', ObjectId: 2 } as any,
                { value: '2024-01-01T00:00:00Z', ObjectId: 1 } as any,
                'value',
                DataType.DATE,
                SortOrder.DOWN
            );

            expect(result, 'equal descending date comparisons use descending ObjectId comparison').to.equal(-1);
        });

    });

    describe('compareValues', () => {

        it('Should compare strings ascending by default', () => {
            const result = SortUtil.compareValues('b', 'a', DataType.STRING);

            expect(result, 'default sortOrder is ascending').to.be.above(0);
        });

        it('Should compare strings with explicit ascending', () => {
            const result = SortUtil.compareValues('b', 'a', DataType.STRING, SortOrder.UP);

            expect(result, 'explicit ascending string comparison returns a positive value').to.be.above(0);
        });

        it('Should not reverse string comparison for descending because comparator reverses twice', () => {
            const up = SortUtil.compareValues('b', 'a', DataType.STRING, SortOrder.UP);
            const down = SortUtil.compareValues('b', 'a', DataType.STRING, SortOrder.DOWN);

            // SUSPECTED BUG: sortOrder DOWN is applied twice, so descending does not reverse the natural order.
            expect(down, 'descending result remains equal to ascending result').to.equal(up);
            expect(down, 'descending result remains positive for b versus a').to.be.above(0);
        });

        it('Should compare numbers ascending', () => {
            const result = SortUtil.compareValues(2, 1, DataType.NUMBER, SortOrder.UP);

            expect(result, 'ascending numeric comparison returns the positive difference').to.equal(1);
        });

        it('Should not reverse number comparison for descending because comparator reverses twice', () => {
            const up = SortUtil.compareValues(2, 1, DataType.NUMBER, SortOrder.UP);
            const down = SortUtil.compareValues(2, 1, DataType.NUMBER, SortOrder.DOWN);

            // SUSPECTED BUG: sortOrder DOWN is applied twice, so descending does not reverse the natural order.
            expect(down, 'descending numeric result remains equal to ascending result').to.equal(up);
            expect(down, 'descending numeric result remains positive for 2 versus 1').to.equal(1);
        });

        it('Should compare dates ascending', () => {
            const result = SortUtil.compareValues(
                '2024-01-02T00:00:00Z',
                '2024-01-01T00:00:00Z',
                DataType.DATE,
                SortOrder.UP
            );

            expect(result, 'ascending date comparison returns the positive day difference').to.equal(86400000);
        });

        it('Should not reverse date comparison for descending because comparator reverses twice', () => {
            const up = SortUtil.compareValues(
                '2024-01-02T00:00:00Z',
                '2024-01-01T00:00:00Z',
                DataType.DATE,
                SortOrder.UP
            );
            const down = SortUtil.compareValues(
                '2024-01-02T00:00:00Z',
                '2024-01-01T00:00:00Z',
                DataType.DATE,
                SortOrder.DOWN
            );

            // SUSPECTED BUG: sortOrder DOWN is applied twice, so descending does not reverse the natural order.
            expect(down, 'descending date result remains equal to ascending result').to.equal(up);
            expect(down, 'descending date result remains positive for the later date').to.equal(86400000);
        });

        it('Should compare date time and integer values', () => {
            const dateTime = SortUtil.compareValues(
                '2024-01-01T02:00:00Z',
                '2024-01-01T01:00:00Z',
                DataType.DATE_TIME,
                SortOrder.UP
            );
            expect(dateTime, 'date time comparison returns the positive hour difference').to.equal(3600000);

            const integer = SortUtil.compareValues(2, 1, DataType.INTEGER, SortOrder.UP);
            expect(integer, 'integer comparison returns the positive difference').to.equal(1);
        });

        it('Should fall back to string for undefined and unknown dataType', () => {
            const undefinedType = SortUtil.compareValues('b', 'a', undefined as any, SortOrder.UP);
            expect(undefinedType, 'undefined dataType uses string comparison').to.be.above(0);

            const unknownType = SortUtil.compareValues('b', 'a', 'unknown' as any, SortOrder.UP);
            expect(unknownType, 'unknown dataType uses string comparison').to.be.above(0);
        });

        it('Should return 0 for equal values', () => {
            const stringResult = SortUtil.compareValues('a', 'a', DataType.STRING, SortOrder.UP);
            expect(stringResult, 'equal strings compare as equal').to.equal(0);

            const numberResult = SortUtil.compareValues(1, 1, DataType.NUMBER, SortOrder.UP);
            expect(numberResult, 'equal numbers compare as equal').to.equal(0);

            const dateResult = SortUtil.compareValues(
                '2024-01-01T00:00:00Z',
                '2024-01-01T00:00:00Z',
                DataType.DATE,
                SortOrder.UP
            );
            expect(dateResult, 'equal dates compare as equal').to.equal(0);
        });

    });

    describe('compareString', () => {

        it('Should return 0 for equal strings', () => {
            const result = SortUtil.compareString('a', 'a');

            expect(result, 'identical strings compare as equal').to.equal(0);
        });

        it('Should return 0 for case-insensitively equal strings', () => {
            const result = SortUtil.compareString('a', 'A');

            expect(result, 'base sensitivity treats upper and lower case as equal').to.equal(0);
        });

        it('Should return negative when a sorts before b', () => {
            const result = SortUtil.compareString('a', 'b');

            expect(result, 'a before b produces a negative comparison').to.be.below(0);
        });

        it('Should return positive when a sorts after b', () => {
            const result = SortUtil.compareString('b', 'a');

            expect(result, 'a after b produces a positive comparison').to.be.above(0);
        });

        it('Should reverse result for descending order', () => {
            const result = SortUtil.compareString('b', 'a', SortOrder.DOWN);

            expect(result, 'descending order reverses a positive string comparison').to.be.below(0);
        });

        it('Should return -1 ascending when a is not a string', () => {
            const result = SortUtil.compareString(1 as any, 'a');

            expect(result, 'non-string first value is sorted before string second value').to.equal(-1);
        });

        it('Should return 1 descending when a is not a string', () => {
            const result = SortUtil.compareString(1 as any, 'a', SortOrder.DOWN);

            expect(result, 'descending order reverses the non-string first value branch').to.equal(1);
        });

        it('Should return 1 ascending when b is not a string', () => {
            const result = SortUtil.compareString('a', 1 as any);

            expect(result, 'non-string second value is sorted after string first value').to.equal(1);
        });

        it('Should return -1 descending when b is not a string', () => {
            const result = SortUtil.compareString('a', 1 as any, SortOrder.DOWN);

            expect(result, 'descending order reverses the non-string second value branch').to.equal(-1);
        });

        it('Should return -1 when both values are non strings because a is checked first', () => {
            const result = SortUtil.compareString(1 as any, 2 as any);

            // SUSPECTED BUG: two non-string values are not treated as equal; the first value is always sorted before the second.
            expect(result, 'the first non-string value wins before equality can be considered').to.equal(-1);
        });

    });

    describe('compareNumber', () => {

        it('Should return negative when first number is smaller', () => {
            const result = SortUtil.compareNumber(1, 2);

            expect(result, 'smaller first number produces negative difference').to.equal(-1);
        });

        it('Should return positive when first number is larger', () => {
            const result = SortUtil.compareNumber(2, 1);

            expect(result, 'larger first number produces positive difference').to.equal(1);
        });

        it('Should return 0 for equal numbers', () => {
            const result = SortUtil.compareNumber(1, 1);

            expect(result, 'equal numbers compare as equal').to.equal(0);
        });

        it('Should compare numeric strings by numeric value', () => {
            const result = SortUtil.compareNumber('2', '10');

            expect(result, 'numeric strings are converted to numbers before subtraction').to.equal(-8);
        });

        it('Should return 0 when both values are non numeric', () => {
            const strings = SortUtil.compareNumber('x', 'y');
            expect(strings, 'two NaN-producing strings compare as equal').to.equal(0);

            const undefinedAndNaN = SortUtil.compareNumber(undefined, NaN);
            expect(undefinedAndNaN, 'undefined and NaN compare as equal').to.equal(0);

            const nullAndInvalidString = SortUtil.compareNumber(null, 'x');
            expect(nullAndInvalidString, 'null and NaN-producing string compare as equal').to.equal(0);
        });

        it('Should place non numeric before numeric by default', () => {
            const result = SortUtil.compareNumber('x', 1);

            expect(result, 'default notNumberBefore true sorts non-numeric first value before numeric second value').to.equal(-1);
        });

        it('Should place numeric after non numeric by default when only b is non numeric', () => {
            const result = SortUtil.compareNumber(1, 'x');

            expect(result, 'default notNumberBefore true sorts numeric first value after non-numeric second value').to.equal(1);
        });

        it('Should reverse non numeric ordering when notNumberBefore is false', () => {
            const nonNumericFirst = SortUtil.compareNumber('x', 1, SortOrder.UP, false);
            expect(nonNumericFirst, 'notNumberBefore false sorts non-numeric first value after numeric second value').to.equal(1);

            const numericFirst = SortUtil.compareNumber(1, 'x', SortOrder.UP, false);
            expect(numericFirst, 'notNumberBefore false sorts numeric first value before non-numeric second value').to.equal(-1);
        });

        it('Should reverse ordering for descending order', () => {
            const result = SortUtil.compareNumber(2, 1, SortOrder.DOWN);

            expect(result, 'descending order reverses the numeric difference').to.equal(-1);
        });

        it('Should return 0 for two non numeric values even in descending order', () => {
            const result = SortUtil.compareNumber('x', 'y', SortOrder.DOWN);

            expect(result, 'both invalid values return before descending reversal').to.equal(0);
        });

        it('Should treat empty string as zero', () => {
            const equalZero = SortUtil.compareNumber('', 0);
            expect(equalZero, 'empty string converts to zero').to.equal(0);

            const belowOne = SortUtil.compareNumber('', 1);
            expect(belowOne, 'empty string as zero is smaller than one').to.equal(-1);

            const aboveZero = SortUtil.compareNumber(1, '');
            expect(aboveZero, 'one is larger than empty string as zero').to.equal(1);
        });

        it('Should treat boolean values as numbers', () => {
            const falseZero = SortUtil.compareNumber(false, 0);
            expect(falseZero, 'false converts to zero').to.equal(0);

            const trueOne = SortUtil.compareNumber(true, 1);
            expect(trueOne, 'true converts to one').to.equal(0);

            const trueAboveZero = SortUtil.compareNumber(true, 0);
            expect(trueAboveZero, 'true as one is larger than zero').to.equal(1);
        });

        it('Should treat null as non numeric even though Number(null) is zero', () => {
            const nullBeforeZero = SortUtil.compareNumber(null, 0);
            expect(nullBeforeZero, 'null is handled by the null guard, not by Number(null)').to.equal(-1);

            const zeroAfterNull = SortUtil.compareNumber(0, null);
            expect(zeroAfterNull, 'numeric value is sorted after null by default').to.equal(1);
        });

        it('Should use ascending and notNumberBefore true by default', () => {
            const nonNumericDefault = SortUtil.compareNumber('x', 1);
            expect(nonNumericDefault, 'default notNumberBefore true sorts non-numeric values first').to.equal(-1);

            const numericDefault = SortUtil.compareNumber(1, 2);
            expect(numericDefault, 'default sortOrder is ascending').to.equal(-1);
        });

    });

    describe('compareDate', () => {

        it('Should return negative when first date is earlier', () => {
            const result = SortUtil.compareDate(
                '2024-01-01T00:00:00Z',
                '2024-01-02T00:00:00Z'
            );

            expect(result, 'earlier first date produces negative millisecond difference').to.equal(-86400000);
        });

        it('Should return positive when first date is later', () => {
            const result = SortUtil.compareDate(
                '2024-01-02T00:00:00Z',
                '2024-01-01T00:00:00Z'
            );

            expect(result, 'later first date produces positive millisecond difference').to.equal(86400000);
        });

        it('Should return 0 for equal dates', () => {
            const result = SortUtil.compareDate(
                '2024-01-01T00:00:00Z',
                '2024-01-01T00:00:00Z'
            );

            expect(result, 'equal dates compare as equal').to.equal(0);
        });

        it('Should reverse result for descending order', () => {
            const result = SortUtil.compareDate(
                '2024-01-01T00:00:00Z',
                '2024-01-02T00:00:00Z',
                SortOrder.DOWN
            );

            expect(result, 'descending order reverses the millisecond difference').to.equal(86400000);
        });

        it('Should return -1 when a is undefined', () => {
            const result = SortUtil.compareDate(undefined as any, '2024-01-01T00:00:00Z');

            expect(result, 'undefined first date is sorted before valid second date').to.equal(-1);
        });

        it('Should return -1 when a is empty string', () => {
            const result = SortUtil.compareDate('', '2024-01-01T00:00:00Z');

            expect(result, 'empty first date is sorted before valid second date').to.equal(-1);
        });

        it('Should return 1 when b is undefined', () => {
            const result = SortUtil.compareDate('2024-01-01T00:00:00Z', undefined as any);

            expect(result, 'undefined second date is sorted after valid first date').to.equal(1);
        });

        it('Should return 1 when b is empty string', () => {
            const result = SortUtil.compareDate('2024-01-01T00:00:00Z', '');

            expect(result, 'empty second date is sorted after valid first date').to.equal(1);
        });

        it('Should return -1 when both dates are missing because a is checked first', () => {
            const up = SortUtil.compareDate(undefined as any, undefined as any);
            const down = SortUtil.compareDate(undefined as any, undefined as any, SortOrder.DOWN);

            // SUSPECTED BUG: two missing dates are not treated as equal; the first value is always sorted before the second.
            expect(up, 'missing first value wins before missing second value is considered').to.equal(-1);
            expect(down, 'descending order reverses the missing-first-value branch').to.equal(1);
        });

        it('Should return NaN when a is an invalid date string', () => {
            const result = SortUtil.compareDate('not-a-date', '2024-01-01T00:00:00Z');

            expect(Number.isNaN(result), 'invalid first date produces NaN from getTime subtraction').to.be.true;
        });

        it('Should return NaN when b is an invalid date string and a is valid', () => {
            const result = SortUtil.compareDate('2024-01-01T00:00:00Z', 'not-a-date');

            expect(Number.isNaN(result), 'invalid second date produces NaN from getTime subtraction').to.be.true;
        });

        it('Should return NaN when both dates are invalid', () => {
            const result = SortUtil.compareDate('not-a-date', 'also-not-a-date');

            expect(Number.isNaN(result), 'two invalid dates produce NaN from getTime subtraction').to.be.true;
        });

        it('Should prefer missing value guards over invalid date parsing', () => {
            const emptyBeforeInvalid = SortUtil.compareDate('', 'not-a-date');
            expect(emptyBeforeInvalid, 'empty first date triggers guard before invalid second date').to.equal(-1);

            const invalidBeforeMissingSecond = SortUtil.compareDate('not-a-date', undefined as any);
            expect(invalidBeforeMissingSecond, 'undefined second date triggers guard before invalid first date').to.equal(1);

            const invalidBeforeEmptySecond = SortUtil.compareDate('not-a-date', '');
            expect(invalidBeforeEmptySecond, 'empty second date triggers guard before invalid first date').to.equal(1);
        });

    });

    describe('compareObjectByObjectId', () => {

        it('Should compare numeric ObjectIds ascending', () => {
            const result = SortUtil.compareObjectByObjectId(
                { ObjectId: 1 } as any,
                { ObjectId: 2 } as any,
                SortOrder.UP
            );

            expect(result, 'numeric ObjectIds are compared numerically').to.equal(-1);
        });

        it('Should compare numeric ObjectIds descending', () => {
            const result = SortUtil.compareObjectByObjectId(
                { ObjectId: 2 } as any,
                { ObjectId: 1 } as any,
                SortOrder.DOWN
            );

            expect(result, 'descending numeric ObjectId comparison reverses the difference').to.equal(-1);
        });

        it('Should return 0 for equal numeric ObjectIds', () => {
            const result = SortUtil.compareObjectByObjectId(
                { ObjectId: 1 } as any,
                { ObjectId: 1 } as any,
                SortOrder.UP
            );

            expect(result, 'equal numeric ObjectIds compare as equal').to.equal(0);
        });

        it('Should compare string ObjectIds ascending', () => {
            const result = SortUtil.compareObjectByObjectId(
                { ObjectId: 'a' } as any,
                { ObjectId: 'b' } as any,
                SortOrder.UP
            );

            expect(result, 'string ObjectIds are compared as strings').to.be.below(0);
        });

        it('Should compare string ObjectIds descending', () => {
            const result = SortUtil.compareObjectByObjectId(
                { ObjectId: 'b' } as any,
                { ObjectId: 'a' } as any,
                SortOrder.DOWN
            );

            expect(result, 'descending string ObjectId comparison reverses the string result').to.be.below(0);
        });

        it('Should return 0 for case-insensitively equal string ObjectIds', () => {
            const result = SortUtil.compareObjectByObjectId(
                { ObjectId: 'a' } as any,
                { ObjectId: 'A' } as any,
                SortOrder.UP
            );

            expect(result, 'string ObjectId comparison uses base sensitivity').to.equal(0);
        });

        it('Should return 0 when a has no ObjectId even if b has one', () => {
            const result = SortUtil.compareObjectByObjectId(
                {} as any,
                { ObjectId: 1 } as any,
                SortOrder.UP
            );

            // SUSPECTED BUG: only ObjectId of the first object is considered, so a missing ObjectId on a hides differences.
            expect(result, 'missing ObjectId on first object returns equal without inspecting second object').to.equal(0);
        });

        it('Should return 0 when a ObjectId is falsy', () => {
            const zeroObjectId = SortUtil.compareObjectByObjectId(
                { ObjectId: 0 } as any,
                { ObjectId: 1 } as any,
                SortOrder.UP
            );
            // SUSPECTED BUG: falsy ObjectIds are ignored because of truthiness check.
            expect(zeroObjectId, 'numeric zero ObjectId is ignored by truthiness check').to.equal(0);

            const emptyStringObjectId = SortUtil.compareObjectByObjectId(
                { ObjectId: '' } as any,
                { ObjectId: 'a' } as any,
                SortOrder.UP
            );
            // SUSPECTED BUG: falsy ObjectIds are ignored because of truthiness check.
            expect(emptyStringObjectId, 'empty string ObjectId is ignored by truthiness check').to.equal(0);
        });

        it('Should return positive when a has ObjectId and b ObjectId is missing', () => {
            const numericObjectId = SortUtil.compareObjectByObjectId(
                { ObjectId: 1 } as any,
                {} as any,
                SortOrder.UP
            );
            expect(numericObjectId, 'numeric ObjectId compared with missing second ObjectId sorts after').to.equal(1);

            const stringObjectId = SortUtil.compareObjectByObjectId(
                { ObjectId: 'a' } as any,
                {} as any,
                SortOrder.UP
            );
            expect(stringObjectId, 'string ObjectId compared with missing second ObjectId sorts after').to.equal(1);
        });

        it('Should handle truthy non-string non-number ObjectId via string comparison', () => {
            const result = SortUtil.compareObjectByObjectId(
                { ObjectId: true } as any,
                { ObjectId: 'a' } as any,
                SortOrder.UP
            );

            expect(result, 'truthy non-number ObjectId is passed to compareString and treated as non-string').to.equal(-1);
        });

    });

});
