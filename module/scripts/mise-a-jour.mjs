/**
 * Mise à jour des documents du monde après une nouvelle version d'un module de traduction Babele.
 *
 * Babele ne traduit que les compendiums : un objet, un acteur ou un journal importé dans un monde garde le texte
 * qu'il avait ce jour-là. Ce script met à jour ces documents, sans rien écraser de ce que la table a modifié :
 *  - le fichier empreintes.json du module donne, pour chaque texte traduit d'un document de compendium (son
 *    « chemin »), les empreintes de toutes les valeurs que ce texte a pu avoir dans un monde : l'anglais d'origine et
 *    chaque version publiée de la traduction ;
 *  - un texte du monde dont l'empreinte est connue n'a pas été modifié : il prend la traduction actuelle ;
 *  - un texte dont l'empreinte est inconnue a été modifié dans le monde : il n'est pas touché et figure dans le bilan,
 *    où l'on peut cocher ce que l'on veut remplacer quand même.
 * Un document du monde est relié à sa source par sa référence de compendium (_stats.compendiumSource), par son
 * identifiant s'il vient d'une aventure, ou, pour un objet sans référence (objets des personnages prétirés), par son
 * nom anglais d'origine que Babele garde dans flags.babele.originalName.
 * Seuls les textes changent : dans une liste (traits, améliorations…), les autres champs de chaque élément restent.
 *
 * Utilisation, dans le script principal du module :
 *   import { registerMiseAJour } from "./scripts/mise-a-jour.mjs";
 *   registerMiseAJour("identifiant-du-module");
 * Option : registerMiseAJour(id, { journal: "Nom du journal" }) consigne chaque mise à jour dans un journal du monde.
 * Le même fichier sert à tous les modules de traduction : il ne dépend que de l'identifiant et de empreintes.json.
 */

/* -------------------------------------------- */
/*  Empreintes : identiques à empreintes.mjs     */
/* -------------------------------------------- */

function cyrb53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

function stable(v) {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(",")}}`;
  return JSON.stringify(v ?? null);
}

// Forme canonique d'un texte avant empreinte : Foundry réécrit le HTML d'un document importé dans un monde (analyse
// puis resérialisation par le navigateur : « <img … /> » → « <img …> », entités → caractères, guillemets simples →
// doubles, commentaires retirés). Ces écarts sans effet pour le lecteur sont gommés ici, à l'identique dans
// empreintes.mjs (Node) et mise-a-jour.mjs (Foundry), sans DOM.
const ENTITES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", thinsp: "\u2009", ensp: "\u2002", emsp: "\u2003",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", laquo: "«", raquo: "»", hellip: "…", mdash: "—", ndash: "–",
  times: "×", deg: "°", middot: "·", bull: "•", copy: "©", reg: "®", euro: "€", oelig: "œ", OElig: "Œ", aelig: "æ",
  eacute: "é", egrave: "è", ecirc: "ê", euml: "ë", agrave: "à", acirc: "â", auml: "ä", ccedil: "ç", icirc: "î",
  iuml: "ï", ocirc: "ô", ouml: "ö", ugrave: "ù", ucirc: "û", uuml: "ü", Eacute: "É", Egrave: "È", Ecirc: "Ê",
  Agrave: "À", Acirc: "Â", Ccedil: "Ç", Icirc: "Î", Ocirc: "Ô", Ucirc: "Û", shy: "\u00ad", rarr: "→", larr: "←",
  uarr: "↑", darr: "↓", harr: "↔", minus: "−", plusmn: "±", le: "≤", ge: "≥", ne: "≠", frac12: "½", frac14: "¼",
  frac34: "¾", sup2: "²", sup3: "³", para: "¶", sect: "§", dagger: "†", trade: "™", iexcl: "¡", iquest: "¿",
};
function canon(s) {
  return s
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] === "#"
      ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
      : (ENTITES[e] ?? m)))
    .replace(/<([a-z][\w-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>/gi, (m, balise, attributs) =>
      `<${balise.toLowerCase()}${attributs.replace(/\s+([^\s=>/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g,
        (a, nom, v) => ` ${nom.toLowerCase()}="${v === undefined ? "" : v.replace(/^["']|["']$/g, "")}"`)}>`)
    .replace(/<\/([a-z][\w-]*)\s*>/gi, (m, balise) => `</${balise.toLowerCase()}>`)
    .replace(/\s+/g, " ")
    .trim();
}

function empreinte(valeur) {
  return cyrb53(typeof valeur === "string" ? canon(valeur) : stable(valeur));
}

/** Empreinte connue d'un chemin : une valeur que ce texte a pu avoir dans un monde (« =… » : forme actuelle). */
const connue = (liste, hm) => Boolean(liste) && (liste.includes(hm) || liste.includes(`=${hm}`));

/**
 * Le texte du monde (empreinte hm) est-il déjà la valeur neuve ? Telle quelle, ou telle que le serveur de Foundry l'a
 * enregistrée : il répare le HTML mal formé d'une traduction (empreintes.mjs donne cette forme, marquée « = »).
 */
const aJour = (neuve, hm, liste) => empreinte(neuve) === hm || Boolean(liste?.includes(`=${hm}`));

/* -------------------------------------------- */
/*  Chemins                                      */
/* -------------------------------------------- */

// Un chemin désigne un texte dans les données d'un document : « system.description », « system.powertags.3.name »
// (élément de liste par position), « items.@<id>.system.description » (document incorporé par son identifiant).
function segments(chemin) {
  return chemin.split(".");
}

function lire(donnees, chemin) {
  let v = donnees;
  for (const s of segments(chemin)) {
    if (v == null) return undefined;
    if (s.startsWith("@")) v = Array.isArray(v) ? v.find((e) => e?._id === s.slice(1)) : undefined;
    else v = v[s];
  }
  return v;
}

/** Les données mises à jour d'un document : chaque texte est remplacé à son chemin, sur une copie. */
function remplacer(donnees, chemin, valeur) {
  const segs = segments(chemin);
  let v = donnees;
  for (let i = 0; i < segs.length - 1; i++) {
    const s = segs[i];
    v = s.startsWith("@") ? v.find((e) => e?._id === s.slice(1)) : v[s];
    if (v == null) return false;
  }
  v[segs.at(-1)] = valeur;
  return true;
}

/* -------------------------------------------- */
/*  Comparaison                                  */
/* -------------------------------------------- */

// Les éléments d'une liste (traits, améliorations…) n'ont pas d'identifiant : leur chemin donne leur position. Si la
// table a supprimé, ajouté ou déplacé un élément, les positions ne correspondent plus ; chaque texte du monde est donc
// retrouvé par son empreinte parmi tous les éléments de la même liste.
const motif = (chemin) => chemin.replace(/\.\d+(?=\.|$)/g, ".#");

/** Chemins réels des données qui correspondent à un motif (« # » = n'importe quelle position dans une liste). */
function developper(donnees, motifChemin) {
  let chemins = [[donnees, ""]];
  for (const s of segments(motifChemin)) {
    const suivants = [];
    for (const [v, c] of chemins) {
      if (v == null) continue;
      const prefixe = c ? `${c}.` : "";
      if (s === "#") {
        if (Array.isArray(v)) v.forEach((e, i) => suivants.push([e, `${prefixe}${i}`]));
      } else if (s.startsWith("@")) {
        if (Array.isArray(v)) { const e = v.find((x) => x?._id === s.slice(1)); if (e) suivants.push([e, `${prefixe}${s}`]); }
      } else if (v[s] !== undefined) suivants.push([v[s], `${prefixe}${s}`]);
    }
    chemins = suivants;
  }
  return chemins.filter(([v]) => v !== undefined).map(([, c]) => c);
}

/** Les listes qui mènent à ce chemin ont-elles le même nombre d'éléments dans le monde et dans la traduction ? */
function memesLongueurs(neuf, monde, chemin) {
  const segs = segments(chemin);
  for (let i = 0; i < segs.length; i++) {
    if (!/^\d+$/.test(segs[i])) continue;
    const parent = segs.slice(0, i).join(".");
    if ((lire(neuf, parent)?.length ?? -1) !== (lire(monde, parent)?.length ?? -2)) return false;
  }
  return true;
}

/** Changements d'un document du monde par rapport à la traduction actuelle de sa source. */
function comparer(chemins, neuf, monde, doc, auto, conflits) {
  const groupes = new Map();
  for (const chemin of Object.keys(chemins)) {
    const m = motif(chemin);
    if (!groupes.has(m)) groupes.set(m, []);
    groupes.get(m).push(chemin);
  }
  for (const [m, membres] of groupes) {
    if (m === membres[0] && membres.length === 1) {
      // texte hors liste
      const vn = lire(neuf, m), vm = lire(monde, m);
      if (vn === undefined || vm === undefined) continue;
      const hm = empreinte(vm);
      if (aJour(vn, hm, chemins[m])) continue;
      (connue(chemins[m], hm) ? auto : conflits).push({ doc, chemin: m, valeur: vn });
      continue;
    }
    let deplace = false;
    const inconnus = [];
    for (const w of developper(monde, m)) {
      const vm = lire(monde, w), hm = empreinte(vm);
      // d'abord à sa position, sinon à une autre position de la même liste
      const source = connue(chemins[w], hm) ? w : membres.find((c) => connue(chemins[c], hm));
      if (source) {
        if (source !== w) deplace = true;
        const vn = lire(neuf, source);
        if (vn !== undefined && !aJour(vn, hm, chemins[source])) auto.push({ doc, chemin: w, valeur: vn });
      } else if (chemins[w]) inconnus.push([w, hm]);
    }
    // Texte modifié dans le monde : proposé seulement si la liste a gardé sa forme. Si des éléments ont changé de
    // place ou si le nombre d'éléments diffère, la table a retouché la liste : ses textes inconnus sont les siens.
    if (deplace) continue;
    for (const [w, hm] of inconnus) {
      const vn = lire(neuf, w);
      if (vn === undefined || aJour(vn, hm, chemins[w])) continue;
      if (memesLongueurs(neuf, monde, w)) conflits.push({ doc, chemin: w, valeur: vn });
    }
  }
}

/* -------------------------------------------- */
/*  Liens entre le monde et les compendiums      */
/* -------------------------------------------- */

// Champ d'une aventure qui contient les documents de chaque type
const CHAMPS_AVENTURE = { JournalEntry: "journal", Scene: "scenes", Actor: "actors", Item: "items", RollTable: "tables", Macro: "macros", Cards: "cards", Playlist: "playlists" };

/** « paquet.compendium|id » de la référence de compendium d'un document, ou null. */
function referenceDe(doc) {
  const uuid = doc._stats?.compendiumSource ?? doc.flags?.core?.sourceId;
  const m = typeof uuid === "string" && uuid.match(/^Compendium\.([^.]+)\.([^.]+)\.\w+\.([^.]+)$/);
  return m ? `${m[1]}.${m[2]}|${m[3]}` : null;
}

/**
 * Sources suivies par empreintes.json, et documents du monde qui en viennent.
 * Rend [{ doc, source }] où source = { chemins, charger() } (charger rend les données traduites actuelles).
 */
async function relier(empreintes) {
  const parReference = new Map(), parAventure = new Map(), parNom = new Map();
  for (const [packId, contenu] of Object.entries(empreintes.packs ?? {})) {
    const pack = game.packs.get(packId);
    if (!pack) continue;
    if (pack.documentName === "Adventure") {
      // une aventure regroupe des documents de plusieurs types : { JournalEntry: { id: {chemin: [empreintes]} } }
      let documents = null;
      const chargerAventure = async () => (documents ??= (await pack.getDocuments()));
      for (const [type, docs] of Object.entries(contenu)) {
        for (const [id, chemins] of Object.entries(docs)) {
          parAventure.set(`${type}|${id}`, {
            chemins,
            charger: async () => {
              for (const aventure of await chargerAventure()) {
                const d = [...(aventure[CHAMPS_AVENTURE[type]] ?? [])].find((x) => (x.id ?? x._id) === id);
                if (d) return d.toObject?.() ?? d;
              }
              return null;
            },
          });
        }
      }
      continue;
    }
    for (const [id, chemins] of Object.entries(contenu)) {
      parReference.set(`${packId}|${id}`, { chemins, charger: async () => (await pack.getDocument(id))?.toObject() ?? null });
    }
    // objets sans référence : retrouvés par leur nom anglais (ou leur nom) et leur type
    if (pack.documentName === "Item") {
      const index = await pack.getIndex({ fields: ["type", "flags.babele.originalName"] });
      for (const entree of index) {
        const source = parReference.get(`${packId}|${entree._id}`);
        if (!source) continue;
        for (const nom of [entree.flags?.babele?.originalName, entree.name]) {
          const cle = `${entree.type}|${nom}`;
          if (nom && !parNom.has(cle)) parNom.set(cle, source);
        }
      }
    }
  }

  const liens = [];
  const visiter = (doc, { incorpore = false, sourceParent = null, referenceParent = null } = {}) => {
    const reference = referenceDe(doc);
    let source = reference && parReference.get(reference);
    // document d'une aventure (même identifiant), même s'il garde la référence d'un compendium non suivi : les acteurs
    // du Character Pack pointent vers un compendium « character-pack » qui n'existe plus, remplacé par une aventure
    if (!source && !incorpore) source = parAventure.get(`${doc.documentName}|${doc.id}`);
    if (!source && !reference && !sourceParent && doc.documentName === "Item") {
      const original = doc.flags?.babele?.originalName;
      source = (original && parNom.get(`${doc.type}|${original}`)) ?? parNom.get(`${doc.type}|${doc.name}`);
    }
    if (source) liens.push({ doc, source, sourceParent, referenceParent });
    return source;
  };
  for (const collection of game.collections) {
    if (!(collection.documentName in CHAMPS_AVENTURE)) continue;
    for (const doc of collection) {
      const source = visiter(doc);
      // Objets portés par un acteur venu d'un compendium (ou d'une aventure) : ils appartiennent à cet acteur, suivi par
      // ses propres chemins (« items.@id… ») quand il est traduit ici, et ne sont pas comparés au document dont ils
      // gardent la référence (le livret vierge du système pour le livret rempli d'un personnage prétiré) ; voir analyser
      if (doc.documentName === "Actor") {
        const referenceParent = referenceDe(doc) ? (doc._stats?.compendiumSource ?? doc.flags?.core?.sourceId) : null;
        for (const objet of doc.items) visiter(objet, { incorpore: true, sourceParent: source || null, referenceParent });
      }
    }
  }
  return liens;
}

async function analyser(moduleId) {
  const reponse = await fetch(`modules/${moduleId}/empreintes.json`);
  if (!reponse.ok) return null;
  const empreintes = await reponse.json();
  const auto = [], conflits = [];
  const cache = new Map();
  const charger = async (source) => {
    if (!cache.has(source)) cache.set(source, await source.charger());
    return cache.get(source);
  };
  // identifiants des objets de l'acteur d'origine d'un acteur du monde (null si cet acteur est introuvable)
  const objetsOrigine = new Map();
  const objetsDuParent = async (sourceParent, referenceParent) => {
    const cle = sourceParent ?? referenceParent;
    if (!objetsOrigine.has(cle)) {
      let ids = null;
      if (sourceParent) {
        const parent = await charger(sourceParent);
        if (parent) ids = new Set((parent.items ?? []).map((i) => i._id));
      } else {
        // acteur d'un compendium qui n'est pas traduit par ce module (autre module, autre livre)
        const parent = await fromUuid(referenceParent).catch(() => null);
        if (parent?.items) ids = new Set(parent.items.map((i) => i.id));
      }
      objetsOrigine.set(cle, ids);
    }
    return objetsOrigine.get(cle);
  };
  for (const { doc, source, sourceParent, referenceParent } of await relier(empreintes)) {
    if (sourceParent || referenceParent) {
      // objet venu avec son acteur (même identifiant), ou acteur d'origine introuvable : l'acteur s'en charge ; seul un
      // objet ajouté ensuite à l'acteur (absent de l'acteur d'origine) est comparé à sa propre référence
      const ids = await objetsDuParent(sourceParent, referenceParent);
      if (!ids || ids.has(doc.id)) continue;
    }
    const neuf = await charger(source);
    if (neuf) comparer(source.chemins, neuf, doc.toObject(), doc, auto, conflits);
  }
  return { auto, conflits };
}

/* -------------------------------------------- */
/*  Application                                  */
/* -------------------------------------------- */

const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const objetSimple = (v) => v && typeof v === "object" && !Array.isArray(v);

/** Données de mise à jour minimales : chemins pointés des seules valeurs changées (une liste est envoyée entière). */
function differences(avant, apres, prefixe, maj) {
  for (const [cle, valeur] of Object.entries(apres)) {
    const chemin = prefixe ? `${prefixe}.${cle}` : cle;
    if (egal(avant?.[cle], valeur)) continue;
    if (objetSimple(valeur) && objetSimple(avant?.[cle])) differences(avant[cle], valeur, chemin, maj);
    else maj[chemin] = valeur;
  }
  return maj;
}

/** Enregistre un document modifié, et ses documents incorporés (objets, pages, effets…) chacun par lui-même. */
async function enregistrer(doc, avant, apres) {
  const incorpores = doc.constructor.metadata?.embedded ?? {};
  const champs = {};
  for (const [cle, valeur] of Object.entries(apres)) {
    if (egal(avant[cle], valeur)) continue;
    const nom = Object.keys(incorpores).find((n) => incorpores[n] === cle);
    if (!nom) { champs[cle] = valeur; continue; }
    const anciens = new Map((avant[cle] ?? []).map((e) => [e._id, e]));
    for (const e of valeur ?? []) {
      const a = anciens.get(e._id);
      if (!a || egal(a, e)) continue;
      const enfant = doc.getEmbeddedDocument(nom, e._id);
      if (enfant) await enregistrer(enfant, a, e);
    }
  }
  const maj = differences(avant, champs, "", {});
  if (Object.keys(maj).length) await doc.update(maj);
}

async function appliquer(changements) {
  // Regroupés par document : une seule mise à jour par document, sur une copie complète de ses données (les listes
  // gardent ainsi l'état de leurs éléments : trait épuisé, amélioration cochée…).
  const parDoc = new Map();
  for (const c of changements) {
    if (!parDoc.has(c.doc.uuid)) parDoc.set(c.doc.uuid, { doc: c.doc, donnees: c.doc.toObject(), chemins: [] });
    const e = parDoc.get(c.doc.uuid);
    if (remplacer(e.donnees, c.chemin, c.valeur)) e.chemins.push(c.chemin);
  }
  const faits = [];
  for (const { doc, donnees, chemins } of parDoc.values()) {
    try {
      await enregistrer(doc, doc.toObject(), donnees);
      faits.push({ doc, chemins });
    } catch (err) {
      console.error(`Mise à jour de « ${doc.name} » impossible`, err);
    }
  }
  return faits;
}

/* -------------------------------------------- */
/*  Fenêtre et journal                           */
/* -------------------------------------------- */

function echapper(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const libelleType = (doc) => game.i18n.localize(doc.constructor.metadata?.label ?? doc.documentName);
// Libellé français d'un chemin de données (champs courants des systèmes traduits ; sinon le chemin lui-même)
const LIBELLES = [
  [/^name$/, () => "nom"], [/^description$/, () => "description"], [/^shortDescription$/, () => "description courte"],
  [/^quest$/, () => "quête"], [/^story$/, () => "histoire"], [/^biography$/, () => "biographie"], [/^notes$/, () => "notes"],
  [/^(power|weakness)tag(\d+)\.question$/, (m) => `question du trait ${m[1] === "power" ? "d’atout" : "de contrainte"} ${m[2]}`],
  [/^(power|weakness)tag(\d+)\.name$/, (m) => `trait ${m[1] === "power" ? "d’atout" : "de contrainte"} ${m[2]}`],
  [/^(power|weakness)tags\.(\d+)\.name$/, (m) => `trait ${m[1] === "power" ? "d’atout" : "de contrainte"} ${Number(m[2]) + 1}`],
  [/^specialImprovements\.(\d+)\.(name|description)$/, (m) => `amélioration spéciale ${Number(m[1]) + 1} (${m[2] === "name" ? "nom" : "description"})`],
  [/^list\.(\d+)$/, (m) => `conséquence ${Number(m[1]) + 1}`],
  [/^threatsAndConsequences\.(\d+)\.(\w+)/, (m) => `menace ${Number(m[1]) + 1}`],
  [/^floatingTagsAndStatuses\.(\d+)\.name$/, (m) => `trait ou statut ${Number(m[1]) + 1}`],
  [/^text\.content$/, () => "texte"], [/^description$/, () => "description"],
];
const libelleChemin = (chemin) => {
  const court = chemin.replace(/^(items|pages|results)\.@\w+\./, "").replace(/\.@\w+/g, "").replace(/^system\./, "");
  for (const [motif, libelle] of LIBELLES) {
    const m = court.match(motif);
    if (m) return libelle(m);
  }
  return court;
};

/** Changements regroupés par document (une ligne par document dans la fenêtre), triés par type puis par nom. */
function parDocument(changements) {
  const m = new Map();
  for (const c of changements) {
    if (!m.has(c.doc.uuid)) m.set(c.doc.uuid, { doc: c.doc, changements: [] });
    m.get(c.doc.uuid).changements.push(c);
  }
  const nom = (d) => `${d.parent?.name ?? ""} ${d.name ?? ""}`;
  return [...m.values()].sort((a, b) => libelleType(a.doc).localeCompare(libelleType(b.doc), "fr")
    || nom(a.doc).localeCompare(nom(b.doc), "fr"));
}

/** Ligne d'un document : case à cocher, type et nom, champs concernés en petit. */
function ligneDocument({ doc, changements }, valeur, coche) {
  const ou = doc.parent ? ` <span class="maj-parent">(${echapper(doc.parent.name)})</span>` : "";
  const champs = [...new Set(changements.map((c) => libelleChemin(c.chemin)))];
  const resume = champs.length > 4 ? `${champs.slice(0, 4).join(", ")}… (${champs.length} textes)` : champs.join(", ");
  return `<label class="maj-ligne"><input type="checkbox" data-doc value="${valeur}"${coche ? " checked" : ""}>`
    + `<span class="maj-nom">${echapper(libelleType(doc))} « ${echapper(doc.name)} »${ou}</span>`
    + `<span class="maj-champs">${echapper(resume)}</span></label>`;
}

/** Section repliable : résumé avec compteur, case « tout sélectionner », lignes. */
function section(cle, titre, aide, docs, coche) {
  return `<details class="maj-section" data-section="${cle}"><summary>${titre} <span class="maj-compte" data-compte></span></summary>`
    + (aide ? `<p class="hint">${aide}</p>` : "")
    + `<label class="maj-ligne maj-tout"><input type="checkbox" data-tout${coche ? " checked" : ""}> Tout sélectionner</label>`
    + `<div class="maj-lignes">${docs.map((d, i) => ligneDocument(d, `${cle}${i}`, coche)).join("")}</div></details>`;
}

const STYLE_FENETRE = `<style>
.maj-traduction .maj-resume { font-size: var(--font-size-16, 16px); margin: 0.2em 0 0.4em; }
.maj-traduction .maj-section { margin: 0.5em 0; padding: 0.3em 0.5em; border: 1px solid var(--color-border, #7a797188); border-radius: 4px; }
.maj-traduction summary { cursor: pointer; font-weight: bold; }
.maj-traduction .maj-compte { font-weight: normal; opacity: 0.75; }
.maj-traduction .maj-lignes { max-height: 16em; overflow-y: auto; margin-top: 0.2em; }
.maj-traduction .maj-ligne { display: flex; gap: 0.5em; align-items: baseline; padding: 0.1em 0; }
.maj-traduction .maj-ligne input { flex: none; margin: 0; }
.maj-traduction .maj-tout { font-style: italic; border-bottom: 1px solid var(--color-border, #7a797144); margin-top: 0.3em; }
.maj-traduction .maj-champs, .maj-traduction .maj-parent { font-size: var(--font-size-12, 12px); opacity: 0.7; }
.maj-traduction .maj-champs { margin-left: auto; text-align: right; }
</style>`;

/** Cases « tout sélectionner » et compteurs de la fenêtre. */
function brancherFenetre(racine) {
  if (!racine || racine.dataset.majBranche) return;
  racine.dataset.majBranche = "1";
  const actualiser = () => {
    for (const sec of racine.querySelectorAll("[data-section]")) {
      const cases = [...sec.querySelectorAll("input[data-doc]")];
      const n = cases.filter((c) => c.checked).length;
      const tout = sec.querySelector("input[data-tout]");
      tout.checked = n === cases.length;
      tout.indeterminate = n > 0 && n < cases.length;
      sec.querySelector("[data-compte]").textContent = `(${n} sur ${cases.length} sélectionné${cases.length > 1 ? "s" : ""})`;
    }
  };
  racine.addEventListener("change", (event) => {
    if (event.target.matches("input[data-tout]")) {
      for (const c of event.target.closest("[data-section]").querySelectorAll("input[data-doc]")) c.checked = event.target.checked;
    }
    actualiser();
  });
  actualiser();
}

/** Ajoute au journal du monde (créé au besoin) une page qui décrit la mise à jour. */
async function consigner(nomJournal, version, faits) {
  const date = new Date().toLocaleString("fr-FR");
  let html = `<p>Mise à jour de la traduction ${echapper(version)} du ${echapper(date)} : ${faits.length} document(s) modifié(s).</p><ul>`;
  for (const { doc, chemins } of faits) {
    const ou = doc.parent ? ` (${echapper(doc.parent.name)})` : "";
    html += `<li><strong>${echapper(doc.name)}</strong>${ou} : ${[...new Set(chemins.map(libelleChemin))].map(echapper).join(", ")}</li>`;
  }
  html += "</ul>";
  const page = { name: `${version} – ${date}`, type: "text", text: { content: html } };
  try {
    const journal = game.journal.getName(nomJournal);
    if (journal) await journal.createEmbeddedDocuments("JournalEntryPage", [page]);
    else await JournalEntry.create({ name: nomJournal, pages: [page] });
  } catch (err) {
    console.error(`Écriture du journal « ${nomJournal} » impossible`, err);
  }
}

const options = new Map();

/** Analyse le monde et propose la mise à jour (fenêtre). Peut être appelée par un bouton du module. */
export async function proposerMiseAJour(moduleId, { demarrage = false } = {}) {
  const titre = game.modules.get(moduleId)?.title ?? moduleId;
  // Version donnée par Foundry (celle de empreintes.json peut être un repère rempli à la publication)
  const version = game.modules.get(moduleId)?.version ?? "";
  const resultat = await analyser(moduleId);
  if (!resultat) {
    if (!demarrage) ui.notifications.warn(`${titre} : ce module ne fournit pas d'empreintes de mise à jour.`);
    return;
  }
  const { auto, conflits } = resultat;
  if (!auto.length && !conflits.length) {
    await game.settings.set(moduleId, "versionMiseAJour", version);
    if (!demarrage) ui.notifications.info(`${titre} : les documents du monde sont à jour.`);
    return;
  }
  const docsAuto = parDocument(auto), docsModifies = parDocument(conflits);
  // Au démarrage, des textes modifiés par la table sans rien d'autre à mettre à jour : pas de fenêtre, un simple rappel
  if (demarrage && !docsAuto.length) {
    await game.settings.set(moduleId, "versionMiseAJour", version);
    ui.notifications.info(`${titre} : ${docsModifies.length} document(s) que vous avez modifié(s) gardent votre texte. Pour les voir : Configurer les paramètres, section de ce module, « Mise à jour du monde ».`);
    return;
  }
  const n = docsAuto.length;
  let content = `${STYLE_FENETRE}<div class="maj-traduction">`;
  content += n
    ? `<p class="maj-resume"><strong>${n} mise${n > 1 ? "s" : ""} à jour</strong> à appliquer à votre monde${version ? ` (traduction ${echapper(version)})` : ""}.</p>`
      + `<p class="hint">Vos propres modifications ne sont pas touchées.</p>`
      + section("a", "Voir le détail", "", docsAuto, true)
    : `<p class="maj-resume">Aucune mise à jour automatique à appliquer.</p>`;
  if (docsModifies.length) {
    const m = docsModifies.length;
    content += section("c", `${m} document${m > 1 ? "s" : ""} que vous avez modifié${m > 1 ? "s" : ""} : conservé${m > 1 ? "s" : ""}`,
      "Cochez ceux qui doivent quand même prendre la nouvelle traduction (vos changements y seront remplacés).", docsModifies, false);
  }
  content += "</div>";
  const choix = await foundry.applications.api.DialogV2.wait({
    window: { title: `${titre} : mise à jour du monde`, icon: "fa-solid fa-language" },
    position: { width: 540 },
    content,
    render: (event, dialog) => brancherFenetre(dialog.element),
    buttons: [
      { action: "ok", label: "Appliquer", icon: "fa-solid fa-check", default: true,
        callback: (event, button) => [...button.form.querySelectorAll("input[data-doc]:checked")].map((i) => i.value) },
      { action: "later", label: "Plus tard", icon: "fa-solid fa-clock" },
      { action: "ignore", label: "Ignorer cette version", icon: "fa-solid fa-forward" },
    ],
    rejectClose: false,
  });
  if (choix === "ignore") {
    await game.settings.set(moduleId, "versionMiseAJour", version);
    ui.notifications.info(`${titre} : mise à jour ignorée pour cette version (toujours disponible dans Configurer les paramètres, section de ce module, « Mise à jour du monde »).`);
    return;
  }
  if (!Array.isArray(choix)) return;
  const choisis = choix.flatMap((v) => (v[0] === "a" ? docsAuto : docsModifies)[Number(v.slice(1))]?.changements ?? []);
  const faits = await appliquer(choisis);
  await game.settings.set(moduleId, "versionMiseAJour", version);
  const journal = options.get(moduleId)?.journal;
  if (journal && faits.length) await consigner(journal, version, faits);
  for (const { doc } of faits) if ((doc.parent ?? doc).sheet?.rendered) (doc.parent ?? doc).sheet.render();
  ui.notifications.info(`${titre} : ${faits.length} document(s) du monde mis à jour${journal ? `, détail dans le journal « ${journal} »` : ""}.`);
}

/* -------------------------------------------- */
/*  Enregistrement                               */
/* -------------------------------------------- */

export function registerMiseAJour(moduleId, { journal = null } = {}) {
  options.set(moduleId, { journal });
  class MenuMiseAJour extends foundry.applications.api.ApplicationV2 {
    async render() {
      await proposerMiseAJour(moduleId);
      return this;
    }
  }
  Hooks.once("init", () => {
    game.settings.register(moduleId, "versionMiseAJour", { scope: "world", config: false, type: String, default: "" });
    game.settings.register(moduleId, "proposerMiseAJour", {
      name: "Proposer la mise à jour du monde",
      hint: "À chaque nouvelle version de la traduction, propose de mettre à jour les documents du monde qui viennent de ses compendiums, sans remplacer ce que vous avez modifié.",
      scope: "world", config: true, type: Boolean, default: true,
    });
    game.settings.registerMenu(moduleId, "miseAJour", {
      name: "Mise à jour du monde",
      label: "Mettre à jour les documents",
      hint: "Met à jour les objets, acteurs et journaux du monde venus des compendiums traduits, sans remplacer ce que vous avez modifié.",
      icon: "fa-solid fa-rotate",
      type: MenuMiseAJour,
      restricted: true,
    });
  });
  // Au démarrage, une fois les traductions de Babele chargées (la comparaison se fait avec les compendiums traduits)
  Hooks.once("babele.ready", () => {
    if (!game.user.isGM || (game.users.activeGM && !game.users.activeGM.isSelf)) return;
    if (!game.settings.get(moduleId, "proposerMiseAJour")) return;
    const version = game.modules.get(moduleId)?.version ?? "";
    if (game.settings.get(moduleId, "versionMiseAJour") === version) return;
    proposerMiseAJour(moduleId, { demarrage: true });
  });
}
