"""Recover website snapshots, including the deployed esports-media format.

The narrow extra allowlist matches the deployed Oracle backup producer. This
entry point reads existing archives; it does not modify production snapshots.
"""
import importlib.util
from pathlib import Path
import re

spec = importlib.util.spec_from_file_location('website_recovery', Path(__file__).with_name('oracle-backup.py'))
recovery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recovery)
ESPORTS = re.compile(r'^esports/[0-9a-f]{64}\.(webp|png|jpg|svg)$')
recovery.EXTRAS.update({'config/esports-media.env': 65536,
                        'config/infirals-esports-media.service': 65536})
base_valid_name, base_limit_for = recovery.valid_name, recovery.limit_for
recovery.valid_name = lambda name: base_valid_name(name) or (isinstance(name, str) and bool(ESPORTS.fullmatch(name)))
recovery.limit_for = lambda name: 15 * 1024 * 1024 if ESPORTS.fullmatch(name) else base_limit_for(name)


if __name__ == '__main__':
    raise SystemExit(recovery.main())
