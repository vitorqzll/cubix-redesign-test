// Estado de demonstração. Nenhuma chamada à API de produção.
export const STORAGE = 'starblocky:clans:v1';
export const ME = 99;
export const TIERS = ['Bronze', 'Silver', 'Gold', 'Diamond', 'Legendary'];
export const GRADES = ['C', 'B', 'A', 'S'];
export const ROLES = ['Líder', 'Admin', 'Moderador', 'Membro'];
export const SECTIONS = [
    ['tasks', 'Tarefas'], ['shop', 'Loja'], ['ranking', 'Ranking'],
    ['notices', 'Avisos'], ['conversation', 'Bate-papo']
];
export const PERMISSIONS = {
    invite: 'Convidar jogadores', requests: 'Gerenciar pedidos de entrada',
    roles: 'Gerenciar cargos', remove: 'Remover membros',
    edit: 'Editar informações', audit: 'Ver histórico administrativo',
    personal: 'Gerar tarefas individuais',
    notices: 'Publicar avisos', team: 'Aceitar tarefas de equipe',
    refresh: 'Atualizar tarefas de equipe', moderate: 'Moderar bate-papo',
    chat: 'Enviar mensagens no bate-papo', donate: 'Fazer doações'
};
const tierGoals = [360960, 400030, 440000, 480000, 520000];
export function levelInfo(level) {
    const n = Math.max(1, Math.min(20, Number(level) || 1));
    const tier = Math.floor((n - 1) / 4);
    return {
        label: TIERS[tier] + ' ' + ['I','II','III','IV'][(n - 1) % 4],
        capacity: 25 + tier * 5,
        admins: [1,2,2,3,3][tier],
        mods: [2,3,4,4,5][tier],
        dailyGoal: tierGoals[tier] + (tier === 4 ? Math.round((n - 17) * 40000 / 3) : 0),
        rate: Math.round(20 + (n - 1) * 30 / 19)
    };
}
export const rolePermissions = {
    Admin: Object.fromEntries(Object.keys(PERMISSIONS).map(k => [k, true])),
    Moderador: {invite:true, requests:true, notices:true, team:true, refresh:true, moderate:true, chat:true, donate:true, personal:true},
    Membro: {chat:true, donate:true, personal:true}
};
export function allowed(state, key) {
    return !!state.clan && (state.role === 'Líder' || !!state.permissions[state.role]?.[key]);
}
export const CATALOG = [
    {id:1, name:'Camiseta do clã', type:'Roupas', level:1, price:2400},
    {id:2, name:'Calça de aventureiro', type:'Roupas', level:1, price:1800},
    {id:3, name:'Boné da equipe', type:'Acessórios', level:2, price:3200},
    {id:4, name:'Moldura de veterano', type:'Personagem', level:4, price:4800},
    {id:5, name:'Conjunto de elite', type:'Roupas', level:9, price:7200},
    {id:6, name:'Efeito lendário', type:'Personagem', level:17, price:9600}
];
// Medalhas fornecidas pela equipe.
export const RANK_IMAGES = {
    1: './assets/clans/rank-1.png',
    2: './assets/clans/rank-2.webp',
    3: './assets/clans/rank-3.webp'
};
export const DISCOVERY = [
    {id:2,name:'Astral',tag:'AST',leader:1007,level:12,members:35,xp:72826678,weekly:576127,monthly:10734189,entry:'request',game:'Sky Block',focus:'Competitivo',description:'Uma equipe para crescer e competir juntos.'},
    {id:3,name:'Nova Aurora',tag:'NOVA',leader:1008,level:10,members:31,xp:71488505,weekly:459620,monthly:8730102,entry:'open',game:'Sky Block',focus:'Casual',description:'Jogamos juntos e ajudamos novos membros.'},
    {id:4,name:'Orbit',tag:'ORB',leader:1009,level:8,members:30,xp:62654116,weekly:370261,monthly:8620880,entry:'request',game:'Arena',focus:'Competitivo',description:'Treinos e partidas em equipe.'},
    {id:5,name:'Horizonte',tag:'HZ',leader:1010,level:6,members:18,xp:62209434,weekly:335440,monthly:8262807,entry:'private',game:'Arena',focus:'Social',description:'Uma comunidade de amigos.'},
    {id:6,name:'Cosmos',tag:'COS',leader:1011,level:3,members:14,xp:5656854,weekly:335370,monthly:8011309,entry:'open',game:'Sky Block',focus:'Casual',description:'Partidas, eventos e amizades.'},
    {id:7,name:'Nébula',tag:'NEB',leader:1012,level:2,members:9,xp:5567425,weekly:329196,monthly:7897557,entry:'request',game:'Arena',focus:'Social',description:'Venha fazer parte da equipe.'}
];
export function task(id, grade, kind, index = 0) {
    const g = GRADES.indexOf(grade);
    const mode = index % 4;
    const target = mode === 3 ? 40 + g * 10 : 15 + g * 5;
    const multiplier = [1,1.2,1.4,1.6][g] * (kind === 'team' ? 5 : 1);
    return {id, grade, kind, title: [ 'Jogue partidas', 'Elimine adversários', 'Vença partidas', 'Jogue por (minutos)' ][mode],
        target, progress:0, xp:Math.round(1200 * multiplier), status:'available'};
}
export function initialState() {
    return {
        clan: {id:1, name:'Meu clã',tag:'MCL',level:5,xp:128450,weekly:18600,monthly:54000,entry:'request',game:'Sky Block',focus:'Social',description:'Nosso espaço para jogar, evoluir e completar tarefas juntos.',requirements:'Seja ativo e respeite os membros.',emblem:null},
        role:'Líder', members:[
            {id:ME,role:'Líder',xp:32400},{id:1001,role:'Admin',xp:29500},
            {id:1002,role:'Moderador',xp:28400},{id:1003,role:'Membro',xp:21800},
            {id:1004,role:'Membro',xp:16350}
        ],
        permissions: structuredClone(rolePermissions),
        classes:{Admin:['C','B','A','S'],Moderador:['C','B','A','S'],Membro:['C','B','A','S'],Equipe:['S']},
        cubbies:240, tokens:11385, donated:0,
        tasks:[task('m1','B','member',0),task('m2','A','member',1),{...task('m3','C','member',2),progress:15,status:'complete'},task('t1','S','team',0),task('t2','S','team',3)],
        bonus:false, refreshIndex:0,
        resetAt:Date.now()+13*3600000,
        notices:[{id:1,title:'Bem-vindos!',text:'Lembrem-se de completar as tarefas diárias e chamar os amigos para jogar.',author:ME,time:Date.now()-86400000}],
        requests:[{id:1006,time:Date.now()-3600000},{id:1013,time:Date.now()-7200000}],
        invites:[], received:[{clanId:6,time:Date.now()-3600000}], sentRequests:[],
        history:[{id:1,player:ME,kind:'Tarefa',xp:2400,time:Date.now()-3600000},{id:2,player:1001,kind:'Doação',xp:2000,time:Date.now()-7200000}],
        audit:[{id:1,text:'Player 02 foi promovido a Moderador.',time:Date.now()-86400000}],
        inventory:[], equipped:{}, transfer:null, deletion:null
    };
}
export function loadState() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE));
        if (saved && Array.isArray(saved.members) && Array.isArray(saved.tasks) && saved.permissions) return saved;
    } catch {}
    return initialState();
}
export function saveState(state) {
    try { localStorage.setItem(STORAGE, JSON.stringify(state)); } catch {}
}
export function addXP(state, xp, kind) {
    if (!state.clan) return;
    state.clan.xp += xp;
    state.clan.weekly += xp;
    state.clan.monthly += xp;
    state.tokens += xp;
    const member = state.members.find(m=>m.id===ME);
    if (member) member.xp += xp;
    state.history.unshift({id:Date.now(),player:ME,kind,xp,time:Date.now()});
}
export function canDonate(state, amount) {
    return allowed(state,'donate') && !state.deletion && Number.isInteger(amount) && amount > 0 && state.donated + amount <= 100 && amount <= state.cubbies;
}
export function donate(state, amount) {
    if (!canDonate(state, amount)) return false;
    state.donated += amount;
    state.cubbies -= amount;
    addXP(state, amount * levelInfo(state.clan.level).rate, 'Doação');
    return true;
}
