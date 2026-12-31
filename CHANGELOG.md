# Changelog

## [1.12.1](https://github.com/tehuel/siloggers/compare/v1.12.0...v1.12.1) (2026-12-31)


### Bug Fixes

* **core:** use location.replace when redirecting expired sessions to login ([#74](https://github.com/tehuel/siloggers/issues/74)) ([f2faf3a](https://github.com/tehuel/siloggers/commit/f2faf3a029741fd59946dafb4ade8ea5d07afab2))

## [1.12.0](https://github.com/tehuel/siloggers/compare/v1.11.0...v1.12.0) (2026-12-31)


### Features

* consolidate public routes under /public and fix PWA icons ([#72](https://github.com/tehuel/siloggers/issues/72)) ([ff56195](https://github.com/tehuel/siloggers/commit/ff56195909737569c72b740fdf72fb9bbab69fb9))

## [1.11.0](https://github.com/tehuel/siloggers/compare/v1.10.1...v1.11.0) (2026-12-30)


### Features

* add time frame filtering and summaries to detail pages ([#59](https://github.com/tehuel/siloggers/issues/59)) ([4c99963](https://github.com/tehuel/siloggers/commit/4c999636ab9c9e8d86db0aa44073d6ec57797d00))
* **core:** add action props to EmptyState and adopt across apps ([#65](https://github.com/tehuel/siloggers/issues/65)) ([0182544](https://github.com/tehuel/siloggers/commit/0182544961d8ae99a27064e5845d6d3b9d773ac1))
* **core:** add startAppServer helper for standalone app entrypoints ([#67](https://github.com/tehuel/siloggers/issues/67)) ([a13c3ac](https://github.com/tehuel/siloggers/commit/a13c3acf814b8440a802b0c0a580c9b16aa8e25c))
* **core:** extract shared base.css for layout and page transitions ([#66](https://github.com/tehuel/siloggers/issues/66)) ([b164dc5](https://github.com/tehuel/siloggers/commit/b164dc5e9c60529e00dd0aa50aed70d23ac68673))
* link version number to repository in settings footer ([#53](https://github.com/tehuel/siloggers/issues/53)) ([899fa3e](https://github.com/tehuel/siloggers/commit/899fa3eda496b2010b84b27167b93c479af7bf41))
* **sicarlog:** add vehicle maintenance reminders ([#57](https://github.com/tehuel/siloggers/issues/57)) ([0fed20a](https://github.com/tehuel/siloggers/commit/0fed20a0d2418b51b2de8ed669dab43b18b8e570))


### Bug Fixes

* **sicarlog:** show empty state instead of redirecting when no vehicles exist ([#61](https://github.com/tehuel/siloggers/issues/61)) ([96ee85c](https://github.com/tehuel/siloggers/commit/96ee85ccbde612e7eeed01bf1726a5d01dabdab3))
* **sidaylog:** wait for initial sync before showing empty dashboard state ([#63](https://github.com/tehuel/siloggers/issues/63)) ([fe8cc51](https://github.com/tehuel/siloggers/commit/fe8cc514f8fd75edbed257f807e3e03d5edb3c12))
* **test:** match SettingsPage version link markup introduced in [#53](https://github.com/tehuel/siloggers/issues/53) ([#56](https://github.com/tehuel/siloggers/issues/56)) ([9a7c0ef](https://github.com/tehuel/siloggers/commit/9a7c0efe3cc32bab6fe2c8f7e64a61a4f9afc986))

## [1.10.1](https://github.com/tehuel/siloggers/compare/v1.10.0...v1.10.1) (2026-12-10)


### Bug Fixes

* avoid bun build --compile failure on runtime /manifest.json link ([#51](https://github.com/tehuel/siloggers/issues/51)) ([11c7817](https://github.com/tehuel/siloggers/commit/11c7817428e71c39cebfa6fcbc05b83b0be7debe))

## [1.10.0](https://github.com/tehuel/siloggers/compare/v1.9.0...v1.10.0) (2026-12-10)


### Features

* allow configuring app display name via APP_NAME ([#49](https://github.com/tehuel/siloggers/issues/49)) ([8d81e14](https://github.com/tehuel/siloggers/commit/8d81e1475eeccfb89b63409961ab7202f58bb6e1))

## [1.9.0](https://github.com/tehuel/siloggers/compare/v1.8.1...v1.9.0) (2026-12-10)


### Features

* avoid Docker stop timeout on shutdown ([#47](https://github.com/tehuel/siloggers/issues/47)) ([2b2f49e](https://github.com/tehuel/siloggers/commit/2b2f49eed834cbf4718f8058d116e04d0a3f0a4b))

## [1.8.1](https://github.com/tehuel/siloggers/compare/v1.8.0...v1.8.1) (2026-12-10)


### Bug Fixes

* **core:** redirect to login when auth proxy expires session ([#44](https://github.com/tehuel/siloggers/issues/44)) ([4a51dcb](https://github.com/tehuel/siloggers/commit/4a51dcb0b5aba2801da53d684b1fc34cdf754db7))

## [1.8.0](https://github.com/tehuel/siloggers/compare/v1.7.0...v1.8.0) (2026-12-08)


### Features

* add language selection (English default, Spanish option) ([#40](https://github.com/tehuel/siloggers/issues/40)) ([0248e97](https://github.com/tehuel/siloggers/commit/0248e97ecd0626f2d770f1b9b493b1e66b93625d))
* share tracks and vehicles between users and unify shared UI ([#42](https://github.com/tehuel/siloggers/issues/42)) ([a6e8d9a](https://github.com/tehuel/siloggers/commit/a6e8d9a31c6474dac357fc9b52c84256061d73d5))
* **sidaylog:** add minimalist coordinate axes to track charts ([#41](https://github.com/tehuel/siloggers/issues/41)) ([0856af9](https://github.com/tehuel/siloggers/commit/0856af95eea0b7af5669551a28e91fb9b8469af0))

## [1.7.0](https://github.com/tehuel/siloggers/compare/v1.6.0...v1.7.0) (2026-12-05)


### Features

* **ui:** compact webhook and public link rows into single-line actions ([#39](https://github.com/tehuel/siloggers/issues/39)) ([96849da](https://github.com/tehuel/siloggers/commit/96849da850f93c4c35e5e0ddbbd30665960562bb))


### Bug Fixes

* **sidaylog:** improve track detail actions on mobile and simplify integrations copy ([#37](https://github.com/tehuel/siloggers/issues/37)) ([bbd623b](https://github.com/tehuel/siloggers/commit/bbd623b565e014739204cbab0a7b429df49abecb))

## [1.6.0](https://github.com/tehuel/siloggers/compare/v1.5.1...v1.6.0) (2026-12-05)


### Features

* **sidaylog:** add read-only JSON share links and track integrations page ([1948c21](https://github.com/tehuel/siloggers/commit/1948c215904b3a9a0649a2f4a5afde692ecf49e8))
* **sidaylog:** add read-only JSON share links and track integrations page ([151c43b](https://github.com/tehuel/siloggers/commit/151c43bc0b187ae80c79922d3021c070562cd2ee))
* **sidaylog:** publish read-only track charts as standalone SVG ([#36](https://github.com/tehuel/siloggers/issues/36)) ([6a1775f](https://github.com/tehuel/siloggers/commit/6a1775f20d1e92f64a11c448330bfd550da5b516))


### Bug Fixes

* **core:** align heading hierarchy in PageHeader, SettingsPage, and Modal ([fc47918](https://github.com/tehuel/siloggers/commit/fc4791834b04f8ea79fb3d0672de4dfb5012c594))

## [1.5.1](https://github.com/tehuel/siloggers/compare/v1.5.0...v1.5.1) (2026-12-05)


### Bug Fixes

* serve valid offline-first service worker and manifest across apps ([ed0d635](https://github.com/tehuel/siloggers/commit/ed0d63552483bbd7c5c7a40682c321d253f78a91))
* serve valid offline-first service worker and manifest across apps ([371f7fd](https://github.com/tehuel/siloggers/commit/371f7fd6904811bea9398342a1ee3858b2f170b4))

## [1.5.0](https://github.com/tehuel/siloggers/compare/v1.4.0...v1.5.0) (2026-12-04)


### Features

* add sample CSV downloads and unify import UX across apps ([5e005fe](https://github.com/tehuel/siloggers/commit/5e005feeca3adf81109893ed35027f202c2b4d01))
* **sicarlog:** add CSV import for fuel refills and expenses ([deed076](https://github.com/tehuel/siloggers/commit/deed076d7d8803b541b0eea53b246a8ee5768315))
* **sicarlog:** add missed refill flag, station geolocation, and cross-browser CSV time parsing ([a92d131](https://github.com/tehuel/siloggers/commit/a92d1317c922bcf03da8b42b6c4dec9bf35ba132))
* **sicarlog:** allow importing fuel refills and expenses from CSV ([cfb125f](https://github.com/tehuel/siloggers/commit/cfb125fbb36355f06fe8e8c0307fd42689e89504))
* **sicarlog:** track missed previous refills and station geolocation ([6f04ca2](https://github.com/tehuel/siloggers/commit/6f04ca27da08cedee5fee6dd646b0a4b02bb9836))


### Bug Fixes

* **core:** parse local CSV date-times consistently across browsers ([3058e9a](https://github.com/tehuel/siloggers/commit/3058e9ad8e6e16bd0f5ea3caad751b821aae56ca))

## [1.4.0](https://github.com/tehuel/siloggers/compare/v1.3.0...v1.4.0) (2026-12-04)


### Features

* consolidate settings page and simplify navbar ([485ef30](https://github.com/tehuel/siloggers/commit/485ef3046b045ac31cbaf5228ff8b9914aefefcb))
* **core:** add useDocumentTitle hook for per-route tab titles ([2197eee](https://github.com/tehuel/siloggers/commit/2197eeeaf90e88d14f40a59761324b4f98fdfd5c))
* **core:** consolidate settings UI and quiet down navbar ([7353936](https://github.com/tehuel/siloggers/commit/73539367df0f3445a314b69abe7fdf3f1d9217a3))
* **sicarlog:** adopt settings page and remove footer ([bb6d89b](https://github.com/tehuel/siloggers/commit/bb6d89b4f949e0a90d2adae5a63efce72b40a98a))
* **sicarlog:** set route-specific document titles ([cb04a81](https://github.com/tehuel/siloggers/commit/cb04a8196afb5787aa0334b438cfdf849a6f8a17))
* **sidaylog:** adopt settings page and remove footer ([c24e787](https://github.com/tehuel/siloggers/commit/c24e7879bba0c9de7869b5746d50f33816833929))
* **sidaylog:** improve empty chart state and track description width ([e5e2e69](https://github.com/tehuel/siloggers/commit/e5e2e6985e3879b658c1016ab16dc0e39193f100))
* **sidaylog:** set route-specific document titles ([718d072](https://github.com/tehuel/siloggers/commit/718d07204204028393fd54af041c7a19f7ad9e5f))
* **sidaylog:** show dotted skeleton charts when a series has no values ([679d577](https://github.com/tehuel/siloggers/commit/679d577afbaa861742c1ab5fa51256d1aa018bda))


### Bug Fixes

* **sidaylog:** span track description full width below header actions ([94daec5](https://github.com/tehuel/siloggers/commit/94daec5153d3a94b90edadaad694a208d9721b64))

## [1.3.0](https://github.com/tehuel/siloggers/compare/v1.2.0...v1.3.0) (2026-12-04)


### Features

* display app version in footer ([950dd6f](https://github.com/tehuel/siloggers/commit/950dd6f0144e5efa00acc726d2d282c55ccdb2b6))
* display current app version in the footer so users can verify which release is running ([8a27d51](https://github.com/tehuel/siloggers/commit/8a27d51badb3937001726eeab99e0f297141389e))


### Bug Fixes

* **core:** prevent navbar sync button from wrapping on mobile ([73087e0](https://github.com/tehuel/siloggers/commit/73087e0b56ab77ecb2a6831a2bc6dd6aa387a38b))
* **core:** prevent navbar sync button from wrapping on mobile ([625a3df](https://github.com/tehuel/siloggers/commit/625a3df2ddf0b4d18a324639b7aca074d0b5ffaf))
* prevent extra mobile scroll below footer ([aaa547a](https://github.com/tehuel/siloggers/commit/aaa547a7a2e6af6a2ea20a8bc6660cf5e89cfcaf))
* prevent extra mobile scroll below footer ([477c1e1](https://github.com/tehuel/siloggers/commit/477c1e194e5c6de9eae60f76243473f22ceb6cf9))
* unify form button groups inside a scrollable container ([8dc3013](https://github.com/tehuel/siloggers/commit/8dc301358777e02f99b24576427f136b45f8246b))
* unify form button groups inside a scrollable container ([2526aab](https://github.com/tehuel/siloggers/commit/2526aab04ccbd9a0199791325f627e1635077008))

## [1.2.0](https://github.com/tehuel/siloggers/compare/v1.1.0...v1.2.0) (2026-12-03)


### Features

* **core:** support footer actions and visually separate footer from content ([b748950](https://github.com/tehuel/siloggers/commit/b748950bd7900527ab62d0b44f081d2a2177ca67))
* **sidaylog:** allow importing CSV entries into an existing track ([dfb286d](https://github.com/tehuel/siloggers/commit/dfb286d898abcaf2904913445987566a01aba9ab))
* **sidaylog:** import CSV entries into an existing track ([d34b0de](https://github.com/tehuel/siloggers/commit/d34b0de4fe841c04996c934703773274f5b60436))


### Bug Fixes

* **sidaylog:** avoid empty-chart flash while track entries load ([00a07fc](https://github.com/tehuel/siloggers/commit/00a07fcdbe2f8280c5831d79678b98c4f7415298))
* **sidaylog:** prevent empty-chart flash when opening a track ([997e467](https://github.com/tehuel/siloggers/commit/997e46706db33eae7262f0c11db7ab7200dce36a))

## [1.1.0](https://github.com/tehuel/siloggers/compare/v1.0.0...v1.1.0) (2026-12-03)


### Features

* **sidaylog:** add 7-day dashboard charts and configurable track detail charts ([469dc11](https://github.com/tehuel/siloggers/commit/469dc11001dc8298037e2cb6ee3c7b7314218679))
* **sidaylog:** shift brand primary color to teal so green tracks stay distinct ([6da4992](https://github.com/tehuel/siloggers/commit/6da4992d9364353462c2290fdbbbc51231a3a122))


### Bug Fixes

* **ui:** keep pagination controls compact and aligned with page summary ([8016ff2](https://github.com/tehuel/siloggers/commit/8016ff2701ee25b1b6902722399340696e222722))

## 1.0.0 (2026-12-03)


### Features

* **core:** add central proxy auth and user-scoped sync ([dec016b](https://github.com/tehuel/siloggers/commit/dec016bf1b585b9855f13c6bc2d165817444ef68))
* **core:** add reusable Collapsible component with rotating indicator and smooth animation ([9242a6d](https://github.com/tehuel/siloggers/commit/9242a6d2f151e41488f7dee814efdf0bbdbbec29))
* **core:** add shared PageHeader and collapsible WebhooksSection components ([ecf1217](https://github.com/tehuel/siloggers/commit/ecf121751e502af031bd2bbdca7a8656b635295e))
* **core:** add shared Spanish base translations in @siloggers/core/i18n ([7a580e3](https://github.com/tehuel/siloggers/commit/7a580e375f648621b669ec1ecb8d3e38a6a6a44c))
* **core:** add shared webhook token, router, i18n, and icon primitives ([bf828bd](https://github.com/tehuel/siloggers/commit/bf828bde08268ca8b7fb17b19cef8c614214d063))
* **core:** display selectable webhook URL alongside copy button in WebhooksSection ([3b60f00](https://github.com/tehuel/siloggers/commit/3b60f006e70add7929bab78bf9bb7b3c87ba175b))
* **sicarlog:** add 3-way pricing, datetime, fuel_type, and station to refills ([0307ac7](https://github.com/tehuel/siloggers/commit/0307ac7331fa3480082673cf069e30184fd0a085))
* **sicarlog:** add blue primary theme and visible app icon ([d68c016](https://github.com/tehuel/siloggers/commit/d68c0162fb02d85762913bc410b2f55c64922a95))
* **sicarlog:** add bookmarkable hash routing and active vehicle hook ([1fdc45d](https://github.com/tehuel/siloggers/commit/1fdc45d0fbcca8d173541c7421b2e487e873a8cf))
* **sicarlog:** add configurable consumption_unit on vehicle creation ([b247e8c](https://github.com/tehuel/siloggers/commit/b247e8c957dec1293565cb265cde0d66343b76d2))
* **sicarlog:** add expense categories and CRUD helpers in db.ts ([11cddc2](https://github.com/tehuel/siloggers/commit/11cddc298e93c65c0c6a1a43e5f1a8f13659ac36))
* **sicarlog:** add expense list (#expenses) and bookmarkable form (#add-expense) ([5b218b1](https://github.com/tehuel/siloggers/commit/5b218b1157ad71a466f6219606e2f08b8ce19ca6))
* **sicarlog:** add fuel log list (#fuel) and bookmarkable form (#add-fuel) ([21564eb](https://github.com/tehuel/siloggers/commit/21564eb1aee8cba8d8aaa7f90eaafcf4eed4e480))
* **sicarlog:** add offline JSON export in footer ([2d39e75](https://github.com/tehuel/siloggers/commit/2d39e759276896b332ca8affe12181f00d65a1d5))
* **sicarlog:** add optional color per vehicle ([3f08f1f](https://github.com/tehuel/siloggers/commit/3f08f1f5b6db91f2161af31471bee1b2f0f473a5))
* **sicarlog:** add optional color per vehicle ([c50908a](https://github.com/tehuel/siloggers/commit/c50908afab799cc0f267a985cdaa9eb75f462c1e))
* **sicarlog:** add refill CRUD helpers in db.ts ([5dba0d5](https://github.com/tehuel/siloggers/commit/5dba0d5cb4ba2f7d461f693460ce1fdfe0542c71))
* **sicarlog:** add synced webhooks storage and /api/hooks trigger endpoint ([79b02cb](https://github.com/tehuel/siloggers/commit/79b02cb7eea96babd6ad0e543d0a60bc05623869))
* **sicarlog:** add user_id scoping and minimal authenticated PWA shell ([84a55c0](https://github.com/tehuel/siloggers/commit/84a55c0025e785c05d8ef356b04f347f1f3af216))
* **sicarlog:** add vehicle CRUD and cascading soft-delete in db.ts ([afbfc25](https://github.com/tehuel/siloggers/commit/afbfc25e858a30b86dbef1a66c0bddca416cb535))
* **sicarlog:** add vehicle management pages and navbar selector ([c23613a](https://github.com/tehuel/siloggers/commit/c23613aab007c7244a27e06246a1e0a0e380fdc2))
* **sicarlog:** add vehicle stats dashboard (#stats) ([4a2fefd](https://github.com/tehuel/siloggers/commit/4a2fefd6bc98b36947e770ccc5ef6a29d651cce9))
* **sicarlog:** add WebhooksModal to manage vehicle webhook links in the UI ([1a8aa68](https://github.com/tehuel/siloggers/commit/1a8aa68a22eda70821b965971ac84502a57fa224))
* **sicarlog:** require full_tank on current and previous refill to calculate consumption ([607ac72](https://github.com/tehuel/siloggers/commit/607ac720f658ba14fe40143b5b34ba71d2cd7ef8))
* **sidaylog:** add DragOverlay without drop animation and drop KeyboardSensor ([da9675c](https://github.com/tehuel/siloggers/commit/da9675cf3787bb54ad6ba402ce0fe3b1796cdd42))
* **sidaylog:** add green primary theme and visible app icon ([1e5bf76](https://github.com/tehuel/siloggers/commit/1e5bf7698f22675fb604fe5d8c647597830dea11))
* **sidaylog:** add live dashboard search and empty states ([52cceae](https://github.com/tehuel/siloggers/commit/52cceae815e75f8e34a7bc532bf7a9f2f1e38096))
* **sidaylog:** add LogEntryModal for custom timestamp and note logging ([6250392](https://github.com/tehuel/siloggers/commit/62503927f7e4e9860f5820e6ad031de6f7da919b))
* **sidaylog:** add navbar light/dark theme toggle ([aa46812](https://github.com/tehuel/siloggers/commit/aa4681259a19e54b7c5f2decdd232dd6ca8678a1))
* **sidaylog:** add offline JSON data export ([a6403b3](https://github.com/tehuel/siloggers/commit/a6403b346fc519d5999ea30d6a98116558d3d4f9))
* **sidaylog:** add quick-log entries and toast feedback on dashboard ([b98a93b](https://github.com/tehuel/siloggers/commit/b98a93bb2d9bccc024fd2e2c145965f3a25e7cc2))
* **sidaylog:** add soft-delete confirmation for entries and tracks ([a1751fc](https://github.com/tehuel/siloggers/commit/a1751fc948411c474bfad2a44119874fd27e209e))
* **sidaylog:** add synced manual track sorting ([6d813dc](https://github.com/tehuel/siloggers/commit/6d813dcd38335d3416177c61f5dcf90caedf0f3a))
* **sidaylog:** add synced webhooks storage and /api/hooks trigger endpoint ([3cb2849](https://github.com/tehuel/siloggers/commit/3cb28496c83aef327d166c73d36ab601280ebca4))
* **sidaylog:** add track creation and dashboard listing ([6f4f170](https://github.com/tehuel/siloggers/commit/6f4f170908b0ccdc5e19d3571e827126399a1062))
* **sidaylog:** add track detail view, entry history, and hash routing ([5c7d328](https://github.com/tehuel/siloggers/commit/5c7d3285ca2fabca3eeca56d4dc25820e25cf5c9))
* **sidaylog:** add user_id scoping and minimal authenticated PWA shell ([66b6f0c](https://github.com/tehuel/siloggers/commit/66b6f0c2c2d0a75da788bb250d27eaa164c11bf2))
* **sidaylog:** add WebhooksModal to manage track webhook links in the UI ([04eb52c](https://github.com/tehuel/siloggers/commit/04eb52cbb2fde6473a5f34239202da0aedc57ef4))
* **sidaylog:** support editing track details ([8b25aee](https://github.com/tehuel/siloggers/commit/8b25aeee7be571fdaa13641ee7c1960c184a5589))
* **sidaylog:** unify mobile/desktop drag-and-drop with dnd-kit handle ([f0075a3](https://github.com/tehuel/siloggers/commit/f0075a33672b845be4c1cd05a3575faaa5fc737c))


### Bug Fixes

* **apps:** use browser-safe subpath imports from @siloggers/core ([da3a04d](https://github.com/tehuel/siloggers/commit/da3a04d95fa0e138e25a5d572829f40539486126))
* **core:** fall back to crypto.getRandomValues when crypto.randomUUID is unavailable ([bc9d6be](https://github.com/tehuel/siloggers/commit/bc9d6be64902c699a110e0ede42997111c7dbce5))
* **sidaylog:** apply optimistic track order on drop ([442af47](https://github.com/tehuel/siloggers/commit/442af473534f61240c39a6e8066cdf88a6e85d66))
* **ui:** align React-controlled navbar dropdowns to prevent horizontal overflow ([e2cdf54](https://github.com/tehuel/siloggers/commit/e2cdf545b5391a047529049f3342315daa67d5ee))
