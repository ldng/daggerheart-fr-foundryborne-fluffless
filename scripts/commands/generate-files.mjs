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
      atkName: "system.attack.name",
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
  ancestries: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/ancestries",
    label: "Ancestries",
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
  },
  classes: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/classes",
    label: "Classes",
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
  },
  communities: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/communities",
    label: "Communities",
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
  },
  subclasses: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/subclasses",
    label: "Subclasses",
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
        headers: { "Cache-Control": "no-cache" },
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
          headers: { "Cache-Control": "no-cache" },
        });
        const fileContent = await filesResponse.json();

        // Parse folders
        if (fileContent.type == "Item" || fileContent.type == "Actor") {
          result.folders[fileContent.name] = fileContent.name;
          continue;
        }

        // Parse entries
        result.entries[fileContent.name] = {};

        // name
        if (fileContent.name) {
          if (!isTranslationKey(fileContent.name))
            result.entries[fileContent.name].name = fileContent.name;
        }

        // Plain keys
        const plainKeys = ["description", "motivesAndTactics", "examples", "impulses"];
        for (const key of plainKeys) {
          if (
            Object.hasOwn(fileContent.system ?? {}, key) &&
            !isTranslationKey(fileContent.system[key])
          )
            result.entries[fileContent.name][key] = fileContent.system[key];
        }

        // attack
        if (fileContent.system?.attack?.name && !isTranslationKey(fileContent.system.attack.name)) {
          result.entries[fileContent.name].atkName = fileContent.system.attack.name;
        }

        // effects
        if (fileContent.effects) {
          const effects = {};

          fileContent.effects.forEach((effect) => {
            const tempEffect = {
              ...(!isTranslationKey(effect.name) && { name: effect.name }),
              ...(!isTranslationKey(effect.description) && { description: effect.description }),
            };
            if (Object.keys(tempEffect).length) effects[effect._id] = { ...tempEffect };
          });

          if (Object.keys(effects).length) result.entries[fileContent.name].effects = effects;
        }

        // items
        if (fileContent.items) {
          const items = {};

          fileContent.items.forEach((item) => {
            const tempItem = {
              ...(!isTranslationKey(item.name) && { name: item.name }),
              ...(!isTranslationKey(item.system.description) && {
                description: item.system.description,
              }),
            };
            if (Object.keys(tempItem).length) items[item._id] = { ...tempItem };

            if (item.system.actions) {
              const actions = {};
              Object.values(item.system.actions).forEach((action) => {
                const tempAction = {
                  ...(!isTranslationKey(action.name) && { name: action.name }),
                  ...(!isTranslationKey(action.description) && {
                    description: action.description,
                  }),
                };
                if (Object.keys(tempAction).length) actions[action._id] = { ...tempAction };
              });
              if (Object.keys(actions).length) {
                if (!items[item._id]) items[item._id] = {};
                items[item._id].actions = actions;
              }
            }
          });

          if (Object.keys(items).length) result.entries[fileContent.name].items = items;
        }

        // actions
        if (fileContent.system?.actions) {
          const actions = {};

          Object.values(fileContent.system.actions).forEach((action) => {
            const tempAction = {
              ...(!isTranslationKey(action.name) && { name: action.name }),
              ...(!isTranslationKey(action.description) && {
                description: action.description,
              }),
            };
            if (Object.keys(tempAction).length) actions[action._id] = { ...tempAction };
          });

          if (Object.keys(actions).length) result.entries[fileContent.name].actions = actions;
        }

        // experiences
        if (fileContent.system?.experiences) {
          const experiences = {};

          Object.keys(fileContent.system.experiences).forEach((experienceKey) => {
            const tempExperience = {
              ...(!isTranslationKey(fileContent.system.experiences[experienceKey].name) && {
                name: fileContent.system.experiences[experienceKey].name,
              }),
              ...(!isTranslationKey(fileContent.system.experiences[experienceKey].description) && {
                description: fileContent.system.experiences[experienceKey].description,
              }),
            };
            if (Object.keys(tempExperience).length)
              experiences[experienceKey] = { ...tempExperience };
          });

          if (Object.keys(experiences).length)
            result.entries[fileContent.name].experiences = experiences;
        }

        // advantageOn
        if (fileContent.system?.advantageOn) {
          const beastformAdvantageOn = {};

          Object.keys(fileContent.system.advantageOn).forEach((advantageKey) => {
            const tempAdvantage = {
              ...(!isTranslationKey(fileContent.system.advantageOn[advantageKey].value) && {
                value: fileContent.system.advantageOn[advantageKey].value,
              }),
            };
            if (Object.keys(tempAdvantage).length)
              beastformAdvantageOn[advantageKey] = { ...tempAdvantage };
          });

          if (Object.keys(beastformAdvantageOn).length)
            result.entries[fileContent.name]["advantageOn"] = beastformAdvantageOn;
        }

        // potentialAdversaries
        if (fileContent.system?.potentialAdversaries) {
          const potentialAdversaries = {};

          Object.keys(fileContent.system.potentialAdversaries).forEach(
            (potentialAdversariesKey) => {
              const tempPotentialAdversary = {
                ...(!isTranslationKey(
                  fileContent.system.potentialAdversaries[potentialAdversariesKey].label,
                ) && {
                  label: fileContent.system.potentialAdversaries[potentialAdversariesKey].label,
                }),
              };
              if (Object.keys(tempPotentialAdversary).length)
                potentialAdversaries[potentialAdversariesKey] = { ...tempPotentialAdversary };
            },
          );

          if (Object.keys(potentialAdversaries).length)
            result.entries[fileContent.name]["potentialAdversaries"] = potentialAdversaries;
        }
      }

      // Remove empty folders and entries
      if (!Object.keys(result.folders).length) delete result.folders;
      if (!Object.keys(result.entries).length) delete result.entries;

      // Write the result to a file in the scripts repository.
      await mkdir(compendiumPath, { recursive: true });
      await write(`${compendiumPath}/daggerheart.${name}.json`, JSON.stringify(result, null, 2));
    }
    console.log(`✅ All done! Check the files in "${compendiumPath}".`);
  } catch (error) {
    console.error("❌ Error:", error);
  }
};

/* -------------------------------------------- */
/*  Utilities
/* -------------------------------------------- */

/**
 * Check if a string is a translation key by testing if it starts with "DAGGERHEART."
 * @param {string} value  The string to test.
 * @returns {boolean}
 */
const isTranslationKey = (value) => {
  return typeof value === "string" && value.trim().startsWith("DAGGERHEART.");
};
