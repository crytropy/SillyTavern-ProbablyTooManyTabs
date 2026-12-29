// settings.ts

import { saveSettingsDebounced, saveSettings } from '../../../../../../script.js';
import { extension_settings } from '../../../../../extensions.js';
import { migrateColorizerSettings } from '../colorizer/colorizer-settings.js';
import type {
    GhostTab,
    LayoutNode,
    LayoutSnapshot,
    PanelMapping,
    PTMTSettings,
    TabData,
    ThemeConfig,
} from './types.js';

export class SettingsManager {
    private _settingsMigrated: boolean;

    static defaultSettings: PTMTSettings = {
        showLeftPane: true,
        showRightPane: true,
        showIconsOnly: false,
        tabStripAutoHide: false,
        tabStripMode: 'normal',
        tabAlignEnd: false,
        showTabListButton: true,
        showMaximizeButton: true,
        showUndockHandle: true,
        dockingSizeStrategy: 'split-reference',
        maxLayersLeft: 3,
        maxLayersCenter: 3,
        maxLayersRight: 3,
        runMoveBgDivs: true,
        moveBg1ToSheld: false,
        isMobile: false,
        hideContentWhileResizing: false,
        showContextStatusBar: true,
        showWorldInfoStatusBar: true,
        enableAnimations: true,
        enableShadows: true,
        enableBlurEffect: true,
        enableOverride1: false,
        enableAutoContrast: true,
        enableBrowserBackgroundTint: true,
        enableDialogueColorizer: true,
        autoOpenFirstCenterTab: true,
        enableAvatarExpressionSync: false,
        dialogueColorizerSource: 'avatar_vibrant',
        dialogueColorizerStaticColor: '#da6745ff',
        dialogueColorizerBubbleSource: 'avatar_vibrant',
        dialogueColorizerBubbleStaticColor1: '#da6745ff',
        dialogueColorizerBubbleStaticColor2: '#da6745ff',
        dialogueColorizerPersonaSource: 'avatar_vibrant',
        dialogueColorizerPersonaStaticColor: '#537fddff',
        dialogueColorizerPersonaBubbleSource: 'avatar_vibrant',
        dialogueColorizerPersonaBubbleStaticColor1: '#537fddff',
        dialogueColorizerPersonaBubbleStaticColor2: '#537fddff',
        messageRailEnabled: false,
        messageRailFilter: 'all',
        messageRailExcludeSystem: true,
        messageRailMaxDots: 64,
        messageRailScrollBehavior: 'smooth',
        dialogueColorizerColorizeTarget: 3,
        dialogueColorizerPersonaColorizeTarget: 3,
        dialogueColorizerBubbleOpacityBot: 0.1,
        dialogueColorizerBubbleOpacityUser: 0.1,
        dialogueColorizerBubbleMode: 'gradient',
        dialogueColorizerPersonaBubbleMode: 'gradient',
        dialogueColorizerBubbleGradientStops: [],
        dialogueColorizerBubbleGradientAngle: 225,
        dialogueColorizerPersonaBubbleGradientStops: [],
        dialogueColorizerPersonaBubbleGradientAngle: 125,
        dialogueColorizerSettingsVersion: 2,

        charCustomColorizerEnabled: [],
        charCustomColorizerSettings: {},
        personaCustomColorizerEnabled: [],
        personaCustomColorizerSettings: {},

        avatarBaseHeight: '14vh',
        avatarBaseWidth: '8vw',
        avatarBaseBorderRadius: '0.5rem',
        normalAvatarSize: '48px',
        avatarScaleWidth: '1',
        avatarScaleHeight: '1.6',
        charListAvatarWidth: '4vw',
        charListAvatarHeight: 'auto',
        charListAvatarScale: '1',
        bodyBgColor: 'rgb(29, 29, 29)',
        lastSeenVersion: null,

        panelMappings: [
            { id: 'left-nav-panel', title: 'AI 回應參數', icon: 'fa-compass' },
            { id: 'right-nav-panel', title: '角色列表', icon: 'fa-magnifying-glass' },
            { id: 'expression-wrapper', title: '角色表情', icon: 'fa-face-smile' },
            { id: 'expression-plus-wrapper', title: '進階表情', icon: 'fa-face-meh' },
            { id: 'expressions_plus_carousel_body', title: '進階表情輪播', icon: 'fa-rectangle-list' },
            { id: 'AdvancedFormatting', title: '進階格式化', icon: 'fa-wand-magic-sparkles' },
            { id: 'rm_api_block', title: 'API 連線', icon: 'fa-plug' },
            { id: 'Backgrounds', title: '背景圖片', icon: 'fa-image' },
            { id: 'rm_extensions_block', title: '擴充功能', icon: 'fa-puzzle-piece' },
            { id: 'stqrd--drawer-v2', title: '快速回覆', icon: 'fa-bolt' },
            { id: 'WorldInfo', title: '世界書', icon: 'fa-globe' },
            { id: 'notebookPanel', title: '筆記本', icon: 'fa-book' },
            { id: 'gallery', title: '圖庫', icon: 'fa-images' },
            { id: 'zoomed_avatar', title: '頭像預覽', icon: 'fa-user' },
            { id: 'galleryImageDraggable', title: '圖庫圖片', icon: 'fa-folder' },
            { id: 'character_popup', title: '進階定義', icon: 'fa-user-gear' },
            { id: 'user-settings-block', title: '使用者設定', icon: 'fa-gear' },
            { id: 'floatingPrompt', title: '作者註記', icon: 'fa-note-sticky' },
            { id: 'PersonaManagement', title: '人設管理', icon: 'fa-id-card' },
            { id: 'objectiveExtensionPopout', title: '目標追蹤', icon: 'fa-bullseye' },
            { id: 'cfgConfig', title: '聊天 CFG', icon: 'fa-scale-balanced' },
            { id: 'logprobsViewer', title: 'Token 機率', icon: 'fa-chart-column' },
            { id: 'dupeFinderPanel', title: '相似角色', icon: 'fa-users-viewfinder' },
            { id: 'summaryExtensionPopout', title: '對話摘要', icon: 'fa-list-check' },
            { id: 'extensionSideBar', title: '歷史紀錄', icon: 'fa-clock-rotate-left' },
            { id: 'table_drawer_content', title: '記憶增強', icon: 'fa-brain' },
            { id: 'moonlit_echoes_popout', title: 'Moonlit Echoes', icon: 'fa-palette' },
            { id: 'groupMemberListPopout', title: '群組成員', icon: 'fa-list' },
            { id: 'ctsi-drawerPopout', title: '自訂輸入項', icon: 'fa-keyboard' },
            { id: 'qr--popout', title: '快速回覆視窗', icon: 'fa-qrcode' },
            { id: 'injectManagerSideBar', title: '注入管理', icon: 'fa-file-shield' },
            { id: 'ptmt-settings-wrapper-content', title: '版面設定', icon: 'fa-screwdriver-wrench' },
            { id: 'ptmt-info-wrapper-content', title: '說明與指南', icon: 'fa-circle-info' },
            { id: 'sheld', title: '主聊天室', icon: 'fa-house' },
            { id: 'charlib-embedded-container', title: '角色庫', icon: 'fa-book-open' },
            { id: 'trackerInterface', title: '狀態追蹤', icon: 'fa-chart-simple' },
            { id: 'vv--root', title: '變數檢視', icon: 'fa-code' },
            { id: 'etle--panel', title: '逐行文字編輯', icon: 'fa-pen-to-square' },
            { id: 'cardGalleryViewer', title: '角色卡圖庫', icon: 'fa-images' },
            { id: 'rpg-companion-panel', title: 'RPG 夥伴', icon: 'fa-dice-d20' },
        ],

        presets: [],
        savedLayoutDesktop: null,
        savedLayoutMobile: null,

        defaultLayout: {
            version: 28,
            showIconsOnly: false,
            showLeft: true,
            showRight: true,
            hiddenTabs: [],
            columnSizes: {
                left: '1 1 20%',
                center: '1 1 60%',
                right: '1 1 20%',
                leftCollapsed: false,
                rightCollapsed: false,
                leftLastFlex: null,
                rightLastFlex: null,
            },
            columns: {
                left: {
                    content: {
                        type: 'pane',
                        paneId: 'ptmt-default-left-pane',
                        tabs: [
                            { sourceId: 'left-nav-panel' },
                            { sourceId: 'notebookPanel' },
                            { sourceId: 'rm_api_block' },
                            { sourceId: 'cfgConfig' },
                            { sourceId: 'logprobsViewer' },
                            { sourceId: 'extensionSideBar' },
                            { sourceId: 'injectManagerSideBar' },
                            { sourceId: 'cardGalleryViewer' },
                        ],
                    },
                    ghostTabs: [
                        { searchId: 'summaryExtensionPopout', searchClass: '', paneId: 'ptmt-default-left-pane' },
                        { searchId: 'groupMemberListPopout', searchClass: '', paneId: 'ptmt-default-left-pane' },
                        { searchId: 'qr--popout', searchClass: '', paneId: 'ptmt-default-left-pane' },
                        { searchId: 'ctsi-drawerPopout', searchClass: '', paneId: 'ptmt-default-left-pane' },
                        { searchId: 'trackerInterface', searchClass: '', paneId: 'ptmt-default-left-pane' },
                        { searchId: 'vv--root', searchClass: '', paneId: 'ptmt-default-left-pane' },
                    ],
                },
                center: {
                    content: {
                        type: 'split',
                        orientation: 'vertical',
                        children: [
                            {
                                type: 'pane',
                                paneId: 'ptmt-default-center-pane',
                                flex: '1 1 60%',
                                isCollapsed: false,
                                tabs: [
                                    { sourceId: 'sheld' },
                                    { sourceId: 'rm_extensions_block' },
                                    { sourceId: 'Backgrounds' },
                                    { sourceId: 'etle--panel' },
                                    { sourceId: 'AdvancedFormatting' },
                                    { sourceId: 'table_drawer_content' },
                                    { sourceId: 'user-settings-block' },
                                ],
                            },
                            {
                                type: 'pane',
                                paneId: 'ptmt-default-center-bottom-pane',
                                flex: '1 1 40%',
                                isCollapsed: true,
                                viewSettings: { contentFlow: 'reversed' },
                                tabs: [
                                    { sourceId: 'WorldInfo' },
                                    { sourceId: 'stqrd--drawer-v2' },
                                    { sourceId: 'expression-wrapper' },
                                    { sourceId: 'expression-plus-wrapper' },
                                    { sourceId: 'expressions_plus_carousel_body' },
                                    { sourceId: 'charlib-embedded-container' },
                                ],
                            },
                        ],
                    },
                    ghostTabs: [
                        { searchId: 'gallery', searchClass: '', paneId: 'ptmt-default-center-pane' },
                        { searchId: '', searchClass: 'galleryImageDraggable', paneId: 'ptmt-default-center-pane' },
                    ],
                },
                right: {
                    content: {
                        type: 'split',
                        orientation: 'horizontal',
                        children: [
                            {
                                type: 'pane',
                                paneId: 'ptmt-default-right-top-pane',
                                flex: '1 1 50%',
                                viewSettings: { contentFlow: 'reversed' },
                                tabs: [
                                    { sourceId: 'right-nav-panel' },
                                    { sourceId: 'PersonaManagement' },
                                ],
                            },
                            {
                                type: 'pane',
                                paneId: 'ptmt-default-right-bottom-pane',
                                flex: '1 1 50%',
                                isCollapsed: true,
                                viewSettings: { contentFlow: 'reversed' },
                                tabs: [
                                    { sourceId: 'character_popup' },
                                    { sourceId: 'floatingPrompt' },
                                    { sourceId: 'dupeFinderPanel' },
                                ],
                            },
                        ],
                    },
                    ghostTabs: [
                        { searchId: 'objectiveExtensionPopout', searchClass: '', paneId: 'ptmt-default-right-top-pane' },
                        { searchId: 'rpg-companion-panel', searchClass: '', paneId: 'ptmt-default-right-top-pane' },
                        { searchId: 'moonlit_echoes_popout', searchClass: '', paneId: 'ptmt-default-right-top-pane' },
                        { searchId: '', searchClass: 'zoomed_avatar', paneId: 'ptmt-default-right-top-pane' },
                    ],
                },
            },
        },

        uiTheme: 'sharp',

        mobileLayout: {
            version: 28,
            showIconsOnly: true,
            showLeft: false,
            showRight: false,
            hiddenTabs: [],
            columnSizes: {
                left: '1 1 20%',
                center: '1 1 100%',
                right: '1 1 20%',
                leftCollapsed: false,
                rightCollapsed: false,
                leftLastFlex: null,
                rightLastFlex: null,
            },
            columns: {
                left: { content: { type: 'pane', paneId: 'ptmt-default-left-pane', tabs: [] }, ghostTabs: [] },
                right: { content: { type: 'pane', paneId: 'ptmt-default-right-pane', tabs: [] }, ghostTabs: [] },
                center: {
                    content: {
                        type: 'pane',
                        paneId: 'ptmt-default-center-pane',
                        tabs: [
                            { sourceId: 'sheld' },
                            { sourceId: 'left-nav-panel' },
                            { sourceId: 'notebookPanel' },
                            { sourceId: 'rm_api_block' },
                            { sourceId: 'cfgConfig' },
                            { sourceId: 'logprobsViewer' },
                            { sourceId: 'extensionSideBar' },
                            { sourceId: 'rm_extensions_block' },
                            { sourceId: 'Backgrounds' },
                            { sourceId: 'AdvancedFormatting' },
                            { sourceId: 'table_drawer_content' },
                            { sourceId: 'user-settings-block' },
                            { sourceId: 'WorldInfo' },
                            { sourceId: 'stqrd--drawer-v2' },
                            { sourceId: 'expression-wrapper' },
                            { sourceId: 'expression-plus-wrapper' },
                            { sourceId: 'right-nav-panel' },
                            { sourceId: 'PersonaManagement' },
                            { sourceId: 'character_popup' },
                            { sourceId: 'floatingPrompt' },
                            { sourceId: 'dupeFinderPanel' },
                            { sourceId: 'injectManagerSideBar' },
                            { sourceId: 'charlib-embedded-container' },
                            { sourceId: 'etle--panel' },
                            { sourceId: 'cardGalleryViewer' },
                        ],
                    },
                    ghostTabs: [
                        { searchId: 'summaryExtensionPopout', searchClass: '', paneId: 'ptmt-default-center-pane' },
                        { searchId: 'groupMemberListPopout', searchClass: '', paneId: 'ptmt-default-center-pane' },
                        { searchId: 'qr--popout', searchClass: '', paneId: 'ptmt-default-center-pane' },
                        { searchId: 'ctsi-drawerPopout', searchClass: '', paneId: 'ptmt-default-center-pane' },
                        { searchId: 'gallery', searchClass: '', paneId: 'ptmt-default-center-pane' },
                        { searchId: '', searchClass: 'galleryImageDraggable', paneId: 'ptmt-default-center-pane' },
                        { searchId: 'objectiveExtensionPopout', searchClass: '', paneId: 'ptmt-default-center-pane' },
                        { searchId: 'moonlit_echoes_popout', searchClass: '', paneId: 'ptmt-default-center-pane' },
                        { searchId: '', searchClass: 'zoomed_avatar', paneId: 'ptmt-default-center-pane' },
                        { searchId: 'trackerInterface', searchClass: '', paneId: 'ptmt-default-center-pane' },
                        { searchId: 'vv--root', searchClass: '', paneId: 'ptmt-default-center-pane' },
                        { searchId: 'rpg-companion-panel', searchClass: '', paneId: 'ptmt-default-center-pane' },
                    ],
                },
            },
        },
    };

    static themes: Record<string, ThemeConfig> = {
        sharp: {
            name: '俐落（Sharp）',
            description: '',
            variables: {
                '--ptmt-radius': '0px',
                '--ptmt-tab-radius': '0px',
                '--ptmt-pane-radius': '0px',
                '--ptmt-dialog-radius': '0.75rem',
                '--ptmt-button-radius': '0px',
                '--ptmt-tab-size': '38px',
                '--ptmt-collapsed-width': '38px',
                '--ptmt-icons-only-tab-size': '38px',
                '--ptmt-spacing-xs': '2px',
                '--ptmt-spacing-sm': '4px',
                '--ptmt-spacing-md': '6px',
                '--ptmt-spacing-lg': '8px',
                '--ptmt-spacing-xl': '12px',
                '--ptmt-border-width': '1px',
                '--ptmt-tab-margin': '0px',
                '--ptmt-tab-margin-offset': '0px',
                '--ptmt-grid-gap': '0px',
                '--ptmt-panel-padding': '0px',
            },
        },
        rounded_smooth: {
            name: '圓潤（Smooth）',
            description: '',
            variables: {
                '--ptmt-radius': '12px',
                '--ptmt-tab-radius': '0px 0px 12px 12px',
                '--ptmt-pane-radius': '12px',
                '--ptmt-dialog-radius': '16px',
                '--ptmt-button-radius': '10px',
                '--ptmt-tab-size': '44px',
                '--ptmt-collapsed-width': '44px',
                '--ptmt-icons-only-tab-size': '50px',
                '--ptmt-spacing-xs': '4px',
                '--ptmt-spacing-sm': '6px',
                '--ptmt-spacing-md': '10px',
                '--ptmt-spacing-lg': '12px',
                '--ptmt-spacing-xl': '16px',
                '--ptmt-border-width': '1px',
                '--ptmt-tab-margin': '2px',
                '--ptmt-tab-margin-offset': '6px',
                '--ptmt-grid-gap': '4px',
                '--ptmt-panel-padding': '0px',
            },
        },
        minimal: {
            name: '極簡（Minimal）',
            description: '',
            variables: {
                '--ptmt-radius': '4px',
                '--ptmt-tab-radius': '4px',
                '--ptmt-pane-radius': '4px',
                '--ptmt-dialog-radius': '10px',
                '--ptmt-button-radius': '4px',
                '--ptmt-tab-size': '36px',
                '--ptmt-collapsed-width': '36px',
                '--ptmt-icons-only-tab-size': '40px',
                '--ptmt-spacing-xs': '2px',
                '--ptmt-spacing-sm': '4px',
                '--ptmt-spacing-md': '8px',
                '--ptmt-spacing-lg': '10px',
                '--ptmt-spacing-xl': '12px',
                '--ptmt-border-width': '1px',
                '--ptmt-tab-margin': '0px',
                '--ptmt-tab-margin-offset': '0px',
                '--ptmt-grid-gap': '0px',
                '--ptmt-panel-padding': '0px',
            },
        },
        compact_ide: {
            name: '緊湊 IDE（Compact IDE）',
            description: '',
            variables: {
                '--ptmt-radius': '0px',
                '--ptmt-tab-radius': '0px',
                '--ptmt-pane-radius': '0px',
                '--ptmt-dialog-radius': '6px',
                '--ptmt-button-radius': '2px',
                '--ptmt-tab-size': '30px',
                '--ptmt-collapsed-width': '30px',
                '--ptmt-icons-only-tab-size': '34px',
                '--ptmt-spacing-xs': '2px',
                '--ptmt-spacing-sm': '4px',
                '--ptmt-spacing-md': '6px',
                '--ptmt-spacing-lg': '8px',
                '--ptmt-spacing-xl': '10px',
                '--ptmt-border-width': '1px',
                '--ptmt-tab-margin': '0px',
                '--ptmt-tab-margin-offset': '0px',
                '--ptmt-grid-gap': '0px',
                '--ptmt-panel-padding': '0px',
            },
        },
    };

    static getThemeConfig(themeName: string): ThemeConfig {
        return this.themes[themeName] || this.themes.sharp;
    }

    static applyTheme(themeName: string): void {
        this.getThemeConfig(themeName);
        const body = document.body;
        Array.from(body.classList).forEach(cls => {
            if (cls.startsWith('ptmt-Theme-')) body.classList.remove(cls);
        });
        const className = `ptmt-Theme-${themeName.split('_').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join('')}`;
        body.classList.add(className);
    }

    static getAvailableThemes(): Array<{ id: string; name: string; description: string }> {
        return Object.entries(this.themes).map(([key, config]) => ({
            id: key,
            name: config.name,
            description: config.description,
        }));
    }

    static isMobile(): boolean {
        const uaMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const narrowTouch = window.matchMedia?.('(max-width: 799px) and (pointer: coarse)')?.matches;
        return uaMobile || !!narrowTouch;
    }

    static getMobileLayout(sourceLayout: LayoutSnapshot | null | undefined): LayoutSnapshot | null {
        if (!sourceLayout) return null;
        const layout = structuredClone(sourceLayout);
        layout.showLeft = false;
        layout.showRight = false;
        layout.columnSizes = {
            left: '1 1 20%',
            center: '1 1 100%',
            right: '1 1 20%',
            leftCollapsed: false,
            rightCollapsed: false,
            leftLastFlex: null,
            rightLastFlex: null,
        };

        const allTabs: TabData[] = [];
        const processContent = (node: LayoutNode | null | undefined): void => {
            if (!node) return;
            if (node.type === 'pane' && node.tabs) allTabs.push(...node.tabs);
            else if (node.type === 'split' && node.children) node.children.forEach(processContent);
        };
        processContent(layout.columns.left?.content);
        processContent(layout.columns.center?.content);
        processContent(layout.columns.right?.content);

        const uniqueTabs: TabData[] = [];
        const seen = new Set<string>();
        allTabs.forEach(t => {
            if (t.sourceId && !seen.has(t.sourceId)) {
                uniqueTabs.push(t);
                seen.add(t.sourceId);
            } else if (t.customContent) uniqueTabs.push(t);
        });

        const ghostTabs: GhostTab[] = [];
        const seenGhostIds = new Set<string>();
        const seenGhostClasses = new Set<string>();
        for (const column of Object.values(layout.columns)) {
            for (const tab of column.ghostTabs || []) {
                const key = tab.searchId || tab.searchClass;
                const seenGhosts = tab.searchId ? seenGhostIds : seenGhostClasses;
                if (!key || seenGhosts.has(key)) continue;
                seenGhosts.add(key);
                ghostTabs.push({ ...tab, paneId: 'ptmt-default-center-pane' });
            }
        }
        layout.columns.center.content = { type: 'pane', paneId: 'ptmt-default-center-pane', tabs: uniqueTabs };
        layout.columns.center.ghostTabs = ghostTabs;
        layout.columns.left.content = { type: 'pane', paneId: 'ptmt-default-left-pane', tabs: [] };
        layout.columns.right.content = { type: 'pane', paneId: 'ptmt-default-right-pane', tabs: [] };
        layout.columns.left.ghostTabs = [];
        layout.columns.right.ghostTabs = [];
        return layout;
    }

    static getDesktopLayout(sourceLayout: LayoutSnapshot | null | undefined): LayoutSnapshot | null {
        if (!sourceLayout) return null;
        const layout = structuredClone(sourceLayout);
        layout.showLeft = true;
        layout.showRight = true;
        layout.columnSizes = {
            left: '1 1 22%',
            center: '1 1 56%',
            right: '1 1 22%',
            leftCollapsed: false,
            rightCollapsed: false,
            leftLastFlex: null,
            rightLastFlex: null,
        };
        return layout;
    }

    constructor() {
        this._settingsMigrated = false;
        this.initializeSettings();

        if (extension_settings.PTMT?.savedLayout && !this.get('savedLayoutDesktop')) {
            extension_settings.PTMT.savedLayoutDesktop = extension_settings.PTMT.savedLayout as LayoutSnapshot;
            delete extension_settings.PTMT.savedLayout;
            this.save();
        }
        if (extension_settings.PTMT?.tabStripAutoHide && this.get('tabStripMode') === 'normal') {
            extension_settings.PTMT.tabStripMode = 'auto-hide';
            this._settingsMigrated = true;
        }
        if (this._settingsMigrated) this.save();

        if (SettingsManager.isMobile() && !this.get('isMobile') && !this.get('savedLayoutMobile')) {
            this.update({ isMobile: true });
        }
    }

    initializeSettings(): void {
        if (!extension_settings.PTMT) extension_settings.PTMT = {};
        const loadedSettings = extension_settings.PTMT;
        this._settingsMigrated = this.migrateDialogueColorizerSettings(loadedSettings) || this._settingsMigrated;

        const defaultMappings = SettingsManager.defaultSettings.panelMappings || [];
        const loadedMappings = loadedSettings.panelMappings || [];
        const mergedMappings: PanelMapping[] = [...loadedMappings];
        defaultMappings.forEach(defM => {
            if (!mergedMappings.some(m => m.id === defM.id)) mergedMappings.push(defM);
        });

        const legacyEnglishTitles: Record<string, string[]> = {
            'left-nav-panel': ['Navigation', 'API Sliders'],
            'right-nav-panel': ['Inspector', 'Characters'],
            'expression-wrapper': ['Expression'],
            'expression-plus-wrapper': ['Expression Plus'],
            expressions_plus_carousel_body: ['Expression Plus Carousel'],
            AdvancedFormatting: ['Adv. Formatting'],
            rm_api_block: ['API Connections'],
            Backgrounds: ['Backgrounds'],
            rm_extensions_block: ['Extensions'],
            'stqrd--drawer-v2': ['Quick Replies'],
            WorldInfo: ['World Info'],
            notebookPanel: ['Notebook'],
            gallery: ['Gallery'],
            zoomed_avatar: ['Avatar'],
            galleryImageDraggable: ['Avatar', 'Gallery Img'],
            character_popup: ['Adv. Definitions'],
            'user-settings-block': ['User Settings'],
            floatingPrompt: ['Author\'s Note'],
            PersonaManagement: ['Persona Management'],
            objectiveExtensionPopout: ['Objective'],
            cfgConfig: ['Chat CFG'],
            logprobsViewer: ['Token Probabilities'],
            dupeFinderPanel: ['Similar Characters'],
            summaryExtensionPopout: ['Summarize'],
            extensionSideBar: ['History'],
            table_drawer_content: ['Memory'],
            groupMemberListPopout: ['Group Member List'],
            ctsi_drawerPopout: ['CustomInputs'],
            'ctsi-drawerPopout': ['CustomInputs'],
            'qr--popout': ['QR Popout'],
            injectManagerSideBar: ['Inject Manager'],
            'ptmt-settings-wrapper-content': ['Layout Settings'],
            'ptmt-info-wrapper-content': ['Info & Guide'],
            sheld: ['Main'],
            'charlib-embedded-container': ['CharLib'],
            trackerInterface: ['Tracker'],
            'vv--root': ['Variables'],
            'etle--panel': ['Text Line Editor'],
            cardGalleryViewer: ['Card Gallery'],
            'rpg-companion-panel': ['RPG Companion'],
        };
        const defaultTitleById = new Map(defaultMappings.map(m => [m.id, m.title]));

        mergedMappings.forEach(mapping => {
            if (mapping.id === 'left-nav-panel') {
                if (!mapping.icon || mapping.icon === 'fa-sliders') mapping.icon = 'fa-compass';
            }
            if (mapping.id === 'right-nav-panel') {
                if (!mapping.icon || mapping.icon === 'fa-search') mapping.icon = 'fa-magnifying-glass';
            }
            const legacyTitles = legacyEnglishTitles[mapping.id];
            const localizedDefault = defaultTitleById.get(mapping.id);
            if (legacyTitles && localizedDefault && legacyTitles.includes(mapping.title)) {
                mapping.title = localizedDefault;
            }
        });

        extension_settings.PTMT = {
            ...SettingsManager.defaultSettings,
            ...loadedSettings,
            panelMappings: mergedMappings,
        };
    }

    migrateDialogueColorizerSettings(loadedSettings: Record<string, any>): boolean {
        return migrateColorizerSettings(loadedSettings, SettingsManager.defaultSettings.dialogueColorizerSettingsVersion);
    }

    getActiveLayoutKey(): 'savedLayoutMobile' | 'savedLayoutDesktop' {
        return this.get('isMobile') ? 'savedLayoutMobile' : 'savedLayoutDesktop';
    }

    getActiveDefaultLayout(): LayoutSnapshot {
        if (this.get('isMobile')) return SettingsManager.defaultSettings.mobileLayout || this.get('mobileLayout');
        return this.get('defaultLayout');
    }

    getActiveLayout(): LayoutSnapshot {
        return this.get(this.getActiveLayoutKey()) || this.getActiveDefaultLayout();
    }

    get<K extends keyof PTMTSettings>(key: K): PTMTSettings[K];
    get(key: string): any;
    get(key: string): any {
        const store = extension_settings.PTMT as Record<string, any> | undefined;
        if (store && Object.prototype.hasOwnProperty.call(store, key)) return store[key];
        return (SettingsManager.defaultSettings as unknown as Record<string, any>)[key];
    }

    getMapping(sourceId: string | null | undefined): Partial<PanelMapping> {
        if (!sourceId) return {};
        const lookupId = sourceId.startsWith('id:') ? sourceId.substring(3) : sourceId.startsWith('class:') ? sourceId.substring(6) : sourceId;
        return (this.get('panelMappings') || []).find(m => m.id === lookupId || m.id === sourceId) || {};
    }

    async update(newSettings: Partial<PTMTSettings> & Record<string, any>, force = false): Promise<void> {
        if (!extension_settings.PTMT) this.initializeSettings();
        const changedKeys: string[] = [];
        for (const key in newSettings) {
            if (Object.prototype.hasOwnProperty.call(SettingsManager.defaultSettings, key)) {
                const value = newSettings[key];
                if ((value === null || typeof value !== 'object') && Object.is(this.get(key), value)) continue;
                (extension_settings.PTMT as Record<string, any>)[key] = value;
                changedKeys.push(key);
            } else {
                console.warn(`[PTMT] update() ignored unknown setting key: "${key}"`);
            }
        }
        if (changedKeys.length > 0) {
            await this.save(force);
            const isLayoutSave = changedKeys.some(k => k === 'savedLayoutDesktop' || k === 'savedLayoutMobile');
            if (!isLayoutSave) {
                window.dispatchEvent(new CustomEvent('ptmt:settingsChanged', { detail: { changed: changedKeys, allSettings: extension_settings.PTMT } }));
            }
        }
    }

    async save(force = false): Promise<void> {
        if (force) await saveSettings();
        else saveSettingsDebounced();
    }

    async reset(full = false): Promise<void> {
        if (!extension_settings.PTMT) this.initializeSettings();
        if (full) {
            extension_settings.PTMT = structuredClone(SettingsManager.defaultSettings);
        } else {
            const store = extension_settings.PTMT!;
            store.savedLayoutDesktop = null;
            store.savedLayoutMobile = null;
            if (store.defaultLayout) delete store.defaultLayout;
            if (store.mobileLayout) delete store.mobileLayout;
            if (store.panelMappings) delete store.panelMappings;
        }
        await this.save(true);
    }

    async cleanup(): Promise<void> {
        delete extension_settings.PTMT;
        await this.save(true);
    }
}

export const settings = new SettingsManager();
