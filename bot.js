/* Страница «Чат-бот» для app.html. Подключается через <script defer src="bot.js"></script>
   и использует window.PANEL, который отдаёт app.html. */
(function(){
'use strict';
const P=()=>window.PANEL;
const B={state:'idle',channel:'',enabled:false,cmds:[],edit:null,busy:false};
const PERM={all:'Все',sub:'Подписчики',vip:'VIP',mod:'Модераторы',broadcaster:'Только стример'};
const NAME=/^[a-z0-9_а-яё]{1,25}$/,MAXC=50;
const refresh=()=>{if(location.hash==='#bot')P().route(true)};
const btn=(cls,txt,act,id)=>{const b=P().mk('button',cls,txt);b.type='button';b.dataset.bot=act;if(id)b.dataset.id=id;return b};
const errMsg=async e=>{try{if(e&&e.context&&e.context.json){const j=await e.context.json();if(j&&j.error)return j.error}}catch(x){}return null};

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

async function toggle(t){
  if(B.busy)return;B.busy=true;t.disabled=true;
  const {sb,toast}=P(),want=!B.enabled;
  try{
    const r=await P().tmo(sb.functions.invoke('twitch-bot',{body:{action:want?'enable':'disable',channel:B.channel}}),20000);
    if(r.data&&r.data.code==='need_perm'){
      B.busy=false;refresh();
      const go=await P().modal.confirm({title:'Боту нужны права на канале',text:'Нажмите «Выдать права» и подтвердите доступ в Twitch (войдите под аккаунтом своего канала). Вернувшись в панель, включите бота ещё раз. Либо просто добавьте бота в модераторы: /mod ник_бота'+(r.data.detail?' Ответ Twitch: '+String(r.data.detail).slice(0,200):''),confirm:'Выдать права',cancel:'Позже'});
      if(go&&r.data.auth_url)window.open(r.data.auth_url,'_blank','noopener');
      return;
    }
    if(r.error||!r.data||!r.data.ok)throw r.error||new Error(r.data&&r.data.error);
    B.enabled=want;toast(want?'Бот включён':'Бот выключен');
  }catch(e){toast((await errMsg(e))||(e&&e.message&&e.message!=='timeout'?e.message:null)||'Не удалось переключить бота. Попробуйте ещё раз.')}
  B.busy=false;refresh();
}

async function save(){
  if(B.busy)return;
  const {sb,toast}=P(),g=id=>document.getElementById(id),e=B.edit;
  if(!g('botR'))return;
  const name=e?e.name:g('botN').value.trim().toLowerCase().replace(/^!/,'');
  const response=g('botR').value.trim(),perm=g('botP').value,cd=Math.round(Number(g('botC').value));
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
    B.edit=null;toast('Команда сохранена');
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
    B.cmds=B.cmds.filter(x=>x.id!==id);if(B.edit&&B.edit.id===id)B.edit=null;P().toast('Команда удалена');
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

function page(f){
  const {mk}=P();
  f.append(mk('h1',0,'Чат-бот'));
  if(B.state==='idle')load();
  if(B.state==='idle'||B.state==='loading'){f.append(mk('p','sub','Загрузка…'));return}
  if(B.state==='err'){
    const r=mk('div','rw');r.append(btn('bp','Повторить','retry'));
    f.append(mk('p','sub','Не удалось загрузить настройки бота. Проверьте, что выполнен supabase/bot.sql.'),r);return}

  const hd=mk('section','card c2');hd.style.minHeight='0';
  hd.append(mk('h2',0,B.channel),mk('p',0,B.enabled?'Бот включён и отвечает на команды в чате.':'Бот выключен.'));
  const r=mk('div','rw');r.append(btn(B.enabled?'bs':'bp',B.enabled?'Выключить бота':'Включить бота','toggle'));hd.append(r);
  if(!B.enabled)hd.append(mk('p','sub','При включении проверим права бота на канале. Если их нет, предложим выдать доступ в один клик.'));
  f.append(hd);

  const e=B.edit;
  f.append(mk('h3','sh',e?'Изменить !'+e.name:'Новая команда'));
  const fm=mk('section','card');fm.style.cssText='min-height:0;gap:0';
  const inp=(id,ph,val,type)=>{const i=mk('input','fld');i.id=id;i.type=type||'text';i.placeholder=ph;i.value=val;i.autocomplete='off';i.style.marginTop='8px';return i};
  const n=inp('botN','Команда без «!», например: discord',e?e.name:'');n.maxLength=25;n.disabled=!!e;
  const rs=inp('botR','Ответ бота. {user} заменится на ник написавшего',e?e.response:'');rs.maxLength=400;
  const sel=mk('select','fld');sel.id='botP';sel.style.marginTop='8px';
  Object.keys(PERM).forEach(k=>{const o=mk('option',0,'Кто может: '+PERM[k]);o.value=k;if((e?e.permission:'all')===k)o.selected=true;sel.append(o)});
  const cd=inp('botC','Кулдаун, секунд',e?String(e.cooldown):'5','number');cd.min=0;cd.max=3600;
  const row=mk('div','rw');row.append(btn('bp','Сохранить','save'));if(e)row.append(btn('bs','Отмена','cancel'));
  fm.append(n,rs,sel,cd,row);f.append(fm);

  const h=mk('h3','sh','Команды');h.append(mk('span','cnt',B.cmds.length+' из '+MAXC));f.append(h);
  if(!B.cmds.length)f.append(mk('p','sub','Команд пока нет. Добавьте первую выше.'));
  B.cmds.forEach((c,i)=>{
    const w=mk('div','lr'),t=mk('div','tx');w.style.setProperty('--i',Math.min(i,8));
    t.append(mk('b',0,'!'+c.name),mk('small',0,c.response),mk('small',0,PERM[c.permission]+' · кулдаун '+c.cooldown+' с'+(c.enabled?'':' · выключена')));
    w.append(t,btn('bs',c.enabled?'Выключить':'Включить','cmd',c.id),btn('bs','Изменить','edit',c.id),btn('bs','Удалить','del',c.id));
    f.append(w);
  });
}

document.addEventListener('click',e=>{
  const t=e.target.closest('[data-bot]');if(!t||!t.closest('#pg'))return;
  const a=t.dataset.bot,id=t.dataset.id;
  if(a==='toggle')toggle(t);else if(a==='save')save();
  else if(a==='cancel'){B.edit=null;refresh()}
  else if(a==='edit'){B.edit=B.cmds.find(c=>c.id===id)||null;refresh()}
  else if(a==='del')del(id);else if(a==='cmd')cmdToggle(id);
  else if(a==='retry'){B.state='idle';refresh()}
});
window.PanelBot={page};
})();
