import { ConfigurationDefinition } from '../../../model/configuration/ConfigurationDefinition';
import { IConfiguration } from '../../../model/configuration/IConfiguration';

export class BulkConfiguration implements IConfiguration {

    public static CONFIGURATION_ID = 'bulk-configuration';

    public id: string = BulkConfiguration.CONFIGURATION_ID;
    public name: string = 'Bulk Configuration';
    public type: string = 'Bulk';
    public subConfigurationDefinition?: ConfigurationDefinition;
    public configuration?: IConfiguration;
    public application: string = 'agent-portal';
    public valid: boolean = true;
    public roleIds: number[] = [];

    public constructor(
        public items: BulkConfigurationItem[]
    ) { }


}

export class BulkConfigurationItem {

    public constructor(
        public objectType: string,
        public enabled: boolean = true
    ) { }

}
