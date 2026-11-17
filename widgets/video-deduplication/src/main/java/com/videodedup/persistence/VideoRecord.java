package com.videodedup.persistence;

import java.nio.file.Path;
import java.time.Instant;

public record VideoRecord(Path path, String fileName, String normalizedName, String extension,
                          Long sizeBytes, String modifiedTime, Long durationMicros,
                          Status durationStatus, String errorMessage, Instant lastScannedAt,
                          String videoCodec, Long videoBitrateBps, Long totalBitrateBps,
                          Integer width, Integer height, Double frameRate,
                          com.videodedup.media.BitrateAssessment bitrateAssessment) {
    public enum Status {PENDING, SUCCESS, UNKNOWN, FAILED}
}
