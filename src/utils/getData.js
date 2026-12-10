const API = 'https://rickandmortyapi.com/api/character/';

const cache = new Map();

const getData = async (id) => {
    const apiURL = id ? `${API}${id}` : API;
    if (cache.has(apiURL)) return cache.get(apiURL);
    try {
        const response = await fetch(apiURL);
        const data = await response.json();
        const exitosa = response.ok !== false && !(data && typeof data === 'object' && 'error' in data);
        if (exitosa) cache.set(apiURL, data);
        return data;
    } catch (error) {
        console.log('Fetch Error', error);
    };
};

export const clearCache = () => cache.clear();

export default getData;
