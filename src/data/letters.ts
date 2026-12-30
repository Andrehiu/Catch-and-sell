import type { RegionId } from './regions';

/** Pages of Grandma's logbook. They arrive as you reach new waters and catch the six legendary fish. */
export interface LetterDef {
  id: string;
  title: string;
  body: string;
  /** What unlocks it: the start, reaching a region, meeting every ordinary fish there, or catching all six legends. */
  on: { type: 'start' } | { type: 'region'; region: RegionId } | { type: 'rumour'; region: RegionId } | { type: 'end' };
}

const region = (r: RegionId, title: string, body: string): LetterDef => ({ id: `region_${r}`, title, body, on: { type: 'region', region: r } });
const rumour = (r: RegionId, title: string, body: string): LetterDef => ({ id: `rumour_${r}`, title, body, on: { type: 'rumour', region: r } });

export const LETTERS: readonly LetterDef[] = [
  { id: 'start', title: 'To my favourite deckhand', on: { type: 'start' }, body: 'The shop is yours now, and so is the rowboat.\n\nI fished six waters and wrote down everything I met. Six pages stayed empty: the legendary ones. I saw every one of them, and never brought one home.\n\nFill the book for me. Take your time. The fish certainly will.\n\nGrandma' },
  region('north_atlantic', 'Cold hands, warm soup', 'So you bought a skiff! Up here the sea is grey, and the fish are not.\n\nCome back after dark at least once. The herring rise at night, and swordfish follow them.'),
  region('amazon_river', 'A river as wide as a sea', 'Do not worry about the piranhas. They worry about you.\n\nIf you hear a loud gulp behind the boat, that is only an arapaima coming up for air. I still jumped every time.'),
  region('frozen_fjord', 'Wear two pairs of socks', 'I took Admiral along once. He has not forgiven me.\n\nWhen the sky turns green, put the rod down for a minute. The fish can wait.'),
  region('sakura_coast', 'The week of the petals', 'I planned to stay three days and stayed all spring.\n\nPeople here name one fish four times as it grows up. I like that. We should all get a new name now and then.'),
  region('midnight_trench', 'The last page of the map', 'I only came here once, in a borrowed submersible that leaked.\n\nIt is darker than you think, and friendlier too. Everyone down there brings their own light.'),
  rumour('coral_bay', 'A light in the bay', 'You have met everyone in Coral Bay. Almost.\n\nOn calm nights I saw a golden light under the boat. I called it Old Lantern. Fish there at night, and be patient.'),
  rumour('north_atlantic', 'The one that hums', 'That low note in the fog is not the lighthouse.\n\nThe Foghorn Cod will take a bait, day or night. It just does not hurry. Keep casting.'),
  rumour('amazon_river', 'Two suns', 'One morning I counted two suns, one in the sky and one in the river.\n\nThe Sun Discus only shows itself by day.'),
  rumour('frozen_fjord', 'What lights the sky', 'People say the northern lights come from the sun. I say they come from a fish.\n\nLook for the Aurora King at night.'),
  rumour('sakura_coast', 'Petals in winter', 'I found cherry petals on my deck in December, and no tree for miles.\n\nThe Blossom Koi swims by day. Follow the petals.'),
  rumour('midnight_trench', 'A small night sky', 'At the very bottom I saw stars. They blinked, and then they swam away.\n\nThat is the Star Swallower. It is the last empty page.'),
  { id: 'end', title: 'The book is full', on: { type: 'end' }, body: 'Six empty pages, and you filled every one.\n\nI used to think I missed them because I was unlucky. Now I think they were waiting for you.\n\nKeep the shop open. Keep the boat dry. And save me a seat by the counter; I am coming to visit.\n\nGrandma' },
];
