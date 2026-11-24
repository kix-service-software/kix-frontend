/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { KIXObject } from '../../../model/kix/KIXObject';
import { KIXObjectType } from '../../../model/kix/KIXObjectType';
import { FilterCriteria } from '../../../model/FilterCriteria';
import { IdService } from '../../../model/IdService';
import { ObjectIcon } from '../../icon/model/ObjectIcon';
import { SearchService } from '../webapp/core/SearchService';

export class SearchCache<T extends KIXObject = KIXObject> {

    private originalCriteria: FilterCriteria[];
    private originalFulltextValue: string;
    private originalPrimaryValue: string;
    private originalLimit: number;
    private originalSortAttribute: string;
    private originalSortDescending: boolean;

    public constructor(
        public id: string,
        public contextId: string,
        public objectType: KIXObjectType | string,
        public criteria: FilterCriteria[],
        public result: T[],
        public fulltextValue: string = null,
        public primaryValue: string = null,
        public name: string = '',
        public limit: number = null,
        public sortAttribute: string = null,
        public sortDescending: boolean = false,
        public userId?: number,
        public userDisplayText?: string,
        public description?: string,
        public icon?: string | ObjectIcon
    ) {
        if (!id) {
            this.id = IdService.generateDateBasedId('SearchCache');
        }

        this.originalCriteria = Array.isArray(this.criteria)
            ? [...this.criteria]
            : [];
        this.originalFulltextValue = this.fulltextValue;
        this.originalPrimaryValue = this.primaryValue;
        this.originalLimit = this.limit;
        this.originalSortAttribute = this.sortAttribute;
        this.originalSortDescending = this.sortDescending;
    }

    public reset(): void {
        this.criteria = [...this.originalCriteria];
        this.result = [];
        this.fulltextValue = this.originalFulltextValue;
        this.primaryValue = this.originalPrimaryValue;
        this.limit = this.originalLimit;
        this.sortAttribute = this.originalSortAttribute;
        this.sortDescending = this.originalSortDescending;
    }

    public static create(searchCache: SearchCache, createNew?: boolean): SearchCache {
        const id = createNew ? IdService.generateDateBasedId('SearchCache') : searchCache?.id;
        const criteria = searchCache?.criteria ? JSON.parse(JSON.stringify(searchCache.criteria)) : [];
        return new SearchCache(
            id, searchCache.contextId,
            searchCache.objectType, criteria, [],
            searchCache.fulltextValue, searchCache.primaryValue, searchCache.name,
            searchCache.limit, searchCache.sortAttribute, searchCache.sortDescending,
            searchCache.userId, searchCache.userDisplayText, searchCache.description, searchCache.icon
        );
    }

    public async setCriteria(criteria: FilterCriteria[] = []): Promise<void> {
        const searchDefinition = SearchService.getInstance().getSearchDefinition(this.objectType);
        this.criteria = await searchDefinition?.prepareFormFilterCriteria(criteria, false, true);
    }

}
