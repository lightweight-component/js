package com.videodedup.ui;

import com.videodedup.config.ScanOptions;
import com.videodedup.matching.DuplicateMatcher;
import com.videodedup.media.JavaCvDurationReader;
import com.videodedup.media.VideoDurationReader;
import com.videodedup.persistence.VideoRecord;
import com.videodedup.scan.VideoScanner;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.table.DefaultTableModel;
import javax.swing.table.TableRowSorter;
import java.awt.*;
import java.awt.event.ActionListener;
import java.nio.file.Path;
import java.util.concurrent.atomic.AtomicBoolean;

public final class MainFrame extends JFrame {
    private final VideoDurationReader durationReader;
    private final VideoScanner scanner;
    private DefaultTableModel model;
    private final JTextField directory = new JTextField(38);
    private ScanOptions scanOptions = ScanOptions.defaults();
    private final DuplicateResultsPanel duplicateResults = new DuplicateResultsPanel();
    private final JTabbedPane resultTabs = new JTabbedPane();
    private final JLabel status = new JLabel("选择目录开始扫描；完成后自动匹配大小、名称和时长，在疑似重复页查看。");

    public MainFrame() {
        this(new JavaCvDurationReader());
    }

    public MainFrame(VideoDurationReader durationReader) {
        this(durationReader, null);
    }

    public MainFrame(VideoDurationReader durationReader, VideoScanner scanner) {
        super("视频去重助手");
        this.durationReader = durationReader;
        this.scanner = scanner;
        setDefaultCloseOperation(WindowConstants.EXIT_ON_CLOSE);
        setMinimumSize(new Dimension(850, 500));
        setSize(1050, 650);
        setLocationRelativeTo(null);

        JPanel content = new JPanel(new BorderLayout(10, 10));
        content.setBorder(new EmptyBorder(14, 14, 14, 14));
        setContentPane(content);

        JPanel settings = new JPanel();
        settings.setLayout(new BoxLayout(settings, BoxLayout.Y_AXIS));
        JPanel folderRow = new JPanel(new FlowLayout(FlowLayout.LEFT));
        directory.setEditable(false);
        JButton choose = new JButton("选择目录");
        choose.addActionListener(event -> chooseDirectory());
        folderRow.add(new JLabel("扫描目录："));
        folderRow.add(directory);
        folderRow.add(choose);
        JButton probe = new JButton("读取单个视频时长");
        probe.addActionListener(event -> probeDuration(probe));
        folderRow.add(probe);
        settings.add(folderRow);

        JPanel scanRow = new JPanel(new FlowLayout(FlowLayout.LEFT));
        JButton scan = new JButton("开始扫描（含子目录）");
        JButton cancel = new JButton("停止扫描");
        cancel.setEnabled(false);
        scan.setEnabled(scanner != null);
        scanRow.add(scan);
        scanRow.add(cancel);
        scan.addActionListener(event -> startScan(scan, cancel, probe));
        JButton configuration = new JButton("配置…");
        configuration.addActionListener(event -> {
            ConfigurationDialog dialog = new ConfigurationDialog(this, scanOptions);
            dialog.showOptions().ifPresent(options -> {
                scanOptions = options;
                status.setText("配置已应用，下次扫描或读取时生效。");
            });
        });
        scanRow.add(configuration);
        settings.add(scanRow);

        content.add(settings, BorderLayout.NORTH);

        model = new DefaultTableModel(
            new String[]{"文件名", "完整路径", "大小（字节）", "时长（秒）", "视频编码",
                "视频码率（bit/s）", "总码率（bit/s）", "宽度", "高度", "帧率（fps）",
                "高码率判断", "判断原因", "读取状态", "失败原因"}, 0) {
            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };
        JTable table = new JTable(model);
        TableRowSorter<DefaultTableModel> sorter = new TableRowSorter<>(model);
        table.setRowSorter(sorter);
        JCheckBox highBitrateOnly = new JCheckBox("只显示疑似高码率视频");
        highBitrateOnly.setToolTipText("只筛选当前列表；未超过阈值和无法判断的记录将隐藏，扫描和入库不受影响。");
        highBitrateOnly.addActionListener(event -> {
            sorter.setRowFilter(highBitrateOnly.isSelected() ? new RowFilter<DefaultTableModel, Integer>() {
                @Override
                public boolean include(Entry<? extends DefaultTableModel, ? extends Integer> entry) {
                    return "疑似高码率".equals(entry.getValue(10));
                }
            } : null);
        });
        JLabel visibleCount = new JLabel();
        Runnable updateCount = () -> visibleCount.setText("显示 " + table.getRowCount() + " / "
            + model.getRowCount() + " 个视频");
        sorter.addRowSorterListener(event -> updateCount.run());
        model.addTableModelListener(event -> SwingUtilities.invokeLater(updateCount));
        updateCount.run();
        table.setFillsViewportHeight(true);
        table.setAutoResizeMode(JTable.AUTO_RESIZE_OFF);

        for (int column = 0; column < table.getColumnCount(); column++)
            table.getColumnModel().getColumn(column).setPreferredWidth(column == 1 ? 320 : 140);

        JPanel results = new JPanel(new BorderLayout(8, 8));
        JPanel filters = new JPanel(new FlowLayout(FlowLayout.LEFT));
        filters.add(highBitrateOnly);
        filters.add(visibleCount);
        results.add(filters, BorderLayout.NORTH);
        results.add(new JScrollPane(table), BorderLayout.CENTER);
        resultTabs.addTab("扫描视频", results);
        resultTabs.addTab("疑似重复", duplicateResults);
        content.add(resultTabs, BorderLayout.CENTER);
        content.add(status, BorderLayout.SOUTH);
    }

    private void chooseDirectory() {
        JFileChooser chooser = new JFileChooser();
        chooser.setDialogTitle("选择视频目录");
        chooser.setFileSelectionMode(JFileChooser.DIRECTORIES_ONLY);

        if (chooser.showOpenDialog(this) == JFileChooser.APPROVE_OPTION) {
            directory.setText(chooser.getSelectedFile().getAbsolutePath());
        }
    }

    private void probeDuration(JButton button) {
        final ScanOptions options = scanOptions;

        JFileChooser chooser = directory.getText().isBlank()
            ? new JFileChooser() : new JFileChooser(directory.getText());

        if (chooser.showOpenDialog(this) != JFileChooser.APPROVE_OPTION)
            return;

        Path path = chooser.getSelectedFile().toPath();
        button.setEnabled(false);
        status.setText("正在读取时长：" + path);

        new SwingWorker<java.util.Optional<java.time.Duration>, Void>() {
            @Override
            protected java.util.Optional<java.time.Duration> doInBackground() throws Exception {
                if (scanner != null) {
                    VideoRecord video = scanner.scanFile(path, options);

                    if (video.durationStatus() == VideoRecord.Status.FAILED)
                        throw new java.io.IOException(video.errorMessage());

                    return video.durationMicros() == null ? java.util.Optional.empty()
                        : java.util.Optional.of(java.time.Duration.ofNanos(video.durationMicros() * 1_000));
                }

                return durationReader.read(path);
            }

            @Override
            protected void done() {
                button.setEnabled(true);

                try {
                    java.util.Optional<java.time.Duration> duration = get();
                    status.setText(duration.isPresent()
                        ? String.format(java.util.Locale.ROOT, "时长：%.6f 秒；%s（有效结果自动缓存）",
                        duration.get().toSeconds() + duration.get().getNano() / 1_000_000_000.0, path)
                        : "时长未知：" + path);
                } catch (InterruptedException exception) {
                    Thread.currentThread().interrupt();
                    status.setText("读取已中断");
                } catch (java.util.concurrent.ExecutionException exception) {
                    status.setText("读取失败：" + exception.getCause().getMessage());
                }
            }
        }.execute();
    }

    private void startScan(JButton scan, JButton cancel, JButton probe) {
        final ScanOptions options;
        final Path root;

        try {
            if (directory.getText().isBlank())
                throw new IllegalArgumentException("请先选择扫描目录");

            options = scanOptions;
            root = Path.of(directory.getText());
        } catch (IllegalArgumentException exception) {
            JOptionPane.showMessageDialog(this, exception.getMessage(), "无法扫描", JOptionPane.WARNING_MESSAGE);

            return;
        }

        AtomicBoolean stopped = new AtomicBoolean();
        ActionListener stop = event -> {
            stopped.set(true);
            cancel.setEnabled(false);
            status.setText("正在停止；等待当前操作结束，已保存记录和已完成匹配将保留。");
        };

        cancel.addActionListener(stop);
        scan.setEnabled(false);
        probe.setEnabled(false);
        cancel.setEnabled(true);
        model.setRowCount(0);
        duplicateResults.reset();
        resultTabs.setTitleAt(1, "疑似重复");
        resultTabs.setSelectedIndex(0);
        status.setText("正在扫描：" + root);

        new SwingWorker<DuplicateMatcher.Result, VideoRecord>() {
            private int warnings;
            private String lastWarning;
            private volatile boolean matching;

            @Override
            protected DuplicateMatcher.Result doInBackground() throws Exception {
                java.util.List<VideoRecord> scanned = new java.util.ArrayList<>();
                scanner.scan(root, options, stopped::get, video -> {
                    scanned.add(video);
                    publish(video);
                }, warning -> {
                    warnings++;
                    lastWarning = warning;
                    System.err.println(warning);
                });
                if (stopped.get()) return new DuplicateMatcher.Result(java.util.List.of(), 0, false);
                matching = true;
                SwingUtilities.invokeLater(() -> {
                    if (!stopped.get()) status.setText("扫描完成，正在匹配疑似重复，可点击停止扫描取消匹配…");
                });
                return new DuplicateMatcher().findGroups(scanned, options, stopped::get);
            }

            @Override
            protected void process(java.util.List<VideoRecord> videos) {
                for (VideoRecord video : videos) {
                    model.addRow(new Object[]{video.fileName(), video.path(), video.sizeBytes(),
                        video.durationMicros() == null ? null : video.durationMicros() / 1_000_000.0,
                        displayCodec(video.videoCodec()), video.videoBitrateBps(), video.totalBitrateBps(),
                        video.width(), video.height(), video.frameRate(),
                        video.bitrateAssessment().highBitrate() == null ? "无法判断"
                            : video.bitrateAssessment().highBitrate() ? "疑似高码率" : "未超过阈值",
                        video.bitrateAssessment().reason(),
                        switch (video.durationStatus()) {
                            case PENDING -> "待读取";
                            case SUCCESS -> "成功";
                            case UNKNOWN -> "时长未知";
                            case FAILED -> "读取失败";
                        }, video.errorMessage()});
                }

                if (!stopped.get() && !matching)
                    status.setText("已保存 " + model.getRowCount() + " 个视频记录");
            }

            @Override
            protected void done() {
                scan.setEnabled(true);
                probe.setEnabled(true);
                cancel.setEnabled(false);
                cancel.removeActionListener(stop);

                try {
                    DuplicateMatcher.Result duplicates = get();
                    duplicateResults.showResult(duplicates);
                    resultTabs.setTitleAt(1, "疑似重复（" + duplicates.groups().size() + " 组）");
                    if (!duplicates.groups().isEmpty()) resultTabs.setSelectedIndex(1);
                    status.setText((stopped.get() ? "已停止" : "扫描完成") + "，已保存 "
                        + model.getRowCount() + " 个视频记录；疑似重复 " + duplicates.groups().size()
                        + " 组" + (duplicates.complete() ? "" : "（匹配未完成）") + "；目录警告 " + warnings + " 项。"
                        + (lastWarning == null ? "" : " 最近警告：" + lastWarning));
                } catch (InterruptedException exception) {
                    Thread.currentThread().interrupt();
                    status.setText("扫描已中断，已保存记录保留。");
                } catch (java.util.concurrent.ExecutionException exception) {
                    status.setText("扫描中止，已保存记录保留：" + exception.getCause().getMessage());
                }
            }
        }.execute();
    }

    private static String displayCodec(String codec) {
        if (codec == null) return null;

        return switch (codec) {
            case "h264" -> "H.264";
            case "hevc" -> "H.265 / HEVC";
            default -> codec;
        };
    }

}
