import { app, BrowserWindow, Menu, nativeImage, Tray } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

process.env.APP_ROOT = path.join(__dirname, "..");

export const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
export const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
export const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
    ? path.join(process.env.APP_ROOT, "public")
    : RENDERER_DIST;

let win: BrowserWindow | null;
let tray: Tray | null = null;
let isQuitting = false;

function createWindow() {
    win = new BrowserWindow({
        icon: path.join(process.env.VITE_PUBLIC, "electron-vite.svg"),
        width: 1280,
        height: 720,
        webPreferences: {
            preload: path.join(__dirname, "preload.mjs"),
        },
    });

    win.webContents.on("did-finish-load", () => {
        win?.webContents.send(
            "main-process-message",
            new Date().toLocaleString(),
        );
    });

    if (VITE_DEV_SERVER_URL) {
        win.loadURL(VITE_DEV_SERVER_URL);
    } else {
        win.loadFile(path.join(RENDERER_DIST, "index.html"));
    }

    win.on("close", (e) => {
        if (!isQuitting) {
            e.preventDefault();
            win?.hide();
        }
    });

    win.on("closed", () => {
        win = null;
    });
}

// 🔥 修复托盘：用 nativeImage 处理图标
function createTray() {
    let iconPath = "";

    if (process.platform === "win32") {
        iconPath = path.join(process.env.VITE_PUBLIC, "calendar.ico");
    } else {
        iconPath = path.join(process.env.VITE_PUBLIC, "calendar.png");
    }

    // 关键：用 nativeImage 加载并缩放图标，确保尺寸正确
    const trayIcon = nativeImage.createFromPath(iconPath);

    tray = new Tray(trayIcon);
    tray.setToolTip("待办日历应用");

    tray.on("click", () => {
        if (win?.isVisible()) {
            win.hide();
        } else {
            win?.show();
            win?.restore(); // 防止窗口最小化后无法显示
        }
    });

    // ✅ 核心：每次右键前重新构建菜单，label 就会自动变
    tray.on("right-click", () => {
        const menu = Menu.buildFromTemplate([
            {
                // 🔥 每次右键都会重新计算状态
                label: win?.isVisible() ? "隐藏窗口" : "显示窗口",
                click: () => {
                    if (win?.isVisible()) {
                        win?.hide();
                    } else {
                        win?.show();
                        win?.restore();
                    }
                },
            },
            { type: "separator" },
            {
                label: "退出应用",
                click: () => {
                    isQuitting = true;
                    app.quit();
                },
            },
        ]);

        // 弹出菜单
        tray?.popUpContextMenu(menu);
    });
}

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        app.quit();
        win = null;
    }
});

app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

app.whenReady().then(() => {
    createWindow();
    createTray();
    win?.webContents.openDevTools();
});
