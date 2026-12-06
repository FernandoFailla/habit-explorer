# Habit Explorer

Plugin de leitura para explorar o histórico dos hábitos nativos do Super Productivity. Ele lê os contadores existentes, inclusive desativados, e não altera seus registros.

## Instalação

Requer Super Productivity 20.0.0 ou mais recente. Em **Configurações → Plugins**, escolha a opção de instalar um plugin de arquivo e selecione `habit-explorer.zip`. Ative o Habit Explorer e abra sua página no menu do aplicativo.

Para gerar o ZIP novamente, execute na pasta do projeto:

```sh
zip -j habit-explorer.zip manifest.json index.html
```

## Uso

Escolha um hábito na lista lateral ou pela busca e selecione o período. Cronômetros apresentam um gráfico de linha de duração que conecta os registros disponíveis, inclusive através de intervalos sem registro; a linha entre os pontos não representa valores registrados ou estimativas. Contadores apresentam um heatmap com intensidade por valor. Gráficos de contadores com mais de 30 anos mostram apenas os 30 anos mais recentes do período; os indicadores continuam considerando todo o intervalo. A visão geral apresenta última atividade, comparação com o período anterior de mesma duração e distribuição por dia da semana. O calendário anual e a lista de registros ficam em seções expansíveis. Passe o mouse sobre um ponto ou dia para ver o valor. Clique em **Atualizar dados** para reler alterações feitas no aplicativo.

**Dias com atividade** têm valor registrado maior que zero. **Dias registrados** incluem valores zero explicitamente salvos. Dias sem registro não são presumidos como falhas. A maior sequência conta dias consecutivos com atividade dentro do período escolhido; não representa a sequência oficial do Super Productivity, que pode depender das metas e da programação de cada hábito. Cronômetros são apresentados em minutos; outros contadores, no valor original. Datas refletem as chaves salvas pelo aplicativo; os atalhos de período usam a data local do dispositivo.

O plugin não usa rede, tarefas recorrentes, nem armazenamento adicional. Não existem dados de demonstração: uma lista vazia significa que nenhum contador foi recebido.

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
