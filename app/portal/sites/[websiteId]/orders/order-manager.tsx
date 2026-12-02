"use client";
import { useEffect,useState } from "react";
type Item={id:string;productName:string;quantity:number;unitPrice:number;lineTotal:number};
type Order={id:string;orderNumber:string;customerName:string;customerPhone:string;deliveryAddress:string;note:string|null;status:string;total:number;createdAt:string;items:Item[]};
const labels:Record<string,string>={NEW:"جدید",CONFIRMED:"تأییدشده",PREPARING:"در حال آماده‌سازی",DELIVERED:"تحویل‌شده",CANCELLED:"لغوشده"};
export default function OrderManager({websiteId}:{websiteId:string}){
 const [orders,setOrders]=useState<Order[]>([]);const [busy,setBusy]=useState("");const [error,setError]=useState("");
 async function refresh(){const params=new URLSearchParams();if(dateFrom)params.set("from",dateFrom);if(dateTo)params.set("to",dateTo);if(statusFilter!=="ALL")params.set("status",statusFilter);const suffix=params.toString()?"?"+params.toString():"";const r=await fetch("/api/portal/websites/"+websiteId+"/orders"+suffix);const d=await r.json();if(!r.ok)throw Error(d.error||"دریافت سفارش‌ها ناموفق بود.");setOrders(d.orders);setStats(d.stats||{totalCount:d.orders.length,deliveredCount:0,deliveredRevenue:0,newCount:0,activeCount:0});}
 useEffect(()=>{void refresh().catch(e=>setError(e.message));},[websiteId,dateFrom,dateTo,statusFilter]);
 async function changeStatus(id:string,status:string){setBusy(id);setError("");try{const r=await fetch("/api/portal/websites/"+websiteId+"/orders",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});const d=await r.json();if(!r.ok)throw Error(d.error||"تغییر وضعیت انجام نشد.");await refresh();}catch(e){setError(e instanceof Error?e.message:"خطا");}finally{setBusy("");}}
 const [statusFilter,setStatusFilter]=useState("ALL");
 const [query,setQuery]=useState("");\n const [dateFrom,setDateFrom]=useState("");const [dateTo,setDateTo]=useState("");\n const [stats,setStats]=useState({totalCount:0,deliveredCount:0,deliveredRevenue:0,newCount:0,activeCount:0});
 const deliveredRevenue=orders.filter(o=>o.status==="DELIVERED").reduce((sum,o)=>sum+o.total,0);
 const newCount=orders.filter(o=>o.status==="NEW").length;
 const activeCount=orders.filter(o=>["CONFIRMED","PREPARING"].includes(o.status)).length;
 const filtered=orders.filter(o=>(statusFilter==="ALL"||o.status===statusFilter)&&(!query||[o.orderNumber,o.customerName,o.customerPhone].some(v=>v.toLowerCase().includes(query.toLowerCase()))));
 function exportCsv(){
  const escape=(value:unknown)=>'"'+String(value??"").replace(/"/g,'""')+'"';
  const rows=[["شماره سفارش","نام مشتری","تلفن","نشانی","وضعیت","اقلام","مبلغ (تومان)","تاریخ ثبت"],
   ...filtered.map(o=>[o.orderNumber,o.customerName,o.customerPhone,o.deliveryAddress,labels[o.status]||o.status,o.items.map(i=>i.productName+" × "+i.quantity).join("؛ "),o.total,new Date(o.createdAt).toISOString()])];
  const csv="\\uFEFF"+rows.map(row=>row.map(escape).join(",")).join("\\r\\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download="DENASIL-orders.csv";document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);
 }
 return <section className="order-manager" dir="rtl">
  <div className="section-head"><div><h2>سفارش‌های فروشگاه</h2><small>{stats.totalCount.toLocaleString("fa-IR")} سفارش در بازه انتخابی؛ نمایش حداکثر ۲۰۰ مورد اخیر</small></div><button type="button" onClick={()=>void refresh()}>به‌روزرسانی</button></div>
  <div className="inventory-summary"><b>سفارش جدید: {stats.newCount.toLocaleString("fa-IR")}</b><b>در حال انجام: {stats.activeCount.toLocaleString("fa-IR")}</b><b>تحویل‌شده: {stats.deliveredCount.toLocaleString("fa-IR")}</b><b>فروش تحویل‌شده: {stats.deliveredRevenue.toLocaleString("fa-IR")} تومان</b></div>
  <p className="product-note">آمار بالا برای کل سفارش‌های بازه انتخابی از پایگاه داده محاسبه می‌شود؛ فهرست و خروجی CSV حداکثر ۲۰۰ سفارش اخیر را نشان می‌دهد.</p>
  <div className="product-filters"><label>از تاریخ (میلادی)<input type="date" value={dateFrom} max={dateTo||undefined} onChange={e=>setDateFrom(e.target.value)}/></label><label>تا تاریخ (میلادی)<input type="date" value={dateTo} min={dateFrom||undefined} onChange={e=>setDateTo(e.target.value)}/></label><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجوی شماره سفارش، نام یا تلفن مشتری..."/><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="ALL">همه وضعیت‌ها</option><option value="NEW">جدید</option><option value="CONFIRMED">تأییدشده</option><option value="PREPARING">در حال آماده‌سازی</option><option value="DELIVERED">تحویل‌شده</option><option value="CANCELLED">لغوشده</option></select></div><div className="bulk-actions"><button type="button" disabled={!filtered.length} onClick={exportCsv}>خروجی اکسل‌خوان (CSV) از نتایج</button><small>خروجی شامل حداکثر ۲۰۰ سفارش اخیر در بازه انتخابی و وضعیت انتخاب‌شده است.</small></div>
  {error&&<div className="form-error">{error}</div>}
  {orders.length===0?<p>هنوز سفارشی ثبت نشده است.</p>:filtered.length===0?<p>سفارشی با این جست‌وجو یا وضعیت پیدا نشد.</p>:filtered.map(order=><article className="order-card" key={order.id}><div className="order-card-head"><b>سفارش {order.orderNumber}</b><span className={"order-status status-"+order.status.toLowerCase()}>{labels[order.status]||order.status}</span></div><p>{order.customerName} — <a href={"tel:"+order.customerPhone} dir="ltr">{order.customerPhone}</a></p><p>نشانی: {order.deliveryAddress}</p>{order.note&&<p>توضیحات: {order.note}</p>}<ul>{order.items.map(item=><li key={item.id}>{item.productName} × {item.quantity.toLocaleString("fa-IR")} — {item.lineTotal.toLocaleString("fa-IR")} تومان</li>)}</ul><strong>مبلغ کل: {order.total.toLocaleString("fa-IR")} تومان</strong><small>{new Date(order.createdAt).toLocaleString("fa-IR")}</small>{order.status!=="DELIVERED"&&order.status!=="CANCELLED"&&<div className="order-actions">{order.status==="NEW"&&<button disabled={busy===order.id} onClick={()=>void changeStatus(order.id,"CONFIRMED")}>تأیید سفارش</button>}{order.status==="CONFIRMED"&&<button disabled={busy===order.id} onClick={()=>void changeStatus(order.id,"PREPARING")}>شروع آماده‌سازی</button>}<button disabled={busy===order.id} className="remove-pending" onClick={()=>void changeStatus(order.id,"CANCELLED")}>لغو سفارش و بازگشت موجودی</button>{order.status==="PREPARING"&&<button disabled={busy===order.id} onClick={()=>void changeStatus(order.id,"DELIVERED")}>ثبت تحویل</button>}</div>}</article>)}
 </section>;
}
