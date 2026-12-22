import http from 'node:http';
import {database} from './local-db.mjs';
import './build.mjs';
const {default:worker}=await import('./dist/server/index.js');
const env={DB:database()};
const port=Number(process.env.PORT || 5173);
const host=process.env.HOST || '127.0.0.1';
const origin='http://'+host+':'+port;
http.createServer(async(req,res)=>{
  try{
    const parts=[];
    let length=0;
    for await(const part of req){
      length+=part.length;
      if(length>16384){res.writeHead(413);res.end();return}
      parts.push(part);
    }
    const site=process.env.PUBLIC_ORIGIN ? new URL(process.env.PUBLIC_ORIGIN).origin : origin;
    const input=new Request(site+req.url,{method:req.method,headers:req.headers,body:length?Buffer.concat(parts):undefined});
    const output=await worker.fetch(input,env);
    res.writeHead(output.status,Object.fromEntries(output.headers));
    res.end(Buffer.from(await output.arrayBuffer()));
  }catch(e){console.error(e.message);res.writeHead(500);res.end()}
}).listen(port,host,()=>console.log('Local: '+origin));
