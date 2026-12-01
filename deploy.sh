#!/bin/sh
# www.aitronservice.com routes "/" to the hosting folder /site, not the hosting root (that is the web app).
# 网页版另有一份在 /site/app（由 clientApp 的 scripts/deploy-web.mjs 上传），这里只能增量上传，不要改成同步删除。
set -e
cd "$(dirname "$0")"
git pull --ff-only
tmp=$(mktemp -d)
cp index.html logo.png gongan.png "$tmp/"
cp -R legal assets "$tmp/"
npx --yes -p @cloudbase/cli tcb hosting deploy "$tmp" site -e cheee-1-d7gy44h8zd718a657
rm -rf "$tmp"
