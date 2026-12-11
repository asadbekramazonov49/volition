// Demo-mode app templates. Each returns one self-contained HTML file.

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const STORE = `const store=(()=>{try{localStorage.getItem('x');return localStorage}catch(e){const m={};return{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)}}}})();`;

const base = (title: string, css: string, body: string, js = '') => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>
*{box-sizing:border-box}body{margin:0;font:16px/1.5 Inter,system-ui,Arial,sans-serif;color:#1f2322;background:#fff}
a{color:inherit}button{font:inherit;cursor:pointer}
${css}
</style></head><body>
${body}
${js ? `<script>${STORE}
${js}</script>` : ''}
</body></html>`;

export function bookingApp(name: string) {
  return base(
    name,
    `header{display:flex;justify-content:space-between;align-items:center;padding:24px 32px;border-bottom:1px solid #eee}
h1{font-size:40px;letter-spacing:-.03em;margin:0 0 8px}main{max-width:880px;margin:40px auto;padding:0 24px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin:24px 0}
.svc{border:1px solid #e3e3e3;border-radius:10px;padding:18px}.svc.sel{border-color:#111;box-shadow:0 0 0 1px #111}
.slots{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}.slot{border:1px solid #ddd;background:#fff;border-radius:6px;padding:8px 12px}
.slot.sel{background:#111;color:#fff;border-color:#111}input{width:100%;padding:12px;border:1px solid #ddd;border-radius:6px;margin:6px 0 12px;font:inherit}
.cta{background:#111;color:#fff;border:0;border-radius:6px;padding:13px 22px}.ok{background:#f3f7f1;border:1px solid #cfe3c6;padding:16px;border-radius:8px;margin-top:16px}
.muted{color:#727272}`,
    `<header><strong>${esc(name)}</strong><span class="muted">Open today 9:00 to 19:00</span></header>
<main><h1>Book an appointment</h1><p class="muted">Pick a service, choose a time and you're done.</p>
<div class="grid" id="svcs"></div><h3>Choose a time</h3><div class="slots" id="slots"></div>
<h3>Your details</h3><input id="nm" placeholder="Name"><input id="ph" placeholder="Phone">
<button class="cta" id="book">Confirm booking</button><div id="msg"></div>
<h3 style="margin-top:40px">Your bookings</h3><div id="list" class="muted">No bookings yet.</div></main>`,
    `const S=[["Consultation","30 min","$20"],["Standard session","60 min","$45"],["Premium session","90 min","$70"]];
const T=["09:00","10:00","11:30","13:00","14:30","16:00","17:30"];let s=0,t=null;
const B=JSON.parse(store.getItem('bk')||'[]');
function r(){svcs.innerHTML=S.map((x,i)=>'<div class="svc'+(i==s?' sel':'')+'" onclick="s='+i+';r()"><b>'+x[0]+'</b><div class="muted">'+x[1]+' · '+x[2]+'</div></div>').join('');
const taken=B.map(b=>b.t);slots.innerHTML=T.map(x=>'<button class="slot'+(x==t?' sel':'')+'" '+(taken.includes(x)?'disabled style="opacity:.35"':'')+' onclick="t=\\''+x+'\\';r()">'+x+'</button>').join('');
list.innerHTML=B.length?B.map(b=>b.n+' — '+b.s+' at '+b.t).join('<br>'):'No bookings yet.'}
book.onclick=()=>{if(!t||!nm.value.trim()){msg.innerHTML='<p style="color:#a7372a">Choose a time and enter your name.</p>';return}
B.push({n:nm.value.trim(),s:S[s][0],t});store.setItem('bk',JSON.stringify(B));msg.innerHTML='<div class="ok">Booked: '+S[s][0]+' at '+t+'. See you soon!</div>';t=null;r()};r();`,
  );
}

export function storeApp(name: string) {
  return base(
    name,
    `header{display:flex;justify-content:space-between;align-items:center;padding:22px 32px;border-bottom:1px solid #eee;position:sticky;top:0;background:#fff}
main{max-width:1000px;margin:32px auto;padding:0 24px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:18px}
.card{border:1px solid #eee;border-radius:10px;overflow:hidden}.img{height:150px;display:grid;place-items:center;font-size:48px;background:#f6f6f4}
.card div.b{padding:14px}.add{width:100%;background:#111;color:#fff;border:0;border-radius:6px;padding:10px;margin-top:10px}
aside{position:fixed;right:0;top:0;bottom:0;width:320px;background:#fff;border-left:1px solid #eee;padding:24px;transform:translateX(100%);transition:.2s}
aside.open{transform:none}.row{display:flex;justify-content:space-between;margin:8px 0}.cart{border:1px solid #ddd;background:#fff;border-radius:6px;padding:8px 14px}`,
    `<header><strong>${esc(name)}</strong><button class="cart" onclick="cartEl.classList.toggle('open')">Cart (<span id="cnt">0</span>)</button></header>
<main><h1 style="font-size:40px;letter-spacing:-.03em">New arrivals</h1><div class="grid" id="grid"></div></main>
<aside id="cartEl"><h2>Your cart</h2><div id="items"></div><hr><div class="row"><b>Total</b><b id="tot">$0</b></div>
<button class="add" id="pay">Checkout</button><p id="note" style="color:#727272;font-size:14px"></p></aside>`,
    `const P=[["Canvas tote","👜",24],["Ceramic mug","☕",16],["Notebook","📓",12],["Desk plant","🪴",29],["Candle","🕯️",18],["Headphones","🎧",79]];
const C={};grid.innerHTML=P.map((p,i)=>'<div class="card"><div class="img">'+p[1]+'</div><div class="b"><b>'+p[0]+'</b><div>$'+p[2]+'</div><button class="add" onclick="add('+i+')">Add to cart</button></div></div>').join('');
function add(i){C[i]=(C[i]||0)+1;draw();cartEl.classList.add('open')}
function draw(){const k=Object.keys(C);cnt.textContent=k.reduce((a,i)=>a+C[i],0);
items.innerHTML=k.length?k.map(i=>'<div class="row"><span>'+P[i][0]+' × '+C[i]+'</span><span>$'+P[i][2]*C[i]+'</span></div>').join(''):'<p>Your cart is empty.</p>';
tot.textContent='$'+k.reduce((a,i)=>a+P[i][2]*C[i],0)}
pay.onclick=()=>{note.textContent=Object.keys(C).length?'Demo checkout: connect a payment provider to take real payments.':'Add something first.'};draw();`,
  );
}

export function gameApp(name: string) {
  return base(
    name,
    `body{background:#111;color:#fff;display:grid;place-items:center;min-height:100vh}canvas{background:#1b1d1c;border-radius:10px;display:block}
.hud{display:flex;justify-content:space-between;width:480px;margin-bottom:10px}button{background:#fff;color:#111;border:0;border-radius:6px;padding:10px 18px;margin-top:12px}`,
    `<div><div class="hud"><b>${esc(name)}</b><span>Score <b id="sc">0</b> · Best <b id="bs">0</b></span></div>
<canvas id="c" width="480" height="360"></canvas><div style="text-align:center"><button id="go">Start</button>
<p style="color:#999;font-size:14px">Move with the mouse or arrow keys. Catch the green dots, avoid the red ones.</p></div></div>`,
    `const x=c.getContext('2d');let p={x:240},o=[],sc=0,run=false,best=+store.getItem('best')||0;bs.textContent=best;
c.onmousemove=e=>{const r=c.getBoundingClientRect();p.x=e.clientX-r.left};addEventListener('keydown',e=>{if(e.key=='ArrowLeft')p.x-=30;if(e.key=='ArrowRight')p.x+=30});
function tick(){if(!run)return;if(Math.random()<.05)o.push({x:Math.random()*460+10,y:-10,g:Math.random()<.7,v:2+sc/40});
x.clearRect(0,0,480,360);x.fillStyle='#fff';x.fillRect(p.x-30,340,60,8);
for(const d of o){d.y+=d.v;x.fillStyle=d.g?'#5ad16b':'#e5534b';x.beginPath();x.arc(d.x,d.y,8,0,7);x.fill();
if(d.y>332&&d.y<350&&Math.abs(d.x-p.x)<36){d.hit=1;if(d.g){sc++;sc_()}else{end();return}}}
o=o.filter(d=>!d.hit&&d.y<370);requestAnimationFrame(tick)}
function sc_(){document.getElementById('sc').textContent=sc}
function end(){run=false;if(sc>best){best=sc;store.setItem('best',best);bs.textContent=best}x.fillStyle='#fff';x.font='28px Inter,sans-serif';x.textAlign='center';x.fillText('Game over · '+sc,240,180);go.textContent='Play again'}
go.onclick=()=>{o=[];sc=0;sc_();run=true;tick()};`,
  );
}

export function landingApp(name: string, idea: string) {
  return base(
    name,
    `main{max-width:760px;margin:0 auto;padding:80px 28px}h1{font-size:52px;line-height:1.05;letter-spacing:-.035em;margin:0 0 20px}
p.lead{font-size:22px;color:#444}.cta{display:inline-block;background:#111;color:#fff;border-radius:6px;padding:14px 24px;text-decoration:none;margin-top:16px}
.f{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:56px}.f div{border-top:1px solid #ddd;padding-top:14px}
form{display:flex;gap:8px;margin-top:40px}input{flex:1;padding:13px;border:1px solid #ddd;border-radius:6px;font:inherit}
@media(max-width:600px){.f{grid-template-columns:1fr}h1{font-size:38px}}`,
    `<main><p style="color:#727272">${esc(name)}</p><h1>${esc(idea.charAt(0).toUpperCase() + idea.slice(1))}</h1>
<p class="lead">A focused first version: the core flow, ready to test with real people.</p>
<a class="cta" href="#join">Join the waitlist</a>
<div class="f"><div><b>Simple</b><p>One clear job, done well.</p></div><div><b>Fast</b><p>Loads instantly on any phone.</p></div><div><b>Yours</b><p>Edit anything in the next message.</p></div></div>
<form id="join" onsubmit="event.preventDefault();this.outerHTML='<p>Thanks! You are on the list.</p>'"><input type="email" required placeholder="you@email.com"><button class="cta" style="margin:0;border:0">Join</button></form></main>`,
  );
}

export function pickTemplate(prompt: string): { kind: string; title: string; html: string } {
  const p = prompt.toLowerCase();
  // A capitalised word after the first one is probably a name ("a store called Lumen").
  const STOP = new Set(['Build', 'Make', 'Create', 'Please', 'Help', 'Design', 'Write', 'I', 'My', 'A', 'An', 'The']);
  const words = prompt.replace(/[^\p{L}\p{N}' ]/gu, ' ').split(/\s+/).filter(Boolean);
  const named = prompt.match(/(?:called|named)\s+["']?([\p{L}\p{N}][\p{L}\p{N}' -]{1,30})/iu)?.[1]?.trim();
  const guess = named || words.slice(1).find((w) => /^\p{Lu}/u.test(w) && w.length > 2 && !STOP.has(w)) || '';
  if (/(book|appoint|salon|barber|clinic|reserv|schedul|dentist)/.test(p)) {
    const n = guess || 'Studio Booking';
    return { kind: 'booking service', title: n, html: bookingApp(n) };
  }
  if (/(store|shop|sell|product|cart|ecommerce|e-commerce|market)/.test(p)) {
    const n = guess || 'Corner Shop';
    return { kind: 'online store', title: n, html: storeApp(n) };
  }
  if (/(game|play|arcade|puzzle)/.test(p)) {
    const n = guess || 'Dot Catcher';
    return { kind: 'browser game', title: n, html: gameApp(n) };
  }
  const n = guess || 'New Project';
  const idea = prompt.trim().replace(/^(build|create|make)( me)?( a| an)?\s*/i, '').slice(0, 80) || 'Your idea, live';
  return { kind: 'website', title: n, html: landingApp(n, idea) };
}
