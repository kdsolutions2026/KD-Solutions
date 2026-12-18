(function () {
    'use strict';

    const STORAGE_KEY = 'kd_cookie_consent_v1';
    const CONSENT_VERSION = 1;
    const siteRoot = new URL('../../', document.currentScript.src);

    const markup = `
        <aside class="cookie-banner" id="cookieBanner" aria-labelledby="cookieBannerTitle" hidden>
            <div class="cookie-banner__copy">
                <strong id="cookieBannerTitle">Sua privacidade, sua escolha.</strong>
                <p>A medição de uso é opcional e só será ativada com sua autorização.</p>
                <p>Veja a <a href="${new URL('politica-de-privacidade.html', siteRoot)}">Política de Privacidade</a> e os <a href="${new URL('termos-de-uso.html', siteRoot)}">Termos de Uso</a>.</p>
            </div>
            <div class="cookie-banner__actions">
                <button class="cookie-button cookie-button--secondary" type="button" data-cookie-reject>Rejeitar opcionais</button>
                <button class="cookie-button cookie-button--primary" type="button" data-cookie-accept>Aceitar opcionais</button>
                <button class="cookie-banner__settings" type="button" data-cookie-open>Configurar preferências</button>
            </div>
        </aside>

        <dialog class="cookie-dialog" id="cookieDialog" aria-labelledby="cookieDialogTitle">
            <div class="cookie-dialog__header">
                <div>
                    <span>Privacidade</span>
                    <h2 id="cookieDialogTitle">Preferências de cookies</h2>
                </div>
                <button class="cookie-dialog__close" type="button" data-cookie-close aria-label="Fechar preferências">×</button>
            </div>
            <p class="cookie-dialog__intro">Escolha quais categorias podem ser usadas neste navegador.</p>
            <div class="cookie-option">
                <div>
                    <strong>Cookies necessários</strong>
                    <p>Guardam sua escolha de privacidade e mantêm recursos essenciais funcionando.</p>
                </div>
                <span class="cookie-option__status">Sempre ativos</span>
            </div>
            <label class="cookie-option cookie-option--toggle" for="cookieAnalytics">
                <div>
                    <strong>Medição de uso</strong>
                    <p>Ativa o Web Analytics da Vercel para medir páginas visitadas e interações, sem enviar os dados digitados nos formulários.</p>
                </div>
                <span class="cookie-switch">
                    <input type="checkbox" id="cookieAnalytics">
                    <span aria-hidden="true"></span>
                </span>
            </label>
            <div class="cookie-dialog__actions">
                <button class="cookie-button cookie-button--secondary" type="button" data-cookie-reject>Rejeitar opcionais</button>
                <button class="cookie-button cookie-button--primary" type="button" data-cookie-save>Salvar preferências</button>
            </div>
        </dialog>`;

    document.body.insertAdjacentHTML('beforeend', markup);

    const banner = document.getElementById('cookieBanner');
    const dialog = document.getElementById('cookieDialog');
    const analyticsInput = document.getElementById('cookieAnalytics');
    let lastFocusedElement = null;
    let temporaryConsent = null;
    let bannerHideTimeout;

    function readConsent() {
        try {
            const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
            return value && value.version === CONSENT_VERSION && typeof value.analytics === 'boolean' ? value : null;
        } catch (error) {
            return null;
        }
    }

    function getConsent() {
        return temporaryConsent || readConsent();
    }

    function applyConsent(consent) {
        const analyticsAllowed = Boolean(consent && consent.analytics);
        document.documentElement.dataset.analyticsConsent = analyticsAllowed ? 'granted' : 'denied';
        if (analyticsAllowed) enableAnalytics();
        window.dispatchEvent(new CustomEvent('kd:consentchange', {
            detail: { necessary: true, analytics: analyticsAllowed }
        }));
    }

    function enableAnalytics() {
        if (window.location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return;
        if (document.getElementById('vercelAnalyticsScript')) return;

        window.va = window.va || function () {
            (window.vaq = window.vaq || []).push(arguments);
        };
        window.va('beforeSend', function (event) {
            // Check the latest choice for both automatic page views and custom events.
            return getConsent()?.analytics ? event : null;
        });

        const script = document.createElement('script');
        script.id = 'vercelAnalyticsScript';
        script.defer = true;
        script.src = '/_vercel/insights/script.js';
        script.dataset.sdk = '@vercel/analytics';
        document.head.appendChild(script);
    }

    function trackEvent(name, data) {
        if (!getConsent()?.analytics) return;
        if (typeof window.va !== 'function') return;
        window.va('event', { name: name, data: data || {} });
    }

    function storeConsent(analyticsAllowed) {
        const consent = {
            version: CONSENT_VERSION,
            necessary: true,
            analytics: Boolean(analyticsAllowed),
            updatedAt: new Date().toISOString()
        };

        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
            temporaryConsent = null;
        } catch (error) {
            temporaryConsent = consent;
        }

        syncConsent();
        if (dialog.open) dialog.close();
    }

    function syncConsent() {
        const consent = getConsent();
        applyConsent(consent);
        if (consent) hideBanner();
        else showBanner();
        if (dialog.open) analyticsInput.checked = Boolean(consent?.analytics);
    }

    function showBanner() {
        if (getConsent()) return;
        window.clearTimeout(bannerHideTimeout);
        banner.hidden = false;
        window.requestAnimationFrame(function () {
            if (!getConsent()) banner.classList.add('is-visible');
        });
    }

    function hideBanner() {
        if (banner.hidden) return;
        banner.classList.remove('is-visible');
        window.clearTimeout(bannerHideTimeout);
        bannerHideTimeout = window.setTimeout(function () {
            banner.hidden = true;
        }, 220);
    }

    function openPreferences(trigger) {
        lastFocusedElement = trigger || document.activeElement;
        analyticsInput.checked = Boolean(getConsent()?.analytics);
        if (!dialog.open) dialog.showModal();
    }

    document.querySelectorAll('[data-cookie-accept]').forEach(function (button) {
        button.addEventListener('click', function () { storeConsent(true); });
    });

    document.querySelectorAll('[data-cookie-reject]').forEach(function (button) {
        button.addEventListener('click', function () { storeConsent(false); });
    });

    document.querySelectorAll('[data-cookie-open], [data-cookie-preferences]').forEach(function (button) {
        button.addEventListener('click', function () { openPreferences(button); });
    });

    document.querySelector('[data-cookie-save]').addEventListener('click', function () {
        storeConsent(analyticsInput.checked);
    });

    document.querySelector('[data-cookie-close]').addEventListener('click', function () {
        dialog.close();
    });

    dialog.addEventListener('click', function (event) {
        if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener('close', function () {
        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') lastFocusedElement.focus();
    });

    document.addEventListener('click', function (event) {
        const link = event.target.closest('a[href]');
        if (!link) return;

        if (link.href.indexOf('wa.me/') !== -1) {
            trackEvent('WhatsAppClick', { placement: 'page_link' });
        }

        if (link.href.indexOf('instagram.com/') !== -1) {
            trackEvent('InstagramClick', { placement: 'footer' });
        }
    });

    window.addEventListener('kd:track', function (event) {
        const detail = event.detail || {};
        if (detail.name) trackEvent(detail.name, detail.data);
    });

    window.addEventListener('storage', function (event) {
        if (event.key !== STORAGE_KEY && event.key !== null) return;
        if (event.storageArea !== window.localStorage) return;
        temporaryConsent = null;
        syncConsent();
    });

    window.addEventListener('pageshow', function (event) {
        if (event.persisted) syncConsent();
    });

    const savedConsent = getConsent();
    applyConsent(savedConsent);
    if (!savedConsent) window.setTimeout(showBanner, 300);
})();
