import http from 'node:http';
import https from 'node:https';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const root=dirname(fileURLToPath(import.meta.url));
const role='admin';
const admin=role==='admin';
const port=Number(process.env.PORT||(admin?3001:3000));
const backend=new URL(process.env.BACKEND_URL||'http://127.0.0.1:3002');
if(!['http:','https:'].includes(backend.protocol)||backend.username||backend.password||backend.pathname!=='/'||backend.search||backend.hash)throw Error('BACKEND_URL must be an HTTP(S) origin');
const localBackend=['localhost','127.0.0.1','[::1]'].includes(backend.hostname);
const secret=process.env.GATEWAY_SECRET||'';
if((!localBackend||secret)&&secret.length<32)throw Error('Set the shared GATEWAY_SECRET (32+ characters)');
const origin=process.env.APP_ORIGIN?new URL(process.env.APP_ORIGIN).origin:null;
const website=new URL(process.env.WEBSITE_URL||'http://localhost:3000');
if(!['https:','http:'].includes(website.protocol)||website.username||website.password)throw Error('Invalid WEBSITE_URL');
const escapedWebsite=website.href.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const assets=admin?{'/':'index.html','/admin.js':'admin.js','/admin.css':'admin.css'}:{'/':'index.html','/site.js':'site.js','/style.css':'style.css','/art.svg':'art.svg'};
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml'};
function reply(res,status,error){if(!res.headersSent){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify({error}));}else res.destroy();}
const server=http.createServer((req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
 if(admin)res.setHeader('X-Robots-Tag','noindex, nofollow');
 let path;try{path=new URL(req.url,'http://localhost').pathname;}catch{return reply(res,400,'Invalid URL');}
 const method=req.method;
 if(method==='GET'&&Object.hasOwn(assets,path)){
  const file=assets[path];let content=readFileSync(join(root,'public',file));if(admin&&file==='index.html')content=content.toString().replaceAll('__WEBSITE_URL__',escapedWebsite);
  res.writeHead(200,{'Content-Type':mime[file.split('.').pop()],'Cache-Control':'no-store'});return res.end(content);
 }
 if(admin&&method==='GET'&&path==='/robots.txt'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('User-agent: *\nDisallow: /\n');}
 const media=method==='GET'&&/^\/media\/[a-f0-9]{32}$/.test(path);
 const allowed=media||(admin?((method==='POST'&&path==='/api/login')||((path==='/api/admin'||path.startsWith('/api/admin/'))&&['GET','POST','PUT','DELETE'].includes(method))):((method==='GET'&&path==='/api/site')||(method==='POST'&&path==='/api/inquiry')));
 if(!allowed)return reply(res,404,'Not found');
 if(method!=='GET'){
  const expected=origin||`http://${req.headers.host}`;
  if((req.headers.origin&&req.headers.origin!==expected)||req.headers['sec-fetch-site']==='cross-site')return reply(res,403,'Origin not allowed');
 }
 const headers={'x-studio-app':role,'x-studio-gateway':secret,'x-studio-client':req.socket.remoteAddress||'unknown'};
 for(const k of ['content-type','content-length'])if(req.headers[k])headers[k]=req.headers[k];
 // Public gateway never forwards admin cookies, even if the browser shares a localhost hostname.
 if(admin&&req.headers.cookie)headers.cookie=req.headers.cookie;
 const target=new URL(path,backend);const upstream=(target.protocol==='https:'?https:http).request(target,{method,headers,timeout:60000},r=>{
  const h={};for(const k of ['content-type','cache-control','content-length'])if(r.headers[k])h[k]=r.headers[k];if(admin&&r.headers['set-cookie'])h['set-cookie']=r.headers['set-cookie'];res.writeHead(r.statusCode||502,h);r.pipe(res);
 });
 upstream.on('timeout',()=>upstream.destroy(new Error('Backend timeout')));upstream.on('error',()=>reply(res,502,'Studio backend is unavailable. Please try again.'));req.on('aborted',()=>upstream.destroy());res.on('close',()=>{if(!res.writableEnded)upstream.destroy();});req.pipe(upstream);
});
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log(`${role} app listening on ${port}`));
