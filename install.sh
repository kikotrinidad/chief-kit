#!/usr/bin/env bash
# chief-kit installer: install or update chief-kit, for every project or one project.
# It runs Claude Code's own `claude plugin` commands, and switches off the empty copy the desktop app brings to
# other machines (one line in your Claude settings). Add --dry-run to see what it would do.
#
#   ./install.sh             ask where to install
#   ./install.sh --all       install for every project, no questions
#   ./install.sh --dry-run   show what it would run, change nothing
#   ./install.sh --help      show this
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MARKET="chief"
DRY=0
ALL=0

for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY=1 ;;
    --all) ALL=1 ;;
    -h|--help) sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown option: $arg (try --help)" >&2; exit 2 ;;
  esac
done

# The plugin.
NAMES=(chief-kit)
LABELS=("chief-kit")
ABOUT=(
  "Status pane for Claude Code"
)

bold() { if [ -t 1 ]; then printf '\033[1m%s\033[0m' "$1"; else printf '%s' "$1"; fi; }
dim() { if [ -t 1 ]; then printf '\033[2m%s\033[0m' "$1"; else printf '%s' "$1"; fi; }

run() {
  if [ "$DRY" = 1 ]; then
    echo "  would run: $*"
  else
    echo "  $(dim "\$ $*")"
    "$@"
  fi
}

if ! command -v claude >/dev/null 2>&1; then
  echo "The claude command was not found. Install Claude Code first: https://claude.com/claude-code" >&2
  exit 1
fi
if [ ! -f "$REPO/.claude-plugin/marketplace.json" ]; then
  echo "Run this from the chief-kit repository: $REPO has no .claude-plugin/marketplace.json." >&2
  exit 1
fi

echo
bold "chief-kit installer"; echo
[ "$DRY" = 1 ] && echo "$(dim 'Dry run: nothing will change.')"
echo

# ---------- what is installed now ----------

# What is installed from this marketplace: "name scope version".
installed_lines() {
  claude plugin list --json 2>/dev/null | tr -d '\n' | tr '}' '\n' | grep "\"id\": *\"[^\"]*@$MARKET\"" | while IFS= read -r obj; do
    local id scope version
    id="$(printf '%s' "$obj" | sed -n 's/.*"id": *"\([^"@]*\)@[^"]*".*/\1/p')"
    scope="$(printf '%s' "$obj" | sed -n 's/.*"scope": *"\([^"]*\)".*/\1/p')"
    version="$(printf '%s' "$obj" | sed -n 's/.*"version": *"\([^"]*\)".*/\1/p')"
    [ -n "$id" ] && echo "$id ${scope:-user} ${version:-?}"
  done
}
INSTALLED="$(installed_lines || true)"

installed_scope() { printf '%s\n' "$INSTALLED" | awk -v n="$1" '$1 == n { print $2; exit }'; }
installed_version() { printf '%s\n' "$INSTALLED" | awk -v n="$1" '$1 == n { print $3; exit }'; }
repo_version() { sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$REPO/$1/.claude-plugin/plugin.json" | head -1; }

# ---------- the marketplace ----------

market_path() {
  claude plugin marketplace list --json 2>/dev/null | tr -d '\n' | tr '}' '\n' | grep "\"name\": *\"$MARKET\"" |
    sed -nE 's/.*"(path|repo|url)": *"([^"]*)".*/\2/p' | head -1
}
CURRENT_MARKET="$(market_path || true)"

# ---------- where ----------

show_list() {
  for i in "${!NAMES[@]}"; do
    local state="" have
    have="$(installed_version "${NAMES[$i]}")"
    if [ -n "$have" ]; then
      local want
      want="$(repo_version "${NAMES[$i]}")"
      state="installed $have"
      [ -n "$want" ] && [ "$want" != "$have" ] && state="$state, $want available"
    fi
    printf '  %-14s %s %s\n' "${LABELS[$i]}" "${ABOUT[$i]}" "$( [ -n "$state" ] && dim "($state)")"
  done
}

if [ "$ALL" = 1 ]; then
  SCOPE="user"
  show_list
else
  show_list
  echo
  echo "Install for:"
  echo "  1  every project (your user settings)"
  echo "  2  only one project (its .claude/settings.json, shared through git)"
  printf 'Choose 1 or 2 [1]: '
  read -r where || where=""
  SCOPE="user"
  if [ "$where" = 2 ]; then
    SCOPE="project"
    printf 'Project folder [%s]: ' "$PWD"
    read -r project || project=""
    project="${project:-$PWD}"
    project="${project/#\~/$HOME}"
    if [ ! -d "$project" ]; then echo "No such folder: $project" >&2; exit 1; fi
    cd "$project"
    # What is installed for this project, now that we are in it.
    INSTALLED="$(installed_lines || true)"
  fi
fi

# ---------- do it ----------

echo
bold "Marketplace"; echo
if [ -z "$CURRENT_MARKET" ]; then
  run claude plugin marketplace add "$REPO"
elif [ "$CURRENT_MARKET" = "$REPO" ]; then
  run claude plugin marketplace update "$MARKET"
else
  echo "  The \"$MARKET\" marketplace already points at $CURRENT_MARKET, not this folder."
  echo "  Using it as it is. To switch: claude plugin marketplace remove $MARKET, then run this again."
  run claude plugin marketplace update "$MARKET"
fi

echo
bold "Plugin"; echo
WIDEN=0
for i in "${!NAMES[@]}"; do
  name="${NAMES[$i]}"
  have_scope="$(installed_scope "$name")"
  if [ -z "$have_scope" ]; then
    run claude plugin install "$name@$MARKET" --scope "$SCOPE"
  else
    [ "$have_scope" != "$SCOPE" ] && echo "  $name is already installed for $( [ "$have_scope" = user ] && echo 'every project' || echo 'a project' ); updating it there."
    [ "$have_scope" != "$SCOPE" ] && [ "$SCOPE" = user ] && WIDEN=1
    run claude plugin update "$name@$MARKET" --scope "$have_scope"
  fi
done
[ "$WIDEN" = 1 ] && echo "  To have it in every project, remove it from that project first (Remove, in docs/USER-GUIDE.md), then run ./install.sh again."

# When the Claude desktop app opens a session on another machine over SSH, it copies the plugins installed on
# its own computer there, without their hooks folder, which is all of chief-kit's code. Such a copy is named
# "<plugin>@inline" and replaces this machine's own install, so the commands vanish.
# Switching the copies off by name lets this machine's install load. On a machine that receives no copies it
# does nothing.
echo
bold "Desktop app copies"; echo
if [ "$SCOPE" = project ]; then SETTINGS="$PWD/.claude/settings.json"; else SETTINGS="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/settings.json"; fi
INLINE=()
for name in "${NAMES[@]}"; do INLINE+=("$name@inline"); done
if ! command -v python3 >/dev/null 2>&1; then
  echo "  python3 not found, so this step was skipped. Add this to \"enabledPlugins\" in $SETTINGS, set to false:"
  echo "  ${INLINE[*]}"
elif [ "$DRY" = 1 ]; then
  echo "  would switch off in $SETTINGS: ${INLINE[*]}"
else
  python3 - "$SETTINGS" "${INLINE[@]}" <<'PY'
import json, os, sys, tempfile
path, names = os.path.realpath(sys.argv[1]), sys.argv[2:]
def by_hand(why):
    print("  Skipped: " + why)
    print("  To do it by hand, add this to \"enabledPlugins\" in " + path + ", set to false:")
    print("  " + " ".join(names))
    sys.exit(0)
data = {}
if os.path.exists(path):
    try:
        with open(path, encoding="utf-8-sig") as f:
            text = f.read().strip()
        data = json.loads(text) if text else {}
    except Exception as err:
        by_hand("could not read it as plain JSON (" + type(err).__name__ + ")")
if not isinstance(data, dict):
    by_hand("it does not hold a JSON object")
enabled = data.get("enabledPlugins")
if enabled is None:
    enabled = data["enabledPlugins"] = {}
if not isinstance(enabled, dict):
    by_hand("its \"enabledPlugins\" is not a JSON object")
changed = [n for n in names if enabled.get(n) is not False]
for n in names:
    enabled[n] = False
if changed:
    try:
        folder = os.path.dirname(path)
        os.makedirs(folder, exist_ok=True)
        fd, tmp = tempfile.mkstemp(dir=folder, prefix=".settings-", suffix=".json")
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
            f.write("\n")
        os.replace(tmp, path)
    except Exception as err:
        by_hand("could not write it (" + type(err).__name__ + ")")
    print("  Switched off in " + path + ": " + ", ".join(changed))
else:
    print("  Already switched off.")
PY
fi

echo
if [ "$DRY" = 1 ]; then
  echo "Dry run done. Run without --dry-run to do it."
else
  bold "Done."; echo
  echo "Start a new Claude Code session (or type /reload-plugins in an open one) and open a project. Then:"
  echo "  /chief-kit       opens the pane: your helpers, their cost, and your other sessions"
fi
exit 0
