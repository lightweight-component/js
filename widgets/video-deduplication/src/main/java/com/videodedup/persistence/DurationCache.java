package com.videodedup.persistence;

import java.nio.file.Path;
import java.nio.file.attribute.BasicFileAttributes;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Duration;
import java.util.Optional;

public final class DurationCache {
    private final SqliteDatabase database;

    public DurationCache(SqliteDatabase database) {
        this.database = database;
    }

    public Optional<Duration> find(Path path, BasicFileAttributes attributes) throws SQLException {
        try (Connection connection = database.connect(); PreparedStatement query = connection.prepareStatement("""
            SELECT duration_micros FROM video_duration_cache
            WHERE path = ? AND size_bytes = ? AND modified_time = ?
            """)) {
            query.setString(1, key(path));
            query.setLong(2, attributes.size());
            query.setString(3, attributes.lastModifiedTime().toString());

            try (ResultSet result = query.executeQuery()) {
                if (!result.next())
                    return Optional.empty();
                long micros = result.getLong(1);

                return Optional.of(Duration.ofSeconds(micros / 1_000_000, (micros % 1_000_000) * 1_000));
            }
        }
    }

    public synchronized void save(Path path, BasicFileAttributes attributes, Duration duration) throws SQLException {
        long micros = Math.addExact(Math.multiplyExact(duration.getSeconds(), 1_000_000), duration.getNano() / 1_000);

        if (micros <= 0)
            throw new IllegalArgumentException("仅缓存有效的正数时长");

        try (Connection connection = database.connect(); PreparedStatement query = connection.prepareStatement("""
            INSERT INTO video_duration_cache(path, size_bytes, modified_time, duration_micros)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(path) DO UPDATE SET size_bytes = excluded.size_bytes,
                modified_time = excluded.modified_time, duration_micros = excluded.duration_micros
            """)) {
            query.setString(1, key(path));
            query.setLong(2, attributes.size());
            query.setString(3, attributes.lastModifiedTime().toString());
            query.setLong(4, micros);
            query.executeUpdate();
        }
    }

    private static String key(Path path) {
        return path.toAbsolutePath().normalize().toString();
    }
}
