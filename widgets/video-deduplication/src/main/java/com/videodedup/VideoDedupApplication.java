package com.videodedup;

import com.videodedup.media.CachedVideoDurationReader;
import com.videodedup.media.JavaCvDurationReader;
import com.videodedup.persistence.DurationCache;
import com.videodedup.persistence.SqliteDatabase;
import com.videodedup.persistence.VideoRepository;
import com.videodedup.scan.VideoScanner;
import com.videodedup.ui.MainFrame;

import javax.swing.*;

public final class VideoDedupApplication {
    private VideoDedupApplication() {
    }

    public static void main(String[] args) {
        SqliteDatabase database = SqliteDatabase.defaultDatabase();
        try {
            database.initialize();
        } catch (java.io.IOException | java.sql.SQLException exception) {
            SwingUtilities.invokeLater(() -> JOptionPane.showMessageDialog(null,
                "无法初始化数据库：" + database.path() + "\n" + exception.getMessage(),
                "启动失败", JOptionPane.ERROR_MESSAGE));
            return;
        }
        CachedVideoDurationReader durationReader = new CachedVideoDurationReader(new JavaCvDurationReader(), new DurationCache(database));
        SwingUtilities.invokeLater(() -> {
            try {
                UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());
            } catch (Exception exception) {
                System.err.println("无法加载系统外观，使用默认外观：" + exception.getMessage());
            }
            new MainFrame(durationReader, new VideoScanner(new VideoRepository(database), durationReader)).setVisible(true);
        });
    }
}
