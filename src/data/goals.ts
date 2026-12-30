/** Small milestones with a coin reward. `metric` is read by metricValue() in src/game/goals.ts. */
export type Metric = 'caught' | 'sold' | 'earned' | 'perfect' | 'requests' | 'nightCaught' | 'species' | 'legends' | 'kept' | 'regions' | 'friends' | 'rareCaught' | 'golden' | 'treasures' | 'wishes' | 'giants';

export interface GoalDef {
  id: string;
  title: string;
  metric: Metric;
  target: number;
  reward: number;
}

const g = (id: string, title: string, metric: Metric, target: number, reward: number): GoalDef => ({ id, title, metric, target, reward });

export const GOALS: readonly GoalDef[] = [
  g('catch1', 'Catch your first fish', 'caught', 1, 20),
  g('perfect1', 'Land a perfect catch', 'perfect', 1, 40),
  g('species3', 'Discover 3 species', 'species', 3, 60),
  g('sell10', 'Sell 10 fish', 'sold', 10, 80),
  g('request1', 'Finish a customer request', 'requests', 1, 100),
  g('keep1', 'Keep a fish in the aquarium', 'kept', 1, 100),
  g('night5', 'Catch 5 fish at night', 'nightCaught', 5, 150),
  g('region2', 'Reach a second region', 'regions', 2, 300),
  g('perfect10', 'Land 10 perfect catches', 'perfect', 10, 400),
  g('species10', 'Discover 10 species', 'species', 10, 800),
  g('rare10', 'Catch 10 Rare or better fish', 'rareCaught', 10, 1000),
  g('request5', 'Finish 5 requests', 'requests', 5, 1200),
  g('sell100', 'Sell 100 fish', 'sold', 100, 1500),
  g('legend1', 'Catch a legendary fish', 'legends', 1, 3000),
  g('keep10', 'Keep 10 species in the aquarium', 'kept', 10, 4000),
  g('golden1', 'Catch a golden fish', 'golden', 1, 1500),
  g('treasure1', 'Bring up a treasure', 'treasures', 1, 300),
  g('wish1', 'Grant a wish at the shop', 'wishes', 1, 150),
  g('giant3', 'Land 3 kinds at trophy size', 'giants', 3, 500),
  g('wish10', 'Grant 10 wishes', 'wishes', 10, 3000),
  g('region4', 'Reach 4 regions', 'regions', 4, 5000),
  g('species20', 'Discover 20 species', 'species', 20, 8000),
  g('friends', 'Earn a heart from every regular', 'friends', 6, 10000),
  g('perfect50', 'Land 50 perfect catches', 'perfect', 50, 12000),
  g('request20', 'Finish 20 requests', 'requests', 20, 12000),
  g('sell400', 'Sell 400 fish', 'sold', 400, 15000),
  g('species30', 'Discover all 30 real species', 'species', 30, 30000),
  g('keep30', 'Keep 30 species in the aquarium', 'kept', 30, 40000),
  g('wish25', 'Grant 25 wishes', 'wishes', 25, 15000),
  g('giant15', 'Land 15 kinds at trophy size', 'giants', 15, 15000),
  g('treasure8', 'Find all 8 treasures', 'treasures', 8, 25000),
  g('golden12', 'Catch 12 kinds of golden fish', 'golden', 12, 50000),
  g('legend6', 'Catch all six legendary fish', 'legends', 6, 60000),
  g('giant30', 'Land all 30 real fish at trophy size', 'giants', 30, 100000),
  g('golden36', 'Catch all 30 real fish in gold', 'golden', 30, 500000),
];
