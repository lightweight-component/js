package com.videodedup.scan;

import com.videodedup.config.ScanOptions;
import com.videodedup.media.BitrateAssessment;
import com.videodedup.media.VideoDurationReader;
import com.videodedup.media.VideoMetadata;
import com.videodedup.persistence.SqliteDatabase;
import com.videodedup.persistence.VideoRepository;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Duration;
import java.util.Optional;

import static org.junit.Assert.*;

public class BitrateAssessmentTest {
    @Rule
    public TemporaryFolder temporary = new TemporaryFolder();

    @Test
    public void accountsForFrameRateAndUsesStrictThreshold() {
        VideoMetadata lowRes = new VideoMetadata(1_000_000L, "h264", 8_000_000L, null, 640, 480, 30.0);
        assertTrue(BitrateAssessment.evaluate(lowRes, 0.35).highBitrate());
        VideoMetadata highFps = new VideoMetadata(1_000_000L, "h264", 8_000_000L, null, 640, 480, 120.0);
        assertFalse(BitrateAssessment.evaluate(highFps, 0.35).highBitrate());
        VideoMetadata boundary = new VideoMetadata(null, "hevc", 1_050L, null, 10, 10, 30.0);
        assertFalse(BitrateAssessment.evaluate(boundary, 0.35).highBitrate());
    }

    @Test
    public void doesNotUseTotalBitrateOrJudgeArchivalCodecs() {
        VideoMetadata missing = new VideoMetadata(null, "h264", null, 100_000_000L, 640, 480, 30.0);
        assertNull(BitrateAssessment.evaluate(missing, 0.35).highBitrate());
        VideoMetadata archival = new VideoMetadata(null, "prores", 100_000_000L, null, 640, 480, 30.0);
        assertNull(BitrateAssessment.evaluate(archival, 0.35).highBitrate());
        assertThrows(IllegalArgumentException.class, () -> BitrateAssessment.evaluate(missing, Double.NaN));
    }

    @Test
    public void persistsFlagAndReevaluatesCachedMetadataWhenThresholdChanges() throws Exception {
        Path file = temporary.newFile("candidate.mp4").toPath();
        SqliteDatabase db = new SqliteDatabase(temporary.getRoot().toPath().resolve("test.db"));
        db.initialize();
        VideoDurationReader reader = new VideoDurationReader() {
            public Optional<Duration> read(Path path) {
                throw new AssertionError();
            }

            public VideoMetadata readMetadata(Path path) {
                return new VideoMetadata(1_000_000L, "h264", 8_000_000L, null, 640, 480, 30.0);
            }
        };
        VideoScanner scanner = new VideoScanner(new VideoRepository(db), reader);
        assertTrue(scanner.scanFile(file).bitrateAssessment().highBitrate());
        try (Connection connection = db.connect(); Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery("SELECT * FROM videos WHERE high_bitrate=1")) {
            assertTrue(result.next());
            assertEquals(0.35, result.getDouble("bitrate_threshold"), 0.000001);
            assertTrue(result.getString("bitrate_reason").contains("疑似高码率"));
        }
        VideoScanner cached = new VideoScanner(new VideoRepository(db), path -> {
            throw new AssertionError("不要重复解码");
        });
        ScanOptions defaults = ScanOptions.defaults();
        assertFalse(cached.scanFile(file, new ScanOptions(defaults.durationTolerance(), defaults.extensions(),
            defaults.nameSimilarityThreshold(), 1.0)).bitrateAssessment().highBitrate());
        try (Connection connection = db.connect(); Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery("SELECT high_bitrate,bitrate_threshold FROM videos")) {
            result.next();
            assertEquals(0, result.getInt(1));
            assertEquals(1.0, result.getDouble(2), 0);
        }
    }
}
