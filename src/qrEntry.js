// 声临其境（ST-Immersive-Music）— 原生快速回复（Quick Reply v2）集成与斜杠命令 `/声临其境` 模块
// 严禁向 `#qr--bar` 或 `#send_form` 插入任何独立野生 DOM 节点；
// 统一通过酒馆原生 `globalThis.quickReplyApi` 注册标准快速回复集「声临其境」，
// 使其自然排入并可收进酒馆原生快速回复栏、合并集、悬浮收起按钮与右键子菜单中。

import { LOG_PREFIX } from './constants.js';
import { NATIVE_QR_SET_NAME, reconcileNativeQuickReply } from './core.js';
import { eventSource, event_types, getContext } from './host.js';
import { extensionState, saveExtensionSettings, settings } from './state.js';

const QR_ENTRY_STATE_KEY = '__stImQrEntryState';
const LEGACY_DOM_IDS = [
    'st-im-qr-entry-wrap',
    'st-im-qr-style',
    'bbt-im-qr-entry-wrap',
    'bbt-immersive-music-qr-style',
];

let toggleCallback = null;

function getQrEntryState() {
    return extensionState[QR_ENTRY_STATE_KEY] ??= {
        slashCommandRegistered: false,
        appReadyHookBound: false,
        retryTimer: null,
        pendingForceMount: false,
        syncChain: Promise.resolve(),
    };
}

function configureQrEntry({ onSetEnabled } = {}) {
    if (typeof onSetEnabled === 'function') {
        toggleCallback = onSetEnabled;
    }
}

function triggerSetEnabled(nextEnabled) {
    if (typeof toggleCallback === 'function') {
        toggleCallback(Boolean(nextEnabled));
    }
}

/**
 * 清理历史版本遗留的野生独立 DOM 节点与样式（若存在），确保聊天区 100% 干净。
 */
function cleanupLegacyIndependentQrDom() {
    if (typeof document === 'undefined') return;
    for (const id of LEGACY_DOM_IDS) {
        document.getElementById(id)?.remove();
    }
}

function registerImmersiveMusicSlashCommand() {
    const state = getQrEntryState();
    if (state.slashCommandRegistered) return;
    try {
        const ctx = getContext();
        const parser = ctx?.SlashCommandParser;
        const cmdCls = ctx?.SlashCommand;
        if (parser && cmdCls && typeof parser.addCommandObject === 'function' && typeof cmdCls.fromProps === 'function') {
            if (!parser.commands?.['immersive-music']) {
                parser.addCommandObject(cmdCls.fromProps({
                    name: 'immersive-music',
                    aliases: ['声临其境'],
                    helpString: '一键切换「声临其境（沉浸听歌）」开关（可选参数：on / off / toggle）',
                    callback: (_namedArgs, unnamedArgs) => {
                        const arg = String(unnamedArgs || '').trim().toLowerCase();
                        if (arg === 'on' || arg === 'true' || arg === '1' || arg === '开' || arg === '开启') {
                            triggerSetEnabled(true);
                        } else if (arg === 'off' || arg === 'false' || arg === '0' || arg === '关' || arg === '关闭') {
                            triggerSetEnabled(false);
                        } else {
                            triggerSetEnabled(!(settings.immersiveMusicEnabled === true));
                        }
                        return '';
                    },
                }));
            }
            state.slashCommandRegistered = true;
        }
    } catch {
        // 忽略斜杠命令注册异常
    }
}

function scheduleNativeQrRetry(attempt = 0) {
    const state = getQrEntryState();
    if (state.retryTimer || attempt >= 8) {
        return;
    }
    const delayMs = Math.min(2000, 300 * (attempt + 1));
    state.retryTimer = setTimeout(() => {
        state.retryTimer = null;
        if (globalThis.quickReplyApi) {
            const force = state.pendingForceMount;
            state.pendingForceMount = false;
            syncImmersiveMusicQrQuickToggle({ forceMountGlobal: force });
        } else {
            scheduleNativeQrRetry(attempt + 1);
        }
    }, delayMs);
}

function ensureAppReadyHook() {
    const state = getQrEntryState();
    if (state.appReadyHookBound || typeof eventSource?.on !== 'function' || !event_types?.APP_READY) {
        return;
    }
    state.appReadyHookBound = true;
    eventSource.on(event_types.APP_READY, () => {
        const force = state.pendingForceMount;
        state.pendingForceMount = false;
        syncImmersiveMusicQrQuickToggle({ forceMountGlobal: force });
    });
}

function syncImmersiveMusicQrQuickToggle({ forceMountGlobal = false } = {}) {
    cleanupLegacyIndependentQrDom();
    registerImmersiveMusicSlashCommand();
    ensureAppReadyHook();

    const state = getQrEntryState();
    const qrApi = globalThis.quickReplyApi;
    if (!qrApi) {
        if (forceMountGlobal) {
            state.pendingForceMount = true;
        }
        scheduleNativeQrRetry(0);
        return;
    }

    state.syncChain = state.syncChain
        .catch(() => {})
        .then(async () => {
            const qrEnabled = settings.immersiveMusicQrQuickToggle !== false;
            const prevMountedOnce = settings.immersiveMusicQrSetMountedOnce === true;

            const result = await reconcileNativeQuickReply(qrApi, {
                qrEnabled,
                musicEnabled: settings.immersiveMusicEnabled === true,
                mountedOnce: prevMountedOnce,
                forceMountGlobal,
            });

            if (result.ready && Boolean(result.mountedOnce) !== prevMountedOnce) {
                settings.immersiveMusicQrSetMountedOnce = Boolean(result.mountedOnce);
                saveExtensionSettings();
            }

            if (forceMountGlobal && qrEnabled && qrApi.settings && qrApi.settings.isEnabled === false) {
                globalThis.toastr?.info(
                    `已注册原生快速回复集「${NATIVE_QR_SET_NAME}」，请在酒馆快速回复面板开启「启用快速回复」以显示按钮。`,
                    '声临其境',
                    { timeOut: 3200 },
                );
            }
        })
        .catch((error) => {
            console.warn(`${LOG_PREFIX} 同步原生快速回复失败`, error);
        });
}

export {
    cleanupLegacyIndependentQrDom,
    configureQrEntry,
    registerImmersiveMusicSlashCommand,
    syncImmersiveMusicQrQuickToggle,
};
