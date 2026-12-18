/**
 * Виджет 3D-калькулятора для сайта LMEKB Detailing (https://lmekb.ru, Tilda / любой HTML-сайт).
 *
 * Подключение одной строкой (например, в блок T123 на Тильде):
 * <script src="https://ruzen21.github.io/lmekb-detailing-3d/widget.js" defer></script>
 *
 * Опции на теге <script>:
 * - data-floating="true" | "false"  (показывать плавающую кнопку в углу, по умолчанию true)
 * - data-position="right" | "left"  (угол плавающей кнопки, по умолчанию right)
 * - data-label="3D-расчёт цены"     (текст на плавающей кнопке)
 * - data-hijack-cta="true"          (открывать 3D-расчёт по существующим кнопкам «Рассчитать цену»)
 * - data-url="https://..."          (свой URL калькулятора; по умолчанию берётся рядом с widget.js)
 *
 * Ручное открытие с любой кнопки сайта: укажите ссылке href="#calc3d" или атрибут data-lmekb-3d.
 */
(function () {
  if (window.Lmekb3DWidget) return;

  var currentScript = document.currentScript || (function () {
    var scripts = document.getElementsByTagName('script');
    for (var i = scripts.length - 1; i >= 0; i--) {
      if (scripts[i].src && scripts[i].src.indexOf('widget.js') !== -1) return scripts[i];
    }
    return null;
  })();

  var dataset = (currentScript && currentScript.dataset) ? currentScript.dataset : {};
  var baseEmbedUrl = dataset.url || (function () {
    if (currentScript && currentScript.src) {
      try {
        return new URL('./index.html?embed=1', currentScript.src).href;
      } catch (e) {}
    }
    return 'https://ruzen21.github.io/lmekb-detailing-3d/?embed=1';
  })();

  if (baseEmbedUrl.indexOf('embed=1') === -1) {
    baseEmbedUrl += (baseEmbedUrl.indexOf('?') === -1 ? '?' : '&') + 'embed=1';
  }

  var showFloating = dataset.floating !== 'false';
  var posSide = dataset.position === 'left' ? 'left' : 'right';
  var btnLabel = dataset.label || '3D-расчёт цены';
  var hijackCta = dataset.hijackCta === 'true';

  var modalEl = null;
  var iframeEl = null;
  var isOpen = false;
  var prevBodyOverflow = '';

  function injectStyles() {
    if (document.getElementById('lmekb-3d-widget-styles')) return;
    var st = document.createElement('style');
    st.id = 'lmekb-3d-widget-styles';
    st.textContent = [
      '.lmekb3d-fab{position:fixed;bottom:22px;' + posSide + ':22px;z-index:2147483000;display:inline-flex;align-items:center;gap:10px;height:54px;padding:0 22px;border:0;border-radius:999px;background:#fbc02d;color:#141316;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;font-size:15px;font-weight:700;font-style:normal;letter-spacing:-0.01em;cursor:pointer;box-shadow:0 14px 34px rgba(0,0,0,0.42),0 0 0 1px rgba(20,19,22,0.12);transition:transform .18s ease,background-color .18s ease,box-shadow .18s ease;}',
      '.lmekb3d-fab:hover{background:#dda20f;transform:translateY(-2px);box-shadow:0 18px 40px rgba(0,0,0,0.5);}',
      '.lmekb3d-fab svg{width:20px;height:20px;flex-shrink:0;}',
      '.lmekb3d-backdrop{position:fixed;inset:0;z-index:2147483600;background:rgba(8,8,11,0.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:14px;opacity:0;pointer-events:none;transition:opacity .2s ease;}',
      '.lmekb3d-backdrop.is-open{opacity:1;pointer-events:auto;}',
      '.lmekb3d-dialog{width:100%;max-width:1360px;height:min(890px,calc(100vh - 28px));height:min(890px,calc(100dvh - 28px));background:#0d0d10;border:1px solid #2d303b;border-radius:22px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 28px 80px rgba(0,0,0,0.72);transform:translateY(10px) scale(0.99);transition:transform .22s ease;}',
      '.lmekb3d-backdrop.is-open .lmekb3d-dialog{transform:translateY(0) scale(1);}',
      '.lmekb3d-bar{height:48px;padding:0 14px 0 16px;background:#141316;border-bottom:1px solid #262832;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-shrink:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;font-style:normal;}',
      '.lmekb3d-bar-brand{display:flex;align-items:center;gap:9px;min-width:0;color:#f5f7fa;font-size:13.5px;font-weight:700;}',
      '.lmekb3d-bar-badge{display:inline-grid;place-items:center;padding:2px 8px;border-radius:6px;background:rgba(251,192,45,0.16);border:1px solid rgba(251,192,45,0.4);color:#fbc02d;font-size:11.5px;font-weight:800;letter-spacing:0.02em;}',
      '.lmekb3d-bar-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.lmekb3d-bar-right{display:flex;align-items:center;gap:8px;flex-shrink:0;}',
      '.lmekb3d-bar-phone{display:none;align-items:center;height:30px;padding:0 11px;border-radius:999px;background:rgba(255,255,255,0.07);color:#e6eaf0;text-decoration:none;font-size:12px;font-weight:600;}',
      '.lmekb3d-bar-phone:hover{background:rgba(255,255,255,0.13);}',
      '.lmekb3d-close{width:32px;height:32px;border-radius:999px;border:1px solid #323542;background:#1c1d24;color:#e2e7f0;font-size:16px;line-height:1;cursor:pointer;display:grid;place-items:center;transition:border-color .15s ease,background-color .15s ease;}',
      '.lmekb3d-close:hover{border-color:#fbc02d;color:#ffffff;background:#252730;}',
      '.lmekb3d-frame-wrap{flex:1;min-height:0;position:relative;background:#0d0d10;}',
      '.lmekb3d-iframe{width:100%;height:100%;border:0;display:block;background:#0d0d10;}',
      '@media(min-width:640px){.lmekb3d-bar-phone{display:inline-flex;}}',
      '@media(max-width:639px){.lmekb3d-fab{bottom:16px;' + posSide + ':16px;height:48px;padding:0 18px;font-size:14px;}.lmekb3d-backdrop{padding:0;align-items:flex-end;}.lmekb3d-dialog{height:94vh;height:94dvh;border-radius:20px 20px 0 0;border-bottom:0;}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensureModal() {
    if (modalEl) return;
    injectStyles();

    modalEl = document.createElement('div');
    modalEl.className = 'lmekb3d-backdrop';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-label', '3D-калькулятор LMEKB Detailing');

    modalEl.innerHTML = [
      '<div class="lmekb3d-dialog">',
      '  <div class="lmekb3d-bar">',
      '    <div class="lmekb3d-bar-brand">',
      '      <span class="lmekb3d-bar-badge">LM</span>',
      '      <span class="lmekb3d-bar-title">LMEKB Detailing · 3D-расчёт стоимости</span>',
      '    </div>',
      '    <div class="lmekb3d-bar-right">',
      '      <a class="lmekb3d-bar-phone" href="tel:+79222232337">+7 (922) 223-23-37</a>',
      '      <button type="button" class="lmekb3d-close" aria-label="Закрыть 3D-калькулятор">✕</button>',
      '    </div>',
      '  </div>',
      '  <div class="lmekb3d-frame-wrap"></div>',
      '</div>'
    ].join('');

    document.body.appendChild(modalEl);

    modalEl.querySelector('.lmekb3d-close').addEventListener('click', closeWidget);
    modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl) closeWidget();
    });
  }

  function mountIframeIfNeeded() {
    ensureModal();
    if (iframeEl) return;
    iframeEl = document.createElement('iframe');
    iframeEl.className = 'lmekb3d-iframe';
    iframeEl.src = baseEmbedUrl;
    iframeEl.title = 'LMEKB Detailing 3D-калькулятор';
    iframeEl.allow = 'clipboard-write';
    modalEl.querySelector('.lmekb3d-frame-wrap').appendChild(iframeEl);
  }

  function openWidget() {
    mountIframeIfNeeded();
    if (isOpen) return;
    isOpen = true;
    prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modalEl.classList.add('is-open');
  }

  function closeWidget() {
    if (!isOpen || !modalEl) return;
    isOpen = false;
    modalEl.classList.remove('is-open');
    document.body.style.overflow = prevBodyOverflow || '';
  }

  function mountFloatingButton() {
    if (!showFloating || document.querySelector('.lmekb3d-fab')) return;
    injectStyles();
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lmekb3d-fab';
    btn.setAttribute('aria-label', 'Открыть 3D-расчёт стоимости детейлинга');
    btn.innerHTML = [
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">',
      '  <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
      '  <path d="M4 7.5 12 12l8-4.5M12 12v9" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
      '</svg>',
      '<span>' + btnLabel.replace(/</g, '&lt;') + '</span>'
    ].join('');
    btn.addEventListener('click', openWidget);
    document.body.appendChild(btn);
  }

  function bindDocumentTriggers() {
    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || typeof target.closest !== 'function') return;

      var explicit = target.closest('[data-lmekb-3d], a[href="#calc3d"], a[href="#lmekb-3d"]');
      if (explicit) {
        e.preventDefault();
        openWidget();
        return;
      }

      if (hijackCta) {
        var btnOrLink = target.closest('a, button');
        if (btnOrLink && !btnOrLink.classList.contains('lmekb3d-fab')) {
          var txt = (btnOrLink.textContent || '').trim().toLowerCase();
          if (txt === 'рассчитать цену' || txt === 'рассчитать стоимость') {
            e.preventDefault();
            e.stopPropagation();
            openWidget();
          }
        }
      }
    }, true);

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) closeWidget();
    });
  }

  function init() {
    mountFloatingButton();
    bindDocumentTriggers();

    // Тихая предзагрузка 3D-сцены в простое, чтобы модальное окно открывалось мгновенно
    var schedulePreload = window.requestIdleCallback || function (cb) { setTimeout(cb, 2400); };
    schedulePreload(function () {
      setTimeout(mountIframeIfNeeded, 1400);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.Lmekb3DWidget = {
    open: openWidget,
    close: closeWidget
  };
})();
