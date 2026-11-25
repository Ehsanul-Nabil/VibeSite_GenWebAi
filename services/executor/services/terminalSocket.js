import fs from "fs";
import path from "path";
import { spawn } from "child_process";
import { resolveSafeProjectPath } from "./workspaceManager.js";

export function registerTerminalSocket(io) {
  io.on("connection", (socket) => {
    // terminalId -> { write, resize, kill }
    const terminals = new Map();

    socket.on(
      "terminal:attach",
      ({ projectId, terminalId = "default", cwd = "/workspace" }) => {
        if (terminals.has(terminalId)) {
          terminals.get(terminalId).kill();
          terminals.delete(terminalId);
        }

        const emitOut = (data) => {
          socket.emit("terminal:output", { terminalId, data });
        };

        const { projectRoot } = resolveSafeProjectPath(projectId);
        const subDir = (cwd || "/workspace").replace(/^\/workspace\/?/, "");
        const localCwd = path.resolve(projectRoot, subDir);
        fs.mkdirSync(localCwd, { recursive: true });

        const isWin = process.platform === "win32";
        const shellBin = isWin ? "cmd.exe" : "/bin/sh";
        const shellArgs = isWin ? ["/Q"] : ["-i"];

        const child = spawn(shellBin, shellArgs, {
          cwd: localCwd,
          env: {
            ...process.env,
            FORCE_COLOR: "1",
            TERM: "xterm-256color",
          },
        });

        emitOut(`\x1b[36m[Local Workspace Shell: ${localCwd}]\x1b[0m\r\n`);

        child.stdout.on("data", (d) =>
          emitOut(d.toString("utf8").replace(/\r?\n/g, "\r\n"))
        );

        child.stderr.on("data", (d) =>
          emitOut(d.toString("utf8").replace(/\r?\n/g, "\r\n"))
        );

        child.on("error", (err) => {
          emitOut(`\r\n\x1b[31m[Shell error: ${err.message}]\x1b[0m\r\n`);
        });

        child.on("close", (code) => {
          emitOut(`\r\n\x1b[33m[Shell exited with code ${code ?? 0}]\x1b[0m\r\n`);
        });

        let lineBuf = "";

        terminals.set(terminalId, {
          write: (input) => {
            if (!child.stdin || child.stdin.destroyed) return;

            for (const ch of input) {
              if (ch === "\r") {
                emitOut("\r\n");
                child.stdin.write(`${lineBuf}\n`);
                lineBuf = "";
              } else if (ch === "\n") {
                // Ignore bare LF paired with CR if sent together
              } else if (ch === "\u007F" || ch === "\b") {
                if (lineBuf.length > 0) {
                  lineBuf = lineBuf.slice(0, -1);
                  emitOut("\b \b");
                }
              } else if (ch === "\u0003") {
                // Ctrl+C: clear current input line & signal child
                lineBuf = "";
                emitOut("^C\r\n");
                try {
                  if (!isWin && child.pid) {
                    process.kill(-child.pid, "SIGINT");
                  }
                } catch {
                  // Ignore if no foreground process group
                }
              } else if (ch === "\u0004") {
                // Ctrl+D: close stdin
                child.stdin.end();
              } else {
                lineBuf += ch;
                emitOut(ch);
              }
            }
          },
          resize: () => {},
          kill: () => {
            try {
              if (!child.killed) {
                child.kill("SIGTERM");
              }
            } catch {
              // Ignore already closed shell
            }
          },
        });
      }
    );

    socket.on("terminal:input", (payload) => {
      if (typeof payload === "string") {
        const first = terminals.values().next().value;
        if (first) first.write(payload);
      } else if (payload?.terminalId) {
        terminals.get(payload.terminalId)?.write(payload.input || "");
      }
    });

    socket.on("terminal:resize", (payload) => {
      if (payload?.terminalId) {
        terminals.get(payload.terminalId)?.resize(payload);
      }
    });

    socket.on("disconnect", () => {
      for (const session of terminals.values()) {
        session.kill();
      }
      terminals.clear();
    });
  });
}