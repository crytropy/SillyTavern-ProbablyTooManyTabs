import { el, createIconElement, hexToRgba, readPaneViewSettings } from '../core/utils.js';
import { SELECTORS, EVENTS } from '../core/constants.js';
import type { LayoutManager } from './LayoutManager.js';
import type { ColumnName, GhostTab, HiddenTab } from '../core/types.js';

export function renderUnifiedEditor(manager: LayoutManager): void {
    if (!manager.rootElement) return;
    let editorRoot = manager.rootElement.querySelector<HTMLElement>(SELECTORS.UNIFIED_EDITOR);
    if (editorRoot) {
        editorRoot.innerHTML = '';
    } else {
        editorRoot = el('div', { id: SELECTORS.UNIFIED_EDITOR.substring(1) });
        manager.rootElement.appendChild(editorRoot);
    }

    const refs = manager.appApi._refs();
    const columns: Array<{ name: ColumnName; title: string; element: HTMLElement | null }> = [
        { name: 'left', title: '左欄', element: refs.leftBody },
        { name: 'center', title: '中欄', element: refs.centerBody },
        { name: 'right', title: '右欄', element: refs.rightBody },
    ];

    columns.forEach(col => {
        if (!col.element) return;
        const settingVal = col.name === 'left'
            ? manager.settings.get('showLeftPane')
            : col.name === 'right'
                ? manager.settings.get('showRightPane')
                : undefined;
        const isHidden = typeof settingVal === 'boolean' ? !settingVal : col.element.style.display === 'none';
        const isAlwaysVisible = col.name === 'left' || col.name === 'right';
        if (isAlwaysVisible || !isHidden) {
            editorRoot!.appendChild(renderColumn(manager, col.name, col.title, col.element, isHidden));
        }
    });

    editorRoot.appendChild(renderHiddenColumn(manager));
}

function renderColumn(manager: LayoutManager, name: ColumnName, title: string, element: HTMLElement, isHidden = false): HTMLFieldSetElement {
    const container = el('fieldset', {
        className: 'ptmt-editor-column',
        'data-column-name': name,
    });
    if (isHidden) {
        container.classList.add('ptmt-editor-column-hidden');
    }

    const legend = el('legend', { className: 'ptmt-editor-column-legend' });
    const titleSpan = el('span', {}, title + (isHidden ? '（已隱藏）' : ''));
    if (name === 'left' || name === 'right') {
        const settingKey = name === 'left' ? 'showLeftPane' : 'showRightPane';
        const toggleId = `ptmt-global-${settingKey}`;
        const checkbox = el('input', {
            type: 'checkbox',
            id: toggleId,
            className: 'ptmt-editor-column-toggle',
            checked: !isHidden,
            title: `顯示${title}`,
        });
        checkbox.addEventListener('change', (e) => {
            const target = e.target as HTMLInputElement;
            if (!target.checked && element.querySelector('[data-source-id="ptmt-settings-wrapper-content"]')) {
                alert('無法隱藏此欄位，因為它包含「版面設定」分頁。請先將該分頁移動至其他欄位。');
                target.checked = true;
                return;
            }
            container.classList.toggle('ptmt-editor-column-hidden', !target.checked);
            titleSpan.textContent = title + (target.checked ? '' : '（已隱藏）');
            manager.settings.update({ [settingKey]: target.checked });
            window.dispatchEvent(new CustomEvent(EVENTS.LAYOUT_CHANGED, { detail: { reason: 'columnVisibilityChanged' } }));
        });
        const label = el('label', { for: toggleId, className: 'ptmt-editor-column-legend-label' }, titleSpan);
        legend.append(checkbox, label);
    } else {
        legend.append(titleSpan);
    }
    container.appendChild(legend);

    const tree = renderTreeElement(manager, element.querySelector<HTMLElement>(`${SELECTORS.PANE}, ${SELECTORS.SPLIT}`));
    if (tree) container.appendChild(tree);
    else manager.attachDragListeners(container);

    const pendingContainer = el('div', { className: 'ptmt-editor-pending' });
    const pendingTitle = el('div', { className: 'ptmt-editor-title' }, el('span', { className: 'ptmt-editor-pending-title' }, '待載入分頁'));
    pendingContainer.appendChild(pendingTitle);

    const pendingTree = renderPendingTreeElement(manager, element.querySelector<HTMLElement>(`${SELECTORS.PANE}, ${SELECTORS.SPLIT}`), name);
    if (pendingTree) pendingContainer.appendChild(pendingTree);

    container.appendChild(pendingContainer);
    return container;
}

function renderTreeElement(manager: LayoutManager, element: HTMLElement | null): HTMLElement | null {
    if (!element || element.classList.contains(SELECTORS.RESIZER_V.substring(1))) return null;
    if (element.classList.contains(SELECTORS.SPLIT.substring(1))) return renderSplit(manager, element);
    if (element.classList.contains(SELECTORS.PANE.substring(1))) return renderPane(manager, element);
    return null;
}

function renderSplit(manager: LayoutManager, element: HTMLElement): HTMLDivElement {
    const container = el('div', { className: 'ptmt-editor-split' });
    const titleDiv = el('div', { className: 'ptmt-editor-title' });
    const titleSpan = el('span', {}, '分割容器');

    const ORIENTATIONS = ['auto', 'vertical', 'horizontal'] as const;
    const SIZINGS = ['split-reference', 'equal-distribution', 'proportional'] as const;

    const EXPANDED_META: Record<string, { icon: string; label: string }> = {
        auto: { icon: 'fa-expand', label: '展開方向：自動' },
        vertical: { icon: 'fa-arrows-up-down', label: '展開方向：垂直' },
        horizontal: { icon: 'fa-arrows-left-right', label: '展開方向：水平' },
    };
    const COLLAPSED_META: Record<string, { icon: string; label: string }> = {
        auto: { icon: 'fa-compress', label: '摺疊方向：自動' },
        vertical: { icon: 'fa-up-down', label: '摺疊方向：垂直' },
        horizontal: { icon: 'fa-left-right', label: '摺疊方向：水平' },
    };
    const SIZING_META: Record<string, { icon: string; label: string }> = {
        'split-reference': { icon: 'fa-table-columns', label: '尺寸策略：對半分割（50/50）' },
        'equal-distribution': { icon: 'fa-grip', label: '尺寸策略：平均分配' },
        proportional: { icon: 'fa-sliders', label: '尺寸策略：按比例分配' },
    };

    const iconsContainer = el('div', { className: 'ptmt-editor-pane-icons ptmt-editor-split-actions' });

    let expandedOrientation = element.dataset.orientationExpanded || element.dataset.naturalOrientation || 'auto';
    let collapsedOrientation = element.dataset.orientationCollapsed || 'auto';
    let sizingStrategy = element.dataset.sizingStrategy || manager.settings.get('dockingSizeStrategy') || 'split-reference';

    const createCycleBtn = (
        className: string,
        metaMap: Record<string, { icon: string; label: string }>,
        initialKey: string,
        onCycle: () => string,
    ): HTMLButtonElement => {
        const iconEl = el('span', { className: `fa-solid ${(metaMap[initialKey] || metaMap.auto || Object.values(metaMap)[0]).icon}` });
        const btn = el('button', {
            type: 'button',
            className: `ptmt-editor-split-btn ${className}`,
            title: `${(metaMap[initialKey] || Object.values(metaMap)[0]).label}（點擊切換）`,
        }, iconEl);
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const nextKey = onCycle();
            const meta = metaMap[nextKey] || Object.values(metaMap)[0];
            iconEl.className = `fa-solid ${meta.icon}`;
            btn.title = `${meta.label}（點擊切換）`;
        });
        return btn;
    };

    const expandedBtn = createCycleBtn('ptmt-split-expanded-btn', EXPANDED_META, expandedOrientation, () => {
        const idx = ORIENTATIONS.indexOf(expandedOrientation as typeof ORIENTATIONS[number]);
        expandedOrientation = ORIENTATIONS[(idx + 1) % ORIENTATIONS.length];
        element.dataset.orientationExpanded = expandedOrientation;
        if (expandedOrientation !== 'auto') element.dataset.naturalOrientation = expandedOrientation;
        manager.appApi.applySplitOrientation(element);
        window.dispatchEvent(new CustomEvent(EVENTS.LAYOUT_CHANGED, { detail: { reason: 'splitOrientationChanged' } }));
        return expandedOrientation;
    });

    const collapsedBtn = createCycleBtn('ptmt-split-collapsed-btn', COLLAPSED_META, collapsedOrientation, () => {
        const idx = ORIENTATIONS.indexOf(collapsedOrientation as typeof ORIENTATIONS[number]);
        collapsedOrientation = ORIENTATIONS[(idx + 1) % ORIENTATIONS.length];
        element.dataset.orientationCollapsed = collapsedOrientation;
        manager.appApi.updateSplitCollapsedState(element);
        window.dispatchEvent(new CustomEvent(EVENTS.LAYOUT_CHANGED, { detail: { reason: 'splitOrientationChanged' } }));
        return collapsedOrientation;
    });

    const sizingBtn = createCycleBtn('ptmt-split-sizing-btn', SIZING_META, sizingStrategy, () => {
        const idx = SIZINGS.indexOf(sizingStrategy as typeof SIZINGS[number]);
        sizingStrategy = SIZINGS[(idx + 1) % SIZINGS.length];
        element.dataset.sizingStrategy = sizingStrategy;
        manager.appApi.setDockingSizeStrategy?.(sizingStrategy as 'proportional' | 'split-reference' | 'equal-distribution');
        window.dispatchEvent(new CustomEvent(EVENTS.LAYOUT_CHANGED, { detail: { reason: 'splitSizingChanged' } }));
        return sizingStrategy;
    });

    iconsContainer.append(expandedBtn, collapsedBtn, sizingBtn);
    titleDiv.append(titleSpan, iconsContainer);
    container.appendChild(titleDiv);

    const childrenWrapper = el('div', { className: 'ptmt-editor-children' });
    (Array.from(element.children) as HTMLElement[]).forEach(child => {
        const childTree = renderTreeElement(manager, child);
        if (childTree) childrenWrapper.appendChild(childTree);
    });
    container.appendChild(childrenWrapper);
    return container;
}

function renderPane(manager: LayoutManager, element: HTMLElement): HTMLDivElement {
    const container = el('div', { className: 'ptmt-editor-pane' });
    if (element.dataset.paneId) container.dataset.paneId = element.dataset.paneId;

    const vs = readPaneViewSettings(element);

    const titleDiv = el('div', {
        className: 'ptmt-editor-title ptmt-editor-pane-header',
        draggable: 'true',
        title: '拖曳窗格標題以移動或分割此窗格',
    });
    const dragHandle = el('span', { className: 'ptmt-drag-handle ptmt-editor-pane-drag-handle', title: '拖曳窗格以移動或分割' }, '☰');
    const titleSpan = el('span', {}, '窗格');

    // Add view settings indicator icons
    const iconsContainer = el('div', { className: 'ptmt-editor-pane-icons' });
    const addIcon = (iconClass: string, title: string): void => {
        iconsContainer.appendChild(el('span', { className: `fa-solid ${iconClass}`, title }));
    };

    // 1. Expanded Orientation
    if (vs.defaultOrientation === 'vertical') addIcon('fa-arrows-up-down', '展開方向：垂直');
    else if (vs.defaultOrientation === 'horizontal') addIcon('fa-arrows-left-right', '展開方向：水平');
    else addIcon('fa-expand', '展開方向：自動');

    // 2. Collapsed Orientation
    if (vs.collapsedOrientation === 'vertical') addIcon('fa-up-down', '摺疊方向：垂直');
    else if (vs.collapsedOrientation === 'horizontal') addIcon('fa-left-right', '摺疊方向：水平');
    else addIcon('fa-compress', '摺疊方向：自動');

    // 3. Flow
    if (vs.contentFlow === 'reversed') addIcon('fa-arrow-up-wide-short', '排列順序：反轉');
    else addIcon('fa-arrow-down-wide-short', '排列順序：預設');

    // 4. Icons Only
    if (vs.iconOnly) addIcon('fa-icons', '僅顯示圖示');

    // 5. Tab Strip Mode
    const tabMode = vs.tabStripMode || 'normal';
    if (tabMode === 'auto-hide') addIcon('fa-eye-slash', '分頁列模式：自動隱藏');
    else if (tabMode === 'shy') addIcon('fa-ghost', '分頁列模式：精簡隱藏');
    else addIcon('fa-eye', '分頁列模式：標準');

    const settingsBtn = el('button', {
        className: SELECTORS.PANE_CONFIG_BTN.substring(1),
        title: '設定此窗格（尺寸、排列方向等）',
    }, '⚙');

    settingsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        manager.appApi.openViewSettingsDialog(element);
    });

    titleDiv.append(dragHandle, titleSpan, iconsContainer, settingsBtn);
    titleDiv.addEventListener('dragstart', (e) => manager.handleDragStart(e, null));
    titleDiv.addEventListener('dragend', (e) => manager.handleDragLeave(e));
    manager.attachTouchDragListeners(titleDiv);
    container.appendChild(titleDiv);

    const tabsContainer = el('div', { className: 'ptmt-editor-tabs-container' });
    const tabs = Array.from(element.querySelectorAll<HTMLElement>(SELECTORS.TAB));
    tabs.forEach(tab => {
        tabsContainer.appendChild(renderTab(manager, tab, element));
    });

    container.appendChild(tabsContainer);
    manager.attachDragListeners(container);
    return container;
}

function renderTab(manager: LayoutManager, tabElement: HTMLElement, _paneElement: HTMLElement): HTMLDivElement {
    const pid = tabElement.dataset.for || '';
    const panel = pid ? manager.appApi.getPanelById(pid) : null;
    const sourceId = panel?.dataset?.sourceId || pid;
    const mapping = manager.settings.getMapping(sourceId);
    const color = mapping.color || null;

    const container = el('div', {
        className: SELECTORS.EDITOR_TAB.substring(1),
        draggable: 'true',
        'data-pid': pid,
        'data-source-id': sourceId,
        'data-is-active': tabElement.classList.contains('active').toString(),
        'data-is-collapsed': tabElement.classList.contains('collapsed').toString(),
    });

    const bg = el('div', { className: 'ptmt-tab-bg', style: color ? { backgroundColor: hexToRgba(color) } : {} });
    const handle = el('span', { className: 'ptmt-drag-handle', title: '拖曳以重新排序' }, '☰');

    const iconBtn = el('button', {
        className: SELECTORS.ICON_PICKER_BTN.substring(1),
        type: 'button',
        title: '選擇圖示',
    });

    const currentIcon = mapping.icon || '';
    manager.updateIconBtn(iconBtn, currentIcon);

    iconBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        manager.pickIcon(iconBtn, sourceId, tabElement);
    });

    const titleSpan = el('span', { className: 'ptmt-tab-label' }, tabElement.querySelector('.ptmt-tab-label')?.textContent || '');
    const settingsBtn = el('button', {
        className: SELECTORS.TAB_CONFIG_BTN.substring(1),
        title: '分頁設定（重新命名、顏色等）',
    }, '⚙');

    manager.attachSettingsButtonListener(settingsBtn, sourceId, tabElement, container, false);

    container.append(bg, handle, iconBtn, titleSpan, settingsBtn);
    container.addEventListener('dragstart', (e) => manager.handleDragStart(e, pid));
    container.addEventListener('drop', (e) => manager.handleDrop(e));
    manager.attachTouchDragListeners(container, pid);

    return container;
}

function renderHiddenColumn(manager: LayoutManager): HTMLFieldSetElement {
    const container = el('fieldset', { className: 'ptmt-editor-column ptmt-hidden-section' });
    const legend = el('legend', {}, '隱藏分頁');
    container.appendChild(legend);

    const pane = el('div', { className: 'ptmt-editor-pane ptmt-hidden-pane' });
    const titleDiv = el('div', { className: 'ptmt-editor-title' });
    titleDiv.appendChild(el('span', {}, '暫存區'));
    pane.appendChild(titleDiv);

    const tabsContainer = el('div', { className: 'ptmt-editor-tabs-container' });
    tabsContainer.dataset.isHiddenList = 'true';

    const currentLayout = manager.settings.getActiveLayout();
    const hiddenTabs = currentLayout.hiddenTabs || [];

    if (hiddenTabs.length === 0) {
        const placeholder = el('div', { className: 'ptmt-editor-tabs-container-placeholder' }, '將分頁拖曳至此以隱藏');
        tabsContainer.appendChild(placeholder);
    }

    hiddenTabs.forEach((entry: HiddenTab | string) => {
        tabsContainer.appendChild(renderHiddenTab(manager, entry));
    });

    pane.appendChild(tabsContainer);
    container.appendChild(pane);
    manager.attachDragListeners(tabsContainer);
    return container;
}

function renderHiddenTab(manager: LayoutManager, entry: HiddenTab | string): HTMLDivElement {
    const sourceId = typeof entry === 'string' ? entry : entry.sourceId;
    const isActive = typeof entry === 'object' ? Boolean(entry.active) : false;
    const isCollapsed = typeof entry === 'object' ? Boolean(entry.collapsed) : false;

    const mapping = manager.settings.getMapping(sourceId);
    const title = mapping.title || sourceId;
    const icon = mapping.icon || 'fa-ban';
    const color = mapping.color || null;

    const container = el('div', {
        className: SELECTORS.EDITOR_TAB.substring(1),
        draggable: 'true',
        'data-is-hidden-item': 'true',
        'data-source-id': sourceId,
        'data-is-active': isActive.toString(),
        'data-is-collapsed': isCollapsed.toString(),
    });

    const handle = el('span', { className: 'ptmt-drag-handle', title: '拖曳以還原' }, '☰');
    const bg = el('div', { className: 'ptmt-tab-bg', style: color ? { backgroundColor: hexToRgba(color) } : {} });
    const iconSpan = createIconElement(icon);
    const titleSpan = el('span', { className: SELECTORS.TAB_LABEL.substring(1) }, title);
    const settingsBtn = el('button', {
        className: SELECTORS.TAB_CONFIG_BTN.substring(1),
        title: '分頁設定（重新命名、顏色等）',
    }, '⚙');

    manager.attachSettingsButtonListener(settingsBtn, sourceId, null, container, true);
    container.append(bg, handle, ...(iconSpan ? [iconSpan] : []), titleSpan, settingsBtn);
    container.addEventListener('dragstart', (e) => manager.handleDragStart(e));
    manager.attachTouchDragListeners(container);

    return container;
}

function renderPendingTreeElement(manager: LayoutManager, element: HTMLElement | null, columnName: ColumnName): HTMLElement | null {
    if (!element || element.classList.contains('ptmt-resizer-vertical')) return null;

    if (element.classList.contains('ptmt-split')) {
        const childrenWrappers = (Array.from(element.children) as HTMLElement[])
            .map(child => renderPendingTreeElement(manager, child, columnName))
            .filter((w): w is HTMLElement => Boolean(w));
        if (childrenWrappers.length === 0) return null;
        const container = el('div', { className: 'ptmt-editor-pending-split-group' });
        childrenWrappers.forEach(w => container.appendChild(w));
        return container;
    }
    if (element.classList.contains('ptmt-pane')) {
        return renderPendingPane(manager, element, columnName);
    }
    return null;
}

function renderPendingPane(manager: LayoutManager, element: HTMLElement, columnName: ColumnName): HTMLDivElement {
    const paneId = element.dataset.paneId || '';
    const container = el('div', { className: 'ptmt-editor-pane ptmt-pending-pane' });
    container.dataset.paneId = paneId;

    const titleDiv = el('div', { className: 'ptmt-editor-title' });
    const titleSpan = el('span', {}, '窗格');
    titleDiv.append(titleSpan);
    container.appendChild(titleDiv);

    const tabsContainer = el('div', { className: 'ptmt-editor-tabs-container' });
    tabsContainer.dataset.isPendingList = 'true';
    tabsContainer.dataset.columnName = columnName;
    tabsContainer.dataset.paneId = paneId;

    const currentLayout = manager.settings.getActiveLayout();
    const ghostTabs = currentLayout.columns[columnName]?.ghostTabs || [];

    const columnEl = element.closest('.ptmt-body-column');
    const firstPane = columnEl?.querySelector('.ptmt-pane');
    const isFirstPane = element === firstPane;

    let filteredGhostTabs: GhostTab[];
    if (isFirstPane && columnEl) {
        const allPaneIdsInColumn = new Set(Array.from(columnEl.querySelectorAll<HTMLElement>('.ptmt-pane')).map(p => p.dataset.paneId));
        filteredGhostTabs = ghostTabs.filter(t => (t.paneId === paneId) || (!t.paneId) || (!allPaneIdsInColumn.has(t.paneId)));
    } else {
        filteredGhostTabs = ghostTabs.filter(t => t.paneId === paneId);
    }

    filteredGhostTabs.forEach(tabInfo => {
        tabsContainer.appendChild(renderPendingTab(manager, tabInfo));
    });

    container.appendChild(tabsContainer);
    manager.attachDragListeners(container);
    return container;
}

function renderPendingTab(manager: LayoutManager, tabInfo: GhostTab): HTMLDivElement {
    const sourceId = tabInfo.searchId || tabInfo.sourceId || tabInfo.searchClass || '';
    const mapping = manager.settings.getMapping(sourceId);
    const title = mapping.title || sourceId || tabInfo.searchClass;
    const icon = mapping.icon || 'fa-ghost';
    const color = mapping.color || null;

    const container = el('div', {
        className: 'ptmt-editor-tab',
        draggable: 'true',
        'data-is-pending': 'true',
        'data-is-active': (tabInfo.active === true).toString(),
        'data-is-collapsed': (tabInfo.collapsed === true).toString(),
        'data-pane-id': tabInfo.paneId || '',
        'data-source-id': sourceId,
    });
    container.dataset.searchId = tabInfo.searchId || '';
    container.dataset.searchClass = tabInfo.searchClass || '';

    const handle = el('span', { className: 'ptmt-drag-handle', title: '拖曳以重新排序或移動' }, '☰');
    const bg = el('div', { className: 'ptmt-tab-bg', style: color ? { backgroundColor: hexToRgba(color) } : {} });
    const iconSpan = createIconElement(icon);
    const titleSpan = el('span', { className: 'ptmt-tab-label' }, title);
    const settingsBtn = el('button', {
        className: SELECTORS.TAB_CONFIG_BTN.substring(1),
        title: '分頁設定（重新命名、顏色等）',
    }, '⚙');

    manager.attachSettingsButtonListener(settingsBtn, sourceId, null, container, true);
    container.append(bg, handle, ...(iconSpan ? [iconSpan] : []), titleSpan, settingsBtn);
    container.addEventListener('dragstart', (e) => manager.handleDragStart(e));
    container.addEventListener('drop', (e) => manager.handleDrop(e));
    manager.attachTouchDragListeners(container);

    return container;
}
