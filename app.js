// ================= Esqueletos das listas (com botão "+") =================
// Cada esqueleto é uma lista de linhas; cada linha tem um ou mais sub-campos lado a lado.
//   texto     = caixa de texto de uma linha
//   selecao   = caixa de seleção (opcoes)
//   descricao = caixa de texto grande
const DADOS = ['1d6', '1d8', '1d12'];
const ACOES = ['Passiva', 'Reação', '1', '2', '3'];

const NOME = item => ({ chave: 'nome', tipo: 'texto', rotulo: `Nome do ${item}`, classe: 'entrada-nome' });
const ACAO_E_DETERMINACAO = [
  { chave: 'acoes', tipo: 'selecao', rotulo: 'Custo de ações', opcoes: ACOES, prefixoOpcao: 'Ações: ' },
  { chave: 'determinacao', tipo: 'texto', rotulo: 'Custo de Determinação' },
];
const DESCRICAO = item => ({ chave: 'descricao', tipo: 'descricao', rotulo: `Descrição do ${item}` });

const ROLAGEM_E_DANO = [
  { chave: 'bonus', tipo: 'texto', rotulo: 'Bônus de ataque' },
  { chave: 'dado', tipo: 'selecao', rotulo: 'Dado de dano', opcoes: DADOS },
  { chave: 'dano', tipo: 'texto', rotulo: 'Bônus de dano' },
];

const ESQUELETO_ATAQUE = [
  [NOME('ataque')],
  ACAO_E_DETERMINACAO,
  ROLAGEM_E_DANO,
  [DESCRICAO('ataque')],
];

const GRAUS = ['Grau 1', 'Grau 2', 'Grau 3', 'Grau 4', 'Grau 5'];
const ESQUELETO_PODER = [
  [NOME('poder')],
  [
    { chave: 'poderAdquirido', tipo: 'texto', rotulo: 'Nome do Poder Adquirido' },
    { chave: 'grau', tipo: 'selecao', rotulo: 'Grau do Poder Adquirido', opcoes: GRAUS },
    ...ACAO_E_DETERMINACAO,
  ],
  ROLAGEM_E_DANO,
  [DESCRICAO('poder')],
];

const ESQUELETO_CONHECIMENTO = [
  [{ chave: 'nome', tipo: 'texto', rotulo: 'Nome do Conhecimento ou Traço', classe: 'entrada-nome' }],
  [{ chave: 'tipo', tipo: 'selecao', rotulo: 'Tipo', opcoes: ['Conhecimento', 'Traço'] }],
  [{ chave: 'descricao', tipo: 'descricao', rotulo: 'Descrição do Conhecimento ou Traço' }],
];

const ESQUELETO_HABILIDADE = [
  [{ chave: 'nome', tipo: 'texto', rotulo: 'Nome da Habilidade Especial', classe: 'entrada-nome' }],
  ACAO_E_DETERMINACAO,
  [{ chave: 'descricao', tipo: 'descricao', rotulo: 'Descrição da Habilidade Especial' }],
];

// Linhas de resumo mostradas na Ficha Final para cada tipo de lista.
// Seleções não escolhidas ('') aparecem como "—".
const resumoCusto = e => `Ações: ${e.acoes || '—'}   ·   Determinação: ${e.determinacao.trim() || '—'}`;
const resumoAtaque = e => [
  resumoCusto(e),
  `Acerto: ${formatarBonus(e.bonus) || '—'}   ·   Dano: ${e.dado || '—'}${formatarBonus(e.dano, ' ')}`,
];
const resumoPoder = e => [
  `Poder Adquirido: ${e.poderAdquirido.trim() || '—'}${e.grau ? ` (${e.grau})` : ''}`,
  ...resumoAtaque(e),
];

// ================= Tier e Arquétipos =================
// Cada Tier define a base mínima de Determinação e Defesa.
const TIERS = {
  'Tier E': { determinacao: 5, defesa: 12 },
  'Tier D': { determinacao: 12, defesa: 15 },
  'Tier C': { determinacao: 15, defesa: 18 },
  'Tier B': { determinacao: 20, defesa: 21 },
  'Tier A': { determinacao: 30, defesa: 25 },
  'Tier S': { determinacao: 50, defesa: 30 },
};
const ERRO_BASE = 'Você não possuí permissão para Alterar esse valor, para um menor.';

const ARQUETIPOS = ['Brutamonte', 'Capanga', 'Chefão', 'Furtivo', 'General', 'Gênio', 'Gigante',
  'Grupo', 'Monstro Imortal', 'Predador', 'Vilão'];
const MAX_ARQUETIPOS = 3;
const ERRO_ARQUETIPOS = 'Você colocou o limite máximo de arquétipo para uma Ameaça.';

// Pares de Arquétipos que não podem estar juntos na mesma ficha.
const ARQUETIPOS_INCOMPATIVEIS = [['Vilão', 'Capanga']];
const ERRO_INCOMPATIVEIS = 'Os Arquétipos Vilão e Capanga, não podem ser selecionados ao mesmo tempo na ficha.';
const incompativeis = (a, b) =>
  ARQUETIPOS_INCOMPATIVEIS.some(([x, y]) => (a === x && b === y) || (a === y && b === x));

// Base mínima do Tier para Determinação/Defesa; null quando nenhum Tier foi escolhido.
const baseDoTier = (id, tier = ficha.tier) => (TIERS[tier] ? TIERS[tier][id] : null);
const baseDoCampo = (campo, tier) => baseDoTier(campo.baseTier || campo.id, tier);

// Converte texto em número (ex.: "+2" -> 2); vazio ou inválido conta como 0.
function paraNumero(texto) {
  const n = Number(String(texto || '').trim());
  return Number.isFinite(n) ? n : 0;
}

// ================= Estrutura da ficha =================
// Cada item de BOXES é uma "Box" visual, na ordem em que aparece.
// Tipos de campo: linha, bloco, selecao, base (número com mínimo definido pelo Tier),
// arquetipos (até 3 seleções), condicao (3 caixas marcáveis), lista (esqueletos com "+")
// e relogio (Relógio do Juízo Final).
// Disposição (classes no style.css): col-terco = 1/3 da largura, col-metade = 1/2,
// sem classe = largura inteira.
//   [ Box 1 | Box 2 | Atributos ]
//   [ Condição                  ]
//   [ Ataques     | Poderes     ]
//   [ Conhecimentos | Habilidades ]
//   [ Relógio do Juízo Final    ]
const BOXES = [
  { classe: 'col-terco', campos: [
    { id: 'nome', rotulo: 'Nomes da Ameaça', tipo: 'linha' },
    { id: 'tier', rotulo: 'Tier', tipo: 'selecao', opcoes: Object.keys(TIERS) },
    { id: 'arquetipos', rotulo: 'Arquétipos', tipo: 'arquetipos' },
  ] },
  // Box 2: [Determinação Atual | Determinação Máxima] / [Defesa | RD | Iniciativa]
  { classe: 'col-terco grade-box2', campos: [
    // baseTier: qual valor do Tier serve de mínimo (padrão: o próprio id).
    // editavelNaFicha: pode ser alterado na Ficha Final, sem limite mínimo.
    { id: 'determinacaoAtual', rotulo: 'Determinação Atual', tipo: 'base', baseTier: 'determinacao', editavelNaFicha: true },
    { id: 'determinacaoMaxima', rotulo: 'Determinação Máxima', tipo: 'base', baseTier: 'determinacao' },
    { id: 'defesa', rotulo: 'Defesa', tipo: 'base' },
    { id: 'rd', rotulo: 'RD', tipo: 'linha' },
    // Campo calculado (somente leitura): 10 + Agilidade.
    { id: 'iniciativa', rotulo: 'Iniciativa', tipo: 'calculado', calcular: d => 10 + paraNumero(d.agilidade) },
  ] },
  { classe: 'col-terco grade-2', campos: [
    { id: 'potencia', rotulo: 'Potência', tipo: 'linha' },
    { id: 'precisao', rotulo: 'Precisão', tipo: 'linha' },
    { id: 'agilidade', rotulo: 'Agilidade', tipo: 'linha' },
    { id: 'resistencia', rotulo: 'Resistência', tipo: 'linha' },
    { id: 'mente', rotulo: 'Mente', tipo: 'linha' },
    { id: 'espirito', rotulo: 'Espírito', tipo: 'linha' },
  ] },
  { campos: [
    { id: 'condicao', rotulo: 'Condição', tipo: 'condicao',
      nomes: ['Cansado', 'Ferido', 'K.O'], nomeExtra: 'Extra', maximo: 10 },
  ] },
  { classe: 'col-metade', campos: [
    { id: 'ataques', rotulo: 'Ataques Básicos', tipo: 'lista', nomeItem: 'ataque',
      linhas: ESQUELETO_ATAQUE, resumo: resumoAtaque },
  ] },
  { classe: 'col-metade', campos: [
    { id: 'poderes', rotulo: 'Poderes', tipo: 'lista', nomeItem: 'poder',
      linhas: ESQUELETO_PODER, resumo: resumoPoder },
  ] },
  { classe: 'col-metade', campos: [
    { id: 'conhecimentos', rotulo: 'Conhecimentos e Traços', tipo: 'lista', nomeItem: 'conhecimento ou traço',
      linhas: ESQUELETO_CONHECIMENTO, resumo: e => (e.tipo ? [e.tipo] : []) },
  ] },
  { classe: 'col-metade', campos: [
    { id: 'habilidades', rotulo: 'Habilidades Especiais', tipo: 'lista', nomeItem: 'habilidade especial',
      linhas: ESQUELETO_HABILIDADE, resumo: e => [resumoCusto(e)] },
  ] },
  { campos: [
    { id: 'relogio', rotulo: 'Relógio do Juízo Final', tipo: 'relogio', fatias: [2, 4, 6, 8] },
  ] },
];

const TODOS_CAMPOS = BOXES.flatMap(b => b.campos);

// Cria um esqueleto vazio: textos em branco e seleções em "Selecione uma Opção" ('').
function novaEntrada(campo) {
  const entrada = {};
  for (const sub of campo.linhas.flat()) entrada[sub.chave] = '';
  return entrada;
}

// ================= Caixas de seleção =================
// Toda caixa de seleção começa em "Selecione uma Opção" (valor '').
const TEXTO_SELECIONE = 'Selecione uma Opção';

function criarSelect(opcoes, valor, prefixo = '') {
  const select = document.createElement('select');
  const vazio = el('option', '', TEXTO_SELECIONE);
  vazio.value = '';
  select.appendChild(vazio);
  for (const opcao of opcoes) {
    const opt = el('option', '', prefixo + opcao);
    opt.value = opcao;
    select.appendChild(opt);
  }
  select.value = valor;
  // Deixa o texto cinza enquanto nada foi escolhido.
  const marcarVazio = () => select.classList.toggle('vazio', select.value === '');
  marcarVazio();
  select.addEventListener('change', marcarVazio);
  return select;
}

// Valor válido de uma seleção: uma das opções ou '' (nada escolhido).
const selecaoValida = (valor, opcoes) => (opcoes.includes(valor) ? valor : '');

// Estado único compartilhado pelas duas páginas.
// A ficha sempre começa zerada ao abrir o link (nada é guardado entre visitas).
let ficha = normalizar({});
let jogo = novoJogo(); // estado próprio da Ficha Final

// Garante que a ficha tenha a forma esperada (usada para criar uma ficha zerada).
function normalizar(dados) {
  for (const campo of TODOS_CAMPOS) {
    const valor = dados[campo.id];
    if (campo.tipo === 'calculado') continue; // calculado na hora de mostrar
    if (campo.tipo === 'selecao') {
      dados[campo.id] = selecaoValida(valor, campo.opcoes);
    } else if (campo.tipo === 'base') {
      // O Tier já foi normalizado antes (vem primeiro na ficha).
      const base = baseDoCampo(campo, dados.tier);
      const texto = typeof valor === 'string' ? valor.trim() : '';
      const n = Number(texto);
      if (base === null) {
        // Sem Tier: valor livre (ou vazio).
        dados[campo.id] = texto !== '' && Number.isFinite(n) ? String(n) : '';
      } else {
        const valido = texto !== '' && Number.isFinite(n) && n >= base;
        dados[campo.id] = valido ? String(n) : String(base);
      }
    } else if (campo.tipo === 'arquetipos') {
      const lista = (Array.isArray(valor) ? valor : [])
        .map(a => selecaoValida(a, ARQUETIPOS))
        .slice(0, MAX_ARQUETIPOS);
      dados[campo.id] = lista.length ? lista : [''];
    } else if (campo.tipo === 'relogio') {
      dados[campo.id] = normalizarRelogio(valor, campo);
    } else if (campo.tipo === 'condicao') {
      // A quantidade de caixas depende das habilidades: ajustada no fim (ajustarCondicao).
      if (!Array.isArray(valor)) dados[campo.id] = [];
    } else if (campo.tipo === 'lista') {
      let lista = Array.isArray(valor) ? valor : [];
      // Toda ficha começa com pelo menos um esqueleto.
      if (lista.length === 0) lista = [{}];
      // Completa sub-campos que não existiam antes (ex.: custo de ações).
      dados[campo.id] = lista.map(e => {
        const completa = { ...novaEntrada(campo), ...e };
        for (const sub of campo.linhas.flat()) {
          if (sub.tipo === 'selecao') completa[sub.chave] = selecaoValida(completa[sub.chave], sub.opcoes);
          if (sub.tipo !== 'selecao' && typeof completa[sub.chave] !== 'string') completa[sub.chave] = '';
        }
        return completa;
      });
    } else if (typeof valor !== 'string') {
      dados[campo.id] = '';
    }
  }
  dados.habilidades = habilidadesSincronizadas(dados.habilidades, dados.arquetipos);
  if (!Number.isInteger(dados.condicaoExtras)) dados.condicaoExtras = 0;
  ajustarCondicao(dados);
  return dados;
}

// ================= Efeitos das habilidades na ficha =================
function campoCondicao() {
  return TODOS_CAMPOS.find(c => c.tipo === 'condicao');
}

// Efeitos (definidos em habilidades-arquetipos.js) das habilidades de Arquétipo presentes na ficha.
function efeitosAtivos(dados) {
  const efeitos = [];
  for (const h of dados.habilidades) {
    if (!h.origem) continue;
    const def = (HABILIDADES_ARQUETIPO[h.origem] || []).find(d => `${h.origem}:${d.nome}` === h.chaveArquetipo);
    if (def && def.efeito) efeitos.push(def.efeito);
  }
  return efeitos;
}

// Quais caixas de Condição a ficha tem (nomes, da esquerda para a direita)
// e se o usuário pode adicionar mais.
//   condicaoRemove      -> remove caixas pelo nome (ex.: Direto ao Ponto remove Cansado e Ferido)
//   condicaoAdicionais  -> adiciona caixas "Extra" à esquerda (ex.: Duro na Queda = +2)
//   condicaoExpansivel  -> mostra o botão "+" para adicionar caixas "Extra" (até o máximo)
function regrasCondicao(dados) {
  const campo = campoCondicao();
  let base = [...campo.nomes];
  let extras = 0;
  let expansivel = false;
  for (const efeito of efeitosAtivos(dados)) {
    if (efeito.condicaoRemove) base = base.filter(n => !efeito.condicaoRemove.includes(n));
    if (efeito.condicaoAdicionais) extras += efeito.condicaoAdicionais;
    if (efeito.condicaoExpansivel) expansivel = true;
  }
  // Caixas do botão "+" só existem enquanto a habilidade que permite isso estiver na ficha.
  if (!expansivel) dados.condicaoExtras = 0;
  extras = Math.max(0, Math.min(extras + dados.condicaoExtras, campo.maximo - base.length));
  const nomes = [...Array(extras).fill(campo.nomeExtra), ...base];
  return { nomes, total: nomes.length, expansivel, maximo: campo.maximo };
}

// Recria as caixas de Condição ({ nome, marcado }), mantendo marcadas as que continuam existindo.
// Caixas "Extra" entram sempre pela esquerda, então as já existentes são casadas da direita
// para a esquerda (a mais próxima de "Cansado" continua sendo a mesma caixa).
function ajustarCondicao(dados) {
  const campo = campoCondicao();
  dados[campo.id] = remapearCaixas(dados[campo.id], regrasCondicao(dados).nomes);
}

function remapearCaixas(atual, nomes) {
  const nomeExtra = campoCondicao().nomeExtra;
  const extrasAtuais = atual.filter(c => c.nome === nomeExtra);
  const totalExtras = nomes.filter(n => n === nomeExtra).length;
  return nomes.map((nome, i) => {
    const anterior = nome === nomeExtra
      ? extrasAtuais[extrasAtuais.length - (totalExtras - i)]
      : atual.find(c => c.nome === nome);
    return { nome, marcado: !!(anterior && anterior.marcado) };
  });
}

// Após mudar Arquétipos ou usar "+"/"−": ajusta a Condição da Criação e da Ficha Final
// (a Ficha Final mantém as próprias marcações nas caixas que continuam existindo).
function reajustarCondicao() {
  ajustarCondicao(ficha);
  jogo.condicao = remapearCaixas(jogo.condicao, ficha.condicao.map(c => c.nome));
  atualizarCondicaoCriacao();
  marcarAlterada();
}

// Recria a Condição na página de Criação.
function atualizarCondicaoCriacao() {
  const antigo = document.getElementById('condicao-criacao');
  if (antigo) antigo.replaceWith(criarCondicaoCriacao());
}

// ================= Estado da Ficha Final =================
// A Ficha Final tem cópia própria das partes que podem ser mudadas nela (Condição e
// Determinação Atual). Mudanças na Ficha Final NÃO voltam para a Criação; mudanças
// na Criação continuam aparecendo na Ficha Final.
function novoJogo() {
  return {
    condicao: ficha.condicao.map(c => ({ ...c })),
    determinacaoAtual: ficha.determinacaoAtual,
    relogioPreenchidas: ficha.relogio.preenchidas,
  };
}

// ================= Habilidades dos Arquétipos =================
// function (e não const) para poder ser usada já durante o carregamento da ficha.
function campoHabilidades() {
  return TODOS_CAMPOS.find(c => c.id === 'habilidades');
}

// Devolve a lista de Habilidades Especiais contendo apenas as habilidades dos Arquétipos
// selecionados (primeiro) e as habilidades criadas pelo usuário (depois).
// Habilidades de um Arquétipo que já estavam na ficha são mantidas como estão (com edições).
function habilidadesSincronizadas(lista, arquetipos) {
  const doArquetipo = [];
  for (const arquetipo of new Set(arquetipos.filter(Boolean))) {
    for (const def of HABILIDADES_ARQUETIPO[arquetipo] || []) {
      const chave = `${arquetipo}:${def.nome}`;
      doArquetipo.push(lista.find(h => h.chaveArquetipo === chave) || {
        nome: def.nome,
        acoes: def.acoes || 'Passiva',
        determinacao: def.determinacao || '',
        descricao: def.descricao,
        origem: arquetipo,
        chaveArquetipo: chave,
      });
    }
  }
  const resultado = [...doArquetipo, ...lista.filter(h => !h.origem)];
  return resultado.length ? resultado : [novaEntrada(campoHabilidades())];
}

function aoMudarArquetipos() {
  ficha.habilidades = habilidadesSincronizadas(ficha.habilidades, ficha.arquetipos);
  const container = document.getElementById('lista-habilidades');
  if (container) renderizarListaEditavel(campoHabilidades(), container);
  reajustarCondicao();
  atualizar();
}

// Chamado a cada mudança na Criação de Ficha.
function atualizar() {
  atualizarCalculados();
  renderizarFicha();
  marcarAlterada();
}

// Atualiza na Criação os campos calculados (ex.: Iniciativa quando a Agilidade muda).
function atualizarCalculados() {
  for (const campo of TODOS_CAMPOS.filter(c => c.tipo === 'calculado')) {
    const alvo = document.getElementById('in-' + campo.id);
    if (alvo) alvo.textContent = campo.calcular(ficha);
  }
}

function criarCampoCalculado(campo, id) {
  const grupo = el('div', 'campo campo-calculado');
  grupo.appendChild(el('strong', '', campo.rotulo + ':'));
  const valor = el('div', 'valor valor-calculado', campo.calcular(ficha));
  if (id) valor.id = id;
  grupo.appendChild(valor);
  return grupo;
}

// Pequeno atalho para criar elementos.
function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

// Condição na Criação: marcar aqui vale para a Criação e também para a Ficha Final.
function criarCondicaoCriacao() {
  return criarCaixasCondicao(campoCondicao(), ficha.condicao, (i, marcado) => {
    ficha.condicao[i].marcado = marcado;
    jogo.condicao[i].marcado = marcado;
    renderizarFicha();
    marcarAlterada();
  }, true);
}

// Condição na Ficha Final: marcar aqui vale só para a Ficha Final.
function criarCondicaoFinal() {
  return criarCaixasCondicao(campoCondicao(), jogo.condicao, (i, marcado) => {
    jogo.condicao[i].marcado = marcado;
  });
}

// caixas: lista { nome, marcado } a mostrar; aoMarcar(i, marcado) é chamado ao clicar.
// comBotao: true na página de Criação (mostra "+" e "−" quando uma habilidade permitir).
function criarCaixasCondicao(campo, caixas, aoMarcar, comBotao = false) {
  const grupo = el('div', 'campo campo-condicao');
  if (comBotao) grupo.id = 'condicao-criacao';
  grupo.appendChild(el('strong', '', campo.rotulo + ':'));
  const linha = el('div', 'condicao-caixas');

  // Botão "+" fica à esquerda (as caixas "Extra" entram por esse lado).
  const regras = regrasCondicao(ficha);
  if (comBotao && regras.expansivel) {
    const add = el('button', 'btn-add', '+');
    add.type = 'button';
    add.disabled = regras.total >= regras.maximo;
    add.title = add.disabled
      ? `Limite máximo de ${regras.maximo} Caixas de Condição`
      : 'Adicionar Caixa de Condição';
    add.setAttribute('aria-label', add.title);
    add.addEventListener('click', () => {
      ficha.condicaoExtras++;
      reajustarCondicao();
      renderizarFicha();
    });
    linha.appendChild(add);
  }

  // Cada caixa com o nome logo abaixo.
  caixas.forEach((caixa, i) => {
    const item = el('label', 'cond-item');
    const cb = el('input', 'cond-cb');
    cb.type = 'checkbox';
    cb.checked = caixa.marcado;
    cb.addEventListener('change', () => aoMarcar(i, cb.checked));
    item.append(cb, el('span', 'cond-nome', caixa.nome));
    linha.appendChild(item);
  });

  // Botão "-" à direita: remove a última caixa "Extra" adicionada pelo "+" (a mais à esquerda).
  if (comBotao && regras.expansivel) {
    const remover = el('button', 'btn-remover', '−');
    remover.type = 'button';
    remover.disabled = ficha.condicaoExtras <= 0;
    remover.title = remover.disabled
      ? 'Não há Caixas Extra adicionadas para remover'
      : 'Remover Caixa de Condição Extra';
    remover.setAttribute('aria-label', remover.title);
    remover.addEventListener('click', () => {
      ficha.condicaoExtras--;
      reajustarCondicao();
      renderizarFicha();
    });
    linha.appendChild(remover);
  }

  grupo.appendChild(linha);
  return grupo;
}

// ================= Relógio do Juízo Final =================
// Estado na ficha: { nome, descricao, fatias (0 = nenhuma escolhida), preenchidas }.
// A Ficha Final tem a própria contagem de fatias preenchidas (jogo.relogioPreenchidas):
// preencher lá não altera a Criação; mudanças na Criação valem também para a Ficha Final.
function normalizarRelogio(valor, campo) {
  const r = valor && typeof valor === 'object' ? valor : {};
  const fatias = campo.fatias.includes(r.fatias) ? r.fatias : 0;
  const preenchidas = Number.isInteger(r.preenchidas) ? Math.max(0, Math.min(r.preenchidas, fatias)) : 0;
  return {
    nome: typeof r.nome === 'string' ? r.nome : '',
    descricao: typeof r.descricao === 'string' ? r.descricao : '',
    fatias,
    preenchidas,
  };
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function elSvg(tag, atributos) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [nome, valor] of Object.entries(atributos)) e.setAttribute(nome, valor);
  return e;
}

// Desenha o círculo dividido em "fatias", com as "preenchidas" primeiras pintadas
// (começando no topo, no sentido horário). Sem fatias, mostra o círculo inteiro.
function desenharRelogio(fatias, preenchidas) {
  const svg = elSvg('svg', { viewBox: '0 0 120 120', class: 'relogio-svg', role: 'img' });
  svg.setAttribute('aria-label', fatias
    ? `Relógio: ${preenchidas} de ${fatias} fatias preenchidas`
    : 'Relógio ainda sem fatias');
  const c = 60;
  const r = 56;
  const ponto = i => {
    const angulo = -Math.PI / 2 + (2 * Math.PI * i) / fatias;
    return `${(c + r * Math.cos(angulo)).toFixed(3)} ${(c + r * Math.sin(angulo)).toFixed(3)}`;
  };
  if (fatias === 0) {
    svg.appendChild(elSvg('circle', { cx: c, cy: c, r, class: 'fatia' }));
  } else {
    for (let i = 0; i < fatias; i++) {
      svg.appendChild(elSvg('path', {
        d: `M ${c} ${c} L ${ponto(i)} A ${r} ${r} 0 0 1 ${ponto(i + 1)} Z`,
        class: 'fatia' + (i < preenchidas ? ' preenchida' : ''),
      }));
    }
  }
  svg.appendChild(elSvg('circle', { cx: c, cy: c, r, class: 'contorno' }));
  return svg;
}

// Parte gráfica do relógio: botões [2 4 6 8] acima (só quando aoEscolherFatias é dado),
// o círculo, e [−] [+] abaixo para esvaziar/preencher uma fatia.
function criarGraficoRelogio(campo, estado, aoPreencher, aoEscolherFatias) {
  const grafico = el('div', 'relogio-grafico');
  const concluido = estado.fatias > 0 && estado.preenchidas >= estado.fatias;
  if (concluido) grafico.classList.add('relogio-concluido');

  if (aoEscolherFatias) {
    const linha = el('div', 'relogio-fatias');
    for (const n of campo.fatias) {
      const botao = el('button', n === estado.fatias ? 'ativo' : '', String(n));
      botao.type = 'button';
      botao.title = `Dividir o relógio em ${n} fatias`;
      botao.setAttribute('aria-pressed', String(n === estado.fatias));
      botao.addEventListener('click', () => aoEscolherFatias(n));
      linha.appendChild(botao);
    }
    grafico.appendChild(linha);
  }

  grafico.appendChild(desenharRelogio(estado.fatias, estado.preenchidas));

  const controles = el('div', 'relogio-controles');
  const menos = el('button', '', '−');
  menos.type = 'button';
  menos.title = 'Esvaziar uma fatia';
  menos.setAttribute('aria-label', menos.title);
  menos.disabled = estado.preenchidas <= 0;
  menos.addEventListener('click', () => aoPreencher(estado.preenchidas - 1));
  const mais = el('button', '', '+');
  mais.type = 'button';
  mais.title = 'Preencher uma fatia';
  mais.setAttribute('aria-label', mais.title);
  mais.disabled = estado.fatias === 0 || estado.preenchidas >= estado.fatias;
  mais.addEventListener('click', () => aoPreencher(estado.preenchidas + 1));
  controles.append(menos, mais);
  grafico.appendChild(controles);

  let texto;
  if (estado.fatias === 0) texto = aoEscolherFatias ? 'Escolha a quantidade de fatias' : 'Sem fatias definidas';
  else texto = concluido ? 'Concluído!' : `${estado.preenchidas} / ${estado.fatias}`;
  const status = el('div', 'relogio-status', texto);
  status.setAttribute('aria-live', 'polite');
  grafico.appendChild(status);
  return grafico;
}

// Relógio editável (nome, descrição, fatias e preenchimento). Usado na Criação de Ficha
// e nos Relógios do Escudo do Mestre.
//   rel     -> o objeto do relógio, alterado diretamente
//   idBase  -> prefixo único para os ids das caixas de texto
//   aoAlterar(tipo) -> chamado após cada mudança; tipo = 'texto', 'preencher' ou 'fatias'
//   cabecalho (opcional) -> elemento extra ao lado do título (ex.: botão de remover)
function criarRelogioEditavel(campo, rel, idBase, aoAlterar, cabecalho) {
  const caixa = el('div', 'campo relogio');
  const textos = el('div', 'relogio-textos');
  const titulo = el('div', 'relogio-titulo');
  titulo.appendChild(el('strong', '', campo.rotulo));
  if (cabecalho) titulo.appendChild(cabecalho);
  textos.append(
    titulo,
    criarTextoRelogio(rel, idBase, 'nome', 'Nome do Relógio do Juízo Final', false, aoAlterar),
    criarTextoRelogio(rel, idBase, 'descricao', 'Descrição do Relógio', true, aoAlterar),
  );

  let grafico;
  const desenhar = () => {
    const novo = criarGraficoRelogio(campo, rel,
      valor => {
        rel.preenchidas = valor;
        aoAlterar('preencher');
        desenhar();
      },
      n => {
        rel.fatias = n;
        rel.preenchidas = Math.min(rel.preenchidas, n);
        aoAlterar('fatias');
        desenhar();
      });
    if (grafico) grafico.replaceWith(novo);
    grafico = novo;
  };
  desenhar();
  caixa.append(textos, grafico);
  return caixa;
}

function criarTextoRelogio(rel, idBase, chave, rotulo, multilinha, aoAlterar) {
  const grupo = el('div', 'campo');
  const label = el('label', '', rotulo + ':');
  label.htmlFor = `${idBase}-${chave}`;
  const entrada = document.createElement(multilinha ? 'textarea' : 'input');
  entrada.id = `${idBase}-${chave}`;
  if (multilinha) entrada.rows = 4;
  else entrada.type = 'text';
  entrada.value = rel[chave];
  entrada.addEventListener('input', () => {
    rel[chave] = entrada.value;
    aoAlterar('texto');
  });
  grupo.append(label, entrada);
  return grupo;
}

// Relógio na Criação: escolher fatias e preencher valem para a Criação e para a Ficha Final.
function criarRelogioCriacao(campo) {
  return criarRelogioEditavel(campo, ficha.relogio, 'in-relogio', tipo => {
    if (tipo === 'preencher') jogo.relogioPreenchidas = ficha.relogio.preenchidas;
    if (tipo === 'fatias') jogo.relogioPreenchidas = Math.min(jogo.relogioPreenchidas, ficha.relogio.fatias);
    atualizar();
  });
}

// Relógio na Ficha Final: só preencher/esvaziar, e vale só para a Ficha Final.
function criarRelogioFinal(campo) {
  const rel = ficha.relogio;
  const caixa = el('div', 'campo relogio');
  const textos = el('div', 'relogio-textos');
  textos.appendChild(el('strong', '', campo.rotulo));
  const nome = el('div', 'campo');
  nome.append(el('strong', '', 'Nome:'), el('div', 'valor', rel.nome));
  const descricao = el('div', 'campo campo-bloco');
  descricao.append(el('strong', '', 'Descrição:'), el('div', 'valor', rel.descricao));
  textos.append(nome, descricao);

  let grafico;
  const desenhar = () => {
    const estado = { fatias: rel.fatias, preenchidas: jogo.relogioPreenchidas };
    const novo = criarGraficoRelogio(campo, estado, valor => {
      jogo.relogioPreenchidas = valor;
      desenhar();
    });
    if (grafico) grafico.replaceWith(novo);
    grafico = novo;
  };
  desenhar();
  caixa.append(textos, grafico);
  return caixa;
}

// ================= Página de Criação (editável) =================
function montarFormulario() {
  const form = document.getElementById('form-ficha');
  form.innerHTML = '';
  for (const box of BOXES) {
    const div = el('div', 'box' + (box.classe ? ' ' + box.classe : ''));
    for (const campo of box.campos) div.appendChild(criarCampoEditavel(campo));
    form.appendChild(div);
  }
}

function criarCampoEditavel(campo) {
  if (campo.tipo === 'condicao') return criarCondicaoCriacao();
  if (campo.tipo === 'relogio') return criarRelogioCriacao(campo);
  if (campo.tipo === 'lista') return criarListaEditavel(campo);
  if (campo.tipo === 'selecao') return criarSelecaoEditavel(campo);
  if (campo.tipo === 'base') return criarBaseEditavel(campo);
  if (campo.tipo === 'arquetipos') return criarArquetiposEditavel(campo);
  if (campo.tipo === 'calculado') return criarCampoCalculado(campo, 'in-' + campo.id);

  const grupo = el('div', 'campo campo-' + campo.tipo);
  const label = el('label', '', campo.rotulo + ':');
  label.htmlFor = 'in-' + campo.id;

  const entrada = document.createElement(campo.tipo === 'bloco' ? 'textarea' : 'input');
  entrada.id = 'in-' + campo.id;
  if (campo.tipo === 'linha') entrada.type = 'text';
  else entrada.rows = 4;
  entrada.value = ficha[campo.id];
  entrada.addEventListener('input', () => {
    ficha[campo.id] = entrada.value;
    atualizar();
  });

  grupo.append(label, entrada);
  return grupo;
}

function criarMensagemErro(texto) {
  const erro = el('div', 'erro', texto);
  erro.hidden = true;
  erro.setAttribute('role', 'alert');
  return erro;
}

function criarSelecaoEditavel(campo) {
  const grupo = el('div', 'campo campo-selecao');
  const label = el('label', '', campo.rotulo + ':');
  label.htmlFor = 'in-' + campo.id;

  const select = criarSelect(campo.opcoes, ficha[campo.id]);
  select.id = 'in-' + campo.id;
  select.addEventListener('change', () => {
    ficha[campo.id] = select.value;
    if (campo.id === 'tier') aplicarTier();
    atualizar();
  });

  grupo.append(label, select);
  return grupo;
}

// Ao trocar o Tier, Determinação (Atual e Máxima) e Defesa passam a ser a base do novo Tier
// (ou ficam vazias se voltar para "Selecione uma Opção").
function aplicarTier() {
  for (const campo of TODOS_CAMPOS.filter(c => c.tipo === 'base')) {
    const id = campo.id;
    const base = baseDoCampo(campo);
    definirValorCriacao(campo, base === null ? '' : String(base));
    const input = document.getElementById('in-' + id);
    if (input) {
      input.value = ficha[id];
      if (base === null) input.removeAttribute('min');
      else input.min = base;
      document.getElementById('erro-' + id).hidden = true;
    }
  }
}

// Valor definido na Criação: vale também para a Ficha Final (quando o campo é editável lá).
function definirValorCriacao(campo, valor) {
  ficha[campo.id] = valor;
  if (campo.editavelNaFicha) jogo[campo.id] = valor;
}

// Campo numérico cujo valor nunca pode ficar abaixo da base do Tier.
function criarBaseEditavel(campo) {
  const grupo = el('div', 'campo campo-base');
  const label = el('label', '', campo.rotulo + ':');
  label.htmlFor = 'in-' + campo.id;

  const input = document.createElement('input');
  input.type = 'number';
  input.id = 'in-' + campo.id;
  if (baseDoCampo(campo) !== null) input.min = baseDoCampo(campo);
  input.value = ficha[campo.id];

  const erro = criarMensagemErro(ERRO_BASE);
  erro.id = 'erro-' + campo.id;

  const abaixoDaBase = n => baseDoCampo(campo) !== null && n < baseDoCampo(campo);

  // Enquanto digita: só aceita valores válidos (iguais ou maiores que a base do Tier).
  input.addEventListener('input', () => {
    if (input.value === '') {
      // Sem Tier o campo pode ficar vazio; com Tier, o vazio é desfeito ao sair do campo.
      if (baseDoCampo(campo) === null) {
        definirValorCriacao(campo, '');
        atualizar();
      }
      return;
    }
    const n = Number(input.value);
    if (!Number.isFinite(n)) return;
    if (abaixoDaBase(n)) {
      erro.hidden = false;
      return;
    }
    erro.hidden = true;
    definirValorCriacao(campo, String(n));
    atualizar();
  });

  // Ao sair do campo: se ficou um valor inválido, volta para o último valor permitido.
  input.addEventListener('change', () => {
    const n = Number(input.value);
    const vazioComTier = input.value === '' && baseDoCampo(campo) !== null;
    if (vazioComTier || !Number.isFinite(n) || abaixoDaBase(n)) {
      if (input.value !== '') erro.hidden = false;
      input.value = ficha[campo.id];
    }
  });

  grupo.append(label, input, erro);
  return grupo;
}

function criarArquetiposEditavel(campo) {
  const grupo = el('div', 'campo campo-arquetipos');
  grupo.appendChild(el('strong', '', campo.rotulo + ':'));
  const container = el('div', 'arquetipos-linhas');
  const erro = criarMensagemErro(ERRO_ARQUETIPOS);
  grupo.append(container, erro);
  renderizarArquetipos(campo, container, erro);
  return grupo;
}

function renderizarArquetipos(campo, container, erro) {
  container.innerHTML = '';
  const lista = ficha[campo.id];

  lista.forEach((arquetipo, idx) => {
    const linha = el('div', 'arquetipo-linha');

    const select = criarSelect(ARQUETIPOS, arquetipo);
    select.setAttribute('aria-label', `Arquétipo ${idx + 1}`);
    select.addEventListener('change', () => {
      const outros = lista.filter((_, i) => i !== idx);
      if (outros.some(outro => incompativeis(select.value, outro))) {
        // Não permite a combinação: volta para o valor anterior e avisa.
        select.value = lista[idx];
        select.classList.toggle('vazio', select.value === '');
        erro.textContent = ERRO_INCOMPATIVEIS;
        erro.hidden = false;
        return;
      }
      erro.hidden = true;
      lista[idx] = select.value;
      aoMudarArquetipos();
    });
    linha.appendChild(select);

    if (idx === 0) {
      // Botão "+" ao lado do primeiro arquétipo.
      const add = el('button', 'btn-add', '+');
      add.type = 'button';
      add.title = 'Adicionar arquétipo';
      add.setAttribute('aria-label', 'Adicionar arquétipo');
      add.addEventListener('click', () => {
        if (lista.length >= MAX_ARQUETIPOS) {
          erro.textContent = ERRO_ARQUETIPOS;
          erro.hidden = false;
          return;
        }
        lista.push('');
        aoMudarArquetipos();
        renderizarArquetipos(campo, container, erro);
      });
      linha.appendChild(add);
    } else {
      const remover = el('button', 'btn-remover', '×');
      remover.type = 'button';
      remover.title = 'Remover arquétipo';
      remover.setAttribute('aria-label', 'Remover arquétipo');
      remover.addEventListener('click', () => {
        lista.splice(idx, 1);
        erro.hidden = true;
        aoMudarArquetipos();
        renderizarArquetipos(campo, container, erro);
      });
      linha.appendChild(remover);
    }

    container.appendChild(linha);
  });
}

function criarListaEditavel(campo) {
  const grupo = el('div', 'campo campo-lista');
  grupo.appendChild(el('strong', '', campo.rotulo + ':'));

  const container = el('div', 'lista-entradas');
  container.id = 'lista-' + campo.id;
  grupo.appendChild(container);

  const botaoAdd = el('button', 'btn-add', '+');
  botaoAdd.type = 'button';
  botaoAdd.title = `Adicionar ${campo.nomeItem}`;
  botaoAdd.setAttribute('aria-label', `Adicionar ${campo.nomeItem}`);
  botaoAdd.addEventListener('click', () => {
    ficha[campo.id].push(novaEntrada(campo));
    atualizar();
    renderizarListaEditavel(campo, container);
    container.lastElementChild.querySelector('input').focus();
  });
  grupo.appendChild(botaoAdd);

  renderizarListaEditavel(campo, container);
  return grupo;
}

function renderizarListaEditavel(campo, container) {
  container.innerHTML = '';
  const lista = ficha[campo.id];

  lista.forEach((entrada, idx) => {
    const card = el('div', 'entrada');

    // Habilidades vindas de um Arquétipo: mostram a origem e não podem ser removidas à mão
    // (somem sozinhas quando o Arquétipo sai da ficha).
    if (entrada.origem) {
      card.classList.add('entrada-arquetipo');
      card.appendChild(el('div', 'entrada-origem', `Arquétipo: ${entrada.origem}`));
    }

    campo.linhas.forEach((subcampos, iLinha) => {
      const linha = el('div', 'entrada-linha');
      linha.style.gridTemplateColumns = `repeat(${subcampos.length}, 1fr)`;
      if (subcampos.length >= 4) linha.classList.add('entrada-linha-larga');
      for (const sub of subcampos) linha.appendChild(criarSubcampo(sub, entrada));

      // Botão de remover fica ao lado do nome (primeira linha), só se houver mais de um item.
      if (iLinha === 0 && lista.length > 1 && !entrada.origem) {
        linha.classList.add('entrada-cabeca');
        linha.style.gridTemplateColumns = '';
        const remover = el('button', 'btn-remover', '×');
        remover.type = 'button';
        remover.title = `Remover ${campo.nomeItem}`;
        remover.setAttribute('aria-label', `Remover ${campo.nomeItem}`);
        remover.addEventListener('click', () => {
          lista.splice(idx, 1);
          atualizar();
          renderizarListaEditavel(campo, container);
        });
        linha.appendChild(remover);
      }
      card.appendChild(linha);
    });

    container.appendChild(card);
  });
}

function criarSubcampo(sub, entrada) {
  let elemento;
  if (sub.tipo === 'selecao') {
    elemento = criarSelect(sub.opcoes, entrada[sub.chave], sub.prefixoOpcao);
  } else if (sub.tipo === 'descricao') {
    elemento = document.createElement('textarea');
    elemento.rows = 4;
    elemento.placeholder = sub.rotulo;
  } else {
    elemento = document.createElement('input');
    elemento.type = 'text';
    elemento.placeholder = sub.rotulo;
  }
  if (sub.classe) elemento.classList.add(sub.classe);
  elemento.title = sub.rotulo;
  elemento.setAttribute('aria-label', sub.rotulo);
  elemento.value = entrada[sub.chave];
  elemento.addEventListener(sub.tipo === 'selecao' ? 'change' : 'input', () => {
    entrada[sub.chave] = elemento.value;
    atualizar();
  });
  return elemento;
}

// ================= Página Ficha Final (somente leitura) =================
function renderizarFicha() {
  const alvo = document.getElementById('ficha-final');
  alvo.innerHTML = '';
  for (const box of BOXES) {
    const div = el('div', 'box' + (box.classe ? ' ' + box.classe : ''));
    for (const campo of box.campos) div.appendChild(criarCampoLeitura(campo));
    alvo.appendChild(div);
  }
}

function criarCampoLeitura(campo) {
  // Partes interativas da Ficha Final: Condição e campos marcados como editavelNaFicha.
  if (campo.tipo === 'condicao') return criarCondicaoFinal();
  if (campo.tipo === 'relogio') return criarRelogioFinal(campo);
  if (campo.editavelNaFicha) return criarCampoEditavelNaFicha(campo);
  if (campo.tipo === 'calculado') return criarCampoCalculado(campo);

  const grupo = el('div', 'campo campo-' + campo.tipo);
  grupo.appendChild(el('strong', '', campo.rotulo + ':'));

  if (campo.tipo === 'lista') {
    for (const entrada of ficha[campo.id]) {
      const card = el('div', 'entrada entrada-leitura');
      card.appendChild(el('div', 'entrada-titulo', entrada.nome || `(${campo.nomeItem} sem nome)`));
      if (entrada.origem) card.appendChild(el('div', 'entrada-origem', `Arquétipo: ${entrada.origem}`));
      for (const texto of campo.resumo(entrada)) card.appendChild(el('div', 'entrada-stats', texto));
      if (entrada.descricao) card.appendChild(el('div', 'valor', entrada.descricao));
      grupo.appendChild(card);
    }
    return grupo;
  }

  // textContent: sem edição e sem injeção de HTML
  const valor = campo.tipo === 'arquetipos' ? ficha[campo.id].filter(Boolean).join(', ') : ficha[campo.id];
  grupo.appendChild(el('div', 'valor', valor));
  return grupo;
}

// Campo numérico livre na Ficha Final (ex.: Determinação Atual durante o jogo):
// aceita qualquer valor, inclusive abaixo da base do Tier e da Determinação Máxima.
function criarCampoEditavelNaFicha(campo) {
  const grupo = el('div', 'campo campo-editavel-ficha');
  const label = el('label', '', campo.rotulo + ':');
  label.htmlFor = 'out-' + campo.id;

  const input = document.createElement('input');
  input.type = 'number';
  input.id = 'out-' + campo.id;
  input.value = jogo[campo.id];
  // Muda só a Ficha Final; a Criação de Ficha não é alterada.
  input.addEventListener('input', () => {
    jogo[campo.id] = input.value;
  });

  grupo.append(label, input);
  return grupo;
}

// "2" -> "+2", "-1" -> "-1", "" -> ""
function formatarBonus(texto, prefixo = '') {
  const t = (texto || '').trim();
  if (!t) return '';
  return prefixo + (/^[+-]/.test(t) ? t : '+' + t);
}

// ================= Navegação entre sessões (cabeçalho) =================
// Sessões: "escudo" (Escudo do Mestre) e "galeria" (Galeria de Vilões:
// Criação de Ficha + Ficha Final).
function mostrarSecao(nome) {
  document.querySelectorAll('.secao').forEach(s => s.classList.remove('ativa'));
  document.querySelectorAll('.secao-btn').forEach(b => b.classList.remove('ativo'));
  document.getElementById('secao-' + nome).classList.add('ativa');
  document.querySelector(`.secao-btn[data-secao="${nome}"]`).classList.add('ativo');
  // Atualiza o painel aberto do Escudo (ex.: Ameaças salvas depois da última visita).
  if (nome === 'escudo' && painelEscudo) mostrarPainelEscudo(painelEscudo);
}

document.querySelectorAll('.secao-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.dataset.secao === 'galeria') {
      // Volta para a página da Galeria de Vilões que estava aberta.
      const atual = document.querySelector('#secao-galeria .pagina.ativa');
      mostrarPagina(atual ? atual.id.replace('pagina-', '') : 'criacao');
    } else {
      mostrarSecao(btn.dataset.secao);
      location.hash = btn.dataset.secao;
    }
  });
});

// ================= Navegação entre páginas (dentro da Galeria de Vilões) =================
function mostrarPagina(nome) {
  mostrarSecao('galeria');
  document.querySelectorAll('.pagina').forEach(p => p.classList.remove('ativa'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('ativo'));
  document.getElementById('pagina-' + nome).classList.add('ativa');
  document.querySelector(`.nav-btn[data-pagina="${nome}"]`).classList.add('ativo');
  location.hash = nome;
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => mostrarPagina(btn.dataset.pagina));
});

// ================= Escudo do Mestre =================
// Seis botões no topo (Escudo, Mesa, Grupo, Ameaças, Relógios, Referências); cada um abre
// um painel abaixo deles. Por enquanto só o painel "Ameaças" tem conteúdo.
let painelEscudo = null;

function mostrarPainelEscudo(nome) {
  painelEscudo = nome;
  document.querySelectorAll('.escudo-btn').forEach(b => {
    const ativo = b.dataset.painel === nome;
    b.classList.toggle('ativo', ativo);
    b.setAttribute('aria-pressed', String(ativo));
  });
  const alvo = document.getElementById('escudo-painel');
  alvo.innerHTML = '';
  if (nome === 'ameacas') alvo.appendChild(criarResumoAmeacas());
  if (nome === 'relogios') alvo.appendChild(criarPainelRelogios());
}

// ---------- Relógios do Escudo ----------
// Relógios avulsos do Mestre, com o mesmo esqueleto do Relógio do Juízo Final da ficha.
// Ficam guardados neste navegador.
const CHAVE_RELOGIOS = 'escudo-mestre:relogios';
const campoRelogio = () => TODOS_CAMPOS.find(c => c.tipo === 'relogio');

function lerRelogios() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_RELOGIOS));
    if (!Array.isArray(lista)) return [];
    return lista.map(r => ({ ...normalizarRelogio(r, campoRelogio()), id: String(r.id || novoId()) }));
  } catch {
    return [];
  }
}

function gravarRelogios(lista) {
  try {
    localStorage.setItem(CHAVE_RELOGIOS, JSON.stringify(lista));
  } catch {
    // Sem armazenamento: os relógios valem só até fechar a página.
  }
}

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function criarPainelRelogios() {
  const painel = el('div', 'painel-relogios');
  const topo = el('div', 'topo-pagina');
  topo.appendChild(el('h2', 'painel-titulo', 'Relógios'));
  const novo = el('button', 'btn-topo', 'Novo Relógio');
  novo.type = 'button';
  topo.appendChild(novo);
  painel.appendChild(topo);

  const lista = lerRelogios();
  const container = el('div', 'lista-relogios');
  painel.appendChild(container);

  const renderizar = () => {
    container.innerHTML = '';
    if (!lista.length) {
      container.appendChild(el('p', 'painel-vazio', 'Nenhum relógio criado. Clique em "Novo Relógio".'));
      return;
    }
    for (const rel of lista) {
      const remover = el('button', 'btn-remover', '×');
      remover.type = 'button';
      remover.title = 'Excluir relógio';
      remover.setAttribute('aria-label', 'Excluir relógio');
      remover.addEventListener('click', () => {
        const nome = rel.nome.trim() ? ` "${rel.nome.trim()}"` : '';
        if (!confirm(`Excluir o relógio${nome}? Isso não pode ser desfeito.`)) return;
        lista.splice(lista.indexOf(rel), 1);
        gravarRelogios(lista);
        renderizar();
      });
      const box = el('div', 'box');
      box.appendChild(criarRelogioEditavel(campoRelogio(), rel, 'esc-relogio-' + rel.id,
        () => gravarRelogios(lista), remover));
      container.appendChild(box);
    }
  };

  novo.addEventListener('click', () => {
    const rel = { ...normalizarRelogio({}, campoRelogio()), id: novoId() };
    lista.push(rel);
    gravarRelogios(lista);
    renderizar();
    document.getElementById(`esc-relogio-${rel.id}-nome`).focus();
  });

  renderizar();
  return painel;
}

document.querySelectorAll('.escudo-btn').forEach(btn => {
  btn.addEventListener('click', () => mostrarPainelEscudo(btn.dataset.painel));
});

// Ações da Ameaça = caixas de Condição padrão que ela tem (Cansado, Ferido, K.O).
// Ex.: um Capanga com "Direto ao Ponto" fica só com K.O, então tem 1 Ação.
function acoesDaAmeaca(dados) {
  const padrao = campoCondicao().nomes;
  return dados.condicao.filter(c => padrao.includes(c.nome)).length;
}

function criarStatResumo(rotulo, valor) {
  const stat = el('div', 'resumo-stat');
  stat.append(el('span', 'resumo-stat-rotulo', rotulo), el('span', 'resumo-stat-valor', valor));
  return stat;
}

// Resumo das fichas salvas na Galeria de Vilões, em ordem alfabética.
function criarResumoAmeacas() {
  const painel = el('div', 'painel-ameacas');
  painel.appendChild(el('h2', 'painel-titulo', 'Ameaças'));
  const lista = lerFichasSalvas()
    .map(registro => normalizar(copiaProfunda(registro.dados)))
    .sort((a, b) => nomeDaFicha(a).localeCompare(nomeDaFicha(b), 'pt-BR'));
  if (!lista.length) {
    painel.appendChild(el('p', 'painel-vazio',
      'Nenhuma ameaça salva ainda. Crie e salve fichas na Galeria de Vilões.'));
    return painel;
  }

  const iniciativa = TODOS_CAMPOS.find(c => c.id === 'iniciativa');
  const grade = el('div', 'resumo-ameacas');
  for (const dados of lista) {
    const card = el('article', 'resumo-ameaca');
    const arquetipos = dados.arquetipos.filter(Boolean).join(', ');
    card.append(
      el('h3', '', nomeDaFicha(dados)),
      el('div', 'resumo-tier', `${dados.tier || 'Sem Tier'} · ${arquetipos || 'Sem Arquétipo'}`),
    );
    const determinacao = el('div', 'resumo-determinacao');
    determinacao.append(el('strong', '', 'Determinação: '),
      document.createTextNode(`${dados.determinacaoAtual || '—'} / ${dados.determinacaoMaxima || '—'}`));
    card.appendChild(determinacao);

    const stats = el('div', 'resumo-stats');
    stats.append(
      criarStatResumo('Def', dados.defesa || '—'),
      criarStatResumo('RD', dados.rd.trim() || '—'),
      criarStatResumo('Iniciativa', String(iniciativa.calcular(dados))),
      criarStatResumo('Ações', String(acoesDaAmeaca(dados))),
    );
    card.appendChild(stats);
    grade.appendChild(card);
  }
  painel.appendChild(grade);
  return painel;
}

// ================= Janelas (pop-ups) =================
// Fecham pelo "×", clicando fora da janela ou com Esc.
function abrirJanela(id) {
  const janela = document.getElementById(id);
  janela.hidden = false;
  const fechar = janela.querySelector('[data-fechar]');
  if (fechar) fechar.focus();
}

document.querySelectorAll('.janela-fundo').forEach(janela => {
  janela.addEventListener('click', e => {
    if (e.target === janela || e.target.closest('[data-fechar]')) janela.hidden = true;
  });
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  document.querySelectorAll('.janela-fundo:not([hidden])').forEach(j => { j.hidden = true; });
});

document.getElementById('btn-config').addEventListener('click', () => abrirJanela('janela-config'));
document.getElementById('btn-info').addEventListener('click', () => abrirJanela('janela-info'));

// ================= Configurações: Tema =================
// Os dois interruptores (Claro / Escuro) funcionam em par: ligar um desliga o outro.
// A escolha fica guardada neste navegador.
const CHAVE_TEMA = 'escudo-mestre:tema';

function aplicarTema(tema) {
  document.documentElement.classList.toggle('tema-escuro', tema === 'escuro');
  document.querySelectorAll('[data-tema]').forEach(cb => {
    cb.checked = cb.dataset.tema === tema;
  });
  try {
    localStorage.setItem(CHAVE_TEMA, tema);
  } catch {
    // Sem armazenamento: o tema vale só até fechar a página.
  }
}

document.querySelectorAll('[data-tema]').forEach(cb => {
  cb.addEventListener('change', () => {
    // Desligar o tema ativo liga o outro (sempre há um tema ligado).
    const outro = cb.dataset.tema === 'claro' ? 'escuro' : 'claro';
    aplicarTema(cb.checked ? cb.dataset.tema : outro);
  });
});
aplicarTema(document.documentElement.classList.contains('tema-escuro') ? 'escuro' : 'claro');

// ================= PDF da Ficha Final =================
// O PDF é montado à mão, página por página, para não depender do tamanho da janela:
//   Página 1           -> título + Box 1, Box 2, Atributos e Condição (reduzidas se precisar)
//   Página 2 em diante -> Ataques, Poderes, Conhecimentos, Habilidades e Relógio, um abaixo
//                         do outro, quebrando só entre itens (nunca no meio de um texto)
const PRIMEIRA_BOX_PAGINA_2 = 4;  // índice da Box de Ataques (contando a partir de 0)
const LARGURA_PDF_PX = 718;       // largura da ficha no PDF; igual a .pdf-ficha no CSS
const MARGEM_MM = 10;
const LARGURA_UTIL_MM = 210 - 2 * MARGEM_MM;  // folha A4: 210 x 297 mm
const ALTURA_UTIL_MM = 297 - 2 * MARGEM_MM;
const PX_POR_MM = LARGURA_PDF_PX / LARGURA_UTIL_MM;
const ESCALA_PDF = 2;             // resolução da imagem (2x = nítido)

// Cópia da Ficha Final sem campos de formulário (caixas viram ☒/☐ e campos viram texto).
function copiaDaFichaFinal() {
  const original = document.getElementById('ficha-final');
  const copia = original.cloneNode(true);
  copia.removeAttribute('id');

  // cloneNode não copia o que foi digitado/marcado: usa os valores dos originais.
  const inputsOriginais = [...original.querySelectorAll('input')];
  [...copia.querySelectorAll('input')].forEach((input, i) => {
    const fonte = inputsOriginais[i];
    if (fonte.type === 'checkbox') input.replaceWith(el('span', 'pdf-check', fonte.checked ? '☒' : '☐'));
    else input.replaceWith(el('div', 'valor', fonte.value));
  });
  return copia;
}

// Separa as Box em dois blocos: [título + Box 1-4, lado a lado como na tela] e [o resto].
function montarBlocosPDF() {
  const boxes = [...copiaDaFichaFinal().children];
  const bloco1 = el('div', 'pdf-ficha layout-ficha');
  bloco1.appendChild(el('h1', '', ficha.nome.trim() || 'Ficha de Ameaça'));
  boxes.slice(0, PRIMEIRA_BOX_PAGINA_2).forEach(b => bloco1.appendChild(b));
  const bloco2 = el('div', 'pdf-ficha');
  boxes.slice(PRIMEIRA_BOX_PAGINA_2).forEach(b => bloco2.appendChild(b));
  return [bloco1, bloco2];
}

// Pontos (em px, a partir do topo do bloco) onde dá para cortar a página sem partir
// um item ao meio: logo abaixo de cada Box, campo ou item de lista.
function pontosDeCorte(bloco) {
  const topo = bloco.getBoundingClientRect().top;
  const pontos = [...bloco.querySelectorAll('.box, .campo, .entrada')]
    .map(e => Math.ceil(e.getBoundingClientRect().bottom - topo) + 1);
  return [...new Set(pontos)].sort((a, b) => a - b);
}

// Divide a altura do bloco em fatias que cabem numa página, cortando nos pontos seguros.
function fatiasDePagina(alturaTotal, pontos) {
  const alturaPagina = Math.floor(ALTURA_UTIL_MM * PX_POR_MM);
  const fatias = [];
  let inicio = 0;
  while (inicio < alturaTotal - 1) {
    const limite = inicio + alturaPagina;
    if (limite >= alturaTotal) {
      fatias.push([inicio, alturaTotal]);
      break;
    }
    const seguros = pontos.filter(p => p > inicio + 40 && p <= limite);
    const fim = seguros.length ? seguros[seguros.length - 1] : limite; // item maior que a página: corta no limite
    fatias.push([inicio, fim]);
    inicio = fim;
  }
  return fatias;
}

// Captura um bloco como imagem. O bloco fica preso no canto superior esquerdo da página
// (por baixo de um aviso "Gerando PDF..."), então a captura é igual em qualquer tamanho de janela.
async function capturarBloco(bloco) {
  return html2canvas(bloco, {
    scale: ESCALA_PDF,
    backgroundColor: '#ffffff',
    x: 0,
    y: 0,
    scrollX: 0,
    scrollY: 0,
    width: LARGURA_PDF_PX,
    height: bloco.scrollHeight,
    windowWidth: LARGURA_PDF_PX,
    windowHeight: bloco.scrollHeight,
    logging: false,
  });
}

function recortarCanvas(canvas, inicioPx, fimPx) {
  const parte = document.createElement('canvas');
  parte.width = canvas.width;
  parte.height = Math.round((fimPx - inicioPx) * ESCALA_PDF);
  const ctx = parte.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, parte.width, parte.height);
  ctx.drawImage(canvas, 0, -Math.round(inicioPx * ESCALA_PDF));
  return parte;
}

// O gerador de PDF não lê o style.css dentro de desenhos SVG (o Relógio):
// copia as cores calculadas para os próprios elementos antes da captura.
function fixarCoresSVG(raiz) {
  for (const forma of raiz.querySelectorAll('svg *')) {
    const estilo = getComputedStyle(forma);
    forma.setAttribute('fill', estilo.fill);
    forma.setAttribute('stroke', estilo.stroke);
    forma.setAttribute('stroke-width', estilo.strokeWidth);
  }
}

// Gera o documento PDF (jsPDF) da Ficha Final.
async function gerarDocumentoPDF() {
  const [bloco1, bloco2] = montarBlocosPDF();

  const aviso = el('div', 'pdf-aviso', 'Gerando PDF...');
  const host = el('div', 'pdf-host');
  host.append(bloco1, bloco2);
  document.body.append(host, aviso);
  fixarCoresSVG(host);

  const rolagem = [window.scrollX, window.scrollY];
  window.scrollTo(0, 0);
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });

    // Página 1: Box 1-4 inteiras (reduz a escala se não couberem).
    host.replaceChildren(bloco1);
    const canvas1 = await capturarBloco(bloco1);
    let largura = LARGURA_UTIL_MM;
    let altura = canvas1.height / ESCALA_PDF / PX_POR_MM;
    if (altura > ALTURA_UTIL_MM) {
      largura *= ALTURA_UTIL_MM / altura;
      altura = ALTURA_UTIL_MM;
    }
    doc.addImage(canvas1.toDataURL('image/jpeg', 0.95), 'JPEG', MARGEM_MM, MARGEM_MM, largura, altura);

    // Página 2 em diante: Box 5-6, quebrando entre itens.
    host.replaceChildren(bloco2);
    const pontos = pontosDeCorte(bloco2);
    const canvas2 = await capturarBloco(bloco2);
    for (const [inicio, fim] of fatiasDePagina(bloco2.scrollHeight, pontos)) {
      const parte = recortarCanvas(canvas2, inicio, fim);
      doc.addPage();
      doc.addImage(parte.toDataURL('image/jpeg', 0.95), 'JPEG', MARGEM_MM, MARGEM_MM,
        LARGURA_UTIL_MM, (fim - inicio) / PX_POR_MM);
    }
    return doc;
  } finally {
    host.remove();
    aviso.remove();
    window.scrollTo(rolagem[0], rolagem[1]);
  }
}

function nomeDoArquivoPDF() {
  const base = (ficha.nome.trim() || 'ficha-ameaca')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')   // remove acentos
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  return (base || 'ficha-ameaca') + '.pdf';
}

document.getElementById('btn-pdf').addEventListener('click', async () => {
  if (typeof html2canvas !== 'function' || !window.jspdf) {
    // Sem internet a biblioteca de PDF não carrega: usa a impressão do navegador.
    alert('Não foi possível carregar o gerador de PDF (verifique a internet).\n' +
      'A janela de impressão será aberta: escolha "Salvar como PDF".');
    window.print();
    return;
  }
  const botao = document.getElementById('btn-pdf');
  botao.disabled = true;
  botao.textContent = 'Gerando PDF...';
  try {
    const doc = await gerarDocumentoPDF();
    doc.save(nomeDoArquivoPDF());
  } finally {
    botao.disabled = false;
    botao.textContent = 'Baixar PDF';
  }
});

// ================= Fichas Salvas (mini banco de dados) =================
// As fichas ficam guardadas neste navegador (localStorage), mesmo depois de fechar a página.
// Cada registro: { id, salvoEm, dados } — "dados" é tudo o que foi preenchido na Criação de Ficha.
const CHAVE_FICHAS_SALVAS = 'gerador-inimigos:fichas-salvas';

let fichaAtualId = null;     // id da ficha salva que está aberta (null = ficha nova)
let fichaAlterada = false;   // há mudanças na Criação ainda não salvas?

function lerFichasSalvas() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_FICHAS_SALVAS));
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

function gravarFichasSalvas(lista) {
  localStorage.setItem(CHAVE_FICHAS_SALVAS, JSON.stringify(lista));
}

const nomeDaFicha = dados => (dados.nome || '').trim() || '(Ameaça sem nome)';
const copiaProfunda = obj => JSON.parse(JSON.stringify(obj));

function marcarAlterada() {
  fichaAlterada = true;
  atualizarStatusFicha();
}

function atualizarStatusFicha(mensagem) {
  const status = document.getElementById('status-ficha');
  if (mensagem) {
    status.textContent = mensagem;
    return;
  }
  if (fichaAtualId === null) {
    status.textContent = 'Ficha nova (ainda não salva)';
  } else {
    status.textContent = `Editando: ${nomeDaFicha(ficha)}` + (fichaAlterada ? ' (alterações não salvas)' : '');
  }
}

// Salva a ficha atual: atualiza a ficha aberta ou cria uma nova na lista.
function salvarFichaAtual() {
  const lista = lerFichasSalvas();
  const registro = { id: fichaAtualId, salvoEm: new Date().toISOString(), dados: copiaProfunda(ficha) };
  const indice = lista.findIndex(f => f.id === fichaAtualId);
  if (indice >= 0) {
    lista[indice] = registro;
  } else {
    registro.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    lista.push(registro);
  }
  try {
    gravarFichasSalvas(lista);
  } catch {
    alert('Não foi possível salvar a ficha: o armazenamento do navegador está indisponível ou cheio.');
    return;
  }
  fichaAtualId = registro.id;
  fichaAlterada = false;
  atualizarStatusFicha(`Ficha "${nomeDaFicha(ficha)}" salva!`);
  setTimeout(() => atualizarStatusFicha(), 2500);
}

// Confirma antes de trocar de ficha quando há mudanças não salvas.
function podeDescartarAlteracoes() {
  return !fichaAlterada || confirm('A ficha atual tem alterações não salvas que serão perdidas. Continuar?');
}

// Carrega uma ficha (salva ou nova) nas duas páginas.
function carregarFicha(dados, id) {
  ficha = normalizar(copiaProfunda(dados));
  jogo = novoJogo();
  fichaAtualId = id;
  fichaAlterada = false;
  montarFormulario();
  renderizarFicha();
  atualizarStatusFicha();
  window.scrollTo(0, 0);
}

function excluirFichaSalva(id) {
  const lista = lerFichasSalvas();
  const registro = lista.find(f => f.id === id);
  if (!registro) return;
  if (!confirm(`Excluir a ficha "${nomeDaFicha(registro.dados)}"? Isso não pode ser desfeito.`)) return;
  gravarFichasSalvas(lista.filter(f => f.id !== id));
  // A ficha aberta continua na tela, mas passa a ser uma ficha nova (não salva).
  if (fichaAtualId === id) {
    fichaAtualId = null;
    fichaAlterada = true;
    atualizarStatusFicha();
  }
}

// ---------- Janela "Fichas Salvas" ----------
// modo 'edicao' (Criação de Ficha): abrir para editar (nome ou ✎) e excluir (×).
// modo 'visualizacao' (Ficha Final): só abrir para ver.
let modoJanelaFichas = 'edicao';

function abrirJanelaFichas(modo) {
  modoJanelaFichas = modo;
  document.getElementById('dica-fichas').textContent = modo === 'edicao'
    ? 'Clique no nome (ou no ✎) para abrir e editar a ficha. Use × para excluir.'
    : 'Clique em uma ficha para visualizá-la.';
  renderizarListaFichas();
  abrirJanela('janela-fichas');
}

function fecharJanelaFichas() {
  document.getElementById('janela-fichas').hidden = true;
}

function renderizarListaFichas() {
  const ul = document.getElementById('lista-fichas');
  ul.innerHTML = '';
  // Mais recentes primeiro.
  const lista = lerFichasSalvas().sort((a, b) => b.salvoEm.localeCompare(a.salvoEm));
  if (!lista.length) {
    ul.appendChild(el('li', 'lista-fichas-vazia', 'Nenhuma ficha salva ainda.'));
    return;
  }

  for (const registro of lista) {
    const li = el('li', 'item-ficha' + (registro.id === fichaAtualId ? ' item-ficha-atual' : ''));

    const abrir = el('button', 'item-ficha-abrir');
    abrir.type = 'button';
    abrir.append(
      el('span', 'item-ficha-nome', nomeDaFicha(registro.dados)),
      el('span', 'item-ficha-tier', registro.dados.tier || 'Sem Tier'),
    );
    abrir.title = modoJanelaFichas === 'edicao' ? 'Abrir e editar' : 'Visualizar';
    abrir.addEventListener('click', () => abrirFichaSalva(registro));
    li.appendChild(abrir);

    if (modoJanelaFichas === 'edicao') {
      const editar = el('button', 'btn-icone', '✎');
      editar.type = 'button';
      editar.title = 'Editar ficha';
      editar.setAttribute('aria-label', `Editar ${nomeDaFicha(registro.dados)}`);
      editar.addEventListener('click', () => abrirFichaSalva(registro));

      const excluir = el('button', 'btn-icone btn-icone-excluir', '×');
      excluir.type = 'button';
      excluir.title = 'Excluir ficha';
      excluir.setAttribute('aria-label', `Excluir ${nomeDaFicha(registro.dados)}`);
      excluir.addEventListener('click', () => {
        excluirFichaSalva(registro.id);
        renderizarListaFichas();
      });

      li.append(editar, excluir);
    }
    ul.appendChild(li);
  }
}

function abrirFichaSalva(registro) {
  if (registro.id !== fichaAtualId && !podeDescartarAlteracoes()) return;
  carregarFicha(registro.dados, registro.id);
  fecharJanelaFichas();
  mostrarPagina(modoJanelaFichas === 'edicao' ? 'criacao' : 'ficha');
}

document.getElementById('btn-salvar-ficha').addEventListener('click', salvarFichaAtual);
document.querySelectorAll('.btn-fichas-salvas').forEach(btn => {
  btn.addEventListener('click', () => abrirJanelaFichas(btn.dataset.modo));
});

// Botão "Nova Ficha": apaga tudo e começa do zero.
document.getElementById('btn-nova-ficha').addEventListener('click', () => {
  if (!confirm('Começar uma nova ficha? Tudo o que foi preenchido e não foi salvo será apagado.')) return;
  carregarFicha({}, null);
});

montarFormulario();
renderizarFicha();
atualizarStatusFicha();
mostrarPagina('criacao');
