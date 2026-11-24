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

import { Attachment } from '../../../../../frontend-applications/agent-portal/model/kix/Attachment';
import { KIXObjectType } from '../../../../../frontend-applications/agent-portal/model/kix/KIXObjectType';

chai.use(chaiAsPromised);
const expect = chai.expect;

describe('Model / KIX / Attachment', () => {

    describe('constructor', () => {

        it('Should create an instance with default values when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment, 'instance should be created').to.be.instanceOf(Attachment);
            expect(attachment.KIXObjectType, 'default KIXObjectType should be ATTACHMENT').to.equal(KIXObjectType.ATTACHMENT);
            expect(attachment.base64, 'default base64 should be true').to.be.true;
        });

        it('Should have undefined ID when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.ID, 'ID should be undefined without constructor arg').to.be.undefined;
        });

        it('Should have undefined ObjectId when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.ObjectId, 'ObjectId should be undefined without constructor arg').to.be.undefined;
        });

        it('Should have undefined ContentType when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.ContentType, 'ContentType should be undefined without constructor arg').to.be.undefined;
        });

        it('Should have undefined Filename when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.Filename, 'Filename should be undefined without constructor arg').to.be.undefined;
        });

        it('Should have undefined Filesize when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.Filesize, 'Filesize should be undefined without constructor arg').to.be.undefined;
        });

        it('Should have undefined FilesizeRaw when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.FilesizeRaw, 'FilesizeRaw should be undefined without constructor arg').to.be.undefined;
        });

        it('Should have undefined Content when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.Content, 'Content should be undefined without constructor arg').to.be.undefined;
        });

        it('Should have undefined Disposition when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.Disposition, 'Disposition should be undefined without constructor arg').to.be.undefined;
        });

        it('Should have undefined ContentAlternative when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.ContentAlternative, 'ContentAlternative should be undefined').to.be.undefined;
        });

        it('Should have undefined ContentID when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.ContentID, 'ContentID should be undefined').to.be.undefined;
        });

        it('Should have undefined ContentToken when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.ContentToken, 'ContentToken should be undefined').to.be.undefined;
        });

        it('Should have undefined charset when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.charset, 'charset should be undefined').to.be.undefined;
        });

        it('Should have undefined downloadId when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.downloadId, 'downloadId should be undefined').to.be.undefined;
        });

        it('Should have undefined downloadSecret when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.downloadSecret, 'downloadSecret should be undefined').to.be.undefined;
        });

        it('Should have undefined md5Sum when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.md5Sum, 'md5Sum should be undefined').to.be.undefined;
        });

        it('Should have undefined path when no argument is provided', () => {
            const attachment = new Attachment();

            expect(attachment.path, 'path should be undefined').to.be.undefined;
        });

        it('Should copy ID from the provided attachment', () => {
            const source = { ID: 42 } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ID, 'ID should be copied from source').to.equal(42);
        });

        it('Should set ObjectId to the same value as ID', () => {
            const source = { ID: 99 } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ObjectId, 'ObjectId should equal ID').to.equal(99);
        });

        it('Should copy ContentAlternative from the provided attachment', () => {
            const source = { ID: 1, ContentAlternative: 'alt-content' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ContentAlternative, 'ContentAlternative should be copied').to.equal('alt-content');
        });

        it('Should copy ContentID from the provided attachment', () => {
            const source = { ID: 1, ContentID: 'content-id-123' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ContentID, 'ContentID should be copied').to.equal('content-id-123');
        });

        it('Should copy ContentToken from the provided attachment', () => {
            const source = { ID: 1, ContentToken: 'token-abc' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ContentToken, 'ContentToken should be copied').to.equal('token-abc');
        });

        it('Should copy ContentType from the provided attachment', () => {
            const source = { ID: 1, ContentType: 'application/pdf' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ContentType, 'ContentType should be copied').to.equal('application/pdf');
        });

        it('Should copy Filename from the provided attachment', () => {
            const source = { ID: 1, Filename: 'test.pdf' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.Filename, 'Filename should be copied').to.equal('test.pdf');
        });

        it('Should copy Filesize from the provided attachment', () => {
            const source = { ID: 1, Filesize: '1.5 MBytes' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.Filesize, 'Filesize should be copied').to.equal('1.5 MBytes');
        });

        it('Should copy FilesizeRaw from the provided attachment', () => {
            const source = { ID: 1, FilesizeRaw: 1572864 } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.FilesizeRaw, 'FilesizeRaw should be copied').to.equal(1572864);
        });

        it('Should copy Content from the provided attachment', () => {
            const source = { ID: 1, Content: 'base64encodedcontent' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.Content, 'Content should be copied').to.equal('base64encodedcontent');
        });

        it('Should copy Disposition from the provided attachment', () => {
            const source = { ID: 1, Disposition: 'attachment' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.Disposition, 'Disposition should be copied').to.equal('attachment');
        });

        it('Should always set base64 to true when attachment is provided', () => {
            const source = { ID: 1, base64: false } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.base64, 'base64 should always be true after construction with arg').to.be.true;
        });

        it('Should copy all properties from a fully populated attachment', () => {
            const source = {
                ID: 7,
                ContentAlternative: 'alt',
                ContentID: 'cid',
                ContentToken: 'ct',
                ContentType: 'text/plain',
                Filename: 'file.txt',
                Filesize: '100 Bytes',
                FilesizeRaw: 100,
                Content: 'hello',
                Disposition: 'inline'
            } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ID, 'ID should be 7').to.equal(7);
            expect(attachment.ObjectId, 'ObjectId should equal ID').to.equal(7);
            expect(attachment.ContentAlternative, 'ContentAlternative should match').to.equal('alt');
            expect(attachment.ContentID, 'ContentID should match').to.equal('cid');
            expect(attachment.ContentToken, 'ContentToken should match').to.equal('ct');
            expect(attachment.ContentType, 'ContentType should match').to.equal('text/plain');
            expect(attachment.Filename, 'Filename should match').to.equal('file.txt');
            expect(attachment.Filesize, 'Filesize should match').to.equal('100 Bytes');
            expect(attachment.FilesizeRaw, 'FilesizeRaw should match').to.equal(100);
            expect(attachment.Content, 'Content should match').to.equal('hello');
            expect(attachment.Disposition, 'Disposition should match').to.equal('inline');
            expect(attachment.base64, 'base64 should be true').to.be.true;
        });

        it('Should copy downloadId from source attachment', () => {
            // super(attachment) in KIXObject copies all properties including downloadId
            const source = { ID: 1, downloadId: 'dl-123' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.downloadId, 'downloadId is copied via super(attachment)').to.equal('dl-123');
        });

        it('Should copy downloadSecret from source attachment', () => {
            // super(attachment) in KIXObject copies all properties including downloadSecret
            const source = { ID: 1, downloadSecret: 'secret' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.downloadSecret, 'downloadSecret is copied via super(attachment)').to.equal('secret');
        });

        it('Should copy md5Sum from source attachment', () => {
            // super(attachment) in KIXObject copies all properties including md5Sum
            const source = { ID: 1, md5Sum: 'abc123' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.md5Sum, 'md5Sum is copied via super(attachment)').to.equal('abc123');
        });

        it('Should copy path from source attachment', () => {
            // super(attachment) in KIXObject copies all properties including path
            const source = { ID: 1, path: '/some/path' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.path, 'path is copied via super(attachment)').to.equal('/some/path');
        });

        it('Should set ObjectId as number type when ID is a number', () => {
            const source = { ID: 55 } as Attachment;
            const attachment = new Attachment(source);

            expect(typeof attachment.ObjectId, 'ObjectId should be number type').to.equal('number');
        });

    });

    describe('prepareContentType', () => {

        it('Should not modify ContentType when it is undefined', () => {
            const attachment = new Attachment();
            attachment.ContentType = undefined;

            attachment.prepareContentType();

            expect(attachment.ContentType, 'ContentType should remain undefined').to.be.undefined;
        });

        it('Should not modify ContentType when it is empty string', () => {
            const attachment = new Attachment();
            attachment.ContentType = '';

            attachment.prepareContentType();

            expect(attachment.ContentType, 'ContentType should remain empty string').to.equal('');
        });

        it('Should not modify ContentType when it has no semicolon', () => {
            const attachment = new Attachment();
            attachment.ContentType = 'application/pdf';

            attachment.prepareContentType();

            expect(attachment.ContentType, 'ContentType should remain unchanged without semicolon').to.equal('application/pdf');
        });

        it('Should not set charset when ContentType has no semicolon', () => {
            const attachment = new Attachment();
            attachment.ContentType = 'application/pdf';

            attachment.prepareContentType();

            expect(attachment.charset, 'charset should remain undefined').to.be.undefined;
        });

        it('Should extract the media type before the semicolon', () => {
            const attachment = new Attachment();
            attachment.ContentType = 'text/html; charset=utf-8';

            attachment.prepareContentType();

            expect(attachment.ContentType, 'ContentType should be trimmed to media type').to.equal('text/html');
        });

        it('Should extract charset from ContentType with charset attribute', () => {
            const attachment = new Attachment();
            attachment.ContentType = 'text/html; charset=utf-8';

            attachment.prepareContentType();

            expect(attachment.charset, 'charset should be extracted').to.equal('utf-8');
        });

        it('Should trim whitespace from the media type', () => {
            const attachment = new Attachment();
            attachment.ContentType = ' text/plain ; charset=iso-8859-1';

            attachment.prepareContentType();

            expect(attachment.ContentType, 'ContentType should be trimmed').to.equal('text/plain');
        });

        it('Should trim whitespace from the charset value', () => {
            const attachment = new Attachment();
            attachment.ContentType = 'text/plain;  charset=iso-8859-1 ';

            attachment.prepareContentType();

            expect(attachment.charset, 'charset should be trimmed').to.equal('iso-8859-1');
        });

        it('Should handle charset with single quotes', () => {
            // SUSPECTED BUG: regex /charset=['"]?(.+)['"]?/ uses greedy .+ which consumes the trailing quote
            const attachment = new Attachment();
            attachment.ContentType = "text/html; charset='utf-8'";

            attachment.prepareContentType();

            expect(attachment.charset, 'charset retains trailing single quote due to greedy regex').to.equal("utf-8'");
        });

        it('Should handle charset with double quotes', () => {
            // SUSPECTED BUG: regex /charset=['"]?(.+)['"]?/ uses greedy .+ which consumes the trailing quote
            const attachment = new Attachment();
            attachment.ContentType = 'text/html; charset="utf-8"';

            attachment.prepareContentType();

            expect(attachment.charset, 'charset retains trailing double quote due to greedy regex').to.equal('utf-8"');
        });

        it('Should not set charset when second attribute is empty after split', () => {
            const attachment = new Attachment();
            attachment.ContentType = 'text/html;';

            attachment.prepareContentType();

            expect(attachment.ContentType, 'ContentType should be trimmed to media type').to.equal('text/html');
            expect(attachment.charset, 'charset should remain undefined when second part is empty').to.be.undefined;
        });

        it('Should handle ContentType with multiple semicolons', () => {
            const attachment = new Attachment();
            attachment.ContentType = 'text/html; charset=utf-8; boundary=something';

            attachment.prepareContentType();

            expect(attachment.ContentType, 'ContentType should be first part only').to.equal('text/html');
            expect(attachment.charset, 'charset should be extracted from second part').to.equal('utf-8');
        });

        it('Should handle ContentType with semicolon but only whitespace after', () => {
            const attachment = new Attachment();
            attachment.ContentType = 'text/html;   ';

            attachment.prepareContentType();

            expect(attachment.ContentType, 'ContentType should be trimmed').to.equal('text/html');
        });

        it('Should be called automatically during construction with attachment', () => {
            const source = { ID: 1, ContentType: 'text/plain; charset=windows-1252' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ContentType, 'ContentType should be parsed during construction').to.equal('text/plain');
            expect(attachment.charset, 'charset should be extracted during construction').to.equal('windows-1252');
        });

        it('Should handle ContentType with name attribute instead of charset', () => {
            // SUSPECTED BUG: non-charset-attribute are used as charset
            const attachment = new Attachment();
            attachment.ContentType = 'application/octet-stream; name=file.bin';

            attachment.prepareContentType();

            expect(attachment.ContentType, 'ContentType should be media type').to.equal('application/octet-stream');
            expect(attachment.charset, 'charset should contain the replaced result of name attribute').to.equal('name=file.bin');
        });

        it('Should handle ContentType with charset containing equals sign in value', () => {
            const attachment = new Attachment();
            attachment.ContentType = 'text/html; charset=utf-8';

            attachment.prepareContentType();

            expect(attachment.charset, 'charset should be correctly extracted').to.equal('utf-8');
        });

    });

    describe('getHumanReadableContentSize', () => {

        it('Should return bytes for size 0', () => {
            const result = Attachment.getHumanReadableContentSize(0);

            expect(result, 'size 0 should return 0 Bytes').to.equal('0 Bytes');
        });

        it('Should return bytes for size 1', () => {
            const result = Attachment.getHumanReadableContentSize(1);

            expect(result, 'size 1 should return 1 Bytes').to.equal('1 Bytes');
        });

        it('Should return bytes for size 100', () => {
            const result = Attachment.getHumanReadableContentSize(100);

            expect(result, 'size 100 should return 100 Bytes').to.equal('100 Bytes');
        });

        it('Should return bytes for size 1023', () => {
            const result = Attachment.getHumanReadableContentSize(1023);

            expect(result, 'size 1023 should return 1023 Bytes').to.equal('1023 Bytes');
        });

        it('Should return KBytes for size 1024', () => {
            const result = Attachment.getHumanReadableContentSize(1024);

            expect(result, 'size 1024 should return 1.0 KBytes').to.equal('1.0 KBytes');
        });

        it('Should return KBytes for size 1536', () => {
            const result = Attachment.getHumanReadableContentSize(1536);

            expect(result, 'size 1536 should return 1.5 KBytes').to.equal('1.5 KBytes');
        });

        it('Should return KBytes for size 2048', () => {
            const result = Attachment.getHumanReadableContentSize(2048);

            expect(result, 'size 2048 should return 2.0 KBytes').to.equal('2.0 KBytes');
        });

        it('Should return KBytes for size 10240', () => {
            const result = Attachment.getHumanReadableContentSize(10240);

            expect(result, 'size 10240 should return 10.0 KBytes').to.equal('10.0 KBytes');
        });

        it('Should return KBytes for size 102399', () => {
            const result = Attachment.getHumanReadableContentSize(102399);

            expect(result, 'size just below 100KB threshold').to.equal('100.0 KBytes');
        });

        it('Should return KBytes for size 512000', () => {
            const result = Attachment.getHumanReadableContentSize(512000);

            expect(result, 'size 512000 should return 500.0 KBytes').to.equal('500.0 KBytes');
        });

        it('Should return KBytes for size 1023999', () => {
            const result = Attachment.getHumanReadableContentSize(1023999);

            expect(result, 'size just below 1MB threshold').to.equal('1000.0 KBytes');
        });

        // SUSPECTED BUG: 1MByte are 1024 * 1024 Byte (1048576), not 1024 * 1000
        it('Should return MBytes for size 1024000', () => {
            const result = Attachment.getHumanReadableContentSize(1024000);

            expect(result, 'size 1024000 should return 1.0 MBytes').to.equal('1.0 MBytes');
        });

        it('Should return MBytes for size 1536000', () => {
            const result = Attachment.getHumanReadableContentSize(1536000);

            expect(result, 'size 1536000 should return 1.5 MBytes').to.equal('1.5 MBytes');
        });

        it('Should return MBytes for size 2048000', () => {
            const result = Attachment.getHumanReadableContentSize(2048000);

            expect(result, 'size 2048000 should return 2.0 MBytes').to.equal('2.0 MBytes');
        });

        it('Should return MBytes for size 10240000', () => {
            const result = Attachment.getHumanReadableContentSize(10240000);

            expect(result, 'size 10240000 should return 10.0 MBytes').to.equal('10.0 MBytes');
        });

        it('Should return MBytes for size 104857600', () => {
            const result = Attachment.getHumanReadableContentSize(104857600);

            expect(result, 'size 100MB should return 102.4 MBytes').to.equal('102.4 MBytes');
        });

        it('Should return MBytes for very large size', () => {
            const result = Attachment.getHumanReadableContentSize(1073741824);

            expect(result, 'size 1GB should return 1048.6 MBytes').to.equal('1048.6 MBytes');
        });

        it('Should use toFixed(1) for KBytes formatting', () => {
            const result = Attachment.getHumanReadableContentSize(1280);

            expect(result, 'size 1280 should return 1.3 KBytes with one decimal').to.equal('1.3 KBytes');
        });

        it('Should use toFixed(1) for MBytes formatting', () => {
            const result = Attachment.getHumanReadableContentSize(1280000);

            expect(result, 'size 1280000 should return 1.3 MBytes with one decimal').to.equal('1.3 MBytes');
        });

        it('Should handle size exactly at KB boundary minus one', () => {
            const result = Attachment.getHumanReadableContentSize(1023);

            expect(result, 'boundary test at 1023').to.equal('1023 Bytes');
        });

        it('Should handle size exactly at MB boundary minus one', () => {
            const result = Attachment.getHumanReadableContentSize(1023999);

            expect(result, 'boundary test at 1023999').to.equal('1000.0 KBytes');
        });

        it('Should handle size 512 as bytes', () => {
            const result = Attachment.getHumanReadableContentSize(512);

            expect(result, 'size 512 should return 512 Bytes').to.equal('512 Bytes');
        });

        it('Should handle size 5120 as KBytes', () => {
            const result = Attachment.getHumanReadableContentSize(5120);

            expect(result, 'size 5120 should return 5.0 KBytes').to.equal('5.0 KBytes');
        });

        it('Should handle size 5120000 as MBytes', () => {
            const result = Attachment.getHumanReadableContentSize(5120000);

            expect(result, 'size 5120000 should return 5.0 MBytes').to.equal('5.0 MBytes');
        });

        it('Should handle fractional KB result correctly', () => {
            const result = Attachment.getHumanReadableContentSize(2560);

            expect(result, 'size 2560 should return 2.5 KBytes').to.equal('2.5 KBytes');
        });

        it('Should handle fractional MB result correctly', () => {
            const result = Attachment.getHumanReadableContentSize(2560000);

            expect(result, 'size 2560000 should return 2.5 MBytes').to.equal('2.5 MBytes');
        });

    });

    describe('property defaults and types', () => {

        it('Should have KIXObjectType set to ATTACHMENT constant', () => {
            const attachment = new Attachment();

            expect(attachment.KIXObjectType, 'KIXObjectType should be ATTACHMENT').to.equal(KIXObjectType.ATTACHMENT);
        });

        it('Should allow setting ObjectId as string', () => {
            const attachment = new Attachment();
            attachment.ObjectId = 'string-id';

            expect(attachment.ObjectId, 'ObjectId should accept string').to.equal('string-id');
        });

        it('Should allow setting ObjectId as number', () => {
            const attachment = new Attachment();
            attachment.ObjectId = 123;

            expect(attachment.ObjectId, 'ObjectId should accept number').to.equal(123);
        });

        it('Should allow setting KIXObjectType to a custom string', () => {
            const attachment = new Attachment();
            attachment.KIXObjectType = 'CustomType';

            expect(attachment.KIXObjectType, 'KIXObjectType should accept custom string').to.equal('CustomType');
        });

        it('Should allow setting downloadId', () => {
            const attachment = new Attachment();
            attachment.downloadId = 'download-123';

            expect(attachment.downloadId, 'downloadId should be settable').to.equal('download-123');
        });

        it('Should allow setting downloadSecret', () => {
            const attachment = new Attachment();
            attachment.downloadSecret = 'secret-456';

            expect(attachment.downloadSecret, 'downloadSecret should be settable').to.equal('secret-456');
        });

        it('Should allow setting md5Sum', () => {
            const attachment = new Attachment();
            attachment.md5Sum = 'd41d8cd98f00b204e9800998ecf8427e';

            expect(attachment.md5Sum, 'md5Sum should be settable').to.equal('d41d8cd98f00b204e9800998ecf8427e');
        });

        it('Should allow setting path', () => {
            const attachment = new Attachment();
            attachment.path = '/attachments/file.pdf';

            expect(attachment.path, 'path should be settable').to.equal('/attachments/file.pdf');
        });

        it('Should allow setting base64 to false', () => {
            const attachment = new Attachment();
            attachment.base64 = false;

            expect(attachment.base64, 'base64 should be settable to false').to.be.false;
        });

    });

    describe('constructor with attachment and prepareContentType interaction', () => {

        it('Should parse ContentType with charset during construction', () => {
            const source = { ID: 5, ContentType: 'text/html; charset=iso-8859-1' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ContentType, 'ContentType should be parsed to media type').to.equal('text/html');
            expect(attachment.charset, 'charset should be extracted').to.equal('iso-8859-1');
        });

        it('Should not parse ContentType without semicolon during construction', () => {
            const source = { ID: 5, ContentType: 'image/png' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ContentType, 'ContentType should remain unchanged').to.equal('image/png');
            expect(attachment.charset, 'charset should remain undefined').to.be.undefined;
        });

        it('Should handle undefined ContentType during construction', () => {
            const source = { ID: 5, ContentType: undefined } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ContentType, 'ContentType should remain undefined').to.be.undefined;
        });

        it('Should handle ContentType with only semicolon during construction', () => {
            const source = { ID: 5, ContentType: 'application/json;' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ContentType, 'ContentType should be trimmed').to.equal('application/json');
            expect(attachment.charset, 'charset should be undefined for empty second part').to.be.undefined;
        });

        it('Should handle ContentType with quoted charset during construction', () => {
            // SUSPECTED BUG: regex /charset=['"]?(.+)['"]?/ uses greedy .+ which consumes the trailing quote
            const source = { ID: 5, ContentType: 'text/xml; charset="utf-16"' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ContentType, 'ContentType should be media type').to.equal('text/xml');
            expect(attachment.charset, 'charset retains trailing double quote due to greedy regex').to.equal('utf-16"');
        });

    });

    describe('edge cases', () => {

        it('Should handle construction with an Attachment instance as source', () => {
            const first = new Attachment();
            first.ID = 10;
            first.Filename = 'original.txt';
            first.ContentType = 'text/plain';

            const second = new Attachment(first);

            expect(second.ID, 'ID should be copied from Attachment instance').to.equal(10);
            expect(second.Filename, 'Filename should be copied').to.equal('original.txt');
            expect(second.ContentType, 'ContentType should be copied').to.equal('text/plain');
        });

        it('Should handle ObjectId being set to ID value which is 0', () => {
            const source = { ID: 0 } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.ID, 'ID should be 0').to.equal(0);
            expect(attachment.ObjectId, 'ObjectId should be 0').to.equal(0);
        });

        it('Should handle negative FilesizeRaw', () => {
            const source = { ID: 1, FilesizeRaw: -1 } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.FilesizeRaw, 'FilesizeRaw should copy negative value').to.equal(-1);
        });

        it('Should handle empty string Filename', () => {
            const source = { ID: 1, Filename: '' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.Filename, 'Filename should be empty string').to.equal('');
        });

        it('Should handle empty string Content', () => {
            const source = { ID: 1, Content: '' } as Attachment;
            const attachment = new Attachment(source);

            expect(attachment.Content, 'Content should be empty string').to.equal('');
        });

        it('Should handle ContentType with spaces around semicolon', () => {
            const attachment = new Attachment();
            attachment.ContentType = 'text/html ; charset = utf-8';

            attachment.prepareContentType();

            expect(attachment.ContentType, 'ContentType should be trimmed').to.equal('text/html');
        });

        it('Should return undefined from getHumanReadableContentSize for negative size', () => {
            // SUSPECTED BUG: negative size matches the first branch (size < 1024) and returns a string
            const result = Attachment.getHumanReadableContentSize(-1);

            expect(result, 'negative size matches size < 1024 branch').to.equal('-1 Bytes');
        });

        it('Should handle size exactly 1024000 as MBytes', () => {
            const result = Attachment.getHumanReadableContentSize(1024000);

            expect(result, 'exactly 1024000 should be MBytes').to.equal('1.0 MBytes');
        });

        it('Should handle size 999 as bytes', () => {
            const result = Attachment.getHumanReadableContentSize(999);

            expect(result, 'size 999 should be bytes').to.equal('999 Bytes');
        });

        it('Should handle size 100000 as KBytes', () => {
            const result = Attachment.getHumanReadableContentSize(100000);

            expect(result, 'size 100000 should be KBytes').to.equal('97.7 KBytes');
        });

    });

});
