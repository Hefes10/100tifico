import getData from '../utils/getData.js';
import { renderHomeShell, renderStatus, resolveHomeView } from '../templates/characterList.js';

const Home = async () => renderHomeShell();

Home.afterRender = async (container) => {
  const status = container.querySelector('[data-home-status]');
  const list = container.querySelector('[data-home-list]');
  // La región viva ya está montada (vacía) cuando corre afterRender, así que
  // publicar la carga acá se anuncia sin mover el foco ni demorar la consulta.
  status.innerHTML = renderStatus('loading');
  const data = await getData().catch(() => undefined);
  const view = resolveHomeView(data);
  list.innerHTML = view.list;
  status.innerHTML = view.status;
};

export default Home;
