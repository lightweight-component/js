package com.videodedup.matching;

import com.videodedup.config.ScanOptions;
import com.videodedup.persistence.VideoRecord;

import java.nio.file.Path;
import java.time.Duration;
import java.util.*;
import java.util.function.BooleanSupplier;

/**
 * 三条规则独立判断，保存直接命中关系；连通分组不代表任意两成员均重复。
 */
public final class DuplicateMatcher {
    public record Match(VideoRecord left, VideoRecord right, List<String> reasons) {
        public Match {
            reasons = List.copyOf(reasons);
        }
    }

    public record Group(int number, List<VideoRecord> videos, List<Match> matches) {
        public Group {
            videos = List.copyOf(videos);
            matches = List.copyOf(matches);
        }
    }

    public record Result(List<Group> groups, long comparedPairs, boolean complete) {
        public Result {
            groups = List.copyOf(groups);
        }
    }

    public Result findGroups(List<VideoRecord> input, ScanOptions options, BooleanSupplier cancelled) {
        Map<Path, VideoRecord> unique = new LinkedHashMap<>();
        for (VideoRecord video : input) unique.put(video.path().toAbsolutePath().normalize(), video);
        List<VideoRecord> videos = new ArrayList<>(unique.values());
        videos.sort(Comparator.comparing(video -> video.path().toString()));
        int[] parents = new int[videos.size()];
        for (int index = 0; index < parents.length; index++) parents[index] = index;
        List<IndexedMatch> matches = new ArrayList<>();
        long compared = 0;
        boolean complete = true;
        FileNameMatcher nameMatcher = new FileNameMatcher();
        outer:
        for (int left = 0; left < videos.size(); left++) {
            for (int right = left + 1; right < videos.size(); right++) {
                if (cancelled.getAsBoolean()) {
                    complete = false;
                    break outer;
                }
                VideoRecord a = videos.get(left);
                VideoRecord b = videos.get(right);
                List<String> reasons = new ArrayList<>();
                if (a.sizeBytes() != null && a.sizeBytes().equals(b.sizeBytes())) {
                    reasons.add("文件大小相同（" + a.sizeBytes() + " 字节）");
                }
                FileNameMatcher.Result name = nameMatcher.compare(a.fileName(), b.fileName(), options.nameSimilarityThreshold());
                if (name.suspected()) {
                    reasons.add(String.format(Locale.ROOT, "%s（归一化名称相似度 %.2f%%，阈值 %d%%）",
                        name.reason().label(), name.similarityPercent(), options.nameSimilarityThreshold()));
                }
                if (a.durationMicros() != null && a.durationMicros() > 0
                    && b.durationMicros() != null && b.durationMicros() > 0) {
                    long difference = Math.abs(a.durationMicros() - b.durationMicros());
                    Duration delta = Duration.ofSeconds(difference / 1_000_000, (difference % 1_000_000) * 1_000);
                    if (delta.compareTo(options.durationTolerance()) <= 0) {
                        reasons.add(String.format(Locale.ROOT, "时长接近（相差 %.6f 秒，容差 %s 秒）",
                            difference / 1_000_000.0, options.durationTolerance().toMillis() / 1000.0));
                    }
                }
                compared++;
                if (!reasons.isEmpty()) {
                    matches.add(new IndexedMatch(left, new Match(a, b, reasons)));
                    parents[root(parents, right)] = root(parents, left);
                }
            }
        }
        Map<Integer, List<Match>> groupedMatches = new LinkedHashMap<>();
        for (IndexedMatch match : matches) {
            groupedMatches.computeIfAbsent(root(parents, match.leftIndex()), ignored -> new ArrayList<>()).add(match.match());
        }
        Map<Integer, List<VideoRecord>> members = new LinkedHashMap<>();
        for (int index = 0; index < videos.size(); index++) {
            int group = root(parents, index);
            if (groupedMatches.containsKey(group)) {
                members.computeIfAbsent(group, ignored -> new ArrayList<>()).add(videos.get(index));
            }
        }
        List<Group> groups = new ArrayList<>();
        for (Map.Entry<Integer, List<VideoRecord>> entry : members.entrySet()) {
            groups.add(new Group(groups.size() + 1, entry.getValue(), groupedMatches.get(entry.getKey())));
        }
        return new Result(groups, compared, complete);
    }

    private record IndexedMatch(int leftIndex, Match match) {
    }

    private static int root(int[] parents, int index) {
        while (parents[index] != index) {
            parents[index] = parents[parents[index]];
            index = parents[index];
        }
        return index;
    }
}
