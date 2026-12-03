/* ══════════════════════════════════════
   TELEGRAPH — Real Telegram Client (APK)
══════════════════════════════════════ */

// ⚠️ آدرس سرورت رو اینجا بذار (بعد از دیپلوی Railway)
const API_BASE = 'https://YOUR-RAILWAY-URL.railway.app';

const S = {
  session: null, user: null, dialogs: [], messages: {},
  activeChat: null, replyTo: null, filter: 'all',
  dark: false, proxy: { enabled: false, list: [] },
  pollTimer: null, lastMsgIds: {},
};

const $ = id => document.getElementById(id);
const q = s => document.querySelector(s);
const qAll = s => document.querySelectorAll(s);
const COLORS = ['#E53935','#D81B60','#8E24AA','#5E35B1','#1E88E5','#039BE5','#00ACC1','#00897B','#43A047','#7CB342','#FB8C00','#F4511E'];

function aColor(n=''){let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))&0xffff;return COLORS[h%COLORS.length]}
function initials(n=''){return n.trim().split(/\s+/).map(w=>w[0]).join('').toUpperCase().slice(0,2)||'?'}
function fmtTime(ts){return new Date(ts*1000).toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit',hour12:false})}
function fmtDate(ts){
  if(!ts) return '';
  const now=new Date(),d=new Date(ts*1000),diff=now-d;
  if(diff<60000) return 'now';
  if(diff<3600000) return Math.floor(diff/60000)+'m';
  if(diff<86400000) return fmtTime(ts);
  if(diff<604800000) return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()];
  return d.toLocaleDateString('en',{day:'numeric',month:'short'});
}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>')}

function toast(msg,dur=2500){
  let t=q('.toast');
  if(!t){t=document.createElement('div');t.className='toast';document.body.appendChild(t);}
  t.textContent=msg;t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),dur);
}

async function api(endpoint,body){
  try{
    const r=await fetch(API_BASE+'/api/'+endpoint,{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({sessionString:S.session,...body})
    });
    return await r.json();
  }catch(e){return{error:e.message};}
}

/* ════════════════════════════════
   BUILD UI
════════════════════════════════ */
function buildApp(){
  document.body.innerHTML=`
    <div class="loading-screen" id="loadingScreen">
      <div class="ls-logo">✈️</div>
      <div class="ls-title">Telegraph</div>
      <div class="spin2"></div>
      <div class="ls-sub" id="loadTxt">در حال اتصال به تلگرام...</div>
    </div>

    <div id="appWrap" class="hidden">
      <aside class="sb" id="sb">
        <div class="sb-hdr">
          <button class="ib" id="menuBtn">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/></svg>
          </button>
          <div class="sb-search">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="var(--text3)"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
            <input type="text" id="searchIn" placeholder="Search"/>
          </div>
        </div>
        <div class="filters" id="filters">
          <button class="pill on" data-f="all">All</button>
          <button class="pill" data-f="unread">Unread</button>
          <button class="pill" data-f="user">Personal</button>
          <button class="pill" data-f="group">Groups</button>
          <button class="pill" data-f="channel">Channels</button>
          <button class="pill" data-f="bot">Bots</button>
        </div>
        <div class="chat-list" id="chatList"><div style="padding:20px;text-align:center;color:var(--text3)">در حال بارگذاری...</div></div>
        <nav class="sb-nav">
          <button class="sb-nav-btn on" data-nav="chats">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>Chats
          </button>
          <button class="sb-nav-btn" id="settingsNavBtn">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>Settings
          </button>
        </nav>
      </aside>

      <main class="ca" id="ca">
        <div class="empty-st" id="emptySt">
          <div class="eico">✈️</div>
          <h3>Telegraph</h3>
          <p>یک چت انتخاب کن</p>
        </div>
        <div class="chat-view" id="chatView">
          <div class="ch">
            <button class="ib mob-back" id="backBtn">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
            </button>
            <div class="ch-av" id="chAv"></div>
            <div class="ch-info">
              <div class="ch-name" id="chName">...</div>
              <div class="ch-sub" id="chSub">...</div>
            </div>
            <div class="ch-acts">
              <button class="ib" id="chatInfoBtn">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
              </button>
            </div>
          </div>
          <div class="msgs" id="msgs"></div>
          <div class="rp-preview hidden" id="rpPrev">
            <div class="rp-bar"></div>
            <div class="rp-info">
              <div class="rp-name" id="rpName"></div>
              <div class="rp-text" id="rpTxt"></div>
            </div>
            <button class="rp-cls" id="rpCls">✕</button>
          </div>
          <div class="inp-bar">
            <button class="ib" id="emojiBtn">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>
            </button>
            <textarea id="msgInp" class="msg-inp" rows="1" placeholder="پیام بنویس..."></textarea>
            <button class="send-btn" id="sendBtn">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
            </button>
          </div>
        </div>
      </main>

      <div class="rp" id="rp">
        <div class="rp-hdr">
          <button class="ib" id="rpClose"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
          <h3 id="rpTitle">Info</h3>
        </div>
        <div class="rp-body" id="rpBody"></div>
      </div>
    </div>

    <div class="ctx hidden" id="ctx"></div>
    <div class="toast"></div>
    <div id="overlay" style="display:none;position:fixed;inset:0;z-index:49" onclick="closeAll()"></div>`;

  bindEvents();
}

async function initApp(){
  buildApp();
  $('loadTxt').textContent='در حال بارگذاری چت‌ها...';
  const res=await api('dialogs',{limit:50});
  if(res.error){
    toast('⚠️ خطا: '+res.error);
    $('chatList').innerHTML=`<div style="padding:20px;text-align:center;color:var(--red);font-size:13px">خطا در اتصال به سرور.<br/>مطمئن شو سرور Railway در حال اجراست.</div>`;
  }else{
    S.dialogs=res.dialogs||[];
    renderDialogs();
  }
  $('loadingScreen').style.display='none';
  $('appWrap').classList.remove('hidden');
  startPolling();
}

function renderDialogs(filter='all',search=''){
  const list=$('chatList');
  let chats=[...S.dialogs];
  if(search) chats=chats.filter(c=>c.name.toLowerCase().includes(search.toLowerCase()));
  if(filter==='unread') chats=chats.filter(c=>c.unreadCount>0);
  if(['user','group','channel','bot'].includes(filter)) chats=chats.filter(c=>c.type===filter);
  chats.sort((a,b)=>(b.pinned-a.pinned)||(b.date-a.date));
  if(!chats.length){list.innerHTML='<div style="padding:24px;text-align:center;color:var(--text3);font-size:13px">چتی پیدا نشد</div>';return;}
  list.innerHTML=chats.map(ch=>{
    const col=aColor(ch.name),av=initials(ch.name);
    const typeIco=ch.type==='channel'?'📢 ':ch.type==='group'?'👥 ':ch.type==='bot'?'🤖 ':'';
    const badge=ch.unreadCount?`<span class="badge">${ch.unreadCount>99?'99+':ch.unreadCount}</span>`:'';
    return `<div class="ci${S.activeChat===ch.id?' active':''}" data-id="${ch.id}" onclick="openChat('${ch.id}')" oncontextmenu="chatCtx(event,'${ch.id}')">
      <div class="ci-av" style="background:${col}">${av}</div>
      <div class="ci-body">
        <div class="ci-top"><span class="ci-name">${typeIco}${esc(ch.name)}</span><span class="ci-time">${fmtDate(ch.date)}</span></div>
        <div class="ci-bot"><span class="ci-prev">${esc(ch.message||'')}</span>${badge}</div>
      </div></div>`;
  }).join('');
}

async function openChat(chatId){
  S.activeChat=chatId;
  const chat=S.dialogs.find(c=>c.id===chatId);
  if(!chat) return;
  chat.unreadCount=0;
  renderDialogs(S.filter,$('searchIn').value);
  const col=aColor(chat.name);
  $('chAv').style.background=col;
  $('chAv').textContent=initials(chat.name);
  $('chName').textContent=chat.name;
  $('chSub').textContent=chat.type==='channel'?'channel':chat.type==='group'?'group':chat.type==='bot'?'bot':'last seen recently';
  $('emptySt').style.display='none';
  $('chatView').classList.add('open');
  $('ca').classList.add('slide-in');
  $('sb').classList.add('slide-out');
  $('msgs').innerHTML='<div class="msg-loading"><div class="spin2"></div> در حال بارگذاری...</div>';
  const res=await api('messages',{chatId,limit:50});
  if(res.error){$('msgs').innerHTML=`<div class="msg-loading" style="color:var(--red)">خطا: ${res.error}</div>`;return;}
  S.messages[chatId]=res.messages||[];
  if(res.messages?.length) S.lastMsgIds[chatId]=res.messages[res.messages.length-1].id;
  renderMessages(chatId);
  $('msgInp').focus();
}

function renderMessages(chatId){
  const area=$('msgs');
  const msgs=S.messages[chatId]||[];
  if(!msgs.length){area.innerHTML='<div class="msg-loading" style="color:var(--text3)">هنوز پیامی وجود ندارد</div>';return;}
  const chat=S.dialogs.find(c=>c.id===chatId);
  const isGroup=chat&&(chat.type==='group'||chat.type==='channel');
  area.innerHTML='<div class="date-sep"><span>پیام‌های اخیر</span></div>';
  msgs.forEach(m=>appendMsg(m,isGroup,false));
  area.scrollTop=area.scrollHeight;
}

function appendMsg(msg,isGroup,scroll=true){
  const area=$('msgs');
  const row=document.createElement('div');
  row.className='msg-row '+(msg.out?'out':'in');
  row.dataset.id=msg.id;
  let avHtml='',senderHtml='';
  if(!msg.out&&isGroup&&msg.senderName){
    const c=aColor(msg.senderName);
    avHtml=`<div class="msg-av" style="background:${c}">${initials(msg.senderName)}</div>`;
    senderHtml=`<div class="msg-sender" style="color:${c}">${esc(msg.senderName)}</div>`;
  }
  const tick=msg.out?'<span class="tick">✓✓</span>':'';
  row.innerHTML=`${avHtml}<div class="bubble">${senderHtml}<div>${esc(msg.text)}</div><div class="bubble-meta"><span class="btime">${fmtTime(msg.date)}</span>${tick}</div></div>`;
  row.addEventListener('contextmenu',e=>msgCtx(e,msg));
  area.appendChild(row);
  if(scroll) area.scrollTop=area.scrollHeight;
}

async function sendMsg(){
  const inp=$('msgInp');
  const text=inp.value.trim();
  if(!text||!S.activeChat) return;
  inp.value='';inp.style.height='auto';
  cancelReply();
  const tmpMsg={id:Date.now(),text,date:Math.floor(Date.now()/1000),out:true};
  if(!S.messages[S.activeChat]) S.messages[S.activeChat]=[];
  S.messages[S.activeChat].push(tmpMsg);
  const chat=S.dialogs.find(c=>c.id===S.activeChat);
  const isGroup=chat&&(chat.type==='group'||chat.type==='channel');
  appendMsg(tmpMsg,isGroup);
  const res=await api('send',{chatId:S.activeChat,text,replyToId:S.replyTo?.id||null});
  if(res.error) toast('⚠️ خطا در ارسال: '+res.error);
  else{if(chat){chat.message=text;chat.date=Math.floor(Date.now()/1000);}renderDialogs(S.filter,$('searchIn').value);}
}

function startPolling(){
  if(S.pollTimer) clearInterval(S.pollTimer);
  S.pollTimer=setInterval(async()=>{
    if(!S.activeChat) return;
    try{
      const res=await api('messages',{chatId:S.activeChat,limit:5});
      if(res.error||!res.messages?.length) return;
      const lastId=S.lastMsgIds[S.activeChat]||0;
      const newMsgs=res.messages.filter(m=>m.id>lastId);
      if(newMsgs.length){
        const chat=S.dialogs.find(c=>c.id===S.activeChat);
        const isGroup=chat&&(chat.type==='group'||chat.type==='channel');
        newMsgs.forEach(m=>{S.messages[S.activeChat].push(m);appendMsg(m,isGroup);});
        S.lastMsgIds[S.activeChat]=newMsgs[newMsgs.length-1].id;
      }
    }catch(e){}
  },3000);
}

function setReply(msg){S.replyTo=msg;$('rpName').textContent=msg.out?(S.user?.firstName||'You'):msg.senderName||'User';$('rpTxt').textContent=msg.text.slice(0,80);$('rpPrev').classList.remove('hidden');$('msgInp').focus();}
function cancelReply(){S.replyTo=null;$('rpPrev').classList.add('hidden');}

function msgCtx(e,msg){
  e.preventDefault();
  const ctx=$('ctx');
  ctx.innerHTML=`
    <button class="ctx-item" onclick="setReply(${JSON.stringify(msg).replace(/</g,'\\u003c')});closeAll()">↩️ Reply</button>
    <button class="ctx-item" onclick="navigator.clipboard.writeText(${JSON.stringify(msg.text)});toast('📋 کپی شد');closeAll()">📋 Copy</button>
    <button class="ctx-item danger" onclick="delMsg(${msg.id});closeAll()">🗑️ Delete</button>`;
  ctx.classList.remove('hidden');
  const x=Math.min(e.clientX,window.innerWidth-180),y=Math.min(e.clientY,window.innerHeight-160);
  ctx.style.left=x+'px';ctx.style.top=y+'px';
  $('overlay').style.display='block';
}

function chatCtx(e,chatId){
  e.preventDefault();
  const c=S.dialogs.find(x=>x.id===chatId);if(!c) return;
  const ctx=$('ctx');
  ctx.innerHTML=`<button class="ctx-item" onclick="toast('✅ خوانده شد');closeAll()">✅ Mark as Read</button>`;
  ctx.classList.remove('hidden');
  ctx.style.left=Math.min(e.clientX,window.innerWidth-180)+'px';ctx.style.top=Math.min(e.clientY,window.innerHeight-100)+'px';
  $('overlay').style.display='block';
}

function delMsg(id){if(!S.activeChat) return;S.messages[S.activeChat]=S.messages[S.activeChat].filter(m=>m.id!==id);const el=q(`.msg-row[data-id="${id}"]`);if(el) el.remove();toast('🗑️ حذف شد');}
function closeAll(){$('ctx').classList.add('hidden');$('overlay').style.display='none';}

function openRP(type){
  $('rp').classList.add('open');
  if(type==='info'){const chat=S.dialogs.find(c=>c.id===S.activeChat);if(!chat){renderSettings();return;}renderChatInfo(chat);}
  else renderSettings();
}

function renderChatInfo(chat){
  const col=aColor(chat.name);$('rpTitle').textContent='Info';
  $('rpBody').innerHTML=`<div class="prof-cov" style="background:linear-gradient(135deg,${col},${col}99)"><div class="prof-av">${initials(chat.name)}</div><div class="prof-names"><div class="pn">${esc(chat.name)}</div><div class="pu">${chat.type}</div></div></div>
  <div class="isec"><div class="irow"><span class="iico">ℹ️</span><div class="iinfo"><div class="ival">${chat.type}</div><div class="ilbl">Type</div></div></div></div>`;
}

function renderSettings(){
  const u=S.user||{};const col=aColor((u.firstName||'')+' '+(u.lastName||''));
  $('rpTitle').textContent='Settings';
  $('rpBody').innerHTML=`
    <div class="prof-cov"><div class="prof-av" style="background:${col}">${initials((u.firstName||'')+' '+(u.lastName||''))}</div>
    <div class="prof-names"><div class="pn">${esc((u.firstName||'')+' '+(u.lastName||''))}</div><div class="pu">@${u.username||''}</div></div></div>
    <div class="isec">
      <div class="irow"><span class="iico">📱</span><div class="iinfo"><div class="ival">+${u.phone||''}</div><div class="ilbl">Phone</div></div></div>
      <div class="irow"><span class="iico">🔑</span><div class="iinfo"><div class="ival">Session String</div><div class="ilbl">Login Method</div></div></div>
    </div>
    <div class="shdr">Appearance</div>
    <div class="isec">
      <div class="tog-wrap"><div class="tog-info"><div class="tog-ttl">Dark Mode</div></div>
        <label class="tog"><input type="checkbox" ${S.dark?'checked':''} onchange="toggleDark(this)"><div class="tog-track"></div><div class="tog-thumb"></div></label>
      </div>
    </div>
    <div class="shdr">Account</div>
    <div class="isec">
      <button class="mitem" onclick="copySession()"><span class="mic">📋</span><div><div class="mit">Copy Session String</div></div></button>
      <button class="mitem danger" onclick="doLogout()"><span class="mic">🚪</span><span class="mit">Log Out</span></button>
    </div>`;
}

function toggleDark(el){S.dark=el.checked;el.checked?document.documentElement.setAttribute('data-dark',''):document.documentElement.removeAttribute('data-dark');toast(el.checked?'🌙 تم تاریک':'☀️ تم روشن');}
function copySession(){if(S.session) navigator.clipboard.writeText(S.session).then(()=>toast('📋 کپی شد')).catch(()=>toast('خطا'));}
async function doLogout(){
  if(!confirm('خروج؟')) return;
  await api('logout',{});
  if(S.pollTimer) clearInterval(S.pollTimer);
  S.session=null;S.user=null;S.dialogs=[];S.messages={};
  localStorage.removeItem('tg_session');localStorage.removeItem('tg_user');
  location.reload();
}

const EMOJIS=['😀','😂','🥰','😎','😭','😡','🤔','🥳','😇','🤩','👍','👎','👏','🙏','❤️','🔥','✨','💯','🎉','🎊','🎁','🌟','⭐','💎','🚀','✈️','🏆','💪','🫶','🤝','👌','✌️','😊','😉','🤗','😈','👻'];
let emojiOpen=false;
function closeEmojiPanel(){const p=q('.emoji-panel');if(p)p.remove();emojiOpen=false;}
function toggleEmoji(){
  if(emojiOpen){closeEmojiPanel();return;}
  emojiOpen=true;
  const panel=document.createElement('div');panel.className='emoji-panel';
  Object.assign(panel.style,{position:'absolute',bottom:'65px',left:'10px',background:'var(--bg)',border:'1px solid var(--border)',borderRadius:'14px',padding:'10px',display:'grid',gridTemplateColumns:'repeat(8,1fr)',gap:'2px',boxShadow:'0 10px 40px rgba(0,0,0,.12)',zIndex:'50',maxHeight:'200px',overflowY:'auto'});
  EMOJIS.forEach(em=>{
    const b=document.createElement('button');b.textContent=em;
    Object.assign(b.style,{fontSize:'22px',padding:'4px',borderRadius:'8px',border:'none',background:'transparent',cursor:'pointer',lineHeight:'1'});
    b.onclick=()=>{$('msgInp').value+=em;$('msgInp').focus();closeEmojiPanel();};
    panel.appendChild(b);
  });
  q('.inp-bar').appendChild(panel);
}

function bindEvents(){
  $('sendBtn').addEventListener('click',sendMsg);
  $('msgInp').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMsg();}});
  $('msgInp').addEventListener('input',function(){this.style.height='auto';this.style.height=Math.min(this.scrollHeight,120)+'px';});
  $('backBtn').addEventListener('click',()=>{$('ca').classList.remove('slide-in');$('sb').classList.remove('slide-out');$('chatView').classList.remove('open');$('emptySt').style.display='';S.activeChat=null;renderDialogs(S.filter,$('searchIn').value);});
  $('chatInfoBtn').addEventListener('click',()=>openRP('info'));
  $('settingsNavBtn').addEventListener('click',()=>openRP('settings'));
  $('menuBtn').addEventListener('click',()=>openRP('settings'));
  $('rpClose').addEventListener('click',()=>$('rp').classList.remove('open'));
  $('emojiBtn').addEventListener('click',toggleEmoji);
  $('rpCls').addEventListener('click',cancelReply);
  $('searchIn').addEventListener('input',e=>renderDialogs(S.filter,e.target.value));
  qAll('.pill').forEach(p=>p.addEventListener('click',()=>{qAll('.pill').forEach(x=>x.classList.remove('on'));p.classList.add('on');S.filter=p.dataset.f;renderDialogs(S.filter,$('searchIn').value);}));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll();});
  document.addEventListener('click',e=>{if(!q('.emoji-panel')?.contains(e.target)&&e.target.id!=='emojiBtn')closeEmojiPanel();});
}

/* ════════════════════════════════
   LOGIN
════════════════════════════════ */
function buildLogin(){
  document.body.innerHTML=`
    <div id="loginWrap">
      <div class="login-card">
        <div class="login-top">
          <div class="login-logo">✈️</div>
          <div class="login-title">Telegraph</div>
          <div class="login-sub">کلاینت واقعی تلگرام</div>
        </div>
        <div class="login-body">
          <div class="src-tabs">
            <button class="src-tab active" data-src="paste" onclick="switchSrc(this)">✏️ Paste</button>
            <button class="src-tab" data-src="file" onclick="switchSrc(this)">📂 File</button>
          </div>
          <div id="src-paste" class="src-panel active">
            <label class="lbl">Session String</label>
            <textarea id="sessIn" class="inp" placeholder="Session String خود را اینجا paste کنید...&#10;&#10;Pyrogram: BQA...&#10;Telethon: 1Bk5..."></textarea>
          </div>
          <div id="src-file" class="src-panel">
            <div class="file-drop" id="fileDrop" onclick="document.getElementById('fi').click()">
              <div class="di">📂</div>
              <div>فایل .session یا .txt را اینجا بنداز</div>
              <input type="file" id="fi" accept=".session,.txt,.env" style="display:none"/>
            </div>
            <div class="file-loaded hidden" id="fl">
              <span>✅</span><span class="fn" id="fn"></span>
              <button onclick="clearF()" style="background:none;border:none;color:var(--red);cursor:pointer;font-size:16px">✕</button>
            </div>
          </div>
          <button class="btn btn-blue" id="loginBtn" onclick="doLogin()">🔐 ورود به تلگرام</button>
          <div class="info-box">ℹ️ Session String از Pyrogram یا Telethon — بدون OTP</div>
          <div class="warn-box">⚠️ هرگز Session String خود را با کسی به اشتراک نگذارید</div>
          <div id="ldr" class="ldr hidden"><div class="spin"></div><span id="ldrTxt">در حال اتصال...</span></div>
          <div id="errBox" class="err-box hidden"></div>
        </div>
      </div>
    </div>
    <div class="toast"></div>`;

  const drop=$('fileDrop'),fi=$('fi');
  drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over')});
  drop.addEventListener('dragleave',()=>drop.classList.remove('over'));
  drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');handleF(e.dataTransfer.files[0])});
  fi.addEventListener('change',e=>handleF(e.target.files[0]));
}

function switchSrc(btn){qAll('.src-tab').forEach(b=>b.classList.remove('active'));btn.classList.add('active');qAll('.src-panel').forEach(p=>p.classList.remove('active'));$('src-'+btn.dataset.src).classList.add('active');}
function handleF(file){if(!file) return;const r=new FileReader();r.onload=e=>{let c=e.target.result.trim();const m=c.match(/(?:SESSION|STRING)[^\n=]*=\s*["']?([A-Za-z0-9+\/=_\-]{30,})["']?/i);const s=m?m[1]:c.trim();$('fileDrop').dataset.sess=s;$('fn').textContent=file.name;$('fl').classList.remove('hidden');$('fileDrop').style.display='none';};r.readAsText(file);}
function clearF(){$('fileDrop').dataset.sess='';$('fl').classList.add('hidden');$('fileDrop').style.display='';$('fi').value='';}

async function doLogin(){
  const srcTab=q('.src-tab.active')?.dataset.src;
  let sess=srcTab==='paste'?($('sessIn')?.value.trim()||''):($('fileDrop')?.dataset.sess||'');
  if(!sess){showErr('لطفاً Session String را وارد کنید.');return;}
  if(sess.length<20){showErr('Session String معتبر نیست.');return;}
  clearErr();showLdr('در حال اتصال به تلگرام...');$('loginBtn').disabled=true;
  const res=await fetch(API_BASE+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionString:sess})}).then(r=>r.json()).catch(e=>({error:e.message}));
  if(res.error){hideLdr();$('loginBtn').disabled=false;showErr('❌ '+res.error);return;}
  S.session=sess;S.user=res.user;
  localStorage.setItem('tg_session',sess);localStorage.setItem('tg_user',JSON.stringify(res.user));
  hideLdr();initApp();
}

function showLdr(t){$('ldrTxt').textContent=t;$('ldr').classList.remove('hidden');}
function hideLdr(){$('ldr').classList.add('hidden');}
function showErr(m){$('errBox').textContent=m;$('errBox').classList.remove('hidden');}
function clearErr(){$('errBox').classList.add('hidden');}

/* ════════════════════════════════
   ENTRY POINT
════════════════════════════════ */
(async function(){
  const savedSess=localStorage.getItem('tg_session');
  const savedUser=localStorage.getItem('tg_user');
  if(savedSess&&savedUser){
    S.session=savedSess;S.user=JSON.parse(savedUser);
    document.body.innerHTML=`<div class="loading-screen"><div class="ls-logo">✈️</div><div class="ls-title">Telegraph</div><div class="spin2"></div><div class="ls-sub">در حال بارگذاری...</div></div>`;
    const v=await fetch(API_BASE+'/api/me',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionString:savedSess})}).then(r=>r.json()).catch(()=>({error:'network'}));
    if(v.error){localStorage.removeItem('tg_session');localStorage.removeItem('tg_user');buildLogin();}
    else{S.user=v.user;initApp();}
  }else{buildLogin();}
})();
