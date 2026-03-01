#!/usr/bin/env python3
"""
Server lifecycle management helper for running tests against local web applications.
Supports managing multiple servers and running a test script after servers are ready.
"""

import argparse
import subprocess
import sys
import time
import os
import signal
from typing import List, Tuple


def wait_for_server(url: str, timeout: int = 60) -> bool:
    """Wait for a server to become available."""
    import urllib.request
    import urllib.error

    start_time = time.time()
    while time.time() - start_time < timeout:
        try:
            urllib.request.urlopen(url, timeout=2)
            return True
        except (urllib.error.URLError, ConnectionRefusedError, TimeoutError):
            time.sleep(1)
    return False


def parse_server_arg(server_arg: str) -> Tuple[str, str]:
    """Parse server argument in format 'command --port X' or just 'command'."""
    parts = server_arg.split()
    if "--port" in parts:
        port_idx = parts.index("--port")
        port = parts[port_idx + 1] if port_idx + 1 < len(parts) else "3000"
        return server_arg, port
    return server_arg, "3000"


def run_servers_and_test(servers: List[str], test_command: str, timeout: int = 60):
    """Run servers, wait for them to be ready, then run the test command."""
    processes = []
    ports = []

    print(f"Starting {len(servers)} server(s)...")

    for i, server_arg in enumerate(servers):
        command, port = parse_server_arg(server_arg)
        ports.append(port)

        print(f"  Server {i + 1}: {command} (port {port})")

        # Start the server process
        env = os.environ.copy()
        process = subprocess.Popen(
            command,
            shell=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            env=env,
            preexec_fn=os.setsid if os.name != "nt" else None,
        )
        processes.append(process)

    # Wait for all servers to be ready
    print("Waiting for servers to be ready...")
    all_ready = True
    for port in ports:
        url = f"http://localhost:{port}"
        print(f"  Checking {url}...", end=" ")
        if wait_for_server(url, timeout):
            print("Ready!")
        else:
            print("TIMEOUT!")
            all_ready = False

    if not all_ready:
        print("ERROR: Not all servers started in time", file=sys.stderr)
        # Clean up processes
        for p in processes:
            try:
                if os.name == "nt":
                    p.kill()
                else:
                    os.killpg(os.getpgid(p.pid), signal.SIGTERM)
            except:
                pass
        sys.exit(1)

    print("\nAll servers ready! Running test command...")
    print(f"  Command: {test_command}")

    # Run the test command
    test_result = subprocess.run(test_command, shell=True)

    # Clean up server processes
    print("\nShutting down servers...")
    for i, p in enumerate(processes):
        try:
            if os.name == "nt":
                p.kill()
            else:
                os.killpg(os.getpgid(p.pid), signal.SIGTERM)
            p.wait(timeout=5)
        except:
            pass
        print(f"  Server {i + 1} stopped")

    sys.exit(test_result.returncode)


def main():
    parser = argparse.ArgumentParser(
        description="Manage server lifecycle for testing web applications"
    )
    parser.add_argument(
        "--server",
        action="append",
        required=True,
        help="Server command to run (can be specified multiple times for multiple servers)",
    )
    parser.add_argument(
        "--port", help="Port for single server (alternative to embedding in --server)"
    )
    parser.add_argument(
        "test_command", nargs="?", help="Test command to run after servers are ready"
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=60,
        help="Timeout in seconds to wait for servers (default: 60)",
    )

    args = parser.parse_args()

    servers = args.server

    # Handle single --port argument
    if args.port and len(servers) == 1:
        servers = [f"{servers[0]} --port {args.port}"]

    test_command = args.test_command

    if not test_command:
        # Just start servers and keep them running
        print("No test command provided. Servers will run until Ctrl+C.")
        print("Press Ctrl+C to stop servers.")
        try:
            # Wait indefinitely
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            print("\nShutting down...")
            sys.exit(0)

    run_servers_and_test(servers, test_command, args.timeout)


if __name__ == "__main__":
    main()
