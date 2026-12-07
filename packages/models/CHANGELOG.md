# Changelog

### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/eslint-config bumped to 0.5.0

### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/eslint-config bumped to 0.6.1

### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/tsconfig-config bumped to 0.5.1

### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/eslint-config bumped to 0.7.0

### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/tsconfig-config bumped to 0.8.0

### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/prettier-config bumped to 0.9.0

## [0.64.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.63.1...@leather.io/models-v0.64.0) (2026-12-07)


### Features

* add primary testnet, remove sbtc testnet and legacy staking testnet ([#2834](https://github.com/leather-io/mono/issues/2834)) ([00d076f](https://github.com/leather-io/mono/commit/00d076fb00537cc2c9a4727f9feb8fb255c66a14))
* **extension:** show bns names as collectibles ([#2960](https://github.com/leather-io/mono/issues/2960)) ([0c7d271](https://github.com/leather-io/mono/commit/0c7d271923f202da30fc3a5d6ca16c0d860d0933))

## [0.63.1](https://github.com/leather-io/mono/compare/@leather.io/models-v0.63.0...@leather.io/models-v0.63.1) (2026-10-27)


### Bug Fixes

* body-parser and undici audit ([#2912](https://github.com/leather-io/mono/issues/2912)) ([2bee4e7](https://github.com/leather-io/mono/commit/2bee4e772dd95fff8406822a62225854fb708fbd))
* enforce runtime circular dependency detection ([#2852](https://github.com/leather-io/mono/issues/2852)) ([857e0f7](https://github.com/leather-io/mono/commit/857e0f79d75025cc0da9f31a78c875fa64ed5eba))

## [0.63.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.62.0...@leather.io/models-v0.63.0) (2026-09-29)


### Features

* add BNS testnet support ([#2733](https://github.com/leather-io/mono/issues/2733)) ([8f92aa3](https://github.com/leather-io/mono/commit/8f92aa3b6d0f87f765f7de98eeecfe24e2bd2939))
* allow custom fee for transaction proposal from multisig account ([#2773](https://github.com/leather-io/mono/issues/2773)) ([cc45d87](https://github.com/leather-io/mono/commit/cc45d8779c65c5333ba56bfe5cbf187df8b6c88a))
* **extension:** new swaps flow with sBTC bridging ([#2554](https://github.com/leather-io/mono/issues/2554)) ([65c8518](https://github.com/leather-io/mono/commit/65c85186c847b2e99fd062d00997c81932268bc5))


### Bug Fixes

* remove senseinode temporarily ([#2765](https://github.com/leather-io/mono/issues/2765)) ([6035d9b](https://github.com/leather-io/mono/commit/6035d9b5d68bcfd91959b671c6551b34c490ef4d))
* staking testnet network ([#2801](https://github.com/leather-io/mono/issues/2801)) ([20fe188](https://github.com/leather-io/mono/commit/20fe1889a867e9ecffb7c20ef7b5a2364e53b43b))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/prettier-config bumped to 0.9.1
    * @leather.io/tsconfig-config bumped to 0.11.2

## [0.62.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.61.1...@leather.io/models-v0.62.0) (2026-09-10)


### Features

* **services:** bitcoin staking balances and positions service ([#2714](https://github.com/leather-io/mono/issues/2714)) ([695400d](https://github.com/leather-io/mono/commit/695400d198c48641ec00395ffe33562cafd35f66))

## [0.61.1](https://github.com/leather-io/mono/compare/@leather.io/models-v0.61.0...@leather.io/models-v0.61.1) (2026-08-27)


### Bug Fixes

* add @stacks/connect ([#2580](https://github.com/leather-io/mono/issues/2580)) ([625b20b](https://github.com/leather-io/mono/commit/625b20b6a68ee0c1bba63e892b46b837561b71e9))

## [0.61.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.60.0...@leather.io/models-v0.61.0) (2026-08-18)


### Features

* **web:** show nonce on multisig transaction details ([#2635](https://github.com/leather-io/mono/issues/2635)) ([b482b2d](https://github.com/leather-io/mono/commit/b482b2db89de8218130ef26a3d5893e91f6a6dd9))


### Bug Fixes

* add private-1 network ([#2650](https://github.com/leather-io/mono/issues/2650)) ([32c5518](https://github.com/leather-io/mono/commit/32c5518aa8410cf03f55365c53c617171980b166))

## [0.60.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.59.0...@leather.io/models-v0.60.0) (2026-07-15)


### Features

* **services:** add signedByMe field to multisig tx summary ([#2496](https://github.com/leather-io/mono/issues/2496)) ([1a70094](https://github.com/leather-io/mono/commit/1a700948a3ad74b1b8c944a39268754c2006bf75))

## [0.59.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.58.0...@leather.io/models-v0.59.0) (2026-07-10)


### Features

* blockchain activity paging and view mapping ([#2473](https://github.com/leather-io/mono/issues/2473)) ([a279b9e](https://github.com/leather-io/mono/commit/a279b9eaaee43587bc7894b5b7288a748758c15c))
* build multisig transfer transactions ([#2418](https://github.com/leather-io/mono/issues/2418)) ([c72b145](https://github.com/leather-io/mono/commit/c72b1453cffbcbaa3d972823ce173bc10cb85731))
* multisig tx signing ([#2431](https://github.com/leather-io/mono/issues/2431)) ([1997d3d](https://github.com/leather-io/mono/commit/1997d3d8bb0314ef4fd4104fb3303a600a46b0e7))
* **web:** support custom private regtest network for multisig internal testing ([#2476](https://github.com/leather-io/mono/issues/2476)) ([143950b](https://github.com/leather-io/mono/commit/143950b3c49711ac643a3e04ae4b5bec6fa63572))

## [0.58.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.57.0...@leather.io/models-v0.58.0) (2026-06-23)


### Features

* multisig fixed address account ([#2415](https://github.com/leather-io/mono/issues/2415)) ([964ff42](https://github.com/leather-io/mono/commit/964ff421f0b83ca688859f9bae7d2863adc9c183))
* multisig service transactions ([#2404](https://github.com/leather-io/mono/issues/2404)) ([8c3a1d4](https://github.com/leather-io/mono/commit/8c3a1d41b09c1caf4f526ac9b567d479c1436c40))
* **services:** multisig service accounts ([#2383](https://github.com/leather-io/mono/issues/2383)) ([5a0513e](https://github.com/leather-io/mono/commit/5a0513e1c077a5b62ed49aff04d1e946c4d1ea22))
* **web:** multisig vaults UI (create, view, invites) ([#2385](https://github.com/leather-io/mono/issues/2385)) ([8d55381](https://github.com/leather-io/mono/commit/8d55381d7a0d90a2ab36f70f528b174ae79d251f))

## [0.57.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.56.1...@leather.io/models-v0.57.0) (2026-06-15)


### Features

* auth infrastructure ([#2368](https://github.com/leather-io/mono/issues/2368)) ([f3d4b3e](https://github.com/leather-io/mono/commit/f3d4b3e91e86f0d69606c21f67985b3eed762f1f))
* **services:** multisig service vaults ([#2378](https://github.com/leather-io/mono/issues/2378)) ([4351c6c](https://github.com/leather-io/mono/commit/4351c6c26b256fd4007d70020bc588bf109f7b89))

## [0.56.1](https://github.com/leather-io/mono/compare/@leather.io/models-v0.56.0...@leather.io/models-v0.56.1) (2026-06-01)


### Bug Fixes

* remove runes/ordinals pages from services/models ([#2358](https://github.com/leather-io/mono/issues/2358)) ([101bf28](https://github.com/leather-io/mono/commit/101bf2808285991f40d93e6eaad00f32c4435675))

## [0.56.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.55.0...@leather.io/models-v0.56.0) (2026-03-27)


### Features

* **extension:** fee service usage in extension ([f295794](https://github.com/leather-io/mono/commit/f29579434d4291805dc1010faeac863dcadaaf5f))

## [0.55.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.54.0...@leather.io/models-v0.55.0) (2026-03-05)


### Features

* **services:** activity v2 ([ae29c23](https://github.com/leather-io/mono/commit/ae29c23a6001bffc5ab81c89400e2d9768930478))
* **services:** integrate bitflow bff api ([8256079](https://github.com/leather-io/mono/commit/8256079c4b1c5760fbaa51f978cdabf8817a0e0a))

## [0.54.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.53.0...@leather.io/models-v0.54.0) (2026-03-02)


### Features

* **models,services:** unify SwapDex and YieldProvider into StacksProtocol model ([0d7f44c](https://github.com/leather-io/mono/commit/0d7f44cb2961c57aa0730066b39697e5ab7ca632))

## [0.53.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.52.0...@leather.io/models-v0.53.0) (2026-02-09)


### Features

* adds market stats and token analytics services ([b5c47ae](https://github.com/leather-io/mono/commit/b5c47ae2401e3e1431343a11cd8398e7a5c1bc6b))

## [0.52.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.51.0...@leather.io/models-v0.52.0) (2025-12-15)


### Features

* add withdrawal and fee logic to sbtc swap provider service ([3d277dd](https://github.com/leather-io/mono/commit/3d277dd8e1f56eae7772b4a042f66288b87101ba))

## [0.51.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.50.2...@leather.io/models-v0.51.0) (2025-12-09)


### Features

* **services:** add swap quote execution constraints ([4b01f74](https://github.com/leather-io/mono/commit/4b01f7407c3bfcec660a31ed7de91e97aa252fc0))

## [0.50.2](https://github.com/leather-io/mono/compare/@leather.io/models-v0.50.1...@leather.io/models-v0.50.2) (2025-12-08)


### Bug Fixes

* eslint ([46a0d36](https://github.com/leather-io/mono/commit/46a0d36c64e57f5d609738a56b6b0ae6cdb3a03c))

## [0.50.1](https://github.com/leather-io/mono/compare/@leather.io/models-v0.50.0...@leather.io/models-v0.50.1) (2025-12-02)


### Bug Fixes

* tsdown upgrade ([9bd347b](https://github.com/leather-io/mono/commit/9bd347b62e2deb9f7b65fa462b5fa281f4d106aa))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/tsconfig-config bumped to 0.11.1

## [0.50.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.49.0...@leather.io/models-v0.50.0) (2025-11-26)


### Features

* normalize swap amount and percentage formats ([d5f1075](https://github.com/leather-io/mono/commit/d5f1075e4bf47fc92719d9e7fc604ff21e0d290a))

## [0.49.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.48.0...@leather.io/models-v0.49.0) (2025-11-19)


### Features

* add alex swap provider ([152fd3a](https://github.com/leather-io/mono/commit/152fd3a6d015aace7bd682819a7d3d6112a64730))
* add descriptors to get addresses rpc ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* add portfolio table ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* portfolio activity ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* portfolio ui hover, borders, token count ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** add empty state ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** add hover events ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** add portfolio modal ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** add stacked bar chart ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** add stacks to portfolio list ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** add tooltip ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** adjust hover events ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** bitcoin balance for portfolio ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** breakdown by allocation ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** scaffold portfolio page ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** sip10 avatar icons web ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** sip10 balances and assets ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** stacks portfolio balance ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))


### Bug Fixes

* **mobile:** ensure translations updated ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **mobile:** name is now defined for all models used ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* resolve type issues by using activity model util ([2a9cf6a](https://github.com/leather-io/mono/commit/2a9cf6a2f6909b0bf01729e0c7124f53025df305))
* responsive portfolio ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** a few style fixes ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** add loading spinner to asset list ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** add loading state to bar ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** ensure stacks renders in list ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** improve hover events and styles ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** invisible hover overlay ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** layout as per designs ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** remove unused ui ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **web:** remove unused var ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))

## [0.48.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.47.0...@leather.io/models-v0.48.0) (2025-11-17)


### Features

* enhances yield model ([4833500](https://github.com/leather-io/mono/commit/48335001f0eae0eb79e1563d91ed568fff877d3a))

## [0.47.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.46.0...@leather.io/models-v0.47.0) (2025-11-14)


### Features

* add defi model types ([695f7e1](https://github.com/leather-io/mono/commit/695f7e1c394c26bd54dfd1d2afc851def35a56a5))
* **services:** further separate transaction fee quote types ([dcb9c8a](https://github.com/leather-io/mono/commit/dcb9c8ad72cd8f889a758ed66871e7cb2baf2416))

## [0.46.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.45.0...@leather.io/models-v0.46.0) (2025-10-31)


### Features

* add bitcoin transaction fees service ([cce337c](https://github.com/leather-io/mono/commit/cce337cd13979983f368eda7793d98160ba7adb5))
* add get-by-id to btc and stx transactions services ([3e1fa58](https://github.com/leather-io/mono/commit/3e1fa589fb72a6ed94d4ccb3f85ced47b5241aaf))
* add market history service, types, and API integration ([5a1f63d](https://github.com/leather-io/mono/commit/5a1f63d4d33c5b998c9d9a394f8dfe300df065b3))
* implement SIP-009 token details ([ab0e283](https://github.com/leather-io/mono/commit/ab0e2832c7626438501378247069d78c64207b52))
* implement stamp token details ([7aad1ff](https://github.com/leather-io/mono/commit/7aad1ff49cebfa7f1be96c96cbc45e00c079d32a))
* **mobile:** add bns token details ([3bda486](https://github.com/leather-io/mono/commit/3bda4862a7f550b1292ef517976d12e3c08bc405))
* stacks transaction fees service ([eb921e0](https://github.com/leather-io/mono/commit/eb921e029d51e423847398a5ba15a7529a73638c))


### Bug Fixes

* **mobile:** bugfix token routing,update CryptoAssetId to account for SIP-9 ([e8080fc](https://github.com/leather-io/mono/commit/e8080fc5cc705a3245109c3c33b2a9394696007a))

## [0.45.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.44.1...@leather.io/models-v0.45.0) (2025-10-16)


### Features

* add stamps service and integrate to collectibles on mobile ([2037431](https://github.com/leather-io/mono/commit/2037431540b0e7ddb4e144a192ac816941997653))

## [0.44.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.43.0...@leather.io/models-v0.44.0) (2025-10-10)


### Features

* **mobile:** filter out floor price ([dc88f69](https://github.com/leather-io/mono/commit/dc88f692410cac46e938564530accd15c8ad50fd))
* **mobile:** make ActionButtons dynamic, add isSwappableAsset type guard ([c4b32ed](https://github.com/leather-io/mono/commit/c4b32ede97cba32acd484982198fb442a092ec84))


### Bug Fixes

* **mobile:** encapsulate SIP9 provider data to keep the interface cleaner ([f7957c9](https://github.com/leather-io/mono/commit/f7957c9367e373c39c3cae3eccf00f224cf3f9bc))
* **mobile:** fix duplicate key error message ([c8404d8](https://github.com/leather-io/mono/commit/c8404d8c6265d8aa713d62bafd95d16b35ab7f43))

## [0.43.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.42.0...@leather.io/models-v0.43.0) (2025-09-30)


### Features

* **mobile:** add SIP9 content type handling + remove thumbnail generation ([8cf1964](https://github.com/leather-io/mono/commit/8cf196421728ebb86b2dadda796d81ace7a29073))

## [0.42.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.41.0...@leather.io/models-v0.42.0) (2025-09-26)


### Features

* create swap service ([168dcbf](https://github.com/leather-io/mono/commit/168dcbfde42ceda8ffd8982d1191d7ce6de70b2f))
* **mobile:** integrate gamma API ([c271a62](https://github.com/leather-io/mono/commit/c271a62111ab6a876bbfd3d1fb1dd59ece70d4f2))
* **models:** add user defined type guards for asset types ([353ea63](https://github.com/leather-io/mono/commit/353ea6386b5b458a6bd4a9d2db0ca5d0da30d6af))

## [0.41.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.40.0...@leather.io/models-v0.41.0) (2025-09-04)


### Features

* add bns types and app-layer service ([fb47a28](https://github.com/leather-io/mono/commit/fb47a2884eab5a6a20ecc089af8ef8b21ee16df5))

## [0.40.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.39.1...@leather.io/models-v0.40.0) (2025-08-26)


### Features

* add token id model and utils ([9f4e166](https://github.com/leather-io/mono/commit/9f4e166f1c66d4aa2a23d621fcfca86b07af68ce))

## [0.39.1](https://github.com/leather-io/mono/compare/@leather.io/models-v0.39.0...@leather.io/models-v0.39.1) (2025-08-14)


### Bug Fixes

* update zod patch version ([b552d57](https://github.com/leather-io/mono/commit/b552d57e3af68b941aeb9553d3b9c98d413a6644))

## [0.39.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.38.0...@leather.io/models-v0.39.0) (2025-07-28)


### Features

* enhance utxo model ([b23fdd5](https://github.com/leather-io/mono/commit/b23fdd5eef83c923ce36ef99a1164071e2b6f035))
* expo sdk 53 ([476c547](https://github.com/leather-io/mono/commit/476c5476b73b03d8e008d9ed04594aa53d7bd97e))
* support all currencies as market data base ([90f26c6](https://github.com/leather-io/mono/commit/90f26c60bdb36851180d707ad52e14002d8a9942))
* support btc in conversion unit ([3cf019a](https://github.com/leather-io/mono/commit/3cf019a17c4e6a9497cccbe646614fa2e8868c5e))


### Bug Fixes

* update release please manifest ([1fe588f](https://github.com/leather-io/mono/commit/1fe588faa6d18fdbd912030013e22a6264bfed19))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/prettier-config bumped to 0.8.1
    * @leather.io/tsconfig-config bumped to 0.11.0

## [0.36.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.35.0...@leather.io/models-v0.36.0) (2025-06-07)


### Features

* add pooling duration component ([9b09b26](https://github.com/leather-io/mono/commit/9b09b26defdcf5335eb8e1f10323e30498034ce7))
* collectibles service ([5a1cd63](https://github.com/leather-io/mono/commit/5a1cd635dca5c34cfa1baff4185296dcc440288a))
* enhance utxo model ([b23fdd5](https://github.com/leather-io/mono/commit/b23fdd5eef83c923ce36ef99a1164071e2b6f035))
* expo sdk 53 ([476c547](https://github.com/leather-io/mono/commit/476c5476b73b03d8e008d9ed04594aa53d7bd97e))
* stack in a pool form part 1 ([35e4ee9](https://github.com/leather-io/mono/commit/35e4ee939212196980e80c5f088f0a9cb48f3f32))
* support all currencies as market data base ([90f26c6](https://github.com/leather-io/mono/commit/90f26c60bdb36851180d707ad52e14002d8a9942))
* support btc in conversion unit ([3cf019a](https://github.com/leather-io/mono/commit/3cf019a17c4e6a9497cccbe646614fa2e8868c5e))

## [0.35.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.34.0...@leather.io/models-v0.35.0) (2025-06-06)


### Features

* support all currencies as market data base ([90f26c6](https://github.com/leather-io/mono/commit/90f26c60bdb36851180d707ad52e14002d8a9942))

## [0.34.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.33.0...@leather.io/models-v0.34.0) (2025-06-03)


### Features

* support btc in conversion unit ([3cf019a](https://github.com/leather-io/mono/commit/3cf019a17c4e6a9497cccbe646614fa2e8868c5e))

## [0.33.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.32.1...@leather.io/models-v0.33.0) (2025-05-30)


### Features

* enhance utxo model ([b23fdd5](https://github.com/leather-io/mono/commit/b23fdd5eef83c923ce36ef99a1164071e2b6f035))

## [0.32.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.31.0...@leather.io/models-v0.32.0) (2025-05-16)


### Features

* expo sdk 53 ([476c547](https://github.com/leather-io/mono/commit/476c5476b73b03d8e008d9ed04594aa53d7bd97e))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/tsconfig-config bumped to 0.7.0

## [0.31.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.30.0...@leather.io/models-v0.31.0) (2025-04-02)


### Features

* add pooling duration component ([9b09b26](https://github.com/leather-io/mono/commit/9b09b26defdcf5335eb8e1f10323e30498034ce7))
* stack in a pool form part 1 ([35e4ee9](https://github.com/leather-io/mono/commit/35e4ee939212196980e80c5f088f0a9cb48f3f32))

## [0.30.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.29.0...@leather.io/models-v0.30.0) (2025-03-17)


### Features

* collectibles service ([5a1cd63](https://github.com/leather-io/mono/commit/5a1cd635dca5c34cfa1baff4185296dcc440288a))

## [0.29.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.28.0...@leather.io/models-v0.29.0) (2025-03-11)


### Features

* activity service ([fc8364b](https://github.com/leather-io/mono/commit/fc8364bcfb90e582043df52e8adf7111343fc7db))

## [0.28.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.27.0...@leather.io/models-v0.28.0) (2025-03-04)


### Features

* add stacks transaction validation, ref LEA-1681 ([e752b45](https://github.com/leather-io/mono/commit/e752b4581b9c7250bb93f4f7155764dd205dbb0a))

## [0.27.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.26.3...@leather.io/models-v0.27.0) (2025-02-26)


### Features

* add compliance checks to mobile, ref LEA-1852 ([ac964e1](https://github.com/leather-io/mono/commit/ac964e1259837b2a9ac01b15736718bacf288f3f))

## [0.26.3](https://github.com/leather-io/mono/compare/@leather.io/models-v0.26.2...@leather.io/models-v0.26.3) (2025-02-25)


### Bug Fixes

* fix error asserting minimum spend amount ([2c3700f](https://github.com/leather-io/mono/commit/2c3700fd50ba4fa57d84d73f9de3598cfb0e28bc))

## [0.26.2](https://github.com/leather-io/mono/compare/@leather.io/models-v0.26.1...@leather.io/models-v0.26.2) (2025-02-21)


### Bug Fixes

* upgrade prettier ([5a1577c](https://github.com/leather-io/mono/commit/5a1577cc382b4399d427dbf049d1f1d08d984f33))
* upgrade typescript ([14b91ee](https://github.com/leather-io/mono/commit/14b91ee484d89d25399af7b3e9144e1b4e6a48a7))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/prettier-config bumped to 0.6.1
    * @leather.io/tsconfig-config bumped to 0.6.1

## [0.26.1](https://github.com/leather-io/mono/compare/@leather.io/models-v0.26.0...@leather.io/models-v0.26.1) (2025-02-21)


### Bug Fixes

* update sbtc bitcoin url ([57de284](https://github.com/leather-io/mono/commit/57de284dc9fbc29f8efc1cb4892639fe442d5eee))

## [0.26.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.25.1...@leather.io/models-v0.26.0) (2025-02-17)


### Features

* connect leather api client to backend ([bf94c84](https://github.com/leather-io/mono/commit/bf94c848c465f5f146fdc5508f14bb033b9dc829))

## [0.25.1](https://github.com/leather-io/mono/compare/@leather.io/models-v0.25.0...@leather.io/models-v0.25.1) (2025-02-03)


### Bug Fixes

* **rpc:** favour zod types only ([1994cc4](https://github.com/leather-io/mono/commit/1994cc487a1e3ddabfbf932bb3e6052fc66cba25))

## [0.25.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.24.3...@leather.io/models-v0.25.0) (2025-01-15)


### Features

* utxos service ([1216c4b](https://github.com/leather-io/mono/commit/1216c4bfd34bb50bac4287320a51005215c3dea4))

## [0.24.3](https://github.com/leather-io/mono/compare/@leather.io/models-v0.24.2...@leather.io/models-v0.24.3) (2025-01-07)


### Bug Fixes

* address all occurrences triggering no-unused-vars ([6708dea](https://github.com/leather-io/mono/commit/6708deaf298fa4203dbfc7304bd75d0faa7a64b5))

## [0.24.2](https://github.com/leather-io/mono/compare/@leather.io/models-v0.24.1...@leather.io/models-v0.24.2) (2024-12-19)


### Bug Fixes

* add src20 image types, ref leather-io/mono[#724](https://github.com/leather-io/mono/issues/724) ([7404ae6](https://github.com/leather-io/mono/commit/7404ae643d0495703e9b1699e302a968a4afeee0))

## [0.24.1](https://github.com/leather-io/mono/compare/@leather.io/models-v0.24.0...@leather.io/models-v0.24.1) (2024-12-13)


### Bug Fixes

* testnet ordering ([c98c69f](https://github.com/leather-io/mono/commit/c98c69f0db00449232adcb2775ebb4a3d7c7fbc4))

## [0.24.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.23.0...@leather.io/models-v0.24.0) (2024-12-03)


### Features

* balances service ([85e13f0](https://github.com/leather-io/mono/commit/85e13f052142d9a26aed3a84c22c36207efa91de))

## [0.23.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.22.0...@leather.io/models-v0.23.0) (2024-11-29)


### Features

* migrate bitcoin generate txs, closes LEA-1735 ([44fd6cf](https://github.com/leather-io/mono/commit/44fd6cfd29a2016b38d96b4e80e377ae7eae81df))

## [0.22.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.21.0...@leather.io/models-v0.22.0) (2024-11-25)


### Features

* migrate stacks generate txs, closes LEA-1732 ([95a00fd](https://github.com/leather-io/mono/commit/95a00fd0a9f54718146a08a4fe50c92455e86961))

## [0.21.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.20.0...@leather.io/models-v0.21.0) (2024-11-21)


### Features

* add stx transfer fees default values ([262efd1](https://github.com/leather-io/mono/commit/262efd1f0d1f0c4b450bf3dd3f998f7598e2c337))

## [0.20.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.19.1...@leather.io/models-v0.20.0) (2024-11-20)


### Features

* **models:** sbtc testnet network ([1be2972](https://github.com/leather-io/mono/commit/1be29726360bf0e9a7477fa96c1c3947f39f1d62))

## [0.19.1](https://github.com/leather-io/mono/compare/@leather.io/models-v0.19.0...@leather.io/models-v0.19.1) (2024-11-15)


### Bug Fixes

* incorrect port on sbtc dev env mempool.space instance ([9c24dfb](https://github.com/leather-io/mono/commit/9c24dfb62e62b40e9e7baa47907f09dedeb06005))

## [0.19.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.18.3...@leather.io/models-v0.19.0) (2024-11-06)


### Features

* market data service ([58fc169](https://github.com/leather-io/mono/commit/58fc169aafdbb65b519c3e10db71034e1470bc59))

## [0.18.3](https://github.com/leather-io/mono/compare/@leather.io/models-v0.18.2...@leather.io/models-v0.18.3) (2024-10-30)


### Bug Fixes

* **query:** gcTime using too big of a number for javascript ([b7975f9](https://github.com/leather-io/mono/commit/b7975f9a4acf4b5898e92247c170b664c796d3c7))

## [0.18.2](https://github.com/leather-io/mono/compare/@leather.io/models-v0.18.1...@leather.io/models-v0.18.2) (2024-10-18)


### Bug Fixes

* **models:** testnet4 schema updates ([e607680](https://github.com/leather-io/mono/commit/e60768079308999182b8d14a542ea8e2e206a0a2))

## [0.18.1](https://github.com/leather-io/mono/compare/@leather.io/models-v0.18.0...@leather.io/models-v0.18.1) (2024-10-17)


### Bug Fixes

* issue with testnet4 config ([59eba3c](https://github.com/leather-io/mono/commit/59eba3cde52c4793b670ff016b43b0b41522ed12))

## [0.18.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.17.0...@leather.io/models-v0.18.0) (2024-10-17)


### Features

* add testnet4 config, ref LEA-1406 ([208bd97](https://github.com/leather-io/mono/commit/208bd976e98a4b1b3f13587b799d5f4b48451a32))

## [0.17.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.16.0...@leather.io/models-v0.17.0) (2024-09-27)


### Features

* settings notifications, closes leather-io/issues[#195](https://github.com/leather-io/mono/issues/195) ([498a1db](https://github.com/leather-io/mono/commit/498a1dbfeb48bf65e2c415b5acb96c91b1f5675c))

## [0.16.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.15.0...@leather.io/models-v0.16.0) (2024-09-24)


### Features

* settings security, closes leather-io/issues[#304](https://github.com/leather-io/mono/issues/304) ([936fa26](https://github.com/leather-io/mono/commit/936fa2674ad1ae4342ec7aa70290005867816b6b))

## [0.15.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.14.0...@leather.io/models-v0.15.0) (2024-09-20)


### Features

* settings account identifier, closes leather-io/issues[#205](https://github.com/leather-io/mono/issues/205) ([711c5a9](https://github.com/leather-io/mono/commit/711c5a96beff24130d82c733ebd8a111861c2efa))

## [0.14.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.13.0...@leather.io/models-v0.14.0) (2024-09-17)


### Features

* settings bitcoin unit, closes leather-io/issues[#201](https://github.com/leather-io/mono/issues/201) ([bfe44f9](https://github.com/leather-io/mono/commit/bfe44f92ed31e342a69b63a3d20a7ef07fb5cb75))
* settings conversion unit, closes leather-io/issues[#200](https://github.com/leather-io/mono/issues/200) ([676683a](https://github.com/leather-io/mono/commit/676683a1a074f5ff2bd4b4f656ffb7c9c50d8a3f))

## [0.13.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.12.1...@leather.io/models-v0.13.0) (2024-08-23)


### Features

* add hiro extended url ([fd2eaab](https://github.com/leather-io/mono/commit/fd2eaab07ccdba682b10ef7cd3c5ebd9722bf1e9))

## [0.12.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.11.1...@leather.io/models-v0.12.0) (2024-08-15)


### Features

* upgrade pkgs ([c091981](https://github.com/leather-io/mono/commit/c09198150ed429989d920d6350ad43d0ff4cfe5c))


### Bug Fixes

* husky for commitlint only ([ce93a4b](https://github.com/leather-io/mono/commit/ce93a4bc95fbb5128288558ffbeebfccfded38ef))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/prettier-config bumped to 0.6.0
    * @leather.io/tsconfig-config bumped to 0.6.0

## [0.11.1](https://github.com/leather-io/mono/compare/@leather.io/models-v0.11.0...@leather.io/models-v0.11.1) (2024-08-14)


### Bug Fixes

* improve watch mode ([38e257c](https://github.com/leather-io/mono/commit/38e257c31384ba96b521164891c65016baa12a19))

## [0.11.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.10.2...@leather.io/models-v0.11.0) (2024-07-31)


### Features

* add network config schema ([bc6030e](https://github.com/leather-io/mono/commit/bc6030e19d1873436b89943283246dfb4ad3470a))
* implement mempool api, closes leather-io/issues[#215](https://github.com/leather-io/mono/issues/215) ([51b462b](https://github.com/leather-io/mono/commit/51b462b1c7e374e94d0b0af4a72a37645904951f))

## [0.10.0](https://github.com/leather-io/mono/compare/@leather.io/models-v0.9.0...@leather.io/models-v0.10.0) (2024-06-21)


### Features

* add decoded auth request model ([d8b06c0](https://github.com/leather-io/mono/commit/d8b06c0a1512bd977b3f78039e2c72855f895c43))
* add stacks queries ([ba0ab05](https://github.com/leather-io/mono/commit/ba0ab053cf99c4fa5875079e956cdf7f58deb810))
* add stacks tx and status model ([974aa25](https://github.com/leather-io/mono/commit/974aa2587b25e913421e01f89ada8313255ade09))
* add turborepo + watch dev mode ([d415d79](https://github.com/leather-io/mono/commit/d415d79394488c0cb74765d367b3af8db1d24772))
* bootstrap release-please ([76b995a](https://github.com/leather-io/mono/commit/76b995a37ecfda0aa006b90ab21cadc57dae8e80))
* move basic bitcoin queries from extension ([7ce5efe](https://github.com/leather-io/mono/commit/7ce5efe5e7383f2245ff3ec90ac429ba898a1410))
* move basics from extension ([eee8003](https://github.com/leather-io/mono/commit/eee80037a7e0eada5b3c013a74882ca88d1a3cd3))
* prepare monorepo packages for extension development ([4fb2dbc](https://github.com/leather-io/mono/commit/4fb2dbc786987d50800cb80329c5986a51bec4c2))
* update bitcoin inscription queries ([d4dc8d9](https://github.com/leather-io/mono/commit/d4dc8d9ea05b746663a859d59949cf1e42789d50))


### Bug Fixes

* [@leather-wallet](https://github.com/leather-wallet) sorting in prettier ([a44b063](https://github.com/leather-io/mono/commit/a44b0631b745c0ca4abe4d36eb5dfc34a33afce8))
* add contract address to sip10 asset info ([28012c7](https://github.com/leather-io/mono/commit/28012c761766d455cdb157ece54e3a19e20fb458))
* add contract asset name to model ([cef956e](https://github.com/leather-io/mono/commit/cef956e7690a915ce702dca7d42823d6d1c69f8e))
* apply queries updates from extension ([c71aa0f](https://github.com/leather-io/mono/commit/c71aa0fba9768a86bfc014c1765a86277d3bac89))
* apply recent query updates ([892351a](https://github.com/leather-io/mono/commit/892351a71a83ec70d5fcc683113f6590fa63fa66))
* bundle packages so that those work in node envs too ([02b6347](https://github.com/leather-io/mono/commit/02b63476e4ea4a519718b31bcc1aeb53aae263f0))
* model enum declaration ([910f98d](https://github.com/leather-io/mono/commit/910f98dc9a0ea85be347b5d4595b582b4cb786d1))
* react.JSX deprecated ([845efe1](https://github.com/leather-io/mono/commit/845efe1cfaf36e83fef5202b2d86aa03dbe0a70a))
* stacks contract id on asset info ([29d2b6b](https://github.com/leather-io/mono/commit/29d2b6bbdb3530acb4dbd2ba30c86542acd6e66c))
* syncpack ([8dcee26](https://github.com/leather-io/mono/commit/8dcee260c8cb7b81028ff8ae70341f88db5d256e))
* **tokens:** bundle pkg ([75c05e1](https://github.com/leather-io/mono/commit/75c05e1a7ebc4e8fa93254f3cb7e73ba760f76bb))
* update asset model naming ([9f1c87e](https://github.com/leather-io/mono/commit/9f1c87e54d57353b1400ff4565139b8b7cbf001f))
* update asset models based on discussion ([2bd453e](https://github.com/leather-io/mono/commit/2bd453ece14942d0e00e5f0f09620935390c42c6))
* update inscription model and update inscription queries ([657f923](https://github.com/leather-io/mono/commit/657f9238cb2512f345af732cb5e34dd69e674e9f))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/eslint-config bumped to 0.6.0
    * @leather.io/prettier-config bumped to 0.5.0
    * @leather.io/tsconfig-config bumped to 0.5.0

## [0.9.0](https://github.com/leather-io/mono/compare/models-v0.8.0...models-v0.9.0) (2024-06-20)


### Features

* add decoded auth request model ([d8b06c0](https://github.com/leather-io/mono/commit/d8b06c0a1512bd977b3f78039e2c72855f895c43))

## [0.8.0](https://github.com/leather-io/mono/compare/models-v0.7.0...models-v0.8.0) (2024-06-07)


### Features

* add stacks tx and status model ([974aa25](https://github.com/leather-io/mono/commit/974aa2587b25e913421e01f89ada8313255ade09))

## [0.7.0](https://github.com/leather-io/mono/compare/models-v0.6.8...models-v0.7.0) (2024-06-07)


### Features

* add stacks queries ([ba0ab05](https://github.com/leather-io/mono/commit/ba0ab053cf99c4fa5875079e956cdf7f58deb810))

## [0.6.7](https://github.com/leather-io/mono/compare/models-v0.6.6...models-v0.6.7) (2024-06-05)


### Bug Fixes

* [@leather.io](https://github.com/leather-io) sorting in prettier ([a44b063](https://github.com/leather-io/mono/commit/a44b0631b745c0ca4abe4d36eb5dfc34a33afce8))
* react.JSX deprecated ([845efe1](https://github.com/leather-io/mono/commit/845efe1cfaf36e83fef5202b2d86aa03dbe0a70a))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/prettier-config bumped to 0.4.1

## [0.6.6](https://github.com/leather-io/mono/compare/models-v0.6.5...models-v0.6.6) (2024-05-30)


### Bug Fixes

* syncpack ([8dcee26](https://github.com/leather-io/mono/commit/8dcee260c8cb7b81028ff8ae70341f88db5d256e))

## [0.6.5](https://github.com/leather-io/mono/compare/models-v0.6.4...models-v0.6.5) (2024-05-23)


### Bug Fixes

* apply recent query updates ([892351a](https://github.com/leather-io/mono/commit/892351a71a83ec70d5fcc683113f6590fa63fa66))

## [0.6.4](https://github.com/leather-io/mono/compare/models-v0.6.3...models-v0.6.4) (2024-05-22)


### Bug Fixes

* update asset models based on discussion ([2bd453e](https://github.com/leather-io/mono/commit/2bd453ece14942d0e00e5f0f09620935390c42c6))

## [0.6.3](https://github.com/leather-io/mono/compare/models-v0.6.2...models-v0.6.3) (2024-05-22)


### Bug Fixes

* add contract asset name to model ([cef956e](https://github.com/leather-io/mono/commit/cef956e7690a915ce702dca7d42823d6d1c69f8e))

## [0.6.2](https://github.com/leather-io/mono/compare/models-v0.6.1...models-v0.6.2) (2024-05-22)


### Bug Fixes

* add contract address to sip10 asset info ([28012c7](https://github.com/leather-io/mono/commit/28012c761766d455cdb157ece54e3a19e20fb458))

## [0.6.1](https://github.com/leather-io/mono/compare/models-v0.6.0...models-v0.6.1) (2024-05-20)


### Bug Fixes

* bundle packages so that those work in node envs too ([02b6347](https://github.com/leather-io/mono/commit/02b63476e4ea4a519718b31bcc1aeb53aae263f0))

## [0.6.0](https://github.com/leather-io/mono/compare/models-v0.5.1...models-v0.6.0) (2024-05-17)


### Features

* add turborepo + watch dev mode ([d415d79](https://github.com/leather-io/mono/commit/d415d79394488c0cb74765d367b3af8db1d24772))
* bootstrap release-please ([76b995a](https://github.com/leather-io/mono/commit/76b995a37ecfda0aa006b90ab21cadc57dae8e80))
* move basic bitcoin queries from extension ([7ce5efe](https://github.com/leather-io/mono/commit/7ce5efe5e7383f2245ff3ec90ac429ba898a1410))
* move basics from extension ([eee8003](https://github.com/leather-io/mono/commit/eee80037a7e0eada5b3c013a74882ca88d1a3cd3))
* prepare monorepo packages for extension development ([4fb2dbc](https://github.com/leather-io/mono/commit/4fb2dbc786987d50800cb80329c5986a51bec4c2))
* update bitcoin inscription queries ([d4dc8d9](https://github.com/leather-io/mono/commit/d4dc8d9ea05b746663a859d59949cf1e42789d50))


### Bug Fixes

* apply queries updates from extension ([c71aa0f](https://github.com/leather-io/mono/commit/c71aa0fba9768a86bfc014c1765a86277d3bac89))
* model enum declaration ([910f98d](https://github.com/leather-io/mono/commit/910f98dc9a0ea85be347b5d4595b582b4cb786d1))
* stacks contract id on asset info ([29d2b6b](https://github.com/leather-io/mono/commit/29d2b6bbdb3530acb4dbd2ba30c86542acd6e66c))
* **tokens:** bundle pkg ([75c05e1](https://github.com/leather-io/mono/commit/75c05e1a7ebc4e8fa93254f3cb7e73ba760f76bb))
* update asset model naming ([9f1c87e](https://github.com/leather-io/mono/commit/9f1c87e54d57353b1400ff4565139b8b7cbf001f))
* update inscription model and update inscription queries ([657f923](https://github.com/leather-io/mono/commit/657f9238cb2512f345af732cb5e34dd69e674e9f))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/eslint-config bumped to 0.4.0
    * @leather.io/prettier-config bumped to 0.4.0
    * @leather.io/tsconfig-config bumped to 0.4.0

## [0.5.0](https://github.com/leather-io/mono/compare/models-v0.4.6...models-v0.5.0) (2024-05-17)


### Features

* add turborepo + watch dev mode ([d415d79](https://github.com/leather-io/mono/commit/d415d79394488c0cb74765d367b3af8db1d24772))
* bootstrap release-please ([76b995a](https://github.com/leather-io/mono/commit/76b995a37ecfda0aa006b90ab21cadc57dae8e80))
* move basic bitcoin queries from extension ([7ce5efe](https://github.com/leather-io/mono/commit/7ce5efe5e7383f2245ff3ec90ac429ba898a1410))
* move basics from extension ([eee8003](https://github.com/leather-io/mono/commit/eee80037a7e0eada5b3c013a74882ca88d1a3cd3))
* prepare monorepo packages for extension development ([4fb2dbc](https://github.com/leather-io/mono/commit/4fb2dbc786987d50800cb80329c5986a51bec4c2))
* update bitcoin inscription queries ([d4dc8d9](https://github.com/leather-io/mono/commit/d4dc8d9ea05b746663a859d59949cf1e42789d50))


### Bug Fixes

* apply queries updates from extension ([c71aa0f](https://github.com/leather-io/mono/commit/c71aa0fba9768a86bfc014c1765a86277d3bac89))
* model enum declaration ([910f98d](https://github.com/leather-io/mono/commit/910f98dc9a0ea85be347b5d4595b582b4cb786d1))
* stacks contract id on asset info ([29d2b6b](https://github.com/leather-io/mono/commit/29d2b6bbdb3530acb4dbd2ba30c86542acd6e66c))
* **tokens:** bundle pkg ([75c05e1](https://github.com/leather-io/mono/commit/75c05e1a7ebc4e8fa93254f3cb7e73ba760f76bb))
* update asset model naming ([9f1c87e](https://github.com/leather-io/mono/commit/9f1c87e54d57353b1400ff4565139b8b7cbf001f))
* update inscription model and update inscription queries ([657f923](https://github.com/leather-io/mono/commit/657f9238cb2512f345af732cb5e34dd69e674e9f))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @leather.io/eslint-config bumped to 0.3.0
    * @leather.io/prettier-config bumped to 0.3.0
    * @leather.io/tsconfig-config bumped to 0.3.0

## [0.4.5](https://github.com/leather-io/mono/compare/models-v0.4.4...models-v0.4.5) (2024-05-15)


### Bug Fixes

* apply queries updates from extension ([c71aa0f](https://github.com/leather-io/mono/commit/c71aa0fba9768a86bfc014c1765a86277d3bac89))

## [0.4.4](https://github.com/leather-io/mono/compare/models-v0.4.3...models-v0.4.4) (2024-05-14)


### Bug Fixes

* update asset model naming ([9f1c87e](https://github.com/leather-io/mono/commit/9f1c87e54d57353b1400ff4565139b8b7cbf001f))

## [0.4.3](https://github.com/leather-io/mono/compare/models-v0.4.2...models-v0.4.3) (2024-05-10)


### Bug Fixes

* stacks contract id on asset info ([29d2b6b](https://github.com/leather-io/mono/commit/29d2b6bbdb3530acb4dbd2ba30c86542acd6e66c))

## [0.4.2](https://github.com/leather-io/mono/compare/models-v0.4.1...models-v0.4.2) (2024-05-10)


### Bug Fixes

* update inscription model and update inscription queries ([657f923](https://github.com/leather-io/mono/commit/657f9238cb2512f345af732cb5e34dd69e674e9f))

## [0.4.1](https://github.com/leather-io/mono/compare/models-v0.4.0...models-v0.4.1) (2024-05-08)


### Bug Fixes

* model enum declaration ([910f98d](https://github.com/leather-io/mono/commit/910f98dc9a0ea85be347b5d4595b582b4cb786d1))

## [0.4.0](https://github.com/leather-io/mono/compare/models-v0.3.0...models-v0.4.0) (2024-05-08)


### Features

* update bitcoin inscription queries ([d4dc8d9](https://github.com/leather-io/mono/commit/d4dc8d9ea05b746663a859d59949cf1e42789d50))

## [0.3.0](https://github.com/leather-io/mono/compare/models-v0.2.0...models-v0.3.0) (2024-05-07)


### Features

* prepare monorepo packages for extension development ([4fb2dbc](https://github.com/leather-io/mono/commit/4fb2dbc786987d50800cb80329c5986a51bec4c2))

## [0.2.0](https://github.com/leather-io/mono/compare/models-v0.1.0...models-v0.2.0) (2024-04-23)

### Features

- add turborepo + watch dev mode ([d415d79](https://github.com/leather-io/mono/commit/d415d79394488c0cb74765d367b3af8db1d24772))
- bootstrap release-please ([76b995a](https://github.com/leather-io/mono/commit/76b995a37ecfda0aa006b90ab21cadc57dae8e80))
- move basic bitcoin queries from extension ([7ce5efe](https://github.com/leather-io/mono/commit/7ce5efe5e7383f2245ff3ec90ac429ba898a1410))
- move basics from extension ([eee8003](https://github.com/leather-io/mono/commit/eee80037a7e0eada5b3c013a74882ca88d1a3cd3))

### Bug Fixes

- **tokens:** bundle pkg ([75c05e1](https://github.com/leather-io/mono/commit/75c05e1a7ebc4e8fa93254f3cb7e73ba760f76bb))

## [0.1.0](https://github.com/leather-io/mono/compare/models-v0.0.2...models-v0.1.0) (2024-04-23)

### Features

- add turborepo + watch dev mode ([d415d79](https://github.com/leather-io/mono/commit/d415d79394488c0cb74765d367b3af8db1d24772))
- move basic bitcoin queries from extension ([7ce5efe](https://github.com/leather-io/mono/commit/7ce5efe5e7383f2245ff3ec90ac429ba898a1410))
- move basics from extension ([eee8003](https://github.com/leather-io/mono/commit/eee80037a7e0eada5b3c013a74882ca88d1a3cd3))

### Bug Fixes

- **tokens:** bundle pkg ([75c05e1](https://github.com/leather-io/mono/commit/75c05e1a7ebc4e8fa93254f3cb7e73ba760f76bb))
