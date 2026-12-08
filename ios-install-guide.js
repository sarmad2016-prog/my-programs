(() => {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('ios-install-guide') !== '1') return;
    url.searchParams.delete('ios-install-guide');
    window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);

    const style = document.createElement('style');
    style.textContent = `
      #sarmadIosInstallGuide{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:18px;background:rgba(4,18,12,.72);backdrop-filter:blur(7px);font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;direction:rtl}
      #sarmadIosInstallGuide .ios-card{width:min(440px,100%);max-height:90vh;overflow:auto;background:#fff;border:1px solid #e4d39e;border-radius:22px;padding:22px 20px;box-shadow:0 22px 70px rgba(0,0,0,.32);color:#173b2b}
      #sarmadIosInstallGuide .ios-mark{width:52px;height:52px;margin:0 auto 10px;border-radius:16px;display:grid;place-items:center;background:linear-gradient(145deg,#0c5638,#168253);color:#ffe5a0;font-size:26px;box-shadow:0 7px 20px rgba(12,86,56,.2)}
      #sarmadIosInstallGuide h2{text-align:center;font-size:20px;margin:0 0 6px;color:#10452f}
      #sarmadIosInstallGuide .ios-intro{text-align:center;color:#607166;font-size:13px;line-height:1.8;margin:0 0 14px}
      #sarmadIosInstallGuide ol{margin:0;padding:0 22px 0 0;display:grid;gap:10px}
      #sarmadIosInstallGuide li{padding-right:3px;font-size:14px;line-height:1.8;color:#28483a}
      #sarmadIosInstallGuide li::marker{color:#b58a31;font-weight:800}
      #sarmadIosInstallGuide .ios-tip{margin:15px 0 0;padding:10px 12px;border-radius:12px;background:#f5f7ef;border:1px solid #e6e8d8;color:#59644d;font-size:12px;line-height:1.8}
      #sarmadIosInstallGuide button{width:100%;margin-top:17px;padding:12px;border:0;border-radius:12px;background:linear-gradient(120deg,#f6dfa0,#d3a33f,#f4dc97);color:#26351f;font-size:14px;font-weight:800;cursor:pointer;box-shadow:0 5px 16px rgba(155,119,38,.2)}
    `;
    document.head.appendChild(style);

    const overlay = document.createElement('div');
    overlay.id = 'sarmadIosInstallGuide';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'sarmadIosGuideTitle');
    overlay.innerHTML = `
      <section class="ios-card">
        <div class="ios-mark" aria-hidden="true">＋</div>
        <h2 id="sarmadIosGuideTitle">ثبّت البرنامج على iPhone</h2>
        <p class="ios-intro">اتبع الخطوات التالية لإضافة البرنامج إلى الشاشة الرئيسية وفتحه مثل التطبيقات.</p>
        <ol>
          <li>اضغط زر المشاركة في Safari أسفل الشاشة أو أعلاها.</li>
          <li>من القائمة اختر «إضافة إلى الشاشة الرئيسية».</li>
          <li>إذا ظهر خيار «فتح كتطبيق ويب»، فعّله.</li>
          <li>اضغط «إضافة» أعلى الشاشة.</li>
        </ol>
        <p class="ios-tip">ستجد أيقونة البرنامج على الشاشة الرئيسية. إذا لم يظهر خيار «إضافة إلى الشاشة الرئيسية»، تأكد أنك تفتح الصفحة باستخدام Safari.</p>
        <button type="button">فهمت</button>
      </section>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.querySelector('button').addEventListener('click', close);
    overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
  } catch (error) {
    console.warn('تعذر عرض إرشادات تثبيت iPhone:', error);
  }
})();