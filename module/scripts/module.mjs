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

console.log("testing");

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
