import { checkbox } from "@inquirer/prompts";
import { mkdir } from "node:fs/promises";
import { write } from "bun";

/* -------------------------------------------- */
/*  This script creates files to mimic babeles ones,
/*  and it will generate all "complicated" files,
/*  that have objetcs embedded in them.
/* -------------------------------------------- */

/**
 * Path to the generated compendium.
 * @type {string}
 */
const compendiumPath = "scripts/compendium";

/* -------------------------------------------- */

/**
 * Babele converters mapping.
 * @type {Record<string, { path: string; converter: string }>}
 */
const converters = {
  effects: {
    path: "effects",
    converter: "effects",
  },
  actions: {
    path: "system.actions",
    converter: "actions",
  },
  experiences: {
    path: "system.experiences",
    converter: "experiences",
  },
  items: {
    path: "system.items",
    converter: "items",
  },
  advantageOn: {
    path: "system.advantageOn",
    converter: "advantageOn",
  },
  potentialAdversaries: {
    path: "system.potentialAdversaries",
    converter: "potentialAdversaries",
  },
};

/* -------------------------------------------- */

/**
 * List of VO Compendium and their mapping.
 * @type {Record<
 *   string,
 *   { url: string; label: string; mapping: Partial<typeof converters> & Record<string, string> }
 * >}
 */
const remotePacks = {
  armors: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/items/armors",
    label: "Armors",
    mapping: {
      description: "system.description",
      effects: converters.effects,
      actions: converters.actions,
    },
  },
  consumables: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/items/consumables",
    label: "Consumables",
    mapping: {
      description: "system.description",
      effects: converters.effects,
      actions: converters.actions,
    },
  },
  loot: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/items/loot",
    label: "Loots",
    mapping: {
      description: "system.description",
      effects: converters.effects,
      actions: converters.actions,
    },
  },
  weapons: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/items/weapons",
    label: "Weapons",
    mapping: {
      description: "system.description",
      atkName: "system.attack.name",
      effects: converters.effects,
      actions: converters.actions,
    },
  },
  adversaries: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/adversaries",
    label: "Adversaries",
    mapping: {
      description: "system.description",
      motivesAndTactics: "system.motivesAndTactics",
      atkName: "system.attack.name",
      experiences: converters.experiences,
      items: converters.items,
    },
  },
  beastforms: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/beastforms",
    label: "Beastforms",
    mapping: {
      description: "system.description",
      examples: "system.examples",
      effects: converters.effects,
      actions: converters.actions,
      advantageOn: converters.advantageOn,
    },
  },
  domains: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/domains",
    label: "Domains",
    mapping: {
      description: "system.description",
      examples: "system.examples",
      effects: converters.effects,
      actions: converters.actions,
    },
  },
  environments: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/environments",
    label: "Environments",
    mapping: {
      description: "system.description",
      examples: "system.examples",
      items: converters.items,
      potentialAdversaries: converters.potentialAdversaries,
    },
  },
  ancestries: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/ancestries",
    label: "Ancestries",
    mapping: {
      description: "system.description",
      effects: converters.effects,
      actions: converters.actions,
    },
  },
  classes: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/classes",
    label: "Classes",
    mapping: {
      description: "system.description",
      effects: converters.effects,
      actions: converters.actions,
    },
  },
  communities: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/communities",
    label: "Communities",
    mapping: {
      description: "system.description",
      effects: converters.effects,
      actions: converters.actions,
    },
  },
  subclasses: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/subclasses",
    label: "Subclasses",
    mapping: {
      description: "system.description",
      effects: converters.effects,
      actions: converters.actions,
    },
  },
  journals: {
    url: "https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs/journals",
    label: "Journals",
  },
};

/* -------------------------------------------- */

/**
 * /**
 * List of keys and objects to be parsed and inlined in the resulting translation files.
 * For objects, use "outputKey:sourcePath" format to specify where to find the data.
 * @type {Record<string, string | Record<string, string | Object>>}
 */
const keysToTranslate = {
  name: "name",
  description: "system.description",
  motivesAndTactics: "system.motivesAndTactics",
  examples: "system.examples",
  impulses: "system.impulses",
  atkName: "system.attack.name",
  "effects:effects": { name: "name", description: "description" },
  "items:items": {
    name: "name",
    description: "system.description",
    "actions:system.actions": { name: "name", description: "description" },
  },
  "actions:system.actions": { name: "name", description: "description" },
  "experiences:system.experiences": { name: "name", description: "description" },
  "advantageOn:system.advantageOn": { value: "value" },
  "potentialAdversaries:system.potentialAdversaries": { label: "label" },
  "pages:pages": { name: "name", text: "text.content" },
};

/* -------------------------------------------- */

/**
 * Get and parse all selected packs to create a matching babele files.
 * These files are meant to be translated.
 */
export const generateFiles = async () => {
  // Clear terminal
  console.clear();

  // Wait to confirm the packs selection
  const packs = await checkbox({
    message: "Sélectionnez les packs à traiter",
    choices: Object.entries(remotePacks).reduce((acc, [key, value]) => {
      acc.push({ name: value.label, value: key, checked: true });
      return acc;
    }, []),
    pageSize: 20,
    required: true,
  });

  // Filter only selected packs
  const selectedPacks = Object.fromEntries(
    Object.entries(remotePacks).filter(([key]) => packs.includes(key)),
  );

  try {
    console.log("🧠 Fetching compendium folders from Github, this can take a minute or two...");
    for (const [name, config] of Object.entries(selectedPacks)) {
      // Fetch the the pack
      const filesResponse = await fetch(config.url, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      const files = await filesResponse.json();

      // Prepare the result object
      const result = {
        label: config.label,
        ...(config.mapping && { mapping: config.mapping }),
        folders: {},
        entries: {},
      };

      // Process each pack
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
        const entryTranslations = extractTranslations(fileContent, keysToTranslate);
        if (Object.keys(entryTranslations).length) {
          result.entries[fileContent.name] = entryTranslations;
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
 * Recursively extracts translatable values from an object.
 * @param {Object}          source   Source object (fileContent or sub-object)
 * @param {Object | string} mapping  Key mapping to extract.
 * @returns {Object} Object with translatable values.
 */
const extractTranslations = (source, mapping) => {
  const result = {};

  for (const [key, path] of Object.entries(mapping)) {
    if (typeof path === "string") {
      // Simple key
      const value = getNestedValue(source, path);
      // Filtering out keys with a value matching a system translation key
      if (value !== undefined && !isTranslationKey(value)) {
        result[key] = value;
      }
    } else if (typeof path === "object") {
      // Parse the key to get the output key and the source path
      const [outputKey, sourcePath] = key.includes(":") ? key.split(":") : [key, key];
      const sourceData = getNestedValue(source, sourcePath);

      if (sourceData) {
        const extracted = {};

        if (Array.isArray(sourceData)) {
          // Arrays
          sourceData.forEach((item) => {
            const itemResult = extractTranslations(item, path);
            if (Object.keys(itemResult).length) {
              extracted[item._id] = itemResult;
            }
          });
        } else {
          // Objects
          Object.entries(sourceData).forEach(([itemKey, item]) => {
            const itemResult = extractTranslations(item, path);
            if (Object.keys(itemResult).length) {
              extracted[itemKey] = itemResult;
            }
          });
        }

        // Only store not empty objects (keys maybe absent because their values are translation keys)
        if (Object.keys(extracted).length) {
          result[outputKey] = extracted;
        }
      }
    }
  }

  return result;
};

/* -------------------------------------------- */

/**
 * Gets a nested value from an object using dot notation.
 * @param {Object} obj   Source object.
 * @param {string} path  Path (dot notation).
 * @returns {*} Found value or undefined.
 */
const getNestedValue = (obj, path) => {
  return path.split(".").reduce((current, key) => current?.[key], obj);
};

/* -------------------------------------------- */

/**
 * Check if a string is a translation key by testing if it starts with "DAGGERHEART."
 * @param {string} value  The string to test.
 * @returns {boolean}
 */
const isTranslationKey = (value) => {
  return typeof value === "string" && value.trim().startsWith("DAGGERHEART.");
};
