/* Extension registries for game layers (mods/<name>/, docs/contracts/CONTRACT.md "Mod layer"). Empty on the bare platform: a mod
   numbered before 19 fills them, and the platform reads only these names, never a mod's own. */
const EFC_EXT_WEAPON_MODELS = new Map(); // weapon key -> model info: extra weapons with their own mesh and part list
const EFC_EXT_ITEM_PARTS = []; // [itemId, ItemDef] attachment items a mod adds to the catalogue
const EFC_EXT_SLOT_LABELS = { optic: 'Optic', muzzle: 'Muzzle', under: 'Underbarrel', side: 'Side rail', mag: 'Magazine' };
// partMesh(art) -> BufferGeometry for an attachment whose ATT entry has extPart; benchPreview: URL of an iframe workbench preview
// page or null (thumbnail); opening: { scene(), hide(), enabled() } for a scene behind the main menu.
const EFC_EXT = { partMesh: null, benchPreview: null, opening: null };
function efcOpeningMotion() { return !matchMedia('(prefers-reduced-motion: reduce)').matches; }
function efcOpeningEnabled() { return !!EFC_EXT.opening?.enabled(); }
function efcOpeningHide() { EFC_EXT.opening?.hide(); }
function efcOpeningScene() { return EFC_EXT.opening ? EFC_EXT.opening.scene() : false; }
// The StG 44 row in the engine's weapon table needs a mesh; a game layer may replace it (defineGun: last definition wins).
defineGun('stg44', 'rifle', context => GUN_MODELS.ak47.build(context));
