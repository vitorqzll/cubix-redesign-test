/* Seletor compartilhado de áreas, com navegação por links e teclado. */
export function createSectionSwitcher(root, route, signal, section) {
  const slot = root.querySelector('[data-menu="' + section + '"]');
  const menu = slot?.querySelector('.' + section + '-menu');
  const links = [...(menu?.querySelectorAll('a[data-tab]') || [])];
  const selected = links.find(link => link.dataset.tab === route.tab);
  if (!slot || !menu || !selected) return;

  const title = selected.textContent.trim();
  const marker = document.createComment('Posição original do seletor de seção');
  slot.before(marker);
  slot.classList.add('section-switcher', section + '-section-switcher');

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'section-trigger ' + section + '-section-trigger';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', section + '-section-options');
  button.setAttribute('aria-label', title + ' — trocar seção');
  const label = document.createElement('span');
  label.textContent = title;
  const chevron = document.createElement('span');
  chevron.className = 'section-chevron ' + section + '-section-chevron';
  chevron.setAttribute('aria-hidden', 'true');
  button.append(label, chevron);

  // O menu circula livremente acima do layout, sem ser cortado pelo overflow
  // da sidebar/header. A lista mantém links/hash e o estado ativo originais.
  menu.id = section + '-section-options';
  menu.classList.remove('page-links', section + '-menu');
  menu.classList.add('section-options', section + '-section-options');
  menu.setAttribute('aria-label', section === 'chat' ? 'Seções do chat' : 'Seções de eventos');
  menu.hidden = true;
  for (const link of links) {
    if (link === selected) {
      link.setAttribute('aria-current', 'page');
      const check = document.createElement('span');
      check.className = 'section-check ' + section + '-section-check';
      check.setAttribute('aria-hidden', 'true');
      link.append(check);
    }
  }
  document.body.append(menu);
  slot.replaceChildren(button);

  // O seletor já mostra o nome da seção; mantém o título para leitores de tela.
  const heading = root.querySelector(':scope > h1');
  if (heading?.textContent.trim() === title) heading.classList.add('section-heading', section + '-section-heading');

  let open = false;
  const hide = (restoreFocus = false) => {
    if (!open) return;
    open = false;
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (restoreFocus && button.isConnected && button.getClientRects().length) button.focus({preventScroll:true});
  };

  function position() {
    if (!open) return;
    const r = button.getBoundingClientRect();
    if (!r.width || !r.height) { hide(); return; }
    const margin = 8;
    const w = Math.min(230, document.documentElement.clientWidth - 2 * margin);
    const h = document.documentElement.clientHeight;
    menu.style.width = w + 'px';
    menu.style.maxHeight = Math.max(40, h - 2 * margin) + 'px';
    const desiredHeight = menu.getBoundingClientRect().height;
    const below = h - r.bottom - 6 - margin;
    const above = r.top - 6 - margin;
    const useAbove = below < desiredHeight && above > below;
    const available = Math.max(40, useAbove ? above : below);
    menu.style.maxHeight = available + 'px';
    const mh = menu.getBoundingClientRect().height;
    menu.style.left = Math.max(margin, Math.min(r.left, document.documentElement.clientWidth - w - margin)) + 'px';
    menu.style.top = Math.max(margin, useAbove ? r.top - 6 - mh : r.bottom + 6) + 'px';
  }

  function show() {
    if (open || !button.getClientRects().length) return;
    open = true;
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    position();
    selected.focus({preventScroll:true});
  }

  button.addEventListener('click', () => open ? hide(true) : show(), {signal});
  button.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      show();
      links[e.key === 'ArrowDown' ? 0 : links.length - 1].focus({preventScroll:true});
    }
  }, {signal});
  menu.addEventListener('keydown', e => {
    const i = links.indexOf(document.activeElement);
    const next = e.key === 'ArrowDown' ? (i + 1) % links.length :
      e.key === 'ArrowUp' ? (i + links.length - 1) % links.length :
      e.key === 'Home' ? 0 : e.key === 'End' ? links.length - 1 : -1;
    if (next >= 0) {
      e.preventDefault();
      links[next].focus({preventScroll:true});
    } else if (e.key === 'Tab' && (e.shiftKey ? i === 0 : i === links.length - 1)) {
      // Volta à ordem de tabulação do lugar em que o botão está montado.
      hide(true);
    }
  }, {signal});
  menu.addEventListener('click', e => {
    const link = e.target.closest('a[data-tab]');
    if (link) hide(link === selected);
  }, {signal});
  document.addEventListener('pointerdown', e => {
    if (open && !slot.contains(e.target) && !menu.contains(e.target)) hide();
  }, {signal});
  document.addEventListener('focusin', e => {
    if (open && !slot.contains(e.target) && !menu.contains(e.target)) hide();
  }, {signal});
  document.addEventListener('keydown', e => {
    if (open && e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      hide(true);
    }
  }, {signal, capture:true});
  document.addEventListener('scroll', position, {signal, capture:true, passive:true});
  window.addEventListener('resize', position, {signal});
  signal.addEventListener('abort', () => {
    menu.remove();
    slot.remove();
  }, {once:true});
  return { slot, marker, hide };
}
