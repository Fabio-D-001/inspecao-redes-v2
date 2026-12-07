// Geração do relatório fotográfico (.docx e .pdf) no layout do modelo da Arsesp
// ("Relatório_Fotográfico - Modelo APP"): A4, cabeçalho com espaço para o logo e "ELE nº XXX",
// texto inicial, quadros de constatação por grupo (CT.1, CT.2…), "ANEXO I - Relatório Fotográfico"
// (3 colunas: linha de fotos + linha de legendas) e, ao final, a página "ESTATÍSTICAS DA INSPEÇÃO".
// O que o app não sabe (número ELE, nome da SE, equipe, observações) sai como XXX para completar no Word.
const Relatorio = (() => {
  const dois = n => String(n).padStart(2, '0');
  function formatarDataHora(ms) {
    const d = new Date(ms);
    return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} ` +
      `${dois(d.getHours())}:${dois(d.getMinutes())}:${dois(d.getSeconds())}`;
  }
  const coord = v => Number(v).toFixed(6);
  const PREENCHER = 'XXX';

  // Grupos de constatação do modelo, na ordem dos quadros. "tipos" são os tipos de irregularidade
  // do app que entram em cada grupo; tipo fora da lista vai para "Demais constatações".
  // Tipos que só aparecem no Anexo de fotos, sem entrar em nenhum quadro (ex.: foto geral da SE).
  const SO_ANEXO = ['Subestação'];
  const REDES = 'ALIMENTADORES - ESTADO DE CONSERVAÇÃO E MANUTENÇÃO DAS REDES DE DISTRIBUIÇÃO - ';
  const GRUPOS = [
    { titulo: 'SUBESTAÇÃO - ESTADO DE CONSERVAÇÃO E MANUTENÇÃO DA SUBESTAÇÃO', lista: 'Estado de manutenção e conservação da Subestação',
      quadro: 'Estado de conservação e manutenção da subestação', tipos: ['Estado de conservação da Subestação'] },
    { nome: 'Vegetação ao alcance ou em contato com as redes', quadro: 'Vegetação ao alcance das redes', tipos: ['Vegetação em contato com a rede'] },
    { nome: 'Postes fletidos, desalinhados ou fora de prumo', tipos: ['Postes fora de prumo ou fletido'] },
    { nome: 'Postes danificados', tipos: ['Postes danificados'] },
    { nome: 'Locação inadequada de postes', tipos: ['Locação inadequada de postes'] },
    { nome: 'Redes com condutores desnivelados, soltos ou com espaçamento inadequado',
      tipos: ['Redes com condutores desnivelados', 'Rede fora do espaçador ou do isolador', 'Ausência de distanciamento mínimo'] },
    { nome: 'Cruzetas danificadas', tipos: ['Cruzetas danificadas'] },
    { nome: 'Cruzetas fora de posição da bissetriz, giradas ou arriadas', tipos: ['Cruzetas Giradas ou fora da bissetriz'] },
    { nome: 'Isoladores tipo pino desalinhados, soltos ou fletidos', tipos: ['Isoladores tipo pino desalinhados, soltos ou fletidos'] },
    { nome: 'Transformadores com oxidação, corrosão ou vazamento de óleo', lista: 'Transformador com oxidação, corrosão ou vazamento de óleo',
      quadro: 'Trafo com oxidação, corrosão e/ou vazamento de óleo',
      tipos: ['Transformador com vazamento ou merejamento de óleo', 'Transformador com oxidação ou corrosão'] },
    { nome: 'Para-raios danificados, ausentes ou atuados', tipos: ['Para-raios atuados ou ausentes'] },
    { nome: 'Objetos estranhos à rede de distribuição', tipos: ['Objetos estranhos à rede de distribuição'] },
    { nome: 'Instalações e equipamentos sem uso/inativos', quadro: 'Instalações e equipamentos sem uso / inativos',
      tipos: ['Instalações e equipamentos sem uso/inativos'] },
    { nome: 'Redes de telecomunicação irregulares, sem fixação adequada, sem uso ou expondo os transeuntes a riscos de acidentes',
      lista: 'Redes de telecomunicação irregulares', quadro: 'Redes de telecomunicações irregulares', tipos: ['Redes de telecomunicação irregulares'] },
    { titulo: 'DEMAIS CONSTATAÇÕES', lista: 'Demais constatações', quadro: 'Demais constatações', demais: true,
      tipos: ['Ausência de aterramento', 'Cabo neutro cortado/ausente', 'Outras constatações'] },
  ];

  // Descrição de um registro: "Alim. X" (negrito no relatório) e o restante.
  function descricao(reg, alimentador) {
    const desc = (reg.descricao || '').trim().replace(/\.+$/, '');
    return {
      alim: `Alim. ${reg.alimentador || alimentador}`,
      corpo: (desc ? `${reg.tipo}, ${desc}.` : `${reg.tipo}.`) + ` (${coord(reg.lat)}, ${coord(reg.lon)})`,
    };
  }

  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  // Período da inspeção pelas datas dos registros: frase do texto e forma curta do quadro.
  function periodo(regs) {
    const datas = regs.length ? regs.map(r => r.dataHora) : [Date.now()];
    const a = new Date(Math.min(...datas)), b = new Date(Math.max(...datas));
    const dia = d => `${d.getDate()} de ${MESES[d.getMonth()]}`;
    const curta = (d, ano = true) => `${dois(d.getDate())}/${dois(d.getMonth() + 1)}` + (ano ? `/${d.getFullYear()}` : '');
    if (a.toDateString() === b.toDateString())
      return { frase: `No dia ${dia(a)} de ${a.getFullYear()}`, curto: curta(a) };
    if (a.getFullYear() !== b.getFullYear())
      return { frase: `Entre os dias ${dia(a)} de ${a.getFullYear()} e ${dia(b)} de ${b.getFullYear()}`, curto: `${curta(a)} a ${curta(b)}` };
    if (a.getMonth() !== b.getMonth())
      return { frase: `Entre os dias ${dia(a)} e ${dia(b)} de ${b.getFullYear()}`, curto: `${curta(a, false)} a ${curta(b)}` };
    return { frase: `Entre os dias ${a.getDate()} e ${b.getDate()} de ${MESES[b.getMonth()]} de ${b.getFullYear()}`, curto: `${dois(a.getDate())} a ${curta(b)}` };
  }

  const juntar = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}` : (l[0] || '');
  const romano = n => [['x', 10], ['ix', 9], ['v', 5], ['iv', 4], ['i', 1]].reduce((s, [r, v]) => { while (n >= v) { s += r; n -= v; } return s; }, '');

  // Conteúdo do relatório, igual para o .docx e o .pdf. Fotos numeradas 1, 2… em ordem de data/hora.
  function montar(inspecao, regs) {
    const numFoto = new Map();
    regs.filter(r => r.foto).forEach((r, i) => numFoto.set(r, String(i + 1)));
    const alims = [...new Set(regs.map(r => r.alimentador || inspecao.alimentador))];
    if (!alims.length) alims.push(inspecao.alimentador);
    const per = periodo(regs);
    const dist = inspecao.distribuidora && inspecao.distribuidora.nome;
    const nomeAlims = `${alims.length > 1 ? 'alimentadores' : 'alimentador'} ${juntar(alims)}`;

    const grupos = GRUPOS.map((g, i) => ({
      n: i + 1,
      titulo: g.titulo || REDES + g.nome.toUpperCase(),
      quadro: `Quadro ${i + 1} - Irregularidades constatadas – ${g.quadro || g.nome}`,
      lista: `${g.lista || g.nome};`,
      regs: [],
    }));
    for (const r of regs) {
      if (SO_ANEXO.includes(r.tipo)) continue;
      const i = GRUPOS.findIndex(g => g.tipos.includes(r.tipo));
      grupos[i >= 0 ? i : GRUPOS.length - 1].regs.push(r);
    }
    grupos[grupos.length - 1].lista = grupos[grupos.length - 1].lista.replace(/;$/, '.');

    return {
      titulo: 'ESTADO DE CONSERVAÇÃO E CONSTATAÇÕES NAS INSTALAÇÕES VISTORIADAS',
      p1: `${per.frase} foi realizada a inspeção em redes de distribuição de MT e BT de parte dos alimentadores da SE ${PREENCHER} ` +
        `(${nomeAlims})${dist ? `, da distribuidora ${dist}` : ''}, com intuito de se verificar o estado de conservação e possíveis ` +
        'irregularidades, passíveis de comprometer o desempenho do sistema de distribuição ou oferecer riscos a terceiros.',
      p2: 'As inspeções ocorreram de acordo com o Quadro XX, a seguir:',
      quadroProgramacao: 'Quadro XX - Programação das inspeções em campo realizadas pela Arsesp',
      programacao: [['Instalações', 'Datas das Inspeções', 'Equipe Responsável da Arsesp'],
        [`SE ${PREENCHER} e ${nomeAlims}`, per.curto, PREENCHER]],
      p3: 'As constatações da equipe de fiscalização foram divididas conforme os grupos abaixo:',
      p4: 'Abaixo, segue a avaliação da equipe referente às constatações encontradas em campo:',
      observacao: PREENCHER,
      p5: [['A seguir são relacionadas as constatações verificadas, juntamente com a indicação dos registros fotográficos, inseridos no ', false],
        ['Anexo', true], [' deste Relatório. Destaca-se que, em algumas situações, uma mesma Foto foi referenciada para destacar mais de um problema constatado.', false]],
      p6: 'As irregularidades também foram registradas pelos representantes da Distribuidora presentes nas vistorias, de forma a subsidiar a regularização para cada situação.',
      grupos,
      vazio: 'Não foram constatadas irregularidades.',
      anexo: 'ANEXO I - Relatório Fotográfico',
      numFoto,
    };
  }

  function distanciaKm(a, b) {
    const rad = x => x * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
  }

  const qtd = n => `${n} ${n === 1 ? 'registro' : 'registros'}`;
  const pct = (n, total) => `${(100 * n / total).toFixed(1).replace('.', ',')}%`;

  // Página "ESTATÍSTICAS DA INSPEÇÃO", descrita como linhas com estilo,
  // para o .docx e o .pdf mostrarem o mesmo conteúdo.
  //   titulo | destaque (negrito 12) | nota (itálico 8) | secao / item (negrito itálico 8) | espaco
  function estatisticas(regs, tipos, alimPadrao, distribuidora) {
    let duracaoMin = 0, km = 0;
    if (regs.length > 1) {
      duracaoMin = Math.round((regs[regs.length - 1].dataHora - regs[0].dataHora) / 60000);
      for (let i = 1; i < regs.length; i++) km += distanciaKm(regs[i - 1], regs[i]);
    }
    const contar = chave => {
      const m = new Map();
      for (const r of regs) m.set(chave(r), (m.get(chave(r)) || 0) + 1);
      return [...m];
    };
    // Mais frequentes primeiro; empate segue a ordem da lista de tipos.
    const porTipo = contar(r => r.tipo).sort((a, b) => b[1] - a[1] || tipos.indexOf(a[0]) - tipos.indexOf(b[0]));
    const porAlim = contar(r => r.alimentador || alimPadrao).sort((a, b) => b[1] - a[1]);
    const total = regs.length;
    const semFoto = regs.filter(r => !r.foto).length;

    const L = [
      ['titulo', 'ESTATÍSTICAS DA INSPEÇÃO'],
      ['espaco'],
      ...(distribuidora ? [['destaque', `Distribuidora: ${distribuidora}`]] : []),
      ['destaque', `Duração Total: ${Math.floor(duracaoMin / 60)}h ${dois(duracaoMin % 60)}min`],
      ['destaque', `Percurso Estimado: ${km.toFixed(2).replace('.', ',')} km`],
      ['nota', '(Soma das distâncias em linha reta entre registros consecutivos, em ordem de data/hora)'],
      ['espaco'],
      ['secao', `Irregularidades encontradas: ${qtd(total)} de ${porTipo.length} ${porTipo.length === 1 ? 'tipo' : 'tipos'}`],
      ...(semFoto ? [['nota', `(${semFoto === 1 ? '1 registro sem foto' : `${semFoto} registros sem foto`})`]] : []),
      ['espaco'],
      ['secao', 'Resumo por Tipo:'],
      ...porTipo.map(([t, n]) => ['item', ` • ${t}: ${qtd(n)} (${pct(n, total)})`]),
    ];
    if (porAlim.length > 1) L.push(['espaco'], ['secao', 'Resumo por Alimentador:'],
      ...porAlim.map(([a, n]) => ['item', ` • ${a}: ${qtd(n)} (${pct(n, total)})`]));
    return L;
  }

  // Qualidade das fotos no relatório (escolhida na inspeção). O app guarda as fotos em
  // alta e reduz na hora de gerar, então dá para trocar a qualidade depois.
  // maxRegistros: fotos que cabem num relatório de LIMITE_MB (limite comum de anexo de e-mail), pelo
  // tamanho médio da foto, deixando ~1 MB para o restante do arquivo.
  const LIMITE_MB = 25;
  const QUALIDADES = {
    baixa: { rotulo: 'Baixa', max: 1024, q: 0.6, mb: 0.1, dica: 'arquivo leve, bom para WhatsApp (~0,1 MB por foto)' },
    media: { rotulo: 'Média', max: 1600, q: 0.75, mb: 0.3, dica: 'equilíbrio entre nitidez e tamanho (~0,3 MB por foto)' },
    alta: { rotulo: 'Alta', max: 2400, q: 0.88, mb: 1, dica: 'máximo de detalhe, arquivo grande (~1 MB por foto)' },
  };
  for (const q of Object.values(QUALIDADES)) q.maxRegistros = Math.floor((LIMITE_MB - 1) / q.mb);

  async function ajustarFoto(r, nivel) {
    if (!r.foto) return null; // registro sem foto
    const { max, q } = QUALIDADES[nivel] || QUALIDADES.media;
    const larg = r.fotoLargura || 3, alt = r.fotoAltura || 4;
    if (nivel === 'alta' && Math.max(larg, alt) <= max) return { blob: r.foto, largura: larg, altura: alt };
    const img = await createImageBitmap(r.foto);
    const f = Math.min(1, max / Math.max(img.width, img.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.width * f); cv.height = Math.round(img.height * f);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    img.close();
    const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', q));
    return { blob, largura: cv.width, altura: cv.height };
  }

  // Cabe a foto numa caixa mantendo a proporção.
  function caber(larg, alt, maxL, maxA) {
    const f = Math.min(maxL / larg, maxA / alt);
    return [larg * f, alt * f];
  }

  function trios(lista) {
    const t = [];
    for (let i = 0; i < lista.length; i += 3) t.push(lista.slice(i, i + 3));
    return t;
  }

  function nomeArquivo(alimentador, ext) {
    const d = new Date();
    const alim = alimentador.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '_');
    return `Relatorio_Fotografico_${alim}_${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}_${dois(d.getHours())}${dois(d.getMinutes())}.${ext}`;
  }

  /* ---------------------------- DOCX ---------------------------- */

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const COR_TITULO = 'B35500', COR_LINHA = 'EA7501'; // laranja da Energia Elétrica (ARSESP)
  const AREA_TWIPS = 9637;                           // 11906 - 1418 - 851 (margens do modelo)
  const FOTO_MAX_L = 2000000, FOTO_MAX_A = 2946400;  // caixa da foto no anexo, em EMU (altura igual ao modelo)
  // Espaço do logo no cabeçalho (imagem branca do modelo: no Word, botão direito > Alterar imagem).
  const LOGO_PNG = 'iVBORw0KGgoAAAANSUhEUgAAAMMAAADkCAIAAACqtAdzAAAAAXNSR0IArs4c6QAAAAlwSFlzAAAOxAAADsMB2mqY3AAAA/hJREFUeF7t0rENACAQAzFg/50fMQNXOgOkOHnPzDIFvguc7wcHCrwCJHHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6eiFJAaaAiQ1Hb2QxEBTgKSmoxeSGGgKkNR09EISA00BkpqOXkhioClAUtPRC0kMNAVIajp6IYmBpgBJTUcvJDHQFCCp6ejlAueMBMV7ObNTAAAAAElFTkSuQmCC';
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

  const run = (texto, { negrito = false, italico = false, tam = null, cor = null, fonte = null } = {}) =>
    `<w:r><w:rPr>` + (fonte ? `<w:rFonts w:ascii="${fonte}" w:hAnsi="${fonte}" w:cs="${fonte}"/>` : '') +
    (negrito ? '<w:b/><w:bCs/>' : '') + (italico ? '<w:i/><w:iCs/>' : '') + (cor ? `<w:color w:val="${cor}"/>` : '') +
    (tam ? `<w:sz w:val="${tam}"/><w:szCs w:val="${tam}"/>` : '') + `</w:rPr><w:t xml:space="preserve">${esc(texto)}</w:t></w:r>`;

  // Parágrafo. num: 1 = parágrafos numerados (1., 2.…), 2 = lista dos grupos (i., ii.…).
  const par = (conteudo, { estilo = null, manter = false, num = null, sombra = null, antes = 0, depois = 0, linha = 240, recuo = '', alinh = 'left' } = {}) =>
    `<w:p><w:pPr>` + (estilo ? `<w:pStyle w:val="${estilo}"/>` : '') + (manter ? '<w:keepNext/>' : '') +
    (num ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${num}"/></w:numPr>` : '') +
    (sombra ? `<w:shd w:val="clear" w:color="auto" w:fill="${sombra}"/>` : '') +
    `<w:spacing w:before="${antes}" w:after="${depois}" w:line="${linha}" w:lineRule="auto"/>${recuo}<w:jc w:val="${alinh}"/></w:pPr>${conteudo}</w:p>`;

  const quebraPagina = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  const numerado = conteudo => par(conteudo, { estilo: 'PargrafodaLista', num: 1, antes: 240, depois: 240, recuo: '<w:ind w:left="0" w:firstLine="0"/>', alinh: 'both' });

  function imagemXml(rid, id, cx, cy, nome) {
    cx = Math.round(cx); cy = Math.round(cy);
    return `<w:r><w:drawing><wp:inline distT="19050" distB="19050" distL="19050" distR="19050">` +
      `<wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>` +
      `<wp:docPr id="${id}" name="${nome} ${id}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
      `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>` +
      `<pic:nvPicPr><pic:cNvPr id="${id}" name="${nome}${id}"/><pic:cNvPicPr/></pic:nvPicPr>` +
      `<pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
      `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
      `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  }

  const borda = (t, val = 'single', sz = 4) => `<w:${t} w:val="${val}" w:sz="${sz}" w:space="0" w:color="${val === 'none' ? 'auto' : '000000'}"/>`;
  // A ordem dos elementos em tcPr importa para o Word: tcW, gridSpan, tcBorders, shd, tcMar, vAlign.
  const celula = (conteudo, w, { sombra = null, centro = false, bordas = '', mar = '', span = 1 } = {}) =>
    `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>` + (span > 1 ? `<w:gridSpan w:val="${span}"/>` : '') + bordas +
    (sombra ? `<w:shd w:val="clear" w:color="auto" w:fill="${sombra}"/>` : '') + mar +
    `<w:vAlign w:val="${centro ? 'center' : 'top'}"/></w:tcPr>${conteudo}</w:tc>`;
  function tabela(larguras, linhas, { bordas, alinh = 'center' }) {
    return `<w:tbl><w:tblPr><w:tblW w:w="${larguras.reduce((a, b) => a + b)}" w:type="dxa"/><w:jc w:val="${alinh}"/>` +
      `<w:tblBorders>${bordas}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr>` +
      `<w:tblGrid>${larguras.map(l => `<w:gridCol w:w="${l}"/>`).join('')}</w:tblGrid>${linhas.join('')}</w:tbl>`;
  }
  const linha = (celulas, { cabecalho = false, inteira = false } = {}) =>
    `<w:tr><w:trPr>${inteira ? '<w:cantSplit/>' : ''}${cabecalho ? '<w:tblHeader/>' : ''}<w:jc w:val="center"/></w:trPr>${celulas.join('')}</w:tr>`;
  const celPar = (conteudo, alinh = 'center') => par(conteudo, { alinh });

  function quadroProgramacao(m) {
    const L = [3402, 2694, 3531];
    const [cab, dados] = m.programacao;
    const bordaBaixo = '<w:tcBorders><w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/></w:tcBorders>';
    return tabela(L, [
      linha(cab.map((t, i) => celula(celPar(run(t, { negrito: true })), L[i], { sombra: 'BDD6EE', centro: true, bordas: bordaBaixo }))),
      linha(dados.map((t, i) => celula(celPar(run(t)), L[i], { centro: true }))),
    ], { bordas: ['top', 'left', 'bottom', 'right'].map(t => borda(t, 'none', 0)).join('') + borda('insideH') + borda('insideV') });
  }

  function quadroConstatacoes(g, m, alimentador) {
    const L = [603, 7330, 1694];
    const linhas = [linha(['Item', 'Descrição da irregularidade', 'Fotos Ilustrativas']
      .map((t, i) => celula(celPar(run(t, { negrito: true, tam: 20 })), L[i], { sombra: 'D5DCE4' })), { cabecalho: true })];
    if (!g.regs.length)
      linhas.push(linha([celula(celPar(run(m.vazio, { italico: true, tam: 20 })), L[0] + L[1] + L[2], { span: 3, centro: true })]));
    g.regs.forEach((r, i) => {
      const d = descricao(r, alimentador);
      linhas.push(linha([
        celula(celPar(run(dois(i + 1), { tam: 20 })), L[0], { centro: true }),
        celula(celPar(run(`${d.alim}: `, { negrito: true, tam: 18 }) + run(d.corpo, { tam: 18 }), 'both'), L[1]),
        celula(celPar(m.numFoto.has(r) ? run(m.numFoto.get(r), { tam: 20 }) : run('Sem foto', { italico: true, tam: 18 })), L[2], { centro: true }),
      ], { inteira: true }));
    });
    return tabela(L, linhas, { bordas: ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(t => borda(t)).join('') });
  }

  // Anexo de fotos: uma tabela só, em 3 colunas (linha de fotos + linha de legendas), que o Word
  // quebra entre páginas sem separar a foto da legenda.
  function anexoFotos(comFoto, m, alimentador) {
    const L = [3212, 3212, 3213];
    const semMargem = '<w:tcMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar>';
    const margemLegenda = '<w:tcMar><w:top w:w="40" w:type="dxa"/><w:left w:w="60" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tcMar>';
    const linhas = [];
    for (const trio of trios(comFoto)) {
      while (trio.length < 3) trio.push(null);
      linhas.push(linha(trio.map((r, k) => celula(r ? par(r._imgXml, { alinh: 'center', manter: true }) : par('', { manter: true }), L[k], { mar: semMargem })), { inteira: true }));
      linhas.push(linha(trio.map((r, k) => {
        if (!r) return celula(par(''), L[k], { mar: margemLegenda });
        const d = descricao(r, alimentador);
        return celula(par(run(`Foto ${m.numFoto.get(r)} - ${d.alim}: `, { negrito: true, tam: 18 }) + run(d.corpo, { tam: 18 }), { alinh: 'center' }), L[k], { mar: margemLegenda });
      }), { inteira: true }));
    }
    return tabela(L, linhas, { bordas: ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(t => borda(t, 'single', 8)).join(''), alinh: 'left' });
  }

  function paginaEstatisticas(linhas) {
    const estilo = {
      titulo: [{ tam: 24, negrito: true, cor: COR_TITULO }, { alinh: 'center', depois: 60 }],
      destaque: [{ tam: 24, negrito: true }, { depois: 40 }],
      nota: [{ tam: 16, italico: true }, {}],
      secao: [{ tam: 16, negrito: true, italico: true }, { depois: 40 }],
      item: [{ tam: 16, negrito: true, italico: true }, {}],
    };
    return linhas.map(([tipo, texto]) => {
      if (tipo === 'espaco') return par('', { depois: 120 });
      const [fonte, paragrafo] = estilo[tipo];
      let xml = par(run(texto, fonte), paragrafo);
      if (tipo === 'titulo')
        xml += par(run('_______________________________________________________', { tam: 24, cor: COR_LINHA }), { alinh: 'center', depois: 240 });
      return xml;
    }).join('');
  }

  function corpoDocx(m, regs, tipos, inspecao) {
    const alim = inspecao.alimentador;
    const titulo1 = t => par(run(t), { estilo: 'Ttulo1', manter: true, antes: 480, depois: 360 });
    let x = titulo1(m.titulo) +
      numerado(run(m.p1)) +
      numerado(run(m.p2, { negrito: true })) +
      par(run(m.quadroProgramacao), { estilo: 'Legenda', manter: true, antes: 240, depois: 120 }) +
      quadroProgramacao(m) +
      numerado(run(m.p3)) +
      m.grupos.map(g => par(run(g.lista), { estilo: 'PargrafodaLista', num: 2, antes: 120, depois: 120, recuo: '<w:ind w:left="1134" w:hanging="567"/>', alinh: 'both' })).join('') +
      numerado(run(m.p4)) +
      par(run('Observação:', { negrito: true }) + run(` ${m.observacao}`), { estilo: 'PargrafodaLista', antes: 240, depois: 240, recuo: '<w:ind w:left="0"/>', alinh: 'both' }) +
      numerado(m.p5.map(([t, b]) => run(t, { negrito: b })).join('')) +
      numerado(run(m.p6));
    for (const g of m.grupos) {
      x += par(run(`CONSTATAÇÃO (CT.${g.n}) –`, { negrito: true }) + '<w:r><w:rPr><w:b/></w:rPr><w:tab/></w:r>' + run(g.titulo, { negrito: true }),
        { manter: true, sombra: 'D9D9D9', antes: 600, depois: 240, recuo: '<w:ind w:left="2552" w:hanging="2552"/>', alinh: 'both' }) +
        par(run(g.quadro, { negrito: true }), { manter: true, antes: 240, depois: 60, alinh: 'center' }) +
        quadroConstatacoes(g, m, alim);
    }
    const comFoto = regs.filter(r => m.numFoto.has(r));
    if (comFoto.length) x += quebraPagina + titulo1(m.anexo) + anexoFotos(comFoto, m, alim) + par('');
    return x + quebraPagina + paginaEstatisticas(estatisticas(regs, tipos, alim, inspecao.distribuidora && inspecao.distribuidora.nome));
  }

  // Estilos e numeração do modelo (só os usados), em versão compacta.
  const ESTILOS = XML + `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults>` +
    `<w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:eastAsia="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="pt-BR" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault>` +
    `<w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr></w:style>` +
    `<w:style w:type="paragraph" w:styleId="Ttulo1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>` +
    `<w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="480" w:after="480" w:line="276" w:lineRule="auto"/><w:outlineLvl w:val="0"/></w:pPr>` +
    `<w:rPr><w:b/><w:bCs/><w:caps/><w:color w:val="323E4F"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>` +
    `<w:style w:type="paragraph" w:styleId="PargrafodaLista"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:qFormat/>` +
    `<w:pPr><w:spacing w:after="200" w:line="276" w:lineRule="auto"/><w:ind w:left="720"/></w:pPr><w:rPr><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>` +
    `<w:style w:type="paragraph" w:styleId="Legenda"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>` +
    `<w:pPr><w:spacing w:after="0"/><w:jc w:val="center"/></w:pPr><w:rPr><w:b/><w:bCs/><w:color w:val="000000"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:style>` +
    `<w:style w:type="paragraph" w:styleId="Cabealho"><w:name w:val="header"/><w:basedOn w:val="Normal"/><w:pPr><w:tabs><w:tab w:val="center" w:pos="4252"/><w:tab w:val="right" w:pos="8504"/></w:tabs><w:spacing w:after="0"/></w:pPr></w:style>` +
    `<w:style w:type="paragraph" w:styleId="Rodap"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:pPr><w:tabs><w:tab w:val="center" w:pos="4252"/><w:tab w:val="right" w:pos="8504"/></w:tabs><w:spacing w:after="0"/></w:pPr></w:style>` +
    `<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/>` +
    `<w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>` +
    `</w:styles>`;
  const nivel = (fmt, jc, left, hanging) => `<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="%1."/>` +
    `<w:lvlJc w:val="${jc}"/><w:pPr><w:ind w:left="${left}" w:hanging="${hanging}"/></w:pPr><w:rPr><w:b w:val="0"/><w:bCs w:val="0"/></w:rPr></w:lvl>`;
  const NUMERACAO = XML + `<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>${nivel('decimal', 'left', 786, 360)}</w:abstractNum>` +
    `<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/>${nivel('lowerRoman', 'right', 720, 360)}</w:abstractNum>` +
    `<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>`;
  const CABECALHO = XML + `<w:hdr ${NS}>` +
    par(imagemXml('rIdLogo', 9000, 1857375, 1304925, 'Logo'), { estilo: 'Cabealho', alinh: 'right' }) +
    par(run('ELE nº ', { tam: 24 }) + run(PREENCHER, { tam: 24 }), { estilo: 'Cabealho', alinh: 'right' }) +
    par('', { estilo: 'Cabealho', alinh: 'right' }) + `</w:hdr>`;
  const arial = '<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr>';
  const RODAPE = XML + `<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:p><w:pPr><w:pStyle w:val="Rodap"/><w:jc w:val="center"/></w:pPr><w:r>${arial}<w:fldChar w:fldCharType="begin"/></w:r>` +
    `<w:r>${arial}<w:instrText xml:space="preserve"> PAGE \\* ARABICDASH </w:instrText></w:r><w:r>${arial}<w:fldChar w:fldCharType="separate"/></w:r>` +
    `<w:r>${arial}<w:t>- 1 -</w:t></w:r><w:r>${arial}<w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;
  const AJUSTES = XML + `<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="708"/>` +
    `<w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;

  async function gerarDocx(inspecao, regs, tipos) {
    const m = montar(inspecao, regs);
    const zip = new JSZip();
    let rels = '';
    for (const [i, r] of regs.entries()) {
      if (!m.numFoto.has(r)) continue;
      const foto = await ajustarFoto(r, inspecao.qualidade);
      const rid = `rIdFoto${i + 1}`;
      zip.file(`word/media/foto${i + 1}.jpg`, foto.blob);
      rels += `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/foto${i + 1}.jpg"/>`;
      const [cx, cy] = caber(foto.largura, foto.altura, FOTO_MAX_L, FOTO_MAX_A);
      r._imgXml = imagemXml(rid, i + 1, cx, cy, 'Foto');
    }
    const documento = XML + `<w:document ${NS}><w:body>${corpoDocx(m, regs, tipos, inspecao)}` +
      `<w:sectPr><w:headerReference w:type="default" r:id="rIdCabecalho"/><w:footerReference w:type="default" r:id="rIdRodape"/>` +
      `<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="851" w:bottom="1418" w:left="1418" w:header="720" w:footer="720" w:gutter="0"/>` +
      `<w:cols w:space="708"/></w:sectPr></w:body></w:document>`;
    regs.forEach(r => delete r._imgXml);

    const tipo = t => `application/vnd.openxmlformats-officedocument.wordprocessingml.${t}+xml`;
    const rel = (id, t, alvo) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${t}" Target="${alvo}"/>`;
    const relacoes = itens => XML + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${itens}</Relationships>`;
    zip.file('[Content_Types].xml', XML + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/>` +
      `<Override PartName="/word/document.xml" ContentType="${tipo('document.main')}"/>` +
      `<Override PartName="/word/styles.xml" ContentType="${tipo('styles')}"/>` +
      `<Override PartName="/word/numbering.xml" ContentType="${tipo('numbering')}"/>` +
      `<Override PartName="/word/settings.xml" ContentType="${tipo('settings')}"/>` +
      `<Override PartName="/word/header1.xml" ContentType="${tipo('header')}"/>` +
      `<Override PartName="/word/footer1.xml" ContentType="${tipo('footer')}"/></Types>`);
    zip.file('_rels/.rels', relacoes(rel('rId1', 'officeDocument', 'word/document.xml')));
    zip.file('word/_rels/document.xml.rels', relacoes(rel('rIdEstilos', 'styles', 'styles.xml') + rel('rIdNumeracao', 'numbering', 'numbering.xml') +
      rel('rIdAjustes', 'settings', 'settings.xml') + rel('rIdCabecalho', 'header', 'header1.xml') + rel('rIdRodape', 'footer', 'footer1.xml') + rels));
    zip.file('word/_rels/header1.xml.rels', relacoes(rel('rIdLogo', 'image', 'media/logo.png')));
    zip.file('word/media/logo.png', LOGO_PNG, { base64: true });
    zip.file('word/styles.xml', ESTILOS);
    zip.file('word/numbering.xml', NUMERACAO);
    zip.file('word/settings.xml', AJUSTES);
    zip.file('word/header1.xml', CABECALHO);
    zip.file('word/footer1.xml', RODAPE);
    zip.file('word/document.xml', documento);
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* ---------------------------- PDF ---------------------------- */

  async function gerarPdf(inspecao, regs, tipos) {
    const m = montar(inspecao, regs);
    const alim = inspecao.alimentador;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const ESQ = 25, DIR = 15, TOPO = 28, BASE = 297 - 25, LARG = 210 - ESQ - DIR;
    const pt = 0.3528;                        // mm por ponto
    let y = TOPO;
    const caber_ = h => { if (y + h > BASE) { doc.addPage(); y = TOPO; return true; } return false; };

    // Quebra de linha com trechos em negrito/normal. A primeira linha pode ter outra largura
    // (parágrafo numerado: o texto começa depois do número).
    function quebrar(trechos, largura, primeira = largura) {
      const linhas = [[]]; let atual = 0;
      for (const t of trechos) {
        doc.setFont('helvetica', t.estilo || (t.negrito ? 'bold' : 'normal'));
        for (const palavra of (t.texto.match(/[^ ]+ *| +/g) || [])) {
          const w = doc.getTextWidth(palavra);
          const lim = linhas.length === 1 ? primeira : largura;
          if (atual + w - doc.getTextWidth(palavra.replace(/^[^ ]+/, '')) > lim && atual > 0) { linhas.push([]); atual = 0; }
          linhas[linhas.length - 1].push({ texto: palavra, estilo: t.estilo || (t.negrito ? 'bold' : 'normal'), w });
          atual += w;
        }
      }
      return linhas;
    }
    // Desenha uma linha: 'left', 'center' ou 'both' (justificada, menos a última linha do parágrafo).
    // Trechos seguidos com o mesmo estilo vão num só texto: palavra por palavra, um leitor de PDF que
    // troca a Helvetica por uma fonte mais larga junta as palavras.
    function desenharLinha(ln, x, yb, largura, alinh, ultima) {
      const espacoFinal = p => doc.getTextWidth(p.texto) - doc.getTextWidth(p.texto.trimEnd());
      const total = ln.reduce((s, p) => s + p.w, 0) - (ln.length ? espacoFinal(ln[ln.length - 1]) : 0);
      const trechos = [];
      for (const p of ln) {
        const t = trechos[trechos.length - 1];
        if (t && t.estilo === p.estilo) { t.texto += p.texto; t.w += p.w; t.n++; } else trechos.push({ ...p, n: 1 });
      }
      const justificar = alinh === 'both' && !ultima && ln.length > 1;
      let extra = 0, cx = x;
      if (alinh === 'center') cx = x + (largura - total) / 2;
      if (justificar) extra = (largura - total) / (ln.length - 1);
      for (const t of trechos) {
        doc.setFont('helvetica', t.estilo);
        const texto = t.texto.trimEnd();
        if (extra && t.n > 1)
          // justificação do próprio jsPDF (espaço entre palavras no PDF); a 2ª linha vazia é
          // porque ele não justifica a última linha
          doc.text([texto, ''], cx, yb, { align: 'justify', maxWidth: doc.getTextWidth(texto) + extra * (t.n - 1) + 0.01 });
        else doc.text(texto, cx, yb);
        cx += t.w + extra * t.n;
      }
    }
    // Parágrafo com quebra de página entre linhas.
    function paragrafo(trechos, { tam = 11, alinh = 'both', recuo = 0, marcador = null, antes = 0, depois = 0, x = ESQ, largura = LARG } = {}) {
      doc.setFontSize(tam);
      const lh = tam * pt * 1.2;
      const linhas = quebrar(trechos, largura - recuo, largura - recuo - (marcador ? marcador.dentro : 0));
      y += antes;
      linhas.forEach((ln, i) => {
        caber_(lh);
        const yb = y + lh * 0.8;
        if (i === 0 && marcador) { doc.setFont('helvetica', 'normal'); doc.text(marcador.texto, x + recuo - (marcador.fora || 0), yb, marcador.fora ? { align: 'right' } : {}); }
        desenharLinha(ln, x + recuo + (i === 0 && marcador ? marcador.dentro : 0), yb, largura - recuo - (i === 0 && marcador ? marcador.dentro : 0), alinh, i === linhas.length - 1);
        y += lh;
      });
      y += depois;
    }
    let numPar = 0;
    const numerado = trechos => paragrafo(trechos, { antes: 3, depois: 3, marcador: { texto: `${++numPar}.`, dentro: 12.5 } });
    const T = (texto, negrito = false) => ({ texto, negrito });

    // Tabela com cabeçalho repetido a cada página. celulas: [{ trechos, alinh, tam }]
    function tabelaPdf(larguras, cabecalho, linhas, { corCab, bordasExternas = true, linhaInteira = null }) {
      // FOLGA: sobra à direita, para o texto não encostar na borda em leitor que troca a Helvetica por fonte mais larga
      const PAD = 1.2, FOLGA = 2;
      const medir = (cel, w) => {
        doc.setFontSize(cel.tam);
        const ls = quebrar(cel.trechos, w - 2 * PAD - FOLGA);
        return { ls, h: ls.length * cel.tam * pt * 1.2 + 2 * PAD };
      };
      const desenhar = (cels, fundo) => {
        const ws = cels.length === 1 ? [larguras.reduce((a, b) => a + b)] : larguras;
        const med = cels.map((c, i) => medir(c, ws[i]));
        const h = Math.max(...med.map(x => x.h));
        let x = ESQ;
        cels.forEach((c, i) => {
          if (fundo) { doc.setFillColor(...fundo); doc.rect(x, y, ws[i], h, 'F'); }
          if (bordasExternas) doc.rect(x, y, ws[i], h);
          else {
            if (i > 0) doc.line(x, y, x, y + h);
            if (fundo) doc.line(x, y + h, x + ws[i], y + h);
          }
          doc.setFontSize(c.tam);
          const lh = c.tam * pt * 1.2;
          const y0 = y + (h - med[i].ls.length * lh) / 2;   // centralizado na vertical
          med[i].ls.forEach((ln, k) => desenharLinha(ln, x + PAD, y0 + lh * (k + 0.8), ws[i] - 2 * PAD - FOLGA, c.alinh, k === med[i].ls.length - 1));
          x += ws[i];
        });
        y += h;
        return h;
      };
      const alturaCab = Math.max(...cabecalho.map((c, i) => medir(c, larguras[i]).h));
      caber_(alturaCab + 14);
      desenhar(cabecalho, corCab);
      for (const cels of linhas) {
        const h = Math.max(...cels.map((c, i) => medir(c, cels.length === 1 ? LARG : larguras[i]).h));
        if (caber_(h)) desenhar(cabecalho, corCab);
        desenhar(cels, null);
      }
    }

    doc.setLineWidth(0.2);
    doc.setDrawColor(0, 0, 0);
    // título
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(0x32, 0x3e, 0x4f);
    doc.text(m.titulo, ESQ, y + 5, { maxWidth: LARG });
    doc.setTextColor(0, 0, 0);
    y += 5 + 14 * pt * 1.2 * (doc.splitTextToSize(m.titulo, LARG).length - 1) + 6;

    numerado([T(m.p1)]);
    numerado([T(m.p2, true)]);
    paragrafo([T(m.quadroProgramacao, true)], { alinh: 'center', antes: 3, depois: 2 });
    const larguraTotal = 3402 + 2694 + 3531, mm = tw => tw / larguraTotal * LARG;
    tabelaPdf([mm(3402), mm(2694), mm(3531)], m.programacao[0].map(t => ({ trechos: [T(t, true)], alinh: 'center', tam: 11 })),
      [m.programacao[1].map(t => ({ trechos: [T(t)], alinh: 'center', tam: 11 }))], { corCab: [0xbd, 0xd6, 0xee], bordasExternas: false });
    y += 2;
    numerado([T(m.p3)]);
    m.grupos.forEach((g, i) => paragrafo([T(g.lista)], { antes: 1, depois: 1, recuo: 20, marcador: { texto: `${romano(i + 1)}.`, fora: 2, dentro: 0 } }));
    numerado([T(m.p4)]);
    paragrafo([T('Observação: ', true), T(m.observacao)], { antes: 3, depois: 3 });
    numerado(m.p5.map(([t, b]) => T(t, b)));
    numerado([T(m.p6)]);

    const L = [603, 7330, 1694].map(tw => tw / 9627 * LARG);
    for (const g of m.grupos) {
      // título do grupo em faixa cinza, com o texto alinhado em 45 mm (como o recuo do modelo) ou depois do rótulo
      y += 8;
      doc.setFontSize(11);
      const lh = 11 * pt * 1.2;
      const rotulo = `CONSTATAÇÃO (CT.${g.n}) –`;
      doc.setFont('helvetica', 'bold');
      const recuo = Math.max(45, doc.getTextWidth(rotulo) + 3);
      const ls = quebrar([T(g.titulo, true)], LARG - recuo - 2);
      caber_(ls.length * lh + 2 + 45);  // título, legenda do quadro, cabeçalho e 1ª linha na mesma página
      doc.setFillColor(0xd9, 0xd9, 0xd9); doc.rect(ESQ, y, LARG, ls.length * lh + 2, 'F');
      doc.setFont('helvetica', 'bold'); doc.text(rotulo, ESQ + 1, y + 1 + lh * 0.8);
      ls.forEach((ln, k) => desenharLinha(ln, ESQ + recuo, y + 1 + lh * (k + 0.8), LARG - recuo - 2, 'both', k === ls.length - 1));
      y += ls.length * lh + 2;
      paragrafo([T(g.quadro, true)], { alinh: 'center', antes: 3, depois: 1, tam: 11 });
      const cab = ['Item', 'Descrição da irregularidade', 'Fotos Ilustrativas'].map(t => ({ trechos: [T(t, true)], alinh: 'center', tam: 10 }));
      const linhas = g.regs.length ? g.regs.map((r, i) => {
        const d = descricao(r, alim);
        return [
          { trechos: [T(dois(i + 1))], alinh: 'center', tam: 10 },
          { trechos: [T(`${d.alim}: `, true), T(d.corpo)], alinh: 'both', tam: 9 },
          m.numFoto.has(r) ? { trechos: [T(m.numFoto.get(r))], alinh: 'center', tam: 10 } : { trechos: [{ texto: 'Sem foto', estilo: 'italic' }], alinh: 'center', tam: 9 },
        ];
      }) : [[{ trechos: [{ texto: m.vazio, estilo: 'italic' }], alinh: 'center', tam: 10 }]];
      tabelaPdf(L, cab, linhas, { corCab: [0xd5, 0xdc, 0xe4] });
    }

    // Anexo I: fotos em 3 colunas, foto e legenda sempre na mesma página.
    const comFoto = regs.filter(r => m.numFoto.has(r));
    if (comFoto.length) {
      doc.addPage(); y = TOPO;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(0x32, 0x3e, 0x4f);
      doc.text(m.anexo.toUpperCase(), ESQ, y + 5);
      doc.setTextColor(0, 0, 0);
      y += 12;
      const COL = LARG / 3, FOTO_A = 82, FOTO_L = COL - 3, PAD = 1.5, FONTE = 9, LH = FONTE * pt * 1.2;
      doc.setLineWidth(0.3);
      for (const trio of trios(comFoto)) {
        const fotos = [];
        for (const r of trio) fotos.push(await ajustarFoto(r, inspecao.qualidade));
        doc.setFontSize(FONTE);
        const blocos = trio.map(r => {
          const d = descricao(r, alim);
          return quebrar([T(`Foto ${m.numFoto.get(r)} - ${d.alim}: `, true), T(d.corpo)], COL - 2 * PAD - 1);
        });
        const altLeg = Math.max(...blocos.map(b => b.length)) * LH + 2 * PAD + 0.5;
        caber_(FOTO_A + 2 * PAD + altLeg);
        for (let k = 0; k < 3; k++) {
          const x = ESQ + k * COL;
          doc.rect(x, y, COL, FOTO_A + 2 * PAD);
          doc.rect(x, y + FOTO_A + 2 * PAD, COL, altLeg);
          if (!trio[k]) continue;
          const [w, h] = caber(fotos[k].largura, fotos[k].altura, FOTO_L, FOTO_A);
          doc.addImage(new Uint8Array(await fotos[k].blob.arrayBuffer()), 'JPEG', x + (COL - w) / 2, y + PAD, w, h, `foto${m.numFoto.get(trio[k])}`, 'FAST');
          doc.setFontSize(FONTE);
          blocos[k].forEach((ln, i) => desenharLinha(ln, x + PAD, y + FOTO_A + 2 * PAD + PAD + LH * (i + 0.8), COL - 2 * PAD, 'center', true));
        }
        y += FOTO_A + 2 * PAD + altLeg;
      }
    }

    // estatísticas
    doc.addPage();
    const estilo = {
      titulo: { tam: 12, fonte: 'bold', depois: 3 },
      destaque: { tam: 12, fonte: 'bold', depois: 6 },
      nota: { tam: 8, fonte: 'italic', depois: 4 },
      secao: { tam: 8, fonte: 'bolditalic', depois: 4 },
      item: { tam: 8, fonte: 'bolditalic', depois: 4 },
    };
    y = TOPO + 8;
    for (const [tipo, texto] of estatisticas(regs, tipos, alim, inspecao.distribuidora && inspecao.distribuidora.nome)) {
      if (tipo === 'espaco') { y += 5; continue; }
      const e = estilo[tipo];
      doc.setFont('helvetica', e.fonte); doc.setFontSize(e.tam);
      if (tipo === 'titulo') {
        doc.setTextColor(0xb3, 0x55, 0x00);
        doc.text(texto, ESQ + LARG / 2, y, { align: 'center' });
        doc.setTextColor(0, 0, 0);
        y += e.depois;
        doc.setDrawColor(0xea, 0x75, 0x01); doc.setLineWidth(0.6);
        doc.line(ESQ + LARG / 2 - 60, y, ESQ + LARG / 2 + 60, y);
        doc.setDrawColor(0, 0, 0); doc.setLineWidth(0.3);
        y += 9;
        continue;
      }
      if (y > BASE) { doc.addPage(); y = TOPO + 8; }
      doc.text(texto, ESQ, y);
      y += e.depois;
    }

    // cabeçalho ("ELE nº XXX") e número da página, como no modelo
    const total = doc.getNumberOfPages();
    for (let i = 1; i <= total; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(12);
      doc.text(`ELE nº ${PREENCHER}`, 210 - DIR, 16, { align: 'right' });
      doc.text(`- ${i} -`, 105, 297 - 12.7, { align: 'center' });
    }
    return doc.output('blob');
  }

  return { gerarDocx, gerarPdf, nomeArquivo, formatarDataHora, ajustarFoto, QUALIDADES, LIMITE_MB };
})();
