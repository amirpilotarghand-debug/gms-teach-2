#!/usr/bin/env bash
# Installs RTK (https://github.com/rtk-ai/rtk) so Claude Code gets compact
# command output and spends fewer tokens. Runs at the start of every session.
# It never blocks the session: any failure is reported and ignored.

if command -v rtk >/dev/null 2>&1 && rtk gain >/dev/null 2>&1; then
  echo "RTK already installed: $(rtk --version 2>/dev/null)"
else
  echo "Installing RTK..."
  curl -fsSL https://raw.githubusercontent.com/rtk-ai/rtk/refs/heads/master/install.sh | sh \
    || { echo "RTK install failed (network blocked?). Continuing without RTK."; exit 0; }
  export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"
fi

# The RTK hook script needs jq.
command -v jq >/dev/null 2>&1 || echo "Note: jq not found; the RTK hook may not work without it."

# Register the Claude Code hook (global = this machine's ~/.claude).
if command -v rtk >/dev/null 2>&1; then
  rtk init -g --auto-patch >/dev/null 2>&1 || rtk init -g </dev/null >/dev/null 2>&1 || echo "rtk init did not complete."
  rtk --version 2>/dev/null
fi

exit 0
