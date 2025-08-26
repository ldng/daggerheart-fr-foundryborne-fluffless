/* ------------------------------------------------------ */
/* Daggerheart DRS - Français - non officiel
/* Author: Sasmira
/* Discord: sasmira
/* Software License: AGPL-3.0
/* Repository: https://gitlab.com/sasmira/daggerheart-fr-foundryborne
/* ------------------------------------------------------ */

import { MODULE_ID, SETTINGS } from "./constants.mjs";
import { registerSettings } from "./settings.mjs";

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
      actions: (value, translations) => {
        if (!translations) return;
        Object.keys(value).forEach((actionKey) => {
          value[actionKey].name = translations[actionKey].name;
          value[actionKey].description = translations[actionKey].description;
        });
        return value;
      },
      effects: (value, translations) => {
        if (!translations) return;
        value.map((effect) => {
          effect.name = translations[effect._id].name;
          effect.description = translations[effect._id].description;
        });
        return value;
      },
      experiences: (value, translations) => {
        if (!translations) return;
        Object.keys(value).forEach((experienceKey) => {
          value[experienceKey].name = translations[experienceKey].name;
          if (translations[experienceKey].description) {
            value[experienceKey].description = translations[experienceKey].description;
          }
        });
        return value;
      },
      items: (value, translations) => {
        if (!translations) return;
        value.map((item) => {
          item.name = translations[item._id].name;
          item.system.description = translations[item._id].description;

          // The power of objects in objects in objects 🔥
          Object.keys(item.system.actions).forEach((actionKey) => {
            item.system.actions[actionKey].name = translations[item._id].actions[actionKey].name;
            item.system.actions[actionKey].description =
              translations[item._id].actions[actionKey].description;
          });
        });
        return value;
      },
      advantageOn: (value, translations) => {
        if (!translations) return;
        Object.keys(value).forEach((advantageKey) => {
          value[advantageKey].value = translations[advantageKey].value;
        });
        return value;
      },
      potentialAdversaries: (value, translations) => {
        if (!translations) return;
        Object.keys(value).forEach((potentialAdversariesKey) => {
          value[potentialAdversariesKey].name = translations[potentialAdversariesKey].name;
        });
        return value;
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
