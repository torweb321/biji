#!/usr/bin/env bash
set -euo pipefail

echo "=== Hidden Notebook — Cloudflare Dashboard Setup ==="
echo ""
echo "This script installs deps and pushes to GitHub."
echo "Cloudflare Pages + KV setup is done via Dashboard."
echo ""

# 1. Install dependencies
echo "[1/3] Installing dependencies..."
npm install

# 2. Set git remote if not already set
echo ""
echo "[2/3] Checking git remote..."
if ! git remote get-url origin &>/dev/null; then
  git remote add origin https://github.com/torweb321/biji.git
  echo "  -> Added remote origin"
fi

# 3. Push to GitHub
echo ""
echo "[3/3] Pushing to GitHub..."
git add -A
git commit -m "Initial commit: hidden notebook" || true
git push -u origin main

echo ""
echo "=== Done! ==="
echo ""
echo "Now go to https://dash.cloudflare.com and do the following:"
echo ""
echo "1. Create a KV namespace:"
echo "   Workers & Pages > KV > Create namespace"
echo "   Name it: NOTEBOOK_KV"
echo "   Copy the ID"
echo ""
echo "2. Create a Pages project:"
echo "   Workers & Pages > Pages > Connect to Git"
echo "   Select torweb321/biji"
echo "   Build settings: Framework = None, Build output = public"
echo "   Deploy"
echo ""
echo "3. Set KV binding:"
echo "   Pages > hidden-notebook > Settings > Functions > KV namespace bindings"
echo "   Variable name: NOTEBOOK_KV"
echo "   KV namespace: select NOTEBOOK_KV"
echo "   Save"
echo ""
echo "4. Set password:"
echo "   Pages > hidden-notebook > Settings > Environment variables > Production"
echo "   Add variable: NOTEBOOK_PASSWORD"
echo "   (value = your secret passcode)"
echo "   Check 'Encrypt' > Save"
echo ""
echo "5. Redeploy:"
echo "   Pages > hidden-notebook > Deployments > trigger latest deployment"
echo ""
echo "Then visit your Pages URL and double-click 'Journal' in the nav!"
