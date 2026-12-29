// A Worker has no disk: the configuration compiled by `intlayer build` replaces the config file.
import * as built from '../.intlayer/config/configuration.mjs';
import { getConfiguration as getDefaultConfiguration } from '../node_modules/@intlayer/config/dist/esm/node.mjs';

export * from '../node_modules/@intlayer/config/dist/esm/node.mjs';

export const getConfiguration = (options) => ({
  ...getDefaultConfiguration(options),
  internationalization: built.internationalization,
  routing: built.routing,
  auth: built.auth,
});
