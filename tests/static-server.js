const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2];const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.txt':'text/plain','.mp4':'video/mp4'};
http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);
if(p.endsWith('/index.html')&&fs.existsSync(path.join(root,'REDIRECT_INDEX'))){r.writeHead(302,{Location:'/app/robots.txt'});return r.end()}
  if(p.endsWith('/index.html')&&fs.existsSync(path.join(root,'FAIL_INDEX'))){r.writeHead(500,{'Content-Type':'text/html'});return r.end('<h1>500 test</h1>')}
fs.readFile(f,(e,d)=>{if(e){r.writeHead(404,{'Content-Type':'text/html'});return r.end('<h1>404 test</h1>')}const ct=T[path.extname(f)]||'application/octet-stream';
  const rg=/bytes=(\d*)-(\d*)/.exec(q.headers.range||'');   // GitHub Pages 처럼 Range(206) 지원 — 영상 재생용
  if(rg){let s=rg[1]?+rg[1]:0,en=rg[2]?Math.min(+rg[2],d.length-1):d.length-1;if(!rg[1]&&rg[2]){s=Math.max(0,d.length-+rg[2]);en=d.length-1}r.writeHead(206,{'Content-Type':ct,'Content-Range':`bytes ${s}-${en}/${d.length}`,'Content-Length':en-s+1,'Accept-Ranges':'bytes','Cache-Control':'no-cache'});return r.end(d.subarray(s,en+1))}
  r.writeHead(200,{'Content-Type':ct,'Accept-Ranges':'bytes','Cache-Control':'no-cache'});r.end(d)})}).listen(8765,'127.0.0.1');
