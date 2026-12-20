/* Catálogo de demonstração. Nenhum destes valores representa servidores reais.
   Preencha cover, media[].src, e social[] com artes e links aprovados. */
const gallery = () => Array.from({ length: 4 }, (_, i) => ({
  type: "image", src: "", alt: "Imagem " + (i + 1) + " do jogo"
}));

const sample = (id, title, genre, online, rating, description, extra = {}) => ({
  id, title, creator: "Starblocky Studios", genre, online, rating,
  cover: "", media: gallery(), description, visits: 180000,
  capacity: 20, created: "01/12/2026", updated: "19/12/2026",
  classification: "Não definida", platforms: "PC, tablet e celular",
  friends: [], events: [], updates: [], social: [],
  servers: [{ id: "1", name: "Servidor 01", players: 12 }, { id: "2", name: "Servidor 02", players: 5 }],
  ...extra
});

export const games = [
  sample("sky-block", "Sky Block", "Sobrevivência · Aventura", 6384, 92,
    ["Explore ilhas, reúna recursos e construa seu próprio mundo.", "Conheça novos lugares, complete desafios e evolua sua ilha com seus amigos."],
    { visits: 1240000, friends: ["Username", "Username", "Username"], events: [
      { name: "Expedição de fim de ano", href: "#eventos/evento/evento-2", status: "Em andamento" },
      { name: "Presentes da temporada", href: "#eventos/evento/evento-3", status: "Disponível" }
    ], updates: [{ date: "19/12/2026", title: "Atualização de dezembro", text: "Novos desafios e melhorias de jogabilidade (exemplo)." }] }),
  sample("ilhas-de-cristal", "Ilhas de Cristal", "Aventura", 2048, 94, ["Descubra ilhas escondidas e reúna cristais para desbloquear novas áreas."]),
  sample("corrida-estelar", "Corrida Estelar", "Competitivo · Casual", 1290, 90, ["Dispute corridas em pistas galácticas e tente superar seu melhor tempo."], { capacity: 12 }),
  sample("arena-de-blocos", "Arena de Blocos", "Competitivo", 3224, 89, ["Enfrente desafios de equipe em arenas construídas com blocos."], { capacity: 16 }),
  sample("vila-criativa", "Vila Criativa", "Casual · Simulação", 786, 96, ["Crie sua vila, decore seus espaços e visite as construções de outros jogadores."]),
  sample("ruinas-misteriosas", "Ruínas Misteriosas", "Terror · Aventura", 552, 88, ["Explore ruínas antigas, resolva enigmas e encontre a saída."], { capacity: 8, servers: [{id:"1",name:"Servidor 01",players:4},{id:"2",name:"Servidor 02",players:2}] }),
  sample("expedicao-lunar", "Expedição Lunar", "Aventura · Sobrevivência", 966, 93, ["Explore a superfície lunar e construa uma base para sobreviver aos desafios."])
];

export const getGame = id => games.find(game => game.id === id);
