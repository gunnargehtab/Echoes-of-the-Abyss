/**
 * The words on the roadmap site, written for a player.
 *
 * `docs/ROADMAP.md` owns the *structure* — which phases exist, which issues
 * sit in each, and GitHub owns whether each is done. But the roadmap is
 * written for the people building the game: it says "Echo pass scaling" and
 * "replace the O(maxEid) scans", and a fan does not care about either. This
 * module carries the player-facing sentence for every row, keyed by issue
 * number, plus the sections a fan actually came for: what the game is, who
 * the four navies are, what you can play today.
 *
 * Every fact here is transcribed from `docs/` — game-identity.md,
 * factions.md, campaign.md, maps.md, systems-echo.md, systems-depth.md. When
 * a number moves in a doc, it moves here.
 *
 * **Short on purpose.** A visitor decides in a screen or two whether this is
 * a game they want, and the page's own length is the first thing arguing
 * against it. One idea per card, the fewest words that keep the fact intact,
 * and no sentence that only tells the reader what the page is about — the
 * page is right there. The design docs are where the long version lives.
 *
 * A roadmap row with no entry in `items` falls back to the doc's own wording,
 * and the build prints a warning naming it, so a new row is never silently
 * shown in engineering-speak.
 */

export const hero = {
  eyebrow: 'A real-time strategy game · in development',
  tagline:
    'An RTS where you cannot see — only listen — and every action you take tells the enemy where you are.',
  pitch:
    'Two centuries after the surface ocean was poisoned, four navies fight for the last habitable water at the bottom of the Pelagion Rift. There is no line of sight down here. Every ship makes noise, every ship listens, and everything that makes you strong makes you loud.',
  motto: 'In the abyss, every echo is a warning.',
  primary: { label: 'What you can play', href: '#play' },
  secondary: { label: 'What is next', href: '#next' },
};

export const pillars = [
  {
    title: 'You do not see. You listen.',
    text: 'There is no fog of war to lift. Every hull makes noise and listens for everyone else’s, and a contact reaches you in five grades of certainty. The enemy is grading you the same way.',
  },
  {
    title: 'The ping is a bargain you will regret.',
    text: 'Active sonar shows you everything within 900 metres. It shows you to everything within 2,400.',
  },
  {
    title: 'Loud is strong. Strong is loud.',
    text: 'Mining is loud, building is loud, firing is loud. Silent running buys you invisibility and costs you everything else.',
  },
  {
    title: 'Depth is a commitment.',
    text: 'Diving is fast and deafening, rising is slow and silent, and pressure eats a hull below its rating. The best resources are at the bottom, so a deep raid succeeds, retreats, or dies.',
  },
  {
    title: 'The water is alive, and listening.',
    text: 'Sea life answers the loudest thing it hears and looks exactly like a warship until you get close. And at 4,410 metres sits the Mouth, which answers a sonar ping before it is sent.',
  },
];

/**
 * `navy` is the key tools/hull-renders/shots.mjs files each navy's water
 * under, and so the name of its portrait; `portrait` is that picture's alt
 * text, written from the frame itself.
 */
export const factions = [
  {
    name: 'Bathyarch Consortium',
    navy: 'bathyarch',
    accent: '#f2b233',
    line: 'The loudest thing in the Rift, and proud of it.',
    text: 'An industrial megacorporation that became a government by accident. It runs the heat, the freight, and — through debt — half the population.',
    plays: 'Wins by attrition. Fears insolvency.',
    portrait:
      'The Consortium’s Cruiser in a vent field: a stepped, blocky industrial hull with two lattice masts, lined with amber work-lamp strips.',
  },
  {
    name: 'Pelagia Commune',
    navy: 'pelagia',
    accent: '#8fe36b',
    line: 'Grown, not built.',
    text: 'Farmers who feed the Rift, in ships closer to animals than machines: chitin hulls, muscle-driven propulsion, sensor organisms.',
    plays: 'Wins by map control. Fears being made to fight.',
    portrait:
      'The Commune’s Cruiser among glowing kelp: a ribbed, grown hull with fins and a tail, wrapped in soft green veins of light.',
  },
  {
    name: 'Abyssal Directorate',
    navy: 'directorate',
    accent: '#c2465e',
    line: 'They listen better than anyone.',
    text: 'Eight generations of engineered trench-dwellers who can walk out of an airlock at 3,000 metres. No debt, no wage, universal everything — and nobody in it chose any of it.',
    plays: 'Wins by information and numbers. Fears being wrong about what is below.',
    portrait:
      'The Directorate’s Cruiser in an unlit trench: a long dark hull bristling with antennae, marked only by small crimson lights.',
  },
  {
    name: 'Hadron Knights',
    navy: 'hadron',
    accent: '#c9a6ff',
    line: 'Sound as a weapon.',
    text: 'Thirty thousand crystal-workers in a techno-order that recruits by acoustic aptitude at age nine. The only faction that cannot grow.',
    plays: 'Wins by positioning and burst. Fears extinction by arithmetic.',
    portrait:
      'The Knights’ Cruiser over a resonance field: a thin, blade-like hull traced with straight violet lines and two tall pylons.',
  },
];

/**
 * The hull each navy's card is photographed in. One kind for all four, so the
 * cards compare like with like, and the Cruiser because every navy builds it
 * (docs/units.md lists it with no navy against it) and it is the loudest hull
 * in the roster, so it burns brightest in its frame.
 */
export const portraitKind = { slug: 'cruiser', label: 'Cruiser' };

/**
 * The roster contact sheet — the whole fleet in one picture. The image itself is
 * baked by tools/hull-maps/sheet.mjs with the maps (see lib/sheet.mjs); these
 * are the words around it. The facts are graphics-standards.md's: baked from
 * the approved models, glow set from the hull's own SIG band, own force only.
 */
export const roster = {
  title: 'The fleet, as it renders today',
  text: 'Every hull and yard in the game, seen the way the sonar chart draws your own force. Each glows exactly as loud as it is. An enemy is a silhouette at best.',
  alt: 'Contact sheet of every hull and yard in the game, seen from above, one band per navy: Consortium in amber, Commune in green, Directorate in red, Knights in violet. Each hull is labelled with its class and its length in metres, each yard with its name.',
  caption: 'Re-baked whenever the art changes — the current roster, not a mock-up.',
};

/**
 * The link to the site's second page, the Abyss Render Stack (lib/renderStack.mjs):
 * #974's graphics audit. It sits under the fleet because it says how that
 * fleet is drawn, and again in the footer.
 */
export const renderStack = {
  link: 'How the frame is drawn, and what it still lacks',
  footer: 'The Abyss Render Stack',
};

/** What exists and runs today. Counts are filled in at build time. */
export const playable = [
  {
    title: 'A {missions}-mission campaign',
    text: 'A prologue that teaches you to listen, then four seven-mission campaigns in any order, each retelling what the others showed you from the other side. Four endings, none of them canon.',
  },
  {
    title: 'Skirmish against an AI that hears what you hear',
    text: 'Recruit or Veteran, and neither cheats: the opponent gets the same sonar picture you do. Difficulty is how well it thinks, not how much it sees.',
  },
  {
    title: 'Multiplayer on the same water',
    text: 'A lobby, faction pick, reconnection after a drop, a result screen and a rematch.',
  },
  {
    title: '{maps} maps, {factions} navies',
    text: 'The Ventfront Divide, where the safe middle is the quiet middle. The Kelp Labyrinth, which ruins your sense of how far away anything is. The Abyssal Rift Corridor, which carries every sound its whole length.',
  },
  {
    title: 'A full soundscape',
    text: 'Every contact has its own sound for how well you know it, panned to its bearing and coloured by the water it came through. Your own noise sits under all of it.',
  },
  {
    title: 'A three-layer ocean you can see',
    text: 'A perspective view over a sculpted seabed, ships sailing at their true depth, depth ordered with the camera and the mouse, and a warning before a dive would crush you.',
  },
  {
    title: 'Runs in a browser',
    text: 'Nothing to install. Open it in a desktop browser and play with keyboard and mouse.',
  },
];

/**
 * Known rough edges, keyed by the issue that tracks each. These replace the
 * roadmap doc's status table wording; the live open/done state still comes
 * from the issue, and once it closes the card shows `fixed` instead of
 * `text`, so a solved problem is never described as current.
 */
export const roughEdges = {
  440: {
    question: 'Do skirmishes against the AI finish?',
    text: 'Not reliably. In a four-player test batch, 29 of 30 matches ran to the 25-minute limit with no winner.',
    fixed:
      'They do now. Four-player matches used to stall to the 25-minute limit — 29 of 30 in one test batch — and the AI has since been taught to close one out.',
  },
  430: {
    question: 'Does it stay smooth with a big fleet?',
    text: 'Up to about 160 hulls on the water. Past that, the sonar picture starts to lag behind the action.',
    fixed:
      'It does now. Past about 160 hulls the sonar picture used to lag behind the action; the detection pass has since been reworked to keep up.',
  },
  286: {
    question: 'How does it run on a real PC or phone?',
    text: 'Unmeasured. Every frame-rate number so far comes from a software renderer in a test container, never from real hardware.',
    fixed:
      'Measured on a real graphics card. Phones are no longer a target: the game is played with keyboard and mouse.',
  },
};

/**
 * Player-facing titles and blurbs per phase, and a sentence per roadmap row
 * keyed by issue number. Group labels map Phase 10's engineering headings to
 * fan ones.
 */
export const phases = {
  0: {
    title: 'Before there was a game',
    blurb:
      'A glossary, a simulation of sound with nothing around it yet, and the checks that stop the writing and the code drifting apart.',
  },
  1: {
    title: 'Depth becomes a choice',
    blurb: 'The ocean was always three bands deep on paper. Here ships learned to dive.',
  },
  2: {
    title: 'The game gets its voice',
    blurb: 'A game about sound that made no sound. Now it does.',
  },
  3: {
    title: 'The map fights back',
    blurb: 'Sea life, hazards, the residue of battle, and three hand-built maps to fight over.',
  },
  4: {
    title: 'Sit down and play',
    blurb: 'An opponent, a lobby, and the controls an RTS needs.',
  },
  5: {
    title: 'Under the hood',
    blurb: 'Replays, determinism, and a balance lab that plays hundreds of matches unattended.',
  },
  6: {
    title: 'What the balance lab found',
    blurb: 'Two things the design promised that the game did not yet do.',
  },
  7: {
    title: 'Currents, kelp and colliding hulls',
    blurb: 'Every force in the design given real teeth, and the movement bugs nobody had caught.',
  },
  8: {
    title: 'The campaign',
    blurb: 'The engine that runs a scripted mission, and then all twenty-nine of them.',
  },
  9: {
    title: 'The new view of the ocean',
    blurb: 'The 3D presentation landed; these were the promises it made on the way.',
  },
  10: {
    title: 'What the audit found',
    blurb: 'A full review in September 2026 produced this list. First on it: matches that end.',
  },
  // From here the phases are a plan rather than a record: one runs at a
  // time, and `done` is the player's reading of the doc's Done-when test.
  11: {
    title: 'Carriers, and ships built from scripts',
    blurb:
      'The computer opponent learned to fly its new carriers, and the last models were rebuilt from scripts.',
    done: 'The computer opponent builds and flies a carrier, and every ship and prop is built from a script.',
  },
  12: {
    title: 'An ocean you can read',
    blurb: 'A clearer map and sea life drawn in dots, then the game timed on a real graphics card.',
    done: 'Every layer of the map is drawn at a brightness it has earned, sea life is drawn in dots, and the game has been timed on a real graphics card.',
  },
  13: {
    title: 'A sharper picture, and depth under the mouse',
    blurb:
      'Textured hulls, a seabed drawn in shapes rather than squares, and depth ordered with the camera and the mouse instead of buttons.',
  },
  14: {
    title: 'One ocean, and ships that move',
    blurb:
      'The campaign’s first mission set inside one continuous Rift, and ships that bank, leave wakes and flash when they fire.',
  },
  15: {
    title: 'The rest of the Rift',
    blurb:
      'The phase being worked now: every other mission and map placed in that same continuous ocean.',
    done: 'Every mission and every skirmish map stands in one continuous Rift, the way the first mission already does.',
  },
  16: {
    title: 'Playable by a stranger',
    blurb:
      'Starts when the current phase is done: the game put online, and played by people who did not build it.',
    done: 'Someone who has never seen the game plays a match to a win or a loss without help, and the first version is tagged.',
  },
  later: {
    title: 'Parked and unscheduled',
    blurb:
      'Nothing here has a date. Some of it waits for the systems to settle, some for a person, some for the game to ship.',
  },
};

export const groups = {
  'Hull looks, navy by navy': 'A new look for each navy’s ships',
  'Hulls to rebuild': 'Ships to rebuild',
  'The match that does not end': 'Matches that finish',
  'Performance and netcode': 'Smoother and faster',
  Controls: 'Controls',
  Design: 'New things to play with',
  'Shipping and hygiene': 'Getting it out the door',
  'The design bible': 'Writing the game down',
  'The scaffold': 'The first working code',
  'The gates': 'Checks that keep it honest',
  'How the project runs': 'Getting organised',
  'What the first read-through found': 'What the first read-through found',
  'The opponent': 'A better opponent',
  'The roster, wave by wave': 'A fleet of your own',
  'The fleet as buildable source': 'How the ships get made',
  'The Biomass account': 'Kelp, herds, and what they pay',
  'Filed since the audit': 'Since then',
  'Defects the loop finds': 'Small fixes',
  'The carriers': 'Carriers and their craft',
  'Standing epics': 'Always open',
  'Parked under the balance freeze': 'Waiting for the systems to settle',
  'Held for a person': 'Waiting on a person',
  'The look at High': 'The richer look, step by step',
  'Look work at High': 'The richer look, step by step',
  'The navy dress on the HUD': 'Each navy’s own control panel',
  'A study in free water': 'A trial of open water',
  'Built when a branch wants it': 'Built when needed',
  'Fleet progression': 'Refits and ranks for your fleet',
  'Competitive play': 'Playing it against other people',
  'After the game ships': 'After the game ships',
  'The render stack': 'A sharper picture',
  'The seabed and the chart': 'The seabed and the chart',
  'Control in three dimensions': 'Control in three dimensions',
  'One world': 'One ocean',
  'Life in the water': 'Ships that move like ships',
  'What the chart survey found': 'A cleaner chart',
  'What the map review found': 'Maps with more life in them',
  Audio: 'Sound',
  'Store art': 'Art for the store page',
  'Rules enforced outside prose': 'Rules the project enforces by machine',
  'Skills for the agent loop': 'Guidance for the automatic loop',
};

export const items = {
  // Phase 0 — the first week
  6: 'A glossary, so that every word in the design means one thing',
  20: 'The glossary settled, and made the document the others answer to',
  21: 'Every term linked back to the one place it is defined',
  7: 'The first roster: what each submarine is and what it is for',
  22: 'Stats for every hull, and a plan for testing whether they are the right ones',
  23: 'A checklist for playtesting a unit, and somewhere to write down what happened',
  8: 'This roadmap, in its first form',
  9: 'A game client that builds and runs',
  10: 'The sound model as working code, before there was a game around it',
  24: 'A first scene on screen, and controls that move something in it',
  26: 'A test bench for the sound model: fixed scenarios that must always come out the same',
  27: 'That bench written up and made reusable, so the tests can call it',
  11: 'Automated checks on every change, from the first week',
  25: 'The client built on every change, so one that does not build cannot land',
  28: 'One code style, enforced rather than suggested',
  29: 'The design documents checked for broken links and bad formatting',
  12: 'A quickstart for anyone who wants to run it',
  30: 'That quickstart fixed after somebody actually followed it',
  16: 'How to contribute, written down',
  17: 'Labels and templates, so an issue arrives with what it needs',
  18: 'Naming and commit conventions',
  14: 'Who owns what',
  15: 'A board to track it on',
  19: 'A place to talk, and the meeting that started it',
  57: 'The bar art has to clear before it ships, and a check that the game still runs on a phone',
  34: 'The five grades of certainty disagreed with themselves — some documents counted six',
  35: 'Every hull’s listening range was a number the code made up; the design had never chosen one',
  36: 'The test bench and the game were computing detection two different ways',
  37: 'Sound was measured at the source instead of along the path it travels — the model the whole game rests on, wrong where it is worked out',
  38: 'About 270 formatting faults in the design documents, and a check that only reported them',
  39: 'Seven documents were linked from others and had never been written',
  // Phase 1
  98: 'Dive and surface on command — diving fast and loud, rising slow and silent',
  99: 'A depth ribbon, a pressure badge and crush warnings on the HUD',
  100: 'Resonance Crystal at the bottom of the ocean, and the tech it unlocks',
  // Phase 2
  101: 'A real audio engine, mixed per player',
  102: 'Contacts you can hear: a different sound per grade of certainty, panned to its bearing',
  103: 'Your own noise in the mix, a cue when you are heard, active sonar and silent running',
  // Phase 3
  104: 'The Drift: sea life that answers the loudest thing and looks like a warship until you get close',
  105: 'Vent eruptions and resonance storms',
  106: 'Echo Marks: the acoustic residue that battles and industry leave in the water',
  107: 'Three hand-built maps: the Ventfront Divide, the Kelp Labyrinth, the Abyssal Rift Corridor',
  108: 'Thermal Draw: power as a rate you tap, not a pile you hoard',
  // Phase 4
  109: 'A skirmish AI that hears exactly what you hear, and nothing more',
  110: 'Lobby, faction pick, reconnecting after a drop, a result screen and a rematch',
  111: 'Box select, control groups and an order queue',
  112: 'A sonar-scope minimap and a contact log',
  113: 'Hulls that no longer pass through each other, through structures, or through rock',
  // Phase 5
  90: 'Detection that keeps up when the water gets crowded',
  114: 'Replays, and matches that play out identically every time',
  115: 'A balance lab that plays whole matches unattended and reports what it finds',
  // Phase 6
  136: 'A working economy can be heard: refineries and depots hum while they run',
  140: 'The Hadron tithe: how the Knights keep an income in a long game',
  // Phase 7
  149: 'Movement fixes: hulls stacking wrongly, and eruptions throwing ships off the map',
  150: 'Terrain that blocks: ridges, roofs and rock you cannot sail through',
  151: 'Cold shock currents that push your fleet',
  152: 'Kelp that entangles',
  153: 'The Sounder wrecks structures by swimming through them',
  154: 'The Directorate pays for lingering in shallow water',
  // Phase 8
  190: 'The mission engine, proven on the prologue: Sorrowgate',
  // Phase 9
  283: 'Contacts you are unsure of drawn as a column of water, not at a depth you never earned',
  284: 'Hulls stay readable when you zoom all the way out',
  285: 'You can hear it when the surface is hurting your hull',
  286: 'Frame-rate testing on a real graphics card and on a phone',
  // Phase 10
  440: 'Skirmishes that end: the AI learns to close out a match instead of stalling to the limit',
  430: 'Big fleets without slowdown',
  429: 'Your own ships glide between updates instead of stepping',
  432: 'The sonar overlay stops redrawing everything every frame',
  433: 'Less data over the wire with every update',
  434: 'Fewer draw calls, and terrain rebuilt only where it changed',
  444: 'Server hot spots trimmed so long matches stay smooth',
  431: 'Pathfinding: ships steer around rock instead of sliding along it',
  435: 'Attack-move, rally points, stop and hold, edge scrolling, and a production queue',
  294: 'Mouse and keyboard done properly for desktop play',
  436: 'Two hulls unique to each navy, and one more tech tier above crystal',
  495: 'A whole fleet of your own: scouts, line ships, siege, ordnance and transports per navy',
  501: 'Transports: hulls that carry a force in their hold, where nothing can hear it',
  437: 'A population cap, sized to what the water can carry',
  438: 'A tighter map and redesigned superweapons',
  439: 'Competitive play: a map pool, a ladder, accounts and an observer mode',
  535: 'Biomass that never grows back, and is paid to whoever stands nearest',
  543: 'Mercenaries: crews who hire out the hulls every side already builds, under no navy’s flag',
  547: 'Kelp you can harvest — and the cover you spend by harvesting it',
  441: 'Hosting: a server you can join from anywhere on the internet',
  442: 'Faster loading: art fetched on demand, smaller downloads',
  443: 'More automated testing so updates do not break things',
  445: 'This roadmap, rewritten to tell the truth',
  458: 'A fair fight between the Consortium and the Directorate',
  467: 'The Commune’s minelayer and its living seeder, in the hands of the computer opponent',
  463: 'Longer fights, and a mine the defender can drop in the face of whatever is chasing it',
  472: 'A chart that goes vague where nothing of yours is listening',
  478: 'Harvesters that would not move in the Prologue',
  480: 'The tetherjelly forests one mission needs before it can grow them',
  491: 'Crystal worth going after: today the deep field is further away than any navy can afford',
  494: 'Automated testing for the menus, so rebinding, UI scale and the colour palettes keep working',
  454: 'A fair fight between all four navies',
  518: 'Teaching the computer opponent to build the shipyard its best hulls come out of',
  520: 'The Directorate able to afford the two hulls its own shipyard exists to build',
  621: 'The computer opponent taught to answer a torpedo, and a check that keeps its orders in step with yours',
  703: 'The last three orders a player can give that the computer opponent still cannot',
  698: 'The computer opponent bringing its torpedo boat to the fight, instead of almost never building one',
  462: 'Upgrades and veteran crews: what a navy can improve mid-match, and how loud that is',
  461: 'The nine hulls of the second tier, built into the game',
  466: 'Models for those nine, so they look like the navy that sails them',
  498: 'The groundwork for a fleet: the measurements every later wave gets judged by',
  506: 'Scouts: hulls that run with the engine off, and ping on a cadence instead of on command',
  507: 'Ordnance: torpedo boats, a screen you lay in the water, and a shot you commit to',
  508: 'Siege: hulls that break bases, and damage that depends on what it hits',
  509: 'A line ship for every navy, and an opening set of hulls that differs by who you are',
  510: 'The three hulls every navy shares: kept, and the balance lab says why',
  529: 'The Knights build their own corvette instead of the generic one',
  531: 'A mid-sized warship for the two navies that lacked one — and the first guns that aim at the loudest ship in range rather than the nearest',
  517: 'A refit the Consortium can buy to take its whole fleet deeper',
  540: 'Every ship built from an editable script, so a navy can be redesigned in one place',
  546: 'The Commune’s seeder and its minelayer, rebuilt that way',
  553: 'The turrets, rebuilt that way, in each navy’s own style',
  640: 'The Clarion’s horn seams straightened back to the symmetry the Order builds to',
  645: 'The flaws the rebuilt models copied faithfully from the originals, listed to fix on purpose',
  650: 'Two ships described with left and right swapped — the descriptions corrected, the ships unchanged',
  652: 'The last twenty buildings rebuilt from scripts: every navy’s yards, and the four landmarks',
  530: 'The Directorate’s own line ship, which today it can afford about once a match',
  549: 'Kelp beds that thin as they are cut — and stop hiding you when they do',
  554: 'Kelp that grows back, and sea life that repopulates, at the rate the water’s health sets',
  557: 'A reactor that harvests a kelp bed — and eats the cover it stands in while it works',
  560: 'Sea life pays the navy that killed it, instead of whoever happened to be nearest',
  487: 'Automated testing for the game shell, the network messages and the audio mix',
  489: 'Every network message declared in one place, so a rename cannot quietly break the game',
  628: 'Every network message checked against that one table as it arrives, rather than by hand',
  515: 'Automated testing for the pause menu, down to where the keyboard goes',
  504: 'This roadmap again: it kept stating things that go out of date on their own',
  469: 'An outside read of the story — whether the world arrives for a player',
  534: 'The campaign read start to finish, in play order, to see what a player learns and when',
  623: 'The signature meter reading your fleet rather than your base, so the prologue teaches a number you can move',
  636: 'A stricter check that every map starts its navies on ground the map actually paints',
  655: 'The sea-life health bands, which read as recovering slightly at their very worst',
  663: 'The mix is still too loud on a phone: finding which layer of it is the loud one',
  654: 'The Directorate wins three decided matches in four — measured and recorded, and left alone until the systems around it stop moving',
  // Epics: one row each, standing for their sub-issues
  121: 'A physics engine held to the design',
  161: 'Combat, designed in full: guns, torpedoes, mines and countermeasures',
  186: 'The game menu',
  187: 'The in-game interface',
  212: 'The twenty-eight missions after the prologue',
  224: 'The storyline and the world, written through',
  720: 'The prologue, reworked after playing it',
  790: 'The contributor guide cut down and kept accurate',
  746: 'Small defects the automated loop finds and fixes',
  833: 'Ideas for new features and improvements, gathered in one place',
  // Filed 13–22 September, placed when the roadmap caught up with them
  706: 'Top-tier hulls that cost a third of everything a navy earns in a match',
  839: 'The computer opponent building carriers and flying their craft',
  869: 'The seabed’s rocks, vents and kelp rebuilt from scripts',
  871: 'Two Knights hulls with a few faces pointing the wrong way',
  876: 'Seabed props drawn bigger than the size they were checked at',
  878: 'Three seabed props with faces pointing the wrong way',
  879: 'Seabed props that disagree with their written descriptions',
  872: 'A roster description that disagrees with its own table',
  807: 'A clearer, more beautiful look for the ocean you fight in',
  866: 'Every layer of the map drawn at a brightness it has earned',
  867: 'Jellyfish fields and fry shoals drawn as clouds of dots',
  868: 'Identified sea life drawn in dots, denser the better you know it',
  854: 'The computer opponent ordering ships past the fleet limit',
  857: 'A hidden clock that kept measuring itself every second',
  858: 'A test note that blamed the wrong cause for a redraw',
  863: 'Small craft that shove their own carrier into enemy guns',
  // Phase 13 — worked after the re-plan, placed when the roadmap caught up
  974: 'A full audit of how the game is drawn, and eight upgrades ranked by what they buy',
  882: 'Ships and buildings drawn bigger than the size they were checked at',
  883: 'A ruined dome on the seabed rebuilt as the broken shard it was meant to be',
  947: 'The Directorate’s refinery rebuilt as one building, not a kit of parts',
  1079: 'Your own fleet drawn in batches, so a full fleet stays smooth',
  1107: 'The Consortium’s whole fleet given painted, worn surfaces',
  1108: 'The Directorate’s painted surfaces, on its first ship',
  1109: 'The Knights’ painted surfaces, on their first ship',
  1110: 'The Commune’s painted surfaces, on its first ship',
  1111: 'Soft shadow baked into the creases of the first ship',
  1103: 'Fine silt and ripples on the seabed, in every match',
  1104: 'The thermocline drawn on the seabed as a contour line',
  1105: 'Passages under a rock roof, drawn so you can see the roof and the way through',
  1106: 'A seabed that read as a checkerboard of squares',
  1139: 'Every mission map drawn in natural shapes rather than rectangles',
  1137: 'The Kelp Labyrinth drawn in natural shapes',
  1138: 'The Abyssal Rift Corridor drawn in natural shapes',
  1132: 'Depth ordered with the camera and the mouse, instead of dive and rise buttons',
  946: 'The computer opponent’s ships chasing off alone while the rest gathered',
  1090: 'Torpedo ships that never left the yard they were built in',
  1092: 'Ships that reloaded the wrong number of torpedoes',
  1286: 'The computer opponent asking forever for a building it was never allowed',
  963: 'The multiplayer server moved to a new version of its framework',
  1278: 'Finished matches that never let go of their memory',
  1301: 'A security lock that did not cover joining a match',
  1310: 'A blocked website that could still open a match room',
  1357: 'This page, split from the full internal version so it shows only what is public',
  // Phase 14
  1449: 'The Rift as one continuous ocean, starting with the first mission',
  1469: 'Design documents that disagreed on where places in the Rift sit',
  1488: 'Seabed props popping in and out as you crossed into a mission',
  1491: 'The seabed shifting as you crossed into a mission',
  1495: 'A two-second freeze as a mission began',
  1496: 'A reconnect that redrew the whole seabed differently',
  1532: 'The first mission made to read clearly in play',
  1533: 'A landmark for the first mission’s upper hall',
  1536: 'The dark of unlistened water drawn more evenly',
  1540: 'The first mission timed on a real graphics card',
  1551: 'That darker water timed on a real graphics card',
  1467: 'Ships that bank, leave wakes, flash when they fire and show their hits, with steam and scattering shoals',
  1531: 'Enemy ships you know well enough drawn as the real ships they are',
  1539: 'Enemy buildings you know well enough drawn as the real buildings they are',
  1555: 'Ore beds on the seabed where resources lie, lit while you mine them',
  1438: 'The Verger, built for three more navies',
  1439: 'The Acolyte, built for three more navies',
  1440: 'The Thurible, built for three more navies',
  1441: 'The Lure, built for three more navies',
  1442: 'A check that every ship a navy can build has a model',
  1554: 'Hazard zones drawn with stray diagonal lines',
  1556: 'Rings that ran off the edge of the map into nothing',
  1558: 'The minimap’s view box collapsing at the edge of the map',
  1559: 'A texture that striped the seabed with diagonal lines',
  // Phase 15
  1505: 'Every other mission and map placed in the one continuous Rift',
  1557: 'Map markings painted over ships and buildings instead of behind them',
  1560: 'Sand ripples that all run the same way, on every map',
  1583: 'The sound ring drawn across the roof of the building it surrounds',
  1573: 'Seabed scour marks that still ran the old way after the sand ripples turned',
  1582: 'Four ships made the Directorate’s own, as its roster says',
  1610: 'A flaky check on the map’s first framing, made steady',
  1611: 'Feedback from playing the tutorial, worked through',
  1622: 'Measuring the orders panel while a hold countdown ticks',
  1668: 'The orders panel kept clear of your depth readout',
  1681: 'A flaky check on where a marker’s name sits, to be made steady',
  1687: 'The test suite running on Windows as well as it does elsewhere',
  1692: 'The map’s markings kept quick to draw when the camera sits close',
  1693: 'A resumed mission no longer flashing the wrong controls before it loads',
  1697: 'The match clock and fleet count showing nothing false before the match loads',
  1701: 'The key hints no longer offering orders a mission does not allow',
  1708: 'The project’s independent reviewer able to start in another coding tool',
  1719: 'A resumed skirmish showing no false zeros for noise, resources or fleet before it loads',
  1721: 'The sonar ping button saying why a mission has switched it off',
  1732: 'The decoy button saying why it is waiting between decoys',
  1735: 'The decoy buttons judging readiness by every selected ship, not just the first',
  1740: 'The Chorister’s small wings sitting clear of its hull instead of joined to it',
  1742: 'The model checks passing on every computer, not only the one the ships were made on',
  1745: 'A tutorial loading check that failed once on a slow test machine',
  1759: 'A tunnel’s route line on the chart running across the tunnel instead of along it',
  1762: 'The mission log no longer covering the end of the hint line',
  1722: 'The project’s rules for merging without a person checked by machine',
  1724: 'The project’s independent reviewer checking every rule that limits it',
  1725: 'The project’s freeze on balance changes kept from merging without a person',
  1726: 'Every fix showing its test failing before the fix',
  1727: 'A problem fixed twice gets fixed for every case at once',
  1728: 'A wrong date corrected in the project’s notes on how it runs',
  1756: 'The owner confirming the extra review rounds allowed for the free-water study',
  1804: 'The project’s borrowed 3D-engine guidance brought up to date with the engine version the game now runs',
  1599: 'A score that plays through the match and swells when your fleet is loud',
  1657: 'The score’s held-breath note going silent on a phone’s speaker setting',
  1651: 'Store art drawn from the game’s own logo',
  1431: 'The Bulwark’s four stacks standing clear of the deck',
  1433: 'A seam on the Derrick running inside its own hull',
  1481: 'The Derrick’s seam hanging out past the ends of its hull',
  1447: 'Hull trim that kinked on tapering round parts',
  1501: 'Squat round parts of a hull wrapped the wrong way',
  1450: 'A look at which lighting and shader tools the project should borrow',
  1483: 'A set of decisions left for the owner after a review of the loop’s sessions',
  // Phase 16
  1593: 'The prologue’s orders panel cutting off its list of withheld orders',
  1594: 'The prologue never saying the way north is the service lock',
  1613: 'A kind, plain message when the server is down, and the same care for the game’s other failure screens',
  1617: 'Names for the other missions’ markers on the chart',
  1662: 'A marker’s name sometimes covering a ship, and sometimes missing when its ring is very wide',
  1619: 'Tend’s orders panel hiding its list of withheld orders late in the mission',
  1621: 'Conclave Chord’s orders panel cutting off its last rows late in the mission',
  1634: 'Sorrowgate’s orders panel spilling out of the room at larger interface sizes',
  1650: 'The orders panel covering the depth ribbon’s labels',
  // Later
  1637: 'Three new looks for the game’s scenes, with the owner choosing which to follow',
  1694: 'A test patch of open water: a crater and a kelp jungle, with a camera and fleet free to move in every direction',
  1782: 'The extra review rounds granted to the open-water trial reaching all of its later passes',
  1789: 'The open-water trial’s polygon budget leaving out its newest sea creature',
  1785: 'The four remaining fleet-wide upgrades and a rank for each ship, from the progression design',
  1871: 'Computer-run navies buying the four remaining fleet upgrades, held until balance work thaws',
  1792: 'A damaged armoured ship still giving away its armour to a listener that tracks it',
  1780: 'The open-water trial’s giant ray looking like a sliver instead of a body',
  1812: 'Parts of a ship’s hull that are mirrored copies drawing nearly black in the game view',
  1820: 'The saved pictures of the richer water look being taken before the ships’ new navy surface, so they no longer matched the game',
  1828: 'The start-up check passing even when the game would run on an older 3D engine than the one it asks for',
  1880: 'A label that marks visual-look work so the automatic loop leaves it for the owner',
  1829: 'A flat black shape filling the top left of the screen at the close camera beside a Corvette, on the richer water look',
  1832: 'On the richer graphics setting, a glass roof over your own ship staying clear of the water that covers everything else',
  1816: 'On the richer graphics setting, the dark discs under marks showing over shallow water that the standard look keeps clear',
  1823: 'On the richer graphics setting, a faint disc under a mark still showing over the shallow water of three biomes',
  1842: 'On the richer graphics setting, the searchlights still waiting on a measured frame time and a look at a beam falling on rock',
  1849: 'On the richer graphics setting, the blades of fins and flanks still waiting on the owner to accept how they look',
  1840: 'A ship at rest no longer swinging round to face a nudge when another ship sails past it',
  1893: 'The contact log’s rows spilling out of their panel when the interface is scaled to 200%',
  1895: 'The interface mock-up pictures still showing the contact log’s old tier column',
  1901: 'The interface mock-up pictures’ contact log showing the bearing and a spaced range, as the real log does',
  1898: 'The contact log and the mission log following the text-size rule that floating panels share',
  1903: 'The contact log writing a range such as 2,400 m with its comma',
  1905: 'The colour-blind palette check for blue-yellow vision having no red-green axis to test against',
  1906: 'Embers left over from the old scene when the seabed dressing is rebuilt',
  1777: 'The opening view of the open-water patch showing no sea life large enough to see',
  1600: 'Whether picking and ordering should make any interface sound',
  1601: 'How big the game’s sound files may be, and how they load',
  1603: 'The score going almost silent on a phone’s speaker setting',
  1853: 'On the richer graphics setting, every map’s vents breathing lit smoke, as the open-water trial’s already does',
  1854: 'Making sure the glow of the world’s lights can never be mistaken for a faction’s colour, for players with colour-vision differences',
  1855: 'On the richer graphics setting, drifting specks inside a searchlight beam catching its light',
  1857: 'On the richer graphics setting, the deep fish’s glowing spots becoming real light in the water',
  1858: 'Placing the open-water trial’s drifting sea life by how deep it lives, so a glance says how deep a ship is',
  1859: 'A slow river of small lanterns far out over the open-water bowl',
  1860: 'A second colour of lantern jelly, in blue or green',
  1861: 'Whether a glowing jelly should light up the fish and ships that pass near it',
  1862: 'Whether the water’s glow should answer a ship, with a lit wake or a flare where a ping passes',
  1863: 'The owner’s verdict on a handful of lights from the last look change, read on a real graphics card',
  1867: 'A great manta ray gliding overhead, seen from below, in the open-water trial',
  1870: 'The manta’s last two checks: a speed run on a real graphics card, and whether its pale belly reads as the target’s mid tone',
  1876: 'A deep fish’s far glowing spot no longer shining through its body when seen side-on',
  1908: 'On the richer graphics setting, a vent field’s own glow no longer flooding a low camera’s view',
  1856: 'A dark school of fish passing in front of the vent’s glow, seen as silhouettes',
  1888: 'A rock’s shadow in a searchlight beam having a jagged, toothed edge instead of a soft line',
  1889: 'The searchlight shadow frames still to be judged on a real graphics card, and the lights not yet built',
  1882: 'A field of Tetherjelly being easier to pick out on the chart from far away',
  1913: 'The lantern jelly’s colour being too close to other colours for players with blue-yellow colour blindness',
  1914: 'Several console and ore colours being too close together for players with blue-yellow colour blindness',
  1934: 'The camera panel in the open-water trial showing its text at the wrong size',
  1937: 'Your own ships’ range in the contact log being rounded and marked approximate, though it is exact',
  1940: 'Three lines in the colour-blindness notes still saying the owner’s look is owed, after the owner gave it',
  1966: 'A contact row saying its bearing is unknown where the design prints nothing',
  1969: 'The destination panel in open water ignoring the text-size setting',
  1971: 'Rings on the chart marking where to deliver, reaching past the area the mission actually counts',
  1977: 'The propellers on two ships sitting where nothing but their own housing is around them',
  1978: 'A ship’s drive drums being measured at the wrong size when its model is built',
  2002: 'The propellers on the Gantry sitting where nothing but their own housing is around them',
  1986: 'A design note claiming one fleet’s models break no shape rule, when seven parts of one ship do on purpose',
  1959: 'A player’s screen giving away enough about contacts to work out the match’s random seed',
  1960: 'Making a match room costing the server enough that a flood of requests could starve live matches',
  1961: 'A single connection being able to hold open a running match, with no limit on how many rooms exist',
  1916: 'Borrowed guidance on finding bugs, writing instructions and interviewing the owner, added to the project',
  1941: 'The project’s automatic helpers learning the names of the GitHub tools, with automatic merging switched off',
  1944: 'The project’s automatic helpers learning one more name for the GitHub tools',
  1946: 'Look-change work being handed to whichever helper suits it, not always the same one',
  1951: 'The notes on 3D ship building naming the model that actually builds the ships',
  1952: 'One shared tool for comparing two screenshots when judging a look change',
  1953: 'A fix so a resumed work session no longer throws away an unsaved change to the install list',
  1939: 'Screenshots of the new sea-life depths still to be taken on a real graphics card',
  1988: 'The grey height and depth lines being taken off the sea floor',
  1994: 'A depth charge going to the depth of the ship or structure under the pointer, so it can reach one on the deep floor',
  1993: 'The flat red outlines, foot rings and ghost marks being removed from the world view, since they look wrong from a low camera',
  2001: 'Clicking empty water and selecting a ship’s old track that is no longer drawn',
  1989: 'A speck of drifting snow close to the camera in a light beam showing as a large disc',
  2015: 'A distant glow of light possibly showing over the survey chart’s ink at the Crater, to be checked first',
  2017: 'The ground beyond the Crater’s edge showing a faint step against the open water at the survey view',
  2019: 'A test of the drawn marks failing once without cause, to find what moved between two frames',
  2034: 'Some sentences and checks about the pointed arch that went out of date once it landed',
  2047: 'Loose ends left open when the tall arch was merged',
  2035: 'A ship-model comparison tool claiming a model had changed when set against itself',
  2051: 'Whether the narrow waists on Directorate ships need to show up on the most zoomed-out chart',
  2059: 'A leftover piece of ship-building code that nothing uses since the Submersible was redrawn',
  2062: 'Two more leftover ship-building options that nothing uses since the Submersible was redrawn',
  2070: 'Three ship-building notes quoted an old figure for how a Verger shows up; the notes were corrected',
  2071: 'Two more ship-building notes quoted an old figure for how a Directorate ship shows up',
  2082: 'A ship-shape check skipping the narrow-waist rule on the smallest ships, so it misread their outlines',
  2083: 'One ship-building note quoting an old figure for how a Verger compares with its nearest neighbour',
  2088: 'Ship-building notes that quote comparison figures going out of date whenever another ship is redrawn',
  2087: 'The game freezing for a moment after the camera jumps, and the High look costing more processor time',
  2089: 'The check that guards automatic merges failing to start for five days, so no change got its verdict',
  2092: 'The agent instructions explaining why saving work to GitHub was refused, and how to fix it',
  2086: 'Two security protections for the playtest server: capped logs and a pinned web-proxy image',
  2037: 'Making sure the distant glow at the Crater stays under the survey chart’s ink',
  2098: 'The ship-plan tool counting a mirrored hull’s limbs differently on each side, which can shift how a hull ranks',
  2117: 'The two sides of a ship being cut slightly differently where its hull curves, so port and starboard do not match',
  2119: 'The Harvester’s bow marking sitting a few centimetres off the hull on one corner',
  2141: 'Six marking plates on the Bulwark and the Abyssal Submersible sitting a few centimetres off the hull at one corner',
  2103: 'A test of whether the automatic loop does as well with less thinking effort per step, at lower cost',
  2104: 'A test of whether the length limit on the loop’s change write-ups makes every one the same length',
  2132: 'A tutorial loading check that failed once in a while because it counted scenery before all of it had loaded',
  2136: 'The top-down outline of a symmetrical ship coming out slightly different on its port and starboard sides near the bow and stern',
  2023: 'Making each fleet recognisable from its outline alone, without colour',
  1956: 'The Consortium’s line ship, the Caisson, being rebuilt so its hull reads as one piece',
  1919: 'A test of whether the borrowed bug-finding guidance changes how a fix gets made',
  1920: 'A security review of the game server before the public playtest is switched on',
  1921: 'Marking the project’s guidance that only a person starts, so it stops loading in every session',
  1922: 'Mission objectives that point at a place on the chart without saying its name',
  1923: 'Four chart rings marking where a ship is loaded that extend past the area where loading works',
  1925: 'Whether the Spinner, the Lure and the Submersible should show the same blade look as the Corvette',
  1926: 'A ship’s searchlight lighting kelp and vent stacks it shines on',
  1927: 'Kelp and vent stacks casting a shadow in a searchlight beam',
  1928: 'A ship in another ship’s searchlight casting a shadow on the ship behind it',
  1929: 'Your own bases throwing work lights and floodlights',
  2146: 'A note in the Commune ship-building code miscounting which ships take their colour from the membrane finish',
  2150: 'The High look freezing the game for up to a fifth of a second after the camera jumps',
  2156: 'The game re-checking every triangle of the sea floor to place the listener, causing half-second hitches about once a second',
  2168: 'Four test drives that could mistake the graphics load clearing after a camera jump for a freeze, so their readings get a pause first',
  2187: 'Fourteen parts on a few ships and seabed props drawn with their inside faces out, and no check that would have caught it',
  2151: 'The Knights’ ships looking purple instead of pale metal on a real graphics card',
  2154: 'Making the looks the owner accepted on 13 December permanent, and recording their checks',
  2158: 'Three small leftovers from the pale-metal fix, each waiting for the owner’s call on the look',
  2175: 'Checking the eight finished steps of the richer look on a real graphics card, then deciding whether the whole richer look becomes the default',
  2177: 'A ship’s searchlight beams starting in open water beside the hull instead of at a lamp on it',
  2185: 'A ship’s own searchlight beams lighting its bow and casting its shadow, as another ship’s beams would',
  2189: 'The Commune’s growth rings being thin open bands, so a grazing camera could see through their backs',
  2193: 'Three small leftovers from the ring fix, found by the hull review: false contacts, rings that draw nothing, and rings still open',
  2195: 'The Vent Tap’s clamp ring hanging near its chimney without touching it, on all four navies',
  2197: 'Deciding what the Harvesters’ searchlight beams should show, after the owner accepted every other ship’s beams',
  2198: 'The project’s merge and data-loss rules enforced by settings and GitHub instead of by a helper reading them',
  2205: 'The rules that guard the project’s main copy, still to be switched on in GitHub by the owner',
  2207: 'A leftover setting nothing reads being dropped from the playtest server’s setup',
  2211: 'A vent’s glow being measured at a different chimney from the one the design names',
  2216: 'A ship being lit by the vent beside it, and casting a soft shadow in its own shape on the sea floor',
  2218: 'The mine and decoy buttons staying lit on mission ships that cannot use them, with no reason given',
  2219: 'A long explanation of a refused order running off the screen at the largest text size',
  2222: 'The mission log covering the bottom of the depth ladder and its reading in a narrow window',
  2223: 'The hint line’s backing sliding a little way under the corner of the mission log',
  2227: 'Cracked rock on the vent floors, and a few long ridges on the silt instead of even stripes of dunes',
  2229: 'The sound you hear not matching the sound that was designed: silent open water, droning contacts, and an exposure warning that is too quiet',
  2231: 'The Sounder’s call, so low it has no direction, that should be heard before anything else gives it away',
  2232: 'Two missions where the thing you are about to lose should be heard failing, and is not',
  2233: 'Losing a ship or a building with no sound, and nothing in the log to say it was yours',
  2234: 'An eruption that can destroy a harvester without a sound or a line in the log',
  2235: 'A creature turning on one of your ships with no sound to warn you',
  2236: 'Beats and rhythms in thirteen missions blurred together, so you cannot hear one stop',
  2237: 'The ring that should spread from your ship when it pings, designed but never drawn',
  2238: 'Two design documents promising differences in loudness that the game cannot play yet',
  2239: 'Six smaller sounds still missing, from the whoomp of crossing the thermocline to a mission’s bells',
  2240: 'An identified torpedo or depth charge being listed in the log only as a contact',
  2241: 'A picket pinging every 23 seconds, when the rhythm an enemy can learn is meant to be 20',
  2242: 'The game not noticing when the server goes quiet, and letting the chart fade without a word',
  2186: 'Each ship throwing a single searchlight from its front, with the owner still to say which ships get a mast beam instead',
  2178: 'Giving each navy its own look for the in-match control panel, in the material of its concept art',
  2181: 'The cost line on a greyed-out order button being too faint to read',
  2182: 'Whether a navy’s control panel may move its gauges to new places, or only change how they look',
  2161: 'A rule settled for how a colour-grading change to the look applies to both the Low and High graphics settings',
  2246: 'Torpedoes and Directorate ships slipping into a shared beat, when each should keep its own uneven time',
  2247: 'Long ridges mixed with the old dunes on the silt, and fainter cracks on the vent floors',
  2248: 'The Directorate’s ships in dark, overlapping shells with pale edges',
  2251: 'Edge strips on ten of the Knights’ ships that can flicker against the plate beneath them',
  2254: 'Contacts you already know sounding louder than the warning that you have been exposed',
  2255: 'The Knights’ ships in matte pale metal, with sharp ground edges and crystal cut like stones',
  2258: 'The Directorate’s and the Knights’ buildings matched to the new look of their ships',
  2259: 'A destroyed ship or building vanishing from the world view with nothing to show it',
  2261: 'The sea sounding quieter on some high-end audio devices than it was meant to',
  2262: 'A resonance storm that can destroy a harvester without a sound or a line in the log',
  2264: 'The control panel’s bending glass holding a match to 20 frames a second',
  2265: 'The arch at Sorrowgate standing in the tutorial for every player, where the first order sends you',
  2267: 'Coloured stripes crossing the open water on both sides of the map in the High look',
  2272: 'The Clarion, first of the Knights’ flat-backed ships to be cut to the new shape',
  2273: 'The new cut shape for the Lance, Reciter, Responsory, Herald and Versicle',
  2274: 'The new cut shape for the Knights’ Antiphon, Cantus, Chorister, Offertory and Verger',
  2276: 'A skirmish that never ends if the last two Bastions fall at the same instant',
  2280: 'The Commune’s ships and buildings with bands of growth, veined leaf fins and pale rings',
  2283: 'The depth charge button staying lit for ships that have no charge to drop',
  2286: 'Leftover ship-building code to clear away once the Directorate’s ships have their new shells',
  2290: 'The project’s automatic checks taking nearly eight minutes, most of it in two slow places',
  2293: 'Three more checks on the work: before it is saved, when it is put forward, and once a week',
  2294: 'The instructions the project’s automated helper reads, trimmed and kept from growing back',
  2296: 'The Consortium’s ships and buildings in rusted plates, stencilled numbers and worn working yellow',
  2297: 'The Directorate’s ships no longer shining white when seen low and from the side',
  2298: 'The project’s checks skipping a change when a newer one arrives behind it',
  2303: 'Drawing checks that failed now and then because the machine running them was slow',
  2305: 'The Clarion’s horn drawn with no inside wall, and its crystal floating loose in the mouth',
  2306: 'Two scheduled checks on the project, waiting for the owner to switch them on',
  2309: 'The Consortium’s yellow paint dimming with the lamps when a ship goes silent',
  2314: 'The Responsory’s two rings hanging beside the ship with nothing holding them',
  2318: 'The pale edges on the Directorate’s ships no longer burning white when seen from low down',
  2319: 'A fleet with one of every ship asking more of the Low look than its budget allows',
  2321: 'A lamp hidden behind a plate cutting a dark patch in the glow in the Low look',
  2323: 'The lamps on a silent Consortium ship no longer shining white when seen from low down',
  2329: 'The lamps on a silent Directorate ship no longer shining white when seen from low down',
  2333: 'Checking that silent Commune and Knights ships stay dark when seen from low down',
  2337: 'A ship carried inside another still being drawn in the world view',
  2341: 'The orders panel running off the edge of a narrow window when the text is enlarged',
  2342: 'The Chorister’s portrait still showing the ship before its new cut shape',
  2344: 'The orders panel and both logs showing flat grey where the other glass panels show the water',
  2345: 'A rematch against the AI that never starts',
  2348: 'A match that stops drawing in the version of the game its makers test with',
  2356: 'The Directorate’s Sentinel Turret floating just above the seabed',
  2360: 'A note on how light falls with depth that was true of a ship’s side but not its back',
  2361: 'The map’s colours hanging over the horizon as a block when seen from low down in the High look',
  2366: 'Kelp beds that slow and hide your ships, with almost no kelp growing in them',
  2367: 'Schools, glowing plankton and deep fish on the maps you play, not only in the test ocean',
  2368: 'The Kelp Labyrinth’s walls and bases raised from the seabed, so its maze is more than flat ground',
  2369: 'The High look missing from most of the campaign’s maps',
  2370: 'The test ocean’s smoother camera on every map, and a first map played in three dimensions',
  2371: 'A wreck, a dead pipeline, an abandoned mining rig and other signs that people were here',
  2372: 'Tentacles buried in the seabed, and glowing shoals that are hard to tell from drifting snow',
  2373: 'Rocks and plants gathered into groves and rubble, so each spot on a map looks like a place',
  2374: 'The wall under the edge of a map showing nearly black in the High look',
  2375: 'A right click on the control panel sending your ship to the water behind it',
  2377: 'A check on the test ocean’s sea life measuring from where the screen’s panels used to be',
  2378: 'The High look missing from the stonework and the arch in the first mission',
  2381: 'The Commune’s gardens growing in rows, as a farm does',
  2382: 'A ship sent home stopping at the foot of the ledge its base stands on',
  2383: 'Copying text with Ctrl and C while a ship is selected also dropping a depth charge',
  1574: 'The game online, played by people who did not build it, and its first tagged version',
};

export const sprints = {
  'Sprint 1':
    'The world on paper: the design bible, the four navies, the rules of sound and depth, and the first playable scaffold.',
  'Sprint 2':
    'Depth became an order, the game got its sound, the map grew sea life and hazards, and an AI opponent made it playable alone.',
  'Sprint 3':
    'Currents and kelp with real teeth, combat built in full, all twenty-nine campaign missions, and the new 3D view of the ocean.',
  'Sprint 4':
    'Every navy got a fleet of its own, the chart learned to go dark where nothing of yours is listening, and kelp became something you harvest and hide in.',
};

export const footer = {
  note: 'Gameplay footage and the stories of the Rift are on their way. Until then, the roadmap is the game.',
  provenance: 'Every state on this page is read from the issue tracker when the page is built.',
};
