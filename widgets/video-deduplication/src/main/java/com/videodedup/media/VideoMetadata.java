package com.videodedup.media;

/**
 * 未知字段为 null；码率单位 bit/s，不用总码率冒充视频轨道码率。
 */
public record VideoMetadata(Long durationMicros, String videoCodec, Long videoBitrateBps,
                            Long totalBitrateBps, Integer width, Integer height, Double frameRate) {
    public VideoMetadata {
        durationMicros = positive(durationMicros);
        videoCodec = videoCodec == null || videoCodec.isBlank() ? null : videoCodec;
        videoBitrateBps = positive(videoBitrateBps);
        totalBitrateBps = positive(totalBitrateBps);
        width = width == null || width <= 0 ? null : width;
        height = height == null || height <= 0 ? null : height;
        frameRate = frameRate == null || !Double.isFinite(frameRate) || frameRate <= 0 ? null : frameRate;
    }

    private static Long positive(Long value) {
        return value == null || value <= 0 ? null : value;
    }
}
