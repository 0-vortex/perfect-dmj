# Play on the TV, relay the controller through the Mac

The PS5 shows Returnal on the TV as usual, sound included. The Victrix Pro BFG plugs into the MacBook, where chiaki-ng keeps a Remote Play session open with its audio and video turned off, and `dmj-trigger` fires the DMJ through it. The Mac only carries your input to the PS5.

## Status, 2026-12-15

**Tested on this setup**
- The BFG Reloaded (PS5 mode, wired) works in chiaki-ng 1.10.1 when `start.command` starts it, because the launcher turns off SDL's PS3/PS4 detection.
- `dmj-trigger` fires the DMJ reliably over Wi-Fi Remote Play. At 33 ms between presses it lands one to two frames slower than a perfect DMJ.
- During a session the PS5 keeps showing the game on the TV with the same resolution, HDR and frame rate, and the TV keeps playing the sound.
- Remote Play doesn't connect while the PS5 is offline, so the PS5 needs internet access on any connection, the direct cable included.

**Applied on this Mac**
- chiaki-ng › Settings › General › **Audio/Video:** › **Audio and Video Disabled**, written to chiaki-ng's settings file while it was closed.
  - chiaki-ng now asks the PS5 for a 640×360, 2 Mbps stream and drops every video and audio packet without playing it. The session and controller input carry on ([`session.c`](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/lib/src/session.c), [`takion.c`](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/lib/src/takion.c)).
  - Audio is off as well because the TV already plays the sound; the Mac would only add a late copy.
  - During a session the chiaki-ng window shows "Audio and Video Disabled" instead of the picture.
  - To undo it, pick **Audio and Video Enabled** in the same menu.

**Not tested yet**
- A full session with Audio and Video Disabled.
- The direct cable, which waits on a USB-C Ethernet adapter.

## Play

1. Double-click `start.command`.
2. Connect to the PS5 in chiaki-ng. Its window shows "Audio and Video Disabled"; watch the TV.
3. Press **D-pad down**, then **L3**, once each so the helper learns them.
4. Keep chiaki-ng in front on the Mac, since the helper's keys go to the front app. **D-pad down** fires the DMJ; **L3** steps the gap.

## Improvements to try, cheapest first

1. **Shorter gaps.** L3 steps through 17 → 21 → 25 → 33 → 41 → 50 ms. 33 ms was one to two frames slow, so try 25, 21 and 17; `./start.command 25` starts at 25 ms.
2. **Steadier Wi-Fi until the cable arrives.** Run `sudo ifconfig awdl0 down` in Terminal before playing; `sudo ifconfig awdl0 up` or a restart turns it back on.
   - It switches off the radio AirDrop and Handoff use. A [published test on macOS 15](https://adamlovattdevops.github.io/awdl-latency-killer/) measured Wi-Fi latency spikes up to 93 ms with it on and 12 ms with it off.
   - Why it matters here: in one 34-minute session on this Mac's Wi-Fi, chiaki-ng logged 31 short bursts of 5–26% packet loss. A lost input reaches the PS5 about 20 ms late, on chiaki-ng's next resend, which can stretch a 17–21 ms gap.
3. **Direct cable.** Steps below.
4. **Macro inside chiaki-ng.** Building the DMJ into chiaki-ng removes the "keep chiaki-ng in front" rule and the Accessibility permission, and keeps D-pad down from reaching the game.
   - It hooks into `StreamSession::SendFeedbackState()` in `gui/src/streamsession.cpp`.
   - It needs a chiaki-ng build from source: Homebrew (not installed on this Mac) plus the dependencies in its [macOS build workflow](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/.github/workflows/build-macos-arm.yml). Expect roughly 30–60 minutes the first time.

## Direct cable, no router

**Buy:**
- A USB-C Ethernet adapter with an [ASIX AX88179A](https://asix.com.tw/en/product/USBEthernet/Super-Speed_USB_Ethernet/AX88179A) chip, which uses macOS's built-in driver, or a Realtek RTL8153. About $15–35.
- Any Cat5e or Cat6 cable. A normal one works, because [gigabit Ethernet doesn't need a crossover cable](https://en.wikipedia.org/wiki/Ethernet_crossover_cable).

The Mac shares its Wi-Fi internet with the PS5 over the cable, which keeps the PS5 online as Remote Play requires.

1. **Mac:** plug in the adapter and run the cable to the PS5's LAN port.
2. **Mac:** turn on Internet Sharing ([Apple's steps for macOS 15](https://support.apple.com/guide/mac-help/share-internet-connection-mac-network-users-mchlp1540/15.0/mac/15.0)).
   - Go to System Settings › General › Sharing, turn on **Internet Sharing** and click **Configure**.
   - Set "Share your connection from" to **Wi-Fi**, turn on the USB adapter under "To devices using", then click **Done**.
   - The Mac becomes [192.168.2.1 on the cable](https://forums.macrumors.com/threads/shared-internet-bridge100-your-ip.2427737) and gives the PS5 a 192.168.2.x address.
3. **PS5:** go to Settings › Network › Settings › Set Up Internet Connection › **Set Up Wired LAN** › **Connect** ([Sony](https://www.playstation.com/en-us/support/connectivity/internet-connect-playstation/)).
   - Settings › Network › Connection Status › **View Connection Status** should show a 192.168.2.x address and PSN sign-in.
4. **chiaki-ng:** the PS5 should appear at its new address, still registered, because chiaki-ng ties the registration to the console's MAC address, not its IP.
   - If it doesn't appear, click **Add Manual Host**, enter the PS5's IP under **Host**, pick your console under **Registered Consoles**, and click **Add**.
5. **Compare with Wi-Fi:** in chiaki-ng's newest log (`~/Library/Application Support/Chiaki/Chiaki/log/`), check the "Senkusha determined average RTT" line and the number of "Clamping reported packet loss" lines. Then run the gap ladder again.

## Sources

- chiaki-ng v1.10.1: [source](https://github.com/chiaki-ng/chiaki-ng/tree/v1.10.1) · [release notes](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/docs/updates/releases.md) (the Audio/Video option arrived in 1.9.6) · [settings key](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/gui/include/settings.h)
- Apple: [Share your internet connection, macOS 15](https://support.apple.com/guide/mac-help/share-internet-connection-mac-network-users-mchlp1540/15.0/mac/15.0). The labels were checked against this Mac's System Settings.
- Sony: [Connect a PS5 to the internet](https://www.playstation.com/en-us/support/connectivity/internet-connect-playstation/)
- Community: [AWDL latency on macOS 15](https://adamlovattdevops.github.io/awdl-latency-killer/) · [Internet Sharing addresses](https://forums.macrumors.com/threads/shared-internet-bridge100-your-ip.2427737)
- Hardware: [ASIX AX88179A](https://asix.com.tw/en/product/USBEthernet/Super-Speed_USB_Ethernet/AX88179A) · [crossover cables](https://en.wikipedia.org/wiki/Ethernet_crossover_cable)
