import getData from '../utils/getData.js';
import { renderHomeShell, resolveHomeView } from '../templates/characterList.js';

const Home = async () => renderHomeShell();

Home.afterRender = async (container) => {
  const status = container.querySelector('[data-home-status]');
  const list = container.querySelector('[data-home-list]');
  let data;
  try { data = await getData(); } catch (error) { data = undefined; }
  const view = resolveHomeView(data);
  list.innerHTML = view.list;
  status.innerHTML = view.status;
};

export default Home;
