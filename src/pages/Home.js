import getData from '../utils/getData.js';
import { renderHomeShell, renderStatus, resolveHomeView } from '../templates/characterList.js';

const ANNOUNCE_DELAY_MS = 100;

const Home = async () => renderHomeShell();

Home.afterRender = async (container) => {
  const status = container.querySelector('[data-home-status]');
  const list = container.querySelector('[data-home-list]');
  // La región viva se monta vacía; el mensaje de carga se publica después
  // para que los lectores de pantalla lo anuncien, sin mover el foco.
  // La consulta arranca recién después de publicar la carga, así el
  // resultado nunca la reemplaza antes de que se pueda mostrar.
  await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS));
  status.innerHTML = renderStatus('loading');
  const data = await getData().catch(() => undefined);
  const view = resolveHomeView(data);
  list.innerHTML = view.list;
  status.innerHTML = view.status;
};

export default Home;
