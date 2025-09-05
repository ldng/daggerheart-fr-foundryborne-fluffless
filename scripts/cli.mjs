import { select, Separator } from "@inquirer/prompts";
import { generateFiles } from "./commands/generate-files.mjs";
import { diffFiles } from "./commands/diff-files.mjs";
import { updateFR } from "./commands/update-fr.mjs";

// Clear terminal
console.clear();

// Welcome message
console.log(`
  ${"-".repeat(50)}
  🌐 GESTIONNAIRE DE TRADUCTIONS
  ${"-".repeat(50)}
  📝 Automatisez vos tâches de traduction facilement
  🚀 Sélectionnez une action ci-dessous :
  ${"-".repeat(50)}
`);

// Available commands
const commands = [
  new Separator(),
  {
    value: "update-fr",
    name: "🔣 Met à jour le fichier de traduction fr.json",
    description:
      "Récupère le fichier de traduction en.json et met à jour le fichier de traduction en.json",
  },
  new Separator(),
  {
    value: "generate-files",
    name: "📁 Générer les fichiers de traduction",
    description: "Récupère les traductions originales (VO) et genère les fichiers FR appropriés",
  },
  {
    value: "diff-files",
    name: "🔄 Chercher et appliquer les nouvelles clefs de traduction",
    description:
      "Compare les traductions originales (VO) avec les traductions existantes et applique les modifications",
  },
  new Separator(),
  {
    value: "exit",
    name: "❌ Quitter",
    description: "Fermer le menu",
  },
  new Separator(),
];

try {
  // Wait for a command to be selected
  const answer = await select({
    message: " Sélectionnez une tâche à exécuter :",
    choices: commands,
    pageSize: 20,
  });

  // Handle exit option
  if (answer === "exit") {
    console.log("👋 Au revoir !");
    process.exit(0);
  }

  // Run the appropriate command
  switch (answer) {
    case "update-fr":
      await updateFR();
      break;
    case "generate-files":
      await generateFiles();
      break;
    case "diff-files":
      await diffFiles();
      break;
  }
} catch (error) {
  // Handle Ctrl+C gracefully
  if (error.name === "ExitPromptError") {
    console.log("👋 Opération annulée");
    process.exit(0);
  } else {
    console.error("❌ Erreur :", error.message);
    process.exit(1);
  }
}
