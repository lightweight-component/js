package com.videodedup.persistence;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.*;

/**
 * 短生命周期连接；不在线程间共享 JDBC Connection。
 */
public final class SqliteDatabase {
    private final Path path;

    public SqliteDatabase(Path path) {
        this.path = path.toAbsolutePath().normalize();
    }

    public static SqliteDatabase defaultDatabase() {
        String override = System.getProperty("videodedup.database");

        return new SqliteDatabase(override == null || override.isBlank()
            ? Path.of(System.getProperty("user.home"), ".video-deduplication", "videos.db")
            : Path.of(override));
    }

    public Path path() {
        return path;
    }

    public Connection connect() throws SQLException {
        Connection connection = DriverManager.getConnection("jdbc:sqlite:" + path);

        try (Statement statement = connection.createStatement()) {
            statement.execute("PRAGMA busy_timeout = 5000");
            statement.execute("PRAGMA foreign_keys = ON");
        } catch (SQLException exception) {
            connection.close();
            throw exception;
        }

        return connection;
    }

    public void initialize() throws IOException, SQLException {
        Files.createDirectories(path.getParent());

        try (Connection connection = connect(); Statement statement = connection.createStatement()) {
            statement.execute("PRAGMA journal_mode = WAL");
            connection.setAutoCommit(false);

            try {
                int version;
                try (ResultSet result = statement.executeQuery("PRAGMA user_version")) {
                    result.next();
                    version = result.getInt(1);
                }

                if (version > 4)
                    throw new SQLException("数据库版本高于当前程序支持的版本：" + version);

                if (version == 0) {
                    statement.executeUpdate("""
                        CREATE TABLE video_duration_cache (
                            path TEXT PRIMARY KEY NOT NULL,
                            size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
                            modified_time TEXT NOT NULL,
                            duration_micros INTEGER NOT NULL CHECK (duration_micros > 0)
                        )
                        """);
                    statement.execute("PRAGMA user_version = 1");
                }

                if (version < 2) {
                    statement.executeUpdate("""
                        CREATE TABLE videos (
                            id INTEGER PRIMARY KEY,
                            path TEXT NOT NULL UNIQUE,
                            file_name TEXT NOT NULL,
                            normalized_name TEXT NOT NULL,
                            extension TEXT NOT NULL,
                            size_bytes INTEGER,
                            modified_time TEXT,
                            duration_micros INTEGER,
                            duration_status TEXT NOT NULL CHECK(duration_status IN ('PENDING','SUCCESS','UNKNOWN','FAILED')),
                            error_message TEXT,
                            last_scanned_at TEXT NOT NULL
                        )
                        """);
                    statement.execute("CREATE INDEX videos_normalized_name ON videos(normalized_name)");
                    statement.execute("PRAGMA user_version = 2");
                }

                if (version < 3) {
                    statement.execute("ALTER TABLE videos ADD COLUMN video_codec TEXT");
                    statement.execute("ALTER TABLE videos ADD COLUMN video_bitrate_bps INTEGER");
                    statement.execute("ALTER TABLE videos ADD COLUMN total_bitrate_bps INTEGER");
                    statement.execute("ALTER TABLE videos ADD COLUMN width INTEGER");
                    statement.execute("ALTER TABLE videos ADD COLUMN height INTEGER");
                    statement.execute("ALTER TABLE videos ADD COLUMN frame_rate REAL");
                    statement.execute("ALTER TABLE videos ADD COLUMN metadata_read INTEGER NOT NULL DEFAULT 0");
                    statement.execute("PRAGMA user_version = 3");
                }

                if (version < 4) {
                    statement.execute("ALTER TABLE videos ADD COLUMN high_bitrate INTEGER CHECK(high_bitrate IN (0,1))");
                    statement.execute("ALTER TABLE videos ADD COLUMN bitrate_bppf REAL");
                    statement.execute("ALTER TABLE videos ADD COLUMN bitrate_threshold REAL");
                    statement.execute("ALTER TABLE videos ADD COLUMN bitrate_reason TEXT");
                    statement.execute("CREATE INDEX videos_high_bitrate ON videos(high_bitrate)");
                    statement.execute("PRAGMA user_version = 4");
                }

                connection.commit();
            } catch (SQLException exception) {
                connection.rollback();
                throw exception;
            }
        }
    }
}
