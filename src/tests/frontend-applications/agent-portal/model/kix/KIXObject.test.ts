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

import { KIXObject } from '../../../../../frontend-applications/agent-portal/model/kix/KIXObject';
import { KIXObjectType } from '../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';
import { SearchOperator } from '../../../../../frontend-applications/agent-portal/modules/search/model/SearchOperator';
import { DynamicFieldValue } from '../../../../../frontend-applications/agent-portal/modules/dynamic-fields/model/DynamicFieldValue';
import { SortUtil } from '../../../../../frontend-applications/agent-portal/model/SortUtil';

chai.use(chaiAsPromised);
const expect = chai.expect;

class ConcreteKIXObject extends KIXObject {
    public ObjectId: string | number;
    public KIXObjectType: KIXObjectType | string;

    constructor(object?: KIXObject) {
        super(object);
    }
}

describe('Model / KIX / KIXObject', () => {

    describe('constructor', () => {

        it('Should initialize displayValues as empty array when no argument provided', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.displayValues, 'displayValues should be initialized as empty array').to.deep.equal([]);
        });

        it('Should initialize displayIcons as empty array when no argument provided', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.displayIcons, 'displayIcons should be initialized as empty array').to.deep.equal([]);
        });

        it('Should set ValidID to 1 when not provided', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.ValidID, 'ValidID should default to 1').to.equal(1);
        });

        it('Should initialize Links as empty array', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.Links, 'Links should be initialized as empty array').to.deep.equal([]);
        });

        it('Should initialize LinkTypeName as null', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.LinkTypeName, 'LinkTypeName should be null').to.be.null;
        });

        it('Should initialize ChangeBy as null', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.ChangeBy, 'ChangeBy should be null').to.be.null;
        });

        it('Should initialize ChangeTime as null', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.ChangeTime, 'ChangeTime should be null').to.be.null;
        });

        it('Should initialize CreateBy as null', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.CreateBy, 'CreateBy should be null').to.be.null;
        });

        it('Should initialize CreateTime as null', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.CreateTime, 'CreateTime should be null').to.be.null;
        });

        it('Should initialize Comment as null', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.Comment, 'Comment should be null').to.be.null;
        });

        it('Should initialize LinkCount as 0', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.LinkCount, 'LinkCount should be 0').to.equal(0);
        });

        it('Should initialize ObjectTags as empty array', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.ObjectTags, 'ObjectTags should be empty array').to.deep.equal([]);
        });

        it('Should copy properties from provided object', () => {
            const source = new ConcreteKIXObject();
            source.ObjectId = 42;
            source.Comment = 'test comment';
            source.ValidID = 2;

            const obj = new ConcreteKIXObject(source);
            expect(obj.ObjectId, 'ObjectId should be copied from source').to.equal(42);
            expect(obj.Comment, 'Comment should be copied from source').to.equal('test comment');
        });

        it('Should preserve ValidID from source object when set', () => {
            const source = new ConcreteKIXObject();
            source.ValidID = 3;

            const obj = new ConcreteKIXObject(source);
            expect(obj.ValidID, 'ValidID should be preserved from source').to.equal(3);
        });

        it('Should set ValidID to 1 when source ValidID is 0 (falsy)', () => {
            const source = new ConcreteKIXObject();
            source.ValidID = 0;

            const obj = new ConcreteKIXObject(source);
            expect(obj.ValidID, 'ValidID should default to 1 when source is falsy').to.equal(1);
        });

        it('Should copy displayValues from source object', () => {
            const source = new ConcreteKIXObject();
            source.displayValues = [['Name', 'TestName'], ['State', 'Open']];

            const obj = new ConcreteKIXObject(source);
            expect(obj.displayValues, 'displayValues should be copied from source').to.deep.equal([['Name', 'TestName'], ['State', 'Open']]);
        });

        it('Should set displayValues to empty array when source displayValues is undefined', () => {
            const source = new ConcreteKIXObject();
            source.displayValues = undefined as any;

            const obj = new ConcreteKIXObject(source);
            expect(obj.displayValues, 'displayValues should be empty array when source is undefined').to.deep.equal([]);
        });

        it('Should map DynamicFields from source to DynamicFieldValue instances', () => {
            const source = new ConcreteKIXObject();
            source.DynamicFields = [{ Name: 'Field1', Value: 'Val1' }] as any;

            const obj = new ConcreteKIXObject(source);
            expect(obj.DynamicFields, 'DynamicFields should be mapped').to.have.lengthOf(1);
            expect(obj.DynamicFields[0], 'DynamicField should be instance of DynamicFieldValue').to.be.instanceOf(DynamicFieldValue);
        });

        it('Should handle DynamicFields being undefined in source', () => {
            const source = new ConcreteKIXObject();
            source.DynamicFields = undefined;

            const obj = new ConcreteKIXObject(source);
            expect(obj.DynamicFields, 'DynamicFields should be undefined when source is undefined').to.be.undefined;
        });

        it('Should reset propertyBindings to empty array when object is provided', () => {
            const source = new ConcreteKIXObject();
            source.ObjectId = 1;

            const obj = new ConcreteKIXObject(source);
            expect((obj as any).propertyBindings, 'propertyBindings should be reset to empty array').to.deep.equal([]);
        });

        it('Should not copy undefined properties from source', () => {
            const source = new ConcreteKIXObject();
            source.ObjectId = 10;
            (source as any).CustomProp = undefined;

            const obj = new ConcreteKIXObject(source);
            expect((obj as any).CustomProp, 'undefined properties should not be copied').to.be.undefined;
        });

        it('Should copy ObjectTags from source', () => {
            const source = new ConcreteKIXObject();
            source.ObjectTags = ['tag1', 'tag2'];

            const obj = new ConcreteKIXObject(source);
            expect(obj.ObjectTags, 'ObjectTags should be copied').to.deep.equal(['tag1', 'tag2']);
        });

        it('Should copy LinkCount from source', () => {
            const source = new ConcreteKIXObject();
            source.LinkCount = 5;

            const obj = new ConcreteKIXObject(source);
            expect(obj.LinkCount, 'LinkCount should be copied').to.equal(5);
        });

    });

    describe('equals', () => {

        it('Should return true when ObjectIds are equal numbers', () => {
            const obj1 = new ConcreteKIXObject();
            obj1.ObjectId = 1;
            const obj2 = new ConcreteKIXObject();
            obj2.ObjectId = 1;

            expect(obj1.equals(obj2), 'same numeric ObjectId should be equal').to.be.true;
        });

        it('Should return false when ObjectIds are different numbers', () => {
            const obj1 = new ConcreteKIXObject();
            obj1.ObjectId = 1;
            const obj2 = new ConcreteKIXObject();
            obj2.ObjectId = 2;

            expect(obj1.equals(obj2), 'different numeric ObjectIds should not be equal').to.be.false;
        });

        it('Should return true when ObjectIds are equal strings', () => {
            const obj1 = new ConcreteKIXObject();
            obj1.ObjectId = 'abc';
            const obj2 = new ConcreteKIXObject();
            obj2.ObjectId = 'abc';

            expect(obj1.equals(obj2), 'same string ObjectId should be equal').to.be.true;
        });

        it('Should return false when ObjectIds are different strings', () => {
            const obj1 = new ConcreteKIXObject();
            obj1.ObjectId = 'abc';
            const obj2 = new ConcreteKIXObject();
            obj2.ObjectId = 'def';

            expect(obj1.equals(obj2), 'different string ObjectIds should not be equal').to.be.false;
        });

        it('Should return false when one ObjectId is string and other is number with same representation', () => {
            const obj1 = new ConcreteKIXObject();
            obj1.ObjectId = '1';
            const obj2 = new ConcreteKIXObject();
            obj2.ObjectId = 1;

            expect(obj1.equals(obj2), 'string and number ObjectId should not be strictly equal').to.be.false;
        });

    });

    describe('getIdPropertyName', () => {

        it('Should return ID as the default id property name', () => {
            const obj = new ConcreteKIXObject();
            expect(obj.getIdPropertyName(), 'default id property name should be ID').to.equal('ID');
        });

    });

    describe('getDisplayValue', () => {

        it('Should return the display value for a matching property', () => {
            const obj = new ConcreteKIXObject();
            obj.displayValues = [['Name', 'TestTicket'], ['State', 'Open']];

            const result = obj.getDisplayValue('Name');
            expect(result, 'should return the value for Name').to.equal('TestTicket');
        });

        it('Should return undefined when property is not found', () => {
            const obj = new ConcreteKIXObject();
            obj.displayValues = [['Name', 'TestTicket']];

            const result = obj.getDisplayValue('NonExistent');
            expect(result, 'should return undefined for non-existent property').to.be.undefined;
        });

        it('Should return undefined when displayValues is empty', () => {
            const obj = new ConcreteKIXObject();
            obj.displayValues = [];

            const result = obj.getDisplayValue('Name');
            expect(result, 'should return undefined for empty displayValues').to.be.undefined;
        });

        it('Should return the correct value when multiple entries exist', () => {
            const obj = new ConcreteKIXObject();
            obj.displayValues = [['A', '1'], ['B', '2'], ['C', '3']];

            const result = obj.getDisplayValue('B');
            expect(result, 'should find the correct entry among multiple').to.equal('2');
        });

        it('Should return the first matching value when duplicates exist', () => {
            const obj = new ConcreteKIXObject();
            obj.displayValues = [['Name', 'First'], ['Name', 'Second']];

            const result = obj.getDisplayValue('Name');
            expect(result, 'should return first match').to.equal('First');
        });

    });

    describe('getDisplayIcons', () => {

        it('Should return the display icons for a matching property', () => {
            const obj = new ConcreteKIXObject();
            obj.displayIcons = [['State', ['icon1', 'icon2']]];

            const result = obj.getDisplayIcons('State');
            expect(result, 'should return icons for State').to.deep.equal(['icon1', 'icon2']);
        });

        it('Should return undefined when property is not found in displayIcons', () => {
            const obj = new ConcreteKIXObject();
            obj.displayIcons = [['State', ['icon1']]];

            const result = obj.getDisplayIcons('Priority');
            expect(result, 'should return undefined for non-existent property').to.be.undefined;
        });

        it('Should return undefined when displayIcons is empty', () => {
            const obj = new ConcreteKIXObject();
            obj.displayIcons = [];

            const result = obj.getDisplayIcons('State');
            expect(result, 'should return undefined for empty displayIcons').to.be.undefined;
        });

        it('Should return correct icons when multiple entries exist', () => {
            const obj = new ConcreteKIXObject();
            obj.displayIcons = [['A', ['i1']], ['B', ['i2', 'i3']], ['C', ['i4']]];

            const result = obj.getDisplayIcons('B');
            expect(result, 'should find correct icons for B').to.deep.equal(['i2', 'i3']);
        });

        it('Should return empty array if icons array is empty for property', () => {
            const obj = new ConcreteKIXObject();
            obj.displayIcons = [['State', []]];

            const result = obj.getDisplayIcons('State');
            expect(result, 'should return empty array').to.deep.equal([]);
        });

    });

    describe('prepareObjectFilter', () => {

        let obj: ConcreteKIXObject;

        beforeEach(() => {
            obj = new ConcreteKIXObject();
        });

        describe('non-time values', () => {

            it('Should push filter unhandled when operator is not GT/LT equal and not time value', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Name', Operator: SearchOperator.EQUALS, Value: 'Test' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed unhandled').to.have.lengthOf(1);
                expect(preparedFilter[0].Field, 'field should be preserved').to.equal('Name');
                expect(preparedFilter[0].Operator, 'operator should be preserved').to.equal(SearchOperator.EQUALS);
                expect(preparedFilter[0].Value, 'value should be preserved').to.equal('Test');
            });

            it('Should push filter unhandled when operator is LIKE', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Title', Operator: SearchOperator.LIKE, Value: '%test%' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should remain LIKE').to.equal(SearchOperator.LIKE);
            });

            it('Should push GREATER_THAN_OR_EQUAL filter when no opposite exists', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Amount', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: 100 };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should remain GREATER_THAN_OR_EQUAL').to.equal(SearchOperator.GREATER_THAN_OR_EQUAL);
            });

            it('Should push LESS_THAN_OR_EQUAL filter when no opposite exists', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Amount', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: 200 };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should remain LESS_THAN_OR_EQUAL').to.equal(SearchOperator.LESS_THAN_OR_EQUAL);
            });

            it('Should combine GT/LT equal filters into BETWEEN when opposite exists and first date is later', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '2024-01-15' };
                const filter2 = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '2024-01-01' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have one combined filter').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should be BETWEEN').to.equal(SearchOperator.BETWEEN);
                expect(preparedFilter[0].Value, 'value should be ordered array').to.deep.equal(['2024-01-01', '2024-01-15']);
            });

            it('Should combine GT/LT equal filters into BETWEEN when opposite exists and first date is earlier', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '2024-01-01' };
                const filter2 = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '2024-01-15' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have one combined filter').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should be BETWEEN').to.equal(SearchOperator.BETWEEN);
                expect(preparedFilter[0].Value, 'value should be ordered with earlier first').to.deep.equal(['2024-01-01', '2024-01-15']);
            });

            it('Should combine LESS_THAN_OR_EQUAL then GREATER_THAN_OR_EQUAL into BETWEEN', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'Date', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '2024-06-30' };
                const filter2 = { Field: 'Date', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '2024-06-01' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have one combined filter').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should be BETWEEN').to.equal(SearchOperator.BETWEEN);
                expect(preparedFilter[0].Value, 'value should be ordered').to.deep.equal(['2024-06-01', '2024-06-30']);
            });

            it('Should not combine GT/LT equal filters for different fields', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'FieldA', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: 10 };
                const filter2 = { Field: 'FieldB', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: 20 };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have two separate filters').to.have.lengthOf(2);
            });

            it('Should push numeric value filter unhandled for non-GT/LT operators', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Priority', Operator: SearchOperator.GREATER_THAN, Value: 3 };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Value, 'numeric value should be preserved').to.equal(3);
            });

        });

        describe('time values with minus prefix', () => {

            it('Should convert minus with GREATER_THAN_OR_EQUAL to WITHIN_THE_LAST', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-7d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be WITHIN_THE_LAST').to.equal(SearchOperator.WITHIN_THE_LAST);
                expect(preparedFilter[0].Value, 'value should be stripped of prefix').to.equal('7d');
            });

            it('Should convert minus with GREATER_THAN to LESS_THAN_AGO', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'ChangeTime', Operator: SearchOperator.GREATER_THAN, Value: '-3h' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be LESS_THAN_AGO').to.equal(SearchOperator.LESS_THAN_AGO);
                expect(preparedFilter[0].Value, 'value should be stripped of prefix').to.equal('3h');
            });

            it('Should convert minus with LESS_THAN to MORE_THAN_AGO', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN, Value: '-30d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be MORE_THAN_AGO').to.equal(SearchOperator.MORE_THAN_AGO);
                expect(preparedFilter[0].Value, 'value should be stripped of prefix').to.equal('30d');
            });

            it('Should ignore filter with value 0s and GREATER_THAN_OR_EQUAL', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-0s' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be ignored').to.have.lengthOf(0);
            });

            it('Should ignore filter with value 0s and LESS_THAN_OR_EQUAL', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '-0s' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be ignored').to.have.lengthOf(0);
            });

            it('Should not ignore filter with value 0s and GREATER_THAN (not equal variant)', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN, Value: '-0s' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should not be ignored for non-equal operator').to.have.lengthOf(1);
            });

        });

        describe('time values with plus prefix', () => {

            it('Should convert plus with LESS_THAN_OR_EQUAL to WITHIN_THE_NEXT', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'EndTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '+14d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be WITHIN_THE_NEXT').to.equal(SearchOperator.WITHIN_THE_NEXT);
                expect(preparedFilter[0].Value, 'value should be stripped of prefix').to.equal('14d');
            });

            it('Should convert plus with LESS_THAN to IN_LESS_THAN', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'EndTime', Operator: SearchOperator.LESS_THAN, Value: '+2h' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be IN_LESS_THAN').to.equal(SearchOperator.IN_LESS_THAN);
                expect(preparedFilter[0].Value, 'value should be stripped of prefix').to.equal('2h');
            });

            it('Should convert plus with GREATER_THAN to IN_MORE_THAN', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'EndTime', Operator: SearchOperator.GREATER_THAN, Value: '+5d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be IN_MORE_THAN').to.equal(SearchOperator.IN_MORE_THAN);
                expect(preparedFilter[0].Value, 'value should be stripped of prefix').to.equal('5d');
            });

            it('Should ignore filter with value +0s and GREATER_THAN_OR_EQUAL', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'EndTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '+0s' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be ignored').to.have.lengthOf(0);
            });

            it('Should ignore filter with value +0s and LESS_THAN_OR_EQUAL', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'EndTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '+0s' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be ignored').to.have.lengthOf(0);
            });

            it('Should not convert plus with GREATER_THAN_OR_EQUAL (no matching branch)', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'EndTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '+3d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should remain unchanged').to.equal(SearchOperator.GREATER_THAN_OR_EQUAL);
            });

            it('Should not convert plus with EQUALS (no matching branch)', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'EndTime', Operator: SearchOperator.EQUALS, Value: '+1d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should remain EQUALS').to.equal(SearchOperator.EQUALS);
            });

        });

        describe('time values with same property filter (WITHIN combination)', () => {

            it('Should combine two time filters on same field into WITHIN when first is WITHIN_THE_LAST', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-7d' };
                const filter2 = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '+7d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have one combined filter').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
            });

            it('Should set WITHIN value with filter.Value first when second filter is GREATER_THAN_OR_EQUAL', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN, Value: '-3d' };
                const filter2 = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '+5d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have one combined filter').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
                expect(preparedFilter[0].Value, 'filter2 value should come first for GREATER_THAN_OR_EQUAL').to.deep.equal(['+5d', '-3d']);
            });

            it('Should set WITHIN value with samePropertyFilter.Value first when second filter is LESS_THAN_OR_EQUAL', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-7d' };
                const filter2 = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '+3d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have one combined filter').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
                expect(preparedFilter[0].Value, 'samePropertyFilter value should come first for LESS_THAN_OR_EQUAL').to.deep.equal(['-7d', '+3d']);
            });

            it('Should prefix samePropertyFilter value with minus when operator is WITHIN_THE_LAST', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-10d' };
                const filter2 = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '+2d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
                expect(preparedFilter[0].Value[0], 'first value should have minus prefix').to.equal('-10d');
            });

            it('Should prefix samePropertyFilter value with minus when operator is LESS_THAN_AGO', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN, Value: '-5h' };
                const filter2 = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '+1h' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
                expect(preparedFilter[0].Value[0], 'first value should have minus prefix for LESS_THAN_AGO').to.equal('-5h');
            });

            it('Should prefix samePropertyFilter value with minus when operator is MORE_THAN_AGO', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN, Value: '-2d' };
                const filter2 = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '+4d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
                expect(preparedFilter[0].Value[0], 'first value should have minus prefix for MORE_THAN_AGO').to.equal('-2d');
            });

            it('Should prefix samePropertyFilter value with plus when operator is not WITHIN_THE_LAST/LESS_THAN_AGO/MORE_THAN_AGO', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'EndTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '+10d' };
                const filter2 = { Field: 'EndTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-2d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
                // When filter.Operator is GREATER_THAN_OR_EQUAL, the code puts filter.Value first
                // and samePropertyFilter.Value second. The samePropertyFilter (WITHIN_THE_NEXT) gets
                // the '+' prefix and ends up at index 1.
                expect(preparedFilter[0].Value[1], 'samePropertyFilter value should have plus prefix for WITHIN_THE_NEXT').to.equal('+10d');
            });

            it('Should prefix second filter value with minus when isMinus is true', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-7d' };
                const filter2 = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '-1d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
                expect(preparedFilter[0].Value[1], 'second value should have minus prefix').to.equal('-1d');
            });

            it('Should prefix second filter value with plus when isMinus is false', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-7d' };
                const filter2 = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '+3d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
                expect(preparedFilter[0].Value[1], 'second value should have plus prefix').to.equal('+3d');
            });

            it('Should not combine time filters on different fields', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-7d' };
                const filter2 = { Field: 'ChangeTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '+3d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have two separate filters').to.have.lengthOf(2);
            });

        });

        describe('edge cases', () => {

            it('Should handle filter with null value', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Name', Operator: SearchOperator.EQUALS, Value: null };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
            });

            it('Should handle filter with numeric value (not time string)', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Priority', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: 5 };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'numeric value should be pushed as non-time').to.have.lengthOf(1);
                expect(preparedFilter[0].Value, 'value should remain numeric').to.equal(5);
            });

            it('Should not treat string without plus/minus prefix as time value', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Name', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '7d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'should be pushed as non-time').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should remain unchanged').to.equal(SearchOperator.GREATER_THAN_OR_EQUAL);
            });

            it('Should handle time value with weeks unit', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-2w' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be WITHIN_THE_LAST').to.equal(SearchOperator.WITHIN_THE_LAST);
                expect(preparedFilter[0].Value, 'value should be 2w').to.equal('2w');
            });

            it('Should handle time value with months unit', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-1m' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Value, 'value should be 1m').to.equal('1m');
            });

            it('Should handle time value with seconds unit', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'CreateTime', Operator: SearchOperator.GREATER_THAN, Value: '-30s' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be LESS_THAN_AGO').to.equal(SearchOperator.LESS_THAN_AGO);
                expect(preparedFilter[0].Value, 'value should be 30s').to.equal('30s');
            });

            it('Should handle undefined filter gracefully', () => {
                const preparedFilter: any[] = [];

                (obj as any).prepareObjectFilter(preparedFilter, undefined);

                expect(preparedFilter, 'undefined filter should be pushed unhandled').to.have.lengthOf(1);
            });

            it('Should handle filter with undefined Operator', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Name', Value: 'test' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed unhandled').to.have.lengthOf(1);
            });

            it('Should handle filter with undefined Value', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Name', Operator: SearchOperator.EQUALS };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed unhandled').to.have.lengthOf(1);
            });

            it('Should handle BETWEEN with same dates values', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'Date', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '2024-01-01' };
                const filter2 = { Field: 'Date', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '2024-01-01' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have one combined filter').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be BETWEEN').to.equal(SearchOperator.BETWEEN);
            });

            it('Should not match time regex for value with only plus sign', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Name', Operator: SearchOperator.EQUALS, Value: '+' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'should be pushed unhandled').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should remain EQUALS').to.equal(SearchOperator.EQUALS);
            });

            it('Should not match time regex for value with spaces', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'Name', Operator: SearchOperator.EQUALS, Value: '+ 7d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'should be pushed unhandled').to.have.lengthOf(1);
            });

            it('Should handle multiple filters accumulating in preparedFilter', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'Name', Operator: SearchOperator.EQUALS, Value: 'Test' };
                const filter2 = { Field: 'State', Operator: SearchOperator.EQUALS, Value: 'Open' };
                const filter3 = { Field: 'Priority', Operator: SearchOperator.GREATER_THAN, Value: 3 };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);
                (obj as any).prepareObjectFilter(preparedFilter, filter3);

                expect(preparedFilter, 'all three filters should be pushed').to.have.lengthOf(3);
            });

            it('Should handle minus time value with LESS_THAN_OR_EQUAL (no conversion branch)', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'CreateTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '-5d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should remain LESS_THAN_OR_EQUAL for minus with no matching branch').to.equal(SearchOperator.LESS_THAN_OR_EQUAL);
            });

            it('Should handle plus time value with GREATER_THAN_OR_EQUAL (no conversion branch for plus)', () => {
                const preparedFilter: any[] = [];
                const filter = { Field: 'EndTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '+1d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter);

                expect(preparedFilter, 'filter should be pushed').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'operator should remain unchanged').to.equal(SearchOperator.GREATER_THAN_OR_EQUAL);
            });

            it('Should handle WITHIN combination when first filter was converted to WITHIN_THE_NEXT', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'EndTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '+10d' };
                const filter2 = { Field: 'EndTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-2d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have one combined filter').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
            });

            it('Should handle WITHIN combination when first filter was converted to IN_LESS_THAN', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'EndTime', Operator: SearchOperator.LESS_THAN, Value: '+5h' };
                const filter2 = { Field: 'EndTime', Operator: SearchOperator.GREATER_THAN_OR_EQUAL, Value: '-1h' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have one combined filter').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
            });

            it('Should handle WITHIN combination when first filter was converted to IN_MORE_THAN', () => {
                const preparedFilter: any[] = [];
                const filter1 = { Field: 'EndTime', Operator: SearchOperator.GREATER_THAN, Value: '+3d' };
                const filter2 = { Field: 'EndTime', Operator: SearchOperator.LESS_THAN_OR_EQUAL, Value: '-1d' };

                (obj as any).prepareObjectFilter(preparedFilter, filter1);
                (obj as any).prepareObjectFilter(preparedFilter, filter2);

                expect(preparedFilter, 'should have one combined filter').to.have.lengthOf(1);
                expect(preparedFilter[0].Operator, 'should be WITHIN').to.equal(SearchOperator.WITHIN);
            });

        });

    });

});
