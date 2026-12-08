(() => {
  'use strict';
  let deferredPrompt = null;
  let start = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    if (start) start();
  });
  let appInstalled = false;
  window.addEventListener('appinstalled', () => {
    appInstalled = true;
    document.getElementById('szInstallBanner')?.remove();
  });

  start = () => {
    const path = location.pathname;
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      const scanner = path.includes('/s.scaner/');
      const sin = path.includes('/sin/');
      const swUrl = (scanner || sin) ? './sw.js' : '../sw.js';
      const swScope = (scanner || sin) ? './' : '../';
      navigator.serviceWorker.register(swUrl,{scope:swScope}).catch(()=>{});
    }
    const config = path.includes('/cv/') ? {key:'cv',name:'منشئ السيرة الذاتية'}
      : path.includes('/s.scaner/') ? {key:'scanner',name:'سكنر'}
      : path.includes('/sin/') ? {key:'sin',name:'سين'}
      : path.includes('/masroofati/') ? {key:'masroofati',name:'مصروفاتي'}
      : path.includes('/games/') ? {key:'games',name:'ساحة الألعاب'}
      : path.includes('/library/') ? {key:'library',name:'مكتبتي الرقمية'}
      : null;
    const alreadyInstalledHere = () => {
      const isStandaloneNow = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        navigator.standalone === true;
      if (config.key !== 'masroofati' || !isStandaloneNow) return false;
      try { return localStorage.getItem('sarmad-zone-installed-masroofati') === '1'; }
      catch (_) { return false; }
    };
    if (!config || appInstalled || alreadyInstalledHere() || document.getElementById('szInstallBanner')) return;

    const standalone = () =>
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      navigator.standalone === true;
    const fromLibrary = config.key !== 'library' && (
      new URLSearchParams(location.search).get('szfrom') === 'library' ||
      (document.referrer && (() => {
        try { return new URL(document.referrer).pathname.includes('/library/'); }
        catch (_) { return false; }
      })())
    );
    if (standalone() && !fromLibrary) return;

    // لا نظهر زر تثبيت وهمياً: يظهر فقط بعد أن يؤكد المتصفح أن التطبيق قابل للتثبيت.
    if (!deferredPrompt) return;

    const style = document.createElement('style');
    style.textContent = `
      #szInstallBanner {
        position: sticky; top: 0; z-index: 2147483000;
        width: min(560px,calc(100% - 20px)); margin: 10px auto; padding: 10px 12px;
        display: flex !important; visibility: visible !important; opacity: 1 !important;
        align-items: center; gap: 10px; border: 1px solid rgba(220,190,117,.75);
        border-radius: 17px; background: linear-gradient(112deg,#0d3f29 0%,#1b6545 68%,#267650 100%);
        color: #fff; box-shadow: 0 8px 28px rgba(9,43,28,.25),inset 0 1px 0 rgba(255,255,255,.16);
        direction: rtl; font-family: Tahoma,Arial,sans-serif;
        transition: transform .28s ease,opacity .24s ease; touch-action: pan-y;
      }
      #szInstallBanner.sz-dismissed { transform: translateY(-150%); opacity: 0 !important; pointer-events: none; }
      #szInstallBanner .sz-install-mark {
        width:38px;height:38px;flex:0 0 38px;display:grid;place-items:center;border-radius:12px;
        color:#ffedbd;background:rgba(255,255,255,.13);border:1px solid rgba(255,225,166,.32);font-size:21px;
      }
      #szInstallBanner .sz-install-copy {flex:1;min-width:0}
      #szInstallBanner .sz-install-title {display:block;margin:0 0 3px;font-size:13px;line-height:1.4;font-weight:800;color:#fff}
      #szInstallBanner .sz-install-sub {display:block;font-size:11px;line-height:1.5;color:rgba(255,255,255,.82)}
      #szInstallBanner .sz-install-action {
        flex:0 0 auto;border:0;border-radius:11px;padding:9px 13px;color:#25351f;
        background:linear-gradient(135deg,#ffe6a7,#d9ad52);font:800 12px Tahoma,Arial,sans-serif;cursor:pointer;white-space:nowrap;
      }
      #szInstallBanner .sz-install-close {
        align-self:flex-start;flex:0 0 22px;width:22px;height:22px;padding:0;border:0;border-radius:50%;
        background:rgba(255,255,255,.13);color:#fff;font:16px/22px Arial,sans-serif;cursor:pointer;
      }
      #szInstallBanner .sz-install-hint {display:none;margin-top:5px;font-size:10px;line-height:1.5;color:#ffe6a7}
      #szInstallBanner .sz-install-hint.show {display:block}
      @media(max-width:380px) {
        #szInstallBanner {gap:7px;padding:9px;border-radius:14px}
        #szInstallBanner .sz-install-mark {width:33px;height:33px;flex-basis:33px}
        #szInstallBanner .sz-install-title {font-size:12px}
        #szInstallBanner .sz-install-sub {font-size:10px}
        #szInstallBanner .sz-install-action {padding:8px 10px;font-size:11px}
      }
    `;
    document.head.appendChild(style);

    const banner = document.createElement('aside');
    banner.id = 'szInstallBanner';
    banner.setAttribute('role','region');
    banner.setAttribute('aria-label','تثبيت التطبيق');
    banner.innerHTML = `
      <span class="sz-install-mark" aria-hidden="true">⬇</span>
      <span class="sz-install-copy">
        <span class="sz-install-title">ثبّت ${config.name} على جهازك</span>
        <span class="sz-install-sub">وصول أسرع وفتح مستقل من شاشة جهازك</span>
        <span class="sz-install-hint" id="szInstallHint"></span>
      </span>
      <button class="sz-install-action" type="button">تثبيت</button>
      <button class="sz-install-close" type="button" aria-label="إخفاء التنبيه">×</button>
    `;
    document.body.insertBefore(banner, document.body.firstChild);

    let touchStartY = null, dismissed = false;
    const hideForNow = () => {
      if (dismissed) return;
      dismissed = true;
      banner.classList.add('sz-dismissed');
      setTimeout(() => banner.remove(), 320);
    };
    banner.querySelector('.sz-install-close').addEventListener('click',hideForNow);
    banner.addEventListener('touchstart',e => {
      if (e.touches && e.touches.length) touchStartY = e.touches[0].clientY;
    },{passive:true});
    banner.addEventListener('touchend',e => {
      if (touchStartY === null || !e.changedTouches || !e.changedTouches.length) return;
      if (e.changedTouches[0].clientY - touchStartY < -35) hideForNow();
      touchStartY = null;
    },{passive:true});

    const hint = banner.querySelector('#szInstallHint');
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    banner.querySelector('.sz-install-action').addEventListener('click',async () => {
      if (standalone() && !fromLibrary) { banner.remove(); return; }
      if (deferredPrompt) {
        const promptEvent = deferredPrompt;
        deferredPrompt = null;
        try {
          await promptEvent.prompt();
          await promptEvent.userChoice;
        } catch (_) {}
        banner.remove();
        return;
      }
    });

    const legacy = document.createElement('style');
    legacy.textContent = '#seenInstallBtn,#seenInstallHelp,.install-btn,#installToast{display:none!important}';
    document.head.appendChild(legacy);

  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();