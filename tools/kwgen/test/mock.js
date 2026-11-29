(()=>{
const me='p'+Math.random().toString(36).slice(2,10);
function mkRoom(name){
  const bc=new BroadcastChannel('mock-'+name);const map=new Map();let mine={};let snap=Object.freeze([]);
  const rebuild=()=>{snap=Object.freeze([...map.values()].map(e=>Object.freeze({peer:e.id,by:null,isMe:e.id===me,sameTab:e.id===me,kind:'viewer',guest:false,presence:Object.freeze(e.p),updatedAt:e.t})))};
  const put=(id,p)=>{if(p==null)map.delete(id);else map.set(id,{id,p,t:Date.now()});rebuild()};
  put(me,mine);
  bc.onmessage=ev=>{const d=ev.data;if(d.leave)put(d.id,null);else put(d.id,d.p)};
  const send=()=>bc.postMessage({id:me,p:mine});
  const iv=setInterval(()=>{send();const now=Date.now();for(const [k,e] of map)if(k!==me&&now-e.t>2500){map.delete(k);rebuild()}},300);
  return{name,presence:async patch=>{mine=Object.assign({},mine,patch);for(const k in mine)if(mine[k]===null)delete mine[k];put(me,mine);send()},
    peers:()=>snap,onPeers:()=>()=>{},connected:()=>true,onConnection:f=>{setTimeout(()=>f(true));return()=>{}},
    leave:async()=>{clearInterval(iv);bc.postMessage({id:me,leave:1});bc.close()}};
}
const lobby=mkRoom('__lobby');
lobby.join=async n=>mkRoom(n);
window.claude={use:async n=>n==='room'?lobby:null};
})();
