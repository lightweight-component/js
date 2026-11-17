package com.videodedup.persistence;

import com.videodedup.media.CachedVideoDurationReader;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.BasicFileAttributes;
import java.nio.file.attribute.FileTime;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Duration;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.Assert.*;

public class SqliteDatabaseTest {
    @Rule
    public TemporaryFolder temporary = new TemporaryFolder();

    private SqliteDatabase database() throws Exception {
        SqliteDatabase db = new SqliteDatabase(temporary.getRoot().toPath().resolve("数据库/cache.db"));
        db.initialize();
        return db;
    }

    @Test
    public void initializesIdempotentlyAndUsesWal() throws Exception {
        SqliteDatabase db = database();
        db.initialize();
        try (Connection connection = db.connect(); Statement statement = connection.createStatement()) {
            try (ResultSet result = statement.executeQuery("PRAGMA user_version")) {
                assertTrue(result.next());
                assertEquals(4, result.getInt(1));
            }
            try (ResultSet result = statement.executeQuery("PRAGMA journal_mode")) {
                assertTrue(result.next());
                assertEquals("wal", result.getString(1));
            }
        }
    }

    @Test
    public void persistsAcrossReopeningAndInvalidatesChangedFiles() throws Exception {
        SqliteDatabase db = database();
        Path file = temporary.getRoot().toPath().resolve("旅行'视频.mp4");
        Files.writeString(file, "one");
        AtomicInteger calls = new AtomicInteger();
        Duration expected = Duration.ofSeconds(12, 345_678_000);
        CachedVideoDurationReader reader = new CachedVideoDurationReader(path -> {
            calls.incrementAndGet();
            return Optional.of(expected);
        }, new DurationCache(db));
        assertEquals(Optional.of(expected), reader.read(file));
        SqliteDatabase reopened = new SqliteDatabase(db.path());
        reopened.initialize();
        CachedVideoDurationReader cachedReader = new CachedVideoDurationReader(path -> {
            fail("缓存命中不应调用媒体探测");
            return Optional.empty();
        }, new DurationCache(reopened));
        assertEquals(Optional.of(expected), cachedReader.read(file));
        Files.setLastModifiedTime(file, FileTime.fromMillis(Files.getLastModifiedTime(file).toMillis() + 2000));
        reader.read(file);
        assertEquals(2, calls.get());
        Files.writeString(file, "different size");
        reader.read(file);
        assertEquals(3, calls.get());
    }

    @Test
    public void retriesUnknownAndDoesNotCacheChangingFiles() throws Exception {
        SqliteDatabase db = database();
        Path file = temporary.newFile("unknown.mp4").toPath();
        AtomicInteger calls = new AtomicInteger();
        CachedVideoDurationReader reader = new CachedVideoDurationReader(path -> {
            calls.incrementAndGet();
            return Optional.empty();
        }, new DurationCache(db));
        reader.read(file);
        reader.read(file);
        assertEquals(2, calls.get());
        CachedVideoDurationReader changing = new CachedVideoDurationReader(path -> {
            Files.writeString(path, "changed");
            return Optional.of(Duration.ofSeconds(2));
        }, new DurationCache(db));
        assertThrows(java.io.IOException.class, () -> changing.read(file));
        assertTrue(new DurationCache(db).find(file, Files.readAttributes(file, BasicFileAttributes.class)).isEmpty());
    }

    @Test
    public void rejectsNewerSchemaWithoutOverwritingIt() throws Exception {
        SqliteDatabase db = database();
        try (Connection connection = db.connect(); Statement statement = connection.createStatement()) {
            statement.execute("PRAGMA user_version = 99");
        }
        assertThrows(java.sql.SQLException.class, db::initialize);
        try (Connection connection = db.connect(); Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery("PRAGMA user_version")) {
            result.next();
            assertEquals(99, result.getInt(1));
        }
    }
}
