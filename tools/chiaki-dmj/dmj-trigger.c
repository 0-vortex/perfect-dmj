// DMJ trigger for chiaki-ng: one controller button fires R1 -> Square -> L1 (Returnal's dash, melee, jump).
// It sends chiaki-ng's default keyboard keys for those buttons (3, \, 2) to the app in front.
// Every timing comes from presets in dmj.conf next to it. The file is read again on every DMJ, so edits apply
// to the next one without a restart.
// At start you press the trigger button (D-pad down) and then the preset button (L3) once so it learns them.
// The preset button switches to the next preset. Optional argument: the name of the preset to start with.
// Record mode (argument "record") sends nothing: it logs your own R1 / Square / L1 presses for each DMJ you do
// by hand, rated with L3 presses afterwards, to recordings/<date>.csv.
#include <ApplicationServices/ApplicationServices.h>
#include <IOKit/hid/IOHIDManager.h>
#include <mach/mach_time.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <time.h>
#include <unistd.h>

enum { KEY_R1 = 0x14 /* 3 */, KEY_SQUARE = 0x2A /* backslash */, KEY_L1 = 0x13 /* 2 */ };
static volatile int busy = 0;

// One preset from dmj.conf, all in ms. Press times count from the previous press; holds from their own press.
typedef struct { char name[40]; int dash_hold, melee_at, melee_hold, jump_at, jump_hold, follow_at, follow_hold; } Preset;
static Preset presets[16];
static int npresets = 0, cur = 0;
static char conf_path[1024];

static int load_presets(void) {                  // 1 if dmj.conf has at least one preset
  FILE *f = fopen(conf_path, "r");
  if (!f) return 0;
  Preset tmp[16]; int n = -1; char line[256];
  while (fgets(line, sizeof line, f)) {
    char *s = line, *hash = strchr(line, '#');
    if (hash) *hash = 0;
    while (*s == ' ' || *s == '\t') s++;
    size_t len = strlen(s);
    while (len && strchr(" \t\r\n", s[len - 1])) s[--len] = 0;
    if (!*s) continue;
    if (*s == '[') {
      char *e = strchr(s, ']');
      if (!e || n >= 15) continue;
      *e = 0; n++; memset(&tmp[n], 0, sizeof tmp[n]);
      snprintf(tmp[n].name, sizeof tmp[n].name, "%s", s + 1);
      continue;
    }
    char k[64]; int v;
    if (n < 0 || sscanf(s, "%63[a-z_] = %d", k, &v) != 2) continue;
    if (v < 0) v = 0;
    if (v > 5000) v = 5000;
    if (!strcmp(k, "dash_hold")) tmp[n].dash_hold = v;
    else if (!strcmp(k, "melee_after_dash")) tmp[n].melee_at = v;
    else if (!strcmp(k, "melee_hold")) tmp[n].melee_hold = v;
    else if (!strcmp(k, "jump_after_melee")) tmp[n].jump_at = v;
    else if (!strcmp(k, "jump_hold")) tmp[n].jump_hold = v;
    else if (!strcmp(k, "followup_after_jump")) tmp[n].follow_at = v;
    else if (!strcmp(k, "followup_hold")) tmp[n].follow_hold = v;
  }
  fclose(f);
  if (n < 0) return 0;
  memcpy(presets, tmp, sizeof(Preset) * (n + 1));
  npresets = n + 1;
  if (cur >= npresets) cur = 0;
  return 1;
}

static void print_preset(const char *what, const Preset *p) {
  int m = p->melee_at, j = m + p->jump_at;
  printf("%s [%s]: R1 0-%d, Square %d-%d, L1 %d-%d", what, p->name, p->dash_hold, m, m + p->melee_hold, j, j + p->jump_hold);
  if (p->follow_at) printf(", follow-up R1 %d-%d", j + p->follow_at, j + p->follow_at + p->follow_hold);
  printf(" ms\n");
}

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
typedef struct { int t; CGKeyCode k; bool down; } Ev;
static void *run_dmj(void *arg) {
  Preset p = *(Preset *)arg; free(arg);
  int m = p.melee_at, j = m + p.jump_at, f = j + p.follow_at, n = 0;
  Ev ev[8];
  ev[n++] = (Ev){ 0, KEY_R1, true };  ev[n++] = (Ev){ p.dash_hold, KEY_R1, false };
  ev[n++] = (Ev){ m, KEY_SQUARE, true }; ev[n++] = (Ev){ m + p.melee_hold, KEY_SQUARE, false };
  ev[n++] = (Ev){ j, KEY_L1, true };  ev[n++] = (Ev){ j + p.jump_hold, KEY_L1, false };
  if (p.follow_at) { ev[n++] = (Ev){ f, KEY_R1, true }; ev[n++] = (Ev){ f + p.follow_hold, KEY_R1, false }; }
  for (int i = 1; i < n; i++) {                  // order by time, keeping the order above for ties
    Ev x = ev[i]; int k = i - 1;
    while (k >= 0 && ev[k].t > x.t) { ev[k + 1] = ev[k]; k--; }
    ev[k + 1] = x;
  }
  uint64_t t0 = mach_absolute_time();
  for (int i = 0; i < n; i++) { mach_wait_until(t0 + ms2abs(ev[i].t)); key(ev[i].k, ev[i].down); }
  busy = 0;
  return NULL;
}

// Record mode: one attempt runs from its first press until it is rated (800 ms after the last L3 press)
// or until 4 s pass with no button held. Times are ms from the attempt's first press.
static int rec = 0, rstage = 0;
static uint32_t rbtn[4];                        // learned buttons: R1, Square, L1, L3 (rating)
static const char *RNAME[] = { "R1", "Square", "L1" };
static const char *RATING[] = { "unrated", "perfect", "good", "mid", "bad" };
typedef struct { int b; double down, up; } Press;
static Press pr[64];
static int np = 0, held[3] = { -1, -1, -1 }, active = 0, attempt = 0, rates = 0;
static double t0, last_ev, last_rate;
static char run_id[16];
static FILE *csv;

static double now_ms(void) { return (double)mach_absolute_time() * tb.numer / tb.denom / 1e6; }

static void record_value(uint32_t usage, CFIndex v) {
  int down = v != 0, b = -1;
  if (rstage < 4) {
    static const char *next[] = { "Square (melee)", "L1 (jump)", "L3 (the rating button)" };
    if (!down) return;
    for (int i = 0; i < rstage; i++) if (rbtn[i] == usage) return;
    rbtn[rstage++] = usage;
    if (rstage < 4) printf("Now press %s.\n", next[rstage - 1]);
    else printf("\nRecording. Do a DMJ by hand, then press L3 to rate it: once perfect, twice good, three times mid, four times bad.\n\n");
    return;
  }
  for (int i = 0; i < 4; i++) if (rbtn[i] == usage) b = i;
  if (b < 0) return;
  double now = now_ms();
  if (b == 3) { if (down && active) { rates++; last_rate = now; } return; }
  if (down) {
    if (!active) { active = 1; attempt++; np = 0; rates = 0; t0 = now; }
    if (np < 64) { pr[np] = (Press){ b, now - t0, -1 }; held[b] = np++; }
  } else if (active && held[b] >= 0) { pr[held[b]].up = now - t0; held[b] = -1; }
  last_ev = now;
}

static double first_down(int b) { for (int i = 0; i < np; i++) if (pr[i].b == b) return pr[i].down; return -1; }

static void finish_attempt(CFRunLoopTimerRef timer, void *info) {
  if (!active || held[0] >= 0 || held[1] >= 0 || held[2] >= 0) return;
  double now = now_ms();
  int rated = rates && now - last_rate >= 800;
  int idle = !rates && now - last_ev >= 4000;
  if (!rated && !idle) return;
  const char *r = RATING[rates > 4 ? 4 : rates];
  printf("#%d %s:", attempt, r);
  for (int i = 0; i < np; i++) printf("  %s %.0f-%.0f", RNAME[pr[i].b], pr[i].down, pr[i].up);
  double d = first_down(0), m = first_down(1), j = first_down(2);
  if (d >= 0 && m >= 0 && j >= 0) printf("   (dash->melee %.0f ms, melee->jump %.0f ms)", m - d, j - m);
  printf("\n");
  for (int i = 0; i < np; i++) fprintf(csv, "%s,%d,%s,%s,%.1f,%.1f\n", run_id, attempt, r, RNAME[pr[i].b], pr[i].down, pr[i].up);
  fflush(csv);
  active = 0;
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
  if (rec) { if (!hat) record_value(usage, v); return; }
  int centered = hat && (v < IOHIDElementGetLogicalMin(el) || v > IOHIDElementGetLogicalMax(el));

  if (stage < 2) {
    if ((hat && centered) || (!hat && v == 0)) return;     // wait for a press
    Input in = { usage, v, hat };
    if (stage == 0) { trig = in; stage = 1; trigDown = 1;
      printf("Trigger learned. Now press the button that switches preset (L3).\n"); }
    else if (!(in.hat == trig.hat && in.usage == trig.usage && (!hat || in.value == trig.value))) { cyc = in; stage = 2; cycDown = 1;
      printf("Preset button learned.\n\nReady. Keep chiaki-ng in front.\n");
      print_preset("Preset", &presets[cur]); }
    return;
  }

  int t = matches(&trig, hat, usage, v);
  if (t >= 0) {
    if (t && !trigDown && !busy) {
      if (!load_presets()) printf("Couldn't read %s; using the last presets read.\n", conf_path);
      Preset sent = presets[cur], *p = malloc(sizeof *p);  // the thread frees p, so print our own copy
      *p = sent;
      busy = 1; pthread_t th; pthread_create(&th, NULL, run_dmj, p); pthread_detach(th);
      print_preset("DMJ", &sent);
    }
    trigDown = t;
  }
  int c = matches(&cyc, hat, usage, v);
  if (c >= 0) {
    if (c && !cycDown) { load_presets(); cur = (cur + 1) % npresets; print_preset("Preset", &presets[cur]); }
    cycDown = c;
  }
}

int main(int argc, char **argv) {
  setvbuf(stdout, NULL, _IONBF, 0);
  rec = argc > 1 && strcmp(argv[1], "record") == 0;
  mach_timebase_info(&tb);
  if (!rec) {
    if (!getcwd(conf_path, sizeof conf_path - 16)) conf_path[0] = 0;
    strcat(conf_path, "/dmj.conf");
    if (!load_presets()) { printf("No presets found in %s\n", conf_path); return 1; }
    if (argc > 1) for (int i = 0; i < npresets; i++) if (!strcmp(presets[i].name, argv[1])) cur = i;
  }
  if (!rec) {
    const void *k[] = { kAXTrustedCheckOptionPrompt }; const void *vv[] = { kCFBooleanTrue };
    CFDictionaryRef opts = CFDictionaryCreate(NULL, k, vv, 1, &kCFTypeDictionaryKeyCallBacks, &kCFTypeDictionaryValueCallBacks);
    if (!AXIsProcessTrustedWithOptions(opts))
      printf("macOS needs Accessibility permission for the app running this, so it can send keys.\n"
             "Allow it in System Settings > Privacy & Security > Accessibility, then run this again.\n\n");
  }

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
  if (rec) {
    char path[48]; time_t now = time(NULL);
    strftime(path, sizeof path, "recordings/%Y-%m-%d.csv", localtime(&now));
    strftime(run_id, sizeof run_id, "%H:%M:%S", localtime(&now));
    mkdir("recordings", 0755);
    struct stat st;
    int fresh = stat(path, &st) != 0 || st.st_size == 0;
    if (!(csv = fopen(path, "a"))) { printf("Can't write %s\n", path); return 1; }
    if (fresh) { fprintf(csv, "run,attempt,rating,button,down_ms,up_ms\n"); fflush(csv); }
    CFRunLoopTimerRef timer = CFRunLoopTimerCreate(NULL, CFAbsoluteTimeGetCurrent() + 0.05, 0.05, 0, 0, finish_attempt, NULL);
    CFRunLoopAddTimer(CFRunLoopGetMain(), timer, kCFRunLoopDefaultMode);
    printf("Record mode: nothing is sent, your presses are saved to %s\nPress R1 (dash) once to teach it.\n", path);
  } else printf("Press your trigger button (D-pad down) once to teach it.\n");
  CFRunLoopRun();
  return 0;
}
