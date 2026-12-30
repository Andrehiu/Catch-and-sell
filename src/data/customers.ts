/** The regulars. Each finished request earns a heart; hearts unlock the next part of their story. */
export interface CustomerDef {
  id: string;
  name: string;
  role: string;
  /** Said with a request. {fish} is replaced by e.g. "2 Mangrove Jack". */
  ask: string;
  /** The present from the last part of the story: the place of its foot in the shop, on the full-height layout. */
  gift: { x: number; y: number; size: number };
  /** Unlocked at STORY_HEARTS[i] hearts. */
  story: readonly [string, string, string];
}

export const STORY_HEARTS = [1, 4, 9] as const;

export const CUSTOMERS: readonly CustomerDef[] = [
  { id: 'mei', name: 'Auntie Mei', role: 'Retired ferry captain', ask: 'Got {fish} for my soup pot?', gift: { x: 52, y: 352, size: 34 }, story: [
    'She ran the island ferry for 31 years and never once left late.',
    'Your grandma sold her the first fish of every morning. She still comes at the same time.',
    'She gives you her old brass whistle. "Two short blasts means dinner is ready," she says.'] },
  { id: 'tomas', name: 'Tomás', role: 'Cook at the harbour café', ask: 'Tonight\'s special needs {fish}!', gift: { x: 254, y: 410, size: 50 }, story: [
    'He writes the menu after he sees your counter, never before.',
    'His first soup was so salty that your grandma drank three jugs of water and asked for more.',
    'There is a new dish on his menu, named after your shop. He pretends it is a coincidence.'] },
  { id: 'pip', name: 'Pip', role: 'Junior fish expert, age 9', ask: 'I need {fish}. It\'s for science!', gift: { x: 40, y: 306, size: 40 }, story: [
    'Pip has filled two notebooks with drawings of gills.',
    'Pip\'s class voted your shop the best school trip, ahead of the fire station.',
    'Pip wants to be a marine biologist, and has asked you to write the first page of notebook three.'] },
  { id: 'ingrid', name: 'Ingrid', role: 'Lighthouse keeper', ask: 'Long night ahead. {fish}, please.', gift: { x: 236, y: 304, size: 30 }, story: [
    'She counts passing boats in the dark, and always counts yours twice.',
    'On foggy nights she hums into the horn. Something out there hums back.',
    'She repainted one stripe of the lighthouse in the colour of your boat.'] },
  { id: 'oba', name: 'Oba', role: 'Boat builder', ask: 'Building all day. {fish} would fix that.', gift: { x: 204, y: 304, size: 40 }, story: [
    'Every boat in the harbour has his thumbprint somewhere in the varnish.',
    'He built your grandma\'s rowboat in one winter. She paid him in smoked mackerel.',
    'He carved a tiny fish under your seat, where only you would find it.'] },
  { id: 'cat', name: 'Admiral', role: 'Harbour cat', ask: 'Mrrp. ({fish}.)', gift: { x: 128, y: 412, size: 78 }, story: [
    'Nobody owns Admiral. Admiral owns the harbour.',
    'Admiral once stayed on your grandma\'s boat for a whole trip to the Arctic, and complained every day.',
    'Admiral now sleeps on your doorstep. This is the highest honour the harbour has.'] },
];
