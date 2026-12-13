export const CODE: { title: string; note: string; code: string }[] = [
  {
    title: 'Plan A: Cronus Zen GPC script',
    note: 'Untested. Check the PS5_ button names in Zen Studio. R3 is a placeholder: use a button you leave unbound in Returnal.',
    code: `main {
    vm_tctrl(-9);                              // ~1 ms script loop; use -5 if unstable
    if (event_press(PS5_R3)) combo_run(DMJ);   // trigger
    set_val(PS5_R3, 0);                        // the game never sees the trigger
}

combo DMJ {
    set_val(PS5_R1, 100);     wait(33);        // Dash
    set_val(PS5_SQUARE, 100); wait(33);        // Melee
    set_val(PS5_L1, 100);     wait(200);       // Jump, held
}`,
  },
  {
    title: 'Plan B first touch: Hammerspoon key macro for chiaki-ng (~/.hammerspoon/init.lua)',
    note: 'Untested. Map Q, W and E to R1, Square and L1 in chiaki-ng’s keyboard settings first (or change the letters below). Hammerspoon needs Accessibility permission, and key events go to the app in front, so keep chiaki-ng focused. The trigger is Ctrl+Option+D; change it to any spare key or mouse button.',
    code: `-- One hotkey fires Dash -> Melee -> Jump through chiaki-ng's keyboard controls.
local DASH, MELEE, JUMP = "q", "w", "e"         -- keys mapped to R1, Square, L1 in chiaki-ng
local G1, G2, JUMP_HOLD = 0.033, 0.033, 0.200   -- seconds: 33 ms gaps, jump held 200 ms

local function key(k, isDown) hs.eventtap.event.newKeyEvent({}, k, isDown):post() end

hs.hotkey.bind({ "ctrl", "alt" }, "d", function()
  key(DASH, true)
  hs.timer.doAfter(G1, function()
    key(DASH, false); key(MELEE, true)
    hs.timer.doAfter(G2, function()
      key(MELEE, false); key(JUMP, true)
      hs.timer.doAfter(JUMP_HOLD, function() key(JUMP, false) end)
    end)
  end)
end)`,
  },
  {
    title: 'DIY chip (dropped): ATtiny412 firmware, kept for reference',
    note: 'Untested sketch. Board menu: ATtiny412, 5 MHz internal or lower (it runs on the pad’s 1.8 V), BOD disabled. Measure every line before soldering.',
    code: `// One paddle fires Dash -> Melee -> Jump from inside a DualSense.
// Lines are active-low 1.8 V on BDM-030/040; measure yours first.
//   PA1 (pin 4) -220R-> R1 (dash)   PA3 (pin 7) -220R-> Square (melee)
//   PA7 (pin 3) -220R-> L1 (jump)   PA2 (pin 5) <- paddle switch to GND
// The chip never drives a line high: idle = input, pressed = output low.
// Tuning in game: hold the paddle, tap L1 N times (1-9), release -> both gaps = STEP[N-1].
// Tap Square N times instead -> only the Melee->Jump gap changes.

#include <avr/sleep.h>
#include <EEPROM.h>

const uint8_t DASH = PIN1_bm, MELEE = PIN3_bm, JUMP = PIN7_bm, PADDLE = PIN2_bm;
const uint8_t STEP[9] = {17, 21, 25, 29, 33, 38, 42, 50, 67};  // ms between presses
const uint16_t JUMP_HOLD = 200;
uint8_t g1 = 4, g2 = 4;                                         // 33 ms

ISR(PORTA_PORT_vect) { PORTA.INTFLAGS = PADDLE; }

bool down(uint8_t m) { return !(VPORTA.IN & m); }
void until(uint32_t t0, uint32_t ms) { while (millis() - t0 < ms) {} }

void dmj() {
  const uint32_t a = STEP[g1], b = STEP[g2], t0 = millis();
  VPORTA.DIR |= DASH;
  until(t0, a);
  VPORTA.DIR = (VPORTA.DIR & ~DASH) | MELEE;
  until(t0, a + b);
  VPORTA.DIR = (VPORTA.DIR & ~MELEE) | JUMP;
  until(t0, a + b + JUMP_HOLD);
  VPORTA.DIR &= ~JUMP;
}

struct Deb { uint8_t hi = 0, lo = 0; bool held = true; };
bool tap(Deb &d, bool low) {
  if (low) { if (d.lo < 255) d.lo++; d.hi = 0; } else { if (d.hi < 255) d.hi++; d.lo = 0; }
  if (d.held && d.hi >= 6) d.held = false;
  if (!d.held && d.lo >= 3) { d.held = true; return true; }
  return false;
}

void setup() {
  VPORTA.OUT &= ~(DASH | MELEE | JUMP);
  VPORTA.DIR &= ~(DASH | MELEE | JUMP);
  PORTA.PIN2CTRL = PORT_PULLUPEN_bm | PORT_ISC_FALLING_gc;
  uint8_t x = EEPROM.read(0), y = EEPROM.read(1);
  if (x < 9) g1 = x;
  if (y < 9) g2 = y;
}

void loop() {
  if (down(PADDLE)) {
    delay(8);
    if (down(PADDLE)) {
      dmj();
      Deb j, m; uint8_t jt = 0, mt = 0, up = 0;
      while (up < 4) {
        up = down(PADDLE) ? 0 : up + 1;
        if (tap(j, down(JUMP))) jt++;
        if (tap(m, down(MELEE))) mt++;
        delay(5);
      }
      if (jt >= 1 && jt <= 9) g1 = g2 = jt - 1;
      else if (mt >= 1 && mt <= 9) g2 = mt - 1;
      EEPROM.update(0, g1); EEPROM.update(1, g2);
      delay(150);
    }
  }
  cli();
  if (!down(PADDLE)) { set_sleep_mode(SLEEP_MODE_PWR_DOWN); sleep_enable(); sei(); sleep_cpu(); sleep_disable(); }
  sei();
}`,
  },
  {
    title: 'Plan B: chiaki-ng macro patch sketch (gui/src/streamsession.cpp)',
    note: 'Untested outline against chiaki-ng 1.10.1. Wire both the Mac and the PS5 to the router.',
    code: `// Members to add to StreamSession:
//   QTimer macro_tick; QElapsedTimer macro_clock; bool macro_on = false; uint32_t macro_buttons = 0;
// In the constructor:
//   macro_tick.setTimerType(Qt::PreciseTimer);
//   connect(&macro_tick, &QTimer::timeout, this, &StreamSession::StepDmj);

static const int G1 = 33, G2 = 33, JUMP_HOLD = 200;   // ms

void StreamSession::StartDmj() {          // call on the trigger button's press edge
    if (macro_on) return;
    macro_on = true;
    macro_clock.start();
    macro_tick.start(1);
    StepDmj();
}

void StreamSession::StepDmj() {
    const qint64 t = macro_clock.elapsed();
    uint32_t b = 0;
    if (t < G1) b = CHIAKI_CONTROLLER_BUTTON_R1;                        // dash
    else if (t < G1 + G2) b = CHIAKI_CONTROLLER_BUTTON_BOX;             // melee (Square)
    else if (t < G1 + G2 + JUMP_HOLD) b = CHIAKI_CONTROLLER_BUTTON_L1;  // jump
    else { macro_on = false; macro_tick.stop(); }
    if (b != macro_buttons) { macro_buttons = b; SendFeedbackState(); }
}

// In SendFeedbackState(), after every controller is merged into the state:
//   state.buttons |= macro_buttons;
//   state.buttons &= ~TRIGGER_BUTTON;   // hide the trigger from the PS5`,
  },
]
