"use client";
import { useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";

type Product = { id:string; name:string; barcode:string|null; price:number; stock:number; description:string|null };
type Pending = { key:string; name:string; barcode:string; price:string; stock:string; description:string };
type Props = { websiteId:string; initialProducts:Product[]; canEdit:boolean };
type Detector = { detect:(source:HTMLVideoElement)=>Promise<{rawValue:string;format:string}[]> };
type BarcodeWindow = Window & { BarcodeDetector?: new (options?:{formats:string[]})=>Detector };

const columns=["نام محصول","بارکد","قیمت (تومان)","موجودی","توضیحات"];
const templateRows=[columns,["شیر کم‌چرب یک لیتری","6260000000000",25000,20,"نمونه؛ اطلاعات را جایگزین کنید"]];

export default function ProductManager({websiteId,initialProducts,canEdit}:Props) {
  const [products,setProducts]=useState(initialProducts);
  const [barcode,setBarcode]=useState("");
  const [name,setName]=useState("");
  const [price,setPrice]=useState("0");
  const [stock,setStock]=useState("0");
  const [description,setDescription]=useState("");
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [scanning,setScanning]=useState(false);
  const [pending,setPending]=useState<Pending[]>([]);
  const [busy,setBusy]=useState(false);
  const videoRef=useRef<HTMLVideoElement>(null);
  const streamRef=useRef<MediaStream|null>(null);
  const stopRef=useRef(false);
  const scannedRef=useRef<Set<string>>(new Set());

  function stopCamera() {
    stopRef.current=true;
    streamRef.current?.getTracks().forEach(track=>track.stop());
    streamRef.current=null;
    if(videoRef.current) videoRef.current.srcObject=null;
    setScanning(false);
  }
  useEffect(()=>()=>{stopRef.current=true;streamRef.current?.getTracks().forEach(track=>track.stop());},[]);

  async function startCamera() {
    setError(""); setMessage("");
    const DetectorCtor=(window as BarcodeWindow).BarcodeDetector;
    if(!DetectorCtor){setError("مرورگر این دستگاه اسکن مستقیم بارکد را پشتیبانی نمی‌کند. از Chrome به‌روز استفاده کنید یا بارکد را دستی وارد کنید.");return;}
    if(!navigator.mediaDevices?.getUserMedia){setError("برای استفاده از دوربین، سایت باید روی HTTPS باز شود.");return;}
    try {
      stopRef.current=false; scannedRef.current=new Set();
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
      streamRef.current=stream;
      if(videoRef.current){videoRef.current.srcObject=stream;await videoRef.current.play();}
      setScanning(true);
      const detector=new DetectorCtor({formats:["ean_13","ean_8","upc_a","upc_e","code_128","code_39","itf"]});
      while(!stopRef.current && videoRef.current) {
        try {
          const found=await detector.detect(videoRef.current);
          const code=found[0]?.rawValue?.trim();
          if(code && !scannedRef.current.has(code)) {
            scannedRef.current.add(code);
            setPending(current=>current.some(row=>row.barcode===code)?current:[...current,{key:code+"-"+Date.now(),name:"",barcode:code,price:"0",stock:"0",description:""}]);
            setBarcode(code);
            setMessage("بارکد "+code+" به فهرست اسکن‌شده‌ها اضافه شد. دوربین برای کالای بعدی روشن است.");
            await new Promise(resolve=>setTimeout(resolve,900));
          }
        } catch {}
        await new Promise(resolve=>setTimeout(resolve,180));
      }
    } catch {setError("دوربین فعال نشد. مجوز دوربین را بررسی کنید.");stopCamera();}
  }

  async function submitOne(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");setMessage("");setBusy(true);
    try {
      const response=await fetch("/api/portal/websites/"+websiteId+"/products",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,barcode,price:Number(price),stock:Number(stock),description})});
      const data=await response.json();
      if(!response.ok){setError(data.error||"ثبت محصول انجام نشد.");return;}
      setProducts(current=>[data.product,...current]);
      setName("");setBarcode("");setPrice("0");setStock("0");setDescription("");
      setMessage("محصول با موفقیت ثبت شد.");
    } catch {setError("ارتباط با سرور برقرار نشد.");} finally {setBusy(false);}
  }

  function updatePending(key:string,field:keyof Omit<Pending,"key">,value:string) {
    setPending(current=>current.map(row=>row.key===key?{...row,[field]:value}:row));
  }
  async function savePending() {
    setError("");setMessage("");
    const invalid=pending.find(row=>row.name.trim().length<2 || !Number.isSafeInteger(Number(row.price)) || Number(row.price)<0 || !Number.isSafeInteger(Number(row.stock)) || Number(row.stock)<0);
    if(invalid){setError("برای همه بارکدهای اسکن‌شده، نام محصول و قیمت و موجودی معتبر وارد کنید.");return;}
    setBusy(true);
    try {
      const response=await fetch("/api/portal/websites/"+websiteId+"/products",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({products:pending.map(row=>({name:row.name,barcode:row.barcode,price:Number(row.price),stock:Number(row.stock),description:row.description}))})});
      const data=await response.json();
      if(!response.ok){setError(data.error||"ثبت گروهی انجام نشد.");return;}
      setPending([]);
      setMessage(data.created+" محصول ثبت شد؛ "+data.skipped+" مورد به دلیل بارکد تکراری رد شد.");
      const refresh=await fetch("/api/portal/websites/"+websiteId+"/products");
      if(refresh.ok){const list=await refresh.json();setProducts(list.products);}
    } catch {setError("ارتباط با سرور برقرار نشد.");} finally {setBusy(false);}
  }

  async function importSpreadsheet(file:File) {
    setError("");setMessage("");setBusy(true);
    try {
      const bytes=await file.arrayBuffer();
      const workbook=XLSX.read(bytes,{type:"array"});
      const sheet=workbook.Sheets[workbook.SheetNames[0]];
      if(!sheet) throw new Error("فایل صفحه‌ای برای خواندن ندارد.");
      const rows=XLSX.utils.sheet_to_json<Record<string,unknown>>(sheet,{defval:""});
      const pick=(row:Record<string,unknown>,keys:string[])=>{
        const normalized=new Map(Object.entries(row).map(([key,value])=>[key.trim().toLowerCase(),value]));
        for(const key of keys){const value=normalized.get(key.toLowerCase());if(value!==undefined)return value;}
        return "";
      };
      const parsed=rows.map(row=>({
        name:String(pick(row,["نام محصول","نام","name","product"])).trim(),
        barcode:String(pick(row,["بارکد","کد کالا","barcode","ean"])).trim(),
        price:Number(String(pick(row,["قیمت (تومان)","قیمت","price"])).replace(/[,،]/g,""))||0,
        stock:Number(String(pick(row,["موجودی","تعداد","stock","quantity"])).replace(/[,،]/g,""))||0,
        description:String(pick(row,["توضیحات","شرح","description"])).trim()
      })).filter(row=>row.name);
      if(parsed.length===0) throw new Error("هیچ ردیف محصولی پیدا نشد. عنوان ستون‌ها را مطابق فایل نمونه وارد کنید.");
      if(parsed.length>500) throw new Error("حداکثر ۵۰۰ محصول را در هر نوبت وارد کنید.");
      const response=await fetch("/api/portal/websites/"+websiteId+"/products",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({products:parsed})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"ورود گروهی انجام نشد.");
      setMessage("ورود فایل انجام شد: "+data.created+" محصول جدید؛ "+data.skipped+" بارکد تکراری رد شد.");
      const refresh=await fetch("/api/portal/websites/"+websiteId+"/products");
      if(refresh.ok){const list=await refresh.json();setProducts(list.products);}
    } catch(err) {setError(err instanceof Error?err.message:"فایل قابل خواندن نیست.");} finally {setBusy(false);}
  }

  function downloadTemplate() {
    const sheet=XLSX.utils.aoa_to_sheet(templateRows);
    const book=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book,sheet,"محصولات");
    XLSX.writeFile(book,"قالب-ورود-محصولات-DENASIL.xlsx");
  }

  return <div className="product-manager">
    {canEdit ? <>
      <section className="business-form product-form">
        <h2>ورود گروهی محصولات با اکسل</h2>
        <p>فایل Excel یا CSV را با ستون‌های نام محصول، بارکد، قیمت (تومان)، موجودی و توضیحات آماده کنید.</p>
        <div className="bulk-actions"><button type="button" onClick={downloadTemplate}>دریافت فایل نمونه اکسل</button><label className="file-import">انتخاب فایل اکسل یا CSV<input type="file" accept=".xlsx,.xls,.csv" disabled={busy} onChange={event=>{const file=event.target.files?.[0];if(file)void importSpreadsheet(file);event.currentTarget.value="";}}/></label></div>
        <small>در هر بار حداکثر ۵۰۰ محصول؛ محصول دارای بارکد تکراری دوباره ثبت نمی‌شود.</small>
      </section>
      <form className="business-form product-form" onSubmit={submitOne}>
        <h2>افزودن یک محصول</h2>
        <label>بارکد محصول</label>
        <div className="barcode-row"><input value={barcode} onChange={e=>setBarcode(e.target.value)} placeholder="اسکن کنید یا بارکد را وارد کنید" dir="ltr"/><button type="button" onClick={scanning?stopCamera:startCamera}>{scanning?"توقف اسکن":"📷 شروع اسکن پیوسته"}</button></div>
        {scanning && <div className="scanner-box"><video ref={videoRef} playsInline muted/><p>بارکدها را یکی پس از دیگری مقابل دوربین بگیرید. هر بارکد جدید به صف پایین اضافه می‌شود.</p><button type="button" onClick={stopCamera}>پایان اسکن</button></div>}
        <label>نام محصول</label><input required minLength={2} maxLength={160} value={name} onChange={e=>setName(e.target.value)} placeholder="مثلاً شیر کم‌چرب یک لیتری"/>
        <div className="product-fields"><div><label>قیمت (تومان)</label><input type="number" min="0" step="1" value={price} onChange={e=>setPrice(e.target.value)} required/></div><div><label>موجودی</label><input type="number" min="0" step="1" value={stock} onChange={e=>setStock(e.target.value)} required/></div></div>
        <label>توضیحات (اختیاری)</label><textarea rows={3} maxLength={1000} value={description} onChange={e=>setDescription(e.target.value)}/>
        <button type="submit" disabled={busy}>{busy?"در حال ثبت...":"ثبت محصول در فروشگاه"}</button>
      </form>
      {pending.length>0 && <section className="business-form product-form"><div className="section-head"><h2>صف بارکدهای اسکن‌شده</h2><span className="badge">{pending.length} مورد</span></div><p>برای هر بارکد نام، قیمت و موجودی را تکمیل کنید؛ سپس همه را یکجا ثبت کنید.</p>
        {pending.map(row=><div className="scan-pending" key={row.key}><b dir="ltr">{row.barcode}</b><input placeholder="نام محصول" value={row.name} onChange={e=>updatePending(row.key,"name",e.target.value)}/><div className="product-fields"><input aria-label="قیمت" type="number" min="0" placeholder="قیمت تومان" value={row.price} onChange={e=>updatePending(row.key,"price",e.target.value)}/><input aria-label="موجودی" type="number" min="0" placeholder="موجودی" value={row.stock} onChange={e=>updatePending(row.key,"stock",e.target.value)}/></div><button type="button" className="remove-pending" onClick={()=>setPending(current=>current.filter(item=>item.key!==row.key))}>حذف از صف</button></div>)}
        <button type="button" disabled={busy} onClick={savePending}>{busy?"در حال ثبت...":"ثبت همه محصولات اسکن‌شده"}</button>
      </section>}
    </>:<div className="admin-note">دسترسی شما فقط برای مشاهده فهرست محصولات است.</div>}
    {error&&<div className="form-error">{error}</div>}{message&&<div className="success-message">{message}</div>}
    <section className="product-list"><div className="section-head"><h2>فهرست محصولات</h2><span className="badge">{products.length} محصول</span></div>
      {products.length===0?<p>هنوز محصولی ثبت نشده است.</p>:products.map(product=><article className="product-row" key={product.id}><div><b>{product.name}</b><small dir="ltr">{product.barcode||"بدون بارکد"}</small></div><span>{product.price.toLocaleString("fa-IR")} تومان</span><span>موجودی: {product.stock.toLocaleString("fa-IR")}</span></article>)}
    </section>
    <p className="product-note">نکته: اسکن پیوسته با دوربین در مرورگرهای سازگار و روی HTTPS کار می‌کند. خواندن بارکد شماره کالا را استخراج می‌کند؛ برای دریافت خودکار نام و تصویر باید بانک اطلاعات کالاها به سامانه متصل شود.</p>
  </div>;
}
