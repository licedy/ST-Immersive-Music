// 声临其境（ST-Immersive-Music）— 酒馆宿主原生模块相对路径桥接与生成生命周期追踪
// 从 /scripts/extensions/third-party/<插件目录>/src/host.js 出发：
// - ../../../../extensions.js -> /scripts/extensions.js
// - ../../../../popup.js      -> /scripts/popup.js
// - ../../../../../script.js  -> /script.js

import * as stScript from '../../../../../script.js';
import { extension_settings, getContext } from '../../../../extensions.js';
import { POPUP_TYPE, callGenericPopup } from '../../../../popup.js';
import { LOG_PREFIX } from './constants.js';

const { eventSource, event_types, saveSettingsDebounced } = stScript;

const lifecycleState = {
    installed: false,
    stopEpoch: 0,
    stopEpochAtStart: 0,
    stopListeners: new Set(),
};

function markGenerationStopped() {
    lifecycleState.stopEpoch += 1;
    for (const listener of [...lifecycleState.stopListeners]) {
        try {
            listener();
        } catch (error) {
            console.debug(`${LOG_PREFIX} 生成停止回调异常`, error);
        }
    }
}

function installGenerationLifecycle() {
    if (lifecycleState.installed || typeof eventSource?.on !== 'function') {
        return lifecycleState;
    }
    lifecycleState.installed = true;

    if (event_types?.GENERATION_STARTED) {
        eventSource.on(event_types.GENERATION_STARTED, (_type, _options, dryRun) => {
            if (dryRun) return;
            lifecycleState.stopEpochAtStart = lifecycleState.stopEpoch;
        });
    }

    for (const evt of [event_types?.GENERATION_STOPPED, event_types?.CHAT_CHANGED]) {
        if (evt) {
            eventSource.on(evt, () => markGenerationStopped());
        }
    }

    return lifecycleState;
}

function isCurrentGenerationStopped() {
    return lifecycleState.stopEpoch !== lifecycleState.stopEpochAtStart;
}

function subscribeGenerationStop(listener) {
    lifecycleState.stopListeners.add(listener);
    return () => lifecycleState.stopListeners.delete(listener);
}

export {
    POPUP_TYPE,
    callGenericPopup,
    eventSource,
    event_types,
    extension_settings,
    getContext,
    installGenerationLifecycle,
    isCurrentGenerationStopped,
    saveSettingsDebounced,
    stScript,
    subscribeGenerationStop,
};
