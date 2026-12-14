# Play on the TV, relay the controller through the Mac

The PS5 shows Returnal on the TV as usual. The Victrix Pro BFG plugs into the MacBook, chiaki-ng keeps a Remote Play session open with its **video turned off**, and `dmj-trigger` fires the DMJ through it. You watch the TV, so the stream's 60–80 ms of video lag never reaches you; your inputs only pick up the network hop, which a direct Ethernet cable keeps under a millisecond.

Researched 2026-12-14 against chiaki-ng v1.10.1 (source read at that tag), Sony and Apple documentation, and logs from this Mac. Labels: **official** = vendor docs or chiaki-ng's own code, **measured** = tested or published measurement, **community** = forums and guides, **inference** = reasoning, untested.

## What is known and what isn't

| Claim | Status |
|---|---|
| chiaki-ng has a no-video mode: Settings › General › **Audio/Video:** › **Video Disabled** (added in v1.9.6). It asks the PS5 for a 360p, 2 Mbps stream and drops every video packet before decoding; the session, its heartbeat and controller input carry on. | official (code) |
| The PS5 keeps showing the game on the TV during a Remote Play session. | measured (Digital Foundry timed the Portal against the TV) and community |
| Remote Play changes the TV's resolution, HDR or frame rate. | nothing found says it does |
| TV sound keeps playing during a session. | **unconfirmed**, one forum post |
| How much delay the PS5 itself adds to Remote Play *input*. | **unmeasured** anywhere |
| chiaki-ng sends each button change immediately over UDP, checks the controller every 4 ms, resends a lost packet at 20, 50, 100 and 200 ms, and puts no timestamps on input, so the PS5 sees gaps exactly as the network delivers them. | official (code) |
| A minimised or hidden chiaki-ng keeps the session, and controller input is still processed ("Process controller input when application is in background", on by default). | official (code) |
| Keyboard input, which `dmj-trigger` uses, only reaches chiaki-ng while it is the app in front. | official (Qt) |
| chiaki-ng finds a PS5 behind macOS Internet Sharing (it also broadcasts on bridge100). | inference from the code |
| A discovered console keeps its registration when its IP changes; registrations are tied to the console's MAC address. | official (code) |
| Local Remote Play works with the PS5 offline. | **unproven**; Sony expects it online. Internet Sharing keeps it online, so this only matters for static IPs |
| A direct cable gives under 1 ms round trip and almost no jitter. This Mac's Wi-Fi session showed 1.7–7.0 ms round trip, 31 bursts of 5–26% packet loss and three full dropouts in 34 minutes. | measured (this Mac) and community |

## Phase 0: now, no purchase

**chiaki-ng** (on the Mac), Settings (gear):
1. General › **Audio/Video:** › **Video Disabled**. Also General › **Action On Disconnect:** › **Do Nothing**, and **Action On Suspend:** › **Do Nothing**, so a sleeping Mac or a dropped connection doesn't put the PS5 to rest.
2. Controllers: keep **Process controller input when application is in background** checked. Uncheck **Dpad Touchpad Emulation**: with it on, L1 + R1 + D-pad up switches the D-pad to touchpad swipes on the PS5 side. The helper would still fire, since it reads the BFG directly, but your D-pad would stop acting as a D-pad in the game.
3. Keys: keep **Keyboard as controller** on, with the default keys.
4. Optional: Config › **Manage Profiles** › create a `tv-relay` profile so these settings don't touch your normal one.

**PS5**:
1. Settings › System › Remote Play: **Enable Remote Play** on, **Hide Remote Play Connection Status Pop-Up** on.
2. Settings › System › Power Saving › **Set Time Until PS5 Enters Rest Mode** › **Don't Put in Rest Mode**.
3. Settings › System › Power Saving › **Features Available in Rest Mode**: **Stay Connected to the Internet** and **Enable Turning On PS5 from Network** on.

**Mac**:
1. Power adapter connected. System Settings › Battery › Options… › **Prevent automatic sleeping on power adapter when the display is off** on.
2. Do Not Disturb on, and nothing else in front of chiaki-ng while you play (`dmj-trigger` types into the front app).
3. Optional on Wi-Fi: `sudo ifconfig awdl0 down` turns off AirDrop/Handoff's radio for the session; a 2026 test measured Wi-Fi jitter dropping from 42 ms to 1.8 ms with it off. It comes back after a restart or `sudo ifconfig awdl0 up`.

Then start with `start.command`, connect, and play looking at the TV.

## Phase 1: one cable between the Mac and the PS5, no router

**Buy**: a USB-C Ethernet adapter with an **ASIX AX88179A** chip (ASIX says it uses macOS's built-in driver) or a **Realtek RTL8153**, about $15–35, and any Cat5e/Cat6 cable, about $5–20. A normal cable works; gigabit Ethernet doesn't need a crossover cable. Avoid the older AX88179 without the "A", which needs an extra driver.

1. **Mac**: plug in the adapter and cable it to the PS5's LAN port.
2. **Mac**: System Settings › General › Sharing › turn on **Internet Sharing** › **Configure**: "Share your connection from" **Wi-Fi**, "To devices using" turn on the USB adapter › **Done**. The Mac becomes 192.168.2.1 on the cable and hands the PS5 a 192.168.2.x address, and the PS5 reaches the internet through the Mac's Wi-Fi. If the macOS firewall is on, allow chiaki-ng.
3. **PS5**: Settings › Network › Settings › Set Up Internet Connection › **Set Up Wired LAN** › **Connect**. Check Settings › Network › Connection Status › **View Connection Status** for a 192.168.2.x address and PSN sign-in. Expect NAT Type 2 or 3 because of the two layers of sharing; that's fine for single-player.
4. **chiaki-ng**: the console tile should show the 192.168.2.x address and still say registered. If it doesn't appear, use **Add Manual Host** (or F2) › Host: the PS5's IP › Registered Consoles: your console › **Add**. If it still fails, register again with a code from the PS5's Settings › System › Remote Play › **Pair Device**.
5. Check chiaki-ng's log for the "Senkusha … RTT" line (round trip should be under 1 ms) and few or no "Clamping reported packet loss" lines.

chiaki-ng's Stream tab treats 192.168.x addresses as **Local**, so its Local column settings apply on the cable.

## Phase 2: only if needed, the macro inside chiaki-ng

Moving the macro into chiaki-ng removes the "must be in front" rule and the Accessibility permission, and lets it hide the trigger button from the PS5. The hook is `StreamSession::SendFeedbackState()` and `DpadSendFeedbackState()` in `gui/src/streamsession.cpp`, which merge all controller input before `chiaki_session_set_controller_state` (thread-safe); a timing thread would hold R1, then Square, then L1, and clear the D-pad-down bit from what's sent. Building chiaki-ng on this Mac needs Homebrew (not installed), its dependencies from `.github/workflows/build-macos-arm.yml`, and roughly 30–60 minutes the first time, 1–2 minutes per rebuild.

## Tests that settle the open questions

1. **TV picture, HDR and sound**: look at the TV with chiaki-ng connected, then again with Video Disabled.
2. **Video Disabled over a long session**: 30 minutes of play plus 30 idle; check the log for heartbeats and why it ended, if it did.
3. **Background controller input**: click Finder mid-session and keep playing with the BFG.
4. **Sending keys to chiaki-ng directly** (`CGEventPostToPid`) instead of to the front app: try it with chiaki-ng in front and behind. If it works, the helper can't type into the wrong app.
5. **Input delay through Remote Play**: film the BFG and the TV at 240 fps, about 20 presses with the BFG on the Mac and 20 with it plugged into the PS5.
6. **Gap reliability**: 17, 21, 25 and 33 ms, 20 tries each, on Wi-Fi, on Wi-Fi with `awdl0` down, and on the cable; compare the Senkusha RTT and packet-loss lines in each log.
7. **Registration after moving to the cable**: the tile should still say registered.
8. **Offline Remote Play**: only if you use static IPs instead of Internet Sharing.
9. **Waking the PS5 from rest through the Mac**.

## Risks

- A sleeping Mac ends the session. With Action On Suspend set to Enter Sleep Mode, it also puts the PS5 to rest.
- The PS5 ends the session after 30 seconds without a heartbeat, for example during a Wi-Fi dropout.
- Remote Play also disconnects after an idle period of unknown length, and the PS5's rest timer applies.
- App Nap can slow a chiaki-ng that isn't in front; turning it off per app has been reported as ignored.
- `dmj-trigger` types into whichever app is in front.
- L1 + R1 + L3 + R3 opens chiaki-ng's stream menu and blocks input.
- A PS5 firmware update can break chiaki-ng until it catches up.

## Sources

**chiaki-ng**: [v1.10.1 source](https://github.com/chiaki-ng/chiaki-ng/tree/v1.10.1) · [release](https://github.com/chiaki-ng/chiaki-ng/releases/tag/v1.10.1) · [release notes](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/docs/updates/releases.md) · [configuration](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/docs/setup/configuration.md) · [automation](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/docs/setup/automation.md) · [macOS build workflow](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/.github/workflows/build-macos-arm.yml) · [issue #925](https://github.com/chiaki-ng/chiaki-ng/issues/925)

**Sony**: [Remote Play settings](https://www.playstation.com/en-us/support/games/remote-play-settings/) · [Remote Play on PS Portal](https://www.playstation.com/en-us/support/hardware/playstation-remote-play-on-psportal/) · [Remote Play help 1100001](https://remoteplay.dl.playstation.net/remoteplay/lang/en/1100001.html) · [1100006](https://remoteplay.dl.playstation.net/remoteplay/lang/en/1100006.html) · [Power saving](https://www.playstation.com/en-us/support/hardware/power-saving/) · [Connect to the internet](https://www.playstation.com/en-us/support/connectivity/internet-connect-playstation/)

**Apple**: [Share your internet connection (macOS 15)](https://support.apple.com/guide/mac-help/share-internet-connection-mac-network-users-mchlp1540/15.0/mac/15.0) · [TCP/IP settings](https://support.apple.com/guide/mac-help/change-tcp-ip-settings-on-mac-mh14129/15.0/mac/15.0) · [Sleep and wake](https://support.apple.com/guide/mac-help/set-sleep-and-wake-settings-mchle41a6ccd/15.0/mac/15.0) · [CGEvent postToPid](https://developer.apple.com/documentation/coregraphics/cgevent/posttopid) · [App Nap](https://developer.apple.com/library/archive/documentation/Performance/Conceptual/power_efficiency_guidelines_osx/AppNap.html)

**Measurements and community**: [Digital Foundry on PS Portal latency (ResetEra summary)](https://www.resetera.com/threads/playstation-portal-df-tech-review-decent-hardware-but-does-remote-play-cut-it.788895/) · [QuadStick users relaying input with Chiaki](https://groups.google.com/g/quadstick/c/9VUt3-Zt1-o) · [AWDL latency on Sequoia](https://adamlovattdevops.github.io/awdl-latency-killer/) · [Cronus Zen LINK PS5 setup](https://guide.cronus.support/zenlink-ps5-setup) · [Internet Sharing bridge100 addresses](https://forums.macrumors.com/threads/shared-internet-bridge100-your-ip.2427737) · [Direct Ethernet to PS5 for Remote Play](https://verascripts.com/blog/ps5-direct-ethernet-remote-play-setup-vision) · [Static IPs PS5 ↔ computer](https://ps5upload.phantomptr.com/faq/) · [ASIX AX88179A](https://asix.com.tw/en/product/USBEthernet/Super-Speed_USB_Ethernet/AX88179A) · [Crossover cables](https://en.wikipedia.org/wiki/Ethernet_crossover_cable)
