package com.videodedup.persistence;

import com.videodedup.media.VideoMetadata;

import java.nio.file.Path;
import java.nio.file.attribute.BasicFileAttributes;
import java.sql.*;
import java.util.Optional;

public final class VideoRepository {
    private final SqliteDatabase database;

    public VideoRepository(SqliteDatabase database) {
        this.database = database;
    }

    public synchronized void save(VideoRecord video) throws SQLException {
        try (Connection connection = database.connect(); PreparedStatement query = connection.prepareStatement("""
            INSERT INTO videos(path, file_name, normalized_name, extension, size_bytes, modified_time,
                duration_micros, duration_status, error_message, last_scanned_at,
                video_codec, video_bitrate_bps, total_bitrate_bps, width, height, frame_rate, metadata_read,
                high_bitrate, bitrate_bppf, bitrate_threshold, bitrate_reason)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(path) DO UPDATE SET file_name=excluded.file_name,
                normalized_name=excluded.normalized_name, extension=excluded.extension,
                size_bytes=excluded.size_bytes, modified_time=excluded.modified_time,
                duration_micros=excluded.duration_micros, duration_status=excluded.duration_status,
                error_message=excluded.error_message, last_scanned_at=excluded.last_scanned_at,
                video_codec=excluded.video_codec, video_bitrate_bps=excluded.video_bitrate_bps,
                total_bitrate_bps=excluded.total_bitrate_bps, width=excluded.width,
                height=excluded.height, frame_rate=excluded.frame_rate, metadata_read=excluded.metadata_read,
                high_bitrate=excluded.high_bitrate, bitrate_bppf=excluded.bitrate_bppf,
                bitrate_threshold=excluded.bitrate_threshold, bitrate_reason=excluded.bitrate_reason
            """)) {
            query.setString(1, video.path().toAbsolutePath().normalize().toString());
            query.setString(2, video.fileName());
            query.setString(3, video.normalizedName());
            query.setString(4, video.extension());
            if (video.sizeBytes() == null) query.setNull(5, Types.BIGINT);
            else query.setLong(5, video.sizeBytes());
            query.setString(6, video.modifiedTime());
            if (video.durationMicros() == null) query.setNull(7, Types.BIGINT);
            else query.setLong(7, video.durationMicros());
            query.setString(8, video.durationStatus().name());
            query.setString(9, video.errorMessage());
            query.setString(10, video.lastScannedAt().toString());
            query.setString(11, video.videoCodec());
            query.setObject(12, video.videoBitrateBps(), Types.BIGINT);
            query.setObject(13, video.totalBitrateBps(), Types.BIGINT);
            query.setObject(14, video.width(), Types.INTEGER);
            query.setObject(15, video.height(), Types.INTEGER);
            query.setObject(16, video.frameRate(), Types.DOUBLE);
            query.setInt(17, video.durationStatus() == VideoRecord.Status.SUCCESS
                || video.durationStatus() == VideoRecord.Status.UNKNOWN ? 1 : 0);
            com.videodedup.media.BitrateAssessment assessment = video.bitrateAssessment();
            query.setObject(18, assessment.highBitrate() == null ? null : assessment.highBitrate() ? 1 : 0, Types.INTEGER);
            query.setObject(19, assessment.bitsPerPixelFrame(), Types.DOUBLE);
            query.setDouble(20, assessment.threshold());
            query.setString(21, assessment.reason());
            query.executeUpdate();
        }
    }

    public Optional<VideoMetadata> findMetadata(Path path, BasicFileAttributes attributes) throws SQLException {
        try (Connection connection = database.connect(); PreparedStatement query = connection.prepareStatement("""
            SELECT * FROM videos WHERE path=? AND size_bytes=? AND modified_time=?
                AND metadata_read=1 AND duration_status='SUCCESS'
            """)) {
            query.setString(1, path.toAbsolutePath().normalize().toString());
            query.setLong(2, attributes.size());
            query.setString(3, attributes.lastModifiedTime().toString());

            try (ResultSet result = query.executeQuery()) {
                if (!result.next())
                    return Optional.empty();

                double frameRate = result.getDouble("frame_rate");
                Double fps = result.wasNull() ? null : frameRate;

                return Optional.of(new VideoMetadata(nullableLong(result, "duration_micros"),
                    result.getString("video_codec"), nullableLong(result, "video_bitrate_bps"),
                    nullableLong(result, "total_bitrate_bps"), nullableInteger(result, "width"),
                    nullableInteger(result, "height"), fps));
            }
        }
    }

    private static Long nullableLong(ResultSet result, String field) throws SQLException {
        long value = result.getLong(field);

        return result.wasNull() ? null : value;
    }

    private static Integer nullableInteger(ResultSet result, String field) throws SQLException {
        int value = result.getInt(field);

        return result.wasNull() ? null : value;
    }
}
