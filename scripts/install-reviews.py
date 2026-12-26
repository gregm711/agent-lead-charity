"""Install a single per-user research worker on the signed-in owner Mac."""

import os
from pathlib import Path
import plistlib
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
label = "ai.gregmiller.commongood-reviews"
domain = f"gui/{os.getuid()}"
dest = Path.home() / "Library" / "LaunchAgents" / (label + ".plist")
tools = [shutil.which(cmd) for cmd in ("node", "gh", "codex")]
if (
    sys.platform != "darwin"
    or not all(tools)
    or not (root / ".venv/bin/python").exists()
):
    raise SystemExit("Use macOS with Node, gh, Codex and this project's .venv")
(root / ".state" / "intake.env").chmod(0o600)
log = str(root / ".state" / "reviews.log")
paths = [str(Path(cmd).parent) for cmd in tools] + [
    "/usr/bin",
    "/bin",
    "/usr/sbin",
    "/sbin",
]
config = dict(
    Label=label,
    ProgramArguments=[tools[0], "--env-file=.state/intake.env", "scripts/review.mjs"],
    WorkingDirectory=str(root),
    RunAtLoad=True,
    StartInterval=180,
    StandardOutPath=log,
    StandardErrorPath=log,
    EnvironmentVariables={"PATH": os.pathsep.join(dict.fromkeys(paths))},
)
dest.parent.mkdir(parents=True, exist_ok=True)
if dest.exists():
    subprocess.run(["launchctl", "bootout", domain + "/" + label], check=False)
dest.write_bytes(plistlib.dumps(config))
subprocess.run(["launchctl", "bootstrap", domain, str(dest)], check=True)
