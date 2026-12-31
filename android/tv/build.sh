#!/usr/bin/env bash
# Costruisce hermeneue-tv.apk senza Gradle. Serve ANDROID_HOME con una piattaforma e i build-tools.
set -euo pipefail
cd "$(dirname "$0")"; R=../..; O=out; rm -rf $O; mkdir -p $O/{classi,dex,assets/tv}
BT=$(ls -d "$ANDROID_HOME"/build-tools/*/ | grep -v rc | sort -V | tail -1)
PL=$(ls -d "$ANDROID_HOME"/platforms/android-[0-9][0-9] | sort -V | tail -1)/android.jar
cp $R/testi.json $R/dizionario.json $R/esempi.json $O/assets/; cp $R/tv/index.html $R/tv/tv.js $O/assets/tv/
"$BT/aapt2" compile --dir res -o $O/res.zip
"$BT/aapt2" link -o $O/base.apk -I "$PL" --manifest AndroidManifest.xml -A $O/assets --min-sdk-version 21 --target-sdk-version 34 --version-code "${VERSIONE:-1}" --version-name "1.${VERSIONE:-0}" $O/res.zip
javac -source 8 -target 8 -nowarn -encoding UTF-8 -classpath "$PL" -d $O/classi $(find java -name '*.java')
"$BT/d8" --min-api 21 --lib "$PL" --output $O/dex $(find $O/classi -name '*.class')
(cd $O/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f 4 $O/base.apk $O/allineata.apk
# chiave usa e getta: non viene conservata, quindi una nuova versione va installata dopo aver tolto la vecchia
P=$(head -c 24 /dev/urandom | base64 | tr -dc 'a-zA-Z0-9')
keytool -genkeypair -keystore $O/chiave.jks -storepass "$P" -keypass "$P" -alias tv -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=hermeneue" 2>/dev/null
"$BT/apksigner" sign --ks $O/chiave.jks --ks-pass "pass:$P" --out $O/hermeneue-tv.apk $O/allineata.apk
rm $O/chiave.jks; "$BT/apksigner" verify --min-sdk-version 21 $O/hermeneue-tv.apk; "$BT/aapt2" dump badging $O/hermeneue-tv.apk | grep -E 'package|leanback|sdk'
