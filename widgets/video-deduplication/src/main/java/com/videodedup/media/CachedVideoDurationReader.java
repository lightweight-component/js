package com.videodedup.media;

import com.videodedup.persistence.DurationCache;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.BasicFileAttributes;
import java.sql.SQLException;
import java.time.Duration;
import java.util.Optional;

public final class CachedVideoDurationReader implements VideoDurationReader {
    private final VideoDurationReader delegate;
    private final DurationCache cache;

    public CachedVideoDurationReader(VideoDurationReader delegate, DurationCache cache) {
        this.delegate = delegate;
        this.cache = cache;
    }

    @Override
    public VideoMetadata readMetadata(Path path) throws IOException {
        // 旧缓存仅包含时长，不能用它替代完整媒体信息；完整缓存由扫描仓库管理。
        return delegate.readMetadata(path);
    }

    @Override
    public Optional<Duration> read(Path path) throws IOException {
        BasicFileAttributes before = Files.readAttributes(path, BasicFileAttributes.class);

        if (!before.isRegularFile())
            throw new IOException("不是普通文件：" + path);

        try {
            Optional<Duration> cached = cache.find(path, before);
            if (cached.isPresent())
                return cached;
        } catch (SQLException exception) {
            // 缓存故障不影响实际探测；不吞掉文件读取错误。
            System.err.println("读取时长缓存失败：" + exception.getMessage());
        }

        Optional<Duration> duration = delegate.read(path);
        BasicFileAttributes after = Files.readAttributes(path, BasicFileAttributes.class);

        if (before.size() != after.size() || !before.lastModifiedTime().equals(after.lastModifiedTime()))
            throw new IOException("读取期间文件发生变化，请重试：" + path);

        if (duration.isPresent() && !duration.get().isNegative() && !duration.get().isZero()) {
            try {
                cache.save(path, after, duration.get());
            } catch (SQLException exception) {
                System.err.println("保存时长缓存失败：" + exception.getMessage());
            }
        }

        return duration;
    }
}
