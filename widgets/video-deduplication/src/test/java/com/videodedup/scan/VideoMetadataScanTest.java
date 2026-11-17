package com.videodedup.scan;

import com.videodedup.media.JavaCvDurationReader;
import com.videodedup.media.VideoDurationReader;
import com.videodedup.media.VideoMetadata;
import com.videodedup.persistence.SqliteDatabase;
import com.videodedup.persistence.VideoRecord;
import com.videodedup.persistence.VideoRepository;
import org.bytedeco.javacv.FFmpegFrameRecorder;
import org.bytedeco.javacv.Frame;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Duration;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.Assert.*;

public class VideoMetadataScanTest {
    @Rule
    public TemporaryFolder temporary = new TemporaryFolder();

    @Test
    public void readsRealVideoInOneProbeAndPersistsMetadata() throws Exception {
        Path file = temporary.getRoot().toPath().resolve("sample.mp4");
        try (FFmpegFrameRecorder recorder = new FFmpegFrameRecorder(file.toFile(), 64, 48)) {
            recorder.setFormat("mp4");
            recorder.setVideoCodecName("mpeg4");
            recorder.setFrameRate(10);
            recorder.start();
            try (Frame frame = new Frame(64, 48, Frame.DEPTH_UBYTE, 3)) {
                for (int index = 0; index < 20; index++) recorder.record(frame);
            }
        }
        SqliteDatabase database = new SqliteDatabase(temporary.getRoot().toPath().resolve("db.sqlite"));
        database.initialize();
        VideoScanner scanner = new VideoScanner(new VideoRepository(database), new JavaCvDurationReader());
        VideoRecord record = scanner.scanFile(file);
        assertEquals(VideoRecord.Status.SUCCESS, record.durationStatus());
        assertEquals("mpeg4", record.videoCodec());
        assertEquals(Integer.valueOf(64), record.width());
        assertEquals(Integer.valueOf(48), record.height());
        assertEquals(10.0, record.frameRate(), 0.01);
        assertEquals(2_000_000L, record.durationMicros().longValue());
        VideoDurationReader unexpectedProbe = path -> {
            throw new AssertionError("应复用完整信息缓存");
        };
        VideoRecord cached = new VideoScanner(new VideoRepository(database), unexpectedProbe).scanFile(file);
        assertEquals(record.videoCodec(), cached.videoCodec());
        assertEquals(record.width(), cached.width());
        assertEquals(record.totalBitrateBps(), cached.totalBitrateBps());
        try (Connection connection = database.connect(); Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery("SELECT * FROM videos")) {
            assertTrue(result.next());
            assertEquals("mpeg4", result.getString("video_codec"));
            assertEquals(64, result.getInt("width"));
            assertEquals(48, result.getInt("height"));
            assertEquals(10.0, result.getDouble("frame_rate"), 0.01);
        }
        Files.writeString(file, "invalid media");
        VideoRecord failed = scanner.scanFile(file);
        assertEquals(VideoRecord.Status.FAILED, failed.durationStatus());
        assertNull(failed.videoCodec());
        assertNull(failed.width());
    }

    @Test
    public void keepsPartialMetadataAndStoresUnknownValuesAsNull() throws Exception {
        Path file = temporary.newFile("partial.mp4").toPath();
        SqliteDatabase database = new SqliteDatabase(temporary.getRoot().toPath().resolve("partial.sqlite"));
        database.initialize();
        AtomicInteger probes = new AtomicInteger();
        VideoDurationReader reader = new VideoDurationReader() {
            public Optional<Duration> read(Path path) {
                throw new AssertionError("应只读取一次完整信息");
            }

            public VideoMetadata readMetadata(Path path) {
                probes.incrementAndGet();
                return new VideoMetadata(null, "hevc", 0L, -1L, 1920, 1080, Double.NaN);
            }
        };
        VideoScanner scanner = new VideoScanner(new VideoRepository(database), reader);
        VideoRecord record = scanner.scanFile(file);
        assertEquals(VideoRecord.Status.UNKNOWN, record.durationStatus());
        assertEquals("hevc", record.videoCodec());
        assertNull(record.videoBitrateBps());
        assertNull(record.totalBitrateBps());
        assertNull(record.frameRate());
        scanner.scanFile(file);
        assertEquals(2, probes.get());
        try (Connection connection = database.connect(); Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery("SELECT * FROM videos")) {
            result.next();
            assertNull(result.getObject("duration_micros"));
            assertNull(result.getObject("video_bitrate_bps"));
            assertNull(result.getObject("frame_rate"));
            assertEquals("hevc", result.getString("video_codec"));
        }
    }

    @Test
    public void upgradesVersionTwoAndReprobesOldDurationOnlyRows() throws Exception {
        Path file = temporary.newFile("old.mp4").toPath();
        SqliteDatabase database = new SqliteDatabase(temporary.getRoot().toPath().resolve("v2.sqlite"));
        try (Connection connection = database.connect(); Statement statement = connection.createStatement()) {
            statement.execute("""
                CREATE TABLE videos (id INTEGER PRIMARY KEY, path TEXT NOT NULL UNIQUE,
                    file_name TEXT, normalized_name TEXT, extension TEXT, size_bytes INTEGER,
                    modified_time TEXT, duration_micros INTEGER, duration_status TEXT,
                    error_message TEXT, last_scanned_at TEXT)
                """);
            statement.execute("PRAGMA user_version=2");
        }
        database.initialize();
        database.initialize();
        VideoScanner scanner = new VideoScanner(new VideoRepository(database), path -> Optional.of(Duration.ofSeconds(1)));
        assertEquals(VideoRecord.Status.SUCCESS, scanner.scanFile(file).durationStatus());
        try (Connection connection = database.connect(); Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery("SELECT * FROM videos")) {
            result.next();
            assertNull(result.getObject("video_codec"));
            assertNull(result.getObject("width"));
        }
    }
}
