export const messages = [
  {
    id: "1",
    title: "Bem-vindo ao Starblocky!",
    date: "19/12/2026",
    body: "Seja bem-vindo ao Starblocky!\n\nExplore a plataforma, personalize seu avatar e conecte-se com outros jogadores.\n\nEquipe Starblocky",
    read: false
  },
  {
    id: "2",
    title: "Atualização da plataforma",
    date: "18/12/2026",
    body: "Novas melhorias estão disponíveis na plataforma.",
    read: true
  }
];

export function mount(root, { params }) {
  const list = root.querySelector("[data-inbox-list]");

  if (list) {
    const template = root.querySelector("#inbox-message-template");

    for (const message of messages) {
      const card = template.content.cloneNode(true);
      const link = card.querySelector("[data-message-link]");

      link.href = "#profile/inbox/" + message.id;
      link.classList.toggle("unread", !message.read);

      card.querySelector("[data-message-title]").textContent = message.title;
      card.querySelector("[data-message-date]").textContent = message.date;
      card.querySelector("[data-message-summary]").textContent = message.body;

      list.append(card);
    }

    return;
  }

  const message = messages.find(item => item.id === params.id);
  const title = root.querySelector("[data-message-title]");

  if (!message) {
    title.textContent = "Mensagem não encontrada";
    return;
  }

  message.read = true;

  title.textContent = message.title;
  root.querySelector("[data-message-date]").textContent = message.date;
  root.querySelector("[data-message-body]").textContent = message.body;
}