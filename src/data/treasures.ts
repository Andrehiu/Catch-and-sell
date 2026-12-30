/** Things found in chests. Each one stands in the aquarium. x and y are its foot in the tank, on the full-height layout. */
export interface TreasureDef { id: string; name: string; text: string; x: number; y: number; size: number }

export const TREASURES: readonly TreasureDef[] = [
  { id: 'bottle', name: 'Message in a bottle', text: 'The note says: "Wrong bay. Try the next one."', x: 44, y: 742, size: 46 },
  { id: 'amphora', name: 'Old amphora', text: 'Two thousand years old. Still smells of olives.', x: 92, y: 716, size: 62 },
  { id: 'anchor', name: 'Little anchor', text: 'From a very small ship, or a very worried one.', x: 208, y: 748, size: 58 },
  { id: 'helmet', name: "Diver's helmet", text: 'The fish take turns looking out of the window.', x: 158, y: 746, size: 60 },
  { id: 'clam', name: 'Pearl clam', text: 'Opens when nobody is watching.', x: 330, y: 746, size: 60 },
  { id: 'wheel', name: "Ship's wheel", text: 'It still turns a little to the left.', x: 352, y: 640, size: 64 },
  { id: 'castle', name: 'Sand castle', text: 'Someone built this down there. Best not to ask.', x: 268, y: 706, size: 72 },
  { id: 'crown', name: "Sea king's crown", text: 'He has not come back for it. Yet.', x: 300, y: 592, size: 48 },
];
export const getTreasure = (id: string): TreasureDef | undefined => TREASURES.find((t) => t.id === id);
