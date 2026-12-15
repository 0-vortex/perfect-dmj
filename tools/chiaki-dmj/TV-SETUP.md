# Play on the TV, relay the controller through the Mac

The PS5 shows Returnal on the TV as usual, sound included. The Victrix Pro BFG plugs into the MacBook, where chiaki-ng keeps a Remote Play session open with its audio and video turned off, and `dmj-trigger` fires the DMJ through it. A direct Ethernet cable links the Mac and the PS5. The Mac only carries your input.

## Status, 2026-12-15

**Tested on this setup**
- The BFG Reloaded (PS5 mode, wired) works in chiaki-ng 1.10.1 when `start.command` starts it, because the launcher turns off SDL's PS3/PS4 detection.
- `dmj-trigger` fires the DMJ reliably over Remote Play. Over Wi-Fi, 33 ms between presses landed one to two frames slower than a perfect DMJ.
- During a session the PS5 keeps showing the game on the TV with the same resolution, HDR and frame rate, and the TV keeps playing the sound.
- Remote Play doesn't connect while the PS5 is offline, so on the cable the PS5 gets its internet through the Mac's Wi-Fi.
- A 102-minute session over the cable, with chiaki-ng's audio and video off, ran without a drop.
- The cable cut the round trip about six-fold. chiaki-ng measures it with its own 10-ping test at the start of every session:

| | Wi-Fi (3 sessions) | Cable (1 session, 102 min) |
|---|---|---|
| Round trip | 1.73–7.01 ms, average 2.0–3.3 per session | 0.29–0.43 ms, average 0.35 |
| PS5 check-ins (one every 5 s) more than 50 ms late | 0 | 1, at 55 ms |
| Packet-loss bursts | 31 in a 34-minute session | not measured: chiaki-ng only counts loss on the video stream, which is off |

**Applied**
- chiaki-ng › Settings › General › **Audio/Video:** › **Audio and Video Disabled**.
  - chiaki-ng asks the PS5 for a 640×360, 2 Mbps stream and drops every video and audio packet without playing it. The session and controller input carry on ([`session.c`](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/lib/src/session.c), [`takion.c`](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/lib/src/takion.c)).
  - Audio is off as well because the TV already plays the sound; the Mac would only add a late copy.
  - During a session the chiaki-ng window shows "Audio and Video Disabled" instead of the picture. To undo it, pick **Audio and Video Enabled** in the same menu.
- The direct cable, Internet Sharing and the PS5's DNS servers, as set up under [Direct cable](#direct-cable).

**Gap results over the cable**
- 17 ms, the shortest gap the helper offers, landed good DMJs but not perfect ones.
- After a macro DMJ the follow-up dash didn't come out, so neither long gap on the test route was cleared. The first needs a medium-or-better DMJ plus a dash; the second needs a perfect DMJ plus a dash.

**Why the macro falls short of a DMJ by hand**
- By hand, the dash and the jump are held: holding the dash extends it. The follow-up dash comes once the dash's 1-second cooldown is back, by which point you're in high-momentum freefall.
- The macro taps the dash for one gap and lets go, holds the jump 200 ms, and has no follow-up dash.
- In a perfect DMJ you see only a boosted jump. In a bad one you see the dash carry you a little further, the blade start its swing, and by its second or third frame you're already in the air.

## Play

1. Check that the cable is in, Internet Sharing is on and the PS5 is on.
2. Double-click `start.command`.
3. Connect to the PS5 in chiaki-ng; it's listed at 192.168.2.2. The window shows "Audio and Video Disabled"; watch the TV.
4. Press **D-pad down**, then **L3**, once each so the helper learns them.
5. Keep chiaki-ng in front on the Mac, since the helper's keys go to the front app. **D-pad down** fires the DMJ; **L3** steps the gap.

## Improvements to try

1. **Replay a recorded DMJ.** Record mode (see the [README](README.md#record-your-own-dmjs)) logs the presses of DMJs you do by hand, with your rating of each. The macro then replays the timings of the perfect ones, dash hold and follow-up dash included.
2. **Macro inside chiaki-ng.** Building the DMJ into chiaki-ng removes the "keep chiaki-ng in front" rule and the Accessibility permission, and keeps D-pad down from reaching the game.
   - It hooks into `StreamSession::SendFeedbackState()` in `gui/src/streamsession.cpp`.
   - It needs a chiaki-ng build from source: Homebrew (not installed on this Mac) plus the dependencies in its [macOS build workflow](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/.github/workflows/build-macos-arm.yml). Expect roughly 30–60 minutes the first time.

## Direct cable

**Hardware (tested):** a USB-C Ethernet dongle with a Realtek RTL8156 chip and an Ethernet cable. macOS lists the dongle as "USB 10/100/1G/2.5G LAN", runs it with its own driver, and it linked to the PS5 at 1 Gb/s.

1. **Mac:** plug in the dongle and run the cable to the PS5's LAN port.
2. **Mac:** turn on Internet Sharing ([Apple's steps for macOS 15](https://support.apple.com/guide/mac-help/share-internet-connection-mac-network-users-mchlp1540/15.0/mac/15.0)).
   - Go to System Settings › General › Sharing, turn on **Internet Sharing** and click **Configure**.
   - Set "Share your connection from" to **Wi-Fi**, tick **USB 10/100/1G/2.5G LAN** under "To devices using", then click **Done**.
   - The Mac takes 192.168.2.1 on the cable and gives the PS5 192.168.2.2.
3. **PS5:** Settings › Network › Settings › Set Up Internet Connection › **Set Up Wired LAN** › **Connect** ([Sony](https://www.playstation.com/en-us/support/connectivity/internet-connect-playstation/)).
4. **PS5 DNS:** in Set Up Internet Connection, highlight the wired connection, press **Options** and choose **Advanced Settings**. Set **DNS Settings** to **Manual**, with the first two DNS servers your home network hands out as Primary and Secondary DNS.
   - On the Mac, `ipconfig getpacket en0 | grep domain_name_server` lists those servers. They're the ones the PS5 used on Wi-Fi.
   - Skip this and the PS5 gets an address but fails its internet test with NW-102261-2. On this Mac, Internet Sharing's own DNS service never answered the PS5: a capture on the cable showed 120 lookups and no replies. Which Mac setting blocks it wasn't tested; manual DNS avoids it.
   - With manual DNS, every lookup was answered and every connection to PlayStation's servers opened.
5. **PS5:** Settings › Network › Connection Status › **Test Internet Connection** passes.
6. **chiaki-ng** found the PS5 at 192.168.2.2 on its own and kept the registration, with no re-pairing.

To check a session, chiaki-ng's logs are in `~/Library/Application Support/Chiaki/Chiaki/log/`; the "Senkusha received Pong, RTT" lines hold the round trip.

## Sources

- chiaki-ng v1.10.1: [source](https://github.com/chiaki-ng/chiaki-ng/tree/v1.10.1) · [release notes](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/docs/updates/releases.md) (the Audio/Video option arrived in 1.9.6) · [settings key](https://github.com/chiaki-ng/chiaki-ng/blob/v1.10.1/gui/include/settings.h)
- Apple: [Share your internet connection, macOS 15](https://support.apple.com/guide/mac-help/share-internet-connection-mac-network-users-mchlp1540/15.0/mac/15.0). The labels were checked against this Mac's System Settings.
- Sony: [Connect a PS5 to the internet](https://www.playstation.com/en-us/support/connectivity/internet-connect-playstation/)
