#!/bin/bash
# One-click DMJ test: starts chiaki-ng with the controller fix, then the DMJ trigger helper.
# Double-click in Finder, or run ./start.command [preset name from dmj.conf, e.g. "hand 1200"],
# or ./start.command record to log DMJs you do by hand instead of sending the macro.
set -euo pipefail
cd "$(dirname "$0")"

CHIAKI=/Applications/chiaki-ng.app/Contents/MacOS/chiaki
[ -x "$CHIAKI" ] || { echo "chiaki-ng not found in /Applications"; exit 1; }

# Build the helper the first time, or after dmj-trigger.c changes.
if [ ! -x dmj-trigger ] || [ dmj-trigger.c -nt dmj-trigger ]; then
  echo "Building dmj-trigger..."
  clang -O2 -o dmj-trigger dmj-trigger.c -framework IOKit -framework CoreFoundation -framework ApplicationServices
fi

# SDL's PS3/PS4 detection stalls on the Victrix Pro BFG and freezes chiaki-ng's window; turn it off.
export SDL_JOYSTICK_HIDAPI_PS3=0 SDL_JOYSTICK_HIDAPI_PS4=0

# If macOS's audio service isn't answering, start chiaki-ng without sound so it doesn't hang.
if ! perl -e 'alarm 4; exec @ARGV' /usr/sbin/system_profiler SPAudioDataType > /dev/null 2>&1; then
  echo "macOS audio isn't responding: starting chiaki-ng without sound (a restart fixes the audio)."
  export SDL_AUDIO_DRIVER=dummy SDL_AUDIODRIVER=dummy
fi

if pgrep -f "chiaki-ng.app/Contents/MacOS/chiaki" > /dev/null; then
  echo "chiaki-ng is already running; quit it first so it picks up the controller fix."
  exit 1
fi

"$CHIAKI" > /dev/null 2>&1 &
echo "Started chiaki-ng. Connect to your PS5, then come back here."
sleep 2
./dmj-trigger "$@"
