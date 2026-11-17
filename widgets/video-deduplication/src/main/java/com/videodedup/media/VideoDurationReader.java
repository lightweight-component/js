package com.videodedup.media;

import java.io.IOException;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Optional;

public interface VideoDurationReader {
    /**
     * 空值表示时长未知；调用者应在后台执行，失败不应中断整批扫描。
     */
    Optional<Duration> read(Path path) throws IOException;

    default VideoMetadata readMetadata(Path path) throws IOException {
        Optional<Duration> duration = read(path);
        Long micros = duration.isEmpty() ? null : Math.addExact(
            Math.multiplyExact(duration.get().getSeconds(), 1_000_000), duration.get().getNano() / 1_000);
        return new VideoMetadata(micros, null, null, null, null, null, null);
    }
}
