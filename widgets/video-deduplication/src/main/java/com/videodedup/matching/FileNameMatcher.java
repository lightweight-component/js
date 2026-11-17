package com.videodedup.matching;

import java.text.Normalizer;
import java.util.Locale;
import java.util.Objects;
import java.util.regex.Pattern;

/**
 * 无语义模型的文件名候选匹配；编号差异不作为硬性排除条件。
 */
public final class FileNameMatcher {
    private static final Pattern SEPARATORS = Pattern.compile("[\\p{P}\\p{Z}\\s]+");

    private static final Pattern VERSION_TAG = Pattern.compile(
        "副本|copy|(?:360|480|720|1080|1440|2160|4320)p|[248]k|h26[45]|x26[45]|hevc|avc");

    public enum Reason {
        SAME_STEM("主文件名相同"),
        NORMALIZED_EQUAL("名称归一化后相同"),
        SIMILAR("文件名近似"),
        NO_MATCH("未达到文件名匹配条件");

        private final String label;

        Reason(String label) {
            this.label = label;
        }

        public String label() {
            return label;
        }
    }

    public record Result(String normalizedLeft, String normalizedRight,
                         double similarityPercent, Reason reason) {
        public boolean suspected() {
            return reason != Reason.NO_MATCH;
        }
    }

    public Result compare(String left, String right, int thresholdPercent) {
        Objects.requireNonNull(left, "left");
        Objects.requireNonNull(right, "right");

        if (thresholdPercent < 0 || thresholdPercent > 100)
            throw new IllegalArgumentException("文件名相似度阈值必须在 0–100% 之间");

        String leftStem = stem(left);
        String rightStem = stem(right);
        String normalizedLeft = normalize(left);
        String normalizedRight = normalize(right);
        // 纯标记名称归一化后为空时，不将两个空串判作相同。
        boolean usable = !normalizedLeft.isEmpty() && !normalizedRight.isEmpty();
        double score = usable ? similarity(normalizedLeft, normalizedRight) : 0;
        Reason reason;

        if (!leftStem.isBlank() && leftStem.equals(rightStem)) {
            reason = Reason.SAME_STEM;
        } else if (usable && normalizedLeft.equals(normalizedRight)) {
            reason = Reason.NORMALIZED_EQUAL;
        } else if (usable && score >= thresholdPercent) {
            reason = Reason.SIMILAR;
        } else {
            reason = Reason.NO_MATCH;
        }

        return new Result(normalizedLeft, normalizedRight, score, reason);
    }

    public String normalize(String fileName) {
        String value = Normalizer.normalize(stem(fileName), Normalizer.Form.NFKC).toLowerCase(Locale.ROOT);
        StringBuilder result = new StringBuilder();

        for (String token : SEPARATORS.split(value)) {
            if (!VERSION_TAG.matcher(token).matches())
                result.append(token);
        }

        return result.toString();
    }

    private static String stem(String name) {
        // 支持文件名和两种平台的路径，不让父目录参与比较。
        int separator = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
        String basename = name.substring(separator + 1).strip();
        int dot = basename.lastIndexOf('.');

        return dot > 0 ? basename.substring(0, dot) : basename;
    }

    private static double similarity(String left, String right) {
        int[] a = left.codePoints().toArray();
        int[] b = right.codePoints().toArray();
        // Levenshtein 距离；滚动数组避免创建完整距离矩阵。
        int[] previous = new int[b.length + 1];
        int[] current = new int[b.length + 1];

        for (int j = 0; j <= b.length; j++)
            previous[j] = j;

        for (int i = 1; i <= a.length; i++) {
            current[0] = i;

            for (int j = 1; j <= b.length; j++) {
                current[j] = Math.min(Math.min(previous[j] + 1, current[j - 1] + 1), previous[j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1));
            }

            int[] swap = previous;
            previous = current;
            current = swap;
        }

        int length = Math.max(a.length, b.length);

        return 100.0 * (length - previous[b.length]) / length;
    }
}
