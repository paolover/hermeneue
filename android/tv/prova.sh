#!/usr/bin/env bash
# Prova su un televisore Android simulato: apertura, telecomando, tasto Indietro, uso senza internet.
set -euxo pipefail
O=android/tv/out; P=io.github.paolover.hermeneue
stato(){ adb logcat -d -s hermeneue:I | tail -1; }
aspetta(){ for i in $(seq 90); do adb logcat -d -s hermeneue:I | grep -q "pronta $1" && return; sleep 1; done; adb exec-out screencap -p > $O/errore.png; adb logcat -d | tail -150; exit 1; }
adb install $O/hermeneue-tv.apk; adb logcat -c
adb shell cmd package resolve-activity --brief -c android.intent.category.LEANBACK_LAUNCHER $P
adb shell am start -W -n $P/.MainActivity; aspetta ''; sleep 2; adb exec-out screencap -p > $O/1-scaffale.png
adb shell input keyevent DPAD_CENTER; sleep 2; stato
adb shell input keyevent DPAD_CENTER; sleep 1; adb shell input keyevent DPAD_CENTER; sleep 1; stato | grep -E 'volpe 0 2|volpe 0 1'
adb shell input keyevent DPAD_RIGHT; sleep 1; stato; adb exec-out screencap -p > $O/2-frase.png
adb shell input keyevent DPAD_CENTER; sleep 1; adb shell input keyevent DPAD_CENTER; sleep 1; adb exec-out screencap -p > $O/2b-traduzione.png
adb shell input keyevent BACK; sleep 2; adb exec-out screencap -p > $O/3-indietro.png; adb shell dumpsys activity activities | grep -E 'ResumedActivity' | grep -q $P
adb shell input keyevent BACK; sleep 3; ! adb shell dumpsys activity activities | grep -E 'ResumedActivity' | grep -q $P
adb shell am force-stop $P; adb shell pm clear $P; adb shell svc wifi disable || true; adb shell cmd connectivity airplane-mode enable; sleep 4; adb logcat -c
adb shell am start -W -n $P/.MainActivity; aspetta copia; sleep 2; adb exec-out screencap -p > $O/4-senza-rete.png
set +x; for f in $O/*.png; do echo "IMG $(basename $f)"; base64 -w 4000 $f; echo FINE; done
