import { spawn, execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const [tool, rawArgs = "{}", imageFlag, imagePath] = process.argv.slice(2);
if (!tool || (imageFlag && (imageFlag !== "--image" || !imagePath))) {
  console.error("Usage: node mobile-call.mjs <tool|--list> [JSON arguments] [--image output-path]");
  process.exit(2);
}
const args = JSON.parse(rawArgs);
if (tool !== "--list" && tool !== "mobile_list_available_devices" && args.device == null) {
  args.device = execFileSync(
    "{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe",
    ["-X", "utf8", "{{JARVIS_ROOT}}/mix3-voice/mix3_connection.py"],
    { encoding: "utf8", timeout: 14000, windowsHide: true },
  ).trim();
}
const server = JSON.parse(execFileSync("codex.exe", ["mcp", "get", "mobile-mcp", "--json"], {
  encoding: "utf8",
  timeout: 8000,
})).transport;
if (server.type !== "stdio") throw new Error("Expected the configured local Mobile MCP stdio server");

const child = spawn(server.command, server.args, {
  cwd: server.cwd ?? undefined,
  env: { ...process.env, ...server.env },
  stdio: ["pipe", "pipe", "ignore"],
});
const timeout = setTimeout(() => finish("Mobile MCP timed out"), 45000);
let finished = false;

function finish(error) {
  if (finished) return;
  finished = true;
  clearTimeout(timeout);
  if (error) {
    console.error(error);
    process.exitCode = 1;
  }
  child.kill();
}

function send(method, id, params) {
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
}

child.on("error", error => finish(error.message));
child.on("exit", () => finish("Mobile MCP exited before returning a result"));
child.stdin.on("error", error => finish(error.message));
createInterface({ input: child.stdout }).on("line", line => {
  try {
    const message = JSON.parse(line);
    if (message.error) {
      finish(message.error.message);
    } else if (message.id === 1) {
      send("notifications/initialized");
      if (tool === "--list") {
        send("tools/list", 2);
      } else {
        send("tools/call", 2, { name: tool, arguments: args });
      }
    } else if (message.id === 2) {
      const result = message.result;
      if (tool === "--list") {
        console.log(JSON.stringify(result.tools, null, 2));
      } else {
        for (const item of result.content) {
          if (item.type === "text") console.log(item.text);
          if (item.type === "image") {
            if (!imagePath) {
              console.log("An image was returned. Pass --image with an output path to save it.");
            } else {
              writeFileSync(imagePath, Buffer.from(item.data, "base64"));
              console.log("Saved image: " + imagePath);
            }
          }
        }
        if (result.isError) process.exitCode = 1;
      }
      finish();
    }
  } catch (error) {
    finish(error.message);
  }
});
send("initialize", 1, {
  protocolVersion: "2025-11-25",
  capabilities: {},
  clientInfo: { name: "mix3-control-skill", version: "1" },
});
