import { ME, PEOPLE, KINDS, REACTIONS, keyOf, routeOf, canPin, canSend, canEdit, preview, toggleReaction, sharedConversationState, saveState } from '../data/conversations.js';
const state = sharedConversationState();
const save = () => saveState(state, window.localStorage);
const e = value => String(value ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const name = id => PEOPLE[id]?.name ?? 'Jogador';
const time = ts => new Date(ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const dayKey = ts => new Date(ts).toLocaleDateString('pt-BR');
const dateLabel = ts => dayKey(ts) === dayKey(Date.now()) ? 'Hoje' : dayKey(ts) === dayKey(Date.now()-86400000) ? 'Ontem' : dayKey(ts);
const listTime = ts => dateLabel(ts) === 'Hoje' ? time(ts) : dateLabel(ts);
const icons = {
  chevron:'<path d="m6 9 6 6 6-6"/>',
  more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  send:'<path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/>',
  attach:'<path d="M21.4 11.6 12 21a6 6 0 0 1-8.5-8.5l10-10a4 4 0 0 1 5.7 5.7l-10 10a2 2 0 0 1-2.8-2.8l9-9"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  pin:'<path d="M16 3 21 8l-4 2-3 6-6-6 6-3 2-4ZM8 16l-5 5"/>',
  check:'<path d="m4 12 5 5 11-11"/>',
  double:'<path d="m2 12 5 5 11-11M12 17l10-10"/>',
  muted:'<path d="M18 8a6 6 0 0 0-9-5M6 8c0 7-3 7-3 10h15M10 21h4M2 2l20 20"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>'
};
const svg = key => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>';
const btn = (action,label,icon,extra='') => '<button type="button" class="chat-icon '+extra+'" data-chat-action="'+action+'" aria-label="'+e(label)+'" title="'+e(label)+'">'+svg(icon)+'</button>';
const avatar = (who,kind='direct',online=false) => '<span class="chat-avatar'+(online?' is-online':'')+'" aria-hidden="true">'+(kind==='direct'?e(name(who).replace('Player ','').slice(0,2)):kind==='groups'?'G':'C')+'</span>';
const activeConversations = () => state.conversations.filter(c=>!c.blocked&&!c.removed&&!c.left);
const last = c => c.messages.at(-1);
const count = n => n > 99 ? '99+' : n;
const validImage = value => typeof value === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
const getImage = b => new Promise((resolve,reject) => { const r = new FileReader(); r.onerror=reject; r.onload=()=>resolve(r.result); r.readAsDataURL(b); });
const imageElement = src => new Promise((resolve,reject)=>{const img=new Image(); img.onload=()=>resolve(img); img.onerror=reject; img.src=src;});

export function mount(root, {params, signal, navigate}) {
  const desktop = window.matchMedia('(min-width:900px) and (orientation:landscape), (min-width:1201px)');
  const detail = root.dataset.detail === 'true';
  const explicit = params.kind && params.id;
  let current = explicit ? activeConversations().find(c=>c.kind===params.kind&&String(c.id)===params.id)
    : activeConversations().find(c=>!root.dataset.kind||c.kind===root.dataset.kind);
  const threads = root.querySelector('[data-chat-threads]');
  const room = root.querySelector('[data-chat-room]');
  const dialog = root.querySelector('[data-chat-dialog]');
  const toast = root.querySelector('[data-chat-toast]');
  let listQuery='', messageQuery='', searchOpen=false, reply=null, editing=null, attachment=null, originalAttachment=null, unreadAt=null, popover=null, toastTimer, mediaLimit=12, crop=null, cropRect=null;
  let lastFocus, jump, history, resizeObserver, typingTimer;
  const messageBy = id => current?.messages.find(m=>m.id === String(id));
  const notify = text => { toast.textContent=text; toast.hidden=false; clearTimeout(toastTimer); toastTimer=setTimeout(()=>{toast.hidden=true;},2800); };
  const setRead = () => {
    if (!current || (!detail&&!desktop.matches)) return;
    if(current.unread) unreadAt = current.messages[Math.max(0,current.messages.length-current.unread)]?.id;
    current.unread=0; save();
  };
  const showList = () => {
    const oldTop=threads.scrollTop;
    const q=listQuery.trim().toLowerCase();
    threads.innerHTML=Object.entries(KINDS).filter(([kind])=>!root.dataset.kind||kind===root.dataset.kind).map(([kind,label])=>{
      const all=activeConversations().filter(c=>c.kind===kind).sort((a,b)=>(last(b)?.time||0)-(last(a)?.time||0));
      const items=all.filter(c=>!q||c.name.toLowerCase().includes(q));
      const collapsed=!!state.collapsed[kind]&&!q;
      return '<section class="chat-category"><button class="chat-category-toggle" type="button" data-chat-category="'+kind+'" aria-expanded="'+!collapsed+'">'+svg('chevron')+'<span>'+label+'</span><span>'+items.length+'</span></button><div '+(collapsed?'hidden':'')+'>'+
        (items.length?items.map(c=>{
          const m=last(c);
          return '<a class="chat-thread" href="'+routeOf(c)+'" aria-current="'+(c===current&&(detail||desktop.matches))+'">'+avatar(c.id,c.kind,c.kind==='direct'&&PEOPLE[c.id]?.online)+'<span class="chat-thread-copy"><strong class="chat-thread-name">'+e(c.name)+(c.muted?' <span title="Silenciada" aria-label="Silenciada">· '+svg('muted')+'</span>':'')+'</strong><span class="chat-preview">'+e((m?.author===ME?'Você: ':'')+preview(m))+'</span></span><span class="chat-thread-meta"><time>'+e(m?listTime(m.time):'')+'</time>'+(c.unread?'<span class="chat-unread">'+count(c.unread)+'</span>':'')+'</span></a>';
        }).join(''):'<p class="chat-empty-category">'+(q?'Nenhum resultado':'Nenhuma conversa')+'</p>')+'</div></section>';
    }).join('');
    threads.scrollTop=oldTop;
  };
  const authorLink = id => id===ME?'#profile':'#player/'+id;
  function richText(m) {
    let text=e(m.text);
    for(const id of m.mentions||[]) {
      const token=e('@'+name(id));
      text=text.split(token).join('<a class="chat-mention" href="'+authorLink(id)+'">'+token+'</a>');
    }
    return text;
  }
  function renderMessage(m,previous) {
    const own=m.author===ME;
    const grouped=previous && previous.author===m.author && dayKey(previous.time)===dayKey(m.time) && m.time-previous.time<=300000 && m.id!==unreadAt;
    const ref=m.replyTo&&messageBy(m.replyTo);
    const quote=ref?'<div class="chat-quote"><strong>'+e(name(ref.author))+'</strong><span>'+e(preview(ref))+'</span></div>':'';
    const reactions=Object.entries(m.reactions||{}).filter(([,ids])=>ids.length).map(([r,ids])=>'<button type="button" data-react="'+e(r)+'" data-mid="'+m.id+'" aria-pressed="'+ids.includes(ME)+'">'+e(r)+' '+ids.length+'</button>').join('');
    const receipt = own ? '<span class="chat-receipt receipt-'+e(m.receipt||'sent')+'" title="'+e(({pending:'Enviando',sent:'Enviada',delivered:'Entregue',read:'Lida',failed:'Falha no envio'})[m.receipt]||'Enviada')+'">'+(m.receipt==='failed'?'!':m.receipt==='pending'?'…':m.receipt==='read'?'✓✓':m.receipt==='delivered'?'✓✓':'✓')+'</span>':'';
    return '<article class="chat-msg'+(own?' own':'')+(grouped?' grouped':'')+(m.deleted?' deleted':'')+'" data-mid="'+m.id+'">'+(!own&&!grouped?'<a href="'+authorLink(m.author)+'" aria-label="Perfil de '+e(name(m.author))+'">'+avatar(m.author)+'</a>':'')+'<div class="chat-msg-content">'+(!own&&!grouped&&current.kind!=='direct'?'<a class="chat-author" href="'+authorLink(m.author)+'">'+e(name(m.author))+'</a>':'')+
      '<div class="chat-bubble">'+(m.deleted?'Mensagem excluída':quote+(validImage(m.image)?'<button type="button" class="chat-image-button" data-image-view="'+m.id+'" aria-label="Abrir imagem"><img src="'+m.image+'" alt="Imagem enviada na conversa"></button>':'')+(m.invite?'<div class="chat-invite"><strong>'+e(m.invite.name)+'</strong><small>Convite para jogar em equipe</small><button class="chat-button primary" type="button" data-invite="'+m.id+'" '+(m.invite.status!=='open'?'disabled':'')+'>'+(m.invite.status==='accepted'?'Convite aceito':'Aceitar convite')+'</button></div>':richText(m)))+'</div>'+
      (reactions&&!m.deleted?'<div class="chat-reactions">'+reactions+'</div>':'')+'<div class="chat-msg-time">'+(m.pinned?'Fixada · ':'')+(m.edited?'Editada · ':'')+time(m.time)+' '+receipt+(m.receipt==='failed'?'<button class="chat-retry" data-retry="'+m.id+'">Tentar novamente</button>':'')+'</div></div>'+
      (!m.deleted?'<button type="button" class="chat-icon chat-msg-actions" data-message-menu="'+m.id+'" aria-label="Opções da mensagem" title="Opções da mensagem">'+svg('more')+'</button>':'')+'</article>';
  }
  function renderHistory(scroll='keep') {
    if(!history) return;
    const prevTop=history.scrollTop, prevHeight=history.scrollHeight;
    const list=current.messages.filter(m=>!messageQuery||(!m.deleted&&preview(m).toLowerCase().includes(messageQuery.toLowerCase())));
    let old;
    history.querySelector('.chat-history-inner').innerHTML=(current.archived?.length&&!messageQuery?'<button type="button" class="chat-load" data-chat-action="older">Carregar mensagens anteriores</button>':'')+
      list.map(m=>{const divider=!old||dayKey(old.time)!==dayKey(m.time)?'<div class="chat-day">'+dateLabel(m.time)+'</div>':'';
        const html=divider+(m.id===unreadAt&&!messageQuery?'<div class="chat-new-divider">Novas mensagens</div>':'')+renderMessage(m,old); old=m; return html;
      }).join('')+(!list.length?'<div class="chat-room-empty">'+(messageQuery?'Nenhuma mensagem encontrada':'Comece a conversa')+'</div>':'');
    if(scroll==='end') history.scrollTop=history.scrollHeight;
    else if(scroll==='prepend') history.scrollTop=prevTop+history.scrollHeight-prevHeight;
    else history.scrollTop=prevTop;
    if(jump) jump.hidden=history.scrollHeight-history.scrollTop-history.clientHeight<100;
  }
  const input = () => room.querySelector('[data-compose-input]');
  function resizeInput() {
    const el=input(); if(!el) return;
    el.style.height='42px'; el.style.height=Math.min(105,Math.max(42,el.scrollHeight))+'px';
  }
  function updateComposer() {
    const el=input(); if(!el) return;
    const extra=room.querySelector('[data-compose-extra]');
    const m=messageBy(reply||editing);
    extra.hidden=!(m||attachment);
    extra.innerHTML=(m?'<div><strong>'+(editing?'Editando mensagem':'Respondendo a '+e(name(m.author)))+'</strong><br>'+e(preview(m))+'</div>'+btn('cancel-context','Cancelar','close'):'')+
      (attachment?'<img src="'+attachment+'" alt="Prévia da imagem"><div>Imagem anexada</div><button type="button" class="chat-button" data-chat-action="crop">Recortar</button>'+btn('remove-attachment','Remover imagem','close'):'');
    room.querySelector('[data-chat-action="send"]').disabled=(!el.value.trim()&&!attachment)||!canSend(current);
    resizeInput();
  }
  function renderRoom() {
    if(!current) { room.innerHTML='<div class="chat-room-empty"><strong>'+ (explicit?'Conversa indisponível':'Selecione uma conversa')+'</strong>'+ (explicit?'<a href="#chat" class="chat-button">Ver conversas</a>':'')+'</div>'; return; }
    const isDirect=current.kind==='direct', online=isDirect&&PEOPLE[current.id]?.online;
    const identity=isDirect?'href="'+authorLink(current.id)+'"':'href="#'+(current.kind==='clan'?'chat/clans/home':'chat/conversations/groups')+'"';
    room.innerHTML='<div class="chat-room-head"><a class="chat-icon chat-back" href="#'+(root.dataset.page==='chat-clans-conversation'?'chat/clans':'chat')+'" aria-label="Voltar" title="Voltar"><img src="./assets/icons/back.svg" alt=""></a><a class="chat-room-identity" '+identity+'>'+avatar(current.id,current.kind,online)+'<div><strong>'+e(current.name)+'</strong><small '+(online?'class="online"':'')+'>'+(isDirect?(online?'Online':'Offline'):current.members.length+' membros')+'</small></div></a>'+btn('search-messages','Pesquisar mensagens','search')+btn('room-menu','Opções da conversa','more')+'</div>'+
      '<label class="chat-message-search" '+(!searchOpen?'hidden':'')+'>'+svg('search')+'<input type="search" aria-label="Pesquisar mensagens" placeholder="Pesquisar mensagens..." data-message-search value="'+e(messageQuery)+'">'+btn('close-search','Fechar pesquisa','close')+'</label>'+
      '<button class="chat-pinned-strip" type="button" data-chat-action="pinned" hidden>'+svg('pin')+'<span></span></button>'+
      '<div class="chat-history" data-chat-history tabindex="0" aria-label="Histórico de mensagens"><div class="chat-history-inner"></div></div>'+
      '<button class="chat-jump" type="button" data-chat-action="jump" hidden>↓ Mensagens recentes</button>'+
      (canSend(current)?'<form class="chat-composer" data-compose-form><div class="chat-typing" hidden></div><div class="chat-compose-extra" data-compose-extra hidden></div><div class="chat-mentions" data-mention-list hidden></div><div class="chat-compose-row">'+btn('attach','Anexar imagem','attach')+'<input type="file" accept="image/png,image/jpeg,image/webp" data-attach-input hidden><textarea data-compose-input aria-label="Mensagem" placeholder="Digite uma mensagem..." rows="1" maxlength="1000">'+e(state.drafts[keyOf(current)]||'')+'</textarea>'+btn('send','Enviar mensagem','send','chat-send')+'</div></form>':'<div class="chat-composer">Você não tem permissão para enviar mensagens nesta conversa.</div>');
    history=room.querySelector('[data-chat-history]'); jump=room.querySelector('.chat-jump');
    history.addEventListener('scroll',()=>{jump.hidden=history.scrollHeight-history.scrollTop-history.clientHeight<100;},{signal,passive:true});
    updatePinned(); renderHistory('end'); updateComposer();
    clearTimeout(typingTimer);
    if(current.typing) {
      const indicator=room.querySelector('.chat-typing');
      if(indicator) {
        indicator.textContent=current.name+' está digitando…';indicator.hidden=false;
        typingTimer=setTimeout(()=>{indicator.hidden=true;},4500);
      }
    }
  }
  function updatePinned() {
    const strip=room.querySelector('.chat-pinned-strip'); if(!strip)return;
    const pinned=current.messages.filter(m=>m.pinned&&!m.deleted);
    strip.hidden=!pinned.length;
    strip.querySelector('span').textContent=pinned.length?preview(pinned.at(-1)):'';
  }
  function refresh(scroll='keep') { save(); showList(); updatePinned(); renderHistory(scroll); }
  function closeMenu() { popover?.remove(); popover=null; }
  function menu(anchor,html) {
    closeMenu();
    popover=document.createElement('div'); popover.className='chat-popover'; popover.innerHTML=html; root.append(popover);
    const a=anchor.getBoundingClientRect(), p=popover.getBoundingClientRect();
    popover.style.left=Math.max(8,Math.min(a.right-p.width,window.innerWidth-p.width-8))+'px';
    popover.style.top=Math.max(8,Math.min(a.bottom+5,window.innerHeight-p.height-8))+'px';
    popover.querySelector('button')?.focus({preventScroll:true});
    lastFocus=anchor;
  }
  const menuItem=(action,label,mid='',danger=false)=>'<button type="button" data-chat-action="'+action+'" '+(mid?'data-mid="'+mid+'"':'')+(danger?' class="danger"':'')+'>'+e(label)+'</button>';
  function messageMenu(anchor,m) {
    if(!m||m.deleted)return;
    menu(anchor,'<div class="chat-emoji-row">'+REACTIONS.map(r=>'<button type="button" data-react="'+e(r)+'" data-mid="'+m.id+'" aria-label="Reagir '+e(r)+'">'+r+'</button>').join('')+'</div>'+
      (canSend(current)?menuItem('reply','Responder',m.id):'')+
      (m.text&&!m.invite?menuItem('copy','Copiar texto',m.id):'')+
      (validImage(m.image)?menuItem('copy-image','Copiar imagem',m.id):'')+
      (m.author===ME&&current.kind!=='direct'?menuItem('read-info','Informações de leitura',m.id):'')+
      (canPin(current)?menuItem('pin',m.pinned?'Desafixar':'Fixar mensagem',m.id):'')+
      (canEdit(m)?menuItem('edit','Editar mensagem',m.id):'')+
      (m.author===ME?menuItem('delete','Excluir mensagem',m.id,true):menuItem('report-message',m.image?'Denunciar mensagem ou imagem':'Denunciar mensagem',m.id,true)));
  }
  function roomMenu(anchor) {
    menu(anchor,menuItem('pinned','Mensagens fixadas')+menuItem('media','Mídias')+
      (current.kind==='direct'?menuItem('mute',current.muted?'Reativar notificações':'Silenciar notificações')+menuItem('remove-friend','Remover amigo','',true)+menuItem('block','Bloquear jogador','',true)+menuItem('report-player','Denunciar jogador','',true):
        menuItem('members','Membros')+(current.kind==='groups'&&current.owner!==ME?menuItem('leave','Sair do grupo','',true):'')));
  }
  function modal(title,html) {
    closeMenu(); if(!dialog.open) lastFocus=document.activeElement;
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML='<div class="chat-dialog-head"><h2>'+e(title)+'</h2>'+btn('close-dialog','Fechar','close')+'</div><div class="chat-dialog-body">'+html+'</div>';
    if(!dialog.open)dialog.showModal();
  }
  function confirmAction(title,question,action,mid='',label='Confirmar') {
    modal(title,'<p>'+e(question)+'</p><div class="chat-dialog-actions"><button class="chat-button" data-chat-action="close-dialog">Cancelar</button><button class="chat-button primary" data-chat-action="'+action+'" data-mid="'+e(mid)+'">'+e(label)+'</button></div>');
  }
  function showPinned() {
    const pinned=current.messages.filter(m=>m.pinned&&!m.deleted);
    modal('Mensagens fixadas',pinned.length?pinned.map(m=>'<div class="chat-member"><div class="chat-pinned-item"><strong>'+e(name(m.author))+'</strong><br>'+e(preview(m))+'</div><button class="chat-button" data-locate="'+m.id+'">Ver</button>'+(canPin(current)?'<button class="chat-button" data-chat-action="unpin-dialog" data-mid="'+m.id+'">Desafixar</button>':'')+'</div>').join(''):'<p>Nenhuma mensagem fixada.</p>');
  }
  function showMedia() {
    const images=current.messages.filter(m=>validImage(m.image)&&!m.deleted).reverse();
    modal('Mídias',images.length?'<div class="chat-media-grid">'+images.slice(0,mediaLimit).map(m=>'<button data-image-view="'+m.id+'" aria-label="Abrir imagem"><img src="'+m.image+'" alt="Imagem compartilhada"></button>').join('')+'</div>'+(images.length>mediaLimit?'<button class="chat-button" data-chat-action="more-media">Carregar mais</button>':''):'<p>Nenhuma imagem compartilhada.</p>');
  }
  function showMembers() {
    modal('Membros ('+current.members.length+')',current.members.map(id=>'<div class="chat-member">'+avatar(id,'direct',PEOPLE[id]?.online)+'<a href="'+authorLink(id)+'">'+e(name(id))+'</a>'+ (current.owner===id?'<small>Líder</small>':current.kind==='clan'&&id===ME?'<small>'+e(current.role)+'</small>':'')+
      (current.kind==='groups'&&current.owner===ME&&id!==ME?'<button class="chat-button" data-chat-action="remove-member" data-mid="'+id+'">Remover</button>':'')+'</div>').join('')+
      (current.kind==='groups'&&current.owner===ME?'<button class="chat-button primary" data-chat-action="add-members">Adicionar membros</button>':''));
  }
  function addMembers() {
    const available=activeConversations().filter(c=>c.kind==='direct'&&!current.members.includes(c.id));
    modal('Adicionar membros',available.length?available.map(c=>'<div class="chat-member">'+avatar(c.id)+'<a href="'+authorLink(c.id)+'">'+e(c.name)+'</a><button class="chat-button primary" data-chat-action="add-member" data-mid="'+c.id+'">Adicionar</button></div>').join(''):'<p>Todos os amigos disponíveis já fazem parte do grupo.</p>');
  }
  function report(mid) {
    modal('Denunciar '+(mid?'mensagem':'jogador'),'<label>Motivo<select data-report-reason required><option value="">Selecione</option><option>Assédio ou ofensa</option><option>Conteúdo impróprio</option><option>Spam</option><option>Outro</option></select></label><label>Detalhes (opcional)<textarea data-report-details maxlength="500"></textarea></label><button class="chat-button primary" data-chat-action="submit-report" data-mid="'+e(mid||'')+'">Enviar denúncia</button>');
  }
  function locate(id) { dialog.close(); searchOpen=false; messageQuery=''; room.querySelector('[data-message-search]').value=''; room.querySelector('.chat-message-search').hidden=true; renderHistory(); history.querySelector('[data-mid="'+id+'"]')?.scrollIntoView({block:'center'}); }
  async function attachFile(file) {
    if(!file) return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>3*1024*1024) {notify('Use uma imagem PNG, JPEG ou WebP de até 3 MB.');return;}
    try {
      const src=await getImage(file); if(signal.aborted)return;
      if(!validImage(src))throw Error();
      const decoded=await imageElement(src); if(signal.aborted)return;
      if(decoded.naturalWidth*decoded.naturalHeight>24000000){notify('A imagem tem dimensões muito grandes.');return;}
      if(editing){notify('Conclua a edição antes de anexar uma imagem.');return;}
      attachment=originalAttachment=src; updateComposer();
    } catch {notify('Não foi possível abrir essa imagem.');}
  }
  function cropDialog() {
    if(!attachment)return;
    cropRect=null;
    modal('Recortar imagem','<p>Arraste sobre a imagem para escolher a área.</p><div class="chat-crop-preview"><img src="'+attachment+'" alt="Imagem para recortar" draggable="false"><div class="chat-crop-frame" hidden></div></div><div class="chat-dialog-actions"><button class="chat-button" data-chat-action="restore-crop">Restaurar</button><button class="chat-button primary" data-chat-action="apply-crop">Aplicar</button></div>');
  }
  function mentionPicker() {
    const el=input(); if(!el||current.kind==='direct')return;
    const box=room.querySelector('[data-mention-list]');
    const before=el.value.slice(0,el.selectionStart),match=/(?:^|\s)@([^@\n]*)$/.exec(before);
    const options=match?current.members.filter(id=>id!==ME&&name(id).toLowerCase().startsWith(match[1].toLowerCase())):[];
    box.hidden=!options.length;
    box.innerHTML=options.map(id=>'<button type="button" data-mention="'+id+'">'+e('@'+name(id))+'</button>').join('');
  }
  function send() {
    const el=input(); if(!el||!canSend(current))return;
    const text=el.value.trim().slice(0,1000);
    if(!text&&!attachment)return;
    if(editing) {
      const m=messageBy(editing);
      if(!text||!m||!canEdit(m))return;
      m.text=text; m.edited=true;
      m.mentions=current.kind==='direct'?[]:current.members.filter(id=>id!==ME&&text.includes('@'+name(id)));
    } else {
      const m={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),author:ME,text,time:Date.now(),reactions:{},receipt:'sent',
        ...(reply?{replyTo:reply}:{}),...(attachment?{image:attachment}:{}),
        mentions:current.kind==='direct'?[]:current.members.filter(id=>id!==ME&&text.includes('@'+name(id)))};
      current.messages.push(m);
      const sentConversation=current;
      m.receipt='pending';
      setTimeout(()=>{
        if(m.deleted)return;
        m.receipt=sentConversation.kind==='direct'&&PEOPLE[sentConversation.id]?.online?'delivered':'sent';
        save();if(!signal.aborted&&current===sentConversation)renderHistory('keep');
      },300);
    }
    reply=editing=attachment=originalAttachment=null;
    el.value=''; delete state.drafts[keyOf(current)]; room.querySelector('[data-mention-list]').hidden=true;
    updateComposer();refresh('end');el.focus();
  }
  async function copyImage(m) {
    try {
      const img=await imageElement(m.image), canvas=document.createElement('canvas');
      canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;canvas.getContext('2d').drawImage(img,0,0);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);notify('Imagem copiada.');
    } catch {notify('O navegador não permitiu copiar a imagem.');}
  }
  root.addEventListener('click', async ev=>{
    const target=ev.target.closest('button, a');
    if(!target)return;
    const ds=target.dataset;
    if(target.matches('[data-chat-category]')) {state.collapsed[ds.chatCategory]=!state.collapsed[ds.chatCategory];save();showList();return;}
    if(!current)return;
    if(ds.messageMenu){messageMenu(target,messageBy(ds.messageMenu));return;}
    if(ds.react){const m=messageBy(ds.mid);if(m){toggleReaction(m,ds.react);closeMenu();refresh();}return;}
    if(ds.locate){locate(ds.locate);return;}
    if(ds.imageView){const m=messageBy(ds.imageView);if(m&&!m.deleted&&validImage(m.image))modal('Imagem','<img class="chat-full-image" src="'+m.image+'" alt="Imagem compartilhada"><div class="chat-dialog-actions"><button class="chat-button" data-chat-action="copy-image" data-mid="'+m.id+'">Copiar imagem</button>'+(m.author!==ME?'<button class="chat-button danger" data-chat-action="report-message" data-mid="'+m.id+'">Denunciar</button>':'')+'</div>');return;}
    if(ds.invite){const m=messageBy(ds.invite);if(m?.invite?.status==='open'){m.invite.status='accepted';refresh();notify('Convite aceito na demonstração.');}return;}
    if(ds.mention){const el=input(),cursor=el.selectionStart,before=el.value.slice(0,cursor),match=/(?:^|\s)@([^@\n]*)$/.exec(before);
      if(match){const start=before.lastIndexOf('@');el.setRangeText('@'+name(Number(ds.mention))+' ',start,cursor,'end');el.dispatchEvent(new Event('input',{bubbles:true}));el.focus();}return;
    }
    if(ds.retry){const m=messageBy(ds.retry);if(m){m.receipt='sent';refresh();}return;}
    const action=ds.chatAction;if(!action)return;ev.preventDefault();
    if(action==='room-menu'){roomMenu(target);return;}
    const m=messageBy(ds.mid); closeMenu();
    switch(action) {
      case 'search-messages': searchOpen=true;room.querySelector('.chat-message-search').hidden=false;room.querySelector('[data-message-search]').focus();break;
      case 'close-search': searchOpen=false;messageQuery='';room.querySelector('[data-message-search]').value='';room.querySelector('.chat-message-search').hidden=true;renderHistory('end');break;
      case 'older':current.messages.unshift(...current.archived);current.archived=[];refresh('prepend');break;
      case 'jump':history.scrollTop=history.scrollHeight;break;
      case 'attach':room.querySelector('[data-attach-input]').click();break;
      case 'remove-attachment':attachment=originalAttachment=null;updateComposer();break;
      case 'crop':cropDialog();break;
      case 'restore-crop':attachment=originalAttachment;updateComposer();cropDialog();break;
      case 'apply-crop':{
        if(cropRect){try{const img=await imageElement(attachment);if(signal.aborted)return;const c=document.createElement('canvas');
          const r=cropRect;c.width=Math.max(1,Math.round(img.naturalWidth*r.w));c.height=Math.max(1,Math.round(img.naturalHeight*r.h));c.getContext('2d').drawImage(img,img.naturalWidth*r.x,img.naturalHeight*r.y,img.naturalWidth*r.w,img.naturalHeight*r.h,0,0,c.width,c.height);attachment=c.toDataURL('image/png');
        }catch{notify('Não foi possível recortar a imagem.');}}
        dialog.close();updateComposer();break;
      }
      case 'reply':if(m&&canSend(current)){reply=m.id;editing=null;updateComposer();input().focus();}break;
      case 'edit':if(m&&canEdit(m)&&canSend(current)){editing=m.id;reply=null;attachment=originalAttachment=null;input().value=m.text;updateComposer();input().focus();}break;
      case 'cancel-context':if(editing){input().value=state.drafts[keyOf(current)]||'';}reply=editing=null;updateComposer();break;
      case 'send':send();break;
      case 'copy':if(m)try{await navigator.clipboard.writeText(m.text);notify('Texto copiado.');}catch{notify('O navegador não permitiu copiar o texto.');}break;
      case 'copy-image':if(m&&validImage(m.image))await copyImage(m);break;
      case 'pin':if(m&&canPin(current)){m.pinned=!m.pinned;refresh();}break;
      case 'unpin-dialog':if(m&&canPin(current)){m.pinned=false;refresh();showPinned();}break;
      case 'pinned':showPinned();break;
      case 'media':mediaLimit=12;showMedia();break;
      case 'more-media':mediaLimit+=12;showMedia();break;
      case 'members':showMembers();break;
      case 'add-members':if(current.kind==='groups'&&current.owner===ME)addMembers();break;
      case 'add-member':if(current.kind==='groups'&&current.owner===ME&&!current.members.includes(Number(ds.mid))&&activeConversations().some(c=>c.kind==='direct'&&c.id===Number(ds.mid))){current.members.push(Number(ds.mid));save();renderRoom();showMembers();}break;
      case 'remove-member':if(current.kind==='groups'&&current.owner===ME&&Number(ds.mid)!==ME)confirmAction('Remover membro','Remover '+name(Number(ds.mid))+' do grupo?','confirm-remove-member',ds.mid,'Remover');break;
      case 'confirm-remove-member':if(current.kind==='groups'&&current.owner===ME&&Number(ds.mid)!==ME){current.members=current.members.filter(id=>id!==Number(ds.mid));save();renderRoom();showMembers();}break;
      case 'read-info':if(m&&m.author===ME&&current.kind!=='direct')modal('Informações de leitura',(m.readBy?.length?m.readBy.map(id=>'<div class="chat-member">'+avatar(id)+'<a href="'+authorLink(id)+'">'+e(name(id))+'</a><small>Leu</small></div>').join(''):'<p>Nenhuma leitura registrada.</p>'));break;
      case 'delete':if(m?.author===ME&&!m.deleted)confirmAction('Excluir mensagem','Excluir esta mensagem da conversa?','confirm-delete',m.id,'Excluir');break;
      case 'confirm-delete':if(m?.author===ME){m.deleted=true;m.pinned=false;m.text='';delete m.image;delete m.invite;m.reactions={};if(reply===m.id||editing===m.id){reply=editing=null;updateComposer();}dialog.close();refresh();}break;
      case 'mute':if(current.kind==='direct'){current.muted=!current.muted;save();showList();notify(current.muted?'Conversa silenciada.':'Notificações reativadas.');}break;
      case 'remove-friend': case 'block': case 'leave':{
        const labels={'remove-friend':'Remover amigo','block':'Bloquear jogador','leave':'Sair do grupo'};
        confirmAction(labels[action],labels[action]+' — '+current.name+'?','confirm-'+action);break;}
      case 'confirm-remove-friend':case 'confirm-block':case 'confirm-leave':
        if(action==='confirm-remove-friend'&&current.kind==='direct')current.removed=true;
        else if(action==='confirm-block'&&current.kind==='direct')current.blocked=true;
        else if(action==='confirm-leave'&&current.kind==='groups'&&current.owner!==ME)current.left=true;
        else break;
        save();dialog.close(); if(location.hash==='#chat'){current=activeConversations()[0];showList();renderRoom();}else navigate('chat');break;
      case 'report-message':if(m&&m.author!==ME)report(m.id);break;
      case 'report-player':if(current.kind==='direct')report();break;
      case 'submit-report':if(!dialog.querySelector('[data-report-reason]').value){dialog.querySelector('[data-report-reason]').focus();return;}dialog.close();notify('Denúncia registrada na demonstração.');break;
      case 'close-dialog':dialog.close();break;
    }
  },{signal});
  root.addEventListener('input',ev=>{
    const t=ev.target;
    if(t.matches('[data-message-search]')){messageQuery=t.value.trim();renderHistory('end');}
    if(t.matches('[data-compose-input]')&&current){if(!editing){state.drafts[keyOf(current)]=t.value;save();}updateComposer();mentionPicker();}
  },{signal});
  root.addEventListener('change',ev=>{if(ev.target.matches('[data-attach-input]')){void attachFile(ev.target.files[0]);ev.target.value='';}},{signal});
  root.addEventListener('paste',ev=>{if(!ev.target.matches('[data-compose-input]'))return;const item=Array.from(ev.clipboardData?.items||[]).find(i=>i.type.startsWith('image/'));if(item){ev.preventDefault();void attachFile(item.getAsFile());}},{signal});
  root.addEventListener('keydown',ev=>{
    if(ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing&&ev.target.matches('[data-compose-input]')){ev.preventDefault();const first=room.querySelector('.chat-mentions:not([hidden]) button');if(first)first.click();else send();}
    if(ev.key==='Escape'&&popover){ev.preventDefault();closeMenu();lastFocus?.focus();}
  },{signal});
  root.addEventListener('submit',ev=>{if(ev.target.matches('[data-compose-form]')){ev.preventDefault();send();}},{signal});
  root.addEventListener('contextmenu',ev=>{const msg=ev.target.closest('.chat-msg');if(msg){ev.preventDefault();messageMenu(msg.querySelector('[data-message-menu]')||msg,messageBy(msg.dataset.mid));}},{signal});
  document.addEventListener('pointerdown',ev=>{if(popover&&!popover.contains(ev.target)&&!ev.target.closest('[data-message-menu],[data-chat-action="room-menu"]'))closeMenu();},{signal});
  dialog.addEventListener('close',()=>{if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});},{signal});
  dialog.addEventListener('click',ev=>{if(ev.target===dialog)dialog.close();},{signal});
  // Recorte com ponteiro: coordenadas relativas à imagem, não ao modal.
  const cropPoint=(ev,img)=>{const r=img.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(ev.clientY-r.top)/r.height))};};
  dialog.addEventListener('pointerdown',ev=>{
    const box=ev.target.closest('.chat-crop-preview');if(!box)return;
    const img=box.querySelector('img');crop={box,img,start:cropPoint(ev,img)};box.setPointerCapture(ev.pointerId);ev.preventDefault();
  },{signal});
  dialog.addEventListener('pointermove',ev=>{
    if(!crop)return;const end=cropPoint(ev,crop.img),s=crop.start;
    cropRect={x:Math.min(s.x,end.x),y:Math.min(s.y,end.y),w:Math.abs(end.x-s.x),h:Math.abs(end.y-s.y)};
    const r=crop.img.getBoundingClientRect(),b=crop.box.getBoundingClientRect(),f=crop.box.querySelector('.chat-crop-frame');
    Object.assign(f.style,{left:r.left-b.left+r.width*cropRect.x+'px',top:r.top-b.top+r.height*cropRect.y+'px',width:r.width*cropRect.w+'px',height:r.height*cropRect.h+'px'});f.hidden=false;
  },{signal});
  dialog.addEventListener('pointerup',()=>{if(cropRect&&(cropRect.w<.02||cropRect.h<.02)){cropRect=null;dialog.querySelector('.chat-crop-frame').hidden=true;}crop=null;},{signal});
  dialog.addEventListener('pointercancel',()=>{crop=null;},{signal});
  desktop.addEventListener('change',()=>{setRead();showList();if(history)history.scrollTop=history.scrollHeight;},{signal});
  const globalSearch = document.querySelector('[data-header-search]');
  globalSearch.addEventListener('input', () => {
    listQuery = globalSearch.value;
    showList();
  }, {signal});
  setRead();showList();renderRoom();
  // A viewport visual encolhe quando o teclado virtual aparece (incluindo iOS).
  const vv=window.visualViewport;
  const onViewport=()=>{if(detail&&!desktop.matches&&vv){root.style.setProperty('--chat-viewport-height',Math.floor(vv.height)+'px');}else root.style.removeProperty('--chat-viewport-height');};
  vv?.addEventListener('resize',onViewport,{signal});onViewport();
  if(history&&typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(()=>{if(history.scrollHeight-history.scrollTop-history.clientHeight<140)history.scrollTop=history.scrollHeight;});resizeObserver.observe(history);}
  return ()=>{closeMenu();clearTimeout(toastTimer);clearTimeout(typingTimer);resizeObserver?.disconnect();if(dialog.open)dialog.close();};
}
