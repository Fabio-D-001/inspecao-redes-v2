// Service worker: guarda o aplicativo para uso offline, as áreas do mapa já visitadas e a rede
// dos alimentadores já abertos. Os nomes dos caches começam com "v2-" porque a versão 1.0 usa o
// mesmo endereço (github.io) e o mesmo armazenamento de caches.
const VERSAO = '2.6.0';
const APP = `v2-app-${VERSAO}`;
const MAPA = 'v2-mapa-tiles';
const DADOS = 'v2-dados-2025';
const MAX_TILES = 3000;
const MAX_ALIMENTADORES = 400;

const ARQUIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'dados/distribuidoras.json',
  'js/dialogo.js', 'js/db.js', 'js/pastas.js', 'js/relatorio.js', 'js/rede.js', 'js/kmz.js', 'js/app.js',
  'vendor/jszip.min.js', 'vendor/jspdf.umd.min.js',
  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css',
  'vendor/leaflet/images/marker-icon.png', 'vendor/leaflet/images/marker-icon-2x.png',
  'vendor/leaflet/images/marker-shadow.png', 'vendor/leaflet/images/layers.png', 'vendor/leaflet/images/layers-2x.png',
  'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', e => {
  // cache: 'reload' busca no servidor, sem a cópia do cache HTTP: a versão nova não fica com arquivos antigos.
  e.waitUntil(caches.open(APP).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nomes => Promise.all(nomes.filter(n => n.startsWith('v2-') && n !== APP && n !== MAPA && n !== DADOS)
      .map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Busca na internet com limite de tempo. Com sinal fraco, o pedido fica sem resposta por minutos e o mapa
// parece travado; sem internet, nem tenta.
function buscar(req, ms) {
  if (self.navigator && self.navigator.onLine === false) return Promise.reject(new Error('sem internet'));
  const ctl = new AbortController();
  const relogio = setTimeout(() => ctl.abort(), ms);
  // a abertura da página (navigate) não aceita opções no pedido: busca pelo endereço
  return fetch(req.mode === 'navigate' ? req.url : req, { signal: ctl.signal }).finally(() => clearTimeout(relogio));
}
const LIMITE_TILE = 8000, LIMITE_DADOS = 60000, LIMITE_APP = 30000;

const ehTile = url => url.hostname === 'tile.openstreetmap.org' || url.hostname === 'server.arcgisonline.com';

// Conferir o limite lista todo o cache (milhares de itens): faz isso só a cada 50 arquivos novos, e não a
// cada imagem do mapa, o que atrasava o fundo do mapa ao arrastar.
const novos = {};
async function limitar(nome, max) {
  novos[nome] = (novos[nome] || 0) + 1;
  if (novos[nome] % 50 !== 1) return;
  const cache = await caches.open(nome);
  const chaves = await cache.keys();
  for (let i = 0; i < chaves.length - max; i++) await cache.delete(chaves[i]);
}

// Guardado primeiro: responde com a cópia e só busca na rede o que ainda não tem.
function guardado(e, nome, max, limite) {
  e.respondWith(caches.open(nome).then(async cache => {
    const salvo = await cache.match(e.request);
    if (salvo) return salvo;
    try {
      const resp = await buscar(e.request, limite);
      if (resp.ok || resp.type === 'opaque') { cache.put(e.request, resp.clone()); limitar(nome, max); }
      return resp;
    } catch (err) {
      return new Response('', { status: 504 });
    }
  }));
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  if (ehTile(url)) return guardado(e, MAPA, MAX_TILES, LIMITE_TILE);

  if (url.origin !== self.location.origin) return;

  // Rede dos alimentadores (BDGD de um ano): não muda, então fica guardada depois do primeiro acesso.
  const escopo = new URL(self.registration.scope).pathname;
  if (url.pathname.startsWith(`${escopo}dados/2025/`)) return guardado(e, DADOS, MAX_ALIMENTADORES, LIMITE_DADOS);

  // Arquivos do app: responde com a cópia guardada (funciona offline) e, se houver
  // internet, atualiza a cópia em segundo plano para a próxima abertura.
  if (url.pathname.startsWith(escopo)) {
    e.respondWith(caches.open(APP).then(async cache => {
      const salvo = await cache.match(e.request, { ignoreSearch: true });
      const rede = buscar(e.request, LIMITE_APP).then(resp => {
        if (resp.ok) cache.put(e.request, resp.clone());
        return resp;
      }).catch(() => null);
      if (salvo) { e.waitUntil(rede); return salvo; }
      return (await rede) || new Response('Sem conexão', { status: 503 });
    }));
  }
});
