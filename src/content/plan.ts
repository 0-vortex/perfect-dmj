import { X, type Src } from './options'

export const PLAN_SUB =
  'Run two cheap tests in parallel. Tonight, for free: chiaki-ng on your Mac with a key macro, no code. This week: a Cronus Zen ordered from a store with free returns. Zen LINK also reaches the PS5 through Remote Play, so the free test previews how the box will behave. No adapter lists the Victrix BFG, so plan on its PC (XInput) mode, wired, with a DualSense as the fallback. A modded pad is a separate decision.'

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
    route: 'zen',
    title: 'Cronus Zen + Zen LINK',
    why: 'A script box between your controller and the PS5: nothing about how you hold or play changes, and GPC scripts give millisecond waits. Official PS5 Native Mode, working within days. Its Wi-Fi link adds jitter, so wire the PS5.',
    cost: '$127–160',
    time: '≈3 h of yours + shipping',
    steps: [
      { id: 'a0', t: 'Buy from a store with easy returns, so a BFG that won’t pair costs nothing' },
      { id: 'a1', t: 'Turn on Remote Play, Console Sharing and Offline Play; PS5 on Ethernet' },
      { id: 'a1b', t: 'Switch the BFG to PC (XInput) mode and plug it into the Zen; if it isn’t recognised, use one of your DualSense pads' },
      { id: 'a2', t: "Load the GPC script in Starter code; trigger on a button you don't use in Returnal" },
      { id: 'a3', t: 'Sweep the gaps in the lab; widen to 40 ms or more if Wi-Fi spikes cause misses' },
      { id: 'a4', t: 'Lock the best setting and log 100 in a row' },
    ],
    note: 'Cronus advises pausing PS5 updates, which can later collide with PSN’s minimum firmware.',
  },
  {
    tag: 'Plan B',
    route: 'chiaki',
    title: 'chiaki-ng on your Mac, key macro first',
    why: 'Free, and you can start tonight. The first touch needs no code: chiaki-ng takes keyboard input alongside your controller, so a Hammerspoon hotkey can press three mapped keys 33 ms apart. If DMJ lands, move the timer into chiaki-ng’s own code. You play from the stream, so everything else gets 60–80 ms of extra lag.',
    cost: '$0',
    time: '≈1–2 h tonight; a weekend for the code version',
    steps: [
      { id: 'b1', t: 'Install chiaki-ng (signed Mac build from its releases page) and register it with your PS5' },
      { id: 'b1b', t: 'Check whether it sees your BFG; a DualSense works out of the box' },
      { id: 'b2', t: 'In its keyboard settings, map three spare keys to R1, Square and L1' },
      { id: 'b2b', t: 'Install Hammerspoon and paste the script in Starter code; fire it with chiaki-ng in front' },
      { id: 'b3', t: 'Later: fork chiaki-ng and move the macro into its code (sketch in Starter code)' },
    ],
    note: 'Packets carry no timestamps, so Wi-Fi retries can shift a press by 20 ms or more.',
  },
  {
    tag: 'Separate decision',
    route: 'mz',
    title: 'A new pad with the mod built in',
    why: 'Only if you want a DualSense Edge or a stock DualSense anyway: ModdedZone builds them with a Macro Mod that plays up to five timed presses from a back paddle. Configurable in a phone app, not scriptable.',
    cost: 'Edge $209.99–279.99, Standard from $84.99, + macro charge',
    time: '≈1 h of yours + 1–2 weeks build',
    steps: [
      { id: 'c1', t: 'Decide whether you want to move off the BFG at all' },
      { id: 'c2', t: 'Order with the MZ Titan chip and the Macro Mod; set R1 33 ms → Square 33 ms → L1 200 ms' },
      { id: 'c3', t: 'Sweep in the lab inside the 14-day return window' },
    ],
  },
]

// Hands-on hours to a working DMJ: estimates, not counting delivery.
export const LADDER: { name: string; h: number | null; label: string; route: string }[] = [
  { name: 'ModdedZone pad', h: 1, label: '≈1 h + 1–2 weeks build', route: 'mz' },
  { name: 'Brook Wingman P5', h: 2, label: '≈2 h + shipping', route: 'wp5' },
  { name: 'Cronus Zen + Zen LINK', h: 3, label: '≈3 h + shipping', route: 'zen' },
  { name: 'PC version on your Mac', h: 3, label: '≈3 h, last resort', route: 'pc' },
  { name: 'Titan Two + P5General', h: 5, label: '≈4–6 h + shipping', route: 'titan' },
  { name: 'chiaki-ng + key macro (no code)', h: 1.5, label: '≈1–2 h, free', route: 'chiaki' },
  { name: 'chiaki-ng macro in code', h: 10, label: '≈8–12 h of coding', route: 'chiaki' },
]

export const STAGES = [
  { id: 'pick', t: 'Pick the route', d: 'Plan A or B, or the separate pad decision.' },
  { id: 'bfg', t: 'Get your controller recognised', d: 'BFG in PC mode, or a DualSense as the fallback.' },
  { id: 'recipe', t: 'Load the 33 ms recipe', d: 'R1 → Square → L1 at 0, 33 and 67 ms, L1 held 200 ms.' },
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
    v: 'Dash, then a melee cancels the dash’s activation, then a jump cancels the melee and launches you with all of the dash’s speed and momentum, which normally trails off at the end of a dash. Needs the Atropian Blade; works with no enemy around.',
    c: 'community',
    s: [s('Kotaku', 'https://kotaku.com/saves-dont-matter-when-you-can-beat-returnal-in-less-th-1846931442'), X.gamerant],
  },
  {
    k: 'How it plays',
    v: 'Holding dash extends it, and dash has a 1-second cooldown. By hand: hold R1, tap Square, hold L1, then dash again once the cooldown is back, already in high-momentum freefall. A perfect DMJ shows only a boosted jump. In a weaker one you see the dash carry you a little further and the blade start to swing, and by its second or third frame you are already in the air. It is still a jump, so it gains height as well as distance.',
    c: 'yours',
    s: [],
  },
  {
    k: 'On PC',
    v: 'A 2023 PC tip uses a macro: dash, melee and jump go down in that order with no gap between them, dash and melee are let go straight away, and jump is held 500 ms. Untested on PS5: Remote Play sends controller states, and whether presses in the same instant keep their order there is the open question.',
    c: 'community',
    s: [
      s('Reddit r/Returnal: DMJ super jump on PC tip (2023)', 'https://www.reddit.com/r/Returnal/comments/11ejkkf/dmj_super_jump_on_pc_tip/'),
      s('Imgur: the PC macro (Feb 2023)', 'https://imgur.com/p7ArNLM'),
    ],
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
    v: 'No script knows where frame boundaries fall. A gap of g ms lands ⌊g ÷ 16.7⌋ or one more frame apart; whole-frame gaps (16.7, 33.3 ms) are the most stable.',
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
    k: 'Your BFG and adapters',
    v: 'No adapter or Remote Play client lists the Victrix Pro BFG. Its PC mode presents it as an XInput (Xbox-style) pad without touchpad or headset audio; Cronus supports wired Xbox 360-class pads and lists other third-party PS5 pads as working in PC mode only. Expect to test it; a DualSense is the officially supported fallback everywhere.',
    c: 'unverified',
    s: [
      s('Victrix Pro BFG quick start', 'https://cdn.shopify.com/s/files/1/0636/8837/6542/files/Victrix_Pro_BFG_Digital_QSG.pdf'),
      s('Cronus: supported controllers', 'https://guide.cronuszen.com/supported-devices/controller'),
      s('PlayStation: Remote Play supported controllers', 'https://www.playstation.com/support/games/playstation-remote-play-on-pc-and-mac/'),
    ],
  },
  {
    k: 'PS5 authentication',
    v: 'DualSense reports are authenticated, so tampered reports are rejected. Adapters get in through Remote Play or their own credentials, and Sony blocked the Cronus Zen’s USB route in Jan 2024.',
    c: 'community',
    s: [X.gimx, X.vgc],
  },
  {
    k: 'Where macros break rules',
    v: 'Keep the script to offline single-player: not co-op, Tower of Sisyphus or Daily Challenge leaderboards, or speedrun.com runs.',
    c: 'verified',
    s: [
      s('PlayStation Blog: Ascension update', 'https://blog.playstation.com/2022/03/09/returnal-ascension-update-adds-co-op-and-tower-of-sisyphus-mode/'),
      s('PlayStation Terms of Service', 'https://www.playstation.com/en-hk/legal/terms-of-service/'),
    ],
  },
]
