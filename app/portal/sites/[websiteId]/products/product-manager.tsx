"use client";
import { useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";

type Product = {id:string;name:string;barcode:string|null;price:number;salePrice:number|null;stock:number;lowStockThreshold:number;description:string|null;category:string|null;imageUrl:string|null;isActive:boolean};
type Pending = {key:string;name:string;barcode:string;price:string;stock:string;category:string;description:string;imageUrl:string};
type Props = {websiteId:string;initialProducts:Product[];canEdit:boolean;canDelete:boolean};
type Detector = {detect:(source:HTMLVideoElement)=>Promise<{rawValue:string;format:string}[]>};
type BarcodeWindow = Window & {BarcodeDetector?:new(options?:{formats:string[]})=>Detector};
const columns=["نام محصول","بارکد","قیمت (تومان)","موجودی","دسته‌بندی","توضیحات","تصویر (نشانی HTTPS)","قیمت تخفیفی (تومان)","حد هشدار موجودی"];
const templateRows=[columns,["شیر کم‌چرب یک لیتری","6260000000000",25000,20,"لبنیات","نمونه؛ اطلاعات را جایگزین کنید","",22000,5]];
const emptyForm={name:"",barcode:"",price:"0",salePrice:"",stock:"0",lowStockThreshold:"5",category:"",description:"",imageUrl:""};

export default function ProductManager({websiteId,initialProducts,canEdit,canDelete}:Props){
 const [products,setProducts]=useState(initialProducts);
 const [search,setSearch]=useState("");const [stockFilter,setStockFilter]=useState("all");const [categoryFilter,setCategoryFilter]=useState("all");
 const [form,setForm]=useState(emptyForm);
 const [editingId,setEditingId]=useState<string|null>(null);
 const [message,setMessage]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 const [scanning,setScanning]=useState(false);const [pending,setPending]=useState<Pending[]>([]);
 const [lookupBusy,setLookupBusy]=useState(false);
 const videoRef=useRef<HTMLVideoElement>(null);const streamRef=useRef<MediaStream|null>(null);const stopRef=useRef(false);const scannedRef=useRef<Set<string>>(new Set());
 const endpoint="/api/portal/websites/"+websiteId+"/products";
 function stopCamera(){stopRef.current=true;streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=null;if(videoRef.current)videoRef.current.srcObject=null;setScanning(false);}
 useEffect(()=>()=>{stopRef.current=true;streamRef.current?.getTracks().forEach(t=>t.stop());},[]);
 async function startCamera(){
  setError("");const DetectorCtor=(window as BarcodeWindow).BarcodeDetector;
  if(!DetectorCtor){setError("مرورگر اسکن بارکد را پشتیبانی نمی‌کند؛ از Chrome به‌روز یا ورود دستی استفاده کنید.");return;}
  if(!navigator.mediaDevices?.getUserMedia){setError("برای دوربین باید سایت روی HTTPS باشد.");return;}
  try{stopRef.current=false;scannedRef.current=new Set();const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});streamRef.current=stream;setScanning(true);for(let attempt=0;attempt<20&&!videoRef.current;attempt++)await new Promise(r=>setTimeout(r,50));if(!videoRef.current)throw Error("video element unavailable");videoRef.current.srcObject=stream;await videoRef.current.play();
   const detector=new DetectorCtor({formats:["ean_13","ean_8","upc_a","upc_e","code_128","code_39","itf"]});
   while(!stopRef.current&&videoRef.current){try{const code=(await detector.detect(videoRef.current))[0]?.rawValue?.trim();if(code&&!scannedRef.current.has(code)){scannedRef.current.add(code);setPending(rows=>rows.some(r=>r.barcode===code)?rows:[...rows,{key:code+"-"+Date.now(),name:"",barcode:code,price:"0",stock:"0",category:"",description:"",imageUrl:""}]);setForm(f=>({...f,barcode:code}));setMessage("بارکد "+code+" اسکن شد؛ دوربین برای کالای بعدی روشن است.");await new Promise(r=>setTimeout(r,850));}}catch{}await new Promise(r=>setTimeout(r,180));}
  }catch{setError("دوربین فعال نشد؛ مجوز دسترسی را بررسی کنید.");stopCamera();}
 }
 async function refresh(){const r=await fetch(endpoint);if(r.ok){const d=await r.json();setProducts(d.products);}}
 async function lookupBarcode(){
  const code=form.barcode.trim();if(!code){setError("ابتدا بارکد را وارد یا اسکن کنید.");return;}
  setLookupBusy(true);setError("");setMessage("");
  try{const r=await fetch("/api/product-lookup?barcode="+encodeURIComponent(code));const d=await r.json();if(!r.ok||!d.found){setMessage(d.message||"این بارکد در بانک اطلاعات عمومی پیدا نشد؛ مشخصات را دستی وارد کنید.");return;}
   setForm(f=>({...f,name:f.name||d.product.name||"",category:f.category||d.product.category||"",imageUrl:f.imageUrl||d.product.imageUrl||"",description:f.description||d.product.description||""}));
   setMessage("اطلاعاتی از بانک اطلاعات عمومی پیدا شد؛ لطفاً نام و تصویر را قبل از ذخیره بررسی کنید.");
  }catch{setError("ارتباط با بانک اطلاعات کالا برقرار نشد.");}finally{setLookupBusy(false);}
 }
 function beginEdit(p:Product){setEditingId(p.id);setForm({name:p.name,barcode:p.barcode||"",price:String(p.price),salePrice:p.salePrice==null?"":String(p.salePrice),stock:String(p.stock),lowStockThreshold:String(p.lowStockThreshold??5),category:p.category||"",description:p.description||"",imageUrl:p.imageUrl||""});setError("");setMessage("");window.scrollTo({top:0,behavior:"smooth"});}
 function resetForm(){setEditingId(null);setForm(emptyForm);}
 async function saveProduct(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setError("");setMessage("");setBusy(true);
  try{const r=await fetch(endpoint,{method:editingId?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,price:Number(form.price),salePrice:form.salePrice===""?null:Number(form.salePrice),stock:Number(form.stock),lowStockThreshold:Number(form.lowStockThreshold),id:editingId})});const d=await r.json();if(!r.ok){setError(d.error||"ذخیره محصول انجام نشد.");return;}if(editingId){setProducts(list=>list.map(p=>p.id===editingId?d.product:p));setMessage("تغییرات محصول ذخیره شد.");}else{setProducts(list=>[d.product,...list]);setMessage("محصول ثبت شد.");}resetForm();
  }catch{setError("ارتباط با سرور برقرار نشد.");}finally{setBusy(false);}
 }
 async function deleteProduct(id:string){if(!window.confirm("این محصول برای همیشه حذف شود؟"))return;setError("");setMessage("");try{const r=await fetch(endpoint,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});const d=await r.json();if(!r.ok){setError(d.error||"حذف انجام نشد.");return;}setProducts(list=>list.filter(p=>p.id!==id));setMessage("محصول حذف شد.");}catch{setError("ارتباط با سرور برقرار نشد.");}}
 function updatePending(key:string,field:keyof Omit<Pending,"key">,value:string){setPending(rows=>rows.map(row=>row.key===key?{...row,[field]:value}:row));}
 async function savePending(){setError("");setMessage("");const invalid=pending.find(p=>p.name.trim().length<2||!Number.isSafeInteger(Number(p.price))||Number(p.price)<0||!Number.isSafeInteger(Number(p.stock))||Number(p.stock)<0);if(invalid){setError("نام، قیمت و موجودی همه بارکدهای اسکن‌شده را کامل کنید.");return;}setBusy(true);try{const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({products:pending.map(({key,...p})=>({...p,price:Number(p.price),stock:Number(p.stock)}))})});const d=await r.json();if(!r.ok){setError(d.error||"ثبت گروهی انجام نشد.");return;}setPending([]);setMessage(d.created+" محصول ثبت شد؛ "+d.skipped+" مورد تکراری رد شد.");await refresh();}catch{setError("ارتباط با سرور برقرار نشد.");}finally{setBusy(false);}}
 async function importSpreadsheet(file:File){setError("");setMessage("");setBusy(true);try{const book=XLSX.read(await file.arrayBuffer(),{type:"array"});const sheet=book.Sheets[book.SheetNames[0]];if(!sheet)throw Error("فایل خالی است.");const rows=XLSX.utils.sheet_to_json<Record<string,unknown>>(sheet,{defval:""});const pick=(row:Record<string,unknown>,keys:string[])=>{const values=new Map(Object.entries(row).map(([k,v])=>[k.trim().toLowerCase(),v]));for(const key of keys){const v=values.get(key.toLowerCase());if(v!==undefined)return v;}return "";};
  const parsed=rows.map(row=>({name:String(pick(row,["نام محصول","نام","name","product"])).trim(),barcode:String(pick(row,["بارکد","کد کالا","barcode","ean"])).trim(),price:Number(String(pick(row,["قیمت (تومان)","قیمت","price"])).replace(/[,،]/g,""))||0,salePrice:Number(String(pick(row,["قیمت تخفیفی (تومان)","قیمت تخفیفی","saleprice"])).replace(/[,،]/g,""))||null,stock:Number(String(pick(row,["موجودی","تعداد","stock","quantity"])).replace(/[,،]/g,""))||0,lowStockThreshold:Number(String(pick(row,["حد هشدار موجودی","حد هشدار","lowstockthreshold"])).replace(/[,،]/g,""))||5,category:String(pick(row,["دسته‌بندی","دسته بندی","category"])).trim(),description:String(pick(row,["توضیحات","شرح","description"])).trim(),imageUrl:String(pick(row,["تصویر (نشانی https)","تصویر","imageurl","image url"])).trim()})).filter(p=>p.name);
  if(!parsed.length)throw Error("محصولی در فایل پیدا نشد؛ عنوان ستون‌ها را بررسی کنید.");if(parsed.length>500)throw Error("حداکثر ۵۰۰ محصول در هر نوبت مجاز است.");
  const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({products:parsed})});const d=await r.json();if(!r.ok)throw Error(d.error||"ورود فایل انجام نشد.");setMessage(d.created+" محصول وارد شد؛ "+d.skipped+" مورد تکراری رد شد.");await refresh();
 }catch(err){setError(err instanceof Error?err.message:"فایل قابل خواندن نیست.");}finally{setBusy(false);}}
 function downloadTemplate(){const s=XLSX.utils.aoa_to_sheet(templateRows);const b=XLSX.utils.book_new();XLSX.utils.book_append_sheet(b,s,"محصولات");XLSX.writeFile(b,"قالب-ورود-محصولات-DENASIL.xlsx");}
 const categories=Array.from(new Set(products.map(p=>p.category).filter((v):v is string=>Boolean(v))));
 const visibleProducts=products.filter(p=>(!search||p.name.toLowerCase().includes(search.toLowerCase())||(p.barcode||"").includes(search))&&(categoryFilter==="all"||p.category===categoryFilter)&&(stockFilter==="all"||(stockFilter==="low"&&p.stock<=p.lowStockThreshold)||(stockFilter==="out"&&p.stock===0)));
 const lowStockProducts=products.filter(p=>p.stock<=p.lowStockThreshold);
 return <div className="product-manager">
  {canEdit&&<>
   <section className="business-form product-form"><h2>ورود گروهی محصولات با اکسل</h2><p>فایل Excel یا CSV شامل نام، بارکد، قیمت، موجودی، دسته‌بندی، توضیحات و نشانی تصویر باشد.</p><div className="bulk-actions"><button type="button" onClick={downloadTemplate}>دریافت فایل نمونه اکسل</button><label className="file-import">انتخاب فایل اکسل یا CSV<input type="file" accept=".xlsx,.xls,.csv" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void importSpreadsheet(f);e.currentTarget.value="";}}/></label></div><small>حداکثر ۵۰۰ محصول در هر بار ورود؛ بارکد تکراری دوباره ثبت نمی‌شود.</small></section>
   <form className="business-form product-form" onSubmit={saveProduct}><h2>{editingId?"ویرایش محصول":"افزودن محصول جدید"}</h2><label>بارکد</label><div className="barcode-row"><input dir="ltr" value={form.barcode} onChange={e=>setForm(f=>({...f,barcode:e.target.value}))} placeholder="بارکد را وارد یا اسکن کنید"/><button type="button" onClick={scanning?stopCamera:startCamera}>{scanning?"توقف اسکن":"📷 اسکن بارکد"}</button><button type="button" disabled={lookupBusy} onClick={lookupBarcode}>{lookupBusy?"جستجو...":"یافتن مشخصات کالا"}</button></div>
    {scanning&&<div className="scanner-box"><video ref={videoRef} playsInline muted/><p>بارکدها را یکی پس از دیگری اسکن کنید.</p><button type="button" onClick={stopCamera}>پایان اسکن</button></div>}
    <label>نام محصول</label><input required minLength={2} maxLength={160} value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="مثلاً شیر کم‌چرب یک لیتری"/>
    <div className="product-fields"><div><label>قیمت اصلی (تومان)</label><input required type="number" min="0" value={form.price} onChange={e=>setForm(f=>({...f,price:e.target.value}))}/></div><div><label>قیمت تخفیفی (اختیاری)</label><input type="number" min="0" value={form.salePrice} onChange={e=>setForm(f=>({...f,salePrice:e.target.value}))}/></div></div><div className="product-fields"><div><label>موجودی</label><input required type="number" min="0" value={form.stock} onChange={e=>setForm(f=>({...f,stock:e.target.value}))}/></div><div><label>هشدار موجودی در حد یا کمتر از</label><input required type="number" min="0" value={form.lowStockThreshold} onChange={e=>setForm(f=>({...f,lowStockThreshold:e.target.value}))}/></div></div>
    <label>دسته‌بندی</label><input maxLength={80} value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} placeholder="مثلاً لبنیات، نوشیدنی، شوینده"/>
    <label>نشانی تصویر کالا (HTTPS)</label><input dir="ltr" value={form.imageUrl} onChange={e=>setForm(f=>({...f,imageUrl:e.target.value}))} placeholder="https://..."/>
    {form.imageUrl&&<img className="product-image-preview" src={form.imageUrl} alt="پیش‌نمایش محصول"/>}
    <label>توضیحات</label><textarea rows={3} maxLength={1000} value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/>
    <div className="bulk-actions"><button type="submit" disabled={busy}>{busy?"در حال ذخیره...":editingId?"ذخیره تغییرات":"ثبت محصول"}</button>{editingId&&<button type="button" onClick={resetForm}>لغو ویرایش</button>}</div>
   </form>
   {pending.length>0&&<section className="business-form product-form"><div className="section-head"><h2>صف بارکدهای اسکن‌شده</h2><span className="badge">{pending.length} مورد</span></div>{pending.map(row=><div className="scan-pending" key={row.key}><b dir="ltr">{row.barcode}</b><input placeholder="نام محصول" value={row.name} onChange={e=>updatePending(row.key,"name",e.target.value)}/><input placeholder="قیمت" type="number" min="0" value={row.price} onChange={e=>updatePending(row.key,"price",e.target.value)}/><input placeholder="موجودی" type="number" min="0" value={row.stock} onChange={e=>updatePending(row.key,"stock",e.target.value)}/><input placeholder="دسته‌بندی" value={row.category} onChange={e=>updatePending(row.key,"category",e.target.value)}/><button type="button" onClick={()=>setPending(rows=>rows.filter(p=>p.key!==row.key))}>حذف از صف</button></div>)}<button type="button" disabled={busy} onClick={savePending}>ثبت همه محصولات اسکن‌شده</button></section>}
  </>}
  {error&&<div className="form-error">{error}</div>}{message&&<div className="success-message">{message}</div>}
  <section className="product-list"><div className="section-head"><h2>فهرست محصولات</h2><span className="badge">{visibleProducts.length} از {products.length} محصول</span></div>
   <div className="inventory-summary"><b>تعداد کالا: {products.length.toLocaleString("fa-IR")}</b><b className={lowStockProducts.length?"inventory-warning":""}>نیازمند شارژ موجودی: {lowStockProducts.length.toLocaleString("fa-IR")}</b></div>
   <div className="product-filters"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="جست‌وجوی نام یا بارکد..."/><select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">همه دسته‌ها</option>{categories.map(cat=><option key={cat} value={cat}>{cat}</option>)}</select><select value={stockFilter} onChange={e=>setStockFilter(e.target.value)}><option value="all">همه موجودی‌ها</option><option value="low">موجودی کم</option><option value="out">ناموجود</option></select></div>
   {lowStockProducts.length>0&&<div className="inventory-alert">هشدار: {lowStockProducts.length} کالا به حد هشدار موجودی رسیده یا ناموجود است.</div>}
   {visibleProducts.length===0?<p>محصولی با این فیلتر پیدا نشد.</p>:visibleProducts.map(p=><article className="product-row product-row-extended" key={p.id}>{p.imageUrl&&<img src={p.imageUrl} alt="" className="product-thumb"/>}<div className="product-main"><b>{p.name}</b><small dir="ltr">{p.barcode||"بدون بارکد"}</small>{p.category&&<small>دسته‌بندی: {p.category}</small>}</div><div className="product-prices">{p.salePrice!=null&&<del>{p.price.toLocaleString("fa-IR")} تومان</del>}<strong>{(p.salePrice??p.price).toLocaleString("fa-IR")} تومان</strong></div><span className={p.stock<=p.lowStockThreshold?"inventory-warning":""}>موجودی: {p.stock.toLocaleString("fa-IR")}{p.stock<=p.lowStockThreshold?" (کم)":""}</span>{canEdit&&<button type="button" onClick={()=>beginEdit(p)}>ویرایش</button>}{canDelete&&<button type="button" className="remove-pending" onClick={()=>void deleteProduct(p.id)}>حذف</button>}</article>)}
  </section>
  <p className="product-note">جست‌وجوی مشخصات از بانک عمومی Open Food Facts انجام می‌شود و پوشش کالاهای ایرانی کامل نیست؛ اطلاعات پیشنهادی را پیش از ذخیره بررسی کنید. اسکن دوربین نیازمند مرورگر سازگار و HTTPS است.</p>
 </div>;
}
