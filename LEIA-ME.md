# Inspeção de Redes 2.0 — app offline (versão 2.6)

Aplicativo web instalável (PWA) para registro fotográfico georreferenciado de irregularidades em redes de distribuição, com relatório em .docx e .pdf no layout do modelo da Arsesp `Relatório_Fotográfico - Modelo APP.docx` (desde a versão 2.6).

A versão 2.0 parte da 1.0 (pasta `app/`, que continua publicada e sem alterações) e acrescenta a rede do alimentador no mapa, com dados da BDGD da ANEEL.

## Novidades da 2.0
- **Distribuidora**: na nova inspeção, escolha uma das 17 distribuidoras que atuam no estado de SP. São 7 concessionárias (CPFL Paulista, CPFL Piratininga, CPFL Santa Cruz, EDP São Paulo, Enel Distribuição São Paulo, Energisa Sul-Sudeste e Neoenergia Elektro) e 10 cooperativas (Cedrap, Cedri, Cemirim, Cerim, Ceripa, Ceris, Cerpro, Cerrp, Cervam e Cetril).
- **Alimentador**: digite parte do nome, do código ou da subestação e toque no alimentador da lista. A busca ignora espaços, acentos e maiúsculas, então "lub 01" acha "LUB 0106". Se o alimentador não estiver na lista, dá para digitá-lo, mas aí a rede não aparece no mapa.
- **Rede no mapa**: com internet, o app baixa a rede do alimentador e a mostra no mapa da inspeção, no "Escolher no mapa" e no mini-mapa do registro. A rede inclui:
  - rede primária, trifásica e mono/bifásica;
  - transformadores;
  - chaves fusíveis e chaves seccionadoras;
  - religadores, disjuntores e seccionalizadores;
  - reguladores de tensão e bancos de capacitores;
  - subestação.
- **Zoom dos pontos**: os transformadores e as chaves fusíveis e seccionadoras aparecem a partir do zoom 14. Com o mapa mais afastado, aparecem a rede, a subestação, os religadores, os reguladores e os capacitores. O botão Camadas mostra esse limite ao lado de cada tipo, e ligar e desligar continua igual.
- **Código dos equipamentos no mapa**: com o mapa bem aproximado (zoom 17 ou mais), cada equipamento das camadas ligadas mostra o seu código: transformadores, chaves, religadores, reguladores, capacitores e subestação. Vale no mapa e no mini-mapa do registro, que agora mostra também os equipamentos. O mini-mapa segue as camadas escolhidas no mapa grande.
- **Rede de outros alimentadores, no mapa**: o botão **+ Alimentador**, no canto do mapa, carrega a rede de qualquer alimentador da lista, inclusive de outra distribuidora. No botão de camadas:
  - a seção "Alimentadores" liga e desliga a rede de cada alimentador, e o app lembra a escolha em cada inspeção;
  - **tirar**, ao lado de um alimentador acrescentado, remove a rede dele;
  - a seção "Equipamentos" liga e desliga cada tipo de equipamento em todos os alimentadores.
  - O mini-mapa do registro segue essas escolhas. Ao usar a posição de um equipamento de outro alimentador num registro, o alimentador do registro passa a ser esse.
- **Mapa .kmz junto com o relatório**: ao gerar o .docx ou o .pdf, o app gera também `Mapa_Inspecao_<alimentador>_<data>.kmz`, que vai para a pasta Relatórios e é oferecido junto para compartilhar ou salvar. Ele abre no Google Earth, no Google My Maps e no QGIS, e tem:
  - a pasta "Registros (irregularidades)", com um ponto por foto. Cada ponto traz o tipo, a descrição, o alimentador, a data/hora, as coordenadas e a foto em qualidade baixa. Há também o percurso, desligado ao abrir;
  - uma pasta para cada rede carregada, com uma subpasta por tipo de equipamento.
  - Se o navegador do celular não compartilhar o .kmz, use "Salvar os arquivos em Downloads".
- **Minha posição no mapa**: o mapa da inspeção mostra a posição atual (ponto azul com o círculo de precisão do GPS). O botão abaixo do zoom centraliza o mapa nela; no "Escolher no mapa" ele também liga o GPS. A busca para quando o mapa fecha.
- **Escolher camadas**: o botão **Camadas**, no canto do mapa, liga e desliga cada tipo de equipamento. O app lembra a escolha.
- **Equipamento no registro**: tocar num equipamento mostra código, potência, fases e estado normal (aberta ou fechada). Ao escolher o ponto de um registro, dá para usar a posição do equipamento e citá-lo na descrição.
- **Uso offline**: a rede de um alimentador já aberto fica guardada no aparelho e funciona sem internet. Abra a inspeção com internet antes de ir a campo.
- **Relatório**: a página de estatísticas mostra a distribuidora.
- **Dados separados**: a 2.0 guarda os seus dados num banco próprio (`inspecao-redes-v2`) e na pasta `InspecaoRedes2/`. Assim ela não interfere na 1.0, que fica no mesmo endereço do github.io. Em "Backup dos dados", o botão **Copiar inspeções da versão 1.0** traz para cá as inspeções da 1.0 que estiverem no aparelho. Os backups .json das duas versões são compatíveis.

## Uso
1. **Nova inspeção**: escolha a distribuidora, o alimentador e a qualidade das fotos no relatório. A qualidade pode ser baixa (cerca de 0,1 MB por foto), média (0,3 MB) ou alta (1 MB). Tudo isso pode ser trocado depois em "Alterar".
   - Na tela da inspeção aparece, por exemplo, "Fotos: qualidade média (máx. ~80)": o máximo de registros com foto para o relatório ficar com até 25 MB, o limite comum de anexo de e-mail: cerca de 240 na baixa, 80 na média e 24 na alta. É uma estimativa pelo tamanho médio das fotos. Se a inspeção passar desse número, o aviso fica em vermelho.
2. **Novo registro**: preencha alimentador, tipo de irregularidade, descrição, data/hora, localização e, se quiser, a foto.
   - **A foto é opcional.** Um registro sem foto entra no quadro da constatação com "Sem foto" na coluna das fotos (não aparece no Anexo de fotos), e entra no .kmz. "Remover foto" tira a foto de um registro.
   - A localização vem do GPS, que continua buscando até a precisão ficar abaixo de 5 m. Também dá para digitá-la ou escolhê-la no mapa, com a rede.
3. **Relatório .docx / .pdf**: **Compartilhar** ou **Salvar no aparelho**.
4. **Pastas do app**: `Relatorios/`, `Registros/` (um .csv por inspeção) e `Fotos/`. **Exportar tudo (.zip)** leva as pastas para Downloads.
5. **Backup dos dados**: exporta e importa todas as inspeções, com fotos, num arquivo .json.

## Dados da rede (pasta `dados/`)
- **Fonte**: ANEEL, Base de Dados Geográfica da Distribuidora (BDGD), data-base 31/12/2025, publicada em ago/2026 em https://dadosabertos-aneel.opendata.arcgis.com/search?tags=distribuicao. São dados abertos.
- **Por que os dados são pré-processados**: a ANEEL publica a BDGD como File Geodatabase (.zip de até 1,9 GB por distribuidora), sem serviço de consulta. Por isso os dados foram convertidos com `ferramentas/processar.py` em um arquivo pequeno por alimentador, publicado junto com o app. O arquivo típico tem cerca de 35 KB, ou 10 KB compactado na transmissão.
- **Tamanho**: 6.511 alimentadores, 344 MB no total. O celular baixa só o alimentador escolhido.
- **Camadas da BDGD usadas**: CTMT (circuitos), SSDMT (rede MT), UNTRMT (transformadores), UNSEMT (chaves), UNREMT (reguladores), UNCRMT (capacitores), e SUB (subestações).
  - Os postes (PONNOT) ficam de fora desde a versão 2.5: eram 1/3 do tamanho dos arquivos e pesavam no mapa do celular.
  - Ficam de fora os equipamentos desativados (SIT_ATIV = DS).
  - Nenhum dado de consumidor é usado.
- **Códigos dos tipos de chave** (campo TIP_UNID): seguem a tabela do Módulo 10 do PRODIST. Um código fora da tabela aparece como "Equipamento de manobra (tipo N)".
- **Coordenadas**: SIRGAS 2000, arredondadas a 5 casas decimais (cerca de 1 m).
- **Como atualizar para um novo ano da BDGD**:
  1. Baixe os .zip.
  2. Rode `ferramentas/processar_sp.sh <pasta dos zips> <app-v2/dados/AAAA>`.
  3. Gere `dados/distribuidoras.json` a partir do `resumo.jsonl`.
  4. Troque o ano em `sw.js` (`DADOS` e o caminho `dados/AAAA/`).
  5. Altere `VERSAO`.

## Hospedagem
Publicado no GitHub Pages, em https e num repositório próprio, separado da 1.0. Ao publicar uma nova versão, altere `VERSAO` em `sw.js`.

Os caches do service worker começam com `v2-`, porque as duas versões estão no mesmo domínio (fabio-d-001.github.io). Se a 1.0 for atualizada um dia, o service worker dela apaga os caches que não são dela. Nesse caso, a 2.0 baixa tudo de novo na próxima abertura com internet.

## Mapa
O mapa ocupa a tela toda, sem mensagens no topo: só o botão Fechar.

### Desempenho (versão 2.4)
Um alimentador grande tem mais de 20 mil postes e 6 mil equipamentos, e o mapa travava a cada zoom ou arrasto. Desde a 2.4:
- os pontos (equipamentos) só são criados e desenhados na área visível do mapa, com folga, e só a partir do zoom de cada tipo;
- todos os alimentadores usam um só desenho (canvas), e os trechos de rede de cada tipo formam uma só linha;
- as imagens do fundo do mapa só são pedidas no fim do gesto de zoom;
- o service worker confere o limite do cache de imagens a cada 50 imagens novas, e não a cada uma.

Medido no computador com CHP12 e PPR01_AL024 (os dois maiores da base) no mesmo mapa: abrir o mapa caiu de ~455 para ~125 ms; uma sequência de 10 zooms, de ~2,6 s para ~0,4 s; cada arrasto, de ~30 para ~2 ms.


### Versão 2.5: mais leve e sem travar com sinal fraco
- **Sem postes**: a camada saiu do mapa e do .kmz, e os arquivos de rede ficaram cerca de 1/3 menores (329 MB → 224 MB no total). As redes já guardadas no celular continuam valendo.
- **Rede por área**: os trechos de rede de cada alimentador ficam em quadrados de cerca de 1 km, e o mapa só calcula os que estão na tela.
- **Memória**: o mapa guarda até 2.000 objetos fora da tela; passando disso, descarta os de fora.
- **Limite de tempo**: com sinal fraco, o celular fica esperando a resposta sem fim. Agora as imagens do mapa desistem em 8 s, e a rede e a lista de alimentadores em 20 s, com aviso. O service worker continua baixando a rede por até 60 s e a guarda se chegar, então a próxima tentativa é imediata. Sem internet, o app nem tenta buscar.
- **Dados protegidos**: o app pede ao navegador armazenamento persistente, para as inspeções, as redes e o mapa guardados não serem apagados quando faltar espaço.
- **Mapa de fundo offline**: as regras de uso do OpenStreetMap e do Esri não permitem baixar as imagens em massa. Antes de ir a campo, abra o mapa com internet nas áreas e nos zooms que vai usar; elas ficam guardadas. A rede aparece mesmo sem o fundo.

### Versão 2.6: relatório no modelo da Arsesp
- O .docx e o .pdf seguem o modelo `Relatório_Fotográfico - Modelo APP.docx`: cabeçalho com espaço para o logo e "ELE nº XXX", número de página no rodapé, texto inicial numerado, quadro de programação, lista dos grupos, um quadro por constatação (CT.1 a CT.15: Item, Descrição, Foto) e o **ANEXO I - Relatório Fotográfico** (6 fotos por página, numeradas Foto 1, Foto 2… em ordem de data/hora). A página de estatísticas continua no final.
- O app preenche as datas (pela primeira e última foto), os alimentadores e a distribuidora. Ficam como **XXX**, para completar no Word: número ELE, nome da SE, equipe da Arsesp, observações e o número do Quadro de programação. O logo do cabeçalho é uma imagem branca: no Word, botão direito > Alterar imagem.
- Todos os grupos aparecem; os que não tiveram registro mostram "Não foram constatadas irregularidades".
- Novos tipos de irregularidade: Locação inadequada de postes; Isoladores tipo pino desalinhados, soltos ou fletidos; Objetos estranhos à rede de distribuição; Redes de telecomunicação irregulares.
- Tipos em cada grupo: Estado de conservação da Subestação → CT.1 (o tipo Subestação só aparece no Anexo de fotos, sem quadro); Redes com condutores desnivelados, Rede fora do espaçador ou do isolador e Ausência de distanciamento mínimo → CT.6; os dois tipos de transformador → CT.10; Ausência de aterramento, Cabo neutro cortado/ausente, Outras constatações e qualquer tipo fora da lista → CT.15 (Demais constatações). Os demais têm um grupo cada (`GRUPOS` em `js/relatorio.js`).

## Mapa offline
O mapa de fundo (OpenStreetMap / satélite Esri) precisa de internet. As áreas já vistas ficam guardadas.

## Teste local
```bash
python3 -m http.server 8766 --directory app-v2
```
