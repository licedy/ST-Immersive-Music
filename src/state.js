// 声临其境（ST-Immersive-Music）— 扩展配置初始化、归一化与持久化管理

import { EXTENSION_KEY, SETTINGS_KEY, defaultSettings } from './constants.js';
import { extension_settings, saveSettingsDebounced } from './host.js';

const settings = { ...defaultSettings };
const extensionState = getExtensionState();

function getExtensionState() {
    if (!globalThis[EXTENSION_KEY] || typeof globalThis[EXTENSION_KEY] !== 'object') {
        globalThis[EXTENSION_KEY] = {};
    }
    return globalThis[EXTENSION_KEY];
}

function initializeSettings() {
    if (!extension_settings[SETTINGS_KEY] || typeof extension_settings[SETTINGS_KEY] !== 'object') {
        extension_settings[SETTINGS_KEY] = {};
    }

    const bucket = extension_settings[SETTINGS_KEY];
    for (const [key, defaultValue] of Object.entries(defaultSettings)) {
        if (Array.isArray(defaultValue)) {
            if (!Array.isArray(bucket[key])) {
                bucket[key] = [];
            }
        } else if (typeof bucket[key] !== typeof defaultValue) {
            bucket[key] = defaultValue;
        }
    }

    Object.assign(settings, defaultSettings, bucket);
}

function saveExtensionSettings() {
    if (!extension_settings[SETTINGS_KEY] || typeof extension_settings[SETTINGS_KEY] !== 'object') {
        extension_settings[SETTINGS_KEY] = {};
    }
    Object.assign(extension_settings[SETTINGS_KEY], settings);
    if (typeof saveSettingsDebounced === 'function') {
        saveSettingsDebounced();
    }
}

export {
    defaultSettings,
    extensionState,
    getExtensionState,
    initializeSettings,
    saveExtensionSettings,
    settings,
};
