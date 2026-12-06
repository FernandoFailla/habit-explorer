(function () {
  'use strict';

  let busy = false;

  async function importLoop(message) {
    if (busy) throw new Error('Já existe uma importação em andamento.');
    if (!message || message.kind !== 'habit-explorer:import-existing' || !Array.isArray(message.habits) || message.habits.length > 500) throw new Error('Pedido de importação inválido.');
    if (typeof PluginAPI.getAllSimpleCounters !== 'function' || typeof PluginAPI.updateSimpleCounter !== 'function') throw new Error('Esta versão do aplicativo não disponibiliza a atualização de hábitos.');
    const targets = new Set();
    for (const habit of message.habits) {
      if (!habit || typeof habit.id !== 'string' || !habit.id || habit.id.startsWith('loop_') || targets.has(habit.id) || !['ClickCounter','StopWatch'].includes(habit.type) || !Array.isArray(habit.entries) || habit.entries.length > 20000) throw new Error('Destino ou dados de hábito inválidos.');
      targets.add(habit.id);
      const dates = new Set();
      for (const pair of habit.entries) {
        if (!Array.isArray(pair) || pair.length !== 2 || typeof pair[0] !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(pair[0]) || typeof pair[1] !== 'number' || !Number.isFinite(pair[1]) || pair[1] < 0 || dates.has(pair[0])) throw new Error('Registro de hábito inválido.');
        const date = new Date(pair[0] + 'T00:00:00Z');
        if (Number.isNaN(date.getTime()) || date.toISOString().slice(0,10) !== pair[0]) throw new Error('Data de hábito inválida.');
        dates.add(pair[0]);
      }
    }
    busy = true;
    const result = { updated: 0, added: 0, skipped: 0, failed: [] };
    try {
      // Check every destination before the first write.
      const initial = await PluginAPI.getAllSimpleCounters();
      for (const habit of message.habits) {
        const destination = initial.find(item => item.id === habit.id);
        if (!destination || destination.type !== habit.type) throw new Error('Um destino não existe mais ou tem tipo incompatível. Reabra a prévia.');
      }
      for (const habit of message.habits) {
        try {
          const current = (await PluginAPI.getAllSimpleCounters()).find(item => item.id === habit.id);
          if (!current || current.type !== habit.type) throw new Error('Destino não existe mais ou mudou de tipo.');
          const counts = { ...(current.countOnDay || {}) };
          let added = 0, skipped = 0;
          for (const [day, value] of habit.entries) {
            if (Object.hasOwn(counts, day)) { skipped++; continue; }
            counts[day] = value; added++;
          }
          if (added) {
            await PluginAPI.updateSimpleCounter(habit.id, { countOnDay: counts });
            const saved = (await PluginAPI.getAllSimpleCounters()).find(item => item.id === habit.id);
            if (!saved || Object.keys(counts).some(day => saved.countOnDay?.[day] !== counts[day])) throw new Error('O aplicativo não confirmou o histórico.');
            result.updated++;
          }
          result.added += added; result.skipped += skipped;
        } catch (error) {
          result.failed.push({ id: habit.id, message: String(error.message || error) });
          break;
        }
      }
      return result;
    } finally { busy = false; }
  }

  if (typeof PluginAPI.onMessage === 'function') PluginAPI.onMessage(importLoop);
})();
