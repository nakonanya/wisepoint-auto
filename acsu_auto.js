// ==UserScript==
// @name         wisepoint-auto
// @namespace    https://github.com/nakonanya/wisepoint-auto
// @version      2026-12-25
// @description  ACSUのマトリクス認証完全自動入力
// @author       nakonanya
// @match        https://gakunin.ealps.shinshu-u.ac.jp/idp/Authn/External?conversation=*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // 設定：自動クリックするパスワード
    const PASSWORD = ''; // 例: 'ABCD'
    const AUTO_LOGIN = true; // false にすると自動入力ボタンを手動で押せる
    const COOLDOWN_MS = 10000;
    const LAST_RUN_KEY = 'wisepoint_auto_last_run';
    const LETTERS = 'ABCDEFGHIJKLMNOPRSTUVWXYZ'; // Qを除く25文字

    const chars = [...(Array.isArray(PASSWORD) ? PASSWORD : String(PASSWORD ?? '').trim())]
        .map(c => String(c).trim().toUpperCase());

    if (!chars.length || !chars.every(c => c.length === 1 && LETTERS.includes(c))) {
        console.warn('[wisepoint-auto] PASSWORD設定が不正です');
        return;
    }

    function getMatrixMap() {
        const map = new Map();
        for (const btn of document.querySelectorAll('.input_imgdiv_class')) {
            const m = btn.style.backgroundImage.match(/i(\d{1,2})\.gif/i);
            const ch = m && LETTERS[Number(m[1]) - 1];
            if (ch) map.set(ch, btn);
        }
        return map;
    }

    async function login() {
        sessionStorage.setItem(LAST_RUN_KEY, String(Date.now()));
        const matrix = getMatrixMap();
        for (const c of chars) {
            const btn = matrix.get(c);
            if (!btn) return;
            btn.click();
            await new Promise(r => setTimeout(r, 2));
        }
        document.getElementById('btnLogin')?.click();
    }

    function addManualButton(loginBtn) {
        if (document.getElementById('autoInputBtn')) return;
        const btn = Object.assign(document.createElement('button'), {
            id: 'autoInputBtn',
            type: 'button',
            textContent: '自動入力',
            className: 'form-matrix-button form-button',
            onclick: login,
        });
        const { fontSize, padding } = getComputedStyle(loginBtn);
        Object.assign(btn.style, {
            height: `${loginBtn.offsetHeight}px`,
            fontSize,
            padding,
            marginRight: '8px',
        });
        loginBtn.before(btn);
    }

    function onMatrixReady() {
        const lastRun = Number(sessionStorage.getItem(LAST_RUN_KEY) || 0);
        const coolingDown = AUTO_LOGIN && Date.now() - lastRun < COOLDOWN_MS;
        if (!AUTO_LOGIN || coolingDown) {
            if (coolingDown) console.info('[wisepoint-auto] クールダウン中');
            const loginBtn = document.getElementById('btnLogin');
            if (loginBtn) addManualButton(loginBtn);
            return;
        }
        login();
    }

    function isMatrixReady() {
        return Boolean(document.getElementById('btnLogin')) && getMatrixMap().size === 25;
    }

    function init() {
        if (isMatrixReady()) {
            onMatrixReady();
            return;
        }
        const observer = new MutationObserver(() => {
            if (isMatrixReady()) {
                observer.disconnect();
                onMatrixReady();
            }
        });
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style'],
        });
    }

    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
