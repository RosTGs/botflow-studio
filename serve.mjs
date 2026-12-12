import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css'};
http.createServer(async(req,res)=>{
 const path=req.url.split('?')[0];
 if(req.headers.host!=='127.0.0.1:4173' || req.method!=='GET' || !(path==='/' || /^\/assets\/[\w.-]+\.(js|css)$/.test(path))){res.writeHead(404).end();return;}
 const file=path==='/'?'/index.html':path;
 try{const body=await readFile(new URL('./dist'+file,import.meta.url));res.writeHead(200,{'Content-Type':types[extname(file)],'X-Content-Type-Options':'nosniff'}).end(body);}
 catch{res.writeHead(404).end();}
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'));
