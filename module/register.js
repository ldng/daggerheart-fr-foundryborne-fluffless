const MODULE_ID = 'daggerheart-fr-foundryborne'; // Change this ID!

Hooks.on('importAdventure', async () => {
  const worldData = {
    action: 'editWorld',
    id: game.world.id,
    description: '<audio loop="" controls="" autoplay="" src="modules/daggerheart-fr-foundryborne/assets/music/age-of-umbra-opening-titles.ogg"></audio>',
    background: 'modules/daggerheart-fr-foundryborne/assets/artwork/dh-background-4K.webp',
  };
  await fetchJsonWithTimeout(foundry.utils.getRoute('setup'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(worldData),
  });

  game.world.data.update(worldData);
});

Hooks.on('init', () => {
  game.settings.register(MODULE_ID, 'autoRegisterBabel', {
    name: "Activation automatique de la traduction via Babele",
    hint: "Implémente automatiquement les traductions Babele sans qu'il soit nécessaire de désigner le répertoire contenant les traductions.",
    scope: 'world',
    config: true,
    default: true,
    type: Boolean,
    onChange: value => {
      if (value) {
        autoRegisterBabel();
      }

      window.location.reload();
    },
  });

  if (game.settings.get(MODULE_ID, 'autoRegisterBabel')) {
    autoRegisterBabel();
  }
});

function autoRegisterBabel() {
  if (typeof Babele !== 'undefined') {
    game.babele.register({
      module: MODULE_ID,
      lang: 'fr',
      dir: 'compendium/fr',
    });
  }
}

/*
* IMPORT ADVENTURE HOOK
*/
Hooks.on("importAdventure", async (adventure) => {
ui.notifications.notify("Importation encours ! Merci d'attendre la fin de l'importation de toutes les scènes !", {
  permanent: true
});

let updates = [];

for (let scene of adventure.scenes) {
  let sceneId = scene._id;
  let sceneImported = game.scenes.get(sceneId);
  const { thumb } = await sceneImported.createThumbnail();
  updates.push({
    _id: scene.id,
    thumb
  });
}
Scene.updateDocuments(updates);
});
/*
* AUTO IMPORT AVENTURE
*/
Hooks.once('init', () => {
  game.settings.register('daggerheart-fr-foundryborne', 'startup', {
    name: "foundryborne-daggerheart",
    scope: 'world',
    config: false,
    type: Boolean,
    default: false,
  });
});
Hooks.on('ready', async () => {
  const module = game.modules.get('daggerheart-fr-foundryborne');
  const firstStartup = false === game.settings.get('daggerheart-fr-foundryborne', 'startup');

  if (firstStartup) {
    for (const p of module.packs) {
      const pack = game.packs.get(`daggerheart-fr-foundryborne.${p.name}`);
      const adventures = await pack.getDocuments();
      for (const adventure of adventures) {
        adventure.sheet.render(true);
      }
    }

    game.settings.set('daggerheart-fr-foundryborne', 'startup', true);
  }
});
/*
* TOKEN SHAPE

Hooks.once("init", () => {
  Token.prototype.getShape = function () {
    const { width, height } = this.document.getSize();
    if (width === height) {
      const radius = width / 2;
      return new PIXI.Circle(radius, radius, radius);
    }
    const radiusX = width / 2;
    const radiusY = height / 2;
    return new PIXI.Ellipse(radiusX, radiusY, radiusX, radiusY);
  };
});
*/