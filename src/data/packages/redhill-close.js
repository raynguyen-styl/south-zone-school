/**
 * redhill-close.js — the second onboarded school's package.
 *
 * Same rule as every package: the footprint is OpenStreetMap's (relation 2302713 and way
 * 172100564, ODbL) and everything inside it is generated. The block decomposition was
 * authored against the real outlines and validated to zero containment, courtyard and
 * overlap problems before it was written down.
 *
 * **NO SCHOOL IS NAMED HERE.** The roster says which school carries this plan.
 *
 * @module data/packages/redhill-close
 */

/**
 * The package. Pure data: it names a cutter, it does not carry one.
 * @type {Readonly<object>}
 */
export const PACKAGE = Object.freeze({
  id: 'redhill-close',
  source: 'OpenStreetMap relation 2302713 and way 172100564 (ODbL), converted to metres',
  provenance: 'Building footprint from OpenStreetMap (ODbL). Synthetic layout inside it — rooms, their use and their sensors are a representative arrangement, not a drawing of record. School name, address and location are real.',
  centre: { lng: 103.81542875, lat: 1.2857911 },
  northDeg: 270,
  footprint: {
    grounds: [
      [-92.5, -23], [-63.5, -27.9], [33.5, -101.2], [30.9, -90], [83.5, -87.1],
      [100.7, -82.2], [95, -74.2], [83.8, -58.6], [42.5, 4.2], [9.5, 101.2],
      [-100.7, 71], [-96, 55.4],
    ],
    outlines: {
      main: [
        [3.2, -12], [2.5, -10.6], [31, -2.2], [15.2, 44.5], [-16.5, 35.3], [-78, 35.3],
        [-80.2, 37.4], [-83.6, 36.8], [-84.7, 34.3], [-81.7, 21.7], [-80.2, -10.3],
        [-78.7, -12.7], [-76.2, -13.2], [-44.1, -12], [-43.9, -15.4], [-47.4, -15.4],
        [-47.2, -24.4], [-44.8, -27.1], [-40.5, -28.6], [1.2, -29.2], [1, -34.5],
        [45.6, -34.8], [45.3, -20.6], [37.6, -11.5], [31.3, -11.4], [29.2, -12.9],
        [28.6, -15.1], [31, -17.4], [34.9, -17.7], [34.9, -19.4], [4.7, -19.4],
        [4.7, -17.4], [11.3, -15.8], [12.9, -14.2], [12.2, -11.2], [9.7, -10],
      ],
      canteen: [
        [40.5, -67.3], [39.2, -44.5], [51.6, -43.8], [53, -66.6],
      ],
    },
    courtyards: [
      [
        [-10.1, 14.1], [-2.6, -12.1], [-0.4, -11.5], [1, -14.3], [0.4, -14.6],
        [-40.6, -14], [-40.7, 2.6], [-41.4, 2.6], [-41.5, 19.8], [-16.2, 20.1],
        [-16.1, 18.8], [-16.7, 18.5], [-17.6, 15.8], [-16.4, 13.3], [-13.7, 12.3],
        [-11.1, 13.6],
      ],
      [
        [-44.2, 19.7], [-44.1, 2.3], [-65.1, 2.2], [-65.1, 10.8], [-52.8, 10.9],
        [-52.9, 19.6],
      ],
    ],
    pitches: [
      {
        sport: 'soccer',
        ring: [
          [-35.5, 43.3], [13.2, 59], [5.1, 84.7], [-44.1, 68.3],
        ],
      },
    ],
  },
  blocks: [
    {
      letter: 'a',
      label: 'Block A · North wing',
      outline: 'main',
      floors: 4,
      cut: 'wingBlock',
      geometry: {
        far: [
          [1.6, -34], [45, -34.3],
        ],
        near: [
          [5.2, -19.9], [44.7, -20.9],
        ],
        corridorDepth: 3.6,
      },
      levels: {
        '1': [['staff-room', 1.1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
        default: [['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
      },
    },
    {
      letter: 'b',
      label: 'Block B · West wing',
      outline: 'main',
      floors: 4,
      cut: 'wingBlock',
      geometry: {
        far: [
          [-44.3, -26.6], [0.7, -28.7],
        ],
        near: [
          [-40.1, -14.5], [0.4, -15],
        ],
        corridorDepth: 3.6,
      },
      levels: {
        '1': [['plant-room', 0.8], ['refuse-point', 0.55], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
        default: [['laboratory', 1.2], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
      },
    },
    {
      letter: 'c',
      label: 'Block C · East block',
      outline: 'main',
      floors: 4,
      cut: 'doubleWing',
      geometry: {
        west: [
          [0.2, -9.5], [-15.9, 34.8],
        ],
        east: [
          [29.6, -2], [15, 43.5],
        ],
        corridorDepth: 3.6,
      },
      levels: {
        '1': {
          westSide: [['hall', 1], ['washroom', 0.8], ['staircase', 0.6]],
          eastSide: [['staff-room', 1.1], ['staff-room', 1.1], ['classroom', 1], ['classroom', 1]],
        },
        default: {
          westSide: [['classroom', 1], ['classroom', 1], ['washroom', 0.8], ['staircase', 0.6]],
          eastSide: [['classroom', 1], ['classroom', 1], ['laboratory', 1.2], ['classroom', 1]],
        },
      },
    },
    {
      letter: 'd',
      label: 'Block D · South wing',
      outline: 'main',
      floors: 4,
      cut: 'wingBlock',
      geometry: {
        far: [
          [-77.5, 34.8], [-17, 34.8],
        ],
        near: [
          [-77, 21.4], [-17.2, 21],
        ],
        corridorDepth: 3.6,
      },
      levels: {
        '1': [['library', 1.8], ['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['staircase', 0.6]],
        default: [['classroom', 1], ['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
      },
    },
    {
      letter: 'e',
      label: 'Block E · West block',
      outline: 'main',
      floors: 4,
      cut: 'wingBlock',
      geometry: {
        far: [
          [-79.7, -9.8], [-81.2, 20.5],
        ],
        near: [
          [-66, -10.5], [-66, 20.5],
        ],
        corridorDepth: 3.6,
      },
      levels: {
        '1': [['staff-room', 1.1], ['washroom', 0.8], ['classroom', 1], ['staircase', 0.6]],
        default: [['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['staircase', 0.6]],
      },
    },
    {
      letter: 'f',
      label: 'Block F · Canteen',
      outline: 'canteen',
      floors: 1,
      cut: 'wingBlock',
      geometry: {
        far: [
          [41, -66.8], [52.5, -66.1],
        ],
        near: [
          [39.7, -45], [51.1, -44.3],
        ],
        corridorDepth: 3,
      },
      levels: {
        default: [['hall', 1]],
      },
    },
  ],
});

export default PACKAGE;
