/* Minimal timestamped logger. Swap for pino/winston if needed. */
const stamp = () => new Date().toISOString();

export const logger = {
  info: (...args: unknown[]) => console.log(`[${stamp()}] INFO `, ...args),
  error: (...args: unknown[]) => console.error(`[${stamp()}] ERROR`, ...args),
};
