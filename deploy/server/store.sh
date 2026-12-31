#!/usr/bin/env bash
# The store's own server: the same set-up as the restaurant's, with the store's pages (docs/ONLINE-STORE.md). Every word after it works the same way:
#   bash deploy/server/store.sh look
#   bash deploy/server/store.sh rented shop.example.com America/Chicago
#   bash deploy/server/store.sh device "Counter"
CUSTOMPOS_KIND=store exec bash "$(dirname "$0")/restaurant.sh" "$@"
