/** Minimal structured logger: one JSON object per line on stdout/stderr. Never pass request bodies, tokens or passwords. */
export interface Logger {
  info(message: string, fields?: Record<string, unknown>): void;
  error(message: string, fields?: Record<string, unknown>): void;
}

export function createLogger(enabled: boolean): Logger {
  const write = (level: string, message: string, fields?: Record<string, unknown>) => {
    if (!enabled) {
      return;
    }
    const line = JSON.stringify({ time: new Date().toISOString(), level, message, ...fields });
    (level === 'error' ? process.stderr : process.stdout).write(line + '\n');
  };
  return {
    info: (message, fields) => write('info', message, fields),
    error: (message, fields) => write('error', message, fields),
  };
}
