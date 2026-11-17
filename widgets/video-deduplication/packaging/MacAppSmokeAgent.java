import javax.swing.JButton;
import javax.swing.JFrame;
import javax.swing.JDialog;
import javax.swing.SwingUtilities;
import javax.swing.Timer;
import java.awt.Component;
import java.awt.Container;
import java.awt.Window;
import java.lang.instrument.Instrumentation;
import java.nio.file.Files;
import java.nio.file.Path;

/** Test-only agent: observe the real app launcher and exercise its configuration button. */
public final class MacAppSmokeAgent {
    private static boolean clicked;

    public static void premain(String resultFile, Instrumentation instrumentation) {
        Thread watchdog = new Thread(() -> {
            try {
                Thread.sleep(30_000);
                Runtime.getRuntime().halt(2);
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
            }
        }, "portable-ui-timeout");
        watchdog.setDaemon(true);
        watchdog.start();
        SwingUtilities.invokeLater(() -> {
            Timer timer = new Timer(300, event -> {
                for (Window window : Window.getWindows()) {
                    if (clicked && window instanceof JDialog && window.isShowing()
                        && "配置".equals(((JDialog) window).getTitle())) {
                        try {
                            Files.writeString(Path.of(resultFile), "APP UI OK; java.home=" + System.getProperty("java.home"));
                            System.exit(0);
                        } catch (java.io.IOException exception) {
                            exception.printStackTrace();
                            System.exit(3);
                        }
                    }
                    if (!clicked && window instanceof JFrame && window.isShowing()) {
                        JButton button = findConfiguration((Container) window);
                        if (button != null) {
                            clicked = true;
                            // Modal dialog starts a nested event loop; timer can observe it there.
                            SwingUtilities.invokeLater(button::doClick);
                        }
                    }
                }
            });
            timer.start();
        });
    }

    private static JButton findConfiguration(Container parent) {
        for (Component component : parent.getComponents()) {
            if (component instanceof JButton && "配置…".equals(((JButton) component).getText())) return (JButton) component;
            if (component instanceof Container) {
                JButton button = findConfiguration((Container) component);
                if (button != null) return button;
            }
        }
        return null;
    }
}
