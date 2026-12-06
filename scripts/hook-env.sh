# Sourced by the git hooks in .husky. Everything the hooks run (Corepack's
# pnpm, the pnpm cache, Nx data, tool caches) is kept in .local-build inside
# the project instead of the home folder.
root="$(git rev-parse --show-toplevel)"
local_home="$root/.local-build"

if [ "$HOME" != "$local_home" ]; then
  # Git keeps reading the user's own config and global ignore file, which it
  # would otherwise look for under the new HOME. lint-staged needs the name
  # and email to back up the working tree.
  export GIT_CONFIG_GLOBAL="${GIT_CONFIG_GLOBAL:-$HOME/.gitconfig}"
  if [ -z "$(git config --get core.excludesFile)" ] && [ -f "$HOME/.config/git/ignore" ]; then
    export GIT_CONFIG_COUNT=1
    export GIT_CONFIG_KEY_0=core.excludesFile
    export GIT_CONFIG_VALUE_0="$HOME/.config/git/ignore"
  fi
  export HOME="$local_home"
fi

export XDG_CACHE_HOME="$local_home/cache"
export XDG_DATA_HOME="$local_home/data"
export COREPACK_HOME="$local_home/corepack"
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
# No Nx background process left running after a hook, and no Nx Cloud.
export NX_DAEMON=false
export NX_NO_CLOUD=true
export PATH="$root/node_modules/.bin:$PATH"
