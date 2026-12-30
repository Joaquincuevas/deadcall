// Fixable only if the name reaches a call, a replacement exists and nothing blocks it.
export const isFixable = (f) => f.confidence === 'high' && Boolean(f.record.replacement) && f.blockers.length === 0;

export function fixText(text, findings) {
  const lines = text.split(/(?<=\n)/);
  // Right to left, so earlier columns stay valid.
  for (const f of findings.filter(isFixable).sort((a, b) => b.line - a.line || b.column - a.column)) {
    const line = lines[f.line - 1];
    const start = f.column - 1;
    lines[f.line - 1] = line.slice(0, start) + f.record.replacement + line.slice(start + f.model.length);
  }
  return lines.join('');
}
