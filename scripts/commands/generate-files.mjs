import { mkdir } from "node:fs/promises";
import { write } from "bun";

/* -------------------------------------------- */
/*  This script creates files to mimic babeles ones,
/*  and it will generate all "complicated" files,
/*  that have objetcs embedded in them.
/* -------------------------------------------- */

// Path to the compendium folder
const compendiumPath = "scripts/compendium";

// EN Compendium to fetch
const urls = {
  armors: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/items/armors",
    mapping: {
      description: "system.description",
      effects: {
        path: "effects",
        converter: "effects",
      },
      actions: {
        path: "system.actions",
        converter: "actions",
      },
    },
    label: "Armors",
  },
  consumables: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/items/consumables",
    mapping: {
      description: "system.description",
      effects: {
        path: "effects",
        converter: "effects",
      },
      actions: {
        path: "system.actions",
        converter: "actions",
      },
    },
    label: "Consumables",
  },
  loot: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/items/loot",
    mapping: {
      description: "system.description",
      effects: {
        path: "effects",
        converter: "effects",
      },
      actions: {
        path: "system.actions",
        converter: "actions",
      },
    },
    label: "Loots",
  },
  weapons: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/items/weapons",
    mapping: {
      description: "system.description",
      effects: {
        path: "effects",
        converter: "effects",
      },
      actions: {
        path: "system.actions",
        converter: "actions",
      },
    },
    label: "Weapons",
  },
  adversaries: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/adversaries",
    label: "Adversaries",
    mapping: {
      description: "system.description",
      motivesAndTactics: "system.motivesAndTactics",
      atkName: "system.attack.name",
      experiences: {
        path: "system.experiences",
        converter: "experiences",
      },
      items: {
        path: "system.items",
        converter: "items",
      },
    },
  },
  beastforms: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/beastforms",
    label: "Beastforms",
    mapping: {
      description: "system.description",
      examples: "system.examples",
      effects: {
        path: "effects",
        converter: "effects",
      },
      actions: {
        path: "system.actions",
        converter: "actions",
      },
      advantageOn: {
        path: "system.advantageOn",
        converter: "advantageOn",
      },
    },
  },
  domains: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/domains",
    label: "Domains",
    mapping: {
      description: "system.description",
      examples: "system.examples",
      effects: {
        path: "effects",
        converter: "effects",
      },
      actions: {
        path: "system.actions",
        converter: "actions",
      },
    },
  },
  environments: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/environments",
    label: "Environments",
    mapping: {
      description: "system.description",
      examples: "system.examples",
      items: {
        path: "items",
        converter: "items",
      },
      potentialAdversaries: {
        path: "system.potentialAdversaries",
        converter: "potentialAdversaries",
      },
    },
  },
};

/* -------------------------------------------- */

/**
 * Get and parse all URLS to create matching babel files.
 * These files are meant to be translated.
 */
export const generateFiles = async () => {
  try {
    console.log("🧠 Fetching compendium folders from Github, this can take a minute or two...");
    for (const [name, config] of Object.entries(urls)) {
      // Fetch the compendium folders
      const filesResponse = await fetch(config.url, {
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache",
        },
      });
      const files = await filesResponse.json();

      // Prepare the result object
      const result = {
        label: config.label,
        mapping: config.mapping,
        folders: {},
        entries: {},
      };

      // Process each folder
      console.log(`➡️ Processing ${config.label}`);
      for (const file of files) {
        if (!file.download_url) continue;

        // Fetch the file
        const filesResponse = await fetch(file.download_url, {
          cache: "no-store",
          headers: {
            "Cache-Control": "no-cache",
          },
        });
        const fileContent = await filesResponse.json();

        // Parse the file
        if (fileContent.type == "Item" || fileContent.type == "Actor") {
          result["folders"][fileContent.name] = fileContent.name;
        } else {
          result["entries"][fileContent.name] = {};

          // name
          if (fileContent.name) {
            result["entries"][fileContent.name]["name"] = fileContent.name;
          }

          // Plain keys
          const plainKeys = ["description", "motivesAndTactics", "examples", "impulses"];
          for (const key of plainKeys) {
            if (
              Object.hasOwn(fileContent.system ?? {}, key) &&
              !fileContent.system[key].startsWith("DAGGERHEART.")
            )
              result["entries"][fileContent.name][key] = fileContent.system[key];
          }

          // effects
          if (fileContent.effects) {
            const effects = {};
            fileContent.effects.forEach((effect) => {
              effects[effect._id] = {
                name: effect.name,
                description: effect.description,
              };
            });
            result["entries"][fileContent.name]["effects"] = effects;
          }

          // items
          if (fileContent.items) {
            const items = {};
            fileContent.items.forEach((item) => {
              items[item._id] = {
                name: item.name,
                description: item.system.description,
              };
              if (item.system.actions) {
                const actions = {};
                Object.values(item.system.actions).forEach((action) => {
                  actions[action._id] = {
                    name: action.name,
                    description: action.description,
                  };
                });
                items[item._id]["actions"] = actions;
              }
            });
            result["entries"][fileContent.name]["items"] = items;
          }

          // actions
          if (fileContent.system?.actions) {
            const actions = {};
            Object.values(fileContent.system.actions).forEach((action) => {
              actions[action._id] = {
                name: action.name,
                description: action.description,
              };
            });
            result["entries"][fileContent.name]["actions"] = actions;
          }

          // experiences
          if (fileContent.system?.experiences) {
            const experiences = {};
            Object.keys(fileContent.system.experiences).forEach((experienceKey) => {
              experiences[experienceKey] = {
                name: fileContent.system.experiences[experienceKey].name,
                description: fileContent.system.experiences[experienceKey].description,
              };
            });
            result["entries"][fileContent.name]["experiences"] = experiences;
          }

          // advantageOn
          if (fileContent.system?.advantageOn) {
            const beastformAdvantageOn = {};
            Object.keys(fileContent.system.advantageOn).forEach((advantageKey) => {
              beastformAdvantageOn[advantageKey] = {
                value: fileContent.system.advantageOn[advantageKey].value,
              };
            });
            result["entries"][fileContent.name]["advantageOn"] = beastformAdvantageOn;
          }

          // potentialAdversaries
          if (fileContent.system?.potentialAdversaries) {
            const potentialAdversaries = {};
            Object.keys(fileContent.system.potentialAdversaries).forEach(
              (potentialAdversariesKey) => {
                potentialAdversaries[potentialAdversariesKey] = {
                  label: fileContent.system.potentialAdversaries[potentialAdversariesKey].label,
                };
              },
            );
            result["entries"][fileContent.name]["potentialAdversaries"] = potentialAdversaries;
          }
        }
      }

      // Write the result to a file in the scripts repository.
      await mkdir(compendiumPath, { recursive: true });
      await write(`${compendiumPath}/daggerheart.${name}.json`, JSON.stringify(result, null, 2));
    }
    console.log(`✅ All done! Check the files in "${compendiumPath}".`);
  } catch (error) {
    console.error("❌ Error:", error);
  }
};
