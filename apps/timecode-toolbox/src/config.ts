import { createDataFileDefinition } from '@arcanejs/react-toolkit/data';
import { DEFAULT_CONFIG, TOOLBOX_CONFIG } from './components/proto';
import z from 'zod';

export const ToolboxConfigData = createDataFileDefinition({
  schema: TOOLBOX_CONFIG,
  defaultValue: DEFAULT_CONFIG,
});

const TRUSTED_FILE_PATH_DATA = z.object({
  /**
   * A map from generator UUIDs to absolute file paths
   */
  generators: z.record(z.string(), z.string()),
});

/**
 * Local storage for selected file paths.
 *
 * Kept separate to config to avoid possibility of remote / web-driven changes,
 * they must only be modified via trusted local code-paths, e.g. electron).
 */
export const ToolboxTrustedFilePathData = createDataFileDefinition({
  schema: TRUSTED_FILE_PATH_DATA,
  defaultValue: {
    generators: {},
  },
});
