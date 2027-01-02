"use strict";
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const {spawn}=require("node:child_process");
const HOST="127.0.0.1",PORT=48327, PAGE="/postcard/",STATUS="/__looseleaf_r3_status";
const ORIGIN="http://"+HOST+":"+PORT, URL=ORIGIN+PAGE;
const EXPECTED_SHA="6b7ed46cf55b12f0fa28cdab7f78d1f885f8906999ef60f951bd7bc6c95cae80";
const IDLE_MS=45*60*1000;
const HEADERS=Object.freeze({
 "Cache-Control":"no-store",
 "X-Content-Type-Options":"nosniff",
 "Referrer-Policy":"no-referrer",
 "Cross-Origin-Resource-Policy":"same-origin",
 "X-Frame-Options":"DENY",
 "Permissions-Policy":"geolocation=(), camera=(), microphone=(), usb=(), payment=()",
 "Content-Security-Policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob: 'self'; font-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
});
function makeHandler(page,touch=()=>{}){
 const status=Buffer.from(JSON.stringify({app:"Looseleaf-Postcard-R3",sha256:EXPECTED_SHA,page:PAGE,localOnly:true}),"utf8");
 return (req,res)=>{
  function reply(code,body,type,extra={}){res.writeHead(code,{"Content-Type":type,"Content-Length":Buffer.byteLength(body),Connection:"close",...HEADERS,...extra});res.end(body)}
  if(req.socket.remoteAddress!==HOST||req.headers.host!==HOST+":"+PORT){reply(421,"Wrong address","text/plain; charset=utf-8");return}
  if(req.method!=="GET"){reply(405,"GET only","text/plain; charset=utf-8",{Allow:"GET"});return}
  if(req.url===PAGE){touch();reply(200,page,"text/html; charset=utf-8");return}
  if(req.url===STATUS){reply(200,status,"application/json; charset=utf-8");return}
  reply(404,"Not found","text/plain; charset=utf-8");
 };
}
function start(){
 const opts=process.argv.slice(2);
 if(opts.some(x=>x!=="--open")||opts.length>1){console.error("Usage: node server.cjs [--open]");process.exitCode=1;return}
 let page;try{
  page=fs.readFileSync(path.join(__dirname,"..","index.html"));
  const hash=crypto.createHash("sha256").update(page).digest("hex");
  if(hash!==EXPECTED_SHA)throw new Error("index.html fingerprint mismatch");
 }catch(e){console.error("Cannot open the verified R3 page:",e.message);process.exitCode=1;return}
 let idle,closing=false;
 function close(){if(closing)return;closing=true;clearTimeout(idle);server.close(()=>{console.log("Local notebook server closed.")});setTimeout(()=>server.closeAllConnections?.(),300).unref()}
 function touch(){if(closing)return;clearTimeout(idle);idle=setTimeout(()=>{console.log("45 min without reopening the page; closing local server.");close()},IDLE_MS)}
 const server=http.createServer({requestTimeout:5000,headersTimeout:5000,keepAliveTimeout:2000,maxHeaderSize:8192},makeHandler(page,touch));
 server.maxHeadersCount=24;server.maxConnections=8;
 server.on("error",e=>{
  clearTimeout(idle);
  if(e.code==="EADDRINUSE")console.error("The fixed local port is already occupied. No other page was opened; no other process was stopped. Close your previous notebook launcher or try again later.");
  else console.error("Local notebook could not start:",e.message);
  process.exitCode=1;
 });
 server.listen({host:HOST,port:PORT,exclusive:true},()=>{
  touch();console.log("Looseleaf Postcard R3 / local only\nOpen this exact address in the same browser profile:\n"+URL+"\nKeep this console open. Press Ctrl+C to stop; idle limit 45 minutes.\nNo other files or uploads are served.");
  if(opts.includes("--open")){
   if(process.platform!=="win32"){console.log("Please open the address above in your browser.");return}
   const c=spawn(process.env.ComSpec||"cmd.exe",["/d","/s","/c","start","",URL],{windowsHide:true,stdio:"ignore",detached:true});
   c.on("error",()=>console.log("Could not open the default browser automatically; use the address above."));c.unref();
  }
 });
 process.once("SIGINT",close);process.once("SIGTERM",close);
}
if(require.main===module)start();
module.exports={makeHandler,HOST,PORT,PAGE,STATUS,URL,EXPECTED_SHA,HEADERS};
