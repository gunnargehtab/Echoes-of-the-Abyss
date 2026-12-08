#!/usr/bin/env bash
# The only thing the playtest deploy key may run on the host (docs/threat-model.md,
# TM-008). `.github/workflows/deploy.yml` sends one of three verbs over SSH, and
# this script does that verb's work itself; it never hands the request to a shell.
#
#   load                   a gzipped `docker save` on stdin -> `docker load`
#   files                  a tar of the three files below on stdin -> ~/echoes
#   up <domain> <build>    write ~/echoes/.env, `compose up`, prune old images
#
# Why a forced command: the deploy user must run docker, and a docker user is
# root-equivalent (`docker run -v /:/host`). With this in place a stolen key can
# no longer open a shell or run docker as it likes. What it can still do is ship
# a compose file of its own through `files`, so the containers' privileges stay
# root's to bound on the host: rootless Docker or `userns-remap` closes that,
# which is the owner's (#1575).
#
# Installing it is the owner's, once, as root:
#
#   install -o root -g root -m 755 deploy/echoes-deploy.sh /usr/local/bin/echoes-deploy
#
# and prefix the deploy key's line in the deploy user's ~/.ssh/authorized_keys:
#
#   restrict,command="/usr/local/bin/echoes-deploy" ssh-ed25519 AAAA... playtest-deploy
#
# Root-owned, so the deploy user cannot rewrite the rule it runs under; `restrict`
# drops forwarding and the pty. sshd puts what the client asked for in
# SSH_ORIGINAL_COMMAND and runs this instead. deploy/test/echoes-deploy.test.mjs
# holds the verbs, and that deploy.yml sends no others.
set -euo pipefail

# ECHOES_DEPLOY_ROOT is for the test; on the host the directory is fixed.
ROOT="${ECHOES_DEPLOY_ROOT:-$HOME/echoes}"
FILES=(docker-compose.yml deploy/compose.playtest.yml deploy/Caddyfile)
# The two images deploy.yml builds. Caddy is pulled by digest, never loaded.
IMAGES=(echoes-backend:playtest echoes-frontend:playtest)

refuse() {
  echo "echoes-deploy: $*" >&2
  exit 2
}

# Split on whitespace without globbing or expansion: the request is data.
read -r -a argv <<<"${SSH_ORIGINAL_COMMAND:-}"
verb="${argv[0]:-}"

case "$verb" in
  load)
    [ "${#argv[@]}" -eq 1 ] || refuse "load takes no arguments"
    loaded="$(gunzip | docker load)"
    printf '%s\n' "$loaded"
    # `docker load` cannot be told which images an archive may hold, so anything
    # else it brought in is removed again, and the deploy fails.
    stray=0
    while IFS= read -r line; do
      case "$line" in
        'Loaded image: '*) image="${line#Loaded image: }" ;;
        'Loaded image ID: '*) image="${line#Loaded image ID: }" ;;
        *) continue ;;
      esac
      allowed=0
      for want in "${IMAGES[@]}"; do [ "$image" = "$want" ] && allowed=1; done
      if [ "$allowed" = 0 ]; then
        docker image rm -f "$image" >/dev/null || true
        echo "echoes-deploy: removed $image, which is not a playtest image" >&2
        stray=1
      fi
    done <<<"$loaded"
    [ "$stray" = 0 ] || exit 2
    ;;

  files)
    [ "${#argv[@]}" -eq 1 ] || refuse "files takes no arguments"
    mkdir -p "$ROOT/deploy"
    stage="$(mktemp -d "$ROOT/.files.XXXXXX")"
    trap 'rm -rf "$stage"' EXIT
    # Only the members named, into a fresh directory: a stray path in the
    # archive is never extracted, and nothing already on disk is followed.
    tar -x -C "$stage" --no-same-owner --no-same-permissions -- "${FILES[@]}" ||
      refuse "the archive must hold ${FILES[*]}"
    for file in "${FILES[@]}"; do
      if [ -L "$stage/$file" ] || [ ! -f "$stage/$file" ]; then
        refuse "$file is not a regular file"
      fi
    done
    # `install` unlinks the old file first, so a link left at the target is
    # replaced rather than written through.
    for file in "${FILES[@]}"; do install -m 644 "$stage/$file" "$ROOT/$file"; done
    ;;

  up)
    [ "${#argv[@]}" -eq 3 ] || refuse "up takes a host name and a build"
    domain="${argv[1]}"
    build="${argv[2]}"
    # The same host-name rule deploy.yml checks before it sends one.
    [[ "$domain" =~ ^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$ ]] ||
      refuse "[$domain] is not a host name"
    # A short commit sha (deploy.yml, "Name the build").
    [[ "$build" =~ ^[0-9a-f]{7,40}$ ]] || refuse "[$build] is not a commit sha"
    cd "$ROOT"
    printf 'ECHOES_DOMAIN=%s\nECHOES_BUILD=%s\n' "$domain" "$build" >.env
    docker compose -f docker-compose.yml -f deploy/compose.playtest.yml \
      up -d --no-build --remove-orphans
    docker image prune -f
    ;;

  *)
    refuse "refused [${SSH_ORIGINAL_COMMAND:-}]: this key runs load, files or up only"
    ;;
esac
