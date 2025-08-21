/* ------------------------------------------------------ */
/* Daggerheart DRS - Français - non officiel
/* Author: Sasmira
/* Discord: sasmira
/* Software License: AGPL-3.0
/* Repository: https://gitlab.com/sasmira/daggerheart-fr-foundryborne
/* ------------------------------------------------------ */

import { MODULE_ID, SETTINGS } from "./constants.mjs";
import { registerSettings } from "./settings.mjs";

Hooks.once("init", () => {
  // Register module settings
  registerSettings();

  // Apply auto translations
  if (game.settings.get(MODULE_ID, SETTINGS.AUTO_REGISTER_BABELE)) {
    if (game.modules.get("babele")?.active) {
      game.babele.register({
        module: MODULE_ID,
        lang: "fr",
        dir: "compendium/fr",
      });
    }
  }

  game.babele.registerConverters({
    "actions": (value) => {
      console.log("actions")
      console.log(value)
      // TODO Treat the actions using the translatedItems
      return value
    },
    "effects": (value) => {
      console.log("effects")
      console.log(value)
      // TODO Treat the effects using the translatedEffects
      return value
    },
    "experiences": (value) => {
      console.log("experiences")
      console.log(value)
      // TODO Treat the experiences using the translatedExperiences
      return value
    },
    "environmentItems": (value) => {
      console.log("environmentItems")
      console.log(value)
      // TODO Treat the environmentItems using the translatedEnvironmentItems
      return value
    },
    "beastformAdvantagesOn": (value) => {
      console.log("beastformAdvantagesOn")
      console.log(value)
      // TODO Treat the advantagesOn using the translatedAdvantagesOn
      return value
    }
  });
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

    await fetchJsonWithTimeout(foundry.utils.getRoute("setup"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(worldData),
    });

    await game.settings.set(MODULE_ID, SETTINGS.FIRST_STARTUP, false);
  }
});
