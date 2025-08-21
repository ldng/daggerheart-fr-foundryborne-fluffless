// module/scripts/constants.mjs
var MODULE_ID = "daggerheart-fr-foundryborne";
var SETTINGS = {
  FIRST_STARTUP: "firstStartup",
  AUTO_REGISTER_BABELE: "autoRegisterBabele"
};

// module/scripts/settings.mjs
var registerSettings = () => {
  game.settings.register(MODULE_ID, SETTINGS.FIRST_STARTUP, {
    scope: "world",
    config: false,
    default: true,
    type: Boolean
  });
  game.settings.register(MODULE_ID, SETTINGS.AUTO_REGISTER_BABELE, {
    name: "Activation automatique de la traduction via Babele",
    hint: "Implémente automatiquement les traductions Babele sans qu'il soit nécessaire de désigner le répertoire contenant les traductions.",
    scope: "world",
    config: true,
    default: true,
    type: Boolean,
    requiresReload: true
  });
};

// module/scripts/module.mjs
Hooks.once("init", () => {
  registerSettings();
  if (game.settings.get(MODULE_ID, SETTINGS.AUTO_REGISTER_BABELE)) {
    if (game.modules.get("babele")?.active) {
      game.babele.register({
        module: MODULE_ID,
        lang: "fr",
        dir: "compendium/fr"
      });
    }
  }
});
Hooks.once("ready", async () => {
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
      background: "modules/daggerheart-fr-foundryborne/assets/artwork/dh-background-4K.webp"
    };
    await fetchJsonWithTimeout(foundry.utils.getRoute("setup"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(worldData)
    });
    await game.settings.set(MODULE_ID, SETTINGS.FIRST_STARTUP, false);
  }
});

//# debugId=158B2C39136CD74164756E2164756E21
//# sourceMappingURL=daggerheart-fr-foundryborne.mjs.map
