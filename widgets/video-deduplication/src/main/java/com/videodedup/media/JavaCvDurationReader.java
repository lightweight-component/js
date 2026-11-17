package com.videodedup.media;

import org.bytedeco.javacv.FFmpegFrameGrabber;

import java.io.IOException;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Optional;

public final class JavaCvDurationReader implements VideoDurationReader {
    @Override
    public Optional<Duration> read(Path path) throws IOException {
        Long micros = readMetadata(path).durationMicros();

        return micros == null ? Optional.empty()
            : Optional.of(Duration.ofSeconds(micros / 1_000_000, (micros % 1_000_000) * 1_000));
    }

    @Override
    @SuppressWarnings("resource")
    public VideoMetadata readMetadata(Path path) throws IOException {
        try (FFmpegFrameGrabber grabber = new FFmpegFrameGrabber(path.toFile())) {
            grabber.start();
            boolean hasVideo = grabber.getVideoStream() >= 0;
            Long videoBitrate = hasVideo ? grabber.getFormatContext().streams(grabber.getVideoStream())
                .codecpar().bit_rate() : null;
            // 编码 ID 对应标准名称，避免把硬件解码器名称保存成编码格式。
            String codec = hasVideo ? org.bytedeco.ffmpeg.global.avcodec.avcodec_get_name(
                grabber.getVideoCodec()).getString() : null;

            return new VideoMetadata(grabber.getLengthInTime(), "unknown".equals(codec) ? null : codec,
                videoBitrate, grabber.getFormatContext().bit_rate(),
                hasVideo ? grabber.getImageWidth() : null, hasVideo ? grabber.getImageHeight() : null,
                hasVideo ? grabber.getVideoFrameRate() : null);
        } catch (FFmpegFrameGrabber.Exception exception) {
            throw new IOException("无法读取视频信息：" + path, exception);
        }
    }
}
