export const HOME_MESSAGES = {
  loading: 'Cargando personajes…',
  loaded: 'Personajes cargados.',
  empty: 'No hay personajes para mostrar.',
  error: 'No se pudieron cargar los personajes.',
};

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderCharacterCard(character) {
  const id = escapeHtml(character.id);
  const image = escapeHtml(character.image);
  const name = escapeHtml(character.name);
  return `<article class="Character-item"><a href="#/${id}/"><img src="${image}" alt=""><h2>${name}</h2></a></article>`;
}

export function renderCharacterGrid(characters) {
  return `<div class="Characters">${characters.map(renderCharacterCard).join('')}</div>`;
}

export function renderStatus(state) {
  switch (state) {
    case 'loading':
      return `<div class="Main-loading" aria-hidden="true"></div><p class="Home-message">${HOME_MESSAGES.loading}</p>`;
    case 'success':
      return `<p class="visually-hidden">${HOME_MESSAGES.loaded}</p>`;
    case 'empty':
      return `<p class="Home-message">${HOME_MESSAGES.empty}</p>`;
    case 'error':
      return `<p class="Home-message">${HOME_MESSAGES.error}</p>`;
    default:
      throw new Error('Estado desconocido: ' + state);
  }
}

export function renderHomeShell() {
  return `<section class="Home"><div class="Home-status" role="status" aria-live="polite" lang="es" data-home-status>${renderStatus('loading')}</div><div class="Home-list" data-home-list></div></section>`;
}

export function resolveHomeView(data) {
  if (!data || !Array.isArray(data.results)) {
    return { status: renderStatus('error'), list: '' };
  }
  if (data.results.length === 0) {
    return { status: renderStatus('empty'), list: '' };
  }
  return { status: renderStatus('success'), list: renderCharacterGrid(data.results) };
}
