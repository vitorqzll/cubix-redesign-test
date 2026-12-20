# Starblocky — base de navegação

Esta versão usa o seu ZIP original como base. O objetivo é preparar a navegação, não criar um design. Os arquivos CSS/SCSS existentes, ícones e artes foram mantidos. Os novos HTMLs possuem somente títulos, links, containers e os atributos necessários ao JavaScript.

## Abrir

Extraia o ZIP, abra a pasta Cubix-Redesign-Base no VS Code e use Open with Live Server em index.html. Não precisa instalar dependências nem executar BAT.

Outra opção, se você já tiver Python instalado:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Depois abra http://127.0.0.1:8000. O carregamento de HTML por fetch precisa de um servidor HTTP; não use file://.

## Onde trabalhar

- index.html: shell original. Os menus de Chat e Eventos estão nos templates menu-chat e menu-eventos; você pode desenhá-los uma vez só.
- pages/profile.html: seu layout principal de perfil.
- pages/profile/: as opções de configuração, edição e subpáginas de Conta e segurança.
- pages/player.html: template do perfil público (ID na URL).
- pages/chat.html: Conversas.
- pages/friends.html: Amizades.
- pages/clans.html: Clãs.
- pages/chat/: subpáginas de Conversas, Amizades e Clãs.
- pages/eventos.html: lista de eventos.
- pages/eventos/novidades.html e pages/eventos/torneios.html: as outras listas.
- pages/eventos/evento.html, novidade.html e torneio.html: templates de detalhes, editáveis independentemente.
- css/pages/: seus estilos originais. Crie outros arquivos e registre-os no index.html se precisar.
- css/navigation-structure.css: apenas regras estruturais dos novos HTMLs e links do seu layout (sem criar paleta, bordas, cards ou tipografia).
- js/routes.js: registro fixo dos HTMLs.
- js/router.js: resolução de rotas, parâmetros, aliases e cancelamento de carregamentos.
- js/navigation.js: troca da página, menus compartilhados e estado ativo.
- js/page-hooks.js: módulos JavaScript chamados quando a página entra.
- js/data/eventos.js: lista de itens de exemplo.

## Links e botões

Use uma âncora com href, por exemplo:

```html
<a href="#profile/account">Conta e segurança</a>
<a href="#profile/account/password">Alterar senha</a>
<a href="#chat/clans/settings/permissions">Permissões</a>
```

Também é possível usar um botão:

```html
<button type="button" data-go="profile/edit">Editar</button>
```

A sidebar e o cabeçalho permanecem montados. Só o conteúdo de #app-content muda. Os caminhos com # podem ser recarregados e usados com voltar/avançar do navegador. Os botões de navegação principal e as abas recebem .active e aria-current="page"; você é quem define o estilo da seleção no CSS.

Cada página precisa de uma única raiz com data-page correspondente ao registro no JS. Exemplo:

```html
<section class="page page--profile-account navigation-page" data-page="profile-account">
  <a href="#profile">Voltar</a>
  <h1>Conta e segurança</h1>
  <!-- Seu HTML aqui -->
</section>
```

Para colocar o menu compartilhado das três abas:

```html
<div data-menu="chat"></div>
<div data-menu="eventos"></div>
```

Use somente o menu que corresponde à página. Seções novas podem receber seus próprios hooks em js/page-hooks.js (a chave é o data-page, não o endereço inteiro). Um hook recebe root, signal, navigate, params e from; use signal em listeners para que sejam removidos na troca de tela. Não é necessário criar um JS para cada subpágina que só contém links.

## Eventos, Novidades e Torneios

Cada categoria tem uma lista própria e um HTML de detalhe próprio. Adicione um objeto no array correto de js/data/eventos.js:

```js
{
  id: "nova-atualizacao",
  title: "Nova atualização",
  summary: "Descrição curta para o cartão.",
  body: ["Primeiro parágrafo.", "Segundo parágrafo."]
}
```

Se estiver em novidade, o endereço é #eventos/novidade/nova-atualizacao. Eventos usam #eventos/evento/ID e torneios usam #eventos/torneio/ID. IDs precisam ser únicos por categoria, com letras minúsculas, números e hífens. Não é necessário cadastrar cada publicação no roteador. O cartão da lista fica no template data-publication-card do HTML da categoria, e os detalhes no HTML correspondente. Os atributos data-publication-title, data-publication-summary e data-publication-body indicam onde inserir os dados. Edição de conteúdo visual ocorre no HTML/CSS; o JS preenche via textContent. ID desconhecido mostra "Publicação não encontrada".

## Escopo

- Perfil: edição, perfil público, conta e segurança (senha, recuperação, perguntas, TOTP, contas conectadas, exclusão), aparência, armazenamento, ajuda, notificações, idioma, caixa de entrada e saída.
- Chat: Conversas, Amizades e Clãs, com subpáginas e retornos. Inclui o ranking interno de clãs; não inclui Ranking geral ou Parties.
- Eventos: três categorias, com dois itens fictícios em cada uma para testar os links individuais.

As páginas de segurança, clãs e outras configurações são somente bases para desenvolvimento visual. Nenhuma operação real (ou simulador de backend) é executada: não há envio de mensagens, login, alterações de conta, pagamentos, inscrição em torneios ou banco de dados. Não informe dados reais. Nada foi enviado à produção.

## Testes

Com Node.js instalado, rode npm test para testar o roteador e os dados de exemplo. Não precisa do Cubix Validator nem de npm install.
