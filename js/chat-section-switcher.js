import { createSectionSwitcher } from "./section-switcher.js";
import { mountResizableSidebar } from "./resizable-sidebar.js";

// Um único seletor por rota de Chat, compartilhado por Conversas, Amizades e Clãs.
// Não altera o roteador nem recria os conteúdos/estados das conversas.
export const CHAT_SPLIT_VIEW = '(min-width:900px) and (orientation:landscape), (min-width:1201px)';

export function mountChatSectionSwitcher(root, route, signal) {
  if (route.nav !== 'chat') return;
  const header = document.querySelector('.app-header');
  const logo = header?.querySelector('.logo');
  if (!logo) return;

  const dropdown = createSectionSwitcher(root, route, signal, 'chat');
  if (!dropdown) return;

  const { slot, marker, hide } = dropdown;
  const split = window.matchMedia(CHAT_SPLIT_VIEW);
  const sidebar = root.querySelector('.chat-list');
  function relocate() {
    hide();
    if (!split.matches && sidebar && root.dataset.detail === 'true') {
      // Conversa aberta em tela cheia no celular: sem seletor nem topbar.
      slot.dataset.placement = 'list';
      sidebar.prepend(slot);
      return;
    }
    if (!split.matches && route.page !== 'chat-clans-conversation') {
      slot.dataset.placement = 'header';
      logo.append(slot);
    } else if (sidebar) {
      slot.dataset.placement = 'list';
      sidebar.prepend(slot);
    } else {
      slot.dataset.placement = 'page';
      marker.after(slot);
    }
  }

  split.addEventListener('change', relocate, {signal});
  if (sidebar && sidebar.parentElement.matches('.chat-layout, .friends-layout, .clans-layout')) {
    slot.classList.add('chat-section-resizable');
    mountResizableSidebar({
      sidebar,
      key: route.tab,
      signal,
      onChange: relocate
    });
  }

  relocate();
}
