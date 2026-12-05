const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2];const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.txt':'text/plain'};
http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);
if(p.endsWith('/index.html')&&fs.existsSync(path.join(root,'REDIRECT_INDEX'))){r.writeHead(302,{Location:'/app/robots.txt'});return r.end()}
  if(p.endsWith('/index.html')&&fs.existsSync(path.join(root,'FAIL_INDEX'))){r.writeHead(500,{'Content-Type':'text/html'});return r.end('<h1>500 test</h1>')}
fs.readFile(f,(e,d)=>{if(e){r.writeHead(404,{'Content-Type':'text/html'});return r.end('<h1>404 test</h1>')}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});r.end(d)})}).listen(8765,'127.0.0.1');
