#!/bin/bash
# Rents one Google Colab machine that takes pictures from our queue, and gives it back.
#   tools/node/cloud/rent.sh up "T4 --high-mem" <programs> [port of the queue, 41890]
#   tools/node/cloud/rent.sh down
# Costs compute units until `down`. Needs `uv tool install google-colab-cli`, its sign-in, and the queue: pnpm queue.
set -e
here="$(cd "$(dirname "$0")/.." && pwd)" home="$HOME/.config/dreamlands" port=${4:-41890}
# A host without a desktop has no keyring; the token then lies in ~/.config/colab-cli.
export PYTHON_KEYRING_BACKEND=keyring.backends.fail.Keyring
mkdir -p "$home"
[ -e "$home/tunnel.pid" ] && kill -- "-$(cat "$home/tunnel.pid")" 2>/dev/null || true
case "$1" in
  up) ;;
  down) colab stop -s dream; colab usage; exit ;;
  *) sed -n 2,5p "$0"; exit 2 ;;
esac
[ -e "$home/colab_key" ] || ssh-keygen -q -t ed25519 -N '' -C dreamlands -f "$home/colab_key"
colab status -s dream >/dev/null 2>&1 || colab new -s dream --gpu $2
version=$(node -p "require('$here/../../package.json').devDependencies['playwright-core']")
colab upload -s dream "$here/cloud/setup.sh" /content/setup.sh
echo "!bash /content/setup.sh $version; nvidia-smi --query-gpu=name,memory.total --format=csv,noheader; nproc" | colab exec -s dream --timeout 400 | tail -3
for file in worker.ts cloud/start.sh; do colab upload -s dream "$here/$file" "/content/node/$(basename $file)"; done
tunnel() {
  while :; do
    ssh -N -i "$home/colab_key" -o IdentitiesOnly=yes -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR \
      -o ServerAliveInterval=20 -o ExitOnForwardFailure=yes -o "ProxyCommand=colab ssh --proxy-mode -s %h -i $home/colab_key" \
      -R "127.0.0.1:41890:127.0.0.1:$port" root@dream || true
    sleep 15
  done
}
export -f tunnel; export home port
setsid nohup bash -c 'echo $$ > "$home/tunnel.pid"; tunnel' > "$home/tunnel.log" 2>&1 < /dev/null &
sleep 8
echo "!bash /content/node/start.sh colab $3" | colab exec -s dream --timeout 60 | tail -"$3"
colab usage
