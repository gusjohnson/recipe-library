#!/bin/zsh
export NVM_DIR="$HOME/.nvm"
source "$NVM_DIR/nvm.sh"
nvm use 20

cd "$(dirname "$0")"
npm run dev &

until curl -s http://localhost:3000 > /dev/null; do
  sleep 0.5
done
open http://localhost:3000

wait
