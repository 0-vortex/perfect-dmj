import { X, type Src } from './options'

export const PLAN_SUB =
  "Your time is the scarce part, not the $800. Start with the cheapest test that needs no macro: three switches in a row on an Access controller, swiped with one finger. If a swipe can't hold 100 in a row, a macro pad (Plan B) takes the timing off your hands. Cronus (Plan C) works this week and doubles as the tool for sweeping timings."

export type Plan = {
  tag: string
  route: string
  title: string
  why: string
  cost: string
  time: string
  steps: { id: string; t: string }[]
  note?: string
}

export const PLANS: Plan[] = [
  {
    tag: 'Plan A',
    route: 'swipe',
    title: 'Access controller swipe',
    why: 'Cheapest real test, and allowed everywhere: no macro, every press is your finger, and the geometry sets the timing. Sony supports pairing it with your DualSense, so you keep every DualSense feature.',
    cost: '$59–90 + about $80–175 of switches',
    time: '≈1–2 h of yours + delivery',
    steps: [
      { id: 'a1', t: 'Buy the Access controller ($59 on PlayStation Direct until 21 Dec, $89 list)' },
      { id: 'a2', t: "Get Logitech's Adaptive Gaming Kit for Access Controller ($79.99): two light-touch buttons; add a third low-force switch or a second kit" },
      { id: 'a3', t: 'Pair it with your DualSense as one controller; set three expansion ports to R1, Square and L1, Button Toggle off' },
      { id: 'a4', t: 'Mount the three switches side by side (about 17 mm apart) where one finger can swipe them' },
      { id: 'a5', t: 'Lab: 50 swipes per batch; change the spacing if one gap keeps missing' },
    ],
    note: "Free first check: swipe three neighbouring buttons on the Access controller itself. They sit in a ring, so the swipe curves; a flat row of switches is the real test.",
  },
  {
    tag: 'Plan B',
    route: 'mz',
    title: 'ModdedZone Macro Mod DualSense',
    why: 'Least of your time if a macro is fine: order, set R1 → Square → L1 in the app, play. It is a genuine DualSense, so it works in every PS5 game and keeps haptics, adaptive triggers and wireless.',
    cost: '$84.99 base + macro charge (unlisted)',
    time: '≈1 h of yours + 1–2 weeks build',
    steps: [
      { id: 'b1', t: 'Order a Standard build with the MZ Titan chip and the Macro Mod' },
      { id: 'b2', t: 'MZ Titan app: R1 33 ms → Square 33 ms → L1 held 200 ms on a back paddle' },
      { id: 'b3', t: 'Sweep the window in the lab inside the 14-day return window' },
    ],
    note: "Unknown until it arrives: the macro's smallest time step. Returns within 14 days carry a restocking fee.",
  },
  {
    tag: 'Plan C',
    route: 'zen',
    title: 'Cronus Zen + Zen LINK',
    why: 'Working within days and the easiest way to sweep timings: scripts with millisecond waits. Official PS5 Native Mode keeps every DualSense feature and drives the borrowed Edge unmodified. Its Wi-Fi link adds jitter, so wire the PS5.',
    cost: '$127–160',
    time: '≈3 h of yours + shipping',
    steps: [
      { id: 'c1', t: 'Turn on Remote Play, Console Sharing and Offline Play; PS5 on Ethernet' },
      { id: 'c2', t: "Load the GPC script in Starter code; trigger on a button you don't use" },
      { id: 'c3', t: 'Sweep in the lab; widen to 40 ms or more if Wi-Fi spikes cause misses' },
    ],
    note: 'Cronus advises pausing PS5 updates, which can later collide with PSN’s minimum firmware.',
  },
]

// Hands-on hours to a working DMJ: estimates, except the DIY figure from the research.
export const LADDER: { name: string; h: number | null; label: string; route: string }[] = [
  { name: 'ModdedZone Macro Mod', h: 1, label: '≈1 h + 1–2 weeks build', route: 'mz' },
  { name: 'Access controller swipe', h: 1.5, label: '≈1–2 h + delivery', route: 'swipe' },
  { name: 'Brook Wingman P5', h: 2, label: '≈2 h + shipping', route: 'wp5' },
  { name: 'Cronus Zen + Zen LINK', h: 3, label: '≈3 h + shipping', route: 'zen' },
  { name: 'Access + relay macro box', h: 10, label: '≈8–12 h', route: 'relay' },
  { name: 'Macro chip inside your DualSense', h: 27.5, label: '20–35 h', route: 'chip' },
  { name: 'Finger roll practice', h: null, label: 'Open-ended, no guarantee', route: 'layout' },
]

export const STAGES = [
  { id: 'pick', t: 'Pick the route', d: 'Plan A, B or C.' },
  { id: 'get', t: 'Get the hardware', d: 'Everything here fits the $800.' },
  { id: 'recipe', t: 'Load the 33 ms recipe', d: 'R1 → Square → L1 at 0, 33 and 67 ms, or swipe 17 mm switches at about 0.5 m/s.' },
  { id: 'sweep', t: 'Sweep the window', d: 'Gaps from 17 to 67 ms, 20 tries each.' },
  { id: 'lock', t: 'Lock the best setting', d: 'The frame multiple nearest the middle of what scored 20/20.' },
  { id: 'stress', t: 'Stress test', d: 'Boss fights, frame dips, busy Wi-Fi.' },
  { id: 'streak', t: '100 in a row', d: 'Logged in the lab.' },
  { id: 'daily', t: 'Daily driver', d: 'On the controller you actually play with.' },
]

const s = (t: string, u: string): Src => ({ t, u })

export const FACTS: { k: string; v: string; c: string; s: Src[] }[] = [
  {
    k: 'The move',
    v: 'Dash, then a melee swing cancels the dash’s recovery, then a jump cancels the swing and keeps the dash’s speed. Horizontal speed and distance only. Needs the Atropian Blade; works with no enemy around.',
    c: 'community',
    s: [s('Kotaku', 'https://kotaku.com/saves-dont-matter-when-you-can-beat-returnal-in-less-th-1846931442'), X.gamerant],
  },
  { k: 'Your bindings', v: 'Dash R1, Melee Square, Jump L1. Every recipe on this page uses them.', c: 'yours', s: [] },
  {
    k: 'Frame rate',
    v: 'Returnal targets 60 fps on a base PS5, mostly locked with dips into the 50s: 16.7 ms a frame, about 20 ms in a dip. The PS5 Pro patch only raised resolution and stability. Check yours: step a captured clip frame by frame.',
    c: 'measured',
    s: [
      s('Digital Foundry via Wccftech', 'https://wccftech.com/returnal-upscaled-from-1080p-performance-mostly-60fps-drops/'),
      s('GamingBolt: Pro patch', 'https://gamingbolt.com/returnal-receives-surprise-ps5-pro-support-in-new-patch/amp'),
    ],
  },
  { k: 'One frame each', v: 'Two of the three on the same frame and only one registers, so every press needs its own frame.', c: 'community', s: [X.gamerant] },
  {
    k: 'Frames vs timing',
    v: 'No device or finger knows where frame boundaries fall. A gap of g ms lands ⌊g ÷ 16.7⌋ or one more frame apart; whole-frame gaps (16.7, 33.3 ms) are the most stable.',
    c: 'frame arithmetic',
    s: [],
  },
  {
    k: 'The window',
    v: 'How many frames the game allows between the presses is published nowhere. A sweep finds it. If it is 1–3 frames, any gap from about 21 to 46 ms works; if 1–2, only about 21 to 29 ms.',
    c: 'unmeasured',
    s: [],
  },
  {
    k: 'PS5 authentication',
    v: 'DualSense reports are authenticated, so tampered reports are rejected. Adapters get in through Remote Play or their own credentials, and Sony blocked the Cronus Zen’s USB route in Jan 2024.',
    c: 'community',
    s: [X.gimx, X.vgc],
  },
  {
    k: 'Where macros break rules',
    v: 'Keep a macro to offline single-player: not co-op, Tower of Sisyphus or Daily Challenge leaderboards, or speedrun.com runs. The swipe and layout routes are your own presses.',
    c: 'verified',
    s: [
      s('PlayStation Blog: Ascension update', 'https://blog.playstation.com/2022/03/09/returnal-ascension-update-adds-co-op-and-tower-of-sisyphus-mode/'),
      s('PlayStation Terms of Service', 'https://www.playstation.com/en-hk/legal/terms-of-service/'),
    ],
  },
]
