/* ------------------------------------------------------ */
/* Daggerheart DRS - Français - non officiel
/* Author: Sasmira
/* Discord: sasmira
/* Software License: AGPL-3.0
/* Repository: https://gitlab.com/sasmira/daggerheart-fr-foundryborne
/* ------------------------------------------------------ */

import { MODULE_ID, SETTINGS } from "./constants.mjs";
import { registerSettings } from "./settings.mjs";
const { getProperty, setProperty } = foundry.utils;

/* -------------------------------------------- */
/*  Foundry VTT Initialization
/* -------------------------------------------- */

Hooks.once("init", () => {
  // Register module settings
  registerSettings();

  // Apply auto translations (only if babele is installed and enabled)
  if (game.modules.get("babele")?.active) {
    // Auto register
    if (game.settings.get(MODULE_ID, SETTINGS.AUTO_REGISTER_BABELE)) {
      game.babele.register({
        module: MODULE_ID,
        lang: "fr",
        dir: "compendium/fr",
      });
    }

    game.babele.registerConverters({
      // actions
      actions: (actions, translations) => {
        if (!translations) return;
        for (const [key, action] of Object.entries(actions)) {
          registerTranslations(action, translations[key], {
            name: "name",
            description: "description",
          });
        }
      },

      // effects
      effects: (effects, translations) => {
        if (!translations) return;
        for (const effect of effects) {
          registerTranslations(effect, translations[effect._id], {
            name: "name",
            description: "description",
          });
        }
      },

      // experiences
      experiences: (experiences, translations) => {
        if (!translations) return;
        for (const [key, experience] of Object.entries(experiences)) {
          registerTranslations(experience, translations[key], {
            name: "name",
            description: "description",
          });
        }
      },

      // items
      items: (items, translations) => {
        if (!translations) return;
        for (const item of items) {
          registerTranslations(item, translations[item._id], {
            name: "name",
            "system.description": "description",
          });

          for (const effect of item.effects) {
            registerTranslations(effect, translations[item._id]?.effects?.[effect._id], {
              name: "name",
              description: "description",
            });
          }

          for (const [key, action] of Object.entries(item.system.actions)) {
            registerTranslations(action, translations[item._id]?.actions?.[key], {
              name: "name",
              description: "description",
            });
          }
        }
      },

      // advantageOn
      advantageOn: (advantageOn, translations) => {
        if (!translations) return;
        for (const [key, advantage] of Object.entries(advantageOn)) {
          registerTranslations(advantage, translations[key], { value: "value" });
        }
      },

      // potentialAdversaries
      potentialAdversaries: (potentialAdversaries, translations) => {
        if (!translations) return;
        for (const [key, adversary] of Object.entries(potentialAdversaries)) {
          registerTranslations(adversary, translations[key], { label: "label" });
        }
      },
    });
  }
});

/* -------------------------------------------- */
/*  Foundry VTT Ready
/* -------------------------------------------- */

Hooks.once("ready", async () => {
  // Apply a new splashscreen configuration to the world
  // This gets executed only once
  if (game.settings.get(MODULE_ID, SETTINGS.FIRST_STARTUP)) {
    const worldData = {
      action: "editWorld",
      id: game.world.id,
      description: `
        <p></p>
        <div style="text-align: center;">
          <audio loop="" controls="" autoplay="" src="modules/daggerheart-fr-foundryborne/assets/music/age-of-umbra-opening-titles.ogg"></audio>
        </div>
      `,
      background: "modules/daggerheart-fr-foundryborne/assets/artwork/dh-background-4K.webp",
    };

    await foundry.utils.fetchJsonWithTimeout(foundry.utils.getRoute("setup"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(worldData),
    });

    await game.settings.set(MODULE_ID, SETTINGS.FIRST_STARTUP, false);
  }
});

/* -------------------------------------------- */
/*  Utilities
/* -------------------------------------------- */

/**
 * Assign translations to an object given a translation object and an object of translations keys.
 * @param {Object}                 original  Original object that should be modifed.
 * @param {Object}                 other     Object containing the translations.
 * @param {Record<string, string>} keys      Object container the pair "original:other" keys.
 */
const registerTranslations = (original, other = {}, keys = {}) => {
  if (!original || !other || !keys) return;

  for (const [originalKey, otherKey] of Object.entries(keys)) {
    // Get properties
    const originalValue = getProperty(original, originalKey);
    const otherValue = getProperty(other, otherKey);

    // Keys should exist in both objects (not undefined or null)
    if (originalValue == null || otherValue == null) return;

    // Set the value of original with the value of other
    setProperty(original, originalKey, otherValue);
  }
};
