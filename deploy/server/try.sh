#!/usr/bin/env bash
# Try a customPOS server with made-up orders, beside whatever the machine already runs, and take every trace away afterwards.
#
#   git clone --depth 1 https://github.com/TiredofSleep/Custom-POS /opt/custompos-try/app
#   cd /opt/custompos-try/app
#   bash deploy/server/try.sh look                                                  changes nothing: says whether there is room
#   bash deploy/server/try.sh start pos-try.example.com https://neighbor.example.com/   the second address is a site already here, watched throughout
#   bash deploy/server/try.sh check                                                 rings orders, crashes it, copies it, puts the copy back
#   bash deploy/server/try.sh device "My phone"                                     a link that connects one device
#   bash deploy/server/try.sh remove
#
# It never touches the firewall, DNS, installed programs or another site's files. It adds one marked block to /etc/caddy/Caddyfile, only after Caddy
# has checked the new file, and puts the old file back if the watched site stops answering. Never put a real customer on it.
set -euo pipefail
export NODE_NO_WARNINGS=1
N=custompos-try; HOME_DIR=/opt/$N; APP=$HOME_DIR/app; DATA=/var/lib/$N; ENVF=/etc/$N.env; SHOP=/etc/$N-shop.html; UNIT=/etc/systemd/system/$N; CF=/etc/caddy/Caddyfile; PORT=8797
say() { echo "$*"; }
die() { echo "STOPPED: $*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || die "run this as root"
[ "$(cd "$(dirname "$0")/../.." && pwd)" = "$APP" ] || die "the code must be in $APP (see the top of this file)"
node_bin() { if [ -x $HOME_DIR/node/bin/node ]; then echo $HOME_DIR/node/bin/node; elif [ -x /usr/bin/node ] && /usr/bin/node -e 'require("node:sqlite")' >/dev/null 2>&1; then echo /usr/bin/node; fi; }
answers() { [ "$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$1" || true)" = 200 ]; }
settings() { set -a; . $ENVF; set +a; }
wait_up() { for _ in $(seq 40); do curl -sf -m 3 http://127.0.0.1:$PORT/v2/health >/dev/null && return 0; sleep 0.5; done; return 1; }
# put a new Caddyfile in place: checked first, watched after, and the old one back if the neighbor suffers
swap_caddy() {
  local new=$1 watch=$2 old; old=$(mktemp); cp $CF "$old"
  caddy validate --adapter caddyfile --config "$new" >/dev/null 2>"$new.why" || { cat "$new.why" >&2; die "Caddy does not accept the new file. Nothing was changed."; }
  cat "$new" > $CF
  if systemctl reload caddy; then sleep 2; for _ in 1 2 3; do answers "$watch" && { rm -f "$old" "$new.why"; return 0; }; sleep 2; done; fi
  cat "$old" > $CF; systemctl reload caddy || true; die "$watch stopped answering, so the old Caddyfile is back"
}

case "${1:-}" in
look)
  say "memory free: $(free -m | awk '/^Mem/{print $7}') MB (needs 250)"; say "disk free: $(df -m --output=avail /opt | tail -1 | tr -d ' ') MB (needs 1000)"
  say "Caddy: $(caddy version 2>/dev/null | head -1 || true) · $(systemctl is-active caddy || true)"
  say "Node: $(n=$(node_bin); [ -n "$n" ] && $n --version || echo 'none that is new enough; start fetches its own copy into '$HOME_DIR)"
  say "port $PORT: $(ss -Hltn "sport = :$PORT" | grep -q . && echo TAKEN || echo free)"; say "an earlier try: $([ -e $ENVF ] && echo 'YES, run remove first' || echo none)"
  ;;
start)
  ADDR=${2:-}; WATCH=${3:-}
  [[ $ADDR =~ ^[a-z0-9.-]+\.[a-z]+$ ]] || die "give the web address for the try, without https://"
  [[ $WATCH =~ ^https?:// ]] || die "give the address of a site already on this machine, to watch"
  [ -e $ENVF ] && die "a try is already here: run remove first"
  [ "$(free -m | awk '/^Mem/{print $7}')" -ge 250 ] || die "not enough free memory"; [ "$(df -m --output=avail /opt | tail -1)" -ge 1000 ] || die "not enough free disk"
  if ss -Hltn "sport = :$PORT" | grep -q .; then die "port $PORT is taken"; fi
  systemctl is-active -q caddy || die "Caddy is not running here"
  if grep -qF "$ADDR" $CF; then die "$ADDR is already in the Caddyfile"; fi
  answers "$WATCH" || die "$WATCH is not answering 200 even before the try"
  if [ -z "$(node_bin)" ]; then
    case $(uname -m) in x86_64) M=x64;; aarch64) M=arm64;; *) die "no Node for this machine";; esac
    D=https://nodejs.org/dist/latest-v22.x; T=$(mktemp -d); curl -fsS -m 30 $D/SHASUMS256.txt -o $T/sums; F=$(awk -v m="linux-$M.tar.xz" '$2 ~ m"$" {print $2}' $T/sums)
    curl -fsS -m 300 "$D/$F" -o "$T/$F"; (cd $T && grep " $F\$" sums | sha256sum -c --quiet) || die "the Node download did not match its checksum"
    mkdir -p $HOME_DIR/node; tar -xJf "$T/$F" -C $HOME_DIR/node --strip-components=1; rm -rf "$T"
  fi
  NODE=$(node_bin)
  id $N >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin $N
  (umask 077; { echo "CUSTOMPOS_ADMIN_KEY=$(openssl rand -hex 32)"; echo "CUSTOMPOS_PUBLIC_URL=https://$ADDR"; echo "CUSTOMPOS_LOCAL_URL=http://127.0.0.1:$PORT"; echo "CUSTOMPOS_TEXTS=off"; echo "CUSTOMPOS_TRY=yes"; echo "TRY_ADDR=$ADDR"; echo "TRY_WATCH=$WATCH"; } > $ENVF)
  $NODE $APP/tools/sample-shop.js $SHOP "https://$ADDR"; chmod 644 $SHOP
  # the same service files a real shop gets, under the try's own names and with a tight limit on what it may use
  for f in custompos.service custompos-copy.service; do sed -e "s#/opt/custompos#$APP#; s#/var/lib/custompos#$DATA#; s#/etc/custompos#/etc/$N#g; s#User=custompos#User=$N#; s#StateDirectory=custompos#StateDirectory=$N#; s#After=custompos.service#After=$N.service#; s#--with-blob#--port $PORT --with-blob#; s#^BindReadOnlyPaths=.*#BindReadOnlyPaths=$HOME_DIR#; s#/usr/bin/node#$NODE#" $APP/deploy/server/$f > "${UNIT}${f#custompos}"; done
  mkdir -p $UNIT.service.d; printf '[Service]\nMemoryMax=150M\nCPUQuota=50%%\nNice=10\nTasksMax=64\n' > $UNIT.service.d/limits.conf
  systemctl daemon-reload; systemctl start $N
  wait_up || { journalctl -u $N -n 20 --no-pager >&2; die "the server did not start. Run remove."; }
  NEW=$(mktemp); { cat $CF; printf '\n# BEGIN %s\n%s {\n\treverse_proxy 127.0.0.1:%s\n}\n# END %s\n' $N "$ADDR" $PORT $N; } > "$NEW"; swap_caddy "$NEW" "$WATCH"; rm -f "$NEW"
  for i in $(seq 45); do curl -sf -m 5 "https://$ADDR/v2/health" >/dev/null && break; [ "$i" = 45 ] && die "https://$ADDR does not answer yet (journalctl -u caddy says why). The other site is fine. Run remove, or wait and run check."; sleep 2; done
  say "running at https://$ADDR (made-up data only). Next: check"
  ;;
check)
  settings; NODE=$(node_bin); FAIL=0; ok() { if eval "$2"; then say "  ok    $1"; else say "  FAIL  $1"; FAIL=1; fi; }
  pid() { systemctl show -p MainPID --value $N; }
  count() { $NODE $APP/tools/try-shop.js --count 2>/dev/null; }
  $NODE $APP/tools/try-shop.js || FAIL=1
  ok "the program itself is not reachable from outside" "ss -Hltn 'sport = :$PORT' | awk '{print \$4}' | grep -qx '127.0.0.1:$PORT'"
  ok "its settings can be read by root only" "[ \"\$(stat -c '%a %U' $ENVF)\" = '600 root' ]"
  P=$(pid); ok "it cannot see any other program's folders" "[ \"\$(nsenter -t $P -m ls /opt /var/lib | grep -v '^$')\" = \"\$(printf '/opt:\n$N\n/var/lib:\n$N')\" ]"
  say "  most memory its program has used: $(awk '/^VmHWM/{print int($2/1024)}' /proc/$P/status) MB"
  B=$(count); [ "$P" -gt 1 ] && kill -KILL "$P"; sleep 4; ok "after a crash it comes back by itself, with all $B orders" "wait_up && [ \"\$(pid)\" != '$P' ] && [ \"\$(count)\" = '$B' ]"
  ok "the nightly copy works" "systemctl start $N-copy && ls -d $DATA/copies/shop-* >/dev/null"
  C=$(ls -d $DATA/copies/shop-* | tail -1); $NODE $APP/tools/try-shop.js >/dev/null || FAIL=1; M=$(count)
  systemctl stop $N; rm -rf $DATA/aside; mkdir $DATA/aside; mv $DATA/facts.db* $DATA/orders.json $DATA/aside/; cp $C/facts.db $C/orders.json $DATA/; chown $N:$N $DATA/facts.db $DATA/orders.json; systemctl start $N
  ok "a copy can be put back ($M orders went back to $B)" "wait_up && [ '$M' -gt '$B' ] && [ \"\$(count)\" = '$B' ]"
  ok "the other site still answers" "answers '$TRY_WATCH'"
  [ $FAIL = 0 ] && say "EVERYTHING PASSED" || { say "SOMETHING FAILED"; exit 1; }
  ;;
device)
  settings; $(node_bin) $APP/tools/add-device.js "${2:?give the device a name}"
  ;;
remove)
  if [ ! -e $ENVF ]; then   # start never got going: there is only the code
    if grep -q "^# BEGIN $N\$" $CF || [ -e $UNIT.service ] || [ -e $DATA ]; then die "part of a try is here but its settings file is gone: look at $CF, $UNIT.service and $DATA by hand"; fi
    cd /; rm -rf /opt/custompos-try; say "removed: only the code was here"; exit 0
  fi
  settings
  if grep -q "^# BEGIN $N\$" $CF; then NEW=$(mktemp); awk -v b="# BEGIN $N" -v e="# END $N" '$0==b{skip=1; held=0; next} $0==e{skip=0; next} skip{next} {if(held)print ""; held=0; if($0=="")held=1; else print} END{if(held)print ""}' $CF > "$NEW"; swap_caddy "$NEW" "$TRY_WATCH"; rm -f "$NEW"; fi
  systemctl stop $N $N-copy 2>/dev/null || true; rm -rf $UNIT.service $UNIT-copy.service $UNIT.service.d; systemctl daemon-reload; systemctl reset-failed $N 2>/dev/null || true
  rm -rf /var/lib/custompos-try /etc/custompos-try.env /etc/custompos-try-shop.html; userdel $N 2>/dev/null || true
  answers "$TRY_WATCH" && say "the other site still answers"
  cd /; rm -rf /opt/custompos-try; say "removed: nothing of the try is left on this machine"
  ;;
*) sed -n '2,14p' "$0"; exit 2;;
esac
