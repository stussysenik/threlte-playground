// --- Frequency Bands ---
export const FFT_SIZE = 2048;
export const SMOOTHING_TIME_CONSTANT = 0.8;
export const MIN_DECIBELS = -90;
export const MAX_DECIBELS = -10;

// --- Grid ---
export const GRID_COLUMNS = 64;
export const GRID_ROWS = 64;
export const INSTANCE_COUNT = GRID_COLUMNS * GRID_ROWS; // 4096
export const BAR_WIDTH = 0.02;
export const BAR_DEPTH = 0.02;
export const BAR_BASE_HEIGHT = 1.0;
export const GRID_SPACING = 0.04;

// --- Spring Physics ---
export const SPRING_STIFFNESS_BASS = 400;   // Snappy for bass hits
export const SPRING_STIFFNESS_MID = 300;
export const SPRING_STIFFNESS_HIGH = 250;   // Softer for highs
export const SPRING_DAMPING = 18;

// --- Phosphor Colors (as hex for Three.js) ---
export const PHOSPHOR_GREEN = 0x39ff14;       // Bright phosphor
export const PHOSPHOR_DIM = 0x1a3a1a;         // Idle dim
export const PHOSPHOR_OVERLOAD = 0xff4444;     // Red shift on overload
export const CHASSIS_DARK = 0x1a1a2a;          // Dark room color

// --- CRT Shader ---
export const PHOSPHOR_DECAY_FAST = 0.92;
export const PHOSPHOR_DECAY_SLOW = 0.96;
export const SCANLINE_WEIGHT = 0.08;
export const CRT_CURVATURE = 6.0;

// --- Overload ---
export const OVERLOAD_THRESHOLD = 0.95;
export const OVERLOAD_RECOVERY_MS = 3000;
export const SIGNAL_PRESENT_THRESHOLD = 0.05;

// --- Performance ---
export const TARGET_FPS_DESKTOP = 120;
export const TARGET_FPS_MOBILE = 60;
