import type {VillageFareField,VillageFareRow} from "./types";
export type ImportedVillageFare={rows:VillageFareRow[];customFields:VillageFareField[]};
const norm=(v:string)=>v.trim().replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[‌\u200c]/g," ").replace(/\s+/g," ").toLowerCase();
const aliases={village:new Set(["روستا","روستاها","نام روستا","نام روستاها","village","villages","village name"]),day:new Set(["کرایه روز","روز","day","day fare"]),night:new Set(["کرایه شب","شب","night","night fare"]),number:new Set(["ردیف","شماره","no","number"])};
const fare=(v:string)=>{const s=v.trim().replace(/[٬،,\s]/g,"").replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));if(!s)return"";const sign=s.startsWith("-")?"-":"";return sign+Number(s.replace(/[^0-9]/g,"")||0).toLocaleString("en-US")};
const fieldId=(name:string,i:number)=>`${name.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g,"-")||"field"}-${i}`;
export async function importVillageFareExcel(file:File):Promise<ImportedVillageFare>{
 if(!/\.(xlsx|xls|csv)$/i.test(file.name))throw new Error("فرمت فایل باید XLSX، XLS یا CSV باشد.");
 const XLSX=await import("xlsx");const wb=XLSX.read(await file.arrayBuffer(),{type:"array"});const sn=wb.SheetNames[0];if(!sn)throw new Error("هیچ برگه‌ای در فایل وجود ندارد.");
 const matrix=XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sn],{header:1,defval:"",raw:false,blankrows:false});if(!matrix.length)throw new Error("برگه اکسل خالی است.");
 const hi=matrix.findIndex(r=>Array.isArray(r)&&r.some(c=>aliases.village.has(norm(String(c??"")))));
 const hidx=hi>=0?hi:matrix.findIndex(r=>Array.isArray(r)&&r.some(c=>String(c??"").trim()!==""));if(hidx<0)throw new Error("ردیف عنوان ستون‌ها پیدا نشد.");
 const rawHeaders=matrix[hidx] as unknown[],headers=rawHeaders.map(c=>norm(String(c??"")));
 const find=(s:Set<string>)=>headers.findIndex(h=>s.has(h));
 const vi=find(aliases.village),di=find(aliases.day),ni=find(aliases.night),ri=find(aliases.number),resolved=vi>=0?vi:ri===0?1:0;
 if(resolved>=headers.length)throw new Error("ستون نام روستا پیدا نشد.");
 const extras=headers.map((name,index)=>({name,index})).filter(x=>x.name&&x.index!==resolved&&x.index!==di&&x.index!==ni&&x.index!==ri&&!["استان","نام روستا و استان","روستا و استان"].includes(x.name));
 const customFields=extras.map((x,i)=>({id:fieldId(x.name,i),name:String(rawHeaders[x.index]??x.name).trim(),enabled:true}));
 const data=matrix.slice(hidx+1).filter(r=>Array.isArray(r)&&r.some(c=>String(c??"").trim()!==""));
 const rows=data.map((r,i)=>({id:`village-${Date.now()}-${i}-${Math.random().toString(36).slice(2,7)}`,village:String(r[resolved]??""),day:di>=0?fare(String(r[di]??"")):"",night:ni>=0?fare(String(r[ni]??"")):"",custom:Object.fromEntries(extras.map((x,j)=>[customFields[j].id,String(r[x.index]??"")]))})).filter(r=>r.village.trim()||r.day||r.night||Object.values(r.custom).some(Boolean));
 if(!rows.length)throw new Error("هیچ ردیف داده‌ای بعد از سطر عنوان‌ها پیدا نشد. عنوان ستون روستا را بررسی کنید.");
 return{rows,customFields};
}
export async function exportVillageFareExcel(rows:VillageFareRow[],fields:VillageFareField[]){const X=await import("xlsx");const data=rows.map((r,i)=>({"ردیف":i+1,"روستا":r.village,"کرایه روز":r.day,"کرایه شب":r.night,...Object.fromEntries(fields.map(f=>[f.name,r.custom[f.id]??""]))}));const ws=X.utils.json_to_sheet(data),wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,"کرایه روستاها");X.writeFile(wb,"جدول-کرایه-روستاها.xlsx")}
