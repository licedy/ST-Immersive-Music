// 声临其境（ST-Immersive-Music）— 酒馆原生扩展顶层入口（纯原生 ES Module 免编译架构）
// 同时兼容 SillyTavern 与 TauriTavern 桌面端及移动端 WebView。

import { LOG_PREFIX, PLUGIN_VERSION } from './src/constants.js';
import { applyImmersiveMusic, bindImmersiveMusicSettings } from './src/controller.js';
import { installGenerationLifecycle } from './src/host.js';
import { extensionState, initializeSettings, saveExtensionSettings } from './src/state.js';

async function loadSettingsHtml() {
    const templateUrl = new URL(`./settings.html?ver=${encodeURIComponent(PLUGIN_VERSION)}`, import.meta.url);
    const response = await fetch(templateUrl.href, { cache: 'no-cache' });
    if (!response.ok) {
        throw new Error(`加载设置模板失败 (${response.status})`);
    }
    return await response.text();
}

async function renderSettingsPanel() {
    const $ = globalThis.jQuery;
    if (typeof $ !== 'function') {
        return;
    }
    if (document.getElementById('st_im_settings_root')) {
        bindImmersiveMusicSettings({ saveSettings: saveExtensionSettings });
        return;
    }

    const hostContainer = $('#extensions_settings2').length
        ? $('#extensions_settings2')
        : $('#extensions_settings');
    if (!hostContainer.length) {
        return;
    }

    try {
        const html = await loadSettingsHtml();
        hostContainer.append(html);

        const versionBadge = document.getElementById('st_im_version_badge');
        if (versionBadge) {
            versionBadge.textContent = `v${PLUGIN_VERSION}`;
        }

        bindImmersiveMusicSettings({ saveSettings: saveExtensionSettings });
    } catch (error) {
        console.error(`${LOG_PREFIX} 挂载扩展设置面板失败`, error);
    }
}

initializeSettings();

if (!extensionState.installed) {
    extensionState.installed = true;
    console.debug(`${LOG_PREFIX} v${PLUGIN_VERSION} 已加载（Pure ES Module）`);
}

installGenerationLifecycle();
applyImmersiveMusic();

if (typeof globalThis.jQuery === 'function') {
    globalThis.jQuery(() => {
        void renderSettingsPanel();
    });
}
