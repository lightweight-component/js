param(
    [string]$JdkHome = $env:JAVA_HOME,
    [string]$MavenSettings
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$projectDirectory = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if ($env:OS -ne 'Windows_NT' -or -not [Environment]::Is64BitOperatingSystem) {
    throw 'Packaging requires 64-bit Windows and an x64 JDK 17+.'
}
if ([string]::IsNullOrWhiteSpace($JdkHome)) {
    $JdkHome = Split-Path (Split-Path (Get-Command jpackage.exe -ErrorAction Stop).Source)
}
$jpackage = Join-Path $JdkHome 'bin/jpackage.exe'
if (-not (Test-Path -LiteralPath $jpackage)) { throw "jpackage.exe not found in $JdkHome" }

Push-Location $projectDirectory
$originalJavaHome = $env:JAVA_HOME
try {
    $env:JAVA_HOME = $JdkHome
    # Fresh inputs avoid retaining old dependency versions between packages.
    $work = Join-Path $projectDirectory ('target/portable-' + [Guid]::NewGuid().ToString('N'))
    $inputDirectory = Join-Path $work 'input'
    $outputDirectory = Join-Path $work 'output'
    New-Item -ItemType Directory -Path $inputDirectory -Force | Out-Null
    $mavenArguments = @('-B', '-ntp', '-Pportable', '-Djavacpp.platform=windows-x86_64',
        "-Dportable.dependencies.directory=$inputDirectory", 'verify')
    if ($MavenSettings) { $mavenArguments = @('-s', $MavenSettings) + $mavenArguments }
    & mvn @mavenArguments
    if ($LASTEXITCODE -ne 0) { throw 'Maven build failed.' }

    [xml]$pom = Get-Content -LiteralPath (Join-Path $projectDirectory 'pom.xml') -Raw
    $version = ([string]$pom.project.version) -replace '-SNAPSHOT$', ''
    $artifact = [string]$pom.project.artifactId
    $jarName = "$artifact-$($pom.project.version).jar"
    Copy-Item -LiteralPath (Join-Path $projectDirectory "target/$jarName") -Destination $inputDirectory

    & $jpackage --type app-image --name VideoDedup --app-version $version `
        --vendor VideoDedup --description 'Video duplicate finder' `
        --input $inputDirectory --dest $outputDirectory --main-jar $jarName `
        --main-class com.videodedup.VideoDedupApplication `
        --add-modules 'java.se,jdk.unsupported,jdk.crypto.ec,jdk.charsets' `
        --jlink-options '--strip-debug --no-man-pages --no-header-files --compress=2' `
        --java-options '-Dfile.encoding=UTF-8'
    if ($LASTEXITCODE -ne 0) { throw 'jpackage failed.' }

    $appDirectory = Join-Path $outputDirectory 'VideoDedup'
    $verification = Join-Path $work 'verification'
    New-Item -ItemType Directory -Path $verification -Force | Out-Null
    & (Join-Path $JdkHome 'bin/javac.exe') -encoding UTF-8 -cp (Join-Path $appDirectory 'app/*') `
        -d $verification (Join-Path $projectDirectory 'packaging/PortableSmokeCheck.java')
    if ($LASTEXITCODE -ne 0) { throw 'Portable smoke-check compilation failed.' }
    & (Join-Path $appDirectory 'runtime/bin/java.exe') '-Dfile.encoding=UTF-8' `
        -cp ((Join-Path $appDirectory 'app/*') + ';' + $verification) PortableSmokeCheck `
        (Join-Path $verification 'data')
    if ($LASTEXITCODE -ne 0) { throw 'Packaged Java/FFmpeg/SQLite/Swing verification failed.' }
    Copy-Item -LiteralPath (Join-Path $projectDirectory 'packaging/PORTABLE-README.txt') -Destination $appDirectory
    $distribution = Join-Path $projectDirectory 'dist'
    New-Item -ItemType Directory -Path $distribution -Force | Out-Null
    $archive = Join-Path $distribution "VideoDedup-$version-windows-x64.zip"
    Compress-Archive -LiteralPath $appDirectory -DestinationPath $archive -CompressionLevel Optimal -Force
    Get-FileHash -LiteralPath $archive -Algorithm SHA256 |
        ForEach-Object { "$($_.Hash)  $([IO.Path]::GetFileName($archive))" } |
        Set-Content -LiteralPath "$archive.sha256" -Encoding ASCII
    Write-Host "Portable folder: $appDirectory"
    Write-Host "ZIP archive:     $archive"
} finally {
    $env:JAVA_HOME = $originalJavaHome
    Pop-Location
}
