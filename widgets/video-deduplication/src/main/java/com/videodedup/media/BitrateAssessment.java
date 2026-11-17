package com.videodedup.media;

import java.util.Locale;
import java.util.Set;

/**
 * 经验初筛，不代表画质评估或一定存在压缩收益。
 */
public record BitrateAssessment(Boolean highBitrate, Double bitsPerPixelFrame, double threshold, String reason) {
    public static final double DEFAULT_THRESHOLD = 0.35;
    private static final Set<String> SUPPORTED_CODECS = Set.of("h264", "hevc", "av1", "vp8", "vp9", "mpeg4");

    public static BitrateAssessment evaluate(VideoMetadata metadata, double threshold) {
        if (!Double.isFinite(threshold) || threshold <= 0)
            throw new IllegalArgumentException("高码率判断阈值必须为正数");

        if (metadata == null || metadata.videoBitrateBps() == null || metadata.width() == null
            || metadata.height() == null || metadata.frameRate() == null)
            return new BitrateAssessment(null, null, threshold, "缺少视频码率、分辨率或帧率，无法判断");

        if (metadata.videoCodec() == null || !SUPPORTED_CODECS.contains(metadata.videoCodec().toLowerCase(Locale.ROOT)))
            return new BitrateAssessment(null, null, threshold, "当前编码不适用此规则，需人工评估");

        double value = metadata.videoBitrateBps() / ((double) metadata.width() * metadata.height() * metadata.frameRate());
        boolean high = value > threshold;
        String reason = String.format(Locale.ROOT, "%s：%.6f %s 阈值 %.6f bit/像素/帧（经验初筛，需人工复核）",
            high ? "疑似高码率" : "未超过阈值", value, high ? ">" : "≤", threshold);

        return new BitrateAssessment(high, value, threshold, reason);
    }
}
