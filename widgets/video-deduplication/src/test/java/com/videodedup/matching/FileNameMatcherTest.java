package com.videodedup.matching;

import com.videodedup.config.ScanOptions;
import org.junit.Test;

import static org.junit.Assert.*;

public class FileNameMatcherTest {
    private final FileNameMatcher matcher = new FileNameMatcher();

    @Test
    public void detectsExactStemAcrossFormatsAndDirectories() {
        assertEquals(FileNameMatcher.Reason.SAME_STEM,
            matcher.compare("C:\\a\\旅行.mp4", "/b/旅行.mkv", 100).reason());
    }

    @Test
    public void normalizesFullWidthCaseSeparatorsAndIndependentTags() {
        FileNameMatcher.Result result = matcher.compare("ＴＲＩＰ_旅行.mp4", "trip-旅行_1080p_H264 - 副本.mkv", 100);
        assertEquals(FileNameMatcher.Reason.NORMALIZED_EQUAL, result.reason());
        assertEquals("trip旅行", result.normalizedLeft());
    }

    @Test
    public void preservesEpisodeDateAndOrdinaryNumbers() {
        assertEquals("课程第01集20261117", matcher.normalize("课程_第01集_2026-11-17.mp4"));
        assertNotEquals(matcher.normalize("课程第01集.mp4"), matcher.normalize("课程第02集.mp4"));
        assertEquals("copycat1080project", matcher.normalize("copycat1080project.mp4"));
        // 编号不同仍可作为疑似，不硬性排除。
        assertTrue(matcher.compare("课程第01集.mp4", "课程第02集.mp4", 80).suspected());
    }

    @Test
    public void thresholdIsInclusiveAndConfigurable() {
        assertTrue(matcher.compare("abcde.mp4", "abcdf.mkv", 80).suspected());
        assertFalse(matcher.compare("abcde.mp4", "abcdf.mkv", 81).suspected());
        assertTrue(matcher.compare("abc.mp4", "xyz.mkv", 0).suspected());
        assertFalse(matcher.compare("abc.mp4", "xyz.mkv", 100).suspected());
    }

    @Test
    public void emptyNormalizedNamesDoNotMatchEachOther() {
        assertFalse(matcher.compare("1080p.mp4", "720p.mkv", 0).suspected());
        assertFalse(matcher.compare("", "", 0).suspected());
        assertTrue(matcher.compare("1080p.mp4", "1080p.mkv", 100).suspected());
    }

    @Test
    public void comparesUnicodeCodePoints() {
        assertEquals(50.0, matcher.compare("😀甲.mp4", "😀乙.mkv", 50).similarityPercent(), 0.0001);
    }

    @Test(expected = IllegalArgumentException.class)
    public void rejectsInvalidThreshold() {
        ScanOptions.fromInput(3, "mp4", 101);
    }
}
