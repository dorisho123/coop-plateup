const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const PORT = process.env.PORT || 10000;
const HOST = '0.0.0.0';
const publicDir = __dirname;

const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};

const server = http.createServer((req,res)=>{
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const requested = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.resolve(publicDir, '.' + requested);
  if (!filePath.startsWith(publicDir + path.sep) && filePath !== path.join(publicDir,'index.html')) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.readFile(filePath,(err,data)=>{
    if(err){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Not found');}
    res.writeHead(200,{'Content-Type':mime[path.extname(filePath)] || 'application/octet-stream','Cache-Control':'no-cache'});
    res.end(data);
  });
});

const wss = new WebSocket.Server({server});
const rooms = new Map();

function newRoom(code){return {code,clients:[],players:[],orders:[],money:0,day:1,timeLeft:120,started:false,log:['Nhà hàng đã mở cửa!'],lastOrder:0,lastTick:Date.now()};}
function send(ws,obj){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj));}
function broadcast(r){const state={players:r.players,orders:r.orders,money:r.money,day:r.day,timeLeft:r.timeLeft,started:r.started,log:r.log.slice(-7)};r.clients.forEach(c=>send(c,{type:'state',state}));}
function log(r,s){r.log.push(s);if(r.log.length>20)r.log.shift();}
function roomCode(){return Math.random().toString(36).slice(2,7).toUpperCase();}
function startIfReady(r){if(r.players.length===3&&!r.started){r.started=true;log(r,'Đủ 3 đầu bếp! Bắt đầu ca làm.');broadcast(r);}}
function nearestStation(p){const stations=[['prep',180,180],['cook',450,155],['serve',720,180],['wash',720,430]];return stations.sort((a,b)=>Math.hypot(p.x-a[1],p.y-a[2])-Math.hypot(p.x-b[1],p.y-b[2]))[0];}

wss.on('connection',ws=>{
 ws.on('message',raw=>{
  let m;try{m=JSON.parse(raw)}catch{return}
  if(m.type==='create'||m.type==='join'){
   let code=m.type==='create'?roomCode():String(m.room||'').toUpperCase();let r=rooms.get(code);
   if(m.type==='create'){while(rooms.has(code))code=roomCode();r=newRoom(code);rooms.set(code,r)}
   else if(!r){send(ws,{type:'error',message:'Không tìm thấy phòng này.'});return}
   if(r.players.length>=3){send(ws,{type:'error',message:'Phòng đã đủ 3 người.'});return}
   const id=Math.random().toString(36).slice(2,10);const p={id,name:String(m.name||'Chef').slice(0,14),x:380+r.players.length*65,y:460,holding:''};
   ws.room=code;ws.playerId=id;r.clients.push(ws);r.players.push(p);send(ws,{type:'joined',room:code,id});
   log(r,p.name+' đã vào bếp ('+r.players.length+'/3).');broadcast(r);startIfReady(r);return;
  }
  const r=rooms.get(ws.room);if(!r)return;const p=r.players.find(x=>x.id===ws.playerId);if(!p)return;
  if(m.type==='move'){p.x=Math.max(60,Math.min(840,Number(m.x)||p.x));p.y=Math.max(70,Math.min(550,Number(m.y)||p.y));}
  if(m.type==='interact'&&r.started){
   const [station]=nearestStation(p);
   if(station==='prep'){if(!p.holding){p.holding='Nguyên liệu';log(r,p.name+' lấy nguyên liệu.');}else log(r,'Tay đang bận, hãy giao hoặc chế biến món trước.');}
   else if(station==='cook'){if(p.holding==='Nguyên liệu'){p.holding='Món đã nấu';log(r,p.name+' đã nấu xong một món!');}else log(r,'Cần lấy nguyên liệu trước khi nấu.');}
   else if(station==='serve'){if(p.holding==='Món đã nấu'&&r.orders.length){let o=r.orders.shift();p.holding='';r.money+=12;log(r,p.name+' phục vụ '+o.item+'! +$12');}else if(!r.orders.length)log(r,'Chưa có khách gọi món.');else log(r,'Món chưa được nấu xong.');}
   else if(station==='wash'){p.holding='';log(r,p.name+' đã dọn khu vực.');}
  }
  broadcast(r);
 });
 ws.on('close',()=>{const r=rooms.get(ws.room);if(!r)return;r.clients=r.clients.filter(c=>c!==ws);r.players=r.players.filter(p=>p.id!==ws.playerId);log(r,'Một đầu bếp đã rời phòng.');if(!r.players.length)rooms.delete(r.code);else broadcast(r);});
});

setInterval(()=>{
 for(const r of rooms.values()){
  if(!r.started)continue;
  const now=Date.now();if(now-r.lastTick>=1000){r.lastTick=now;r.timeLeft=Math.max(0,r.timeLeft-1);r.orders.forEach(o=>o.wait--);r.orders=r.orders.filter(o=>o.wait>0);
   if(now-r.lastOrder>9000&&r.orders.length<5){r.orders.push({item:['Burger','Salad','Fries'][Math.floor(Math.random()*3)],wait:45});r.lastOrder=now;log(r,'Có khách mới gọi món!');}
   if(r.timeLeft===0){r.day++;r.timeLeft=120;r.orders=[];log(r,'Kết thúc ngày! Chuẩn bị cho ngày '+r.day+'.');}
   broadcast(r);
  }
 }
},250);

server.listen(PORT,HOST,()=>console.log(`Co-op Restaurant listening on ${HOST}:${PORT}`));
