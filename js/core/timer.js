// 종료 시각 기반 타이머: 백그라운드 지연을 누적하지 않는다.
export function createTimer({onTick=()=>{},onDone=()=>{}}={}){
 let endsAt=null,remaining=0,paused=false,handle=null,active=false;
 const clear=()=>{if(handle!==null)clearInterval(handle);handle=null};
 const left=()=>active&&!paused?Math.max(0,endsAt-Date.now()):remaining;
 const tick=()=>{if(!active||paused)return;remaining=left();onTick(remaining);if(active&&!paused&&left()===0){clear();active=false;endsAt=null;onDone()}};
 return {start(ms){clear();remaining=Math.max(0,Number(ms)||0);endsAt=Date.now()+remaining;active=true;paused=false;handle=setInterval(tick,250);tick()},pause(){if(!active||paused)return;remaining=left();paused=true;endsAt=null;clear()},resume(){if(!active||!paused)return;paused=false;endsAt=Date.now()+remaining;handle=setInterval(tick,250);tick()},add(sec){if(!active)return;const ms=Number(sec)*1000;if(!Number.isFinite(ms))return;if(paused)remaining=Math.max(0,remaining+ms);else{endsAt=Math.max(Date.now(),endsAt+ms);tick()}},stop(){clear();active=false;paused=false;remaining=0;endsAt=null},state(){return {remainingMs:left(),endsAt,paused,active}}};
}
