package com.videodedup.config;

import java.nio.file.Path;
import java.time.Duration;
import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 扫描配置；扩展名不带点，比较时忽略大小写。
 */
public record ScanOptions(Duration durationTolerance, Set<String> extensions, int nameSimilarityThreshold,
                          double highBitrateThreshold) {
    public ScanOptions(Duration durationTolerance, Set<String> extensions, int nameSimilarityThreshold) {
        this(durationTolerance, extensions, nameSimilarityThreshold,
            com.videodedup.media.BitrateAssessment.DEFAULT_THRESHOLD);
    }

    public static final int DEFAULT_NAME_SIMILARITY_THRESHOLD = 85;

    public ScanOptions(Duration durationTolerance, Set<String> extensions) {
        this(durationTolerance, extensions, DEFAULT_NAME_SIMILARITY_THRESHOLD);
    }

    public static final Set<String> DEFAULT_EXTENSIONS = Set.of(
        "mp4", "mkv", "avi", "mov", "wmv", "flv", "webm",
        "mpeg", "mpg", "m4v", "ts", "m2ts", "mts",
        "3gp", "3g2", "rm", "rmvb", "asf", "vob", "ogv", "f4v");

    public ScanOptions {
        if (!Double.isFinite(highBitrateThreshold) || highBitrateThreshold <= 0)
            throw new IllegalArgumentException("高码率判断阈值必须为正数");

        if (nameSimilarityThreshold < 0 || nameSimilarityThreshold > 100)
            throw new IllegalArgumentException("文件名相似度阈值必须在 0–100% 之间");

        if (durationTolerance == null || durationTolerance.isNegative())
            throw new IllegalArgumentException("时长容差不能为负数");

        extensions = extensions.stream()
            .map(String::strip)
            .map(value -> value.startsWith(".") ? value.substring(1) : value)
            .map(value -> value.toLowerCase(Locale.ROOT))
            .filter(value -> !value.isEmpty())
            .collect(Collectors.toUnmodifiableSet());

        if (extensions.isEmpty())
            throw new IllegalArgumentException("请至少填写一种视频扩展名");
    }

    public static ScanOptions defaults() {
        return new ScanOptions(Duration.ofSeconds(3), DEFAULT_EXTENSIONS);
    }

    public static ScanOptions fromInput(int toleranceSeconds, String extensionText) {
        return fromInput(toleranceSeconds, extensionText, DEFAULT_NAME_SIMILARITY_THRESHOLD);
    }

    public static ScanOptions fromInput(int toleranceSeconds, String extensionText, int nameThreshold) {
        return fromInput(toleranceSeconds, extensionText, nameThreshold,
            com.videodedup.media.BitrateAssessment.DEFAULT_THRESHOLD);
    }

    public static ScanOptions fromInput(int toleranceSeconds, String extensionText, int nameThreshold, double bitrateThreshold) {
        return new ScanOptions(Duration.ofSeconds(toleranceSeconds),
            Arrays.stream(extensionText.split("[,，;；\\s]+")).collect(Collectors.toSet()), nameThreshold, bitrateThreshold);
    }

    public boolean accepts(Path path) {
        String name = path.getFileName().toString();
        int dot = name.lastIndexOf('.');

        return dot > 0 && extensions.contains(name.substring(dot + 1).toLowerCase(Locale.ROOT));
    }
}
