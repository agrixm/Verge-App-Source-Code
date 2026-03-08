export interface MapNode {
  id: string;
  name: string;
  x: number;
  y: number;
  latitude?: number;
  longitude?: number;
  type: 'checkpoint' | 'destination' | 'point';
}

/**
 * GPS ↔ SVG Coordinate System
 * ─────────────────────────────────────────────────────────────────────────
 *  Map image : mapbg.jpeg  →  1472 × 704 px  (landscape, north ≈ top)
 *
 *  GPS Bounds (corners of the rendered image):
 *    NW (top-left)     : 28.920096888990226 N, 77.12755221887541 E  →  svg (0, 0)
 *    SE (bottom-right) : 28.917799304592037 N, 77.13308239671412 E  →  svg (1472, 704)
 *
 *  Geo Centre           : 28.918934256032912 N, 77.13046853540138 E  →  svg (776, 356)
 *
 *  Linear mapping (no rotation correction needed — map is north-up):
 *    x = (lon - 77.12755221887541) / 0.00552017783871  * 1472
 *    y = (28.920096888990226 - lat) / 0.00229758439823 * 704
 *
 * Road layout (from image analysis):
 *  - Main academic building (red roof) occupies centre ~(380-900, 80-380)
 *  - Internal E-W roads run through the campus at y≈200 and y≈380
 *  - A curving perimeter road runs along the south/SW edge (~y 430-600)
 *  - North road in the top portion connects the NW entrance to centre
 *  - Right-side (east) vertical road links north & south at ~x 1060-1200
 *  - Accommodation blocks are in the NE and SE quadrants
 */

export const MAP_NODES: MapNode[] = [
  // ─── Destinations ───────────────────────────────────────────
  { id: 'DEST_Hardware', name: 'Hardware Event', x: 396, y: 237, type: 'destination' },
  { id: 'DEST_RoyalCafe', name: 'Royal Cafe', x: 959, y: 272, type: 'destination' },
  { id: 'DEST_Hackathon', name: 'Hackathon', x: 770, y: 471, type: 'destination' },
  { id: 'DEST_Inventorise', name: 'Inventorise', x: 771, y: 338, type: 'destination' },
  { id: 'DEST_GirlsStay', name: 'Girls Stay', x: 346, y: 526, type: 'destination' },
  { id: 'DEST_BunnyKitchen', name: 'Bunny Kitchen', x: 346, y: 526, type: 'destination' },
  { id: 'DEST_BoysStay', name: 'Boys Stay', x: 157, y: 194, type: 'destination' },
  { id: 'DEST_Registration', name: 'Registration', x: 104, y: 68, type: 'destination' },

  // ─── Path Nodes (Grey Nodes) ─────────────────────────
  { id: 'N1', name: 'N1', x: 185, y: 52, type: 'point' },
  { id: 'N2', name: 'N2', x: 214, y: 52, type: 'point' },
  { id: 'N3', name: 'N3', x: 244, y: 57, type: 'point' },
  { id: 'N4', name: 'N4', x: 252, y: 91, type: 'point' },
  { id: 'N5', name: 'N5', x: 252, y: 116, type: 'point' },
  { id: 'N6', name: 'N6', x: 247, y: 151, type: 'point' },
  { id: 'N7', name: 'N7', x: 247, y: 177, type: 'point' },
  { id: 'N8', name: 'N8', x: 244, y: 200, type: 'point' },
  { id: 'N9', name: 'N9', x: 244, y: 242, type: 'point' },
  { id: 'N10', name: 'N10', x: 243, y: 270, type: 'point' },
  { id: 'N11', name: 'N11', x: 241, y: 296, type: 'point' },
  { id: 'N12', name: 'N12', x: 239, y: 324, type: 'point' },
  { id: 'N13', name: 'N13', x: 240, y: 348, type: 'point' },
  { id: 'N14', name: 'N14', x: 239, y: 373, type: 'point' },
  { id: 'N15', name: 'N15', x: 238, y: 399, type: 'point' },
  { id: 'N16', name: 'N16', x: 238, y: 422, type: 'point' },
  { id: 'N17', name: 'N17', x: 236, y: 436, type: 'point' },
  { id: 'N18', name: 'N18', x: 262, y: 437, type: 'point' },
  { id: 'N19', name: 'N19', x: 285, y: 441, type: 'point' },
  { id: 'N20', name: 'N20', x: 308, y: 441, type: 'point' },
  { id: 'N21', name: 'N21', x: 342, y: 444, type: 'point' },
  { id: 'N22', name: 'N22', x: 342, y: 460, type: 'point' },
  { id: 'N23', name: 'N23', x: 216, y: 198, type: 'point' },
  { id: 'N24', name: 'N24', x: 274, y: 198, type: 'point' },
  { id: 'N25', name: 'N25', x: 294, y: 200, type: 'point' },
  { id: 'N26', name: 'N26', x: 273, y: 65, type: 'point' },
  { id: 'N27', name: 'N27', x: 288, y: 72, type: 'point' },
  { id: 'N28', name: 'N28', x: 299, y: 76, type: 'point' },
  { id: 'N29', name: 'N29', x: 307, y: 80, type: 'point' },
  { id: 'N30', name: 'N30', x: 320, y: 86, type: 'point' },
  { id: 'N31', name: 'N31', x: 328, y: 91, type: 'point' },
  { id: 'N32', name: 'N32', x: 339, y: 95, type: 'point' },
  { id: 'N33', name: 'N33', x: 352, y: 100, type: 'point' },
  { id: 'N34', name: 'N34', x: 361, y: 108, type: 'point' },
  { id: 'N35', name: 'N35', x: 374, y: 115, type: 'point' },
  { id: 'N36', name: 'N36', x: 388, y: 121, type: 'point' },
  { id: 'N37', name: 'N37', x: 400, y: 124, type: 'point' },
  { id: 'N38', name: 'N38', x: 420, y: 136, type: 'point' },
  { id: 'N39', name: 'N39', x: 434, y: 144, type: 'point' },
  { id: 'N40', name: 'N40', x: 448, y: 150, type: 'point' },
  { id: 'N41', name: 'N41', x: 464, y: 156, type: 'point' },
  { id: 'N42', name: 'N42', x: 477, y: 164, type: 'point' },
  { id: 'N43', name: 'N43', x: 492, y: 171, type: 'point' },
  { id: 'N44', name: 'N44', x: 508, y: 176, type: 'point' },
  { id: 'N45', name: 'N45', x: 524, y: 181, type: 'point' },
  { id: 'N46', name: 'N46', x: 539, y: 188, type: 'point' },
  { id: 'N47', name: 'N47', x: 562, y: 194, type: 'point' },
  { id: 'N48', name: 'N48', x: 581, y: 199, type: 'point' },
  { id: 'N49', name: 'N49', x: 599, y: 202, type: 'point' },
  { id: 'N50', name: 'N50', x: 616, y: 204, type: 'point' },
  { id: 'N51', name: 'N51', x: 633, y: 205, type: 'point' },
  { id: 'N52', name: 'N52', x: 648, y: 208, type: 'point' },
  { id: 'N53', name: 'N53', x: 669, y: 211, type: 'point' },
  { id: 'N54', name: 'N54', x: 685, y: 213, type: 'point' },
  { id: 'N55', name: 'N55', x: 708, y: 216, type: 'point' },
  { id: 'N56', name: 'N56', x: 727, y: 216, type: 'point' },
  { id: 'N57', name: 'N57', x: 739, y: 216, type: 'point' },
  { id: 'N58', name: 'N58', x: 749, y: 218, type: 'point' },
  { id: 'N59', name: 'N59', x: 760, y: 219, type: 'point' },
  { id: 'N60', name: 'N60', x: 767, y: 219, type: 'point' },
  { id: 'N61', name: 'N61', x: 768, y: 232, type: 'point' },
  { id: 'N62', name: 'N62', x: 767, y: 244, type: 'point' },
  { id: 'N63', name: 'N63', x: 767, y: 260, type: 'point' },
  { id: 'N64', name: 'N64', x: 767, y: 276, type: 'point' },
  { id: 'N65', name: 'N65', x: 768, y: 285, type: 'point' },
  { id: 'N66', name: 'N66', x: 768, y: 303, type: 'point' },
  { id: 'N67', name: 'N67', x: 768, y: 320, type: 'point' },
  { id: 'N68', name: 'N68', x: 768, y: 332, type: 'point' },
  { id: 'N69', name: 'N69', x: 768, y: 350, type: 'point' },
  { id: 'N70', name: 'N70', x: 768, y: 368, type: 'point' },
  { id: 'N71', name: 'N71', x: 783, y: 225, type: 'point' },
  { id: 'N72', name: 'N72', x: 809, y: 228, type: 'point' },
  { id: 'N73', name: 'N73', x: 828, y: 228, type: 'point' },
  { id: 'N74', name: 'N74', x: 846, y: 228, type: 'point' },
  { id: 'N75', name: 'N75', x: 860, y: 229, type: 'point' },
  { id: 'N76', name: 'N76', x: 876, y: 229, type: 'point' },
  { id: 'N77', name: 'N77', x: 890, y: 229, type: 'point' },
  { id: 'N78', name: 'N78', x: 907, y: 229, type: 'point' },
  { id: 'N79', name: 'N79', x: 920, y: 231, type: 'point' },
  { id: 'N80', name: 'N80', x: 932, y: 232, type: 'point' },
  { id: 'N81', name: 'N81', x: 948, y: 233, type: 'point' },
  { id: 'N82', name: 'N82', x: 959, y: 234, type: 'point' },
  { id: 'N83', name: 'N83', x: 959, y: 240, type: 'point' },
  { id: 'N84', name: 'N84', x: 244, y: 190, type: 'point' },
  { id: 'N85', name: 'N85', x: 257, y: 197, type: 'point' },
  { id: 'N86', name: 'N86', x: 266, y: 198, type: 'point' },
];

/**
 * Route Graph — joining the grey nodes together as the user mapped.
 */
export const ROUTE_GRAPH: { [key: string]: string[] } = {
  // Main vertical left road (N1 down to N17)
  N1: ['N2'],
  N2: ['N1', 'N3'],
  N3: ['N2', 'N4'],
  N4: ['N3', 'N5', 'N26'],
  N5: ['N4', 'N6'],
  N6: ['N5', 'N7'],
  N7: ['N6', 'N8'],
  N8: ['N7', 'N84'],
  N84: ['N8', 'N23', 'N9'],
  N9: ['N84', 'N10'],
  N10: ['N9', 'N11'],
  N11: ['N10', 'N12'],
  N12: ['N11', 'N13'],
  N13: ['N12', 'N14'],
  N14: ['N13', 'N15'],
  N15: ['N14', 'N16'],
  N16: ['N15', 'N17'],
  N17: ['N16', 'N18'],

  // Bottom horizontal path curve
  N18: ['N17', 'N19'],
  N19: ['N18', 'N20'],
  N20: ['N19', 'N21'],
  N21: ['N20', 'N22'],
  N22: ['N21'],

  // Left intersection around N84
  N23: ['N84'],
  N85: ['N84', 'N86'],
  N86: ['N85', 'N24'],
  N24: ['N86', 'N25'],
  N25: ['N24'],

  // Curving path spanning through the middle (N26 -> N60)
  N26: ['N4', 'N27'],
  N27: ['N26', 'N28'],
  N28: ['N27', 'N29'],
  N29: ['N28', 'N30'],
  N30: ['N29', 'N31'],
  N31: ['N30', 'N32'],
  N32: ['N31', 'N33'],
  N33: ['N32', 'N34'],
  N34: ['N33', 'N35'],
  N35: ['N34', 'N36'],
  N36: ['N35', 'N37'],
  N37: ['N36', 'N38'],
  N38: ['N37', 'N39'],
  N39: ['N38', 'N40'],
  N40: ['N39', 'N41'],
  N41: ['N40', 'N42'],
  N42: ['N41', 'N43'],
  N43: ['N42', 'N44'],
  N44: ['N43', 'N45'],
  N45: ['N44', 'N46'],
  N46: ['N45', 'N47'],
  N47: ['N46', 'N48'],
  N48: ['N47', 'N49'],
  N49: ['N48', 'N50'],
  N50: ['N49', 'N51'],
  N51: ['N50', 'N52'],
  N52: ['N51', 'N53'],
  N53: ['N52', 'N54'],
  N54: ['N53', 'N55'],
  N55: ['N54', 'N56'],
  N56: ['N55', 'N57'],
  N57: ['N56', 'N58'],
  N58: ['N57', 'N59'],
  N59: ['N58', 'N60'],
  N60: ['N59', 'N61', 'N71'],

  // Vertical branch from N60 downwards
  N61: ['N60', 'N62'],
  N62: ['N61', 'N63'],
  N63: ['N62', 'N64'],
  N64: ['N63', 'N65'],
  N65: ['N64', 'N66'],
  N66: ['N65', 'N67'],
  N67: ['N66', 'N68'],
  N68: ['N67', 'N69'],
  N69: ['N68', 'N70'],
  N70: ['N69'],

  // Right branching path towards the right side destinations
  N71: ['N60', 'N72'],
  N72: ['N71', 'N73'],
  N73: ['N72', 'N74'],
  N74: ['N73', 'N75'],
  N75: ['N74', 'N76'],
  N76: ['N75', 'N77'],
  N77: ['N76', 'N78'],
  N78: ['N77', 'N79'],
  N79: ['N78', 'N80'],
  N80: ['N79', 'N81'],
  N81: ['N80', 'N82'],
  N82: ['N81', 'N83'],
  N83: ['N82'],

  // Connect destinations to nearest path nodes
  DEST_Registration: ['N1'],
  DEST_BoysStay: ['N8'],
  DEST_Hardware: ['N37'],
  DEST_GirlsStay: ['N22'],
  DEST_BunnyKitchen: ['N22'],
  DEST_Inventorise: ['N68'],
  DEST_Hackathon: ['N70'],
  DEST_RoyalCafe: ['N83'],
};
