import { PEOPLE, sharedConversationState, saveState as saveChat } from '../data/conversations.js';
import { updateClanHeader } from '../header.js';
import { refreshWallets } from '../wallet.js';
import { ME, SECTIONS, ROLES, PERMISSIONS, DISCOVERY, CATALOG, RANK_IMAGES, GRADES, levelInfo, allowed, loadState, saveState, addXP, canDonate, donate, task, initialState } from '../data/clans.js';
import { mountEmblem, emblemURL } from './clan-emblem.js';

const BASE = 'chat/clans';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n = value => Number(value || 0).toLocaleString('pt-BR');
const date = value => new Date(value).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
const player = id => PEOPLE[id]?.name || 'Jogador';
const profile = id => id===ME?'#profile':'#player/'+id;
const modeNames = {open:'Aberto',request:'Por solicitação',private:'Privado'};
const path = value => '#'+BASE+(value?'/'+value:'');
const link = (route,label,cls='') => '<a class="'+cls+'" href="'+path(route)+'">'+esc(label)+'</a>';
const btn = (action,label,extra='',cls='') => '<button type="button" class="'+cls+'" data-action="'+action+'" '+extra+'>'+esc(label)+'</button>';
const empty = message => '<p class="clan-empty">'+esc(message)+'</p>';
const avatar = (id,online=false) => '<span class="clan-avatar'+(online?' online':'')+'">'+esc(id===ME?'EU':player(id).replace('Player ','').slice(0,2))+'</span>';
const back = route => '<a class="back-icon" href="'+path(route)+'" aria-label="Voltar" title="Voltar"><img src="./assets/icons/back.svg" alt=""></a>';
const title = (text,returnTo='',actions='') => '<div class="clan-heading">'+back(returnTo)+'<h1>'+esc(text)+'</h1>'+actions+'</div>';
const iconButton = (action,label,icon,extra='') => '<button type="button" class="clan-icon-button" data-action="'+action+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" '+extra+'><img src="./assets/icons/'+icon+'.svg" alt=""></button>';
const options = (values,selected) => values.map(([value,label])=>'<option value="'+esc(value)+'" '+(value===selected?'selected':'')+'>'+esc(label)+'</option>').join('');
const field = (label,name,value,max,textarea=false,required=false) => '<label class="clan-field">'+esc(label)+(textarea?'<textarea name="'+name+'" maxlength="'+max+'" '+(required?'required':'')+'>'+esc(value)+'</textarea>':'<input name="'+name+'" value="'+esc(value)+'" maxlength="'+max+'" '+(required?'required':'')+'>')+'</label>';
const select = (label,name,values,value) => '<label class="clan-field">'+esc(label)+'<select name="'+name+'">'+options(values,value)+'</select></label>';
const emblem = (clan,cls='') => {
    const image=emblemURL(clan.emblem);
    return '<span class="clan-emblem '+cls+'">'+(image?'<img src="'+image+'" alt="">':esc(clan.tag||clan.name.slice(0,2)))+'</span>';
};
const listLink = (route,name,detail='') => '<a class="clan-option" href="'+path(route)+'"><span>'+esc(name)+'</span>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</a>';
const level = clan => levelInfo(clan.level);
const isHome = page => page===''||page==='home';

export function mount(root,{signal,navigate,params}) {
    const state=loadState();
    const page=root.dataset.page==='clans'?'':root.dataset.page.replace('chat-clans-','').replaceAll('-','/');
    const content=root.querySelector('[data-clan-content]');
    const nav=root.querySelector('[data-clan-navigation]');
    const dialog=root.querySelector('[data-clan-dialog]');
    const toast=root.querySelector('.clans-toast');
    const headerSearch=document.querySelector('[data-header-search]');
    let query='', period='weekly', category='Todos', taskKind=page.endsWith('/team')?'team':'member', historyKind='all', historyPeriod='all', contributionPeriod='all', permissionRole='Membro';
    let timer, pendingConfirm, editorPixels=null, formDraft=null, editorVisible=false;
    let donationOpen=page==='donations/donate';
    const home=isHome(page), discovery=page==='explore'||(home&&!state.clan);
    root.dataset.detail=String(!home&&page!=='explore');
    root.dataset.owned=String(!!state.clan);
    root.dataset.shop=String(page==='shop'||page==='inventory');
    root.dataset.settings=String(page==='settings'||page.startsWith('settings/'));
    const go = route => navigate(BASE+(route?'/'+route:''));
    const notify = msg => {toast.textContent=msg;toast.hidden=false;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,3000);};
    const record = text => state.audit.unshift({id:Date.now(),text,time:Date.now()});
    const own = () => state.clan;
    function syncChat() {
        const chat=sharedConversationState();
        let c=chat.conversations.find(c=>c.kind==='clan'&&c.id===1);
        if(!c){c={kind:'clan',id:1,name:'Meu clã',members:[],unread:0,messages:[]};chat.conversations.push(c);}
        if(state.clan){
            if(c.clanKey!==undefined&&c.clanKey!==state.clan.id){c.messages=[];c.unread=0;}
            c.clanKey=state.clan.id;c.name=state.clan.name;c.members=state.members.map(m=>m.id);
            c.role=state.role;c.canModerate=allowed(state,'moderate');c.canSend=allowed(state,'chat')&&!state.deletion;c.left=false;
        }else{c.left=true;c.messages=[];c.unread=0;}
        saveChat(chat,window.localStorage);
    }
    function persist() { saveState(state);syncChat();refreshWallets(); }
    function changed(message) {persist();render();if(message)notify(message);}
    function permit(key) {return allowed(state,key)&&!state.deletion;}
    function confirmDialog(heading,text,label,callback,fields='') {
        pendingConfirm=callback;
        dialog.innerHTML='<form method="dialog"><h2>'+esc(heading)+'</h2><p>'+esc(text)+'</p>'+fields+'<div class="clan-actions"><button value="cancel" formnovalidate>Cancelar</button><button class="clan-primary" value="confirm">'+esc(label)+'</button></div></form>';
        dialog.showModal();
    }
    dialog.addEventListener('submit',event=>{
        event.preventDefault();
        const submit=event.submitter?.value;
        const data=new FormData(event.target);
        dialog.close();
        if(submit==='confirm')pendingConfirm?.(data);
        pendingConfirm=null;
    },{signal});
    dialog.addEventListener('cancel',()=>pendingConfirm=null,{signal});

    function matches(text) {return !query||String(text).toLowerCase().includes(query);}
    function searchBox(placeholder) {return '<input class="clan-search" data-local-search type="search" placeholder="'+esc(placeholder)+'" aria-label="'+esc(placeholder)+'" value="'+esc(query)+'">';}
    function navigation() {
        if(!own())return '<div class="clan-nav-body">'+link('explore','Explorar clãs','clan-nav-link')+link('create','Criar clã','clan-nav-link')+link('ranking','Ranking','clan-nav-link')+link('inbox','Convites e pedidos','clan-nav-link')+'</div>';
        const active=page==='inventory'?'shop':page.split('/')[0];
        return '<div class="clan-nav-body"><nav aria-label="Áreas do clã" class="clan-nav-links">'+SECTIONS.map(([route,label])=>'<a class="clan-nav-link" href="'+path(route)+'" '+(active===route?'aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav></div>';
    }
    function memberRows(members=state.members) {
        const visible=members.filter(m=>matches(player(m.id)+' '+m.id+' '+m.role)).sort((a,b)=>b.xp-a.xp);
        return visible.map(m=>'<a href="'+profile(m.id)+'" class="clan-member">'+avatar(m.id,!!PEOPLE[m.id]?.online)+'<div class="clan-person-text"><strong>'+esc(player(m.id))+'</strong><small>'+esc(m.role)+(PEOPLE[m.id]?.online?' · <span class="clan-online">Online</span>':'')+'</small></div><strong class="clan-points">'+n(m.xp)+' <small>XP</small></strong></a>').join('')||empty('Nenhum membro encontrado.');
    }
    function summary() {
        const c=own(), l=level(c);
        return '<section class="clan-summary"><div class="clan-summary-top"><a class="clan-summary-avatar" href="'+path('info')+'" aria-label="Informações de '+esc(c.name)+'">'+emblem(c)+'</a><div class="clan-summary-name"><a href="'+path('info')+'"><h1>'+esc(c.name)+'</h1></a><div class="clan-actions"><p>'+n(c.xp)+' XP</p>'+link('donations','Doações','clan-primary')+'</div></div><button class="clan-level" data-action="levels" title="Níveis do clã">'+esc(l.label)+'<small>Nível '+c.level+'</small></button></div><nav class="clan-shortcuts" aria-label="Áreas do clã">'+SECTIONS.map(([r,label])=>link(r,label)).join('')+'</nav></section>';
    }
    function renderHome() {
        if(!own())return renderExplore();
        return (state.deletion?'<div class="clan-warning">Exclusão agendada para '+esc(date(state.deletion))+'. '+btn('cancel-delete','Cancelar exclusão')+'</div>':'')+
            '<div class="clan-home-grid">'+summary()+
            '<section class="clan-members"><div class="clan-line"><h2>Membros ('+state.members.length+'/'+level(own()).capacity+')</h2></div><div data-filter-result>'+memberRows()+'</div></section>'+
            '<div class="clan-home-discover">'+link('explore','Explorar clãs','clan-secondary')+'</div></div>';
    }
    function renderExplore() {
        return '<div class="clan-heading">'+(home?'':back(''))+'<h1>Explorar clãs</h1><div class="clan-actions">'+link('inbox','Convites'+(state.received.length?' ('+state.received.length+')':''),'clan-secondary')+(!own()?link('create','Criar clã','clan-primary'):'')+'</div></div>'+
            (own()?searchBox('Pesquisar clãs...'):'')+'<div class="clan-explore-controls"><h2>'+ (query?'Resultados':'Clãs recomendados')+'</h2>'+link('ranking','Ranking','clan-text-link')+'</div><div data-filter-result class="clan-explore-list">'+exploreRows()+'</div>';
    }
    function exploreRows() {
        return DISCOVERY.filter(c=>matches(c.name+' '+c.tag+' '+c.game)).map(c=>'<a class="clan-discover-card" href="'+path('info/'+c.id)+'"><div class="clan-discover-head">'+emblem(c)+'<div><strong>'+esc(c.name)+'</strong><small>'+esc(c.tag)+' · '+esc(player(c.leader))+'</small></div><div class="clan-discover-meta"><strong>'+esc(level(c).label)+'</strong><small>'+c.members+'/'+level(c).capacity+' membros</small></div></div><p>'+esc(c.description)+'</p><small>'+esc(c.game)+' · '+modeNames[c.entry]+'</small></a>').join('')||empty('Nenhum clã encontrado.');
    }
    function renderInfo() {
        const c=params.id?DISCOVERY.find(c=>String(c.id)===params.id):own();
        if(!c)return title('Informações do clã','explore')+empty('Clã não encontrado.');
        const foreign=!!params.id, members=foreign?c.members:state.members.length;
        const pending=state.sentRequests.includes(c.id), full=members>=level(c).capacity;
        const disabled=own()||pending||full||c.entry==='private';
        const label=own()?'Você já participa de um clã':pending?'Solicitação enviada':full?'Clã lotado':c.entry==='private'?'Clã privado':c.entry==='open'?'Entrar no clã':'Solicitar entrada';
        return title('Informações do clã',foreign?'explore':'')+'<section class="clan-block"><div class="clan-summary-top">'+emblem(c)+'<div class="clan-summary-name"><h2>'+esc(c.name)+'</h2><p>'+esc(c.tag)+' · '+modeNames[c.entry]+'</p><p>'+n(c.xp)+' XP · '+members+'/'+level(c).capacity+' membros</p></div><button class="clan-level" data-action="levels" data-id="'+c.id+'">'+esc(level(c).label)+'<small>Nível '+c.level+'</small></button></div><div class="clan-tags"><span>'+esc(c.game)+'</span><span>'+esc(c.focus)+'</span></div></section><section class="clan-block"><h2>Liderança</h2><div class="clan-leaders">'+(foreign?[{id:c.leader,role:'Líder'}]:state.members.filter(m=>m.role!=='Membro')).map(m=>'<a href="'+profile(m.id)+'">'+avatar(m.id)+'<strong>'+esc(player(m.id))+'</strong><small>'+esc(m.role)+'</small></a>').join('')+'</div></section><section class="clan-block"><h2>Introdução</h2><p class="clan-description">'+esc(c.description||'Sem descrição.')+'</p>'+(c.requirements?'<h2>Requisitos</h2><p>'+esc(c.requirements)+'</p>':'')+'</section>'+
            (foreign?'<div class="clan-footer">'+btn('join',label,'data-id="'+c.id+'" '+(disabled?'disabled':''),'clan-primary')+'</div>':state.role!=='Líder'?'<div class="clan-footer">'+link('settings/leave','Sair do clã','clan-secondary')+'</div>':'');
    }
    function renderMembers() {return title('Membros do clã')+'<div class="clan-line"><span>'+state.members.length+'/'+level(own()).capacity+' membros</span>'+(permit('invite')?link('settings/invite','Convidar','clan-primary'):'')+'</div>'+searchBox('Pesquisar membro')+'<div data-filter-result>'+memberRows()+'</div>';}
    const tab = (value,label,selected,action) => btn(action,label,'data-value="'+value+'" aria-pressed="'+(selected===value)+'"');
    function canChoose(t) {
        if(t.kind==='team')return permit('team')&&(state.classes.Equipe||['S']).includes(t.grade);
        return permit('personal')&&(state.role==='Líder'||state.classes[state.role]?.includes(t.grade));
    }
    function taskProgress(value,max) {
        return '<div class="clan-task-progress"><progress aria-label="Progresso da tarefa" value="'+value+'" max="'+max+'"></progress><small>'+value+'/'+max+'</small></div>';
    }
    function taskRows() {
        const list=state.tasks.filter(t=>t.kind===taskKind);
        const bonus=taskKind==='member'?'<div class="clan-task"><span class="clan-grade">★</span><div class="clan-task-copy"><strong>Complete as 3 tarefas</strong><small>+35% de XP e Tokens</small>'+taskProgress(list.filter(t=>t.status==='claimed').length,3)+'</div>'+btn('bonus',state.bonus?'Resgatada':'Resgatar',''+(state.bonus||!list.every(t=>t.status==='claimed')||state.deletion?'disabled':''),'clan-primary')+'</div>':'';
        return bonus+list.map(t=>{
            const label={available:'Aceitar',active:'Em andamento',complete:'Resgatar',claimed:'Resgatada'}[t.status];
            const disabled=['active','claimed'].includes(t.status)||state.deletion||(!canChoose(t)&&t.status==='available');
            return '<div class="clan-task"><span class="clan-grade">'+t.grade+'</span><div class="clan-task-copy"><strong>'+esc(t.title)+'</strong><small>'+n(t.xp)+' XP · '+n(t.xp)+' Tokens</small>'+taskProgress(t.progress,t.target)+'</div>'+btn('task',label,'data-id="'+t.id+'" '+(disabled?'disabled':''),'clan-primary')+'</div>';
        }).join('');
    }
    function renderTasks() {
        const disabled=state.deletion||taskKind==='team'&&!permit('refresh')||!state.tasks.some(t=>t.kind===taskKind&&t.status==='available'&&canChoose(t));
        return title('Tarefas','',iconButton('task-help','Como funciona','event-info'))+'<div class="clan-tabs">'+tab('member','Membro',taskKind,'task-kind')+tab('team','Equipe',taskKind,'task-kind')+'</div><div class="clan-line clan-timer"><span>Atualização em <strong data-countdown></strong></span>'+iconButton('refresh','Atualizar tarefas','refresh',disabled?'disabled':'')+'</div><div class="clan-task-list">'+taskRows()+'</div>';
    }
    function renderShop() {
        const list=CATALOG.filter(i=>category==='Todos'||i.type===category);
        const balance='<div class="clan-shop-balance" aria-label="Saldo de Tokens: '+n(state.tokens)+'"><strong>'+n(state.tokens)+'</strong></div>';
        return title('Loja do clã','',balance)+'<div class="clan-shop-layout"><div class="clan-skin-preview">'+(PEOPLE[ME].skinRender?'<img src="'+esc(PEOPLE[ME].skinRender)+'" alt="Skin atual">':'<span>Prévia indisponível</span>')+'</div><div class="clan-shop-items"><div class="clan-tabs">'+['Todos','Roupas','Acessórios','Personagem'].map(k=>tab(k,k,category,'shop-category')).join('')+'</div><div class="clan-products">'+(list.map(i=>{
            const owned=state.inventory.includes(i.id), locked=own().level<i.level, equipped=state.equipped[i.type]===i.id;
            const check=owned?'<button class="clan-product-check" type="button" data-action="equip" data-id="'+i.id+'" aria-pressed="'+equipped+'" aria-label="'+(equipped?'Equipado: ':'Equipar: ')+esc(i.name)+'" title="'+(equipped?'Equipado':'Equipar')+'" '+(state.deletion?'disabled':'')+'><img src="./assets/icons/event-check.svg" alt=""></button>':'';
            return '<article class="clan-product'+(owned?' owned':'')+'"><div class="clan-product-image">'+(i.image?'<img src="'+esc(i.image)+'" alt="">':'<span>Sem imagem</span>')+check+'</div><strong>'+esc(i.name)+'</strong><small>'+(owned?'Adquirido':locked?'Desbloqueia no nível '+i.level:n(i.price)+' Tokens')+'</small>'+(owned?'':btn('buy',locked?'Bloqueado':'Comprar','data-id="'+i.id+'" '+(state.deletion||locked||state.tokens<i.price?'disabled':''),'clan-primary'))+'</article>';
        }).join('')||empty('Nenhum item nesta categoria.'))+'</div></div></div>';
    }
    function rankRows() {
        const key=period==='all'?'xp':period;
        const all=[...DISCOVERY.filter(c=>c.id!==own()?.id),...(own()?[{...own(),members:state.members.length}]:[])].sort((a,b)=>b[key]-a[key]);
        return all.map((c,i)=>'<a class="clan-rank-row '+(c.id===own()?.id?'own':'')+'" href="'+path(c.id===own()?.id?'info':'info/'+c.id)+'"><span class="clan-rank-position">'+(RANK_IMAGES[i+1]?'<img src="'+esc(RANK_IMAGES[i+1])+'" alt="'+(i+1)+'º lugar">':(i+1))+'</span>'+emblem(c)+'<div class="clan-person-text"><strong>'+esc(c.name)+'</strong><small>'+n(c[key])+' pontos</small></div><strong class="clan-rank-tier">'+esc(level(c).label)+'</strong></a>').join('');
    }
    function renderRanking() {
        const key=period==='all'?'xp':period;
        const ownRank=own()?1+DISCOVERY.filter(c=>c.id!==own().id&&c[key]>own()[key]).length:0;
        return title('Ranking de clãs')+'<div class="clan-tabs">'+tab('weekly','Semanal',period,'ranking-period')+tab('monthly','Mensal',period,'ranking-period')+tab('all','Geral',period,'ranking-period')+'</div><div class="clan-rank-list">'+rankRows()+'</div>'+(own()?'<div class="clan-own-rank"><span>'+ownRank+'º</span>'+emblem(own())+'<div><strong>'+esc(own().name)+'</strong><small>'+n(own()[key])+' pontos</small></div></div>':'');
    }
    function renderNotices() {
        return title('Avisos')+(permit('notices')?'<form data-form="notice" class="clan-form">'+field('Título','title','',80,false,true)+field('Aviso','text','',800,true,true)+'<button class="clan-primary" type="submit">Publicar aviso</button></form>':'')+'<h2>Histórico de avisos</h2>'+state.notices.map(a=>'<article class="clan-notice"><div class="clan-line"><strong>'+esc(a.title)+'</strong>'+(permit('notices')?btn('delete-notice','Excluir','data-id="'+a.id+'"','clan-danger-text'):'')+'</div><small>'+esc(player(a.author))+' · '+esc(date(a.time))+'</small><p>'+esc(a.text)+'</p></article>').join('')+(state.notices.length?'':empty('Nenhum aviso publicado.'));
    }
    function renderDonations() {
        const spans={day:86400000,week:604800000,month:2592000000};
        const members=contributionPeriod==='all'?state.members:state.members.map(m=>({
            ...m,xp:state.history.filter(h=>h.player===m.id&&Date.now()-h.time<spans[contributionPeriod]).reduce((total,h)=>total+h.xp,0)
        }));
        const l=level(own());
        const today=new Date().toDateString();
        const dailyXP=state.history.filter(h=>new Date(h.time).toDateString()===today).reduce((sum,h)=>sum+h.xp,0);
        return title('Doações')+'<section class="clan-block"><h2>Meta diária de XP</h2><div class="clan-progress-label"><progress max="'+l.dailyGoal+'" value="'+Math.min(dailyXP,l.dailyGoal)+'" aria-label="Meta diária de XP"></progress><strong>'+n(dailyXP)+' / '+n(l.dailyGoal)+' XP</strong></div><div class="clan-metrics"><div><small>Minha contribuição</small><strong>'+n(state.members.find(m=>m.id===ME)?.xp)+' XP</strong></div><div><small>Tokens</small><strong>'+n(state.tokens)+'</strong></div><div><small>Doações hoje</small><strong>'+state.donated+'/100</strong></div></div><div class="clan-actions">'+btn('open-donation',donationOpen?'Cancelar':'Doar','aria-expanded="'+donationOpen+'" '+(!permit('donate')&&!donationOpen?'disabled':''),donationOpen?'clan-secondary':'clan-primary')+'</div>'+(donationOpen?donationForm():'')+'</section>'+
            '<section class="clan-block"><h2>Histórico de contribuições</h2>'+historySection()+'</section><h2>Contribuição por membro</h2><div class="clan-tabs">'+[['day','Diária'],['week','Semanal'],['month','Mensal'],['all','Geral']].map(([k,l])=>tab(k,l,contributionPeriod,'contribution-period')).join('')+'</div><div>'+memberRows(members)+'</div>';
    }
    function donationForm() {
        const max=Math.max(0,Math.min(100-state.donated,state.cubbies)), rate=level(own()).rate;
        return '<form class="clan-form clan-donation-form" data-form="donate"><div class="clan-metrics"><div><small>Saldo</small><strong class="sb-donation-balance"><img src="./assets/recharge/CUBIX_Moeda.png" alt="">'+n(state.cubbies)+' Cubbies</strong></div><div><small>Limite de hoje</small><strong>'+state.donated+'/100</strong></div></div><p>1 Cubbie = '+rate+' XP e '+rate+' Tokens</p><label class="clan-field">Quantidade de Cubbies<input class="sb-coin-input" data-donation-number name="amount" type="number" min="1" max="'+max+'" value="'+Math.min(max,10)+'" required '+(max<=0?'disabled':'')+'></label><input data-donation-slider type="range" min="'+(max?1:0)+'" max="'+max+'" value="'+Math.min(max,10)+'" aria-label="Quantidade de Cubbies" '+(max<=0?'disabled':'')+'><div class="clan-line"><span>Experiência recebida</span><strong data-donation-xp>'+n(Math.min(max,10)*rate)+' XP</strong></div><div class="clan-line"><span>Tokens recebidos</span><strong data-donation-tokens>'+n(Math.min(max,10)*rate)+'</strong></div><button class="clan-primary" type="submit" '+(!permit('donate')||max<=0?'disabled':'')+'>Doar</button></form>';
    }
    function historySection() {
        const spans={day:86400000,week:604800000,month:2592000000};
        const list=state.history.filter(h=>(historyKind==='all'||h.kind===historyKind)&&(!spans[historyPeriod]||Date.now()-h.time<spans[historyPeriod]));
        return '<div class="clan-tabs">'+[['all','Todas'],['Doação','Doações'],['Tarefa','Tarefas']].map(([k,l])=>tab(k,l,historyKind,'history-kind')).join('')+'</div><div class="clan-line"><strong>Total: '+n(list.reduce((sum,h)=>sum+h.xp,0))+' XP</strong><select data-history-period aria-label="Período">'+options([['all','Geral'],['day','Hoje'],['week','Semana'],['month','Mês']],historyPeriod)+'</select></div>'+list.map(h=>'<div class="clan-member">'+avatar(h.player)+'<div class="clan-person-text"><strong>'+esc(player(h.player))+'</strong><small>'+h.kind+' · '+esc(date(h.time))+'</small></div><strong>+'+n(h.xp)+' XP</strong></div>').join('')+(list.length?'':empty('Nenhuma contribuição no período.'));
    }
    function clanForm(create=false) {
        const c=formDraft|| (create?{name:'',tag:'',description:'',requirements:'',game:'',focus:'Social',entry:'request'}:own());
        return title(create?'Criar clã':'Editar informações',create?'explore':'settings')+
            (editorVisible?'<div data-emblem-editor></div>':('<form data-form="'+(create?'create':'edit')+'" class="clan-form">'+(create?'<div class="clan-line">'+emblem({...c,name:c.name||'Clã',emblem:editorPixels})+btn('create-emblem',editorPixels?'Editar emblema':'Criar emblema')+'</div>':'')+
            field('Nome do clã','name',c.name,24,false,true)+field('Tag','tag',c.tag,6,false,true)+field('Introdução','description',c.description,300,true)+field('Requisitos','requirements',c.requirements,300,true)+field('Jogo principal','game',c.game,40)+select('Foco','focus',[['Social','Social'],['Competitivo','Competitivo'],['Casual','Casual']],c.focus)+select('Entrada','entry',Object.entries(modeNames),c.entry)+'<button class="clan-primary" type="submit">'+(create?'Criar clã':'Salvar alterações')+'</button></form>'));
    }
    const settingsItems=[
        ['edit','Editar informações','edit'],['emblem','Editar emblema','leader'],
        ['invite','Convidar membros','invite'],['requests','Pedidos de entrada','requests'],
        ['roles','Gerenciar cargos','roles'],['remove','Remover membros','remove'],
        ['permissions','Permissões','leader'],['audit','Histórico administrativo','audit'],
        ['transfer','Transferir liderança','leader'],['delete','Excluir clã','leader'],['leave','Sair do clã','member']
    ];
    function renderSettings() {
        return title('Configurações do clã')+'<div class="clan-settings-list">'+settingsItems.filter(([,,perm])=>perm==='leader'?state.role==='Líder':perm==='member'?state.role!=='Líder':allowed(state,perm)).map(([route,label])=>listLink('settings/'+route,label,route==='requests'&&state.requests.length?String(state.requests.length):'')).join('')+'</div>';
    }
    function candidateRows() {
        const ids=Object.keys(PEOPLE).map(Number).filter(id=>id!==ME&&!state.members.some(m=>m.id===id)&&matches(player(id)+' '+id));
        return ids.map(id=>'<div class="clan-member">'+avatar(id)+'<a class="clan-person-text" href="'+profile(id)+'"><strong>'+esc(player(id))+'</strong><small>ID: '+id+'</small></a>'+btn('invite',state.invites.includes(id)?'Convidado':'Convidar','data-id="'+id+'" '+(state.invites.includes(id)||!permit('invite')?'disabled':''),'clan-primary')+'</div>').join('')||empty('Nenhum jogador encontrado.');
    }
    function requestRows() {
        return state.requests.map(r=>'<div class="clan-member">'+avatar(r.id)+'<a class="clan-person-text" href="'+profile(r.id)+'"><strong>'+esc(player(r.id))+'</strong><small>Solicitou entrada · '+esc(date(r.time))+'</small></a><div class="clan-actions">'+btn('reject-request','Recusar','data-id="'+r.id+'" '+(!permit('requests')?'disabled':''))+btn('accept-request','Aceitar','data-id="'+r.id+'" '+(!permit('requests')||state.members.length>=level(own()).capacity?'disabled':''),'clan-primary')+'</div></div>').join('')||empty('Nenhum pedido de entrada.');
    }
    function renderInbox() {
        return title('Convites e pedidos')+(own()&&allowed(state,'requests')?'<h2>Pedidos de entrada</h2>'+requestRows():'')+
            '<h2>Convites recebidos</h2>'+state.received.map(r=>{const c=DISCOVERY.find(c=>c.id===r.clanId);return c?'<div class="clan-member">'+emblem(c)+'<a class="clan-person-text" href="'+path('info/'+c.id)+'"><strong>'+esc(c.name)+'</strong><small>'+esc(date(r.time))+'</small></a><div class="clan-actions">'+btn('reject-invite','Recusar','data-id="'+c.id+'"')+btn('accept-invite','Aceitar','data-id="'+c.id+'" '+(own()||c.members>=level(c).capacity?'disabled':''),'clan-primary')+'</div></div>':'';}).join('')+(state.received.length?'':empty('Nenhum convite recebido.'))+
            '<h2>Solicitações enviadas</h2>'+state.sentRequests.map(id=>{const c=DISCOVERY.find(c=>c.id===id);return c?'<div class="clan-member">'+emblem(c)+'<a class="clan-person-text" href="'+path('info/'+c.id)+'"><strong>'+esc(c.name)+'</strong><small>Aguardando aprovação</small></a>'+btn('cancel-request','Cancelar','data-id="'+id+'"')+'</div>':'';}).join('')+(state.sentRequests.length?'':empty('Nenhuma solicitação enviada.'));
    }
    function manageable() { return state.members.filter(m=>m.id!==ME&&m.role!=='Líder'&&(state.role==='Líder'||ROLES.indexOf(m.role)>ROLES.indexOf(state.role))); }
    function renderRoles() {
        const l=level(own());
        return title('Gerenciar cargos','settings')+'<div class="clan-metrics"><div><small>Admins</small><strong>'+state.members.filter(m=>m.role==='Admin').length+'/'+l.admins+'</strong></div><div><small>Moderadores</small><strong>'+state.members.filter(m=>m.role==='Moderador').length+'/'+l.mods+'</strong></div></div><form data-form="roles" class="clan-form">'+manageable().map(m=>'<label class="clan-member">'+avatar(m.id)+'<div class="clan-person-text"><strong>'+esc(player(m.id))+'</strong><small>'+esc(m.role)+'</small></div><select name="role-'+m.id+'" aria-label="Cargo de '+esc(player(m.id))+'">'+options(ROLES.slice(state.role==='Líder'?1:ROLES.indexOf(state.role)+1).map(r=>[r,r]),m.role)+'</select></label>').join('')+'<button class="clan-primary" '+(!permit('roles')?'disabled':'')+'>Salvar cargos</button></form>';
    }
    function renderPermissions() {
        const role=permissionRole;
        const general=role==='Equipe'?'':'<section class="clan-block"><h2>Permissões gerais</h2>'+Object.entries(PERMISSIONS).map(([key,label])=>'<label class="clan-permission"><span>'+label+'</span><input type="checkbox" name="'+role+':'+key+'" '+(state.permissions[role]?.[key]?'checked':'')+'></label>').join('')+'</section>';
        const grades='<section class="clan-block"><h2>Classes de tarefa permitidas</h2><div class="clan-grade-options">'+GRADES.map(g=>'<label><input type="checkbox" name="'+role+':grade:'+g+'" '+((state.classes[role]||['S']).includes(g)?'checked':'')+'>'+g+'</label>').join('')+'</div></section>';
        return title('Permissões','settings')+'<div class="clan-tabs">'+['Membro','Moderador','Admin','Equipe'].map(r=>tab(r,r,role,'permission-role')).join('')+'</div><form data-form="permissions" class="clan-form">'+general+grades+'<button class="clan-primary" type="submit" '+(state.deletion?'disabled':'')+'>Salvar permissões</button></form>';
    }
    function renderRemove() {
        return title('Remover membros','settings')+manageable().map(m=>'<div class="clan-member">'+avatar(m.id)+'<div class="clan-person-text"><strong>'+esc(player(m.id))+'</strong><small>'+esc(m.role)+'</small></div>'+btn('remove-member','Remover','data-id="'+m.id+'" '+(!permit('remove')?'disabled':''),'clan-danger-text')+'</div>').join('')+(manageable().length?'':empty('Nenhum membro que possa ser removido.'));
    }
    function renderTransfer() {
        return title('Transferir liderança','settings')+(state.transfer?'<section class="clan-block"><strong>Aguardando '+esc(player(state.transfer))+' aceitar a liderança.</strong><p>Você continua líder até a aceitação.</p>'+btn('cancel-transfer','Cancelar solicitação')+'</section>':'<form class="clan-form" data-form="transfer">'+select('Novo líder','recipient',state.members.filter(m=>m.id!==ME).map(m=>[String(m.id),player(m.id)]),'')+'<p class="clan-muted">Simulação local: use a palavra DEMO para confirmar, nunca sua senha real.</p><label class="clan-field">Confirmação<input name="confirm" type="password" required autocomplete="off"></label><button class="clan-primary" '+(state.deletion||state.members.length<2?'disabled':'')+'>Solicitar transferência</button></form>');
    }
    function renderDelete() {
        return title('Excluir clã','settings')+(state.deletion?'<section class="clan-warning"><strong>Exclusão agendada</strong><p>'+esc(date(state.deletion))+'</p>'+btn('cancel-delete','Cancelar exclusão')+'</section>':'<form data-form="delete" class="clan-form"><div class="clan-warning"><strong>Esta ação é irreversível após 7 dias.</strong><p>O clã ficará congelado e a exclusão poderá ser cancelada durante esse período.</p></div><label class="clan-field">Confirme digitando o nome do clã<input name="name" required></label><p class="clan-muted">Simulação local: use DEMO, nunca sua senha real.</p><label class="clan-field">Confirmação<input type="password" name="confirm" required autocomplete="off"></label><button type="submit" class="clan-danger">Agendar exclusão</button></form>');
    }
    function renderAudit() {
        return title('Histórico administrativo','settings')+state.audit.map(a=>'<div class="clan-notice"><strong>'+esc(a.text)+'</strong><small>'+esc(date(a.time))+'</small></div>').join('')+(state.audit.length?'':empty('Nenhuma atividade registrada.'));
    }
    function resetMembership(c,role,members) {
        const fresh=initialState();
        Object.assign(state,{clan:c,role,members,permissions:fresh.permissions,classes:fresh.classes,tasks:fresh.tasks.map(t=>({...t,progress:0,status:'available'})),bonus:false,refreshIndex:0,history:[],notices:[],requests:[],invites:[],sentRequests:[],transfer:null,deletion:null,audit:[]});
    }
    function joinClan(c) {
        if(own()||c.members>=level(c).capacity)return;
        resetMembership({...c},'Membro',[{id:c.leader,role:'Líder',xp:0},{id:ME,role:'Membro',xp:0}]);
        record('Você entrou no clã.');persist();go('');
    }
    const privatePages = ['members','tasks','tasks/member','tasks/team','shop','inventory','notices','donations','donations/donate','donations/history','settings'];
    function render() {
        nav.innerHTML=navigation();
        root.dataset.owned=String(!!own());
        updateClanHeader(state);
        let html;
        if(!own()&&(privatePages.includes(page)||page.startsWith('settings/')))html=title('Clãs')+empty('Você ainda não participa de um clã.')+link('explore','Explorar clãs','clan-primary');
        else if(page.startsWith('settings/')){
            const item=settingsItems.find(([r])=>page==='settings/'+r);
            const p=item?.[2];
            if(!p||!(p==='leader'?state.role==='Líder':p==='member'?state.role!=='Líder':allowed(state,p)))html=title('Configurações','settings')+empty('Você não tem permissão para acessar esta área.');
        }
        if(html===undefined){
            const handlers={
                '':renderHome,home:renderHome,explore:renderExplore,info:renderInfo,members:renderMembers,
                tasks:renderTasks,'tasks/member':renderTasks,'tasks/team':renderTasks,
                shop:renderShop,inventory:renderShop,ranking:renderRanking,notices:renderNotices,
                donations:renderDonations,'donations/donate':renderDonations,'donations/history':renderDonations,
                inbox:renderInbox,create:()=>own()?title('Criar clã','explore')+empty('Você já participa de um clã.'):clanForm(true),
                settings:renderSettings,'settings/edit':()=>clanForm(false),
                'settings/emblem':()=>title('Editar emblema','settings')+'<div data-emblem-editor></div>',
                'settings/invite':()=>title('Convidar membros','settings')+searchBox('Nickname ou ID')+'<div data-filter-result>'+candidateRows()+'</div>',
                'settings/requests':()=>title('Pedidos de entrada','settings')+requestRows(),
                'settings/roles':renderRoles,'settings/remove':renderRemove,'settings/permissions':renderPermissions,'settings/audit':renderAudit,
                'settings/transfer':renderTransfer,'settings/delete':renderDelete,
                'settings/leave':()=>title('Sair do clã','settings')+'<div class="clan-warning"><p>Você perderá acesso às tarefas, à loja e ao bate-papo deste clã.</p>'+btn('leave','Sair do clã','','clan-danger')+'</div>'
            };
            html=(handlers[page]||renderHome)();
        }
        content.innerHTML=html;
        const edit=content.querySelector('[data-emblem-editor]');
        if(edit)mountEmblem(edit,page==='create'?editorPixels:own()?.emblem,signal,pixels=>{
            if(page==='create'){editorPixels=pixels;editorVisible=false;render();return;}
            if(state.role!=='Líder'||state.deletion)return notify('Você não tem permissão.');
            own().emblem=pixels;record('Emblema atualizado.');persist();go('settings');
        });
        countdown();
    }
    function countdown() {
        const el=content.querySelector('[data-countdown]');
        if(!el)return;
        const seconds=Math.max(0,Math.floor((state.resetAt-Date.now())/1000));
        el.textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
    }
    function refreshFilter(value) {
        query=value.trim().toLowerCase();
        const result=content.querySelector('[data-filter-result]');
        if(result)result.innerHTML=discovery?exploreRows():page==='settings/invite'?candidateRows():memberRows();
        const label=content.querySelector('.clan-explore-controls h2');
        if(label)label.textContent=query?'Resultados':'Clãs recomendados';
    }
    function updateSearch() {
        if(!headerSearch||own()||!discovery)return;
        headerSearch.placeholder='Pesquisar clãs...';
        headerSearch.setAttribute('aria-label',headerSearch.placeholder);
        headerSearch.addEventListener('input',evt=>refreshFilter(evt.target.value),{signal});
    }
    content.addEventListener('input',event=>{
        if(event.target.matches('[data-local-search]'))refreshFilter(event.target.value);
        if(event.target.matches('[data-donation-slider],[data-donation-number]')){
            const number=content.querySelector('[data-donation-number]'),slider=content.querySelector('[data-donation-slider]');
            if(event.target===slider)number.value=slider.value;else slider.value=number.value;
            const amount=Math.max(0,Math.min(Number(number.max),Number(number.value)||0));
            const xp=amount*level(own()).rate;
            content.querySelector('[data-donation-xp]').textContent=n(xp)+' XP';
            content.querySelector('[data-donation-tokens]').textContent=n(xp);
        }
    },{signal});
    content.addEventListener('change',event=>{
        if(event.target.matches('[data-history-period]')){historyPeriod=event.target.value;render();}
    },{signal});
    content.addEventListener('click',event=>{
        const b=event.target.closest('[data-action]');if(!b||b.disabled)return;
        const a=b.dataset.action, id=Number(b.dataset.id), value=b.dataset.value;
        if(a==='levels'){
            const c=id?DISCOVERY.find(c=>c.id===id)||own():own();
            if(!c)return;
            dialog.innerHTML='<form method="dialog"><h2>Níveis do clã</h2><div class="clan-level-list">'+Array.from({length:20},(_,i)=>{const l=levelInfo(i+1);return '<div class="clan-line '+(i+1===c.level?'current':'')+'"><strong>'+l.label+'</strong><small>'+l.capacity+' membros · '+l.rate+' XP/Cubbie</small></div>';}).join('')+'</div><button value="cancel">Fechar</button></form>';dialog.showModal();return;
        }
        if(a==='task-help'){
            dialog.innerHTML='<form method="dialog"><h2>Como funcionam as tarefas?</h2><p>Complete três tarefas individuais por dia para obter XP e Tokens e resgatar o bônus de 35%. As tarefas de equipe exigem colaboração e têm recompensas maiores.</p><p>As classes C, B, A e S aumentam a dificuldade e as recompensas. Apenas tarefas disponíveis podem ser atualizadas.</p><button value="cancel">Fechar</button></form>';dialog.showModal();return;
        }
        if(a==='open-donation'){
            donationOpen=!donationOpen;
            render();
            if(donationOpen)content.querySelector('[data-donation-number]')?.focus({preventScroll:true});
            return;
        }
        if(a==='task-kind'){taskKind=value;render();return;}
        if(a==='ranking-period'){period=value;render();return;}
        if(a==='shop-category'){category=value;render();return;}
        if(a==='history-kind'){historyKind=value;render();return;}
        if(a==='contribution-period'){contributionPeriod=value;render();return;}
        if(a==='permission-role'){permissionRole=value;render();return;}
        if(a==='create-emblem'){formDraft=Object.fromEntries(new FormData(b.closest('form')));editorVisible=true;render();return;}
        if(a==='join'){
            const c=DISCOVERY.find(c=>c.id===id);
            if(!c||own()||state.sentRequests.includes(id)||c.members>=level(c).capacity||c.entry==='private')return;
            if(c.entry==='open')confirmDialog('Entrar no clã','Participar de '+c.name+'?','Entrar',()=>joinClan(c));
            else {state.sentRequests.push(id);changed('Solicitação enviada.');}
            return;
        }
        if(a==='accept-invite'){
            const c=DISCOVERY.find(c=>c.id===id);
            if(c&&!own()&&state.received.some(r=>r.clanId===id)&&c.members<level(c).capacity){
                state.received=state.received.filter(r=>r.clanId!==id);joinClan(c);
            }return;
        }
        if(a==='reject-invite'){state.received=state.received.filter(r=>r.clanId!==id);changed('Convite recusado.');return;}
        if(a==='cancel-request'){state.sentRequests=state.sentRequests.filter(i=>i!==id);changed('Solicitação cancelada.');return;}
        if(!own())return;
        if(a==='cancel-delete'&&state.role==='Líder'){state.deletion=null;record('Exclusão cancelada.');changed('Exclusão cancelada.');return;}
        if(state.deletion)return notify('O clã está congelado.');
        if(a==='task'){
            const t=state.tasks.find(t=>t.id===b.dataset.id);
            if(!t)return;
            if(t.status==='available'&&canChoose(t)){t.status='active';changed('Tarefa aceita.');}
            else if(t.status==='complete'){t.status='claimed';addXP(state,t.xp,'Tarefa');changed('Recompensa resgatada.');}
        }else if(a==='bonus'){
            const tasks=state.tasks.filter(t=>t.kind==='member');
            if(!state.bonus&&tasks.every(t=>t.status==='claimed')){state.bonus=true;addXP(state,Math.round(tasks.reduce((sum,t)=>sum+t.xp,0)*0.35),'Tarefa');changed('Bônus resgatado.');}
        }else if(a==='refresh'){
            if(taskKind==='team'&&!permit('refresh')||taskKind==='member'&&!permit('personal'))return;
            state.refreshIndex++;
            state.tasks=state.tasks.map((t,i)=>t.kind===taskKind&&t.status==='available'&&canChoose(t)?task(t.id,t.kind==='team'?'S':GRADES[(i+state.refreshIndex)%4],t.kind,i+state.refreshIndex):t);
            changed('Tarefas disponíveis atualizadas.');
        }else if(a==='buy'){
            const item=CATALOG.find(i=>i.id===id);
            if(!item||state.inventory.includes(id)||own().level<item.level||state.tokens<item.price)return;
            confirmDialog('Comprar item',item.name+' por '+n(item.price)+' Tokens?','Comprar',()=>{state.tokens-=item.price;state.inventory.push(id);changed('Item adquirido.');});
        }else if(a==='equip'&&state.inventory.includes(id)){
            const item=CATALOG.find(i=>i.id===id);if(item){state.equipped[item.type]=id;changed('Item equipado no protótipo.');}
        }else if(a==='delete-notice'&&permit('notices')){
            confirmDialog('Excluir aviso','O aviso será removido do histórico.','Excluir',()=>{state.notices=state.notices.filter(x=>x.id!==id);record('Aviso excluído.');changed('Aviso excluído.');});
        }else if(a==='invite'&&permit('invite')&&PEOPLE[id]&&!state.invites.includes(id)&&!state.members.some(m=>m.id===id)){
            state.invites.push(id);record('Convite enviado a '+player(id)+'.');changed('Convite enviado.');
        }else if(['reject-request','accept-request'].includes(a)&&permit('requests')&&state.requests.some(r=>r.id===id)){
            if(a==='accept-request'){if(state.members.length>=level(own()).capacity)return notify('O clã está lotado.');state.members.push({id,role:'Membro',xp:0});}
            state.requests=state.requests.filter(r=>r.id!==id);
            record(player(id)+(a==='accept-request'?' entrou no clã.':' teve a solicitação recusada.'));changed(a==='accept-request'?'Pedido aceito.':'Pedido recusado.');
        }else if(a==='remove-member'&&permit('remove')&&manageable().some(m=>m.id===id)){
            confirmDialog('Remover membro','Remover '+player(id)+' do clã?','Remover',data=>{state.members=state.members.filter(m=>m.id!==id);record(player(id)+' foi removido: '+(data.get('reason')||'sem motivo informado'));changed('Membro removido.');},field('Motivo da remoção','reason','',300,true,true));
        }else if(a==='cancel-transfer'&&state.role==='Líder'){state.transfer=null;record('Transferência cancelada.');changed('Solicitação cancelada.');}
        else if(a==='leave'&&state.role!=='Líder'){
            confirmDialog('Sair do clã','Confirma que deseja sair?','Sair',()=>{resetMembership(null,'Membro',[]);persist();go('');});
        }
    },{signal});

    content.addEventListener('submit',event=>{
        const form=event.target.closest('[data-form]');if(!form)return;
        event.preventDefault();const data=new FormData(form), values=Object.fromEntries(data);
        const kind=form.dataset.form;
        if(kind==='create'||kind==='edit'){
            if(kind==='create'?!!own():!permit('edit'))return;
            const name=values.name.trim(),tag=values.tag.trim();
            if(!name||!tag)return notify('Preencha o nome e a tag.');
            if(kind==='create'&&!editorPixels?.some(Boolean))return notify('Crie e salve um emblema primeiro.');
            const details={...values,name,tag};
            if(kind==='create'){
                resetMembership({id:Date.now(),...details,emblem:editorPixels,level:1,xp:0,weekly:0,monthly:0},'Líder',[{id:ME,role:'Líder',xp:0}]);
                record('Clã criado.');persist();go('');
            }else{Object.assign(own(),details);record('Informações do clã atualizadas.');persist();go('settings');}
            return;
        }
        if(!own()||state.deletion)return;
        if(kind==='donate'){
            const amount=Number(values.amount);
            if(!canDonate(state,amount))return notify('Quantidade inválida ou limite de doação atingido.');
            confirmDialog('Confirmar doação','Doar '+amount+' Cubbies ao clã?','Doar',()=>{if(donate(state,amount)){donationOpen=false;changed('Doação realizada no protótipo.');}});return;
        }
        if(kind==='notice'&&permit('notices')){
            if(!values.title.trim()||!values.text.trim())return notify('Preencha o título e o aviso.');
            state.notices.unshift({id:Date.now(),title:values.title.trim(),text:values.text.trim(),author:ME,time:Date.now()});record('Aviso publicado.');changed('Aviso publicado.');
        }else if(kind==='roles'&&permit('roles')){
            const members=state.members.map(m=>{const role=values['role-'+m.id];return manageable().some(a=>a.id===m.id)&&ROLES.slice(state.role==='Líder'?1:ROLES.indexOf(state.role)+1).includes(role)?{...m,role}:m;});
            const l=level(own());
            if(members.filter(m=>m.role==='Admin').length>l.admins||members.filter(m=>m.role==='Moderador').length>l.mods)return notify('Limite de cargos excedido.');
            for(const m of members){const prev=state.members.find(x=>x.id===m.id);if(prev.role!==m.role)record(player(m.id)+' passou a ser '+m.role+'.');}
            state.members=members;changed('Cargos salvos.');
        }else if(kind==='permissions'&&state.role==='Líder'){
            const role=permissionRole;
            if(role!=='Equipe')state.permissions[role]=Object.fromEntries(Object.keys(PERMISSIONS).map(k=>[k,data.has(role+':'+k)]));
            state.classes[role]=GRADES.filter(g=>data.has(role+':grade:'+g));
            record('Permissões atualizadas.');changed('Permissões salvas.');
        }else if(kind==='transfer'&&state.role==='Líder'){
            const id=Number(values.recipient);
            if(values.confirm!=='DEMO'||!state.members.some(m=>m.id===id&&id!==ME))return notify('Use DEMO para confirmar.');
            state.transfer=id;record('Transferência de liderança solicitada.');changed('Transferência solicitada.');
        }else if(kind==='delete'&&state.role==='Líder'){
            if(values.name!==own().name||values.confirm!=='DEMO')return notify('Confira o nome e use DEMO para confirmar.');
            state.deletion=Date.now()+7*86400000;record('Exclusão agendada.');changed('Exclusão agendada.');
        }
    },{signal});

    // Simula renovação diária e exclusão vencida apenas quando o protótipo é aberto.
    if(state.deletion&&Date.now()>=state.deletion)resetMembership(null,'Membro',[]);
    if(Date.now()>=state.resetAt){
        const fresh=initialState();state.tasks=fresh.tasks.map(t=>({...t,progress:0,status:'available'}));state.bonus=false;state.donated=0;state.resetAt=Date.now()+86400000;
    }
    persist();render();updateSearch();
    const interval=setInterval(countdown,1000);
    signal.addEventListener('abort',()=>{clearInterval(interval);clearTimeout(timer);},{once:true});
}
