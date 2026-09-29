/**
 * bukit-purmei.js — the source programme of the third school's floor plan file.
 *
 * **NOTHING IN THE BUILD READS THIS.** It lives outside `src/` on purpose. The school it
 * belongs to reaches the platform only as the file `npm run floor-plan` writes from it,
 * `onboarding/radin-mas-primary.floorplan.json`, uploaded on stage. That upload is Definition
 * of Done criterion 2 demonstrated: the build carries no package for the school, and a file
 * and a click make it one. See `openspec/changes/floor-plan-upload-onboarding`.
 *
 * The footprint is a real OpenStreetMap footprint (relation 2302714, ways 542146987 and
 * 1553605924, ODbL). The programme inside it is authored. The export runs the platform's own
 * cutters over it and writes every room of every level into the file, so the file states its
 * rooms rather than naming a cutter.
 *
 * **NO SCHOOL IS NAMED HERE.** The roster says which school carries this plan.
 *
 * @module onboarding/source/bukit-purmei
 */

/**
 * The package. Pure data: it names a cutter, it does not carry one.
 * @type {Readonly<object>}
 */
export const PACKAGE = Object.freeze({
  id: 'bukit-purmei',
  source: 'OpenStreetMap relation 2302714, ways 542146987 and 1553605924 (ODbL), converted to metres',
  provenance: 'Building footprint from OpenStreetMap (ODbL). Synthetic layout inside it — rooms, their use and their sensors are a representative arrangement, not a drawing of record. School name, address and location are real.',
  centre: { lng: 103.82398789999999, lat: 1.27513115 },
  northDeg: 270,
  /**
   * Floor to floor, metres. Authored: a typical figure for a Singapore school block, used
   * to give each level of the file an elevation. Nothing on screen draws it yet.
   */
  floorHeightM: 3.6,
  footprint: {
    grounds: [
      [-69.8, -82.4], [-20.6, -70.8], [0.1, -68.7], [23.6, -54.2], [47.3, -42.3],
      [72.7, -85.5], [95.7, -60.3], [82, 26.7], [72.7, 85.5], [54.5, 81.6], [32.1, 75.8],
      [-25.3, 57.9], [-43.7, 53.5], [-61.7, 50.2], [-81.1, 47.7], [-95.1, 46.6],
      [-95.7, 40.3], [-95.4, 13.2], [-94, -3], [-90.5, -27.1], [-86, -48.3],
    ],
    outlines: {
      tower: [
        [-66, -59.6], [-44.1, -56.1], [-45.5, -47.5], [-41.4, -46.9], [-46, -18.1],
        [-50.8, -18.9], [-51.3, -15.9], [-71.9, -19.2], [-71.6, -21.3], [-76.8, -22.1],
        [-73, -45.9], [-68.4, -45.2],
      ],
      link: [
        [17, -4], [14, -7.1], [18.5, -35.1], [41.6, -31.5], [39.8, -19.8], [40.8, -19.6],
        [38, -1.9], [17.2, -5.1],
      ],
      main: [
        [-39.2, -60.9], [-10.8, -56.5], [-11, -55.3], [-1.1, -53.7], [-1.9, -48.6],
        [17.1, -45.6], [16.4, -41], [19.4, -40.5], [18.5, -35.1], [14, -7.1], [17, -4],
        [25, -2.5], [26.8, -0.7], [73.9, 7], [66.7, 50], [39.2, 45.4], [37.7, 43.3],
        [6.4, 38.5], [3.3, 33.8], [-31.1, 28.6], [-25.1, -9.5], [9.3, -4.2],
        [11.4, -5.6], [15.5, -31], [-3.2, -33.9], [-3.3, -33.2], [-15.3, -35.1],
        [-14.1, -42.6], [-41.4, -46.9], [-45.5, -47.5], [-44.1, -56.1], [-43.9, -57.6],
        [-39.8, -57],
      ],
    },
    courtyards: [
      [
        [26.2, 11.7], [38.6, 13.6], [35.9, 31], [23.5, 29.1],
      ],
      [
        [-16.2, 4.6], [10.9, 8.8], [8, 26.7], [-19.1, 22.5],
      ],
    ],
    pitches: [
      {
        sport: 'basketball',
        ring: [
          [-27.8, -30.1], [1.3, -25.4], [-1.2, -10.3], [-30.3, -15.1],
        ],
      },
    ],
  },
  blocks: [
    {
      letter: 'a',
      label: 'Block A · Five-storey block',
      outline: 'tower',
      floors: 5,
      cut: 'doubleWing',
      geometry: {
        west: [
          [-71.2, -22.6], [-66.3, -51.5],
        ],
        east: [
          [-51, -19.4], [-45.8, -53.5],
        ],
        corridorDepth: 3.4,
      },
      levels: {
        '1': {
          westSide: [['staff-room', 1.1], ['washroom', 0.8], ['classroom', 1], ['staircase', 0.6]],
          eastSide: [['plant-room', 0.8], ['refuse-point', 0.55], ['classroom', 1], ['classroom', 1]],
        },
        default: {
          westSide: [['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['staircase', 0.6]],
          eastSide: [['classroom', 1], ['classroom', 1], ['laboratory', 1.2], ['classroom', 1]],
        },
      },
    },
    {
      letter: 'b',
      label: 'Block B · North wing',
      outline: 'main',
      floors: 4,
      cut: 'wingBlock',
      geometry: {
        far: [
          [-38.6, -60.3], [-2.5, -53.5],
        ],
        near: [
          [-40.5, -47.3], [-3.6, -41.6],
        ],
        corridorDepth: 3.6,
      },
      levels: {
        '1': [['staff-room', 1.1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
        default: [['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
      },
    },
    {
      letter: 'c',
      label: 'Block C · North bar',
      outline: 'main',
      floors: 4,
      cut: 'wingBlock',
      geometry: {
        far: [
          [-24.5, -8.2], [70, 7],
        ],
        near: [
          [-19.6, 3.8], [68.3, 18.1],
        ],
        corridorDepth: 3.6,
      },
      levels: {
        '1': [['library', 1.8], ['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['classroom', 1], ['refuse-point', 0.55], ['classroom', 1], ['staircase', 0.6]],
        default: [['classroom', 1], ['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['classroom', 1], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
      },
    },
    {
      letter: 'd',
      label: 'Block D · South bar',
      outline: 'main',
      floors: 4,
      cut: 'wingBlock',
      geometry: {
        far: [
          [7.2, 38.2], [36.2, 42.6],
        ],
        near: [
          [8.6, 27.9], [34.6, 31.9],
        ],
        corridorDepth: 3.4,
      },
      levels: {
        '1': [['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
        default: [['classroom', 1], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
      },
    },
    {
      letter: 'e',
      label: 'Block E · Link block',
      outline: 'link',
      floors: 3,
      cut: 'doubleWing',
      geometry: {
        west: [
          [14.6, -7.6], [18.9, -34.5],
        ],
        east: [
          [37.4, -2.6], [41, -31],
        ],
        corridorDepth: 3.2,
      },
      levels: {
        '1': {
          westSide: [['washroom', 0.8], ['staircase', 0.6]],
          eastSide: [['plant-room', 0.8], ['staff-room', 1.1]],
        },
        default: {
          westSide: [['classroom', 1], ['staircase', 0.6]],
          eastSide: [['classroom', 1], ['classroom', 1]],
        },
      },
    },
    {
      letter: 'f',
      label: 'Block F · East block',
      outline: 'main',
      floors: 4,
      cut: 'doubleWing',
      geometry: {
        west: [
          [39.4, 19], [37, 42.4],
        ],
        east: [
          [70, 20.5], [66.6, 47.5],
        ],
        corridorDepth: 3.4,
      },
      levels: {
        '1': {
          westSide: [['washroom', 0.8], ['staircase', 0.6], ['classroom', 1]],
          eastSide: [['hall', 1], ['staff-room', 1.1]],
        },
        default: {
          westSide: [['classroom', 1], ['staircase', 0.6], ['classroom', 1]],
          eastSide: [['laboratory', 1.2], ['classroom', 1]],
        },
      },
    },
  ],
});

export default PACKAGE;
