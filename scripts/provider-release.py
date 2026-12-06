"""Select, create or resume an immutable stable provider release from a verified CI archive."""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tarfile
import time
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import urlopen

PACKAGE = "@acedatacloud/openclaw-provider"
PREFIX = "acedatacloud-openclaw-provider-"


def run(*args):
    return subprocess.check_output(args, text=True).strip()


def outputs(**values):
    with open(os.environ["GITHUB_OUTPUT"], "a") as out:
        for key, value in values.items():
            print(f"{key}={value}", file=out)


def parse_version(version):
    if not re.fullmatch(r"\d{4}\.\d{1,2}\.\d{1,2}", version):
        raise ValueError(f"Expected stable YYYY.M.D, got {version!r}")
    result = date(*map(int, version.split(".")))
    if version != calendar_version(result):
        raise ValueError(f"Noncanonical version {version!r}")
    return result


def calendar_version(day):
    return f"{day.year}.{day.month}.{day.day}"


def release_version(latest, declared, commit_day):
    last = parse_version(latest)
    return calendar_version(max(last + timedelta(days=1), parse_version(declared), commit_day))


def fingerprint(archive):
    """Compare public files, ignoring just the two release-version fields and tar metadata."""
    files = {}
    with tarfile.open(archive, "r:gz") as tar:
        for item in tar:
            if item.isdir():
                continue
            if not item.isfile() or not item.name.startswith("package/") or item.name in files:
                raise ValueError(f"Unexpected archive entry: {item.name}")
            data = tar.extractfile(item).read()
            if item.name in ("package/package.json", "package/openclaw.plugin.json"):
                obj = json.loads(data)
                del obj["version"]
                data = json.dumps(obj, sort_keys=True, separators=(",", ":")).encode()
            files[item.name] = hashlib.sha256(data).hexdigest()
    return files


def verify_archive(path, version, digest=None):
    if path.name != f"{PREFIX}{version}.tgz":
        raise ValueError(f"Incorrect asset filename: {path.name}")
    with tarfile.open(path, "r:gz") as tar:
        pkg = json.load(tar.extractfile("package/package.json"))
        manifest = json.load(tar.extractfile("package/openclaw.plugin.json"))
    if (pkg["name"], pkg["version"], manifest["version"], manifest["id"]) != (
        PACKAGE, version, version, "acedatacloud"
    ) or pkg.get("private"):
        raise ValueError("Archive has an unexpected package identity")
    sha = "sha256:" + hashlib.sha256(path.read_bytes()).hexdigest()
    if digest is not None and sha != digest:
        raise ValueError("GitHub asset digest differs from downloaded bytes")
    return sha


def latest_release():
    # Standalone service and preview tags have different formats.
    tags = run("git", "tag", "--list", "v*").splitlines()
    versions = [tag[1:] for tag in tags if re.fullmatch(r"v\d{4}\.\d{1,2}\.\d{1,2}", tag)]
    latest = max(versions, key=lambda v: tuple(map(int, v.split("."))))
    parse_version(latest)
    return latest


def existing(version, destination):
    tag = "v" + version
    repo = os.environ["GITHUB_REPOSITORY"]
    info = json.loads(run("gh", "api", f"repos/{repo}/releases/tags/{tag}"))
    if info["draft"] or info["prerelease"]:
        raise ValueError(f"{tag} must be a published stable release")
    filename = f"{PREFIX}{version}.tgz"
    asset, = [a for a in info["assets"] if a["name"] == filename]
    destination.mkdir(parents=True, exist_ok=True)
    run("gh", "release", "download", tag, "-R", repo, "-p", filename, "-D", str(destination))
    path = destination / filename
    verify_archive(path, version, asset["digest"])
    return path, run("git", "rev-parse", f"{tag}^{{commit}}")


def select(candidate, destination, retry):
    latest = latest_release()
    if retry:
        parse_version(retry)
        if parse_version(retry) > parse_version(latest):
            raise ValueError("Repair requires an existing stable release")
    version = retry or latest
    archive, sha = existing(version, destination)
    if retry:
        outputs(create="false", version=version, source=sha, current=str(version == latest).lower())
        return
    commit = os.environ["PROVIDER_SOURCE"]
    declared = json.loads(run("git", "show", f"{commit}:package.json"))["version"]
    verify_archive(candidate, declared)
    if fingerprint(candidate) == fingerprint(archive) and parse_version(declared) <= parse_version(latest):
        outputs(create="false", version=latest, source=sha, current="true")
        return
    # Ignore a delayed dispatch for a commit already superseded by a released main commit.
    if commit != sha and subprocess.run(["git", "merge-base", "--is-ancestor", commit, sha]).returncode == 0:
        outputs(create="false", version=latest, source=sha, current="true")
        return
    if subprocess.run(["git", "merge-base", "--is-ancestor", sha, commit]).returncode != 0:
        raise ValueError("Release history diverged from the verified main commit")
    day = datetime.fromisoformat(run("git", "show", "-s", "--format=%cI", commit)).date()
    version = release_version(latest, declared, day)
    outputs(create="true", version=version, source=commit, current="true")


def claw_read(url):
    try:
        with urlopen(url, timeout=25) as res:
            return json.load(res)
    except HTTPError as exc:
        if exc.code != 404:
            raise
        return None


def claw(version, digest, commit, current, *, workflow_sha=None, wait=False, timeout=2400):
    parse_version(version)
    base = "https://clawhub.ai/api/v1/packages/" + quote(PACKAGE, safe="")
    exact = f"{base}/versions/{version}"
    deadline = time.monotonic() + timeout
    previous = None
    while True:
        try:
            release = claw_read(exact)
            if release is not None:
                data = release["version"]
                if (data["artifact"]["sha256"], data["verification"].get("sourceCommit")) != (
                    digest.removeprefix("sha256:"), commit
                ):
                    raise ValueError("ClawHub has a different immutable archive or source commit")
                if not current or claw_read(base)["package"]["latestVersion"] == version:
                    print(f"Verified ClawHub {PACKAGE}@{version} ({digest})")
                    outputs(publish="false")
                    return
                if not wait:
                    raise ValueError("ClawHub latest does not match the stable release")
                status = "waiting for the latest tag"
            else:
                receipt = claw_read(f"{exact}/publication") or {}
                state = receipt.get("state", "absent")
                status = state
                if state not in {"absent", "pending", "published"}:
                    raise ValueError(f"ClawHub publication {state}: {receipt}")
                if not wait:
                    if state in {"pending", "published"}:
                        print(f"ClawHub {PACKAGE}@{version}: {state}, proceeding to public verification")
                        outputs(publish="false")
                        return
                    if commit != workflow_sha:
                        raise ValueError(
                            f"ClawHub needs a package maintainer to backfill {PACKAGE}@{version}. "
                            f"The release source {commit} differs from the trusted workflow commit {workflow_sha}. "
                            "Publish the exact GitHub Release archive with its original source, then rerun verification."
                        )
                    outputs(publish="true")
                    return
        except HTTPError as exc:
            if not wait or (exc.code != 429 and not 500 <= exc.code < 600):
                raise
            status = f"HTTP {exc.code}"
        except (URLError, TimeoutError) as exc:
            if not wait:
                raise
            status = str(exc)
        if status != previous:
            print(f"ClawHub {PACKAGE}@{version}: {status}", file=sys.stderr)
            previous = status
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError(f"Timed out verifying ClawHub {PACKAGE}@{version}: {status}")
        time.sleep(min(15, remaining))


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "select":
        select(Path(sys.argv[2]), Path(sys.argv[3]), sys.argv[4])
    elif cmd == "check-ci":
        released = Path(sys.argv[2])
        tested = Path(sys.argv[3])
        verify_archive(released, sys.argv[4])
        if fingerprint(released) != fingerprint(tested):
            raise ValueError("Release contents differ from the tested CI package")
    elif cmd == "claw":
        parser = argparse.ArgumentParser()
        parser.add_argument("version")
        parser.add_argument("digest")
        parser.add_argument("commit")
        parser.add_argument("current", choices=("true", "false"))
        mode = parser.add_mutually_exclusive_group(required=True)
        mode.add_argument("--workflow-sha")
        mode.add_argument("--wait", action="store_true")
        args = parser.parse_args(sys.argv[2:])
        claw(args.version, args.digest, args.commit, args.current == "true",
             workflow_sha=args.workflow_sha, wait=args.wait)
    else:
        raise SystemExit("Unknown command")
