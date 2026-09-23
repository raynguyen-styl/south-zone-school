/**
 * henderson-road.js — the pilot school's package.
 *
 * **THE FOOTPRINT IS REAL. THE ROOMS ARE NOT, AND THE PACKAGE SAYS SO.** No MOE school
 * publishes its floor plans, and none was found for this campus after a search of the
 * school's own site, MOE SchoolFinder and Wikimedia Commons. What IS public is the shape of
 * the buildings: OpenStreetMap carries the grounds and every building outline here (way
 * 172245188, relation 2297289, way 172245203, ODbL). The outlines below are those,
 * converted to metres about the grounds' centre and rounded to a tenth. Everything inside an
 * outline — which wall is where, what each room is for, which room has a sensor — is a
 * representative arrangement, and `provenance` is drawn on every screen that shows it.
 *
 * **NO SCHOOL IS NAMED HERE.** A package is keyed by a neutral plan id and the roster says
 * which school carries it. That is what keeps this module on the right side of
 * `qa/no-campus-literals.mjs`: a package knows a shape, not a school.
 *
 * Coordinates are metres, x east and y SOUTH (screen convention), origin at the centre of
 * the grounds' bounding box.
 *
 * @module data/packages/henderson-road
 */

/**
 * The package. Pure data: it names a cutter, it does not carry one.
 * @type {Readonly<object>}
 */
export const PACKAGE = Object.freeze({
  id: 'henderson-road',
  source: 'OpenStreetMap way 172245188, relation 2297289 and way 172245203 (ODbL), converted to metres',
  provenance: 'Building footprint from OpenStreetMap (ODbL). Synthetic layout inside it — rooms, their use and their sensors are a representative arrangement, not a drawing of record. School name, address and location are real.',
  centre: { lng: 103.82373, lat: 1.28907 },
  northDeg: 270,
  footprint: {
    grounds: [
      [-36.1, 112.2], [22, 129.3], [24.4, 127.5], [75, -4], [69, -101], [-2.5, -123.7],
      [-34.8, -129.3], [-75, 8.8], [-13.8, 24],
    ],
    outlines: {
      main: [
        [0.5, 7.5], [52.4, 7.6], [52.4, 10], [60, 9.8], [52, 33.4], [46.6, 33.4],
        [46.9, 48.4], [43, 48.4], [43, 50.5], [1.4, 50.8], [1.4, 43.2], [-2.9, 43.2],
        [-2.9, 40.7], [-4.6, 40.7], [-6.2, 45.4], [-10.7, 43.9], [-9.1, 36.7],
        [-3.2, 38], [-3.5, -0.8], [-5.3, 4.6], [-9.8, 3.2], [-7.7, -4.8], [-3.7, -3.9],
        [-4, -28.6], [-13.7, 7.5], [-50.4, -1.6], [-39.7, -40.7], [-37.1, -40.6],
        [-34.1, -45.5], [-30.6, -48], [-24.7, -49.3], [-19.5, -49.5], [-18.5, -51.8],
        [-22.5, -52.6], [-16.4, -76], [-22.2, -80.7], [-22.8, -84.6], [-20.3, -86.2],
        [-16.1, -84], [-14.7, -81.5], [-11.6, -92.3], [-8, -87.9], [1.5, -92.5],
        [0.9, -96.9], [36, -97.3], [35.1, -88.8], [37.5, -92.3], [39.4, -92.8],
        [41.7, -90.8], [41.7, -89.3], [40.5, -87], [48, -95.9], [51.7, -87.9],
        [55.7, -84.2], [63.9, -80.3], [57.7, -74.2], [60.6, -67.7], [66, -68.1],
        [66, -33.6], [61.8, -33.6], [58.1, -26.9], [64.4, -21.3], [54.8, -15.8],
        [53.5, -14.3], [49, -4.4], [38.7, -16.2], [42, -9], [40.5, -7.5], [37.8, -7.8],
        [34.1, -13.1], [34.4, -3.4], [0.6, -2.8],
      ],
      hall: [
        [-10.7, 62.8], [-10.9, 67.2], [-17.3, 66.2], [-22.5, 95.1], [-3.1, 98.1],
        [-2.9, 102.7], [-6.1, 102.8], [-8, 117.8], [0.3, 117.4], [7.7, 117],
        [26.2, 122.8], [41.4, 81.9], [19, 73.9], [11.4, 93.8], [9.6, 92.7], [8.8, 61.7],
        [-1.3, 63.2],
      ],
      arena: [
        [-16.4, -76], [-22.2, -80.7], [-22.8, -84.6], [-20.3, -86.2], [-16.1, -84],
        [-14.7, -81.5], [-11.6, -92.3], [-8, -87.9], [1.5, -92.5], [0.9, -96.9],
        [36, -97.3], [35.1, -88.8], [37.5, -92.3], [39.4, -92.8], [41.7, -90.8],
        [41.7, -89.3], [40.5, -87], [48, -95.9], [51.7, -87.9], [55.7, -84.2],
        [63.9, -80.3], [57.7, -74.2], [60.6, -67.7], [66, -68.1], [66, -33.6],
        [61.8, -33.6], [58.1, -26.9], [64.4, -21.3], [54.8, -15.8], [53.5, -14.3],
        [49, -4.4], [38.7, -16.2], [42, -9], [40.5, -7.5], [37.8, -7.8], [34.1, -13.1],
        [34.4, -3.4], [0.6, -2.8], [-3.7, -3.9], [-4, -28.6], [-14, -44], [-16, -48],
        [-22.5, -52.6],
      ],
    },
    courtyards: [
      [
        [-0.3, -59], [0.3, -31.8], [6.9, -25.9], [13.6, -23.8], [24.5, -24.4],
        [33.8, -28.7], [40.8, -35.8], [43.9, -43.2], [43.8, -54.1], [41.5, -61],
        [35.9, -67.4], [30.2, -71.7], [22.3, -73.9], [13.2, -73.6], [7.5, -71.4],
        [9.3, -67.8], [8.4, -63.8], [6.3, -60.5], [3.2, -59.1],
      ],
      [
        [1.1, 24.9], [1.1, 34.1], [42.9, 33.9], [42.9, 24.7],
      ],
    ],
    pitches: [],
  },
  blocks: [
    {
      letter: 'a',
      label: 'Block A · Arena ring',
      outline: 'arena',
      floors: 4,
      cut: 'ringBlock',
      geometry: {
        courtyard: [
          [-0.3, -59], [0.3, -31.8], [6.9, -25.9], [13.6, -23.8], [24.5, -24.4],
          [33.8, -28.7], [40.8, -35.8], [43.9, -43.2], [43.8, -54.1], [41.5, -61],
          [35.9, -67.4], [30.2, -71.7], [22.3, -73.9], [13.2, -73.6], [7.5, -71.4],
          [9.3, -67.8], [8.4, -63.8], [6.3, -60.5], [3.2, -59.1],
        ],
        outer: [
          [-16.4, -76], [-22.2, -80.7], [-22.8, -84.6], [-20.3, -86.2], [-16.1, -84],
          [-14.7, -81.5], [-11.6, -92.3], [-8, -87.9], [1.5, -92.5], [0.9, -96.9],
          [36, -97.3], [35.1, -88.8], [37.5, -92.3], [39.4, -92.8], [41.7, -90.8],
          [41.7, -89.3], [40.5, -87], [48, -95.9], [51.7, -87.9], [55.7, -84.2],
          [63.9, -80.3], [57.7, -74.2], [60.6, -67.7], [66, -68.1], [66, -33.6],
          [61.8, -33.6], [58.1, -26.9], [64.4, -21.3], [54.8, -15.8], [53.5, -14.3],
          [49, -4.4], [38.7, -16.2], [42, -9], [40.5, -7.5], [37.8, -7.8], [34.1, -13.1],
          [34.4, -3.4], [0.6, -2.8], [-3.7, -3.9], [-4, -28.6], [-14, -44], [-16, -48],
          [-22.5, -52.6],
        ],
        corridorDepth: 4.5,
        gap: [118, 168],
        start: 168,
      },
      levels: {
        '1': [['hall', 78], ['staff-room', 40], ['washroom', 30], ['plant-room', 30], ['refuse-point', 20], ['classroom', 46], ['classroom', 46], ['staircase', 18]],
        '2': [['library', 70], ['laboratory', 46], ['washroom', 30], ['laboratory', 46], ['classroom', 46], ['staff-room', 34], ['classroom', 46], ['staircase', 18]],
        '3': [['classroom', 46], ['classroom', 46], ['washroom', 30], ['laboratory', 46], ['classroom', 46], ['staff-room', 34], ['classroom', 46], ['staircase', 18]],
        '4': [['classroom', 46], ['classroom', 46], ['washroom', 30], ['classroom', 46], ['classroom', 46], ['laboratory', 46], ['classroom', 46], ['staircase', 18]],
      },
      note: 'South-west, where the ring\'s outer wall runs within a few metres of the courtyard: corridor only.',
    },
    {
      letter: 'b',
      label: 'Block B · West wing',
      outline: 'main',
      floors: 4,
      cut: 'doubleWing',
      geometry: {
        west: [
          [-49.4, -2.2], [-40.2, -38.8],
        ],
        east: [
          [-14.6, 6.2], [-8.5, -38],
        ],
        corridorDepth: 3.6,
      },
      levels: {
        '1': {
          westSide: [['staff-room', 1.1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
          eastSide: [['plant-room', 0.9], ['refuse-point', 0.6], ['classroom', 1], ['laboratory', 1.2]],
        },
        '2': {
          westSide: [['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
          eastSide: [['laboratory', 1.2], ['laboratory', 1.2], ['classroom', 1], ['staff-room', 0.9]],
        },
        '3': {
          westSide: [['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
          eastSide: [['classroom', 1], ['laboratory', 1.2], ['classroom', 1], ['classroom', 1]],
        },
        '4': {
          westSide: [['classroom', 1], ['washroom', 0.8], ['laboratory', 1.2], ['classroom', 1], ['staircase', 0.6]],
          eastSide: [['classroom', 1], ['classroom', 1], ['classroom', 1], ['classroom', 1]],
        },
      },
    },
    {
      letter: 'c',
      label: 'Block C · South block',
      outline: 'main',
      floors: 3,
      cut: 'wellBlock',
      geometry: {
        well: [
          [1.1, 24.9], [1.1, 34.1], [42.9, 33.9], [42.9, 24.7],
        ],
        corridorDepth: 3.6,
        north: { x0: 1.8, y0: 8 },
        south: { x1: 42.6, y1: 50.4 },
        east: { x1: 52, y1: 33 },
      },
      levels: {
        '1': {
          north: {
            x0: 1.8,
            y0: 8,
            rooms: [['classroom', 1], ['classroom', 1], ['staff-room', 1.1], ['classroom', 1]],
          },
          south: {
            x1: 42.6,
            y1: 50.4,
            rooms: [['laboratory', 1.3], ['laboratory', 1.3], ['classroom', 1], ['washroom', 0.8]],
          },
          east: {
            x1: 52,
            y1: 33,
            rooms: [['refuse-point', 0.6], ['staircase', 1], ['washroom', 0.8]],
          },
        },
        '2': {
          north: {
            x0: 1.8,
            y0: 8,
            rooms: [['classroom', 1], ['classroom', 1], ['classroom', 1], ['classroom', 1]],
          },
          south: {
            x1: 42.6,
            y1: 50.4,
            rooms: [['laboratory', 1.3], ['classroom', 1], ['classroom', 1], ['washroom', 0.8]],
          },
          east: {
            x1: 52,
            y1: 33,
            rooms: [['staff-room', 1], ['staircase', 1]],
          },
        },
        '3': {
          north: {
            x0: 1.8,
            y0: 8,
            rooms: [['classroom', 1], ['classroom', 1], ['classroom', 1], ['classroom', 1]],
          },
          south: {
            x1: 42.6,
            y1: 50.4,
            rooms: [['classroom', 1], ['classroom', 1], ['laboratory', 1.3], ['washroom', 0.8]],
          },
          east: {
            x1: 52,
            y1: 33,
            rooms: [['staff-room', 1], ['staircase', 1]],
          },
        },
      },
    },
    {
      letter: 'd',
      label: 'Block D · Sports hall',
      outline: 'hall',
      floors: 2,
      cut: 'hallBlock',
      geometry: {
        far: [
          [-16.6, 66.8], [-21.6, 94.4],
        ],
        near: [
          [-1.8, 63.8], [-3.6, 97.4],
        ],
        corridorDepth: 3.5,
        hall: [
          [-2.6, 103.2], [-5.7, 103.3], [-7.5, 117.3], [0.3, 117], [7.6, 116.6],
          [25.9, 122.2], [40.8, 81.9], [19.2, 74.4], [11.6, 93.4], [9.2, 92.3],
          [8.4, 66], [3, 66], [1.4, 98],
        ],
        hallAnchor: [14, 100],
      },
      levels: {
        '1': [['staff-room', 1], ['washroom', 1], ['plant-room', 1], ['staircase', 0.8]],
        default: [['classroom', 1.4], ['washroom', 1], ['staircase', 0.8]],
      },
    },
  ],
});

export default PACKAGE;
