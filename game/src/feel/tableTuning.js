// Every tuning number of the hall in one place: table units are a 500 x 1000 playfield,
// y grows toward the flippers, and time is in seconds.
export const TUNING = {
  TABLE_W: 500,
  TABLE_H: 1000,
  SCREEN_W: 1280,
  SCREEN_H: 720,
  BALL_R: 11.5,
  GRAVITY: 1580,          // units / s^2 along the tilted playfield
  STEP: 1 / 120,          // fixed physics step
  SUBSTEPS: 8,            // substeps per fixed step, so a fast ball never tunnels a wall
  MAX_SPEED: 3400,
  ROLL_DAMP: 0.06,        // rolling resistance, fraction of speed lost per second
  FLIPPER_UP_SPEED: 38,   // rad / s while the button is held (a 58 degree stroke in 27 ms)
  FLIPPER_DOWN_SPEED: 20, // rad / s falling back
  PLUNGER_MIN: 700,
  PLUNGER_MAX: 3000,
  BALL_SAVE_SECONDS: 12,
  MULTIBALL_SAVE_SECONDS: 14,
  BALLS_PER_GAME: 3,
  TILT_WARNINGS: 2,
  PANEL_LEFT_W: 380,
  PANEL_RIGHT_X: 900,
};
