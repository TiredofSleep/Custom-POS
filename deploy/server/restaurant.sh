#!/usr/bin/env bash
# The restaurant's own server, on a rented machine or on a computer in the building. One script for all of it.
# The machine must be a fresh Ubuntu 24.04 (or newer) that is used for nothing else. An auction house uses auction.sh beside this one and a store store.sh, with the same words after it.
#
#   git clone https://github.com/TiredofSleep/Custom-POS /opt/custompos && cd /opt/custompos
#   bash deploy/server/restaurant.sh look                        changes nothing: says whether this machine will do
#   bash deploy/server/restaurant.sh rented pos.example.com America/Chicago    set up a rented server; the address must point to it already
#   bash deploy/server/restaurant.sh onsite [address] [time zone]     set up a computer in the building, at its address on your network
#   bash deploy/server/restaurant.sh device "Front counter"      a link that connects one screen (--off "Front counter" turns it off). For you, in your own terminal
#   bash deploy/server/restaurant.sh print-hub                   this computer also prints for every screen (on site only)
#   bash deploy/server/store.sh mail                             a store's account at a mail company, asked for in your own terminal (mail off: no e-mails go out)
#   bash deploy/server/restaurant.sh check                       is everything as it should be? Changes nothing
#   bash deploy/server/restaurant.sh copy                        one checked copy of everything, now (it is also made each night)
#   bash deploy/server/restaurant.sh away /media/stick           each night's copy goes there too, a USB stick for example
#   bash deploy/server/restaurant.sh update                      the newest version, tried on a copy first, and back again when it does not work
#   bash deploy/server/restaurant.sh back                        the version before the last update, tried on a copy first too
#   bash deploy/server/restaurant.sh restore <a copy's folder>   puts a copy in place of what is there; what is there is kept beside it
#   bash deploy/server/restaurant.sh forget <a before- folder>   removes what a restore kept, once nobody needs it
#
# It keeps keys only in /etc/custompos.env, which root alone can read. Two things change places in one step or not at all (exchange, tools/restaurant-data.js),
# so a power cut in the middle of anything leaves a machine that starts by itself, with the old or with the new, never with half.
set -euo pipefail
umask 022
export NODE_NO_WARNINGS=1 DEBIAN_FRONTEND=noninteractive
P=${CUSTOMPOS_TRY_ROOT:-}   # only tests/restaurant-server.js sets it: then everything happens in a folder of its own
N=custompos; APP=$P/opt/$N; DATA=$P/var/lib/$N; ENVF=$P/etc/$N.env; UNITS=$P/etc/systemd/system; CF=$P/etc/caddy/Caddyfile; ND=$P/usr/local/lib/$N-node; NODE=$ND/bin/node; PORT=${CUSTOMPOS_TRY_PORT:-8790}; WEB=$P/var/www/$N; AWAY=$P/etc/$N-away; PRINT=$P/var/lib/$N-print
CA=$P/etc/caddy/restaurant-root; HERE=http://127.0.0.1:$PORT; TOOL=$APP/tools/restaurant-data.js; DOWN=; SWAPPED=; ZONE=; WORD=; FRONT=; MARK='# Written by restaurant.sh'
# what kind of shop it is: as the settings say, or before there are any, as asked (auction.sh, store.sh)
WANT=${CUSTOMPOS_KIND:-restaurant}; KIND=$WANT; if [ -r "$ENVF" ]; then KIND=$(sed -n 's/^CUSTOMPOS_KIND=//p' "$ENVF" | tail -1); fi
case $KIND in auction) PAGE=/packs/auction/house/index.html; ME=auction.sh; SHOP='auction house';; store) PAGE=/packs/store/index.html; ME=store.sh; SHOP=store; FRONT=/shop;; *) PAGE=/packs/restaurant/index.html; ME=restaurant.sh; SHOP=restaurant;; esac; FRONT=${FRONT:-$PAGE}   # FRONT: what the bare address opens. A store's is for its customers
say() { echo "$*" || true; }   # a terminal that is gone must not stop the work in the middle
die() { echo "STOPPED: $*" >&2 || true; exit 1; }
settings() { [ -r "$ENVF" ] || die "this machine is not set up yet"; set -a; . "$ENVF"; set +a; }
health() { curl -sf -m 3 $HERE/v2/health; }
head_now() { health | sed -n 's/.*"head":\([0-9]*\).*/\1/p' || true; }   # how many entries the running server holds
wait_up() { local i; for i in $(seq "${CUSTOMPOS_TRY_WAIT:-120}"); do health >/dev/null && return 0; [ $((i % 20)) != 0 ] || say "   still waiting for the server ..."; sleep 0.5; done; return 1; }
as_shop() { runuser -u $N -- "$@"; }
data() { "$NODE" "$TOOL" "$@" --data "$DATA"; }
newest() { data newest; }
private() { [[ $1 =~ ^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)[0-9.]+$ ]]; }
LOCK=$P/run/$N.lock
one_at_a_time() { exec 9>"$LOCK"; flock -n 9 || die "this script is at work already, in another window"; }
# two folders change places in one step: there is no moment without a program
exchange() { python3 -c 'import ctypes, os, sys
c = ctypes.CDLL(None, use_errno=True)
if c.renameat2(-100, os.fsencode(sys.argv[1]), -100, os.fsencode(sys.argv[2]), 2): sys.exit("they could not change places: " + os.strerror(ctypes.get_errno()))
os.sync()' "$1" "$2"; }
printing() { [ -e $UNITS/$N-print.service ]; }
# while the server is down nothing may end this script half way; and however it ends, the server runs again: by itself, or, when something kills it, by a timer that the machine keeps. The timer waits for this script's lock, so it does not start the server in the middle of a slow restore; when that lasts more than a quarter of an hour it starts it all the same, and the server's own start puts right what is half done
again() { systemctl stop $N-again.timer 2>/dev/null || true; [ "$1" != set ] || systemd-run -q --collect --on-active=120 --timer-property=AccuracySec=1s --unit=$N-again /bin/sh -c "flock -w 900 '$LOCK' true; systemctl start $N; [ ! -e $UNITS/$N-print.service ] || systemctl start $N-print" 2>/dev/null || true; }
halt() { DOWN=1; trap '' HUP INT TERM; again set; systemctl stop $N || return 1; if printing; then systemctl stop $N-print || return 1; fi; }
go() { units; systemctl reset-failed $N 2>/dev/null || true; systemctl restart $N || true; if printing; then systemctl reset-failed $N-print 2>/dev/null || true; systemctl restart $N-print || true; fi; wait_up || return 1; DOWN=; again off; trap - HUP INT TERM; }
trap '[ -z "$DOWN" ] || { systemctl reset-failed $N 2>/dev/null; systemctl start $N; } || true' EXIT
# the program does its work: it answers, hands out the page, and gives nothing to a stranger
works() { health >/dev/null && [ "$(curl -s -m 10 -o /dev/null -w '%{http_code}' $HERE$PAGE)" = 200 ] && [ "$(curl -s -m 10 -o /dev/null -w '%{http_code}' $HERE/api/db)" = 401 ]; }
ours_at_the_door() { [ -e "$CF" ] && { grep -qF "$MARK" "$CF" || grep -q '^:80 {' "$CF"; }; }   # Caddy with our file, or just installed by a set-up that was cut off
trouble() {   # one line for each thing that is in the way of a set-up
  . "$P/etc/os-release"; [ "${ID:-}" = ubuntu ] && [ "${VERSION_ID%%.*}" -ge 24 ] || echo "this is not Ubuntu 24.04 or newer"
  [ "$(free -m | awk '/^Mem/{print $2}')" -ge 900 ] || echo "it has less than 1 GB of memory"; [ "$(df -m --output=avail "$P/opt" | tail -1)" -ge 3000 ] || echo "it has less than 3 GB of free disk"
  case $(uname -m) in x86_64|aarch64) ;; *) echo "there is no Node for this kind of processor";; esac
  local l; l=$(ss -Hltnp "( sport = :80 or sport = :443 or sport = :$PORT )"); if [ ! -e "$ENVF" ] && ours_at_the_door; then l=$(echo "$l" | grep -v '"caddy"' || true); fi
  [ -e "$ENVF" ] || [ -z "$l" ] || echo "something else on this machine already answers at port 80, 443 or $PORT: use a machine of its own"
}
# the newest Node 22, from its makers, checked against their list. $1 = the folder it goes in
get_node() {
  local m d t f; case $(uname -m) in x86_64) m=x64;; *) m=arm64;; esac; d=https://nodejs.org/dist/latest-v22.x; t=$(mktemp -d); curl -fsS -m 30 $d/SHASUMS256.txt -o "$t/sums"; f=$(awk -v m="linux-$m.tar.xz" '$2 ~ m"$" {print $2}' "$t/sums")
  if [ -x "$1/bin/node" ] && [ "node-$("$1/bin/node" --version)-linux-$m.tar.xz" = "$f" ]; then rm -rf "$t"; return 0; fi
  curl -fsS -m 300 "$d/$f" -o "$t/$f"; (cd "$t" && grep " $f\$" sums | sha256sum -c --quiet) || die "the Node download did not match its checksum"
  rm -rf "$1.new"; mkdir -p "$1.new"; tar -xJf "$t/$f" -C "$1.new" --strip-components=1; rm -rf "$t"; if [ -e "$1" ]; then exchange "$1.new" "$1"; rm -rf "$1.new"; else mv "$1.new" "$1"; fi
}
# the service files a shop gets too, for a restaurant: no downloaded shop file, our own Node, and a restore that was cut off is finished before the server starts
units() {
  local f pre="ExecStartPre=$NODE $TOOL mend --data $DATA"; for f in $N.service $N-copy.service; do [ $f = $N.service ] || pre=; sed -e "s#/opt/$N#$APP#g; s#/etc/$N\\.env#$ENVF#g; s#/var/lib/$N\\(/\\|\$\\)#$DATA\\1#g; s# --app /etc/$N-shop.html# --port $PORT#; s#/usr/bin/node#$NODE#" "$APP/deploy/server/$f" | awk -v p="$pre" '/^ExecStart=/ && p { print p } { print }' > "$UNITS/$f"; done; cp "$APP/deploy/server/$N-copy.timer" "$UNITS/"
  printf '# Takes the night'"'"'s copy to the place chosen for it. Written by restaurant.sh\n[Unit]\nDescription=customPOS copy away\nAfter=%s-copy.service\n[Service]\nType=oneshot\nWorkingDirectory=/\nExecStart=/bin/bash %s/deploy/server/restaurant.sh away-now\n' $N "$APP" > "$UNITS/$N-away.service"
  printf '[Unit]\nDescription=customPOS copy away\n[Timer]\nOnCalendar=*-*-* 09:00:00 UTC\nPersistent=true\n[Install]\nWantedBy=timers.target\n' > "$UNITS/$N-away.timer"
  systemctl daemon-reload
}
# the certificate of a computer in the building. It is good for this one address and for nothing else, so a screen that trusts it does not trust it for any other page
own_root() {   # $1 = the address
  [ -s "$CA.crt" ] && [ -s "$CA.key" ] && openssl x509 -in "$CA.crt" -noout -text | grep -qF "IP:$1/255.255.255.255" && return 0
  rm -f "$CA.key" "$CA.crt"; (umask 077; openssl ecparam -name prime256v1 -genkey -noout -out "$CA.key")
  openssl req -x509 -new -key "$CA.key" -sha256 -days 3650 -subj "/CN=This $SHOP's computer $1" -addext "basicConstraints=critical,CA:TRUE" -addext "keyUsage=critical,keyCertSign,cRLSign" -addext "nameConstraints=critical,permitted;IP:$1/255.255.255.255,permitted;DNS:nothing.invalid" -out "$CA.crt" 2>/dev/null || return 1
  chown caddy:caddy "$CA.key"; chmod 600 "$CA.key"; chmod 644 "$CA.crt"
}
# what Caddy made with an older root goes, or it would go on handing out certificates that no screen trusts
fresh_door() { local d=$P/var/lib/caddy/.local/share/caddy; [ -d "$d/pki/authorities/local" ] || return 0; ! openssl verify -CAfile "$CA.crt" "$d/pki/authorities/local/intermediate.crt" >/dev/null 2>&1 || return 0; systemctl stop caddy; rm -rf "$d/pki/authorities/local" "$d/certificates/local"; }
fingerprint() { openssl x509 -in "$CA.crt" -noout -fingerprint -sha256 | cut -d= -f2; }
front_door() {   # $1 = rented or onsite, $2 = the address. Written beside the old file, and in its place only when Caddy accepts it
  mkdir -p "${CF%/*}" "$WEB"; local new=$CF.new
  if [ "$1" = rented ]; then printf '%s. Caddy gets and renews the https certificate by itself\n%s {\n\tredir / %s\n\treverse_proxy 127.0.0.1:%s\n}\n' "$MARK" "$2" $FRONT $PORT > "$new"
  else own_root "$2" || die "the certificate could not be made"; install -m 644 "$CA.crt" "$WEB/restaurant.crt"; sed "s#ADDRESS#$2#g; s#FINGERPRINT#$(fingerprint)#g; s#restaurant\([' <]\)#$SHOP\1#g" "$APP/deploy/server/trust.html" > "$WEB/index.html"
    printf '%s. This computer makes its own certificate; each screen learns to trust it once, from the page at http://%s\n{\n\tdefault_sni %s\n\tskip_install_trust\n\tpki {\n\t\tca local {\n\t\t\troot {\n\t\t\t\tcert %s.crt\n\t\t\t\tkey %s.key\n\t\t\t}\n\t\t}\n\t}\n}\nhttps://%s {\n\ttls internal\n\tredir / %s\n\treverse_proxy 127.0.0.1:%s\n}\nhttp://%s {\n\troot * %s\n\theader /restaurant.crt Content-Type application/x-x509-ca-cert\n\t@page path / /restaurant.crt\n\thandle @page {\n\t\tfile_server\n\t}\n\thandle {\n\t\tredir https://%s{uri}\n\t}\n}\n' "$MARK" "$2" "$2" "$CA" "$CA" "$2" $FRONT $PORT "$2" "$WEB" "$2" > "$new"; fi
  caddy validate --adapter caddyfile --config "$new" >/dev/null 2>"$new.log" || { cat "$new.log" >&2; die "Caddy does not accept its file. Nothing at the front door was changed"; }
  [ ! -e "$CF" ] || cp "$CF" "$CF.was"; mv "$new" "$CF"; rm -f "$new.log"; [ "$1" = rented ] || fresh_door; systemctl enable -q caddy; systemctl restart caddy
  [ "$1" = rented ] || { local i; for i in $(seq 30); do curl -sf -m 5 --cacert "$WEB/restaurant.crt" "https://$2/v2/health" >/dev/null && return 0; sleep 1; done; die "https://$2 does not open with its new certificate: journalctl -u caddy says why"; }
}
# sets what a line of the settings says, whole or not at all
set_in_env() { local t=$ENVF.new; (umask 077; awk -v k="$1" -v v="$2" 'BEGIN { FS = "=" } $1 == k { print k "=" v; d = 1; next } { print } END { if (!d) print k "=" v }' "$ENVF" > "$t"); chmod 600 "$t"; mv "$t" "$ENVF"; }
set_up() {   # $1 = rented or onsite, $2 = the address
  local t i was='' z; [ "$(cd "$(dirname "$0")/../.." && pwd)" = "$APP" ] || die "the code must be in $APP (see the top of this file)"; mkdir -p "$UNITS"
  [ ! -e "$ENVF" ] || [ "$KIND" = "$WANT" ] || die "this machine already runs a shop of another kind"
  t=$(trouble); [ -z "$t" ] || die "$t"; z=${ZONE:-$([ ! -e "$ENVF" ] || sed -n 's/^CUSTOMPOS_TZ=//p' "$ENVF")}; z=${z:-$(timedatectl show -p Timezone --value 2>/dev/null || true)}
  [ -n "$ZONE" ] || [ -e "$ENVF" ] || [[ ! ${z:-UTC} =~ ^(Etc/.*|UTC|GMT)$ ]] || die "this machine's clock runs on UTC, and tickets, bills and the hours for texts go by it. Say the $SHOP's time zone at the end, for example America/Chicago (or UTC when that is right)"
  if [ -e "$ENVF" ]; then was=$(sed -n 's#^CUSTOMPOS_PUBLIC_URL=https://##p' "$ENVF"); if [ -n "$was" ] && [ "$was" != "$2" ] && [ "$WORD" != --move ]; then die "this server answers at $was, and you gave another address, $2. Every screen is tied to the address it was opened at:
  what a screen has not sent yet stays behind at the old one, and each screen has to be connected again with a new link.
  So first open every screen at the old address, see that it says nothing is waiting to be sent, and only then run this again with --move at the end.
  If the address of this computer changed by itself, give it back its old one in your router instead."; fi; fi
  say "1 of 6: updates, and what is needed from Ubuntu"; apt-get update -q >/dev/null; apt-get install -yq --no-install-recommends curl ca-certificates xz-utils openssl git ufw unattended-upgrades gpg python3 tzdata >/dev/null
  mkdir -p "$P/etc/apt/apt.conf.d"; printf 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n' > "$P/etc/apt/apt.conf.d/20auto-upgrades"; printf '// Caddy is kept up to date too. Written by restaurant.sh\nUnattended-Upgrade::Origins-Pattern { "site=dl.cloudsmith.io"; };\n' > "$P/etc/apt/apt.conf.d/52custompos"
  [ -e "/usr/share/zoneinfo/$z" ] || die "$z is no time zone. timedatectl list-timezones shows them all"; timedatectl set-timezone "$z" 2>/dev/null || ln -sfn "/usr/share/zoneinfo/$z" "$P/etc/localtime"
  say "2 of 6: Node and Caddy, each from its makers"; mkdir -p "${ND%/*}"; get_node "$ND"
  if ! command -v caddy >/dev/null; then
    curl -fsS -m 30 https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg; curl -fsS -m 30 https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt -o /etc/apt/sources.list.d/caddy-stable.list; chmod 644 /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list; apt-get update -q >/dev/null; apt-get install -yq caddy >/dev/null
  fi
  say "3 of 6: a user of its own, and its settings"; id $N >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin $N; chown -R root:root "$APP"; chmod -R go-w "$APP"
  if [ ! -e "$ENVF" ]; then (umask 077; { sed -e "s#^CUSTOMPOS_ADMIN_KEY=.*#CUSTOMPOS_ADMIN_KEY=$(openssl rand -hex 32)#; s#^CUSTOMPOS_PUBLIC_URL=.*#CUSTOMPOS_PUBLIC_URL=https://$2#" "$APP/deploy/server/custompos.env.example"; sed "s/^CUSTOMPOS_KIND=.*/CUSTOMPOS_KIND=$KIND/; s/The restaurant/The $SHOP/" "$APP/deploy/server/restaurant.env.example"; echo "CUSTOMPOS_PLACE=$1"; } > "$ENVF.first"); chmod 600 "$ENVF.first"; mv "$ENVF.first" "$ENVF"; else cp -p "$ENVF" "$ENVF.was"; fi
  set_in_env CUSTOMPOS_PUBLIC_URL "https://$2"; set_in_env CUSTOMPOS_PLACE "$1"; set_in_env CUSTOMPOS_TZ "$z"; set_in_env CUSTOMPOS_LOCAL_URL $HERE
  say "4 of 6: the server, which starts with the machine"; units; systemctl enable -q $N; systemctl restart $N; wait_up || { journalctl -u $N -n 20 --no-pager >&2; die "the server did not start"; }
  say "5 of 6: the front door"; front_door "$1" "$2"
  ufw allow OpenSSH >/dev/null 2>&1 || ufw allow 22/tcp >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443 >/dev/null; ufw --force enable >/dev/null || say "   (the firewall could not be switched on: do that by hand)"
  if [ "$1" = rented ]; then for i in $(seq 60); do curl -sf -m 5 "https://$2/v2/health" >/dev/null && break; [ $((i % 5)) != 0 ] || say "   waiting for the certificate of $2, a minute or two is usual ..."
      if [ "$i" = 60 ]; then if [ -n "$was" ] && [ "$was" != "$2" ] && [ -e "$CF.was" ]; then mv "$CF.was" "$CF"; mv "$ENVF.was" "$ENVF"; systemctl restart $N caddy; die "https://$2 does not answer, so the server is back at https://$was. journalctl -u caddy says why"; fi; die "https://$2 does not answer yet. Does the name point to this machine? journalctl -u caddy says why. Then run this again"; fi; sleep 2; done; fi
  rm -f "$CF.was" "$ENVF.was"
  say "6 of 6: a copy each night"; systemctl enable -q --now $N-copy.timer; systemctl start $N-copy || say "   NO COPY WAS MADE: journalctl -u $N-copy says why"
  check || say "The server is set up and works, but look at the lines with NOT."; works || die "the server does not answer as it should: journalctl -u $N"
  say ""; say "The $SHOP's server runs at https://$2"; if [ "$1" != rented ]; then say "First open http://$2 on each screen: it shows how to trust this computer."; say "Its certificate has this fingerprint. The screen shows it too, and they must be the same:"; say "  $(fingerprint)"; fi; say "Next, for each screen, in your own terminal:  bash $APP/deploy/server/$ME device \"Front counter\""
}
key_ok() { [ -s "$PRINT/key.json" ] && "$NODE" "$TOOL" key-ok "$PRINT/key.json" $HERE >/dev/null 2>&1; }
check() {
  settings; local bad=0 a=${CUSTOMPOS_PUBLIC_URL#https://} c="curl -s -m 10" new ahead kept; ok() { if eval "$2" 2>/dev/null; then say "  ok    $1"; else say "  NOT   $1"; bad=1; fi; }; [ "${CUSTOMPOS_PLACE:-}" = rented ] || c="$c --cacert $WEB/restaurant.crt"
  new=$(newest 2>/dev/null || true); ahead=$(data newest 2>&1 >/dev/null | grep 'still to come' || true)
  ok "the server runs, and starts with the machine" "health >/dev/null && systemctl is-enabled -q $N && systemctl is-enabled -q caddy"
  ok "https://$a opens the $SHOP's page" "[ \"\$($c -o /dev/null -w '%{http_code}' https://$a$PAGE)\" = 200 ]"
  ok "nobody without a key reads anything" "[ \"\$($c -o /dev/null -w '%{http_code}' https://$a/api/db)\" = 401 ]"
  ok "the program itself is not reachable from outside" "ss -Hltn 'sport = :$PORT' | awk '{print \$4}' | grep -qx '127.0.0.1:$PORT'"
  ok "the firewall is on" "ufw status | grep -q '^Status: active'"
  ok "its settings can be read by root only" "[ \"\$(stat -c '%a %U' '$ENVF')\" = \"600 \$(id -un)\" ]"
  ok "a copy is made each night" "systemctl is-active -q $N-copy.timer"
  ok "the newest copy is less than a day and a half old, and whole" "[ -n '$new' ] && [ -n \"\$(find '$new' -maxdepth 0 -mmin -2160)\" ] && '$NODE' '$TOOL' look '$new' >/dev/null"
  [ -z "$ahead" ] || { say "  NOT   $ahead"; bad=1; }
  if [ -s "$AWAY" ]; then ok "and it is at the other place too ($(cat "$AWAY")), which is another disk" "systemctl is-active -q $N-away.timer && [ -e \"\$(cat '$AWAY')/\$(basename '$new')/copy-made.json\" ] && '$NODE' '$TOOL' other-disk '$DATA' \"\$(cat '$AWAY')\""; elif [ "${CUSTOMPOS_PLACE:-}" = rented ]; then say "  note  copies are only on this machine. Switch on the backups of whoever rents it out to you"; else say "  note  copies are only on this machine. Put a USB stick in and run: $ME away /media/... (docs/RESTAURANT-SERVER.md says how to get it there)"; fi
  ok "there is room on the disk" "[ \"\$(df -m --output=avail '$DATA' | tail -1)\" -ge 1000 ]"
  if printing; then ok "the print hub runs" "systemctl is-active -q $N-print"; ok "and the server knows its key (if not: $ME print-hub)" "key_ok"; fi
  kept=$(ls "$DATA" 2>/dev/null | grep '^before-' | tr '\n' ' ' || true); [ -z "$kept" ] || say "  note  what was there before a restore is still kept, guests' names and all: $kept When nobody needs it: $ME forget <its name>"
  return $bad
}
away_now() { [ -s "$AWAY" ] || return 0; local c; c=$(newest) || return 1; "$NODE" "$TOOL" away "$c" "$(cat "$AWAY")"; }
copy_now() { systemctl reset-failed $N-copy 2>/dev/null || true; systemctl start $N-copy || { journalctl -u $N-copy -n 5 --no-pager >&2; return 1; }; }
try_on() { as_shop "$NODE" "$1/tools/try-version.js" --restaurant --copy "$2"; }
change_to() {   # $1 = the folder with the other version. After it, that folder holds the one that was running (SWAPPED says whether they changed places). Ends well only when the other one works and holds as much
  local n h; SWAPPED=; n=$(head_now); halt || return 1; exchange "$APP" "$1" || return 1; SWAPPED=1; go && works || return 1; h=$(head_now); [ "${h:-0}" -ge "${n:-0}" ] || { say "it holds $h entries, and there were $n"; return 1; }
}
as_before() {   # $1 = that folder, $2 = the version that ran before: it runs again, and only then this ends well
  if [ -n "$SWAPPED" ]; then halt || true; exchange "$APP" "$1" || return 1; SWAPPED=; fi; go && works && [ "$(git -C "$APP" rev-parse HEAD)" = "$2" ]
}
print_service() { printf '# Prints for every screen (docs/PRINTING.md). Written by restaurant.sh\n[Unit]\nDescription=customPOS print hub\nAfter=%s.service\n[Service]\nUser=%s\nWorkingDirectory=%s\nExecStart=%s facts/print/hub.js --dir %s\nRestart=always\nRestartSec=5\nUMask=0077\nStateDirectory=%s-print\nStateDirectoryMode=0700\nNoNewPrivileges=true\nProtectSystem=strict\nProtectHome=true\nPrivateTmp=true\n[Install]\nWantedBy=multi-user.target\n' $N $N "$APP" "$NODE" "$PRINT" $N > "$UNITS/$N-print.service"; systemctl daemon-reload; }
print_key() {   # a key the server knows. The old one stays while it works: a new one would turn it off
  ! key_ok || return 0; local k; k=$(CUSTOMPOS_LOCAL_URL=$HERE "$NODE" "$APP/tools/add-device.js" --key "Print hub") || return 1; mkdir -p -m 700 "$PRINT"
  (umask 077; printf '{"hub":"%s","name":"Print hub"}' $HERE > "$PRINT/print-hub.json"; printf '%s' "$k" | "$NODE" -e 'let t="";process.stdin.on("data",d=>t+=d).on("end",()=>process.stdout.write(JSON.stringify({token:t.trim()})))' > "$PRINT/key.json.new"; mv "$PRINT/key.json.new" "$PRINT/key.json"); chown -R $N:$N "$PRINT"
}
# what is left of the words after the command: a time zone, and --move or --anyway
words() { local w; for w in "$@"; do case $w in --move|--anyway) WORD=$w;; UTC|*/*) [[ $w =~ ^[A-Za-z0-9_+/-]+$ ]] || die "$w is no time zone"; ZONE=$w;; *) die "what is \"$w\"?";; esac; done; }

restore() {
  settings; local C S D M A B; [ -n "${1:-}" ] || die "name the copy, one of: $(ls -d "$DATA"/copies/shop-* 2>/dev/null | tail -3 | tr '\n' ' ')"; C=$(cd "$1" 2>/dev/null && pwd) || die "there is no folder $1"
  say "Looking at the copy, and putting it beside what is there ..."; S=$(data stage "$C" $WORD) || die "that copy was not used. Nothing was changed"; A=$(head_now); B=$("$NODE" "$TOOL" entries "$S")
  try_on "$APP" "$S" || { rm -rf "$S"; die "the server does not start on that copy. Nothing was changed"; }
  D=before-$(date +%Y%m%d-%H%M%S); say "It holds $B entries; the server holds ${A:-none that can be counted} now. What is there now goes to $DATA/$D"
  halt || { rm -rf "$S"; die "the server could not be stopped. Nothing was changed"; }; M=$(as_shop "$NODE" "$TOOL" carry "$S" --data "$DATA") && as_shop "$NODE" "$TOOL" put "$S" "$D" --data "$DATA" || { ! data swapped 2>/dev/null || die "the change is half done, and nothing was deleted: what was there is in $DATA and $DATA/$D. The next start of the server puts it right"; rm -rf "$S"; go || die "the copy was not put in place, and the server does not start: journalctl -u $N"; die "the copy was not put in place. The server goes on with what it had"; }
  if ! go || ! works || [ "$(head_now)" -lt "$B" ]; then say "It does not run on that copy. Putting back what was there."; halt; as_shop "$NODE" "$TOOL" put "$DATA/$D" "before-failed-${D#before-}" --data "$DATA" || die "what was there is in $DATA/$D"; go || die "what was there is back, but the server does not start: journalctl -u $N"; die "what was there before is back, and the server runs on it. The copy is in $DATA/before-failed-${D#before-}"; fi
  say "The copy is in place, and the server runs on it. What was there before is in $DATA/$D."; [ -z "$M" ] || say "$M"; if printing; then print_key && systemctl restart $N-print || say "The print hub has no key the server knows: run $ME print-hub"; fi
  as_shop "$NODE" "$APP/tools/copy-shop.js" --anyway >/dev/null || say "note: no copy of it could be made yet. Run: $ME copy"   # it may hold less than the copy of last night, and then no nightly copy would be made any more
  say "The screens send what they still have from after it. A screen that was added after that copy needs a new link."
}
update() {
  settings; local W F V C B=$APP-before X=$APP-next; [ -d "$APP/.git" ] || die "$APP is not a clone of the repository"; rm -rf "$X"; W=$(git -C "$APP" rev-parse HEAD); F=${1:-$(git -C "$APP" remote get-url origin)}
  git clone -q --depth 1 "$F" "$X" || die "the newest version could not be fetched. Nothing was changed"; V=$(git -C "$X" rev-parse HEAD); [ "$V" != "$W" ] || { rm -rf "$X"; say "This is the newest version already."; return 0; }
  chown -R root:root "$X"; chmod -R go-w "$X"; copy_now || die "no copy could be made, so nothing was changed"; away_now || say "note: the copy did not go to the other place. Look at that after the update."; C=$(newest) || die "there is no copy"; get_node "$ND"
  try_on "$X" "$C" || { rm -rf "$X"; die "the new version did not take the copy. Nothing was changed"; }
  rm -rf "$B-older"; [ ! -e "$B" ] || mv "$B" "$B-older"; mv "$X" "$B"; if change_to "$B"; then rm -rf "$B-older"; say "Updated. Screens take the new version when they are opened again. To go back:  $ME back"; check || say "The new version works. The lines with NOT are about something else: look at them."; return 0; fi
  say "The new version did not work here. Putting the old one back."; as_before "$B" "$W" || die "it does not answer as it should: journalctl -u $N. No version was deleted: the other one is in $B"; rm -rf "$B"; [ ! -e "$B-older" ] || mv "$B-older" "$B"; die "the new version did not work here. The old one is back and holds everything it held"
}
back() {
  settings; local B=$APP-before C W; [ -d "$B" ] || die "there is no version before this one"; W=$(git -C "$APP" rev-parse HEAD); [ -e "$B/tools/restaurant-data.js" ] && [ -e "$B/deploy/server/restaurant.sh" ] || die "the version before is too old for this set-up. Nothing was changed"; copy_now || die "no copy could be made, so nothing was changed"; C=$(newest) || die "there is no copy"
  try_on "$B" "$C" || die "the version before does not take what the $SHOP has now, so it stays as it is. Nothing was changed"
  if change_to "$B"; then say "The version before is back. The one from the update is kept: the same command brings it again."; check || say "The server works. The lines with NOT are about something else: look at them."; return 0; fi
  say "The version before did not work here. Going on with the one that was there."; as_before "$B" "$W" || die "it does not answer as it should: journalctl -u $N"; die "the version before did not work. The server goes on with the one it had"
}

main() {
local cmd=${1:-} t A T to; [ $# = 0 ] || shift
[ -n "$P" ] || [ "$(id -u)" = 0 ] || die "run this as root (put sudo in front)"
case $cmd in rented|onsite|print-hub|mail|copy|away|away-now|update|back|restore|forget) mkdir -p "$P/run"; one_at_a_time;; esac
case $cmd in
look) t=$(trouble); if [ -n "$t" ]; then say "This machine will not do:"; say "$t"; exit 1; fi; say "This machine will do. Its addresses: $(hostname -I)";;
rented) A=${1:-}; [[ $A =~ ^[a-z0-9-]+(\.[a-z0-9-]+)+$ ]] && [[ ! $A =~ ^[0-9.]+$ ]] || die "give the web address, without https://"; shift; words "$@"
  to=$(getent ahostsv4 "$A" | awk '{print $1}' | sort -u | tr '\n' ' ' || true); [ -n "$to" ] || die "$A points nowhere yet. Add an A record for it where your web address is managed (add only: change or delete nothing there), wait a few minutes, and run this again"
  if [ "$WORD" != --anyway ] && ! hostname -I | tr ' ' '\n' | grep -v '^$' | grep -qxF -f <(echo "$to" | tr ' ' '\n' | grep -v '^$'); then die "$A points to ${to% }, and this machine is $(hostname -I). Correct the A record first. (If something in between passes everything on to this machine, put --anyway at the end.)"; fi; set_up rented "$A";;
onsite) A=; if [[ ${1:-} =~ ^[0-9.]+$ ]]; then A=$1; shift; fi; words "$@"; A=${A:-$(hostname -I | tr ' ' '\n' | while read -r i; do private "$i" && echo "$i" && break; done || true)}; private "$A" || die "give this computer's address on your network, like 192.168.1.50"
  hostname -I | tr ' ' '\n' | grep -qxF "$A" || die "this computer does not have the address $A. It has: $(hostname -I)"; set_up onsite "$A"; say "Tell your router to always give this computer the address $A (it calls that a reserved address).";;
device) settings; if [ "${1:-}" = --print ]; then WORD=--print; shift; fi; [ $# -gt 0 ] || die "give the screen a name"; t=$(echo "$*" | tr 'A-Z' 'a-z' | tr -s ' ' | sed 's/^ //; s/ $//'); [ "$t" != "print hub" ] || die "that name belongs to the printers' own program, and a new link would switch it off. Give the screen another name"
  [ "$1" = --off ] || [ -t 1 ] || [ "$WORD" = --print ] || die "the link holds this screen's key, so it should not end up in a chat or a file. Run this yourself, in your own terminal"
  CUSTOMPOS_PUBLIC_URL=$CUSTOMPOS_PUBLIC_URL CUSTOMPOS_LOCAL_URL=$HERE "$NODE" "$APP/tools/add-device.js" "$@";;
print-hub) settings; [ "${CUSTOMPOS_PLACE:-}" = onsite ] || die "the printers hang on a computer in the building, and this machine is not there. See docs/PRINTING.md"
  print_key || die "the print hub got no key"; print_service; systemctl enable -q $N-print; systemctl restart $N-print; sleep 3; systemctl is-active -q $N-print || { journalctl -u $N-print -n 10 --no-pager >&2; die "the print hub did not start"; }; key_ok || die "the server does not know the print hub"; say "This computer prints for every screen now. Add the printers in Office, Printers.";;
mail) settings; [ "$KIND" = store ] || die "only a store sends e-mails so far"; [ -n "$P" ] || [ "${1:-}" = off ] || [ -t 0 ] || die "this asks for a password. Run it yourself, in your own terminal"
  trap 'rm -f "$ENVF.before"' EXIT; (umask 077; cat "$ENVF" > "$ENVF.before"); if [ "${1:-}" = off ]; then set_in_env CUSTOMPOS_MAIL off; else "$NODE" "$APP/tools/mail-account.js" "$ENVF" || { rm -f "$ENVF.before"; die "nothing was changed"; }; fi
  systemctl restart $N || true; if ! wait_up; then mv "$ENVF.before" "$ENVF"; systemctl restart $N || true; wait_up || true; die "the server did not start with that, so the settings are as they were"; fi; rm -f "$ENVF.before"
  if [ "${1:-}" = off ]; then say "No e-mails go out any more."; else say "The server can send e-mails now. Go on in Office, Website, E-mails: say where answers go, and send one to yourselves."; fi;;
check) check && say "EVERYTHING IS AS IT SHOULD BE" || { say "SOMETHING IS NOT RIGHT"; exit 1; };;
copy) settings; copy_now || die "no copy was made"; say "copied and checked: $(newest)"; away_now || die "the copy is on this machine, but not at the other place";;
away) [ -d "${1:-}" ] || die "there is no folder ${1:-}"; settings; T=$(cd "$1" && pwd); [[ $T != *$'\n'* ]] && [ ! -L "$T/.custompos-copies" ] || die "that place will not do"; "$NODE" "$TOOL" other-disk "$DATA" "$T" 2>/dev/null || say "NOTE: $T is on this machine's own disk. When that breaks, both are gone. A USB stick or another disk is safer; is it mounted?"; touch "$T/.custompos-copies"; echo "$T" > "$AWAY.new"; mv "$AWAY.new" "$AWAY"; systemctl enable -q --now $N-away.timer; away_now || die "nothing was copied to $T"; say "The copies hold guests' names and phone numbers: keep that place safe.";;
away-now) away_now;;
update) update "$@";;
back) back;;
restore) A=${1:-}; [ $# = 0 ] || shift; words "$@"; restore "$A";;
forget) [[ ${1:-} =~ ^before-[0-9a-z-]+$ ]] && [ -d "$DATA/$1" ] || die "name one of: $(ls "$DATA" 2>/dev/null | grep '^before-' | tr '\n' ' ')"; rm -rf "${DATA:?}/$1"; say "$1 is gone.";;
*) sed -n '2,22p' "$0"; exit 2;;
esac
}
main "$@"; exit
