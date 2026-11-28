#!/usr/bin/env bash
# Runs one headless trial and prints its measures. Spends provider quota: the owner decides when.
# usage: trials/run.sh <arm: qbit|current> <task id> <prompt>
# env:   QBIT_TRIAL_MODEL (required: provider/id; there is no default model), QBIT_TRIAL_THINKING (default medium)
set -u
ARM="$1"; TASK="$2"; PROMPT="$3"
REPO="$(cd "$(dirname "$0")/.." && (pwd -W 2>/dev/null || pwd))"
MODEL="${QBIT_TRIAL_MODEL:-}"
if [ -z "$MODEL" ]; then echo "QBIT_TRIAL_MODEL is not set: give the model as provider/id (for example claude-bridge/claude-haiku-5-5)" >&2; exit 2; fi
THINKING="${QBIT_TRIAL_THINKING:-medium}"
cd "$REPO" || exit 2
COPY=$(node trials/setup.mjs | tail -1 | tr -d '\r')
command -v cygpath >/dev/null && COPY=$(cygpath -m "$COPY")
OUT="$COPY.out.txt"
# Drop the calling session's own variables so the child starts like a fresh terminal.
for v in $(env | grep -E '^(PI_|GENTLE_|CLAUDE_AGENT_SDK_VERSION)' | cut -d= -f1); do unset "$v"; done
cd "$COPY" || exit 2
START=$(date +%s)
if [ "$ARM" = "qbit" ]; then
  HOME_DIR="${QBIT_HOME:-$HOME/.qbit-ai/agent}"
  QBIT_TRIAL=1 node "$REPO/bin/qbit.mjs" -p --model "$MODEL" --thinking "$THINKING" "$PROMPT" > "$OUT" 2>&1; RC=$?
else
  HOME_DIR="$HOME/.pi/agent"
  PI_CODING_AGENT_DIR="$HOME_DIR" pi -p --model "$MODEL" --thinking "$THINKING" "$PROMPT" > "$OUT" 2>&1; RC=$?
fi
END=$(date +%s)
SESS=$(ls -t "$HOME_DIR/sessions/"*"$(basename "$COPY")"*/*.jsonl 2>/dev/null | head -1)
echo "arm=$ARM task=$TASK model=$MODEL rc=$RC seconds=$((END-START)) copy=$(basename "$COPY") out_bytes=$(wc -c < "$OUT")"
if [ -n "$SESS" ]; then (cd "$REPO" && node trials/measure.mjs "$SESS"); else echo "NO SESSION FILE"; fi
echo "git: branch=$(git branch --show-current) changed=$(git status --short | grep -vc '.atl/') commits=$(git log --oneline | wc -l) taskfiles=$(ls odd/tasks 2>/dev/null | wc -l)"
echo "tests: $(npm test 2>&1 | grep -E '^ℹ (pass|fail)' | tr '\n' ' ')"
