# Run a validator

Validators produce blocks, vote in Kiln consensus and earn fees and staking rewards. This guide gets a validator running on **testnet**. Run on testnet for at least two weeks before joining mainnet; the mainnet delegation program requires it.

> [!IMPORTANT]
> Running a validator is an ongoing commitment. You'll need to apply software updates within 48 hours of a release and keep at least 98% uptime to stay in the delegation program.

## 1. Prepare the server

Check the [hardware requirements](hardware.md). Then, on a fresh Ubuntu 24.04 server:

```bash
sudo adduser --disabled-password --gecos "" kovra
sudo apt update && sudo apt install -y curl jq chrony
```

Tune the kernel for high network throughput:

```bash
sudo tee /etc/sysctl.d/21-kovra-validator.conf > /dev/null <<'EOF'
net.core.rmem_default = 134217728
net.core.rmem_max = 134217728
net.core.wmem_default = 134217728
net.core.wmem_max = 134217728
vm.max_map_count = 1000000
fs.nr_open = 1000000
EOF
sudo sysctl --system
```

Open ports 8000 to 8020 (UDP and TCP) inbound, and port 22 for SSH from your own IP only.

## 2. Install the software

As the `kovra` user:

```bash
curl -sSfL https://release.kovra.network/install | sh -s -- v1.4.2
export PATH="$HOME/.kovra/bin:$PATH"
kovra-validator --version
```

## 3. Create keys

```bash
kovra-keygen new -o ~/validator-keypair.json      # identity
kovra-keygen new -o ~/vote-account-keypair.json   # vote account address
kovra-keygen bls new -o ~/bls-keypair.json        # Kiln finality votes
```

Create the **withdraw authority** on a different machine, ideally a hardware wallet, and copy only its public key to the server.

## 4. Fund and create the vote account

```bash
kovra config set --url testnet --keypair ~/validator-keypair.json
kovra airdrop 5
kovra create-vote-account ~/vote-account-keypair.json ~/validator-keypair.json <WITHDRAW_AUTHORITY_PUBKEY> \
  --bls-keypair ~/bls-keypair.json --commission 5
```

## 5. Start the validator

Create `~/start-validator.sh`:

```bash title="start-validator.sh"
#!/usr/bin/env bash
exec kovra-validator \
  --identity ~/validator-keypair.json \
  --vote-account ~/vote-account-keypair.json \
  --bls-keypair ~/bls-keypair.json \
  --entrypoint entrypoint.testnet.kovra.network:8001 \
  --entrypoint entrypoint2.testnet.kovra.network:8001 \
  --known-validator KvTsT1aVa1idatorQ8vR2tYwP9xZb4cN7mH5jL6eF1aD \
  --expected-genesis-hash KvTe5tGk3sQ8vR2tYwP9xZb4cN7mH5jL6eF1aD3u2rLm \
  --ledger /mnt/ledger \
  --accounts /mnt/accounts \
  --dynamic-port-range 8000-8020 \
  --rpc-port 8899 \
  --private-rpc \
  --limit-ledger-size \
  --log ~/validator.log
```

Run it as a systemd service so it restarts automatically:

```ini title="/etc/systemd/system/kovra-validator.service"
[Unit]
Description=Kovra validator
After=network-online.target

[Service]
User=kovra
LimitNOFILE=1000000
ExecStart=/home/kovra/start-validator.sh
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now kovra-validator
```

## 6. Check it's working

```bash
kovra-validator --ledger /mnt/ledger monitor
kovra catchup ~/validator-keypair.json
kovra validators | grep $(kovra-keygen pubkey ~/validator-keypair.json)
```

Catching up from a snapshot usually takes 15 to 30 minutes. Once caught up, your validator appears in `kovra validators` and starts voting.

## 7. Apply to the delegation program

After two weeks of healthy testnet operation, apply at `https://kovra.network/validators/apply` with your testnet identity. The program delegates stake from the 6% validator allocation to independent operators who meet uptime, version and geographic diversity criteria.

## Keeping up to date

```bash
kovra-install init v1.4.3
kovra-validator --ledger /mnt/ledger exit --max-delinquent-stake 5   # waits for a safe moment
```

systemd restarts it on the new version. Subscribe to release announcements by watching the [GitHub repository](https://github.com/Khushalseth / kovra_labs) releases.
