import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const key=fs.readFileSync(path.join(process.env.USERPROFILE,'ZAP','config.xml'),'utf8').match(/<api>[\s\S]*?<key>([^<]+)<\/key>/)?.[1];
if(!key) throw Error('No se encontro la clave API local de ZAP');
async function api(component,type,name,params={}) {
 const url=new URL(`http://127.0.0.1:8080/JSON/${component}/${type}/${name}/`);
 for(const [k,v] of Object.entries(params)) url.searchParams.set(k,String(v));
 const res=await fetch(url,{headers:{'X-ZAP-API-Key':key}});
 const data=await res.json();
 if(!res.ok||data.code) throw Error(`${name}: ${JSON.stringify(data)}`);
 return data;
}
const base='http://127.0.0.1:3001/api/v1/penalties';
if(process.argv[2]==='init') {
 await api('core','action','newSession',{name:path.join(dir,'Penalties-ZAP'),overwrite:false});
 const {contextId}=await api('context','action','newContext',{contextName:'Penalties - solo API'});
 await api('context','action','includeInContext',{contextName:'Penalties - solo API',regex:'http://127\\.0\\.0\\.1:3001/api/v1/penalties(?:/.*)?'});
 await api('context','action','setContextInScope',{contextName:'Penalties - solo API',booleanInScope:true});
 await api('context','action','exportContext',{contextName:'Penalties - solo API',contextFile:path.join(dir,'Penalties.context')});
 await api('ascan','action','addScanPolicy',{scanPolicyName:'Penalties - SQLi XSS CRLF',alertThreshold:'MEDIUM',attackStrength:'LOW'});
 await api('ascan','action','disableAllScanners',{scanPolicyName:'Penalties - SQLi XSS CRLF'});
 await api('ascan','action','enableScanners',{ids:'40018,40012,40003',scanPolicyName:'Penalties - SQLi XSS CRLF'});
 const configured=await api('ascan','view','scanners',{scanPolicyName:'Penalties - SQLi XSS CRLF'});
 fs.writeFileSync(path.join(dir,'zap-reglas.json'),JSON.stringify(configured,null,2));
 const history=[];
 async function send(method,suffix,body) {
  const payload=body?JSON.stringify(body):'';
  const request=`${method} ${base}${suffix} HTTP/1.1\r\nHost: 127.0.0.1:3001\r\nContent-Type: application/json\r\nAccept: application/json\r\n${payload?`Content-Length: ${Buffer.byteLength(payload)}\r\n`:''}\r\n${payload}`;
  const data=await api('core','action','sendRequest',{request,followRedirects:false});
  history.push(data);return JSON.parse(data.sendRequest[0].responseBody);
 }
 await send('GET','/loan/3');
 const created=await send('POST','',{id_prestamo:3,motivo:'Evidencia ZAP penalties',monto:4.25});
 await send('PATCH',`/${created.data.id_penalizacion}/status`,{status:'CONDONADO'});
 await send('POST','',{id_prestamo:3,motivo:'Validacion ZAP monto negativo',monto:-1});
 await send('PATCH',`/${created.data.id_penalizacion}/status`,{status:'INVALIDO'});
 await send('GET','/loan/abc');
 fs.writeFileSync(path.join(dir,'zap-peticiones-iniciales.json'),JSON.stringify(history,null,2));
 fs.writeFileSync(path.join(dir,'zap-ejecucion.json'),JSON.stringify({base,contextId,policy:'Penalties - SQLi XSS CRLF',createdId:created.data.id_penalizacion,startedAt:new Date().toISOString()},null,2));
 console.log('Contexto restringido y 6 peticiones reales cargadas en ZAP.');
} else if(process.argv[2]==='scan') {
 const run=JSON.parse(fs.readFileSync(path.join(dir,'zap-ejecucion.json')));
 const {scan}=await api('ascan','action','scan',{url:base,recurse:true,inScopeOnly:true,contextId:run.contextId,scanPolicyName:run.policy});
 run.scanId=scan; fs.writeFileSync(path.join(dir,'zap-ejecucion.json'),JSON.stringify(run,null,2));
 console.log(JSON.stringify({scanId:scan}));
} else {
 const run=JSON.parse(fs.readFileSync(path.join(dir,'zap-ejecucion.json')));
 const scans=await api('ascan','view','scans');
 const pending=await api('pscan','view','recordsToScan');
 const alerts=await api('core','view','alerts',{baseurl:base,start:0,count:1000});
 const messages=await api('core','view','messages',{baseurl:base,start:0,count:10000});
 fs.writeFileSync(path.join(dir,'zap-alertas.json'),JSON.stringify(alerts,null,2));
 fs.writeFileSync(path.join(dir,'zap-mensajes.json'),JSON.stringify(messages,null,2));
 fs.writeFileSync(path.join(dir,'zap-estado.json'),JSON.stringify({scans,pending,checkedAt:new Date().toISOString()},null,2));
 console.log(JSON.stringify({scans,pending,alerts:alerts.alerts.length,messages:messages.messages.length}));
}
