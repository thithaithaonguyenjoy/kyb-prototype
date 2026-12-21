import type { ThemeConfig } from 'antd';

/**
 * Aptvise theme for Ant Design.
 * Values come from the Figma variables in "Aptvise Design System w prototype"
 * (collections: colors, seed, map, alias, components, effect styles).
 * Edit values here, never by restyling components with CSS.
 */

export const gray = {
  1: '#fafbfc', 2: '#f3f4f5', 3: '#e8eaed', 4: '#d2d5db', 5: '#b0b4bc',
  6: '#6b7280', 7: '#4b5563', 8: '#374151', 9: '#1f2937', 10: '#111827',
} as const;

const boxShadow =
  '0 6px 16px 0 rgba(0,0,0,0.08), 0 3px 6px -4px rgba(0,0,0,0.12), 0 9px 28px 8px rgba(0,0,0,0.05)';

export const aptviseTheme: ThemeConfig = {
  token: {
    // seed
    colorPrimary: '#3730a3',
    colorSuccess: '#16ab7d',
    colorWarning: '#faad14',
    colorError: '#e02424',
    colorInfo: '#1677ff',
    colorLink: '#1677ff',
    colorTextBase: '#000000',
    colorBgBase: '#ffffff',
    fontFamily: "Inter, -apple-system, 'Segoe UI', Roboto, sans-serif",
    fontSize: 14,
    controlHeight: 32,
    borderRadius: 6,
    borderRadiusLG: 8,
    borderRadiusSM: 4,
    borderRadiusXS: 2,
    lineWidth: 1,

    // map: primary ramp is custom (not generated from the seed)
    colorPrimaryBg: '#eeecfb',
    colorPrimaryBgHover: '#dcd9f7',
    colorPrimaryBorder: '#c7c4f4',
    colorPrimaryBorderHover: '#a8a4ec',
    colorPrimaryHover: '#5551ce',
    colorPrimaryActive: '#252080',
    colorPrimaryText: '#3730a3',
    colorPrimaryTextHover: '#5551ce',
    colorPrimaryTextActive: '#15125c',

    colorSuccessBg: '#e6fff7',
    colorSuccessBorder: '#87e8cc',
    colorSuccessText: '#077354',
    colorErrorBg: '#fff2f2',
    colorErrorBorder: '#fecaca',
    colorErrorText: '#b91c1c',
    colorErrorHover: '#f87171',
    colorErrorActive: '#b91c1c',
    colorWarningBg: '#fffbe6',
    colorWarningBorder: '#ffe58f',
    colorInfoBg: '#e6f4ff',
    colorInfoBorder: '#91caff',

    // neutrals (gray ramp)
    colorText: gray[9],
    colorTextHeading: gray[9],
    colorTextSecondary: gray[7],
    colorTextLabel: gray[7],
    colorTextTertiary: gray[6],
    colorTextDescription: gray[6],
    colorTextQuaternary: gray[5],
    colorTextPlaceholder: gray[5],
    colorTextDisabled: gray[5],
    colorIcon: gray[6],
    colorIconHover: gray[9],
    colorBorder: gray[4],
    colorBorderSecondary: gray[3],
    colorSplit: '#eeeff1',
    colorFill: gray[3],
    colorFillSecondary: gray[3],
    colorFillTertiary: gray[2],
    colorFillQuaternary: gray[1],
    colorFillAlter: gray[1],
    colorBgLayout: gray[2],
    colorBgContainer: '#ffffff',
    colorBgElevated: '#ffffff',
    colorBgSpotlight: gray[9],
    colorBgMask: 'rgba(31,41,55,0.45)',
    colorBgContainerDisabled: gray[2],
    controlItemBgHover: gray[2],
    controlItemBgActive: '#eeecfb',
    controlItemBgActiveHover: '#dcd9f7',
    controlOutline: 'rgba(55,48,163,0.1)',
    controlOutlineWidth: 2,
    controlPaddingHorizontal: 12,
    controlPaddingHorizontalSM: 8,

    boxShadow,
    boxShadowSecondary: boxShadow,
    boxShadowTertiary:
      '0 1px 2px 0 rgba(0,0,0,0.03), 0 1px 6px -1px rgba(0,0,0,0.02), 0 2px 4px 0 rgba(0,0,0,0.02)',

    // motion: designer wants calm motion (CLAUDE.md). Short, no overshoot.
    motionUnit: 0.1,
    motionBase: 0,
    motionEaseOutBack: 'cubic-bezier(0.215, 0.61, 0.355, 1)', // no bounce
    motionEaseInBack: 'cubic-bezier(0.645, 0.045, 0.355, 1)',
  },
  components: {
    // In the KYC screens, links (document names, versions) use colorPrimaryText, not the
    // global colorLink (#1677ff). Override the link colours for these two components only.
    Typography: {
      colorLink: '#3730a3',
      colorLinkHover: '#5551ce',
      colorLinkActive: '#252080',
    },
    Button: {
      colorLink: '#3730a3',
      colorLinkHover: '#5551ce',
      colorLinkActive: '#252080',
      // Sublib buttons use Base/Medium (500), not the master's Button/fontWeight (400)
      fontWeight: 500,
      paddingInline: 15,
      defaultShadow: '0 2px 0 rgba(0,0,0,0.02)',
      primaryShadow: '0 2px 0 rgba(55,48,163,0.1)',
      dangerShadow: '0 2px 0 rgba(255,77,79,0.1)',
      textHoverBg: gray[2],
    },
    Select: {
      optionActiveBg: gray[2],
      optionSelectedBg: '#eeecfb',
      optionSelectedColor: gray[9],
      optionSelectedFontWeight: 700,
      optionPadding: '5px 12px',
      multipleItemBg: gray[3],
      multipleItemHeight: 24,
      activeOutlineColor: 'rgba(55,48,163,0.1)',
      showArrowPaddingInlineEnd: 18,
    },
    Input: {
      activeShadow: '0 0 0 2px rgba(55,48,163,0.1)',
      paddingInline: 11,
    },
    DatePicker: {
      activeShadow: '0 0 0 2px rgba(55,48,163,0.1)',
      cellHoverBg: gray[2],
    },
    Form: {
      itemMarginBottom: 20, // CLAUDE.md: equal 20px between fields
      verticalLabelPadding: '0 0 8px',
      labelColor: gray[9],
      labelRequiredMarkColor: '#e02424',
    },
    Table: {
      headerBg: gray[1],
      headerColor: gray[9],
      headerSplitColor: gray[3],
      borderColor: gray[3],
      rowHoverBg: gray[1],
      rowSelectedBg: '#eeecfb',
      rowSelectedHoverBg: '#dcd9f7',
      rowExpandedBg: gray[1],
      cellPaddingBlock: 16,
      cellPaddingInline: 16,
      headerBorderRadius: 8,
      selectionColumnWidth: 32,
    },
    Tag: {
      defaultBg: gray[2],
      defaultColor: gray[9],
    },
    // Sublib cards and sections: borderRadiusXL (12), padding 16, no border
    Card: {
      borderRadiusLG: 12,
      bodyPadding: 16,
      headerPadding: 16,
    },
    // KYC tabs: 8px vertical padding, 32px gutter (Figma Tabs instance)
    Tabs: {
      horizontalItemPadding: '8px 0',
      horizontalItemGutter: 32,
      horizontalMargin: '0',
      itemColor: gray[9],
      itemSelectedColor: '#3730a3',
      inkBarColor: '#3730a3',
    },
    Breadcrumb: {
      itemColor: gray[6],
      lastItemColor: gray[9],
      linkColor: gray[6],
      linkHoverColor: gray[9],
      separatorColor: gray[6],
      separatorMargin: 8,
    },
    // risk rating scale (Figma Slider): 4px rail, 14px handle with a 2px colorPrimaryBorder ring
    Slider: {
      railSize: 4,
      handleSize: 10,
      handleSizeHover: 10,
      handleLineWidth: 2,
      handleLineWidthHover: 2,
      handleColor: '#c7c4f4',
      handleActiveColor: '#c7c4f4',
      dotSize: 8,
    },
    Drawer: {
      footerPaddingBlock: 8,
      footerPaddingInline: 16,
    },
    Modal: {
      titleFontSize: 16,
      titleLineHeight: 1.5,
    },
    Notification: {
      width: 384,
      // Figma sets Notification/color*Bg to transparent, meaning "no tinted background".
      // In antd 6 these tokens paint the whole notice, so leave them unset: the notice
      // then uses colorBgElevated (white), which is what the design shows.
    },
    Segmented: {
      trackBg: gray[2],
      itemColor: gray[7],
      itemHoverColor: gray[9],
      itemHoverBg: gray[3],
      itemSelectedColor: gray[9],
      trackPadding: 2,
    },
    Switch: {
      trackHeight: 22,
      trackMinWidth: 44,
      handleSize: 18,
    },
    Alert: {
      defaultPadding: '8px 12px',
      withDescriptionPadding: '20px 24px',
    },
    Tooltip: {},
    Checkbox: {},
  },
};

/** Drawer width from Figma alias `drawerWidthLG`. Nested drawers use the same width. */
export const DRAWER_WIDTH = 736;
