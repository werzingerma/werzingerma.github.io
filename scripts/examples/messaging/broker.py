"""Run a private JetStream server on a random loopback port for one demo."""
import asyncio
import json
import os
import subprocess
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path


@asynccontextmanager
async def local_broker():
    with tempfile.TemporaryDirectory(prefix="atlas-nats-") as tmp:
        args = [
            os.environ.get("NATS_SERVER", "nats-server"),
            "-js", "-a", "127.0.0.1", "-p", "-1",
            "-sd", tmp, "--ports_file_dir", tmp,
        ]
        server = subprocess.Popen(args)
        try:
            async with asyncio.timeout(10):
                while True:
                    if server.poll() is not None:
                        raise RuntimeError("NATS exited during startup")
                    port_file = next(Path(tmp).glob("*.ports"), None)
                    if port_file:
                        try:
                            url = json.loads(port_file.read_text())["nats"][0]
                            break
                        except json.JSONDecodeError:
                            pass  # The server is still writing the file.
                    await asyncio.sleep(0.05)
            yield url
        finally:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()
