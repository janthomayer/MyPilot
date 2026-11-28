const origin="https://janthomayer.github.io";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const cache=new Map<string,{time:number,result:unknown}>();
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"POST required"},405);
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return json({error:"Origin not allowed"},403);
 try{
  const {ids}=await req.json();
  if(typeof ids!=="string"||!/^([A-Z]{4})(,[A-Z]{4}){0,7}$/.test(ids))return json({error:"Enter 1–8 ICAO station identifiers"},400);
  const stations=[...new Set(ids.split(","))].sort().join(",");
  const hit=cache.get(stations);if(hit&&Date.now()-hit.time<60000)return json(hit.result);
  const fetchReport=async(kind:string)=>{
   const u=new URL("https://aviationweather.gov/api/data/"+kind);u.searchParams.set("ids",stations);u.searchParams.set("format","raw");
   try{const r=await fetch(u,{headers:{Accept:"text/plain","User-Agent":"MyPilot aviation briefing"},signal:AbortSignal.timeout(10000)});
    if(r.status===204)return {status:"empty",raw:""};
    if(!r.ok)return {status:"error",error:"AWC HTTP "+r.status,raw:""};
    const raw=(await r.text()).trim();return {status:raw?"ok":"empty",raw:raw.slice(0,60000)};
   }catch{return {status:"error",error:"AWC unavailable",raw:""}}
  };
  const [metar,taf]=await Promise.all([fetchReport("metar"),fetchReport("taf")]);
  const result={stations,source:"https://aviationweather.gov/",retrieved_at:new Date().toISOString(),metar,taf};
  if(metar.status!=="error"&&taf.status!=="error"){if(cache.size>=100)cache.clear();cache.set(stations,{time:Date.now(),result})}
  return json(result);
 }catch{return json({error:"Invalid request or upstream unavailable"},400)}
});