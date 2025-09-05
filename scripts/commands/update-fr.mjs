import { file, write } from "bun";
import { resolve } from "path";

/* -------------------------------------------- */
/*  This script fetch and updates the VF system
/*  translation file with the VO one.
/* -------------------------------------------- */

/**
 * Source translation file.
 * @type {string}
 */
const sourceTranslationUrl =
  "https://raw.githubusercontent.com/Foundryborne/daggerheart/main/lang/en.json";

/* -------------------------------------------- */

/**
 * Path to target translation file.
 * @type {string}
 */
const targetTranslationPath = resolve(process.cwd(), "module/lang/fr.json");

/* -------------------------------------------- */

/**
 * Parse remote translation file and update VF file.
 */
export const updateFR = async () => {
  // Clear terminal
  console.clear();

  try {
    console.log("🧠 Fetching translation file from Github, this can take a few seconds...");

    // Fetch the source translation file
    const sourceFileResponse = await fetch(sourceTranslationUrl, {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" },
    });
    const sourceData = await sourceFileResponse.json();

    // Fetch the target translation file (assuming it exists)
    const targetFileResponse = file(targetTranslationPath);
    const targetData = await targetFileResponse.json();

    // Merge files
    const { result, changed } = mergeObjects(sourceData, targetData);
    if (changed) {
      write(targetTranslationPath, JSON.stringify(result, null, 2));
      console.log(`🔁 File "module/lang/fr.json" changed.`);
    } else console.log(`✅ File "module/lang/fr.json" identic.`);
  } catch (error) {
    console.error("❌ Error:", error);
  }

  console.log(`✅ All done! Check the file "module/lang/fr.json".`);
};

/* -------------------------------------------- */
/*  Utilities
/* -------------------------------------------- */

/**
 * Recursively merge source into target while keeping target primitive/array.
 * Also returns a flag indicating if the result differs from target.
 * @param {Object} source  Source object.
 * @param {Object} target  Target object.
 * @returns {{ result: Object; changed: boolean }}
 */
function mergeObjects(source, target) {
  let changed = false;
  const result = {};

  for (const key in source) {
    if (!Object.hasOwn(target, key)) {
      // Key is missing in target, add it
      result[key] = source[key];
      changed = true;
    } else if (source[key]?.constructor === Object && target[key]?.constructor === Object) {
      // Both are objects, merge recursively
      const { result: mergedResult, changed: changedResult } = mergeObjects(
        source[key],
        target[key],
      );
      result[key] = mergedResult;
      if (changedResult) changed = true;
    } else if (source[key]?.constructor === Object && target[key]?.constructor !== Object) {
      // Replace target primitive with source object
      result[key] = source[key];
      changed = true;
    } else {
      // Keep target value
      result[key] = target[key];
    }
  }

  // Check for keys in target but missing in source (deletion)
  for (const key in target) {
    if (!Object.hasOwn(source, key)) changed = true;
  }

  return { result, changed };
}
