import type {TaxiFareField,TaxiFareRow} from "./types";
export type ImportedTaxiFare={rows:TaxiFareRow[];customFields:TaxiFareField[]};
const norm=(v:string)=>v.trim().replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[‌\u200c]/g," ").replace(/\s+/g," ").toLowerCase();
const aliases={city:new Set(["شهر","نام شهر","نام شهر و استان","شهر و استان","city","cities","city name"]),day:new Set(["کرایه روز","روز","day","day fare"]),night:new Set(["کرایه شب","شب","night","night fare"]),number:new Set(["ردیف","شماره","no","number"])};
const fare=(v:string)=>{const s=v.trim().replace(/[٬،,\s]/g,"").replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));if(!s)return"";const sign=s.startsWith("-")?"-":"";return sign+Number(s.replace(/[^0-9]/g,"")||0).toLocaleString("en-US")};
const fieldId=(name:string,i:number)=>`${name.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g,"-")||"field"}-${i}`;
export async function importTaxiFareExcel(file:File):Promise<ImportedTaxiFare>{
 if(!/\.(xlsx|xls|csv)$/i.test(file.name))throw new Error("فرمت فایل باید XLSX، XLS یا CSV باشد.");
 const X=await import("xlsx");const wb=X.read(await file.arrayBuffer(),{type:"array"});const sn=wb.SheetNames[0];if(!sn)throw new Error("هیچ برگه‌ای در فایل وجود ندارد.");
 const matrix=X.utils.sheet_to_json<unknown[]>(wb.Sheets[sn],{header:1,defval:"",raw:false,blankrows:false});if(!matrix.length)throw new Error("برگه اکسل خالی است.");
 const hi=matrix.findIndex(r=>Array.isArray(r)&&r.some(c=>aliases.city.has(norm(String(c??"")))));
 const hidx=hi>=0?hi:matrix.findIndex(r=>Array.isArray(r)&&r.some(c=>String(c??"").trim()!==""));if(hidx<0)throw new Error("ردیف عنوان ستون‌ها پیدا نشد.");
 const rawHeaders=matrix[hidx] as unknown[],headers=rawHeaders.map(c=>norm(String(c??"")));
 const find=(s:Set<string>)=>headers.findIndex(h=>s.has(h));
 const ci=find(aliases.city),di=find(aliases.day),ni=find(aliases.night),ri=find(aliases.number),resolved=ci>=0?ci:ri===0?1:0;
 if(resolved>=headers.length)throw new Error("ستون نام شهر پیدا نشد.");
 const extras=headers.map((name,index)=>({name,index})).filter(x=>x.name&&x.index!==resolved&&x.index!==di&&x.index!==ni&&x.index!==ri&&!["استان","نام شهر و استان","شهر و استان"].includes(x.name));
 const customFields=extras.map((x,i)=>({id:fieldId(x.name,i),name:String(rawHeaders[x.index]??x.name).trim(),enabled:true}));
 const data=matrix.slice(hidx+1).filter(r=>Array.isArray(r)&&r.some(c=>String(c??"").trim()!==""));
 const rows=data.map((r,i)=>({id:`taxi-${Date.now()}-${i}-${Math.random().toString(36).slice(2,7)}`,city:String(r[resolved]??""),day:di>=0?fare(String(r[di]??"")):"",night:ni>=0?fare(String(r[ni]??"")):"",custom:Object.fromEntries(extras.map((x,j)=>[customFields[j].id,String(r[x.index]??"")]))})).filter(r=>r.city.trim()||r.day||r.night||Object.values(r.custom).some(Boolean));
 if(!rows.length)throw new Error("هیچ ردیف داده‌ای بعد از سطر عنوان‌ها پیدا نشد. عنوان ستون شهر را بررسی کنید.");
 return{rows,customFields};
}
export async function exportTaxiFareExcel(rows:TaxiFareRow[],fields:TaxiFareField[]){const X=await import("xlsx");const data=rows.map((r,i)=>({"ردیف":i+1,"شهر":r.city,"کرایه روز":r.day,"کرایه شب":r.night,...Object.fromEntries(fields.map(f=>[f.name,r.custom[f.id]??""]))}));const ws=X.utils.json_to_sheet(data),wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,"کرایه تاکسی");X.writeFile(wb,"جدول-کرایه-تاکسی.xlsx")}
