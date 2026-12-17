import log from 'electron-log/main';

declare const process: { env: Record<string, string | undefined> };

log.initialize();
log.transports.file.setAppName('cotizador-ferretero');
log.transports.file.level = 'info';
log.transports.file.maxSize = 5 * 1024 * 1024;
log.transports.file.format = '[{y}-{m}-{d} {h}:{i}:{s}.{ms}] [{level}] {text}';
log.transports.console.level = process.env.NODE_ENV === 'development' ? 'debug' : false;

export const logger = log;