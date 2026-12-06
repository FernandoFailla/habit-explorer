(function () {
  'use strict';

  // The iframe bridge in Super Productivity 20 exposes reads, but not the
  // full-model update method. Handle this one import request in plugin.js.
  let busy = false;
  const normalize = value => value.trim().toLocaleLowerCase('pt-BR');

  async function importLoop(message) {
    if (busy) throw new Error('Já existe uma importação em andamento.');
    if (!message || message.kind !== 'habit-explorer:import-loop' || !Array.isArray(message.habits) || message.habits.length > 500) throw new Error('Pedido de importação inválido.');
    if (typeof PluginAPI.getAllSimpleCounters !== 'function' || typeof PluginAPI.updateSimpleCounter !== 'function') throw new Error('Esta versão do aplicativo não disponibiliza a atualização de hábitos.');
    for (const habit of message.habits) {
      if (!habit || typeof habit.title !== 'string' || !habit.title.trim() || habit.title.length > 200 || !['ClickCounter','StopWatch'].includes(habit.type) || !Array.isArray(habit.entries) || habit.entries.length > 20000) throw new Error('Dados de hábito inválidos.');
      const dates = new Set();
      for (const pair of habit.entries) {
        if (!Array.isArray(pair) || pair.length !== 2 || typeof pair[0] !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(pair[0]) || typeof pair[1] !== 'number' || !Number.isFinite(pair[1]) || pair[1] < 0 || dates.has(pair[0])) throw new Error('Registro de hábito inválido.');
        const date = new Date(pair[0] + 'T00:00:00Z');
        if (Number.isNaN(date.getTime()) || date.toISOString().slice(0,10) !== pair[0]) throw new Error('Data de hábito inválida.');
        dates.add(pair[0]);
      }
    }
    busy = true;
    const result = { created: 0, skipped: 0, failed: [] };
    try {
      const existing = await PluginAPI.getAllSimpleCounters();
      const titles = new Set(existing.map(h => normalize(h.title || '')));
      for (const habit of message.habits) {
        const title = habit.title.trim(), key = normalize(title);
        if (titles.has(key)) { result.skipped++; continue; }
        const counts = {};
        for (const pair of habit.entries) {
          counts[pair[0]] = pair[1];
        }
        const id = `loop_${crypto.randomUUID().replace(/-/g,'')}`;
        try {
          await PluginAPI.setCounter(id, 0);
          await PluginAPI.updateSimpleCounter(id, { title, type: habit.type, countOnDay: counts, isEnabled: !habit.archived, ...(Number.isFinite(habit.target) && habit.target > 0 ? { streakMinValue: habit.target } : {}) });
          const saved = (await PluginAPI.getAllSimpleCounters()).find(item => item.id === id);
          if (!saved || saved.title !== title || saved.type !== habit.type || Object.keys(counts).some(day => saved.countOnDay?.[day] !== counts[day])) throw new Error('O aplicativo não confirmou o histórico.');
          result.created++; titles.add(key);
        } catch (error) {
          result.failed.push({ title, message: String(error.message || error), id });
          break;
        }
      }
      return result;
    } finally { busy = false; }
  }

  if (typeof PluginAPI.onMessage === 'function') PluginAPI.onMessage(importLoop);
})();
