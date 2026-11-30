/* Страница «Чат-бот» для app.html. Подключается через <script defer src="bot.js?v=4"></script>
   и использует window.PANEL, который отдаёт app.html. */
(function(){
'use strict';
/* тема панели и структура меню (выполняется до инициализации app.html) */
try{
  const lk=document.createElement('link');lk.rel='stylesheet';lk.href='theme.css?v=1';document.head.append(lk);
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
const NAME=/^[a-z0-9_а-яё]{1,25}$/,MAXC=50;
const TPL=[
  {name:'discord',response:'Наш Discord: https://discord.gg/...'},
  {name:'tg',response:'Telegram канала: https://t.me/...'},
  {name:'lurk',response:'{user} уходит в лёрк, приятного просмотра!'},
  {name:'donate',response:'Поддержать стрим: https://...'}];
const B={state:'idle',channel:'',enabled:false,cmds:[],open:false,editId:null,draft:null,busy:false,q:''};
const blank=()=>({name:'',response:'',permission:'all',cooldown:5});
const refresh=()=>{if(location.hash==='#bot')P().route(true)};
const $id=id=>document.getElementById(id);

const SV={
  bot:'<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13h.01M15 13h.01M9 17h6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z"/>'};
const ico=(n,s)=>'<svg viewBox="0 0 24 24" width="'+(s||16)+'" height="'+(s||16)+'" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+SV[n]+'</svg>';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(cls,txt,act,id,ic)=>{const b=el('button',cls);b.type='button';b.dataset.bot=act;if(id)b.dataset.id=id;if(ic)b.innerHTML=ico(ic);if(txt)b.append(txt);return b};
const sw=(on,act,id,label,small,dis)=>{const b=el('button','bt-sw'+(small?' sm':''));b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-checked',on);b.setAttribute('aria-label',label);b.dataset.bot=act;if(id)b.dataset.id=id;if(dis)b.disabled=true;return b};
const errMsg=async e=>{try{if(e&&e.context&&e.context.json){const j=await e.context.json();if(j&&j.error)return j.error}}catch(x){}return null};

function css(){
  if($id('bt-css'))return;
  const s=el('style');s.id='bt-css';
  s.textContent=`
.bt-st{display:flex;align-items:center;gap:16px;padding:20px 24px;border:1px solid var(--ln);border-radius:20px;background:rgba(255,255,255,.04);animation:up var(--d-base) var(--e) backwards}
.bt-ic{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:14px;background:rgba(223,57,57,.16);color:var(--act)}
.bt-st .tx{flex:1;min-width:0}.bt-st b{display:block;font-size:16px;line-height:22px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-s{display:flex;align-items:center;gap:8px;margin-top:2px;color:var(--t2)}
.bt-dot{flex:none;width:8px;height:8px;border-radius:50%;background:var(--t3);transition:background-color var(--d-base) var(--e),box-shadow var(--d-base) var(--e)}
.bt-st.on .bt-dot{background:#3ecf6e;box-shadow:0 0 0 4px rgba(62,207,110,.18)}
.bt-sw{position:relative;flex:none;width:48px;height:28px;padding:0;border:0;border-radius:14px;background:#3a3a3e;transition:background-color var(--d-base) var(--e)}
.bt-sw::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform var(--d-base) var(--e)}
.bt-sw[aria-checked=true]{background:var(--ac)}.bt-sw[aria-checked=true]::after{transform:translateX(20px)}
.bt-sw.sm{width:40px;height:24px;border-radius:12px}.bt-sw.sm::after{width:18px;height:18px}.bt-sw.sm[aria-checked=true]::after{transform:translateX(16px)}
.bt-sw[disabled]{opacity:.5;cursor:default}
.bt-hd{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:32px 0 12px}.bt-hd h3{margin:0}.bt-hd .sp{flex:1}
.bt-qw{position:relative;color:var(--t3)}.bt-qw svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);pointer-events:none}.bt-qw .bt-in{padding-left:36px;width:220px}
.bt-fm{display:flex;flex-direction:column;gap:16px;margin-bottom:16px;padding:20px;border:1px solid var(--ln2);border-radius:20px;background:rgba(255,255,255,.05);animation:up var(--d-base) var(--e) backwards}
.bt-fm h4{margin:0;font:600 16px/24px Manrope,sans-serif}
.bt-f>span{display:flex;justify-content:space-between;margin-bottom:6px;font-size:12px;font-weight:500;color:var(--t3)}
.bt-in{display:block;width:100%;padding:10px 14px;border:1px solid var(--ln2);border-radius:12px;background:var(--s2);color:var(--t1);font:inherit;outline:0;resize:vertical;transition:border-color var(--d-fast) var(--e)}.bt-in:focus{border-color:var(--act)}
.bt-pre{display:flex;align-items:center;border:1px solid var(--ln2);border-radius:12px;background:var(--s2);transition:border-color var(--d-fast) var(--e)}.bt-pre:focus-within{border-color:var(--act)}
.bt-pre i{padding-left:14px;font:500 14px 'JetBrains Mono',ui-monospace,monospace;font-style:normal;color:var(--t3)}.bt-pre .bt-in{border:0;background:none;padding-left:4px}
.bt-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.bt-chip{padding:5px 12px;border:1px solid var(--ln);border-radius:999px;background:rgba(255,255,255,.04);color:var(--t2);font-size:13px;line-height:18px;transition:background-color var(--d-fast) var(--e),color var(--d-fast) var(--e),transform var(--d-fast) var(--e)}.bt-chip:hover{background:rgba(255,255,255,.09);color:var(--t1)}.bt-chip:active{transform:scale(.96)}
.bt-seg{display:flex;flex-wrap:wrap;gap:4px;width:fit-content;max-width:100%;padding:4px;border-radius:12px;background:var(--s2)}
.bt-seg button{padding:6px 12px;border:0;border-radius:9px;background:none;color:var(--t2);font-weight:500;transition:background-color var(--d-fast) var(--e),color var(--d-fast) var(--e)}.bt-seg button[aria-pressed=true]{background:rgba(255,255,255,.12);color:var(--t1)}
.bt-cd{width:96px}
.bt-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.bt-c{display:flex;flex-direction:column;gap:10px;padding:16px;border:1px solid var(--ln);border-radius:20px;background:rgba(255,255,255,.04);animation:up var(--d-base) var(--e) backwards;animation-delay:calc(var(--i,0)*var(--stg));transition:border-color var(--d-base) var(--e),opacity var(--d-base) var(--e)}.bt-c:hover{border-color:var(--ln2)}.bt-c.off{opacity:.6}
.bt-ct{display:flex;align-items:center;gap:6px}.bt-ct b{flex:1;min-width:0;font:600 15px/22px 'JetBrains Mono',ui-monospace,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-r{margin:0;color:var(--t2);word-break:break-word;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.bt-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}.bt-tags span{padding:2px 8px;border-radius:6px;background:rgba(255,255,255,.08);color:var(--t2);font-size:12px;line-height:16px}
.bt-em{display:flex;flex-direction:column;align-items:center;gap:8px;padding:32px 24px;border:1px dashed var(--ln2);border-radius:20px;color:var(--t2);text-align:center;grid-column:1/-1}.bt-em .bt-ic{margin-bottom:4px}
@media(max-width:560px){.bt-st{flex-wrap:wrap}.bt-qw .bt-in{width:100%}.bt-qw{flex:1 1 100%}.bt-list{grid-template-columns:1fr}}`;
  document.head.append(s);
}

async function load(){
  const {sb,tmo}=P();B.state='loading';
  try{
    const w=await tmo(sb.functions.invoke('twitch-bot',{body:{action:'whoami'}}),15000);
    if(w.error||!w.data||!w.data.channel)throw w.error||new Error('whoami');
    B.channel=w.data.channel;
    const [a,b]=await tmo(Promise.all([
      sb.from('bot_settings').select('enabled').eq('channel',B.channel).maybeSingle(),
      sb.from('bot_commands').select('*').eq('channel',B.channel).order('name')]),12000);
    if(a.error)throw a.error;if(b.error)throw b.error;
    B.enabled=!!(a.data&&a.data.enabled);B.cmds=b.data||[];B.state='ok';
  }catch(e){B.state='err'}
  refresh();
}

async function toggle(){
  if(B.busy)return;B.busy=true;refresh();
  const {sb,toast}=P(),want=!B.enabled;
  try{
    const r=await P().tmo(sb.functions.invoke('twitch-bot',{body:{action:want?'enable':'disable',channel:B.channel}}),20000);
    if(r.data&&r.data.code==='need_perm'){
      B.busy=false;refresh();
      const go=await P().modal.confirm({title:'Боту нужны права на канале',text:'Нажмите «Выдать права» и подтвердите доступ в Twitch (войдите под аккаунтом своего канала). Вернувшись в панель, включите бота ещё раз. Либо просто добавьте бота в модераторы: /mod ник_бота',confirm:'Выдать права',cancel:'Позже'});
      if(go&&r.data.auth_url)window.open(r.data.auth_url,'_blank','noopener');
      return;
    }
    if(r.error||!r.data||!r.data.ok)throw r.error||new Error(r.data&&r.data.error);
    B.enabled=want;toast(want?'Бот включён':'Бот выключен');
  }catch(e){toast((await errMsg(e))||(e&&e.message&&e.message!=='timeout'?e.message:null)||'Не удалось переключить бота. Попробуйте ещё раз.')}
  B.busy=false;refresh();
}

async function save(){
  if(B.busy||!B.draft)return;
  const {sb,toast}=P(),d=B.draft,e=B.editId?B.cmds.find(c=>c.id===B.editId):null;
  const name=e?e.name:String(d.name).trim().toLowerCase().replace(/^!/,'');
  const response=String(d.response).trim(),perm=d.permission,cd=Math.round(Number(d.cooldown));
  if(!NAME.test(name)){toast('Имя команды: до 25 символов, буквы, цифры и «_»');return}
  if(!response||response.length>400){toast('Ответ: от 1 до 400 символов');return}
  if(!PERM[perm]){toast('Выберите, кому доступна команда');return}
  if(!(cd>=0&&cd<=3600)){toast('Кулдаун: от 0 до 3600 секунд');return}
  if(!e&&B.cmds.length>=MAXC){toast('Максимум '+MAXC+' команд');return}
  B.busy=true;
  try{
    const row={response,permission:perm,cooldown:cd};
    const r=e?await sb.from('bot_commands').update(row).eq('id',e.id).select().single()
             :await sb.from('bot_commands').insert({...row,channel:B.channel,name}).select().single();
    if(r.error){toast(r.error.code==='23505'?'Такая команда уже есть':'Не удалось сохранить команду');return}
    if(e)B.cmds=B.cmds.map(c=>c.id===e.id?r.data:c);
    else{B.cmds.push(r.data);B.cmds.sort((a,b)=>a.name.localeCompare(b.name))}
    B.open=false;B.editId=null;B.draft=null;toast('Команда сохранена');
  }catch(x){toast('Нет соединения. Команда не сохранена.')}
  finally{B.busy=false;refresh()}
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

function fill(w){
  const q=B.q.trim().toLowerCase();
  const items=B.cmds.filter(c=>!q||c.name.includes(q)||c.response.toLowerCase().includes(q));
  w.replaceChildren();
  if(!B.cmds.length){
    const e=el('div','bt-em'),ic=el('span','bt-ic');ic.innerHTML=ico('chat',22);
    e.append(ic,el('b',0,'Команд пока нет'),el('span',0,'Создайте первую команду или начните с шаблона.'),btn('bp','Новая команда','new',0,'plus'));
    w.append(e);return;
  }
  if(!items.length){w.append(el('div','bt-em',"Ничего не найдено"));return}
  items.forEach((c,i)=>{
    const card=el('div','bt-c'+(c.enabled?'':' off'));card.style.setProperty('--i',Math.min(i,8));
    const top=el('div','bt-ct');
    const e=btn('ib','','edit',c.id,'edit'),d=btn('ib','','del',c.id,'trash');
    e.title=e.ariaLabel='Изменить !'+c.name;d.title=d.ariaLabel='Удалить !'+c.name;
    top.append(el('b',0,'!'+c.name),e,d,sw(c.enabled,'cmd',c.id,(c.enabled?'Выключить':'Включить')+' !'+c.name,true));
    const tags=el('div','bt-tags');
    tags.append(el('span',0,PERM[c.permission]||c.permission),el('span',0,'Кулдаун '+c.cooldown+' с'));
    if(!c.enabled)tags.append(el('span',0,'Выключена'));
    card.append(top,el('p','bt-r',c.response),tags);w.append(card);
  });
}

function form(){
  const d=B.draft,e=B.editId?B.cmds.find(c=>c.id===B.editId):null;
  const c=el('section','bt-fm');c.append(el('h4',0,e?'Изменить !'+e.name:'Новая команда'));
  if(!e){
    const r=el('div','bt-row');r.append(el('small',0,'Шаблоны:'));
    TPL.forEach((t,i)=>r.append(btn('bt-chip','!'+t.name,'tpl',String(i))));
    c.append(r);
  }
  const fn=el('label','bt-f');fn.append(el('span',0,'Команда'));
  const pw=el('div','bt-pre');pw.append(el('i',0,'!'));
  const n=el('input','bt-in');n.id='botN';n.dataset.bd='name';n.maxLength=25;n.placeholder='discord';n.value=d.name;n.autocomplete='off';n.spellcheck=false;n.disabled=!!e;
  pw.append(n);fn.append(pw);

  const fr=el('label','bt-f'),sp=el('span');sp.append(el('em',0,'Ответ бота'));
  const cn=el('em',0,String(d.response.length)+'/400');cn.id='botCnt';cn.style.fontStyle='normal';sp.append(cn);fr.append(sp);
  const ta=el('textarea','bt-in');ta.id='botR';ta.dataset.bd='response';ta.rows=3;ta.maxLength=400;ta.placeholder='Привет, {user}!';ta.value=d.response;fr.append(ta);
  const vr=el('div','bt-row');vr.style.marginTop='8px';vr.append(el('small',0,'Вставить:'));
  const v=btn('bt-chip','{user}','var');v.dataset.v='{user}';vr.append(v);fr.append(vr);

  const fp=el('div','bt-f');fp.append(el('span',0,'Кто может использовать'));
  const sg=el('div','bt-seg');
  Object.keys(PERM).forEach(k=>{const b=btn('',PERM[k],'perm');b.dataset.v=k;b.setAttribute('aria-pressed',d.permission===k);sg.append(b)});
  fp.append(sg);

  const fc=el('div','bt-f');fc.append(el('span',0,'Кулдаун, секунд'));
  const cr=el('div','bt-row');
  const ci=el('input','bt-in bt-cd');ci.id='botC';ci.type='number';ci.min=0;ci.max=3600;ci.dataset.bd='cooldown';ci.value=d.cooldown;
  cr.append(ci);[0,5,30,60,300].forEach(s=>{const b=btn('bt-chip',s+' с','cd');b.dataset.v=String(s);cr.append(b)});
  fc.append(cr);

  const act=el('div','bt-row');act.append(btn('bp',B.busy?'Сохраняем…':'Сохранить','save'),btn('bs','Отмена','cancel'));
  c.append(fn,fr,fp,fc,act);return c;
}

function page(f){
  css();
  f.append(el('h1',0,'Чат-бот'));
  if(B.state==='idle')load();
  if(B.state==='idle'||B.state==='loading'){
    const a=el('div','sk');a.style.height='88px';a.style.borderRadius='20px';f.append(a);return}
  if(B.state==='err'){
    const bx=el('div','stb'),ic=el('span','ic');ic.innerHTML=ico('bot',22);
    bx.append(ic,el('h2',0,'Не удалось загрузить бота'),el('p',0,'Проверьте интернет и что выполнен supabase/bot.sql, а функция twitch-bot задеплоена.'));
    const r=el('div','rw');r.append(btn('bp','Повторить','retry'));bx.append(r);f.append(bx);return}

  const st=el('section','bt-st'+(B.enabled?' on':'')),ic=el('span','bt-ic'),tx=el('div','tx');ic.innerHTML=ico('bot',22);
  const s=el('div','bt-s');s.append(el('span','bt-dot'),el('span',0,B.busy?'Подождите…':B.enabled?'Включён · отвечает на команды в чате':'Выключен'));
  tx.append(el('b',0,'Бот на канале '+B.channel),s);
  if(!B.enabled&&!B.busy)tx.append(el('small',0,'При включении проверим права бота на канале'));
  st.append(ic,tx,sw(B.enabled,'toggle',0,B.enabled?'Выключить бота':'Включить бота',false,B.busy));f.append(st);

  const hd=el('div','bt-hd');hd.append(el('h3','sh','Команды'),el('span','cnt',B.cmds.length+' из '+MAXC),el('span','sp'));
  if(B.cmds.length>4){
    const qw=el('div','bt-qw');qw.innerHTML=ico('search');
    const qi=el('input','bt-in');qi.id='botQ';qi.placeholder='Поиск';qi.value=B.q;qi.autocomplete='off';qw.append(qi);hd.append(qw);
  }
  if(!B.open)hd.append(btn('bp','Новая команда','new',0,'plus'));
  f.append(hd);
  if(B.open&&B.draft)f.append(form());
  const w=el('div','bt-list');w.id='botList';fill(w);f.append(w);
}

document.addEventListener('input',e=>{
  const t=e.target;if(!t||!t.closest||!t.closest('#pg'))return;
  if(t.id==='botQ'){B.q=t.value;const w=$id('botList');if(w)fill(w);return}
  const k=t.dataset&&t.dataset.bd;if(!k||!B.draft)return;
  B.draft[k]=t.value;
  if(k==='response'){const c=$id('botCnt');if(c)c.textContent=t.value.length+'/400'}
});

document.addEventListener('click',e=>{
  const t=e.target.closest('[data-bot]');if(!t||!t.closest('#pg'))return;
  const a=t.dataset.bot,id=t.dataset.id,v=t.dataset.v;
  switch(a){
    case'toggle':toggle();break;
    case'save':save();break;
    case'retry':B.state='idle';refresh();break;
    case'del':del(id);break;
    case'cmd':cmdToggle(id);break;
    case'new':B.open=true;B.editId=null;B.draft=blank();refresh();setTimeout(()=>{const i=$id('botN');if(i)i.focus()},30);break;
    case'cancel':B.open=false;B.editId=null;B.draft=null;refresh();break;
    case'edit':{const c=B.cmds.find(x=>x.id===id);if(!c)break;B.open=true;B.editId=id;B.draft={name:c.name,response:c.response,permission:c.permission,cooldown:c.cooldown};refresh();
      const m=$id('mn');if(m&&m.scrollTo)m.scrollTo({top:0,behavior:'smooth'});break}
    case'tpl':{const tp=TPL[Number(id)];if(!tp||!B.draft)break;B.draft.name=tp.name;B.draft.response=tp.response;refresh();break}
    case'perm':{if(!B.draft||!PERM[v])break;B.draft.permission=v;document.querySelectorAll('[data-bot="perm"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));break}
    case'cd':{if(!B.draft)break;B.draft.cooldown=v;const i=$id('botC');if(i)i.value=v;break}
    case'var':{const ta=$id('botR');if(!ta||!B.draft)break;
      const s=ta.selectionStart==null?ta.value.length:ta.selectionStart,en=ta.selectionEnd==null?s:ta.selectionEnd;
      ta.value=(ta.value.slice(0,s)+v+ta.value.slice(en)).slice(0,400);ta.focus();const p=Math.min(s+v.length,ta.value.length);ta.setSelectionRange(p,p);
      B.draft.response=ta.value;const c=$id('botCnt');if(c)c.textContent=ta.value.length+'/400';break}
  }
});
window.PanelBot={page};
})();
