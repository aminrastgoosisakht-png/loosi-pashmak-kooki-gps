"use client";
import { useEffect, useRef, useState } from "react";

type Product = { id:string; name:string; barcode:string|null; price:number; stock:number; description:string|null };
type Props = { websiteId:string; initialProducts:Product[]; canEdit:boolean };
type Detector = { detect:(source:HTMLVideoElement)=>Promise<{rawValue:string;format:string}[]> };
type BarcodeWindow = Window & { BarcodeDetector?: new (options?:{formats:string[]})=>Detector };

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
  const videoRef=useRef<HTMLVideoElement>(null);
  const streamRef=useRef<MediaStream|null>(null);
  const stopRef=useRef(false);

  function stopCamera() {
    stopRef.current=true;
    if(streamRef.current) streamRef.current.getTracks().forEach(track=>track.stop());
    streamRef.current=null;
    if(videoRef.current) videoRef.current.srcObject=null;
    setScanning(false);
  }
  useEffect(()=>()=>{stopRef.current=true;streamRef.current?.getTracks().forEach(track=>track.stop());},[]);

  async function startCamera() {
    setError(""); setMessage("");
    const DetectorCtor=(window as BarcodeWindow).BarcodeDetector;
    if(!DetectorCtor){setError("مرورگر این دستگاه اسکن مستقیم بارکد را پشتیبانی نمی‌کند. بارکد را در کادر دستی وارد کنید یا از مرورگر Chrome به‌روز استفاده کنید.");return;}
    if(!navigator.mediaDevices?.getUserMedia){setError("دسترسی دوربین ممکن نیست. صفحه باید روی HTTPS باز شود.");return;}
    try {
      stopRef.current=false;
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
      streamRef.current=stream;
      if(videoRef.current){videoRef.current.srcObject=stream;await videoRef.current.play();}
      setScanning(true);
      const detector=new DetectorCtor({formats:["ean_13","ean_8","upc_a","upc_e","code_128","code_39","itf","qr_code"]});
      while(!stopRef.current && videoRef.current) {
        try {
          const found=await detector.detect(videoRef.current);
          if(found.length && found[0].rawValue) {
            setBarcode(found[0].rawValue);
            setMessage("بارکد خوانده شد. نام و قیمت محصول را تکمیل کنید.");
            stopCamera();
            break;
          }
        } catch {}
        await new Promise(resolve=>setTimeout(resolve,250));
      }
    } catch {setError("دوربین فعال نشد. اجازه دسترسی دوربین را بدهید یا بارکد را دستی وارد کنید.");stopCamera();}
  }

  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");setMessage("");
    try {
      const response=await fetch("/api/portal/websites/"+websiteId+"/products",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,barcode,price:Number(price),stock:Number(stock),description})});
      const data=await response.json();
      if(!response.ok){setError(data.error||"ثبت محصول انجام نشد.");return;}
      setProducts(current=>[data.product,...current]);
      setName("");setBarcode("");setPrice("0");setStock("0");setDescription("");
      setMessage("محصول با موفقیت ثبت شد.");
    } catch {setError("ارتباط با سرور برقرار نشد.");}
  }

  return <div className="product-manager">
    {canEdit ? <form className="business-form product-form" onSubmit={submit}>
      <h2>افزودن محصول جدید</h2>
      <label>بارکد محصول</label>
      <div className="barcode-row"><input value={barcode} onChange={e=>setBarcode(e.target.value)} placeholder="اسکن کنید یا بارکد را وارد کنید" dir="ltr"/><button type="button" onClick={scanning?stopCamera:startCamera}>{scanning?"توقف دوربین":"📷 اسکن بارکد"}</button></div>
      {scanning && <div className="scanner-box"><video ref={videoRef} playsInline muted/><p>بارکد را مقابل دوربین قرار دهید.</p><button type="button" onClick={stopCamera}>بستن دوربین</button></div>}
      <label>نام محصول</label><input required minLength={2} maxLength={160} value={name} onChange={e=>setName(e.target.value)} placeholder="مثلاً شیر کم‌چرب یک لیتری"/>
      <div className="product-fields"><div><label>قیمت (تومان)</label><input type="number" min="0" step="1" value={price} onChange={e=>setPrice(e.target.value)} required/></div><div><label>موجودی</label><input type="number" min="0" step="1" value={stock} onChange={e=>setStock(e.target.value)} required/></div></div>
      <label>توضیحات (اختیاری)</label><textarea rows={3} maxLength={1000} value={description} onChange={e=>setDescription(e.target.value)}/>
      {error&&<div className="form-error">{error}</div>}{message&&<div className="success-message">{message}</div>}
      <button type="submit">ثبت محصول در فروشگاه</button>
    </form>:<div className="admin-note">دسترسی شما فقط برای مشاهده فهرست محصولات است.</div>}
    <section className="product-list"><div className="section-head"><h2>فهرست محصولات</h2><span className="badge">{products.length} محصول</span></div>
      {products.length===0?<p>هنوز محصولی ثبت نشده است.</p>:products.map(product=><article className="product-row" key={product.id}><div><b>{product.name}</b><small dir="ltr">{product.barcode||"بدون بارکد"}</small></div><span>{product.price.toLocaleString("fa-IR")} تومان</span><span>موجودی: {product.stock.toLocaleString("fa-IR")}</span></article>)}
    </section>
    <p className="product-note">توجه: اسکنر در این نسخه فقط شماره بارکد را می‌خواند. برای نمایش خودکار نام و تصویر کالا پس از اسکن، باید سرویس بانک اطلاعات کالاها یا فایل اکسل/CSV محصولات به سامانه متصل شود.</p>
  </div>;
}
