/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

export class KIXStyle {

    public static readonly MOBILE_BREAKPOINT = 1140;

    public static readonly SSP_MOBILE_BREAKPOINT = 991;

    // 200% on 1280p
    public static readonly ZOOM_BREAKPOINT = 640;

    // 400% on 1280p
    public static readonly ZOOM_2_BREAKPOINT = 400;

    // Mirror @sidebar-left-breakpoint / @sidebar-right-breakpoint from
    // static/less/default/base.less. Below these widths the sidebars are rendered
    // as overlays instead of inline grid columns.
    public static readonly SIDEBAR_LEFT_BREAKPOINT = 1300;

    public static readonly SIDEBAR_RIGHT_BREAKPOINT = 1600;

    /**
     * Whether the sidebar of the given side is rendered as an overlay.
     * Returns false outside a browser context (unit tests run without jsdom).
     */
    public static isSmallViewport(isLeft: boolean = false): boolean {
        if (typeof window === 'undefined') {
            return false;
        }

        const breakpoint = isLeft
            ? KIXStyle.SIDEBAR_LEFT_BREAKPOINT
            : KIXStyle.SIDEBAR_RIGHT_BREAKPOINT;

        return Boolean(window.innerWidth <= breakpoint);
    }

}