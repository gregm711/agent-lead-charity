"""Install or refresh this user's owner-only mail watcher on macOS."""

import os
from pathlib import Path
import plistlib
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
label = "ai.gregmiller.commongood-alerts"
dest = Path.home() / "Library" / "LaunchAgents" / (label + ".plist")
domain = f"gui/{os.getuid()}"
if sys.platform != "darwin" or not shutil.which("gog") or not shutil.which("node"):
    raise SystemExit("Use a Mac with Node 22+ and a signed-in gog account")
for f in ["intake.env", "alerts.env"]:
    path = root / ".state" / f
    if not path.is_file():
        raise SystemExit(f"Supply {path} first")
    path.chmod(0o600)
dest.parent.mkdir(parents=True, exist_ok=True)
log = str(root / ".state" / "alerts.log")
settings = dict(
    Label=label,
    ProgramArguments=[
        shutil.which("node"),
        "--env-file=.state/intake.env",
        "--env-file=.state/alerts.env",
        "scripts/alerts.mjs",
    ],
    WorkingDirectory=str(root),
    RunAtLoad=True,
    StartInterval=120,
    StandardOutPath=log,
    StandardErrorPath=log,
    EnvironmentVariables={
        "PATH": str(Path(shutil.which("gog")).parent) + ":/usr/bin:/bin:/usr/sbin:/sbin"
    },
)
if dest.exists():
    subprocess.run(["launchctl", "bootout", domain + "/" + label], check=False)
dest.write_bytes(plistlib.dumps(settings))
subprocess.run(["launchctl", "bootstrap", domain, str(dest)], check=True)
