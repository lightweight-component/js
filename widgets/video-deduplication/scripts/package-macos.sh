#!/bin/bash
set -euo pipefail
project=$(cd "$(dirname "$0")/.." && pwd)
jdk=${JAVA_HOME:-}
settings=
while (($#)); do
    case "$1" in
        --jdk-home) jdk=$2; shift 2 ;;
        --maven-settings) settings=$2; shift 2 ;;
        -h|--help) echo 'Usage: package-macos.sh [--jdk-home JDK_HOME] [--maven-settings settings.xml]'; exit 0 ;;
        *) echo "Unknown argument: $1" >&2; exit 1 ;;
    esac
done
[[ $(uname -s) == Darwin ]] || { echo 'Requires macOS.' >&2; exit 1; }
# Detect hardware even when the calling shell runs under Rosetta.
if [[ $(uname -m) == arm64 || $(/usr/sbin/sysctl -n hw.optional.arm64 2>/dev/null || true) == 1 ]]; then
    arch=arm64; java_arch=aarch64
else
    arch=x86_64; java_arch=x86_64
fi
[[ -n "$jdk" ]] || jdk=$(/usr/libexec/java_home -v 17)
for tool in java javac jar jlink jpackage; do
    [[ -x "$jdk/bin/$tool" ]] || { echo "Missing $jdk/bin/$tool" >&2; exit 1; }
done
properties=$("$jdk/bin/java" -XshowSettings:properties -version 2>&1)
actual_arch=$(printf '%s\n' "$properties" | awk '/^[[:space:]]*os.arch =/{print $3}')
[[ "$actual_arch" == "$java_arch" ]] || { echo "JDK architecture $actual_arch does not match hardware $arch" >&2; exit 1; }
major=$(printf '%s\n' "$properties" | awk '/java.specification.version =/{print $3}')
[[ "$major" -ge 17 ]] || { echo 'Requires JDK 17+.' >&2; exit 1; }
command -v mvn >/dev/null
export JAVA_HOME="$jdk"
export PATH="$jdk/bin:$PATH"
cd "$project"
/usr/bin/sw_vers
"$jdk/bin/java" -version
mvn -version
mkdir -p target dist
work=$(mktemp -d "$project/target/portable-macos-XXXXXX")
input="$work/input"
mkdir -p "$input" "$work/output" "$work/verification"
args=(-B -ntp)
if [[ -n "$settings" ]]; then
    [[ -f "$settings" ]] || { echo "Missing Maven settings: $settings" >&2; exit 1; }
    args+=(-s "$settings")
fi
# Use a fresh Maven output directory as well as fresh dependencies; exclude test dependencies.
mvn "${args[@]}" -Pportable "-Djavacpp.platform=macosx-$arch" "-Dportable.dependencies.directory=$input" "-Dportable.build.directory=$work/build" verify
version=$(mvn "${args[@]}" help:evaluate -Dexpression=project.version -q -DforceStdout)
artifact=$(mvn "${args[@]}" help:evaluate -Dexpression=project.artifactId -q -DforceStdout)
release=${version%-SNAPSHOT}
# macOS jpackage requires a positive first component. Offset every project major
# by one so 0.x releases work and later major releases remain ordered.
[[ "$release" =~ ^(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*)){0,2}$ ]] || {
    echo "Unsupported macOS release version: $release (expected one to three integers)" >&2
    exit 1
}
major=${release%%.*}
mac_version="$((major + 1))${release#"$major"}"
printf 'Project version: %s; macOS app-version: %s\n' "$release" "$mac_version"
jar="$artifact-$version.jar"
cp "$work/build/$jar" "$input/"
"$jdk/bin/jpackage" --type app-image --name VideoDedup --app-version "$mac_version" \
    --vendor VideoDedup --description 'Video duplicate finder' --input "$input" --dest "$work/output" \
    --main-jar "$jar" --main-class com.videodedup.VideoDedupApplication \
    --add-modules java.se,java.instrument,jdk.unsupported,jdk.crypto.ec,jdk.charsets \
    --jlink-options '--strip-debug --no-man-pages --no-header-files --compress=2' \
    --java-options '-Dfile.encoding=UTF-8' --java-options '-Dapple.awt.application.name=VideoDedup' \
    --java-options '-Dapple.laf.useScreenMenuBar=true'
app="$work/output/VideoDedup.app"
"$jdk/bin/javac" -encoding UTF-8 --release 17 -cp "$app/Contents/app/*" -d "$work/verification" packaging/PortableSmokeCheck.java
verify() {
    local bundle=$1
    local data=$2
    mkdir -p "$data/home" "$data/tmp"
    /usr/bin/env -u JAVA_HOME -u JDK_HOME -u JAVA_TOOL_OPTIONS -u JDK_JAVA_OPTIONS -u _JAVA_OPTIONS PATH=/usr/bin:/bin \
        "$bundle/Contents/runtime/Contents/Home/bin/java" -Dfile.encoding=UTF-8 "-Duser.home=$data/home" \
        "-Djava.io.tmpdir=$data/tmp" -cp "$bundle/Contents/app/*:$work/verification" PortableSmokeCheck "$data"
}
# Test code stays outside the distributed app. jpackage runtimes omit java.instrument by default.
"$jdk/bin/javac" -encoding UTF-8 --release 17 -d "$work/verification" packaging/MacAppSmokeAgent.java
printf 'Premain-Class: MacAppSmokeAgent\n' > "$work/verification/agent.mf"
"$jdk/bin/jar" cfm "$work/verification/ui-agent.jar" "$work/verification/agent.mf" -C "$work/verification" MacAppSmokeAgent.class
verify_ui() {
    local bundle=$1
    local data=$2
    mkdir -p "$data/home" "$data/tmp"
    local options="\"-javaagent:$work/verification/ui-agent.jar=$data/result.txt\" -Duser.home=\"$data/home\" -Djava.io.tmpdir=\"$data/tmp\""
    /usr/bin/env -u JAVA_HOME -u JDK_HOME -u JAVA_TOOL_OPTIONS -u JDK_JAVA_OPTIONS -u _JAVA_OPTIONS PATH=/usr/bin:/bin \
        /usr/bin/open -n -W "$bundle" --env JAVA_HOME= --env PATH=/usr/bin:/bin \
        --env JDK_JAVA_OPTIONS= --env _JAVA_OPTIONS= --env "JAVA_TOOL_OPTIONS=$options" \
        --stdout "$data/stdout.log" --stderr "$data/stderr.log" &
    local open_pid=$!
    local seconds=0
    while kill -0 "$open_pid" 2>/dev/null; do
        if ((seconds >= 45)); then
            kill "$open_pid" 2>/dev/null || true
            wait "$open_pid" 2>/dev/null || true
            echo "App launch timed out: $data/stderr.log" >&2
            exit 1
        fi
        sleep 1
        seconds=$((seconds + 1))
    done
    wait "$open_pid"
    [[ -f "$data/result.txt" ]] || { echo "App UI verification failed: $data/stderr.log" >&2; exit 1; }
    cat "$data/result.txt"
}
verify "$app" "$work/verification/中文 空格/打包测试"
verify_ui "$app" "$work/verification/UI-original"
stage="$work/distribution"
mkdir -p "$stage"
/usr/bin/ditto "$app" "$stage/VideoDedup.app"
cp packaging/PORTABLE-README-macos.txt "$stage/README-macos.txt"
filename="VideoDedup-$release-macos-$arch.zip"
archive="$work/$filename"
# Archive app and instructions as siblings, preserving permissions and symlinks.
/usr/bin/ditto -c -k --sequesterRsrc "$stage" "$archive"
extracted="$work/最终解压 中文 空格"
/usr/bin/ditto -x -k "$archive" "$extracted"
verify "$extracted/VideoDedup.app" "$work/verification/中文 空格/解压测试"
verify_ui "$extracted/VideoDedup.app" "$work/verification/UI-extracted"
(cd "$work" && /usr/bin/shasum -a 256 "$filename" > "$filename.sha256")
# Publish only after all checks pass; failed builds retain diagnostics in target.
mv "$archive" "$project/dist/$filename"
mv "$archive.sha256" "$project/dist/$filename.sha256"
archive="$project/dist/$filename"
printf 'ZIP: %s\nSHA-256: %s.sha256\nExtracted app for UI validation: %s/VideoDedup.app\n' "$archive" "$archive" "$extracted"
