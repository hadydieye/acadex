/**
 * Journalisation structurée JSON (ARCHITECTURE §5, NFR-OBS-001) : jamais de mot de passe,
 * jeton, clé ni contenu de document (NFR-SEC-012). Les champs sensibles connus sont masqués.
 */
type Level = 'debug' | 'info' | 'warn' | 'error';

export type LogFields = {
  module: string;
  action: string;
  requestId?: string;
  durationMs?: number;
  [key: string]: unknown;
};

const SENSITIVE = /pass(word)?|secret|token|key|authorization|cookie|content|text|markdown/i;

export function redact(fields: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = SENSITIVE.test(k) ? '[masqué]' : v;
  }
  return out;
}

function write(level: Level, message: string, fields: LogFields) {
  const entry = JSON.stringify({
    level,
    time: new Date().toISOString(),
    message,
    ...redact(fields),
  });
  const stream = level === 'error' || level === 'warn' ? process.stderr : process.stdout;
  stream.write(`${entry}\n`);
}

export const logger = {
  debug: (message: string, fields: LogFields) => write('debug', message, fields),
  info: (message: string, fields: LogFields) => write('info', message, fields),
  warn: (message: string, fields: LogFields) => write('warn', message, fields),
  error: (message: string, fields: LogFields) => write('error', message, fields),
};
