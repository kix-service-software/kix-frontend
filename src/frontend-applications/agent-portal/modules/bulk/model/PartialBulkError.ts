import { Error } from '../../../../../server/model/Error';

export class PartialBulkError extends Error {


    public constructor(public total: number, public succeeded: number, public failed: number) {
        super('BULK_PARTIAL', `${succeeded}/${total} objects committed, ${failed} failed`);
    }

}
