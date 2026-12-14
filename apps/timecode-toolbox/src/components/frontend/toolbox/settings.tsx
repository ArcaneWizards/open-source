import {
  FC,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { AppearanceSwitcher } from '@arcanewizards/sigil/frontend/appearance';
import { useBrowserPreferences } from './preferences';
import {
  ControlButton,
  ControlButtonGroup,
  ControlDetails,
  ControlEnabledDisabledButtonGroup,
  ControlInput,
  ControlLabel,
  ControlSelect,
} from '@arcanewizards/sigil/frontend/controls';
import {
  ToolbarDivider,
  ToolbarRow,
  ToolbarWrapper,
} from '@arcanewizards/sigil/frontend/toolbars';
import { STRINGS } from '../constants';
import { ConfigContext, useApplicationState } from './context';
import { useBrowserContext } from '@arcanewizards/sigil/frontend';
import { ListenerConfig } from '@arcanewizards/sigil';
import {
  APP_LISTENER_ANY_INTERFACE,
  portString,
} from '@arcanewizards/sigil/shared/config';
import { useNetworkInterfaces } from './hooks';

type SettingsProps = {
  setWindowMode: (mode: null) => void;
};

const DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {
  timeStyle: 'medium',
});

const INTERFACE_VALUE_ANY = 'any';
const INTERFACE_VALUE_LOCAL = 'local';

type InterfaceChoice =
  | typeof INTERFACE_VALUE_ANY
  | typeof INTERFACE_VALUE_LOCAL
  | `specific:${string}`;

const AppPortConfig: FC = () => {
  const { interfaces, refreshInterfaces } = useNetworkInterfaces();

  const { appListenerChangesHandledExternally } = useBrowserContext();

  const { network, config, updateConfig } = useContext(ConfigContext);

  const [nextPort, setNextPort] = useState<string | null>(null);
  const [nextInterface, setNextInterface] = useState<InterfaceChoice | null>(
    null,
  );

  const remoteInterfaces = useMemo(
    () =>
      new Set([
        INTERFACE_VALUE_ANY,
        ...Object.entries(interfaces ?? {})
          .filter(([_, i]) => !i.internal)
          .map(([k]) => `specific:${k}`),
      ]),
    [interfaces],
  );

  const iface: InterfaceChoice =
    nextInterface ??
    (config.appListener?.interface
      ? config.appListener?.interface === APP_LISTENER_ANY_INTERFACE
        ? INTERFACE_VALUE_ANY
        : `specific:${config.appListener?.interface}`
      : INTERFACE_VALUE_LOCAL);
  const port = nextPort ?? config.appListener?.port;
  const currentPortString = !port
    ? ''
    : typeof port === 'string'
      ? port
      : portString(port);

  const hasNetworkChanges = nextPort !== null || nextInterface !== null;

  const nextUrlRef = useRef<URL | null>(null);

  const validatedPort:
    | { type: 'invalid'; error: string }
    | { type: 'valid'; port: ListenerConfig['port'] }
    | { type: 'empty' }
    | { type: 'unchanged' } = useMemo(() => {
    if (nextPort === null) {
      return { type: 'unchanged' };
    }
    if (nextPort.trim() === '') {
      return { type: 'empty' };
    }
    const portParts = nextPort
      .split('-')
      .map((part) => parseInt(part.trim(), 10));
    if (portParts.length === 1) {
      const [singlePort] = portParts;
      if (
        !singlePort ||
        isNaN(singlePort) ||
        singlePort < 1 ||
        singlePort > 65535
      ) {
        return {
          type: 'invalid',
          error: STRINGS.settings.network.invalidPortSingle,
        };
      }
      return { type: 'valid', port: singlePort };
    }
    if (portParts.length === 2) {
      const [from, to] = portParts;
      if (
        !from ||
        isNaN(from) ||
        from < 1 ||
        from > 65535 ||
        !to ||
        isNaN(to) ||
        to < 1 ||
        to > 65535
      ) {
        return {
          type: 'invalid',
          error: STRINGS.settings.network.invalidPortSingle,
        };
      } else if (from > to) {
        return {
          type: 'invalid',
          error: STRINGS.settings.network.invalidPortRange,
        };
      }
      return { type: 'valid', port: { from, to } };
    }
    return { type: 'invalid', error: STRINGS.settings.network.invalidPort };
  }, [nextPort]);

  const canSave = hasNetworkChanges && validatedPort?.type !== 'invalid';

  const saveNetworkConfig = useCallback(() => {
    if (validatedPort?.type === 'invalid') {
      return;
    }
    const newPort = validatedPort;
    updateConfig((current) => {
      const config = {
        ...current,
        appListener: {
          port:
            newPort.type === 'empty'
              ? undefined
              : newPort.type === 'valid'
                ? newPort.port
                : current.appListener?.port,
          interface:
            nextInterface === INTERFACE_VALUE_LOCAL
              ? undefined
              : nextInterface === INTERFACE_VALUE_ANY
                ? APP_LISTENER_ANY_INTERFACE
                : nextInterface
                  ? nextInterface.replace('specific:', '')
                  : current.appListener?.interface,
        },
      };
      const nextUrl = new URL(window.location.href);
      if (config.appListener?.interface) {
        nextUrl.hostname =
          interfaces?.[config.appListener.interface]?.address ??
          nextUrl.hostname;
      }
      const port = config.appListener?.port ?? network.defaultPort;
      nextUrl.port = (typeof port === 'number' ? port : port.from).toString();
      nextUrlRef.current = nextUrl;
      return config;
    });
    setNextPort(null);
    setNextInterface(null);
  }, [
    interfaces,
    nextInterface,
    validatedPort,
    updateConfig,
    network.defaultPort,
  ]);

  useEffect(() => {
    return () => {
      if (!appListenerChangesHandledExternally && nextUrlRef.current) {
        // Update the URL when unmounted
        window.location.href = nextUrlRef.current.href;
      }
    };
  }, [appListenerChangesHandledExternally]);

  return (
    <>
      <ControlLabel>{STRINGS.settings.network.appInterfaceLabel}</ControlLabel>
      {network.envIface ? (
        <ControlDetails position="both">
          {STRINGS.settings.network.appIfaceEnvOverride(network.envIface)}
        </ControlDetails>
      ) : (
        <>
          <ControlButtonGroup position="first" variant="standard">
            <ControlButton
              onClick={refreshInterfaces}
              title="Refresh Interfaces"
              variant="group"
              className="grow-0!"
              icon="refresh"
            />
            <ControlSelect<InterfaceChoice>
              value={iface}
              options={[
                {
                  label: STRINGS.settings.network.anyInterface,
                  value: INTERFACE_VALUE_ANY,
                },
                {
                  label: STRINGS.settings.network.localInterface,
                  value: INTERFACE_VALUE_LOCAL,
                },
                ...(!interfaces
                  ? []
                  : Object.values(interfaces).map((iface) => ({
                      label: `${iface.name} (${iface.address})`,
                      value: `specific:${iface.name}` satisfies InterfaceChoice,
                    }))),
              ]}
              onChange={setNextInterface}
              variant="group"
            />
          </ControlButtonGroup>

          {remoteInterfaces.has(iface) && (
            <ControlDetails
              position="second"
              className="text-sigil-warning-foreground"
            >
              {STRINGS.settings.network.remoteAccessWarning}
            </ControlDetails>
          )}
        </>
      )}

      {iface && interfaces?.[iface]?.internal && (
        <ControlDetails
          position="second"
          className="text-sigil-warning-foreground"
        >
          {STRINGS.settings.network.internalInterfaceUsed(iface)}
        </ControlDetails>
      )}
      <ControlLabel>{STRINGS.settings.network.appPortLabel}</ControlLabel>
      {network.envPort ? (
        <ControlDetails position="both">
          {STRINGS.settings.network.appPortEnvOverride(network.envPort)}
        </ControlDetails>
      ) : (
        <>
          <ControlInput
            value={currentPortString}
            onChange={setNextPort}
            placeholder={STRINGS.settings.network.defaultPort(
              portString(network.defaultPort),
            )}
          />
          {validatedPort.type === 'invalid' && (
            <ControlDetails
              position="second"
              className="text-sigil-error-foreground"
            >
              {validatedPort.error}
            </ControlDetails>
          )}
        </>
      )}
      <ControlButton
        onClick={saveNetworkConfig}
        variant="standard"
        position="first"
        disabled={!canSave}
      >
        {STRINGS.settings.network.saveChanges}
      </ControlButton>
      {hasNetworkChanges && appListenerChangesHandledExternally && (
        <ControlDetails position="second">
          {STRINGS.settings.network.saveWarning.external}
        </ControlDetails>
      )}
      {hasNetworkChanges && !appListenerChangesHandledExternally && (
        <ControlDetails
          position="second"
          className="text-sigil-warning-foreground"
        >
          {STRINGS.settings.network.saveWarning.internal}
        </ControlDetails>
      )}
    </>
  );
};

export const Settings: FC<SettingsProps> = ({ setWindowMode }) => {
  const { preferences, updateBrowserPrefs } = useBrowserPreferences();
  const { config, updateConfig } = useContext(ConfigContext);
  const { updates } = useApplicationState();

  return (
    <div className="flex grow flex-col">
      <ToolbarWrapper>
        <ToolbarRow>
          <span className="grow p-1">{STRINGS.settings.title}</span>
          <ToolbarDivider />
          <ControlButton
            onClick={() => setWindowMode(null)}
            variant="titlebar"
            icon="close"
            title={STRINGS.close(STRINGS.settings.title)}
          />
        </ToolbarRow>
      </ToolbarWrapper>
      <div
        className="
          grow basis-0 overflow-y-auto bg-sigil-bg-light scrollbar-sigil
        "
      >
        <div className="control-grid-large">
          <ControlLabel>Appearance</ControlLabel>
          <AppearanceSwitcher
            color={preferences.color}
            onColorChange={(color) =>
              updateBrowserPrefs((current) => ({ ...current, color }))
            }
          />
          <ControlLabel>{STRINGS.updates.settingsLabel}</ControlLabel>
          <ControlEnabledDisabledButtonGroup
            strings={STRINGS.general}
            value={config.checkForUpdates}
            onChange={(value) =>
              updateConfig((current) => ({
                ...current,
                checkForUpdates: value,
              }))
            }
            variant="standard"
          />
          <ControlDetails>{STRINGS.updates.settingsDetails}</ControlDetails>
          {updates && 'lastCheckedMillis' in updates && (
            <ControlDetails>
              {STRINGS.updates.lastChecked(
                DATE_FORMATTER.format(updates.lastCheckedMillis),
              )}
            </ControlDetails>
          )}
          <AppPortConfig />
        </div>
      </div>
    </div>
  );
};
