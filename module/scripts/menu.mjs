import { MODULE_ID, JOURNAL_MISE_A_JOUR } from "./constants.mjs";
import { proposerMiseAJour } from "./mise-a-jour.mjs";

/**
 * Section « Traduction française » en bas de l'onglet Menu Daggerheart (MJ uniquement),
 * sur le modèle des autres sections du menu (grille à deux colonnes).
 * @param {foundry.applications.api.ApplicationV2} _app
 * @param {HTMLElement} element
 */
export const addMenuButton = (_app, element) => {
  if (!game.user.isGM || element.querySelector(".dhfr-actor-update")) return;
  const fieldset = document.createElement("fieldset");
  fieldset.className = "dhfr-actor-update";
  fieldset.innerHTML = `
    <legend>Traduction française</legend>
    <div class="menu-options-container">
      <div class="menu-options-inner-container">
        <button type="button" data-dhfr="update"><i class="fa-solid fa-language"></i> Mettre à jour le monde</button>
        <button type="button" data-dhfr="log"><i class="fa-solid fa-book"></i> Journal des mises à jour</button>
      </div>
    </div>`;
  fieldset.querySelector("[data-dhfr='update']").addEventListener("click", () => proposerMiseAJour(MODULE_ID));
  fieldset.querySelector("[data-dhfr='log']").addEventListener("click", () => {
    const journal = game.journal.getName(JOURNAL_MISE_A_JOUR);
    if (journal) journal.sheet.render(true);
    else ui.notifications.info("Aucune mise à jour n’a encore été faite dans ce monde.");
  });
  // la partie « main » est la racine du gabarit : la section se place après tout le reste
  const root = element.querySelector("[data-application-part='main']") ?? element.querySelector(".window-content") ?? element;
  root.append(fieldset);
};
