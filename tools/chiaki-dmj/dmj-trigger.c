// DMJ trigger for chiaki-ng: one controller button fires R1 -> Square -> L1 (Returnal's dash, melee, jump).
// It sends chiaki-ng's default keyboard keys for those buttons (3, \, 2) to the app in front.
// At start you press the trigger button (D-pad down) and then the gap button (L3) once so it learns them.
// The gap button cycles 17 / 21 / 25 / 33 / 41 / 50 ms between presses. Optional argument: starting gap in ms.
#include <ApplicationServices/ApplicationServices.h>
#include <IOKit/hid/IOHIDManager.h>
#include <mach/mach_time.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

enum { KEY_R1 = 0x14 /* 3 */, KEY_SQUARE = 0x2A /* backslash */, KEY_L1 = 0x13 /* 2 */ };
static const int GAPS[] = {17, 21, 25, 33, 41, 50};
#define NGAPS ((int)(sizeof GAPS / sizeof *GAPS))
static int gi = 3;                 // start at 33 ms (two frames at 60 fps)
static const int JUMP_HOLD = 200;  // ms
static volatile int busy = 0;

typedef struct { uint32_t usage; CFIndex value; int hat; } Input;
static Input trig, cyc;
static int stage = 0;              // 0 learn trigger, 1 learn gap button, 2 running
static int trigDown = 0, cycDown = 0;
static mach_timebase_info_data_t tb;

static uint64_t ms2abs(int ms) { return (uint64_t)ms * 1000000ULL * tb.denom / tb.numer; }
static void key(CGKeyCode k, bool down) {
  CGEventRef e = CGEventCreateKeyboardEvent(NULL, k, down);
  CGEventSetFlags(e, 0);
  CGEventPost(kCGHIDEventTap, e);
  CFRelease(e);
}
static void *run_dmj(void *arg) {
  int g = GAPS[gi];
  uint64_t t0 = mach_absolute_time();
  key(KEY_R1, true);
  mach_wait_until(t0 + ms2abs(g));
  key(KEY_R1, false); key(KEY_SQUARE, true);
  mach_wait_until(t0 + ms2abs(2 * g));
  key(KEY_SQUARE, false); key(KEY_L1, true);
  mach_wait_until(t0 + ms2abs(2 * g + JUMP_HOLD));
  key(KEY_L1, false);
  busy = 0;
  return NULL;
}

static int matches(const Input *in, int hat, uint32_t usage, CFIndex v) {
  if (in->hat != hat || in->usage != usage) return -1;   // not this input
  return hat ? (v == in->value) : (v != 0);              // 1 pressed, 0 released
}

static void on_value(void *ctx, IOReturn r, void *sender, IOHIDValueRef value) {
  IOHIDElementRef el = IOHIDValueGetElement(value);
  uint32_t page = IOHIDElementGetUsagePage(el), usage = IOHIDElementGetUsage(el);
  CFIndex v = IOHIDValueGetIntegerValue(value);
  int hat = (page == kHIDPage_GenericDesktop && usage == kHIDUsage_GD_Hatswitch);
  if (!hat && page != kHIDPage_Button) return;
  int centered = hat && (v < IOHIDElementGetLogicalMin(el) || v > IOHIDElementGetLogicalMax(el));

  if (stage < 2) {
    if ((hat && centered) || (!hat && v == 0)) return;     // wait for a press
    Input in = { usage, v, hat };
    if (stage == 0) { trig = in; stage = 1; trigDown = 1;
      printf("Trigger learned. Now press the button that changes the gap (L3).\n"); }
    else if (!(in.hat == trig.hat && in.usage == trig.usage && (!hat || in.value == trig.value))) { cyc = in; stage = 2; cycDown = 1;
      printf("Gap button learned.\n\nReady: trigger = DMJ at %d ms gaps, gap button = next gap (17-50 ms). Keep chiaki-ng in front.\n", GAPS[gi]); }
    return;
  }

  int t = matches(&trig, hat, usage, v);
  if (t >= 0) {
    if (t && !trigDown && !busy) { busy = 1; pthread_t th; pthread_create(&th, NULL, run_dmj, NULL); pthread_detach(th); }
    trigDown = t;
  }
  int c = matches(&cyc, hat, usage, v);
  if (c >= 0) {
    if (c && !cycDown) { gi = (gi + 1) % NGAPS; printf("Gap now %d ms\n", GAPS[gi]); }
    cycDown = c;
  }
}

int main(int argc, char **argv) {
  setvbuf(stdout, NULL, _IONBF, 0);
  if (argc > 1) { int want = atoi(argv[1]); for (int i = 0; i < NGAPS; i++) if (GAPS[i] == want) gi = i; }
  mach_timebase_info(&tb);
  const void *k[] = { kAXTrustedCheckOptionPrompt }; const void *vv[] = { kCFBooleanTrue };
  CFDictionaryRef opts = CFDictionaryCreate(NULL, k, vv, 1, &kCFTypeDictionaryKeyCallBacks, &kCFTypeDictionaryValueCallBacks);
  if (!AXIsProcessTrustedWithOptions(opts))
    printf("macOS needs Accessibility permission for the app running this, so it can send keys.\n"
           "Allow it in System Settings > Privacy & Security > Accessibility, then run this again.\n\n");

  IOHIDManagerRef m = IOHIDManagerCreate(kCFAllocatorDefault, kIOHIDOptionsTypeNone);
  int page = kHIDPage_GenericDesktop, u1 = kHIDUsage_GD_GamePad, u2 = kHIDUsage_GD_Joystick;
  CFNumberRef p = CFNumberCreate(NULL, kCFNumberIntType, &page), a = CFNumberCreate(NULL, kCFNumberIntType, &u1), b = CFNumberCreate(NULL, kCFNumberIntType, &u2);
  const void *keys[] = { CFSTR(kIOHIDDeviceUsagePageKey), CFSTR(kIOHIDDeviceUsageKey) };
  const void *v1[] = { p, a }, *v2[] = { p, b };
  CFDictionaryRef d1 = CFDictionaryCreate(NULL, keys, v1, 2, &kCFTypeDictionaryKeyCallBacks, &kCFTypeDictionaryValueCallBacks);
  CFDictionaryRef d2 = CFDictionaryCreate(NULL, keys, v2, 2, &kCFTypeDictionaryKeyCallBacks, &kCFTypeDictionaryValueCallBacks);
  const void *ds[] = { d1, d2 };
  CFArrayRef match = CFArrayCreate(NULL, ds, 2, &kCFTypeArrayCallBacks);
  IOHIDManagerSetDeviceMatchingMultiple(m, match);
  IOHIDManagerRegisterInputValueCallback(m, on_value, NULL);
  IOHIDManagerScheduleWithRunLoop(m, CFRunLoopGetMain(), kCFRunLoopDefaultMode);
  IOReturn rc = IOHIDManagerOpen(m, kIOHIDOptionsTypeNone);
  CFSetRef devs = IOHIDManagerCopyDevices(m);
  printf("Controllers found: %ld%s\n", devs ? (long)CFSetGetCount(devs) : 0L, rc == kIOReturnSuccess ? "" : " (open failed)");
  printf("Press your trigger button (D-pad down) once to teach it.\n");
  CFRunLoopRun();
  return 0;
}
