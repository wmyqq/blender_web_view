// Opt-in loopback driver. No Browser automation deps or external site access.
import {spawn,spawnSync} from 'node:child_process';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {arch,cpus,platform,release,tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const {values}=parseArgs({options:{
  chrome:{type:'string',default:process.env.CHROME_BIN??'chromium'},
  software:{type:'boolean',default:false},
  smoke:{type:'boolean',default:false},
  timeout:{type:'string',default:'120'}
}});
const seconds=Number(values.timeout);
if (!Number.isInteger(seconds) || seconds<2 || seconds>900) throw new Error('--timeout must be 2–900 seconds');
const profile=values.smoke?'smoke':'full';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const prefix='/qa/modules/qa-04/';
const staticFiles=new Map([
  [prefix+'browser.html','text/html'],
  [prefix+'browser-bench.mjs','text/javascript'],
  ['/src/modules/view-03/geometry-adapter.mjs','text/javascript'],
  ['/node_modules/three/build/three.module.js','text/javascript'],
  ['/node_modules/three/build/three.core.js','text/javascript']
]);
const host={os:platform(),kernel:release(),architecture:arch(),cpu:cpus()[0]?.model??null,
  logicalProcessors:cpus().length,node:process.version};
function unavailable(reason){return {schema:'qa04-browser-v1',status:'unavailable',profile,reason};}

async function drive() {
  const version=spawnSync(values.chrome,['--version'],{encoding:'utf8',timeout:10000});
  if (version.status!==0)
    return {...unavailable(`Browser executable did not run: ${version.error?.code??(version.stderr??'').trim().split('\n').at(-1)??'unknown'}`),host};
  for (const pathname of staticFiles.keys()) {
    try {await readFile(join(root,pathname));}
    catch {return {...unavailable(`Required local benchmark asset is absent: ${pathname.slice(1)}`),host};}
  }
  const userDataDir=await mkdtemp(join(tmpdir(),'qa04-browser-'));
  let complete;
  const done=new Promise(resolve=>{complete=resolve;});
  const localeURL=new URL('http://127.0.0.1');
  const server=createServer(async(req,res)=>{
    const {pathname}=new URL(req.url,localeURL);
    if(req.method==='POST' && pathname==='/qa04-result') {
      try {
        const parts=[];
        let size=0;
        for await(const chunk of req) {
          size+=chunk.length;
          if (size>1024*1024) throw new Error('Result too large');
          parts.push(chunk);
        }
        const report=JSON.parse(Buffer.concat(parts).toString('utf8'));
        if (report?.schema!=='qa04-browser-v1' || report?.profile!==profile ||
            !['unavailable','measured'].includes(report.status)) throw new Error('Unexpected result schema');
        res.writeHead(200).end('saved');
        complete(report);
      } catch {res.writeHead(400).end('invalid result');}
      return;
    }
    if(req.method!=='GET' || !staticFiles.has(pathname)) {res.writeHead(404).end();return;}
    try {
      const body=await readFile(join(root,pathname));
      res.writeHead(200,{'Content-Type':staticFiles.get(pathname),'Cache-Control':'no-store'}).end(body);
    } catch {res.writeHead(404).end();}
  });
  let chrome,timer;
  let stderr='';
  try {
    await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).once('error',reject));
    const url=`http://127.0.0.1:${server.address().port}${prefix}browser.html?runner=1&profile=${profile}&software=${Number(values.software)}`;
    const args=['--headless=new','--no-first-run','--disable-background-networking','--disable-dev-shm-usage',`--user-data-dir=${userDataDir}`];
    if(values.software) args.push('--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader');
    chrome=spawn(values.chrome,[...args,url],{stdio:['ignore','ignore','pipe']});
    chrome.stderr.on('data',data=>{stderr=(stderr+data).slice(-4000);});
    chrome.once('error',error=>complete(unavailable(`Headless browser failed to start: ${error.code??error.message}`)));
    chrome.once('exit',(code,signal)=>complete(unavailable(`Browser exited before reporting (${code??signal})`)));
    timer=setTimeout(()=>complete(unavailable('Browser produced no result within the configured timeout')),seconds*1000);
    const report=await done;
    const diagnostic=report.status==='unavailable'&&stderr?stderr.replaceAll(userDataDir,'[profile]').trim().split('\n').slice(-5).join('\n'):undefined;
    return {...report,host,browserVersion:version.stdout.trim(),runnerBackendRequested:values.software?'swiftshader':'default',
      ...(diagnostic?{diagnostic}:{})};
  } finally {
    clearTimeout(timer);
    if(chrome&&chrome.exitCode===null&&chrome.signalCode===null&&chrome.pid) {
      const closed=once(chrome,'exit').catch(()=>{});
      chrome.kill('SIGTERM');
      const force=setTimeout(()=>chrome.kill('SIGKILL'),1500);
      await closed;
      clearTimeout(force);
    }
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
    await rm(userDataDir,{recursive:true,force:true}).catch(()=>{});
  }
}

let output;
try {output=await drive();}
catch(error){output={...unavailable(`Local runner unavailable: ${error.code??error.message}`),host};}
console.log(JSON.stringify(output,null,2));
if(output.status!=='measured') process.exitCode=1;
