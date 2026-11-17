package com.videodedup.ui;

import com.videodedup.matching.DuplicateMatcher;
import com.videodedup.persistence.VideoRecord;

import javax.swing.*;
import javax.swing.table.DefaultTableModel;
import java.awt.*;

public final class DuplicateResultsPanel extends JPanel {
    private final DefaultListModel<DuplicateMatcher.Group> groups = new DefaultListModel<>();
    private final JList<DuplicateMatcher.Group> list = new JList<>(groups);
    private final JLabel summary = new JLabel("扫描完成后自动匹配文件大小、文件名和时长；任意命中即列出。");
    private final DefaultTableModel members = new DefaultTableModel(
        new String[]{"文件名", "完整路径", "大小（字节）", "时长（秒）", "读取状态"}, 0) {
        @Override
        public boolean isCellEditable(int row, int column) {
            return false;
        }
    };
    private final JTextArea details = new JTextArea();

    public DuplicateResultsPanel() {
        super(new BorderLayout(8, 8));
        list.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
        list.setCellRenderer(new DefaultListCellRenderer() {
            @Override
            public java.awt.Component getListCellRendererComponent(JList<?> source, Object value,
                                                                   int index, boolean selected, boolean focused) {
                DuplicateMatcher.Group group = (DuplicateMatcher.Group) value;
                return super.getListCellRendererComponent(source,
                    "疑似组 " + group.number() + "（" + group.videos().size() + " 个视频）", index, selected, focused);
            }
        });
        list.addListSelectionListener(event -> {
            if (!event.getValueIsAdjusting()) showGroup(list.getSelectedValue());
        });
        JTable table = new JTable(members);
        table.setAutoResizeMode(JTable.AUTO_RESIZE_OFF);
        table.setFillsViewportHeight(true);
        for (int column = 0; column < table.getColumnCount(); column++) {
            table.getColumnModel().getColumn(column).setPreferredWidth(column == 1 ? 420 : 160);
        }
        details.setEditable(false);
        details.setLineWrap(true);
        details.setWrapStyleWord(true);
        JSplitPane groupContent = new JSplitPane(JSplitPane.VERTICAL_SPLIT,
            new JScrollPane(table), new JScrollPane(details));
        groupContent.setResizeWeight(0.55);
        JSplitPane split = new JSplitPane(JSplitPane.HORIZONTAL_SPLIT, new JScrollPane(list), groupContent);
        split.setDividerLocation(190);
        add(summary, BorderLayout.NORTH);
        add(split, BorderLayout.CENTER);
    }

    public void reset() {
        groups.clear();
        showGroup(null);
        summary.setText("正在扫描；扫描结束后匹配。本页仅比较本次扫描记录，不受高码率筛选影响。");
    }

    public void showResult(DuplicateMatcher.Result result) {
        groups.clear();
        for (DuplicateMatcher.Group group : result.groups()) groups.addElement(group);
        summary.setText((result.complete() ? "匹配完成" : "匹配未完成，仅显示已检查的关系") + "："
            + result.groups().size() + " 个疑似组；已比较 " + result.comparedPairs() + " 对。由用户判断，不自动删除。");
        if (!groups.isEmpty()) list.setSelectedIndex(0);
        else showGroup(null);
    }

    private void showGroup(DuplicateMatcher.Group group) {
        members.setRowCount(0);
        details.setText("");
        if (group == null) return;
        for (VideoRecord video : group.videos()) {
            members.addRow(new Object[]{video.fileName(), video.path(), video.sizeBytes(),
                video.durationMicros() == null ? null : video.durationMicros() / 1_000_000.0,
                switch (video.durationStatus()) {
                    case SUCCESS -> "成功";
                    case FAILED -> "读取失败（仍参与名称和大小匹配）";
                    case UNKNOWN -> "时长未知";
                    case PENDING -> "待读取";
                }});
        }
        StringBuilder text = new StringBuilder("直接命中关系如下。同组可能由多条关系连接，并不代表组内任意两个视频都命中。\n\n");
        for (DuplicateMatcher.Match match : group.matches()) {
            text.append(match.left().path()).append("\n ↔ ").append(match.right().path())
                .append("\n原因：").append(String.join("；", match.reasons())).append("\n\n");
        }
        details.setText(text.toString());
        details.setCaretPosition(0);
    }
}
