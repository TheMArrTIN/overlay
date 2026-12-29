/* Страница «Чат-бот» для app.html. Подключается через <script defer src="bot.js?v=17"></script>
   и использует window.PANEL, который отдаёт app.html. */
(function(){
'use strict';
/* тема панели и структура меню (выполняется до инициализации app.html) */
try{
  const lk=document.createElement('link');lk.rel='stylesheet';lk.href='theme.css?v=3';document.head.append(lk);
  const sb=document.getElementById('sb');
  if(sb&&!sb.dataset.v2){
    sb.dataset.v2='1';
    const t=[...sb.querySelectorAll('.grp>button>span')].find(x=>x.textContent==='Добавить в оверлей');if(t)t.textContent='Виджеты';
    const st=sb.querySelector('#nStudio .lb');if(st)st.textContent='Оверлеи';
    const a=sb.querySelector('a[data-r="bot"]'),w=sb.querySelector('#g2');
    if(a&&w){
      a.querySelector('.lb').textContent='Команды';
      const g=document.createElement('div');g.className='grp';
      g.innerHTML='<button type="button" data-g aria-expanded="true" aria-controls="g4"><span>Бот</span><i data-ic="down" data-s="16"></i></button><div class="gw" id="g4"><div class="gi"></div></div>';
      g.querySelector('.gi').append(a);w.closest('.grp').after(g);
    }
  }
}catch(e){}
const P=()=>window.PANEL;
const PERM={all:'Все',sub:'Подписчики',vip:'VIP',mod:'Модераторы',broadcaster:'Стример'};
// имя команды: латиница, кириллица, цифры и «_» (Twitch принимает !тг)
const NAME=/^[a-zа-яё0-9_]{1,25}$/,MAXC=50;
const TPL=[
  {name:'discord',response:'Наш Discord: https://discord.gg/...'},
  {name:'tg',response:'Telegram канала: https://t.me/...'},
  {name:'lurk',response:'{user} уходит в лёрк, приятного просмотра!'},
  {name:'donate',response:'Поддержать стрим: https://...'}];
const NOTIF_KEYS={follow:'Новый фолловер',sub:'Новая подписка',raid:'Рейд',gift:'Подарок подписок',bits:'Битсы'};
const NOTIF_DEFAULT={follow:'Добро пожаловать на канал, {user}!',sub:'Спасибо за подписку, {user}!',raid:'Рейд на канал от {user}, зрителей: {v}!',gift:'Спасибо за подарок подписок, {user}!',bits:'Спасибо за биты, {user}!'};
const TTS_DEFAULT={enabled:false,command:'tts',permission:'all',cooldown:15,voice:'Геральт из Ривии',volume:80,rate:0.62,repeatSeconds:5,bannedWords:[]};
// Системные команды меняют сам канал (нужен токен стримера с правом
// «Управление каналом»). Настройки можно менять: имя, права, кулдаун, синонимы.
const SYS_DEFAULT={
  title:{enabled:true,command:'title',permission:'mod',cooldown:10,aliases:[]},
  game:{enabled:true,command:'game',permission:'mod',cooldown:10,aliases:[]}
};
const SYS_META={
  title:{title:'Название стрима',desc:'Меняет заголовок канала Twitch.',example:'!title Играем в Dota 2'},
  game:{title:'Категория (игра)',desc:'Меняет игру/категорию канала.',example:'!game Dota 2'}
};
const cloneSys=()=>JSON.parse(JSON.stringify(SYS_DEFAULT));
const GIVE_DEF={word:'участвую',status:'idle',subs_only:false,follow_days:0,participants:[],winner:null,spin_at:0,ends_at:null};
const GIVE_ST={idle:'Не начат',open:'Идёт сбор',closed:'Сбор завершён',roll:'Крутится',winner:'Победитель'};
const normGive=r=>({owner:r.owner,word:String(r.word||'участвую').slice(0,25),status:r.status||'idle',subs_only:!!r.subs_only,follow_days:Math.max(0,Number(r.follow_days)||0),participants:Array.isArray(r.participants)?r.participants:[],winner:r.winner||null,spin_at:Number(r.spin_at)||0,ends_at:r.ends_at||null});
const blankMods=()=>({notif:{enabled:true,texts:Object.assign({},NOTIF_DEFAULT)},tts:Object.assign({},TTS_DEFAULT),sys:cloneSys()});
const B={state:'idle',own:'',uid:'',channel:'',channels:[],rows:{},enabled:false,cmds:[],open:false,editId:null,draft:null,busy:false,adding:false,q:'',tab:'cmds',cmdTab:'user',mods:blankMods(),give:null,giveOwner:'',giveErr:'',giveDur:0,giveTimer:0};
const blank=()=>({name:'',response:'',permission:'all',cooldown:5,enabled:true,reply:false,aliases:[]});
const normCh=s=>String(s==null?'':s).trim().toLowerCase().replace(/^(?:https?:\/\/)?(?:www\.|m\.)?twitch\.tv\//,'').replace(/[?#].*$/,'').replace(/\/.*$/,'').replace(/^@/,'').replace(/[^a-z0-9_]/g,'').slice(0,25);
// синонимы команды: буквы (включая кириллицу), цифры и «_», без «!»
const normAlias=s=>String(s==null?'':s).trim().replace(/^!+/,'').toLowerCase().replace(/[^\p{L}\p{N}_]/gu,'').slice(0,25);
const ALIAS=/^[a-zа-яё0-9_]{1,25}$/;
const sortChs=()=>B.channels.sort((a,b)=>a.channel===B.own?-1:b.channel===B.own?1:a.channel.localeCompare(b.channel));
function twSaved(){try{return JSON.parse(localStorage.getItem('hs-tw')||'null')}catch(e){return null}}
function twRemember(s){try{if(s&&s.provider_token)localStorage.setItem('hs-tw',JSON.stringify({at:s.provider_token,rt:s.provider_refresh_token||'',exp:Date.now()+50*24*3600*1000}))}catch(e){}}
async function twToken(){
  try{const r=await P().sb.auth.getSession();const s=r.data&&r.data.session;
    if(s){twRemember(s);if(s.provider_token)return s.provider_token}}catch(e){}
  const st=twSaved();return st&&st.at&&(!st.exp||st.exp>Date.now())?st.at:'';
}
const refresh=()=>{const h=location.hash;if(h==='#bot'||h==='#bot/mods'||h==='#bot/give')P().route(true)};
const setTab=t=>{B.tab=t==='mods'?'mods':t==='give'?'give':'cmds';const h=B.tab==='mods'?'#bot/mods':B.tab==='give'?'#bot/give':'#bot';if(location.hash!==h)location.hash=h;else refresh()};
const $id=id=>document.getElementById(id);

const SV={
  bot:'<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13h.01M15 13h.01M9 17h6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  refresh:'<path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6"/>',
  edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z"/>',
  module:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  'volume-2':'<path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>'};
const ico=(n,s)=>'<svg viewBox="0 0 24 24" width="'+(s||16)+'" height="'+(s||16)+'" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+SV[n]+'</svg>';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(cls,txt,act,id,ic)=>{const b=el('button',cls);b.type='button';b.dataset.bot=act;if(id)b.dataset.id=id;if(ic)b.innerHTML=ico(ic);if(txt)b.append(txt);return b};
const sw=(on,act,id,label,small,dis)=>{const b=el('button','bt-sw'+(small?' sm':''));b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-checked',on);b.setAttribute('aria-label',label);b.dataset.bot=act;if(id)b.dataset.id=id;if(dis)b.disabled=true;return b};
const errMsg=async e=>{const j=await errData(e);return j&&j.error?j.error:null};
const errData=async e=>{try{if(e&&e.context&&e.context.json)return await e.context.json()}catch(x){}return null};

function css(){
  if($id('bt-css'))return;
  const s=el('style');s.id='bt-css';
  s.textContent=`
.bt-st{display:flex;align-items:center;gap:16px;padding:20px 24px;border:1px solid #242428;border-radius:20px;background:#131315;animation:up var(--d-base) var(--e) backwards}
.bt-ic{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:14px;background:rgba(223,57,57,.16);color:var(--act)}
.bt-st .tx{flex:1;min-width:0}.bt-st b{display:block;font-size:16px;line-height:22px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-s{display:flex;align-items:center;gap:8px;margin-top:2px;color:var(--t2)}
.bt-dot{flex:none;width:8px;height:8px;border-radius:50%;background:var(--t3);transition:background-color var(--d-base) var(--e),box-shadow var(--d-base) var(--e)}
.bt-st.on .bt-dot{background:#3ecf6e;box-shadow:0 0 0 4px rgba(62,207,110,.18)}
.bt-ch{display:flex;flex-direction:column;gap:10px;margin-bottom:14px}
.bt-chh{display:flex;align-items:center;gap:10px;color:var(--t3);font-size:12px;font-weight:600}
.bt-chh .sp{flex:1}
.bt-ch .bt-tb{height:32px}
.bt-chips{display:flex;flex-wrap:wrap;gap:8px}
.bt-chtab{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px;border:1px solid #242428;border-radius:12px;background:#151517;color:var(--t2);font-size:13px;font-weight:600;transition:background-color var(--d-fast) var(--e),color var(--d-fast) var(--e),border-color var(--d-fast) var(--e)}
.bt-chtab:hover{background:#202024;color:var(--t1)}
.bt-chtab.on{border-color:rgba(223,57,57,.5);background:rgba(223,57,57,.13);color:var(--t1)}
.bt-chtab .dot{flex:none;width:7px;height:7px;border-radius:50%;background:var(--t3)}
.bt-chtab .dot.on{background:#3ecf6e;box-shadow:0 0 0 3px rgba(62,207,110,.16)}
.bt-sw{position:relative;flex:none;width:48px;height:28px;padding:0;border:0;border-radius:14px;background:#2f2f34;transition:background-color var(--d-base) var(--e)}
.bt-sw::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform var(--d-base) var(--e)}
.bt-sw[aria-checked=true]{background:var(--ac)}.bt-sw[aria-checked=true]::after{transform:translateX(20px)}
.bt-sw.sm{width:40px;height:24px;border-radius:12px}.bt-sw.sm::after{width:18px;height:18px}.bt-sw.sm[aria-checked=true]::after{transform:translateX(16px)}
.bt-sw[disabled]{opacity:.5;cursor:default}
.bt-hd{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:32px 0 12px}.bt-hd h3{margin:0}.bt-hd .sp{flex:1}
.bt-qw{position:relative;color:var(--t3)}.bt-qw svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);pointer-events:none}.bt-qw .bt-in{padding-left:36px;width:220px}
.bt-fm{display:flex;flex-direction:column;gap:16px;margin-bottom:16px;padding:20px;border:1px solid #242428;border-radius:20px;background:#131315;animation:up var(--d-base) var(--e) backwards}
.bt-fm h4{margin:0;font:600 16px/24px Manrope,sans-serif}
.bt-f>span{display:flex;justify-content:space-between;margin-bottom:6px;font-size:12px;font-weight:500;color:var(--t3)}
.bt-in{display:block;width:100%;padding:10px 14px;border:1px solid #2a2a2f;border-radius:12px;background:#1a1a1d;color:var(--t1);font:inherit;outline:0;resize:vertical;transition:border-color var(--d-fast) var(--e)}.bt-in:focus{border-color:var(--act)}
.bt-pre{display:flex;align-items:center;border:1px solid #2a2a2f;border-radius:12px;background:#1a1a1d;transition:border-color var(--d-fast) var(--e)}.bt-pre:focus-within{border-color:var(--act)}
.bt-pre i{padding-left:14px;font:500 14px 'JetBrains Mono',ui-monospace,monospace;font-style:normal;color:var(--t3)}.bt-pre .bt-in{border:0;background:none;padding-left:4px}
.bt-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.bt-chip{padding:5px 12px;border:1px solid #242428;border-radius:999px;background:#1a1a1d;color:var(--t2);font-size:13px;line-height:18px;transition:background-color var(--d-fast) var(--e),color var(--d-fast) var(--e),transform var(--d-fast) var(--e)}.bt-chip:hover{background:#242428;color:var(--t1)}.bt-chip:active{transform:scale(.96)}
.bt-seg{display:flex;flex-wrap:wrap;gap:4px;width:fit-content;max-width:100%;padding:4px;border-radius:12px;background:#151517;border:1px solid #242428}
.bt-seg button{padding:6px 12px;border:0;border-radius:9px;background:none;color:var(--t2);font-weight:500;transition:background-color var(--d-fast) var(--e),color var(--d-fast) var(--e)}.bt-seg button[aria-pressed=true]{background:#2a2a2f;color:var(--t1)}
.bt-cd{width:96px}
.bt-sub{margin:8px 0 0;color:var(--t2)}
.bt-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:30px 0 14px}.bt-head h3{margin:0;font:600 20px/28px Manrope,sans-serif}.bt-head .cnt{color:var(--t3);font-size:13px}.bt-head .sp{flex:1}
.bt-search{position:relative;margin:0 0 14px}.bt-search svg{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--t3);pointer-events:none}.bt-search .bt-in{height:44px;padding-left:40px;border-radius:14px}
.bt-table{border:1px solid #242428;border-radius:20px;background:#111113;overflow:hidden}
.bt-thead,.bt-tr{display:grid;grid-template-columns:180px minmax(0,1fr) 156px 250px;gap:14px;align-items:center;padding:0 18px}
.bt-thead{height:44px;border-bottom:1px solid #242428;background:#18181b;color:var(--t3);font-size:12px;font-weight:600}
.bt-tr{min-height:62px;border-bottom:1px solid #1f1f23;transition:background-color var(--d-fast) var(--e)}.bt-tr:last-child{border-bottom:0}.bt-tr:hover{background:#17171a}
.bt-tr.off .bt-name,.bt-tr.off .bt-resp{opacity:.55}
.bt-name{font:600 14px/20px 'JetBrains Mono',ui-monospace,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-alias{display:block;margin-top:2px;font:500 11px/15px 'JetBrains Mono',ui-monospace,monospace;color:var(--t3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-alias b{color:var(--t2);font-weight:500}
.bt-alias .x{display:inline-grid;place-items:center;width:18px;height:18px;margin-left:2px;padding:0;border:0;border-radius:5px;background:none;color:var(--t3);vertical-align:middle}
.bt-alias .x:hover{background:rgba(223,57,57,.16);color:var(--act)}
.bt-resp{color:var(--t2);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-type{display:flex;align-items:center;gap:10px;color:var(--t2);font-size:13px}
.bt-acts{display:flex;justify-content:flex-end;gap:8px}
.bt-tb{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 12px;border:1px solid #2a2a2f;border-radius:10px;background:#1a1a1d;color:var(--t2);font-size:13px;font-weight:600;transition:background-color var(--d-fast) var(--e),color var(--d-fast) var(--e),border-color var(--d-fast) var(--e)}
.bt-tb:hover{background:#242428;color:var(--t1)}
.bt-tb.del{color:#ff9a9a;border-color:rgba(255,120,120,.25)}.bt-tb.del:hover{background:rgba(223,57,57,.14);color:#fff;border-color:rgba(255,120,120,.45)}
.bt-em{display:flex;flex-direction:column;align-items:center;gap:8px;padding:40px 24px;color:var(--t2);text-align:center}.bt-em .bt-ic{margin-bottom:4px}
/* модальное окно создания и редактирования команды */
.bt-mo{z-index:120}
.bt-md{width:min(880px,100%);max-height:min(92vh,900px);padding:0;display:flex;flex-direction:column;overflow:hidden;background:#101012;border:1px solid #2a2a2f}
.bt-mh{display:flex;align-items:center;gap:12px;padding:20px 22px;border-bottom:1px solid #242428}.bt-mh h2{flex:1;margin:0;font:700 22px/30px Manrope,sans-serif}
.bt-mx{display:grid;place-items:center;flex:none;width:38px;height:38px;border:1px solid #2a2a2f;border-radius:11px;background:#1a1a1d;color:var(--t2)}.bt-mx:hover{background:#26262a;color:var(--t1)}
.bt-mb{display:grid;grid-template-columns:210px minmax(0,1fr);min-height:0;flex:1}
.bt-mn{display:flex;flex-direction:column;gap:2px;padding:14px 10px;border-right:1px solid #242428;background:#131315}
.bt-mn button{text-align:left;padding:10px 12px;border:0;border-radius:9px;background:none;color:var(--t2);font-weight:600;transition:background-color var(--d-fast) var(--e),color var(--d-fast) var(--e)}
.bt-mn button:hover{background:#1d1d20;color:var(--t1)}.bt-mn button[aria-selected=true]{background:#26262a;color:var(--t1)}
.bt-mc{overflow:auto;padding:20px 22px;display:flex;flex-direction:column;gap:18px}
.bt-pane{display:flex;flex-direction:column;gap:18px}.bt-pane[hidden]{display:none!important}
.bt-fr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:1px solid #242428;border-radius:12px;background:#19191c}
.bt-fr span{font-size:13px;font-weight:600}
.bt-cnt{font-style:normal;color:var(--t3)}
.bt-hint{margin:0;color:var(--t3);font-size:12px;line-height:18px}
.bt-sel{appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--t3) 50%),linear-gradient(135deg,var(--t3) 50%,transparent 50%);background-position:calc(100% - 19px) 50%,calc(100% - 14px) 50%;background-size:5px 5px,5px 5px;background-repeat:no-repeat;padding-right:38px}
.bt-mf{display:flex;justify-content:flex-end;gap:10px;padding:16px 22px;border-top:1px solid #242428;background:#131315}
@media(max-width:900px){.bt-thead,.bt-tr{grid-template-columns:150px minmax(0,1fr) 130px 210px;gap:10px;padding:0 14px}.bt-tb{width:34px;padding:0}.bt-tb span{display:none}}
@media(max-width:700px){.bt-st{flex-wrap:wrap}.bt-mb{grid-template-columns:1fr}.bt-mn{flex-direction:row;overflow:auto;border-right:0;border-bottom:1px solid var(--ln);padding:8px 10px}.bt-mn button{white-space:nowrap}.bt-mc{padding:16px}.bt-mh{padding:16px}.bt-mf{padding:14px 16px}.bt-thead{display:none}.bt-tr{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"name type" "resp resp" "acts acts";gap:8px 10px;padding:14px}.bt-name{grid-area:name;white-space:normal}.bt-resp{grid-area:resp;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.bt-type{grid-area:type}.bt-acts{grid-area:acts;justify-content:flex-start}.bt-tb{width:auto;padding:0 12px}.bt-tb span{display:inline}}`;
  document.head.append(s);
  const s2=el('style');s2.id='bt-css2';
  s2.textContent=`
/* === Chatterino+ / Mosaic: панель бота (перекрывает старые .bt-* выше) === */
.bt-st,.bt-fm,.bt-table,.bt-fr{
  --c:6px;position:relative;isolation:isolate;border:0!important;background:transparent!important;
  border-radius:0!important;box-shadow:none!important;
  --cut:polygon(0 var(--c),var(--c) var(--c),var(--c) 0,calc(100% - var(--c)) 0,calc(100% - var(--c)) var(--c),100% var(--c),100% calc(100% - var(--c)),calc(100% - var(--c)) calc(100% - var(--c)),calc(100% - var(--c)) 100%,var(--c) 100%,var(--c) calc(100% - var(--c)),0 calc(100% - var(--c)));
}
.bt-st::before,.bt-fm::before,.bt-table::before,.bt-fr::before{
  content:"";position:absolute;inset:-1px;z-index:-3;pointer-events:none;background:var(--bt-rim,#2c2b32);clip-path:var(--cut);
}
.bt-st::after,.bt-fm::after,.bt-table::after,.bt-fr::after{
  content:"";position:absolute;inset:0;z-index:-2;pointer-events:none;clip-path:var(--cut);
  background-color:var(--bt-fill,#0f0f12);
  background-image:linear-gradient(rgba(255,255,255,.016) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.016) 1px,transparent 1px);
  background-size:16px 16px;
}
.bt-fm{margin-bottom:16px;padding:18px 20px 20px}
.bt-give{gap:0}
.bt-gsum{gap:10px}
.bt-people{gap:10px}
.bt-table{overflow:visible!important}

/* кнопки */
.bt-tb,.bt-chtab,.bt-chip,.bt-mx,.bt-pri{
  --c:3px;position:relative;isolation:isolate;border:0!important;background:transparent!important;border-radius:0!important;box-shadow:none!important;
  --cut:polygon(0 var(--c),var(--c) var(--c),var(--c) 0,calc(100% - var(--c)) 0,calc(100% - var(--c)) var(--c),100% var(--c),100% calc(100% - var(--c)),calc(100% - var(--c)) calc(100% - var(--c)),calc(100% - var(--c)) 100%,var(--c) 100%,var(--c) calc(100% - var(--c)),0 calc(100% - var(--c)));
}
.bt-tb::before,.bt-chtab::before,.bt-chip::before,.bt-mx::before,.bt-pri::before{
  content:"";position:absolute;inset:-1px;z-index:-3;pointer-events:none;background:var(--bt-rim,#3d3c45);clip-path:var(--cut);
}
.bt-tb::after,.bt-chtab::after,.bt-chip::after,.bt-mx::after,.bt-pri::after{
  content:"";position:absolute;inset:0;z-index:-2;pointer-events:none;background-color:var(--bt-fill,#1c1b21);clip-path:var(--cut);
}
.bt-tb{--bt-fill:#1c1b21;--bt-rim:#3d3c45;height:34px;padding:0 12px;color:#ecebf1;font:600 13px Inter,system-ui,sans-serif}
.bt-tb:hover{--bt-rim:#5b5a66}
.bt-tb.del{--bt-fill:#261a1d;--bt-rim:#7d3d46;color:#ff8a95}
.bt-chtab{--bt-fill:#16151b;--bt-rim:#2c2b32;height:36px;padding:0 12px;color:#a29fae;font:600 13px Inter,system-ui,sans-serif;gap:8px}
.bt-chtab:hover{--bt-rim:#5b5a66;color:#ecebf1}
.bt-chtab.on{--bt-fill:#2a2442;--bt-rim:#7e6fc4;color:#d9cffd}
.bt-chip{--bt-fill:#1a191f;--bt-rim:#3d3c45;padding:5px 12px;color:#a29fae;font-size:13px;line-height:18px}
.bt-chip:hover{--bt-rim:#5b5a66;color:#ecebf1}
.bt-mx{--bt-fill:#1c1b21;--bt-rim:#3d3c45;width:38px;height:38px;color:#a29fae}
.bt-mx:hover{--bt-rim:#5b5a66;color:#ecebf1}

/* поля */
.bt-in{background-color:#0b0b0d!important;border:1px solid #5b5a66!important;border-radius:0!important;color:#ecebf1!important;box-shadow:none!important;
  clip-path:polygon(0 3px,3px 3px,3px 0,calc(100% - 3px) 0,calc(100% - 3px) 3px,100% 3px,100% calc(100% - 3px),calc(100% - 3px) calc(100% - 3px),calc(100% - 3px) 100%,3px 100%,3px calc(100% - 3px),0 calc(100% - 3px))}
.bt-in:focus{border-color:#b8a7f0!important;outline:0}
.bt-pre{background-color:#0b0b0d!important;border:1px solid #5b5a66!important;border-radius:0!important;box-shadow:none!important}
.bt-pre:focus-within{border-color:#b8a7f0!important}
.bt-pre .bt-in{border:0!important;background:transparent!important;clip-path:none}
.bt-field{--c:3px;position:relative;isolation:isolate;display:flex;align-items:center;min-height:36px;background:transparent;border:0;
  --cut:polygon(0 var(--c),var(--c) var(--c),var(--c) 0,calc(100% - var(--c)) 0,calc(100% - var(--c)) var(--c),100% var(--c),100% calc(100% - var(--c)),calc(100% - var(--c)) calc(100% - var(--c)),calc(100% - var(--c)) 100%,var(--c) 100%,var(--c) calc(100% - var(--c)),0 calc(100% - var(--c)))}
.bt-field::before{content:"";position:absolute;inset:-1px;z-index:-3;pointer-events:none;background:#5b5a66;clip-path:var(--cut)}
.bt-field::after{content:"";position:absolute;inset:0;z-index:-2;pointer-events:none;background:#0b0b0d;clip-path:var(--cut)}
.bt-field:focus-within::before{background:#b8a7f0}
.bt-field input,.bt-field select{flex:1;min-width:0;background:transparent;border:0;outline:0;padding:8px 10px;color:#ecebf1;font:inherit;font-size:14px}
.bt-field select{appearance:none;padding-right:28px;cursor:pointer;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0h10L5 6z' fill='%23a29fae'/%3E%3C/svg%3E") no-repeat right 10px center}
.bt-field option,.bt-in option{background:#16151b;color:#ecebf1}
.bt-field.big{min-height:46px}
.bt-field.big input{font-size:19px;font-weight:650;padding:9px 12px}
.bt-field input:disabled,.bt-field select:disabled{opacity:.5;cursor:not-allowed}

/* переключатель */
.bt-seg{--c:3px;position:relative;isolation:isolate;display:inline-flex;flex-wrap:nowrap;gap:3px;padding:3px;background:transparent;border:0;border-radius:0;
  --cut:polygon(0 var(--c),var(--c) var(--c),var(--c) 0,calc(100% - var(--c)) 0,calc(100% - var(--c)) var(--c),100% var(--c),100% calc(100% - var(--c)),calc(100% - var(--c)) calc(100% - var(--c)),calc(100% - var(--c)) 100%,var(--c) 100%,var(--c) calc(100% - var(--c)),0 calc(100% - var(--c)))}
.bt-seg::before{content:"";position:absolute;inset:-1px;z-index:-3;pointer-events:none;background:#2c2b32;clip-path:var(--cut)}
.bt-seg::after{content:"";position:absolute;inset:0;z-index:-2;pointer-events:none;background:#0b0b0d;clip-path:var(--cut)}
.bt-seg.wide{display:flex}
.bt-seg.wide button{flex:1}
.bt-seg button{position:relative;isolation:isolate;padding:6px 12px;border:0;background:none;color:#8d8a99;font:600 13px Inter,system-ui,sans-serif;white-space:nowrap}
.bt-seg button:hover{color:#ecebf1}
.bt-seg button[aria-pressed="true"]{color:#0e0b18}
.bt-seg button[aria-pressed="true"]::after{content:"";position:absolute;inset:0;z-index:-1;background:#b8a7f0;
  clip-path:polygon(0 2px,2px 2px,2px 0,calc(100% - 2px) 0,calc(100% - 2px) 2px,100% 2px,100% calc(100% - 2px),calc(100% - 2px) calc(100% - 2px),calc(100% - 2px) 100%,2px 100%,2px calc(100% - 2px),0 calc(100% - 2px))}
.bt-seg button:disabled{opacity:.45;cursor:not-allowed}

/* квадратный тумблер */
.bt-sw{width:40px;height:22px;background:transparent!important;border:0!important;border-radius:0!important}
.bt-sw::before{content:"";position:absolute;inset:0;background:#2c2b32;clip-path:polygon(0 3px,3px 3px,3px 0,calc(100% - 3px) 0,calc(100% - 3px) 3px,100% 3px,100% calc(100% - 3px),calc(100% - 3px) calc(100% - 3px),calc(100% - 3px) 100%,3px 100%,3px calc(100% - 3px),0 calc(100% - 3px))}
.bt-sw::after{top:4px;left:4px;width:14px;height:14px;border-radius:0;background:#8d8a99;transition:left .12s steps(3);transform:none!important}
.bt-sw[aria-checked="true"]{background:transparent!important}
.bt-sw[aria-checked="true"]::before{background:#7e6fc4}
.bt-sw[aria-checked="true"]::after{left:22px;background:#d9cffd}
.bt-sw.sm{width:36px;height:20px}
.bt-sw.sm::after{width:12px;height:12px}
.bt-sw.sm[aria-checked="true"]::after{left:20px}

/* статус, каналы, заголовки */
.bt-st{padding:16px 18px;gap:14px}
.bt-ic{width:42px;height:42px;border-radius:0;clip-path:polygon(0 4px,4px 4px,4px 0,calc(100% - 4px) 0,calc(100% - 4px) 4px,100% 4px,100% calc(100% - 4px),calc(100% - 4px) calc(100% - 4px),calc(100% - 4px) 100%,4px 100%,4px calc(100% - 4px),0 calc(100% - 4px));background:rgba(184,167,240,.14)!important;color:#d9cffd!important;border:0!important}
.bt-st b{font:700 16px/22px Inter,system-ui,sans-serif;color:#ecebf1}
.bt-s{color:#a29fae;font-size:13px}
.bt-dot{width:8px;height:8px;border-radius:0;background:#6f6c7a}
.bt-st.on .bt-dot{background:#3fb950;box-shadow:none}
.bt-chh{color:#8d8a99;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;gap:8px}
.bt-chh::before{content:"";width:6px;height:6px;flex:none;background:#b8a7f0}
.bt-chh .sp{flex:1}
.bt-chtab .dot{border-radius:0;width:7px;height:7px;background:#6f6c7a;box-shadow:none}
.bt-chtab .dot.on{background:#3fb950;box-shadow:none}
.bt-head h3,.bt-hd h3{display:flex;align-items:center;gap:8px;font:700 16px/24px Inter,system-ui,sans-serif;color:#ecebf1;margin:0}
.bt-head h3::before,.bt-hd h3::before{content:"";width:6px;height:6px;flex:none;background:#b8a7f0}
.bt-head .cnt{color:#8d8a99}
.bt-sub{color:#a29fae}
.bt-hint{color:#8d8a99;font-size:12.5px;line-height:1.5}

/* строки формы розыгрыша */
.bt-gsect + .bt-gsect{margin-top:18px;padding-top:16px;border-top:1px dashed #2c2b32}
.bt-gh{display:flex;align-items:center;gap:8px;margin:0 0 12px;color:#a29fae;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}
.bt-gh::before{content:"";width:6px;height:6px;flex:none;background:#b8a7f0}
.bt-gh .sp{flex:1}
.bt-grow{display:flex;align-items:center;gap:10px;min-height:36px}
.bt-grow + .bt-grow{margin-top:10px}
.bt-glabel{flex:1;min-width:0;display:flex;align-items:center;gap:6px;color:#ecebf1;font-size:13.5px}
.bt-grow > .bt-seg,.bt-grow > .bt-field{flex:none}
.bt-grow > .bt-field{width:178px}
.bt-grow > .bt-field select{width:100%}
.bt-gnote{margin:8px 0 0;color:#8d8a99;font-size:12.5px;line-height:1.5}
.bt-gacts{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 18px}
.bt-pri{--bt-fill:#b8a7f0;--bt-rim:#d9cffd;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 22px;color:#0e0b18;font:700 15px Inter,system-ui,sans-serif;white-space:nowrap}
.bt-pri:hover{--bt-fill:#d9cffd;--bt-rim:#ece7ff}
.bt-pri.big{min-height:48px;padding:0 26px;font-size:16px}
.bt-gstate{display:flex;align-items:center;gap:8px;color:#ecebf1;font:700 16px/22px Inter,system-ui,sans-serif}
.bt-gcount{color:#a29fae;font-size:13px}
.bt-gcount b{color:#ecebf1;font-weight:650}
.bt-winner{padding-top:12px;border-top:1px dashed #2c2b32}
.bt-wname{margin-top:4px;color:#ecebf1;font:800 26px/1.15 Inter,system-ui,sans-serif;overflow-wrap:anywhere}
.bt-pchips{display:flex;flex-wrap:wrap;gap:6px;max-height:220px;overflow:auto}
.bt-pchip{display:inline-flex;align-items:center;padding:3px 9px;border:1px solid #3d3c45;background:#1a191f;color:#a29fae;font-size:12px;white-space:nowrap;
  clip-path:polygon(0 2px,2px 2px,2px 0,calc(100% - 2px) 0,calc(100% - 2px) 2px,100% 2px,100% calc(100% - 2px),calc(100% - 2px) calc(100% - 2px),calc(100% - 2px) 100%,2px 100%,2px calc(100% - 2px),0 calc(100% - 2px))}
.bt-cnt{font-style:normal;color:#8d8a99}

/* таблица команд и модалка */
.bt-thead{background:#141318!important;border-bottom:1px solid #1f1e24!important;color:#8d8a99;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
.bt-tr{border-bottom:1px solid #1a191f!important}
.bt-tr:hover{background:#141318!important}
.bt-md{border:1px solid #2c2b32!important;background:#0f0f12!important;border-radius:0!important;box-shadow:none!important}
.bt-mh,.bt-mf{background:#0f0f12!important;border-color:#1f1e24!important}
.bt-mn{background:#0b0b0d!important;border-color:#1f1e24!important}
.bt-mn button{border-radius:0!important}
.bt-mn button[aria-selected="true"]{background:#2a2442!important;color:#d9cffd!important;box-shadow:inset 3px 0 0 #b8a7f0}
.bt-fr{background:transparent!important;border:0!important}
.bt-hd{margin:30px 0 14px}
.bt-search .bt-in{height:42px;border-radius:0!important}
@media(max-width:700px){.bt-field.big input{font-size:17px}.bt-grow{flex-wrap:wrap}.bt-grow > .bt-seg,.bt-grow > .bt-field{width:100%}}
`;
  document.head.append(s2);
  const s3=el('style');s3.id='bt-css3';
  s3.textContent=`
/* === современная тема панели бота (без пиксельных срезов) === */
.bt-st,.bt-fm,.bt-table,.bt-fr{position:relative;isolation:auto;border:1px solid #242428!important;background:#131315!important;border-radius:20px!important;box-shadow:none!important;clip-path:none!important}
.bt-fm{border-radius:20px!important;padding:18px 20px 20px!important;margin-bottom:16px}
.bt-st{border-radius:20px!important;padding:16px 20px!important}
.bt-table{border-radius:20px!important;overflow:hidden!important}
.bt-fr{border-radius:14px!important;background:#19191c!important}
.bt-st::before,.bt-st::after,.bt-fm::before,.bt-fm::after,.bt-table::before,.bt-table::after,.bt-fr::before,.bt-fr::after{display:none!important}
.bt-tb,.bt-chtab,.bt-chip,.bt-mx,.bt-pri{position:relative;isolation:auto;border:1px solid #2a2a2f!important;background:#1a1a1d!important;border-radius:10px!important;box-shadow:none!important;clip-path:none!important}
.bt-tb::before,.bt-tb::after,.bt-chtab::before,.bt-chtab::after,.bt-chip::before,.bt-chip::after,.bt-mx::before,.bt-mx::after,.bt-pri::before,.bt-pri::after{display:none!important}
.bt-tb{height:34px;padding:0 12px;color:var(--t2);font:600 13px Inter,system-ui,sans-serif}
.bt-tb:hover{background:#242428!important;color:#fff}
.bt-tb.del{background:#261a1d!important;border-color:#5a2f35!important;color:#ff9a9a}
.bt-chtab{height:36px;padding:0 14px;border-radius:12px!important;background:#151517!important;color:var(--t2);font:600 13px Inter,system-ui,sans-serif;gap:8px}
.bt-chtab:hover{background:#202024!important;color:#fff}
.bt-chtab.on{background:rgba(223,57,57,.14)!important;border-color:rgba(223,57,57,.5)!important;color:#fff}
.bt-chip{border-radius:999px!important;background:#1a1a1d!important;color:var(--t2);padding:5px 12px;font-size:13px}
.bt-chip:hover{background:#242428!important;color:#fff}
.bt-mx{width:38px;height:38px;border-radius:11px!important;background:#1a1a1d!important;color:var(--t2)}
.bt-mx:hover{background:#26262a!important;color:#fff}
.bt-pri{border:0!important;border-radius:12px!important;background:linear-gradient(180deg,#e56060,#df3939)!important;color:#fff!important;font:600 15px Inter,system-ui,sans-serif;min-height:44px;padding:0 22px;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.bt-pri:hover{filter:brightness(1.06)}
.bt-pri.big{min-height:48px;padding:0 26px;font-size:16px}
.bt-in,.bt-pre{background:#0c0c0f!important;border:1px solid #3a3943!important;border-radius:12px!important;color:#ecebf1!important;box-shadow:none!important;clip-path:none!important}
.bt-in:focus,.bt-pre:focus-within{border-color:#df3939!important}
.bt-pre .bt-in{border:0!important;background:transparent!important}
.bt-field{position:relative;isolation:auto;display:flex;align-items:center;min-height:38px;background:#0c0c0f;border:1px solid #3a3943!important;border-radius:12px!important;clip-path:none!important}
.bt-field::before,.bt-field::after{display:none!important}
.bt-field:focus-within{border-color:#df3939!important}
.bt-field input,.bt-field select{color:#ecebf1}
.bt-field option,.bt-in option{background:#17171a;color:#fff}
.bt-field.big{min-height:46px}
.bt-seg{position:relative;isolation:auto;display:inline-flex;flex-wrap:nowrap;gap:4px;padding:4px;background:#151517!important;border:1px solid #242428!important;border-radius:12px!important;clip-path:none!important}
.bt-seg::before,.bt-seg::after{display:none!important}
.bt-seg.wide{display:flex}
.bt-seg button{position:relative;isolation:auto;padding:6px 12px;border:0;border-radius:9px!important;background:none!important;color:var(--t2);font:500 13px Inter,system-ui,sans-serif}
.bt-seg button:hover{color:#fff}
.bt-seg button[aria-pressed="true"]{background:#2a2a2f!important;color:#fff!important}
.bt-seg button[aria-pressed="true"]::after{display:none!important}
.bt-sw{width:48px!important;height:28px!important;background:#2f2f34!important;border:0!important;border-radius:14px!important}
.bt-sw::before{display:none!important}
.bt-sw::after{top:3px!important;left:3px!important;width:22px!important;height:22px!important;border-radius:50%!important;background:#fff!important;transform:none!important;transition:transform .16s cubic-bezier(.4,0,.2,1)!important}
.bt-sw[aria-checked="true"]{background:#df3939!important}
.bt-sw[aria-checked="true"]::after{left:3px!important;background:#fff!important;transform:translateX(20px)!important}
.bt-sw.sm{width:40px!important;height:24px!important;border-radius:12px!important}
.bt-sw.sm::after{width:18px!important;height:18px!important}
.bt-sw.sm[aria-checked="true"]::after{left:3px!important;transform:translateX(16px)!important}
.bt-ic{width:42px;height:42px;border-radius:14px!important;clip-path:none!important;background:rgba(223,57,57,.16)!important;color:#e56060!important}
.bt-dot{border-radius:50%!important;background:#6f6c7a}
.bt-st.on .bt-dot{background:#3fb950!important;box-shadow:0 0 0 3px rgba(62,207,110,.16)!important}
.bt-chh,.bt-gh{color:#8d8a99;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;gap:8px}
.bt-chh::before,.bt-gh::before,.bt-head h3::before,.bt-hd h3::before{display:none!important}
.bt-chtab .dot{border-radius:50%!important;width:7px!important;height:7px!important;background:#6f6c7a!important;box-shadow:none!important}
.bt-chtab .dot.on{background:#3fb950!important;box-shadow:0 0 0 3px rgba(62,207,110,.16)!important}
.bt-head h3,.bt-hd h3{font:600 20px/28px Manrope,Inter,system-ui,sans-serif!important;color:#fff;margin:0}
.bt-gsect + .bt-gsect{margin-top:18px;padding-top:16px;border-top:1px solid #242428}
.bt-gh{margin:0 0 12px}
.bt-grow{display:flex;align-items:center;gap:10px;min-height:38px}
.bt-grow + .bt-grow{margin-top:10px}
.bt-glabel{flex:1;min-width:0;display:flex;align-items:center;gap:6px;color:#ecebf1;font-size:13.5px}
.bt-grow > .bt-seg,.bt-grow > .bt-field{flex:none}
.bt-grow > .bt-field{width:178px}
.bt-grow > .bt-field select{width:100%}
.bt-gnote{margin:8px 0 0;color:#8d8a99;font-size:12.5px;line-height:1.5}
.bt-gacts{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 18px}
.bt-gstate{display:flex;align-items:center;gap:8px;color:#ecebf1;font:600 16px/22px Inter,system-ui,sans-serif}
.bt-gcount{color:#a29fae;font-size:13px}
.bt-gcount b{color:#fff;font-weight:600}
.bt-winner{padding-top:12px;border-top:1px solid #242428}
.bt-wname{margin-top:4px;color:#fff;font:700 26px/1.15 Manrope,Inter,system-ui,sans-serif;overflow-wrap:anywhere}
.bt-pchips{display:flex;flex-wrap:wrap;gap:6px;max-height:220px;overflow:auto}
.bt-pchip{display:inline-flex;align-items:center;padding:3px 10px;border:1px solid #2a2a2f;border-radius:999px!important;background:#1a1a1d;color:#a29fae;font-size:12px;white-space:nowrap;clip-path:none!important}
.bt-cnt{font-style:normal;color:#8d8a99}
.bt-thead{background:#18181b!important;border-bottom:1px solid #242428!important;color:#8d8a99;font-size:12px;font-weight:600;letter-spacing:0;text-transform:none}
.bt-tr{border-bottom:1px solid #1f1f23!important}
.bt-tr:hover{background:#17171a!important}
.bt-md{border:1px solid #2a2a2f!important;background:#131315!important;border-radius:24px!important;box-shadow:0 24px 64px rgba(0,0,0,.5)!important;overflow:hidden}
.bt-mh,.bt-mf{background:#131315!important;border-color:#242428!important}
.bt-mn{background:#101013!important;border-color:#242428!important}
.bt-mn button{border-radius:10px!important}
.bt-mn button:hover{background:#1d1d20!important;color:#fff}
.bt-mn button[aria-selected="true"]{background:rgba(223,57,57,.14)!important;color:#fff!important;box-shadow:none!important}
.bt-search .bt-in{height:44px;border-radius:14px!important}
.bt-hd{margin:30px 0 14px}
@media(max-width:700px){.bt-field.big input{font-size:17px}.bt-grow{flex-wrap:wrap}.bt-grow > .bt-seg,.bt-grow > .bt-field{width:100%}.bt-grow > .bt-field{width:100%}}
`;
  document.head.append(s3);
}

async function loadChannelData(){
  const {sb,tmo}=P();
  let q=sb.from('bot_settings').select('enabled').eq('channel',B.channel);
  if(B.uid)q=q.eq('owner',B.uid);
  const [a,b]=await tmo(Promise.all([
    q.maybeSingle(),
    sb.from('bot_commands').select('*').eq('channel',B.channel).order('name')]),12000);
  if(a.error)throw a.error;if(b.error)throw b.error;
  B.enabled=!!(a.data&&a.data.enabled);B.cmds=b.data||[];
}

async function loadModules(){
  const {sb}=P();
  B.mods=blankMods();
  try{
    let q=sb.from('bot_modules').select('notifications,tts').eq('channel',B.channel);
    if(B.uid)q=q.eq('owner',B.uid);
    const r=await q.maybeSingle();
    if(!r.error&&r.data){
      const n=r.data.notifications,t=r.data.tts;
      if(n&&typeof n==='object')B.mods.notif={enabled:n.enabled!==false,texts:Object.assign({},NOTIF_DEFAULT,n.texts||{})};
      if(t&&typeof t==='object')B.mods.tts=Object.assign({},TTS_DEFAULT,t);
    }
  }catch(e){}
  // Системные команды — отдельная таблица, чтобы не ломать сохранение модулей,
  // если SQL ещё не выполнен.
  try{
    let q=sb.from('bot_system').select('cmds').eq('channel',B.channel);
    if(B.uid)q=q.eq('owner',B.uid);
    const r=await q.maybeSingle();
    const src=r&&!r.error&&r.data&&r.data.cmds;
    if(src&&typeof src==='object')Object.keys(SYS_DEFAULT).forEach(k=>{
      if(src[k]&&typeof src[k]==='object')B.mods.sys[k]=Object.assign({},SYS_DEFAULT[k],src[k]);
    });
  }catch(e){}
  // Сохраняем токен стримера для управления каналом (!title, !game).
  saveTwAuth();
}
let sysT=0;
function saveSystem(note){
  clearTimeout(sysT);
  const go=async()=>{
    const {sb,toast}=P();
    try{
      const u=(await sb.auth.getUser()).data.user;
      if(!u){if(note)toast('Войдите в аккаунт, чтобы сохранить настройки');return}
      // Владелец канала: на своём канале это вы, на чужом — владелец из bot_settings.
      let owner=u.id;
      try{
        const r=await sb.from('bot_settings').select('owner').eq('channel',B.channel).limit(1).maybeSingle();
        if(r&&!r.error&&r.data&&r.data.owner)owner=r.data.owner;
      }catch(e){}
      const r=await sb.from('bot_system').upsert({owner,channel:B.channel,cmds:B.mods.sys,updated_at:new Date().toISOString()},{onConflict:'owner,channel'});
      if(r.error){if(note)toast(/bot_system|does not exist/i.test(r.error.message)?'Выполните supabase/bot-system.sql, чтобы сохранить системные команды':'Не удалось сохранить настройки');return}
      if(note)toast('Настройки сохранены');
    }catch(e){if(note)toast('Нет соединения: настройки не сохранены')}
  };
  if(note)go();else sysT=setTimeout(go,500);
}
// Кладём provider-токен Twitch в базу: бот на Render меняет название/игру от
// имени стримера. Токен обновляется сам при каждом входе на сайт.
async function saveTwAuth(){
  try{
    const {sb}=P();
    let s=null;
    try{const r=await sb.auth.getSession();s=r.data&&r.data.session}catch(e){}
    const saved=twSaved();
    const at=(s&&s.provider_token)||(saved&&saved.at)||'';
    const rt=(s&&s.provider_refresh_token)||(saved&&saved.rt)||'';
    if(!at)return;
    const u=(await sb.auth.getUser()).data.user;if(!u)return;
    const r=await sb.from('tw_auth').upsert({
      owner:u.id,access_token:at,refresh_token:rt||'',
      expires_at:new Date(Date.now()+3.3*3600*1000).toISOString(),
      updated_at:new Date().toISOString()
    },{onConflict:'owner'});
    if(r.error)console.warn('[bot] tw_auth:',r.error.message);
  }catch(e){}
}
let modsT=0;
function saveModules(note){
  clearTimeout(modsT);
  const go=async()=>{
    const {sb,toast}=P();
    try{
      const u=(await sb.auth.getUser()).data.user;
      if(!u){if(note)toast('Войдите в аккаунт, чтобы сохранить настройки');return}
      const r=await sb.from('bot_modules').upsert({owner:u.id,channel:B.channel,notifications:B.mods.notif,tts:B.mods.tts,updated_at:new Date().toISOString()},{onConflict:'owner,channel'});
      if(r.error){if(note)toast('Не удалось сохранить настройки модуля');return}
      if(note)toast('Настройки сохранены');
    }catch(e){if(note)toast('Нет соединения: настройки не сохранены')}
  };
  if(note)go();else modsT=setTimeout(go,700);
}

// ---- розыгрыш ----
async function giveOwnerId(){
  if(B.giveOwner)return B.giveOwner;
  try{
    const {sb}=P();
    const r=await sb.from('bot_settings').select('owner').eq('channel',B.channel).limit(1).maybeSingle();
    if(r&&!r.error&&r.data&&r.data.owner)B.giveOwner=r.data.owner;
  }catch(e){}
  if(!B.giveOwner)B.giveOwner=B.uid||'';
  return B.giveOwner;
}
async function loadGive(){
  const {sb}=P();
  B.giveErr='';
  try{
    const owner=await giveOwnerId();
    if(!owner){B.give=Object.assign({},GIVE_DEF);return}
    const r=await sb.from('bot_give').select('*').eq('owner',owner).eq('channel',B.channel).limit(1).maybeSingle();
    if(r.error){
      B.give=Object.assign({},GIVE_DEF,{owner});
      B.giveErr=/bot_give|does not exist|schema cache/i.test(r.error.message)?'sql':'err';
      return;
    }
    B.give=r.data?normGive(r.data):Object.assign({},GIVE_DEF,{owner});
  }catch(e){B.give=Object.assign({},GIVE_DEF,{owner:B.giveOwner||B.uid||''});B.giveErr='err'}
}
async function giveSave(patch){
  const {sb}=P();
  const owner=await giveOwnerId();
  if(!owner||(B.uid&&owner!==B.uid&&B.channel!==B.own))return{error:'Только владелец канала может управлять розыгрышем'};
  const row=Object.assign({owner,channel:B.channel,updated_at:new Date().toISOString()},patch);
  try{
    const r=await sb.from('bot_give').upsert(row,{onConflict:'owner,channel'});
    if(r.error)return{error:/bot_give|does not exist|schema cache/i.test(r.error.message)?'Выполните supabase/bot-give.sql в SQL Editor':'Не удалось сохранить розыгрыш'};
    B.give=Object.assign({},B.give||{},patch,{owner});
    giveListen();
    return{ok:true};
  }catch(e){return{error:'Нет соединения с базой'}}
}
function giveWord(v){return String(v||'').trim().replace(/^!+/,'').toLowerCase().replace(/\s+/g,'').slice(0,25)}
function givePick(){
  const list=(B.give&&B.give.participants)||[];
  if(!list.length)return null;
  const p=list[Math.floor(Math.random()*list.length)];
  return {login:p.login,name:p.name||p.login,color:p.color||''};
}
// Участников регистрирует сама панель: читает чат Twitch анонимно, бот не нужен.
// Фоллоу анонимно не проверить — с этим фильтром записывает только бот-сервис.
let GL=null;
function giveUnlisten(){
  const l=GL;GL=null;
  if(l){clearInterval(l.timer);if(l.ws)l.ws.close()}
}
function giveListen(){
  const g=B.give;
  if(!g||g.status!=='open'||g.follow_days||(B.own&&B.channel!==B.own)){giveUnlisten();return}
  if(GL&&GL.ch===B.channel){GL.word=g.word;GL.subs=!!g.subs_only;return}
  giveUnlisten();
  const l=GL={ch:B.channel,word:g.word,subs:!!g.subs_only,owner:g.owner||B.uid,pending:new Map(),ws:null,timer:0};
  const connect=()=>{
    const ws=l.ws=new WebSocket('wss://irc-ws.chat.twitch.tv:443');
    ws.onopen=()=>{ws.send('CAP REQ :twitch.tv/tags');ws.send('NICK justinfan'+Math.floor(10000+Math.random()*80000));ws.send('JOIN #'+l.ch)};
    ws.onmessage=e=>String(e.data).split('\r\n').forEach(line=>{
      if(line.startsWith('PING')){ws.send('PONG :tmi.twitch.tv');return}
      const m=line.match(/^(?:@(\S+) )?:(\w+)!\S+ PRIVMSG #\w+ :(.*)$/);
      if(!m)return;
      if((m[3].trim().split(/\s+/)[0]||'').replace(/^!+/,'').toLowerCase()!==l.word)return;
      const t={};(m[1]||'').split(';').forEach(x=>{const i=x.indexOf('=');t[x.slice(0,i)]=x.slice(i+1)});
      if(l.subs&&t.subscriber!=='1'&&!/(subscriber|founder|broadcaster|moderator)\//.test(t.badges||''))return;
      l.pending.set(m[2],{login:m[2],name:t['display-name']||m[2],color:t.color||'',at:Date.now()});
    });
    ws.onclose=()=>{if(GL===l)setTimeout(()=>{if(GL===l)connect()},3000)};
  };
  connect();
  l.timer=setInterval(giveFlush,1500);
}
async function giveFlush(){
  const l=GL;
  if(!l||l.busy)return;
  l.busy=true;
  try{
    const {sb}=P();
    const r=await sb.from('bot_give').select('status,participants,ends_at').eq('owner',l.owner).eq('channel',l.ch).maybeSingle();
    if(r.error||!r.data)return;
    if(r.data.status!=='open'||(r.data.ends_at&&Date.parse(r.data.ends_at)<Date.now())){if(GL===l)giveUnlisten();return}
    const list=Array.isArray(r.data.participants)?r.data.participants:[];
    const have=new Set(list.map(p=>String(p.login).toLowerCase()));
    const sent=[...l.pending.keys()];
    const add=[...l.pending.values()].filter(p=>!have.has(p.login));
    if(add.length){
      const all=list.concat(add).slice(0,5000);
      const u=await sb.from('bot_give').update({participants:all,updated_at:new Date().toISOString()}).eq('owner',l.owner).eq('channel',l.ch).eq('status','open');
      if(u.error)return;
      if(B.give&&B.channel===l.ch){B.give.participants=all;if(B.tab==='give')givePaintLive()}
    }
    sent.forEach(k=>l.pending.delete(k));
  }catch(e){}finally{l.busy=false}
}

async function giveAction(a){
  if(!B.give||B.busy)return;
  const {toast}=P();
  if(a==='start'){
    const w=giveWord(B.give.word);
    if(!w){toast('Придумайте слово для входа в чате');return}
    B.busy=true;
    const dur=Math.max(0,Number(B.giveDur)||0);
    const r=await giveSave({word:w,status:'open',subs_only:!!B.give.subs_only,follow_days:Math.max(0,Number(B.give.follow_days)||0),participants:[],winner:null,spin_at:0,announced:true,ends_at:dur?new Date(Date.now()+dur*1000).toISOString():null});
    B.busy=false;
    if(r.error){toast(r.error);return}
    toast('Сбор участников начат: пишите «'+w+'» в чат');
    refresh();return;
  }
  if(a==='stop'||a==='spin')await giveFlush();
  if(a==='stop'){
    B.busy=true;const r=await giveSave({status:'closed',ends_at:null});B.busy=false;
    if(r.error){toast(r.error);return}
    refresh();return;
  }
  if(a==='spin'||a==='again'){
    const w=givePick();
    if(!w){toast('В розыгрыше пока нет участников');return}
    B.busy=true;
    const r=await giveSave({status:'roll',winner:w,spin_at:Date.now(),announce_at:new Date(Date.now()+5200).toISOString(),announced:false});
    B.busy=false;
    if(r.error){toast(r.error);return}
    refresh();return;
  }
  if(a==='reset'){
    const ok=await P().modal.confirm({title:'Начать розыгрыш заново?',text:'Участники и победитель будут удалены. Слово и фильтры останутся.',confirm:'Очистить',danger:true});
    if(!ok)return;
    B.busy=true;const r=await giveSave({status:'idle',participants:[],winner:null,spin_at:0,announced:true,ends_at:null});B.busy=false;
    if(r.error){toast(r.error);return}
    refresh();return;
  }
}
function giveChips(w){
  const list=(B.give&&B.give.participants)||[];
  w.textContent='';
  if(!list.length){w.append(el('span','bt-hint','Пока никого. Участники появятся, когда начнётся сбор.'));return}
  list.slice(-60).reverse().forEach(p=>{
    const c=el('span','bt-pchip',p.name||p.login);
    w.append(c);
  });
}
function givePaintLive(){
  const c=$id('gvCount'),st=$id('gvState'),nm=$id('gvNames'),wn=$id('gvWinner'),c2=$id('gvCount2'),dot=$id('gvDot');
  if(!B.give)return;
  const list=B.give.participants||[];
  if(c)c.textContent=String(list.length);
  if(c2)c2.textContent=String(list.length);
  if(st)st.textContent=GIVE_ST[B.give.status]||B.give.status;
  if(dot)dot.style.background=B.give.status==='open'?'#3fb950':B.give.status==='roll'?'#e0b64a':B.give.status==='winner'?'#b8a7f0':'#6f6c7a';
  if(nm)giveChips(nm);
  if(wn)wn.textContent=B.give.winner?(B.give.winner.name||B.give.winner.login):'—';
}
async function giveRefresh(){
  if(B.tab!=='give'||!B.give||!$id('gvCount'))return;
  try{
    const {sb}=P();
    const owner=await giveOwnerId();
    const r=await sb.from('bot_give').select('status,participants,winner,spin_at,ends_at').eq('owner',owner).eq('channel',B.channel).limit(1).maybeSingle();
    if(r&&!r.error&&r.data){
      const prev=B.give.status;
      const n=normGive(r.data);
      B.give.status=n.status;B.give.participants=n.participants;B.give.winner=n.winner;B.give.spin_at=n.spin_at;B.give.ends_at=n.ends_at;
      if(prev!==B.give.status){refresh();return}
      givePaintLive();
    }
  }catch(e){}
}
function renderGive(f){
  const {toast}=P();
  f.append(el('h3',0,'Розыгрыш'),el('p','bt-sub','Зрители пишут слово в чат — оверлей собирает участников, а рулетка выбирает победителя.'));
  if(B.giveErr==='sql'){
    const bx=el('div','bt-fm');
    bx.append(el('p','bt-hint','Чтобы включить розыгрыш, выполните файл supabase/bot-give.sql в Supabase → SQL Editor. После этого обновите страницу.'));
    f.append(bx);return;
  }
  if(!B.give){
    loadGive().then(()=>{if(B.tab==='give')refresh()});
    const a=el('div','sk');a.style.height='120px';a.style.borderRadius='0';f.append(a);return;
  }
  const own=!B.giveOwner||!B.uid||B.giveOwner===B.uid||B.channel===B.own;
  const g=B.give;
  const editable=own&&(g.status==='idle'||g.status==='open');
  const gh=t=>{const h=el('div','bt-gh');h.append(el('span',0,t));return h};
  const grow=(label,ctl)=>{const r=el('div','bt-grow');r.append(el('div','bt-glabel',label),ctl);return r};
  const field=(inner,big)=>{const w=el('div','bt-field'+(big?' big':''));w.append(inner);return w};

  const card=el('div','bt-fm bt-give');

  const s1=el('div','bt-gsect');s1.append(gh('Как участвовать'));
  const wi=el('input','bt-gin');wi.id='gvWord';wi.maxLength=25;wi.value=g.word||'участвую';wi.placeholder='Слово, например: участвую';wi.autocomplete='off';wi.spellcheck=false;wi.disabled=!own||g.status==='open'||g.status==='roll';
  wi.addEventListener('input',()=>{B.give.word=giveWord(wi.value)});
  wi.addEventListener('change',()=>{const w=giveWord(wi.value);wi.value=w;if(w!==g.word)giveSave({word:w}).then(r=>{if(r.error)toast(r.error)});else B.give.word=w});
  s1.append(field(wi,true));
  s1.append(el('p','bt-gnote','Зритель пишет это слово в чат — с «!» или без.'));
  s1.append(el('p','bt-gnote',g.follow_days?'С фильтром по фоллоу участников записывает только бот-сервис.':'Держите панель открытой: она сама записывает участников из чата.'));
  card.append(s1);

  const s2=el('div','bt-gsect');s2.append(gh('Кто участвует'));
  const seg=el('div','bt-seg wide');
  [['all','Все'],['sub','Подписчики']].forEach(([v,label])=>{
    const b=el('button',0,label);b.type='button';
    b.setAttribute('aria-pressed',(v==='sub'?!!g.subs_only:!g.subs_only)?'true':'false');
    b.disabled=!editable;
    b.onclick=()=>{
      const val=v==='sub';if(val===!!g.subs_only)return;
      B.give.subs_only=val;
      [...seg.children].forEach(x=>{const isSub=x.textContent==='Подписчики';x.setAttribute('aria-pressed',(isSub?val:!val)?'true':'false')});
      giveSave({subs_only:val}).then(r=>{if(r.error){toast(r.error);B.give.subs_only=!val;refresh()}});
    };
    seg.append(b);
  });
  s2.append(grow('Подписчики канала',seg));

  const fs=el('select','bt-gin');fs.disabled=!editable;
  [[0,'Не важно'],[7,'7 дней'],[30,'30 дней'],[90,'90 дней']].forEach(([v,n])=>{const o=el('option',0,n);o.value=v;fs.append(o)});
  fs.value=String(g.follow_days||0);
  fs.addEventListener('change',()=>{B.give.follow_days=Number(fs.value)||0;giveSave({follow_days:B.give.follow_days}).then(r=>{if(r.error)toast(r.error)})});
  s2.append(grow('Фоллоу на канал',field(fs)));
  card.append(s2);

  const s3=el('div','bt-gsect');s3.append(gh('Сбор участников'));
  const ds=el('select','bt-gin');ds.disabled=!own||(g.status!=='idle'&&g.status!=='winner');
  [[0,'Пока не остановлю'],[60,'1 минута'],[120,'2 минуты'],[300,'5 минут'],[600,'10 минут']].forEach(([v,n])=>{const o=el('option',0,n);o.value=v;ds.append(o)});
  ds.value=String(B.giveDur||0);
  ds.addEventListener('change',()=>{B.giveDur=Number(ds.value)||0});
  s3.append(grow('Длительность набора',field(ds)));
  card.append(s3);

  if(!own)card.append(el('p','bt-gnote','Управлять розыгрышем может только владелец канала. Здесь показано текущее состояние.'));
  const cols=el('div','gvx'),colL=el('section','gvx-p'),colC=el('section','gvx-p gvx-hero'),colR=el('section','gvx-p');
  cols.append(colL,colC,colR);const wrap=el('div','gvx-w');wrap.append(cols);f.append(wrap);
  colL.append(card);

  const acts=el('div','bt-gacts');
  if(own){
    if(g.status==='idle'||g.status==='winner')acts.append(btn('bt-pri big','Начать сбор','giveStart'));
    if(g.status==='open'){acts.append(btn('bt-pri big','Крутить','giveSpin'),btn('bt-tb','Остановить сбор','giveStop'))}
    if(g.status==='closed')acts.append(btn('bt-pri big','Крутить','giveSpin'));
    if(g.status==='roll')acts.append(btn('bt-pri big','Крутить ещё раз','giveSpin'));
    if(g.status!=='idle')acts.append(btn('bt-tb','Сбросить','giveReset'));
  }

  const info=el('div','bt-fm bt-gsum');
  const top=el('div','bt-gstate');
  const dot=el('span','bt-dot');dot.id='gvDot';dot.style.background=g.status==='open'?'#3fb950':g.status==='roll'?'#e0b64a':g.status==='winner'?'#b8a7f0':'#6f6c7a';
  const state=el('span',0,GIVE_ST[g.status]||g.status);state.id='gvState';
  top.append(dot,state);
  const cnt=el('div','bt-gcount');cnt.append(el('span',0,'Участников'),el('b',0,String((g.participants||[]).length)));cnt.lastChild.id='gvCount';
  info.append(top,cnt);
  if(g.winner){
    const w=el('div','bt-winner');
    const wl=el('div','bt-glabel','Забрал приз');const wn=el('div','bt-wname',g.winner.name||g.winner.login);wn.id='gvWinner';
    w.append(wl,wn);info.append(w);
  }
  colC.append(info,acts);

  const listBox=el('div','bt-fm bt-people');
  const lh=el('div','bt-gh');lh.append(el('span',0,'Участники'),el('span','sp'),el('span','bt-cnt',String((g.participants||[]).length)));lh.lastChild.id='gvCount2';
  const chips=el('div');chips.id='gvNames';chips.className='bt-pchips';
  giveChips(chips);
  listBox.append(lh,chips);colR.append(listBox);

  if(B.giveTimer)clearInterval(B.giveTimer);
  B.giveTimer=setInterval(giveRefresh,2200);
  giveListen();
}


function siteChannels(){
  const list=[B.own];
  const S=P()&&P().S;
  if(S&&S.modsState==='ok'&&S.modOf){
    Object.keys(S.modOf).forEach(ch=>{const p=S.modOf[ch];if(p&&p.bot===true)list.push(normCh(ch))});
  }
  return [...new Set(list.filter(Boolean))];
}
function buildChannels(){
  const S=P()&&P().S;
  // пока команда не загружена — не решаем за модератора, дождёмся renderAll
  if(S&&S.modsState!=='ok'&&S.modsState!=='err')return false;
  B.channels=siteChannels().map(ch=>({channel:ch,enabled:!!B.rows[ch]}));
  if(!B.channels.some(c=>c.channel===B.channel))B.channel=B.own;
  sortChs();
  return true;
}

async function load(){
  const {sb,tmo}=P();B.state='loading';
  try{
    const token=await twToken();
    try{B.uid=((await sb.auth.getUser()).data.user||{}).id||''}catch(e){B.uid=''}
    const w=await tmo(sb.functions.invoke('twitch-bot',{body:{action:'whoami',twitch_token:token}}),15000);
    if(w.error||!w.data||!w.data.channel)throw w.error||new Error('whoami');
    B.own=String(w.data.channel).toLowerCase();
    B.rows={};
    if(B.uid){
      try{
        const r=await tmo(sb.from('bot_settings').select('channel,enabled').eq('owner',B.uid),12000);
        if(!r.error)(r.data||[]).forEach(x=>{if(x&&x.channel)B.rows[x.channel]=!!x.enabled});
      }catch(e){}
    }
    buildChannels();
    await loadChannelData();
    await loadModules();
    B.state='ok';
  }catch(e){B.state='err'}
  refresh();
  // если пользователь ушёл переподключать Twitch — продолжаем добавление канала автоматически
  let pend='';
  try{pend=sessionStorage.getItem('bot-pending')||''}catch(e){}
  if(pend&&B.state==='ok'){
    try{sessionStorage.removeItem('bot-pending')}catch(e){}
    setTimeout(()=>enableChannel(pend),450);
  }
}

async function reconnect(d,ch){
  const go=await P().modal.confirm({
    title:'Нужен доступ к Twitch',
    text:(d&&d.code==='need_scope'?'Twitch не выдал нужное разрешение. ':'')+
      'Чтобы видеть каналы, где вы модератор, нужно заново войти через Twitch и разрешить чтение списка модерируемых каналов. После входа список обновится автоматически.',
    confirm:'Переподключить Twitch',cancel:'Позже'});
  if(!go)return;
  try{
    // вернувшись с Twitch, продолжим добавление этого канала автоматически
    if(ch)sessionStorage.setItem('bot-pending',ch);
    await P().sb.auth.signInWithOAuth({provider:'twitch',options:{
      scopes:'user:read:email user:read:moderated_channels channel:manage:broadcast moderator:read:followers',
      redirectTo:location.origin+location.pathname+location.hash}});
  }catch(e){try{sessionStorage.removeItem('bot-pending')}catch(x){}P().toast('Не удалось открыть Twitch')}
}

// понятные модальные окна вместо коротких тостов: права, занятый канал, токен
async function failModal(d,ch){
  const code=d&&d.code;
  if(code==='need_twitch'||code==='need_scope'){await reconnect(d,ch);return true}
  if(code==='taken'){
    await P().modal.alert({title:'Канал уже занят',text:d.error||'Бот уже подключён к этому каналу с другого аккаунта.'});return true;
  }
  if(code==='bot_forbidden'){
    await P().modal.alert({title:'Нет доступа к боту',text:d.error||'Стример не выдал вам доступ к чат-боту на этом канале.'});return true;
  }
  if(code==='no_rights'){
    await P().modal.alert({title:'Недостаточно прав',text:d.error||'Добавить бота может только бродкастер канала или его модератор.'});return true;
  }
  if(code==='no_identity'){
    await P().modal.alert({title:'Не удалось подтвердить аккаунт',text:d.error||'Войдите через Twitch заново и повторите попытку.'});return true;
  }
  if(code==='need_bot_scope'){
    const miss=(d.missing||[]).join(', ')||'user:bot';
    const go=await P().modal.confirm({
      title:'Токену бота не хватает прав',
      text:'Это не про модерацию канала. Для EventSub через webhook аккаунт бота должен выдать приложению scope user:bot. Не хватает: '+miss+'. Нажмите «Авторизовать бота», войдите аккаунтом OverllayPlus, подтвердите доступ и замените BOT_ACCESS_TOKEN и BOT_REFRESH_TOKEN в секретах Supabase. Потом включите бота заново.',
      confirm:'Авторизовать бота',cancel:'Позже'});
    if(go&&d.auth_url)window.open(d.auth_url,'_blank','noopener');
    return true;
  }
  if(code==='need_bot_token'){
    const go=await P().modal.confirm({
      title:'Чат-бот не авторизован',
      text:(d.error||'У функции twitch-bot нет токена аккаунта-бота.')+
        ' Нажмите «Авторизовать бота», войдите аккаунтом бота и скопируйте BOT_ACCESS_TOKEN и BOT_REFRESH_TOKEN в секреты Supabase. После этого передеплойте функцию и включите бота снова.',
      confirm:'Авторизовать бота',cancel:'Позже'});
    if(go&&d.auth_url)window.open(d.auth_url,'_blank','noopener');
    return true;
  }
  if(code==='eventsub_error'||code==='eventsub_409'){
    await P().modal.alert({
      title:'Twitch не дал подключить бота',
      text:(d.error||'Неизвестная ошибка Twitch.')+
        (d.status?'\n\nHTTP-код: '+d.status:'')+
        '\n\nЕсли код 429 — подожди пару минут. Если 400 — пришли этот текст разработчику.'});
    return true;
  }
  return false;
}

async function toggle(){
  if(B.busy)return;B.busy=true;refresh();
  const {sb,toast}=P(),want=!B.enabled,token=want?await twToken():'';
  try{
    const r=await P().tmo(sb.functions.invoke('twitch-bot',{body:{action:want?'enable':'disable',channel:B.channel,twitch_token:token}}),20000);
    let d=r.data;
    if(r.error){const j=await errData(r.error);if(j)d=j;else throw r.error}
    if(d&&d.code==='need_perm'){
      B.busy=false;refresh();
      const go=await P().modal.confirm({title:'Twitch отклонил подписку',text:(d.error||'Twitch не дал создать подписку на чат.')+' Если бот уже модератор — дело не в модерации. Нажмите «Выдать права» и подтвердите доступ под аккаунтом своего канала, затем включите бота ещё раз.',confirm:'Выдать права',cancel:'Позже'});
      if(go&&d.auth_url)window.open(d.auth_url,'_blank','noopener');
      return;
    }
    if(d&&!d.ok&&d.code){B.busy=false;refresh();if(await failModal(d,B.channel))return}
    if(!d||!d.ok)throw new Error(d&&d.error||'Не удалось переключить бота');
    B.enabled=want;B.rows[B.channel]=want;
    const c=B.channels.find(x=>x.channel===B.channel);if(c)c.enabled=want;
    toast(want?'Бот включён':'Бот выключен');
  }catch(e){toast((await errMsg(e))||(e&&e.message&&e.message!=='timeout'?e.message:null)||'Не удалось переключить бота. Попробуйте ещё раз.')}
  B.busy=false;refresh();
}

async function enableChannel(ch){
  if(B.busy)return false;
  const {sb,toast}=P(),token=await twToken();
  B.busy=true;refresh();
  try{
    const r=await P().tmo(sb.functions.invoke('twitch-bot',{body:{action:'enable',channel:ch,twitch_token:token}}),25000);
    let d=r.data;
    if(r.error){const j=await errData(r.error);if(j)d=j;else throw r.error}
    if(d&&d.ok){
      B.rows[ch]=true;
      const c=B.channels.find(x=>x.channel===ch);
      if(c)c.enabled=true;else B.channels.push({channel:ch,enabled:true});
      sortChs();
      B.channel=ch;
      B.give=null;B.giveOwner='';B.giveErr='';
      await loadChannelData();
      await loadModules();
      B.state='ok';
      toast('Бот включён на канале '+ch);
      return true;
    }
    if(d&&d.code==='need_perm'){
      const go=await P().modal.confirm({title:'Twitch отклонил подписку',text:(d.error||'Бот пока не может читать чат канала «'+ch+'».')+' Если бот уже модератор — дело не в модерации. Нажмите «Выдать права» и подтвердите доступ под аккаунтом канала.',confirm:'Выдать права',cancel:'Позже'});
      if(go&&d.auth_url)window.open(d.auth_url,'_blank','noopener');
      return false;
    }
    if(d&&!d.ok&&d.code){if(await failModal(d,ch))return false}
    toast((d&&d.error)||'Не удалось включить бота на канале');
    return false;
  }catch(e){toast((await errMsg(e))||'Не удалось включить бота на канале');return false}
  finally{B.busy=false;refresh()}
}

async function switchChannel(ch){
  if(!ch||ch===B.channel||B.busy)return;
  B.channel=ch;B.state='loading';B.give=null;B.giveOwner='';B.giveErr='';refresh();
  try{await loadChannelData();await loadModules();B.state='ok'}catch(e){B.state='err'}
  refresh();
}

async function removeChannel(){
  if(B.busy||B.channel===B.own)return;
  const ch=B.channel;
  const ok=await P().modal.confirm({title:'Убрать канал #'+ch+'?',text:'Бот перестанет отвечать в чате этого канала. Команды сохранятся и вернутся, если включить бота снова.',confirm:'Убрать',danger:true});
  if(!ok)return;
  B.busy=true;refresh();
  try{
    const r=await P().tmo(P().sb.functions.invoke('twitch-bot',{body:{action:'remove',channel:ch}}),20000);
    if(r.error)throw r.error;
    if(!r.data||!r.data.ok)throw new Error(r.data&&r.data.error||'remove');
    delete B.rows[ch];
    B.channel=B.own;
    buildChannels();
    await loadChannelData();
    P().toast('Канал убран');
  }catch(e){P().toast((await errMsg(e))||'Не удалось убрать канал')}
  finally{B.busy=false;B.state='ok';refresh()}
}

async function save(){
  if(B.busy||!B.draft)return false;
  const {sb,toast}=P(),d=B.draft,e=B.editId?B.cmds.find(c=>c.id===B.editId):null;
  const name=String(d.name).trim().toLowerCase().replace(/^!/,'');
  const response=String(d.response).trim(),perm=d.permission,cd=Math.round(Number(d.cooldown));
  const aliases=[...new Set((d.aliases||[]).map(normAlias).filter(Boolean))];
  if(!NAME.test(name)){toast('Имя команды: до 25 символов, буквы, цифры и «_»');return false}
  if(!response||response.length>400){toast('Ответ: от 1 до 400 символов');return false}
  if(!PERM[perm]){toast('Выберите, кому доступна команда');return false}
  if(!(cd>=0&&cd<=3600)){toast('Кулдаун: от 0 до 3600 секунд');return false}
  if(!e&&B.cmds.length>=MAXC){toast('Максимум '+MAXC+' команд');return false}
  if(aliases.length>10){toast('Не больше 10 синонимов на команду');return false}
  const taken=new Set();
  B.cmds.forEach(c=>{
    if(e&&c.id===e.id)return;
    taken.add(c.name);
    (Array.isArray(c.aliases)?c.aliases:[]).forEach(a=>taken.add(normAlias(a)));
  });
  for(const a of aliases){
    if(!ALIAS.test(a)){toast('Синоним «'+a+'»: до 25 символов, буквы, цифры и «_»');return false}
    if(a===name){toast('Синоним не должен совпадать с именем команды');return false}
    if(taken.has(a)){toast('Синоним !'+a+' уже занят другой командой');return false}
  }
  B.busy=true;
  try{
    const row={name,response,permission:perm,cooldown:cd,enabled:d.enabled!==false,reply:d.reply===true,aliases};
    const r=e?await sb.from('bot_commands').update(row).eq('id',e.id).select().single()
             :await sb.from('bot_commands').insert({...row,channel:B.channel}).select().single();
    if(r.error){
      const code=String(r.error.code||''),msg=String(r.error.message||'');
      toast(code==='23505'?'Такая команда уже есть':/aliases/i.test(msg)?'База не обновлена: выполните supabase/bot-aliases.sql':'Не удалось сохранить команду');
      return false;
    }
    if(e)B.cmds=B.cmds.map(c=>c.id===e.id?r.data:c);
    else{B.cmds.push(r.data);B.cmds.sort((a,b)=>a.name.localeCompare(b.name))}
    closeForm();toast('Команда сохранена');refresh();return true;
  }catch(x){toast('Нет соединения. Команда не сохранена.');return false}
  finally{B.busy=false}
}

async function del(id){
  const c=B.cmds.find(x=>x.id===id);if(!c)return;
  const ok=await P().modal.confirm({title:'Удалить команду !'+c.name+'?',text:'Бот перестанет на неё отвечать.',confirm:'Удалить',danger:true});
  if(!ok)return;
  try{
    const r=await P().sb.from('bot_commands').delete().eq('id',id);
    if(r.error)throw r.error;
    B.cmds=B.cmds.filter(x=>x.id!==id);
    if(B.editId===id){B.open=false;B.editId=null;B.draft=null}
    P().toast('Команда удалена');
  }catch(e){P().toast('Не удалось удалить команду')}
  refresh();
}

async function cmdToggle(id){
  const c=B.cmds.find(x=>x.id===id);if(!c)return;
  try{
    const r=await P().sb.from('bot_commands').update({enabled:!c.enabled}).eq('id',id);
    if(r.error)throw r.error;c.enabled=!c.enabled;
  }catch(e){P().toast('Не удалось изменить команду')}
  refresh();
}

function sysToggle(id){
  const c=B.mods.sys[id];if(!c)return;
  c.enabled=c.enabled===false;saveSystem();refresh();
}

const rowBtn=(label,act,id,ic,del)=>{
  const b=btn('bt-tb'+(del?' del':''),'',act,id,ic);
  b.append(el('span',0,label));b.title=b.ariaLabel=label;return b;
};

function fill(w){
  const q=B.q.trim().toLowerCase();
  const items=B.cmds.filter(c=>!q||c.name.includes(q)||c.response.toLowerCase().includes(q)||(Array.isArray(c.aliases)&&c.aliases.some(a=>normAlias(a).includes(q))));
  w.textContent='';
  if(!B.cmds.length){
    const e=el('div','bt-em'),ic=el('span','bt-ic');ic.innerHTML=ico('chat',22);
    e.append(ic,el('b',0,'Команд пока нет'),el('span',0,'Создайте первую команду — она сразу появится в чате.'),btn('bp','Создать команду','new',0,'plus'));
    w.append(e);return;
  }
  if(!items.length){w.append(el('div','bt-em',"Ничего не найдено"));return}
  const head=el('div','bt-thead');
  head.append(el('span',0,'Название'),el('span',0,'Ответ'),el('span',0,'Тип ответа'),el('span'));
  w.append(head);
  items.forEach(c=>{
    const row=el('div','bt-tr'+(c.enabled?'':' off'));
    const nm=el('div','bt-name','!'+c.name);nm.title='!'+c.name;
    const als=(Array.isArray(c.aliases)?c.aliases:[]).map(normAlias).filter(Boolean);
    if(als.length){
      const al=el('span','bt-alias');
      al.textContent=als.map(a=>'!'+a).join(' ');
      al.title='Синонимы: '+als.map(a=>'!'+a).join(', ');
      nm.append(al);
    }
    const rp=el('div','bt-resp',c.response);rp.title=c.response;
    const tp=el('div','bt-type');
    tp.append(sw(c.enabled,'cmd',c.id,(c.enabled?'Выключить':'Включить')+' !'+c.name,true));
    tp.append(el('span',0,c.reply?'Ответ':'Сказать'));
    const acts=el('div','bt-acts');
    const eb=rowBtn('Редактировать','edit',c.id,'edit'),db=rowBtn('Удалить','del',c.id,'trash',true);
    eb.title=eb.ariaLabel='Изменить !'+c.name;db.title=db.ariaLabel='Удалить !'+c.name;
    acts.append(eb,db);
    row.append(nm,rp,tp,acts);w.append(row);
  });
}

function mswitch(on,onChange){
  const b=el('button','bt-sw');b.type='button';b.setAttribute('role','switch');
  const set=v=>{b.setAttribute('aria-checked',v?'true':'false');b.setAttribute('aria-label',v?'Выключить команду':'Включить команду')};
  set(on);b.onclick=()=>{on=!on;set(on);onChange(on)};return b;
}

function closeForm(){
  const m=$id('botMo');
  if(m){
    document.removeEventListener('keydown',m._kd,true);
    m.classList.remove('on');
    const prev=m._prev;
    setTimeout(()=>m.remove(),180);
    if(prev&&prev.isConnected&&prev!==document.body)try{prev.focus({preventScroll:true})}catch(e){}
  }
  document.body.style.overflow='';
  B.open=false;B.editId=null;B.draft=null;
}

// Настройка системной команды: имя, права, кулдаун, синонимы.
function openSysForm(key){
  if($id('botSysMo'))return;
  const c=B.mods.sys[key],meta=SYS_META[key];
  if(!c||!meta)return;
  const mo=el('div','mo bt-mo');mo.id='botSysMo';
  const dlg=el('div','md bt-md');dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');
  const mh=el('div','bt-mh'),h=el('h2','','!'+c.command);
  const x=el('button','bt-mx');x.type='button';x.innerHTML=ico('x',18);x.title=x.ariaLabel='Закрыть';
  mh.append(h,x);
  const mc=el('div','bt-mc');

  const nf=el('label','bt-f');nf.append(el('span',0,'Команда'));
  const pw=el('div','bt-pre');pw.append(el('i',0,'!'));
  const ni=el('input','bt-in');ni.maxLength=25;ni.value=c.command;ni.placeholder=key;ni.autocomplete='off';ni.spellcheck=false;
  ni.addEventListener('input',()=>{
    const v=normAlias(ni.value);
    if(!v)return;
    c.command=v;saveSystem();
  });
  pw.append(ni);nf.append(pw);

  const df=el('div','bt-f');df.append(el('span',0,'Описание'));
  df.append(el('p','bt-hint',meta.desc+' Пример: '+meta.example));

  const fr=el('div','bt-fr');fr.append(el('span',0,'Команда включена'));
  fr.append(mswitch(c.enabled!==false,v=>{c.enabled=v;saveSystem()}));

  const pf=el('div','bt-f');pf.append(el('span',0,'Кто может использовать'));
  const sg=el('div','bt-seg');
  Object.keys(PERM).forEach(k=>{
    const b=el('button','',PERM[k]);b.type='button';b.dataset.v=k;b.setAttribute('aria-pressed',c.permission===k?'true':'false');
    b.onclick=()=>{c.permission=k;sg.querySelectorAll('button').forEach(y=>y.setAttribute('aria-pressed',y===b?'true':'false'));saveSystem()};
    sg.append(b);
  });
  pf.append(sg);

  const cf=el('label','bt-f');cf.append(el('span',0,'Кулдаун, секунд'));
  const ci=el('input','bt-in bt-cd');ci.type='number';ci.min=0;ci.max=3600;ci.value=c.cooldown;
  ci.addEventListener('input',()=>{c.cooldown=Math.max(0,Math.min(3600,Math.round(Number(ci.value)||0)));saveSystem()});
  cf.append(ci);

  const af=el('div','bt-f');af.append(el('span',0,'Синонимы'));
  const ar=el('div','bt-row');ar.style.gap='8px';ar.style.alignItems='center';
  const apre=el('div','bt-pre');apre.style.flex='1';apre.append(el('i',0,'!'));
  const ai=el('input','bt-in');ai.maxLength=25;ai.placeholder='setgame';ai.autocomplete='off';ai.spellcheck=false;
  apre.append(ai);ar.append(apre);
  const addA=el('button','bt-tb','Добавить');addA.type='button';ar.append(addA);
  const achips=el('div','bt-chips');achips.style.marginTop='10px';
  if(!Array.isArray(c.aliases))c.aliases=[];
  const drawAliases=()=>{
    achips.textContent='';
    if(!c.aliases.length){achips.append(el('p','bt-hint','Пока нет синонимов.'));return}
    c.aliases.forEach(a=>{
      const ch=el('span','bt-chip');ch.style.display='inline-flex';ch.style.alignItems='center';ch.style.gap='6px';ch.append(el('span',0,'!'+a));
      const z=el('button','');z.type='button';z.innerHTML=ico('x',12);z.title=z.ariaLabel='Удалить синоним !'+a;
      z.style.cssText='display:grid;place-items:center;width:16px;height:16px;padding:0;border:0;border-radius:4px;background:none;color:inherit';
      z.onclick=()=>{c.aliases=c.aliases.filter(y=>y!==a);drawAliases();saveSystem()};
      ch.append(z);achips.append(ch);
    });
  };
  const addAlias=()=>{
    const a=normAlias(ai.value);
    if(!a){ai.focus();return}
    if(!ALIAS.test(a)){P().toast('Синоним: до 25 символов, буквы, цифры и «_»');return}
    if(a===c.command){P().toast('Синоним не должен совпадать с именем команды');return}
    if(c.aliases.includes(a)){P().toast('Такой синоним уже добавлен');return}
    if(c.aliases.length>=10){P().toast('Не больше 10 синонимов');return}
    c.aliases.push(a);ai.value='';drawAliases();saveSystem();ai.focus();
  };
  addA.onclick=addAlias;
  ai.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addAlias()}});
  af.append(ar,achips);
  drawAliases();

  mc.append(nf,df,fr,pf,cf,af);
  const mf=el('div','bt-mf');
  const cb=el('button','bp','Готово');cb.type='button';
  const quit=()=>{mo.classList.remove('on');document.removeEventListener('keydown',kd,true);setTimeout(()=>mo.remove(),180);document.body.style.overflow=''};
  cb.onclick=()=>{saveSystem(true);quit()};
  x.onclick=quit;
  const kd=e=>{if(e.key==='Escape'){e.preventDefault();quit()}};
  mf.append(cb);
  dlg.append(mh,mc,mf);mo.append(dlg);document.body.append(mo);document.body.style.overflow='hidden';
  document.addEventListener('keydown',kd,true);
  requestAnimationFrame(()=>mo.classList.add('on'));
  setTimeout(()=>ni.focus(),50);
}

function openForm(id){
  if($id('botMo'))return;
  const c=id?B.cmds.find(x=>x.id===id):null;
  B.open=true;B.editId=c?c.id:null;
  B.draft=c?{name:c.name,response:c.response,permission:c.permission,cooldown:c.cooldown,enabled:c.enabled!==false,reply:c.reply===true,aliases:(Array.isArray(c.aliases)?c.aliases:[]).map(normAlias).filter(Boolean)}:blank();
  const d=B.draft;

  const mo=el('div','mo bt-mo');mo.id='botMo';
  const dlg=el('div','md bt-md');dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');dlg.setAttribute('aria-labelledby','botMT');
  const mh=el('div','bt-mh'),h=el('h2','',c?'Изменить команду':'Создать команду');h.id='botMT';
  const x=el('button','bt-mx');x.type='button';x.innerHTML=ico('x',18);x.title=x.ariaLabel='Закрыть';x.onclick=closeForm;
  mh.append(h,x);

  const tabs=[['general','Общие'],['alias','Синонимы'],['cond','Условия']];
  const nav=el('nav','bt-mn');nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Разделы команды');
  const mc=el('div','bt-mc');
  const panes={};

  // ---- Общие ----
  const gp=el('div','bt-pane');gp.setAttribute('role','tabpanel');
  const nf=el('label','bt-f');nf.append(el('span',0,'Команда'));
  const pw=el('div','bt-pre');pw.append(el('i',0,'!'));
  const ni=el('input','bt-in');ni.id='botN';ni.maxLength=25;ni.placeholder='discord';ni.value=d.name;ni.autocomplete='off';ni.spellcheck=false;
  ni.addEventListener('input',()=>{d.name=ni.value});
  pw.append(ni);nf.append(pw);

  const fr=el('div','bt-fr');fr.append(el('span',0,'Команда включена'));
  fr.append(mswitch(d.enabled!==false,v=>d.enabled=v));

  const rf=el('label','bt-f'),rsp=el('span');
  rsp.append(el('em',0,'Ответ'));const cnt=el('em','bt-cnt',d.response.length+' / 400');rsp.append(cnt);rf.append(rsp);
  const ta=el('textarea','bt-in');ta.id='botR';ta.rows=5;ta.maxLength=400;ta.placeholder='Привет, {user}!';ta.value=d.response;
  ta.addEventListener('input',()=>{d.response=ta.value;cnt.textContent=ta.value.length+' / 400'});
  rf.append(ta);
  const vr=el('div','bt-row');vr.style.marginTop='8px';vr.style.flexWrap='wrap';vr.append(el('small',0,'Вставить:'));
  const ins=(tok,title)=>{
    const b=el('button','bt-chip',tok);b.type='button';b.title=b.ariaLabel=title;
    b.onclick=()=>{
      const s=ta.selectionStart==null?ta.value.length:ta.selectionStart,en=ta.selectionEnd==null?s:ta.selectionEnd;
      ta.value=(ta.value.slice(0,s)+tok+ta.value.slice(en)).slice(0,400);
      ta.focus();const p=Math.min(s+tok.length,ta.value.length);ta.setSelectionRange(p,p);
      d.response=ta.value;cnt.textContent=ta.value.length+' / 400';
    };
    vr.append(b);
  };
  ins('{user}','Ник зрителя');
  ins('{text}','Всё сообщение после команды');
  ins('[game]','Название игры, которое ввёл зритель');
  ins('[title]','Название стрима, которое ввёл зритель');
  ins('$(setgame)','Сменить игру канала на [game]');
  ins('$(settitle)','Сменить название канала на [title]');
  rf.append(vr);
  rf.append(el('p','bt-hint','[game] и [title] подставляют то, что зритель написал после команды. $(setgame) и $(settitle) меняют канал — нужно право «Управление каналом» (запрашивается при входе через Twitch). Пример: команда !setgame с ответом «$(setgame) Теперь играем в [game]».'));

  const tf=el('label','bt-f');tf.append(el('span',0,'Тип ответа'));
  const sel=el('select','bt-in bt-sel');
  sel.add(new Option('Сказать — отправляет сообщение как обычно','say'));
  sel.add(new Option('Ответить — отвечает на сообщение зрителя','reply'));
  sel.value=d.reply?'reply':'say';
  sel.onchange=()=>{d.reply=sel.value==='reply'};
  tf.append(sel);
  tf.append(el('p','bt-hint','Ответ появится в чате как реплай на сообщение, которое вызвало команду.'));

  gp.append(nf,fr,rf,tf);

  // ---- Синонимы ----
  const ap=el('div','bt-pane');ap.setAttribute('role','tabpanel');ap.hidden=true;
  const af=el('div','bt-f');af.append(el('span',0,'Синонимы команды'));
  const ar=el('div','bt-row');ar.style.gap='8px';ar.style.alignItems='center';
  const apre=el('div','bt-pre');apre.style.flex='1';apre.append(el('i',0,'!'));
  const ai=el('input','bt-in');ai.id='botAlias';ai.maxLength=25;ai.placeholder='tg';ai.autocomplete='off';ai.spellcheck=false;
  apre.append(ai);ar.append(apre);
  const addA=el('button','bt-tb','Добавить');addA.type='button';
  ar.append(addA);
  const achips=el('div','bt-chips');achips.style.marginTop='10px';
  const drawAliases=()=>{
    achips.textContent='';
    if(!d.aliases.length){achips.append(el('p','bt-hint','Пока нет синонимов. Синоним вызывает ту же команду с тем же ответом и кулдауном.'));return}
    d.aliases.forEach(a=>{
      const c=el('span','bt-chip');c.style.display='inline-flex';c.style.alignItems='center';c.style.gap='6px';c.append(el('span',0,'!'+a));
      const x=el('button','');x.type='button';x.innerHTML=ico('x',12);x.title=x.ariaLabel='Удалить синоним !'+a;
      x.style.cssText='display:grid;place-items:center;width:16px;height:16px;padding:0;border:0;border-radius:4px;background:none;color:inherit';
      x.onclick=()=>{d.aliases=d.aliases.filter(y=>y!==a);drawAliases()};
      c.append(x);achips.append(c);
    });
  };
  const addAlias=()=>{
    const a=normAlias(ai.value);
    if(!a){ai.focus();return}
    if(!ALIAS.test(a)){P().toast('Синоним: до 25 символов, буквы, цифры и «_»');return}
    if(a===String(d.name).trim().toLowerCase().replace(/^!/,'')){P().toast('Синоним не должен совпадать с именем команды');return}
    if(d.aliases.includes(a)){P().toast('Такой синоним уже добавлен');return}
    if(d.aliases.length>=10){P().toast('Не больше 10 синонимов');return}
    d.aliases.push(a);ai.value='';drawAliases();ai.focus();
  };
  addA.onclick=addAlias;
  ai.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addAlias()}});
  af.append(ar,achips,el('p','bt-hint','Например, у команды !tg можно добавить синонимы !telegram и !тг — зрителям не придётся помнить точное название.'));
  drawAliases();
  ap.append(af);

  // ---- Условия ----
  const cp=el('div','bt-pane');cp.setAttribute('role','tabpanel');cp.hidden=true;
  const pf=el('div','bt-f');pf.append(el('span',0,'Кто может использовать'));
  const sg=el('div','bt-seg');
  Object.keys(PERM).forEach(k=>{
    const b=el('button','',PERM[k]);b.type='button';b.dataset.v=k;b.setAttribute('aria-pressed',d.permission===k?'true':'false');
    b.onclick=()=>{d.permission=k;sg.querySelectorAll('button').forEach(y=>y.setAttribute('aria-pressed',y===b?'true':'false'))};
    sg.append(b);
  });
  pf.append(sg);
  const cf=el('label','bt-f');cf.append(el('span',0,'Глобальный кулдаун, секунд'));
  const cr=el('div','bt-row');
  const ci=el('input','bt-in bt-cd');ci.type='number';ci.min=0;ci.max=3600;ci.value=d.cooldown;
  ci.addEventListener('input',()=>{d.cooldown=ci.value});
  cr.append(ci);
  [0,5,30,60,300].forEach(s=>{
    const b=el('button','bt-chip',s+' с');b.type='button';
    b.onclick=()=>{d.cooldown=s;ci.value=s};
    cr.append(b);
  });
  cf.append(cr,el('p','bt-hint','Кулдаун общий для всех зрителей: пока он идёт, команда не срабатывает повторно.'));
  cp.append(pf,cf);

  panes.general=gp;panes.alias=ap;panes.cond=cp;mc.append(gp,ap,cp);
  tabs.forEach(([k,label],i)=>{
    const b=el('button','',label);b.type='button';b.setAttribute('role','tab');b.dataset.tab=k;b.setAttribute('aria-selected',i===0?'true':'false');
    b.onclick=()=>{tabs.forEach(([kk])=>{panes[kk].hidden=kk!==k});nav.querySelectorAll('button').forEach(y=>y.setAttribute('aria-selected',y===b?'true':'false'))};
    nav.append(b);
  });

  const mf=el('div','bt-mf');
  const cb=el('button','bs','Отмена');cb.type='button';cb.onclick=closeForm;
  const sb=el('button','bp','Сохранить');sb.type='button';sb.id='botSave';
  sb.onclick=async()=>{
    if(B.busy)return;
    sb.disabled=true;sb.textContent='Сохраняем…';
    const ok=await save();
    if(!ok){sb.disabled=false;sb.textContent='Сохранить'}
  };
  mf.append(cb,sb);
  const mb=el('div','bt-mb');mb.append(nav,mc);
  dlg.append(mh,mb,mf);mo.append(dlg);

  let down=false;
  mo.addEventListener('mousedown',e=>{down=e.target===mo});
  mo.addEventListener('click',e=>{if(down&&e.target===mo)closeForm();down=false});
  const kd=e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeForm();return}
    if(e.key!=='Tab')return;
    const f=[...dlg.querySelectorAll('button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled])')].filter(y=>y.offsetParent!==null);
    if(!f.length)return;
    const a=document.activeElement,i=f.indexOf(a);
    if(i<0){e.preventDefault();f[0].focus()}
    else if(e.shiftKey&&i===0){e.preventDefault();f[f.length-1].focus()}
    else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}
  };
  mo._kd=kd;mo._prev=document.activeElement;
  document.addEventListener('keydown',kd,true);
  document.body.append(mo);document.body.style.overflow='hidden';
  requestAnimationFrame(()=>mo.classList.add('on'));
  setTimeout(()=>ni.focus(),50);
}

function page(f){
  css();
  if(B.giveTimer){clearInterval(B.giveTimer);B.giveTimer=0}
  const give=B.tab==='give';
  if(!give)f.append(el('h1',0,'Чат-бот'),el('p','bt-sub','Команды, модули и уведомления для чата.'));
  if(B.state==='idle')load();
  if(B.state==='idle'||B.state==='loading'){
    const a=el('div','sk');a.style.height='88px';a.style.borderRadius='20px';f.append(a);return}
  if(B.state==='err'){
    const bx=el('div','stb'),ic=el('span','ic');ic.innerHTML=ico('bot',22);
    bx.append(ic,el('h2',0,'Не удалось загрузить бота'),el('p',0,'Проверьте интернет и что выполнен supabase/bot.sql, а функция twitch-bot задеплоена.'));
    const r=el('div','rw');r.append(btn('bp','Повторить','retry'));bx.append(r);f.append(bx);return}

  // команда модераторов ещё грузится — не показываем неполный список каналов
  if(B.state==='ok'&&!buildChannels()){const a=el('div','sk');a.style.height='88px';a.style.borderRadius='20px';f.append(a);return}

  // розыгрыш — без настроек бота и только для своего канала
  if(give){
    if(B.own&&B.channel!==B.own){switchChannel(B.own);return}
    renderGive(f);return;
  }

  const chb=el('div','bt-ch');
  const chh=el('div','bt-chh');chh.append(el('span',0,'Каналы'),el('span','sp'),btn('bt-tb','Обновить','sync',0,'refresh'));
  const chips=el('div','bt-chips');
  B.channels.forEach(c=>{
    const b=el('button','bt-chtab'+(c.channel===B.channel?' on':''));
    b.type='button';b.dataset.bot='switch';b.dataset.ch=c.channel;
    b.title='Управлять каналом '+c.channel;
    const dot=el('span','dot'+(c.enabled?' on':''));dot.title=c.enabled?'Бот включён':'Бот выключен';
    b.append(dot,el('span',0,'#'+c.channel));
    if(c.channel===B.channel)b.setAttribute('aria-current','page');
    chips.append(b);
  });
  chb.append(chh,chips);
  const hint=el('p','bt-hint');
  hint.style.margin='8px 0 0';
  hint.textContent='Здесь ваш канал и каналы, где стример включил вам галочку «Чат-бот» в настройках команды.';
  chb.append(hint);
  f.append(chb);

  const st=el('section','bt-st'+(B.enabled?' on':'')),ic=el('span','bt-ic'),tx=el('div','tx');ic.innerHTML=ico('bot',22);
  const s=el('div','bt-s');s.append(el('span','bt-dot'),el('span',0,B.busy?'Подождите…':B.enabled?'Включён · отвечает на команды в чате':'Выключен'));
  tx.append(el('b',0,'Бот на канале '+B.channel),s);
  if(!B.enabled&&!B.busy)tx.append(el('small',0,B.channel===B.own?'При включении проверим права бота на канале':'Вы модератор этого канала · включите бота, чтобы он отвечал в чате'));
  if(B.channel!==B.own)st.append(ic,tx,rowBtn('Убрать','rmch',0,'trash',true),sw(B.enabled,'toggle',0,B.enabled?'Выключить бота':'Включить бота',false,B.busy));
  else st.append(ic,tx,sw(B.enabled,'toggle',0,B.enabled?'Выключить бота':'Включить бота',false,B.busy));
  f.append(st);

  // Переключение «Команды / Модули / Розыгрыш» — в левой панели.
  if(B.tab==='mods'){renderMods(f);return}

  const hd=el('div','bt-head');
  hd.append(el('h3',0,B.cmdTab==='sys'?'Системные команды':'Команды чата'));
  if(B.cmdTab==='user')hd.append(el('span','cnt',B.cmds.length+' из '+MAXC));
  hd.append(el('span','sp'));
  if(B.cmdTab==='user')hd.append(btn('bp','Создать','new',0,'plus'));
  f.append(hd);

  // Переключатель между своими командами и системными (!title, !game).
  const seg=el('div','bt-seg');seg.style.margin='0 0 16px';
  [['user','Мои команды'],['sys','Системные']].forEach(([k,label])=>{
    const b=el('button','',label);b.type='button';b.dataset.v=k;b.setAttribute('aria-pressed',B.cmdTab===k?'true':'false');
    b.onclick=()=>{if(B.cmdTab!==k){B.cmdTab=k;refresh()}};
    seg.append(b);
  });
  f.append(seg);

  if(B.cmdTab==='sys'){renderSys(f);return}

  const qw=el('div','bt-search');qw.innerHTML=ico('search');
  const qi=el('input','bt-in');qi.id='botQ';qi.placeholder='Поиск команд…';qi.value=B.q;qi.autocomplete='off';qw.append(qi);f.append(qw);
  const tbl=el('div','bt-table'),w=el('div');w.id='botList';fill(w);tbl.append(w);f.append(tbl);
}

// Системные команды: меняют название стрима и категорию через Twitch API.
// Список фиксированный, но имя, права, кулдаун и синонимы можно менять.
function renderSys(f){
  const hint=el('div','bt-fm');
  hint.style.padding='16px';
  hint.append(el('p','bt-hint','Системные команды меняют сам канал Twitch. Для этого сайт запрашивает право «Управление каналом» — подтвердите его при входе через Twitch. Если команда не срабатывает, проверьте, что бот включён на канале.'));
  const tbl=el('div','bt-table');
  const head=el('div','bt-thead');
  head.append(el('span',0,'Название'),el('span',0,'Что делает'),el('span',0,'Права'),el('span'));
  tbl.append(head);
  Object.keys(SYS_DEFAULT).forEach(k=>{
    const c=B.mods.sys[k],meta=SYS_META[k];
    const row=el('div','bt-tr'+(c.enabled===false?' off':''));
    const nm=el('div','bt-name','!'+c.command);nm.title='!'+c.command;
    const als=(Array.isArray(c.aliases)?c.aliases:[]).map(normAlias).filter(Boolean);
    if(als.length){
      const al=el('span','bt-alias');al.textContent=als.map(a=>'!'+a).join(' ');
      al.title='Синонимы: '+als.map(a=>'!'+a).join(', ');nm.append(al);
    }
    const rp=el('div','bt-resp',meta.desc+' Например: '+meta.example);rp.title=meta.example;
    const tp=el('div','bt-type');
    tp.append(sw(c.enabled!==false,'sys',k,(c.enabled===false?'Включить ':'Выключить ')+'!'+c.command,true));
    tp.append(el('span',0,PERM[c.permission]||c.permission));
    const acts=el('div','bt-acts');
    const eb=rowBtn('Настроить','sysedit',k,'edit');
    eb.title=eb.ariaLabel='Настроить !'+c.command;
    acts.append(eb);
    row.append(nm,rp,tp,acts);tbl.append(row);
  });
  hint.append(tbl);
  f.append(hint);
}

/* карточка модуля: заголовок, описание, переключатель и тело */
function moduleCard(f,o){
  const card=el('div','bt-fm');
  const head=el('div','bt-row');head.style.gap='12px';head.style.alignItems='center';
  const ic=el('span','bt-ic');ic.innerHTML=ico(o.icon,20);head.append(ic);
  const info=el('div');info.style.flex='1';info.style.minWidth='0';
  const b=el('b',0,o.title);b.style.display='block';
  const sm=el('small',0,o.desc);sm.style.color='var(--t3)';
  info.append(b,sm);head.append(info);
  const on=el('button','bt-sw');on.type='button';on.setAttribute('role','switch');
  const body=el('div','bt-pane');body.style.marginTop='16px';
  const setOn=en=>{on.setAttribute('aria-checked',en?'true':'false');on.setAttribute('aria-label',o.title);body.style.display=en?'':'none'};
  setOn(o.enabled!==false);
  on.onclick=()=>{const en=on.getAttribute('aria-checked')==='true';o.onToggle(!en);setOn(!en)};
  head.append(on);card.append(head,body);f.append(card);
  return body;
}

function renderMods(f){
  f.append(el('h3',0,'Модули'),el('p','bt-sub','Подключите модули и настройте их под свой стрим.'));
  const nb=moduleCard(f,{icon:'bell',title:'Уведомления',desc:'Сообщения о новых фолловерах, рейдах, подписках, подарках и битах.',enabled:B.mods.notif.enabled!==false,onToggle:en=>{B.mods.notif.enabled=en;saveModules()}});
  renderNotif(nb);
  const tb=moduleCard(f,{icon:'volume-2',title:'TTS — озвучка чата',desc:'Зрители пишут команду с текстом — оверлей произносит его выбранным голосом.',enabled:B.mods.tts.enabled===true,onToggle:en=>{B.mods.tts.enabled=en;saveModules()}});
  renderTts(tb);
}

function renderNotif(w){
  w.textContent='';
  Object.keys(NOTIF_KEYS).forEach(k=>{
    const row=el('div','bt-fr');row.style.padding='12px 14px';row.style.flexDirection='column';row.style.alignItems='stretch';row.style.gap='8px';
    row.append(el('span',0,NOTIF_KEYS[k]));
    const ta=el('textarea','bt-in');ta.rows=2;ta.maxLength=200;ta.placeholder=NOTIF_DEFAULT[k];ta.value=B.mods.notif.texts[k]!=null?B.mods.notif.texts[k]:NOTIF_DEFAULT[k];
    ta.addEventListener('input',()=>{B.mods.notif.texts[k]=ta.value;saveModules()});
    row.append(ta);w.append(row);
  });
  w.append(el('p','bt-hint','Подстановки: {user} — ник зрителя, {v} — количество (для рейдов, подарков и битсов). Текст показывается в алертах оверлея.'));
}

function renderTts(w){
  w.textContent='';
  w.append(el('p','bt-hint','Команда, голос, громкость, права, запрещённые слова и замены слов теперь настраиваются в разделе «Виджеты → TTS».'));
  const b=el('button','bt-tb','Открыть настройки TTS');b.type='button';
  b.onclick=()=>{location.hash='#widgets/tts'};
  w.append(b);
}

document.addEventListener('input',e=>{
  const t=e.target;if(!t||t.id!=='botQ'||!t.closest||!t.closest('#pg'))return;
  B.q=t.value;const w=$id('botList');if(w)fill(w);
});

document.addEventListener('click',e=>{
  const t=e.target.closest('[data-bot]');if(!t||!t.closest('#pg'))return;
  const a=t.dataset.bot,id=t.dataset.id;
  switch(a){
    case'toggle':toggle();break;
    case'retry':B.state='idle';refresh();break;
    case'del':del(id);break;
    case'cmd':cmdToggle(id);break;
    case'new':openForm();break;
    case'edit':openForm(id);break;
    case'switch':switchChannel(t.dataset.ch);break;
    case'sys':sysToggle(id);break;
    case'sysedit':openSysForm(id);break;
    case'sync':load();break;
    case'rmch':removeChannel();break;
    case'tab':setTab(t.dataset.t);break;
    case'giveStart':giveAction('start');break;
    case'giveStop':giveAction('stop');break;
    case'giveSpin':giveAction('again');break;
    case'giveReset':giveAction('reset');break;
  }
});
window.PanelBot={page,setTab(t){B.tab=t==='mods'?'mods':t==='give'?'give':'cmds'}};
})();
