import React, { useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Wallet, Plus, Search, CalendarDays, ChevronDown, MoreHorizontal, TrendingUp, ReceiptText, PiggyBank, LayoutDashboard, Tags, FileChartColumn, Settings2, X, Check, AlertCircle } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Badge } from "../components/Badge";
import { useFinance } from "../helpers/useFinance";
import styles from "./_index.module.css";

const money = (n: number) => `${Math.abs(n).toLocaleString("en-US")} د.ع`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };

export default function HomePage() {
  const { data, isFetching, addTransaction, isSaving, saveBudget, addCategory, isSavingCategory } = useFinance();
  const entries = data?.transactions ?? [];
  const categories = data?.categories ?? [];
  const [dialog, setDialog] = useState(false);
  const [budgetDialog, setBudgetDialog] = useState(false);
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [categoryKind, setCategoryKind] = useState<"expense" | "income">("expense");
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [budgetValue, setBudgetValue] = useState("");
  const [filter, setFilter] = useState("الكل");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("الرئيسية");
  const [error, setError] = useState("");
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isIos, setIsIos] = useState(false);
  useEffect(() => {
    setIsIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !("standalone" in navigator && (navigator as any).standalone));
    const capture = (event: Event) => { event.preventDefault(); setInstallPrompt(event); };
    window.addEventListener("beforeinstallprompt", capture);
    return () => window.removeEventListener("beforeinstallprompt", capture);
  }, []);
  const installApp = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } else if (isIos) {
      alert("لتثبيت مصروفاتي على الآيفون: اضغط مشاركة في Safari ثم اختر إضافة إلى الشاشة الرئيسية.");
    } else {
      alert("لتثبيت مصروفاتي: افتح قائمة المتصفح واختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية.");
    }
  };
  const month = today().slice(0,7);
  const monthEntries = entries.filter(x => x.date.startsWith(month));
  const totals = useMemo(() => ({ income: monthEntries.filter(x => x.kind === "income").reduce((a,x)=>a+x.amount,0), expense: monthEntries.filter(x => x.kind === "expense").reduce((a,x)=>a+x.amount,0) }), [monthEntries]);
  const budget = data?.budget ?? 0;
  const visible = entries.filter(x => (filter === "الكل" || (filter === "المصروفات" ? x.kind === "expense" : x.kind === "income")) && `${x.title} ${x.category}`.includes(search));
  const expenseCategories = categories.filter(x=>x.kind==="expense");
  const incomeCategories = categories.filter(x=>x.kind==="income");
  const chosenCategories = categories.filter(x=>x.kind===kind);
  const addEntry = async () => {
    if (!title.trim() || !amount || Number(amount)<=0 || !categoryId) return;
    setError("");
    try {
      await addTransaction({ title:title.trim(), categoryId, kind, amount:Number(amount), date, method:"cash" });
      setTitle(""); setAmount(""); setDialog(false);
    } catch(e) { setError(e instanceof Error ? e.message : "تعذر الحفظ"); }
  };
  const createCategory = async () => {
    if (!categoryName.trim()) return;
    setError("");
    try { await addCategory({ name: categoryName.trim(), kind: categoryKind }); setCategoryName(""); setCategoryDialog(false); }
    catch(e) { setError(e instanceof Error ? e.message : "تعذر إضافة التصنيف"); }
  };
  const navigate = (name: string) => { setActive(name); const target: Record<string,string> = { "الرئيسية":"dashboard-top", "الحركات المالية":"transactions-section", "التصنيفات":"category-section", "الميزانيات":"budget-section", "التقارير":"reports-section" }; document.getElementById(target[name])?.scrollIntoView({ behavior:"smooth", block:"start" }); };
  const setBudget = async () => {
    if (budgetValue==="" || Number(budgetValue)<0) return;
    setError("");
    try { await saveBudget({ month: month+"-01", amount:Number(budgetValue) }); setBudgetDialog(false); setBudgetValue(""); }
    catch(e) { setError(e instanceof Error ? e.message : "تعذر حفظ الميزانية"); }
  };
  return <div className={styles.app} dir="rtl">
    <link rel="manifest" href="/manifest.json" />
    <meta name="theme-color" content="#183d2c" />
    <aside className={styles.sidebar}>
      <div className={styles.brand}><div className={styles.brandMark}><img src="/_cdn/static/87b6deb1-daa9-4f3f-abe7-dea1b15cc091-sarmad-app-icon.png" alt="شعار"/></div><div><strong>مصروفاتي</strong><small>إدارة المصاريف</small></div></div>
      <div className={styles.navLabel}>القائمة الرئيسية</div>
      {[{n:"الرئيسية",i:LayoutDashboard},{n:"الحركات المالية",i:ReceiptText},{n:"التصنيفات",i:Tags},{n:"الميزانيات",i:PiggyBank},{n:"التقارير",i:FileChartColumn}].map(({n,i:Icon})=><button key={n} onClick={()=>navigate(n)} className={`${styles.navItem} ${active===n?styles.navActive:""}`}><Icon size={18}/><span>{n}</span>{n==="الحركات المالية"&&<span className={styles.navCount}>{entries.length}</span>}</button>)}
      <div className={styles.sidebarBottom}><div className={styles.tip}><div className={styles.tipIcon}><TrendingUp size={17}/></div><b>خطوة نحو تنظيم أفضل</b><p>سجّل حركاتك المالية أولاً بأول حتى تبقى صورتك واضحة.</p><button onClick={()=>setDialog(true)}>أضف حركة جديدة <ArrowUpRight size={14}/></button></div><button className={styles.navItem}><Settings2 size={18}/>الإعدادات</button></div>
    </aside>
    <main className={styles.main}>
      <header className={styles.topbar}><div className={styles.breadcrumb}>مصروفاتي <span>/</span> <b>{active}</b></div><div className={styles.topActions}><span className={styles.today}><CalendarDays size={15}/> {new Date().toLocaleDateString("ar-IQ",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</span><Button variant="outline" size="sm" onClick={installApp}>تثبيت التطبيق</Button><Button variant="primary" onClick={()=>{setKind("expense");setCategoryId("");setDialog(true)}}><Plus size={17}/> إضافة حركة</Button></div></header>
      <div className={styles.content}>
        <section className={styles.welcome} id="dashboard-top"><div><div className={styles.eyebrow}>ملخصك المالي</div><h1>أهلاً بك، <em>هذه لمحة عن أموالك.</em></h1><p>تابع دخلك ومصاريفك وخلي حساباتك دائماً مرتبة.</p></div><div className={styles.period}><CalendarDays size={16}/> هذا الشهر <ChevronDown size={15}/></div></section>
        {error&&<div className={styles.error}><AlertCircle size={16}/>{error}</div>}
        <section className={styles.stats} id="budget-section">
          <div className={`${styles.statCard} ${styles.balanceCard}`}><div className={styles.statTop}><span>صافي الحركة هذا الشهر</span><span className={styles.statIcon}><Wallet size={18}/></span></div><strong>{money(totals.income-totals.expense)}</strong><small>الإيرادات مطروحاً منها المصروفات</small><div className={styles.balanceLine}><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/></div></div>
          <div className={styles.statCard}><div className={styles.statTop}><span>إجمالي الإيرادات</span><span className={`${styles.statIcon} ${styles.incomeIcon}`}><ArrowDownLeft size={18}/></span></div><strong>{money(totals.income)}</strong><small className={styles.statFoot}>خلال الشهر الحالي</small><div className={styles.miniBar}><span style={{width:totals.income?"100%":"0%"}}/></div></div>
          <div className={styles.statCard}><div className={styles.statTop}><span>إجمالي المصروفات</span><span className={`${styles.statIcon} ${styles.expenseIcon}`}><ArrowUpRight size={18}/></span></div><strong>{money(totals.expense)}</strong><small className={styles.statFoot}>خلال الشهر الحالي</small><div className={`${styles.miniBar} ${styles.expenseBar}`}><span style={{width:budget? `${Math.min(100,totals.expense/budget*100)}%` : "0%"}}/></div></div>
          <div className={styles.statCard}><div className={styles.statTop}><span>الميزانية المتبقية</span><span className={`${styles.statIcon} ${styles.budgetIcon}`}><PiggyBank size={18}/></span></div><strong>{budget?money(budget-totals.expense):"غير محددة"}</strong><small className={styles.statFoot}>{budget? `من ميزانية ${money(budget)}` : "حدد ميزانيتك الشهرية"}</small><div className={styles.budgetTrack}><span style={{width:budget?`${Math.min(100,totals.expense/budget*100)}%`:"0%"}}/></div><button className={styles.budgetEdit} onClick={()=>{setBudgetValue(String(budget||""));setBudgetDialog(true)}}>{budget?"تعديل الميزانية":"تحديد الميزانية"}</button></div>
        </section>
        <section className={styles.middleGrid} id="reports-section">
          <div className={styles.panel}><div className={styles.panelHead}><div><h2>نظرة على التدفق المالي</h2><p>ملخص الحركات المسجلة حسب الشهر</p></div><span className={styles.moreBtn}>هذا الشهر</span></div><div className={styles.chartArea}><div className={styles.chartY}><span>الإيرادات</span><span>المصروفات</span><span>الرصيد</span></div><div className={styles.chart}><div className={styles.gridLines}><i/><i/><i/><i/></div><div className={styles.flowSummary}><div><b>{money(totals.income)}</b><span>إيرادات</span></div><div><b>{money(totals.expense)}</b><span>مصروفات</span></div><div><b>{money(totals.income-totals.expense)}</b><span>الصافي</span></div></div></div></div><div className={styles.legend}><span><i className={styles.legendIncome}/> الإيرادات</span><span><i className={styles.legendExpense}/> المصروفات</span></div></div>
          <div className={styles.panel} id="category-section"><div className={styles.panelHead}><div><h2>التصنيفات</h2><p>توزيع المصروفات حسب التصنيف لهذا الشهر</p></div><Button variant="outline" size="sm" onClick={()=>setCategoryDialog(true)}><Plus size={14}/> إضافة تصنيف</Button></div><div className={styles.categorySummary}>{expenseCategories.length===0||totals.expense===0?<div className={styles.noChart}>تظهر تفاصيل التوزيع بعد تسجيل المصروفات</div>:expenseCategories.map((c,i)=>{const value=monthEntries.filter(x=>x.kind==="expense"&&x.category===c.name).reduce((a,x)=>a+x.amount,0);if(!value)return null;return <div className={styles.categoryRow} key={c.id}><div><i style={{background:c.color}}/><span>{c.name}</span><b>{Math.round(value/totals.expense*100)}٪</b></div><div className={styles.categoryTrack}><span style={{width:`${value/totals.expense*100}%`,background:c.color}}/></div></div>})}</div></div>
        </section>
        <section className={styles.panel} id="transactions-section"><div className={styles.panelHead}><div><h2>آخر الحركات المالية</h2><p>كل الإيرادات والمصروفات المسجلة مؤخراً</p></div><Button variant="outline" size="sm" onClick={()=>setActive("الحركات المالية")}>عرض كل الحركات <ArrowUpRight size={14}/></Button></div><div className={styles.tableTools}><div className={styles.searchBox}><Search size={16}/><Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث عن حركة أو تصنيف..."/></div><div className={styles.filters}>{["الكل","الإيرادات","المصروفات"].map(f=><button key={f} onClick={()=>setFilter(f)} className={filter===f?styles.filterActive:""}>{f}</button>)}</div></div><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>البيان</th><th>التصنيف</th><th>التاريخ</th><th>طريقة الدفع</th><th>المبلغ</th><th/></tr></thead><tbody>{visible.map(x=><tr key={x.id}><td><div className={styles.entryTitle}><span className={x.kind==="income"?styles.entryIncome:styles.entryExpense}>{x.kind==="income"?<ArrowDownLeft size={16}/>:<ArrowUpRight size={16}/>}</span><b>{x.title}</b></div></td><td><Badge variant="secondary">{x.category}</Badge></td><td>{new Date(x.date+"T12:00:00").toLocaleDateString("ar-IQ")}</td><td>{x.method==="cash"?"نقداً":x.method==="transfer"?"تحويل":"بطاقة"}</td><td className={x.kind==="income"?styles.amountIn:styles.amountOut}>{x.kind==="income"?"+":"−"}{money(x.amount)}</td><td><button className={styles.iconBtn}><MoreHorizontal size={17}/></button></td></tr>)}</tbody></table>{isFetching&&entries.length===0?<div className={styles.empty}>جاري تحميل الحركات المالية...</div>:visible.length===0&&<div className={styles.empty}>ماكو حركات مسجلة بعد. اضغط «إضافة حركة» حتى تسجل أول عملية.</div>}</div></section>
        <footer className={styles.footer}>مصروفاتي <span>•</span> جميع الحقوق محفوظة © 2026 <span>•</span> sarmad | مكتبتي الرقمية</footer>
      </div>
    </main>
    {dialog&&<div className={styles.modalBackdrop} onMouseDown={e=>{if(e.target===e.currentTarget)setDialog(false)}}><div className={styles.modal}><div className={styles.modalHead}><div><h2>إضافة حركة مالية</h2><p>سجّل إيراد أو مصروف جديد</p></div><button onClick={()=>setDialog(false)} className={styles.iconBtn}><X size={19}/></button></div><div className={styles.kindSwitch}><button className={kind==="expense"?styles.kindSelectedExpense:""} onClick={()=>{setKind("expense");setCategoryId("")}}><ArrowUpRight size={16}/> مصروف</button><button className={kind==="income"?styles.kindSelectedIncome:""} onClick={()=>{setKind("income");setCategoryId("")}}><ArrowDownLeft size={16}/> إيراد</button></div><label>البيان</label><Input value={title} onChange={e=>setTitle(e.target.value)} placeholder="مثلاً: فاتورة كهرباء أو دفعة مشروع"/><label>المبلغ (دينار عراقي)</label><Input type="number" min="1" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0"/><label>التصنيف</label><div className={styles.categoryChoices}>{chosenCategories.map(c=><button type="button" key={c.id} className={categoryId===c.id?styles.categoryChosen:""} onClick={()=>setCategoryId(c.id)}>{c.name}</button>)}</div><label>التاريخ</label><Input type="date" value={date} onChange={e=>setDate(e.target.value)}/>{error&&<div className={styles.error}>{error}</div>}<div className={styles.modalActions}><Button variant="outline" onClick={()=>setDialog(false)}>إلغاء</Button><Button onClick={addEntry} disabled={isSaving||!title.trim()||!amount||Number(amount)<=0||!categoryId}>{isSaving?"جارٍ الحفظ...":<><Check size={16}/> حفظ الحركة</>}</Button></div></div></div>}
    {categoryDialog&&<div className={styles.modalBackdrop} onMouseDown={e=>{if(e.target===e.currentTarget)setCategoryDialog(false)}}><div className={styles.modal}><div className={styles.modalHead}><div><h2>إضافة تصنيف</h2><p>أنشئ تصنيفاً جديداً للحركات المالية</p></div><button onClick={()=>setCategoryDialog(false)} className={styles.iconBtn}><X size={19}/></button></div><div className={styles.kindSwitch}><button className={categoryKind==="expense"?styles.kindSelectedExpense:""} onClick={()=>setCategoryKind("expense")}><ArrowUpRight size={16}/> مصروف</button><button className={categoryKind==="income"?styles.kindSelectedIncome:""} onClick={()=>setCategoryKind("income")}><ArrowDownLeft size={16}/> إيراد</button></div><label>اسم التصنيف</label><Input value={categoryName} onChange={e=>setCategoryName(e.target.value)} placeholder="مثلاً: إيجار أو مبيعات"/>{error&&<div className={styles.error}>{error}</div>}<div className={styles.modalActions}><Button variant="outline" onClick={()=>setCategoryDialog(false)}>إلغاء</Button><Button onClick={createCategory} disabled={isSavingCategory||!categoryName.trim()}>{isSavingCategory?"جارٍ الحفظ...":<><Check size={16}/> حفظ التصنيف</>}</Button></div></div></div>}
    {budgetDialog&&<div className={styles.modalBackdrop} onMouseDown={e=>{if(e.target===e.currentTarget)setBudgetDialog(false)}}><div className={styles.modal}><div className={styles.modalHead}><div><h2>الميزانية الشهرية</h2><p>حدد الحد الذي تريد الالتزام به للمصروفات</p></div><button onClick={()=>setBudgetDialog(false)} className={styles.iconBtn}><X size={19}/></button></div><label>المبلغ بالدينار العراقي</label><Input type="number" min="0" value={budgetValue} onChange={e=>setBudgetValue(e.target.value)} placeholder="مثلاً ١,٥٠٠,٠٠٠"/><div className={styles.modalActions}><Button variant="outline" onClick={()=>setBudgetDialog(false)}>إلغاء</Button><Button onClick={setBudget} disabled={isSaving||budgetValue===""||Number(budgetValue)<0}>{isSaving?"جارٍ الحفظ...":<><Check size={16}/> حفظ الميزانية</>}</Button></div></div></div>}
  </div>;
}
  112