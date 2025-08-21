import { writeFile } from 'fs/promises';

//The compandium folder of the foundryborne repository
const url = `https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs?ref=main`;

//Result structure
const result = {
  effects: {},
  actions: {},
  experiences: {},
  beastformAdvantageOn: {},
  items: {}
};

try {
  console.log("Fetching compendium folders, this can take a minute or two");
  // Fetch the compendium folders
  const foldersResponse = await fetch(url);
  const folders = await foldersResponse.json();

  // Process each folder
  for (const folder of folders) {
    if (folder.type === 'dir') {
      const filesResponse = await fetch(folder.url);
      const files = await filesResponse.json();
      console.log("Parsing : " + folder.name);
      // Process each file
      for (const file of files) {
        if (file.download_url) {
          const contentResponse = await fetch(file.download_url);
          const content = await contentResponse.text();
          const data = JSON.parse(content);

          // Extract effects, it's an array
          if (data.effects) {
            data.effects.forEach(effect => {
              result.effects[effect._id] = {
                name: effect.name,
                description: effect.description
              };
            });
          }

          // Extract actions, it's an object, with they access key in the _id field
          if (data.system?.actions) {
            const actions = Object.values(data.system.actions);
            actions.forEach(action => {
              result.actions[action._id] = {
                name: action.name,
                description: action.description
              };
            });
          }

          // Extract adversary experiences, it's a simple object
          if (data.system?.experiences) {
            const experiencesKeys = Object.keys(data.system.experiences);
            experiencesKeys.forEach(experienceKey => {
              result.experiences[experienceKey] = {
                name: data.system.experiences[experienceKey].name,
                description: data.system.experiences[experienceKey].description
              };
            });
          }

          // Extract the advantageOn object, it's a simple object with only a value
          if (data.system?.advantageOn) {
            const advantageKeys = Object.keys(data.system.advantageOn);
            advantageKeys.forEach(advantageKey => {
              result.beastformAdvantageOn[advantageKey] = {
                value: data.system.advantageOn[advantageKey].value
              };
            });
          }

          // Extract the items (of an environment), it's an array
          if (data.items){
            data.items.forEach(items => {
              result.items[items._id] = {
                name: items.name,
                description: items.description
              };
            });
          }
        }
      }
    }
  }

  // Write the result to a file in the scripts repository.
  // You need to make a diff with the object in scripts/ TODO
  await writeFile('en-effects.json', JSON.stringify(result.effects, null, 2));
  await writeFile('en-actions.json', JSON.stringify(result.actions, null, 2));
  await writeFile('en-beastformAdvantagesOn.json', JSON.stringify(result.beastformAdvantageOn, null, 2));
  await writeFile('en-experiences.json', JSON.stringify(result.experiences, null, 2));
  await writeFile('en-environmentItems.json', JSON.stringify(result.items, null, 2));
  console.log('All done! Check the files in the scripts folder.');
} catch (error) {
  console.error('Error:', error);
}
