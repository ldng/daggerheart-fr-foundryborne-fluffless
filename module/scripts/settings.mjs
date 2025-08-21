import { MODULE_ID, SETTINGS } from "./constants.mjs";

/**
 * Register all settings for this module.
 */
export const registerSettings = () => {
  // First startup setting
  game.settings.register(MODULE_ID, SETTINGS.FIRST_STARTUP, {
    scope: "world",
    config: false,
    default: true,
    type: Boolean,
  });

  /* -------------------------------------------- */

  // Babele auto registration
  game.settings.register(MODULE_ID, SETTINGS.AUTO_REGISTER_BABELE, {
    name: "Activation automatique de la traduction via Babele",
    hint: "Implémente automatiquement les traductions Babele sans qu'il soit nécessaire de désigner le répertoire contenant les traductions.",
    scope: "world",
    config: true,
    default: true,
    type: Boolean,
    requiresReload: true,
  });
};
