# Habit Explorer

Plugin para explorar o histórico dos hábitos nativos do Super Productivity e importar hábitos do Loop Habit Tracker.

## Instalação

Requer Super Productivity 20.0.0 ou mais recente. Em **Configurações → Plugins**, escolha a opção de instalar um plugin de arquivo e selecione `habit-explorer.zip`. Ative o Habit Explorer e abra sua página no menu do aplicativo.

Para gerar o ZIP novamente, execute na pasta do projeto:

```sh
zip -j habit-explorer.zip manifest.json index.html plugin.js
```

## Uso

Escolha um hábito na lista lateral ou pela busca e selecione o período. Cronômetros apresentam um gráfico de linha de duração que mostra dias sem registro como zero, apenas para visualização. Contadores apresentam um heatmap com intensidade por valor. Gráficos com períodos superiores a 10.950 dias mostram apenas os dias mais recentes; os indicadores continuam considerando todo o intervalo. A visão geral apresenta última atividade, comparação com o período anterior de mesma duração e distribuição por dia da semana. O calendário anual e a lista de registros ficam em seções expansíveis. Passe o mouse, toque ou use o teclado para ver os rótulos dos gráficos. Clique em **Atualizar dados** para reler alterações feitas no aplicativo.

**Dias com atividade** têm valor registrado maior que zero. **Dias registrados** incluem valores zero explicitamente salvos. Dias sem registro não são presumidos como falhas. A maior sequência conta dias consecutivos com atividade dentro do período escolhido; não representa a sequência oficial do Super Productivity, que pode depender das metas e da programação de cada hábito. Cronômetros são apresentados em minutos; outros contadores, no valor original. Datas refletem as chaves salvas pelo aplicativo; os atalhos de período usam a data local do dispositivo.

O plugin não usa rede, tarefas recorrentes, nem armazenamento adicional. Não existem dados de demonstração: uma lista vazia significa que nenhum contador foi recebido.

## Importar do Loop Habit Tracker

Crie primeiro os hábitos de destino pelo próprio Super Productivity, usando o tipo adequado. Isso registra a criação pelo caminho nativo de sincronização. Sincronize e confirme que os destinos apareceram no outro dispositivo antes de copiar os registros. Em **Importar Loop**, escolha o ZIP da exportação CSV ou selecione juntos `Habits.csv` e `Checkmarks.csv` da raiz da pasta extraída. Na prévia, selecione o destino de cada hábito. Datas já registradas no destino são preservadas, inclusive quando o valor é zero. Em caso de interrupção, a cópia pode ser parcial; confira antes de repetir.

Para dados já importados pela versão 0.4.0, crie novos destinos na interface do aplicativo e escolha **Importar Loop → Recuperar importação anterior**. Isso lê os hábitos locais criados pelo importador anterior e copia apenas datas ausentes para os destinos selecionados. Confira histórico e sincronização nos outros dispositivos antes de remover qualquer hábito antigo. A cópia não altera nomes, metas ou configurações dos destinos.

Hábitos de marcação são importados como contadores. Hábitos numéricos em minutos (incluindo a abreviação `mim`) são convertidos para cronômetros; outras unidades são importadas como contagens. Valores numéricos do Loop são armazenados em milésimos e convertidos. Marcações `YES_MANUAL` são atividade, `NO` é zero; `YES_AUTO`, `SKIP` e `UNKNOWN` não criam registros. O Loop usa valores calculados no CSV, e esses estados não equivalem a uma conclusão manual. Notas, pontuações, regras históricas, frequências e metas não são importadas.

O ZIP é lido no dispositivo e não é enviado a um servidor. Em ambientes sem descompactação compatível, extraia-o e selecione os dois CSVs. O processo de criação e gravação usa a API do aplicativo; teste primeiro em um perfil separado.

## Verificação

```sh
node test.cjs
```

## Publicar uma versão

O GitHub Actions executa os testes e verifica o ZIP em pushes para `main` e pull requests. Para publicar uma release:

1. Atualize `version` em `manifest.json` e faça o commit e o push das alterações, incluindo o workflow em `.github/workflows/release.yml`.
2. Crie e envie uma tag no formato `vX.Y.Z`, com a mesma versão do manifesto. Por exemplo, para a versão `0.3.1`:

   ```sh
   git tag v0.3.1
   git push origin v0.3.1
   ```

3. O workflow executa os testes, valida a versão e publica uma GitHub Release com `habit-explorer.zip` e seu arquivo SHA-256. O arquivo de instalação fica disponível em [Releases](https://github.com/FernandoFailla/habit-explorer/releases).

A tag deve apontar para um commit que contenha o workflow. Um teste ou versão divergente impede a publicação. Cada versão deve usar uma tag nova.
