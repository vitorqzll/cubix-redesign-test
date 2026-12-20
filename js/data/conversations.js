// Dados exclusivamente fictícios, sem comunicação com a API de produção.
export const ME = 99;
// skinRender: URL do PNG transparente da skin equipada; preenchido quando houver render real.
export const PEOPLE = {
  99: { name: 'Você', online: true },
  1001: { name: 'Player 01', online: true },
  1002: { name: 'Player 02', online: true },
  1003: { name: 'Player 03', online: false },
  1004: { name: 'Player 04', online: true },
  1005: { name: 'Player 05', online: false },
  1006: { name: 'Player 06', online: false },
  1007: { name: 'Player 07', online: true },
  1008: { name: 'Player 08', online: false },
  1009: { name: 'Player 09', online: true, language: 'Português', commonFriends: 3 },
  1010: { name: 'Player 10', online: false },
  1011: { name: 'Player 11', online: false, language: 'Português', commonGame: 'Sky Block' },
  1012: { name: 'Player 12', online: true, language: 'Português', commonFriends: 2 },
  1013: { name: 'Player 13', online: true, language: 'Português', commonGame: 'Sky Block' },
  1014: { name: 'Player 14', online: false, language: 'English' },
  1015: { name: 'Player 15', online: true, language: 'Português', commonFriends: 1 },
  1016: { name: 'Player 16', online: true, language: 'Español' },
  1017: { name: 'Player 17', online: false, language: 'Português', commonGame: 'Sky Block' },
  1018: { name: 'Player 18', online: true, language: 'Português' },
  1019: { name: 'Player 19', online: false, language: 'English' },
  1020: { name: 'Player 20', online: true, language: 'Português', commonGame: 'Sky Block' },
  1021: { name: 'Player 21', online: false, language: 'Español' },
  1022: { name: 'Player 22', online: true, language: 'Português' }
};
export const KINDS = { direct: 'Mensagens diretas', groups: 'Grupos', clan: 'Clã' };
export const REACTIONS = ['👍','❤️','😂','😮','😢','🎉'];
const minute = 60000;
const now = new Date(); now.setSeconds(0,0);
const message = (id, author, text, minutes, extras = {}) => ({
  id: String(id), author, text, time: now.getTime() - minutes * minute, reactions: {}, ...extras
});
export function initialConversations() {
  const direct = (id, messages, more = {}) => ({
    kind: 'direct', id, name: PEOPLE[id].name, members: [ME,id], messages, unread: 0, ...more
  });
  return [
    direct(1001, [
      message(1,1001,'Oii! Tudo certo?', 1460),
      message(2,ME,'Tudo sim! E por aí?',1458,{receipt:'read'}),
      message(3,1001,'Vamos jogar mais tarde?',28),
      message(4,ME,'Bora! Só me avisar quando entrar.',26,{receipt:'read'}),
      message(5,1001,'Fechou, vou chamar o pessoal.',24),
      message(6,1001,'Já estou online!',2,{reactions:{'👍':[ME]}})
    ], {unread:2, archived: [
      message('a1',1001,'Salve!',2900),message('a2',ME,'Opa, tudo bem?',2898,{receipt:'read'})
    ]}),
    direct(1002, [message(1,1002,'Boa partida de ontem!',12)], {unread:1, typing:true}),
    direct(1003, [message(1,ME,'Até amanhã!',130,{receipt:'read'})]),
    direct(1004, [message(1,1004,'Me chama quando puder.',190,{pinned:true}),message(2,ME,'Vou entrar daqui a pouco.',180,{receipt:'failed'})], {muted:true}),
    direct(1005, [message(1,1005,'Valeu pela ajuda!',1500)]),
    {kind:'groups', id:1, name:'Equipe de jogo', owner:ME, members:[ME,1001,1002,1003],
      unread:3, messages:[
        message(1,1002,'Quem vai jogar hoje?',93),
        message(2,1001,'Eu estou dentro!',92),
        message(3,ME,'@Player 02 chama todo mundo.',91,{mentions:[1002],receipt:'read',readBy:[1001,1002]}),
        message(4,1003,'Bora!',33),
        message(5,1001,'Convite para a equipe',7,{invite:{name:'Equipe de Player 01',status:'open'}})
      ]},
    {kind:'groups',id:2,name:'Amigos',owner:1004,members:[ME,1004,1005],unread:0,
      messages:[message(1,1004,'Bem-vindos ao grupo!',120,{pinned:true})]},
    {kind:'clan',id:1,name:'Meu clã',role:'Moderador',canModerate:true,canSend:true,
      members:[ME,1001,1002,1003,1004],unread:1,messages:[
        message(1,1004,'Lembrem-se das tarefas do clã!',230,{pinned:true}),
        message(2,1002,'Já completei as minhas.',25),
        message(3,ME,'Boa! Vamos em equipe mais tarde.',23,{receipt:'delivered',readBy:[1002]}),
        message(4,1001,'Combinado!',4)
      ]}
  ];
}
export const keyOf = c => c.kind + '/' + c.id;
export const routeOf = c => '#chat/conversations/' + keyOf(c);
export const canPin = c => c.kind === 'direct' || (c.kind === 'groups' && c.owner === ME) || (c.kind === 'clan' && c.canModerate);
export const canSend = c => !c.blocked && !c.left && !c.removed && c.canSend !== false;
export const canEdit = m => m.author === ME && !m.deleted && !m.invite;
export const preview = m => !m ? 'Nenhuma mensagem' : m.deleted ? 'Mensagem excluída' : m.invite ? 'Convite de equipe' : m.text || (m.image ? 'Imagem' : 'Mensagem');
export function toggleReaction(m, reaction, user = ME) {
  if (!REACTIONS.includes(reaction) || m.deleted) return;
  const users = m.reactions[reaction] ?? [];
  m.reactions[reaction] = users.includes(user) ? users.filter(id => id !== user) : [...users,user];
  if (!m.reactions[reaction].length) delete m.reactions[reaction];
}
const STORAGE = 'starblocky:conversations:v1';
export function loadState(storage) {
  try {
    const s = JSON.parse(storage?.getItem(STORAGE));
    if (Array.isArray(s?.conversations) && s.drafts && s.collapsed) return s;
  } catch {}
  return {conversations:initialConversations(),drafts:{},collapsed:{}};
}
export function saveState(state, storage) {
  // Salva imagens pequenas junto das mensagens. Se a cota do navegador
  // acabar, mantém o texto e a indicação de imagem; os PNGs continuam na sessão.
  try { storage?.setItem(STORAGE,JSON.stringify(state)); return true; }
  catch {
    try {
      const snapshot = JSON.stringify(state, (key,value) => {
        if (value && typeof value === 'object' && typeof value.image === 'string') {
          const {image,...rest}=value;
          return {...rest,text:rest.text||'[Imagem]'};
        }
        return value;
      });
      storage?.setItem(STORAGE,snapshot);
      return true;
    } catch { return false; }
  }
}

// Compartilha os dados do protótipo entre páginas sem recriar as conversas.
let sharedState;
export function sharedConversationState() {
  if (!sharedState) sharedState = loadState(globalThis.window?.localStorage);
  return sharedState;
}
