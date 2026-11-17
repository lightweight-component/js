import com.videodedup.config.ScanOptions;
import com.videodedup.matching.DuplicateMatcher;
import com.videodedup.media.JavaCvDurationReader;
import com.videodedup.persistence.SqliteDatabase;
import com.videodedup.persistence.VideoRecord;
import com.videodedup.persistence.VideoRepository;
import com.videodedup.scan.VideoScanner;
import com.videodedup.ui.ConfigurationDialog;
import com.videodedup.ui.MainFrame;
import org.bytedeco.javacv.FFmpegFrameRecorder;
import org.bytedeco.javacv.Frame;

import javax.swing.SwingUtilities;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * 在打包后的 Java 运行环境中验证原生依赖及 Swing，不随应用发布。
 */
public final class PortableSmokeCheck {
    public static void main(String[] args) throws Exception {
        Path workspace = Path.of(args[0]);
        Files.createDirectories(workspace);
        Path sample = workspace.resolve("测试视频.mp4");
        try (FFmpegFrameRecorder recorder = new FFmpegFrameRecorder(sample.toFile(), 64, 48)) {
            recorder.setFormat("mp4");
            recorder.setVideoCodecName("mpeg4");
            recorder.setFrameRate(10);
            recorder.start();
            try (Frame frame = new Frame(64, 48, Frame.DEPTH_UBYTE, 3)) {
                for (int index = 0; index < 20; index++) recorder.record(frame);
            }
        }
        SqliteDatabase database = new SqliteDatabase(workspace.resolve("验证.db"));
        database.initialize();
        VideoRepository repository = new VideoRepository(database);
        VideoScanner scanner = new VideoScanner(repository, new JavaCvDurationReader());
        VideoRecord video = scanner.scanFile(sample);
        if (video.durationStatus() != VideoRecord.Status.SUCCESS || !"mpeg4".equals(video.videoCodec())
            || video.width() != 64 || video.height() != 48 || video.durationMicros() != 2_000_000L) {
            throw new AssertionError("Packaged metadata scan failed: " + video);
        }
        Path copy = workspace.resolve("副本/测试视频.mp4");
        Files.createDirectories(copy.getParent());
        Files.copy(sample, copy, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        VideoRecord duplicate = scanner.scanFile(copy);
        try (java.sql.Connection connection = database.connect(); java.sql.Statement statement = connection.createStatement();
             java.sql.ResultSet rows = statement.executeQuery("SELECT COUNT(*) FROM videos WHERE duration_status='SUCCESS' AND video_codec='mpeg4'")) {
            if (!rows.next() || rows.getInt(1) != 2) throw new AssertionError("Packaged SQLite persistence failed");
        }
        DuplicateMatcher.Result groups = new DuplicateMatcher().findGroups(java.util.List.of(video, duplicate),
            ScanOptions.defaults(), () -> false);
        if (groups.groups().size() != 1 || groups.groups().get(0).matches().get(0).reasons().size() != 3) {
            throw new AssertionError("Packaged duplicate matching failed");
        }
        SwingUtilities.invokeAndWait(() -> {
            MainFrame frame = new MainFrame(new JavaCvDurationReader(), scanner);
            ConfigurationDialog dialog = new ConfigurationDialog(frame, ScanOptions.defaults());
            dialog.dispose();
            frame.dispose();
        });
        System.out.println("PORTABLE SMOKE OK; java.home=" + System.getProperty("java.home"));
    }
}
