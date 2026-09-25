#!/bin/sh
# provision.sh — this stack's database, tables and user on an EXISTING ClickHouse.
#
#   sh db/clickhouse/provision.sh <clickhouse-container> [env-file]
#
#   laptop:  sh db/clickhouse/provision.sh backend-clickhouse-1   # bibo-bus's local one
#   host:    sh db/clickhouse/provision.sh clickhouse             # the shared instance
#
# Run it from the checkout, on the machine that runs that ClickHouse container. It is safe to
# run again: every statement is IF NOT EXISTS, and a re-run only brings the user's secret
# back in line with the env file.
#
# **THE INSTANCE'S ADMIN NEVER TOUCHES THIS REPOSITORY.** clickhouse-client runs INSIDE the
# ClickHouse container, as the admin that container was started with — its own
# CLICKHOUSE_USER and CLICKHOUSE_PASSWORD. Nobody types the admin's secret, it is in no
# shell history, and it is not in this stack's env file.
#
# **THIS STACK'S SECRET IS GENERATED HERE AND WRITTEN ONLY TO THE ENV FILE.** When it is
# empty or still the <placeholder>, 24 random bytes are written there as hex. Nothing is
# echoed, and the SQL travels on stdin, so neither secret is ever an argument of a process on
# the host.
#
# **THE USER CAN READ AND APPEND IN `szs` AND NOTHING ELSE.** The API and the seeder need no
# more: no DDL at runtime, no ALTER, no DELETE. A shared instance holds other demos' data,
# and this is the smallest claim on it that works.

set -eu

container="${1:?usage: sh db/clickhouse/provision.sh <clickhouse-container> [env-file]}"
envfile="${2:-.env}"
here="$(cd "$(dirname "$0")" && pwd)"
KEY=SZS_CLICKHOUSE_PASSWORD

if [ ! -f "$envfile" ]; then
  echo "provision: no $envfile here. cp env.example .env first." >&2
  exit 1
fi
chmod 600 "$envfile"

# The last assignment wins, as it does for compose.
value() { sed -n "s/^$1=//p" "$envfile" | tail -n 1; }

db="$(value SZS_CLICKHOUSE_DB)"
if [ -n "$db" ] && [ "$db" != "szs" ]; then
  echo "provision: SZS_CLICKHOUSE_DB is '$db', but init.sql creates 'szs'. Set it to szs." >&2
  exit 1
fi

user="$(value SZS_CLICKHOUSE_USER)"
user="${user:-szs_api}"
# **ONLY A USER OF OUR OWN.** The ALTER USER below resets a password, so a name that is
# already somebody else's — `default`, the instance's admin, another demo's — would lock that
# stack out of a shared instance. Every name this script may touch starts with szs_.
case "$user" in
  szs_*) ;;
  *)
    echo "provision: SZS_CLICKHOUSE_USER is '$user'. It must start with szs_ (szs_api by" >&2
    echo "           default), so this script can never change another stack's user." >&2
    exit 1
    ;;
esac
case "$user" in
  *[!a-z0-9_]*)
    echo "provision: SZS_CLICKHOUSE_USER must be lower-case letters, digits and _." >&2
    exit 1
    ;;
esac

pw="$(value "$KEY")"
case "$pw" in
  '' | '<'*'>')
    if command -v openssl >/dev/null 2>&1; then
      pw="$(openssl rand -hex 24)"
    else
      pw="$(od -An -tx1 -N24 /dev/urandom | tr -d ' \n')"
    fi
    # Rewritten through a private temporary file with printf, a shell builtin, so the new
    # value is never on a command line.
    tmp="$(umask 077 && mktemp "${envfile}.XXXXXX")"
    grep -v "^${KEY}=" "$envfile" > "$tmp" || true
    printf '%s=%s\n' "$KEY" "$pw" >> "$tmp"
    mv "$tmp" "$envfile"
    chmod 600 "$envfile"
    echo "provision: generated a secret for $user and wrote it to $envfile"
    ;;
  *\'* | *\\*)
    echo "provision: $KEY holds a quote or a backslash. Empty it and run again," >&2
    echo "           and a hex one will be generated." >&2
    exit 1
    ;;
esac

if ! docker inspect "$container" >/dev/null 2>&1; then
  echo "provision: no container called $container. docker ps shows the ClickHouse's name." >&2
  exit 1
fi

# As the instance's admin, inside its container: the schema, then the user and its grant.
{
  cat "$here/init.sql"
  printf "CREATE USER IF NOT EXISTS %s IDENTIFIED WITH sha256_password BY '%s' SETTINGS max_memory_usage = 1000000000;\n" "$user" "$pw"
  printf "ALTER USER %s IDENTIFIED WITH sha256_password BY '%s' SETTINGS max_memory_usage = 1000000000;\n" "$user" "$pw"
  printf "GRANT SELECT, INSERT ON szs.* TO %s;\n" "$user"
} | docker exec -i "$container" sh -c \
  'exec clickhouse-client --user "${CLICKHOUSE_USER:-default}" --password "${CLICKHOUSE_PASSWORD:-}" --multiquery'

# As the new user, with the secret from the env file: the credential works, or this fails.
rows="$(printf '%s\n' "$pw" | docker exec -i "$container" sh -c \
  "read -r p && exec clickhouse-client --user '$user' --password \"\$p\" --query 'SELECT count() FROM szs.readings'")"

echo "provision: database szs is ready on $container; $user can read and insert there."
echo "provision: szs.readings holds $rows rows."
