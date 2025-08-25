import { writeFile } from 'fs/promises';

// First of all, this script is completely overkill.
// It will check the entire compendium folder for the various sub-object id based elements and extract them into a files based on their nature.
// The result will be a json file for each sub-object type and re-running the file will allow to see differences with git
// This is outside of the module scope, so it's not packaged with the module delivered in foundry.


//The compandium folder of the foundryborne repository
const url = `https://api.github.com/repos/Foundryborne/daggerheart/contents/src/packs?ref=main`;

//Result structure
const result = {
  effects: {},
  actions: {},
  experiences: {},
  beastformAdvantageOn: {},
  items: {},
  potentialAdversaries: {}
};

// Extract sub object from the Json data node
function exctractDataFrom(data) {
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
    Object.values(data.system.actions).forEach(action => {
      result.actions[action._id] = {
        origin: data.name,
        name: action.name,
        description: action.description
      };
    });
  }

  // Extract adversary experiences, it's a simple object
  if (data.system?.experiences) {
    Object.keys(data.system.experiences).forEach(experienceKey => {
      result.experiences[experienceKey] = {
        name: data.system.experiences[experienceKey].name,
        description: data.system.experiences[experienceKey].description
      };
    });
  }

  // Extract the advantageOn object, it's a simple object with only a value
  if (data.system?.advantageOn) {
    Object.keys(data.system.advantageOn).forEach(advantageKey => {
      result.beastformAdvantageOn[advantageKey] = {
        value: data.system.advantageOn[advantageKey].value
      };
    });
  }

  // Extract the items (of an environment), it's an array
  if (data.items) {
    data.items.forEach(items => {
      var actions = {}
      if (items.system?.actions) {
        Object.values(items.system.actions).forEach(action => {
          actions[action._id] = {
            name: action.name,
            description: action.description
          };
        });
      }
      result.items[items._id] = {
        name: items.name,
        description: items.system.description, // For this object only, the description is in the system while the name is not
        actions: actions
      };
    });
  }

  // Extract the potentialAdversaries (of an environment), it's an object with a label'
  if(data.system?.potentialAdversaries){
    Object.keys(data.system.potentialAdversaries).forEach(potentialAdversariesKey => {
      result.potentialAdversaries[potentialAdversariesKey] = {
        label: data.system.potentialAdversaries[potentialAdversariesKey].label
      };
    });
  }
}

try {
  console.log("Fetching compendium folders from github, this can take a minute or two");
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
        if(file.type === 'dir'){

          const itemFileResponse = await fetch(file.url);
          const itemFiles = await itemFileResponse.json();

          console.log("Parsing : " + file.name);
          for (const itemFile of itemFiles) {

            const itemContentResponse = await fetch(itemFile.download_url);
            const itemContent = await itemContentResponse.text();
            const data = JSON.parse(itemContent);
            //exctractDataFrom(data);
          }

        }else if (file.download_url) {
          const contentResponse = await fetch(file.download_url);
          const content = await contentResponse.text();
          const data = JSON.parse(content);
          //exctractDataFrom(data);
        }
      }
    }
  }

  // Write the result to a file in the scripts repository.
  await writeFile('en-effects.json', JSON.stringify(result.effects, null, 2));
  await writeFile('en-actions.json', JSON.stringify(result.actions, null, 2));
  await writeFile('en-beastformAdvantagesOn.json', JSON.stringify(result.beastformAdvantageOn, null, 2));
  await writeFile('en-experiences.json', JSON.stringify(result.experiences, null, 2));
  await writeFile('en-environmentItems.json', JSON.stringify(result.items, null, 2));
  await writeFile('en-potentialAdversaries.json', JSON.stringify(result.potentialAdversaries, null, 2));
  console.log('All done! Check the files in the scripts folder.');
} catch (error) {
  console.error('Error:', error);
}

