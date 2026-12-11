// 🔋 ECO: modo ultra economia de dados (e de bateria)
// Liga e desliga no botao 🔋 Eco (ou tecla E no computador). Funciona junto com o Olho, o Live e qualquer aba.
// O que muda com ele ligado:
// 1) video do YouTube no maximo 360p: o player e desenhado pequeno e ampliado na tela (o YouTube escolhe a qualidade pelo tamanho do player)
// 2) miniaturas leves (a capa pequena, uns 10 KB)
// 3) a ronda de novidades fica 6x mais lenta: cada canal de 60 em 60 min, em vez de 10 em 10
// 4) Livros de hora em hora, Prime de 3 em 3 horas, e a pescaria funda do Prime (a mais pesada) fica parada
// 5) ao abrir o app, so faz a busca completa se o acervo tiver mais de 3 horas (o botao ↻ continua buscando tudo na hora)
// 6) sem desfoque e sem animacao: menos trabalho pra placa de video, menos bateria
// O video continua instantaneo: o player unico e o mesmo, so muda o tamanho do desenho.
(() => {
  const CHAVE_ECO = 'jornalfeed:eco';
  const ECO_RONDA_X = 6;       // ronda 6x mais lenta
  const ECO_LIVROS_MIN = 60;   // cada canal de livro no maximo de hora em hora
  const ECO_PRIME_MIN = 180;   // cada canal do Prime no maximo de 3 em 3 horas
  const ECO_ACERVO_H = 3;      // ao abrir: so busca tudo se o acervo tiver mais de 3 horas
  const ECO_ALTURA = 360;      // teto de qualidade: 360p
  let eco = lerLocal(CHAVE_ECO, false) === true;

  const css = document.createElement('style');
  css.textContent = `
    .chip.eco { border-color: rgba(120,220,140,.55); }
    .chip.eco.ativo { background: #4cd964; border-color: #4cd964; color: #111; }
    body.eco *, body.eco *::before, body.eco *::after { backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
      animation: none !important; transition: none !important; text-shadow: none !important; }
    body.eco .chip:not(.ativo), body.eco .selo, body.eco #progresso { background: rgba(20,20,24,.88); }
    body.eco #tela iframe { transform-origin: 0 0; }`;
  document.head.appendChild(css);

  const botao = document.createElement('button');
  botao.className = 'chip eco'; botao.id = 'botao-eco'; botao.textContent = '🔋 Eco';
  document.getElementById('botao-olho').after(botao);
  botao.onclick = () => ligarEco(!eco, true);
  document.addEventListener('keydown', e => {
    if (olho || e.ctrlKey || e.altKey || e.metaKey || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key.toLowerCase() === 'e') ligarEco(!eco, true);
  });

  function ligarEco(sim, avisar) {
    eco = sim; gravarLocal(CHAVE_ECO, eco);
    document.body.classList.toggle('eco', eco);
    botao.classList.toggle('ativo', eco);
    if (ytCard) posicionarTela(ytCard); else ajustarIframe();
    trocarMiniaturas();
    if (avisar && !coletando) {
      mostrarProgresso(eco ? '🔋 Eco ligado: vídeo até 360p, menos busca, menos bateria' : '🔋 Eco desligado');
      setTimeout(() => { if (!coletando) mostrarProgresso(''); }, 2600);
    }
  }

  // 1) 360p: o player fica pequeno por dentro e e ampliado por fora, cobrindo a mesma area
  function ajustarIframe() {
    const f = tela.querySelector('iframe');
    if (!f) return;
    const w = parseFloat(tela.style.width) || 0, h = parseFloat(tela.style.height) || 0;
    const k = w && h ? ECO_ALTURA / (Math.min(w, h) * (devicePixelRatio || 1)) : 1;
    if (!eco || k >= 1) { f.style.width = f.style.height = f.style.transform = ''; return; }
    f.style.width = w * k + 'px'; f.style.height = h * k + 'px'; f.style.transform = 'scale(' + (1 / k) + ')';
    try { if (ytOk) yt.setPlaybackQuality('medium'); } catch {}
  }
  const posicionarOriginal = posicionarTela;
  posicionarTela = function (card) { posicionarOriginal(card); ajustarIframe(); };
  const tocarOriginal = tocarVideo;   // ja encolhe antes do video carregar, pra ele nem comecar em qualidade alta
  tocarVideo = function (card, v) { if (eco) posicionarTela(card); return tocarOriginal(card, v); };
  new MutationObserver(ajustarIframe).observe(tela, { childList: true, subtree: true });

  // 2) miniaturas leves
  const miniLeve = id => 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
  const montarOriginal = montarCard;
  montarCard = function (v, pos) {
    const c = montarOriginal(v, pos);
    const img = c.querySelector('.palco img');
    if (eco && img) { img.dataset.orig = img.getAttribute('src'); img.removeAttribute('onerror'); img.onerror = null; img.src = miniLeve(c.dataset.yt); }
    return c;
  };
  function trocarMiniaturas() {
    for (const img of feed.querySelectorAll('.palco img')) {
      const id = img.closest('.card').dataset.yt;
      if (eco && !img.dataset.orig) img.dataset.orig = img.getAttribute('src') || img.dataset.src || '';
      const alvo = eco ? miniLeve(id) : img.dataset.orig;
      if (!alvo) continue;
      img.removeAttribute('onerror'); img.onerror = null;
      if (img.getAttribute('src')) img.src = alvo; else img.dataset.src = alvo;
    }
  }

  // 3) ronda 6x mais lenta
  let tique = 0;
  const passoOriginal = passoRonda;
  passoRonda = function () { if (eco && tique++ % ECO_RONDA_X) return; return passoOriginal(); };
  if (fontes.length) ajustarRitmo();   // a ronda ja tinha comecado: recomeca usando a versao nova

  // 4) Livros e Prime buscam menos
  const em = lerLocal('jornalfeed:eco-em', { livros: {}, prime: {} });
  let timerEm = null;
  const guardarEm = () => { if (!timerEm) timerEm = setTimeout(() => { timerEm = null; gravarLocal('jornalfeed:eco-em', em); }, 10000); };
  const buscarLivroOriginal = buscarLivro;
  buscarLivro = async function (f) {
    if (eco && Date.now() - (em.livros[f.nome] || 0) < ECO_LIVROS_MIN * 60e3) return;
    em.livros[f.nome] = Date.now(); guardarEm();
    return buscarLivroOriginal(f);
  };
  const primeRSSOriginal = primeRSS;
  primeRSS = async function (f) {
    if (eco && Date.now() - (em.prime[f.nome] || 0) < ECO_PRIME_MIN * 60e3) return [];
    em.prime[f.nome] = Date.now(); guardarEm();
    return primeRSSOriginal(f);
  };
  const primeFundoOriginal = primeFundo;
  primeFundo = async function (f) {
    if (!eco) return primeFundoOriginal(f);
    prime.fundoEm[f.nome] = Date.now() - (PRIME_FUNDO_DIAS - 1) * 86400e3;   // tenta de novo daqui a 1 dia
    return [];
  };

  // 5) sem busca completa ao abrir, se o acervo e recente
  const atualizarOriginal = atualizar;
  atualizar = function (forcar) {
    if (eco && !forcar && itens.length && Date.now() - acervo.atualizado < ECO_ACERVO_H * 3600e3) { verificarNovas(); return Promise.resolve(); }
    return atualizarOriginal(forcar);
  };

  // ⚙ mostra se o Eco esta ligado e a qualidade do video tocando agora
  const abrirStatusOriginal = abrirStatus;
  abrirStatus = function () {
    abrirStatusOriginal();
    let q = '';
    try { if (ytOk && ytCard) q = yt.getPlaybackQuality(); } catch {}
    const nomes = { tiny: '144p', small: '240p', medium: '360p', large: '480p', hd720: '720p', hd1080: '1080p', hd1440: '1440p', hd2160: '4K', highres: 'acima de 4K' };
    const p = document.createElement('p'); p.className = 'linha';
    p.textContent = '🔋 Eco ' + (eco ? 'ligado' : 'desligado') + (q && q !== 'unknown' ? ' · vídeo tocando agora em ' + (nomes[q] || q) : '');
    const h2 = document.querySelector('#painel h2'); if (h2) h2.after(p);
  };
  document.getElementById('abrir-status').onclick = abrirStatus;

  if (eco) ligarEco(true, false);
})();