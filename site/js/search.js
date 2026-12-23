const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Prompts for a role that contain every word of the query, in any field. */
export function filterPrompts(prompts, { query = '', role = 'all' } = {}) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return prompts.filter((p) => {
    if (role !== 'all' && p.role !== role) return false;
    const text = plain([p.title, p.task, p.prompt, p.when, ...p.check, ...p.leaveOut].join(' '));
    return words.every((word) => text.includes(word));
  });
}
