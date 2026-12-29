import { el } from '../core/utils.js';
import { EVENTS } from '../core/constants.js';
import { SettingsManager } from '../core/settings.js';
import { moveBg1ToSheld, moveBg1BackToPtmtMain } from '../integrations/misc-helpers.js';
import { GradientEditor } from '../colorizer/gradient-editor.js';
import { applyColumnVisibility } from '../layout/layout.js';
import type { LayoutManager } from './LayoutManager.js';
import type { PTMTSettings, SettingsChangedEventDetail, TabStripMode } from '../core/types.js';

interface GradientRowElement extends HTMLDivElement {
    ptmtGradientEditor?: GradientEditor;
}

export function createSettingsPanel(manager: LayoutManager): HTMLDivElement {
    const { settings, appApi } = manager;
    const panel = el('div', { className: 'ptmt-settings-panel' });
    manager.rootElement = panel;
    const settingCheckboxes = new Map<string, HTMLInputElement>();

    const topSection = el('div', { className: 'ptmt-settings-top-section' });
    const globalSettings = el('fieldset', { className: 'ptmt-settings-fieldset ptmt-layout-settings' }, el('legend', {}, '全域版面'));
    const globalGrid = el('div', { className: 'ptmt-settings-grid' });
    globalSettings.appendChild(globalGrid);

    const createSettingCheckbox = (labelText: string, settingKey: keyof PTMTSettings): HTMLDivElement => {
        const id = `ptmt-global-${settingKey}`;
        const wrapper = el('div', { className: 'ptmt-setting-row ptmt-setting-toggle' });
        const checkbox = el('input', { type: 'checkbox', id, checked: settings.get(settingKey) });
        const label = el('label', { for: id }, labelText);

        checkbox.addEventListener('change', (e) => {
            const target = e.target as HTMLInputElement;
            if (target.checked === false) {
                const colName = settingKey === 'showLeftPane' ? 'left' : (settingKey === 'showRightPane' ? 'right' : null);
                if (colName) {
                    const refs = appApi._refs();
                    const colEl = refs[`${colName}Body`];
                    if (colEl && colEl.querySelector('[data-source-id="ptmt-settings-wrapper-content"]')) {
                        alert('無法隱藏此欄位，因為它包含「版面設定」分頁。請先將該分頁移動至其他欄位。');
                        target.checked = true;
                        return;
                    }
                }
            }

            // Special handling for moveBg1ToSheld
            if (settingKey === 'moveBg1ToSheld') {
                if (target.checked) {
                    moveBg1ToSheld();
                } else {
                    moveBg1BackToPtmtMain();
                }
            }

            settings.update({ [settingKey]: target.checked });
            if (settingKey === 'showLeftPane' || settingKey === 'showRightPane') {
                applyColumnVisibility();
                window.dispatchEvent(new CustomEvent(EVENTS.LAYOUT_CHANGED, { detail: { reason: 'columnVisibilityChanged' } }));
            }
        });

        wrapper.append(checkbox, label);
        settingCheckboxes.set(settingKey, checkbox);
        return wrapper;
    };

    // Avatar size dialog
    const openAvatarDialog = (): void => {
        const existing = document.getElementById('ptmt-avatar-settings-dialog');
        if (existing) { existing.remove(); return; }

        const createDimensionInput = (_label: string, key: keyof PTMTSettings): HTMLInputElement => {
            const inp = el('input', {
                type: 'text',
                value: settings.get(key),
                className: 'text_pole textarea_compact ptmt-vs-avatar-input',
                title: '有效的 CSS 單位：px、vh、vw、%、em、rem、vmin、vmax',
            });
            const validateCss = (val: string): boolean => /^-?\d*\.?\d+\s*(?:px|vh|vw|%|em|rem|vmin|vmax)$/i.test(val.trim());

            const updateUI = (val: string): void => {
                if (validateCss(val)) {
                    inp.style.borderColor = '';
                    settings.update({ [key]: val.trim().toLowerCase() });
                } else {
                    inp.style.setProperty('border-color', 'red', 'important');
                }
            };

            inp.addEventListener('input', (e) => updateUI((e.target as HTMLInputElement).value));
            return inp;
        };

        const createFactorInput = (_label: string, key: keyof PTMTSettings): HTMLInputElement => {
            const inp = el('input', {
                type: 'number',
                value: settings.get(key),
                step: '0.1',
                min: '0.1',
                max: '5',
                className: 'text_pole textarea_compact ptmt-vs-avatar-input',
                title: '縮放倍率（0.1 – 5）',
            });

            inp.addEventListener('change', (e) => {
                const val = parseFloat((e.target as HTMLInputElement).value);
                if (val >= 0.1 && val <= 5) {
                    inp.style.borderColor = '';
                    settings.update({ [key]: val.toString() });
                } else {
                    inp.style.setProperty('border-color', 'red', 'important');
                }
            });
            return inp;
        };

        const createField = (labelText: string, input: Node): HTMLDivElement => {
            return el('div', { className: 'ptmt-vs-avatar-field' },
                el('label', { className: 'ptmt-vs-avatar-label' }, labelText),
                input,
            );
        };

        // Dialog content sections
        const chatSection = el('div', { className: 'ptmt-vs-section' },
            el('h4', { className: 'ptmt-vs-section-title' },
                el('i', { className: 'fa-solid fa-images ptmt-small-icon' }),
                '聊天訊息（大頭像模式）',
            ),
            createField('基準高度', createDimensionInput('基準高度', 'avatarBaseHeight')),
            createField('基準寬度', createDimensionInput('基準寬度', 'avatarBaseWidth')),
            createField('寬度倍率', createFactorInput('寬度倍率', 'avatarScaleWidth')),
            createField('高度倍率', createFactorInput('高度倍率', 'avatarScaleHeight')),
        );

        const normalSection = el('div', { className: 'ptmt-vs-section' },
            el('h4', { className: 'ptmt-vs-section-title' },
                el('i', { className: 'fa-solid fa-comments ptmt-small-icon' }),
                '聊天訊息（一般模式）',
            ),
            createField('頭像大小', createDimensionInput('頭像大小', 'normalAvatarSize')),
        );

        const charListSection = el('div', { className: 'ptmt-vs-section' },
            el('h4', { className: 'ptmt-vs-section-title' },
                el('i', { className: 'fa-solid fa-people-group ptmt-small-icon' }),
                '角色列表',
            ),
            createField('頭像寬度', createDimensionInput('頭像寬度', 'charListAvatarWidth')),
            createField('頭像高度', createDimensionInput('頭像高度', 'charListAvatarHeight')),
            createField('縮放倍率', createFactorInput('縮放倍率', 'charListAvatarScale')),
        );

        const resetBtn = el('button', {
            className: 'ptmt-vs-button secondary',
            type: 'button',
        },
        el('i', { className: 'fa-solid fa-rotate-right ptmt-small-icon' }),
        '全部重設',
        );

        const closeBtn = el('button', {
            className: 'ptmt-vs-button primary',
            type: 'button',
        },
        el('i', { className: 'fa-solid fa-check ptmt-small-icon' }),
        '關閉',
        );

        const footer = el('div', { className: 'ptmt-vs-footer' }, resetBtn, closeBtn);

        const dialog = el('div', {
            id: 'ptmt-avatar-settings-dialog',
            className: 'ptmt-view-settings-dialog',
        },
        el('div', { className: 'ptmt-vs-content' },
            el('h3', { className: 'ptmt-vs-title' },
                el('i', { className: 'fa-solid fa-image ptmt-small-icon' }),
                '頭像尺寸設定',
            ),
            chatSection,
            normalSection,
            charListSection,
            footer,
        ),
        );

        closeBtn.addEventListener('click', () => dialog.remove());
        resetBtn.addEventListener('click', () => {
            const defaults = SettingsManager.defaultSettings;
            settings.update({
                avatarBaseHeight: defaults.avatarBaseHeight,
                avatarBaseWidth: defaults.avatarBaseWidth,
                normalAvatarSize: defaults.normalAvatarSize,
                avatarScaleWidth: defaults.avatarScaleWidth,
                avatarScaleHeight: defaults.avatarScaleHeight,
                charListAvatarWidth: defaults.charListAvatarWidth,
                charListAvatarHeight: defaults.charListAvatarHeight,
                charListAvatarScale: defaults.charListAvatarScale,
            });
            dialog.remove();
            openAvatarDialog(); // Reopen to show reset values
        });

        document.body.appendChild(dialog);
    };

    const avatarDialogBtn = el('button', {
        className: 'menu_button interactable ptmt-button-compact',
    }, '頭像尺寸');
    avatarDialogBtn.addEventListener('click', openAvatarDialog);

    // Background color picker (fallback matches defaultSettings.bodyBgColor)
    const bodyBgColorValue = settings.get('bodyBgColor') || 'rgb(29, 29, 29)';

    // Ensure toolcool-color-picker script is loaded
    if (typeof customElements !== 'undefined' && !customElements.get('toolcool-color-picker')) {
        const script = document.createElement('script');
        script.src = '/lib/toolcool-color-picker.js';
        document.head.appendChild(script);
    }

    const bgColorPicker = el('toolcool-color-picker', {
        'popup-position': 'left',
        'button-width': '60px',
        'button-height': '32px',
    });
    bgColorPicker.setAttribute('color', bodyBgColorValue);

    bgColorPicker.addEventListener('change', (evt: Event) => {
        const detail = (evt as CustomEvent<{ hex8?: string; hex?: string }>).detail;
        const newColor = detail?.hex8 || detail?.hex || bodyBgColorValue;
        settings.update({ bodyBgColor: newColor });
        // Update CSS variable in real-time
        document.documentElement.style.setProperty('--ptmt-body-bg-color', newColor);
    });

    // Apply color on initialization
    document.documentElement.style.setProperty('--ptmt-body-bg-color', bodyBgColorValue);

    const bgColorContainer = el('div',
        {
            className: 'ptmt-setting-row ptmt-full-width-container',
            style: {
                display: settings.get('moveBg1ToSheld') ? 'flex' : 'none',
            },
        },
        bgColorPicker,
        el('label', { className: 'ptmt-bg-color-label' }, '背景顏色'),
    );

    // Create moveBg1ToSheld checkbox separately to control bgColorContainer visibility
    const moveBg1Checkbox = createSettingCheckbox('將背景圖移至聊天室下方', 'moveBg1ToSheld');
    const moveBg1Input = moveBg1Checkbox.querySelector<HTMLInputElement>('input')!;

    // Add listener to control bgColorContainer visibility
    moveBg1Input.addEventListener('change', (e) => {
        bgColorContainer.style.display = (e.target as HTMLInputElement).checked ? 'flex' : 'none';
    });

    // Tab Strip Mode dropdown (replaces old Auto-Hide checkbox)
    const tabStripModeRow = (() => {
        const id = 'ptmt-global-tabStripMode';
        const wrapper = el('div', { className: 'ptmt-setting-row ptmt-setting-field' });
        const select = el('select', { id, className: 'text_edit' });
        const modes: Record<TabStripMode, string> = { normal: '標準', 'auto-hide': '自動隱藏', shy: '精簡隱藏' };
        Object.entries(modes).forEach(([value, label]) => {
            const opt = el('option', { value, selected: settings.get('tabStripMode') === value }, label);
            select.appendChild(opt);
        });
        // Fall back: if legacy tabStripAutoHide is true and tabStripMode is 'normal', show auto-hide
        if (settings.get('tabStripAutoHide') && settings.get('tabStripMode') === 'normal') {
            select.value = 'auto-hide';
        }
        select.addEventListener('change', (e) => {
            settings.update({ tabStripMode: (e.target as HTMLSelectElement).value as TabStripMode });
        });
        const label = el('label', { for: id }, '分頁列模式');
        wrapper.append(label, select);
        return wrapper;
    })();

    globalGrid.append(
        createSettingCheckbox('啟用訊息導覽軌', 'messageRailEnabled'),
        createSettingCheckbox('自動開啟中欄第一個分頁', 'autoOpenFirstCenterTab'),
        createSettingCheckbox('顯示上下文用量狀態列', 'showContextStatusBar'),
        createSettingCheckbox('顯示世界書狀態列', 'showWorldInfoStatusBar'),
        createSettingCheckbox('同步角色頭像與表情', 'enableAvatarExpressionSync'),
        createSettingCheckbox('調整大小時隱藏內容（Chrome 最佳化）', 'hideContentWhileResizing'),
        createSettingCheckbox('反轉分頁方向（靠右／靠下）', 'tabAlignEnd'),
        createSettingCheckbox('顯示「所有分頁」按鈕', 'showTabListButton'),
        createSettingCheckbox('顯示「最大化」按鈕', 'showMaximizeButton'),
        createSettingCheckbox('顯示「分離拖曳點」', 'showUndockHandle'),
    );

    // ─── Global Style Fieldset ──────────────────────────────────────────
    const overridesFieldset = el('fieldset', { className: 'ptmt-settings-fieldset ptmt-style-settings' }, el('legend', {}, '全域樣式'));
    const overridesGrid = el('div', { className: 'ptmt-settings-grid' });
    overridesFieldset.appendChild(overridesGrid);

    const overridesCheckboxForFieldset = createSettingCheckbox('啟用 CSS 樣式覆蓋', 'enableOverride1');
    overridesCheckboxForFieldset.style.gridColumn = 'span 1';

    const avatarRowForFieldset = el('div', {
        className: 'ptmt-setting-row ptmt-setting-sub-item ptmt-avatar-row',
    },
    el('label', { className: 'ptmt-avatar-label' }, '頭像尺寸：'),
    avatarDialogBtn,
    );
    avatarRowForFieldset.style.display = settings.get('enableOverride1') ? 'flex' : 'none';

    const autoContrastCheckboxForFieldset = createSettingCheckbox('自動調整文字對比色', 'enableAutoContrast');
    autoContrastCheckboxForFieldset.classList.add('ptmt-setting-sub-item');
    autoContrastCheckboxForFieldset.style.opacity = settings.get('enableOverride1') ? '1' : '0.5';
    autoContrastCheckboxForFieldset.style.pointerEvents = settings.get('enableOverride1') ? 'auto' : 'none';
    autoContrastCheckboxForFieldset.style.display = settings.get('enableOverride1') ? 'flex' : 'none';

    const overridesCheckboxInputForFieldset = overridesCheckboxForFieldset.querySelector<HTMLInputElement>('input')!;
    const syncFieldsetVisibility = (enabled: boolean): void => {
        avatarRowForFieldset.style.display = enabled ? 'flex' : 'none';
        autoContrastCheckboxForFieldset.style.display = enabled ? 'flex' : 'none';
        autoContrastCheckboxForFieldset.style.opacity = enabled ? '1' : '0.5';
        autoContrastCheckboxForFieldset.style.pointerEvents = enabled ? 'auto' : 'none';
    };
    overridesCheckboxInputForFieldset.addEventListener('change', (e) => syncFieldsetVisibility((e.target as HTMLInputElement).checked));

    const animCheckbox = createSettingCheckbox('啟用動畫效果', 'enableAnimations');
    const shadowCheckbox = createSettingCheckbox('啟用陰影效果', 'enableShadows');

    // ─── UI Theme Selector ───────────────────────────────────────────────────────
    const themeSelector = el('select', {
        id: 'ptmt-ui-theme-selector',
        className: 'text_edit',
    });

    const themes = SettingsManager.getAvailableThemes?.() || [];
    const defaultTheme = SettingsManager.themes ? Object.keys(SettingsManager.themes)[0] : 'sharp';
    const currentTheme = settings.get('uiTheme') || defaultTheme;

    themes.forEach(theme => {
        const opt = el('option', {
            value: theme.id,
            selected: theme.id === currentTheme,
        }, `${theme.name} ${theme.description}`);
        themeSelector.appendChild(opt);
    });

    themeSelector.addEventListener('change', (e) => {
        const themeName = (e.target as HTMLSelectElement).value;
        settings.update({ uiTheme: themeName });
        SettingsManager.applyTheme(themeName);
    });

    const themeSelectorRow = el('div', { className: 'ptmt-setting-row ptmt-setting-field' },
        el('label', { for: 'ptmt-ui-theme-selector' }, '介面主題'),
        themeSelector,
    );

    // Final assembly of the Global Style section
    const refreshStyleGrid = (): void => {
        overridesGrid.innerHTML = '';
        overridesGrid.append(
            themeSelectorRow,
            tabStripModeRow,
            animCheckbox,
            shadowCheckbox,
            createSettingCheckbox('僅顯示圖示', 'showIconsOnly'),
            moveBg1Checkbox,
            createSettingCheckbox('使用背景圖作為瀏覽器色調', 'enableBrowserBackgroundTint'),
            bgColorContainer,
            overridesCheckboxForFieldset,
            avatarRowForFieldset,
            autoContrastCheckboxForFieldset,
        );
    };
    refreshStyleGrid();

    const isMobile = settings.get('isMobile');
    const mobileToggleBtn = el('button', {
        class: 'menu_button menu_button_icon interactable ptmt-mobile-button ptmt-grid-span-1',
        title: isMobile ? '切換為桌面版面（將重新整理頁面）' : '切換為行動版面（將重新整理頁面）',
        tabindex: '0',
        role: 'button',
    }, isMobile ? '切換為桌面版面' : '切換為行動版面');

    mobileToggleBtn.addEventListener('click', () => appApi.toggleMobileMode());

    const resetBtn = el('button', {
        class: 'menu_button menu_button_icon interactable ptmt-reset-button ptmt-grid-span-1',
        title: '重設所有版面設定並重新載入介面',
        tabindex: '0',
        role: 'button',
    }, '重設版面為預設值');

    resetBtn.addEventListener('click', () => appApi.resetLayout());

    const resetShortcutInfo = el('div', { className: 'ptmt-setting-notice ptmt-grid-span-1' },
        el('i', { className: 'fa-solid fa-keyboard ptmt-small-icon' }),
        '快捷鍵：Alt+Shift+R — 將版面重設為預設值。',
    );

    globalSettings.append(
        el('div', { className: 'ptmt-settings-actions' }, mobileToggleBtn, resetBtn),
        resetShortcutInfo,
    );

    const colorizerSettings = createDialogueColorizerSettings(settings);
    topSection.append(globalSettings, overridesFieldset, colorizerSettings);
    panel.append(topSection);

    manager.renderUnifiedEditor();

    const disclaimerContainer = el('div', { className: 'ptmt-disclaimer-container' },
        el('span', { className: 'ptmt-disclaimer-icon' }, '⚠️'),
        el('div', { className: 'ptmt-disclaimer-content' },
            el('strong', {}, '注意事項：'),
            el('p', {}, '為確保相容性，版面系統進行重大更新後，您的自訂版面可能會自動重設。'),
            el('p', {}, '若您安裝了支援的擴充功能卻未出現其分頁，可能需要重設版面才會加入。'),
            el('p', {}, '「待載入分頁」列出可供欄位使用、但目前尚未在作用中版面出現的擴充功能或面板。'),
            el('p', {}, '如需新增其他擴充功能的分頁整合，可至原作者的 Discord 提出建議。'),
        ),
    );
    panel.appendChild(disclaimerContainer);

    const supportLinksContainer = el('div', { className: 'ptmt-support-footer' }, '意見回饋與支援');
    const linksWrapper = el('div', { className: 'ptmt-support-links' });
    const discordLink = el('a', { href: 'https://discord.gg/2tJcWeMjFQ', target: '_blank', rel: 'noopener noreferrer', className: 'ptmt-support-link' }, "Discord（IceFog's AI Brew Bar）");
    const patreonLink = el('a', { href: 'https://www.paypal.com/ncp/payment/ABWFG6Y3SRGE6', target: '_blank', rel: 'noopener noreferrer', className: 'ptmt-support-link' }, el('i', { className: 'fa-solid fa-piggy-bank' }), ' 贊助原作者（PayPal）');

    // GitHub Star Badge (Shields.io) - Reliable & no script needed
    const githubLink = el('a', {
        href: 'https://github.com/IceFog72/SillyTavern-ProbablyTooManyTabs',
        target: '_blank',
        rel: 'noopener noreferrer',
        style: 'display: inline-flex; align-items: center;',
    },
    el('img', {
        src: 'https://img.shields.io/github/stars/IceFog72/SillyTavern-ProbablyTooManyTabs?style=social',
        alt: 'GitHub stars',
        style: 'height: 20px;',
    }),
    );

    linksWrapper.append(discordLink, patreonLink, githubLink);
    supportLinksContainer.appendChild(linksWrapper);
    panel.appendChild(supportLinksContainer);

    if (manager._layoutChangeHandler) {
        window.removeEventListener(EVENTS.LAYOUT_CHANGED, manager._layoutChangeHandler);
    }
    manager._layoutChangeHandler = () => manager.scheduleEditorRender();
    manager.editorVisibilityObserver?.disconnect();
    manager.editorVisibilityObserver = new ResizeObserver(() => {
        if (manager.editorDirty && panel.getClientRects().length) manager.scheduleEditorRender();
    });
    manager.editorVisibilityObserver.observe(panel);
    window.addEventListener(EVENTS.LAYOUT_CHANGED, manager._layoutChangeHandler);

    if (manager._settingsCheckboxSyncHandler) {
        window.removeEventListener(EVENTS.SETTINGS_CHANGED, manager._settingsCheckboxSyncHandler);
    }
    manager._settingsCheckboxSyncHandler = (event: Event) => {
        const changed = (event as CustomEvent<SettingsChangedEventDetail>).detail?.changed || [];
        changed.forEach(key => {
            const checkbox = settingCheckboxes.get(key);
            if (checkbox) checkbox.checked = !!settings.get(key);
        });
    };
    window.addEventListener(EVENTS.SETTINGS_CHANGED, manager._settingsCheckboxSyncHandler);

    return panel;
}

export function createDialogueColorizerSettings(settings: SettingsManager): HTMLFieldSetElement {
    const row = (children: HTMLElement[], extra: Record<string, any> = {}): HTMLDivElement =>
        el('div', { className: `ptmt-setting-row${children.some(child => child.tagName === 'SELECT') ? ' ptmt-setting-field' : ''}`, ...extra }, ...children);

    const lbl = (text: string, forId?: string): HTMLLabelElement => el('label', forId ? { for: forId } : {}, text);

    const checkbox = (id: string, key: keyof PTMTSettings): HTMLInputElement => {
        const inp = el('input', { type: 'checkbox', id, checked: settings.get(key) });
        inp.addEventListener('change', e => settings.update({ [key]: (e.target as HTMLInputElement).checked }));
        return inp;
    };

    const dropdown = (
        id: string,
        key: keyof PTMTSettings,
        options: Array<{ value: string; label: string }>,
        { numeric = false } = {},
    ): HTMLSelectElement => {
        const sel = el('select', { id });
        const current = settings.get(key);
        options.forEach(o => sel.appendChild(el('option', { value: o.value, selected: String(current) === String(o.value) }, o.label)));
        sel.addEventListener('change', e => {
            const raw = (e.target as HTMLSelectElement).value;
            const value = numeric ? parseInt(raw, 10) : raw;
            settings.update({ [key]: value });
        });
        return sel;
    };

    const colorPicker = (id: string, key: keyof PTMTSettings): ToolCoolColorPickerElement => {
        const value = String(settings.get(key) || '');

        // Ensure toolcool-color-picker is loaded
        if (typeof customElements !== 'undefined' && !customElements.get('toolcool-color-picker')) {
            const script = document.createElement('script');
            script.src = '/lib/toolcool-color-picker.js';
            document.head.appendChild(script);
        }

        // Create toolcool-color-picker with base attributes
        const pickerElement = el('toolcool-color-picker', {
            id,
            'popup-position': 'left',
            'button-width': '40px',
            'button-height': '32px',
        });

        // Explicitly set color attribute for proper initialization
        pickerElement.setAttribute('color', value);

        // Update settings when color changes (use hex8 to preserve alpha)
        pickerElement.addEventListener('change', (e: Event) => {
            const detail = (e as CustomEvent<{ hex8?: string; hex?: string }>).detail;
            const newColor = detail?.hex8 || detail?.hex || value;
            settings.update({ [key]: newColor });
        });

        return pickerElement;
    };

    const bubbleModeOptions = [
        { value: 'avatar_light', label: '頭像淺色' },
        { value: 'avatar_dark', label: '頭像深色' },
        { value: 'static_color', label: '固定色' },
        { value: 'gradient', label: '漸層' },
    ];

    const targetOptions = [
        { value: '1', label: '僅引號對話文字' },
        { value: '2', label: '僅對話氣泡' },
        { value: '3', label: '兩者皆套用' },
    ];

    const sourceOptions = [
        { value: 'avatar_vibrant', label: '頭像鮮豔色' },
        { value: 'static_color', label: '固定顏色' },
    ];

    const container = el('fieldset', { className: 'ptmt-settings-fieldset ptmt-colorizer-settings' }, el('legend', {}, '對話上色器'));
    const grid = el('div', { className: 'ptmt-settings-grid' });
    container.appendChild(grid);

    const enableInput = checkbox('ptmt-col-enable', 'enableDialogueColorizer');
    const wipeBtn = el('button', {
        className: 'menu_button ptmt-colorizer-reset',
        type: 'button',
        title: '重設全域與個別角色／人設的上色器設定',
        textContent: '重設上色器',
    });
    wipeBtn.addEventListener('click', async () => {
        if (!confirm('這將重設所有「對話上色器」設定，包含個別角色與個別人設的自訂覆蓋。確定要繼續嗎？')) return;
        const defaults = SettingsManager.defaultSettings;
        const resetSettings = Object.fromEntries(
            Object.entries(defaults).filter(([key]) =>
                key === 'enableDialogueColorizer' ||
                key.startsWith('dialogueColorizer') ||
                key.startsWith('charCustomColorizer') ||
                key.startsWith('personaCustomColorizer'),
            ),
        );
        await settings.update(resetSettings, true);
        resetVisibleControls();
        window.dispatchEvent(new CustomEvent('ptmt:colorizer:refresh', { detail: { fullRefresh: true } }));
    });
    grid.appendChild(row([
        enableInput,
        lbl('啟用對話上色器', 'ptmt-col-enable'),
        wipeBtn,
    ], { className: 'ptmt-setting-row ptmt-grid-full ptmt-colorizer-enable-row' }));

    const opacityControl = (id: string, key: 'dialogueColorizerBubbleOpacityBot' | 'dialogueColorizerBubbleOpacityUser', labelText: string): HTMLDivElement => {
        const value = settings.get(key) ?? 0.1;
        const valueLabel = el('span', { className: 'ptmt-opacity-value' }, `${Math.round(value * 100)}%`);
        const slider = el('input', {
            id,
            type: 'range',
            min: '0',
            max: '1',
            step: '0.01',
            value,
            className: 'ptmt-opacity-slider',
        });
        slider.addEventListener('input', () => {
            const val = parseFloat(slider.value);
            valueLabel.textContent = `${Math.round(val * 100)}%`;
            settings.update({ [key]: val });
        });
        return row([lbl(labelText, id), slider, valueLabel], { className: 'ptmt-setting-row ptmt-setting-range' });
    };

    const gradientControl = ({
        prefix,
        stopsKey,
        angleKey,
        modeSelect,
    }: {
        prefix: string;
        stopsKey: 'dialogueColorizerBubbleGradientStops' | 'dialogueColorizerPersonaBubbleGradientStops';
        angleKey: 'dialogueColorizerBubbleGradientAngle' | 'dialogueColorizerPersonaBubbleGradientAngle';
        modeSelect: HTMLSelectElement;
    }): GradientRowElement => {
        const gradientRow = el('div', { className: 'ptmt-setting-row ptmt-gradient-row', style: 'display: none; flex-direction: column;' }) as GradientRowElement;
        const gradientEditor = new GradientEditor({
            stops: settings.get(stopsKey) ?? [],
            angle: settings.get(angleKey) ?? 225,
            showAngle: true,
            showReset: false,
            showPalette: false,
            showTrack: false,
            onChange: ({ stops, angle }) => settings.update({ [stopsKey]: stops, [angleKey]: angle }),
            onReset: () => {
                settings.update({ [stopsKey]: [], [angleKey]: 225 });
                gradientEditor.stops = [];
                gradientEditor.angle = 225;
            },
        });
        gradientEditor.mount(gradientRow);
        const angleId = `ptmt-col-${prefix}-gradient-angle`;
        const sliderEl = gradientRow.querySelector('.ptmt-ge-angle-slider');
        if (sliderEl) sliderEl.id = angleId;
        gradientRow.querySelector('.ptmt-ge-controls')?.prepend(lbl('漸層角度', angleId));

        const sync = (): void => {
            gradientRow.style.display = modeSelect.value === 'gradient' ? 'flex' : 'none';
        };
        modeSelect.addEventListener('change', sync);
        sync();
        gradientRow.dataset.gradientFor = prefix;
        gradientRow.ptmtGradientEditor = gradientEditor;
        return gradientRow;
    };

    const charSection = el('fieldset', { className: 'ptmt-colorizer-subsection' }, el('legend', {}, '角色'));
    const charTarget = dropdown('ptmt-col-char-target', 'dialogueColorizerColorizeTarget', targetOptions, { numeric: true });
    const charDialogSrc = row([lbl('對話顏色來源', 'ptmt-col-charsrc'), dropdown('ptmt-col-charsrc', 'dialogueColorizerSource', sourceOptions)]);
    const charDialogStatic = row([colorPicker('ptmt-col-charstaticcolor', 'dialogueColorizerStaticColor'), lbl('對話固定顏色', 'ptmt-col-charstaticcolor')]);
    const charBubbleMode = dropdown('ptmt-col-charbubblemode', 'dialogueColorizerBubbleMode', bubbleModeOptions);
    const charGradient = gradientControl({
        prefix: 'characters',
        stopsKey: 'dialogueColorizerBubbleGradientStops',
        angleKey: 'dialogueColorizerBubbleGradientAngle',
        modeSelect: charBubbleMode,
    });
    const charBubbleStatic = row([
        el('div', { className: 'ptmt-color-picker-pair' },
            colorPicker('ptmt-col-charbubblestatic1', 'dialogueColorizerBubbleStaticColor1'),
            colorPicker('ptmt-col-charbubblestatic2', 'dialogueColorizerBubbleStaticColor2'),
        ),
        lbl('氣泡固定顏色', 'ptmt-col-charbubblestatic'),
    ]);

    const charDialogSelect = charDialogSrc.querySelector<HTMLSelectElement>('select')!;
    const syncCharVis = (): void => {
        charDialogStatic.style.display = charDialogSelect.value === 'static_color' ? 'flex' : 'none';
        charBubbleStatic.style.display = charBubbleMode.value === 'static_color' ? 'flex' : 'none';
    };
    charDialogSelect.addEventListener('change', syncCharVis);
    charBubbleMode.addEventListener('change', syncCharVis);
    syncCharVis();
    const charOpacity = opacityControl('ptmt-bubble-opacity-bot', 'dialogueColorizerBubbleOpacityBot', '氣泡不透明度');
    charSection.append(
        row([lbl('上色目標', 'ptmt-col-char-target'), charTarget]),
        charDialogSrc,
        charDialogStatic,
        row([lbl('氣泡顏色模式', 'ptmt-col-charbubblemode'), charBubbleMode]),
        charGradient,
        charBubbleStatic,
        charOpacity,
    );
    grid.appendChild(charSection);

    const personaSection = el('fieldset', { className: 'ptmt-colorizer-subsection' }, el('legend', {}, '人設（使用者）'));
    const personaTarget = dropdown('ptmt-col-persona-target', 'dialogueColorizerPersonaColorizeTarget', targetOptions, { numeric: true });
    const personaDialogSrc = row([lbl('對話顏色來源', 'ptmt-col-personasrc'), dropdown('ptmt-col-personasrc', 'dialogueColorizerPersonaSource', sourceOptions)]);
    const personaDialogStatic = row([colorPicker('ptmt-col-personastaticcolor', 'dialogueColorizerPersonaStaticColor'), lbl('對話固定顏色', 'ptmt-col-personastaticcolor')]);
    const personaBubbleMode = dropdown('ptmt-col-personabubblemode', 'dialogueColorizerPersonaBubbleMode', bubbleModeOptions);
    const personaGradient = gradientControl({
        prefix: 'personas',
        stopsKey: 'dialogueColorizerPersonaBubbleGradientStops',
        angleKey: 'dialogueColorizerPersonaBubbleGradientAngle',
        modeSelect: personaBubbleMode,
    });
    const personaBubbleStatic = row([
        el('div', { className: 'ptmt-color-picker-pair' },
            colorPicker('ptmt-col-personabubblestatic1', 'dialogueColorizerPersonaBubbleStaticColor1'),
            colorPicker('ptmt-col-personabubblestatic2', 'dialogueColorizerPersonaBubbleStaticColor2'),
        ),
        lbl('氣泡固定顏色', 'ptmt-col-personabubblestatic'),
    ]);

    const personaDialogSelect = personaDialogSrc.querySelector<HTMLSelectElement>('select')!;
    const syncPersonaVis = (): void => {
        personaDialogStatic.style.display = personaDialogSelect.value === 'static_color' ? 'flex' : 'none';
        personaBubbleStatic.style.display = personaBubbleMode.value === 'static_color' ? 'flex' : 'none';
    };
    personaDialogSelect.addEventListener('change', syncPersonaVis);
    personaBubbleMode.addEventListener('change', syncPersonaVis);
    syncPersonaVis();
    const personaOpacity = opacityControl('ptmt-bubble-opacity-user', 'dialogueColorizerBubbleOpacityUser', '氣泡不透明度');
    personaSection.append(
        row([lbl('上色目標', 'ptmt-col-persona-target'), personaTarget]),
        personaDialogSrc,
        personaDialogStatic,
        row([lbl('氣泡顏色模式', 'ptmt-col-personabubblemode'), personaBubbleMode]),
        personaGradient,
        personaBubbleStatic,
        personaOpacity,
    );
    grid.appendChild(personaSection);

    const resetVisibleControls = (): void => {
        const defaults = SettingsManager.defaultSettings;
        const setPicker = (id: string, key: keyof PTMTSettings): void =>
            document.getElementById(id)?.setAttribute('color', String(defaults[key]));
        const setOpacity = (opacityRow: HTMLDivElement, key: 'dialogueColorizerBubbleOpacityBot' | 'dialogueColorizerBubbleOpacityUser'): void => {
            const slider = opacityRow.querySelector<HTMLInputElement>('.ptmt-opacity-slider');
            const valueLabel = opacityRow.querySelector('.ptmt-opacity-value');
            const value = defaults[key];
            if (slider) slider.value = String(value);
            if (valueLabel) valueLabel.textContent = `${Math.round(value * 100)}%`;
        };
        const setGradient = (
            gradientRow: GradientRowElement,
            stopsKey: 'dialogueColorizerBubbleGradientStops' | 'dialogueColorizerPersonaBubbleGradientStops',
            angleKey: 'dialogueColorizerBubbleGradientAngle' | 'dialogueColorizerPersonaBubbleGradientAngle',
        ): void => {
            const editor = gradientRow.ptmtGradientEditor;
            if (!editor) return;
            editor.stops = defaults[stopsKey];
            editor.angle = defaults[angleKey];
        };

        enableInput.checked = defaults.enableDialogueColorizer;
        charTarget.value = String(defaults.dialogueColorizerColorizeTarget);
        charDialogSelect.value = defaults.dialogueColorizerSource;
        charBubbleMode.value = defaults.dialogueColorizerBubbleMode;
        setPicker('ptmt-col-charstaticcolor', 'dialogueColorizerStaticColor');
        setPicker('ptmt-col-charbubblestatic1', 'dialogueColorizerBubbleStaticColor1');
        setPicker('ptmt-col-charbubblestatic2', 'dialogueColorizerBubbleStaticColor2');
        setGradient(charGradient, 'dialogueColorizerBubbleGradientStops', 'dialogueColorizerBubbleGradientAngle');
        setOpacity(charOpacity, 'dialogueColorizerBubbleOpacityBot');

        personaTarget.value = String(defaults.dialogueColorizerPersonaColorizeTarget);
        personaDialogSelect.value = defaults.dialogueColorizerPersonaSource;
        personaBubbleMode.value = defaults.dialogueColorizerPersonaBubbleMode;
        setPicker('ptmt-col-personastaticcolor', 'dialogueColorizerPersonaStaticColor');
        setPicker('ptmt-col-personabubblestatic1', 'dialogueColorizerPersonaBubbleStaticColor1');
        setPicker('ptmt-col-personabubblestatic2', 'dialogueColorizerPersonaBubbleStaticColor2');
        setGradient(personaGradient, 'dialogueColorizerPersonaBubbleGradientStops', 'dialogueColorizerPersonaBubbleGradientAngle');
        setOpacity(personaOpacity, 'dialogueColorizerBubbleOpacityUser');

        syncCharVis();
        syncPersonaVis();
        syncEnabledVisibility();
    };

    const syncEnabledVisibility = (): void => {
        const display = enableInput.checked ? '' : 'none';
        charSection.style.display = display;
        personaSection.style.display = display;
    };
    enableInput.addEventListener('change', syncEnabledVisibility);
    syncEnabledVisibility();

    return container;
}
