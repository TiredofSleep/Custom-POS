#!/usr/bin/env bash
# The auction house's own server: the same set-up as the restaurant's, with the auction's page (docs/AUCTION-HOUSE.md). Every word after it works the same way:
#   bash deploy/server/auction.sh look
#   bash deploy/server/auction.sh rented sale.example.com America/Chicago
#   bash deploy/server/auction.sh device "Front desk"
CUSTOMPOS_KIND=auction exec bash "$(dirname "$0")/restaurant.sh" "$@"
