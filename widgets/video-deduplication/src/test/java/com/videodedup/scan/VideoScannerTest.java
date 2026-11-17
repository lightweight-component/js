package com.videodedup.scan;

import com.videodedup.config.ScanOptions;
import com.videodedup.persistence.SqliteDatabase;
import com.videodedup.persistence.VideoRecord;
import com.videodedup.persistence.VideoRepository;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.Assert.*;

public class VideoScannerTest {
    @Rule
    public TemporaryFolder temporary = new TemporaryFolder();

    @Test
    public void savesAllStatusesAndUpdatesWithoutDuplicates() throws Exception {
        Path root = temporary.newFolder("videos").toPath();
        Files.createDirectories(root.resolve("nested"));
        Files.writeString(root.resolve("正常_1080p.MP4"), "good");
        Files.writeString(root.resolve("nested/broken.mkv"), "broken");
        Files.writeString(root.resolve("unknown.mov"), "unknown");
        Files.writeString(root.resolve("ignore.txt"), "ignore");
        SqliteDatabase db = new SqliteDatabase(temporary.getRoot().toPath().resolve("db/videos.db"));
        db.initialize();
        List<VideoRecord> records = new ArrayList<>();
        VideoScanner scanner = new VideoScanner(new VideoRepository(db), path -> {
            String name = path.getFileName().toString();
            if (name.startsWith("broken")) throw new IOException("bad media");
            return name.startsWith("unknown") ? Optional.empty() : Optional.of(Duration.ofSeconds(12));
        });
        scanner.scan(root, ScanOptions.defaults(), () -> false, records::add, warning -> fail(warning));
        assertEquals(3, records.size());
        assertEquals(1, records.stream().filter(record -> record.durationStatus() == VideoRecord.Status.FAILED).count());
        assertEquals(1, records.stream().filter(record -> record.durationStatus() == VideoRecord.Status.UNKNOWN).count());
        scanner.scan(root, ScanOptions.defaults(), () -> false, record -> {
        }, warning -> fail(warning));
        SqliteDatabase reopened = new SqliteDatabase(db.path());
        reopened.initialize();
        try (Connection connection = reopened.connect(); Statement statement = connection.createStatement()) {
            try (ResultSet result = statement.executeQuery("SELECT count(*),count(DISTINCT id) FROM videos")) {
                result.next();
                assertEquals(3, result.getInt(1));
                assertEquals(3, result.getInt(2));
            }
            try (ResultSet result = statement.executeQuery("SELECT * FROM videos WHERE extension='mkv'")) {
                result.next();
                assertEquals("FAILED", result.getString("duration_status"));
                assertTrue(result.getString("error_message").contains("bad media"));
                assertNull(result.getObject("duration_micros"));
                assertNotNull(result.getString("last_scanned_at"));
            }
            try (ResultSet result = statement.executeQuery("SELECT * FROM videos WHERE extension='mp4'")) {
                result.next();
                assertEquals("正常", result.getString("normalized_name"));
                assertEquals(12_000_000, result.getLong("duration_micros"));
            }
        }
        VideoScanner retry = new VideoScanner(new VideoRepository(db), path -> Optional.of(Duration.ofSeconds(20)));
        assertEquals(VideoRecord.Status.SUCCESS, retry.scanFile(root.resolve("nested/broken.mkv")).durationStatus());
    }

    @Test
    public void stopsBetweenFiles() throws Exception {
        Path root = temporary.newFolder("cancel").toPath();
        Files.writeString(root.resolve("a.mp4"), "a");
        Files.writeString(root.resolve("b.mp4"), "b");
        SqliteDatabase db = new SqliteDatabase(temporary.getRoot().toPath().resolve("cancel.db"));
        db.initialize();
        AtomicBoolean stop = new AtomicBoolean();
        List<VideoRecord> records = new ArrayList<>();
        VideoScanner scanner = new VideoScanner(new VideoRepository(db), path -> Optional.empty());
        scanner.scan(root, ScanOptions.defaults(), stop::get, record -> {
            records.add(record);
            stop.set(true);
        }, warning -> fail(warning));
        assertEquals(1, records.size());
    }

    @Test
    public void upgradesVersionOneWithoutLosingCache() throws Exception {
        SqliteDatabase db = new SqliteDatabase(temporary.getRoot().toPath().resolve("old.db"));
        try (Connection connection = db.connect(); Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE video_duration_cache(path TEXT PRIMARY KEY, size_bytes INTEGER, modified_time TEXT, duration_micros INTEGER)");
            statement.execute("INSERT INTO video_duration_cache VALUES ('old.mp4', 3, 'time', 12000000)");
            statement.execute("PRAGMA user_version=1");
        }
        db.initialize();
        db.initialize();
        try (Connection connection = db.connect(); Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery("SELECT duration_micros FROM video_duration_cache")) {
            assertTrue(result.next());
            assertEquals(12_000_000, result.getLong(1));
        }
    }
}
