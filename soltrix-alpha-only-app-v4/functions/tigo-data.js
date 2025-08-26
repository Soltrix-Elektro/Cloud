// functions/tigo-data.js
exports.handler = async (event) => {
  try{
    const p=new URLSearchParams(event.rawQuery||""); const plantId=p.get("plantId");
    if(!plantId) return j(400,{ok:false,error:"plantId fehlt"});
    const token=process.env.TIGO_API_TOKEN; if(!token) return j(500,{ok:false,error:"Bitte TIGO_API_TOKEN setzen."});
    const base=process.env.TIGO_BASE||"https://ei.tigoenergy.com/api/v3";
    const url=`${base}/summary/plant/${encodeURIComponent(plantId)}`;
    const r=await fetch(url,{ headers:{ authorization:`Bearer ${token}` }});
    if(!r.ok) return j(r.status,{ok:false,error:`HTTP ${r.status}`});
    const jn=await r.json();
    const summary={ name:jn?.name||jn?.plantName||"Tigo Plant", status:jn?.status||"unknown",
                    moduleCount:jn?.moduleCount??jn?.modules??0, dayWh:jn?.dayWh??jn?.dayEnergy??0 };
    return j(200,{ ok:true, plantId, summary });
  }catch(e){ return j(500,{ok:false,error:e.message||String(e)}); }
};
function j(statusCode,obj){ return { statusCode, headers:{ "content-type":"application/json" }, body:JSON.stringify(obj)};}
