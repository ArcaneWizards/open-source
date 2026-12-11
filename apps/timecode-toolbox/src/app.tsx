import {
  AppShell,
  AppListenerManager,
  SigilRuntimeAppProps,
} from '@arcanewizards/sigil';
import {
  JSX,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { C } from './components/backend';
import { ToolboxConfigData, ToolboxTrustedFilePathData } from './config';
import path from 'node:path';
import fs from 'node:fs/promises';
import { useDataFileContext } from '@arcanejs/react-toolkit/data';
import {
  ApplicationState,
  AvailableHandlers,
  DEFAULT_CONFIG,
  GeneratorInstanceId,
  NAMESPACE,
  TimecodeHandlerMethods,
  TimecodeInstanceId,
  TimecodeMetadata,
  TimecodeState,
  TimecodeToolboxControlPlaybackRequest,
  ToolboxConfig,
  ToolboxRootCallHandler,
  ToolboxRootUpdateInputState,
  ToolboxRootUpdateOutputState,
  ToolboxRootUpdatePlayerState,
} from './components/proto';
import { patchJson, Diff } from '@arcanejs/diff';
import { InputConnections } from './inputs';
import { OutputConnections } from './outputs';
import { Generators } from './generators';
import { TimecodeHandlers } from './types';
import { getTreeValue, mapTree, Tree, updateTreeState } from './tree';
import { UpdateChecker } from '@arcanewizards/sigil/updates';
import { getEnv } from './env';
import { ListenerConfig } from '@arcanewizards/sigil/shared/config';
import {
  INITIAL_PLAYER_STATE,
  PlayerStateManager,
  PlayerState,
} from './generators/player';
import { AppRootProps } from './components/backend/toolbox-root';
import { CallDownloadResponse } from '@arcanejs/toolkit/components/base';
import {
  ConnectionsContextProvider,
  useNotificationSender,
} from '@arcanejs/react-toolkit/connections';
import { ToolkitConnection } from '@arcanejs/toolkit';
import { midi } from '@arcanewizards/midi';
import { UpdateCheckResult } from '@arcanewizards/sigil/frontend/updates';
import { EulaGate } from './eula';
import { api } from '@arcanewizards/apis';

const DEFAULT_PORT: ListenerConfig['port'] = { from: 4100, to: 4200 };

export type AppApi = {
  saveGeneratorAudioFilePath: (args: { uuid: string; path: string }) => void;
};

export type TimecodeToolboxAppProps = {
  dataDirectory: string;
};

export type AppProps = SigilRuntimeAppProps<AppApi, TimecodeToolboxAppProps>;

const appStateGroupFromId = (
  type: TimecodeInstanceId[0],
): Exclude<keyof ApplicationState, 'updates'> => {
  switch (type) {
    case 'generator':
      return 'generators';
    case 'input':
      return 'inputs';
    case 'output':
      return 'outputs';
  }
};

export const App = ({
  title,
  version,
  edition,
  toolkit,
  dataDirectory,
  logger,
  logEventEmitter,
  setWindowUrl,
  shutdownContext,
  setAppApi,
}: AppProps): ReactNode => {
  const env = useMemo(() => getEnv(logger), [logger]);

  const { data, error, updateData, resetData } =
    useDataFileContext(ToolboxConfigData);

  const { data: trustedFilePathData, updateData: updateTrustedFilePathData } =
    useDataFileContext(ToolboxTrustedFilePathData);

  useEffect(() => {
    if (error) {
      logger.warn('Resetting config to application default');
      resetData();
    }
  }, [logger, error, resetData]);

  const onUpdateConfig = (diff: Diff<ToolboxConfig>) => {
    updateData((prev) => patchJson(prev, diff) ?? DEFAULT_CONFIG);
  };

  const [state, setState] = useState<Omit<ApplicationState, 'handlers'>>({
    inputs: {},
    outputs: {},
    generators: {},
    updates: null,
  });

  const setUpdateState = useCallback((updates: UpdateCheckResult | null) => {
    setState((prev) => ({
      ...prev,
      updates,
    }));
  }, []);

  useEffect(() => {
    setAppApi({
      saveGeneratorAudioFilePath: ({ uuid, path }) => {
        logger.info(`Selected path ${path} for generator ${uuid}`);
        updateTrustedFilePathData((current) => ({
          ...current,
          generators: {
            ...current.generators,
            [uuid]: path,
          },
        }));
      },
    });

    return () => {
      setAppApi(null);
    };
  }, [logger, setAppApi, updateTrustedFilePathData]);

  const [handlers, setHandlers] = useState<TimecodeHandlers>({ children: {} });

  const availableHandlers: Tree<AvailableHandlers> = useMemo(
    () =>
      mapTree(handlers, (node) =>
        Object.fromEntries(
          Object.entries(node)
            .filter(([_, handler]) => handler)
            .map(([key]) => [key, true]),
        ),
      ),
    [handlers],
  );

  const callHandler: AppRootProps['onCallHandler'] = useCallback(
    async <H extends keyof AvailableHandlers>(
      call: ToolboxRootCallHandler<H>,
    ) => {
      const handlerFunc = getTreeValue(handlers, call.path)?.[call.handler];
      if (handlerFunc) {
        return await (
          handlerFunc as (
            ...args: Parameters<NonNullable<TimecodeHandlerMethods[H]>>
          ) => void
        )(...call.args);
      }
      throw new Error(
        `No handler found for path: ${call.path.join(' -> ')} and handler: ${call.handler}`,
      );
    },
    [handlers],
  );

  const appListenerConfig = useMemo(() => {
    const baseConfig: ListenerConfig = {
      port: data.appListener?.port ?? DEFAULT_PORT,
      interface: data.appListener?.interface ?? undefined,
    };
    if (env.PORT) {
      // Just override the port, keeping the interface config as-is
      baseConfig.port = env.PORT;
    }
    return baseConfig;
  }, [env.PORT, data.appListener]);

  const [playerState, setPlayerState] =
    useState<PlayerState>(INITIAL_PLAYER_STATE);

  const augmentedState = useMemo(() => {
    // Augment generator timecode with player metadata if available
    // and no client is controlling the connection

    const playerStates: ApplicationState['generators'] = {};

    for (const [uuid, config] of Object.entries(data.generators ?? {})) {
      if (
        config.definition.type !== 'player' ||
        state.generators?.[uuid]?.controlledBy
      ) {
        // Only modify players without a controller
        continue;
      }

      let metadata: TimecodeMetadata | null = null;
      let tcState: TimecodeState = {
        state: 'none',
        accuracyMillis: null,
        smpteMode: null,
        onAir: null,
        appliedDelayMillis: 0,
      };
      const errors: string[] = [];

      const ps = playerState.metadata[uuid];
      if (
        trustedFilePathData.generators[uuid] &&
        ps?.path === trustedFilePathData.generators[uuid]
      ) {
        tcState = {
          ...tcState,
          state: 'unloaded',
        };
        if (ps?.state.state === 'loaded') {
          metadata = ps.state.metadata;
        } else if (ps?.state.state === 'error') {
          errors.push(ps.state.error);
        }
      }

      playerStates[uuid] = {
        controlledBy: null,
        timecode: {
          metadata,
          name: null,
          state: tcState,
        },
        errors,
      };
    }

    return {
      ...state,
      generators: {
        ...state.generators,
        ...playerStates,
      },
    };
  }, [data.generators, trustedFilePathData.generators, state, playerState]);

  const downloadAudioFile: AppRootProps['onDownloadAudioFile'] = useCallback(
    ({ generatorUuid }: { generatorUuid: string }) => {
      const config = data.generators?.[generatorUuid]?.definition;
      if (!config) {
        throw new Error(`Invalid generator id ${generatorUuid}`);
      }
      const path = trustedFilePathData.generators[generatorUuid];
      if (config?.type !== 'player' || !path) {
        throw new Error(
          `Generator ${generatorUuid} is not a player with a file configured`,
        );
      }
      return fs
        .open(path, 'r')
        .then<ReturnType<CallDownloadResponse>>(async (fileHandle) => {
          const stream = fileHandle.createReadStream();
          return {
            stream,
            headers: {
              'Content-Type': 'application/octet-stream',
            },
          };
        })
        .catch((error) => {
          throw new Error(
            `Failed to create file stream for generator ${generatorUuid}: ${error}`,
          );
        });
    },
    [data.generators, trustedFilePathData.generators],
  );

  const sendNotification =
    useNotificationSender<TimecodeToolboxControlPlaybackRequest>(
      NAMESPACE,
      'control-playback',
    );

  const releaseControl: AppRootProps['onReleaseControl'] = useCallback(
    (
      [type, uuid]: TimecodeInstanceId,
      force: boolean,
      connection: ToolkitConnection,
    ) => {
      setState((current) => {
        const group = appStateGroupFromId(type);
        const existing = current[group]?.[uuid];
        if (!force && existing?.controlledBy?.uuid !== connection.uuid) {
          // Connection does not have control, ignore release
          return current;
        }

        const { [uuid]: _, ...remainingGenerators } = current[group] ?? {};

        return {
          ...current,
          [group]: remainingGenerators,
        };
      });
    },
    [],
  );

  const updateInputState: AppRootProps['onUpdateInputState'] = useCallback(
    (
      { inputUuid, claim, state }: ToolboxRootUpdateInputState,
      connection: ToolkitConnection,
    ) => {
      setState((current) => {
        const existing = current.inputs?.[inputUuid];
        if (!claim && existing?.controlledBy?.uuid !== connection.uuid) {
          // Connection does not have control, ignore update
          return current;
        }

        return {
          ...current,
          inputs: {
            ...current.inputs,
            [inputUuid]: {
              ...state,
              controlledBy: { uuid: connection.uuid },
            },
          },
        };
      });
    },
    [],
  );

  const updatePlayerState: AppRootProps['onUpdatePlayerState'] = useCallback(
    (
      { generatorUuid, claim, state }: ToolboxRootUpdatePlayerState,
      connection: ToolkitConnection,
    ) => {
      setState((current) => {
        const existing = current.generators?.[generatorUuid];
        if (!claim && existing?.controlledBy?.uuid !== connection.uuid) {
          // Connection does not have control, ignore update
          return current;
        }

        if (claim) {
          // Set up handlers to point to this connection
          const id: GeneratorInstanceId = ['generator', generatorUuid];

          const sendControlNotification = (
            action: TimecodeToolboxControlPlaybackRequest['action'],
          ) => {
            sendNotification(
              { action, generatorUuid },
              ({ uuid }) => uuid === connection.uuid,
            );
          };

          setHandlers((current) =>
            updateTreeState(current, id, {
              play: () =>
                sendControlNotification({
                  type: 'play',
                }),
              pause: () =>
                sendControlNotification({
                  type: 'pause',
                }),
              beginning: () =>
                sendControlNotification({
                  type: 'beginning',
                }),
              seekRelative: (deltaMillis) =>
                sendControlNotification({
                  type: 'seekRelative',
                  deltaMillis,
                }),
              seekAbsolute: (positionMillis) =>
                sendControlNotification({
                  type: 'seekAbsolute',
                  positionMillis,
                }),
              clear: () => {
                sendControlNotification({
                  type: 'pause',
                });
                // And release control immediately
                releaseControl(['generator', generatorUuid], false, connection);
              },
            }),
          );
        }

        return {
          ...current,
          generators: {
            ...current.generators,
            [generatorUuid]: {
              ...state,
              controlledBy: { uuid: connection.uuid },
            },
          },
        };
      });
    },
    [sendNotification, releaseControl],
  );

  const updateOutputState: AppRootProps['onUpdateOutputState'] = useCallback(
    (
      { outputUuid, claim, state }: ToolboxRootUpdateOutputState,
      connection: ToolkitConnection,
    ) => {
      setState((current) => {
        const existing = current.outputs?.[outputUuid];
        if (!claim && existing?.controlledBy?.uuid !== connection.uuid) {
          // Connection does not have control, ignore update
          return current;
        }

        return {
          ...current,
          outputs: {
            ...current.outputs,
            [outputUuid]: {
              ...state,
              controlledBy: { uuid: connection.uuid },
            },
          },
        };
      });
    },
    [],
  );

  const onClearGeneratorAudioFilePath: AppRootProps['onClearGeneratorAudioFilePath'] =
    useCallback(
      (uuid: string) => {
        updateTrustedFilePathData((current) => ({
          ...current,
          generators: Object.fromEntries(
            Object.entries(current.generators).filter(([k]) => k !== uuid),
          ),
        }));
      },
      [updateTrustedFilePathData],
    );

  const midiInterface = useMemo(() => {
    try {
      return midi(logger);
    } catch (cause) {
      const error = new Error('Failed to initialize MIDI', { cause });
      logger.error(error);
      return null;
    }
  }, [logger]);

  const a = useMemo(() => api(env.API_BASE_URL), [env.API_BASE_URL]);

  const children: ReactNode = data.agreedToEula ? (
    <>
      <C.ToolboxRoot
        config={data}
        state={augmentedState}
        handlers={availableHandlers}
        onUpdateConfig={onUpdateConfig}
        onCallHandler={callHandler}
        onDownloadAudioFile={downloadAudioFile}
        onUpdateInputState={updateInputState}
        onUpdatePlayerState={updatePlayerState}
        onUpdateOutputState={updateOutputState}
        onReleaseControl={releaseControl}
        onClearGeneratorAudioFilePath={onClearGeneratorAudioFilePath}
        license={data.agreedToEula.content}
        network={{
          envPort: env.PORT,
          defaultPort: DEFAULT_PORT,
        }}
        midi={midiInterface ?? undefined}
      />
      <InputConnections
        midi={midiInterface}
        state={state}
        setState={setState}
      />
      <PlayerStateManager
        state={state}
        setState={setState}
        setPlayerState={setPlayerState}
        setHandlers={setHandlers}
      />
      <Generators state={state} setState={setState} setHandlers={setHandlers} />
      <OutputConnections
        midi={midiInterface}
        state={state}
        setState={setState}
      />
    </>
  ) : (
    <EulaGate api={a} />
  );

  return (
    <AppShell
      title={title}
      version={version}
      dataDirectory={dataDirectory}
      logger={logger}
      logEventEmitter={logEventEmitter}
      shutdownContext={shutdownContext}
    >
      {children}
      <UpdateChecker
        app="timecode-toolbox"
        version={version}
        edition={edition}
        api={a}
        setUpdateState={setUpdateState}
        config={data}
      />
      <AppListenerManager
        toolkit={toolkit}
        setWindowUrl={setWindowUrl}
        listenerConfig={{ appListenerConfig }}
      />
    </AppShell>
  );
};

export const createApp = (props: AppProps): JSX.Element => {
  return (
    <ConnectionsContextProvider toolkit={props.toolkit}>
      <ToolboxConfigData.Provider
        path={path.join(props.dataDirectory, 'config.json')}
      >
        <ToolboxTrustedFilePathData.Provider
          path={path.join(props.dataDirectory, 'file-paths.json')}
        >
          <App {...props} />
        </ToolboxTrustedFilePathData.Provider>
      </ToolboxConfigData.Provider>
    </ConnectionsContextProvider>
  );
};
