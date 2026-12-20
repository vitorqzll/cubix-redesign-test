/* Dados de demonstração. Nenhuma inscrição, recompensa ou convite é real.
   Adicione a arte original em assets/events e preencha banner com ./assets/events/arquivo.png.
   Para o cenário do evento, preencha background; o banner continua sendo a imagem da lista.
   Para a arte de uma recompensa ou missão, use image: "./assets/events/recompensas/item.png".
   O ID deve permanecer único na categoria. O router usa o mesmo HTML para cada tipo. */
export const publications = {
  evento: [
    {
      id: "evento-1", title: "Giro das estrelas", type: "Roleta gratuita", eventType: "wheel",
      status: "Giro disponível", time: "12d 04h", color: "#EEEFF3", banner: "", background: "", backgroundTheme: "light", art: "star",
      summary: "Uma tentativa gratuita por dia.",
      body: ["Uma tentativa gratuita por dia.", "As 12 recompensas têm chances iguais neste protótipo.", "Pular a animação não altera o resultado. Não há compras."],
      featured: "outfit",
      rewards: [
        { id: "coins", name: "100 moedas", art: "coins" },
        { id: "ticket", name: "1 ticket", art: "ticket" },
        { id: "fragments", name: "20 fragmentos", art: "gem" },
        { id: "frame", name: "Moldura", art: "frame" },
        { id: "coins2", name: "200 moedas", art: "coins" },
        { id: "gift", name: "Caixa comum", art: "gift" },
        { id: "outfit", name: "Traje estelar", art: "shirt" },
        { id: "chest", name: "Baú", art: "chest" },
        { id: "medal", name: "Insígnia", art: "medal" },
        { id: "tickets", name: "3 tickets", art: "ticket" },
        { id: "xp", name: "500 XP", art: "star" },
        { id: "fragments2", name: "50 fragmentos", art: "gem" }
      ]
    },
    {
      id: "evento-2", title: "Expedição de fim de ano", type: "Missões", eventType: "missions",
      status: "Em andamento", time: "10d 08h", color: "#EEEFF3", banner: "", background: "", backgroundTheme: "light", art: "medal",
      summary: "Uma jornada por desafios e recompensas.",
      body: ["Selecione uma etapa para consultar o objetivo.", "Resgate apenas quando o objetivo estiver concluído.", "Cada recompensa pode ser resgatada uma vez."],
      missions: [
        { id: "start", name: "Início da jornada", title: "Jogue uma partida", progress: 1, total: 1, reward: "100 XP", art: "star", claimed: true },
        { id: "first", name: "Primeiros passos", title: "Jogue três partidas", progress: 3, total: 3, reward: "50 moedas", art: "coins", claimed: true },
        { id: "activities", name: "Explorador", title: "Vença três partidas", progress: 3, total: 3, reward: "100 moedas", art: "medal" },
        { id: "games", name: "Trabalho em equipe", title: "Jogue cinco partidas com amigos", progress: 2, total: 5, reward: "1 ticket", art: "ticket" },
        { id: "team", name: "Desafio final", title: "Vença cinco partidas", progress: 0, total: 5, reward: "30 fragmentos", art: "gem" },
        { id: "end", name: "Expedição concluída", title: "Complete todas as missões", progress: 0, total: 5, reward: "Baú da expedição", art: "chest" }
      ]
    },
    {
      id: "evento-3", title: "Presentes da temporada", type: "Check-in diário", eventType: "daily",
      status: "Presente disponível", time: "14d 02h", color: "#EEEFF3", banner: "", background: "", backgroundTheme: "light", art: "gift",
      summary: "Entre todos os dias e desbloqueie recompensas.",
      body: ["Resgate uma recompensa por dia.", "Ao completar sete dias, libere o prêmio final.", "Os dias já resgatados não podem ser resgatados novamente."],
      claimedDays: 2,
      rewards: [
        { name: "100 moedas", art: "coins" }, { name: "1 ticket", art: "ticket" },
        { name: "Presente", art: "gift" }, { name: "20 fragmentos", art: "gem" },
        { name: "250 moedas", art: "coins" }, { name: "Moldura", art: "frame" },
        { name: "Baú da temporada", art: "chest" }
      ]
    },
    {
      id: "evento-4", title: "Coleção Estelar", type: "Coleta e troca", eventType: "exchange",
      status: "Em andamento", time: "21d 06h", color: "#EEEFF3", banner: "", background: "", backgroundTheme: "light", art: "gem",
      summary: "Colete fragmentos nas atividades e troque por itens.",
      body: ["A troca usa apenas os fragmentos coletados.", "Você precisa ter saldo suficiente.", "Cada item deste exemplo pode ser trocado uma vez."],
      fragments: 120,
      rewards: [
        { id: "frame", name: "Moldura lunar", cost: 40, art: "frame" },
        { id: "outfit", name: "Traje estelar", cost: 100, art: "shirt" },
        { id: "ticket", name: "Ticket extra", cost: 20, art: "ticket" },
        { id: "chest", name: "Baú da coleção", cost: 150, art: "chest" },
        { id: "medal", name: "Insígnia de explorador", cost: 60, art: "medal" },
        { id: "effect", name: "Efeito de perfil", cost: 80, art: "star" },
        { id: "gift", name: "Presente da temporada", cost: 120, art: "gift" },
        { id: "coins", name: "100 moedas", cost: 30, art: "coins" }
      ]
    },
    {
      id: "evento-5", title: "Unidos pelos clãs", type: "Desafio coletivo", eventType: "community",
      status: "Em andamento", time: "7d 16h", color: "#EEEFF3", banner: "", background: "", backgroundTheme: "light", art: "medal",
      summary: "Toda a comunidade contribui para as mesmas metas.",
      body: ["As contribuições de todos somam no mesmo progresso.", "Resgate a recompensa quando o marco for alcançado.", "O botão de contribuição é demonstrativo."],
      progress: 7200, goal: 10000, personal: 200, contribution: 200,
      rewards: [
        { id: "first", name: "100 moedas", points: 2500, art: "coins" },
        { id: "second", name: "Presente", points: 5000, art: "gift" },
        { id: "final", name: "Baú coletivo", points: 10000, art: "chest" }
      ]
    },
    {
      id: "evento-6", title: "Jornada do jogador", type: "Progressão permanente", eventType: "journey",
      status: "Ativo", time: "Permanente", color: "#EEEFF3", banner: "", background: "", backgroundTheme: "light", art: "chest",
      summary: "Evolua sua conta e conquiste novas recompensas.",
      body: ["Evento permanente, sem prazo de encerramento.", "Selecione um nível para consultar sua recompensa.", "Cada prêmio de nível pode ser resgatado uma vez."],
      level: 15, xp: 1250, nextXp: 2000,
      rewards: [
        { id: "5", level: 5, name: "100 moedas", art: "coins", claimed: true },
        { id: "10", level: 10, name: "2 tickets", art: "ticket", claimed: true },
        { id: "15", level: 15, name: "Moldura", art: "frame" },
        { id: "20", level: 20, name: "Traje", art: "shirt" },
        { id: "25", level: 25, name: "Baú raro", art: "chest" }
      ]
    }
  ],
  novidade: [
    { id: "novidade-1", title: "Conheça o novo Starblocky", type: "Atualização", status: "Novidade", time: "19 dez", color: "#EEEFF3", banner: "", summary: "Conheça a nova identidade visual da plataforma.", body: ["O Starblocky está recebendo uma interface mais simples, com uma identidade visual renovada.", "Esta publicação é um exemplo para testar o layout de novidades."] },
    { id: "novidade-2", title: "Novidades nos clãs", type: "Comunicado", status: "Publicada", time: "16 dez", color: "#EEEFF3", banner: "", summary: "Informações sobre futuras melhorias na experiência dos clãs.", body: ["Acompanhe os próximos anúncios do sistema de clãs."] }
  ],
  torneio: [
    { id: "torneio-1", title: "Copa Starblocky", type: "Torneio individual", status: "Inscrições abertas", time: "27 dez, 18h", deadline: "26 dez, 20h", color: "#EEEFF3", banner: "", mode: "solo", capacity: 32, summary: "Participe individualmente da competição. A inscrição é gratuita e confirmada enquanto houver vagas.", body: ["Formato individual. Inscrição gratuita."], rules: ["Respeite os demais jogadores e as regras de jogo limpo.", "A inscrição é individual e limitada a uma vaga por jogador.", "A programação das partidas será divulgada pela organização."], participants: [
      { name: "Nox", members: ["Nox"] }, { name: "Luma", members: ["Luma"] }, { name: "Kael", members: ["Kael"] }, { name: "Mika", members: ["Mika"] }
    ] },
    { id: "torneio-2", title: "Copa de duplas", type: "Torneio em duplas", status: "Inscrições abertas", time: "3 jan, 19h", deadline: "2 jan, 20h", color: "#EEEFF3", banner: "", mode: "duo", capacity: 16, summary: "Monte sua dupla com um amigo e solicite a inscrição para competir. Ambos precisam aceitar o convite antes da solicitação.", body: ["Formato em duplas. Inscrição gratuita, sujeita à aprovação."], rules: ["Respeite os demais jogadores e as regras de jogo limpo.", "Os dois jogadores precisam aceitar a formação da dupla.", "A inscrição deve ser aprovada antes do encerramento do prazo.", "A programação das partidas será divulgada pela organização."], participants: [
      { name: "Orbit", members: ["Aster", "Nox"] }, { name: "Pulse", members: ["Luma", "Kiro"] }, { name: "Nova", members: ["Mika", "Kael"] }
    ] }
  ]
};

export function getPublications(kind) {
  return Object.hasOwn(publications, kind) ? publications[kind] : [];
}
export function getPublication(kind, id) {
  return getPublications(kind).find(item => item.id === id);
}
