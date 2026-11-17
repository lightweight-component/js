package com.videodedup.scan;

import com.videodedup.config.ScanOptions;
import com.videodedup.matching.FileNameMatcher;
import com.videodedup.media.VideoDurationReader;
import com.videodedup.media.VideoMetadata;
import com.videodedup.persistence.VideoRecord;
import com.videodedup.persistence.VideoRepository;

import java.io.IOException;
import java.nio.file.FileVisitResult;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.SimpleFileVisitor;
import java.nio.file.attribute.BasicFileAttributes;
import java.sql.SQLException;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;
import java.util.function.BooleanSupplier;
import java.util.function.Consumer;

public final class VideoScanner {
    private final VideoRepository repository;
    private final VideoDurationReader reader;

    public VideoScanner(VideoRepository repository, VideoDurationReader reader) {
        this.repository = repository;
        this.reader = reader;
    }

    public VideoRecord scanFile(Path file) throws IOException {
        return scanFile(file, ScanOptions.defaults());
    }

    public VideoRecord scanFile(Path file, ScanOptions options) throws IOException {
        BasicFileAttributes attributes;
        try {
            attributes = Files.readAttributes(file, BasicFileAttributes.class);
            if (!attributes.isRegularFile()) throw new IOException("不是普通文件：" + file);
        } catch (IOException exception) {
            return scanFile(file, null, exception, options.highBitrateThreshold());
        }
        return scanFile(file, attributes, null, options.highBitrateThreshold());
    }

    public void scan(Path root, ScanOptions options, BooleanSupplier cancelled,
                     Consumer<VideoRecord> onVideo, Consumer<String> onWarning) throws IOException {
        if (!Files.isDirectory(root)) throw new IOException("扫描目录不存在或无法访问：" + root);
        // 不跟随符号链接，避免递归循环和扫描到目录外。
        Files.walkFileTree(root, new SimpleFileVisitor<>() {
            @Override
            public FileVisitResult preVisitDirectory(Path directory, BasicFileAttributes attributes) {
                return cancelled.getAsBoolean() ? FileVisitResult.TERMINATE : FileVisitResult.CONTINUE;
            }

            @Override
            public FileVisitResult visitFile(Path file, BasicFileAttributes attributes) throws IOException {
                if (cancelled.getAsBoolean()) return FileVisitResult.TERMINATE;
                if (attributes.isRegularFile() && options.accepts(file)) {
                    onVideo.accept(scanFile(file, attributes, null, options.highBitrateThreshold()));
                }
                return FileVisitResult.CONTINUE;
            }

            @Override
            public FileVisitResult visitFileFailed(Path file, IOException error) throws IOException {
                if (cancelled.getAsBoolean()) return FileVisitResult.TERMINATE;
                if (options.accepts(file)) onVideo.accept(scanFile(file, null, error, options.highBitrateThreshold()));
                else onWarning.accept("无法访问：" + file + "；" + error.getMessage());
                return FileVisitResult.CONTINUE;
            }

            @Override
            public FileVisitResult postVisitDirectory(Path directory, IOException error) {
                if (error != null) onWarning.accept("读取目录失败：" + directory + "；" + error.getMessage());
                return cancelled.getAsBoolean() ? FileVisitResult.TERMINATE : FileVisitResult.CONTINUE;
            }
        });
    }

    private VideoRecord scanFile(Path file, BasicFileAttributes attributes, IOException initialError, double bitrateThreshold) throws IOException {
        Optional<VideoMetadata> cached;
        try {
            cached = attributes == null ? Optional.empty() : repository.findMetadata(file, attributes);
        } catch (SQLException exception) {
            throw new IOException("读取视频信息缓存失败：" + file, exception);
        }
        save(record(file, attributes, null, VideoRecord.Status.PENDING, null, bitrateThreshold));
        VideoRecord result;
        try {
            if (initialError != null) throw initialError;
            VideoMetadata metadata = cached.isPresent() ? cached.get() : reader.readMetadata(file);
            // 再确认文件未在读取期间被替换，避免保存过期的时长。
            BasicFileAttributes after = Files.readAttributes(file, BasicFileAttributes.class);
            assert attributes != null;
            if (attributes.size() != after.size() || !attributes.lastModifiedTime().equals(after.lastModifiedTime())) {
                throw new IOException("读取期间文件发生变化，请重新扫描");
            }
            result = record(file, attributes, metadata,
                metadata.durationMicros() != null ? VideoRecord.Status.SUCCESS : VideoRecord.Status.UNKNOWN, null, bitrateThreshold);
        } catch (IOException | RuntimeException | LinkageError exception) {
            result = record(file, attributes, null, VideoRecord.Status.FAILED,
                exception.getClass().getSimpleName() + ": " + exception.getMessage(), bitrateThreshold);
        }
        save(result);
        return result;
    }

    private VideoRecord record(Path path, BasicFileAttributes attributes, VideoMetadata metadata,
                               VideoRecord.Status status, String error, double bitrateThreshold) {
        String name = path.getFileName().toString();
        String extension = name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        return new VideoRecord(path.toAbsolutePath().normalize(), name, new FileNameMatcher().normalize(name),
            extension, attributes == null ? null : attributes.size(),
            attributes == null ? null : attributes.lastModifiedTime().toString(),
            metadata == null ? null : metadata.durationMicros(), status, error, Instant.now(),
            metadata == null ? null : metadata.videoCodec(), metadata == null ? null : metadata.videoBitrateBps(),
            metadata == null ? null : metadata.totalBitrateBps(), metadata == null ? null : metadata.width(),
            metadata == null ? null : metadata.height(), metadata == null ? null : metadata.frameRate(),
            com.videodedup.media.BitrateAssessment.evaluate(metadata, bitrateThreshold));
    }

    private void save(VideoRecord record) throws IOException {
        try {
            repository.save(record);
        } catch (SQLException exception) {
            // 入库失败必须停止并明确报告，不能显示“扫描完成”却丢失记录。
            throw new IOException("保存视频记录失败：" + record.path(), exception);
        }
    }
}
