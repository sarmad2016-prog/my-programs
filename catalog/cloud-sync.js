(() => {
  const SUPABASE_URL = "https://csakeghvanblrkjhezbb.supabase.co";
  const SUPABASE_KEY = "sb_publishable_KOAsdw_IdGwE3NlSu7Wlzg_WsxBiEZA";
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  let cloudProducts = [];
  let cloudMode = false;
  let realtimeChannel = null;
  const localAll = window.all;
  const localPut = window.put;
  const localRenderAll = window.renderAll;
  const localEnter = window.enter;

  function msg(error) {
    return error?.message || String(error || "حدث خطأ غير معروف");
  }

  window.all = async function(store) {
    if (store === "products" && cloudMode) return cloudProducts;
    return localAll(store);
  };

  async function getProfile(userId) {
    const { data, error } = await sb.from("catalog_profiles")
      .select("user_id,display_name,role,allowed_price,allowed_categories,is_active")
      .eq("user_id", userId).maybeSingle();
    if (error) throw error;
    if (!data || !data.is_active) throw new Error("هذا الحساب غير مفعّل في كتالوج المنتجات.");
    return data;
  }

  async function signedImage(path) {
    if (!path) return "";
    const { data } = sb.storage.from("catalog-images").getPublicUrl(path);
    return data?.publicUrl || "";
  }

  async function loadCloudCatalog() {
    const [pr, prices] = await Promise.all([
      sb.from("catalog_products").select("*").order("sort_order").order("name"),
      sb.from("catalog_prices").select("*")
    ]);
    if (pr.error) throw pr.error;
    if (prices.error) throw prices.error;

    const priceMap = new Map();
    for (const row of (prices.data || [])) {
      if (!priceMap.has(row.product_id)) priceMap.set(row.product_id, {});
      const target = priceMap.get(row.product_id);
      target[row.price_type] = row.amount;
      target["offer_" + row.price_type] = row.offer_text || "";
    }

    cloudProducts = await Promise.all((pr.data || []).map(async row => {
      const values = priceMap.get(row.id) || {};
      return {
        id: row.id,
        name: row.name || "",
        barcode: row.barcode || "",
        category: row.category || "",
        pack: row.pack || "",
        weight: row.weight || "",
        beautiful: values.beautiful ?? "",
        wholesale: values.wholesale ?? "",
        market: values.market ?? "",
        offerBeautiful: values.offer_beautiful || "",
        offerWholesale: values.offer_wholesale || "",
        offerMarket: values.offer_market || "",
        image_path: row.image_path || "",
        image: await signedImage(row.image_path),
        active: row.active,
        sort_order: row.sort_order || 0
      };
    }));
    cloudMode = true;
    for (const p of cloudProducts) {
      try { await localPut("products", p); } catch (_) {}
    }
    const categorySelect = $("visitorCategory");
    if (categorySelect) {
      const selected = categorySelect.value;
      const categories = [...new Set(cloudProducts.map(p => p.category).filter(Boolean))].sort((a,b) => a.localeCompare(b, "ar"));
      categorySelect.innerHTML = '<option value="">كل التصنيفات</option>' +
        categories.map(c => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join("");
      if (categories.includes(selected)) categorySelect.value = selected;
    }
    if (me) await localRenderAll();
  }

  function subscribeRealtime() {
    if (realtimeChannel) sb.removeChannel(realtimeChannel);
    realtimeChannel = sb.channel("catalog-live-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "catalog_products" }, () => loadCloudCatalog().catch(e => console.warn("Live sync:", e)))
      .on("postgres_changes", { event: "*", schema: "public", table: "catalog_prices" }, () => loadCloudCatalog().catch(e => console.warn("Live sync:", e)))
      .on("postgres_changes", { event: "*", schema: "public", table: "catalog_profiles" }, payload => {
        if (payload.new?.user_id === me?.id && payload.new?.is_active === false) window.logout();
      })
      .subscribe();
  }

  window.enter = function() {
    localEnter();
    $("roleLabel").textContent = me.role === "admin" ? "إدارة سحابية — البيانات مشتركة بين الأجهزة" : "عرض ومزامنة مباشرة حسب صلاحيات الحساب";
  };

  async function loadSessionUser(user) {
    const profile = await getProfile(user.id);
    me = {
      id: user.id,
      user_id: user.id,
      role: profile.role,
      display: profile.display_name || user.email || "مستخدم",
      price: profile.allowed_price || "all",
      cats: profile.allowed_categories || []
    };
    await loadCloudCatalog();
    subscribeRealtime();
    if (profile.role === "admin") await migrateLocalProducts();
    $("login").classList.add("hidden");
    $("app").classList.remove("hidden");
    window.enter();
  }

  async function migrateLocalProducts() {
    const flag = "catalog_local_migration_2026_v1";
    if (localStorage.getItem(flag)) return;
    const localProducts = await localAll("products");
    if (!localProducts.length) {
      localStorage.setItem(flag, "done");
      return;
    }
    const proceed = confirm(
      "وجدت " + localProducts.length + " مادة محفوظة على هذا الجهاز.\n" +
      "تريد نقلها إلى قاعدة البيانات حتى تظهر على أجهزتك الأخرى؟\n" +
      "المواد المطابقة بالباركود ستتحدث، والجديدة ستُضاف. لن نحذف أي مادة من السحابة."
    );
    if (!proceed) return;
    let count = 0;
    for (const p of localProducts) {
      await upsertCloudProduct(p);
      count++;
    }
    localStorage.setItem(flag, "done");
    alert("تم نقل " + count + " مادة إلى قاعدة البيانات.");
    await loadCloudCatalog();
  }

  function formProduct() {
    return {
      id: editing || null,
      name: $("fName").value.trim(),
      barcode: $("fBarcode").value.trim(),
      category: $("fCategory").value.trim(),
      pack: $("fPack").value.trim(),
      weight: $("fWeight").value.trim(),
      beautiful: $("fBeautiful").value,
      wholesale: $("fWholesale").value,
      market: $("fMarket").value,
      offerBeautiful: $("fOfferBeautiful").value.trim(),
      offerWholesale: $("fOfferWholesale").value.trim(),
      offerMarket: $("fOfferMarket").value.trim(),
      image: imageData || ""
    };
  }

  async function uploadImage(dataUrl) {
    if (!dataUrl || !dataUrl.startsWith("data:image/")) return null;
    const blob = await (await fetch(dataUrl)).blob();
    const path = crypto.randomUUID() + ".jpg";
    const { error } = await sb.storage.from("catalog-images").upload(path, blob, {
      contentType: "image/jpeg",
      upsert: false
    });
    if (error) throw error;
    return path;
  }

  async function upsertCloudProduct(p) {
    let current = null;
    if (p.id && cloudProducts.some(x => x.id === p.id)) current = cloudProducts.find(x => x.id === p.id);
    if (!current && p.barcode) current = cloudProducts.find(x => x.barcode === String(p.barcode));
    if (!current && p.name) current = cloudProducts.find(x => x.name === p.name && !p.barcode);
    const id = current?.id || (p.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(p.id) ? p.id : crypto.randomUUID());
    let imagePath = current?.image_path || p.image_path || null;
    if (p.image?.startsWith("data:image/")) imagePath = await uploadImage(p.image);

    const row = {
      id,
      barcode: p.barcode == null || String(p.barcode).trim() === "" ? (current?.barcode || null) : String(p.barcode).trim(),
      name: p.name == null ? (current?.name || "") : String(p.name).trim(),
      category: p.category ?? current?.category ?? "",
      pack: p.pack ?? current?.pack ?? "",
      weight: p.weight ?? current?.weight ?? "",
      image_path: imagePath,
      active: p.active !== false,
      sort_order: Number(p.sort_order || 0),
      updated_at: new Date().toISOString(),
      updated_by: me.id
    };
    const { error: productError } = await sb.from("catalog_products").upsert(row, { onConflict: "id" });
    if (productError) throw productError;

    const priceRows = [
      ["beautiful", p.beautiful ?? current?.beautiful ?? "", p.offerBeautiful ?? current?.offerBeautiful ?? ""],
      ["wholesale", p.wholesale ?? current?.wholesale ?? "", p.offerWholesale ?? current?.offerWholesale ?? ""],
      ["market", p.market ?? current?.market ?? "", p.offerMarket ?? current?.offerMarket ?? ""]
    ].map(([price_type, amount, offer_text]) => ({
      product_id: id,
      price_type,
      amount: amount === "" || amount == null ? null : Number(amount),
      offer_text: offer_text || "",
      updated_at: new Date().toISOString(),
      updated_by: me.id
    }));
    const { error: priceError } = await sb.from("catalog_prices")
      .upsert(priceRows, { onConflict: "product_id,price_type" });
    if (priceError) throw priceError;
    const cached = {
      id, name: row.name, barcode: row.barcode || "", category: row.category,
      pack: row.pack, weight: row.weight, image_path: imagePath || "",
      image: p.image?.startsWith("data:image/") ? p.image : (current?.image || ""),
      beautiful: p.beautiful ?? current?.beautiful ?? "", wholesale: p.wholesale ?? current?.wholesale ?? "", market: p.market ?? current?.market ?? "",
      offerBeautiful: p.offerBeautiful ?? current?.offerBeautiful ?? "", offerWholesale: p.offerWholesale ?? current?.offerWholesale ?? "",
      offerMarket: p.offerMarket ?? current?.offerMarket ?? "", active: row.active, sort_order: row.sort_order
    };
    cloudProducts = cloudProducts.filter(x => x.id !== id && (!row.barcode || x.barcode !== row.barcode));
    cloudProducts.push(cached);
    return id;
  }

  window.enterVisitor = async function() {
    const display = $("visitorName").value.trim();
    const price = $("visitorPrice").value;
    const category = $("visitorCategory").value;
    if (!display) { alert("اكتب اسمك أولاً."); $("visitorName").focus(); return; }
    if (!cloudProducts.length) {
      try { await loadCloudCatalog(); }
      catch (error) { alert("تعذر تحميل الكتالوج: " + msg(error)); return; }
    }
    me = { role: "rep", display, price, cats: category ? [category] : [] };
    activeCat = category || "الكل";
    await window.enter();
    subscribeRealtime();
  };

  window.login = async function() {
    const email = $("loginUser").value.trim();
    const password = $("loginPass").value;
    if (!email || !password) { alert("أدخل البريد الإلكتروني وكلمة المرور."); return; }
    const btn = document.querySelector('#login button[onclick="login()"]');
    if (btn) btn.disabled = true;
    try {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await loadSessionUser(data.user);
    } catch (error) {
      alert("تعذر تسجيل الدخول: " + msg(error));
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  window.logout = async function() {
    try { await sb.auth.signOut(); } catch (_) {}
    me = null;
    $("app").classList.add("hidden");
    $("login").classList.remove("hidden");
    $("loginPass").value = "";
    $("visitorName").value = "";
    activeCat = "الكل";
  };

  window.renderUsers = async function() {
    const el = $("usersList");
    if (el) el.innerHTML = "";
  };

  // Use the cloud record directly when opening the edit form.
  window.editProduct = async function(id) {
    try {
      const p = cloudProducts.find(item => String(item.id) === String(id));
      if (!p) throw new Error("لم يتم العثور على المادة في بيانات السحابة. حدّث الصفحة وحاول مرة ثانية.");
      editing = p.id;
      const fields = {
        fName: p.name, fBarcode: p.barcode, fCategory: p.category,
        fPack: p.pack, fWeight: p.weight, fBeautiful: p.beautiful,
        fWholesale: p.wholesale, fMarket: p.market,
        fOfferBeautiful: p.offerBeautiful, fOfferWholesale: p.offerWholesale,
        fOfferMarket: p.offerMarket
      };
      for (const [id, value] of Object.entries(fields)) $(id).value = value ?? "";
      imageData = p.image || "";
      $("imagePreview").src = imageData;
      $("imagePreview").classList.toggle("hidden", !imageData);
      $("productFormTitle").textContent = "تعديل مادة";
      $("productFormTitle").scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
      alert("تعذر فتح التعديل: " + msg(error));
    }
  };

  window.saveProduct = async function() {
    const p = formProduct();
    if (!p.name) { alert("اكتب اسم المادة"); return; }
    try {
      await upsertCloudProduct(p);
      editing = null;
      window.clearForm();
      await loadCloudCatalog();
      alert("تم حفظ المادة ومزامنتها على جميع الأجهزة.");
    } catch (error) {
      alert("تعذر حفظ المادة: " + msg(error));
    }
  };

  window.deleteProduct = async function(id) {
    if (me?.role !== "admin") { alert("الحذف متاح للمسؤول فقط."); return; }
    if (!confirm("تأكيد حذف المادة من جميع الأجهزة؟")) return;
    try {
      const p = cloudProducts.find(x => String(x.id) === String(id));
      const { error: priceError } = await sb.from("catalog_prices").delete().eq("product_id", id);
      if (priceError) throw priceError;
      const { data: deleted, error } = await sb.from("catalog_products").delete().eq("id", id).select("id");
      if (error) throw error;
      if (!deleted?.length) throw new Error("لم يتم حذف المادة. تأكد من صلاحيات المسؤول ثم حدّث الصفحة.");
      if (p?.image_path) {
        const { error: imageError } = await sb.storage.from("catalog-images").remove([p.image_path]);
        if (imageError) console.warn("Image cleanup:", imageError.message);
      }
      await loadCloudCatalog();
      alert("تم حذف المادة.");
    } catch (error) {
      alert("تعذر حذف المادة: " + msg(error));
    }
  };

  window.renderAdmin = async function(ps) {
    const root = $("adminProducts");
    root.innerHTML = '<table><thead><tr><th>المادة</th><th>الباركود</th><th>التصنيف</th><th>جميلة</th><th>جملة</th><th>ماركت</th><th>إجراء</th></tr></thead><tbody>' +
      ps.map(p => '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.barcode) + '</td><td>' + esc(p.category) +
      '</td><td>' + fmt(p.beautiful) + '</td><td>' + fmt(p.wholesale) + '</td><td>' + fmt(p.market) +
      '</td><td><button type="button" class="small secondary" data-edit-id="' + esc(p.id) + '">تعديل</button> ' +
      '<button type="button" class="small danger" data-delete-id="' + esc(p.id) + '">حذف</button></td></tr>').join("") +
      '</tbody></table>';
    root.querySelectorAll("[data-edit-id]").forEach(button => {
      button.addEventListener("click", () => window.editProduct(button.dataset.editId));
    });
    root.querySelectorAll("[data-delete-id]").forEach(button => {
      button.addEventListener("click", () => window.deleteProduct(button.dataset.deleteId));
    });
  };

  window.confirmImport = async function() {
    const rows = window.pendingImport || [];
    if (!rows.length) { alert("ماكو مواد جاهزة للاستيراد."); return; }
    const button = document.querySelector("#importPreview button");
    if (button) { button.disabled = true; button.textContent = "جارٍ الحفظ..."; }
    let saved = 0;
    try {
      for (const row of rows) {
        await upsertCloudProduct(row);
        saved++;
      }
      window.pendingImport = null;
      if (typeof cancelImport === "function") cancelImport();
      await loadCloudCatalog();
      alert("تم الحفظ بنجاح.\nعدد المواد التي تم استيرادها: " + saved);
    } catch (error) {
      await loadCloudCatalog().catch(() => {});
      alert("تم حفظ " + saved + " مادة من أصل " + rows.length + ".\nتعذر إكمال الاستيراد: " + msg(error));
    } finally {
      if (button) { button.disabled = false; button.textContent = "حفظ واستيراد المواد"; }
    }
  };

  window.saveUser = async function() {
    const email = $("uName").value.trim();
    const password = $("uPass").value;
    const display = $("uDisplay").value.trim();
    const price = $("uPrice").value;
    const cats = $("uCats").value.split(/[،,]/).map(x => x.trim()).filter(Boolean);
    if (!email || !password || !display) {
      alert("أدخل البريد الإلكتروني وكلمة المرور واسم المندوب.");
      return;
    }
    try {
      const { data, error } = await sb.functions.invoke("catalog-create-rep", {
        body: {
          email,
          password,
          display_name: display,
          allowed_price: price,
          allowed_categories: cats
        }
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      ["uName", "uPass", "uDisplay", "uCats"].forEach(id => $(id).value = "");
      await window.renderUsers();
      alert("تم إنشاء حساب المندوب وحفظ صلاحياته على السحابة.");
    } catch (error) {
      alert("تعذر إنشاء حساب المندوب: " + msg(error));
    }
  };

  window.renderUsers = async function() {
    const { data, error } = await sb.from("catalog_profiles")
      .select("user_id,display_name,role,allowed_price,allowed_categories,is_active")
      .order("display_name");
    if (error) {
      $("usersList").innerHTML = '<p class="muted">تعذر تحميل حسابات المندوبين: ' + esc(msg(error)) + '</p>';
      return;
    }
    const priceNames = { beautiful: "جميلة", wholesale: "جملة", market: "ماركت" };
    $("usersList").innerHTML = data?.length
      ? '<table><tr><th>الاسم</th><th>الدور</th><th>السعر</th><th>التصنيفات</th><th>الحالة</th><th>إجراء</th></tr>' +
        data.map(u => '<tr><td>' + esc(u.display_name) + '<br><small>' + esc(u.user_id) + '</small></td><td>' +
          (u.role === "admin" ? "مسؤول" : "مندوب") + '</td><td>' + (priceNames[u.allowed_price] || "الكل") +
          '</td><td>' + esc((u.allowed_categories || []).join("، ") || "الكل") +
          '</td><td>' + (u.is_active ? "مفعّل" : "موقوف") +
          '</td><td>' + (u.role === "rep" ? '<button class="small ' + (u.is_active ? "danger" : "secondary") + '" onclick="toggleRep(' + JSON.stringify(u.user_id) + ',' + (!u.is_active) + ')">' + (u.is_active ? "إيقاف" : "تفعيل") + '</button>' : "—") +
          '</td></tr>').join("") + '</table>'
      : '<p class="muted">لا توجد حسابات.</p>';
  };

  window.toggleRep = async function(userId, active) {
    try {
      const { error } = await sb.from("catalog_profiles").update({ is_active: active, updated_at: new Date().toISOString() }).eq("user_id", userId);
      if (error) throw error;
      await window.renderUsers();
    } catch (error) { alert("تعذر تحديث الحساب: " + msg(error)); }
  };

  window.removeUser = async function(userId) { return window.toggleRep(userId, false); };

  window.backup = async function() {
    try {
      const { data: profiles, error } = await sb.from("catalog_profiles").select("*");
      if (error) throw error;
      const data = { products: cloudProducts, profiles, createdAt: new Date().toISOString(), source: "Supabase product-catalog" };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      a.download = "كتالوج-نسخة-احتياطية.json";
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (error) { alert("تعذر إنشاء النسخة: " + msg(error)); }
  };

  window.restore = function(input) {
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data.products)) throw new Error("الملف لا يحتوي قائمة المواد.");
        if (!confirm("سيتم إضافة/تحديث المواد في قاعدة البيانات. لن تُحذف المواد الأخرى. متابعة؟")) return;
        for (const p of data.products) await upsertCloudProduct(p);
        await loadCloudCatalog();
        alert("اكتملت استعادة المواد إلى السحابة.");
      } catch (error) { alert("تعذرت الاستعادة: " + msg(error)); }
      finally { input.value = ""; }
    };
    reader.readAsText(file);
  };

  async function start() {
    try {
      await window.ready();
      $("app").classList.add("hidden");
      $("login").classList.remove("hidden");
      const { data, error } = await sb.auth.getSession();
      if (error) throw error;
      if (data.session?.user) {
        await loadSessionUser(data.session.user);
      } else {
        me = { role: "rep", display: "", price: "beautiful", cats: [] };
        await loadCloudCatalog();
        subscribeRealtime();
      }
    } catch (error) {
      $("login").classList.remove("hidden");
      $("app").classList.add("hidden");
      console.warn("Catalog cloud startup:", error);
    }
  }

  sb.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
      cloudMode = false;
      if ($("app")) $("app").classList.add("hidden");
      if ($("login")) $("login").classList.remove("hidden");
    }
  });

  window.addEventListener("online", () => {
    if (me?.id) loadCloudCatalog().catch(e => console.warn("Cloud refresh:", e));
  });

  window.addEventListener("load", () => {
    start();
  });
})();