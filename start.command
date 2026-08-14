#!/bin/sh
# Double-click this file in Finder to run the Glance prototype.
#
# The app uses ES modules, which browsers refuse to load over file://
# (null origin). It has to be served over HTTP — that's all this does.

cd "$(dirname "$0")" || exit 1

PORT=4321
while lsof -i :$PORT >/dev/null 2>&1; do
  PORT=$((PORT + 1))
done

( sleep 1; open "http://localhost:$PORT" ) &

echo "Glance prototype running. Close this window to stop it."
exec python3 serve.py "$PORT"
