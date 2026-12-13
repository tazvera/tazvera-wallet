# Chain adapters and token support: plan

Status: plan only. No code changes in this document. Each phase below is a separate PR.

## Goal
Any token on any supported chain can be held, received and sent in the wallet. Support grows in phases, but the structure is the same for every chain from the start.

## Where things are today
- **EVM (Ethereum, BNB, Base, and the other EVM networks in `networks.js`)**: a user can add any ERC-20 by address (`app/tokens/add-token.js`). Sending uses the generic ERC-20 `transfer` (`app/js/10-send.js`).
- **Solana**: sending SPL tokens works, but only for mints in `app/solana/tokens.json`. There is no way to add a mint by address yet.
- **Bitcoin**: not supported. BTC only appears as a price.
- Chain logic is spread across `10-send.js`, `features/solana.js`, `wallet.js` and `networks.js`.

## Adapter interface
One adapter per chain family. Each adapter implements the same functions:

- `addressFor(seedOrAccount)`: the receive address for the wallet.
- `balances(address)`: native coin and held tokens.
- `tokenInfo(chainId, tokenId)`: read symbol, name and decimals from the chain. `tokenId` is the contract address or mint.
- `buildSend({from, to, token, amount})`: an unsigned transaction and a fee estimate.
- `sign(tx, keyMaterial)`: signs with the wallet key.
- `broadcast(signedTx)`: sends it and returns the hash.
- `explorerUrl(hash)`.

Planned adapters:
1. `EvmAdapter` (exists in parts, to be gathered behind the interface)
2. `SolanaAdapter`
3. `BitcoinAdapter` (needs a library and a data service, see decisions)
4. `TronAdapter` (Tron is not EVM; it needs its own address format and transaction format)

## Token identity and trust
- A token is identified by chain plus contract address or mint. Never by symbol.
- Each token has a `source`: `verified-list`, `user-added`, or `chain-read`.
- `verified` is shown only for `verified-list` entries that have proof (a logo from a trusted repo and a matching CMC or chain id). Everything else shows the "not verified" warning.
- Names and symbols from user-added tokens are shown as the chain reports them, with the address next to them.

## Storage
- Custom tokens are saved per chain key (`customTokens` keyed by chain), so one chain's data does not touch another's.
- Schema version is stored with the list, so a later change can migrate it.

## Phases
1. **Plan (this PR)**: this document. Nothing else changes.
2. **EVM behind the interface**: move the existing EVM send and balance code behind `EvmAdapter`. No behaviour change. Tests must pass as before.
3. **EVM any token**: any ERC-20 on every EVM network can be added and sent, with the source and warning rules above.
4. **Solana any mint**: add a mint by address, read its decimals and metadata, send with the existing SPL path.
5. **Bitcoin**: BIP84 address from the same seed, balance and history from a data service, UTXO selection and fee, signing and broadcast.
6. **Tron**: address format, TRC-20 transfers, energy and bandwidth fees.

## Safety rules that apply to every phase
- PIN, auto-lock and keystore encryption are not changed.
- No new package without the owner's approval.
- No host is added to the app's network list without the owner's approval.
- Tokens are matched by address, never by symbol.
- A token that cannot be read on chain is not added.

## Decisions needed before phase 5
- Approve one Bitcoin library (new package).
- Choose the data services for Bitcoin, Solana token metadata and Tron, and allow their hosts.
