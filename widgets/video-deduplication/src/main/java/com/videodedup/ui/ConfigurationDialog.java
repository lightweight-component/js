package com.videodedup.ui;

import com.videodedup.config.ScanOptions;
import com.videodedup.matching.FileNameMatcher;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;
import java.util.Optional;

/**
 * 配置草稿仅在点击应用并验证成功后提交。
 */
public final class ConfigurationDialog extends JDialog {
    private final JSpinner tolerance = new JSpinner(new SpinnerNumberModel(3, 0, Integer.MAX_VALUE, 1));
    private final JSpinner nameThreshold = new JSpinner(new SpinnerNumberModel(
        ScanOptions.DEFAULT_NAME_SIMILARITY_THRESHOLD, 0, 100, 1));
    private final JSpinner bitrateThreshold = new JSpinner(new SpinnerNumberModel(
        com.videodedup.media.BitrateAssessment.DEFAULT_THRESHOLD, 0.001, 100.0, 0.05));
    private final JTextField extensions = new JTextField(
        String.join(", ", ScanOptions.DEFAULT_EXTENSIONS.stream().sorted().toList()));
    private final JLabel feedback = new JLabel("修改后点击应用；配置仅在当前程序会话中生效。");
    private ScanOptions appliedOptions;

    public ConfigurationDialog(JFrame owner, ScanOptions options) {
        super(owner, "配置", true);
        setDefaultCloseOperation(WindowConstants.DISPOSE_ON_CLOSE);
        tolerance.setValue(Math.toIntExact(options.durationTolerance().toSeconds()));
        nameThreshold.setValue(options.nameSimilarityThreshold());
        bitrateThreshold.setValue(options.highBitrateThreshold());
        extensions.setText(String.join(", ", options.extensions().stream().sorted().toList()));
        JPanel content = new JPanel(new BorderLayout(10, 14));
        content.setBorder(new EmptyBorder(16, 16, 16, 16));
        setContentPane(content);
        JPanel settings = new JPanel();
        settings.setLayout(new BoxLayout(settings, BoxLayout.Y_AXIS));
        JPanel toleranceRow = new JPanel(new FlowLayout(FlowLayout.LEFT));
        toleranceRow.add(new JLabel("时长容差：±"));
        toleranceRow.add(tolerance);
        toleranceRow.add(new JLabel("秒（含边界）；0 表示时长完全相同"));
        settings.add(toleranceRow);

        JPanel nameRow = new JPanel(new FlowLayout(FlowLayout.LEFT));
        nameRow.add(new JLabel("文件名相似度阈值："));
        nameRow.add(nameThreshold);
        nameRow.add(new JLabel("%（含边界；数值越低，疑似候选越多）"));
        JButton compareNames = new JButton("试比较文件名");
        compareNames.addActionListener(event -> compareNames());
        nameRow.add(compareNames);
        settings.add(nameRow);

        JPanel bitrateRow = new JPanel(new FlowLayout(FlowLayout.LEFT));
        bitrateRow.add(new JLabel("疑似高码率阈值："));
        bitrateRow.add(bitrateThreshold);
        bitrateRow.add(new JLabel("bit/像素/帧，超过即标记；越低候选越多，需人工复核"));
        settings.add(bitrateRow);

        JPanel extensionRow = new JPanel(new BorderLayout(8, 0));
        extensionRow.setBorder(new EmptyBorder(4, 5, 8, 5));
        extensionRow.add(new JLabel("视频扩展名："), BorderLayout.WEST);
        extensionRow.add(extensions, BorderLayout.CENTER);
        JButton validate = new JButton("检查配置");
        validate.addActionListener(event -> validateOptions());
        extensionRow.add(validate, BorderLayout.EAST);
        settings.add(extensionRow);
        settings.add(new JLabel("疑似规则：文件大小相同 / 主文件名相同、归一化相同或近似 / 时长接近；由用户判断。"));
        content.add(settings, BorderLayout.NORTH);
        JPanel footer = new JPanel(new BorderLayout(8, 8));
        footer.add(feedback, BorderLayout.NORTH);
        JPanel actions = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        JButton apply = new JButton("应用");
        apply.addActionListener(event -> applyOptions());
        JButton cancel = new JButton("取消");
        cancel.addActionListener(event -> dispose());
        actions.add(apply);
        actions.add(cancel);
        footer.add(actions, BorderLayout.SOUTH);
        content.add(footer, BorderLayout.SOUTH);
        getRootPane().setDefaultButton(apply);
        getRootPane().registerKeyboardAction(event -> dispose(), KeyStroke.getKeyStroke("ESCAPE"),
            JComponent.WHEN_IN_FOCUSED_WINDOW);
        setMinimumSize(new Dimension(850, 300));
        setSize(1000, 310);
        setLocationRelativeTo(owner);
    }

    public Optional<ScanOptions> showOptions() {
        setVisible(true);
        return Optional.ofNullable(appliedOptions);
    }

    private ScanOptions readOptions() throws java.text.ParseException {
        tolerance.commitEdit();
        nameThreshold.commitEdit();
        bitrateThreshold.commitEdit();
        return ScanOptions.fromInput((Integer) tolerance.getValue(), extensions.getText(),
            (Integer) nameThreshold.getValue(), ((Number) bitrateThreshold.getValue()).doubleValue());
    }

    private void applyOptions() {
        try {
            appliedOptions = readOptions();
            dispose();
        } catch (IllegalArgumentException | java.text.ParseException exception) {
            JOptionPane.showMessageDialog(this, exception.getMessage(), "配置无效", JOptionPane.WARNING_MESSAGE);
        }
    }

    private void validateOptions() {
        try {
            tolerance.commitEdit();
            nameThreshold.commitEdit();
            bitrateThreshold.commitEdit();
            ScanOptions options = ScanOptions.fromInput((Integer) tolerance.getValue(), extensions.getText(),
                (Integer) nameThreshold.getValue(), ((Number) bitrateThreshold.getValue()).doubleValue());
            feedback.setText("配置有效：" + options.extensions().size() + " 种扩展名，时长容差 "
                + options.durationTolerance().toSeconds() + " 秒，文件名相似度阈值 "
                + options.nameSimilarityThreshold() + "%。配置暂未持久化。");
        } catch (IllegalArgumentException | java.text.ParseException exception) {
            JOptionPane.showMessageDialog(this, exception.getMessage(), "配置无效", JOptionPane.WARNING_MESSAGE);
        }
    }

    private void compareNames() {
        JTextField left = new JTextField("旅行记录.mp4", 30);
        JTextField right = new JTextField("旅行记录_1080p_H264 - 副本.mkv", 30);
        JPanel panel = new JPanel(new GridLayout(0, 1, 4, 4));
        panel.add(new JLabel("文件名 A："));
        panel.add(left);
        panel.add(new JLabel("文件名 B："));
        panel.add(right);

        if (JOptionPane.showConfirmDialog(this, panel, "试比较文件名", JOptionPane.OK_CANCEL_OPTION)
            != JOptionPane.OK_OPTION)
            return;

        try {
            nameThreshold.commitEdit();
            bitrateThreshold.commitEdit();
            FileNameMatcher.Result result = new FileNameMatcher().compare(left.getText(), right.getText(),
                (Integer) nameThreshold.getValue());
            String message = String.format(java.util.Locale.ROOT,
                "%s\n原因：%s\n归一化 A：%s\n归一化 B：%s\n相似度：%.2f%%（阈值 %s%%）",
                result.suspected() ? "列入疑似，待人工判断" : "未命中文件名规则",
                result.reason().label(), result.normalizedLeft(), result.normalizedRight(),
                result.similarityPercent(), nameThreshold.getValue());
            JOptionPane.showMessageDialog(this, message, "比较结果", JOptionPane.INFORMATION_MESSAGE);
        } catch (IllegalArgumentException | java.text.ParseException exception) {
            JOptionPane.showMessageDialog(this, exception.getMessage(), "配置无效", JOptionPane.WARNING_MESSAGE);
        }
    }
}
