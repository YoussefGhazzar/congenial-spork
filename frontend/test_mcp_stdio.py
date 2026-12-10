"""Minimal MCP stdio client to verify server startup and tool listing."""
import json
import subprocess
import sys
import time


def test_server(name, cmd, args):
    print(f"\n=== Testing {name} ===")
    print(f"Command: {cmd} {' '.join(args)}")
    proc = subprocess.Popen(
        [cmd, *args],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1,
    )

    messages = [
        {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05", "capabilities": {}, "clientInfo": {"name": "edumind-test", "version": "1.0"}}},
        {"jsonrpc": "2.0", "id": 2, "method": "initialized", "params": {}},
        {"jsonrpc": "2.0", "id": 3, "method": "tools/list", "params": {}},
    ]
    for msg in messages:
        proc.stdin.write(json.dumps(msg) + "\n")
    proc.stdin.flush()

    # Give the server a moment to respond.
    time.sleep(3)
    proc.stdin.close()

    stdout_data = proc.stdout.read()
    stderr_data = proc.stderr.read()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.terminate()
        proc.wait(timeout=5)

    if stderr_data:
        print("STDERR:", stderr_data[:2000])
    tools = []
    for line in stdout_data.splitlines():
        try:
            obj = json.loads(line)
            if obj.get("id") == 3 and "result" in obj:
                tools = obj["result"].get("tools", [])
                break
        except json.JSONDecodeError:
            continue

    print(f"Tools found: {len(tools)}")
    for tool in tools[:20]:
        print(f"  - {tool.get('name')}: {tool.get('description', '')[:80]}")
    if not tools:
        print("No tools returned or server failed to respond.")
    return tools


servers = [
    ("filesystem", "npx", ["-y", "@modelcontextprotocol/server-filesystem", "C:/Users/adamh/.zcode/workspace/draft-92172913-a8ff-4fcc-bc32-af20c8b10efa"]),
    ("git", "uvx", ["mcp-server-git", "--repository", "C:/Users/adamh/.zcode/workspace/draft-92172913-a8ff-4fcc-bc32-af20c8b10efa"]),
    ("playwright", "npx", ["-y", "@playwright/mcp@latest", "--headless"]),
    ("context7", "npx", ["-y", "@upstash/context7-mcp@latest"]),
    ("sequential-thinking", "npx", ["-y", "@modelcontextprotocol/server-sequential-thinking"]),
]

if __name__ == "__main__":
    results = {}
    for name, cmd, args in servers:
        try:
            tools = test_server(name, cmd, args)
            results[name] = len(tools)
        except Exception as e:
            print(f"ERROR testing {name}: {e}")
            results[name] = -1
    print("\n=== Summary ===")
    for name, count in results.items():
        status = "OK" if count > 0 else ("NO TOOLS" if count == 0 else "ERROR")
        print(f"  {name}: {status} ({count})")
