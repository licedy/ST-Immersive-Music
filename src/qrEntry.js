// 声临其境（ST-Immersive-Music）— 快捷开关入口与斜杠命令 `/声临其境` 模块

import { getContext } from './host.js';
import { extensionState, settings } from './state.js';

const QR_ENTRY_STATE_KEY = '__stImQrEntryState';
const QR_TOGGLE_STYLE_ID = 'st-im-qr-style';
const QR_TOGGLE_WRAP_ID = 'st-im-qr-entry-wrap';
const QR_TOGGLE_BTN_ID = 'st-im-qr-toggle-btn';

let toggleCallback = null;

function getQrEntryState() {
    return extensionState[QR_ENTRY_STATE_KEY] ??= {
        qrBarObserver: null,
        qrObservedSendForm: null,
        qrObservedBar: null,
        qrReadyHookBound: false,
        slashCommandRegistered: false,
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

function ensureQrToggleStyle() {
    if (typeof document === 'undefined' || document.getElementById(QR_TOGGLE_STYLE_ID)) {
        return;
    }
    const style = document.createElement('style');
    style.id = QR_TOGGLE_STYLE_ID;
    style.textContent = `
#${QR_TOGGLE_WRAP_ID} {
    display: inline-flex;
    align-items: center;
}
#${QR_TOGGLE_WRAP_ID}.is-fallback-bar {
    display: flex;
    width: 100%;
    padding: 2px 4px 0;
    box-sizing: border-box;
}
#${QR_TOGGLE_BTN_ID} {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
    user-select: none;
    -webkit-user-select: none;
    transition: opacity 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
#${QR_TOGGLE_BTN_ID}:not(.is-im-on) {
    opacity: 0.66;
}
#${QR_TOGGLE_BTN_ID}:not(.is-im-on):hover {
    opacity: 0.92;
}
#${QR_TOGGLE_BTN_ID}.is-im-on {
    opacity: 1;
    border-color: var(--SmartThemeQuoteColor, rgba(135, 185, 255, 0.58));
}
#${QR_TOGGLE_BTN_ID}.is-im-on i {
    color: var(--SmartThemeQuoteColor, inherit);
}
`;
    document.head.appendChild(style);
}

function removeQrQuickToggleDom() {
    if (typeof document === 'undefined') return;
    const state = getQrEntryState();
    if (state.qrBarObserver) {
        state.qrBarObserver.disconnect();
        state.qrBarObserver = null;
    }
    state.qrObservedSendForm = null;
    state.qrObservedBar = null;
    document.getElementById(QR_TOGGLE_WRAP_ID)?.remove();
    document.getElementById(QR_TOGGLE_STYLE_ID)?.remove();
}

function updateQrToggleButtonVisual(btn) {
    if (!btn) return;
    const isOn = settings.immersiveMusicEnabled === true;
    btn.classList.toggle('is-im-on', isOn);
    btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    btn.title = isOn
        ? '声临其境：已开启（点击一键关闭）'
        : '声临其境：已关闭（点击一键开启）';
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

function syncImmersiveMusicQrQuickToggle() {
    if (typeof document === 'undefined') return;
    registerImmersiveMusicSlashCommand();

    if (settings.immersiveMusicQrQuickToggle === false) {
        removeQrQuickToggleDom();
        return;
    }

    const sendForm = document.getElementById('send_form');
    const qrBar = document.getElementById('qr--bar');
    if (!sendForm && !qrBar) {
        const state = getQrEntryState();
        if (!state.qrReadyHookBound && typeof globalThis.jQuery === 'function') {
            state.qrReadyHookBound = true;
            globalThis.jQuery(() => {
                getQrEntryState().qrReadyHookBound = false;
                syncImmersiveMusicQrQuickToggle();
            });
        }
        return;
    }

    ensureQrToggleStyle();
    const hostContainer = qrBar || sendForm;
    const isFallback = !qrBar;

    let wrap = document.getElementById(QR_TOGGLE_WRAP_ID);
    let btn = document.getElementById(QR_TOGGLE_BTN_ID);
    if (!wrap || !btn) {
        wrap?.remove();
        wrap = document.createElement('div');
        wrap.id = QR_TOGGLE_WRAP_ID;
        wrap.className = 'qr--buttons';

        btn = document.createElement('div');
        btn.id = QR_TOGGLE_BTN_ID;
        btn.className = 'qr--button menu_button interactable';
        btn.setAttribute('role', 'button');
        btn.tabIndex = 0;
        btn.innerHTML = '<i class="fa-solid fa-headphones"></i><span>声临其境</span>';

        const onTrigger = (e) => {
            e.preventDefault();
            e.stopPropagation();
            triggerSetEnabled(!(settings.immersiveMusicEnabled === true));
        };
        btn.addEventListener('click', onTrigger);
        btn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                onTrigger(e);
            }
        });
        wrap.appendChild(btn);
    }

    wrap.classList.toggle('is-fallback-bar', isFallback);
    if (wrap.parentElement !== hostContainer) {
        if (qrBar) {
            qrBar.appendChild(wrap);
        } else if (sendForm) {
            sendForm.insertBefore(wrap, sendForm.firstChild);
        }
    }
    updateQrToggleButtonVisual(btn);

    const state = getQrEntryState();
    if (typeof MutationObserver !== 'undefined') {
        if (!state.qrBarObserver) {
            state.qrBarObserver = new MutationObserver(() => {
                if (settings.immersiveMusicQrQuickToggle === false) return;
                const curWrap = document.getElementById(QR_TOGGLE_WRAP_ID);
                const curQrBar = document.getElementById('qr--bar');
                if (!curWrap || (curQrBar && curWrap.parentElement !== curQrBar)) {
                    syncImmersiveMusicQrQuickToggle();
                }
            });
        }
        if (sendForm && state.qrObservedSendForm !== sendForm) {
            state.qrBarObserver.observe(sendForm, { childList: true });
            state.qrObservedSendForm = sendForm;
        }
        if (qrBar && state.qrObservedBar !== qrBar) {
            state.qrBarObserver.observe(qrBar, { childList: true });
            state.qrObservedBar = qrBar;
        }
    }
}

export {
    configureQrEntry,
    registerImmersiveMusicSlashCommand,
    removeQrQuickToggleDom,
    syncImmersiveMusicQrQuickToggle,
};
