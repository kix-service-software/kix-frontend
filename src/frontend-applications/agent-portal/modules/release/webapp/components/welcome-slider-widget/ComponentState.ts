/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

import { WidgetComponentState } from '../../../../../modules/base-components/webapp/core/WidgetComponentState';
import { SliderContent } from '../../../model/SliderContent';

export class ComponentState extends WidgetComponentState {

    public constructor(
        public sliderList: SliderContent[] = [],
        public activeSliderIndex: number = 0,
        public activeSlider: SliderContent = null,
        public userString: string = '',
        public changeSlider: boolean = false,
        public kixReleaseVersions: KIXReleaseVersion[] = [
            new KIXReleaseVersion('v38.1 - Release Notes', 'https://forum.kixdesk.com/index.php?topic=13466'),
            new KIXReleaseVersion('v38 - Release Notes', 'https://forum.kixdesk.com/index.php?topic=13448'),
            new KIXReleaseVersion('v37 - Release Notes', 'https://forum.kixdesk.com/index.php?topic=13374'),
            new KIXReleaseVersion('v36 - Release Notes', 'https://forum.kixdesk.com/index.php?topic=13208'),
        ],
        public baseRoute: string = ''
    ) {
        super();
    }

}

export class KIXReleaseVersion {
    public constructor(
        public label: string,
        public url: string = '',
    ) { }
}
