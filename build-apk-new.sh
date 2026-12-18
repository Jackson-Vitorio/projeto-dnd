#!/bin/bash
# Build APK do projeto-dnd (versão app/) via Vite + Capacitor + Gradle
# Uso: ./build-apk-new.sh [debug|release]

set -e

cd "$(dirname "$0")"

# Configurações
JAVA_HOME="/home/openhands/java/jdk-21"
ANDROID_HOME="/home/openhands/android-sdk"
PROJECT_DIR="app"
BUILD_TYPE="${1:-debug}"

echo "========================================="
echo " projeto-dnd APK Builder (tipo: $BUILD_TYPE)"
echo "========================================="
echo ""

export JAVA_HOME
export PATH="$JAVA_HOME/bin:$PATH"
export ANDROID_HOME
export ANDROID_SDK_ROOT="$ANDROID_HOME"

echo "Java: $($JAVA_HOME/bin/java -version 2>&1 | head -1)"
echo "Android SDK: $ANDROID_HOME"
echo ""

# 1. Limpar dist
echo "1/5 Limpando dist/..."
rm -rf "$PROJECT_DIR/dist"

# 2. Build Vite
echo "2/5 Build Vite (produção)..."
cd "$PROJECT_DIR"
npm run build

# 3. Sync Capacitor
echo "3/5 Sincronizando Capacitor..."
npx capacitor sync android

# 4. Build Gradle
echo "4/5 Build Gradle ($BUILD_TYPE)..."
cd android
if [ "$BUILD_TYPE" = "release" ]; then
    ./gradlew clean assembleRelease --no-daemon
    APK="app/build/outputs/apk/release/app-release-unsigned.apk"
else
    ./gradlew clean assembleDebug --no-daemon
    APK="app/build/outputs/apk/debug/app-debug.apk"
fi

# 5. Copiar APK para raiz
echo "5/5 Copiando APK..."
cd ../..
if [ -f "$PROJECT_DIR/android/$APK" ]; then
    cp "$PROJECT_DIR/android/$APK" "projeto-dnd.apk"
    APK_SIZE=$(du -h "projeto-dnd.apk" | cut -f1)
    echo ""
    echo "========================================="
    echo "BUILD SUCESSO!"
    echo "APK: $(pwd)/projeto-dnd.apk"
    echo "Tamanho: $APK_SIZE"
    echo "========================================="
else
    echo "ERRO: APK não encontrado em $PROJECT_DIR/android/$APK"
    exit 1
fi