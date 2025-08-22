/* ------------------------------------------------------ */
/* Daggerheart DRS - Français - non officiel
/* Author: Sasmira
/* Discord: sasmira
/* Software License: AGPL-3.0
/* Repository: https://gitlab.com/sasmira/daggerheart-fr-foundryborne
/* ------------------------------------------------------ */

import { MODULE_ID, SETTINGS } from "./constants.mjs";
import { registerSettings } from "./settings.mjs";
import { translatedActions } from "./translations/fr-actions.mjs";
import { translatedAdvantagesOn } from "./translations/fr-beastformAdvantagesOn.mjs";
import { translatedEffects } from "./translations/fr-effects.mjs";
import { translatedEnvironmentItems } from "./translations/fr-environmentItems.mjs";
import { translatedExperiences } from "./translations/fr-experiences.mjs";
import { translatedPotentialAdversaries } from "./translations/fr-potentialAdversaries.mjs";

  /* -------------------------------------------- */
  /*  Foundry VTT Initialization
  /* -------------------------------------------- */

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
        Object.keys(value).forEach(actionKey => {
          value[actionKey].name = translatedActions[actionKey].name
          value[actionKey].description = translatedActions[actionKey].description
        })
        return value
      },
      "effects": (value) => {
        value.map(effect => {
          effect.name = translatedEffects[effect._id].name
          effect.description = translatedEffects[effect._id].description
        })
        return value
      },
      "experiences": (value) => {
        Object.keys(value).forEach(experienceKey => {
          value[experienceKey].name = translatedExperiences[experienceKey].name
          if(translatedExperiences[experienceKey].description){
            value[experienceKey].description = translatedExperiences[experienceKey].description
          }
        })
        return value
      },
      "items": (value) => {
        console.log("environmentItems")
        console.log(value)
        value.map(item => {
          item.name = translatedEnvironmentItems[item._id].name
          item.system.description = translatedEnvironmentItems[item._id].description

          // The power of objects in objects in objects 🔥
          Object.keys(item.system.actions).forEach(actionKey => {
            item.system.actions[actionKey].name = translatedEnvironmentItems[item._id].actions[actionKey].name
            item.system.actions[actionKey].description = translatedEnvironmentItems[item._id].actions[actionKey].description
          });
        });
        return value
      },
      "advantageOn": (value) => {
        Object.keys(value).forEach(advantageKey => {
          value[advantageKey].value = translatedAdvantagesOn[advantageKey].value
        });
        return value
      },
      "potentialAdversaries": (value) => {
        Object.keys(value).forEach(potentialAdversariesKey => {
          value[potentialAdversariesKey].name = translatedPotentialAdversaries[potentialAdversariesKey].name
        })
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
