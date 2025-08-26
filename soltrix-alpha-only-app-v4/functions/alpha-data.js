// functions/alpha-data.js
const crypto = require("crypto");
exports.handler = async (event) => {
  const debug = /(^|&)debug=1($|&)/.test(event.rawQuery||"");
  try {
    const p = new URLSearchParams(event.rawQuery||"");
    const sysSn = (p.get("siteId") || process.env.ALPHA_SITE_ID || "").trim();
    const appId = (process.env.ALPHA_APP_ID||"").trim();
    const secret= (process.env.ALPHA_APP_SECRET||"").trim();
    if(!appId||!secret) return j(500,{ok:false,error:"ALPHA_APP_ID/ALPHA_APP_SECRET fehlen."});
    if(!sysSn)         return j(400,{ok:false,error:"Seriennummer fehlt (?siteId=...)."});

    const pad=n=>String(n).padStart(2,"0");
    const now=new Date();
    const ts=`${now.getUTCFullYear()}-${pad(now.getUTCMonth()+1)}-${pad(now.getUTCDate())} ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`;
    const sign=crypto.createHash("sha512").update(appId+ts+secret).digest("hex");

    const resp = await fetch("https://open.alphaess.com/api/ESS/GetLastPowerData",{
      method:"POST",
      headers:{ "content-type":"application/json;charset=UTF-8", appid:appId, time:ts, sign },
      body: JSON.stringify({ sysSn })
    });
    const text = await resp.text();
    let json; try{ json=JSON.parse(text);}catch{ json={parseError:true,text};}
    if(!resp.ok) return j(resp.status,{ok:false,error:`HTTP ${resp.status}`,alphaRaw:debug?json:undefined});

    if(json.code!==200){
      return j(200,{ ok:false, error:"Alpha API Fehler", alpha:{code:json.code,msg:json.msg||json.message||null},
                     dbg: debug?{time_utc:ts, siteId:sysSn}:undefined });
    }
    const d=json.data||{};
    const mapped={ instant:{
      timestamp:new Date().toISOString(),
      pvPowerW:d.pPV??0, loadPowerW:d.pLoad??0, gridPowerW:d.feedInPower??0, batteryPowerW:d.chargePower??0,
      socPct:d.soc??0, batteryState:(d.chargePower??0)<0?"charging":((d.chargePower??0)>0?"discharging":"idle")
    }};
    return j(200,{ ok:true, siteId:sysSn, data:mapped });
  }catch(e){ return j(500,{ok:false,error:e.message||String(e)}); }
};
function j(statusCode,obj){ return { statusCode, headers:{ "content-type":"application/json","access-control-allow-origin":"*" }, body:JSON.stringify(obj)};}
