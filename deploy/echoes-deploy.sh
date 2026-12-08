#!/usr/bin/env bash
# The only thing the playtest deploy key may run on the host (docs/threat-model.md,
# TM-008). `.github/workflows/deploy.yml` sends one of three verbs over SSH, and
# this script does that verb's work itself; it never hands the request to a shell.
#
#   sums                   print the sha256 of the three files below, read-only
#   load                   a gzipped `docker save` on stdin -> `docker load`
#   up <domain> <build>    write the env file, `compose up`, prune old images
#
# Why a forced command: the deploy user must run docker, and a docker user is
# root-equivalent (`docker run -v /:/host`). With this in place the key can load
# the two playtest images and start them, and nothing else. The compose files
# that say what those containers may do are root's, installed by a person: the
# key cannot ship them, so a stolen key or a hostile `main` gets a container the
# owner's compose file bounds, not the host.
#
# The cost is that a change on `main` to any of the three files needs a person
# to install it again. `sums` is how deploy.yml notices: it compares the host's
# copies with its own and fails, naming the file, before it loads anything.
#
# Installing it is the owner's, as root, from a checkout of `main` (#1575):
#
#   install -o root -g root -m 755 deploy/echoes-deploy.sh /usr/local/bin/echoes-deploy
#   install -o root -g root -m 644 -D -t /opt/echoes docker-compose.yml
#   install -o root -g root -m 644 -D -t /opt/echoes/deploy \
#     deploy/compose.playtest.yml deploy/Caddyfile
#
# and prefix the deploy key's line in the deploy user's ~/.ssh/authorized_keys:
#
#   restrict,command="/usr/local/bin/echoes-deploy" ssh-ed25519 AAAA... playtest-deploy
#
# Root-owned, so the deploy user cannot rewrite the rule it runs under or the
# files it starts; `restrict` drops forwarding and the pty. sshd puts what the
# client asked for in SSH_ORIGINAL_COMMAND and runs this instead.
# deploy/test/echoes-deploy.test.mjs holds the verbs, and that deploy.yml sends
# no others.
set -euo pipefail

# Both overridable for the test only; on the host they are fixed.
ROOT="${ECHOES_DEPLOY_ROOT:-/opt/echoes}"
# The deploy user's own: the one file `up` writes, outside the root-owned tree.
ENV_FILE="${ECHOES_DEPLOY_ENV:-$HOME/echoes.env}"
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
  sums)
    [ "${#argv[@]}" -eq 1 ] || refuse "sums takes no arguments"
    cd "$ROOT"
    sha256sum -- "${FILES[@]}"
    ;;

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

  up)
    [ "${#argv[@]}" -eq 3 ] || refuse "up takes a host name and a build"
    domain="${argv[1]}"
    build="${argv[2]}"
    # The same host-name rule deploy.yml checks before it sends one.
    [[ "$domain" =~ ^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$ ]] ||
      refuse "[$domain] is not a host name"
    # A short commit sha (deploy.yml, "Name the build").
    [[ "$build" =~ ^[0-9a-f]{7,40}$ ]] || refuse "[$build] is not a commit sha"
    printf 'ECHOES_DOMAIN=%s\nECHOES_BUILD=%s\n' "$domain" "$build" >"$ENV_FILE"
    cd "$ROOT"
    docker compose --env-file "$ENV_FILE" \
      -f docker-compose.yml -f deploy/compose.playtest.yml \
      up -d --no-build --remove-orphans
    docker image prune -f
    ;;

  *)
    refuse "refused [${SSH_ORIGINAL_COMMAND:-}]: this key runs sums, load or up only"
    ;;
esac
