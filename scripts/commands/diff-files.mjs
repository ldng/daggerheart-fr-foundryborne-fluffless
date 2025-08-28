import { readdir, stat, access } from "fs/promises";
import { join, extname, resolve, basename } from "path";
import { constants } from "fs";
import { file, write } from "bun";

/* -------------------------------------------- */
/*  This script search for differences between
/*  VO compendium files and VF files.
/*  This searches for new files or object keys.
/*  If differences are found, this script will
/*  modify VF files.
/* -------------------------------------------- */

/**
 * Path to source compendium.
 * @type {string}
 */
const sourceCompendiumPath = resolve(process.cwd(), "scripts/compendium");

/* -------------------------------------------- */

/**
 * Path to target compendium.
 * @type {string}
 */
const targetCompendiumPath = resolve(process.cwd(), "module/compendium/fr");

/* -------------------------------------------- */

/**
 * Diff VO compendium with VF Compendium.
 * Add new keys to the VF Compendium also delete old keys from VF.
 */
export const diffFiles = async () => {
  console.log("🧠 Detect changes between english and french compendiums...");

  // Check if folder exists
  if (!(await checkDirectoryExists(sourceCompendiumPath)))
    catchAndExit(
      `"${sourceCompendiumPath}" not found. Please generate the compendium files first.`,
    );
  if (!(await checkDirectoryExists(targetCompendiumPath)))
    catchAndExit(`"${targetCompendiumPath}" not found.`);

  // Get the list of JSON files
  const sourceJsonFiles = await getJsonFiles(sourceCompendiumPath);
  if (!sourceJsonFiles.length)
    catchAndExit(
      `No Json files found in folder "${sourceCompendiumPath}". Please generate the compendium files first.`,
    );
  const targetJsonFiles = await getJsonFiles(targetCompendiumPath);

  // Merge files
  try {
    for (const filePath of sourceJsonFiles) {
      const fileName = basename(filePath);
      const match = targetJsonFiles.find((path) => path.endsWith(fileName));

      // Handle missing VF file
      // Just copy the file to the destination
      if (!match) {
        const sourceFile = file(filePath);
        await write(join(targetCompendiumPath, fileName), sourceFile);
        console.log(`➕ File "${fileName}" added.`);
        continue;
      }

      // Handle existing files
      const sourceFile = file(filePath);
      const targetFile = file(match);
      const sourceData = await sourceFile.json();
      const targetData = await targetFile.json();
      const { result, changed } = mergeObjects(sourceData, targetData);
      if (changed) {
        write(match, JSON.stringify(result, null, 2));
        console.log(`🔁 File "${fileName}" changed.`);
      } else console.log(`✅ File "${fileName}" identic.`);
    }
  } catch (error) {
    catchAndExit(error);
  }

  console.log(`✅ All done! Check the files in "${targetCompendiumPath}".`);
};

/* -------------------------------------------- */
/*  Utilities
/* -------------------------------------------- */

/**
 * Check that a folder exists.
 * @param {string} path  Folder path.
 * @returns {Promise<boolean>}
 */
const checkDirectoryExists = async (path) => {
  try {
    await access(path, constants.F_OK);
    const stats = await stat(path);
    if (!stats.isDirectory()) return false;
    return true;
  } catch (_error) {
    return false;
  }
};

/* -------------------------------------------- */

/**
 * Get the JSON file paths in a folder.
 * @param {string} path  Path to a folder where JSON files are located.
 * @returns {Promise<Array>}
 */
const getJsonFiles = async (path) => {
  try {
    // Read the content of the source compendium folder
    const files = await readdir(path);

    // Filter JSON files only
    const jsonFiles = [];
    for (const file of files) {
      const filePath = join(path, file);
      try {
        // Check this is a file and not a folder
        const stats = await stat(filePath);
        if (stats.isFile() && extname(file).toLowerCase() === ".json") {
          jsonFiles.push(filePath);
        }
      } catch (error) {
        catchAndExit(error);
      }
    }
    return jsonFiles;
  } catch (error) {
    catchAndExit(error);
  }
};

/* -------------------------------------------- */

/**
 * Error out with a message.
 * @param {Error | string} error  The error exception or a string.
 */
const catchAndExit = (error) => {
  console.error("❌ Error:", error);
  process.exit(1);
};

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
    // Always retrieve the up to date "mapping" object
    if (key === "mapping") {
      result[key] = source[key];
      if (JSON.stringify(source[key]) !== JSON.stringify(target[key])) changed = true;
      continue;
    }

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
