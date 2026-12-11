import { Logger } from '@arcanejs/protocol/logging';
import { ArcaneDataFileError } from '@arcanejs/react-toolkit/data';
import { CoreComponents, ToolkitRenderer } from '@arcanejs/react-toolkit';
import {
  Toolkit,
  ToolkitAdditionalFiles,
  ToolkitOptions,
  ToolkitStaticFileResolver,
} from '@arcanejs/toolkit';
import { EventEmitter } from 'node:events';
import pino from 'pino';
import { JSX } from 'react';
import escapeHTML from 'escape-html';
import { SIGIL_COMPONENTS } from './backend/app-root';
import { ShutdownContextData } from './context';
import {
  AppRootLogEntry,
  AppRootLogEntryStackFrame,
  SystemInformation,
} from './shared/types';
import { FiFo } from './util';
import { readFile } from 'node:fs/promises';

const MAX_LOG_ENTRIES = 100;

export type SigilLogEventEmitter = EventEmitter<{
  logsUpdated: [{ lastLogIndex: number; logs: FiFo<AppRootLogEntry> }];
}>;

export type SigilServerAssets = {
  'aladin.woff2': ToolkitStaticFileResolver;
  'aladin.woff': ToolkitStaticFileResolver;
  'outfit.ttf': ToolkitStaticFileResolver;
  'google-sans-code.ttf': ToolkitStaticFileResolver;
  'google-sans-code-italic.ttf': ToolkitStaticFileResolver;
};

export const getSigilServerAssets = (): SigilServerAssets => ({
  'aladin.woff2': async () => ({
    content: await readFile(
      require.resolve('@arcanewizards/sigil-assets/assets/aladin.woff2'),
    ),
    contentType: 'font/woff2',
  }),
  'aladin.woff': async () => ({
    content: await readFile(
      require.resolve('@arcanewizards/sigil-assets/assets/aladin.woff'),
    ),
    contentType: 'font/woff',
  }),
  'outfit.ttf': async () => ({
    content: await readFile(
      require.resolve('@arcanewizards/sigil-assets/assets/outfit.ttf'),
    ),
    contentType: 'font/ttx',
  }),
  'google-sans-code.ttf': async () => ({
    content: await readFile(
      require.resolve('@arcanewizards/sigil-assets/assets/google-sans-code.ttf'),
    ),
    contentType: 'font/ttx',
  }),
  'google-sans-code-italic.ttf': async () => ({
    content: await readFile(
      require.resolve('@arcanewizards/sigil-assets/assets/google-sans-code-italic.ttf'),
    ),
    contentType: 'font/ttx',
  }),
});

export type SigilRuntimeAppProps<
  TAppApi,
  TExtraAppProps extends object,
> = TExtraAppProps & {
  title: string;
  version: string;
  edition: 'desktop' | 'cli';
  toolkit: Toolkit;
  logger: Logger;
  logEventEmitter: SigilLogEventEmitter;
  setAppApi: (api: TAppApi | null) => void;
  setWindowUrl: (windowUrl: URL) => void;
  shutdownContext: ShutdownContextData;
};

export type SigilRuntimeEventMap<TAppApi> = {
  apiChange: (api: TAppApi | null) => void;
  windowUrlChange: (url: URL) => void;
};

export type SigilAppInstance<TAppApi> = {
  addEventListener<K extends keyof SigilRuntimeEventMap<TAppApi>>(
    event: K,
    listener: SigilRuntimeEventMap<TAppApi>[K],
  ): void;
  shutdown: () => Promise<void>;
};

export type SigilRuntimeOptions<
  TAppApi,
  TExtraAppProps extends object,
  TAdditionalFiles extends SigilServerAssets & ToolkitAdditionalFiles,
> = {
  logger: pino.Logger;
  title: string;
  version: string;
  edition: 'desktop' | 'cli';
  appProps: TExtraAppProps;
  additionalFiles?: () => TAdditionalFiles & ToolkitAdditionalFiles;
  toolkitOptions?: Omit<
    Partial<ToolkitOptions<TAdditionalFiles>>,
    'logger' | 'additionalFiles'
  >;
  createApp: (
    props: SigilRuntimeAppProps<TAppApi, TExtraAppProps>,
  ) => JSX.Element;
  componentNamespaces?: NonNullable<
    Parameters<typeof ToolkitRenderer.render>[3]
  >['componentNamespaces'];
};

const getStackFramesFromError = (error: unknown): AppRootLogEntryStackFrame => {
  if (typeof error === 'string') {
    return { message: error, stack: null, cause: null };
  }

  if (!(error instanceof Error)) {
    return { message: String(error), stack: null, cause: null };
  }

  const frame: AppRootLogEntryStackFrame = {
    message: error.message,
    stack: error.stack ?? null,
    cause: error.cause ? getStackFramesFromError(error.cause) : null,
  };

  if (error instanceof ArcaneDataFileError) {
    frame.filePath = error.path;
    frame.operation = error.operation;
    frame.contents = error.contents;
  }

  return frame;
};

export const createSystemInformation = ({
  dataDirectory,
  version,
  extra,
}: {
  dataDirectory: string;
  version: string;
  extra?: SystemInformation['extra'];
}): SystemInformation => {
  return {
    appPath: process.execPath,
    cwd: process.cwd(),
    os: process.platform,
    version,
    dataDirectory,
    extra,
  };
};

export const runSigilApp = <
  TAppApi,
  TExtraAppProps extends object,
  TAdditionalFiles extends SigilServerAssets = SigilServerAssets,
>({
  logger: upstreamLogger,
  title,
  version,
  edition,
  appProps,
  additionalFiles,
  toolkitOptions,
  createApp,
  componentNamespaces = [CoreComponents, SIGIL_COMPONENTS],
}: SigilRuntimeOptions<
  TAppApi,
  TExtraAppProps,
  TAdditionalFiles
>): SigilAppInstance<TAppApi> => {
  const logs = new FiFo<AppRootLogEntry>(MAX_LOG_ENTRIES);

  const logEventEmitter: SigilLogEventEmitter = new EventEmitter();

  const addLogEntry = (entry: Omit<AppRootLogEntry, 'index'>) => {
    const index = (logs.tail()?.index ?? -1) + 1;
    logs.enqueue({ index, ...entry });
    logEventEmitter.emit('logsUpdated', { lastLogIndex: index, logs });
  };

  const logError = (level: 'error' | 'warn', rootMsg: string | Error) => {
    upstreamLogger[level](rootMsg);

    let error = rootMsg instanceof Error ? rootMsg : null;
    let message = typeof rootMsg === 'string' ? rootMsg : rootMsg.message;

    while (error) {
      if (error !== rootMsg) {
        message += `: ${error.message}`;
      }
      error = error.cause instanceof Error ? error.cause : null;
    }

    addLogEntry({
      level,
      message,
      timestamp: Date.now(),
      stack: getStackFramesFromError(rootMsg),
    });
  };

  const logMessage = (level: 'info' | 'debug', message: string) => {
    upstreamLogger[level](message);
    addLogEntry({
      level,
      message,
      timestamp: Date.now(),
    });
  };

  const logger: Logger = {
    debug: (message: string) => logMessage('debug', message),
    info: (message: string) => logMessage('info', message),
    warn: (message: string | Error) => logError('warn', message),
    error: (message: string | Error) => logError('error', message),
  };

  const unhandledRejectionHandler = (reason: unknown) => {
    const error = new Error('Unhandled Rejection at Promise', {
      cause: reason,
    });
    logger.error(error);
  };

  process.on('unhandledRejection', unhandledRejectionHandler);

  const toolkit = new Toolkit<TAdditionalFiles>({
    log: {
      ...logger,
      debug: upstreamLogger.debug.bind(upstreamLogger),
    },
    title,
    htmlPage: (context) => `
      <html>
        <head>
          <title>${escapeHTML(context.title)}</title>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, user-scalable=no" />
          <link rel="preload" href="${context.coreAssets.materialSymbolsOutlined}" as="font" type="font/woff2" crossorigin>
          <link rel="preload" href="${context.assetUrls['aladin.woff2']}" as="font" type="font/woff2" crossorigin>
          <style type="text/css">
            @font-face {
              font-family: 'Material Symbols Outlined';
              font-style: normal;
              src: url(${context.coreAssets.materialSymbolsOutlined}) format('woff2');
            }
            @font-face {
              font-family: 'SigilAladin';
              font-style: normal;
              src: url(${context.assetUrls['aladin.woff2']}) format('woff2'), url(${context.assetUrls['aladin.woff']}) format('woff');
            }
            @font-face {
              font-family: 'SigilOutfit';
              src: url(${context.assetUrls['outfit.ttf']}) format('truetype-variations');
            }
            @font-face {
              font-family: 'SigilGoogleSansCode';
              font-style: normal;
              src: url(${context.assetUrls['google-sans-code.ttf']}) format('truetype-variations');
            }
            @font-face {
              font-family: 'SigilGoogleSansCode';
              font-style: italic;
              src: url(${context.assetUrls['google-sans-code-italic.ttf']}) format('truetype-variations');
            }
          </style>
          ${
            context.coreAssets.entrypointCss
              ? `<link rel="stylesheet" href="${context.coreAssets.entrypointCss}" />`
              : ''
          }
        </head>
        <body>
          <div id="root"></div>
          <script type="text/javascript" src="${context.coreAssets.entrypointJs}"></script>
        </body>
      </html>`,
    additionalFiles:
      additionalFiles?.() ?? (getSigilServerAssets() as TAdditionalFiles),
    ...toolkitOptions,
  });

  toolkit.start({
    mode: 'manual',
    setup: () => {
      logger.info(`${title} ready to start listening`);
    },
  });

  let api: TAppApi | null = null;
  const apiListeners = new Set<(value: TAppApi | null) => void>();

  const setAppApi = (value: TAppApi | null) => {
    api = value;
    for (const listener of apiListeners) {
      listener(value);
    }
  };

  let windowUrl: URL | null = null;
  const windowUrlListeners = new Set<(value: URL) => void>();

  const setWindowUrl = (value: URL) => {
    windowUrl = value;
    for (const listener of windowUrlListeners) {
      listener(value);
    }
  };

  const shutdownListeners = new Set<() => Promise<void>>();

  const shutdownContext: ShutdownContextData = {
    addShutdownListener: (listener) => {
      shutdownListeners.add(listener);
    },
    removeShutdownListener: (listener) => {
      shutdownListeners.delete(listener);
    },
  };

  const shutdown = async () => {
    logger.info(`Shutting down ${title}...`);
    process.off('unhandledRejection', unhandledRejectionHandler);
    await Promise.all(
      Array.from(shutdownListeners).map((listener) => listener()),
    );
    logger.info(`${title} shutdown complete`);
  };

  ToolkitRenderer.render(
    createApp({
      title,
      version,
      edition,
      toolkit,
      logger,
      logEventEmitter,
      setAppApi,
      setWindowUrl,
      shutdownContext,
      ...appProps,
    }),
    toolkit,
    {},
    {
      componentNamespaces,
    },
  );

  return {
    addEventListener: (event, listener) => {
      if (event === 'apiChange') {
        const apiListener =
          listener as SigilRuntimeEventMap<TAppApi>['apiChange'];
        apiListeners.add(apiListener);
        if (api) {
          apiListener(api);
        }
        return;
      }

      const windowUrlListener =
        listener as SigilRuntimeEventMap<TAppApi>['windowUrlChange'];
      windowUrlListeners.add(windowUrlListener);
      if (windowUrl) {
        windowUrlListener(windowUrl);
      }
    },
    shutdown,
  };
};
