import { app, BrowserWindow } from "electron"
import { spawn, ChildProcess } from "child_process"

let mainWindow: BrowserWindow;
let nextProcess: ChildProcess;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        show: false,
        webPreferences: {
            nodeIntegration: false
        },
    })

    mainWindow.loadURL("http://localhost:3000")
}

app.whenReady().then(() => {
    nextProcess = spawn("npm", ["run", "dev"], {
        shell: true,
        stdio: "inherit",
    })

    createWindow()
})

app.on("window-all-closed", () => {
    if (nextProcess) nextProcess.kill()
    app.quit()
})
