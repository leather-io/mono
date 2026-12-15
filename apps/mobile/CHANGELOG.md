# Changelog

## Unpublished

### Features

* **cms:** add fully CMS-driven learn sections ([dc0ed7a](https://github.com/leather-io/mono/commit/dc0ed7a350d2f4be1f88c9e117531eea00257110))
* **extension:** first token ([a945df1](https://github.com/leather-io/mono/commit/a945df1e5bef1f884d3a1c670f7f5485376d6d2b))
* **services:** integrate bitflow bff api ([8256079](https://github.com/leather-io/mono/commit/8256079c4b1c5760fbaa51f978cdabf8817a0e0a))
* **extension:** overhaul collectibles tab with new UI and empty states ([73e6231](https://github.com/leather-io/mono/commit/73e623133b5786621a06b83bf099a68f5e3889ef))
* **extension:** implement taproot sends ([c4bfa96](https://github.com/leather-io/mono/commit/c4bfa960658d29bb0427f756725e87bdf77fd7b7))
* **extension:** trending tokens ([f3ec298](https://github.com/leather-io/mono/commit/f3ec29826661db843dd2dc3e4b57e0acc9dcdbcb))
* **mobile:** trending tokens ([d321fc5](https://github.com/leather-io/mono/commit/d321fc529f0802f06fa6c2d68ad48606dcba88bc))
* **mobile:** get your first nft section ([f5ceaeb](https://github.com/leather-io/mono/commit/f5ceaeb4eba70b150e27ce8be969502afca16b25))
* **mobile:** learn section ([a56cb7f](https://github.com/leather-io/mono/commit/a56cb7fedda2c395f2a3c7e2a63fa32819fab740))

### Bug Fixes

* dep audit ([f0f69d3](https://github.com/leather-io/mono/commit/f0f69d3b726fc8637ba9b7b69b7bcbf3bb78d244))
* **mobile:** display of taproot sends ([741d133](https://github.com/leather-io/mono/commit/741d1330ccced495da361c93dac0c93c34b5abc9))
* playwright tests ([eaf96c9](https://github.com/leather-io/mono/commit/eaf96c9400431c7fbd539b8e5cd7abc86c327f5b))
* wallet deletion ([58d7e29](https://github.com/leather-io/mono/commit/58d7e2998587aa5a499e9e4410599d03856a89a8))
* axios cve ([b145cd5](https://github.com/leather-io/mono/commit/b145cd5fd055201b18304b5e2b92635d56086915))
* **mobile:** help header ([764af25](https://github.com/leather-io/mono/commit/764af257655ecb585d6805c5350c3d5fffe7a56a))

## [2.119.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.118.0...@leather.io/mobile-v2.119.0) (2026-12-11)


### Features

* **ui:** add shared approval building blocks ([#3108](https://github.com/leather-io/mono/issues/3108)) ([742f871](https://github.com/leather-io/mono/commit/742f87175e903cc6675c3742a39e2816e5fbeb7f))


### Bug Fixes

* **mobile:** enable dependency-cruiser checks for mobile ([#2857](https://github.com/leather-io/mono/issues/2857)) ([b956a37](https://github.com/leather-io/mono/commit/b956a37093c1fd1c122f2c8100139ff54ce48e4f))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.42.4
    * @leather.io/features bumped to 1.9.1
    * @leather.io/queries bumped to 0.20.0
    * @leather.io/services bumped to 1.69.0
    * @leather.io/ui bumped to 1.122.0

## [2.118.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.117.0...@leather.io/mobile-v2.118.0) (2026-12-07)


### Features

* add primary testnet, remove sbtc testnet and legacy staking testnet ([#2834](https://github.com/leather-io/mono/issues/2834)) ([00d076f](https://github.com/leather-io/mono/commit/00d076fb00537cc2c9a4727f9feb8fb255c66a14))
* expo 58 ([#3005](https://github.com/leather-io/mono/issues/3005)) ([cd4deb5](https://github.com/leather-io/mono/commit/cd4deb57218a6564f3bde86e71b69371514154e4))
* **features:** sign Onramper widget URLs with Signature V2 through the Leather API ([#2988](https://github.com/leather-io/mono/issues/2988)) ([d020648](https://github.com/leather-io/mono/commit/d020648ee557c541a770803f3340a7022388b36b))


### Bug Fixes

* **ci:** run the mobile cocoapods check through bundler ([#2993](https://github.com/leather-io/mono/issues/2993)) ([4f6dd55](https://github.com/leather-io/mono/commit/4f6dd55aeaad7783c74a14803e1880d44117a7ed))
* **mobile:** keep input sheets above the keyboard ([#3064](https://github.com/leather-io/mono/issues/3064)) ([f10c518](https://github.com/leather-io/mono/commit/f10c518d92dae8169051f9dfbbefb6baa3eceb2f))
* **mobile:** keep the recipient input and show an activity error when activity fails to load ([#3046](https://github.com/leather-io/mono/issues/3046)) ([b577683](https://github.com/leather-io/mono/commit/b5776833316d85f36eea49b55b39cfdb665551dc))
* **mobile:** return output descriptors from getAddresses ([#3066](https://github.com/leather-io/mono/issues/3066)) ([d3c3c56](https://github.com/leather-io/mono/commit/d3c3c56a825b522a4f7008ed06bb288ff6bf8c7c))
* **mobile:** use nonce labels on the approver nonce sheet and adopt Leather numpad ([#3061](https://github.com/leather-io/mono/issues/3061)) ([457ef20](https://github.com/leather-io/mono/commit/457ef201781c8477129326342709146b8df72881))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.27.1
    * @leather.io/bitcoin bumped to 0.42.3
    * @leather.io/cms bumped to 1.8.0
    * @leather.io/constants bumped to 0.42.0
    * @leather.io/crypto bumped to 1.13.13
    * @leather.io/features bumped to 1.9.0
    * @leather.io/models bumped to 0.64.0
    * @leather.io/provider bumped to 1.7.8
    * @leather.io/queries bumped to 0.19.0
    * @leather.io/rpc bumped to 2.25.6
    * @leather.io/services bumped to 1.68.0
    * @leather.io/stacks bumped to 1.23.0
    * @leather.io/ui bumped to 1.121.0
    * @leather.io/utils bumped to 0.56.0

## [2.117.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.116.0...@leather.io/mobile-v2.117.0) (2026-11-19)


### Features

* **mobile:** token presets and a hidden tokens pill under the list ([#2859](https://github.com/leather-io/mono/issues/2859)) ([9e71d62](https://github.com/leather-io/mono/commit/9e71d6218aca02385ab98330c9ff90c8e85bd2fe))


### Bug Fixes

* bitcoinjs-lib audit ([#2959](https://github.com/leather-io/mono/issues/2959)) ([47f9582](https://github.com/leather-io/mono/commit/47f95825a09be6f4ae695e0a2c62bf3268febb30))
* dependency audit ([#2936](https://github.com/leather-io/mono/issues/2936)) ([cb2ca06](https://github.com/leather-io/mono/commit/cb2ca069eed6769542512e87cfd273b562acf890))
* **mobile:** keep approvers usable when fee requests fail ([#2932](https://github.com/leather-io/mono/issues/2932)) ([1e05e52](https://github.com/leather-io/mono/commit/1e05e52d5cd8a8ccfad9d56b5ae86de9f7baf631))
* spell Planbetter's name as the pool writes it ([#2981](https://github.com/leather-io/mono/issues/2981)) ([7566651](https://github.com/leather-io/mono/commit/75666511936b3e11c111b0dae6e03066f796a129))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.27.0
    * @leather.io/bitcoin bumped to 0.42.2
    * @leather.io/cms bumped to 1.7.0
    * @leather.io/constants bumped to 0.41.1
    * @leather.io/crypto bumped to 1.13.12
    * @leather.io/features bumped to 1.8.7
    * @leather.io/provider bumped to 1.7.7
    * @leather.io/queries bumped to 0.18.0
    * @leather.io/rpc bumped to 2.25.5
    * @leather.io/services bumped to 1.67.0
    * @leather.io/stacks bumped to 1.22.10
    * @leather.io/ui bumped to 1.120.0
    * @leather.io/utils bumped to 0.55.1

## [2.116.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.115.2...@leather.io/mobile-v2.116.0) (2026-10-27)


### Features

* **mobile:** bring token management on par with the extension ([#2826](https://github.com/leather-io/mono/issues/2826)) ([3d7cffc](https://github.com/leather-io/mono/commit/3d7cffce70e4f3f2489e758ae9192a9d1c9de11c))
* pin sBTC and USDCx after BTC and STX in token lists ([#2858](https://github.com/leather-io/mono/issues/2858)) ([12d4c39](https://github.com/leather-io/mono/commit/12d4c398445f690c714d16e4198b8a4ec47f9566))
* **tokens:** add ink.text-secondary and use it for decision-critical copy ([#2853](https://github.com/leather-io/mono/issues/2853)) ([9b5ff8f](https://github.com/leather-io/mono/commit/9b5ff8fafad7c678cca5d7e25ef15115ea186fac))


### Bug Fixes

* body-parser and undici audit ([#2912](https://github.com/leather-io/mono/issues/2912)) ([2bee4e7](https://github.com/leather-io/mono/commit/2bee4e772dd95fff8406822a62225854fb708fbd))
* **mobile:** return sponsored contract calls to the app without error ([#2811](https://github.com/leather-io/mono/issues/2811)) ([0012105](https://github.com/leather-io/mono/commit/00121054e400c7de2302e205fbc30f14965cbce7))
* **mobile:** show ft post conditions without metadata ([#2847](https://github.com/leather-io/mono/issues/2847)) ([4af9c00](https://github.com/leather-io/mono/commit/4af9c00a217fa89c8ac9f43fdbd6f123c43f598b))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.26.1
    * @leather.io/bitcoin bumped to 0.42.1
    * @leather.io/cms bumped to 1.6.4
    * @leather.io/constants bumped to 0.41.0
    * @leather.io/crypto bumped to 1.13.11
    * @leather.io/features bumped to 1.8.6
    * @leather.io/models bumped to 0.63.1
    * @leather.io/provider bumped to 1.7.6
    * @leather.io/queries bumped to 0.17.3
    * @leather.io/query bumped to 2.52.2
    * @leather.io/rpc bumped to 2.25.4
    * @leather.io/services bumped to 1.66.3
    * @leather.io/stacks bumped to 1.22.9
    * @leather.io/ui bumped to 1.119.4
    * @leather.io/utils bumped to 0.55.0

## [2.115.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.115.1...@leather.io/mobile-v2.115.2) (2026-10-06)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.42.0
    * @leather.io/features bumped to 1.8.5
    * @leather.io/queries bumped to 0.17.2
    * @leather.io/services bumped to 1.66.2
    * @leather.io/ui bumped to 1.119.3

## [2.115.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.115.0...@leather.io/mobile-v2.115.1) (2026-10-01)


### Bug Fixes

* axios audit ([#2815](https://github.com/leather-io/mono/issues/2815)) ([480ceda](https://github.com/leather-io/mono/commit/480ceda66cf6537701f7c3571a1fb6c08fc5f127))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/features bumped to 1.8.4
    * @leather.io/queries bumped to 0.17.1
    * @leather.io/query bumped to 2.52.1
    * @leather.io/services bumped to 1.66.1
    * @leather.io/ui bumped to 1.119.2

## [2.115.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.114.2...@leather.io/mobile-v2.115.0) (2026-09-29)


### Features

* **extension:** new swaps flow with sBTC bridging ([#2554](https://github.com/leather-io/mono/issues/2554)) ([65c8518](https://github.com/leather-io/mono/commit/65c85186c847b2e99fd062d00997c81932268bc5))


### Bug Fixes

* remove senseinode temporarily ([#2765](https://github.com/leather-io/mono/issues/2765)) ([6035d9b](https://github.com/leather-io/mono/commit/6035d9b5d68bcfd91959b671c6551b34c490ef4d))
* update supportedMethods docs urls and add stx methods ([#2795](https://github.com/leather-io/mono/issues/2795)) ([ae34f69](https://github.com/leather-io/mono/commit/ae34f694fe0d373fcf96fc0e9c157e5ff93a9417))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.26.0
    * @leather.io/bitcoin bumped to 0.41.0
    * @leather.io/cms bumped to 1.6.3
    * @leather.io/constants bumped to 0.40.0
    * @leather.io/crypto bumped to 1.13.10
    * @leather.io/features bumped to 1.8.3
    * @leather.io/models bumped to 0.63.0
    * @leather.io/provider bumped to 1.7.5
    * @leather.io/queries bumped to 0.17.0
    * @leather.io/query bumped to 2.52.0
    * @leather.io/rpc bumped to 2.25.3
    * @leather.io/services bumped to 1.66.0
    * @leather.io/stacks bumped to 1.22.8
    * @leather.io/ui bumped to 1.119.1
    * @leather.io/utils bumped to 0.54.0
  * devDependencies
    * @leather.io/prettier-config bumped to 0.9.1
    * @leather.io/test-config bumped to 0.1.4

## [2.114.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.114.1...@leather.io/mobile-v2.114.2) (2026-09-14)


### Bug Fixes

* **web:** unblock footer links under the connect overlay and retire Advanced Earn ([#2731](https://github.com/leather-io/mono/issues/2731)) ([7c4ac69](https://github.com/leather-io/mono/commit/7c4ac6979a7f9f656bc7caf709fd61c521f504b8))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.40.2
    * @leather.io/constants bumped to 0.39.4
    * @leather.io/crypto bumped to 1.13.9
    * @leather.io/features bumped to 1.8.2
    * @leather.io/provider bumped to 1.7.4
    * @leather.io/queries bumped to 0.16.1
    * @leather.io/query bumped to 2.51.9
    * @leather.io/rpc bumped to 2.25.2
    * @leather.io/services bumped to 1.65.1
    * @leather.io/stacks bumped to 1.22.7
    * @leather.io/ui bumped to 1.119.0
    * @leather.io/utils bumped to 0.53.1

## [2.114.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.114.0...@leather.io/mobile-v2.114.1) (2026-09-10)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.25.1
    * @leather.io/bitcoin bumped to 0.40.1
    * @leather.io/cms bumped to 1.6.2
    * @leather.io/constants bumped to 0.39.3
    * @leather.io/crypto bumped to 1.13.8
    * @leather.io/features bumped to 1.8.1
    * @leather.io/models bumped to 0.62.0
    * @leather.io/provider bumped to 1.7.3
    * @leather.io/queries bumped to 0.16.0
    * @leather.io/query bumped to 2.51.8
    * @leather.io/rpc bumped to 2.25.1
    * @leather.io/services bumped to 1.65.0
    * @leather.io/stacks bumped to 1.22.6
    * @leather.io/ui bumped to 1.118.0
    * @leather.io/utils bumped to 0.53.0

## [2.114.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.113.0...@leather.io/mobile-v2.114.0) (2026-08-27)


### Features

* update sendTransfer params ([#2634](https://github.com/leather-io/mono/issues/2634)) ([344da46](https://github.com/leather-io/mono/commit/344da46f4608c9e431522e99e5326af916deb499))


### Bug Fixes

* route bitflow readonly calls through hiro ([#2683](https://github.com/leather-io/mono/issues/2683)) ([9659a2f](https://github.com/leather-io/mono/commit/9659a2f1469e7e6d27428959e2d84264a23d7372))
* update ledger dependencies ([#2661](https://github.com/leather-io/mono/issues/2661)) ([7ef2061](https://github.com/leather-io/mono/commit/7ef20613d3a4858da6f6102bb586bbb370201e4b))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.25.0
    * @leather.io/bitcoin bumped to 0.40.0
    * @leather.io/constants bumped to 0.39.2
    * @leather.io/crypto bumped to 1.13.7
    * @leather.io/features bumped to 1.8.0
    * @leather.io/models bumped to 0.61.1
    * @leather.io/provider bumped to 1.7.2
    * @leather.io/queries bumped to 0.15.4
    * @leather.io/query bumped to 2.51.7
    * @leather.io/rpc bumped to 2.25.0
    * @leather.io/services bumped to 1.64.1
    * @leather.io/stacks bumped to 1.22.5
    * @leather.io/ui bumped to 1.117.0
    * @leather.io/utils bumped to 0.52.7

## [2.113.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.112.5...@leather.io/mobile-v2.113.0) (2026-08-18)


### Features

* **services:** replace chainalysis with leather api compliance endpoint ([#2606](https://github.com/leather-io/mono/issues/2606)) ([ac3a931](https://github.com/leather-io/mono/commit/ac3a931ed2dec18d52dd3832450fb59f4dc5282d))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.24.0
    * @leather.io/bitcoin bumped to 0.39.6
    * @leather.io/constants bumped to 0.39.1
    * @leather.io/crypto bumped to 1.13.6
    * @leather.io/features bumped to 1.7.2
    * @leather.io/models bumped to 0.61.0
    * @leather.io/provider bumped to 1.7.1
    * @leather.io/queries bumped to 0.15.3
    * @leather.io/query bumped to 2.51.6
    * @leather.io/rpc bumped to 2.24.5
    * @leather.io/services bumped to 1.64.0
    * @leather.io/stacks bumped to 1.22.4
    * @leather.io/ui bumped to 1.116.2
    * @leather.io/utils bumped to 0.52.6

## [2.112.5](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.112.4...@leather.io/mobile-v2.112.5) (2026-08-10)


### Bug Fixes

* mobile-stale-passphrase ([#2614](https://github.com/leather-io/mono/issues/2614)) ([5d42c21](https://github.com/leather-io/mono/commit/5d42c210335038b3d99567282b2ac403d9d5fd1d))
* origin-principal-post-condition ([#2617](https://github.com/leather-io/mono/issues/2617)) ([c339004](https://github.com/leather-io/mono/commit/c339004db150a797ae4411ac3d4c85d17c303e95))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.23.0
    * @leather.io/bitcoin bumped to 0.39.5
    * @leather.io/constants bumped to 0.39.0
    * @leather.io/crypto bumped to 1.13.5
    * @leather.io/features bumped to 1.7.1
    * @leather.io/provider bumped to 1.7.0
    * @leather.io/queries bumped to 0.15.2
    * @leather.io/query bumped to 2.51.5
    * @leather.io/rpc bumped to 2.24.4
    * @leather.io/services bumped to 1.63.1
    * @leather.io/stacks bumped to 1.22.3
    * @leather.io/ui bumped to 1.116.1
    * @leather.io/utils bumped to 0.52.5

## [2.112.4](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.112.3...@leather.io/mobile-v2.112.4) (2026-08-05)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.22.0
    * @leather.io/bitcoin bumped to 0.39.4
    * @leather.io/constants bumped to 0.38.0
    * @leather.io/crypto bumped to 1.13.4
    * @leather.io/features bumped to 1.7.0
    * @leather.io/provider bumped to 1.6.33
    * @leather.io/queries bumped to 0.15.1
    * @leather.io/query bumped to 2.51.4
    * @leather.io/rpc bumped to 2.24.3
    * @leather.io/services bumped to 1.63.0
    * @leather.io/stacks bumped to 1.22.2
    * @leather.io/ui bumped to 1.116.0
    * @leather.io/utils bumped to 0.52.4

## [2.112.3](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.112.2...@leather.io/mobile-v2.112.3) (2026-07-23)


### Bug Fixes

* audit issues ([#2536](https://github.com/leather-io/mono/issues/2536)) ([812123e](https://github.com/leather-io/mono/commit/812123ef33b712cb3ef380e21525c8fb67cf1928))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.39.3
    * @leather.io/constants bumped to 0.37.2
    * @leather.io/crypto bumped to 1.13.3
    * @leather.io/features bumped to 1.6.0
    * @leather.io/provider bumped to 1.6.32
    * @leather.io/queries bumped to 0.15.0
    * @leather.io/query bumped to 2.51.3
    * @leather.io/rpc bumped to 2.24.2
    * @leather.io/services bumped to 1.62.0
    * @leather.io/stacks bumped to 1.22.1
    * @leather.io/ui bumped to 1.115.0
    * @leather.io/utils bumped to 0.52.3

## [2.112.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.112.1...@leather.io/mobile-v2.112.2) (2026-07-20)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/features bumped to 1.5.3
    * @leather.io/queries bumped to 0.14.1
    * @leather.io/services bumped to 1.61.0
    * @leather.io/ui bumped to 1.114.3

## [2.112.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.112.0...@leather.io/mobile-v2.112.1) (2026-07-15)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.39.2
    * @leather.io/features bumped to 1.5.2
    * @leather.io/provider bumped to 1.6.31
    * @leather.io/queries bumped to 0.14.0
    * @leather.io/query bumped to 2.51.2
    * @leather.io/rpc bumped to 2.24.1
    * @leather.io/services bumped to 1.60.1
    * @leather.io/stacks bumped to 1.22.0
    * @leather.io/ui bumped to 1.114.2

## [2.112.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.111.0...@leather.io/mobile-v2.112.0) (2026-07-15)


### Features

* **extension:** add wallet fingerprint to getAddresses ([#2499](https://github.com/leather-io/mono/issues/2499)) ([8e13787](https://github.com/leather-io/mono/commit/8e13787b37de92b334ea98dbb371ac03c622848f))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.21.1
    * @leather.io/bitcoin bumped to 0.39.1
    * @leather.io/constants bumped to 0.37.1
    * @leather.io/crypto bumped to 1.13.2
    * @leather.io/features bumped to 1.5.1
    * @leather.io/models bumped to 0.60.0
    * @leather.io/provider bumped to 1.6.30
    * @leather.io/queries bumped to 0.13.0
    * @leather.io/query bumped to 2.51.1
    * @leather.io/rpc bumped to 2.24.0
    * @leather.io/services bumped to 1.60.0
    * @leather.io/stacks bumped to 1.21.1
    * @leather.io/ui bumped to 1.114.1
    * @leather.io/utils bumped to 0.52.2

## [2.111.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.110.0...@leather.io/mobile-v2.111.0) (2026-07-10)


### Features

* add new postconditions ([#2422](https://github.com/leather-io/mono/issues/2422)) ([2416d06](https://github.com/leather-io/mono/commit/2416d0668a194e0de7ede0c724238b92cb361e81))
* migrate compliance check call to new service ([#2484](https://github.com/leather-io/mono/issues/2484)) ([b410f39](https://github.com/leather-io/mono/commit/b410f39a9f3e490dd35bded04d73bdf8f4bb3533))
* policy accounts ([#2438](https://github.com/leather-io/mono/issues/2438)) ([08d3861](https://github.com/leather-io/mono/commit/08d3861dfd5cced3ae2cd23b547007b84a83a5b9))


### Bug Fixes

* **mobile:** decimals on btc and stx in rpc calls ([#2480](https://github.com/leather-io/mono/issues/2480)) ([a63c0c3](https://github.com/leather-io/mono/commit/a63c0c3d3e795fef816dbe4f278319e21584f692))
* **mobile:** signPsbt issues ([#2478](https://github.com/leather-io/mono/issues/2478)) ([bfdeb52](https://github.com/leather-io/mono/commit/bfdeb52641b522ecc537e1d853d35102b4645e0f))
* subframe rpc misattribution ([#2479](https://github.com/leather-io/mono/issues/2479)) ([823b58b](https://github.com/leather-io/mono/commit/823b58b8033580a53e3239a1e578628f70deef2d))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.21.0
    * @leather.io/bitcoin bumped to 0.39.0
    * @leather.io/constants bumped to 0.37.0
    * @leather.io/crypto bumped to 1.13.1
    * @leather.io/features bumped to 1.5.0
    * @leather.io/models bumped to 0.59.0
    * @leather.io/provider bumped to 1.6.29
    * @leather.io/queries bumped to 0.12.0
    * @leather.io/query bumped to 2.51.0
    * @leather.io/rpc bumped to 2.23.0
    * @leather.io/services bumped to 1.59.0
    * @leather.io/stacks bumped to 1.21.0
    * @leather.io/ui bumped to 1.114.0
    * @leather.io/utils bumped to 0.52.1

## [2.110.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.109.0...@leather.io/mobile-v2.110.0) (2026-06-23)


### Features

* multisig fixed address account ([#2415](https://github.com/leather-io/mono/issues/2415)) ([964ff42](https://github.com/leather-io/mono/commit/964ff421f0b83ca688859f9bae7d2863adc9c183))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.20.3
    * @leather.io/bitcoin bumped to 0.38.1
    * @leather.io/constants bumped to 0.36.2
    * @leather.io/crypto bumped to 1.13.0
    * @leather.io/features bumped to 1.4.7
    * @leather.io/models bumped to 0.58.0
    * @leather.io/provider bumped to 1.6.28
    * @leather.io/queries bumped to 0.11.0
    * @leather.io/query bumped to 2.50.0
    * @leather.io/rpc bumped to 2.22.3
    * @leather.io/services bumped to 1.58.0
    * @leather.io/stacks bumped to 1.20.3
    * @leather.io/ui bumped to 1.113.0
    * @leather.io/utils bumped to 0.52.0

## [2.109.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.108.0...@leather.io/mobile-v2.109.0) (2026-06-15)


### Features

* **web:** Leather Multisig UI (initial import, behind multisigEnabled flag) ([#2365](https://github.com/leather-io/mono/issues/2365)) ([872827d](https://github.com/leather-io/mono/commit/872827d28f3f848595958f197df22df6b580dd81))


### Bug Fixes

* networks bug ([#2379](https://github.com/leather-io/mono/issues/2379)) ([01d0c87](https://github.com/leather-io/mono/commit/01d0c87860b18ff5952cac03a12f42f8f9b9165a))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.20.2
    * @leather.io/bitcoin bumped to 0.38.0
    * @leather.io/constants bumped to 0.36.1
    * @leather.io/crypto bumped to 1.12.24
    * @leather.io/features bumped to 1.4.6
    * @leather.io/models bumped to 0.57.0
    * @leather.io/provider bumped to 1.6.27
    * @leather.io/queries bumped to 0.10.2
    * @leather.io/query bumped to 2.49.1
    * @leather.io/rpc bumped to 2.22.2
    * @leather.io/services bumped to 1.57.0
    * @leather.io/stacks bumped to 1.20.2
    * @leather.io/ui bumped to 1.112.0
    * @leather.io/utils bumped to 0.51.5

## [2.108.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.107.0...@leather.io/mobile-v2.108.0) (2026-06-01)


### Features

* **mobile:** remove runes/ordinals ([#2347](https://github.com/leather-io/mono/issues/2347)) ([1f8437b](https://github.com/leather-io/mono/commit/1f8437b44f2bb26f047c5fc0a679d92ee7ebebb8))


### Bug Fixes

* audit axios ([#2362](https://github.com/leather-io/mono/issues/2362)) ([83e1848](https://github.com/leather-io/mono/commit/83e1848b6fe5f4ac3d4478090277b3bf032d055b))
* **mobile:** remove deep linking ([#2349](https://github.com/leather-io/mono/issues/2349)) ([6d8d5f5](https://github.com/leather-io/mono/commit/6d8d5f5b0e92323ce36ce0cf32bd8d867ad290d4))
* remove runes/ordinals pages from queries ([#2352](https://github.com/leather-io/mono/issues/2352)) ([22578a1](https://github.com/leather-io/mono/commit/22578a14ef855040b549e8ec2d39c5f23de3806b))
* remove runes/ordinals pages from services/models ([#2358](https://github.com/leather-io/mono/issues/2358)) ([101bf28](https://github.com/leather-io/mono/commit/101bf2808285991f40d93e6eaad00f32c4435675))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.20.1
    * @leather.io/bitcoin bumped to 0.37.7
    * @leather.io/cms bumped to 1.6.1
    * @leather.io/constants bumped to 0.36.0
    * @leather.io/crypto bumped to 1.12.23
    * @leather.io/features bumped to 1.4.5
    * @leather.io/models bumped to 0.56.1
    * @leather.io/provider bumped to 1.6.26
    * @leather.io/queries bumped to 0.10.1
    * @leather.io/query bumped to 2.49.0
    * @leather.io/rpc bumped to 2.22.1
    * @leather.io/services bumped to 1.56.0
    * @leather.io/stacks bumped to 1.20.1
    * @leather.io/ui bumped to 1.111.6
    * @leather.io/utils bumped to 0.51.4

## [2.107.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.106.0...@leather.io/mobile-v2.107.0) (2026-05-12)


### Features

* **extension:** support originator post-condition mode ([#2324](https://github.com/leather-io/mono/issues/2324)) ([6e7d3e1](https://github.com/leather-io/mono/commit/6e7d3e11b5d18a576c72fe4886f5ead6376d9d16))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.37.6
    * @leather.io/features bumped to 1.4.4
    * @leather.io/provider bumped to 1.6.25
    * @leather.io/queries bumped to 0.10.0
    * @leather.io/query bumped to 2.48.0
    * @leather.io/rpc bumped to 2.22.0
    * @leather.io/services bumped to 1.55.0
    * @leather.io/stacks bumped to 1.20.0
    * @leather.io/ui bumped to 1.111.5

## [2.106.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.105.0...@leather.io/mobile-v2.106.0) (2026-05-06)


### Features

* **mobile:** ordinals feature flag ([#2320](https://github.com/leather-io/mono/issues/2320)) ([0dc1bc3](https://github.com/leather-io/mono/commit/0dc1bc3d970ae1db80624585f5a4c58a9b0aff5d))

## [2.105.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.104.6...@leather.io/mobile-v2.105.0) (2026-05-05)


### Features

* migrate off eas ([#2306](https://github.com/leather-io/mono/issues/2306)) ([66751ab](https://github.com/leather-io/mono/commit/66751ab5bea4504021927313185d67848516897a))


### Bug Fixes

* android version code ([#2309](https://github.com/leather-io/mono/issues/2309)) ([283432b](https://github.com/leather-io/mono/commit/283432bba7b74295c180e6a852909f930b4ed4e6))
* ios team id ([#2310](https://github.com/leather-io/mono/issues/2310)) ([3d40cf8](https://github.com/leather-io/mono/commit/3d40cf8df8ec7aea38d36f348ccdcadbf3982215))
* mobile release ([#2308](https://github.com/leather-io/mono/issues/2308)) ([c973d9a](https://github.com/leather-io/mono/commit/c973d9aef60ee2eaa84710ac204e5106a52f5843))
* upgrade axios ([#2313](https://github.com/leather-io/mono/issues/2313)) ([9876bb2](https://github.com/leather-io/mono/commit/9876bb2a6cc764494fbcf9d57449ce5ccc821ab3))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/features bumped to 1.4.3
    * @leather.io/queries bumped to 0.9.3
    * @leather.io/query bumped to 2.47.2
    * @leather.io/services bumped to 1.54.1
    * @leather.io/ui bumped to 1.111.4

## [2.104.6](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.104.5...@leather.io/mobile-v2.104.6) (2026-04-24)


### Bug Fixes

* **mobile:** remove mobile runes/stamps ([#2288](https://github.com/leather-io/mono/issues/2288)) ([66a4584](https://github.com/leather-io/mono/commit/66a4584ca0abeb5e6413a0c225447fad144bfe8c))

## [2.104.5](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.104.4...@leather.io/mobile-v2.104.5) (2026-04-16)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/features bumped to 1.4.2
    * @leather.io/queries bumped to 0.9.2
    * @leather.io/query bumped to 2.47.1
    * @leather.io/services bumped to 1.54.0
    * @leather.io/ui bumped to 1.111.3

## [2.104.4](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.104.3...@leather.io/mobile-v2.104.4) (2026-04-13)


### Bug Fixes

* dep audit ([f0f69d3](https://github.com/leather-io/mono/commit/f0f69d3b726fc8637ba9b7b69b7bcbf3bb78d244))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.20.0
    * @leather.io/features bumped to 1.4.1
    * @leather.io/queries bumped to 0.9.1
    * @leather.io/query bumped to 2.47.0
    * @leather.io/services bumped to 1.53.0
    * @leather.io/ui bumped to 1.111.2

## [2.104.3](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.104.2...@leather.io/mobile-v2.104.3) (2026-03-31)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.19.3

## [2.104.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.104.1...@leather.io/mobile-v2.104.2) (2026-03-27)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.19.2
    * @leather.io/bitcoin bumped to 0.37.5
    * @leather.io/constants bumped to 0.35.1
    * @leather.io/crypto bumped to 1.12.22
    * @leather.io/features bumped to 1.4.0
    * @leather.io/models bumped to 0.56.0
    * @leather.io/provider bumped to 1.6.24
    * @leather.io/queries bumped to 0.9.0
    * @leather.io/query bumped to 2.46.3
    * @leather.io/rpc bumped to 2.21.16
    * @leather.io/services bumped to 1.52.0
    * @leather.io/stacks bumped to 1.19.18
    * @leather.io/ui bumped to 1.111.1
    * @leather.io/utils bumped to 0.51.3

## [2.104.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.104.0...@leather.io/mobile-v2.104.1) (2026-03-16)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.111.0

## [2.104.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.103.1...@leather.io/mobile-v2.104.0) (2026-03-11)


### Features

* **cms:** add fully CMS-driven learn sections ([dc0ed7a](https://github.com/leather-io/mono/commit/dc0ed7a350d2f4be1f88c9e117531eea00257110))
* **extension:** first token ([a945df1](https://github.com/leather-io/mono/commit/a945df1e5bef1f884d3a1c670f7f5485376d6d2b))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.37.4
    * @leather.io/cms bumped to 1.6.0
    * @leather.io/constants bumped to 0.35.0
    * @leather.io/crypto bumped to 1.12.21
    * @leather.io/features bumped to 1.3.2
    * @leather.io/provider bumped to 1.6.23
    * @leather.io/queries bumped to 0.8.0
    * @leather.io/query bumped to 2.46.2
    * @leather.io/rpc bumped to 2.21.15
    * @leather.io/services bumped to 1.51.1
    * @leather.io/stacks bumped to 1.19.17
    * @leather.io/ui bumped to 1.110.0
    * @leather.io/utils bumped to 0.51.2

## [2.103.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.103.0...@leather.io/mobile-v2.103.1) (2026-03-06)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.109.0

## [2.103.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.102.1...@leather.io/mobile-v2.103.0) (2026-03-05)


### Features

* **services:** integrate bitflow bff api ([8256079](https://github.com/leather-io/mono/commit/8256079c4b1c5760fbaa51f978cdabf8817a0e0a))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.19.1
    * @leather.io/bitcoin bumped to 0.37.3
    * @leather.io/constants bumped to 0.34.1
    * @leather.io/crypto bumped to 1.12.20
    * @leather.io/features bumped to 1.3.1
    * @leather.io/models bumped to 0.55.0
    * @leather.io/provider bumped to 1.6.22
    * @leather.io/queries bumped to 0.7.0
    * @leather.io/query bumped to 2.46.1
    * @leather.io/rpc bumped to 2.21.14
    * @leather.io/services bumped to 1.51.0
    * @leather.io/stacks bumped to 1.19.16
    * @leather.io/ui bumped to 1.108.2
    * @leather.io/utils bumped to 0.51.1

## [2.102.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.102.0...@leather.io/mobile-v2.102.1) (2026-03-04)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.37.2
    * @leather.io/constants bumped to 0.34.0
    * @leather.io/crypto bumped to 1.12.19
    * @leather.io/features bumped to 1.3.0
    * @leather.io/provider bumped to 1.6.21
    * @leather.io/queries bumped to 0.6.3
    * @leather.io/query bumped to 2.46.0
    * @leather.io/rpc bumped to 2.21.13
    * @leather.io/services bumped to 1.50.0
    * @leather.io/stacks bumped to 1.19.15
    * @leather.io/ui bumped to 1.108.1
    * @leather.io/utils bumped to 0.51.0

## [2.102.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.101.0...@leather.io/mobile-v2.102.0) (2026-03-04)


### Features

* **extension:** overhaul collectibles tab with new UI and empty states ([73e6231](https://github.com/leather-io/mono/commit/73e623133b5786621a06b83bf099a68f5e3889ef))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.37.1
    * @leather.io/constants bumped to 0.33.0
    * @leather.io/crypto bumped to 1.12.18
    * @leather.io/features bumped to 1.2.1
    * @leather.io/provider bumped to 1.6.20
    * @leather.io/queries bumped to 0.6.2
    * @leather.io/query bumped to 2.45.15
    * @leather.io/rpc bumped to 2.21.12
    * @leather.io/services bumped to 1.49.1
    * @leather.io/stacks bumped to 1.19.14
    * @leather.io/ui bumped to 1.108.0
    * @leather.io/utils bumped to 0.50.1

## [2.101.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.100.1...@leather.io/mobile-v2.101.0) (2026-03-02)


### Features

* **extension:** implement taproot sends ([c4bfa96](https://github.com/leather-io/mono/commit/c4bfa960658d29bb0427f756725e87bdf77fd7b7))
* **extension:** trending tokens ([f3ec298](https://github.com/leather-io/mono/commit/f3ec29826661db843dd2dc3e4b57e0acc9dcdbcb))
* **mobile:** trending tokens ([d321fc5](https://github.com/leather-io/mono/commit/d321fc529f0802f06fa6c2d68ad48606dcba88bc))


### Bug Fixes

* **mobile:** display of taproot sends ([741d133](https://github.com/leather-io/mono/commit/741d1330ccced495da361c93dac0c93c34b5abc9))
* playwright tests ([eaf96c9](https://github.com/leather-io/mono/commit/eaf96c9400431c7fbd539b8e5cd7abc86c327f5b))
* wallet deletion ([58d7e29](https://github.com/leather-io/mono/commit/58d7e2998587aa5a499e9e4410599d03856a89a8))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.19.0
    * @leather.io/bitcoin bumped to 0.37.0
    * @leather.io/constants bumped to 0.32.0
    * @leather.io/crypto bumped to 1.12.17
    * @leather.io/features bumped to 1.2.0
    * @leather.io/models bumped to 0.54.0
    * @leather.io/provider bumped to 1.6.19
    * @leather.io/queries bumped to 0.6.1
    * @leather.io/query bumped to 2.45.14
    * @leather.io/rpc bumped to 2.21.11
    * @leather.io/services bumped to 1.49.0
    * @leather.io/stacks bumped to 1.19.13
    * @leather.io/tokens bumped to 0.26.0
    * @leather.io/ui bumped to 1.107.0
    * @leather.io/utils bumped to 0.50.0

## [2.100.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.100.0...@leather.io/mobile-v2.100.1) (2026-02-13)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/features bumped to 1.1.14
    * @leather.io/queries bumped to 0.6.0
    * @leather.io/services bumped to 1.48.0
    * @leather.io/ui bumped to 1.106.1

## [2.100.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.99.0...@leather.io/mobile-v2.100.0) (2026-02-12)


### Features

* **mobile:** get your first nft section ([f5ceaeb](https://github.com/leather-io/mono/commit/f5ceaeb4eba70b150e27ce8be969502afca16b25))
* **mobile:** learn section ([a56cb7f](https://github.com/leather-io/mono/commit/a56cb7fedda2c395f2a3c7e2a63fa32819fab740))


### Bug Fixes

* axios cve ([b145cd5](https://github.com/leather-io/mono/commit/b145cd5fd055201b18304b5e2b92635d56086915))
* **mobile:** help header ([764af25](https://github.com/leather-io/mono/commit/764af257655ecb585d6805c5350c3d5fffe7a56a))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.36.6
    * @leather.io/constants bumped to 0.31.0
    * @leather.io/crypto bumped to 1.12.16
    * @leather.io/features bumped to 1.1.13
    * @leather.io/provider bumped to 1.6.18
    * @leather.io/queries bumped to 0.5.1
    * @leather.io/query bumped to 2.45.13
    * @leather.io/rpc bumped to 2.21.10
    * @leather.io/services bumped to 1.47.1
    * @leather.io/stacks bumped to 1.19.12
    * @leather.io/ui bumped to 1.106.0
    * @leather.io/utils bumped to 0.49.10

## [2.99.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.98.0...@leather.io/mobile-v2.99.0) (2026-02-09)

### Features

* **mobile:** first token ([0a9514c](https://github.com/leather-io/mono/commit/0a9514c60936f793b4a090eb7817e43561afa2bf))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.18.2
    * @leather.io/bitcoin bumped to 0.36.5
    * @leather.io/constants bumped to 0.30.1
    * @leather.io/crypto bumped to 1.12.15
    * @leather.io/features bumped to 1.1.12
    * @leather.io/models bumped to 0.53.0
    * @leather.io/provider bumped to 1.6.17
    * @leather.io/queries bumped to 0.5.0
    * @leather.io/query bumped to 2.45.12
    * @leather.io/rpc bumped to 2.21.9
    * @leather.io/services bumped to 1.47.0
    * @leather.io/stacks bumped to 1.19.11
    * @leather.io/ui bumped to 1.105.0
    * @leather.io/utils bumped to 0.49.9

## [2.98.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.97.9...@leather.io/mobile-v2.98.0) (2026-01-30)

### Features

* **extension:** remove homeTabsRevamp feature flag and go live ([25ec770](https://github.com/leather-io/mono/commit/25ec7701b990ddb48c923f57a8e9ba2bbe7e116e))
* **mobile:** expo v54 ([50d0f98](https://github.com/leather-io/mono/commit/50d0f98a39a00986f35193825724e7c80dcb2d94))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.104.0

## [2.97.9](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.97.8...@leather.io/mobile-v2.97.9) (2026-01-28)

### Bug Fixes

* **mobile:** adjust SkeletonLoader height for total balance ([b33fc95](https://github.com/leather-io/mono/commit/b33fc9531a181b11d9d901d1788acdeaa7d081a4))
* **mobile:** make sure secret key copy button is visible on small screens ([c2c9359](https://github.com/leather-io/mono/commit/c2c9359c477c3272347a7f2f7df930bd8cc543ad))
* **mobile:** use correct size for receive screen asset avatar ([62f7148](https://github.com/leather-io/mono/commit/62f7148f949c527c11c6aa381e8617603ceddd8c))

## [2.97.8](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.97.7...@leather.io/mobile-v2.97.8) (2026-01-27)

### Bug Fixes

* enforce dimensions window ([be0a281](https://github.com/leather-io/mono/commit/be0a2816d5383045045d851c9b7be90432f0554d))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.103.5

## [2.97.7](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.97.6...@leather.io/mobile-v2.97.7) (2026-01-27)

### Bug Fixes

* **mobile:** add sBTC bridging flag in Bitcoin token details ([466723e](https://github.com/leather-io/mono/commit/466723e3cce622bb5aa9b00d1a5ce6d1fab407f1))

## [2.97.6](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.97.5...@leather.io/mobile-v2.97.6) (2026-01-27)

### Bug Fixes

* **mobile:** bump expo module version for build compatiblity ([540dc4a](https://github.com/leather-io/mono/commit/540dc4af5db66ca662530f5b5ab2aa8e649a8cf2))
* **mobile:** migration to v2 for older versions ([51ff2b9](https://github.com/leather-io/mono/commit/51ff2b95aeaf7924d8b572a0983cc849a518e23d))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.103.4

## [2.97.5](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.97.4...@leather.io/mobile-v2.97.5) (2026-01-26)

### Bug Fixes

* 16kb memory ([47ea4e4](https://github.com/leather-io/mono/commit/47ea4e4becd5cd51cde3d095c3d7e624bf0cb112))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.103.3

## [2.97.4](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.97.3...@leather.io/mobile-v2.97.4) (2026-01-26)

### Bug Fixes

* icons sheet performance ([6bc4ee4](https://github.com/leather-io/mono/commit/6bc4ee4013eaeff430551e6666ba78989da17762))
* menu items ([c90004d](https://github.com/leather-io/mono/commit/c90004d37faa67cf7ed1bd2dc82816b2d905d04f))

## [2.97.3](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.97.2...@leather.io/mobile-v2.97.3) (2026-01-23)

### Bug Fixes

* do not open asset details in send flow ([f930fb6](https://github.com/leather-io/mono/commit/f930fb650e12c5222ffd65feb17c73b365ba2d19))
* **mobile:** account selector list ([0a0cd66](https://github.com/leather-io/mono/commit/0a0cd66129a15c089e1258cca9a6b3074266e84c))
* **mobile:** make sure lottie animations stay synced with tokens, ref LEA-3367 ([dde15ed](https://github.com/leather-io/mono/commit/dde15ed5ab3028cb879b516608f0563ffcbc9bd3))
* **mobile:** migrate to correct fingerprint format ([ef15f7a](https://github.com/leather-io/mono/commit/ef15f7a3f3ea499bf6f1037d147b95c86aef0535))
* remove premature error in getMnemonic function ([0655589](https://github.com/leather-io/mono/commit/06555892fb28e46f3165d685b780a75d441cb7a2))
* update redux migrations and secure store migrations. add tests ([726f23a](https://github.com/leather-io/mono/commit/726f23a5785f2bdfafee890faaa5008ec15b66cb))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.18.1
    * @leather.io/bitcoin bumped to 0.36.4
    * @leather.io/crypto bumped to 1.12.14
    * @leather.io/features bumped to 1.1.11
    * @leather.io/provider bumped to 1.6.16
    * @leather.io/queries bumped to 0.4.1
    * @leather.io/query bumped to 2.45.11
    * @leather.io/rpc bumped to 2.21.8
    * @leather.io/services bumped to 1.46.6
    * @leather.io/stacks bumped to 1.19.10
    * @leather.io/ui bumped to 1.103.2
    * @leather.io/utils bumped to 0.49.8
  * devDependencies
    * @leather.io/test-config bumped to 0.1.3

## [2.97.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.97.1...@leather.io/mobile-v2.97.2) (2026-01-22)

### Bug Fixes

* **mobile:** fix status bar color ([d5edeaf](https://github.com/leather-io/mono/commit/d5edeafe7a612f95647525514a9ea92053c2932b))

## [2.97.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.97.0...@leather.io/mobile-v2.97.1) (2026-01-21)

### Bug Fixes

* **mobile:** fix Lottie animation BG colour mismatch, ref LEA-3367 ([1394124](https://github.com/leather-io/mono/commit/1394124e02ca8cc338891b0ba9a9ab29eca42d80))

## [2.97.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.96.5...@leather.io/mobile-v2.97.0) (2026-01-21)

### Features

* **mobile:** add input readiness flag to swap state ([82b2bc0](https://github.com/leather-io/mono/commit/82b2bc0431088e5b1a726837adb823755cf88c4b))
* **mobile:** disable sBTC bridging via LaunchDarkly flag ([2235048](https://github.com/leather-io/mono/commit/2235048da2bd70046f5e9cce324c7cd6781b38a4))
* **mobile:** integrate spendable amount query into swap state and readiness checks ([8097563](https://github.com/leather-io/mono/commit/8097563b1d8f02d60b7c957e1dd27cd019f19720))

### Bug Fixes

* **ci:** decouple mobile build from package lifecycle hooks ([a53e33a](https://github.com/leather-io/mono/commit/a53e33a6d97c3af8b52a3d4972cd7caadac2edae))
* include fingerprint in on-chain activity key preventing duplicate keys ([af358e0](https://github.com/leather-io/mono/commit/af358e03c0883f55bfb897b4e217455629fd14b0))
* **mobile:** refactor avatars + fix regressions to mobile activity ([08465b6](https://github.com/leather-io/mono/commit/08465b6a972002cc957cbcd9f00b7fd8fdee8cf9))
* **mobile:** remove token details flag ([7ca9251](https://github.com/leather-io/mono/commit/7ca92510f12da9c8b13084c583e42ac6c1b2dacd))
* **mobile:** show token loading state for btc/stx token details pages ([1466ca8](https://github.com/leather-io/mono/commit/1466ca8670b4fa3b34b3c2e31b68b930518eb25f))
* **mobile:** skip prepare scripts during EAS build ([0ce669f](https://github.com/leather-io/mono/commit/0ce669fc6b22712ee510efbc066d78fa00d08699))
* **mobile:** wallet state not rehydrating after dev reload ([145d4c3](https://github.com/leather-io/mono/commit/145d4c3a45488520161c4f58eb06296e1ab31071))
* use Screen.List for consistent rendering of activity list ([4c21512](https://github.com/leather-io/mono/commit/4c2151276f33c996bd99cc5ee9278a547d918e0f))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.36.3
    * @leather.io/constants bumped to 0.30.0
    * @leather.io/crypto bumped to 1.12.13
    * @leather.io/features bumped to 1.1.10
    * @leather.io/provider bumped to 1.6.15
    * @leather.io/queries bumped to 0.4.0
    * @leather.io/query bumped to 2.45.10
    * @leather.io/rpc bumped to 2.21.7
    * @leather.io/services bumped to 1.46.5
    * @leather.io/stacks bumped to 1.19.9
    * @leather.io/tokens bumped to 0.25.2
    * @leather.io/ui bumped to 1.103.1
    * @leather.io/utils bumped to 0.49.7

## [2.96.5](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.96.4...@leather.io/mobile-v2.96.5) (2026-01-12)

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/features bumped to 1.1.9
    * @leather.io/queries bumped to 0.3.2
    * @leather.io/services bumped to 1.46.4
    * @leather.io/ui bumped to 1.103.0

## [2.96.4](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.96.3...@leather.io/mobile-v2.96.4) (2026-01-07)

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.18.0
    * @leather.io/ui bumped to 1.102.0

## [2.96.3](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.96.2...@leather.io/mobile-v2.96.3) (2026-01-07)

### Bug Fixes

* givc usdcx priority in mobile and show in empty wallets ([22d5673](https://github.com/leather-io/mono/commit/22d5673f2f71665fd3346551c6224fa2f64641a3))

## [2.96.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.96.1...@leather.io/mobile-v2.96.2) (2026-01-06)

### Bug Fixes

* build only mobile and related dependencies ([2681dc7](https://github.com/leather-io/mono/commit/2681dc71a2cbf6b0d732b8dbcf04157478537266))
* **ci:** let sentry fail in mobile CI to reduce flakiness ([4a6fb5b](https://github.com/leather-io/mono/commit/4a6fb5b3758e9d26bf330072c5ff3dc83b0c3563))
* **ci:** reduce noise in fingerprints ([9b22cfd](https://github.com/leather-io/mono/commit/9b22cfddbeae957b8f7bbcc7a1f387ebdb1186cc))
* **extension:** incorrect account balance totals ([a299450](https://github.com/leather-io/mono/commit/a299450ec583a6e7cd82f82ce61e8c0ed57284a5))
* **mobile:** package advisories ([50fb598](https://github.com/leather-io/mono/commit/50fb5984f9e9c3e0a1dbd3e7f2b2bcd8083e88e4))
* **mobile:** remove firebase-tools ([cbbddcc](https://github.com/leather-io/mono/commit/cbbddccf0666df6e5b49f36d7708c3bcea833a6c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.36.2
    * @leather.io/features bumped to 1.1.8
    * @leather.io/queries bumped to 0.3.1
    * @leather.io/query bumped to 2.45.9
    * @leather.io/services bumped to 1.46.3
    * @leather.io/ui bumped to 1.101.0

## [2.96.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.96.0...@leather.io/mobile-v2.96.1) (2025-12-19)

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.100.4

## [2.96.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.95.1...@leather.io/mobile-v2.96.0) (2025-12-18)

### Features

* **mobile:** add support for swap execution constraints ([2dcce76](https://github.com/leather-io/mono/commit/2dcce76ea480391b6122e54d924b250334367682))
* **mobile:** add swap live estimate tests ([04dd110](https://github.com/leather-io/mono/commit/04dd1102eb99df3855e479a7f5b3a8035f6f049f))
* **mobile:** improve target asset display ordering swap ([f6d7723](https://github.com/leather-io/mono/commit/f6d7723e0980a8d5ba07b2357090df950857a8d4))
* **mobile:** update enriched swap quotes with new fields ([0346010](https://github.com/leather-io/mono/commit/0346010cd9e9e001eaa6fd142cd6e8fc12c7ad1e))

### Bug Fixes

* use uniqueArray to useQueries and cache nft to avoid duplicate queries ([b391f2b](https://github.com/leather-io/mono/commit/b391f2bbb52897d6c8fe6d158bd7409ac9213231))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.36.1
    * @leather.io/constants bumped to 0.29.0
    * @leather.io/crypto bumped to 1.12.12
    * @leather.io/features bumped to 1.1.7
    * @leather.io/provider bumped to 1.6.14
    * @leather.io/queries bumped to 0.3.0
    * @leather.io/query bumped to 2.45.8
    * @leather.io/rpc bumped to 2.21.6
    * @leather.io/services bumped to 1.46.2
    * @leather.io/stacks bumped to 1.19.8
    * @leather.io/ui bumped to 1.100.3
    * @leather.io/utils bumped to 0.49.6

## [2.95.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.95.0...@leather.io/mobile-v2.95.1) (2025-12-17)

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.17.2
    * @leather.io/features bumped to 1.1.6
    * @leather.io/queries bumped to 0.2.4
    * @leather.io/services bumped to 1.46.1
    * @leather.io/ui bumped to 1.100.2

## [2.95.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.94.0...@leather.io/mobile-v2.95.0) (2025-12-15)

### Features

* add withdrawal and fee logic to sbtc swap provider service ([3d277dd](https://github.com/leather-io/mono/commit/3d277dd8e1f56eae7772b4a042f66288b87101ba))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.17.1
    * @leather.io/bitcoin bumped to 0.36.0
    * @leather.io/constants bumped to 0.28.5
    * @leather.io/crypto bumped to 1.12.11
    * @leather.io/features bumped to 1.1.5
    * @leather.io/models bumped to 0.52.0
    * @leather.io/provider bumped to 1.6.13
    * @leather.io/queries bumped to 0.2.3
    * @leather.io/query bumped to 2.45.7
    * @leather.io/rpc bumped to 2.21.5
    * @leather.io/services bumped to 1.46.0
    * @leather.io/stacks bumped to 1.19.7
    * @leather.io/ui bumped to 1.100.1
    * @leather.io/utils bumped to 0.49.5

## [2.94.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.93.4...@leather.io/mobile-v2.94.0) (2025-12-15)

### Features

* **mobile:** add app icon switcher ([d8bd4b2](https://github.com/leather-io/mono/commit/d8bd4b28446f9a7ad01ddbbcef1beb5a0676d8b1))
* **mobile:** add swap submission ([89080ea](https://github.com/leather-io/mono/commit/89080eaf5c49a9466a0fdebbfeb46ea58eda563e))
* **mobile:** rename nativeAsset -&gt; networkFeeAsset ([be7f9c7](https://github.com/leather-io/mono/commit/be7f9c7504539b4d65d8cb5fb2be2de761ae9ca9))

### Bug Fixes

* **mobile:** make idle take precedence in swap live estimate ([fe66956](https://github.com/leather-io/mono/commit/fe66956952fc9cf21ba1f7f4773ad6a826b80213))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.17.0
    * @leather.io/ui bumped to 1.100.0

## [2.93.4](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.93.3...@leather.io/mobile-v2.93.4) (2025-12-09)

### Bug Fixes

* **mobile:** update font path to fix production build issues ([0d93603](https://github.com/leather-io/mono/commit/0d93603648af750f629b7126afdeaba09fec13c2))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.16.2
    * @leather.io/bitcoin bumped to 0.35.8
    * @leather.io/constants bumped to 0.28.4
    * @leather.io/crypto bumped to 1.12.10
    * @leather.io/features bumped to 1.1.4
    * @leather.io/models bumped to 0.51.0
    * @leather.io/provider bumped to 1.6.12
    * @leather.io/queries bumped to 0.2.2
    * @leather.io/query bumped to 2.45.6
    * @leather.io/rpc bumped to 2.21.4
    * @leather.io/services bumped to 1.45.0
    * @leather.io/stacks bumped to 1.19.6
    * @leather.io/ui bumped to 1.99.3
    * @leather.io/utils bumped to 0.49.4

## [2.93.3](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.93.2...@leather.io/mobile-v2.93.3) (2025-12-09)

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.99.2

## [2.93.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.93.1...@leather.io/mobile-v2.93.2) (2025-12-08)

### Bug Fixes

* eslint ([46a0d36](https://github.com/leather-io/mono/commit/46a0d36c64e57f5d609738a56b6b0ae6cdb3a03c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.16.1
    * @leather.io/bitcoin bumped to 0.35.7
    * @leather.io/constants bumped to 0.28.3
    * @leather.io/crypto bumped to 1.12.9
    * @leather.io/features bumped to 1.1.3
    * @leather.io/models bumped to 0.50.2
    * @leather.io/provider bumped to 1.6.11
    * @leather.io/queries bumped to 0.2.1
    * @leather.io/query bumped to 2.45.5
    * @leather.io/rpc bumped to 2.21.3
    * @leather.io/services bumped to 1.44.2
    * @leather.io/stacks bumped to 1.19.5
    * @leather.io/tokens bumped to 0.25.1
    * @leather.io/ui bumped to 1.99.1
    * @leather.io/utils bumped to 0.49.3
  * devDependencies
    * @leather.io/test-config bumped to 0.1.2

## [2.93.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.93.0...@leather.io/mobile-v2.93.1) (2025-12-03)

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.99.0

## [2.93.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.92.0...@leather.io/mobile-v2.93.0) (2025-12-02)

### Features

* init queries package ([38591fa](https://github.com/leather-io/mono/commit/38591fabf435fdea2d0691adafc12e93f2cb7b2b))
* **mobile:** add scroll-to-top to global tabs ([74252a6](https://github.com/leather-io/mono/commit/74252a6c478c98efdc0e930da11991d1463eb3c0))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/queries bumped to 0.2.0
    * @leather.io/ui bumped to 1.98.2

## [2.92.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.91.0...@leather.io/mobile-v2.92.0) (2025-12-02)

### Features

* **mobile:** add a double tap guard to swap confirm button ([da110d8](https://github.com/leather-io/mono/commit/da110d81513fc8ee6611bfc109199aa1d24ded92))
* **mobile:** add asset selector error state ([674bd64](https://github.com/leather-io/mono/commit/674bd64859947949b60ff167982243b88cdce8d1))
* **mobile:** add basic transitions to swap asset list and empty state ([cc95a7d](https://github.com/leather-io/mono/commit/cc95a7dda981ce8ea3f82aa603fd7fa3222874ad))
* **mobile:** add refetch indicator to  swap review ([25c724b](https://github.com/leather-io/mono/commit/25c724ba36b359cb757cc28ef427d6ef0d710b81))
* **mobile:** add swap review contents ([d5e0bb0](https://github.com/leather-io/mono/commit/d5e0bb0b1f95f946bf40e8081ee9f78941dfd91c))
* **mobile:** add telemetry to swap ([e278c70](https://github.com/leather-io/mono/commit/e278c70afa09732bed7204722c87c71b14281295))
* **mobile:** display swap asset search conditionally ([3971631](https://github.com/leather-io/mono/commit/39716319839c9c18ad1fa8136967d1d56010909d))
* **mobile:** fade swap review details when refetching ([0d7bafa](https://github.com/leather-io/mono/commit/0d7bafa20df0f2493ff0aadccc9178569887ff25))

### Bug Fixes

* **mobile:** fix swap asset selector loading layout after skeleton update ([2a86a8b](https://github.com/leather-io/mono/commit/2a86a8b30877df0013edb5307c932b8d4f6abc89))
* tsdown upgrade ([9bd347b](https://github.com/leather-io/mono/commit/9bd347b62e2deb9f7b65fa462b5fa281f4d106aa))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.16.0
    * @leather.io/bitcoin bumped to 0.35.6
    * @leather.io/constants bumped to 0.28.2
    * @leather.io/crypto bumped to 1.12.8
    * @leather.io/features bumped to 1.1.2
    * @leather.io/models bumped to 0.50.1
    * @leather.io/provider bumped to 1.6.10
    * @leather.io/query bumped to 2.45.4
    * @leather.io/rpc bumped to 2.21.2
    * @leather.io/services bumped to 1.44.1
    * @leather.io/stacks bumped to 1.19.4
    * @leather.io/tokens bumped to 0.25.0
    * @leather.io/ui bumped to 1.98.1
    * @leather.io/utils bumped to 0.49.2
  * devDependencies
    * @leather.io/test-config bumped to 0.1.1

## [2.91.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.90.0...@leather.io/mobile-v2.91.0) (2025-11-26)

### Features

* decompose collectibles service ([06c88f2](https://github.com/leather-io/mono/commit/06c88f2d336cac777b5acbf2cc933a65eadba7f2))
* **mobile:** add baseAsset and targetAsset to EnrichedSwapQuote ([aef6926](https://github.com/leather-io/mono/commit/aef69262003b028ee4f3e69d6f7b8adbbc7280b3))
* **mobile:** add basic swap screen transitions ([d829f21](https://github.com/leather-io/mono/commit/d829f21bb4d8876595259977f2669eb08347b907))
* **mobile:** add refetching to swap queries ([05200fc](https://github.com/leather-io/mono/commit/05200fc3aa94c9db1807a5741b179e8f90edde24))

### Bug Fixes

* **mobile:** fix and simplify asset item animation in Send ([37dd62e](https://github.com/leather-io/mono/commit/37dd62e2dd2b262959fdcf2856d3ab231b56a70a))
* **mobile:** improve the swap target amount animation ([790ea2a](https://github.com/leather-io/mono/commit/790ea2a41f8335802e526168624c5bd7fffa97c0))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.15.8
    * @leather.io/bitcoin bumped to 0.35.5
    * @leather.io/constants bumped to 0.28.1
    * @leather.io/crypto bumped to 1.12.7
    * @leather.io/features bumped to 1.1.1
    * @leather.io/models bumped to 0.50.0
    * @leather.io/provider bumped to 1.6.9
    * @leather.io/query bumped to 2.45.3
    * @leather.io/rpc bumped to 2.21.1
    * @leather.io/services bumped to 1.44.0
    * @leather.io/stacks bumped to 1.19.3
    * @leather.io/ui bumped to 1.98.0
    * @leather.io/utils bumped to 0.49.1

## [2.90.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.89.0...@leather.io/mobile-v2.90.0) (2025-11-19)

### Features

* add alex swap provider ([152fd3a](https://github.com/leather-io/mono/commit/152fd3a6d015aace7bd682819a7d3d6112a64730))
* add descriptors to get addresses rpc ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* add portfolio table ([0e664a7](https://github.com/leather-io/mono/commit/0e664a7066a31776ac7e5ec60fa5a0ad893b96ff))
* **mobile:** add fee breakdown to live swap estimate hook, fix precision for various fields ([4987878](https://github.com/leather-io/mono/commit/498787847ed9369b8bd228d3dc4e973b75390404))
* **mobile:** add live swap estimate hook, simplify swap form layout ([b991721](https://github.com/leather-io/mono/commit/b991721660336333091b424202119598167fe922))
* **mobile:** add native asset market data query to swap state ([b5074bf](https://github.com/leather-io/mono/commit/b5074bfaa3906b3887fc88eea72f4099cee6936a))
* **mobile:** add swap quote inline preview ([ae8bd3f](https://github.com/leather-io/mono/commit/ae8bd3f3193a282453ce4ce29f4e6ee2ab7bb6d9))
* **mobile:** rename swap providerFee -&gt; providerFeePercentage for clarity ([77420d1](https://github.com/leather-io/mono/commit/77420d12f748f29c6e67da746c9970f9422cde53))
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
* **mobile:** reset swap amount when base asset changes ([0d52f9e](https://github.com/leather-io/mono/commit/0d52f9e8cef0e2211d2975c5300b24c8c112af20))
* **mobile:** use stable secondary target amount ([4c9989e](https://github.com/leather-io/mono/commit/4c9989e3b28a9f04283b1be7e57cad74a6c5f66f))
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

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.15.7
    * @leather.io/bitcoin bumped to 0.35.4
    * @leather.io/constants bumped to 0.28.0
    * @leather.io/crypto bumped to 1.12.6
    * @leather.io/models bumped to 0.49.0
    * @leather.io/provider bumped to 1.6.8
    * @leather.io/query bumped to 2.45.2
    * @leather.io/rpc bumped to 2.21.0
    * @leather.io/services bumped to 1.43.0
    * @leather.io/stacks bumped to 1.19.2
    * @leather.io/ui bumped to 1.97.0
    * @leather.io/utils bumped to 0.49.0

## [2.89.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.88.0...@leather.io/mobile-v2.89.0) (2025-11-19)

### Features

* **mobile:** show swap target asset balance ([2e830b1](https://github.com/leather-io/mono/commit/2e830b1f2cd6c166fd480d24dda609898d8025d5))
* **mobile:** show swap target fiat amount ([a79833c](https://github.com/leather-io/mono/commit/a79833c2d7ed92b659d00e7d7a7fb4dda2dcdc6f))
* **mobile:** sync target amount update with fee status ([89e4d69](https://github.com/leather-io/mono/commit/89e4d69c9e03d3e81925f50900b184b888daee08))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.42.1
    * @leather.io/ui bumped to 1.96.0

## [2.88.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.87.1...@leather.io/mobile-v2.88.0) (2025-11-17)

### Features

* add onramper to mobile and move onramper to ui package ([42a4110](https://github.com/leather-io/mono/commit/42a4110becbde9496e814e45371387400f0fd126))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/features bumped to 1.1.0
    * @leather.io/ui bumped to 1.95.0

## [2.87.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.87.0...@leather.io/mobile-v2.87.1) (2025-11-17)

### Bug Fixes

* **mobile:** favour ord.io for viewing inscriptions ([ee42dd6](https://github.com/leather-io/mono/commit/ee42dd66ae0074bc1662928755ce418d1da08297))
* **mobile:** fix fallback ui image ([32a6554](https://github.com/leather-io/mono/commit/32a6554ed2a1b4712b798c6c452933126b1c1f8e))
* **mobile:** ord.io preview for html and image, fix bug showing stamp-details ([716bf48](https://github.com/leather-io/mono/commit/716bf4802f94ca01d13ececa7ec323845539cbaf))
* **mobile:** use react-svg for SVGs for improved rendering ([c851a47](https://github.com/leather-io/mono/commit/c851a476f6106617990e9261aee9e957436a24dd))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.15.6
    * @leather.io/bitcoin bumped to 0.35.3
    * @leather.io/constants bumped to 0.27.5
    * @leather.io/crypto bumped to 1.12.5
    * @leather.io/models bumped to 0.48.0
    * @leather.io/provider bumped to 1.6.7
    * @leather.io/query bumped to 2.45.1
    * @leather.io/rpc bumped to 2.20.24
    * @leather.io/services bumped to 1.42.0
    * @leather.io/stacks bumped to 1.19.1
    * @leather.io/ui bumped to 1.94.1
    * @leather.io/utils bumped to 0.48.3

## [2.87.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.86.0...@leather.io/mobile-v2.87.0) (2025-11-17)

### Features

* **mobile:** add quote price information to collectible stats page ([9e5af3e](https://github.com/leather-io/mono/commit/9e5af3e4199da3b775f24fb8d80babf54dcb80f0))
* rehaul approver flow ([3bf0b99](https://github.com/leather-io/mono/commit/3bf0b99d04f6d2a6ecc6b40d594d91811c003d16))

### Bug Fixes

* **mobile:** add output value description sheet to inscription details ([06e92dd](https://github.com/leather-io/mono/commit/06e92dd78f9fb4d6a6d169c21ed0f35ad2e6f5c5))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.45.0
    * @leather.io/services bumped to 1.41.0
    * @leather.io/ui bumped to 1.94.0

## [2.86.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.85.2...@leather.io/mobile-v2.86.0) (2025-11-14)

### Features

* **mobile:** add swap execution ([857de0b](https://github.com/leather-io/mono/commit/857de0b9d775d702f4202b7a2c0a3491ed3bd64d))
* **mobile:** add swap execution tests ([ceaf68d](https://github.com/leather-io/mono/commit/ceaf68dcc1c84a04d4a7d8f6ed89f1973cf20206))
* **services:** further separate transaction fee quote types ([dcb9c8a](https://github.com/leather-io/mono/commit/dcb9c8ad72cd8f889a758ed66871e7cb2baf2416))

### Bug Fixes

* psbt testnet ([996d235](https://github.com/leather-io/mono/commit/996d2350f7129bb81d624aa0eadccbbe3e031b51))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.15.5
    * @leather.io/bitcoin bumped to 0.35.2
    * @leather.io/constants bumped to 0.27.4
    * @leather.io/crypto bumped to 1.12.4
    * @leather.io/models bumped to 0.47.0
    * @leather.io/provider bumped to 1.6.6
    * @leather.io/query bumped to 2.44.2
    * @leather.io/rpc bumped to 2.20.23
    * @leather.io/services bumped to 1.40.0
    * @leather.io/stacks bumped to 1.19.0
    * @leather.io/ui bumped to 1.93.0
    * @leather.io/utils bumped to 0.48.2

## [2.85.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.85.1...@leather.io/mobile-v2.85.2) (2025-11-11)

### Bug Fixes

* add collectible type overlay ([4d91c94](https://github.com/leather-io/mono/commit/4d91c946d895c1fc06c57065d4378fafd9ac0609))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.92.0

## [2.85.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.85.0...@leather.io/mobile-v2.85.1) (2025-11-10)

### Bug Fixes

* **utils:** fix quote to base calculation helper ([381f287](https://github.com/leather-io/mono/commit/381f287635419a9501ecd2da12558dde6a270aa9))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.35.1
    * @leather.io/crypto bumped to 1.12.3
    * @leather.io/provider bumped to 1.6.5
    * @leather.io/query bumped to 2.44.1
    * @leather.io/rpc bumped to 2.20.22
    * @leather.io/services bumped to 1.39.1
    * @leather.io/stacks bumped to 1.18.1
    * @leather.io/tokens bumped to 0.24.1
    * @leather.io/ui bumped to 1.91.0
    * @leather.io/utils bumped to 0.48.1

## [2.85.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.84.0...@leather.io/mobile-v2.85.0) (2025-11-01)

### Features

* **mobile:** add swap network fee ([2a70fbd](https://github.com/leather-io/mono/commit/2a70fbd48d359a0b7adc8e1d1ff3fe2af6acb03e))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.39.0

## [2.84.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.83.1...@leather.io/mobile-v2.84.0) (2025-10-31)

### Features

* add market history service, types, and API integration ([5a1f63d](https://github.com/leather-io/mono/commit/5a1f63d4d33c5b998c9d9a394f8dfe300df065b3))
* connect inscription to ord.io and refactor tech debt ([16bc5d8](https://github.com/leather-io/mono/commit/16bc5d86713cd5aa4be87191fd91e6375e3a4ebb))
* implement inscription token details ([706f886](https://github.com/leather-io/mono/commit/706f886b2463ac0a6573272695e571c016a9c526))
* implement SIP-009 token details ([ab0e283](https://github.com/leather-io/mono/commit/ab0e2832c7626438501378247069d78c64207b52))
* implement stamp token details ([7aad1ff](https://github.com/leather-io/mono/commit/7aad1ff49cebfa7f1be96c96cbc45e00c079d32a))
* **mobile:** add bns token details ([3bda486](https://github.com/leather-io/mono/commit/3bda4862a7f550b1292ef517976d12e3c08bc405))
* **mobile:** move swap amount error message into amount field ([2cbb9ca](https://github.com/leather-io/mono/commit/2cbb9ca31be960beea1a5e02d76ee58c31c59548))
* **mobile:** use consistent background color for app bar, support edge-to-edge appropriate bg color ([71f7b45](https://github.com/leather-io/mono/commit/71f7b4550749043e5efda0b0cf3635be753c718a))
* stacks transaction fees service ([eb921e0](https://github.com/leather-io/mono/commit/eb921e029d51e423847398a5ba15a7529a73638c))
* **state:** adds state package ([7064a4b](https://github.com/leather-io/mono/commit/7064a4b8c003c85f8e938672dc73614bfd0c52e9))

### Bug Fixes

* add network to analytics in mobile ([e08bb5e](https://github.com/leather-io/mono/commit/e08bb5e76c9177697b1f4d97c60b156efb2496bb))
* **mobile:** allow deeplinks from leather in-app browser ([21a2168](https://github.com/leather-io/mono/commit/21a21687a8234f6445d10a800c8337bec520364c))
* **mobile:** create SIP-9 assetId as unique identifier needed ([87a9104](https://github.com/leather-io/mono/commit/87a91045ed67f0928758fd4a855e057c33061280))
* **mobile:** prevent URL oscillation in browser deep linking ([2ccbb6c](https://github.com/leather-io/mono/commit/2ccbb6cdae6b87cfdd8a1fef19bf2cb5deca7bf9))
* **mobile:** temporarily map availableUnlockedBalance to available balance for stx swap assets ([375ae4d](https://github.com/leather-io/mono/commit/375ae4d2c0cf536fd6dafc2975ac6a7302338a48))
* remove loose object zod definitions from rpc results ([dd3b8e4](https://github.com/leather-io/mono/commit/dd3b8e4a664b799153bc9d84390dd3c79fb44f24))
* subsequent approver requests + signMessage response ([88ca873](https://github.com/leather-io/mono/commit/88ca8735dea1aff5b044c4a28e00abf881d9b1d6))
* use an iframe to correctly play audio ordinals ([aa405c4](https://github.com/leather-io/mono/commit/aa405c455a4a3902d0638126368549c90d1f7d15))
* void linking promises and format code, ref LEA-3277 ([5a6d1ec](https://github.com/leather-io/mono/commit/5a6d1ecfc90a2dff8c804199226492a77a47fb52))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.15.4
    * @leather.io/bitcoin bumped to 0.35.0
    * @leather.io/constants bumped to 0.27.3
    * @leather.io/crypto bumped to 1.12.2
    * @leather.io/models bumped to 0.46.0
    * @leather.io/provider bumped to 1.6.4
    * @leather.io/query bumped to 2.44.0
    * @leather.io/rpc bumped to 2.20.21
    * @leather.io/services bumped to 1.38.0
    * @leather.io/stacks bumped to 1.18.0
    * @leather.io/ui bumped to 1.90.0
    * @leather.io/utils bumped to 0.48.0

## [2.83.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.83.0...@leather.io/mobile-v2.83.1) (2025-10-17)

### Bug Fixes

* try to use connect account first for post conditions ([bb864cd](https://github.com/leather-io/mono/commit/bb864cd2257e5653686b88c6040084000884f155))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.34.1
    * @leather.io/provider bumped to 1.6.3
    * @leather.io/query bumped to 2.43.3
    * @leather.io/rpc bumped to 2.20.20
    * @leather.io/services bumped to 1.37.1
    * @leather.io/stacks bumped to 1.17.6

## [2.83.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.82.0...@leather.io/mobile-v2.83.0) (2025-10-16)

### Features

* add stamps service and integrate to collectibles on mobile ([2037431](https://github.com/leather-io/mono/commit/2037431540b0e7ddb4e144a192ac816941997653))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.15.3
    * @leather.io/bitcoin bumped to 0.34.0
    * @leather.io/constants bumped to 0.27.2
    * @leather.io/crypto bumped to 1.12.1
    * @leather.io/models bumped to 0.45.0
    * @leather.io/provider bumped to 1.6.2
    * @leather.io/query bumped to 2.43.2
    * @leather.io/rpc bumped to 2.20.19
    * @leather.io/services bumped to 1.37.0
    * @leather.io/stacks bumped to 1.17.5
    * @leather.io/tokens bumped to 0.24.0
    * @leather.io/ui bumped to 1.89.0
    * @leather.io/utils bumped to 0.47.0

## [2.82.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.81.0...@leather.io/mobile-v2.82.0) (2025-10-15)

### Features

* balance analytics extension ([75a4773](https://github.com/leather-io/mono/commit/75a4773b9a8879bf9ee3425ed47f29b224d5fb6a))
* **mobile:** add swap review screen ([027e3a2](https://github.com/leather-io/mono/commit/027e3a27905e36ae91fac6e19a0277fc5ca8dc70))
* **mobile:** add swap review screen template and slippage editing ([027e3a2](https://github.com/leather-io/mono/commit/027e3a27905e36ae91fac6e19a0277fc5ca8dc70))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.33.2
    * @leather.io/crypto bumped to 1.12.0
    * @leather.io/provider bumped to 1.6.1
    * @leather.io/query bumped to 2.43.1
    * @leather.io/rpc bumped to 2.20.18
    * @leather.io/services bumped to 1.36.1
    * @leather.io/stacks bumped to 1.17.4

## [2.81.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.80.0...@leather.io/mobile-v2.81.0) (2025-10-14)

### Features

* **mobile:** add ability to provide context with validation messages ([49f2775](https://github.com/leather-io/mono/commit/49f2775e7302566f33afa2af6f26c924110d502a))
* **mobile:** add preloading to base swap assets ([5647cc1](https://github.com/leather-io/mono/commit/5647cc1e4367acbbe3159b2279ea9dd96c2f56ac))
* **mobile:** add swap amount field validation ([ef58db1](https://github.com/leather-io/mono/commit/ef58db13508c0c62d7e44dd829c0d03bd0753d98))
* **mobile:** automatically flip swap assets ([a7c1ed8](https://github.com/leather-io/mono/commit/a7c1ed80604777ac5947339afb0e6023893c696a))
* **mobile:** refactor target amount preview and add "isSwapExecutable" logic ([ee659a1](https://github.com/leather-io/mono/commit/ee659a198d22e47c5d610af5770266dbbde248a7))

### Bug Fixes

* **mobile:** fix incorrect swap asset reconciliation test ([70246ad](https://github.com/leather-io/mono/commit/70246ad291d1ab9f52f83803ccf11430d364a8bd))
* remove redux state reset ([6a5d130](https://github.com/leather-io/mono/commit/6a5d13041f492c1e282e0b58d92187a06b2b81d9))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.88.0

## [2.80.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.79.0...@leather.io/mobile-v2.80.0) (2025-10-13)

### Features

* prepare extension for monorepo ([59a58c3](https://github.com/leather-io/mono/commit/59a58c3deee76b95e720bb7c16d8160b4622820c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.15.2
    * @leather.io/bitcoin bumped to 0.33.1
    * @leather.io/constants bumped to 0.27.1
    * @leather.io/crypto bumped to 1.11.15
    * @leather.io/models bumped to 0.44.1
    * @leather.io/provider bumped to 1.6.0
    * @leather.io/query bumped to 2.43.0
    * @leather.io/rpc bumped to 2.20.17
    * @leather.io/services bumped to 1.36.0
    * @leather.io/stacks bumped to 1.17.3
    * @leather.io/tokens bumped to 0.23.1
    * @leather.io/ui bumped to 1.87.0
    * @leather.io/utils bumped to 0.46.4
  * devDependencies
    * @leather.io/prettier-config bumped to 0.9.0

## [2.79.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.78.0...@leather.io/mobile-v2.79.0) (2025-10-10)

### Features

* **mobile:** add swap validation ([572909b](https://github.com/leather-io/mono/commit/572909bfd0aa3adc2ce69f93a1968e23c3d27160))
* **mobile:** filter out floor price ([dc88f69](https://github.com/leather-io/mono/commit/dc88f692410cac46e938564530accd15c8ad50fd))
* **mobile:** make ActionButtons dynamic, add isSwappableAsset type guard ([c4b32ed](https://github.com/leather-io/mono/commit/c4b32ede97cba32acd484982198fb442a092ec84))
* **mobile:** populate collectible details with relevant information ([5ae1024](https://github.com/leather-io/mono/commit/5ae1024b9abb537f4aac0a9acf7820acf91d6f79))

### Bug Fixes

* **mobile:** add handling of nested arrays of objects to auto print nft attributes ([ac74ea1](https://github.com/leather-io/mono/commit/ac74ea1f775a6beb91df96f4ecd445e53b82253c))
* **mobile:** encapsulate SIP9 provider data to keep the interface cleaner ([f7957c9](https://github.com/leather-io/mono/commit/f7957c9367e373c39c3cae3eccf00f224cf3f9bc))
* **mobile:** fix bug rendering bns names ([d8a724b](https://github.com/leather-io/mono/commit/d8a724bd19b25e32bbc88e450d5af6c257f1e5dc))
* **mobile:** fix duplicate key error message ([c8404d8](https://github.com/leather-io/mono/commit/c8404d8c6265d8aa713d62bafd95d16b35ab7f43))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.15.1
    * @leather.io/bitcoin bumped to 0.33.0
    * @leather.io/constants bumped to 0.27.0
    * @leather.io/crypto bumped to 1.11.14
    * @leather.io/models bumped to 0.44.0
    * @leather.io/provider bumped to 1.5.17
    * @leather.io/query bumped to 2.42.6
    * @leather.io/rpc bumped to 2.20.16
    * @leather.io/services bumped to 1.35.0
    * @leather.io/stacks bumped to 1.17.2
    * @leather.io/ui bumped to 1.86.2
    * @leather.io/utils bumped to 0.46.3

## [2.78.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.77.0...@leather.io/mobile-v2.78.0) (2025-10-08)

### Features

* add balance analytics ([fe7cb14](https://github.com/leather-io/mono/commit/fe7cb144d819ad4001c900a62549e0c50f39f48f))
* **mobile:** improve swap amount value positioning, add faux caret ([e793339](https://github.com/leather-io/mono/commit/e7933397e11641f05e205bd42df6eca32091f077))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.15.0
    * @leather.io/bitcoin bumped to 0.32.9
    * @leather.io/constants bumped to 0.26.0
    * @leather.io/crypto bumped to 1.11.13
    * @leather.io/provider bumped to 1.5.16
    * @leather.io/query bumped to 2.42.5
    * @leather.io/rpc bumped to 2.20.15
    * @leather.io/services bumped to 1.34.2
    * @leather.io/stacks bumped to 1.17.1
    * @leather.io/ui bumped to 1.86.1
    * @leather.io/utils bumped to 0.46.2

## [2.77.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.76.0...@leather.io/mobile-v2.77.0) (2025-10-07)

### Features

* add postconditions ([8629f8f](https://github.com/leather-io/mono/commit/8629f8fc05e6a4d9ff07b7f6838e8de566182684))
* **mobile:** add price impact to swap quote enrichment ([842941b](https://github.com/leather-io/mono/commit/842941b8ffd6387f84d1b3aa530e45befaa3d863))
* **mobile:** add quote enrichment by execution type, basic scoring, and best quote selection ([98aae4e](https://github.com/leather-io/mono/commit/98aae4e109a2e80e638af69d66100f7d222a67cd))
* **mobile:** add swap quote query and a preview shell ([345a687](https://github.com/leather-io/mono/commit/345a6875f39bc6f71db9e1c5e43b19d37418326c))
* **mobile:** add swap target amount preview ([6c0d5af](https://github.com/leather-io/mono/commit/6c0d5af107b7eb7984f891dfeca8a1e9c3f5798d))

### Bug Fixes

* make children required on HasChildren type ([2e0fe7a](https://github.com/leather-io/mono/commit/2e0fe7ab7431b8ca686de7953a8272ca0ebe2bd8))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.32.8
    * @leather.io/provider bumped to 1.5.15
    * @leather.io/query bumped to 2.42.4
    * @leather.io/rpc bumped to 2.20.14
    * @leather.io/services bumped to 1.34.1
    * @leather.io/stacks bumped to 1.17.0
    * @leather.io/ui bumped to 1.86.0

## [2.76.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.75.0...@leather.io/mobile-v2.76.0) (2025-09-30)

### Features

* **mobile:** add support for sip-9 videos ([40f4292](https://github.com/leather-io/mono/commit/40f42922b2ece21ee2c476344996b12ba8c05b33))
* **mobile:** add Swap amount entry ([517da1b](https://github.com/leather-io/mono/commit/517da1b2e9512dcf3f2b53b755ea44b9015adf3a))
* **mobile:** collectible details ([8bd0505](https://github.com/leather-io/mono/commit/8bd0505f6c2fd936db0016f33c22b18a20045469))
* **mobile:** exclude BNS - Archive at source ([9c9ab2b](https://github.com/leather-io/mono/commit/9c9ab2bd12bc1f449fb016a06d0409a71524b9dd))
* **mobile:** show correct .locker image and exclude BNS - Archive ([caed0d3](https://github.com/leather-io/mono/commit/caed0d39ae63c4dbcb80693adb828ca1e17a8922))
* **mobile:** show selected swap asset balance ([ac00e44](https://github.com/leather-io/mono/commit/ac00e44ecedcbb35b146321372b009e603b1eea4))
* **mobile:** use the existing empty amount placeholder for swap amount quote display ([08c7fe9](https://github.com/leather-io/mono/commit/08c7fe9e9c078ce04ec97aba5f17b55a725f5dc4))
* **mobile:** wire up swap amount presets, derive isSendingMax ([c42bca6](https://github.com/leather-io/mono/commit/c42bca6e4100fd3ab1b31111b8db97cfaf96bc80))

### Bug Fixes

* **mobile:** add associated domains entitlement for deep linking ([b027192](https://github.com/leather-io/mono/commit/b0271923ae598cce2c95f33d39693185c52750d9))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.14.1
    * @leather.io/bitcoin bumped to 0.32.7
    * @leather.io/constants bumped to 0.25.5
    * @leather.io/crypto bumped to 1.11.12
    * @leather.io/models bumped to 0.43.0
    * @leather.io/provider bumped to 1.5.14
    * @leather.io/query bumped to 2.42.3
    * @leather.io/rpc bumped to 2.20.13
    * @leather.io/services bumped to 1.34.0
    * @leather.io/stacks bumped to 1.16.7
    * @leather.io/ui bumped to 1.85.0
    * @leather.io/utils bumped to 0.46.1

## [2.75.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.74.0...@leather.io/mobile-v2.75.0) (2025-09-29)

### Features

* **mobile:** add Swap building blocks and asset selection ([532b820](https://github.com/leather-io/mono/commit/532b820074df7162ff86bef607cd7b47de56bd15))
* **mobile:** add swap sheet ([0152f2f](https://github.com/leather-io/mono/commit/0152f2fe686a7039878f3625c08fbd702d8a864d))
* **mobile:** add swap state machine ([c01ab88](https://github.com/leather-io/mono/commit/c01ab88155fe153f8dc7cd432e0cca817d77324f))
* **mobile:** add swap state tests ([4ea1ae1](https://github.com/leather-io/mono/commit/4ea1ae1374464cbb70cfb92f32eaab98ac13f695))
* **mobile:** put Swap under a flag ([f0ac2e6](https://github.com/leather-io/mono/commit/f0ac2e605030c17b93f5b52be6bfe71b0f938d97))
* **mobile:** restore lost "*_sheet_opened" event tracking ([99d0fb0](https://github.com/leather-io/mono/commit/99d0fb06d3b85fcc537daf2b39a2445532797f77))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.14.0
    * @leather.io/ui bumped to 1.84.0

## [2.74.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.73.0...@leather.io/mobile-v2.74.0) (2025-09-26)

### Features

* app config and asset visibility services ([d867859](https://github.com/leather-io/mono/commit/d86785985bcbeffb1396d51683c448e4cb089d9b))
* create swap service ([168dcbf](https://github.com/leather-io/mono/commit/168dcbfde42ceda8ffd8982d1191d7ce6de70b2f))
* **mobile:** add generic search input ([212d822](https://github.com/leather-io/mono/commit/212d8222f680a8f1d7c16f6148491b664615a85e))
* **mobile:** collectibles ui refactor and bug fixes ([b80800e](https://github.com/leather-io/mono/commit/b80800e51c944ce9bfdadb62eeb89ed1f332a35b))
* **mobile:** deep linking via app links and universal links ([135b1da](https://github.com/leather-io/mono/commit/135b1dafaf7f9b1d71a4d672c5a9c943f486b754))
* **models:** add user defined type guards for asset types ([353ea63](https://github.com/leather-io/mono/commit/353ea6386b5b458a6bd4a9d2db0ca5d0da30d6af))

### Bug Fixes

* account header warning ([0222d49](https://github.com/leather-io/mono/commit/0222d49f1a3b9bb32d81614723b19c527666a97d))
* current account persist ([52de660](https://github.com/leather-io/mono/commit/52de66098d77e92fea05d3c57627fd5c5c2c004d))
* testnet approval flow ([62fe0d2](https://github.com/leather-io/mono/commit/62fe0d2c98e488d67355b144e25ad4e285a8a599))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.13.2
    * @leather.io/bitcoin bumped to 0.32.6
    * @leather.io/constants bumped to 0.25.4
    * @leather.io/crypto bumped to 1.11.11
    * @leather.io/models bumped to 0.42.0
    * @leather.io/provider bumped to 1.5.13
    * @leather.io/query bumped to 2.42.2
    * @leather.io/rpc bumped to 2.20.12
    * @leather.io/services bumped to 1.33.0
    * @leather.io/stacks bumped to 1.16.6
    * @leather.io/ui bumped to 1.83.0
    * @leather.io/utils bumped to 0.46.0

## [2.73.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.72.0...@leather.io/mobile-v2.73.0) (2025-09-10)

### Features

* token management ([6681d94](https://github.com/leather-io/mono/commit/6681d949130379907e3aab5e454668aa2159e69e))

### Bug Fixes

* **mobile:** fix incorrect fallback none loader ([8d4096f](https://github.com/leather-io/mono/commit/8d4096fa4ffbed5d490c6a3c0a6efbbed71c168e))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.32.5
    * @leather.io/crypto bumped to 1.11.10
    * @leather.io/provider bumped to 1.5.12
    * @leather.io/query bumped to 2.42.1
    * @leather.io/rpc bumped to 2.20.11
    * @leather.io/services bumped to 1.32.0
    * @leather.io/stacks bumped to 1.16.5
    * @leather.io/ui bumped to 1.82.0
    * @leather.io/utils bumped to 0.45.0

## [2.72.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.71.0...@leather.io/mobile-v2.72.0) (2025-09-08)

### Features

* **cms:** stub out sanity cms package ([698075a](https://github.com/leather-io/mono/commit/698075a1b90c620f2e48789fc3f90d39e8215154))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.42.0
    * @leather.io/ui bumped to 1.81.0

## [2.71.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.70.1...@leather.io/mobile-v2.71.0) (2025-09-07)

### Features

* add sensible shared balance query options ([2326ca5](https://github.com/leather-io/mono/commit/2326ca598a5d2f4cc9d6b6deb3e61f14e2237ede))

### Bug Fixes

* query cancellation issues ([01c1a42](https://github.com/leather-io/mono/commit/01c1a4281bedd426ad22d22a7191c4c0ba4a7555))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.41.13
    * @leather.io/services bumped to 1.31.1

## [2.70.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.70.0...@leather.io/mobile-v2.70.1) (2025-09-05)

### Bug Fixes

* wallet settings portfolio ([6a97878](https://github.com/leather-io/mono/commit/6a9787877eb3a5c90cbae20a214e9e3b20572d0f))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.31.0

## [2.70.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.69.2...@leather.io/mobile-v2.70.0) (2025-09-04)

### Features

* add bns types and app-layer service ([fb47a28](https://github.com/leather-io/mono/commit/fb47a2884eab5a6a20ecc089af8ef8b21ee16df5))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.13.1
    * @leather.io/bitcoin bumped to 0.32.4
    * @leather.io/constants bumped to 0.25.3
    * @leather.io/crypto bumped to 1.11.9
    * @leather.io/models bumped to 0.41.0
    * @leather.io/provider bumped to 1.5.11
    * @leather.io/query bumped to 2.41.12
    * @leather.io/rpc bumped to 2.20.10
    * @leather.io/services bumped to 1.30.0
    * @leather.io/stacks bumped to 1.16.4
    * @leather.io/ui bumped to 1.80.3
    * @leather.io/utils bumped to 0.44.1

## [2.69.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.69.1...@leather.io/mobile-v2.69.2) (2025-09-04)

### Bug Fixes

* **mobile:** only show balance list for BTC, ref LEA-3175 ([e580220](https://github.com/leather-io/mono/commit/e580220b68a789dcab555742aab98f4ffb6fe7a6))
* **mobile:** only show balance list for BTC, ref LEA-3176 ([e580220](https://github.com/leather-io/mono/commit/e580220b68a789dcab555742aab98f4ffb6fe7a6))
* **mobile:** remove space in activity header, ref LEA-3176 ([b9d03a4](https://github.com/leather-io/mono/commit/b9d03a44f2a9c77137f0fc8bec5d7a099f2dc513))

## [2.69.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.69.0...@leather.io/mobile-v2.69.1) (2025-09-03)

### Bug Fixes

* account design fixes ([9ed32f6](https://github.com/leather-io/mono/commit/9ed32f68a4d7f1eb1aa7a39599813ab5845eaecb))
* **mobile:** don't allow pressable on assets if token details disabled, ref LEA-3140 ([58b97cd](https://github.com/leather-io/mono/commit/58b97cd16b3def16f186e157671eba70680467ce))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.80.2

## [2.69.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.68.0...@leather.io/mobile-v2.69.0) (2025-09-03)

### Features

* **mobile:** rune token details, ref LEA-3140 ([159f69c](https://github.com/leather-io/mono/commit/159f69cf4c1a0f7c196d21c0d81d095226f1dcdd))
* **mobile:** update useRuneBalanceByRuneName to use specific service, ref LEA-3140 ([5bbcb7a](https://github.com/leather-io/mono/commit/5bbcb7ab86ef4119c11ffe56489a07dbc8f6455f))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.32.3
    * @leather.io/provider bumped to 1.5.10
    * @leather.io/query bumped to 2.41.11
    * @leather.io/rpc bumped to 2.20.9
    * @leather.io/services bumped to 1.29.1
    * @leather.io/stacks bumped to 1.16.3

## [2.68.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.67.0...@leather.io/mobile-v2.68.0) (2025-08-29)

### Features

* **mobile:** connect SIP-10 sends in token details, ref LEA-3140 ([e8be8a8](https://github.com/leather-io/mono/commit/e8be8a8d9bd7df39fa686e8f9881c263ce7a8760))

### Bug Fixes

* **mobile:** full width balances warning ([644cd7f](https://github.com/leather-io/mono/commit/644cd7fe396887a4b54d9238da7272b3f727d720))
* **mobile:** mobile nonce cache stale time, ref LEA-3129 ([68158c6](https://github.com/leather-io/mono/commit/68158c66a63763894e9efe9066966250eb9b978b))
* **mobile:** update sticker sizes ([e8eda69](https://github.com/leather-io/mono/commit/e8eda69c5448a349af375627ab70cc5996c2db8a))
* remove updates from config until fix found ([5a0c7be](https://github.com/leather-io/mono/commit/5a0c7bea416e9accf7a630a68e504fbaad277d92))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.29.0

## [2.67.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.66.2...@leather.io/mobile-v2.67.0) (2025-08-27)

### Features

* **mobile:** check in Google Services config files ([53a4ebf](https://github.com/leather-io/mono/commit/53a4ebfff26bbc0a1198a904c65177cc44f69818))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.32.2
    * @leather.io/crypto bumped to 1.11.8
    * @leather.io/provider bumped to 1.5.9
    * @leather.io/query bumped to 2.41.10
    * @leather.io/rpc bumped to 2.20.8
    * @leather.io/services bumped to 1.28.2
    * @leather.io/stacks bumped to 1.16.2
    * @leather.io/ui bumped to 1.80.1
    * @leather.io/utils bumped to 0.44.0

## [2.66.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.66.0...@leather.io/mobile-v2.66.1) (2025-08-19)

### Bug Fixes

* issues with prod builds ([161dac1](https://github.com/leather-io/mono/commit/161dac1346c2925773b0724c8c26bcfb60587db7))
* try to fix android builds ([b31fdaa](https://github.com/leather-io/mono/commit/b31fdaa217ccaef664de52efe37c639819e9fef7))

## [2.66.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.65.0...@leather.io/mobile-v2.66.0) (2025-08-18)

### Features

* add service calls by asset id ([26b0d1b](https://github.com/leather-io/mono/commit/26b0d1be753f584c786da6d98c55c0da914a589e))
* normalize account service request usage ([a3ccac0](https://github.com/leather-io/mono/commit/a3ccac0ce7217a633a361cb6afed5c772df853f1))
* **web:** advanced tools, closes LEA-3099 LEA-3118 ([0663588](https://github.com/leather-io/mono/commit/06635883dc338bd9bda18ee2bebfa058657e1441))

### Bug Fixes

* **mobile:** fix account avatar typings ([198382d](https://github.com/leather-io/mono/commit/198382d90cfdb4cd2acfa35b20dbe1f8cf90729d))
* **mobile:** fix cell spacings in token details ([7a26f59](https://github.com/leather-io/mono/commit/7a26f59ea565d6c336fb58bfa46b85dd219f873b))
* **mobile:** fix squeezed buttons in the earn card ([f6c4ca8](https://github.com/leather-io/mono/commit/f6c4ca85056b82562404d42bb01e0f7a28805917))
* **web:** mobile nav, responsive styles ([a3c940c](https://github.com/leather-io/mono/commit/a3c940c4e5e40e68c9b00711badb1f8828e64cd3))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.32.0
    * @leather.io/query bumped to 2.41.8
    * @leather.io/services bumped to 1.28.0
    * @leather.io/ui bumped to 1.79.0

## [2.65.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.64.1...@leather.io/mobile-v2.65.0) (2025-08-14)

### Features

* add sip10 sends ([a6f138e](https://github.com/leather-io/mono/commit/a6f138e5dee444516c45aef6cfbfc2074a511002))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.41.7
    * @leather.io/stacks bumped to 1.16.0
    * @leather.io/ui bumped to 1.78.0

## [2.64.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.64.0...@leather.io/mobile-v2.64.1) (2025-08-14)

### Bug Fixes

* update zod patch version ([b552d57](https://github.com/leather-io/mono/commit/b552d57e3af68b941aeb9553d3b9c98d413a6644))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.12.1
    * @leather.io/bitcoin bumped to 0.31.6
    * @leather.io/constants bumped to 0.25.1
    * @leather.io/crypto bumped to 1.11.6
    * @leather.io/models bumped to 0.39.1
    * @leather.io/provider bumped to 1.5.7
    * @leather.io/query bumped to 2.41.6
    * @leather.io/rpc bumped to 2.20.6
    * @leather.io/services bumped to 1.27.1
    * @leather.io/stacks bumped to 1.15.1
    * @leather.io/ui bumped to 1.77.6
    * @leather.io/utils bumped to 0.42.4
  * devDependencies
    * @leather.io/bitcoin bumped to 0.31.6

## [2.64.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.63.0...@leather.io/mobile-v2.64.0) (2025-08-13)

### Features

* **mobile:** add dynamic language detection ([b031bac](https://github.com/leather-io/mono/commit/b031bac7ce56565887134d33e7191e5db6e436e0))
* **mobile:** add language switcher to settings ([8ec6d1b](https://github.com/leather-io/mono/commit/8ec6d1bbcb3286843f217a70f5e016efe0a2d284))
* **mobile:** add splash screen to the language selector ([9e388b9](https://github.com/leather-io/mono/commit/9e388b92ae1d45f5e8e35879e839a54b13a5f009))
* simplify utxo protection params ([35982a3](https://github.com/leather-io/mono/commit/35982a3fdc414b5bd66c7615db7e634903c8c5d3))

### Bug Fixes

* flashlist performance ([2a4d975](https://github.com/leather-io/mono/commit/2a4d9757951ed26d5575e334d39e82a27249eb20))
* **mobile:** fix incorrect translation usages ([ecc4e04](https://github.com/leather-io/mono/commit/ecc4e04b19451ed8605be956b489fc667b2cb819))
* **mobile:** fix raw store returning `any` ([a3ff0d6](https://github.com/leather-io/mono/commit/a3ff0d67b429c353e862eb4dd8103556ec2c7656))
* **ui:** prevent flag component from shrinking ([4f4c3cf](https://github.com/leather-io/mono/commit/4f4c3cf717f3247bf9067701409a92006525b06b))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.12.0
    * @leather.io/bitcoin bumped to 0.31.5
    * @leather.io/crypto bumped to 1.11.5
    * @leather.io/provider bumped to 1.5.6
    * @leather.io/query bumped to 2.41.5
    * @leather.io/rpc bumped to 2.20.5
    * @leather.io/services bumped to 1.27.0
    * @leather.io/stacks bumped to 1.15.0
    * @leather.io/ui bumped to 1.77.5
    * @leather.io/utils bumped to 0.42.3
  * devDependencies
    * @leather.io/bitcoin bumped to 0.31.5

## [2.63.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.62.2...@leather.io/mobile-v2.63.0) (2025-08-07)

### Features

* **mobile:** minimum app version enforcement ([51033ba](https://github.com/leather-io/mono/commit/51033ba7ad4ab3fa720de5bc672656fd8682d229))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.31.4
    * @leather.io/crypto bumped to 1.11.4
    * @leather.io/provider bumped to 1.5.5
    * @leather.io/query bumped to 2.41.4
    * @leather.io/rpc bumped to 2.20.4
    * @leather.io/services bumped to 1.26.0
    * @leather.io/stacks bumped to 1.14.4
    * @leather.io/ui bumped to 1.77.4
    * @leather.io/utils bumped to 0.42.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.31.4

## v2.61.0 (July 29, 2025)

* Feature: Users will be prompted to update the app when a new version is available.

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/constants bumped to 0.5.0
    * @leather.io/tokens bumped to 0.3.0
    * @leather.io/ui bumped to 1.2.1
  * devDependencies
    * @leather.io/eslint-config bumped to 0.3.0

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/constants bumped to 0.6.0
    * @leather.io/tokens bumped to 0.4.0
    * @leather.io/ui bumped to 1.2.2
  * devDependencies
    * @leather.io/eslint-config bumped to 0.4.0

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/constants bumped to 0.6.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.3.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/constants bumped to 0.6.3
    * @leather.io/tokens bumped to 0.5.2
    * @leather.io/ui bumped to 1.4.0
  * devDependencies
    * @leather.io/eslint-config bumped to 0.5.0

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.4.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.4.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.4.3

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/constants bumped to 0.6.4
    * @leather.io/ui bumped to 1.4.4

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.4.5

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/constants bumped to 0.7.0
    * @leather.io/ui bumped to 1.4.6

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.4.7

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/constants bumped to 0.8.1
    * @leather.io/tokens bumped to 0.6.1
    * @leather.io/ui bumped to 1.6.1
  * devDependencies
    * @leather.io/eslint-config bumped to 0.6.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.6.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.6.3

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.9.1
    * @leather.io/crypto bumped to 1.0.4
  * devDependencies
    * @leather.io/bitcoin bumped to 0.9.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/tokens bumped to 0.6.3
    * @leather.io/ui bumped to 1.6.5

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.7.0

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/tokens bumped to 0.7.0
    * @leather.io/ui bumped to 1.8.0

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.9.2
    * @leather.io/rpc bumped to 2.1.0
    * @leather.io/ui bumped to 1.8.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.9.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.9.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/stacks bumped to 1.0.0

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.14.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.14.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.14.3

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.11.3
    * @leather.io/constants bumped to 0.9.2
    * @leather.io/crypto bumped to 1.4.3
    * @leather.io/stacks bumped to 1.0.3
    * @leather.io/ui bumped to 1.17.2
    * @leather.io/utils bumped to 0.13.3
  * devDependencies
    * @leather.io/bitcoin bumped to 0.11.3

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.24.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.27.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 2.0.0
    * @leather.io/tokens bumped to 0.10.0
    * @leather.io/ui bumped to 1.32.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.21.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.16.2
    * @leather.io/constants bumped to 0.13.2
    * @leather.io/crypto bumped to 1.6.9
    * @leather.io/models bumped to 0.19.1
    * @leather.io/query bumped to 2.22.1
    * @leather.io/rpc bumped to 2.1.16
    * @leather.io/stacks bumped to 1.3.2
    * @leather.io/ui bumped to 1.34.1
    * @leather.io/utils bumped to 0.17.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.16.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.16.5
    * @leather.io/constants bumped to 0.13.3
    * @leather.io/crypto bumped to 1.6.12
    * @leather.io/models bumped to 0.20.0
    * @leather.io/query bumped to 2.22.4
    * @leather.io/rpc bumped to 2.1.18
    * @leather.io/stacks bumped to 1.3.5
    * @leather.io/ui bumped to 1.36.1
    * @leather.io/utils bumped to 0.19.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.16.5

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.16.6
    * @leather.io/constants bumped to 0.13.4
    * @leather.io/crypto bumped to 1.6.13
    * @leather.io/models bumped to 0.21.0
    * @leather.io/query bumped to 2.23.0
    * @leather.io/rpc bumped to 2.1.19
    * @leather.io/stacks bumped to 1.3.6
    * @leather.io/ui bumped to 1.36.2
    * @leather.io/utils bumped to 0.19.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.16.6

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.26.1
    * @leather.io/ui bumped to 1.40.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.41.0

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.2
    * @leather.io/crypto bumped to 1.6.19
    * @leather.io/query bumped to 2.26.3
    * @leather.io/stacks bumped to 1.5.4
    * @leather.io/ui bumped to 1.41.2
    * @leather.io/utils bumped to 0.21.3
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.0.2
    * @leather.io/ui bumped to 1.42.0

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.42.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.4
    * @leather.io/constants bumped to 0.15.0
    * @leather.io/crypto bumped to 1.6.21
    * @leather.io/query bumped to 2.26.5
    * @leather.io/stacks bumped to 1.5.6
    * @leather.io/ui bumped to 1.43.0
    * @leather.io/utils bumped to 0.22.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.4

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.5
    * @leather.io/crypto bumped to 1.6.22
    * @leather.io/query bumped to 2.26.6
    * @leather.io/rpc bumped to 2.3.0
    * @leather.io/stacks bumped to 1.5.7
    * @leather.io/ui bumped to 1.43.1
    * @leather.io/utils bumped to 0.22.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.5

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.44.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.7
    * @leather.io/crypto bumped to 1.6.24
    * @leather.io/query bumped to 2.26.8
    * @leather.io/rpc bumped to 2.4.0
    * @leather.io/stacks bumped to 1.5.9
    * @leather.io/ui bumped to 1.44.3
    * @leather.io/utils bumped to 0.22.4
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.7

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.44.4

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.0.4
    * @leather.io/bitcoin bumped to 0.19.8
    * @leather.io/constants bumped to 0.15.2
    * @leather.io/crypto bumped to 1.6.25
    * @leather.io/models bumped to 0.24.2
    * @leather.io/query bumped to 2.26.9
    * @leather.io/rpc bumped to 2.4.1
    * @leather.io/stacks bumped to 1.5.10
    * @leather.io/ui bumped to 1.44.6
    * @leather.io/utils bumped to 0.22.5
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.8

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.1.0
    * @leather.io/ui bumped to 1.45.0

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.12
    * @leather.io/crypto bumped to 1.6.28
    * @leather.io/query bumped to 2.26.13
    * @leather.io/rpc bumped to 2.5.0
    * @leather.io/stacks bumped to 1.5.13
    * @leather.io/tokens bumped to 0.12.4
    * @leather.io/ui bumped to 1.47.3
    * @leather.io/utils bumped to 0.23.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.12

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.13
    * @leather.io/crypto bumped to 1.6.29
    * @leather.io/query bumped to 2.26.14
    * @leather.io/rpc bumped to 2.5.1
    * @leather.io/stacks bumped to 1.5.14
    * @leather.io/tokens bumped to 0.12.5
    * @leather.io/ui bumped to 1.47.4
    * @leather.io/utils bumped to 0.23.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.13

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.14
    * @leather.io/crypto bumped to 1.6.30
    * @leather.io/query bumped to 2.26.15
    * @leather.io/rpc bumped to 2.5.2
    * @leather.io/stacks bumped to 1.5.15
    * @leather.io/tokens bumped to 0.12.6
    * @leather.io/ui bumped to 1.47.5
    * @leather.io/utils bumped to 0.23.3
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.14

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.15
    * @leather.io/crypto bumped to 1.6.31
    * @leather.io/query bumped to 2.26.16
    * @leather.io/rpc bumped to 2.5.3
    * @leather.io/stacks bumped to 1.5.16
    * @leather.io/tokens bumped to 0.12.7
    * @leather.io/ui bumped to 1.47.6
    * @leather.io/utils bumped to 0.23.4
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.15

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.17
    * @leather.io/crypto bumped to 1.6.33
    * @leather.io/query bumped to 2.26.18
    * @leather.io/services bumped to 1.0.2
    * @leather.io/stacks bumped to 1.5.18
    * @leather.io/tokens bumped to 0.12.9
    * @leather.io/ui bumped to 1.48.1
    * @leather.io/utils bumped to 0.25.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.17

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.26.20
    * @leather.io/services bumped to 1.0.4

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.20
    * @leather.io/crypto bumped to 1.6.36
    * @leather.io/query bumped to 2.26.22
    * @leather.io/rpc bumped to 2.5.7
    * @leather.io/services bumped to 1.1.1
    * @leather.io/stacks bumped to 1.5.21
    * @leather.io/tokens bumped to 0.12.12
    * @leather.io/ui bumped to 1.48.4
    * @leather.io/utils bumped to 0.25.3
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.20

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.21
    * @leather.io/crypto bumped to 1.6.37
    * @leather.io/query bumped to 2.26.23
    * @leather.io/rpc bumped to 2.5.8
    * @leather.io/services bumped to 1.1.2
    * @leather.io/stacks bumped to 1.5.22
    * @leather.io/tokens bumped to 0.12.13
    * @leather.io/ui bumped to 1.48.5
    * @leather.io/utils bumped to 0.25.4
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.21

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.22
    * @leather.io/crypto bumped to 1.6.38
    * @leather.io/query bumped to 2.26.24
    * @leather.io/rpc bumped to 2.5.9
    * @leather.io/services bumped to 1.1.3
    * @leather.io/stacks bumped to 1.5.23
    * @leather.io/tokens bumped to 0.12.14
    * @leather.io/ui bumped to 1.48.6
    * @leather.io/utils bumped to 0.25.5
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.22

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.24
    * @leather.io/query bumped to 2.27.1
    * @leather.io/rpc bumped to 2.5.11
    * @leather.io/services bumped to 1.2.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.24

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.25
    * @leather.io/crypto bumped to 1.6.40
    * @leather.io/query bumped to 2.27.2
    * @leather.io/rpc bumped to 2.5.12
    * @leather.io/services bumped to 1.2.2
    * @leather.io/stacks bumped to 1.5.25
    * @leather.io/tokens bumped to 0.13.1
    * @leather.io/ui bumped to 1.49.1
    * @leather.io/utils bumped to 0.27.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.25

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.27
    * @leather.io/query bumped to 2.27.4
    * @leather.io/rpc bumped to 2.5.14
    * @leather.io/services bumped to 1.3.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.27

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.29
    * @leather.io/constants bumped to 0.17.0
    * @leather.io/crypto bumped to 1.6.42
    * @leather.io/provider bumped to 1.0.1
    * @leather.io/query bumped to 2.27.6
    * @leather.io/rpc bumped to 2.6.1
    * @leather.io/services bumped to 1.4.0
    * @leather.io/stacks bumped to 1.5.27
    * @leather.io/tokens bumped to 0.13.3
    * @leather.io/ui bumped to 1.49.3
    * @leather.io/utils bumped to 0.27.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.29

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.32
    * @leather.io/provider bumped to 1.0.4
    * @leather.io/query bumped to 2.27.9
    * @leather.io/rpc bumped to 2.6.4
    * @leather.io/services bumped to 1.4.3
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.32

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.50.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.36
    * @leather.io/provider bumped to 1.0.8
    * @leather.io/query bumped to 2.29.1
    * @leather.io/rpc bumped to 2.6.8
    * @leather.io/services bumped to 1.4.7
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.36

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.37
    * @leather.io/provider bumped to 1.0.9
    * @leather.io/query bumped to 2.29.2
    * @leather.io/rpc bumped to 2.7.0
    * @leather.io/services bumped to 1.4.8
    * @leather.io/ui bumped to 1.51.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.37

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.38
    * @leather.io/provider bumped to 1.0.10
    * @leather.io/query bumped to 2.29.3
    * @leather.io/rpc bumped to 2.7.1
    * @leather.io/services bumped to 1.4.9
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.38

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.39
    * @leather.io/provider bumped to 1.0.11
    * @leather.io/query bumped to 2.29.4
    * @leather.io/rpc bumped to 2.7.2
    * @leather.io/services bumped to 1.4.10
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.39

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.20.1
    * @leather.io/provider bumped to 1.1.1
    * @leather.io/query bumped to 2.29.8
    * @leather.io/rpc bumped to 2.8.1
    * @leather.io/services bumped to 1.4.14
  * devDependencies
    * @leather.io/bitcoin bumped to 0.20.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.22.2
    * @leather.io/constants bumped to 0.19.0
    * @leather.io/crypto bumped to 1.6.54
    * @leather.io/provider bumped to 1.2.2
    * @leather.io/query bumped to 2.34.0
    * @leather.io/rpc bumped to 2.9.4
    * @leather.io/services bumped to 1.7.1
    * @leather.io/stacks bumped to 1.7.6
    * @leather.io/ui bumped to 1.55.0
    * @leather.io/utils bumped to 0.31.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.22.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.34.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.23.1
    * @leather.io/provider bumped to 1.2.3
    * @leather.io/query bumped to 2.34.3
    * @leather.io/rpc bumped to 2.10.0
    * @leather.io/services bumped to 1.7.3
    * @leather.io/tokens bumped to 0.16.0
    * @leather.io/ui bumped to 1.57.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.23.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.24.1
    * @leather.io/provider bumped to 1.2.5
    * @leather.io/query bumped to 2.34.7
    * @leather.io/rpc bumped to 2.10.2
    * @leather.io/services bumped to 1.7.6
  * devDependencies
    * @leather.io/bitcoin bumped to 0.24.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.35.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.70.0

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.72.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.72.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/tokens bumped to 0.18.1
    * @leather.io/ui bumped to 1.73.1

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/tokens bumped to 0.19.0
    * @leather.io/ui bumped to 1.73.2

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/tokens bumped to 0.20.0
    * @leather.io/ui bumped to 1.73.3

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.31.2
    * @leather.io/crypto bumped to 1.11.2
    * @leather.io/provider bumped to 1.5.3
    * @leather.io/query bumped to 2.41.2
    * @leather.io/rpc bumped to 2.20.2
    * @leather.io/services bumped to 1.25.2
    * @leather.io/stacks bumped to 1.14.2
    * @leather.io/ui bumped to 1.77.2
    * @leather.io/utils bumped to 0.42.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.31.2

## [2.62.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.62.1...@leather.io/mobile-v2.62.2) (2025-08-01)

### Bug Fixes

* navigation bar and padding ([802d636](https://github.com/leather-io/mono/commit/802d636b4d790d20288bf7607fa8fab899e35f67))

## [2.62.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.62.0...@leather.io/mobile-v2.62.1) (2025-07-31)

### Bug Fixes

* small browser issues ([bc0eb7e](https://github.com/leather-io/mono/commit/bc0eb7e3b30abd37d957daeb4d6b3b4e074decdf))

## [2.62.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.61.2...@leather.io/mobile-v2.62.0) (2025-07-31)

### Features

* **mobile:** add formatting options to Balance component ([ddd754c](https://github.com/leather-io/mono/commit/ddd754c31e6b9f842f05dfdebb2822072676506d))
* **mobile:** add required polyfills, set up the currency formatter ([4bfd1ae](https://github.com/leather-io/mono/commit/4bfd1ae7761fffabdf900d536fa8b2c1fb2d46d7))
* **mobile:** update Balance formatting options in relevant places ([6f761af](https://github.com/leather-io/mono/commit/6f761afb9134377d92ccc5ad38860c6c60416e0d))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.31.3
    * @leather.io/crypto bumped to 1.11.3
    * @leather.io/provider bumped to 1.5.4
    * @leather.io/query bumped to 2.41.3
    * @leather.io/rpc bumped to 2.20.3
    * @leather.io/services bumped to 1.25.3
    * @leather.io/stacks bumped to 1.14.3
    * @leather.io/ui bumped to 1.77.3
    * @leather.io/utils bumped to 0.42.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.31.3

## [2.61.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.61.0...@leather.io/mobile-v2.61.1) (2025-07-30)

### Bug Fixes

* browser design qa ([a3a9d63](https://github.com/leather-io/mono/commit/a3a9d636b7765c7eea127703cdc3f5a7c0692518))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.31.1
    * @leather.io/crypto bumped to 1.11.1
    * @leather.io/provider bumped to 1.5.2
    * @leather.io/query bumped to 2.41.1
    * @leather.io/rpc bumped to 2.20.1
    * @leather.io/services bumped to 1.25.1
    * @leather.io/stacks bumped to 1.14.1
    * @leather.io/ui bumped to 1.77.1
    * @leather.io/utils bumped to 0.41.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.31.1

## [2.61.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.60.0...@leather.io/mobile-v2.61.0) (2025-07-28)

### Features

* add bottom tab nav ([3930bf1](https://github.com/leather-io/mono/commit/3930bf1edde2458737b3d2700e19ec26aa4a2a66))
* add dapp screen ([a8956ac](https://github.com/leather-io/mono/commit/a8956acbc69a120186c6fb6556801bd484c47795))
* add min max fns to calc money ([62dc157](https://github.com/leather-io/mono/commit/62dc157ada4aaa76b4a054861264748de4f04d4a))
* add new tracking events for pooled/liquid stacking ([178c833](https://github.com/leather-io/mono/commit/178c83368688d1f98135d765bc260830edf016e0))
* add remaining token details data to services ([e35f89b](https://github.com/leather-io/mono/commit/e35f89b528fb9b26851767e2263093fc3b457b2d))
* adds locale to token description service call ([ef239e8](https://github.com/leather-io/mono/commit/ef239e86f05ea734ad76f0847bb8600a4d86ca1b))
* authenticate tx broadcast requests to hiro ([bf85738](https://github.com/leather-io/mono/commit/bf85738b804a4db65cfd4daa39cd5fa45211c325))
* browser back button ([65f0801](https://github.com/leather-io/mono/commit/65f08014d925aea9cf928ee32f9d8fd1b6e9c6eb))
* browser loading ([587a622](https://github.com/leather-io/mono/commit/587a6224e859f11e61d6390e4dc44110a2444eb8))
* cms integration ([1f4ce37](https://github.com/leather-io/mono/commit/1f4ce379d7606dea540e24349a1de4122c7a0caf))
* commit po files and ensure we upload them as the translation source of truth for crowdin ([43089ce](https://github.com/leather-io/mono/commit/43089ce176eb80935e0df807e986ce722672cf79))
* consolidate http cache config ([7226d99](https://github.com/leather-io/mono/commit/7226d998f8cfa83ce78c5055ea25f5a4165532a9))
* delete search text button ([1d8ab42](https://github.com/leather-io/mono/commit/1d8ab42b7dcf1b611acca4d6cf6a6f238b71c096))
* eas updates ([1169ac4](https://github.com/leather-io/mono/commit/1169ac446923cd15bac6e384afdb06c9442cd8fe))
* enhance utxo model ([b23fdd5](https://github.com/leather-io/mono/commit/b23fdd5eef83c923ce36ef99a1164071e2b6f035))
* expo sdk 53 ([476c547](https://github.com/leather-io/mono/commit/476c5476b73b03d8e008d9ed04594aa53d7bd97e))
* implement getInfo and supportedMethods sip30 ([305f084](https://github.com/leather-io/mono/commit/305f08405973944f1f0ed0caae62179f6093c827))
* integrate consolidated token api endpoints ([5b096f3](https://github.com/leather-io/mono/commit/5b096f35a22bd048ddc3716529924c33da2f3151))
* latest web searches first ([2d2cb92](https://github.com/leather-io/mono/commit/2d2cb923f78bfff88705c5929d933c1a55c8a59d))
* **mobile:** add account icon randomization ([015a479](https://github.com/leather-io/mono/commit/015a47968193713f136474def4dc1698ce5dea25))
* **mobile:** add analytics tracking to action bar items ([6894d05](https://github.com/leather-io/mono/commit/6894d058e7e8cca35292ba3049266f0f88d449ed))
* **mobile:** add analytics tracking to Receive flow ([91ca7a6](https://github.com/leather-io/mono/commit/91ca7a6c103adf2a4591e920e5df18d5fc8598d1))
* **mobile:** add analytics tracking to Send flow ([ab31acf](https://github.com/leather-io/mono/commit/ab31acf47a9b590bf26abb956218ea4ec853ff27))
* **mobile:** add display preference override to account address ([9ddec3a](https://github.com/leather-io/mono/commit/9ddec3ae6526850796195e7adff60099904a3794))
* **mobile:** add earn stacking widget, ref LEA-2515 ([cd6dc22](https://github.com/leather-io/mono/commit/cd6dc223e01d2a786ba3911114c4db0f6437c388))
* **mobile:** add logic for recipient suggestions and search ([979f1fa](https://github.com/leather-io/mono/commit/979f1faa08da3c0ed7f504b74f76824acb8767f7))
* **mobile:** add paste button to recipient selector in Send ([2167604](https://github.com/leather-io/mono/commit/2167604e20add8681510478ba5c765b1bd73ea44))
* **mobile:** add QR code to receive ([eb69887](https://github.com/leather-io/mono/commit/eb69887c819a70da53e4e71c7fe985ef84dac118))
* **mobile:** add QR scanning to Send ([fb4c703](https://github.com/leather-io/mono/commit/fb4c703af9c8394e3fae45a5e04ef5716d240b1f))
* **mobile:** add recipient selector guard ([53d1c12](https://github.com/leather-io/mono/commit/53d1c1265d897b2cedd0c54b1d4478832c54a075))
* **mobile:** add recipient selector layout and a hook ([a988d93](https://github.com/leather-io/mono/commit/a988d93a98e7b2f536e8cf810e5f0d050cc236e2))
* **mobile:** add relative date to recipient recents ([e3e09d3](https://github.com/leather-io/mono/commit/e3e09d37d0a4264bf5346f0326cc0d911509c918))
* **mobile:** add requester info to approval flows ([0d06c71](https://github.com/leather-io/mono/commit/0d06c71b21ff816836f4f2e0727c139dda968966))
* **mobile:** add search empty state to the recipient flow ([ef3f5d9](https://github.com/leather-io/mono/commit/ef3f5d98d09a533d7fa07757dca3950053063cf8))
* **mobile:** add send form error view ([ffc0f23](https://github.com/leather-io/mono/commit/ffc0f233f2bc9931a183659050dfb59f234d8907))
* **mobile:** earn marketing cards, ref LEA-2515 ([d67ebb5](https://github.com/leather-io/mono/commit/d67ebb532c5f798b5fe0fac5fb03af94c6b8b60d))
* **mobile:** implement token details, ref LEA-3015 ([7dc28af](https://github.com/leather-io/mono/commit/7dc28af0b0eaed78a9f63b0413d63de3ae000de6))
* **mobile:** minus sign ([52c64d7](https://github.com/leather-io/mono/commit/52c64d71317309b53646cee2a2f2f6b326e72ad1))
* **mobile:** pre-select account when Receive is opened from Account screen ([97fd22b](https://github.com/leather-io/mono/commit/97fd22bede1e0eb4de2aaee9167a38bd3dc8b8bd))
* **mobile:** redesign approver ([fcafb18](https://github.com/leather-io/mono/commit/fcafb187e46c403421bafb3c1630d53719e50482))
* **mobile:** update native icon button ([70ae491](https://github.com/leather-io/mono/commit/70ae491ff48ee47b302f033d62e1c95589c1769e))
* **mobile:** update recipient suggestion item design ([0d4533e](https://github.com/leather-io/mono/commit/0d4533e842d0ea39191156d249f70eb467cbde26))
* move browser to browser tab ([b9be452](https://github.com/leather-io/mono/commit/b9be4522a14ed1ff6692dbf3161079a4fa5698ac))
* prevent missing metadata refetch ([955dcfc](https://github.com/leather-io/mono/commit/955dcfcf79a17a9fc956f150644d9f2e09430fba))
* send receive buttons ([b98112f](https://github.com/leather-io/mono/commit/b98112faca0091f6ee1e1bcb562531f2923144a2))
* sentry ([9243cb8](https://github.com/leather-io/mono/commit/9243cb87cfb798a738726e2283a3e6553448245f))
* show app icons ([955f97f](https://github.com/leather-io/mono/commit/955f97f7b41d6208cc3540662147b2dc90c43f64))
* sip30 deploy and call contracts ([16d69dc](https://github.com/leather-io/mono/commit/16d69dc3658545a06ce0555fd46cdf1da139e26e))
* sip30 get addresses ([b125082](https://github.com/leather-io/mono/commit/b1250823adddc123124fefe47c87bb5338703f8a))
* sip30 message signing ([52f4239](https://github.com/leather-io/mono/commit/52f42397ad47db11b2dc826fd63bb01d0ab4c545))
* sip30 sendTransfer ([4fc910e](https://github.com/leather-io/mono/commit/4fc910e5b44e839669a2695a6ff0c720a9ccc145))
* sip30 transfers ([502c825](https://github.com/leather-io/mono/commit/502c825e8d5e261dbe991315c0aaa2d6f78f00b2))
* split btc balances by address type ([0dcf930](https://github.com/leather-io/mono/commit/0dcf930a4f4b4c45ff6aa16399babfe9d1afea22))
* stx_signTransaction (part 2) ([8315231](https://github.com/leather-io/mono/commit/8315231d1ef4f305398b0ccf4a546e0e25582ee3))
* support all currencies as market data base ([90f26c6](https://github.com/leather-io/mono/commit/90f26c60bdb36851180d707ad52e14002d8a9942))
* support btc in conversion unit ([3cf019a](https://github.com/leather-io/mono/commit/3cf019a17c4e6a9497cccbe646614fa2e8868c5e))
* **ui:** preselect account when opening Send from account screen ([5b50352](https://github.com/leather-io/mono/commit/5b503525bc09ff5d14334c691fd785655c3d4082))

### Bug Fixes

* activity title ([910d6f9](https://github.com/leather-io/mono/commit/910d6f98870cc3a8dd58b0f3b7c8f27479447e93))
* adding account stays loading on failed auth check ([c101da4](https://github.com/leather-io/mono/commit/c101da459a6dfa570b996db106b4a214cd6a7bb4))
* android content inset ([49c9c04](https://github.com/leather-io/mono/commit/49c9c04204ef895645aa661d58c1e9dcdbaa1bb0))
* android dapp crash ([a5dc417](https://github.com/leather-io/mono/commit/a5dc41717f717ecfdfc03d6e349a38de5d7040fe))
* android navigation and blurview ([f516f32](https://github.com/leather-io/mono/commit/f516f323f98087f5bc8f9b7b4b8644f97ef3d660))
* android sluggish sheet ([db6f7fe](https://github.com/leather-io/mono/commit/db6f7fe4dae974f4f37f570830dbca4865b889f0))
* approver buttons get lost sometimes ([1654bc7](https://github.com/leather-io/mono/commit/1654bc709ad99f904d5a035525e0a0148ed21f5c))
* approver disabled confirm ([e4f4bbc](https://github.com/leather-io/mono/commit/e4f4bbcd7b2b6b9d4b76de9a5a454ab69d6ee0ef))
* assets ([a3b7a95](https://github.com/leather-io/mono/commit/a3b7a95cc8d7d2d61ba12c60b6fcfc0185189881))
* back handler for android ([59795ce](https://github.com/leather-io/mono/commit/59795ce21b485e46acbfafa02dfd844a4e6a5782))
* bottom tab nav ([807c528](https://github.com/leather-io/mono/commit/807c5283e95632ce28b85cfa2eba78e270cfb213))
* browser footer blocking website ui ([50e529b](https://github.com/leather-io/mono/commit/50e529bff7c90eca83a9c2eaabc624dba9f0d9f9))
* browser illustration colors ([b948cff](https://github.com/leather-io/mono/commit/b948cff23dc6bff2891a2e810ce06fafc930c302))
* browser input ([4ca8ef4](https://github.com/leather-io/mono/commit/4ca8ef4cf0cc15df6b450c1c1e0c7a9fb07d93ee))
* browser issues ([af47760](https://github.com/leather-io/mono/commit/af477602e47ee8a90fa75987d57e64909d7ebb34))
* browser linking ([fc492bb](https://github.com/leather-io/mono/commit/fc492bb6d4337fff9abc16a3b3a805d38cc010e6))
* build ios app on xcode 16 ([1b21c09](https://github.com/leather-io/mono/commit/1b21c09a772eadf87283edbe5e3d54300be9a73d))
* code signing on dev ([ea04986](https://github.com/leather-io/mono/commit/ea04986ae5d43705da28d46510ad9ed5869aeb1a))
* collectibles width ([1bc3734](https://github.com/leather-io/mono/commit/1bc37344caaab5f7f9d0d60a09abab1803748797))
* dapp feature flag ([1561d66](https://github.com/leather-io/mono/commit/1561d667cc6b4eecd6f94087daa96ea5f88543c0))
* delete btc balance release flag ([1940991](https://github.com/leather-io/mono/commit/1940991bedf8b037da82bbf532e6ede3e54bb73e))
* delete dev console ([587cd6a](https://github.com/leather-io/mono/commit/587cd6a54321487011a34c736b00cbe1b1a3fec1))
* dev builds ([9f9857e](https://github.com/leather-io/mono/commit/9f9857edc5514e60f70e3c7fcd49405a1606cd3a))
* disable account reorder for now ([38ac998](https://github.com/leather-io/mono/commit/38ac9984835482a8966e929cc087a5929d297d75))
* don't show activity button when app has no wallets ([d737ddf](https://github.com/leather-io/mono/commit/d737ddf21e293abd806a98fc635a7383e470706c))
* dont go to wrong url ([2a49d67](https://github.com/leather-io/mono/commit/2a49d670ca2d6b5a3030bd42ccc8f4d4708e4d53))
* downgrade React from 19.1 to 19.0.0 ([051b6ae](https://github.com/leather-io/mono/commit/051b6aeb07464e8db2dc5179311a2c4767b4eabc))
* drag-down-to-close and no back button in token details ([6acd2c1](https://github.com/leather-io/mono/commit/6acd2c196caa387c53910f0e65e23c71299e356a))
* dragging browser ([4941bb6](https://github.com/leather-io/mono/commit/4941bb60ecbf10bddde44963e6ad5b2ae1a966c4))
* eas builds ([7d5e7ba](https://github.com/leather-io/mono/commit/7d5e7ba68f03256b886ccb5df5fc3189de852b88))
* eas code signing ([ba86e18](https://github.com/leather-io/mono/commit/ba86e1878c8f2a2c5299933eff0acc24f680ce0e))
* empty activity ([8c72e81](https://github.com/leather-io/mono/commit/8c72e8174eb6267556c9a4fa4e78d17038c950e6))
* ensure we set proper border radius and use container on browser, closes LEA-2492 ([3c12795](https://github.com/leather-io/mono/commit/3c127952414f03871057b84d6b2dde471690b163))
* explore button ([6370d9f](https://github.com/leather-io/mono/commit/6370d9fce2edec98fe62917de27e2a527c63f9be))
* image and icon colors ([fc9fc0a](https://github.com/leather-io/mono/commit/fc9fc0a02ce78cbd9acc0b058282f3b081baf417))
* linking to browser instead of safari ([34e9ff2](https://github.com/leather-io/mono/commit/34e9ff22b0a0522d5b1dc2729a5eb34b868d58bc))
* metro update ([70c57e7](https://github.com/leather-io/mono/commit/70c57e7d1052a74d47f976a14eaa872deace3d96))
* mobile builds ([66d31cb](https://github.com/leather-io/mono/commit/66d31cb3052e0254d16756cf38d20a2d71bf5903))
* **mobile:** activity ui updates, ref ENG-37 ([1b2415a](https://github.com/leather-io/mono/commit/1b2415a4b527f16ad8d7e524990b7feaf8361eed))
* **mobile:** add border and shadow to browser search bar ([4b17733](https://github.com/leather-io/mono/commit/4b17733366daa436d9645f1612349faf59305601))
* **mobile:** add border to browser recents screenshots ([65adeac](https://github.com/leather-io/mono/commit/65adeace6f1dbff69987fb4f2f26c5f010a5b1b5))
* **mobile:** add border to secret key wrapper ([d80c348](https://github.com/leather-io/mono/commit/d80c3481fa9577bc5325977c91260b970e2d61d6))
* **mobile:** add custom retry logic for queries ([dd4cc0a](https://github.com/leather-io/mono/commit/dd4cc0ad44f32b2e35f19dc9fc1daa6f05630db6))
* **mobile:** add fill animation to QR reticle ([da91e46](https://github.com/leather-io/mono/commit/da91e467c7564fb27a9f416010d914866f150c99))
* **mobile:** add FlashList to Activity to improve performance ([2f6d4fc](https://github.com/leather-io/mono/commit/2f6d4fc472cd6ef137f03e7dff9d9aa025968816))
* **mobile:** add guards against undefined bitcoinAccounts if wallets deleted, ref ENG-41 ([73c1a28](https://github.com/leather-io/mono/commit/73c1a28de5076f6feba6923afbbcb9bb91835d5b))
* **mobile:** add new collectible designs, ref ENG-33 ([c29a670](https://github.com/leather-io/mono/commit/c29a6707aeecf7f7ceb90c973819d0ee3c1cd7e0))
* **mobile:** add new key for Stacks layer 2, ref PRO-23 ([177a9c5](https://github.com/leather-io/mono/commit/177a9c54f7a0e1f52a1ef026c6aab0edd90dd30f))
* **mobile:** add new token balance designs, ref ENG-33 ([a002e98](https://github.com/leather-io/mono/commit/a002e988ba5e2ed11f1be7a6ab9734e40a0efdfb))
* **mobile:** add sentry DSN ([7a3df28](https://github.com/leather-io/mono/commit/7a3df2892fb470e9bcf222995427f901f2fb8615))
* **mobile:** add text labels to action bar and sheet headers, ref PRO-13 ([89d69c3](https://github.com/leather-io/mono/commit/89d69c3ddebcac5b6c03f71ed0e5f4d448780a37))
* **mobile:** add vertical padding to text input ([105a3b3](https://github.com/leather-io/mono/commit/105a3b350bd78e6cb7f47d0ac5484855b725b8a1))
* **mobile:** add wallet name to account page, ref LEA-2497 ([38f9de5](https://github.com/leather-io/mono/commit/38f9de58537a012a5f7b2d6eaba7be447657bbee))
* **mobile:** allow users to access account settings from account page, ref PRO-17 ([2362f9f](https://github.com/leather-io/mono/commit/2362f9f3c57cb9ffdbffe8fbca1a8ffe22906be0))
* **mobile:** auto-show guard sheet on severity change ([033e10d](https://github.com/leather-io/mono/commit/033e10d033f3b98d1d123315076dfa50530ca2ec))
* **mobile:** banish fiat from the app, ref ENG-109 ([a5fccff](https://github.com/leather-io/mono/commit/a5fccff32536f4bf93cd4391e78f24d3624d1c5b))
* **mobile:** bring back action bar, tweak the design ([3d3e808](https://github.com/leather-io/mono/commit/3d3e8087ae7f99340fd6e313bead1f8b0e8d5be9))
* **mobile:** change approver BG and add border to some sections, ref LEA-2546 ([ad8e040](https://github.com/leather-io/mono/commit/ad8e040f79a93184b408ae754c23be59b46848e8))
* **mobile:** change backup text to remove collectibles, ref PRO-24 ([5c54d2d](https://github.com/leather-io/mono/commit/5c54d2d3cda50c051dc0ef7007e8f8f901c67322))
* **mobile:** change bg colour of approver header, ref LEA-2546 ([a40aef1](https://github.com/leather-io/mono/commit/a40aef17a3e20ea8887122becafa698f5511dcbb))
* **mobile:** change spelling on Enrol to Enroll, ref LEA-2985 ([cf720ae](https://github.com/leather-io/mono/commit/cf720aea6673cd4fdec63fa3a5bcc38819ca18c3))
* **mobile:** disable external psbt fee editing, closes LEA-2679 ([eaf6a15](https://github.com/leather-io/mono/commit/eaf6a15669167244e5aab8a7d748266e6f4b72aa))
* **mobile:** display accounts with empty balances in Send ([9fe5d4f](https://github.com/leather-io/mono/commit/9fe5d4fad1232529c58c499aca1aff69180437ed))
* **mobile:** display locked STX balance, ref LEA-2627 ([5a6f421](https://github.com/leather-io/mono/commit/5a6f4213a5f3fda9f1557985a56fcefc975393d7))
* **mobile:** display principal amount in addition to total spend in approver ([7e5c6dc](https://github.com/leather-io/mono/commit/7e5c6dcdda9f3197b358a83c61a8770eac60e17b))
* **mobile:** don't show avatar border for SIP-10 or runes, ref ENG-77 ([4f76078](https://github.com/leather-io/mono/commit/4f760786d02e8b7ab32c83cf24bda8d876315782))
* **mobile:** ensure QR scanning error only triggers once ([725a84e](https://github.com/leather-io/mono/commit/725a84ece6d034845f916485024d51c569d0c3f1))
* **mobile:** ensure that deriveTotalAccountAddresses is filtered by active accounts, ref LEA-2623 ([24bd714](https://github.com/leather-io/mono/commit/24bd7147e401213f57360809b59f5a9b389dd3a3))
* **mobile:** feature flag FeeBadge until fully implemented, ref PRO-77 ([7ba7bd5](https://github.com/leather-io/mono/commit/7ba7bd5babd57415f6a9b33f1ae4ca1b14023bd4))
* **mobile:** feature flag runes pending long token handling, ref DES-28 PRO-14 ([944b663](https://github.com/leather-io/mono/commit/944b6633c66efe56d7489970efb5fcdbd769924f))
* **mobile:** filter hidden accounts from receive ([967905e](https://github.com/leather-io/mono/commit/967905e511d7669062b831c4f89385043c2e4e74))
* **mobile:** filter send flow account selection by selected asset ([c0156a8](https://github.com/leather-io/mono/commit/c0156a8b65abc0dfb8ac76e7f2bb623be8b93547))
* **mobile:** fix account initialization in send ([c788e62](https://github.com/leather-io/mono/commit/c788e622df02bdfd7395c2900ea3df185e748831))
* **mobile:** fix alignment of avatars, ref LEA-2472 ([83632ad](https://github.com/leather-io/mono/commit/83632ad89bd0bd3aaad48c58b5990509e65b945b))
* **mobile:** fix amount field value and form validation error message flickering ([2690ff4](https://github.com/leather-io/mono/commit/2690ff45af60fcccd57133b6fd0085e02b472683))
* **mobile:** fix animated headers, ref LEA-2461 ([c93b2d5](https://github.com/leather-io/mono/commit/c93b2d5422f1834961852fa2cfe8765d76fa1fce))
* **mobile:** fix inactive browser search input appearance ([0a0041a](https://github.com/leather-io/mono/commit/0a0041a64b38b218854324dfe51574fb68d9d2bf))
* **mobile:** fix lingui bug with duplicate translation ([4f68981](https://github.com/leather-io/mono/commit/4f68981199b59f8806bf5049cf17440eb8350b85))
* **mobile:** fix logo not rendering on QR codes ([087c19c](https://github.com/leather-io/mono/commit/087c19c479d4328e21df16f40e34d61710153860))
* **mobile:** fix padding of network label and settings icon, ref LEA-2471 ([db4fcf5](https://github.com/leather-io/mono/commit/db4fcf5edcf8a30c9cf9951dc1381c55306f7d71))
* **mobile:** fix QR camera entry animation ([4c6bde7](https://github.com/leather-io/mono/commit/4c6bde7815b663858afde49b574f75944d26fab7))
* **mobile:** fix QR scanner reticle positioning ([0b36e12](https://github.com/leather-io/mono/commit/0b36e12eef28a46af25beabab7b9c950c39757d0))
* **mobile:** fix recent recipient suggestion order ([8535474](https://github.com/leather-io/mono/commit/853547444149b90a64305bfea4c830b22cb9d436))
* **mobile:** fix recipient sheet background color ([af81731](https://github.com/leather-io/mono/commit/af81731003710adc13e52531a4b24570b4dcc42e))
* **mobile:** fix sheet navigation analytics, add base prefix ([626556c](https://github.com/leather-io/mono/commit/626556cfff0df500fa959e84db6233a9b439d1e3))
* **mobile:** fix size of activity list item text, ref ENG-109 ([bcc4556](https://github.com/leather-io/mono/commit/bcc45563dfb45ac461dd53ed3d9ec2b2a0f8855a))
* **mobile:** fix the recipient address validation helper ([ddf7f2a](https://github.com/leather-io/mono/commit/ddf7f2a72cbc3a2a1fb9fe15bee9249dfba378c9))
* **mobile:** fix the recipient address validation helper again ([4d3b10c](https://github.com/leather-io/mono/commit/4d3b10c7994af42ff2420952fffa4396d9240a52))
* **mobile:** fix toast padding ([334bb77](https://github.com/leather-io/mono/commit/334bb7700b35c0727cb04101cb9193223f3fda84))
* **mobile:** fix wallets empty state spacing ([a635ea1](https://github.com/leather-io/mono/commit/a635ea13d52eb89f4f830f9a5f5df372cbd79746))
* **mobile:** fix width of empty browser text ([9815a7e](https://github.com/leather-io/mono/commit/9815a7e5f1887ea50749cba390972a04f3ae5c09))
* **mobile:** go to account page on press of account card on settings ([cdeb21d](https://github.com/leather-io/mono/commit/cdeb21d7e1ab23d35ae52b597073455a92eac331))
* **mobile:** hide back button on Receive asset selection unless navigated from account selection ([1f4eb34](https://github.com/leather-io/mono/commit/1f4eb3453005c4bbf94e7e1202257135ad58a984))
* **mobile:** if account hidden go home on back from account page, ref LEA-2623 ([4b04855](https://github.com/leather-io/mono/commit/4b0485526918ed78684707b28444484829d5288b))
* **mobile:** loading states, balance error handling and expo route refactor, ref LEA-1726 ([7f2485d](https://github.com/leather-io/mono/commit/7f2485d048f3694482fbcc8a7add393cd947f3d9))
* **mobile:** make explorer links adapt to network, ref LEA-2582 ([5aa152d](https://github.com/leather-io/mono/commit/5aa152d027a1813def4f40f727eb9ec1cdff8c0d))
* **mobile:** make explorer links adapt to network, ref LEA-2582 ([633e424](https://github.com/leather-io/mono/commit/633e424735c0314f28f208ac6c41ed4f0f35677b))
* **mobile:** make sure approver container takes up full height ([79cb453](https://github.com/leather-io/mono/commit/79cb45378d4e0b5ef8fde5b7fde10ab5587b70f5))
* **mobile:** make sure we can handle exponential values in formatMoney, ref LEA-2629 ([507dda1](https://github.com/leather-io/mono/commit/507dda19cc702301c38ddeb19469a76df9bcf9a1))
* **mobile:** match "add wallet" sheet to design ([20b6e43](https://github.com/leather-io/mono/commit/20b6e436984d88ddd39d9b9cddc870a631990a84))
* **mobile:** match "secure your wallet" page to design ([c0888c1](https://github.com/leather-io/mono/commit/c0888c12640e42d2d8e812a0db15071f166ee1b6))
* **mobile:** only enable the backup confirmation button after revealing the secret key ([ca30066](https://github.com/leather-io/mono/commit/ca3006693631ab3fdbb6318db8050344fb512263))
* **mobile:** only show receive success as green, ref LEA-2646 ([b2460bb](https://github.com/leather-io/mono/commit/b2460bbb1af2a88de78175b7bf7cac501cfb6523))
* **mobile:** pass prop to simplify isQuoteCurrency, ref ENG-109 ([f87c583](https://github.com/leather-io/mono/commit/f87c583190ba632dc65fe78dd67b52359c22198d))
* **mobile:** prevent useBitcoinAccounts from crashing on wallet deletion, ref ENG-41 ([f0c2ad0](https://github.com/leather-io/mono/commit/f0c2ad0ed68a0c83e41e83b83a4c6d3fddc50e50))
* **mobile:** re-add FlashList resolutions to not crash the build ([5e0440e](https://github.com/leather-io/mono/commit/5e0440e494cc0f14277a1a01e41ec46396f5be29))
* **mobile:** refactor feature flags, gate collectibles and waitlist, ref ENG-16 PRO-12 ([d05bdae](https://github.com/leather-io/mono/commit/d05bdae35b6cb440d84cd64d9968a4af50ad1b11))
* **mobile:** remove gap in ItemLayout for activity list ([5a72a3a](https://github.com/leather-io/mono/commit/5a72a3a96e5eb49ac7c106a62aa3d490cff88c5a))
* **mobile:** remove header icon from sheets, ref LEA-1834 ([fca6ad8](https://github.com/leather-io/mono/commit/fca6ad82c2b84ea16e872aca5d150c05f01bdf2e))
* **mobile:** remove text measurement logic from amount field ([0f8233b](https://github.com/leather-io/mono/commit/0f8233b9b61b599c5465f77e080396cb7f0d2f0c))
* **mobile:** remove unused images ([552ab41](https://github.com/leather-io/mono/commit/552ab41f40b2a7ec8eb9dc23fe008a78b425b762))
* **mobile:** replace activity status indicator icons, ref ENG-37 ([e3663ab](https://github.com/leather-io/mono/commit/e3663ab9d0b2964470d38363285b6eb3f2f9a0b1))
* **mobile:** replace create wallet animations ([11a100e](https://github.com/leather-io/mono/commit/11a100ee76a4855912fb10d4a0f45a9a39c6eb51))
* **mobile:** replace createMoneyFromDecimal with createMoney in stx transfer hooks ([d79c87b](https://github.com/leather-io/mono/commit/d79c87b533e52ad559e75e50ee5a384a8312c121))
* **mobile:** replace image stickers, ref ENG-110 ([08b1ed7](https://github.com/leather-io/mono/commit/08b1ed7beafff5d1aec675891222392c6a96273b))
* **mobile:** revert change approver BG and add border to some sections, ref LEA-2546 ([7830ee4](https://github.com/leather-io/mono/commit/7830ee49041b22d989fd493aa5a5baf50f12c9ef))
* **mobile:** revise Send approver title ([30e75b3](https://github.com/leather-io/mono/commit/30e75b38bbae0b29375977d9d2978cecbad5aa7d))
* **mobile:** roll back not found page to appease lint, ref LEA-2562 ([7caaedf](https://github.com/leather-io/mono/commit/7caaedfd5bfaad21cadb223ebc4e8540d3f48437))
* **mobile:** rollback change to fiatCurrencyPreference in state, ref ENG-109 ([fb4c519](https://github.com/leather-io/mono/commit/fb4c5192d9c81f404ce9d500ffd75462abb1b2a0))
* **mobile:** run lingui compile in strict mode to catch errors ([5dfe730](https://github.com/leather-io/mono/commit/5dfe730e889dbfb46439eeb99cdec4baaaf8d1dd))
* **mobile:** show home activity icon in all builds, ref PRO-25 ([0bd34c3](https://github.com/leather-io/mono/commit/0bd34c3c5a50782cb74cc9e6ffb667820dd46953))
* **mobile:** simplify activity implementation restricting to OnChain types, ref LEA-2473 ([67abe59](https://github.com/leather-io/mono/commit/67abe59823c45f86e8567ffe25172fd6f5f47d4a))
* **mobile:** sort tokens, add FlashList for performance, ref LEA-2310 ([633e424](https://github.com/leather-io/mono/commit/633e424735c0314f28f208ac6c41ed4f0f35677b))
* **mobile:** sort tokens, add FlashList for performance, ref LEA-2310 ([3be69b7](https://github.com/leather-io/mono/commit/3be69b7bdb2cc97c5a408de2345ed8d0db666a3a))
* **mobile:** swap out stickers, LEA-2592 ([fe41b78](https://github.com/leather-io/mono/commit/fe41b786e64062871ecad447e74072e57bb299da))
* **mobile:** truncate long token names with ellipsis, ref ENG-33 ([319c95e](https://github.com/leather-io/mono/commit/319c95ea09a0c47975fdd1ab7c85730001453d92))
* **mobile:** update activity widget styles, ref LEA-2473 ([7ae695d](https://github.com/leather-io/mono/commit/7ae695d224bbc707ce751bf8f128722e09351e7b))
* **mobile:** update asset details screen in Receive to match the design ([49d7cf0](https://github.com/leather-io/mono/commit/49d7cf0d7284e02887c6f88d40139a6491b35a80))
* **mobile:** update max amount in Send form on recipient change ([f1ac38b](https://github.com/leather-io/mono/commit/f1ac38baf0dd8288ad2ae512ec307c2ce925180e))
* **mobile:** update NSPrivacyAccessedAPIType value in app config ([5a181b4](https://github.com/leather-io/mono/commit/5a181b431d3a96b4de7bc03de0c469973debe828))
* **mobile:** update transaction time estimates to match extension, ref LEA-2703 ([d2220d8](https://github.com/leather-io/mono/commit/d2220d86e41e5a53c76c60c0c92bf6be7869e7e8))
* **mobile:** update ui copy, ref LEA-2595 ([a5f93b5](https://github.com/leather-io/mono/commit/a5f93b5fceeb6137eb6ed39690dbf48d7141b144))
* **mobile:** use 2px border with on browser tabs ([e3647b1](https://github.com/leather-io/mono/commit/e3647b1720195e353cf030678de8ddebfc2efc14))
* **mobile:** use availableUnlockedBalance for STX in account selection screen, ref LEA-2644 ([deddbcf](https://github.com/leather-io/mono/commit/deddbcf9f5bd71fa44c44553535ecd49c6eebf65))
* **mobile:** use correct action bar gradient stop color ([f455976](https://github.com/leather-io/mono/commit/f455976e5f055e4f587cc44ce41be142ca16cb26))
* nonce error ([7537f93](https://github.com/leather-io/mono/commit/7537f9335560e9cb11bea1c1d51150fbd5429c56))
* only show send/receive buttons when there are wallets in the app ([6bca826](https://github.com/leather-io/mono/commit/6bca8266ff5a340b0311c9d8806bcd54af0f094d))
* open windows inside webview ([b65e92f](https://github.com/leather-io/mono/commit/b65e92f46dea6d67f07be9f2d9f75d9496bd36fc))
* premature nonce error ([6f0902f](https://github.com/leather-io/mono/commit/6f0902fb5e48474d15cf50da0d5da1c0bacfbfe7))
* release please update app config ([1080402](https://github.com/leather-io/mono/commit/10804027312eb861ecb8ac9153d417c3b147f5fb))
* remove redundant checks from address validation ([7da51a1](https://github.com/leather-io/mono/commit/7da51a18a7136d26738fd9b43a5d3eb2d3a4a723))
* remove Sentry for now ([7ec6a5e](https://github.com/leather-io/mono/commit/7ec6a5e981d7a766642156ca0a55145cf00b351d))
* remove suggested tab and earn opportunities ([29cacc4](https://github.com/leather-io/mono/commit/29cacc42a35603b4a91d2934d437ab8e081286c8))
* reset wallet route ([f5969a4](https://github.com/leather-io/mono/commit/f5969a45a9d2faaf43fee8c15ca370b7aff6005b))
* revamp splash screen ([4121857](https://github.com/leather-io/mono/commit/412185749c7783c709248f25b47a851a7b1c1bf6))
* revert change to format money ([37d6044](https://github.com/leather-io/mono/commit/37d604476d51b949dffc1b7f0fef2698766404f2))
* rip action bar ([fce8622](https://github.com/leather-io/mono/commit/fce86229714bc0e74fdb163429631e1d5e9ba157))
* sheet children unmount issue ([68f886d](https://github.com/leather-io/mono/commit/68f886de82bed710652e58fd58d7ef90ae1526fa))
* signing account ([ab18474](https://github.com/leather-io/mono/commit/ab18474ce964c4c39e1317bbde88099f1844ab27))
* tab bar navigation height ([e9c7aad](https://github.com/leather-io/mono/commit/e9c7aad40865b9d2f0bf8e30c494585c96ed06d7))
* **ui:** decrease sheet header height ([fa50c03](https://github.com/leather-io/mono/commit/fa50c03d37e8b0221137ecf927f20c73bc46ef04))
* **ui:** support children as render prop in bottom sheet ([fa70b4d](https://github.com/leather-io/mono/commit/fa70b4dce414e06593981a9fe012ea014adfdeaf))
* update border radius on search bar ([e3108cb](https://github.com/leather-io/mono/commit/e3108cb5ae0e45150a476d14bff4ed7dfb12d9c5))
* update browser suggested tab ([7226bb0](https://github.com/leather-io/mono/commit/7226bb071c6bd3e7a4aa9858920e4d4b2955157a))
* update browser ui ([925f37f](https://github.com/leather-io/mono/commit/925f37f90b73eb22a0ac55247f099445823e9f26))
* update design for connections tab ([49d2ab5](https://github.com/leather-io/mono/commit/49d2ab5056a6a131643276a2b11edcf6eeb0efcd))
* update release please manifest ([1fe588f](https://github.com/leather-io/mono/commit/1fe588faa6d18fdbd912030013e22a6264bfed19))
* update search bar footer ([390c982](https://github.com/leather-io/mono/commit/390c9827c6a12d6d29a38b6f8274abc65643e0fe))
* update tab bar nav buttons ([47dde10](https://github.com/leather-io/mono/commit/47dde10271334e49a4396454ca70a67f57b7eb04))
* update translations ([093b2fc](https://github.com/leather-io/mono/commit/093b2fcede12da41d814747b058670e897c5b3f7))
* url search bar bug ([c46f0ee](https://github.com/leather-io/mono/commit/c46f0ee8514a604736fb9ef0b9f1eff59080189b))
* use crowdin translations ([b161c47](https://github.com/leather-io/mono/commit/b161c479b8b309d6786e3a5b5fc34913f94b57cc))
* use favicon for app icon ([54e3da9](https://github.com/leather-io/mono/commit/54e3da9a0121d8df4a94d2d33c35e164e812b402))
* use text search ([4546d6d](https://github.com/leather-io/mono/commit/4546d6d9a3498a58ca778d5bbc439309c838a0da))
* **web:** adjust styles, upgrade packages, closes ENG-50 ENG-45 ([17bb885](https://github.com/leather-io/mono/commit/17bb8858a1d51f6df6b274142a1fc5a505a8b97c))
* **web:** upgrade packages ([d1d68b6](https://github.com/leather-io/mono/commit/d1d68b61e6ddc11d3a70ccad4d6769d0f358dba0))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.11.0
    * @leather.io/bitcoin bumped to 0.31.0
    * @leather.io/constants bumped to 0.25.0
    * @leather.io/crypto bumped to 1.11.0
    * @leather.io/models bumped to 0.39.0
    * @leather.io/provider bumped to 1.5.1
    * @leather.io/query bumped to 2.41.0
    * @leather.io/rpc bumped to 2.20.0
    * @leather.io/services bumped to 1.25.0
    * @leather.io/stacks bumped to 1.14.0
    * @leather.io/tokens bumped to 0.23.0
    * @leather.io/ui bumped to 1.77.0
    * @leather.io/utils bumped to 0.40.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.31.0
    * @leather.io/prettier-config bumped to 0.8.1

## [2.58.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.57.0...@leather.io/mobile-v2.58.0) (2025-07-22)

### Features

* split btc balances by address type ([0dcf930](https://github.com/leather-io/mono/commit/0dcf930a4f4b4c45ff6aa16399babfe9d1afea22))

### Bug Fixes

* activity title ([910d6f9](https://github.com/leather-io/mono/commit/910d6f98870cc3a8dd58b0f3b7c8f27479447e93))
* approver disabled confirm ([e4f4bbc](https://github.com/leather-io/mono/commit/e4f4bbcd7b2b6b9d4b76de9a5a454ab69d6ee0ef))
* explore button ([6370d9f](https://github.com/leather-io/mono/commit/6370d9fce2edec98fe62917de27e2a527c63f9be))
* image and icon colors ([fc9fc0a](https://github.com/leather-io/mono/commit/fc9fc0a02ce78cbd9acc0b058282f3b081baf417))
* **mobile:** make sure approver container takes up full height ([79cb453](https://github.com/leather-io/mono/commit/79cb45378d4e0b5ef8fde5b7fde10ab5587b70f5))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.22.0
    * @leather.io/ui bumped to 1.74.1

## [2.57.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.56.3...@leather.io/mobile-v2.57.0) (2025-07-18)

### Features

* add bottom tab nav ([3930bf1](https://github.com/leather-io/mono/commit/3930bf1edde2458737b3d2700e19ec26aa4a2a66))
* add dapp screen ([a8956ac](https://github.com/leather-io/mono/commit/a8956acbc69a120186c6fb6556801bd484c47795))
* move browser to browser tab ([b9be452](https://github.com/leather-io/mono/commit/b9be4522a14ed1ff6692dbf3161079a4fa5698ac))
* send receive buttons ([b98112f](https://github.com/leather-io/mono/commit/b98112faca0091f6ee1e1bcb562531f2923144a2))

### Bug Fixes

* bottom tab nav ([807c528](https://github.com/leather-io/mono/commit/807c5283e95632ce28b85cfa2eba78e270cfb213))
* browser linking ([fc492bb](https://github.com/leather-io/mono/commit/fc492bb6d4337fff9abc16a3b3a805d38cc010e6))
* only show send/receive buttons when there are wallets in the app ([6bca826](https://github.com/leather-io/mono/commit/6bca8266ff5a340b0311c9d8806bcd54af0f094d))
* premature nonce error ([6f0902f](https://github.com/leather-io/mono/commit/6f0902fb5e48474d15cf50da0d5da1c0bacfbfe7))
* rip action bar ([fce8622](https://github.com/leather-io/mono/commit/fce86229714bc0e74fdb163429631e1d5e9ba157))
* signing account ([ab18474](https://github.com/leather-io/mono/commit/ab18474ce964c4c39e1317bbde88099f1844ab27))
* tab bar navigation height ([e9c7aad](https://github.com/leather-io/mono/commit/e9c7aad40865b9d2f0bf8e30c494585c96ed06d7))
* update design for connections tab ([49d2ab5](https://github.com/leather-io/mono/commit/49d2ab5056a6a131643276a2b11edcf6eeb0efcd))
* update tab bar nav buttons ([47dde10](https://github.com/leather-io/mono/commit/47dde10271334e49a4396454ca70a67f57b7eb04))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.74.0

## [2.56.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.55.1...@leather.io/mobile-v2.56.0) (2025-07-11)

### Features

* adds locale to token description service call ([ef239e8](https://github.com/leather-io/mono/commit/ef239e86f05ea734ad76f0847bb8600a4d86ca1b))
* **mobile:** add requester info to approval flows ([0d06c71](https://github.com/leather-io/mono/commit/0d06c71b21ff816836f4f2e0727c139dda968966))
* **mobile:** redesign approver ([fcafb18](https://github.com/leather-io/mono/commit/fcafb187e46c403421bafb3c1630d53719e50482))

### Bug Fixes

* use favicon for app icon ([54e3da9](https://github.com/leather-io/mono/commit/54e3da9a0121d8df4a94d2d33c35e164e812b402))
* use text search ([4546d6d](https://github.com/leather-io/mono/commit/4546d6d9a3498a58ca778d5bbc439309c838a0da))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.21.0
    * @leather.io/ui bumped to 1.73.0

## [2.55.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.55.0...@leather.io/mobile-v2.55.1) (2025-07-10)

### Bug Fixes

* downgrade React from 19.1 to 19.0.0 ([051b6ae](https://github.com/leather-io/mono/commit/051b6aeb07464e8db2dc5179311a2c4767b4eabc))
* **mobile:** change spelling on Enrol to Enroll, ref LEA-2985 ([cf720ae](https://github.com/leather-io/mono/commit/cf720aea6673cd4fdec63fa3a5bcc38819ca18c3))
* nonce error ([7537f93](https://github.com/leather-io/mono/commit/7537f9335560e9cb11bea1c1d51150fbd5429c56))
* **web:** upgrade packages ([d1d68b6](https://github.com/leather-io/mono/commit/d1d68b61e6ddc11d3a70ccad4d6769d0f358dba0))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.8.1
    * @leather.io/ui bumped to 1.72.3

## [2.55.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.54.5...@leather.io/mobile-v2.55.0) (2025-07-01)

### Features

* add remaining token details data to services ([e35f89b](https://github.com/leather-io/mono/commit/e35f89b528fb9b26851767e2263093fc3b457b2d))

### Bug Fixes

* **mobile:** update transaction time estimates to match extension, ref LEA-2703 ([d2220d8](https://github.com/leather-io/mono/commit/d2220d86e41e5a53c76c60c0c92bf6be7869e7e8))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.20.0

## [2.54.5](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.54.4...@leather.io/mobile-v2.54.5) (2025-06-27)

### Bug Fixes

* **mobile:** display principal amount in addition to total spend in approver ([7e5c6dc](https://github.com/leather-io/mono/commit/7e5c6dcdda9f3197b358a83c61a8770eac60e17b))
* **mobile:** replace createMoneyFromDecimal with createMoney in stx transfer hooks ([d79c87b](https://github.com/leather-io/mono/commit/d79c87b533e52ad559e75e50ee5a384a8312c121))
* **mobile:** revise Send approver title ([30e75b3](https://github.com/leather-io/mono/commit/30e75b38bbae0b29375977d9d2978cecbad5aa7d))

## [2.54.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.54.1...@leather.io/mobile-v2.54.2) (2025-06-18)

### Bug Fixes

* code signing on dev ([ea04986](https://github.com/leather-io/mono/commit/ea04986ae5d43705da28d46510ad9ed5869aeb1a))

## [2.54.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.54.0...@leather.io/mobile-v2.54.1) (2025-06-16)

### Bug Fixes

* eas code signing ([ba86e18](https://github.com/leather-io/mono/commit/ba86e1878c8f2a2c5299933eff0acc24f680ce0e))

## [2.54.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.53.0...@leather.io/mobile-v2.54.0) (2025-06-16)

### Features

* add client id to leather api reqs ([41b6cdd](https://github.com/leather-io/mono/commit/41b6cdd3b884fba7eb60563b6dcccf5a855e1d17))
* add min max fns to calc money ([62dc157](https://github.com/leather-io/mono/commit/62dc157ada4aaa76b4a054861264748de4f04d4a))
* add new tracking events for pooled/liquid stacking ([178c833](https://github.com/leather-io/mono/commit/178c83368688d1f98135d765bc260830edf016e0))
* add pooling duration component ([9b09b26](https://github.com/leather-io/mono/commit/9b09b26defdcf5335eb8e1f10323e30498034ce7))
* add tokens pages, avatars indicators, animated sheet header ref LEA-2017 ([2c099c1](https://github.com/leather-io/mono/commit/2c099c154ddf2b5b3009f8b3e48c82533ad2b873))
* authenticate tx broadcast requests to hiro ([bf85738](https://github.com/leather-io/mono/commit/bf85738b804a4db65cfd4daa39cd5fa45211c325))
* browser back button ([65f0801](https://github.com/leather-io/mono/commit/65f08014d925aea9cf928ee32f9d8fd1b6e9c6eb))
* browser loading ([587a622](https://github.com/leather-io/mono/commit/587a6224e859f11e61d6390e4dc44110a2444eb8))
* browser ui ([34cf34b](https://github.com/leather-io/mono/commit/34cf34b147c261056200b20232fb404308056025))
* cms integration ([1f4ce37](https://github.com/leather-io/mono/commit/1f4ce379d7606dea540e24349a1de4122c7a0caf))
* collectibles service ([5a1cd63](https://github.com/leather-io/mono/commit/5a1cd635dca5c34cfa1baff4185296dcc440288a))
* commit po files and ensure we upload them as the translation source of truth for crowdin ([43089ce](https://github.com/leather-io/mono/commit/43089ce176eb80935e0df807e986ce722672cf79))
* consolidate http cache config ([7226d99](https://github.com/leather-io/mono/commit/7226d998f8cfa83ce78c5055ea25f5a4165532a9))
* delete search text button ([1d8ab42](https://github.com/leather-io/mono/commit/1d8ab42b7dcf1b611acca4d6cf6a6f238b71c096))
* eas updates ([1169ac4](https://github.com/leather-io/mono/commit/1169ac446923cd15bac6e384afdb06c9442cd8fe))
* enhance utxo model ([b23fdd5](https://github.com/leather-io/mono/commit/b23fdd5eef83c923ce36ef99a1164071e2b6f035))
* expo sdk 53 ([476c547](https://github.com/leather-io/mono/commit/476c5476b73b03d8e008d9ed04594aa53d7bd97e))
* implement getInfo and supportedMethods sip30 ([305f084](https://github.com/leather-io/mono/commit/305f08405973944f1f0ed0caae62179f6093c827))
* integrate activity service to UI, ref LEA-2285 ([ef37ae1](https://github.com/leather-io/mono/commit/ef37ae11e633b949f03afc4a01b52b29e97207a8))
* integrate collectibles, ref LEA-1426 ([8639772](https://github.com/leather-io/mono/commit/86397724e64ed7f29ac610761e0f87684b5db8f8))
* integrate consolidated token api endpoints ([5b096f3](https://github.com/leather-io/mono/commit/5b096f35a22bd048ddc3716529924c33da2f3151))
* integrate leather api types into client ([c6ea29b](https://github.com/leather-io/mono/commit/c6ea29b3bc472f7fdfe9d5ab2880bbffa6a68cf4))
* latest web searches first ([2d2cb92](https://github.com/leather-io/mono/commit/2d2cb923f78bfff88705c5929d933c1a55c8a59d))
* **mobile:** add account icon randomization ([015a479](https://github.com/leather-io/mono/commit/015a47968193713f136474def4dc1698ce5dea25))
* **mobile:** add analytics tracking to action bar items ([6894d05](https://github.com/leather-io/mono/commit/6894d058e7e8cca35292ba3049266f0f88d449ed))
* **mobile:** add analytics tracking to Receive flow ([91ca7a6](https://github.com/leather-io/mono/commit/91ca7a6c103adf2a4591e920e5df18d5fc8598d1))
* **mobile:** add analytics tracking to Send flow ([ab31acf](https://github.com/leather-io/mono/commit/ab31acf47a9b590bf26abb956218ea4ec853ff27))
* **mobile:** add device id to settings ([a5b5f58](https://github.com/leather-io/mono/commit/a5b5f589784902cad7b6e07854747104ba2ce966))
* **mobile:** add display preference override to account address ([9ddec3a](https://github.com/leather-io/mono/commit/9ddec3ae6526850796195e7adff60099904a3794))
* **mobile:** add earn stacking widget, ref LEA-2515 ([cd6dc22](https://github.com/leather-io/mono/commit/cd6dc223e01d2a786ba3911114c4db0f6437c388))
* **mobile:** add logic for recipient suggestions and search ([979f1fa](https://github.com/leather-io/mono/commit/979f1faa08da3c0ed7f504b74f76824acb8767f7))
* **mobile:** add paste button to recipient selector in Send ([2167604](https://github.com/leather-io/mono/commit/2167604e20add8681510478ba5c765b1bd73ea44))
* **mobile:** add QR code to receive ([eb69887](https://github.com/leather-io/mono/commit/eb69887c819a70da53e4e71c7fe985ef84dac118))
* **mobile:** add QR scanning to Send ([fb4c703](https://github.com/leather-io/mono/commit/fb4c703af9c8394e3fae45a5e04ef5716d240b1f))
* **mobile:** add recipient selector guard ([53d1c12](https://github.com/leather-io/mono/commit/53d1c1265d897b2cedd0c54b1d4478832c54a075))
* **mobile:** add recipient selector layout and a hook ([a988d93](https://github.com/leather-io/mono/commit/a988d93a98e7b2f536e8cf810e5f0d050cc236e2))
* **mobile:** add relative date to recipient recents ([e3e09d3](https://github.com/leather-io/mono/commit/e3e09d37d0a4264bf5346f0326cc0d911509c918))
* **mobile:** add search empty state to the recipient flow ([ef3f5d9](https://github.com/leather-io/mono/commit/ef3f5d98d09a533d7fa07757dca3950053063cf8))
* **mobile:** add send form error view ([ffc0f23](https://github.com/leather-io/mono/commit/ffc0f233f2bc9931a183659050dfb59f234d8907))
* **mobile:** add the layout for advanced recipient flow ([70f5acc](https://github.com/leather-io/mono/commit/70f5acc66fecff8f79aa8d483b313df6a6a55723))
* **mobile:** earn marketing cards, ref LEA-2515 ([d67ebb5](https://github.com/leather-io/mono/commit/d67ebb532c5f798b5fe0fac5fb03af94c6b8b60d))
* **mobile:** minus sign ([52c64d7](https://github.com/leather-io/mono/commit/52c64d71317309b53646cee2a2f2f6b326e72ad1))
* **mobile:** pre-select account when Receive is opened from Account screen ([97fd22b](https://github.com/leather-io/mono/commit/97fd22bede1e0eb4de2aaee9167a38bd3dc8b8bd))
* **mobile:** update native icon button ([70ae491](https://github.com/leather-io/mono/commit/70ae491ff48ee47b302f033d62e1c95589c1769e))
* **mobile:** update recipient suggestion item design ([0d4533e](https://github.com/leather-io/mono/commit/0d4533e842d0ea39191156d249f70eb467cbde26))
* movies queries away from [@leather](https://github.com/leather).io/query ([64f39a9](https://github.com/leather-io/mono/commit/64f39a90a14c5d285f6aae74a6ad593588844a19))
* prevent missing metadata refetch ([955dcfc](https://github.com/leather-io/mono/commit/955dcfcf79a17a9fc956f150644d9f2e09430fba))
* sentry ([9243cb8](https://github.com/leather-io/mono/commit/9243cb87cfb798a738726e2283a3e6553448245f))
* show app icons ([955f97f](https://github.com/leather-io/mono/commit/955f97f7b41d6208cc3540662147b2dc90c43f64))
* sign message ([e5617b5](https://github.com/leather-io/mono/commit/e5617b529d3e7ce2ff5e10734e52e05e63c9a385))
* sip30 deploy and call contracts ([16d69dc](https://github.com/leather-io/mono/commit/16d69dc3658545a06ce0555fd46cdf1da139e26e))
* sip30 get addresses ([b125082](https://github.com/leather-io/mono/commit/b1250823adddc123124fefe47c87bb5338703f8a))
* sip30 message signing ([52f4239](https://github.com/leather-io/mono/commit/52f42397ad47db11b2dc826fd63bb01d0ab4c545))
* sip30 sendTransfer ([4fc910e](https://github.com/leather-io/mono/commit/4fc910e5b44e839669a2695a6ff0c720a9ccc145))
* sip30 transfers ([502c825](https://github.com/leather-io/mono/commit/502c825e8d5e261dbe991315c0aaa2d6f78f00b2))
* stack in a pool form part 1 ([35e4ee9](https://github.com/leather-io/mono/commit/35e4ee939212196980e80c5f088f0a9cb48f3f32))
* stx_signTransaction ([a8a4204](https://github.com/leather-io/mono/commit/a8a4204dfeafcb4f528fd568504488a45855f75d))
* stx_signTransaction (part 2) ([8315231](https://github.com/leather-io/mono/commit/8315231d1ef4f305398b0ccf4a546e0e25582ee3))
* support all currencies as market data base ([90f26c6](https://github.com/leather-io/mono/commit/90f26c60bdb36851180d707ad52e14002d8a9942))
* support btc in conversion unit ([3cf019a](https://github.com/leather-io/mono/commit/3cf019a17c4e6a9497cccbe646614fa2e8868c5e))
* **ui:** preselect account when opening Send from account screen ([5b50352](https://github.com/leather-io/mono/commit/5b503525bc09ff5d14334c691fd785655c3d4082))

### Bug Fixes

* add new route for account balances and correct account total, ref LEA-2017 ([40bc482](https://github.com/leather-io/mono/commit/40bc482c24589f75027f5a90491bef7d0d7e338d))
* add waitlist trigger for Save To, ref LEA-1825 ([9d691b7](https://github.com/leather-io/mono/commit/9d691b7414d15ca5ecf50845f7332fd6f763c444))
* adding account stays loading on failed auth check ([c101da4](https://github.com/leather-io/mono/commit/c101da459a6dfa570b996db106b4a214cd6a7bb4))
* adjust icon padding, ref LEA-2003 ([730cc0a](https://github.com/leather-io/mono/commit/730cc0a7b9233a1ca88e7ed4111f533ca10ecc5e))
* android content inset ([49c9c04](https://github.com/leather-io/mono/commit/49c9c04204ef895645aa661d58c1e9dcdbaa1bb0))
* android dapp crash ([a5dc417](https://github.com/leather-io/mono/commit/a5dc41717f717ecfdfc03d6e349a38de5d7040fe))
* android navigation and blurview ([f516f32](https://github.com/leather-io/mono/commit/f516f323f98087f5bc8f9b7b4b8644f97ef3d660))
* android release track ([7ca6474](https://github.com/leather-io/mono/commit/7ca6474a69ebb4fe6153df60f535256a3a5de420))
* android sluggish sheet ([db6f7fe](https://github.com/leather-io/mono/commit/db6f7fe4dae974f4f37f570830dbca4865b889f0))
* approver buttons get lost sometimes ([1654bc7](https://github.com/leather-io/mono/commit/1654bc709ad99f904d5a035525e0a0148ed21f5c))
* assets ([a3b7a95](https://github.com/leather-io/mono/commit/a3b7a95cc8d7d2d61ba12c60b6fcfc0185189881))
* auto focus on textinput for mnemonic, ref LEA-2361 ([fa7e5b5](https://github.com/leather-io/mono/commit/fa7e5b55c93025110c70ccfb11d8cc9f54f541fd))
* back handler for android ([59795ce](https://github.com/leather-io/mono/commit/59795ce21b485e46acbfafa02dfd844a4e6a5782))
* browser footer blocking website ui ([50e529b](https://github.com/leather-io/mono/commit/50e529bff7c90eca83a9c2eaabc624dba9f0d9f9))
* browser illustration colors ([b948cff](https://github.com/leather-io/mono/commit/b948cff23dc6bff2891a2e810ce06fafc930c302))
* browser input ([4ca8ef4](https://github.com/leather-io/mono/commit/4ca8ef4cf0cc15df6b450c1c1e0c7a9fb07d93ee))
* browser issues ([af47760](https://github.com/leather-io/mono/commit/af477602e47ee8a90fa75987d57e64909d7ebb34))
* build ios app on xcode 16 ([1b21c09](https://github.com/leather-io/mono/commit/1b21c09a772eadf87283edbe5e3d54300be9a73d))
* collectibles width ([1bc3734](https://github.com/leather-io/mono/commit/1bc37344caaab5f7f9d0d60a09abab1803748797))
* dapp feature flag ([1561d66](https://github.com/leather-io/mono/commit/1561d667cc6b4eecd6f94087daa96ea5f88543c0))
* delete btc balance release flag ([1940991](https://github.com/leather-io/mono/commit/1940991bedf8b037da82bbf532e6ede3e54bb73e))
* delete dev console ([587cd6a](https://github.com/leather-io/mono/commit/587cd6a54321487011a34c736b00cbe1b1a3fec1))
* dev builds ([9f9857e](https://github.com/leather-io/mono/commit/9f9857edc5514e60f70e3c7fcd49405a1606cd3a))
* disable account reorder for now ([38ac998](https://github.com/leather-io/mono/commit/38ac9984835482a8966e929cc087a5929d297d75))
* disable locale change option in prod pending sheet addition, ref LEA-2138 ([b63b205](https://github.com/leather-io/mono/commit/b63b2050b8d1cbd9699ee4a3e1030728bbd40abf))
* don't show activity button when app has no wallets ([d737ddf](https://github.com/leather-io/mono/commit/d737ddf21e293abd806a98fc635a7383e470706c))
* dont go to wrong url ([2a49d67](https://github.com/leather-io/mono/commit/2a49d670ca2d6b5a3030bd42ccc8f4d4708e4d53))
* dragging browser ([4941bb6](https://github.com/leather-io/mono/commit/4941bb60ecbf10bddde44963e6ad5b2ae1a966c4))
* eas builds ([7d5e7ba](https://github.com/leather-io/mono/commit/7d5e7ba68f03256b886ccb5df5fc3189de852b88))
* empty activity ([8c72e81](https://github.com/leather-io/mono/commit/8c72e8174eb6267556c9a4fa4e78d17038c950e6))
* ensure we set proper border radius and use container on browser, closes LEA-2492 ([3c12795](https://github.com/leather-io/mono/commit/3c127952414f03871057b84d6b2dde471690b163))
* fix lingui ([395ac5a](https://github.com/leather-io/mono/commit/395ac5a05edca0ed28f88b619a6a103ba3a70a10))
* fix position of TextInput error message, ref LEA-2177 ([f50d986](https://github.com/leather-io/mono/commit/f50d986ffb105ba2f9ad9bd95f82c5d432e0f245))
* fix problem with lingui dynamic key ([28f4c1d](https://github.com/leather-io/mono/commit/28f4c1d2ae32a776fc8d8c6acc0a3fca03ff7893))
* linking to browser instead of safari ([34e9ff2](https://github.com/leather-io/mono/commit/34e9ff22b0a0522d5b1dc2729a5eb34b868d58bc))
* manually specify latest iOS to appease AppStore ([61c2308](https://github.com/leather-io/mono/commit/61c23080afafa412f2df6f5e20dd1c38a1e65fb2))
* metro update ([70c57e7](https://github.com/leather-io/mono/commit/70c57e7d1052a74d47f976a14eaa872deace3d96))
* mobile builds ([66d31cb](https://github.com/leather-io/mono/commit/66d31cb3052e0254d16756cf38d20a2d71bf5903))
* **mobile:** activity ui updates, ref ENG-37 ([1b2415a](https://github.com/leather-io/mono/commit/1b2415a4b527f16ad8d7e524990b7feaf8361eed))
* **mobile:** add border and shadow to browser search bar ([4b17733](https://github.com/leather-io/mono/commit/4b17733366daa436d9645f1612349faf59305601))
* **mobile:** add border to browser recents screenshots ([65adeac](https://github.com/leather-io/mono/commit/65adeace6f1dbff69987fb4f2f26c5f010a5b1b5))
* **mobile:** add border to secret key wrapper ([d80c348](https://github.com/leather-io/mono/commit/d80c3481fa9577bc5325977c91260b970e2d61d6))
* **mobile:** add custom retry logic for queries ([dd4cc0a](https://github.com/leather-io/mono/commit/dd4cc0ad44f32b2e35f19dc9fc1daa6f05630db6))
* **mobile:** add fill animation to QR reticle ([da91e46](https://github.com/leather-io/mono/commit/da91e467c7564fb27a9f416010d914866f150c99))
* **mobile:** add FlashList to Activity to improve performance ([2f6d4fc](https://github.com/leather-io/mono/commit/2f6d4fc472cd6ef137f03e7dff9d9aa025968816))
* **mobile:** add guards against undefined bitcoinAccounts if wallets deleted, ref ENG-41 ([73c1a28](https://github.com/leather-io/mono/commit/73c1a28de5076f6feba6923afbbcb9bb91835d5b))
* **mobile:** add new collectible designs, ref ENG-33 ([c29a670](https://github.com/leather-io/mono/commit/c29a6707aeecf7f7ceb90c973819d0ee3c1cd7e0))
* **mobile:** add new key for Stacks layer 2, ref PRO-23 ([177a9c5](https://github.com/leather-io/mono/commit/177a9c54f7a0e1f52a1ef026c6aab0edd90dd30f))
* **mobile:** add new token balance designs, ref ENG-33 ([a002e98](https://github.com/leather-io/mono/commit/a002e988ba5e2ed11f1be7a6ab9734e40a0efdfb))
* **mobile:** add sentry DSN ([7a3df28](https://github.com/leather-io/mono/commit/7a3df2892fb470e9bcf222995427f901f2fb8615))
* **mobile:** add text labels to action bar and sheet headers, ref PRO-13 ([89d69c3](https://github.com/leather-io/mono/commit/89d69c3ddebcac5b6c03f71ed0e5f4d448780a37))
* **mobile:** add vertical padding to text input ([105a3b3](https://github.com/leather-io/mono/commit/105a3b350bd78e6cb7f47d0ac5484855b725b8a1))
* **mobile:** add wallet name to account page, ref LEA-2497 ([38f9de5](https://github.com/leather-io/mono/commit/38f9de58537a012a5f7b2d6eaba7be447657bbee))
* **mobile:** allow users to access account settings from account page, ref PRO-17 ([2362f9f](https://github.com/leather-io/mono/commit/2362f9f3c57cb9ffdbffe8fbca1a8ffe22906be0))
* **mobile:** auto-show guard sheet on severity change ([033e10d](https://github.com/leather-io/mono/commit/033e10d033f3b98d1d123315076dfa50530ca2ec))
* **mobile:** banish fiat from the app, ref ENG-109 ([a5fccff](https://github.com/leather-io/mono/commit/a5fccff32536f4bf93cd4391e78f24d3624d1c5b))
* **mobile:** bring back action bar, tweak the design ([3d3e808](https://github.com/leather-io/mono/commit/3d3e8087ae7f99340fd6e313bead1f8b0e8d5be9))
* **mobile:** change approver BG and add border to some sections, ref LEA-2546 ([ad8e040](https://github.com/leather-io/mono/commit/ad8e040f79a93184b408ae754c23be59b46848e8))
* **mobile:** change backup text to remove collectibles, ref PRO-24 ([5c54d2d](https://github.com/leather-io/mono/commit/5c54d2d3cda50c051dc0ef7007e8f8f901c67322))
* **mobile:** change bg colour of approver header, ref LEA-2546 ([a40aef1](https://github.com/leather-io/mono/commit/a40aef17a3e20ea8887122becafa698f5511dcbb))
* **mobile:** collapse the sheet and show toast on fee selection in approver ([f7ccb19](https://github.com/leather-io/mono/commit/f7ccb199f88ab845dd6387e5f1787aa06ae44d08))
* **mobile:** disable external psbt fee editing, closes LEA-2679 ([eaf6a15](https://github.com/leather-io/mono/commit/eaf6a15669167244e5aab8a7d748266e6f4b72aa))
* **mobile:** display accounts with empty balances in Send ([9fe5d4f](https://github.com/leather-io/mono/commit/9fe5d4fad1232529c58c499aca1aff69180437ed))
* **mobile:** display locked STX balance, ref LEA-2627 ([5a6f421](https://github.com/leather-io/mono/commit/5a6f4213a5f3fda9f1557985a56fcefc975393d7))
* **mobile:** don't show avatar border for SIP-10 or runes, ref ENG-77 ([4f76078](https://github.com/leather-io/mono/commit/4f760786d02e8b7ab32c83cf24bda8d876315782))
* **mobile:** ensure QR scanning error only triggers once ([725a84e](https://github.com/leather-io/mono/commit/725a84ece6d034845f916485024d51c569d0c3f1))
* **mobile:** ensure that deriveTotalAccountAddresses is filtered by active accounts, ref LEA-2623 ([24bd714](https://github.com/leather-io/mono/commit/24bd7147e401213f57360809b59f5a9b389dd3a3))
* **mobile:** feature flag FeeBadge until fully implemented, ref PRO-77 ([7ba7bd5](https://github.com/leather-io/mono/commit/7ba7bd5babd57415f6a9b33f1ae4ca1b14023bd4))
* **mobile:** feature flag runes pending long token handling, ref DES-28 PRO-14 ([944b663](https://github.com/leather-io/mono/commit/944b6633c66efe56d7489970efb5fcdbd769924f))
* **mobile:** filter hidden accounts from receive ([967905e](https://github.com/leather-io/mono/commit/967905e511d7669062b831c4f89385043c2e4e74))
* **mobile:** filter send flow account selection by selected asset ([c0156a8](https://github.com/leather-io/mono/commit/c0156a8b65abc0dfb8ac76e7f2bb623be8b93547))
* **mobile:** fix account initialization in send ([c788e62](https://github.com/leather-io/mono/commit/c788e622df02bdfd7395c2900ea3df185e748831))
* **mobile:** fix alignment of avatars, ref LEA-2472 ([83632ad](https://github.com/leather-io/mono/commit/83632ad89bd0bd3aaad48c58b5990509e65b945b))
* **mobile:** fix amount field value and form validation error message flickering ([2690ff4](https://github.com/leather-io/mono/commit/2690ff45af60fcccd57133b6fd0085e02b472683))
* **mobile:** fix animated headers, ref LEA-2461 ([c93b2d5](https://github.com/leather-io/mono/commit/c93b2d5422f1834961852fa2cfe8765d76fa1fce))
* **mobile:** fix inactive browser search input appearance ([0a0041a](https://github.com/leather-io/mono/commit/0a0041a64b38b218854324dfe51574fb68d9d2bf))
* **mobile:** fix lingui bug with duplicate translation ([4f68981](https://github.com/leather-io/mono/commit/4f68981199b59f8806bf5049cf17440eb8350b85))
* **mobile:** fix logo not rendering on QR codes ([087c19c](https://github.com/leather-io/mono/commit/087c19c479d4328e21df16f40e34d61710153860))
* **mobile:** fix padding of network label and settings icon, ref LEA-2471 ([db4fcf5](https://github.com/leather-io/mono/commit/db4fcf5edcf8a30c9cf9951dc1381c55306f7d71))
* **mobile:** fix QR camera entry animation ([4c6bde7](https://github.com/leather-io/mono/commit/4c6bde7815b663858afde49b574f75944d26fab7))
* **mobile:** fix QR scanner reticle positioning ([0b36e12](https://github.com/leather-io/mono/commit/0b36e12eef28a46af25beabab7b9c950c39757d0))
* **mobile:** fix recent recipient suggestion order ([8535474](https://github.com/leather-io/mono/commit/853547444149b90a64305bfea4c830b22cb9d436))
* **mobile:** fix recipient sheet background color ([af81731](https://github.com/leather-io/mono/commit/af81731003710adc13e52531a4b24570b4dcc42e))
* **mobile:** fix sheet navigation analytics, add base prefix ([626556c](https://github.com/leather-io/mono/commit/626556cfff0df500fa959e84db6233a9b439d1e3))
* **mobile:** fix sheet provider order ([4da9121](https://github.com/leather-io/mono/commit/4da912153fb905d5120a491271af1c68e3a6b8ba))
* **mobile:** fix size of activity list item text, ref ENG-109 ([bcc4556](https://github.com/leather-io/mono/commit/bcc45563dfb45ac461dd53ed3d9ec2b2a0f8855a))
* **mobile:** fix the recipient address validation helper ([ddf7f2a](https://github.com/leather-io/mono/commit/ddf7f2a72cbc3a2a1fb9fe15bee9249dfba378c9))
* **mobile:** fix the recipient address validation helper again ([4d3b10c](https://github.com/leather-io/mono/commit/4d3b10c7994af42ff2420952fffa4396d9240a52))
* **mobile:** fix toast padding ([334bb77](https://github.com/leather-io/mono/commit/334bb7700b35c0727cb04101cb9193223f3fda84))
* **mobile:** fix wallets empty state spacing ([a635ea1](https://github.com/leather-io/mono/commit/a635ea13d52eb89f4f830f9a5f5df372cbd79746))
* **mobile:** fix width of empty browser text ([9815a7e](https://github.com/leather-io/mono/commit/9815a7e5f1887ea50749cba390972a04f3ae5c09))
* **mobile:** go to account page on press of account card on settings ([cdeb21d](https://github.com/leather-io/mono/commit/cdeb21d7e1ab23d35ae52b597073455a92eac331))
* **mobile:** hide back button on Receive asset selection unless navigated from account selection ([1f4eb34](https://github.com/leather-io/mono/commit/1f4eb3453005c4bbf94e7e1202257135ad58a984))
* **mobile:** if account hidden go home on back from account page, ref LEA-2623 ([4b04855](https://github.com/leather-io/mono/commit/4b0485526918ed78684707b28444484829d5288b))
* **mobile:** loading states, balance error handling and expo route refactor, ref LEA-1726 ([7f2485d](https://github.com/leather-io/mono/commit/7f2485d048f3694482fbcc8a7add393cd947f3d9))
* **mobile:** make explorer links adapt to network, ref LEA-2582 ([5aa152d](https://github.com/leather-io/mono/commit/5aa152d027a1813def4f40f727eb9ec1cdff8c0d))
* **mobile:** make explorer links adapt to network, ref LEA-2582 ([633e424](https://github.com/leather-io/mono/commit/633e424735c0314f28f208ac6c41ed4f0f35677b))
* **mobile:** make sure we can handle exponential values in formatMoney, ref LEA-2629 ([507dda1](https://github.com/leather-io/mono/commit/507dda19cc702301c38ddeb19469a76df9bcf9a1))
* **mobile:** match "add wallet" sheet to design ([20b6e43](https://github.com/leather-io/mono/commit/20b6e436984d88ddd39d9b9cddc870a631990a84))
* **mobile:** match "secure your wallet" page to design ([c0888c1](https://github.com/leather-io/mono/commit/c0888c12640e42d2d8e812a0db15071f166ee1b6))
* **mobile:** only enable the backup confirmation button after revealing the secret key ([ca30066](https://github.com/leather-io/mono/commit/ca3006693631ab3fdbb6318db8050344fb512263))
* **mobile:** only show receive success as green, ref LEA-2646 ([b2460bb](https://github.com/leather-io/mono/commit/b2460bbb1af2a88de78175b7bf7cac501cfb6523))
* **mobile:** pass prop to simplify isQuoteCurrency, ref ENG-109 ([f87c583](https://github.com/leather-io/mono/commit/f87c583190ba632dc65fe78dd67b52359c22198d))
* **mobile:** prevent useBitcoinAccounts from crashing on wallet deletion, ref ENG-41 ([f0c2ad0](https://github.com/leather-io/mono/commit/f0c2ad0ed68a0c83e41e83b83a4c6d3fddc50e50))
* **mobile:** re-add FlashList resolutions to not crash the build ([5e0440e](https://github.com/leather-io/mono/commit/5e0440e494cc0f14277a1a01e41ec46396f5be29))
* **mobile:** refactor feature flags, gate collectibles and waitlist, ref ENG-16 PRO-12 ([d05bdae](https://github.com/leather-io/mono/commit/d05bdae35b6cb440d84cd64d9968a4af50ad1b11))
* **mobile:** remove gap in ItemLayout for activity list ([5a72a3a](https://github.com/leather-io/mono/commit/5a72a3a96e5eb49ac7c106a62aa3d490cff88c5a))
* **mobile:** remove header icon from sheets, ref LEA-1834 ([fca6ad8](https://github.com/leather-io/mono/commit/fca6ad82c2b84ea16e872aca5d150c05f01bdf2e))
* **mobile:** remove text measurement logic from amount field ([0f8233b](https://github.com/leather-io/mono/commit/0f8233b9b61b599c5465f77e080396cb7f0d2f0c))
* **mobile:** remove unused images ([552ab41](https://github.com/leather-io/mono/commit/552ab41f40b2a7ec8eb9dc23fe008a78b425b762))
* **mobile:** replace activity status indicator icons, ref ENG-37 ([e3663ab](https://github.com/leather-io/mono/commit/e3663ab9d0b2964470d38363285b6eb3f2f9a0b1))
* **mobile:** replace create wallet animations ([11a100e](https://github.com/leather-io/mono/commit/11a100ee76a4855912fb10d4a0f45a9a39c6eb51))
* **mobile:** replace image stickers, ref ENG-110 ([08b1ed7](https://github.com/leather-io/mono/commit/08b1ed7beafff5d1aec675891222392c6a96273b))
* **mobile:** revert change approver BG and add border to some sections, ref LEA-2546 ([7830ee4](https://github.com/leather-io/mono/commit/7830ee49041b22d989fd493aa5a5baf50f12c9ef))
* **mobile:** roll back not found page to appease lint, ref LEA-2562 ([7caaedf](https://github.com/leather-io/mono/commit/7caaedfd5bfaad21cadb223ebc4e8540d3f48437))
* **mobile:** rollback change to fiatCurrencyPreference in state, ref ENG-109 ([fb4c519](https://github.com/leather-io/mono/commit/fb4c5192d9c81f404ce9d500ffd75462abb1b2a0))
* **mobile:** run lingui compile in strict mode to catch errors ([5dfe730](https://github.com/leather-io/mono/commit/5dfe730e889dbfb46439eeb99cdec4baaaf8d1dd))
* **mobile:** show home activity icon in all builds, ref PRO-25 ([0bd34c3](https://github.com/leather-io/mono/commit/0bd34c3c5a50782cb74cc9e6ffb667820dd46953))
* **mobile:** simplify activity implementation restricting to OnChain types, ref LEA-2473 ([67abe59](https://github.com/leather-io/mono/commit/67abe59823c45f86e8567ffe25172fd6f5f47d4a))
* **mobile:** sort tokens, add FlashList for performance, ref LEA-2310 ([633e424](https://github.com/leather-io/mono/commit/633e424735c0314f28f208ac6c41ed4f0f35677b))
* **mobile:** sort tokens, add FlashList for performance, ref LEA-2310 ([3be69b7](https://github.com/leather-io/mono/commit/3be69b7bdb2cc97c5a408de2345ed8d0db666a3a))
* **mobile:** swap out stickers, LEA-2592 ([fe41b78](https://github.com/leather-io/mono/commit/fe41b786e64062871ecad447e74072e57bb299da))
* **mobile:** truncate long token names with ellipsis, ref ENG-33 ([319c95e](https://github.com/leather-io/mono/commit/319c95ea09a0c47975fdd1ab7c85730001453d92))
* **mobile:** update activity widget styles, ref LEA-2473 ([7ae695d](https://github.com/leather-io/mono/commit/7ae695d224bbc707ce751bf8f128722e09351e7b))
* **mobile:** update asset details screen in Receive to match the design ([49d7cf0](https://github.com/leather-io/mono/commit/49d7cf0d7284e02887c6f88d40139a6491b35a80))
* **mobile:** update max amount in Send form on recipient change ([f1ac38b](https://github.com/leather-io/mono/commit/f1ac38baf0dd8288ad2ae512ec307c2ce925180e))
* **mobile:** update NSPrivacyAccessedAPIType value in app config ([5a181b4](https://github.com/leather-io/mono/commit/5a181b431d3a96b4de7bc03de0c469973debe828))
* **mobile:** update ui copy, ref LEA-2595 ([a5f93b5](https://github.com/leather-io/mono/commit/a5f93b5fceeb6137eb6ed39690dbf48d7141b144))
* **mobile:** use 2px border with on browser tabs ([e3647b1](https://github.com/leather-io/mono/commit/e3647b1720195e353cf030678de8ddebfc2efc14))
* **mobile:** use availableUnlockedBalance for STX in account selection screen, ref LEA-2644 ([deddbcf](https://github.com/leather-io/mono/commit/deddbcf9f5bd71fa44c44553535ecd49c6eebf65))
* **mobile:** use correct action bar gradient stop color ([f455976](https://github.com/leather-io/mono/commit/f455976e5f055e4f587cc44ce41be142ca16cb26))
* only show widgets if data ([e220484](https://github.com/leather-io/mono/commit/e2204842ba439a249ce4f08bfa5f664ae0c072be))
* open windows inside webview ([b65e92f](https://github.com/leather-io/mono/commit/b65e92f46dea6d67f07be9f2d9f75d9496bd36fc))
* re-add crowdin action and update crowdin ([9072786](https://github.com/leather-io/mono/commit/9072786a7dda25939cde563d190d1a1903fa9fb9))
* refactor recover wallet ([d3683a9](https://github.com/leather-io/mono/commit/d3683a93d8a62ac0e29d48b6d0f3c5af66113b0d))
* release please update app config ([1080402](https://github.com/leather-io/mono/commit/10804027312eb861ecb8ac9153d417c3b147f5fb))
* remove redundant checks from address validation ([7da51a1](https://github.com/leather-io/mono/commit/7da51a18a7136d26738fd9b43a5d3eb2d3a4a723))
* remove Sentry for now ([7ec6a5e](https://github.com/leather-io/mono/commit/7ec6a5e981d7a766642156ca0a55145cf00b351d))
* remove suggested tab and earn opportunities ([29cacc4](https://github.com/leather-io/mono/commit/29cacc42a35603b4a91d2934d437ab8e081286c8))
* reset wallet route ([f5969a4](https://github.com/leather-io/mono/commit/f5969a45a9d2faaf43fee8c15ca370b7aff6005b))
* revamp splash screen ([4121857](https://github.com/leather-io/mono/commit/412185749c7783c709248f25b47a851a7b1c1bf6))
* revert change to format money ([37d6044](https://github.com/leather-io/mono/commit/37d604476d51b949dffc1b7f0fef2698766404f2))
* sheet children unmount issue ([68f886d](https://github.com/leather-io/mono/commit/68f886de82bed710652e58fd58d7ef90ae1526fa))
* trim whitespace from key copy automatically, ref LEA-2146 ([2fdea2f](https://github.com/leather-io/mono/commit/2fdea2f11d13340352fbdf3e4a155ace8bb8cc32))
* **ui:** decrease sheet header height ([fa50c03](https://github.com/leather-io/mono/commit/fa50c03d37e8b0221137ecf927f20c73bc46ef04))
* **ui:** support children as render prop in bottom sheet ([fa70b4d](https://github.com/leather-io/mono/commit/fa70b4dce414e06593981a9fe012ea014adfdeaf))
* update border radius on search bar ([e3108cb](https://github.com/leather-io/mono/commit/e3108cb5ae0e45150a476d14bff4ed7dfb12d9c5))
* update browser suggested tab ([7226bb0](https://github.com/leather-io/mono/commit/7226bb071c6bd3e7a4aa9858920e4d4b2955157a))
* update browser ui ([925f37f](https://github.com/leather-io/mono/commit/925f37f90b73eb22a0ac55247f099445823e9f26))
* update currently failing unit tests to help them pass, ref ENG-6 ([ae55606](https://github.com/leather-io/mono/commit/ae556061a3c78aedce137e723443ce073ef207a9))
* update mobile unit test runner to make sure it runs in CI, ref ENG-6 ([cab4328](https://github.com/leather-io/mono/commit/cab4328d9b3bd7b722e9cba686a9330e60f2f65a))
* update search bar footer ([390c982](https://github.com/leather-io/mono/commit/390c9827c6a12d6d29a38b6f8274abc65643e0fe))
* update translations ([093b2fc](https://github.com/leather-io/mono/commit/093b2fcede12da41d814747b058670e897c5b3f7))
* url search bar bug ([c46f0ee](https://github.com/leather-io/mono/commit/c46f0ee8514a604736fb9ef0b9f1eff59080189b))
* use crowdin translations ([b161c47](https://github.com/leather-io/mono/commit/b161c479b8b309d6786e3a5b5fc34913f94b57cc))
* utxo inscription check html page path ([cf72e09](https://github.com/leather-io/mono/commit/cf72e098b52b2bfaa17034c8ef738362a2270452))
* **web:** adjust styles, upgrade packages, closes ENG-50 ENG-45 ([17bb885](https://github.com/leather-io/mono/commit/17bb8858a1d51f6df6b274142a1fc5a505a8b97c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.19.0

## [2.53.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.52.0...@leather.io/mobile-v2.53.0) (2025-06-13)

### Features

* add client id to leather api reqs ([41b6cdd](https://github.com/leather-io/mono/commit/41b6cdd3b884fba7eb60563b6dcccf5a855e1d17))
* add min max fns to calc money ([62dc157](https://github.com/leather-io/mono/commit/62dc157ada4aaa76b4a054861264748de4f04d4a))
* add new tracking events for pooled/liquid stacking ([178c833](https://github.com/leather-io/mono/commit/178c83368688d1f98135d765bc260830edf016e0))
* add pooling duration component ([9b09b26](https://github.com/leather-io/mono/commit/9b09b26defdcf5335eb8e1f10323e30498034ce7))
* add tokens pages, avatars indicators, animated sheet header ref LEA-2017 ([2c099c1](https://github.com/leather-io/mono/commit/2c099c154ddf2b5b3009f8b3e48c82533ad2b873))
* authenticate tx broadcast requests to hiro ([bf85738](https://github.com/leather-io/mono/commit/bf85738b804a4db65cfd4daa39cd5fa45211c325))
* browser back button ([65f0801](https://github.com/leather-io/mono/commit/65f08014d925aea9cf928ee32f9d8fd1b6e9c6eb))
* browser loading ([587a622](https://github.com/leather-io/mono/commit/587a6224e859f11e61d6390e4dc44110a2444eb8))
* browser ui ([34cf34b](https://github.com/leather-io/mono/commit/34cf34b147c261056200b20232fb404308056025))
* cms integration ([1f4ce37](https://github.com/leather-io/mono/commit/1f4ce379d7606dea540e24349a1de4122c7a0caf))
* collectibles service ([5a1cd63](https://github.com/leather-io/mono/commit/5a1cd635dca5c34cfa1baff4185296dcc440288a))
* commit po files and ensure we upload them as the translation source of truth for crowdin ([43089ce](https://github.com/leather-io/mono/commit/43089ce176eb80935e0df807e986ce722672cf79))
* consolidate http cache config ([7226d99](https://github.com/leather-io/mono/commit/7226d998f8cfa83ce78c5055ea25f5a4165532a9))
* delete search text button ([1d8ab42](https://github.com/leather-io/mono/commit/1d8ab42b7dcf1b611acca4d6cf6a6f238b71c096))
* eas updates ([1169ac4](https://github.com/leather-io/mono/commit/1169ac446923cd15bac6e384afdb06c9442cd8fe))
* enhance utxo model ([b23fdd5](https://github.com/leather-io/mono/commit/b23fdd5eef83c923ce36ef99a1164071e2b6f035))
* ensure platform defaults correctly set on mobile ([6956699](https://github.com/leather-io/mono/commit/69566995267061d4661e6094c04d21b9a732deaf))
* expo sdk 53 ([476c547](https://github.com/leather-io/mono/commit/476c5476b73b03d8e008d9ed04594aa53d7bd97e))
* implement getInfo and supportedMethods sip30 ([305f084](https://github.com/leather-io/mono/commit/305f08405973944f1f0ed0caae62179f6093c827))
* integrate activity service to UI, ref LEA-2285 ([ef37ae1](https://github.com/leather-io/mono/commit/ef37ae11e633b949f03afc4a01b52b29e97207a8))
* integrate collectibles, ref LEA-1426 ([8639772](https://github.com/leather-io/mono/commit/86397724e64ed7f29ac610761e0f87684b5db8f8))
* integrate consolidated token api endpoints ([5b096f3](https://github.com/leather-io/mono/commit/5b096f35a22bd048ddc3716529924c33da2f3151))
* integrate leather api types into client ([c6ea29b](https://github.com/leather-io/mono/commit/c6ea29b3bc472f7fdfe9d5ab2880bbffa6a68cf4))
* latest web searches first ([2d2cb92](https://github.com/leather-io/mono/commit/2d2cb923f78bfff88705c5929d933c1a55c8a59d))
* **mobile:** add account icon randomization ([015a479](https://github.com/leather-io/mono/commit/015a47968193713f136474def4dc1698ce5dea25))
* **mobile:** add analytics tracking to action bar items ([6894d05](https://github.com/leather-io/mono/commit/6894d058e7e8cca35292ba3049266f0f88d449ed))
* **mobile:** add analytics tracking to Receive flow ([91ca7a6](https://github.com/leather-io/mono/commit/91ca7a6c103adf2a4591e920e5df18d5fc8598d1))
* **mobile:** add analytics tracking to Send flow ([ab31acf](https://github.com/leather-io/mono/commit/ab31acf47a9b590bf26abb956218ea4ec853ff27))
* **mobile:** add device id to settings ([a5b5f58](https://github.com/leather-io/mono/commit/a5b5f589784902cad7b6e07854747104ba2ce966))
* **mobile:** add display preference override to account address ([9ddec3a](https://github.com/leather-io/mono/commit/9ddec3ae6526850796195e7adff60099904a3794))
* **mobile:** add earn stacking widget, ref LEA-2515 ([cd6dc22](https://github.com/leather-io/mono/commit/cd6dc223e01d2a786ba3911114c4db0f6437c388))
* **mobile:** add logic for recipient suggestions and search ([979f1fa](https://github.com/leather-io/mono/commit/979f1faa08da3c0ed7f504b74f76824acb8767f7))
* **mobile:** add paste button to recipient selector in Send ([2167604](https://github.com/leather-io/mono/commit/2167604e20add8681510478ba5c765b1bd73ea44))
* **mobile:** add QR code to receive ([eb69887](https://github.com/leather-io/mono/commit/eb69887c819a70da53e4e71c7fe985ef84dac118))
* **mobile:** add QR scanning to Send ([fb4c703](https://github.com/leather-io/mono/commit/fb4c703af9c8394e3fae45a5e04ef5716d240b1f))
* **mobile:** add recipient selector guard ([53d1c12](https://github.com/leather-io/mono/commit/53d1c1265d897b2cedd0c54b1d4478832c54a075))
* **mobile:** add recipient selector layout and a hook ([a988d93](https://github.com/leather-io/mono/commit/a988d93a98e7b2f536e8cf810e5f0d050cc236e2))
* **mobile:** add relative date to recipient recents ([e3e09d3](https://github.com/leather-io/mono/commit/e3e09d37d0a4264bf5346f0326cc0d911509c918))
* **mobile:** add search empty state to the recipient flow ([ef3f5d9](https://github.com/leather-io/mono/commit/ef3f5d98d09a533d7fa07757dca3950053063cf8))
* **mobile:** add send form error view ([ffc0f23](https://github.com/leather-io/mono/commit/ffc0f233f2bc9931a183659050dfb59f234d8907))
* **mobile:** add the layout for advanced recipient flow ([70f5acc](https://github.com/leather-io/mono/commit/70f5acc66fecff8f79aa8d483b313df6a6a55723))
* **mobile:** earn marketing cards, ref LEA-2515 ([d67ebb5](https://github.com/leather-io/mono/commit/d67ebb532c5f798b5fe0fac5fb03af94c6b8b60d))
* **mobile:** minus sign ([52c64d7](https://github.com/leather-io/mono/commit/52c64d71317309b53646cee2a2f2f6b326e72ad1))
* **mobile:** pre-select account when Receive is opened from Account screen ([97fd22b](https://github.com/leather-io/mono/commit/97fd22bede1e0eb4de2aaee9167a38bd3dc8b8bd))
* **mobile:** update native icon button ([70ae491](https://github.com/leather-io/mono/commit/70ae491ff48ee47b302f033d62e1c95589c1769e))
* **mobile:** update recipient suggestion item design ([0d4533e](https://github.com/leather-io/mono/commit/0d4533e842d0ea39191156d249f70eb467cbde26))
* movies queries away from [@leather](https://github.com/leather).io/query ([64f39a9](https://github.com/leather-io/mono/commit/64f39a90a14c5d285f6aae74a6ad593588844a19))
* prevent missing metadata refetch ([955dcfc](https://github.com/leather-io/mono/commit/955dcfcf79a17a9fc956f150644d9f2e09430fba))
* sentry ([9243cb8](https://github.com/leather-io/mono/commit/9243cb87cfb798a738726e2283a3e6553448245f))
* show app icons ([955f97f](https://github.com/leather-io/mono/commit/955f97f7b41d6208cc3540662147b2dc90c43f64))
* sign message ([e5617b5](https://github.com/leather-io/mono/commit/e5617b529d3e7ce2ff5e10734e52e05e63c9a385))
* sip30 deploy and call contracts ([16d69dc](https://github.com/leather-io/mono/commit/16d69dc3658545a06ce0555fd46cdf1da139e26e))
* sip30 get addresses ([b125082](https://github.com/leather-io/mono/commit/b1250823adddc123124fefe47c87bb5338703f8a))
* sip30 message signing ([52f4239](https://github.com/leather-io/mono/commit/52f42397ad47db11b2dc826fd63bb01d0ab4c545))
* sip30 sendTransfer ([4fc910e](https://github.com/leather-io/mono/commit/4fc910e5b44e839669a2695a6ff0c720a9ccc145))
* sip30 transfers ([502c825](https://github.com/leather-io/mono/commit/502c825e8d5e261dbe991315c0aaa2d6f78f00b2))
* stack in a pool form part 1 ([35e4ee9](https://github.com/leather-io/mono/commit/35e4ee939212196980e80c5f088f0a9cb48f3f32))
* stx_signTransaction ([a8a4204](https://github.com/leather-io/mono/commit/a8a4204dfeafcb4f528fd568504488a45855f75d))
* stx_signTransaction (part 2) ([8315231](https://github.com/leather-io/mono/commit/8315231d1ef4f305398b0ccf4a546e0e25582ee3))
* support all currencies as market data base ([90f26c6](https://github.com/leather-io/mono/commit/90f26c60bdb36851180d707ad52e14002d8a9942))
* support btc in conversion unit ([3cf019a](https://github.com/leather-io/mono/commit/3cf019a17c4e6a9497cccbe646614fa2e8868c5e))
* **ui:** preselect account when opening Send from account screen ([5b50352](https://github.com/leather-io/mono/commit/5b503525bc09ff5d14334c691fd785655c3d4082))

### Bug Fixes

* add new route for account balances and correct account total, ref LEA-2017 ([40bc482](https://github.com/leather-io/mono/commit/40bc482c24589f75027f5a90491bef7d0d7e338d))
* add waitlist trigger for Save To, ref LEA-1825 ([9d691b7](https://github.com/leather-io/mono/commit/9d691b7414d15ca5ecf50845f7332fd6f763c444))
* adding account stays loading on failed auth check ([c101da4](https://github.com/leather-io/mono/commit/c101da459a6dfa570b996db106b4a214cd6a7bb4))
* adjust icon padding, ref LEA-2003 ([730cc0a](https://github.com/leather-io/mono/commit/730cc0a7b9233a1ca88e7ed4111f533ca10ecc5e))
* android content inset ([49c9c04](https://github.com/leather-io/mono/commit/49c9c04204ef895645aa661d58c1e9dcdbaa1bb0))
* android dapp crash ([a5dc417](https://github.com/leather-io/mono/commit/a5dc41717f717ecfdfc03d6e349a38de5d7040fe))
* android navigation and blurview ([f516f32](https://github.com/leather-io/mono/commit/f516f323f98087f5bc8f9b7b4b8644f97ef3d660))
* android release track ([7ca6474](https://github.com/leather-io/mono/commit/7ca6474a69ebb4fe6153df60f535256a3a5de420))
* android sluggish sheet ([db6f7fe](https://github.com/leather-io/mono/commit/db6f7fe4dae974f4f37f570830dbca4865b889f0))
* approver buttons get lost sometimes ([1654bc7](https://github.com/leather-io/mono/commit/1654bc709ad99f904d5a035525e0a0148ed21f5c))
* assets ([a3b7a95](https://github.com/leather-io/mono/commit/a3b7a95cc8d7d2d61ba12c60b6fcfc0185189881))
* auto focus on textinput for mnemonic, ref LEA-2361 ([fa7e5b5](https://github.com/leather-io/mono/commit/fa7e5b55c93025110c70ccfb11d8cc9f54f541fd))
* back handler for android ([59795ce](https://github.com/leather-io/mono/commit/59795ce21b485e46acbfafa02dfd844a4e6a5782))
* browser footer blocking website ui ([50e529b](https://github.com/leather-io/mono/commit/50e529bff7c90eca83a9c2eaabc624dba9f0d9f9))
* browser illustration colors ([b948cff](https://github.com/leather-io/mono/commit/b948cff23dc6bff2891a2e810ce06fafc930c302))
* browser input ([4ca8ef4](https://github.com/leather-io/mono/commit/4ca8ef4cf0cc15df6b450c1c1e0c7a9fb07d93ee))
* browser issues ([af47760](https://github.com/leather-io/mono/commit/af477602e47ee8a90fa75987d57e64909d7ebb34))
* build ios app on xcode 16 ([1b21c09](https://github.com/leather-io/mono/commit/1b21c09a772eadf87283edbe5e3d54300be9a73d))
* collectibles width ([1bc3734](https://github.com/leather-io/mono/commit/1bc37344caaab5f7f9d0d60a09abab1803748797))
* dapp feature flag ([1561d66](https://github.com/leather-io/mono/commit/1561d667cc6b4eecd6f94087daa96ea5f88543c0))
* delete btc balance release flag ([1940991](https://github.com/leather-io/mono/commit/1940991bedf8b037da82bbf532e6ede3e54bb73e))
* delete dev console ([587cd6a](https://github.com/leather-io/mono/commit/587cd6a54321487011a34c736b00cbe1b1a3fec1))
* dev builds ([9f9857e](https://github.com/leather-io/mono/commit/9f9857edc5514e60f70e3c7fcd49405a1606cd3a))
* disable account reorder for now ([38ac998](https://github.com/leather-io/mono/commit/38ac9984835482a8966e929cc087a5929d297d75))
* disable locale change option in prod pending sheet addition, ref LEA-2138 ([b63b205](https://github.com/leather-io/mono/commit/b63b2050b8d1cbd9699ee4a3e1030728bbd40abf))
* don't show activity button when app has no wallets ([d737ddf](https://github.com/leather-io/mono/commit/d737ddf21e293abd806a98fc635a7383e470706c))
* dont go to wrong url ([2a49d67](https://github.com/leather-io/mono/commit/2a49d670ca2d6b5a3030bd42ccc8f4d4708e4d53))
* dragging browser ([4941bb6](https://github.com/leather-io/mono/commit/4941bb60ecbf10bddde44963e6ad5b2ae1a966c4))
* eas builds ([7d5e7ba](https://github.com/leather-io/mono/commit/7d5e7ba68f03256b886ccb5df5fc3189de852b88))
* empty activity ([8c72e81](https://github.com/leather-io/mono/commit/8c72e8174eb6267556c9a4fa4e78d17038c950e6))
* ensure we set proper border radius and use container on browser, closes LEA-2492 ([3c12795](https://github.com/leather-io/mono/commit/3c127952414f03871057b84d6b2dde471690b163))
* fix lingui ([395ac5a](https://github.com/leather-io/mono/commit/395ac5a05edca0ed28f88b619a6a103ba3a70a10))
* fix position of TextInput error message, ref LEA-2177 ([f50d986](https://github.com/leather-io/mono/commit/f50d986ffb105ba2f9ad9bd95f82c5d432e0f245))
* fix problem with lingui dynamic key ([28f4c1d](https://github.com/leather-io/mono/commit/28f4c1d2ae32a776fc8d8c6acc0a3fca03ff7893))
* linking to browser instead of safari ([34e9ff2](https://github.com/leather-io/mono/commit/34e9ff22b0a0522d5b1dc2729a5eb34b868d58bc))
* manually specify latest iOS to appease AppStore ([61c2308](https://github.com/leather-io/mono/commit/61c23080afafa412f2df6f5e20dd1c38a1e65fb2))
* metro update ([70c57e7](https://github.com/leather-io/mono/commit/70c57e7d1052a74d47f976a14eaa872deace3d96))
* mobile builds ([66d31cb](https://github.com/leather-io/mono/commit/66d31cb3052e0254d16756cf38d20a2d71bf5903))
* **mobile:** activity ui updates, ref ENG-37 ([1b2415a](https://github.com/leather-io/mono/commit/1b2415a4b527f16ad8d7e524990b7feaf8361eed))
* **mobile:** add border and shadow to browser search bar ([4b17733](https://github.com/leather-io/mono/commit/4b17733366daa436d9645f1612349faf59305601))
* **mobile:** add border to browser recents screenshots ([65adeac](https://github.com/leather-io/mono/commit/65adeace6f1dbff69987fb4f2f26c5f010a5b1b5))
* **mobile:** add border to secret key wrapper ([d80c348](https://github.com/leather-io/mono/commit/d80c3481fa9577bc5325977c91260b970e2d61d6))
* **mobile:** add custom retry logic for queries ([dd4cc0a](https://github.com/leather-io/mono/commit/dd4cc0ad44f32b2e35f19dc9fc1daa6f05630db6))
* **mobile:** add fill animation to QR reticle ([da91e46](https://github.com/leather-io/mono/commit/da91e467c7564fb27a9f416010d914866f150c99))
* **mobile:** add FlashList to Activity to improve performance ([2f6d4fc](https://github.com/leather-io/mono/commit/2f6d4fc472cd6ef137f03e7dff9d9aa025968816))
* **mobile:** add guards against undefined bitcoinAccounts if wallets deleted, ref ENG-41 ([73c1a28](https://github.com/leather-io/mono/commit/73c1a28de5076f6feba6923afbbcb9bb91835d5b))
* **mobile:** add new collectible designs, ref ENG-33 ([c29a670](https://github.com/leather-io/mono/commit/c29a6707aeecf7f7ceb90c973819d0ee3c1cd7e0))
* **mobile:** add new key for Stacks layer 2, ref PRO-23 ([177a9c5](https://github.com/leather-io/mono/commit/177a9c54f7a0e1f52a1ef026c6aab0edd90dd30f))
* **mobile:** add new token balance designs, ref ENG-33 ([a002e98](https://github.com/leather-io/mono/commit/a002e988ba5e2ed11f1be7a6ab9734e40a0efdfb))
* **mobile:** add sentry DSN ([7a3df28](https://github.com/leather-io/mono/commit/7a3df2892fb470e9bcf222995427f901f2fb8615))
* **mobile:** add text labels to action bar and sheet headers, ref PRO-13 ([89d69c3](https://github.com/leather-io/mono/commit/89d69c3ddebcac5b6c03f71ed0e5f4d448780a37))
* **mobile:** add vertical padding to text input ([105a3b3](https://github.com/leather-io/mono/commit/105a3b350bd78e6cb7f47d0ac5484855b725b8a1))
* **mobile:** add wallet name to account page, ref LEA-2497 ([38f9de5](https://github.com/leather-io/mono/commit/38f9de58537a012a5f7b2d6eaba7be447657bbee))
* **mobile:** allow users to access account settings from account page, ref PRO-17 ([2362f9f](https://github.com/leather-io/mono/commit/2362f9f3c57cb9ffdbffe8fbca1a8ffe22906be0))
* **mobile:** auto-show guard sheet on severity change ([033e10d](https://github.com/leather-io/mono/commit/033e10d033f3b98d1d123315076dfa50530ca2ec))
* **mobile:** banish fiat from the app, ref ENG-109 ([a5fccff](https://github.com/leather-io/mono/commit/a5fccff32536f4bf93cd4391e78f24d3624d1c5b))
* **mobile:** bring back action bar, tweak the design ([3d3e808](https://github.com/leather-io/mono/commit/3d3e8087ae7f99340fd6e313bead1f8b0e8d5be9))
* **mobile:** change approver BG and add border to some sections, ref LEA-2546 ([ad8e040](https://github.com/leather-io/mono/commit/ad8e040f79a93184b408ae754c23be59b46848e8))
* **mobile:** change backup text to remove collectibles, ref PRO-24 ([5c54d2d](https://github.com/leather-io/mono/commit/5c54d2d3cda50c051dc0ef7007e8f8f901c67322))
* **mobile:** change bg colour of approver header, ref LEA-2546 ([a40aef1](https://github.com/leather-io/mono/commit/a40aef17a3e20ea8887122becafa698f5511dcbb))
* **mobile:** collapse the sheet and show toast on fee selection in approver ([f7ccb19](https://github.com/leather-io/mono/commit/f7ccb199f88ab845dd6387e5f1787aa06ae44d08))
* **mobile:** disable external psbt fee editing, closes LEA-2679 ([eaf6a15](https://github.com/leather-io/mono/commit/eaf6a15669167244e5aab8a7d748266e6f4b72aa))
* **mobile:** display accounts with empty balances in Send ([9fe5d4f](https://github.com/leather-io/mono/commit/9fe5d4fad1232529c58c499aca1aff69180437ed))
* **mobile:** display locked STX balance, ref LEA-2627 ([5a6f421](https://github.com/leather-io/mono/commit/5a6f4213a5f3fda9f1557985a56fcefc975393d7))
* **mobile:** don't show avatar border for SIP-10 or runes, ref ENG-77 ([4f76078](https://github.com/leather-io/mono/commit/4f760786d02e8b7ab32c83cf24bda8d876315782))
* **mobile:** ensure QR scanning error only triggers once ([725a84e](https://github.com/leather-io/mono/commit/725a84ece6d034845f916485024d51c569d0c3f1))
* **mobile:** ensure that deriveTotalAccountAddresses is filtered by active accounts, ref LEA-2623 ([24bd714](https://github.com/leather-io/mono/commit/24bd7147e401213f57360809b59f5a9b389dd3a3))
* **mobile:** feature flag FeeBadge until fully implemented, ref PRO-77 ([7ba7bd5](https://github.com/leather-io/mono/commit/7ba7bd5babd57415f6a9b33f1ae4ca1b14023bd4))
* **mobile:** feature flag runes pending long token handling, ref DES-28 PRO-14 ([944b663](https://github.com/leather-io/mono/commit/944b6633c66efe56d7489970efb5fcdbd769924f))
* **mobile:** filter hidden accounts from receive ([967905e](https://github.com/leather-io/mono/commit/967905e511d7669062b831c4f89385043c2e4e74))
* **mobile:** filter send flow account selection by selected asset ([c0156a8](https://github.com/leather-io/mono/commit/c0156a8b65abc0dfb8ac76e7f2bb623be8b93547))
* **mobile:** fix account initialization in send ([c788e62](https://github.com/leather-io/mono/commit/c788e622df02bdfd7395c2900ea3df185e748831))
* **mobile:** fix alignment of avatars, ref LEA-2472 ([83632ad](https://github.com/leather-io/mono/commit/83632ad89bd0bd3aaad48c58b5990509e65b945b))
* **mobile:** fix amount field value and form validation error message flickering ([2690ff4](https://github.com/leather-io/mono/commit/2690ff45af60fcccd57133b6fd0085e02b472683))
* **mobile:** fix animated headers, ref LEA-2461 ([c93b2d5](https://github.com/leather-io/mono/commit/c93b2d5422f1834961852fa2cfe8765d76fa1fce))
* **mobile:** fix inactive browser search input appearance ([0a0041a](https://github.com/leather-io/mono/commit/0a0041a64b38b218854324dfe51574fb68d9d2bf))
* **mobile:** fix lingui bug with duplicate translation ([4f68981](https://github.com/leather-io/mono/commit/4f68981199b59f8806bf5049cf17440eb8350b85))
* **mobile:** fix logo not rendering on QR codes ([087c19c](https://github.com/leather-io/mono/commit/087c19c479d4328e21df16f40e34d61710153860))
* **mobile:** fix padding of network label and settings icon, ref LEA-2471 ([db4fcf5](https://github.com/leather-io/mono/commit/db4fcf5edcf8a30c9cf9951dc1381c55306f7d71))
* **mobile:** fix QR camera entry animation ([4c6bde7](https://github.com/leather-io/mono/commit/4c6bde7815b663858afde49b574f75944d26fab7))
* **mobile:** fix QR scanner reticle positioning ([0b36e12](https://github.com/leather-io/mono/commit/0b36e12eef28a46af25beabab7b9c950c39757d0))
* **mobile:** fix recent recipient suggestion order ([8535474](https://github.com/leather-io/mono/commit/853547444149b90a64305bfea4c830b22cb9d436))
* **mobile:** fix recipient sheet background color ([af81731](https://github.com/leather-io/mono/commit/af81731003710adc13e52531a4b24570b4dcc42e))
* **mobile:** fix sheet navigation analytics, add base prefix ([626556c](https://github.com/leather-io/mono/commit/626556cfff0df500fa959e84db6233a9b439d1e3))
* **mobile:** fix sheet provider order ([4da9121](https://github.com/leather-io/mono/commit/4da912153fb905d5120a491271af1c68e3a6b8ba))
* **mobile:** fix size of activity list item text, ref ENG-109 ([bcc4556](https://github.com/leather-io/mono/commit/bcc45563dfb45ac461dd53ed3d9ec2b2a0f8855a))
* **mobile:** fix the recipient address validation helper ([ddf7f2a](https://github.com/leather-io/mono/commit/ddf7f2a72cbc3a2a1fb9fe15bee9249dfba378c9))
* **mobile:** fix the recipient address validation helper again ([4d3b10c](https://github.com/leather-io/mono/commit/4d3b10c7994af42ff2420952fffa4396d9240a52))
* **mobile:** fix toast padding ([334bb77](https://github.com/leather-io/mono/commit/334bb7700b35c0727cb04101cb9193223f3fda84))
* **mobile:** fix wallets empty state spacing ([a635ea1](https://github.com/leather-io/mono/commit/a635ea13d52eb89f4f830f9a5f5df372cbd79746))
* **mobile:** fix width of empty browser text ([9815a7e](https://github.com/leather-io/mono/commit/9815a7e5f1887ea50749cba390972a04f3ae5c09))
* **mobile:** go to account page on press of account card on settings ([cdeb21d](https://github.com/leather-io/mono/commit/cdeb21d7e1ab23d35ae52b597073455a92eac331))
* **mobile:** hide back button on Receive asset selection unless navigated from account selection ([1f4eb34](https://github.com/leather-io/mono/commit/1f4eb3453005c4bbf94e7e1202257135ad58a984))
* **mobile:** if account hidden go home on back from account page, ref LEA-2623 ([4b04855](https://github.com/leather-io/mono/commit/4b0485526918ed78684707b28444484829d5288b))
* **mobile:** loading states, balance error handling and expo route refactor, ref LEA-1726 ([7f2485d](https://github.com/leather-io/mono/commit/7f2485d048f3694482fbcc8a7add393cd947f3d9))
* **mobile:** make explorer links adapt to network, ref LEA-2582 ([5aa152d](https://github.com/leather-io/mono/commit/5aa152d027a1813def4f40f727eb9ec1cdff8c0d))
* **mobile:** make explorer links adapt to network, ref LEA-2582 ([633e424](https://github.com/leather-io/mono/commit/633e424735c0314f28f208ac6c41ed4f0f35677b))
* **mobile:** make sure we can handle exponential values in formatMoney, ref LEA-2629 ([507dda1](https://github.com/leather-io/mono/commit/507dda19cc702301c38ddeb19469a76df9bcf9a1))
* **mobile:** match "add wallet" sheet to design ([20b6e43](https://github.com/leather-io/mono/commit/20b6e436984d88ddd39d9b9cddc870a631990a84))
* **mobile:** match "secure your wallet" page to design ([c0888c1](https://github.com/leather-io/mono/commit/c0888c12640e42d2d8e812a0db15071f166ee1b6))
* **mobile:** only enable the backup confirmation button after revealing the secret key ([ca30066](https://github.com/leather-io/mono/commit/ca3006693631ab3fdbb6318db8050344fb512263))
* **mobile:** only show receive success as green, ref LEA-2646 ([b2460bb](https://github.com/leather-io/mono/commit/b2460bbb1af2a88de78175b7bf7cac501cfb6523))
* **mobile:** pass prop to simplify isQuoteCurrency, ref ENG-109 ([f87c583](https://github.com/leather-io/mono/commit/f87c583190ba632dc65fe78dd67b52359c22198d))
* **mobile:** prevent useBitcoinAccounts from crashing on wallet deletion, ref ENG-41 ([f0c2ad0](https://github.com/leather-io/mono/commit/f0c2ad0ed68a0c83e41e83b83a4c6d3fddc50e50))
* **mobile:** re-add FlashList resolutions to not crash the build ([5e0440e](https://github.com/leather-io/mono/commit/5e0440e494cc0f14277a1a01e41ec46396f5be29))
* **mobile:** refactor feature flags, gate collectibles and waitlist, ref ENG-16 PRO-12 ([d05bdae](https://github.com/leather-io/mono/commit/d05bdae35b6cb440d84cd64d9968a4af50ad1b11))
* **mobile:** remove gap in ItemLayout for activity list ([5a72a3a](https://github.com/leather-io/mono/commit/5a72a3a96e5eb49ac7c106a62aa3d490cff88c5a))
* **mobile:** remove header icon from sheets, ref LEA-1834 ([fca6ad8](https://github.com/leather-io/mono/commit/fca6ad82c2b84ea16e872aca5d150c05f01bdf2e))
* **mobile:** remove text measurement logic from amount field ([0f8233b](https://github.com/leather-io/mono/commit/0f8233b9b61b599c5465f77e080396cb7f0d2f0c))
* **mobile:** remove unused images ([552ab41](https://github.com/leather-io/mono/commit/552ab41f40b2a7ec8eb9dc23fe008a78b425b762))
* **mobile:** replace activity status indicator icons, ref ENG-37 ([e3663ab](https://github.com/leather-io/mono/commit/e3663ab9d0b2964470d38363285b6eb3f2f9a0b1))
* **mobile:** replace create wallet animations ([11a100e](https://github.com/leather-io/mono/commit/11a100ee76a4855912fb10d4a0f45a9a39c6eb51))
* **mobile:** replace image stickers, ref ENG-110 ([08b1ed7](https://github.com/leather-io/mono/commit/08b1ed7beafff5d1aec675891222392c6a96273b))
* **mobile:** revert change approver BG and add border to some sections, ref LEA-2546 ([7830ee4](https://github.com/leather-io/mono/commit/7830ee49041b22d989fd493aa5a5baf50f12c9ef))
* **mobile:** roll back not found page to appease lint, ref LEA-2562 ([7caaedf](https://github.com/leather-io/mono/commit/7caaedfd5bfaad21cadb223ebc4e8540d3f48437))
* **mobile:** rollback change to fiatCurrencyPreference in state, ref ENG-109 ([fb4c519](https://github.com/leather-io/mono/commit/fb4c5192d9c81f404ce9d500ffd75462abb1b2a0))
* **mobile:** run lingui compile in strict mode to catch errors ([5dfe730](https://github.com/leather-io/mono/commit/5dfe730e889dbfb46439eeb99cdec4baaaf8d1dd))
* **mobile:** show home activity icon in all builds, ref PRO-25 ([0bd34c3](https://github.com/leather-io/mono/commit/0bd34c3c5a50782cb74cc9e6ffb667820dd46953))
* **mobile:** simplify activity implementation restricting to OnChain types, ref LEA-2473 ([67abe59](https://github.com/leather-io/mono/commit/67abe59823c45f86e8567ffe25172fd6f5f47d4a))
* **mobile:** sort tokens, add FlashList for performance, ref LEA-2310 ([633e424](https://github.com/leather-io/mono/commit/633e424735c0314f28f208ac6c41ed4f0f35677b))
* **mobile:** sort tokens, add FlashList for performance, ref LEA-2310 ([3be69b7](https://github.com/leather-io/mono/commit/3be69b7bdb2cc97c5a408de2345ed8d0db666a3a))
* **mobile:** swap out stickers, LEA-2592 ([fe41b78](https://github.com/leather-io/mono/commit/fe41b786e64062871ecad447e74072e57bb299da))
* **mobile:** truncate long token names with ellipsis, ref ENG-33 ([319c95e](https://github.com/leather-io/mono/commit/319c95ea09a0c47975fdd1ab7c85730001453d92))
* **mobile:** update activity widget styles, ref LEA-2473 ([7ae695d](https://github.com/leather-io/mono/commit/7ae695d224bbc707ce751bf8f128722e09351e7b))
* **mobile:** update asset details screen in Receive to match the design ([49d7cf0](https://github.com/leather-io/mono/commit/49d7cf0d7284e02887c6f88d40139a6491b35a80))
* **mobile:** update max amount in Send form on recipient change ([f1ac38b](https://github.com/leather-io/mono/commit/f1ac38baf0dd8288ad2ae512ec307c2ce925180e))
* **mobile:** update NSPrivacyAccessedAPIType value in app config ([5a181b4](https://github.com/leather-io/mono/commit/5a181b431d3a96b4de7bc03de0c469973debe828))
* **mobile:** update ui copy, ref LEA-2595 ([a5f93b5](https://github.com/leather-io/mono/commit/a5f93b5fceeb6137eb6ed39690dbf48d7141b144))
* **mobile:** use 2px border with on browser tabs ([e3647b1](https://github.com/leather-io/mono/commit/e3647b1720195e353cf030678de8ddebfc2efc14))
* **mobile:** use availableUnlockedBalance for STX in account selection screen, ref LEA-2644 ([deddbcf](https://github.com/leather-io/mono/commit/deddbcf9f5bd71fa44c44553535ecd49c6eebf65))
* **mobile:** use correct action bar gradient stop color ([f455976](https://github.com/leather-io/mono/commit/f455976e5f055e4f587cc44ce41be142ca16cb26))
* only show widgets if data ([e220484](https://github.com/leather-io/mono/commit/e2204842ba439a249ce4f08bfa5f664ae0c072be))
* open windows inside webview ([b65e92f](https://github.com/leather-io/mono/commit/b65e92f46dea6d67f07be9f2d9f75d9496bd36fc))
* re-add crowdin action and update crowdin ([9072786](https://github.com/leather-io/mono/commit/9072786a7dda25939cde563d190d1a1903fa9fb9))
* refactor recover wallet ([d3683a9](https://github.com/leather-io/mono/commit/d3683a93d8a62ac0e29d48b6d0f3c5af66113b0d))
* release please update app config ([1080402](https://github.com/leather-io/mono/commit/10804027312eb861ecb8ac9153d417c3b147f5fb))
* remove redundant checks from address validation ([7da51a1](https://github.com/leather-io/mono/commit/7da51a18a7136d26738fd9b43a5d3eb2d3a4a723))
* remove Sentry for now ([7ec6a5e](https://github.com/leather-io/mono/commit/7ec6a5e981d7a766642156ca0a55145cf00b351d))
* remove suggested tab and earn opportunities ([29cacc4](https://github.com/leather-io/mono/commit/29cacc42a35603b4a91d2934d437ab8e081286c8))
* reset wallet route ([f5969a4](https://github.com/leather-io/mono/commit/f5969a45a9d2faaf43fee8c15ca370b7aff6005b))
* revamp splash screen ([4121857](https://github.com/leather-io/mono/commit/412185749c7783c709248f25b47a851a7b1c1bf6))
* revert change to format money ([37d6044](https://github.com/leather-io/mono/commit/37d604476d51b949dffc1b7f0fef2698766404f2))
* sheet children unmount issue ([68f886d](https://github.com/leather-io/mono/commit/68f886de82bed710652e58fd58d7ef90ae1526fa))
* trim whitespace from key copy automatically, ref LEA-2146 ([2fdea2f](https://github.com/leather-io/mono/commit/2fdea2f11d13340352fbdf3e4a155ace8bb8cc32))
* **ui:** decrease sheet header height ([fa50c03](https://github.com/leather-io/mono/commit/fa50c03d37e8b0221137ecf927f20c73bc46ef04))
* **ui:** support children as render prop in bottom sheet ([fa70b4d](https://github.com/leather-io/mono/commit/fa70b4dce414e06593981a9fe012ea014adfdeaf))
* update border radius on search bar ([e3108cb](https://github.com/leather-io/mono/commit/e3108cb5ae0e45150a476d14bff4ed7dfb12d9c5))
* update browser suggested tab ([7226bb0](https://github.com/leather-io/mono/commit/7226bb071c6bd3e7a4aa9858920e4d4b2955157a))
* update browser ui ([925f37f](https://github.com/leather-io/mono/commit/925f37f90b73eb22a0ac55247f099445823e9f26))
* update currently failing unit tests to help them pass, ref ENG-6 ([ae55606](https://github.com/leather-io/mono/commit/ae556061a3c78aedce137e723443ce073ef207a9))
* update mobile unit test runner to make sure it runs in CI, ref ENG-6 ([cab4328](https://github.com/leather-io/mono/commit/cab4328d9b3bd7b722e9cba686a9330e60f2f65a))
* update search bar footer ([390c982](https://github.com/leather-io/mono/commit/390c9827c6a12d6d29a38b6f8274abc65643e0fe))
* update translations ([093b2fc](https://github.com/leather-io/mono/commit/093b2fcede12da41d814747b058670e897c5b3f7))
* url search bar bug ([c46f0ee](https://github.com/leather-io/mono/commit/c46f0ee8514a604736fb9ef0b9f1eff59080189b))
* use crowdin translations ([b161c47](https://github.com/leather-io/mono/commit/b161c479b8b309d6786e3a5b5fc34913f94b57cc))
* utxo inscription check html page path ([cf72e09](https://github.com/leather-io/mono/commit/cf72e098b52b2bfaa17034c8ef738362a2270452))
* **web:** adjust styles, upgrade packages, closes ENG-50 ENG-45 ([17bb885](https://github.com/leather-io/mono/commit/17bb8858a1d51f6df6b274142a1fc5a505a8b97c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.18.0
    * @leather.io/ui bumped to 1.72.0

## [2.52.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.51.1...@leather.io/mobile-v2.52.0) (2025-06-12)

### Features

* eas updates ([1169ac4](https://github.com/leather-io/mono/commit/1169ac446923cd15bac6e384afdb06c9442cd8fe))

### Bug Fixes

* **mobile:** display accounts with empty balances in Send ([9fe5d4f](https://github.com/leather-io/mono/commit/9fe5d4fad1232529c58c499aca1aff69180437ed))
* **mobile:** use correct action bar gradient stop color ([f455976](https://github.com/leather-io/mono/commit/f455976e5f055e4f587cc44ce41be142ca16cb26))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.17.0
    * @leather.io/ui bumped to 1.71.0

## [2.51.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.50.0...@leather.io/mobile-v2.51.0) (2025-06-07)

### Features

* add client id to leather api reqs ([41b6cdd](https://github.com/leather-io/mono/commit/41b6cdd3b884fba7eb60563b6dcccf5a855e1d17))
* add min max fns to calc money ([62dc157](https://github.com/leather-io/mono/commit/62dc157ada4aaa76b4a054861264748de4f04d4a))
* add new tracking events for pooled/liquid stacking ([178c833](https://github.com/leather-io/mono/commit/178c83368688d1f98135d765bc260830edf016e0))
* add pooling duration component ([9b09b26](https://github.com/leather-io/mono/commit/9b09b26defdcf5335eb8e1f10323e30498034ce7))
* add tokens pages, avatars indicators, animated sheet header ref LEA-2017 ([2c099c1](https://github.com/leather-io/mono/commit/2c099c154ddf2b5b3009f8b3e48c82533ad2b873))
* authenticate tx broadcast requests to hiro ([bf85738](https://github.com/leather-io/mono/commit/bf85738b804a4db65cfd4daa39cd5fa45211c325))
* browser back button ([65f0801](https://github.com/leather-io/mono/commit/65f08014d925aea9cf928ee32f9d8fd1b6e9c6eb))
* browser loading ([587a622](https://github.com/leather-io/mono/commit/587a6224e859f11e61d6390e4dc44110a2444eb8))
* browser ui ([34cf34b](https://github.com/leather-io/mono/commit/34cf34b147c261056200b20232fb404308056025))
* cms integration ([1f4ce37](https://github.com/leather-io/mono/commit/1f4ce379d7606dea540e24349a1de4122c7a0caf))
* collectibles service ([5a1cd63](https://github.com/leather-io/mono/commit/5a1cd635dca5c34cfa1baff4185296dcc440288a))
* commit po files and ensure we upload them as the translation source of truth for crowdin ([43089ce](https://github.com/leather-io/mono/commit/43089ce176eb80935e0df807e986ce722672cf79))
* consolidate http cache config ([7226d99](https://github.com/leather-io/mono/commit/7226d998f8cfa83ce78c5055ea25f5a4165532a9))
* delete search text button ([1d8ab42](https://github.com/leather-io/mono/commit/1d8ab42b7dcf1b611acca4d6cf6a6f238b71c096))
* enhance utxo model ([b23fdd5](https://github.com/leather-io/mono/commit/b23fdd5eef83c923ce36ef99a1164071e2b6f035))
* ensure platform defaults correctly set on mobile ([6956699](https://github.com/leather-io/mono/commit/69566995267061d4661e6094c04d21b9a732deaf))
* expo sdk 53 ([476c547](https://github.com/leather-io/mono/commit/476c5476b73b03d8e008d9ed04594aa53d7bd97e))
* implement getInfo and supportedMethods sip30 ([305f084](https://github.com/leather-io/mono/commit/305f08405973944f1f0ed0caae62179f6093c827))
* integrate activity service to UI, ref LEA-2285 ([ef37ae1](https://github.com/leather-io/mono/commit/ef37ae11e633b949f03afc4a01b52b29e97207a8))
* integrate collectibles, ref LEA-1426 ([8639772](https://github.com/leather-io/mono/commit/86397724e64ed7f29ac610761e0f87684b5db8f8))
* integrate consolidated token api endpoints ([5b096f3](https://github.com/leather-io/mono/commit/5b096f35a22bd048ddc3716529924c33da2f3151))
* integrate leather api types into client ([c6ea29b](https://github.com/leather-io/mono/commit/c6ea29b3bc472f7fdfe9d5ab2880bbffa6a68cf4))
* latest web searches first ([2d2cb92](https://github.com/leather-io/mono/commit/2d2cb923f78bfff88705c5929d933c1a55c8a59d))
* **mobile:** add account icon randomization ([015a479](https://github.com/leather-io/mono/commit/015a47968193713f136474def4dc1698ce5dea25))
* **mobile:** add analytics tracking to action bar items ([6894d05](https://github.com/leather-io/mono/commit/6894d058e7e8cca35292ba3049266f0f88d449ed))
* **mobile:** add analytics tracking to Receive flow ([91ca7a6](https://github.com/leather-io/mono/commit/91ca7a6c103adf2a4591e920e5df18d5fc8598d1))
* **mobile:** add analytics tracking to Send flow ([ab31acf](https://github.com/leather-io/mono/commit/ab31acf47a9b590bf26abb956218ea4ec853ff27))
* **mobile:** add device id to settings ([a5b5f58](https://github.com/leather-io/mono/commit/a5b5f589784902cad7b6e07854747104ba2ce966))
* **mobile:** add display preference override to account address ([9ddec3a](https://github.com/leather-io/mono/commit/9ddec3ae6526850796195e7adff60099904a3794))
* **mobile:** add earn stacking widget, ref LEA-2515 ([cd6dc22](https://github.com/leather-io/mono/commit/cd6dc223e01d2a786ba3911114c4db0f6437c388))
* **mobile:** add logic for recipient suggestions and search ([979f1fa](https://github.com/leather-io/mono/commit/979f1faa08da3c0ed7f504b74f76824acb8767f7))
* **mobile:** add paste button to recipient selector in Send ([2167604](https://github.com/leather-io/mono/commit/2167604e20add8681510478ba5c765b1bd73ea44))
* **mobile:** add QR code to receive ([eb69887](https://github.com/leather-io/mono/commit/eb69887c819a70da53e4e71c7fe985ef84dac118))
* **mobile:** add QR scanning to Send ([fb4c703](https://github.com/leather-io/mono/commit/fb4c703af9c8394e3fae45a5e04ef5716d240b1f))
* **mobile:** add recipient selector guard ([53d1c12](https://github.com/leather-io/mono/commit/53d1c1265d897b2cedd0c54b1d4478832c54a075))
* **mobile:** add recipient selector layout and a hook ([a988d93](https://github.com/leather-io/mono/commit/a988d93a98e7b2f536e8cf810e5f0d050cc236e2))
* **mobile:** add relative date to recipient recents ([e3e09d3](https://github.com/leather-io/mono/commit/e3e09d37d0a4264bf5346f0326cc0d911509c918))
* **mobile:** add search empty state to the recipient flow ([ef3f5d9](https://github.com/leather-io/mono/commit/ef3f5d98d09a533d7fa07757dca3950053063cf8))
* **mobile:** add send form error view ([ffc0f23](https://github.com/leather-io/mono/commit/ffc0f233f2bc9931a183659050dfb59f234d8907))
* **mobile:** add the layout for advanced recipient flow ([70f5acc](https://github.com/leather-io/mono/commit/70f5acc66fecff8f79aa8d483b313df6a6a55723))
* **mobile:** earn marketing cards, ref LEA-2515 ([d67ebb5](https://github.com/leather-io/mono/commit/d67ebb532c5f798b5fe0fac5fb03af94c6b8b60d))
* **mobile:** minus sign ([52c64d7](https://github.com/leather-io/mono/commit/52c64d71317309b53646cee2a2f2f6b326e72ad1))
* **mobile:** pre-select account when Receive is opened from Account screen ([97fd22b](https://github.com/leather-io/mono/commit/97fd22bede1e0eb4de2aaee9167a38bd3dc8b8bd))
* **mobile:** update native icon button ([70ae491](https://github.com/leather-io/mono/commit/70ae491ff48ee47b302f033d62e1c95589c1769e))
* movies queries away from [@leather](https://github.com/leather).io/query ([64f39a9](https://github.com/leather-io/mono/commit/64f39a90a14c5d285f6aae74a6ad593588844a19))
* prevent missing metadata refetch ([955dcfc](https://github.com/leather-io/mono/commit/955dcfcf79a17a9fc956f150644d9f2e09430fba))
* sentry ([9243cb8](https://github.com/leather-io/mono/commit/9243cb87cfb798a738726e2283a3e6553448245f))
* show app icons ([955f97f](https://github.com/leather-io/mono/commit/955f97f7b41d6208cc3540662147b2dc90c43f64))
* sign message ([e5617b5](https://github.com/leather-io/mono/commit/e5617b529d3e7ce2ff5e10734e52e05e63c9a385))
* sip30 deploy and call contracts ([16d69dc](https://github.com/leather-io/mono/commit/16d69dc3658545a06ce0555fd46cdf1da139e26e))
* sip30 get addresses ([b125082](https://github.com/leather-io/mono/commit/b1250823adddc123124fefe47c87bb5338703f8a))
* sip30 message signing ([52f4239](https://github.com/leather-io/mono/commit/52f42397ad47db11b2dc826fd63bb01d0ab4c545))
* sip30 sendTransfer ([4fc910e](https://github.com/leather-io/mono/commit/4fc910e5b44e839669a2695a6ff0c720a9ccc145))
* sip30 transfers ([502c825](https://github.com/leather-io/mono/commit/502c825e8d5e261dbe991315c0aaa2d6f78f00b2))
* stack in a pool form part 1 ([35e4ee9](https://github.com/leather-io/mono/commit/35e4ee939212196980e80c5f088f0a9cb48f3f32))
* stx_signTransaction ([a8a4204](https://github.com/leather-io/mono/commit/a8a4204dfeafcb4f528fd568504488a45855f75d))
* stx_signTransaction (part 2) ([8315231](https://github.com/leather-io/mono/commit/8315231d1ef4f305398b0ccf4a546e0e25582ee3))
* support all currencies as market data base ([90f26c6](https://github.com/leather-io/mono/commit/90f26c60bdb36851180d707ad52e14002d8a9942))
* support btc in conversion unit ([3cf019a](https://github.com/leather-io/mono/commit/3cf019a17c4e6a9497cccbe646614fa2e8868c5e))
* **ui:** preselect account when opening Send from account screen ([5b50352](https://github.com/leather-io/mono/commit/5b503525bc09ff5d14334c691fd785655c3d4082))
* **web:** auth button styling ([495dda3](https://github.com/leather-io/mono/commit/495dda37d993cf1688707f0474cb94e1b9cfbef8))

### Bug Fixes

* add new route for account balances and correct account total, ref LEA-2017 ([40bc482](https://github.com/leather-io/mono/commit/40bc482c24589f75027f5a90491bef7d0d7e338d))
* add waitlist trigger for Save To, ref LEA-1825 ([9d691b7](https://github.com/leather-io/mono/commit/9d691b7414d15ca5ecf50845f7332fd6f763c444))
* adding account stays loading on failed auth check ([c101da4](https://github.com/leather-io/mono/commit/c101da459a6dfa570b996db106b4a214cd6a7bb4))
* adjust icon padding, ref LEA-2003 ([730cc0a](https://github.com/leather-io/mono/commit/730cc0a7b9233a1ca88e7ed4111f533ca10ecc5e))
* android content inset ([49c9c04](https://github.com/leather-io/mono/commit/49c9c04204ef895645aa661d58c1e9dcdbaa1bb0))
* android dapp crash ([a5dc417](https://github.com/leather-io/mono/commit/a5dc41717f717ecfdfc03d6e349a38de5d7040fe))
* android navigation and blurview ([f516f32](https://github.com/leather-io/mono/commit/f516f323f98087f5bc8f9b7b4b8644f97ef3d660))
* android release track ([7ca6474](https://github.com/leather-io/mono/commit/7ca6474a69ebb4fe6153df60f535256a3a5de420))
* android sluggish sheet ([db6f7fe](https://github.com/leather-io/mono/commit/db6f7fe4dae974f4f37f570830dbca4865b889f0))
* approver buttons get lost sometimes ([1654bc7](https://github.com/leather-io/mono/commit/1654bc709ad99f904d5a035525e0a0148ed21f5c))
* assets ([a3b7a95](https://github.com/leather-io/mono/commit/a3b7a95cc8d7d2d61ba12c60b6fcfc0185189881))
* auto focus on textinput for mnemonic, ref LEA-2361 ([fa7e5b5](https://github.com/leather-io/mono/commit/fa7e5b55c93025110c70ccfb11d8cc9f54f541fd))
* back handler for android ([59795ce](https://github.com/leather-io/mono/commit/59795ce21b485e46acbfafa02dfd844a4e6a5782))
* browser footer blocking website ui ([50e529b](https://github.com/leather-io/mono/commit/50e529bff7c90eca83a9c2eaabc624dba9f0d9f9))
* browser illustration colors ([b948cff](https://github.com/leather-io/mono/commit/b948cff23dc6bff2891a2e810ce06fafc930c302))
* browser input ([4ca8ef4](https://github.com/leather-io/mono/commit/4ca8ef4cf0cc15df6b450c1c1e0c7a9fb07d93ee))
* browser issues ([af47760](https://github.com/leather-io/mono/commit/af477602e47ee8a90fa75987d57e64909d7ebb34))
* build ios app on xcode 16 ([1b21c09](https://github.com/leather-io/mono/commit/1b21c09a772eadf87283edbe5e3d54300be9a73d))
* collectibles width ([1bc3734](https://github.com/leather-io/mono/commit/1bc37344caaab5f7f9d0d60a09abab1803748797))
* dapp feature flag ([1561d66](https://github.com/leather-io/mono/commit/1561d667cc6b4eecd6f94087daa96ea5f88543c0))
* delete btc balance release flag ([1940991](https://github.com/leather-io/mono/commit/1940991bedf8b037da82bbf532e6ede3e54bb73e))
* delete dev console ([587cd6a](https://github.com/leather-io/mono/commit/587cd6a54321487011a34c736b00cbe1b1a3fec1))
* dev builds ([9f9857e](https://github.com/leather-io/mono/commit/9f9857edc5514e60f70e3c7fcd49405a1606cd3a))
* disable account reorder for now ([38ac998](https://github.com/leather-io/mono/commit/38ac9984835482a8966e929cc087a5929d297d75))
* disable locale change option in prod pending sheet addition, ref LEA-2138 ([b63b205](https://github.com/leather-io/mono/commit/b63b2050b8d1cbd9699ee4a3e1030728bbd40abf))
* don't show activity button when app has no wallets ([d737ddf](https://github.com/leather-io/mono/commit/d737ddf21e293abd806a98fc635a7383e470706c))
* dont go to wrong url ([2a49d67](https://github.com/leather-io/mono/commit/2a49d670ca2d6b5a3030bd42ccc8f4d4708e4d53))
* dragging browser ([4941bb6](https://github.com/leather-io/mono/commit/4941bb60ecbf10bddde44963e6ad5b2ae1a966c4))
* eas builds ([7d5e7ba](https://github.com/leather-io/mono/commit/7d5e7ba68f03256b886ccb5df5fc3189de852b88))
* empty activity ([8c72e81](https://github.com/leather-io/mono/commit/8c72e8174eb6267556c9a4fa4e78d17038c950e6))
* ensure we set proper border radius and use container on browser, closes LEA-2492 ([3c12795](https://github.com/leather-io/mono/commit/3c127952414f03871057b84d6b2dde471690b163))
* fix lingui ([395ac5a](https://github.com/leather-io/mono/commit/395ac5a05edca0ed28f88b619a6a103ba3a70a10))
* fix position of TextInput error message, ref LEA-2177 ([f50d986](https://github.com/leather-io/mono/commit/f50d986ffb105ba2f9ad9bd95f82c5d432e0f245))
* fix problem with lingui dynamic key ([28f4c1d](https://github.com/leather-io/mono/commit/28f4c1d2ae32a776fc8d8c6acc0a3fca03ff7893))
* linking to browser instead of safari ([34e9ff2](https://github.com/leather-io/mono/commit/34e9ff22b0a0522d5b1dc2729a5eb34b868d58bc))
* manually specify latest iOS to appease AppStore ([61c2308](https://github.com/leather-io/mono/commit/61c23080afafa412f2df6f5e20dd1c38a1e65fb2))
* metro update ([70c57e7](https://github.com/leather-io/mono/commit/70c57e7d1052a74d47f976a14eaa872deace3d96))
* mobile builds ([66d31cb](https://github.com/leather-io/mono/commit/66d31cb3052e0254d16756cf38d20a2d71bf5903))
* **mobile:** activity ui updates, ref ENG-37 ([1b2415a](https://github.com/leather-io/mono/commit/1b2415a4b527f16ad8d7e524990b7feaf8361eed))
* **mobile:** add border and shadow to browser search bar ([4b17733](https://github.com/leather-io/mono/commit/4b17733366daa436d9645f1612349faf59305601))
* **mobile:** add border to browser recents screenshots ([65adeac](https://github.com/leather-io/mono/commit/65adeace6f1dbff69987fb4f2f26c5f010a5b1b5))
* **mobile:** add border to secret key wrapper ([d80c348](https://github.com/leather-io/mono/commit/d80c3481fa9577bc5325977c91260b970e2d61d6))
* **mobile:** add custom retry logic for queries ([dd4cc0a](https://github.com/leather-io/mono/commit/dd4cc0ad44f32b2e35f19dc9fc1daa6f05630db6))
* **mobile:** add fill animation to QR reticle ([da91e46](https://github.com/leather-io/mono/commit/da91e467c7564fb27a9f416010d914866f150c99))
* **mobile:** add FlashList to Activity to improve performance ([2f6d4fc](https://github.com/leather-io/mono/commit/2f6d4fc472cd6ef137f03e7dff9d9aa025968816))
* **mobile:** add guards against undefined bitcoinAccounts if wallets deleted, ref ENG-41 ([73c1a28](https://github.com/leather-io/mono/commit/73c1a28de5076f6feba6923afbbcb9bb91835d5b))
* **mobile:** add new collectible designs, ref ENG-33 ([c29a670](https://github.com/leather-io/mono/commit/c29a6707aeecf7f7ceb90c973819d0ee3c1cd7e0))
* **mobile:** add new key for Stacks layer 2, ref PRO-23 ([177a9c5](https://github.com/leather-io/mono/commit/177a9c54f7a0e1f52a1ef026c6aab0edd90dd30f))
* **mobile:** add new token balance designs, ref ENG-33 ([a002e98](https://github.com/leather-io/mono/commit/a002e988ba5e2ed11f1be7a6ab9734e40a0efdfb))
* **mobile:** add sentry DSN ([7a3df28](https://github.com/leather-io/mono/commit/7a3df2892fb470e9bcf222995427f901f2fb8615))
* **mobile:** add text labels to action bar and sheet headers, ref PRO-13 ([89d69c3](https://github.com/leather-io/mono/commit/89d69c3ddebcac5b6c03f71ed0e5f4d448780a37))
* **mobile:** add vertical padding to text input ([105a3b3](https://github.com/leather-io/mono/commit/105a3b350bd78e6cb7f47d0ac5484855b725b8a1))
* **mobile:** add wallet name to account page, ref LEA-2497 ([38f9de5](https://github.com/leather-io/mono/commit/38f9de58537a012a5f7b2d6eaba7be447657bbee))
* **mobile:** allow users to access account settings from account page, ref PRO-17 ([2362f9f](https://github.com/leather-io/mono/commit/2362f9f3c57cb9ffdbffe8fbca1a8ffe22906be0))
* **mobile:** auto-show guard sheet on severity change ([033e10d](https://github.com/leather-io/mono/commit/033e10d033f3b98d1d123315076dfa50530ca2ec))
* **mobile:** banish fiat from the app, ref ENG-109 ([a5fccff](https://github.com/leather-io/mono/commit/a5fccff32536f4bf93cd4391e78f24d3624d1c5b))
* **mobile:** bring back action bar, tweak the design ([3d3e808](https://github.com/leather-io/mono/commit/3d3e8087ae7f99340fd6e313bead1f8b0e8d5be9))
* **mobile:** change approver BG and add border to some sections, ref LEA-2546 ([ad8e040](https://github.com/leather-io/mono/commit/ad8e040f79a93184b408ae754c23be59b46848e8))
* **mobile:** change backup text to remove collectibles, ref PRO-24 ([5c54d2d](https://github.com/leather-io/mono/commit/5c54d2d3cda50c051dc0ef7007e8f8f901c67322))
* **mobile:** change bg colour of approver header, ref LEA-2546 ([a40aef1](https://github.com/leather-io/mono/commit/a40aef17a3e20ea8887122becafa698f5511dcbb))
* **mobile:** collapse the sheet and show toast on fee selection in approver ([f7ccb19](https://github.com/leather-io/mono/commit/f7ccb199f88ab845dd6387e5f1787aa06ae44d08))
* **mobile:** disable external psbt fee editing, closes LEA-2679 ([eaf6a15](https://github.com/leather-io/mono/commit/eaf6a15669167244e5aab8a7d748266e6f4b72aa))
* **mobile:** display locked STX balance, ref LEA-2627 ([5a6f421](https://github.com/leather-io/mono/commit/5a6f4213a5f3fda9f1557985a56fcefc975393d7))
* **mobile:** don't show avatar border for SIP-10 or runes, ref ENG-77 ([4f76078](https://github.com/leather-io/mono/commit/4f760786d02e8b7ab32c83cf24bda8d876315782))
* **mobile:** ensure QR scanning error only triggers once ([725a84e](https://github.com/leather-io/mono/commit/725a84ece6d034845f916485024d51c569d0c3f1))
* **mobile:** ensure that deriveTotalAccountAddresses is filtered by active accounts, ref LEA-2623 ([24bd714](https://github.com/leather-io/mono/commit/24bd7147e401213f57360809b59f5a9b389dd3a3))
* **mobile:** feature flag FeeBadge until fully implemented, ref PRO-77 ([7ba7bd5](https://github.com/leather-io/mono/commit/7ba7bd5babd57415f6a9b33f1ae4ca1b14023bd4))
* **mobile:** feature flag runes pending long token handling, ref DES-28 PRO-14 ([944b663](https://github.com/leather-io/mono/commit/944b6633c66efe56d7489970efb5fcdbd769924f))
* **mobile:** filter hidden accounts from receive ([967905e](https://github.com/leather-io/mono/commit/967905e511d7669062b831c4f89385043c2e4e74))
* **mobile:** filter send flow account selection by selected asset ([c0156a8](https://github.com/leather-io/mono/commit/c0156a8b65abc0dfb8ac76e7f2bb623be8b93547))
* **mobile:** fix account initialization in send ([c788e62](https://github.com/leather-io/mono/commit/c788e622df02bdfd7395c2900ea3df185e748831))
* **mobile:** fix alignment of avatars, ref LEA-2472 ([83632ad](https://github.com/leather-io/mono/commit/83632ad89bd0bd3aaad48c58b5990509e65b945b))
* **mobile:** fix amount field value and form validation error message flickering ([2690ff4](https://github.com/leather-io/mono/commit/2690ff45af60fcccd57133b6fd0085e02b472683))
* **mobile:** fix animated headers, ref LEA-2461 ([c93b2d5](https://github.com/leather-io/mono/commit/c93b2d5422f1834961852fa2cfe8765d76fa1fce))
* **mobile:** fix inactive browser search input appearance ([0a0041a](https://github.com/leather-io/mono/commit/0a0041a64b38b218854324dfe51574fb68d9d2bf))
* **mobile:** fix lingui bug with duplicate translation ([4f68981](https://github.com/leather-io/mono/commit/4f68981199b59f8806bf5049cf17440eb8350b85))
* **mobile:** fix logo not rendering on QR codes ([087c19c](https://github.com/leather-io/mono/commit/087c19c479d4328e21df16f40e34d61710153860))
* **mobile:** fix padding of network label and settings icon, ref LEA-2471 ([db4fcf5](https://github.com/leather-io/mono/commit/db4fcf5edcf8a30c9cf9951dc1381c55306f7d71))
* **mobile:** fix QR camera entry animation ([4c6bde7](https://github.com/leather-io/mono/commit/4c6bde7815b663858afde49b574f75944d26fab7))
* **mobile:** fix QR scanner reticle positioning ([0b36e12](https://github.com/leather-io/mono/commit/0b36e12eef28a46af25beabab7b9c950c39757d0))
* **mobile:** fix recent recipient suggestion order ([8535474](https://github.com/leather-io/mono/commit/853547444149b90a64305bfea4c830b22cb9d436))
* **mobile:** fix recipient sheet background color ([af81731](https://github.com/leather-io/mono/commit/af81731003710adc13e52531a4b24570b4dcc42e))
* **mobile:** fix sheet navigation analytics, add base prefix ([626556c](https://github.com/leather-io/mono/commit/626556cfff0df500fa959e84db6233a9b439d1e3))
* **mobile:** fix sheet provider order ([4da9121](https://github.com/leather-io/mono/commit/4da912153fb905d5120a491271af1c68e3a6b8ba))
* **mobile:** fix size of activity list item text, ref ENG-109 ([bcc4556](https://github.com/leather-io/mono/commit/bcc45563dfb45ac461dd53ed3d9ec2b2a0f8855a))
* **mobile:** fix the recipient address validation helper ([ddf7f2a](https://github.com/leather-io/mono/commit/ddf7f2a72cbc3a2a1fb9fe15bee9249dfba378c9))
* **mobile:** fix the recipient address validation helper again ([4d3b10c](https://github.com/leather-io/mono/commit/4d3b10c7994af42ff2420952fffa4396d9240a52))
* **mobile:** fix toast padding ([334bb77](https://github.com/leather-io/mono/commit/334bb7700b35c0727cb04101cb9193223f3fda84))
* **mobile:** fix wallets empty state spacing ([a635ea1](https://github.com/leather-io/mono/commit/a635ea13d52eb89f4f830f9a5f5df372cbd79746))
* **mobile:** fix width of empty browser text ([9815a7e](https://github.com/leather-io/mono/commit/9815a7e5f1887ea50749cba390972a04f3ae5c09))
* **mobile:** go to account page on press of account card on settings ([cdeb21d](https://github.com/leather-io/mono/commit/cdeb21d7e1ab23d35ae52b597073455a92eac331))
* **mobile:** hide back button on Receive asset selection unless navigated from account selection ([1f4eb34](https://github.com/leather-io/mono/commit/1f4eb3453005c4bbf94e7e1202257135ad58a984))
* **mobile:** if account hidden go home on back from account page, ref LEA-2623 ([4b04855](https://github.com/leather-io/mono/commit/4b0485526918ed78684707b28444484829d5288b))
* **mobile:** loading states, balance error handling and expo route refactor, ref LEA-1726 ([7f2485d](https://github.com/leather-io/mono/commit/7f2485d048f3694482fbcc8a7add393cd947f3d9))
* **mobile:** make explorer links adapt to network, ref LEA-2582 ([5aa152d](https://github.com/leather-io/mono/commit/5aa152d027a1813def4f40f727eb9ec1cdff8c0d))
* **mobile:** make explorer links adapt to network, ref LEA-2582 ([633e424](https://github.com/leather-io/mono/commit/633e424735c0314f28f208ac6c41ed4f0f35677b))
* **mobile:** make sure we can handle exponential values in formatMoney, ref LEA-2629 ([507dda1](https://github.com/leather-io/mono/commit/507dda19cc702301c38ddeb19469a76df9bcf9a1))
* **mobile:** match "add wallet" sheet to design ([20b6e43](https://github.com/leather-io/mono/commit/20b6e436984d88ddd39d9b9cddc870a631990a84))
* **mobile:** match "secure your wallet" page to design ([c0888c1](https://github.com/leather-io/mono/commit/c0888c12640e42d2d8e812a0db15071f166ee1b6))
* **mobile:** only enable the backup confirmation button after revealing the secret key ([ca30066](https://github.com/leather-io/mono/commit/ca3006693631ab3fdbb6318db8050344fb512263))
* **mobile:** only show receive success as green, ref LEA-2646 ([b2460bb](https://github.com/leather-io/mono/commit/b2460bbb1af2a88de78175b7bf7cac501cfb6523))
* **mobile:** pass prop to simplify isQuoteCurrency, ref ENG-109 ([f87c583](https://github.com/leather-io/mono/commit/f87c583190ba632dc65fe78dd67b52359c22198d))
* **mobile:** prevent useBitcoinAccounts from crashing on wallet deletion, ref ENG-41 ([f0c2ad0](https://github.com/leather-io/mono/commit/f0c2ad0ed68a0c83e41e83b83a4c6d3fddc50e50))
* **mobile:** re-add FlashList resolutions to not crash the build ([5e0440e](https://github.com/leather-io/mono/commit/5e0440e494cc0f14277a1a01e41ec46396f5be29))
* **mobile:** refactor feature flags, gate collectibles and waitlist, ref ENG-16 PRO-12 ([d05bdae](https://github.com/leather-io/mono/commit/d05bdae35b6cb440d84cd64d9968a4af50ad1b11))
* **mobile:** remove gap in ItemLayout for activity list ([5a72a3a](https://github.com/leather-io/mono/commit/5a72a3a96e5eb49ac7c106a62aa3d490cff88c5a))
* **mobile:** remove header icon from sheets, ref LEA-1834 ([fca6ad8](https://github.com/leather-io/mono/commit/fca6ad82c2b84ea16e872aca5d150c05f01bdf2e))
* **mobile:** remove text measurement logic from amount field ([0f8233b](https://github.com/leather-io/mono/commit/0f8233b9b61b599c5465f77e080396cb7f0d2f0c))
* **mobile:** remove unused images ([552ab41](https://github.com/leather-io/mono/commit/552ab41f40b2a7ec8eb9dc23fe008a78b425b762))
* **mobile:** replace activity status indicator icons, ref ENG-37 ([e3663ab](https://github.com/leather-io/mono/commit/e3663ab9d0b2964470d38363285b6eb3f2f9a0b1))
* **mobile:** replace create wallet animations ([11a100e](https://github.com/leather-io/mono/commit/11a100ee76a4855912fb10d4a0f45a9a39c6eb51))
* **mobile:** replace image stickers, ref ENG-110 ([08b1ed7](https://github.com/leather-io/mono/commit/08b1ed7beafff5d1aec675891222392c6a96273b))
* **mobile:** revert change approver BG and add border to some sections, ref LEA-2546 ([7830ee4](https://github.com/leather-io/mono/commit/7830ee49041b22d989fd493aa5a5baf50f12c9ef))
* **mobile:** roll back not found page to appease lint, ref LEA-2562 ([7caaedf](https://github.com/leather-io/mono/commit/7caaedfd5bfaad21cadb223ebc4e8540d3f48437))
* **mobile:** rollback change to fiatCurrencyPreference in state, ref ENG-109 ([fb4c519](https://github.com/leather-io/mono/commit/fb4c5192d9c81f404ce9d500ffd75462abb1b2a0))
* **mobile:** run lingui compile in strict mode to catch errors ([5dfe730](https://github.com/leather-io/mono/commit/5dfe730e889dbfb46439eeb99cdec4baaaf8d1dd))
* **mobile:** show home activity icon in all builds, ref PRO-25 ([0bd34c3](https://github.com/leather-io/mono/commit/0bd34c3c5a50782cb74cc9e6ffb667820dd46953))
* **mobile:** simplify activity implementation restricting to OnChain types, ref LEA-2473 ([67abe59](https://github.com/leather-io/mono/commit/67abe59823c45f86e8567ffe25172fd6f5f47d4a))
* **mobile:** sort tokens, add FlashList for performance, ref LEA-2310 ([633e424](https://github.com/leather-io/mono/commit/633e424735c0314f28f208ac6c41ed4f0f35677b))
* **mobile:** sort tokens, add FlashList for performance, ref LEA-2310 ([3be69b7](https://github.com/leather-io/mono/commit/3be69b7bdb2cc97c5a408de2345ed8d0db666a3a))
* **mobile:** swap out stickers, LEA-2592 ([fe41b78](https://github.com/leather-io/mono/commit/fe41b786e64062871ecad447e74072e57bb299da))
* **mobile:** truncate long token names with ellipsis, ref ENG-33 ([319c95e](https://github.com/leather-io/mono/commit/319c95ea09a0c47975fdd1ab7c85730001453d92))
* **mobile:** update activity widget styles, ref LEA-2473 ([7ae695d](https://github.com/leather-io/mono/commit/7ae695d224bbc707ce751bf8f128722e09351e7b))
* **mobile:** update asset details screen in Receive to match the design ([49d7cf0](https://github.com/leather-io/mono/commit/49d7cf0d7284e02887c6f88d40139a6491b35a80))
* **mobile:** update max amount in Send form on recipient change ([f1ac38b](https://github.com/leather-io/mono/commit/f1ac38baf0dd8288ad2ae512ec307c2ce925180e))
* **mobile:** update NSPrivacyAccessedAPIType value in app config ([5a181b4](https://github.com/leather-io/mono/commit/5a181b431d3a96b4de7bc03de0c469973debe828))
* **mobile:** update ui copy, ref LEA-2595 ([a5f93b5](https://github.com/leather-io/mono/commit/a5f93b5fceeb6137eb6ed39690dbf48d7141b144))
* **mobile:** use 2px border with on browser tabs ([e3647b1](https://github.com/leather-io/mono/commit/e3647b1720195e353cf030678de8ddebfc2efc14))
* **mobile:** use availableUnlockedBalance for STX in account selection screen, ref LEA-2644 ([deddbcf](https://github.com/leather-io/mono/commit/deddbcf9f5bd71fa44c44553535ecd49c6eebf65))
* only show widgets if data ([e220484](https://github.com/leather-io/mono/commit/e2204842ba439a249ce4f08bfa5f664ae0c072be))
* open windows inside webview ([b65e92f](https://github.com/leather-io/mono/commit/b65e92f46dea6d67f07be9f2d9f75d9496bd36fc))
* podfile.lock conflicts ([6967c5b](https://github.com/leather-io/mono/commit/6967c5b7791c441b39adf62a87b161962cd6da09))
* re-add crowdin action and update crowdin ([9072786](https://github.com/leather-io/mono/commit/9072786a7dda25939cde563d190d1a1903fa9fb9))
* refactor recover wallet ([d3683a9](https://github.com/leather-io/mono/commit/d3683a93d8a62ac0e29d48b6d0f3c5af66113b0d))
* release please update app config ([1080402](https://github.com/leather-io/mono/commit/10804027312eb861ecb8ac9153d417c3b147f5fb))
* remove redundant checks from address validation ([7da51a1](https://github.com/leather-io/mono/commit/7da51a18a7136d26738fd9b43a5d3eb2d3a4a723))
* remove Sentry for now ([7ec6a5e](https://github.com/leather-io/mono/commit/7ec6a5e981d7a766642156ca0a55145cf00b351d))
* remove suggested tab and earn opportunities ([29cacc4](https://github.com/leather-io/mono/commit/29cacc42a35603b4a91d2934d437ab8e081286c8))
* reset wallet route ([f5969a4](https://github.com/leather-io/mono/commit/f5969a45a9d2faaf43fee8c15ca370b7aff6005b))
* revamp splash screen ([4121857](https://github.com/leather-io/mono/commit/412185749c7783c709248f25b47a851a7b1c1bf6))
* revert change to format money ([37d6044](https://github.com/leather-io/mono/commit/37d604476d51b949dffc1b7f0fef2698766404f2))
* sheet children unmount issue ([68f886d](https://github.com/leather-io/mono/commit/68f886de82bed710652e58fd58d7ef90ae1526fa))
* trim whitespace from key copy automatically, ref LEA-2146 ([2fdea2f](https://github.com/leather-io/mono/commit/2fdea2f11d13340352fbdf3e4a155ace8bb8cc32))
* **ui:** decrease sheet header height ([fa50c03](https://github.com/leather-io/mono/commit/fa50c03d37e8b0221137ecf927f20c73bc46ef04))
* **ui:** support children as render prop in bottom sheet ([fa70b4d](https://github.com/leather-io/mono/commit/fa70b4dce414e06593981a9fe012ea014adfdeaf))
* update border radius on search bar ([e3108cb](https://github.com/leather-io/mono/commit/e3108cb5ae0e45150a476d14bff4ed7dfb12d9c5))
* update browser suggested tab ([7226bb0](https://github.com/leather-io/mono/commit/7226bb071c6bd3e7a4aa9858920e4d4b2955157a))
* update browser ui ([925f37f](https://github.com/leather-io/mono/commit/925f37f90b73eb22a0ac55247f099445823e9f26))
* update currently failing unit tests to help them pass, ref ENG-6 ([ae55606](https://github.com/leather-io/mono/commit/ae556061a3c78aedce137e723443ce073ef207a9))
* update mobile unit test runner to make sure it runs in CI, ref ENG-6 ([cab4328](https://github.com/leather-io/mono/commit/cab4328d9b3bd7b722e9cba686a9330e60f2f65a))
* update search bar footer ([390c982](https://github.com/leather-io/mono/commit/390c9827c6a12d6d29a38b6f8274abc65643e0fe))
* update translations ([093b2fc](https://github.com/leather-io/mono/commit/093b2fcede12da41d814747b058670e897c5b3f7))
* url search bar bug ([c46f0ee](https://github.com/leather-io/mono/commit/c46f0ee8514a604736fb9ef0b9f1eff59080189b))
* use crowdin translations ([b161c47](https://github.com/leather-io/mono/commit/b161c479b8b309d6786e3a5b5fc34913f94b57cc))
* utxo inscription check html page path ([cf72e09](https://github.com/leather-io/mono/commit/cf72e098b52b2bfaa17034c8ef738362a2270452))
* **web:** adjust styles, upgrade packages, closes ENG-50 ENG-45 ([17bb885](https://github.com/leather-io/mono/commit/17bb8858a1d51f6df6b274142a1fc5a505a8b97c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.8.0
    * @leather.io/bitcoin bumped to 0.27.0
    * @leather.io/constants bumped to 0.22.0
    * @leather.io/crypto bumped to 1.8.0
    * @leather.io/models bumped to 0.36.0
    * @leather.io/provider bumped to 1.3.0
    * @leather.io/query bumped to 2.38.0
    * @leather.io/rpc bumped to 2.17.0
    * @leather.io/services bumped to 1.16.0
    * @leather.io/stacks bumped to 1.11.0
    * @leather.io/ui bumped to 1.69.0
    * @leather.io/utils bumped to 0.37.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.27.0

## [2.50.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.49.1...@leather.io/mobile-v2.50.0) (2025-06-06)

### Features

* support all currencies as market data base ([90f26c6](https://github.com/leather-io/mono/commit/90f26c60bdb36851180d707ad52e14002d8a9942))

### Bug Fixes

* **mobile:** add border and shadow to browser search bar ([4b17733](https://github.com/leather-io/mono/commit/4b17733366daa436d9645f1612349faf59305601))
* **mobile:** add border to browser recents screenshots ([65adeac](https://github.com/leather-io/mono/commit/65adeace6f1dbff69987fb4f2f26c5f010a5b1b5))
* **mobile:** banish fiat from the app, ref ENG-109 ([a5fccff](https://github.com/leather-io/mono/commit/a5fccff32536f4bf93cd4391e78f24d3624d1c5b))
* **mobile:** fix inactive browser search input appearance ([0a0041a](https://github.com/leather-io/mono/commit/0a0041a64b38b218854324dfe51574fb68d9d2bf))
* **mobile:** fix size of activity list item text, ref ENG-109 ([bcc4556](https://github.com/leather-io/mono/commit/bcc45563dfb45ac461dd53ed3d9ec2b2a0f8855a))
* **mobile:** pass prop to simplify isQuoteCurrency, ref ENG-109 ([f87c583](https://github.com/leather-io/mono/commit/f87c583190ba632dc65fe78dd67b52359c22198d))
* **mobile:** replace image stickers, ref ENG-110 ([08b1ed7](https://github.com/leather-io/mono/commit/08b1ed7beafff5d1aec675891222392c6a96273b))
* **mobile:** rollback change to fiatCurrencyPreference in state, ref ENG-109 ([fb4c519](https://github.com/leather-io/mono/commit/fb4c5192d9c81f404ce9d500ffd75462abb1b2a0))
* **mobile:** use 2px border with on browser tabs ([e3647b1](https://github.com/leather-io/mono/commit/e3647b1720195e353cf030678de8ddebfc2efc14))
* **mobile:** use availableUnlockedBalance for STX in account selection screen, ref LEA-2644 ([deddbcf](https://github.com/leather-io/mono/commit/deddbcf9f5bd71fa44c44553535ecd49c6eebf65))
* release please update app config ([1080402](https://github.com/leather-io/mono/commit/10804027312eb861ecb8ac9153d417c3b147f5fb))
* update translations ([093b2fc](https://github.com/leather-io/mono/commit/093b2fcede12da41d814747b058670e897c5b3f7))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.7.1
    * @leather.io/bitcoin bumped to 0.26.10
    * @leather.io/constants bumped to 0.21.1
    * @leather.io/crypto bumped to 1.7.7
    * @leather.io/models bumped to 0.35.0
    * @leather.io/provider bumped to 1.2.21
    * @leather.io/query bumped to 2.37.10
    * @leather.io/rpc bumped to 2.16.6
    * @leather.io/services bumped to 1.15.0
    * @leather.io/stacks bumped to 1.10.11
    * @leather.io/ui bumped to 1.68.9
    * @leather.io/utils bumped to 0.36.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.26.10

## [2.49.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.49.0...@leather.io/mobile-v2.49.1) (2025-06-04)

### Bug Fixes

* browser input ([4ca8ef4](https://github.com/leather-io/mono/commit/4ca8ef4cf0cc15df6b450c1c1e0c7a9fb07d93ee))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.68.8

## [2.49.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.48.0...@leather.io/mobile-v2.49.0) (2025-06-04)

### Features

* **mobile:** add analytics tracking to action bar items ([6894d05](https://github.com/leather-io/mono/commit/6894d058e7e8cca35292ba3049266f0f88d449ed))
* **mobile:** add analytics tracking to Receive flow ([91ca7a6](https://github.com/leather-io/mono/commit/91ca7a6c103adf2a4591e920e5df18d5fc8598d1))
* **mobile:** add analytics tracking to Send flow ([ab31acf](https://github.com/leather-io/mono/commit/ab31acf47a9b590bf26abb956218ea4ec853ff27))
* **mobile:** minus sign ([52c64d7](https://github.com/leather-io/mono/commit/52c64d71317309b53646cee2a2f2f6b326e72ad1))

### Bug Fixes

* **mobile:** disable external psbt fee editing, closes LEA-2679 ([eaf6a15](https://github.com/leather-io/mono/commit/eaf6a15669167244e5aab8a7d748266e6f4b72aa))
* **mobile:** fix amount field value and form validation error message flickering ([2690ff4](https://github.com/leather-io/mono/commit/2690ff45af60fcccd57133b6fd0085e02b472683))
* **mobile:** fix sheet navigation analytics, add base prefix ([626556c](https://github.com/leather-io/mono/commit/626556cfff0df500fa959e84db6233a9b439d1e3))
* **mobile:** remove text measurement logic from amount field ([0f8233b](https://github.com/leather-io/mono/commit/0f8233b9b61b599c5465f77e080396cb7f0d2f0c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.7.0
    * @leather.io/bitcoin bumped to 0.26.9
    * @leather.io/crypto bumped to 1.7.6
    * @leather.io/query bumped to 2.37.9
    * @leather.io/services bumped to 1.14.1
    * @leather.io/stacks bumped to 1.10.10
    * @leather.io/ui bumped to 1.68.7
  * devDependencies
    * @leather.io/bitcoin bumped to 0.26.9

## [2.48.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.47.0...@leather.io/mobile-v2.48.0) (2025-06-03)

### Features

* support btc in conversion unit ([3cf019a](https://github.com/leather-io/mono/commit/3cf019a17c4e6a9497cccbe646614fa2e8868c5e))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.6.2
    * @leather.io/bitcoin bumped to 0.26.8
    * @leather.io/constants bumped to 0.21.0
    * @leather.io/crypto bumped to 1.7.5
    * @leather.io/models bumped to 0.34.0
    * @leather.io/provider bumped to 1.2.20
    * @leather.io/query bumped to 2.37.8
    * @leather.io/rpc bumped to 2.16.5
    * @leather.io/services bumped to 1.14.0
    * @leather.io/stacks bumped to 1.10.9
    * @leather.io/ui bumped to 1.68.6
    * @leather.io/utils bumped to 0.35.3
  * devDependencies
    * @leather.io/bitcoin bumped to 0.26.8

## [2.47.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.46.1...@leather.io/mobile-v2.47.0) (2025-06-02)

### Features

* **mobile:** add paste button to recipient selector in Send ([2167604](https://github.com/leather-io/mono/commit/2167604e20add8681510478ba5c765b1bd73ea44))

### Bug Fixes

* revert change to format money ([37d6044](https://github.com/leather-io/mono/commit/37d604476d51b949dffc1b7f0fef2698766404f2))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.26.7
    * @leather.io/crypto bumped to 1.7.4
    * @leather.io/provider bumped to 1.2.19
    * @leather.io/query bumped to 2.37.7
    * @leather.io/rpc bumped to 2.16.4
    * @leather.io/services bumped to 1.13.1
    * @leather.io/stacks bumped to 1.10.8
    * @leather.io/ui bumped to 1.68.5
    * @leather.io/utils bumped to 0.35.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.26.7

## [2.46.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.46.0...@leather.io/mobile-v2.46.1) (2025-05-30)

### Bug Fixes

* ensure we set proper border radius and use container on browser, closes LEA-2492 ([3c12795](https://github.com/leather-io/mono/commit/3c127952414f03871057b84d6b2dde471690b163))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.68.4

## [2.46.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.45.0...@leather.io/mobile-v2.46.0) (2025-05-30)

### Features

* enhance utxo model ([b23fdd5](https://github.com/leather-io/mono/commit/b23fdd5eef83c923ce36ef99a1164071e2b6f035))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.6.1
    * @leather.io/bitcoin bumped to 0.26.6
    * @leather.io/constants bumped to 0.20.4
    * @leather.io/crypto bumped to 1.7.3
    * @leather.io/models bumped to 0.33.0
    * @leather.io/provider bumped to 1.2.18
    * @leather.io/query bumped to 2.37.6
    * @leather.io/rpc bumped to 2.16.3
    * @leather.io/services bumped to 1.13.0
    * @leather.io/stacks bumped to 1.10.7
    * @leather.io/ui bumped to 1.68.3
    * @leather.io/utils bumped to 0.35.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.26.6

## [2.45.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.44.0...@leather.io/mobile-v2.45.0) (2025-05-28)

### Features

* add min max fns to calc money ([62dc157](https://github.com/leather-io/mono/commit/62dc157ada4aaa76b4a054861264748de4f04d4a))
* add new tracking events for pooled/liquid stacking ([178c833](https://github.com/leather-io/mono/commit/178c83368688d1f98135d765bc260830edf016e0))

### Bug Fixes

* delete dev console ([587cd6a](https://github.com/leather-io/mono/commit/587cd6a54321487011a34c736b00cbe1b1a3fec1))
* use crowdin translations ([b161c47](https://github.com/leather-io/mono/commit/b161c479b8b309d6786e3a5b5fc34913f94b57cc))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.6.0
    * @leather.io/bitcoin bumped to 0.26.5
    * @leather.io/crypto bumped to 1.7.2
    * @leather.io/provider bumped to 1.2.17
    * @leather.io/query bumped to 2.37.5
    * @leather.io/rpc bumped to 2.16.2
    * @leather.io/services bumped to 1.12.4
    * @leather.io/stacks bumped to 1.10.6
    * @leather.io/ui bumped to 1.68.2
    * @leather.io/utils bumped to 0.35.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.26.5

## [2.44.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.43.0...@leather.io/mobile-v2.44.0) (2025-05-28)

### Features

* sentry ([9243cb8](https://github.com/leather-io/mono/commit/9243cb87cfb798a738726e2283a3e6553448245f))

## [2.43.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.42.1...@leather.io/mobile-v2.43.0) (2025-05-27)

### Features

* commit po files and ensure we upload them as the translation source of truth for crowdin ([43089ce](https://github.com/leather-io/mono/commit/43089ce176eb80935e0df807e986ce722672cf79))
* **mobile:** pre-select account when Receive is opened from Account screen ([97fd22b](https://github.com/leather-io/mono/commit/97fd22bede1e0eb4de2aaee9167a38bd3dc8b8bd))

### Bug Fixes

* adding account stays loading on failed auth check ([c101da4](https://github.com/leather-io/mono/commit/c101da459a6dfa570b996db106b4a214cd6a7bb4))
* android content inset ([49c9c04](https://github.com/leather-io/mono/commit/49c9c04204ef895645aa661d58c1e9dcdbaa1bb0))
* android dapp crash ([a5dc417](https://github.com/leather-io/mono/commit/a5dc41717f717ecfdfc03d6e349a38de5d7040fe))
* assets ([a3b7a95](https://github.com/leather-io/mono/commit/a3b7a95cc8d7d2d61ba12c60b6fcfc0185189881))
* back handler for android ([59795ce](https://github.com/leather-io/mono/commit/59795ce21b485e46acbfafa02dfd844a4e6a5782))
* collectibles width ([1bc3734](https://github.com/leather-io/mono/commit/1bc37344caaab5f7f9d0d60a09abab1803748797))
* dapp feature flag ([1561d66](https://github.com/leather-io/mono/commit/1561d667cc6b4eecd6f94087daa96ea5f88543c0))
* disable account reorder for now ([38ac998](https://github.com/leather-io/mono/commit/38ac9984835482a8966e929cc087a5929d297d75))
* don't show activity button when app has no wallets ([d737ddf](https://github.com/leather-io/mono/commit/d737ddf21e293abd806a98fc635a7383e470706c))
* dont go to wrong url ([2a49d67](https://github.com/leather-io/mono/commit/2a49d670ca2d6b5a3030bd42ccc8f4d4708e4d53))
* empty activity ([8c72e81](https://github.com/leather-io/mono/commit/8c72e8174eb6267556c9a4fa4e78d17038c950e6))
* **mobile:** add guards against undefined bitcoinAccounts if wallets deleted, ref ENG-41 ([73c1a28](https://github.com/leather-io/mono/commit/73c1a28de5076f6feba6923afbbcb9bb91835d5b))
* **mobile:** add new collectible designs, ref ENG-33 ([c29a670](https://github.com/leather-io/mono/commit/c29a6707aeecf7f7ceb90c973819d0ee3c1cd7e0))
* **mobile:** add new token balance designs, ref ENG-33 ([a002e98](https://github.com/leather-io/mono/commit/a002e988ba5e2ed11f1be7a6ab9734e40a0efdfb))
* **mobile:** auto-show guard sheet on severity change ([033e10d](https://github.com/leather-io/mono/commit/033e10d033f3b98d1d123315076dfa50530ca2ec))
* **mobile:** change bg colour of approver header, ref LEA-2546 ([a40aef1](https://github.com/leather-io/mono/commit/a40aef17a3e20ea8887122becafa698f5511dcbb))
* **mobile:** fix account initialization in send ([c788e62](https://github.com/leather-io/mono/commit/c788e622df02bdfd7395c2900ea3df185e748831))
* **mobile:** fix width of empty browser text ([9815a7e](https://github.com/leather-io/mono/commit/9815a7e5f1887ea50749cba390972a04f3ae5c09))
* **mobile:** hide back button on Receive asset selection unless navigated from account selection ([1f4eb34](https://github.com/leather-io/mono/commit/1f4eb3453005c4bbf94e7e1202257135ad58a984))
* **mobile:** make sure we can handle exponential values in formatMoney, ref LEA-2629 ([507dda1](https://github.com/leather-io/mono/commit/507dda19cc702301c38ddeb19469a76df9bcf9a1))
* **mobile:** prevent useBitcoinAccounts from crashing on wallet deletion, ref ENG-41 ([f0c2ad0](https://github.com/leather-io/mono/commit/f0c2ad0ed68a0c83e41e83b83a4c6d3fddc50e50))
* **mobile:** remove unused images ([552ab41](https://github.com/leather-io/mono/commit/552ab41f40b2a7ec8eb9dc23fe008a78b425b762))
* **mobile:** replace create wallet animations ([11a100e](https://github.com/leather-io/mono/commit/11a100ee76a4855912fb10d4a0f45a9a39c6eb51))
* **mobile:** revert change approver BG and add border to some sections, ref LEA-2546 ([7830ee4](https://github.com/leather-io/mono/commit/7830ee49041b22d989fd493aa5a5baf50f12c9ef))
* **mobile:** roll back not found page to appease lint, ref LEA-2562 ([7caaedf](https://github.com/leather-io/mono/commit/7caaedfd5bfaad21cadb223ebc4e8540d3f48437))
* **mobile:** swap out stickers, LEA-2592 ([fe41b78](https://github.com/leather-io/mono/commit/fe41b786e64062871ecad447e74072e57bb299da))
* **mobile:** truncate long token names with ellipsis, ref ENG-33 ([319c95e](https://github.com/leather-io/mono/commit/319c95ea09a0c47975fdd1ab7c85730001453d92))
* **mobile:** update max amount in Send form on recipient change ([f1ac38b](https://github.com/leather-io/mono/commit/f1ac38baf0dd8288ad2ae512ec307c2ce925180e))
* **mobile:** update NSPrivacyAccessedAPIType value in app config ([5a181b4](https://github.com/leather-io/mono/commit/5a181b431d3a96b4de7bc03de0c469973debe828))
* open windows inside webview ([b65e92f](https://github.com/leather-io/mono/commit/b65e92f46dea6d67f07be9f2d9f75d9496bd36fc))
* remove Sentry for now ([7ec6a5e](https://github.com/leather-io/mono/commit/7ec6a5e981d7a766642156ca0a55145cf00b351d))
* remove suggested tab and earn opportunities ([29cacc4](https://github.com/leather-io/mono/commit/29cacc42a35603b4a91d2934d437ab8e081286c8))
* reset wallet route ([f5969a4](https://github.com/leather-io/mono/commit/f5969a45a9d2faaf43fee8c15ca370b7aff6005b))
* revamp splash screen ([4121857](https://github.com/leather-io/mono/commit/412185749c7783c709248f25b47a851a7b1c1bf6))
* url search bar bug ([c46f0ee](https://github.com/leather-io/mono/commit/c46f0ee8514a604736fb9ef0b9f1eff59080189b))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.26.4
    * @leather.io/constants bumped to 0.20.3
    * @leather.io/crypto bumped to 1.7.1
    * @leather.io/provider bumped to 1.2.16
    * @leather.io/query bumped to 2.37.4
    * @leather.io/rpc bumped to 2.16.1
    * @leather.io/services bumped to 1.12.3
    * @leather.io/stacks bumped to 1.10.5
    * @leather.io/ui bumped to 1.68.1
    * @leather.io/utils bumped to 0.34.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.26.4

## [2.42.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.42.0...@leather.io/mobile-v2.42.1) (2025-05-23)

### Bug Fixes

* **mobile:** re-add FlashList resolutions to not crash the build ([5e0440e](https://github.com/leather-io/mono/commit/5e0440e494cc0f14277a1a01e41ec46396f5be29))

## [2.42.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.41.1...@leather.io/mobile-v2.42.0) (2025-05-22)

### Features

* cms integration ([1f4ce37](https://github.com/leather-io/mono/commit/1f4ce379d7606dea540e24349a1de4122c7a0caf))

### Bug Fixes

* **mobile:** change approver BG and add border to some sections, ref LEA-2546 ([ad8e040](https://github.com/leather-io/mono/commit/ad8e040f79a93184b408ae754c23be59b46848e8))
* **mobile:** don't show avatar border for SIP-10 or runes, ref ENG-77 ([4f76078](https://github.com/leather-io/mono/commit/4f760786d02e8b7ab32c83cf24bda8d876315782))
* **mobile:** fix alignment of avatars, ref LEA-2472 ([83632ad](https://github.com/leather-io/mono/commit/83632ad89bd0bd3aaad48c58b5990509e65b945b))
* **mobile:** only show receive success as green, ref LEA-2646 ([b2460bb](https://github.com/leather-io/mono/commit/b2460bbb1af2a88de78175b7bf7cac501cfb6523))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.5.1
    * @leather.io/bitcoin bumped to 0.26.3
    * @leather.io/constants bumped to 0.20.2
    * @leather.io/crypto bumped to 1.7.0
    * @leather.io/models bumped to 0.32.1
    * @leather.io/provider bumped to 1.2.15
    * @leather.io/query bumped to 2.37.3
    * @leather.io/rpc bumped to 2.16.0
    * @leather.io/services bumped to 1.12.2
    * @leather.io/stacks bumped to 1.10.4
    * @leather.io/tokens bumped to 0.18.0
    * @leather.io/ui bumped to 1.68.0
    * @leather.io/utils bumped to 0.34.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.26.3

## [2.41.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.41.0...@leather.io/mobile-v2.41.1) (2025-05-22)

### Bug Fixes

* android navigation and blurview ([f516f32](https://github.com/leather-io/mono/commit/f516f323f98087f5bc8f9b7b4b8644f97ef3d660))
* browser footer blocking website ui ([50e529b](https://github.com/leather-io/mono/commit/50e529bff7c90eca83a9c2eaabc624dba9f0d9f9))
* browser illustration colors ([b948cff](https://github.com/leather-io/mono/commit/b948cff23dc6bff2891a2e810ce06fafc930c302))
* dragging browser ([4941bb6](https://github.com/leather-io/mono/commit/4941bb60ecbf10bddde44963e6ad5b2ae1a966c4))
* linking to browser instead of safari ([34e9ff2](https://github.com/leather-io/mono/commit/34e9ff22b0a0522d5b1dc2729a5eb34b868d58bc))
* **mobile:** add border to secret key wrapper ([d80c348](https://github.com/leather-io/mono/commit/d80c3481fa9577bc5325977c91260b970e2d61d6))
* **mobile:** add sentry DSN ([7a3df28](https://github.com/leather-io/mono/commit/7a3df2892fb470e9bcf222995427f901f2fb8615))
* **mobile:** fix logo not rendering on QR codes ([087c19c](https://github.com/leather-io/mono/commit/087c19c479d4328e21df16f40e34d61710153860))
* **mobile:** fix toast padding ([334bb77](https://github.com/leather-io/mono/commit/334bb7700b35c0727cb04101cb9193223f3fda84))
* **mobile:** fix wallets empty state spacing ([a635ea1](https://github.com/leather-io/mono/commit/a635ea13d52eb89f4f830f9a5f5df372cbd79746))
* **mobile:** match "add wallet" sheet to design ([20b6e43](https://github.com/leather-io/mono/commit/20b6e436984d88ddd39d9b9cddc870a631990a84))
* **mobile:** match "secure your wallet" page to design ([c0888c1](https://github.com/leather-io/mono/commit/c0888c12640e42d2d8e812a0db15071f166ee1b6))
* **mobile:** only enable the backup confirmation button after revealing the secret key ([ca30066](https://github.com/leather-io/mono/commit/ca3006693631ab3fdbb6318db8050344fb512263))
* **mobile:** remove header icon from sheets, ref LEA-1834 ([fca6ad8](https://github.com/leather-io/mono/commit/fca6ad82c2b84ea16e872aca5d150c05f01bdf2e))
* **ui:** decrease sheet header height ([fa50c03](https://github.com/leather-io/mono/commit/fa50c03d37e8b0221137ecf927f20c73bc46ef04))
* update border radius on search bar ([e3108cb](https://github.com/leather-io/mono/commit/e3108cb5ae0e45150a476d14bff4ed7dfb12d9c5))
* update browser suggested tab ([7226bb0](https://github.com/leather-io/mono/commit/7226bb071c6bd3e7a4aa9858920e4d4b2955157a))
* update search bar footer ([390c982](https://github.com/leather-io/mono/commit/390c9827c6a12d6d29a38b6f8274abc65643e0fe))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.26.2
    * @leather.io/constants bumped to 0.20.1
    * @leather.io/crypto bumped to 1.6.58
    * @leather.io/provider bumped to 1.2.14
    * @leather.io/query bumped to 2.37.2
    * @leather.io/rpc bumped to 2.15.1
    * @leather.io/services bumped to 1.12.1
    * @leather.io/stacks bumped to 1.10.3
    * @leather.io/ui bumped to 1.67.0
    * @leather.io/utils bumped to 0.33.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.26.2

## [2.41.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.40.2...@leather.io/mobile-v2.41.0) (2025-05-21)

### Features

* sip30 sendTransfer ([4fc910e](https://github.com/leather-io/mono/commit/4fc910e5b44e839669a2695a6ff0c720a9ccc145))

### Bug Fixes

* approver buttons get lost sometimes ([1654bc7](https://github.com/leather-io/mono/commit/1654bc709ad99f904d5a035525e0a0148ed21f5c))
* browser issues ([af47760](https://github.com/leather-io/mono/commit/af477602e47ee8a90fa75987d57e64909d7ebb34))
* dev builds ([9f9857e](https://github.com/leather-io/mono/commit/9f9857edc5514e60f70e3c7fcd49405a1606cd3a))
* metro update ([70c57e7](https://github.com/leather-io/mono/commit/70c57e7d1052a74d47f976a14eaa872deace3d96))
* **mobile:** add custom retry logic for queries ([dd4cc0a](https://github.com/leather-io/mono/commit/dd4cc0ad44f32b2e35f19dc9fc1daa6f05630db6))
* update browser ui ([925f37f](https://github.com/leather-io/mono/commit/925f37f90b73eb22a0ac55247f099445823e9f26))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.26.1
    * @leather.io/provider bumped to 1.2.13
    * @leather.io/query bumped to 2.37.1
    * @leather.io/rpc bumped to 2.15.0
    * @leather.io/services bumped to 1.12.0
    * @leather.io/ui bumped to 1.66.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.26.1

## [2.40.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.40.1...@leather.io/mobile-v2.40.2) (2025-05-19)

### Bug Fixes

* **mobile:** add fill animation to QR reticle ([da91e46](https://github.com/leather-io/mono/commit/da91e467c7564fb27a9f416010d914866f150c99))
* **mobile:** ensure QR scanning error only triggers once ([725a84e](https://github.com/leather-io/mono/commit/725a84ece6d034845f916485024d51c569d0c3f1))
* **mobile:** fix QR camera entry animation ([4c6bde7](https://github.com/leather-io/mono/commit/4c6bde7815b663858afde49b574f75944d26fab7))
* **mobile:** fix QR scanner reticle positioning ([0b36e12](https://github.com/leather-io/mono/commit/0b36e12eef28a46af25beabab7b9c950c39757d0))
* sheet children unmount issue ([68f886d](https://github.com/leather-io/mono/commit/68f886de82bed710652e58fd58d7ef90ae1526fa))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.66.1

## [2.40.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.40.0...@leather.io/mobile-v2.40.1) (2025-05-19)

### Bug Fixes

* **mobile:** ensure that deriveTotalAccountAddresses is filtered by active accounts, ref LEA-2623 ([24bd714](https://github.com/leather-io/mono/commit/24bd7147e401213f57360809b59f5a9b389dd3a3))
* **mobile:** if account hidden go home on back from account page, ref LEA-2623 ([4b04855](https://github.com/leather-io/mono/commit/4b0485526918ed78684707b28444484829d5288b))
* **mobile:** make explorer links adapt to network, ref LEA-2582 ([5aa152d](https://github.com/leather-io/mono/commit/5aa152d027a1813def4f40f727eb9ec1cdff8c0d))
* **mobile:** make explorer links adapt to network, ref LEA-2582 ([633e424](https://github.com/leather-io/mono/commit/633e424735c0314f28f208ac6c41ed4f0f35677b))
* **mobile:** sort tokens, add FlashList for performance, ref LEA-2310 ([633e424](https://github.com/leather-io/mono/commit/633e424735c0314f28f208ac6c41ed4f0f35677b))
* **mobile:** sort tokens, add FlashList for performance, ref LEA-2310 ([3be69b7](https://github.com/leather-io/mono/commit/3be69b7bdb2cc97c5a408de2345ed8d0db666a3a))

## [2.40.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.39.0...@leather.io/mobile-v2.40.0) (2025-05-16)

### Features

* authenticate tx broadcast requests to hiro ([bf85738](https://github.com/leather-io/mono/commit/bf85738b804a4db65cfd4daa39cd5fa45211c325))
* consolidate http cache config ([7226d99](https://github.com/leather-io/mono/commit/7226d998f8cfa83ce78c5055ea25f5a4165532a9))
* expo sdk 53 ([476c547](https://github.com/leather-io/mono/commit/476c5476b73b03d8e008d9ed04594aa53d7bd97e))

### Bug Fixes

* **mobile:** display locked STX balance, ref LEA-2627 ([5a6f421](https://github.com/leather-io/mono/commit/5a6f4213a5f3fda9f1557985a56fcefc975393d7))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.5.0
    * @leather.io/bitcoin bumped to 0.26.0
    * @leather.io/constants bumped to 0.20.0
    * @leather.io/crypto bumped to 1.6.57
    * @leather.io/models bumped to 0.32.0
    * @leather.io/provider bumped to 1.2.12
    * @leather.io/query bumped to 2.37.0
    * @leather.io/rpc bumped to 2.14.1
    * @leather.io/services bumped to 1.11.0
    * @leather.io/stacks bumped to 1.10.2
    * @leather.io/tokens bumped to 0.17.1
    * @leather.io/ui bumped to 1.66.0
    * @leather.io/utils bumped to 0.33.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.26.0

## [2.39.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.38.0...@leather.io/mobile-v2.39.0) (2025-05-15)

### Features

* prevent missing metadata refetch ([955dcfc](https://github.com/leather-io/mono/commit/955dcfcf79a17a9fc956f150644d9f2e09430fba))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.10.0

## [2.38.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.37.0...@leather.io/mobile-v2.38.0) (2025-05-14)

### Features

* **mobile:** add send form error view ([ffc0f23](https://github.com/leather-io/mono/commit/ffc0f233f2bc9931a183659050dfb59f234d8907))
* **ui:** preselect account when opening Send from account screen ([5b50352](https://github.com/leather-io/mono/commit/5b503525bc09ff5d14334c691fd785655c3d4082))

### Bug Fixes

* **mobile:** activity ui updates, ref ENG-37 ([1b2415a](https://github.com/leather-io/mono/commit/1b2415a4b527f16ad8d7e524990b7feaf8361eed))
* **mobile:** add FlashList to Activity to improve performance ([2f6d4fc](https://github.com/leather-io/mono/commit/2f6d4fc472cd6ef137f03e7dff9d9aa025968816))
* **mobile:** remove gap in ItemLayout for activity list ([5a72a3a](https://github.com/leather-io/mono/commit/5a72a3a96e5eb49ac7c106a62aa3d490cff88c5a))
* **mobile:** replace activity status indicator icons, ref ENG-37 ([e3663ab](https://github.com/leather-io/mono/commit/e3663ab9d0b2964470d38363285b6eb3f2f9a0b1))
* **mobile:** simplify activity implementation restricting to OnChain types, ref LEA-2473 ([67abe59](https://github.com/leather-io/mono/commit/67abe59823c45f86e8567ffe25172fd6f5f47d4a))
* **mobile:** update activity widget styles, ref LEA-2473 ([7ae695d](https://github.com/leather-io/mono/commit/7ae695d224bbc707ce751bf8f128722e09351e7b))
* **ui:** support children as render prop in bottom sheet ([fa70b4d](https://github.com/leather-io/mono/commit/fa70b4dce414e06593981a9fe012ea014adfdeaf))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.65.0

## [2.37.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.36.1...@leather.io/mobile-v2.37.0) (2025-05-12)

### Features

* implement getInfo and supportedMethods sip30 ([305f084](https://github.com/leather-io/mono/commit/305f08405973944f1f0ed0caae62179f6093c827))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.25.2
    * @leather.io/provider bumped to 1.2.11
    * @leather.io/query bumped to 2.36.6
    * @leather.io/rpc bumped to 2.14.0
    * @leather.io/services bumped to 1.9.3
  * devDependencies
    * @leather.io/bitcoin bumped to 0.25.2

## [2.36.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.36.0...@leather.io/mobile-v2.36.1) (2025-05-09)

### Bug Fixes

* **mobile:** add wallet name to account page, ref LEA-2497 ([38f9de5](https://github.com/leather-io/mono/commit/38f9de58537a012a5f7b2d6eaba7be447657bbee))
* **mobile:** feature flag FeeBadge until fully implemented, ref PRO-77 ([7ba7bd5](https://github.com/leather-io/mono/commit/7ba7bd5babd57415f6a9b33f1ae4ca1b14023bd4))
* **mobile:** fix padding of network label and settings icon, ref LEA-2471 ([db4fcf5](https://github.com/leather-io/mono/commit/db4fcf5edcf8a30c9cf9951dc1381c55306f7d71))
* **mobile:** update ui copy, ref LEA-2595 ([a5f93b5](https://github.com/leather-io/mono/commit/a5f93b5fceeb6137eb6ed39690dbf48d7141b144))

## [2.36.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.35.0...@leather.io/mobile-v2.36.0) (2025-05-09)

### Features

* show app icons ([955f97f](https://github.com/leather-io/mono/commit/955f97f7b41d6208cc3540662147b2dc90c43f64))

### Bug Fixes

* build ios app on xcode 16 ([1b21c09](https://github.com/leather-io/mono/commit/1b21c09a772eadf87283edbe5e3d54300be9a73d))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.25.1
    * @leather.io/provider bumped to 1.2.10
    * @leather.io/query bumped to 2.36.5
    * @leather.io/rpc bumped to 2.13.0
    * @leather.io/services bumped to 1.9.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.25.1

## [2.35.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.34.1...@leather.io/mobile-v2.35.0) (2025-05-09)

### Features

* browser back button ([65f0801](https://github.com/leather-io/mono/commit/65f08014d925aea9cf928ee32f9d8fd1b6e9c6eb))
* browser loading ([587a622](https://github.com/leather-io/mono/commit/587a6224e859f11e61d6390e4dc44110a2444eb8))
* delete search text button ([1d8ab42](https://github.com/leather-io/mono/commit/1d8ab42b7dcf1b611acca4d6cf6a6f238b71c096))
* latest web searches first ([2d2cb92](https://github.com/leather-io/mono/commit/2d2cb923f78bfff88705c5929d933c1a55c8a59d))

### Bug Fixes

* **mobile:** loading states, balance error handling and expo route refactor, ref LEA-1726 ([7f2485d](https://github.com/leather-io/mono/commit/7f2485d048f3694482fbcc8a7add393cd947f3d9))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.36.4
    * @leather.io/ui bumped to 1.64.1

## [2.34.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.34.0...@leather.io/mobile-v2.34.1) (2025-05-07)

### Bug Fixes

* eas builds ([7d5e7ba](https://github.com/leather-io/mono/commit/7d5e7ba68f03256b886ccb5df5fc3189de852b88))
* mobile builds ([66d31cb](https://github.com/leather-io/mono/commit/66d31cb3052e0254d16756cf38d20a2d71bf5903))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/tokens bumped to 0.17.0
    * @leather.io/ui bumped to 1.64.0

## [2.34.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.33.0...@leather.io/mobile-v2.34.0) (2025-05-06)

### Features

* **mobile:** add QR code to receive ([eb69887](https://github.com/leather-io/mono/commit/eb69887c819a70da53e4e71c7fe985ef84dac118))
* **mobile:** add QR scanning to Send ([fb4c703](https://github.com/leather-io/mono/commit/fb4c703af9c8394e3fae45a5e04ef5716d240b1f))

### Bug Fixes

* **mobile:** filter hidden accounts from receive ([967905e](https://github.com/leather-io/mono/commit/967905e511d7669062b831c4f89385043c2e4e74))
* **mobile:** update asset details screen in Receive to match the design ([49d7cf0](https://github.com/leather-io/mono/commit/49d7cf0d7284e02887c6f88d40139a6491b35a80))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.25.0
    * @leather.io/provider bumped to 1.2.9
    * @leather.io/query bumped to 2.36.3
    * @leather.io/rpc bumped to 2.12.0
    * @leather.io/services bumped to 1.9.1
    * @leather.io/tokens bumped to 0.16.1
    * @leather.io/ui bumped to 1.63.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.25.0

## [2.33.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.32.0...@leather.io/mobile-v2.33.0) (2025-05-01)

### Features

* integrate consolidated token api endpoints ([5b096f3](https://github.com/leather-io/mono/commit/5b096f35a22bd048ddc3716529924c33da2f3151))
* **mobile:** update native icon button ([70ae491](https://github.com/leather-io/mono/commit/70ae491ff48ee47b302f033d62e1c95589c1769e))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.9.0
    * @leather.io/ui bumped to 1.62.0

## [2.32.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.31.0...@leather.io/mobile-v2.32.0) (2025-04-28)

### Features

* **mobile:** add recipient selector guard ([53d1c12](https://github.com/leather-io/mono/commit/53d1c1265d897b2cedd0c54b1d4478832c54a075))

### Bug Fixes

* **mobile:** fix recipient sheet background color ([af81731](https://github.com/leather-io/mono/commit/af81731003710adc13e52531a4b24570b4dcc42e))
* **web:** adjust styles, upgrade packages, closes ENG-50 ENG-45 ([17bb885](https://github.com/leather-io/mono/commit/17bb8858a1d51f6df6b274142a1fc5a505a8b97c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.61.1

## [2.31.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.30.0...@leather.io/mobile-v2.31.0) (2025-04-25)

### Features

* **mobile:** add relative date to recipient recents ([e3e09d3](https://github.com/leather-io/mono/commit/e3e09d37d0a4264bf5346f0326cc0d911509c918))

### Bug Fixes

* **mobile:** fix recent recipient suggestion order ([8535474](https://github.com/leather-io/mono/commit/853547444149b90a64305bfea4c830b22cb9d436))
* **mobile:** fix the recipient address validation helper again ([4d3b10c](https://github.com/leather-io/mono/commit/4d3b10c7994af42ff2420952fffa4396d9240a52))
* remove redundant checks from address validation ([7da51a1](https://github.com/leather-io/mono/commit/7da51a18a7136d26738fd9b43a5d3eb2d3a4a723))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.24.5
    * @leather.io/query bumped to 2.36.2
    * @leather.io/services bumped to 1.8.3
    * @leather.io/stacks bumped to 1.10.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.24.5

## [2.30.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.29.0...@leather.io/mobile-v2.30.0) (2025-04-23)

### Features

* **mobile:** add logic for recipient suggestions and search ([979f1fa](https://github.com/leather-io/mono/commit/979f1faa08da3c0ed7f504b74f76824acb8767f7))
* **mobile:** add search empty state to the recipient flow ([ef3f5d9](https://github.com/leather-io/mono/commit/ef3f5d98d09a533d7fa07757dca3950053063cf8))
* sip30 deploy and call contracts ([16d69dc](https://github.com/leather-io/mono/commit/16d69dc3658545a06ce0555fd46cdf1da139e26e))
* sip30 get addresses ([b125082](https://github.com/leather-io/mono/commit/b1250823adddc123124fefe47c87bb5338703f8a))
* sip30 message signing ([52f4239](https://github.com/leather-io/mono/commit/52f42397ad47db11b2dc826fd63bb01d0ab4c545))
* sip30 transfers ([502c825](https://github.com/leather-io/mono/commit/502c825e8d5e261dbe991315c0aaa2d6f78f00b2))

### Bug Fixes

* **mobile:** fix the recipient address validation helper ([ddf7f2a](https://github.com/leather-io/mono/commit/ddf7f2a72cbc3a2a1fb9fe15bee9249dfba378c9))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.24.4
    * @leather.io/provider bumped to 1.2.8
    * @leather.io/query bumped to 2.36.1
    * @leather.io/rpc bumped to 2.11.0
    * @leather.io/services bumped to 1.8.2
    * @leather.io/stacks bumped to 1.10.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.24.4

## [2.29.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.28.3...@leather.io/mobile-v2.29.0) (2025-04-22)

### Features

* **mobile:** add account icon randomization ([015a479](https://github.com/leather-io/mono/commit/015a47968193713f136474def4dc1698ce5dea25))
* **mobile:** add display preference override to account address ([9ddec3a](https://github.com/leather-io/mono/commit/9ddec3ae6526850796195e7adff60099904a3794))
* **mobile:** add recipient selector layout and a hook ([a988d93](https://github.com/leather-io/mono/commit/a988d93a98e7b2f536e8cf810e5f0d050cc236e2))
* stx_signTransaction (part 2) ([8315231](https://github.com/leather-io/mono/commit/8315231d1ef4f305398b0ccf4a546e0e25582ee3))

### Bug Fixes

* **mobile:** add vertical padding to text input ([105a3b3](https://github.com/leather-io/mono/commit/105a3b350bd78e6cb7f47d0ac5484855b725b8a1))
* **mobile:** bring back action bar, tweak the design ([3d3e808](https://github.com/leather-io/mono/commit/3d3e8087ae7f99340fd6e313bead1f8b0e8d5be9))
* **mobile:** filter send flow account selection by selected asset ([c0156a8](https://github.com/leather-io/mono/commit/c0156a8b65abc0dfb8ac76e7f2bb623be8b93547))
* **mobile:** fix lingui bug with duplicate translation ([4f68981](https://github.com/leather-io/mono/commit/4f68981199b59f8806bf5049cf17440eb8350b85))
* **mobile:** run lingui compile in strict mode to catch errors ([5dfe730](https://github.com/leather-io/mono/commit/5dfe730e889dbfb46439eeb99cdec4baaaf8d1dd))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.36.0
    * @leather.io/stacks bumped to 1.9.0
    * @leather.io/ui bumped to 1.61.0

## [2.28.3](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.28.2...@leather.io/mobile-v2.28.3) (2025-04-11)

### Bug Fixes

* **mobile:** feature flag runes pending long token handling, ref DES-28 PRO-14 ([944b663](https://github.com/leather-io/mono/commit/944b6633c66efe56d7489970efb5fcdbd769924f))

## [2.28.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.28.1...@leather.io/mobile-v2.28.2) (2025-04-11)

### Bug Fixes

* **mobile:** add new key for Stacks layer 2, ref PRO-23 ([177a9c5](https://github.com/leather-io/mono/commit/177a9c54f7a0e1f52a1ef026c6aab0edd90dd30f))
* **mobile:** add text labels to action bar and sheet headers, ref PRO-13 ([89d69c3](https://github.com/leather-io/mono/commit/89d69c3ddebcac5b6c03f71ed0e5f4d448780a37))
* **mobile:** allow users to access account settings from account page, ref PRO-17 ([2362f9f](https://github.com/leather-io/mono/commit/2362f9f3c57cb9ffdbffe8fbca1a8ffe22906be0))
* **mobile:** change backup text to remove collectibles, ref PRO-24 ([5c54d2d](https://github.com/leather-io/mono/commit/5c54d2d3cda50c051dc0ef7007e8f8f901c67322))
* **mobile:** fix animated headers, ref LEA-2461 ([c93b2d5](https://github.com/leather-io/mono/commit/c93b2d5422f1834961852fa2cfe8765d76fa1fce))
* **mobile:** go to account page on press of account card on settings ([cdeb21d](https://github.com/leather-io/mono/commit/cdeb21d7e1ab23d35ae52b597073455a92eac331))
* **mobile:** show home activity icon in all builds, ref PRO-25 ([0bd34c3](https://github.com/leather-io/mono/commit/0bd34c3c5a50782cb74cc9e6ffb667820dd46953))

## [2.28.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.28.0...@leather.io/mobile-v2.28.1) (2025-04-10)

### Bug Fixes

* **mobile:** refactor feature flags, gate collectibles and waitlist, ref ENG-16 PRO-12 ([d05bdae](https://github.com/leather-io/mono/commit/d05bdae35b6cb440d84cd64d9968a4af50ad1b11))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.60.0

## [2.28.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.27.3...@leather.io/mobile-v2.28.0) (2025-04-09)

### Features

* **mobile:** add the layout for advanced recipient flow ([70f5acc](https://github.com/leather-io/mono/commit/70f5acc66fecff8f79aa8d483b313df6a6a55723))
* stx_signTransaction ([a8a4204](https://github.com/leather-io/mono/commit/a8a4204dfeafcb4f528fd568504488a45855f75d))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.4.2
    * @leather.io/bitcoin bumped to 0.24.3
    * @leather.io/crypto bumped to 1.6.56
    * @leather.io/provider bumped to 1.2.7
    * @leather.io/query bumped to 2.35.2
    * @leather.io/rpc bumped to 2.10.4
    * @leather.io/services bumped to 1.8.1
    * @leather.io/stacks bumped to 1.8.1
    * @leather.io/ui bumped to 1.59.0
    * @leather.io/utils bumped to 0.32.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.24.3

## [2.27.3](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.27.2...@leather.io/mobile-v2.27.3) (2025-04-07)

### Bug Fixes

* android release track ([7ca6474](https://github.com/leather-io/mono/commit/7ca6474a69ebb4fe6153df60f535256a3a5de420))
* **mobile:** fix sheet provider order ([4da9121](https://github.com/leather-io/mono/commit/4da912153fb905d5120a491271af1c68e3a6b8ba))

## [2.27.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.27.1...@leather.io/mobile-v2.27.2) (2025-04-04)

### Bug Fixes

* update currently failing unit tests to help them pass, ref ENG-6 ([ae55606](https://github.com/leather-io/mono/commit/ae556061a3c78aedce137e723443ce073ef207a9))
* update mobile unit test runner to make sure it runs in CI, ref ENG-6 ([cab4328](https://github.com/leather-io/mono/commit/cab4328d9b3bd7b722e9cba686a9330e60f2f65a))

## [2.27.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.26.1...@leather.io/mobile-v2.27.0) (2025-04-02)

### Features

* add client id to leather api reqs ([41b6cdd](https://github.com/leather-io/mono/commit/41b6cdd3b884fba7eb60563b6dcccf5a855e1d17))
* add pooling duration component ([9b09b26](https://github.com/leather-io/mono/commit/9b09b26defdcf5335eb8e1f10323e30498034ce7))
* stack in a pool form part 1 ([35e4ee9](https://github.com/leather-io/mono/commit/35e4ee939212196980e80c5f088f0a9cb48f3f32))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.4.1
    * @leather.io/bitcoin bumped to 0.24.2
    * @leather.io/constants bumped to 0.19.1
    * @leather.io/crypto bumped to 1.6.55
    * @leather.io/models bumped to 0.31.0
    * @leather.io/provider bumped to 1.2.6
    * @leather.io/query bumped to 2.35.0
    * @leather.io/rpc bumped to 2.10.3
    * @leather.io/services bumped to 1.8.0
    * @leather.io/stacks bumped to 1.8.0
    * @leather.io/ui bumped to 1.58.0
    * @leather.io/utils bumped to 0.31.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.24.2

## [2.26.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.25.7...@leather.io/mobile-v2.26.0) (2025-04-01)

### Features

* sign message ([e5617b5](https://github.com/leather-io/mono/commit/e5617b529d3e7ce2ff5e10734e52e05e63c9a385))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.24.0
    * @leather.io/query bumped to 2.34.6
    * @leather.io/services bumped to 1.7.5
  * devDependencies
    * @leather.io/bitcoin bumped to 0.24.0

## [2.25.7](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.25.6...@leather.io/mobile-v2.25.7) (2025-03-31)

### Bug Fixes

* utxo inscription check html page path ([cf72e09](https://github.com/leather-io/mono/commit/cf72e098b52b2bfaa17034c8ef738362a2270452))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.34.5

## [2.25.6](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.25.5...@leather.io/mobile-v2.25.6) (2025-03-31)

### Bug Fixes

* add waitlist trigger for Save To, ref LEA-1825 ([9d691b7](https://github.com/leather-io/mono/commit/9d691b7414d15ca5ecf50845f7332fd6f763c444))
* adjust icon padding, ref LEA-2003 ([730cc0a](https://github.com/leather-io/mono/commit/730cc0a7b9233a1ca88e7ed4111f533ca10ecc5e))
* fix problem with lingui dynamic key ([28f4c1d](https://github.com/leather-io/mono/commit/28f4c1d2ae32a776fc8d8c6acc0a3fca03ff7893))
* manually specify latest iOS to appease AppStore ([61c2308](https://github.com/leather-io/mono/commit/61c23080afafa412f2df6f5e20dd1c38a1e65fb2))

## [2.25.5](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.25.4...@leather.io/mobile-v2.25.5) (2025-03-31)

### Bug Fixes

* fix lingui ([395ac5a](https://github.com/leather-io/mono/commit/395ac5a05edca0ed28f88b619a6a103ba3a70a10))

## [2.25.4](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.25.3...@leather.io/mobile-v2.25.4) (2025-03-31)

### Bug Fixes

* auto focus on textinput for mnemonic, ref LEA-2361 ([fa7e5b5](https://github.com/leather-io/mono/commit/fa7e5b55c93025110c70ccfb11d8cc9f54f541fd))
* fix position of TextInput error message, ref LEA-2177 ([f50d986](https://github.com/leather-io/mono/commit/f50d986ffb105ba2f9ad9bd95f82c5d432e0f245))
* only show widgets if data ([e220484](https://github.com/leather-io/mono/commit/e2204842ba439a249ce4f08bfa5f664ae0c072be))
* refactor recover wallet ([d3683a9](https://github.com/leather-io/mono/commit/d3683a93d8a62ac0e29d48b6d0f3c5af66113b0d))
* trim whitespace from key copy automatically, ref LEA-2146 ([2fdea2f](https://github.com/leather-io/mono/commit/2fdea2f11d13340352fbdf3e4a155ace8bb8cc32))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.23.2
    * @leather.io/provider bumped to 1.2.4
    * @leather.io/query bumped to 2.34.4
    * @leather.io/rpc bumped to 2.10.1
    * @leather.io/services bumped to 1.7.4
  * devDependencies
    * @leather.io/bitcoin bumped to 0.23.2

## [2.25.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.25.1...@leather.io/mobile-v2.25.2) (2025-03-28)

### Bug Fixes

* re-add crowdin action and update crowdin ([9072786](https://github.com/leather-io/mono/commit/9072786a7dda25939cde563d190d1a1903fa9fb9))

## [2.25.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.24.3...@leather.io/mobile-v2.25.0) (2025-03-27)

### Features

* integrate collectibles, ref LEA-1426 ([8639772](https://github.com/leather-io/mono/commit/86397724e64ed7f29ac610761e0f87684b5db8f8))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.23.0
    * @leather.io/query bumped to 2.34.1
    * @leather.io/services bumped to 1.7.2
    * @leather.io/ui bumped to 1.56.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.23.0

## [2.24.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.24.1...@leather.io/mobile-v2.24.2) (2025-03-25)

### Bug Fixes

* **mobile:** collapse the sheet and show toast on fee selection in approver ([f7ccb19](https://github.com/leather-io/mono/commit/f7ccb199f88ab845dd6387e5f1787aa06ae44d08))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.33.0
    * @leather.io/services bumped to 1.7.0

## [2.24.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.24.0...@leather.io/mobile-v2.24.1) (2025-03-25)

### Bug Fixes

* add new route for account balances and correct account total, ref LEA-2017 ([40bc482](https://github.com/leather-io/mono/commit/40bc482c24589f75027f5a90491bef7d0d7e338d))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.54.1

## [2.24.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.23.0...@leather.io/mobile-v2.24.0) (2025-03-24)

### Features

* movies queries away from [@leather](https://github.com/leather).io/query ([64f39a9](https://github.com/leather-io/mono/commit/64f39a90a14c5d285f6aae74a6ad593588844a19))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.32.0

## [2.23.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.22.0...@leather.io/mobile-v2.23.0) (2025-03-21)

### Features

* integrate activity service to UI, ref LEA-2285 ([ef37ae1](https://github.com/leather-io/mono/commit/ef37ae11e633b949f03afc4a01b52b29e97207a8))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.22.1
    * @leather.io/crypto bumped to 1.6.53
    * @leather.io/provider bumped to 1.2.1
    * @leather.io/query bumped to 2.31.1
    * @leather.io/rpc bumped to 2.9.3
    * @leather.io/services bumped to 1.6.1
    * @leather.io/stacks bumped to 1.7.5
    * @leather.io/ui bumped to 1.54.0
    * @leather.io/utils bumped to 0.31.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.22.1

## [2.22.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.21.0...@leather.io/mobile-v2.22.0) (2025-03-21)

### Features

* browser ui ([34cf34b](https://github.com/leather-io/mono/commit/34cf34b147c261056200b20232fb404308056025))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/provider bumped to 1.2.0
    * @leather.io/ui bumped to 1.53.0

## [2.21.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.20.0...@leather.io/mobile-v2.21.0) (2025-03-19)

### Features

* **mobile:** add device id to settings ([a5b5f58](https://github.com/leather-io/mono/commit/a5b5f589784902cad7b6e07854747104ba2ce966))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/tokens bumped to 0.15.0
    * @leather.io/ui bumped to 1.52.1

## [2.20.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.19.1...@leather.io/mobile-v2.20.0) (2025-03-17)

### Features

* add tokens pages, avatars indicators, animated sheet header ref LEA-2017 ([2c099c1](https://github.com/leather-io/mono/commit/2c099c154ddf2b5b3009f8b3e48c82533ad2b873))
* collectibles service ([5a1cd63](https://github.com/leather-io/mono/commit/5a1cd635dca5c34cfa1baff4185296dcc440288a))
* ensure platform defaults correctly set on mobile ([6956699](https://github.com/leather-io/mono/commit/69566995267061d4661e6094c04d21b9a732deaf))
* **web:** auth button styling ([495dda3](https://github.com/leather-io/mono/commit/495dda37d993cf1688707f0474cb94e1b9cfbef8))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.4.0
    * @leather.io/bitcoin bumped to 0.22.0
    * @leather.io/constants bumped to 0.18.1
    * @leather.io/crypto bumped to 1.6.52
    * @leather.io/models bumped to 0.30.0
    * @leather.io/provider bumped to 1.1.4
    * @leather.io/query bumped to 2.31.0
    * @leather.io/rpc bumped to 2.9.2
    * @leather.io/services bumped to 1.6.0
    * @leather.io/stacks bumped to 1.7.4
    * @leather.io/ui bumped to 1.52.0
    * @leather.io/utils bumped to 0.30.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.22.0

## [2.19.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.19.0...@leather.io/mobile-v2.19.1) (2025-03-11)

### Bug Fixes

* podfile.lock conflicts ([6967c5b](https://github.com/leather-io/mono/commit/6967c5b7791c441b39adf62a87b161962cd6da09))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.21.1
    * @leather.io/crypto bumped to 1.6.51
    * @leather.io/provider bumped to 1.1.3
    * @leather.io/query bumped to 2.30.1
    * @leather.io/rpc bumped to 2.9.1
    * @leather.io/services bumped to 1.5.1
    * @leather.io/stacks bumped to 1.7.3
    * @leather.io/ui bumped to 1.51.4
    * @leather.io/utils bumped to 0.29.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.21.1

## [2.19.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.18.1...@leather.io/mobile-v2.19.0) (2025-03-11)

### Features

* activity service ([fc8364b](https://github.com/leather-io/mono/commit/fc8364bcfb90e582043df52e8adf7111343fc7db))

### Bug Fixes

* add runes + fallback sip-10 avatars. Hide token symbol, show all sip10, ref LEA-2017 ([da05e7e](https://github.com/leather-io/mono/commit/da05e7e1d24421511e9b1f3ee875237dd0268d76))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.3.3
    * @leather.io/bitcoin bumped to 0.21.0
    * @leather.io/constants bumped to 0.18.0
    * @leather.io/crypto bumped to 1.6.50
    * @leather.io/models bumped to 0.29.0
    * @leather.io/provider bumped to 1.1.2
    * @leather.io/query bumped to 2.30.0
    * @leather.io/rpc bumped to 2.9.0
    * @leather.io/services bumped to 1.5.0
    * @leather.io/stacks bumped to 1.7.2
    * @leather.io/ui bumped to 1.51.3
    * @leather.io/utils bumped to 0.28.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.21.0

## [2.18.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.17.1...@leather.io/mobile-v2.18.0) (2025-03-06)

### Features

* browser rpc ([2166045](https://github.com/leather-io/mono/commit/21660453b994d2a0cf56b2b9cb0c4377ddf2544d))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.20.0
    * @leather.io/provider bumped to 1.1.0
    * @leather.io/query bumped to 2.29.7
    * @leather.io/rpc bumped to 2.8.0
    * @leather.io/services bumped to 1.4.13
  * devDependencies
    * @leather.io/bitcoin bumped to 0.20.0

## [2.17.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.17.0...@leather.io/mobile-v2.17.1) (2025-03-05)

### Bug Fixes

* specify currency symbol and precision using currency map, ref LEA-2032 ([46c9cf8](https://github.com/leather-io/mono/commit/46c9cf83a3c8651d7c8171ee002da1622b9b397f))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.41
    * @leather.io/crypto bumped to 1.6.49
    * @leather.io/provider bumped to 1.0.13
    * @leather.io/query bumped to 2.29.6
    * @leather.io/rpc bumped to 2.7.4
    * @leather.io/services bumped to 1.4.12
    * @leather.io/stacks bumped to 1.7.1
    * @leather.io/ui bumped to 1.51.2
    * @leather.io/utils bumped to 0.27.8
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.41

## [2.17.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.16.5...@leather.io/mobile-v2.17.0) (2025-03-04)

### Features

* add stacks transaction validation, ref LEA-1681 ([e752b45](https://github.com/leather-io/mono/commit/e752b4581b9c7250bb93f4f7155764dd205dbb0a))

### Bug Fixes

* add locale setting and default i18n for ES, ref LEA-2138 ([54487fb](https://github.com/leather-io/mono/commit/54487fbc5d9c68263babb255b3076ea795decb3e))
* use dynamic key for theme display ([401f645](https://github.com/leather-io/mono/commit/401f645c615a31dc7573e1404fa01d88b24d2982))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.3.2
    * @leather.io/bitcoin bumped to 0.19.40
    * @leather.io/constants bumped to 0.17.5
    * @leather.io/crypto bumped to 1.6.48
    * @leather.io/models bumped to 0.28.0
    * @leather.io/provider bumped to 1.0.12
    * @leather.io/query bumped to 2.29.5
    * @leather.io/rpc bumped to 2.7.3
    * @leather.io/services bumped to 1.4.11
    * @leather.io/stacks bumped to 1.7.0
    * @leather.io/ui bumped to 1.51.1
    * @leather.io/utils bumped to 0.27.7
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.40

## [2.16.5](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.16.4...@leather.io/mobile-v2.16.5) (2025-02-28)

### Bug Fixes

* add wallet sheet image bg color ([791d206](https://github.com/leather-io/mono/commit/791d206fee6803510d548eb90834082617942e96))
* update pnpm version for EAS builds, closes LEA-2199 ([dd41175](https://github.com/leather-io/mono/commit/dd4117573f116f1eb91fff057983f85e7bf4385f))

## [2.16.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.15.1...@leather.io/mobile-v2.16.0) (2025-02-26)

### Features

* add compliance checks to mobile, ref LEA-1852 ([ac964e1](https://github.com/leather-io/mono/commit/ac964e1259837b2a9ac01b15736718bacf288f3f))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.3.1
    * @leather.io/bitcoin bumped to 0.19.35
    * @leather.io/constants bumped to 0.17.4
    * @leather.io/crypto bumped to 1.6.47
    * @leather.io/models bumped to 0.27.0
    * @leather.io/provider bumped to 1.0.7
    * @leather.io/query bumped to 2.29.0
    * @leather.io/rpc bumped to 2.6.7
    * @leather.io/services bumped to 1.4.6
    * @leather.io/stacks bumped to 1.6.4
    * @leather.io/ui bumped to 1.50.2
    * @leather.io/utils bumped to 0.27.6
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.35

## [2.15.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.14.4...@leather.io/mobile-v2.15.0) (2025-02-25)

### Features

* **ui:** house, glasses, newspaper icons ([2771815](https://github.com/leather-io/mono/commit/27718151669705b6408ae68e3b97ed6a2d383e52))
* **web:** set up panda, closes LEA-2121 ([47e2c2f](https://github.com/leather-io/mono/commit/47e2c2f813d3280aeecabb9745cc94b03192cef0))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.3.0
    * @leather.io/tokens bumped to 0.14.0
    * @leather.io/ui bumped to 1.50.0

## [2.14.4](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.14.3...@leather.io/mobile-v2.14.4) (2025-02-25)

### Bug Fixes

* fix error asserting minimum spend amount ([2c3700f](https://github.com/leather-io/mono/commit/2c3700fd50ba4fa57d84d73f9de3598cfb0e28bc))
* fix error calculating available spend amount ([63727ef](https://github.com/leather-io/mono/commit/63727ef62b23eb75da005cf8a1d1544e7351a0e6))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.2.4
    * @leather.io/bitcoin bumped to 0.19.34
    * @leather.io/constants bumped to 0.17.3
    * @leather.io/crypto bumped to 1.6.46
    * @leather.io/models bumped to 0.26.3
    * @leather.io/provider bumped to 1.0.6
    * @leather.io/query bumped to 2.28.1
    * @leather.io/rpc bumped to 2.6.6
    * @leather.io/services bumped to 1.4.5
    * @leather.io/stacks bumped to 1.6.3
    * @leather.io/tokens bumped to 0.13.6
    * @leather.io/ui bumped to 1.49.6
    * @leather.io/utils bumped to 0.27.5
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.34

## [2.14.3](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.14.2...@leather.io/mobile-v2.14.3) (2025-02-24)

### Bug Fixes

* mobile stacks network ([05c0d86](https://github.com/leather-io/mono/commit/05c0d86e8a9b14f93bd92a84142e2ec0a16c7606))
* **rpc:** upgrade signer libs ([a8c7894](https://github.com/leather-io/mono/commit/a8c7894bcc060352dab404fb6417b17f1bb77ac1))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.33
    * @leather.io/crypto bumped to 1.6.45
    * @leather.io/provider bumped to 1.0.5
    * @leather.io/query bumped to 2.28.0
    * @leather.io/rpc bumped to 2.6.5
    * @leather.io/services bumped to 1.4.4
    * @leather.io/stacks bumped to 1.6.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.33

## [2.14.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.14.0...@leather.io/mobile-v2.14.1) (2025-02-21)

### Bug Fixes

* upgrade prettier ([5a1577c](https://github.com/leather-io/mono/commit/5a1577cc382b4399d427dbf049d1f1d08d984f33))
* upgrade typescript ([14b91ee](https://github.com/leather-io/mono/commit/14b91ee484d89d25399af7b3e9144e1b4e6a48a7))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.2.3
    * @leather.io/bitcoin bumped to 0.19.31
    * @leather.io/constants bumped to 0.17.2
    * @leather.io/crypto bumped to 1.6.44
    * @leather.io/models bumped to 0.26.2
    * @leather.io/provider bumped to 1.0.3
    * @leather.io/query bumped to 2.27.8
    * @leather.io/rpc bumped to 2.6.3
    * @leather.io/services bumped to 1.4.2
    * @leather.io/stacks bumped to 1.6.1
    * @leather.io/tokens bumped to 0.13.5
    * @leather.io/ui bumped to 1.49.5
    * @leather.io/utils bumped to 0.27.4
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.31
    * @leather.io/prettier-config bumped to 0.6.1

## [2.14.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.13.1...@leather.io/mobile-v2.14.0) (2025-02-21)

### Features

* validate stacks address in mobile send, ref LEA-1647 ([2a0f09b](https://github.com/leather-io/mono/commit/2a0f09bd8c013cc53525f80230b02455503bfb80))

### Bug Fixes

* block vitest remote code execution ([c00abaf](https://github.com/leather-io/mono/commit/c00abaf33668b3274825dad886feb6dfadb1d9b1))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.2.2
    * @leather.io/bitcoin bumped to 0.19.30
    * @leather.io/constants bumped to 0.17.1
    * @leather.io/crypto bumped to 1.6.43
    * @leather.io/models bumped to 0.26.1
    * @leather.io/provider bumped to 1.0.2
    * @leather.io/query bumped to 2.27.7
    * @leather.io/rpc bumped to 2.6.2
    * @leather.io/services bumped to 1.4.1
    * @leather.io/stacks bumped to 1.6.0
    * @leather.io/tokens bumped to 0.13.4
    * @leather.io/ui bumped to 1.49.4
    * @leather.io/utils bumped to 0.27.3
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.30

## [2.13.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.12.1...@leather.io/mobile-v2.13.0) (2025-02-19)

### Features

* move leather provider to a separate package in monorepo ([8bf2fcf](https://github.com/leather-io/mono/commit/8bf2fcf3e33278e9e5292a582a364c5e1ebe92f3))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.28
    * @leather.io/provider bumped to 1.0.0
    * @leather.io/query bumped to 2.27.5
    * @leather.io/rpc bumped to 2.6.0
    * @leather.io/services bumped to 1.3.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.28

## [2.12.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.11.3...@leather.io/mobile-v2.12.0) (2025-02-17)

### Features

* connect leather api client to backend ([bf94c84](https://github.com/leather-io/mono/commit/bf94c848c465f5f146fdc5508f14bb033b9dc829))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.2.1
    * @leather.io/bitcoin bumped to 0.19.26
    * @leather.io/constants bumped to 0.16.0
    * @leather.io/crypto bumped to 1.6.41
    * @leather.io/models bumped to 0.26.0
    * @leather.io/query bumped to 2.27.3
    * @leather.io/rpc bumped to 2.5.13
    * @leather.io/services bumped to 1.3.0
    * @leather.io/stacks bumped to 1.5.26
    * @leather.io/tokens bumped to 0.13.2
    * @leather.io/ui bumped to 1.49.2
    * @leather.io/utils bumped to 0.27.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.26

## [2.11.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.11.1...@leather.io/mobile-v2.11.2) (2025-02-13)

### Bug Fixes

* ci builds caused by firebase env variables ([51f40b0](https://github.com/leather-io/mono/commit/51f40b067d3ec606351a069b0fa9b1ab73b23e38))

## [2.11.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.10.0...@leather.io/mobile-v2.11.0) (2025-02-13)

### Features

* firebase notifications and launchdarkly ([aeec844](https://github.com/leather-io/mono/commit/aeec84451c31d08023af6253f4a1d50b6c06b8b5))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.2.0
    * @leather.io/services bumped to 1.2.0

## [2.10.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.9.3...@leather.io/mobile-v2.10.0) (2025-02-12)

### Features

* re-design Avatar component ([d0e8c19](https://github.com/leather-io/mono/commit/d0e8c19a019c480487a722abca21228aa4248238))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.23
    * @leather.io/crypto bumped to 1.6.39
    * @leather.io/query bumped to 2.27.0
    * @leather.io/rpc bumped to 2.5.10
    * @leather.io/services bumped to 1.1.4
    * @leather.io/stacks bumped to 1.5.24
    * @leather.io/tokens bumped to 0.13.0
    * @leather.io/ui bumped to 1.49.0
    * @leather.io/utils bumped to 0.26.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.23

## [2.9.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.8.2...@leather.io/mobile-v2.9.0) (2025-02-07)

### Features

* runes balances service ([b2084b7](https://github.com/leather-io/mono/commit/b2084b76ccc0bef363aa11899a4f56a8d52a7f43))
* support fiat currency setting, ref LEA-2032 ([3ccdf24](https://github.com/leather-io/mono/commit/3ccdf24c3c43d59091c96c9b6cb26aadcae0679c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.19
    * @leather.io/crypto bumped to 1.6.35
    * @leather.io/query bumped to 2.26.21
    * @leather.io/rpc bumped to 2.5.6
    * @leather.io/services bumped to 1.1.0
    * @leather.io/stacks bumped to 1.5.20
    * @leather.io/tokens bumped to 0.12.11
    * @leather.io/ui bumped to 1.48.3
    * @leather.io/utils bumped to 0.25.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.19

## [2.8.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.8.0...@leather.io/mobile-v2.8.1) (2025-02-03)

### Bug Fixes

* **rpc:** favour zod types only ([1994cc4](https://github.com/leather-io/mono/commit/1994cc487a1e3ddabfbf932bb3e6052fc66cba25))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.1.3
    * @leather.io/bitcoin bumped to 0.19.18
    * @leather.io/constants bumped to 0.15.5
    * @leather.io/crypto bumped to 1.6.34
    * @leather.io/models bumped to 0.25.1
    * @leather.io/query bumped to 2.26.19
    * @leather.io/rpc bumped to 2.5.5
    * @leather.io/services bumped to 1.0.3
    * @leather.io/stacks bumped to 1.5.19
    * @leather.io/tokens bumped to 0.12.10
    * @leather.io/ui bumped to 1.48.2
    * @leather.io/utils bumped to 0.25.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.18

## [2.8.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.7.3...@leather.io/mobile-v2.8.0) (2025-01-28)

### Features

* add bns-names to accounts, ref LEA-1826 ([92f06c2](https://github.com/leather-io/mono/commit/92f06c28e044cf672e311be8ac3ed0d6a90372c3))

## [2.7.3](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.7.2...@leather.io/mobile-v2.7.3) (2025-01-27)

### Bug Fixes

* use correct background color on account sheet ([358d1d8](https://github.com/leather-io/mono/commit/358d1d87a50e23387a7593268f2b51b922dc0978))

## [2.7.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.7.0...@leather.io/mobile-v2.7.1) (2025-01-23)

### Bug Fixes

* correct test failure, ref LEA-1832 ([9213a1b](https://github.com/leather-io/mono/commit/9213a1b3ae9e4a553089186660074a0b4ba45d70))
* specify sheet height for android, ref LEA-2023 ([0f7a8f2](https://github.com/leather-io/mono/commit/0f7a8f29d9f00d24fb7b9096f83b20180bfdf07e))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.0.1

## [2.7.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.6.1...@leather.io/mobile-v2.7.0) (2025-01-20)

### Features

* add SIP-10 balances,Runes setup ref LEA-1832, LEA-1981 ([77de90a](https://github.com/leather-io/mono/commit/77de90afc5238d05e61c6bf7c8c42f7f58c14440))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/services bumped to 1.0.0

## [2.6.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.6.0...@leather.io/mobile-v2.6.1) (2025-01-16)

### Bug Fixes

* android secure storage ([1281837](https://github.com/leather-io/mono/commit/1281837090f4ccdaddc40a9a1a8aa270dd24f1c8))
* limit account sheet max height ([9229a27](https://github.com/leather-io/mono/commit/9229a2716402d7dc468fbdd3e1161d63b4aeeb3f))
* use small icon size in Add account button ([81ab5f9](https://github.com/leather-io/mono/commit/81ab5f91851e0cc2b86ff145e3de627abc47e52f))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.48.0

## [2.6.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.5.4...@leather.io/mobile-v2.6.0) (2025-01-15)

### Features

* utxos service ([1216c4b](https://github.com/leather-io/mono/commit/1216c4bfd34bb50bac4287320a51005215c3dea4))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.1.2
    * @leather.io/bitcoin bumped to 0.19.16
    * @leather.io/constants bumped to 0.15.4
    * @leather.io/crypto bumped to 1.6.32
    * @leather.io/models bumped to 0.25.0
    * @leather.io/query bumped to 2.26.17
    * @leather.io/rpc bumped to 2.5.4
    * @leather.io/stacks bumped to 1.5.17
    * @leather.io/tokens bumped to 0.12.8
    * @leather.io/ui bumped to 1.47.7
    * @leather.io/utils bumped to 0.24.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.16

## [2.5.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.4.1...@leather.io/mobile-v2.5.0) (2025-01-08)

### Features

* stacks balances service ([32e577d](https://github.com/leather-io/mono/commit/32e577dd5477e6c3a649b1eeda8451d56ebd0d44))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.11
    * @leather.io/crypto bumped to 1.6.27
    * @leather.io/query bumped to 2.26.12
    * @leather.io/stacks bumped to 1.5.12
    * @leather.io/tokens bumped to 0.12.3
    * @leather.io/ui bumped to 1.47.2
    * @leather.io/utils bumped to 0.23.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.11

## [2.4.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.4.0...@leather.io/mobile-v2.4.1) (2025-01-07)

### Bug Fixes

* account reorder ([1e6ee9c](https://github.com/leather-io/mono/commit/1e6ee9cbe56d50340b3e380ddc058646b45c75d6))
* add few more displayNames ([2abef30](https://github.com/leather-io/mono/commit/2abef306e3a3203b32354a27021e5fb7fee04874))
* address all occurrences triggering no-unused-vars ([6708dea](https://github.com/leather-io/mono/commit/6708deaf298fa4203dbfc7304bd75d0faa7a64b5))
* only show hidden accounts if accounts hidden, ref LEA-1913 ([a5ef522](https://github.com/leather-io/mono/commit/a5ef5220445cc13c226a41d57c711279afacd604))
* safely fix or silence few surfaced eslint errors until addressed ([f0bb35b](https://github.com/leather-io/mono/commit/f0bb35bdfe97486bebca94d5cd3451872dae5a3d))
* safely fix or silence hook dependency errors until addressed ([a53341c](https://github.com/leather-io/mono/commit/a53341c1d188bac4a42313da1f4205ed8bbf508b))
* text input not focusing on paste in Restore Wallet ([d1310b9](https://github.com/leather-io/mono/commit/d1310b9369c985ee4d249e031af32dc31fb305eb))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.1.1
    * @leather.io/bitcoin bumped to 0.19.10
    * @leather.io/constants bumped to 0.15.3
    * @leather.io/crypto bumped to 1.6.26
    * @leather.io/models bumped to 0.24.3
    * @leather.io/query bumped to 2.26.11
    * @leather.io/rpc bumped to 2.4.2
    * @leather.io/stacks bumped to 1.5.11
    * @leather.io/tokens bumped to 0.12.2
    * @leather.io/ui bumped to 1.47.1
    * @leather.io/utils bumped to 0.22.6
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.10

## [2.4.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.3.0...@leather.io/mobile-v2.4.0) (2024-12-27)

### Features

* stacks fee selection ([bf44c50](https://github.com/leather-io/mono/commit/bf44c5063009d1e031c5c60b84f80c2b1b980a2b))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.47.0

## [2.3.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.2.12...@leather.io/mobile-v2.3.0) (2024-12-25)

### Features

* btc fee modal ([a401ecf](https://github.com/leather-io/mono/commit/a401ecf7d89fe0040ce1f4b9a3186e9222f04983))

### Bug Fixes

* psbt error and controller handling ([34b9287](https://github.com/leather-io/mono/commit/34b9287bfadb16fee8bdcb8444243a8737017965))
* receive navigation animation ([4fad817](https://github.com/leather-io/mono/commit/4fad817d7440d2769fb264c14a04afe6826482f0))
* select asset animation ([fda7be0](https://github.com/leather-io/mono/commit/fda7be08a1f75c5975391e5151ad9b44f32dd298))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.9
    * @leather.io/query bumped to 2.26.10
    * @leather.io/ui bumped to 1.46.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.9

## [2.2.10](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.2.9...@leather.io/mobile-v2.2.10) (2024-12-19)

### Bug Fixes

* add background to action bar ([a18c18b](https://github.com/leather-io/mono/commit/a18c18b04f46ee4b718b588457516b7e3d4f0e5b))
* add receive sheet UI, ref LEA-1633 ([e69cae2](https://github.com/leather-io/mono/commit/e69cae210918dd977daddb749ecf9da06f8bd4c9))
* disable segment client console logging ([95f4905](https://github.com/leather-io/mono/commit/95f4905bd2c19db872577721a2ebcd293ae8f293))
* remove unused 'receive' route ([1661795](https://github.com/leather-io/mono/commit/166179594fe22753e7033fb9dd97cf36a5b247ff))
* wait for utxos to load before creating context ([5a4f947](https://github.com/leather-io/mono/commit/5a4f9470abd8f829c511ff29bf006e048714cea0))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.44.5

## [2.2.9](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.2.8...@leather.io/mobile-v2.2.9) (2024-12-18)

### Bug Fixes

* remove hide balances from settings, ref LEA-1753 ([7180f9a](https://github.com/leather-io/mono/commit/7180f9a729ae242672a768e12a0f0a54d9addd0b))

## [2.2.8](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.2.7...@leather.io/mobile-v2.2.8) (2024-12-18)

### Bug Fixes

* add dark mode animation, ref LEA-1607 ([7e3bbdf](https://github.com/leather-io/mono/commit/7e3bbdf96e09bd383aafab9bdffc3d40b1a98964))

## [2.2.5](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.2.4...@leather.io/mobile-v2.2.5) (2024-12-16)

### Bug Fixes

* still show BTC send form for zero balance accounts, ref #LEA-1889 ([458f697](https://github.com/leather-io/mono/commit/458f6977447e40ede173a3b9e0dff3d59a79aa2f))

## [2.2.3](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.2.2...@leather.io/mobile-v2.2.3) (2024-12-16)

### Bug Fixes

* add onPress handlers to radio in setting list items ([eea70f1](https://github.com/leather-io/mono/commit/eea70f1895a5e6d4832280e18f991976fb0745d3))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.44.1

## [2.2.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.2.1...@leather.io/mobile-v2.2.2) (2024-12-16)

### Bug Fixes

* remove animation reset that also resets app when switching apps, ref LEA-1792 ([70db183](https://github.com/leather-io/mono/commit/70db183bbae6a8c8153db06826fcc05ae765ef60))

## [2.2.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.2.0...@leather.io/mobile-v2.2.1) (2024-12-13)

### Bug Fixes

* add empty states for wallet config and hidden accounts, ref LEA-1496 ([e616e17](https://github.com/leather-io/mono/commit/e616e170bfb2d90352415289a6dbcfacc58bf4b0))
* don't open receive sheet on prod - copy instead, ref LEA-1633 ([f620941](https://github.com/leather-io/mono/commit/f620941778e2e792d06a9448c9aa55308c47dd49))
* handle empty states and don't show wallet list if none hidden ref LEA-1496, LEA-1824 ([3674861](https://github.com/leather-io/mono/commit/3674861932b9f263b008fd195ac505aee400c83e))
* hide swap in actionbar for beta release ([49f91de](https://github.com/leather-io/mono/commit/49f91de23f8ca987cb5391b3e6f77ff7a295c467))
* hide wallet pressable on hidden accounts if none hidden, ref LEA-1824 ([63e17df](https://github.com/leather-io/mono/commit/63e17df540cc6ac404389a8afc7c8a9b6a92b491))

## [2.2.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.1.3...@leather.io/mobile-v2.2.0) (2024-12-13)

### Features

* add haptics to account cards & wallet creation flow ([6e6d795](https://github.com/leather-io/mono/commit/6e6d795ee94eb38547cad880be16c64afa115147))

### Bug Fixes

* dismiss keyboard onPaste if text change matches clipboard, ref LEA-1789 ([bf5950f](https://github.com/leather-io/mono/commit/bf5950fcfed60e9cb8580a62a4a75488da6ab21a))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.0.3
    * @leather.io/bitcoin bumped to 0.19.6
    * @leather.io/constants bumped to 0.15.1
    * @leather.io/crypto bumped to 1.6.23
    * @leather.io/models bumped to 0.24.1
    * @leather.io/query bumped to 2.26.7
    * @leather.io/rpc bumped to 2.3.1
    * @leather.io/stacks bumped to 1.5.8
    * @leather.io/ui bumped to 1.44.0
    * @leather.io/utils bumped to 0.22.3
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.6

## [2.1.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.1.1...@leather.io/mobile-v2.1.2) (2024-12-12)

### Bug Fixes

* toggle text and icon when hiding account ([63cab41](https://github.com/leather-io/mono/commit/63cab41cdf1fe0ae637d5f2c3cc42d1bb0b47215))

## [2.1.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.0.10...@leather.io/mobile-v2.1.0) (2024-12-10)

### Features

* stacks approver ([c5075ff](https://github.com/leather-io/mono/commit/c5075ff46b84422ff4ddf13f3f24ce5f7b684bfb))

### Bug Fixes

* reenable action bar ([7b725a7](https://github.com/leather-io/mono/commit/7b725a725bd175a441101074853fc3bc6189e09f))
* reverse hardcoding of text, ref LEA-1780 ([cd5d478](https://github.com/leather-io/mono/commit/cd5d478cb414fc75035d6c09beff38078f822e76))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.3
    * @leather.io/crypto bumped to 1.6.20
    * @leather.io/query bumped to 2.26.4
    * @leather.io/rpc bumped to 2.2.0
    * @leather.io/stacks bumped to 1.5.5
    * @leather.io/ui bumped to 1.42.3
    * @leather.io/utils bumped to 0.22.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.3

## [2.0.9](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.0.8...@leather.io/mobile-v2.0.9) (2024-12-09)

### Bug Fixes

* allow for opting out of analytics, closes LEA-1841 ([31b0648](https://github.com/leather-io/mono/commit/31b064841c7419db3484ab3db48f5280cc3d04f2))
* type errors ([aa08e80](https://github.com/leather-io/mono/commit/aa08e80426e7b17497b7a6bdc64b492ed747ada3))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.42.1

## [2.0.8](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.0.7...@leather.io/mobile-v2.0.8) (2024-12-09)

### Bug Fixes

* localization strings ([cb7e555](https://github.com/leather-io/mono/commit/cb7e5557b199d9b7f8933cdeb30ebbfbbb3473b8))

## [2.0.6](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.0.5...@leather.io/mobile-v2.0.6) (2024-12-09)

### Bug Fixes

* disable reoder ([7c762ef](https://github.com/leather-io/mono/commit/7c762ef198af87ee627e8c8d249ecc236b449031))
* waitlist with segment ([5d06887](https://github.com/leather-io/mono/commit/5d0688736eaad07f0ae30433b5b572e15587b0f5))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.0.1

## [2.0.4](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.0.3...@leather.io/mobile-v2.0.4) (2024-12-09)

### Bug Fixes

* add support links and text updates, ref #LEA-1835 ([8103cac](https://github.com/leather-io/mono/commit/8103cac687c2df10a8df81d511c43e38bb11c92b))
* only show support links if they go somewhere, ref #LEA-1835 ([83caa84](https://github.com/leather-io/mono/commit/83caa84a7f247c4438719e6cd3625b200ab203fd))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.1
    * @leather.io/constants bumped to 0.14.1
    * @leather.io/crypto bumped to 1.6.18
    * @leather.io/query bumped to 2.26.2
    * @leather.io/stacks bumped to 1.5.3
    * @leather.io/ui bumped to 1.41.1
    * @leather.io/utils bumped to 0.21.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.1

## [2.0.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.0.1...@leather.io/mobile-v2.0.2) (2024-12-09)

### Bug Fixes

* hide actionbar for beta releae ([ef8134f](https://github.com/leather-io/mono/commit/ef8134fc97dc67dcaa4fc2e1bf25da7b6e976029))
* only show network badge for non mainnet, adjust home position, ref LEA-1815 ([4d9918c](https://github.com/leather-io/mono/commit/4d9918cf3ec817271b1a73221087da2d6bd08887))

## [2.0.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v2.0.0...@leather.io/mobile-v2.0.1) (2024-12-07)

### Bug Fixes

* strings with placeholders ([61eca4a](https://github.com/leather-io/mono/commit/61eca4aa6ddd36b83fada10b2184bea741018a7a))

## [2.0.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.58.2...@leather.io/mobile-v2.0.0) (2024-12-06)

### ⚠ BREAKING CHANGES

* track pages views, closes LEA-1799

### Features

* track pages views, closes LEA-1799 ([5b76e36](https://github.com/leather-io/mono/commit/5b76e36e2f53230caa4e208880cb686154d68250))

### Bug Fixes

* lingui explicit ids ([9eed0d4](https://github.com/leather-io/mono/commit/9eed0d4576e21f2257677f3c4af39ed9aaf31da4))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 3.0.0

## [1.58.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.58.1...@leather.io/mobile-v1.58.2) (2024-12-06)

### Bug Fixes

* hardcode haptics text temporarily, ref LEA-1780 ([96d5cbb](https://github.com/leather-io/mono/commit/96d5cbb0cf6113108516733926cfe38361dcf7f7))

## [1.58.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.58.0...@leather.io/mobile-v1.58.1) (2024-12-06)

### Bug Fixes

* add pull to refresh to home and accounts, ref LEA-1814 ([010c91b](https://github.com/leather-io/mono/commit/010c91bd8af470810be748ed4ecfbf9f866b15e3))

## [1.58.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.57.2...@leather.io/mobile-v1.58.0) (2024-12-06)

### Features

* prod crowdin hash ([96fda70](https://github.com/leather-io/mono/commit/96fda700258bf5036e9b47e2b23af6513a378ec9))

### Bug Fixes

* add wallet name and header to account selector, ref #LEA-1828 ([a8b8854](https://github.com/leather-io/mono/commit/a8b8854e6ac1e0a495a93bf71b9d62f0d0ec3695))
* add wallet name to configure account card, ref #LEA-1828 ([be62d39](https://github.com/leather-io/mono/commit/be62d393ca1592386993eb73bd25ea059130ad09))
* adjust horizontal alignment of account page, ref [#1820](https://github.com/leather-io/mono/issues/1820) ([c571e56](https://github.com/leather-io/mono/commit/c571e56d7e00a2f02f2adaff058754ba1798ed2e))
* filter hidden accounts, ref #LEA-1823 ([082a197](https://github.com/leather-io/mono/commit/082a197747dfb698f9a52cda786d16d07dbebb4e))
* reenable account identifier setting ([3e6de4a](https://github.com/leather-io/mono/commit/3e6de4a89e1b0eb8c00c92c2fd5152d0ebc27dd9))
* remove your collectibles, ref #LEA-1822 ([33c61cc](https://github.com/leather-io/mono/commit/33c61cc8224f25db8ab76eeaa61f2c02134e2be2))

## [1.57.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.57.1...@leather.io/mobile-v1.57.2) (2024-12-05)

### Bug Fixes

* add correct color to add account card icon ([4b82028](https://github.com/leather-io/mono/commit/4b82028f1f868067e8199321719f4e9694b72da1))
* add network badge to home screen if not mainnet, ref LEA-1815 ([b3951bb](https://github.com/leather-io/mono/commit/b3951bb6037d22070a7eabff9622649337883536))
* gate features not ready for production release ([a1a4417](https://github.com/leather-io/mono/commit/a1a441796a772d5facaddb5bba36c98cb02f484c))
* keep action bar enabled to all users ([aaf2c9e](https://github.com/leather-io/mono/commit/aaf2c9eebd15dc81ce54a1820a8d20c384e4c98e))

## [1.57.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.56.0...@leather.io/mobile-v1.57.0) (2024-12-04)

### Features

* add psbt functionality ([6b676a9](https://github.com/leather-io/mono/commit/6b676a971fbd7497e6c285a818374f13745b032c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.19.0
    * @leather.io/constants bumped to 0.14.0
    * @leather.io/crypto bumped to 1.6.17
    * @leather.io/query bumped to 2.26.0
    * @leather.io/stacks bumped to 1.5.2
    * @leather.io/ui bumped to 1.40.0
    * @leather.io/utils bumped to 0.21.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.19.0

## [1.56.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.55.1...@leather.io/mobile-v1.56.0) (2024-12-03)

### Features

* balances service ([85e13f0](https://github.com/leather-io/mono/commit/85e13f052142d9a26aed3a84c22c36207efa91de))

### Bug Fixes

* hardcode broken translations for leatherhood release, ref LEA-1780 ([c61be86](https://github.com/leather-io/mono/commit/c61be86e9802fe63716fc51c9bceb1d80d7808f3))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.18.1
    * @leather.io/constants bumped to 0.13.7
    * @leather.io/crypto bumped to 1.6.16
    * @leather.io/models bumped to 0.24.0
    * @leather.io/query bumped to 2.25.0
    * @leather.io/rpc bumped to 2.1.22
    * @leather.io/stacks bumped to 1.5.1
    * @leather.io/ui bumped to 1.39.2
    * @leather.io/utils bumped to 0.21.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.18.1

## [1.55.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.55.0...@leather.io/mobile-v1.55.1) (2024-12-02)

### Bug Fixes

* fix appstore connect deployment to bypass manual approval ([b87299e](https://github.com/leather-io/mono/commit/b87299efb58e748a143f034d4c87ca9d306be450))

## [1.55.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.54.1...@leather.io/mobile-v1.55.0) (2024-11-29)

### Features

* migrate bitcoin generate txs, closes LEA-1735 ([44fd6cf](https://github.com/leather-io/mono/commit/44fd6cfd29a2016b38d96b4e80e377ae7eae81df))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.18.0
    * @leather.io/constants bumped to 0.13.6
    * @leather.io/crypto bumped to 1.6.15
    * @leather.io/models bumped to 0.23.0
    * @leather.io/query bumped to 2.24.0
    * @leather.io/rpc bumped to 2.1.21
    * @leather.io/stacks bumped to 1.5.0
    * @leather.io/ui bumped to 1.39.1
    * @leather.io/utils bumped to 0.20.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.18.0

## [1.54.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.54.0...@leather.io/mobile-v1.54.1) (2024-11-27)

### Bug Fixes

* adjust width of create account card, ref LEA-1786 ([79ebbac](https://github.com/leather-io/mono/commit/79ebbac923b9922fdcfde814d6b5e327fb917983))
* disable click of My Accounts if no accounts created ref LEA-1783 ([1c898ae](https://github.com/leather-io/mono/commit/1c898aec65dd436bcb40652859571155471ec500))
* hide developer menu for non production builds, ref LEA-1796 ([36f4e88](https://github.com/leather-io/mono/commit/36f4e886391644a541f44b7768ca05435e39197f))
* hide the scrollbar on accounts and collectibles widgets ([489b500](https://github.com/leather-io/mono/commit/489b5009318412786fdd98f19b9fc2921b504c1c))
* only show tokenlist if the user has wallets, ref #LEA-1787 ([8faf418](https://github.com/leather-io/mono/commit/8faf4186f2363d6e93a90967085fa8f3ceb428ea))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.23.3
    * @leather.io/ui bumped to 1.39.0

## [1.54.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.53.0...@leather.io/mobile-v1.54.0) (2024-11-26)

### Features

* add amount field component ([c81acb1](https://github.com/leather-io/mono/commit/c81acb1712c4434ee20c0b96a5bd230ded549b14))

### Bug Fixes

* **query:** fetch on mounts ([1df5fca](https://github.com/leather-io/mono/commit/1df5fca0cc92971da283453c3af2d88e81b552b5))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.17.0
    * @leather.io/query bumped to 2.23.2
    * @leather.io/ui bumped to 1.38.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.17.0

## [1.53.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.52.2...@leather.io/mobile-v1.53.0) (2024-11-25)

### Features

* migrate stacks generate txs, closes LEA-1732 ([95a00fd](https://github.com/leather-io/mono/commit/95a00fd0a9f54718146a08a4fe50c92455e86961))

### Bug Fixes

* ensure correct accountIndex is added to stacks signers ([59af396](https://github.com/leather-io/mono/commit/59af39642d123a28aa6186609285f3700cb3b3ba))
* filter signers by account index to obtain address ([5ff5a98](https://github.com/leather-io/mono/commit/5ff5a98f3c397c8f5158bab856ca3adc42408f1b))
* go to account from accountsheet, add real balances and address ref LEA-1552 ([5abb340](https://github.com/leather-io/mono/commit/5abb34039c66c69d651307280f05e46c6413816b))
* refactor to cleanup accessing stacks signeraddresses ([8d0b3dd](https://github.com/leather-io/mono/commit/8d0b3dd24b935dc9c398db48466b773c528b32ca))
* roll back STX market data service to ensure price accuracy ([165e1cc](https://github.com/leather-io/mono/commit/165e1cc62fd54f517c1295de41ed2b47a747d3f9))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.16.7
    * @leather.io/constants bumped to 0.13.5
    * @leather.io/crypto bumped to 1.6.14
    * @leather.io/models bumped to 0.22.0
    * @leather.io/query bumped to 2.23.1
    * @leather.io/rpc bumped to 2.1.20
    * @leather.io/stacks bumped to 1.4.0
    * @leather.io/ui bumped to 1.37.0
    * @leather.io/utils bumped to 0.20.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.16.7

## [1.52.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.51.0...@leather.io/mobile-v1.52.0) (2024-11-19)

### Features

* add a setting to disable haptics in the app ([c232939](https://github.com/leather-io/mono/commit/c23293957e3509ff12ba23b5a1530a64ee651b08))
* add haptics support to Pressable ([9551ed6](https://github.com/leather-io/mono/commit/9551ed6f53f1c92121f31660f5d4dbd1bca3e59b))

### Bug Fixes

* make ItemLayout full-width and match designs ([8bb0059](https://github.com/leather-io/mono/commit/8bb00594a16805d201a37016390bab70de1a5bae))
* update dependencies ([10b876f](https://github.com/leather-io/mono/commit/10b876f0fdb1ebcb49eb02add0b8d42a6e0aeae6))
* upgrade pnpm to version 9.13.2 ([10b876f](https://github.com/leather-io/mono/commit/10b876f0fdb1ebcb49eb02add0b8d42a6e0aeae6))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 2.0.1
    * @leather.io/bitcoin bumped to 0.16.4
    * @leather.io/crypto bumped to 1.6.11
    * @leather.io/query bumped to 2.22.3
    * @leather.io/rpc bumped to 2.1.17
    * @leather.io/stacks bumped to 1.3.4
    * @leather.io/tokens bumped to 0.12.1
    * @leather.io/ui bumped to 1.36.0
    * @leather.io/utils bumped to 0.19.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.16.4

## [1.51.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.50.1...@leather.io/mobile-v1.51.0) (2024-11-15)

### Features

* approver ux ui ([ac5231b](https://github.com/leather-io/mono/commit/ac5231b15c5df3d1067c0ae7f15ac201d412dc72))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.16.3
    * @leather.io/crypto bumped to 1.6.10
    * @leather.io/query bumped to 2.22.2
    * @leather.io/stacks bumped to 1.3.3
    * @leather.io/tokens bumped to 0.12.0
    * @leather.io/ui bumped to 1.35.0
    * @leather.io/utils bumped to 0.18.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.16.3

## [1.50.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.49.1...@leather.io/mobile-v1.50.0) (2024-11-15)

### Features

* add z-index scale ([7361358](https://github.com/leather-io/mono/commit/73613585e4e01939a688ab56a291be5bf3d0347b))
* send form, closes LEA-1649 and LEA-1651 ([253dc13](https://github.com/leather-io/mono/commit/253dc134d002b7b2fabcfceb41940df7fb3a901a))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.22.0
    * @leather.io/tokens bumped to 0.11.0
    * @leather.io/ui bumped to 1.34.0

## [1.49.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.48.1...@leather.io/mobile-v1.49.0) (2024-11-13)

### Features

* add account card press animation ([b61f008](https://github.com/leather-io/mono/commit/b61f008ee1735e95a55887a2fa02e53f9b6fc66e))
* send select asset sheet, closes LEA-1643 and LEA-1628 ([4937d9b](https://github.com/leather-io/mono/commit/4937d9b8c4d7c9036716790f716c9201d1c6ac14))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/query bumped to 2.21.0
    * @leather.io/ui bumped to 1.33.0

## [1.48.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.47.0...@leather.io/mobile-v1.48.0) (2024-11-06)

### Features

* market data service ([58fc169](https://github.com/leather-io/mono/commit/58fc169aafdbb65b519c3e10db71034e1470bc59))
* receive sheet navigator, closes LEA-1699 ([2c573e9](https://github.com/leather-io/mono/commit/2c573e9f3b822e1bbc6cbcc4c8de6bbccef92801))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.16.1
    * @leather.io/constants bumped to 0.13.1
    * @leather.io/crypto bumped to 1.6.8
    * @leather.io/models bumped to 0.19.0
    * @leather.io/query bumped to 2.20.0
    * @leather.io/rpc bumped to 2.1.15
    * @leather.io/stacks bumped to 1.3.1
    * @leather.io/ui bumped to 1.32.1
    * @leather.io/utils bumped to 0.17.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.16.1

## [1.47.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.46.0...@leather.io/mobile-v1.47.0) (2024-11-05)

### Features

* integrate stacks total balances, ref LEA-1500 ([93c7a79](https://github.com/leather-io/mono/commit/93c7a795643058f3cf8bf052f7df2019ff00c03a))
* send context and select account, closes #LEA-1642 ([73cbcd5](https://github.com/leather-io/mono/commit/73cbcd5e96e8eb7811d79a782c3b23c5bd66e0f4))
* upgrade stacks/transactions to v6.17 for non-seq multisig support ([4433cb2](https://github.com/leather-io/mono/commit/4433cb2ced8e00999fedfcdd00120f1e240800de))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.16.0
    * @leather.io/query bumped to 2.19.0
    * @leather.io/stacks bumped to 1.3.0
    * @leather.io/ui bumped to 1.32.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.16.0

## [1.46.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.45.0...@leather.io/mobile-v1.46.0) (2024-11-01)

### Features

* **mobile:** add leather-io/analytics package ([26c438a](https://github.com/leather-io/mono/commit/26c438a48c32b11ff3e8b626f3b71c9f19025319))

### Bug Fixes

* **mobile:** remove fontWeight from MarchePro font, closes LEA-1584 ([e36f098](https://github.com/leather-io/mono/commit/e36f098eec5fe757d3b788eb849fe59e58f48c91))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/analytics bumped to 1.0.0
    * @leather.io/tokens bumped to 0.9.2
    * @leather.io/ui bumped to 1.31.2

## [1.45.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.44.1...@leather.io/mobile-v1.45.0) (2024-10-30)

### Features

* auth before deleting wallet ([b770181](https://github.com/leather-io/mono/commit/b770181f49b67048786304c285bebe94a9eed0e4))
* integrate bitcoin balances ([0023ac5](https://github.com/leather-io/mono/commit/0023ac5bfd81fb721dc8fb3603194929db8a814c))

### Bug Fixes

* add experimental support for blur view on android ([c2380d1](https://github.com/leather-io/mono/commit/c2380d178296a4a8fb5585465258b643af470f90))
* fully opened sheet for Add Wallet button ([792df24](https://github.com/leather-io/mono/commit/792df240fa4ba6fcbd717b1a14665aa4e3ce2b36))
* prep refactoring for send flow, closes LEA-1641 ([d9bfe28](https://github.com/leather-io/mono/commit/d9bfe287b01fb88c780c5925a9e28a0789eca9dd))
* **query:** gcTime using too big of a number for javascript ([b7975f9](https://github.com/leather-io/mono/commit/b7975f9a4acf4b5898e92247c170b664c796d3c7))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.15.0
    * @leather.io/constants bumped to 0.13.0
    * @leather.io/crypto bumped to 1.6.7
    * @leather.io/models bumped to 0.18.3
    * @leather.io/query bumped to 2.18.0
    * @leather.io/rpc bumped to 2.1.14
    * @leather.io/stacks bumped to 1.2.4
    * @leather.io/ui bumped to 1.31.1
    * @leather.io/utils bumped to 0.16.7
  * devDependencies
    * @leather.io/bitcoin bumped to 0.15.0

## [1.44.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.44.0...@leather.io/mobile-v1.44.1) (2024-10-25)

### Bug Fixes

* vertical alignment of text set to top, closes lea-1582 ([361e3fb](https://github.com/leather-io/mono/commit/361e3fb17772edd3e627b0e8c2e7468a34f76756))

## [1.44.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.43.0...@leather.io/mobile-v1.44.0) (2024-10-24)

### Features

* header title animation, closes LEA-647 and LEA-1547 ([973e427](https://github.com/leather-io/mono/commit/973e42793f4dd37b6a1d0b59b057fa59e7ff5de3))
* lock app button ([396124e](https://github.com/leather-io/mono/commit/396124e8c28f2a712d8dfbcc6038cf43b93ba525))

### Bug Fixes

* add lock timeout ([810df72](https://github.com/leather-io/mono/commit/810df7248d01f77e7f89020bf118049f8641795d))
* delete temp wallet after successful creation ([a4030f2](https://github.com/leather-io/mono/commit/a4030f2021aa6f763d9590fde214527b496a5a94))
* lock files ([7fc7668](https://github.com/leather-io/mono/commit/7fc766858c580c702f90b495bc4bc6ddc22515e1))
* no empty names on wallet and account ([b0dff04](https://github.com/leather-io/mono/commit/b0dff0492ad458394e7faddd4139b671950865b1))
* numbering of wallets and accounts ([713bdbe](https://github.com/leather-io/mono/commit/713bdbe413caa252ba372a2021deb24677275c7b))
* spinner on add account button ([7d78f9f](https://github.com/leather-io/mono/commit/7d78f9ff2857e187233fc790721912d16853ff53))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.31.0

## [1.43.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.42.1...@leather.io/mobile-v1.43.0) (2024-10-18)

### Features

* header privacy toggle, closes LEA-611 ([7680a53](https://github.com/leather-io/mono/commit/7680a53745049917db7f144f054d5b0aaa57bdd2))
* reset store if zod validation fails ([1024a2c](https://github.com/leather-io/mono/commit/1024a2c75120942a351713352ff153aece9a7129))

### Bug Fixes

* **models:** testnet4 schema updates ([e607680](https://github.com/leather-io/mono/commit/e60768079308999182b8d14a542ea8e2e206a0a2))
* prebuild ([f251ac4](https://github.com/leather-io/mono/commit/f251ac409deb706630c7ac7329a70aa5bb226907))
* settings design qa ([040de50](https://github.com/leather-io/mono/commit/040de50d46a4bcc2b654b0812cf72e1ef86c0e33))
* wallet sheet icon colors ([66e605e](https://github.com/leather-io/mono/commit/66e605e9f7cf4a834c91d24047976b35c984e816))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.14.2
    * @leather.io/constants bumped to 0.12.5
    * @leather.io/crypto bumped to 1.6.6
    * @leather.io/models bumped to 0.18.2
    * @leather.io/rpc bumped to 2.1.13
    * @leather.io/stacks bumped to 1.2.3
    * @leather.io/ui bumped to 1.30.0
    * @leather.io/utils bumped to 0.16.6
  * devDependencies
    * @leather.io/bitcoin bumped to 0.14.2

## [1.42.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.42.0...@leather.io/mobile-v1.42.1) (2024-10-17)

### Bug Fixes

* fonts ([beec4ac](https://github.com/leather-io/mono/commit/beec4ac091f32a26dc3b49b628a25ec35b2688d3))
* network badge, closes LEA-1531 ([46c1f2d](https://github.com/leather-io/mono/commit/46c1f2dd9e27f5cb83bdb5f12840156c88a247ca))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.14.1
    * @leather.io/constants bumped to 0.12.4
    * @leather.io/crypto bumped to 1.6.5
    * @leather.io/models bumped to 0.18.1
    * @leather.io/rpc bumped to 2.1.12
    * @leather.io/stacks bumped to 1.2.2
    * @leather.io/tokens bumped to 0.9.1
    * @leather.io/ui bumped to 1.29.1
    * @leather.io/utils bumped to 0.16.5
  * devDependencies
    * @leather.io/bitcoin bumped to 0.14.1

## [1.42.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.41.1...@leather.io/mobile-v1.42.0) (2024-10-17)

### Features

* locked screen + updated splashscreens ([143f3ab](https://github.com/leather-io/mono/commit/143f3abb35d79f03f601d3305674600052edbbde))

### Bug Fixes

* account sheet animation ([a14255c](https://github.com/leather-io/mono/commit/a14255ccadf2a5e2334bfa824d083d54ee24b147))
* add launcher icons to Android build, closes LEA-1521 ([9aeea7e](https://github.com/leather-io/mono/commit/9aeea7e9e62ca0c684cc0362ce65f9c60881dfc6))
* ensure Android builds and runs locally, closes LEA-1522 ([9aeea7e](https://github.com/leather-io/mono/commit/9aeea7e9e62ca0c684cc0362ce65f9c60881dfc6))
* mobile headers, closes LEA-628 ([cbce2a8](https://github.com/leather-io/mono/commit/cbce2a85416e29e1f6ad8312e1e446ffe473390b))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.14.0
    * @leather.io/constants bumped to 0.12.3
    * @leather.io/crypto bumped to 1.6.4
    * @leather.io/models bumped to 0.18.0
    * @leather.io/rpc bumped to 2.1.11
    * @leather.io/stacks bumped to 1.2.1
    * @leather.io/ui bumped to 1.29.0
    * @leather.io/utils bumped to 0.16.4
  * devDependencies
    * @leather.io/bitcoin bumped to 0.14.0

## [1.41.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.41.0...@leather.io/mobile-v1.41.1) (2024-10-14)

### Bug Fixes

* secure store biometrics ([f7fbef1](https://github.com/leather-io/mono/commit/f7fbef1a8f039b96b276888f008f0b2333472422))

## [1.41.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.40.0...@leather.io/mobile-v1.41.0) (2024-10-11)

### Features

* application version ([a8ec932](https://github.com/leather-io/mono/commit/a8ec93262463cc675e32a9df3856e5fa70811ad0))
* crowdin ota ([7eb7f53](https://github.com/leather-io/mono/commit/7eb7f534df9a4cf7399663d9803e0599a171669d))
* delete detox, install maestro, run E2E tests on dev, add a few flows ([8aae54f](https://github.com/leather-io/mono/commit/8aae54f135a4d89d05c3d62f92a94911de4e599b))
* settings upcoming features ([521efac](https://github.com/leather-io/mono/commit/521efac2525c3d7f15f419fed43c83b2dc6ebddf))
* update locales ([791713b](https://github.com/leather-io/mono/commit/791713b675fe82277874632ac7d517e0dfe4142d))
* use lingui custom ids, closes leather-io/issues[#332](https://github.com/leather-io/mono/issues/332) ([22cea4f](https://github.com/leather-io/mono/commit/22cea4f68593d262644a85ad65c0b3f7e49c74a5))

### Bug Fixes

* build script without lingui ([96bd2f9](https://github.com/leather-io/mono/commit/96bd2f981e711c8806fbffa09ebfa447650ec001))
* **mobile:** clearing store race condition, closes LEA-1497 ([41c6b0e](https://github.com/leather-io/mono/commit/41c6b0e29595d38eceee2d401424688130899b2b))
* use Cell instead of ItemLayout ([d3408c8](https://github.com/leather-io/mono/commit/d3408c86d9ec0436a4d93b02c525654e639a635c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.13.3
    * @leather.io/constants bumped to 0.12.2
    * @leather.io/crypto bumped to 1.6.3
    * @leather.io/stacks bumped to 1.2.0
    * @leather.io/ui bumped to 1.28.0
    * @leather.io/utils bumped to 0.16.3
  * devDependencies
    * @leather.io/bitcoin bumped to 0.13.3

## [1.40.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.39.1...@leather.io/mobile-v1.40.0) (2024-10-07)

### Features

* add account page, ref leather-io/issues[#138](https://github.com/leather-io/mono/issues/138) ([293cb1a](https://github.com/leather-io/mono/commit/293cb1a0194801719a61b114afedfb0ec0c1376e))

## [1.39.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.38.2...@leather.io/mobile-v1.39.0) (2024-10-02)

### Features

* app auth, closes leather-io/issues[#343](https://github.com/leather-io/mono/issues/343) ([7830a38](https://github.com/leather-io/mono/commit/7830a38654d5c14323669c6c84c53360a3a955c3))
* settings privacy mode, closes leather-io/issues[#194](https://github.com/leather-io/mono/issues/194) ([7598cf4](https://github.com/leather-io/mono/commit/7598cf4d760794246cb60b970020e4194e62bcdd))
* update create account flow, ref leather-io/issues[#350](https://github.com/leather-io/mono/issues/350) ([6790da3](https://github.com/leather-io/mono/commit/6790da394c86f71ce070211b1eb96d2c52a1e637))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.27.0

## [1.38.2](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.38.1...@leather.io/mobile-v1.38.2) (2024-10-01)

### Bug Fixes

* refactor widget code, ref leather-io/issues[#349](https://github.com/leather-io/mono/issues/349) ([067d933](https://github.com/leather-io/mono/commit/067d9330886f479beea3f5aa406417ea81426fd0))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.26.0

## [1.38.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.38.0...@leather.io/mobile-v1.38.1) (2024-09-30)

### Bug Fixes

* settings design qa ([812ed74](https://github.com/leather-io/mono/commit/812ed745b475beec87fd0552ba86ea7ed1013da9))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.25.1

## [1.38.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.37.1...@leather.io/mobile-v1.38.0) (2024-09-30)

### Features

* add collectibles widget, ref leather-io/issues[#222](https://github.com/leather-io/mono/issues/222) ([70d4ae2](https://github.com/leather-io/mono/commit/70d4ae256d745771b7c0858020353ad5f3ef6bdf))
* mpc and hardware wallets ([b122675](https://github.com/leather-io/mono/commit/b12267576901dbdff7a47fb80624134faef6a85b))

### Bug Fixes

* update eas pnpm version ([9a3c5a3](https://github.com/leather-io/mono/commit/9a3c5a38607b3c7199af0c817f929a0feca1e235))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.25.0

## [1.37.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.36.1...@leather.io/mobile-v1.37.0) (2024-09-27)

### Features

* settings notifications, closes leather-io/issues[#195](https://github.com/leather-io/mono/issues/195) ([498a1db](https://github.com/leather-io/mono/commit/498a1dbfeb48bf65e2c415b5acb96c91b1f5675c))

### Bug Fixes

* add wallet title ([ef9d109](https://github.com/leather-io/mono/commit/ef9d1096c889630f64f117ccec983870c3356f05))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.13.2
    * @leather.io/constants bumped to 0.12.1
    * @leather.io/crypto bumped to 1.6.2
    * @leather.io/models bumped to 0.17.0
    * @leather.io/rpc bumped to 2.1.10
    * @leather.io/stacks bumped to 1.1.5
    * @leather.io/ui bumped to 1.24.0
    * @leather.io/utils bumped to 0.16.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.13.2

## [1.36.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.36.0...@leather.io/mobile-v1.36.1) (2024-09-25)

### Bug Fixes

* do not show splash animation on dev ([3f569be](https://github.com/leather-io/mono/commit/3f569befa423152fc21a8def0e88977783e4069e))
* **mobile:** handle missing wallets case, leather-io/issues[#338](https://github.com/leather-io/mono/issues/338) ([f601f19](https://github.com/leather-io/mono/commit/f601f194d63b02a3a1a7f8b1c09599d6dd83bdaf))
* no need for an env variable anymore ([75854ac](https://github.com/leather-io/mono/commit/75854ac1ce95e44cf2c6216f43959f301d612376))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.23.1

## [1.36.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.35.0...@leather.io/mobile-v1.36.0) (2024-09-24)

### Features

* settings security, closes leather-io/issues[#304](https://github.com/leather-io/mono/issues/304) ([936fa26](https://github.com/leather-io/mono/commit/936fa2674ad1ae4342ec7aa70290005867816b6b))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.13.1
    * @leather.io/constants bumped to 0.12.0
    * @leather.io/crypto bumped to 1.6.1
    * @leather.io/models bumped to 0.16.0
    * @leather.io/rpc bumped to 2.1.9
    * @leather.io/stacks bumped to 1.1.4
    * @leather.io/ui bumped to 1.23.0
    * @leather.io/utils bumped to 0.16.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.13.1

## [1.35.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.34.1...@leather.io/mobile-v1.35.0) (2024-09-20)

### Features

* add tokens widget, ref leather-io/issues[#221](https://github.com/leather-io/mono/issues/221) ([69e4377](https://github.com/leather-io/mono/commit/69e43770969d549f296c98d24ba3dc58b12b938d))
* **bitcoin:** signer logic ([811c15c](https://github.com/leather-io/mono/commit/811c15cd6d4105b07dd89595f136703fd3defd4d))
* settings account identifier, closes leather-io/issues[#205](https://github.com/leather-io/mono/issues/205) ([711c5a9](https://github.com/leather-io/mono/commit/711c5a96beff24130d82c733ebd8a111861c2efa))

### Bug Fixes

* update btc-signer ([714fff0](https://github.com/leather-io/mono/commit/714fff083a581726feceab291d442997aabc9859))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.13.0
    * @leather.io/constants bumped to 0.11.0
    * @leather.io/crypto bumped to 1.6.0
    * @leather.io/models bumped to 0.15.0
    * @leather.io/rpc bumped to 2.1.8
    * @leather.io/stacks bumped to 1.1.3
    * @leather.io/ui bumped to 1.22.0
    * @leather.io/utils bumped to 0.16.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.13.0

## [1.34.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.34.0...@leather.io/mobile-v1.34.1) (2024-09-17)

### Bug Fixes

* redux persist config ([45521c5](https://github.com/leather-io/mono/commit/45521c5a95efac22339d84892370172e1d7a2aef))

## [1.34.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.33.0...@leather.io/mobile-v1.34.0) (2024-09-17)

### Features

* settings bitcoin unit, closes leather-io/issues[#201](https://github.com/leather-io/mono/issues/201) ([bfe44f9](https://github.com/leather-io/mono/commit/bfe44f92ed31e342a69b63a3d20a7ef07fb5cb75))
* settings conversion unit, closes leather-io/issues[#200](https://github.com/leather-io/mono/issues/200) ([676683a](https://github.com/leather-io/mono/commit/676683a1a074f5ff2bd4b4f656ffb7c9c50d8a3f))
* simulator dev client ([3123d00](https://github.com/leather-io/mono/commit/3123d0087125551637516297769c205ca776a269))

### Bug Fixes

* update mnemomic secondary action buttons, ref leather-io/issues[#318](https://github.com/leather-io/mono/issues/318) ([cee040a](https://github.com/leather-io/mono/commit/cee040ac05231fbc316f75fa123fde84ebe8c98a))
* use margin on scrollview to allow elements reach edge, closes leather-io/issues[#322](https://github.com/leather-io/mono/issues/322) ([842cc93](https://github.com/leather-io/mono/commit/842cc93d2b191f1e2e519f842588acacaa59286a))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.12.2
    * @leather.io/constants bumped to 0.10.0
    * @leather.io/crypto bumped to 1.5.2
    * @leather.io/models bumped to 0.14.0
    * @leather.io/rpc bumped to 2.1.7
    * @leather.io/stacks bumped to 1.1.2
    * @leather.io/ui bumped to 1.21.1
    * @leather.io/utils bumped to 0.15.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.12.2

## [1.33.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.32.0...@leather.io/mobile-v1.33.0) (2024-09-13)

### Features

* accounts widget ref leather-io/issues[#136](https://github.com/leather-io/mono/issues/136) ([5dec39c](https://github.com/leather-io/mono/commit/5dec39c84bd2764da2a5b6f71e57963a5f9b68f0))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.21.0

## [1.32.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.31.1...@leather.io/mobile-v1.32.0) (2024-09-12)

### Features

* refactor ModalHeader to SheetHeader, ref leather-io/issues[#230](https://github.com/leather-io/mono/issues/230) ([8fe9880](https://github.com/leather-io/mono/commit/8fe988006ef7c6b1b7de49b13b653ed82d1012a4))

### Bug Fixes

* update icons and add terminal, ref leather-io/issues[#316](https://github.com/leather-io/mono/issues/316) ([7e5c901](https://github.com/leather-io/mono/commit/7e5c9015628ec32260637670d6a62a0c74650d0d))
* update secret key copy, ref leather-io/issues[#318](https://github.com/leather-io/mono/issues/318) ([8305fc3](https://github.com/leather-io/mono/commit/8305fc3c7416c6ef634ad500c79612473a5b7c91))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.20.0

## [1.31.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.31.0...@leather.io/mobile-v1.31.1) (2024-09-09)

### Bug Fixes

* fix issue with translations leather-io/issues[#136](https://github.com/leather-io/mono/issues/136) ([b102b2a](https://github.com/leather-io/mono/commit/b102b2adb8ffe41f77906fa3577116896f2f8739))

## [1.31.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.30.0...@leather.io/mobile-v1.31.0) (2024-09-09)

### Features

* add avatar selector ([29c1467](https://github.com/leather-io/mono/commit/29c14678293b7188c33624dc5b9c935945c75206))
* radio button and theme modal, leather-io/extension[#302](https://github.com/leather-io/mono/issues/302) and leather-io/extension[#209](https://github.com/leather-io/mono/issues/209) ([08cab29](https://github.com/leather-io/mono/commit/08cab29ece4638ae4c13682ecf4dbc570aef7dbc))
* settings network, closes leather-io/extension[#196](https://github.com/leather-io/mono/issues/196) ([d63e2d1](https://github.com/leather-io/mono/commit/d63e2d1e1c6f5a42ac31313dc69d03238f75631f))

### Bug Fixes

* regenerate lingui files ([150fe39](https://github.com/leather-io/mono/commit/150fe39f632b6eaa4bacf97010ef29209527b0be))
* update mnemonic key view ([dd0a808](https://github.com/leather-io/mono/commit/dd0a808a6d6bcb8d3cc31a06a4c96c419fb335d7))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.12.1
    * @leather.io/crypto bumped to 1.5.1
    * @leather.io/stacks bumped to 1.1.1
    * @leather.io/ui bumped to 1.19.0
    * @leather.io/utils bumped to 0.14.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.12.1

## [1.30.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.29.1...@leather.io/mobile-v1.30.0) (2024-09-06)

### Features

* add Sheet component and migrate Modal, ref leather-io/issues[#228](https://github.com/leather-io/mono/issues/228) ([59e9dbe](https://github.com/leather-io/mono/commit/59e9dbe1a72044842464d199f36eb79903a30d17))
* shared stacks signing logic ([7041146](https://github.com/leather-io/mono/commit/7041146cd3c599b1e1f8ae6fc64dfa7e2d22399a))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.12.0
    * @leather.io/crypto bumped to 1.5.0
    * @leather.io/stacks bumped to 1.1.0
    * @leather.io/ui bumped to 1.18.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.12.0

## [1.29.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.28.0...@leather.io/mobile-v1.29.0) (2024-09-03)

### Features

* account-selector ([2ac0837](https://github.com/leather-io/mono/commit/2ac08370dc056e2b66e2e22b24ea73c94c772f6c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.17.1

## [1.28.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.27.0...@leather.io/mobile-v1.28.0) (2024-09-02)

### Features

* add button to native library, closes leather-io/issues[#289](https://github.com/leather-io/mono/issues/289) ([c06c7de](https://github.com/leather-io/mono/commit/c06c7dee893137bed6de9eb7c84504720a730408))
* settings screen ([1ba517d](https://github.com/leather-io/mono/commit/1ba517d0ee828686d7454b91fc23d72fbb17bc96))
* switch cell ([62cb7d2](https://github.com/leather-io/mono/commit/62cb7d2874df16ae9d42606ef9228be1cfed5e23))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.17.0

## [1.27.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.26.0...@leather.io/mobile-v1.27.0) (2024-08-30)

### Features

* add native cell component to UI library ([e3e61bb](https://github.com/leather-io/mono/commit/e3e61bbabad7fb5621353b684acfb9e4c0301d92))

### Bug Fixes

* add link to update button, ref leather-io/issues[#289](https://github.com/leather-io/mono/issues/289) ([c6aa874](https://github.com/leather-io/mono/commit/c6aa8748a61cb90b370680b052ad97207ffe8f42))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.16.0

## [1.26.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.25.3...@leather.io/mobile-v1.26.0) (2024-08-28)

### Features

* wallet settings screens ([c10b0e5](https://github.com/leather-io/mono/commit/c10b0e50b3e0fdfe4da68d5127025af9977db33a))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.15.0

## [1.25.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.24.1...@leather.io/mobile-v1.25.0) (2024-08-23)

### Features

* web svg icons ([2bc1989](https://github.com/leather-io/mono/commit/2bc1989c2f46e09c61740136c41b9baf48c49def))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.11.2
    * @leather.io/crypto bumped to 1.4.2
    * @leather.io/models bumped to 0.13.0
    * @leather.io/rpc bumped to 2.1.6
    * @leather.io/stacks bumped to 1.0.2
    * @leather.io/tokens bumped to 0.9.0
    * @leather.io/ui bumped to 1.14.0
    * @leather.io/utils bumped to 0.13.2
  * devDependencies
    * @leather.io/bitcoin bumped to 0.11.2

## [1.24.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.24.0...@leather.io/mobile-v1.24.1) (2024-08-21)

### Bug Fixes

* address design qa issues ([6adcfeb](https://github.com/leather-io/mono/commit/6adcfeb2793a04059965a6d1c58bbcd6a2786d94))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.13.1

## [1.24.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.23.1...@leather.io/mobile-v1.24.0) (2024-08-21)

### Features

* mobile ui svg icons ([126f912](https://github.com/leather-io/mono/commit/126f91283ac8a9b0c2aa15d9dc4d91681b6e7376))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.11.1
    * @leather.io/constants bumped to 0.9.1
    * @leather.io/crypto bumped to 1.4.1
    * @leather.io/models bumped to 0.12.1
    * @leather.io/rpc bumped to 2.1.5
    * @leather.io/stacks bumped to 1.0.1
    * @leather.io/tokens bumped to 0.8.1
    * @leather.io/ui bumped to 1.13.0
    * @leather.io/utils bumped to 0.13.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.11.1
    * @leather.io/eslint-config bumped to 0.7.0

## [1.23.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.22.0...@leather.io/mobile-v1.23.0) (2024-08-15)

### Features

* upgrade pkgs ([c091981](https://github.com/leather-io/mono/commit/c09198150ed429989d920d6350ad43d0ff4cfe5c))

### Bug Fixes

* husky for commitlint only ([ce93a4b](https://github.com/leather-io/mono/commit/ce93a4bc95fbb5128288558ffbeebfccfded38ef))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.11.0
    * @leather.io/constants bumped to 0.9.0
    * @leather.io/crypto bumped to 1.4.0
    * @leather.io/models bumped to 0.12.0
    * @leather.io/rpc bumped to 2.1.4
    * @leather.io/tokens bumped to 0.8.0
    * @leather.io/ui bumped to 1.12.0
    * @leather.io/utils bumped to 0.13.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.11.0
    * @leather.io/prettier-config bumped to 0.6.0

## [1.22.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.21.0...@leather.io/mobile-v1.22.0) (2024-08-14)

### Features

* add lingui eslint and localize strings ([98af657](https://github.com/leather-io/mono/commit/98af657a7b05f40c5685bf29bad711437b9e5bcc))
* add lottie animation ([5c42c51](https://github.com/leather-io/mono/commit/5c42c5174ed5595264b43e70dc45974d7858ceb9))
* implement bip39 passphrase ([84d72f7](https://github.com/leather-io/mono/commit/84d72f772f583b2b4985d02ed67dcbc689de90be))
* keep user's wallet security level decision ([6147001](https://github.com/leather-io/mono/commit/6147001dc8cb21ffd1979f7db12f6ef4c14b8e34))
* keep user's wallet security level decision ([f86d08d](https://github.com/leather-io/mono/commit/f86d08dcef7dbc3a02ffe99f3b75c6876d9b7b4a))
* **mobile:** use dark mode ([087739b](https://github.com/leather-io/mono/commit/087739b1f6139215a1ed5aa1cca27d9df8a47a40))
* notify on existing wallet ([b808813](https://github.com/leather-io/mono/commit/b80881307f8d4eb33014d61a4b5927edf5248a0d))

### Bug Fixes

* display active developer console functionality first ([925f20b](https://github.com/leather-io/mono/commit/925f20b744ca967574340163eccecb2c23208881))
* header should be under bottom sheet overlay ([c090fbb](https://github.com/leather-io/mono/commit/c090fbb007d7fe5410be89f90f37da7bdbeee26b))
* **mobile:** stacks account grouping, closes leather-io/issues[#246](https://github.com/leather-io/mono/issues/246) ([ca70903](https://github.com/leather-io/mono/commit/ca70903e39c56e610f4bf1643038266b7f84d3ec))
* update create wallet styles ([c096241](https://github.com/leather-io/mono/commit/c096241c87f3ba179fe3b4f435b35dfa03d757e9))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.10.4
    * @leather.io/constants bumped to 0.8.3
    * @leather.io/crypto bumped to 1.3.1
    * @leather.io/models bumped to 0.11.1
    * @leather.io/rpc bumped to 2.1.3
    * @leather.io/tokens bumped to 0.7.1
    * @leather.io/ui bumped to 1.11.0
    * @leather.io/utils bumped to 0.12.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.10.4

## [1.21.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.20.0...@leather.io/mobile-v1.21.0) (2024-08-08)

### Features

* **stacks:** key generation ([df20f5a](https://github.com/leather-io/mono/commit/df20f5ac4b9453821a2b3c3b48307f97fab496fe))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.10.3
    * @leather.io/crypto bumped to 1.3.0
    * @leather.io/ui bumped to 1.10.1
    * @leather.io/utils bumped to 0.12.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.10.3

## [1.20.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.19.0...@leather.io/mobile-v1.20.0) (2024-08-07)

### Features

* add wallet functionality ([22328de](https://github.com/leather-io/mono/commit/22328de6810867b6cf3d57570357eb5ed1266ebf))
* restore wallet ([544f7e5](https://github.com/leather-io/mono/commit/544f7e59bb7c75c0581105bf1ad2bd60000836e6))
* settings page ([378c64b](https://github.com/leather-io/mono/commit/378c64b6e1b1e3fbc8f3d1330317f340ef01ab05))

### Bug Fixes

* add action bar to home screen ([b5a1ccf](https://github.com/leather-io/mono/commit/b5a1ccfb2c635971ac6b29ee27d287c75372d775))
* delete test scheme ([93220f1](https://github.com/leather-io/mono/commit/93220f1bbf64a2e689aaeddddc9b7fc59e01cc5a))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.10.2
    * @leather.io/crypto bumped to 1.2.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.10.2

## [1.19.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.18.0...@leather.io/mobile-v1.19.0) (2024-08-05)

### Features

* add crowdin integration ([cd9af15](https://github.com/leather-io/mono/commit/cd9af151dcdf408a0e8fdb1525fe11f4d2936db7))
* faceid for secure store ([f20a6a1](https://github.com/leather-io/mono/commit/f20a6a125c05b0b79395c0d849747af0e37ee72f))

## [1.18.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.17.1...@leather.io/mobile-v1.18.0) (2024-08-04)

### Features

* push notifications ([ecbad95](https://github.com/leather-io/mono/commit/ecbad95afd58ee8565be7ceb04d58057148a459b))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.10.0

## [1.17.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.16.0...@leather.io/mobile-v1.17.0) (2024-07-31)

### Features

* link to Add Wallet if no wallets created, ref leather-wallet/issues[#176](https://github.com/leather-io/mono/issues/176) ([177bdbd](https://github.com/leather-io/mono/commit/177bdbdd7272df8c2828cfefe1434a7bbcce4f01))
* security screen + toast + simple headers + localization ([eb84b45](https://github.com/leather-io/mono/commit/eb84b4501acd95e208b558b50c224a21ceeaf9f1))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.10.1
    * @leather.io/crypto bumped to 1.1.1
    * @leather.io/models bumped to 0.11.0
    * @leather.io/rpc bumped to 2.1.2
    * @leather.io/ui bumped to 1.9.1
    * @leather.io/utils bumped to 0.11.1
  * devDependencies
    * @leather.io/bitcoin bumped to 0.10.1

## [1.16.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.15.4...@leather.io/mobile-v1.16.0) (2024-07-29)

### Features

* add create wallet drawer ([05360b4](https://github.com/leather-io/mono/commit/05360b45625e460d465f461b283298de927cdd21))
* create new wallet ([fe4a2f2](https://github.com/leather-io/mono/commit/fe4a2f2a7a337443b6562a2430109329b4a45ed1))
* **mobile:** keychain store ([0ec895c](https://github.com/leather-io/mono/commit/0ec895ca94480d8fc35882caaef8e05eb5620c61))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.10.0
    * @leather.io/crypto bumped to 1.1.0
    * @leather.io/rpc bumped to 2.1.1
    * @leather.io/ui bumped to 1.9.0
    * @leather.io/utils bumped to 0.11.0
  * devDependencies
    * @leather.io/bitcoin bumped to 0.10.0

## [1.15.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.14.0...@leather.io/mobile-v1.15.0) (2024-07-22)

### Features

* add home and devtool screens ([83a8fba](https://github.com/leather-io/mono/commit/83a8fba1de88aec576ec9174ab2c07279e4877a6))

### Bug Fixes

* add encryption compliance to info.plist ([c6155a1](https://github.com/leather-io/mono/commit/c6155a1017f7a9a5e2b5171c909d1fa9266e9d5a))
* export default route on developer console ([bdf4206](https://github.com/leather-io/mono/commit/bdf4206782a81e1391b63d797b7a2f1296d239d7))

## [1.14.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.13.1...@leather.io/mobile-v1.14.0) (2024-07-19)

### Features

* build eas on release ([3e3a8c7](https://github.com/leather-io/mono/commit/3e3a8c74fe11a48c59bf5f3f3c98b8943aeb782c))

### Bug Fixes

* blur tint bug ([d829cdc](https://github.com/leather-io/mono/commit/d829cdce5bb9891682e8179688ab1149a9d19527))

## [1.13.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.12.0...@leather.io/mobile-v1.13.0) (2024-07-18)

### Features

* **mobile:** add base key generation ([2e96346](https://github.com/leather-io/mono/commit/2e9634644b459b3917ef353579ca0e476b87096d))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/bitcoin bumped to 0.9.0
    * @leather.io/constants bumped to 0.8.2
    * @leather.io/rpc bumped to 2.0.2
    * @leather.io/tokens bumped to 0.6.2
    * @leather.io/ui bumped to 1.6.4
  * devDependencies
    * @leather.io/bitcoin bumped to 0.9.0

## [1.12.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.11.3...@leather.io/mobile-v1.12.0) (2024-07-17)

### Features

* browser get addresses ([472e3be](https://github.com/leather-io/mono/commit/472e3bec755e1c02efa09b14f0f1e41eaf5f85e2))

## [1.11.3](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.11.2...@leather.io/mobile-v1.11.3) (2024-07-16)

### Bug Fixes

* **mobile:** missing readable-stream resolution, closes leather-io/issues[#164](https://github.com/leather-io/mono/issues/164) ([5b2b6e7](https://github.com/leather-io/mono/commit/5b2b6e7a576e127e4d0fb662f68c6eea73df426e))

## [1.11.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.10.1...@leather.io/mobile-v1.11.0) (2024-07-08)

### Features

* browser empty state ([28ba242](https://github.com/leather-io/mono/commit/28ba24281b0b5b0bd80d69dc0a8c3286bab36b14))
* implement basic browser ([bf7b422](https://github.com/leather-io/mono/commit/bf7b42266d8530316719ab87e92c98e4256d6934))

### Bug Fixes

* **mobile:** metro bundling issue, closes leather-io/issues[#105](https://github.com/leather-io/mono/issues/105) ([1089b5e](https://github.com/leather-io/mono/commit/1089b5eacb5f26d5bae3fbf6b68b5f9cb0f7bd1f))
* polyfill crypto, resolve @nobel/hashes correctly, closes leather-io/issues[#134](https://github.com/leather-io/mono/issues/134) ([25930f3](https://github.com/leather-io/mono/commit/25930f35fc1c371b72a112eeb0e97738684aae6c))
* resolve @noble/hashes/crypto with a regular resolver instead of symlink ([25930f3](https://github.com/leather-io/mono/commit/25930f35fc1c371b72a112eeb0e97738684aae6c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/crypto bumped to 1.0.3

## [1.10.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.9.0...@leather.io/mobile-v1.10.0) (2024-07-02)

### Features

* add bottom sheet modal ([c7b953b](https://github.com/leather-io/mono/commit/c7b953b38319ddc2194670b60f470c3233d01d92))
* add header tabs ([6cddfd4](https://github.com/leather-io/mono/commit/6cddfd4bfb739b9678e4442fc0de4401f3105e88))

## [1.9.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.8.1...@leather.io/mobile-v1.9.0) (2024-07-02)

### Features

* add mobile action bar, header, flat list ([ae5e88b](https://github.com/leather-io/mono/commit/ae5e88b430a458adbddb41a784236c71466e483e))
* implement animated action bar ([4e9d084](https://github.com/leather-io/mono/commit/4e9d084c5a7ea02a0d7e22a8c72db1a9403c3478))
* **mobile:** add scaffold home route ([b9f14dc](https://github.com/leather-io/mono/commit/b9f14dcb7317b700cd17b10e72f4907407f7adf9))
* **mobile:** handle initial route, closes leather-wallet/issues[#60](https://github.com/leather-io/mono/issues/60) ([5c249f6](https://github.com/leather-io/mono/commit/5c249f6589d61099817fa337ca0f9172d48ef180))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.6.0

## [1.8.1](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.8.0...@leather.io/mobile-v1.8.1) (2024-06-26)

### Bug Fixes

* add scripts ([9967136](https://github.com/leather-io/mono/commit/99671360233b4a25601b21962a87101c4645b98c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/ui bumped to 1.5.1

## [1.8.0](https://github.com/leather-io/mono/compare/@leather.io/mobile-v1.7.4...@leather.io/mobile-v1.8.0) (2024-06-21)

### Features

* add buffer polyfill ([0c317e1](https://github.com/leather-io/mono/commit/0c317e1b861de40f5cbf2ca634e58e7172f33ed5))
* add react native storybook ([256bdec](https://github.com/leather-io/mono/commit/256bdec0979721b564a671d2bfedb9d3717da4b4))
* add turborepo + watch dev mode ([d415d79](https://github.com/leather-io/mono/commit/d415d79394488c0cb74765d367b3af8db1d24772))
* add web and mobile design system with storybook ([0769902](https://github.com/leather-io/mono/commit/076990210312448d583905ac78448ff5068c1f1e))
* bootstrap release-please ([76b995a](https://github.com/leather-io/mono/commit/76b995a37ecfda0aa006b90ab21cadc57dae8e80))
* implement i18n with lingui ([bb805cb](https://github.com/leather-io/mono/commit/bb805cb3135323871e46f86a80d182fe710fa0f3))
* implement wishlist app ([41a004d](https://github.com/leather-io/mono/commit/41a004dac66992de095bf2bfb09ffc2d732cc641))
* mobile store ([7f21492](https://github.com/leather-io/mono/commit/7f2149216d3561c9e39036528937f9816b90218a))
* move basic bitcoin queries from extension ([7ce5efe](https://github.com/leather-io/mono/commit/7ce5efe5e7383f2245ff3ec90ac429ba898a1410))
* reset to pnpm workspaces ([fa7de49](https://github.com/leather-io/mono/commit/fa7de49928ee099419db9ff3e91c7dc7b15a4ffa))
* run expo prebuild, install detox, jest, expo config for detox ([4921410](https://github.com/leather-io/mono/commit/4921410ef6f3c350210c5fbdbac3e0fbf85ef51a))
* update expo to v51 ([f39f98d](https://github.com/leather-io/mono/commit/f39f98dfb03d6ce56a2ce31385b9bdc8de17915e))
* update icon and bundle identifier ([f1d104a](https://github.com/leather-io/mono/commit/f1d104a8ea1b6326483725077ae9179ab8f9a866))

### Bug Fixes

* [@leather-wallet](https://github.com/leather-wallet) sorting in prettier ([a44b063](https://github.com/leather-io/mono/commit/a44b0631b745c0ca4abe4d36eb5dfc34a33afce8))
* make expo work by making babel and metro files cjs ([0e0982d](https://github.com/leather-io/mono/commit/0e0982d4d795a3a099a9c4622f16c822f2ac0ed9))
* metro config tsconfig paths resolution ([36946fd](https://github.com/leather-io/mono/commit/36946fdeaabf9e64246b53d579d56c6c444befe1))
* pas de français pour l'instant ([6b09576](https://github.com/leather-io/mono/commit/6b0957621d8394a3fc3d0a91b0ef38a63f0ab7e3))
* precommit hooks. Use pnpm filtering instead of lint-staged ([23df54a](https://github.com/leather-io/mono/commit/23df54a5a790c82ba83b9cc5f3e9b4ab8bc1451b))
* rename Button.tsx to button.tsx ([1b7d06f](https://github.com/leather-io/mono/commit/1b7d06f1a89590af99d30320d07390f45e72187c))
* syncpack ([8dcee26](https://github.com/leather-io/mono/commit/8dcee260c8cb7b81028ff8ae70341f88db5d256e))
* **tokens:** bundle pkg ([75c05e1](https://github.com/leather-io/mono/commit/75c05e1a7ebc4e8fa93254f3cb7e73ba760f76bb))
* update babel and metro files references ([c40189b](https://github.com/leather-io/mono/commit/c40189bc9d2cff1e33a06ce0d04ad3f5c710e68b))
* update mobile styles ([8a44bdc](https://github.com/leather-io/mono/commit/8a44bdc760de318be6b5f045683292cd33538e01))
* use cjs file ([1c13a6e](https://github.com/leather-io/mono/commit/1c13a6e161e5f646f674e49c9d102ab0708bd939))
* use core tsconfig package, not root ([b4238d8](https://github.com/leather-io/mono/commit/b4238d8686b4cce7d34af414a36e0e702a20386c))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/constants bumped to 0.8.0
    * @leather.io/tokens bumped to 0.6.0
    * @leather.io/ui bumped to 1.5.0
  * devDependencies
    * @leather.io/eslint-config bumped to 0.6.0

## [1.7.0](https://github.com/leather-io/mono/compare/mobile-v1.6.0...mobile-v1.7.0) (2024-06-12)

### Features

* add buffer polyfill ([0c317e1](https://github.com/leather-io/mono/commit/0c317e1b861de40f5cbf2ca634e58e7172f33ed5))

## [1.6.0](https://github.com/leather-io/mono/compare/mobile-v1.5.4...mobile-v1.6.0) (2024-06-11)

### Features

* implement i18n with lingui ([bb805cb](https://github.com/leather-io/mono/commit/bb805cb3135323871e46f86a80d182fe710fa0f3))

### Bug Fixes

* pas de français pour l'instant ([6b09576](https://github.com/leather-io/mono/commit/6b0957621d8394a3fc3d0a91b0ef38a63f0ab7e3))
* use cjs file ([1c13a6e](https://github.com/leather-io/mono/commit/1c13a6e161e5f646f674e49c9d102ab0708bd939))

## [1.5.0](https://github.com/leather-io/mono/compare/mobile-v1.4.1...mobile-v1.5.0) (2024-06-05)

### Features

* run expo prebuild, install detox, jest, expo config for detox ([4921410](https://github.com/leather-io/mono/commit/4921410ef6f3c350210c5fbdbac3e0fbf85ef51a))

### Bug Fixes

* [@leather.io](https://github.com/leather-io) sorting in prettier ([a44b063](https://github.com/leather-io/mono/commit/a44b0631b745c0ca4abe4d36eb5dfc34a33afce8))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/constants bumped to 0.6.2
    * @leather.io/tokens bumped to 0.5.1
    * @leather.io/ui bumped to 1.3.2

## [1.4.0](https://github.com/leather-io/mono/compare/mobile-v1.3.3...mobile-v1.4.0) (2024-05-30)

### Features

* update expo to v51 ([f39f98d](https://github.com/leather-io/mono/commit/f39f98dfb03d6ce56a2ce31385b9bdc8de17915e))

### Bug Fixes

* syncpack ([8dcee26](https://github.com/leather-io/mono/commit/8dcee260c8cb7b81028ff8ae70341f88db5d256e))

### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @leather.io/tokens bumped to 0.5.0
    * @leather.io/ui bumped to 1.3.0

## [1.3.0](https://github.com/leather-io/mono/compare/mobile-v1.2.0...mobile-v1.3.0) (2024-05-07)

### Features

* mobile store ([7f21492](https://github.com/leather-io/mono/commit/7f2149216d3561c9e39036528937f9816b90218a))

### Bug Fixes

* update mobile styles ([8a44bdc](https://github.com/leather-io/mono/commit/8a44bdc760de318be6b5f045683292cd33538e01))

## [1.2.0](https://github.com/leather-io/mono/compare/mobile-v1.1.1...mobile-v1.2.0) (2024-04-23)

### Features

* add react native storybook ([256bdec](https://github.com/leather-io/mono/commit/256bdec0979721b564a671d2bfedb9d3717da4b4))
* add turborepo + watch dev mode ([d415d79](https://github.com/leather-io/mono/commit/d415d79394488c0cb74765d367b3af8db1d24772))
* add web and mobile design system with storybook ([0769902](https://github.com/leather-io/mono/commit/076990210312448d583905ac78448ff5068c1f1e))
* bootstrap release-please ([76b995a](https://github.com/leather-io/mono/commit/76b995a37ecfda0aa006b90ab21cadc57dae8e80))
* implement wishlist app ([41a004d](https://github.com/leather-io/mono/commit/41a004dac66992de095bf2bfb09ffc2d732cc641))
* move basic bitcoin queries from extension ([7ce5efe](https://github.com/leather-io/mono/commit/7ce5efe5e7383f2245ff3ec90ac429ba898a1410))
* reset to pnpm workspaces ([fa7de49](https://github.com/leather-io/mono/commit/fa7de49928ee099419db9ff3e91c7dc7b15a4ffa))
* update icon and bundle identifier ([f1d104a](https://github.com/leather-io/mono/commit/f1d104a8ea1b6326483725077ae9179ab8f9a866))

### Bug Fixes

* make expo work by making babel and metro files cjs ([0e0982d](https://github.com/leather-io/mono/commit/0e0982d4d795a3a099a9c4622f16c822f2ac0ed9))
* metro config tsconfig paths resolution ([36946fd](https://github.com/leather-io/mono/commit/36946fdeaabf9e64246b53d579d56c6c444befe1))
* precommit hooks. Use pnpm filtering instead of lint-staged ([23df54a](https://github.com/leather-io/mono/commit/23df54a5a790c82ba83b9cc5f3e9b4ab8bc1451b))
* rename Button.tsx to button.tsx ([1b7d06f](https://github.com/leather-io/mono/commit/1b7d06f1a89590af99d30320d07390f45e72187c))
* **tokens:** bundle pkg ([75c05e1](https://github.com/leather-io/mono/commit/75c05e1a7ebc4e8fa93254f3cb7e73ba760f76bb))
* update babel and metro files references ([c40189b](https://github.com/leather-io/mono/commit/c40189bc9d2cff1e33a06ce0d04ad3f5c710e68b))
* use core tsconfig package, not root ([b4238d8](https://github.com/leather-io/mono/commit/b4238d8686b4cce7d34af414a36e0e702a20386c))

## [1.1.1](https://github.com/leather-io/mono/compare/mobile-v1.1.0...mobile-v1.1.1) (2024-04-23)

### Bug Fixes

* try out change in mobile for release please ([f659fb5](https://github.com/leather-io/mono/commit/f659fb55fad0be76b108b92eeeb8b04d5074bcd4))

## [1.1.0](https://github.com/leather-io/mono/compare/mobile-v1.0.0...mobile-v1.1.0) (2024-04-23)

### Features

* add react native storybook ([256bdec](https://github.com/leather-io/mono/commit/256bdec0979721b564a671d2bfedb9d3717da4b4))
* add turborepo + watch dev mode ([d415d79](https://github.com/leather-io/mono/commit/d415d79394488c0cb74765d367b3af8db1d24772))
* add web and mobile design system with storybook ([0769902](https://github.com/leather-io/mono/commit/076990210312448d583905ac78448ff5068c1f1e))
* implement wishlist app ([41a004d](https://github.com/leather-io/mono/commit/41a004dac66992de095bf2bfb09ffc2d732cc641))
* move basic bitcoin queries from extension ([7ce5efe](https://github.com/leather-io/mono/commit/7ce5efe5e7383f2245ff3ec90ac429ba898a1410))
* reset to pnpm workspaces ([fa7de49](https://github.com/leather-io/mono/commit/fa7de49928ee099419db9ff3e91c7dc7b15a4ffa))
* update icon and bundle identifier ([f1d104a](https://github.com/leather-io/mono/commit/f1d104a8ea1b6326483725077ae9179ab8f9a866))

### Bug Fixes

* make expo work by making babel and metro files cjs ([0e0982d](https://github.com/leather-io/mono/commit/0e0982d4d795a3a099a9c4622f16c822f2ac0ed9))
* metro config tsconfig paths resolution ([36946fd](https://github.com/leather-io/mono/commit/36946fdeaabf9e64246b53d579d56c6c444befe1))
* precommit hooks. Use pnpm filtering instead of lint-staged ([23df54a](https://github.com/leather-io/mono/commit/23df54a5a790c82ba83b9cc5f3e9b4ab8bc1451b))
* rename Button.tsx to button.tsx ([1b7d06f](https://github.com/leather-io/mono/commit/1b7d06f1a89590af99d30320d07390f45e72187c))
* **tokens:** bundle pkg ([75c05e1](https://github.com/leather-io/mono/commit/75c05e1a7ebc4e8fa93254f3cb7e73ba760f76bb))
* update babel and metro files references ([c40189b](https://github.com/leather-io/mono/commit/c40189bc9d2cff1e33a06ce0d04ad3f5c710e68b))
* use core tsconfig package, not root ([b4238d8](https://github.com/leather-io/mono/commit/b4238d8686b4cce7d34af414a36e0e702a20386c))
