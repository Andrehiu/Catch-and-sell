import type { FightStyle } from './fish';

/** A clue for each ordinary fish, read as "Auntie Mei wishes for …". Each fits one fish only; the logbook or the shape gives it away. */
export const RIDDLES: Readonly<Record<string, string>> = {
  yellowstripe_scad: 'the small silver one with a yellow stripe',
  indian_mackerel: 'the one that eats with its mouth wide open',
  mangrove_jack: 'the red one that grew up among tree roots',
  giant_trevally: 'the one that jumps for seabirds',
  sailfish: 'the one that carries a sail',
  atlantic_mackerel: 'the one that sinks if it ever stops swimming',
  atlantic_herring: 'the one that rises at night, a million at a time',
  atlantic_cod: 'the one with a whisker on its chin',
  atlantic_salmon: 'the one that always swims back home to its river',
  swordfish: 'the one that brings its own sword',
  red_bellied_piranha: 'the shy one with the scary name and a red belly',
  armored_catfish: 'the one dressed in armour',
  peacock_bass: 'the one with an eye on its tail',
  silver_arowana: 'the silver one that picks insects off branches',
  arapaima: 'the giant that comes up to breathe',
  polar_cod: 'the one with antifreeze in its blood',
  capelin: 'the tiny one that surfs onto the beach',
  redfish: 'the red one from the ice that never lays an egg',
  arctic_char: 'the one that lives farther north than any other',
  greenland_halibut: 'the flat one with an eye that stopped halfway',
  japanese_sardine: 'the one whose school swirls into a ball',
  horse_mackerel: 'the one they call aji',
  red_sea_bream: 'the lucky red one for celebrations',
  yellowtail: 'the one that gets a new name as it grows',
  tiger_puffer: 'the round one only a licensed cook may touch',
  lanternfish: 'the little light that climbs up every night',
  hatchetfish: 'the one that hides its shadow with a glowing belly',
  viperfish: 'the one whose fangs do not fit in its mouth',
  anglerfish: 'the one that goes fishing with her own lamp',
  oarfish: 'the one sailors called a sea serpent',
};

export const FIGHT_WISH: Readonly<Record<FightStyle, string>> = {
  steady: 'a calm one that swims steadily',
  darter: 'a quick one that darts about',
  heavy: 'a slow and heavy one',
  glider: 'one that glides from side to side',
};
