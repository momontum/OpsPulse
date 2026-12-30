#!/bin/bash
set -e
cd "$(dirname "$0")"
python3 Scripts/restore.py
open Shijie.xcodeproj
