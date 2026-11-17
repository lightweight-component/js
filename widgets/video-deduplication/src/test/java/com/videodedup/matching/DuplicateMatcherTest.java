package com.videodedup.matching;

import com.videodedup.config.ScanOptions;
import com.videodedup.media.BitrateAssessment;
import com.videodedup.persistence.SqliteDatabase;
import com.videodedup.persistence.VideoRecord;
import com.videodedup.persistence.VideoRepository;
import com.videodedup.scan.VideoScanner;
import org.junit.Assert;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.Assert.*;

public class DuplicateMatcherTest {
    @Rule
    public TemporaryFolder temporary = new TemporaryFolder();
    private final DuplicateMatcher matcher = new DuplicateMatcher();
    private final ScanOptions strictNames = new ScanOptions(Duration.ofSeconds(3), ScanOptions.DEFAULT_EXTENSIONS, 100);

    private VideoRecord video(String name, Long size, Long duration) {
        return new VideoRecord(Path.of(name).toAbsolutePath(), Path.of(name).getFileName().toString(), "", "mp4",
            size, "time", duration, duration == null ? VideoRecord.Status.FAILED : VideoRecord.Status.SUCCESS,
            null, Instant.EPOCH, null, null, null, null, null, null,
            BitrateAssessment.evaluate(null, 0.35));
    }

    private DuplicateMatcher.Result match(VideoRecord... videos) {
        return matcher.findGroups(List.of(videos), strictNames, () -> false);
    }

    @Test
    public void matchesSizeEvenWhenDurationFailed() {
        DuplicateMatcher.Result result = match(video("甲.mp4", 123L, null), video("乙.mkv", 123L, null));
        assertEquals(1, result.groups().size());
        assertEquals(1, result.groups().get(0).matches().get(0).reasons().size());
        assertTrue(result.groups().get(0).matches().get(0).reasons().get(0).startsWith("文件大小相同"));
    }

    @Test
    public void matchesExactAndNormalizedNamesAcrossFormats() {
        assertEquals(1, match(video("a/旅行.mp4", 1L, null), video("b/旅行.mkv", 2L, null)).groups().size());
        DuplicateMatcher.Result normalized = match(video("旅行.mp4", 1L, null), video("旅行_1080p - 副本.mkv", 2L, null));
        assertTrue(normalized.groups().get(0).matches().get(0).reasons().get(0).startsWith("名称归一化后相同"));
    }

    @Test
    public void appliesConfiguredNameThresholdInclusively() {
        List<VideoRecord> videos = List.of(video("abcde.mp4", 1L, null), video("abcdf.mkv", 2L, null));
        assertEquals(1, matcher.findGroups(videos,
            new ScanOptions(Duration.ZERO, ScanOptions.DEFAULT_EXTENSIONS, 80), () -> false).groups().size());
        assertTrue(matcher.findGroups(videos,
            new ScanOptions(Duration.ZERO, ScanOptions.DEFAULT_EXTENSIONS, 81), () -> false).groups().isEmpty());
    }

    @Test
    public void durationBoundaryUsesMicrosecondsAndDoesNotMatchUnknowns() {
        VideoRecord a = video("甲.mp4", null, 100_000_000L);
        assertEquals(1, match(a, video("乙.mp4", null, 103_000_000L)).groups().size());
        assertTrue(match(a, video("乙.mp4", null, 103_000_001L)).groups().isEmpty());
        assertTrue(match(video("甲.mp4", null, null), video("乙.mp4", null, null)).groups().isEmpty());
        assertTrue(matcher.findGroups(List.of(a, video("乙.mp4", null, 100_000_001L)),
            new ScanOptions(Duration.ZERO, ScanOptions.DEFAULT_EXTENSIONS, 100), () -> false).groups().isEmpty());
    }

    @Test
    public void keepsEveryReasonAndDoesNotCompareFileWithItself() {
        VideoRecord a = video("a/旅行.mp4", 1L, 10_000_000L);
        VideoRecord b = video("b/旅行.mkv", 1L, 10_000_000L);
        DuplicateMatcher.Result result = match(a, b, a);
        assertEquals(1, result.comparedPairs());
        assertEquals(3, result.groups().get(0).matches().get(0).reasons().size());
        assertEquals(2, result.groups().get(0).videos().size());
    }

    @Test
    public void groupsChainsWithoutInventingDirectMatches() {
        DuplicateMatcher.Result result = match(video("甲.mp4", 1L, 100_000_000L),
            video("乙.mp4", 2L, 103_000_000L), video("丙.mp4", 3L, 106_000_000L),
            video("丁.mp4", 4L, 500_000_000L));
        assertEquals(1, result.groups().size());
        assertEquals(3, result.groups().get(0).videos().size());
        assertEquals(2, result.groups().get(0).matches().size());
    }

    @Test
    public void cancellationReturnsOnlyCheckedRelationships() {
        AtomicInteger checks = new AtomicInteger();
        DuplicateMatcher.Result result = matcher.findGroups(List.of(video("a.mp4", 1L, null),
                video("b.mp4", 1L, null), video("c.mp4", 1L, null)), strictNames,
            () -> checks.incrementAndGet() > 1);
        assertFalse(result.complete());
        assertEquals(1, result.comparedPairs());
        assertEquals(1, result.groups().size());
        assertEquals(2, result.groups().get(0).videos().size());
    }

    @Test
    public void integratesBatchScanAndKeepsBrokenVideosEligible() throws Exception {
        Path root = temporary.newFolder("scan").toPath();
        Files.writeString(root.resolve("旅行.mp4"), "x");
        Files.writeString(root.resolve("旅行_1080p.mkv"), "different");
        Files.writeString(root.resolve("其他.mov"), "x");
        Files.writeString(root.resolve("ignore.txt"), "x");
        SqliteDatabase database = new SqliteDatabase(temporary.getRoot().toPath().resolve("test.db"));
        database.initialize();
        VideoScanner scanner = new VideoScanner(new VideoRepository(database), path -> {
            if (path.toString().endsWith(".mkv")) throw new IOException("broken video");
            return Optional.of(Duration.ofSeconds(path.toString().endsWith(".mov") ? 100 : 10));
        });
        List<VideoRecord> records = new ArrayList<>();
        scanner.scan(root, strictNames, () -> false, records::add, Assert::fail);
        DuplicateMatcher.Result result = matcher.findGroups(records, strictNames, () -> false);
        assertEquals(3, records.size());
        assertEquals(1, result.groups().size());
        assertEquals(3, result.groups().get(0).videos().size());
        assertEquals(2, result.groups().get(0).matches().size());
    }
}
