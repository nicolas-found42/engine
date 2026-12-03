// Camera/view presets shared by the visual-regression and screenshot suites.
// Positions are world-space metres; the engine sits around (0, ~1.1, 0).
export const VIEWS = [
  { id: 'hero', position: [1.02, 1.92, -1.86], target: [0, 1.23, 0.03] },
  { id: 'front', position: [0.0, 1.3, -1.55], target: [0, 1.1, 0] },
  { id: 'rear', position: [0.2, 1.55, 1.9], target: [0, 1.1, 0] },
  { id: 'left', position: [-1.75, 1.35, 0.0], target: [0, 1.1, 0] },
  { id: 'right', position: [1.75, 1.35, 0.0], target: [0, 1.1, 0] },
  { id: 'top', position: [0.001, 2.75, 0.02], target: [0, 1.1, 0] },
  { id: 'low-34', position: [-1.1, 0.72, -1.35], target: [0, 1.0, 0] },
  { id: 'closeup', position: [0.55, 1.62, -0.7], target: [0, 1.15, 0] },
  { id: 'cutaway', position: [1.02, 1.92, -1.86], target: [0, 1.23, 0.03], cutaway: true },
  { id: 'exploded', position: [1.7, 2.1, -2.7], target: [0, 1.3, 0.05], exploded: true },
];

export const CRANK_ANGLE_DEG = 37;
