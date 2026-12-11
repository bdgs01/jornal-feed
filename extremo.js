// ⚠️ EXTREMO: pra quando a internet esta quase morta
// Liga e desliga no botao ⚠️. Funciona junto com o Olho, o Live, o 🔋 Eco e qualquer aba. Nao tira nada do que ja existe.
// O que muda com ele ligado:
// 1) video do YouTube em 144p, a menor qualidade que o YouTube tem (o player e desenhado minusculo e ampliado na tela)
// 2) capas na menor versao que existe (120x90, uns 3 KB)
// 3) toda a internet vai pro video: a ronda de novidades, os Livros e o Prime ficam parados
// 4) ao abrir o app, nada de busca completa (o botao ↻ continua buscando tudo na hora, se voce quiser)
// 5) sem desfoque e sem animacao, igual ao Eco
(() => {
  const CHAVE = 'jornalfeed:extremo';
  const ALTURA = 144;   // 144p
  let extremo = lerLocal(CHAVE, false) === true;

  const css = document.createElement('style');
  css.textContent = `
    .chip.extremo { border-color: rgba(255,204,0,.6); }
    .chip.extremo.ativo { background: #ffcc00; border-color: #ffcc00; color: #111; }
    body.extremo *, body.extremo *::before, body.extremo *::after { backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
      animation: none !important; transition: none !important; text-shadow: none !important; }
    body.extremo .chip:not(.ativo), body.extremo .selo, body.extremo #progresso { background: rgba(20,20,24,.88); }
    body.extremo #tela iframe { transform-origin: 0 0; }`;
  document.head.appendChild(css);

  const botao = document.createElement('button');
  botao.className = 'chip extremo'; botao.id = 'botao-extremo'; botao.textContent = '⚠️';
  botao.title = 'Modo extremo: internet muito fraca';
  (document.getElementById('botao-eco') || document.getElementById('botao-olho')).after(botao);
  botao.onclick = () => ligar(!extremo, true);

  function ligar(sim, avisar) {
    extremo = sim; gravarLocal(CHAVE, extremo);
    document.body.classList.toggle('extremo', extremo);
    botao.classList.toggle('ativo', extremo);
    if (ytCard) posicionarTela(ytCard); else ajustar();
    trocarMiniaturas();
    if (avisar && !coletando) {
      mostrarProgresso(extremo ? '⚠️ Extremo: vídeo em 144p, capa mínima, novidades paradas (↻ busca na hora)' : '⚠️ Extremo desligado');
      setTimeout(() => { if (!coletando) mostrarProgresso(''); }, 3200);
    }
  }

  // 1) 144p: o player fica minusculo por dentro e e ampliado por fora
  function ajustar() {
    if (!extremo) return;   // desligado: vale o tamanho normal (ou o do Eco)
    const f = tela.querySelector('iframe');
    if (!f) return;
    const w = parseFloat(tela.style.width) || 0, h = parseFloat(tela.style.height) || 0;
    if (!w || !h) return;
    const k = Math.min(1, ALTURA / (Math.min(w, h) * (devicePixelRatio || 1)));
    f.style.transformOrigin = '0 0';
    f.style.width = w * k + 'px'; f.style.height = h * k + 'px'; f.style.transform = 'scale(' + (1 / k) + ')';
    try { if (ytOk) yt.setPlaybackQuality('tiny'); } catch {}
  }
  const posicionarAntes = posicionarTela;
  posicionarTela = function (card) { posicionarAntes(card); ajustar(); };
  const tocarAntes = tocarVideo;   // ja encolhe antes do video carregar
  tocarVideo = function (card, v) { if (extremo) posicionarTela(card); return tocarAntes(card, v); };
  new MutationObserver(ajustar).observe(tela, { childList: true, subtree: true });

  // 2) capa minima
  const miniMinima = id => 'https://i.ytimg.com/vi/' + id + '/default.jpg';
  const miniEco = id => 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
  const montarAntes = montarCard;
  montarCard = function (v, pos) {
    const c = montarAntes(v, pos);
    const img = c.querySelector('.palco img');
    if (extremo && img) {
      if (!img.dataset.orig) img.dataset.orig = img.getAttribute('src');
      img.removeAttribute('onerror'); img.onerror = null; img.src = miniMinima(c.dataset.yt);
    }
    return c;
  };
  function trocarMiniaturas() {
    const eco = document.body.classList.contains('eco');
    for (const img of feed.querySelectorAll('.palco img')) {
      const id = img.closest('.card').dataset.yt;
      if (!img.dataset.orig) img.dataset.orig = img.getAttribute('src') || img.dataset.src || '';
      const alvo = extremo ? miniMinima(id) : eco ? miniEco(id) : img.dataset.orig;
      if (!alvo) continue;
      img.removeAttribute('onerror'); img.onerror = null;
      if (img.getAttribute('src')) { if (img.getAttribute('src') !== alvo) img.src = alvo; } else img.dataset.src = alvo;
    }
  }
  // se o Eco for ligado ou desligado com o Extremo ativo, as capas continuam minimas
  new MutationObserver(() => { if (extremo) trocarMiniaturas(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // 3) toda a internet pro video: ronda, Livros e Prime parados
  const passoAntes = passoRonda;
  passoRonda = function () { if (extremo) return; return passoAntes(); };
  if (fontes.length) ajustarRitmo();
  const buscarLivroAntes = buscarLivro;
  buscarLivro = async function (f) { if (extremo) return; return buscarLivroAntes(f); };
  const primeRSSAntes = primeRSS;
  primeRSS = async function (f) { if (extremo) return []; return primeRSSAntes(f); };
  const primeFundoAntes = primeFundo;
  primeFundo = async function (f) {
    if (!extremo) return primeFundoAntes(f);
    prime.fundoEm[f.nome] = Date.now() - (PRIME_FUNDO_DIAS - 1) * 86400e3;   // tenta de novo daqui a 1 dia
    return [];
  };

  // 4) nada de busca completa automatica (o ↻ continua funcionando)
  const atualizarAntes = atualizar;
  atualizar = function (forcar) {
    if (extremo && !forcar && itens.length) { verificarNovas(); return Promise.resolve(); }
    return atualizarAntes(forcar);
  };

  // ⚙ mostra se o Extremo esta ligado
  const abrirStatusAntes = abrirStatus;
  abrirStatus = function () {
    abrirStatusAntes();
    const p = document.createElement('p'); p.className = 'linha';
    p.textContent = '⚠️ Extremo ' + (extremo ? 'ligado: vídeo em 144p, novidades paradas' : 'desligado');
    const h2 = document.querySelector('#painel h2'); if (h2) h2.after(p);
  };
  document.getElementById('abrir-status').onclick = abrirStatus;

  if (extremo) ligar(true, false);
})();
