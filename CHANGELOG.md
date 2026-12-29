# Changelog

All notable changes to this project are documented in this file.

Entries from `0.19.0` onward are generated automatically by [git-cliff](https://git-cliff.org)
from [Conventional Commits](https://www.conventionalcommits.org). Releases up to and including
`0.18.11` predate this process; see the [git history](https://github.com/openmfp/webcomponents/commits/main)
and [releases](https://github.com/openmfp/webcomponents/releases) for details.

<!-- git-cliff:insert -->

## [3.0.0] - 2026-12-29

### Features

- _(dashboard)_ [**breaking**] One card catalog and a saved layout instead of cards and availableCards (#502)

### Bug Fixes

- _(e2e)_ Expect the z-flow order swap in the drag front card down test (#503)
- _(dashboard)_ Keep closed dialogs hidden on page load (#483)

## [2.4.1] - 2026-12-15

### Features

- Allow custom illustration in data-fetch card states (#465)
- Emit buttonClick from data-fetch-table-card (#462)

## [2.4.0] - 2026-12-10

### Features

- [**breaking**] Introduce sort UI for declarative-table (#459)

## [2.3.4] - 2026-12-08

### Bug Fixes

- Dashboard november leftover fixes (#452)

## [2.3.3] - 2026-12-07

### Bug Fixes

- _(deps)_ Resolve npm audit and Dependabot vulnerabilities (#446)

## [2.3.2] - 2026-12-04

### Features

- Update pager pagination (#440)

## [2.3.1] - 2026-12-03

### Features

- Reworked paddings for section and header (#430)

### Bug Fixes

- Resize page scroll (#436)
- Cut off bug (#434)
- Add explicit CODEOWNERS rule for CI workflow files (#433)
- _(deps)_ Update dependency gridstack to v14.1.1 (#428)

## [2.3.0] - 2026-11-19

### Features

- Size a section card without h to its content (#420)
- List cards not yet on the dashboard first in the Edit Cards dialog (#421)
- Add h: 'auto' so a section card follows its content height (#418)

### Bug Fixes

- Fix bottom toolbar aligment (#423)
- Register all themes in the web component bundles (#417)

## [2.2.1] - 2026-11-17

### Features

- Add resource func to list (#413)

## [2.2.0] - 2026-11-16

### Features

- Handle componentTemplate actions in the data fetch cards with an actionsHook input (#411)

### Bug Fixes

- Report actionsHook errors and always call the latest actionsHook (#412)

## [2.1.2] - 2026-11-16

### Bug Fixes

- _(ci)_ Format CHANGELOG.md with prettier in the release workflow (#408)

## [2.1.1] - 2026-11-16

### Bug Fixes

- Rename the data fetch cards to `mfp-*-data-fetch-table-card` and `mfp-*-data-fetch-list-card` (#407)

## [2.1.0] - 2026-11-16

### Features

- Mfp data fetch list (#393)
- _(error-view)_ Add a reusable error view component (#386)
- Mfp data fetch table (#382)

### Bug Fixes

- _(ci)_ Compute the release version from the last tag on the released branch (#406)
- _(deps)_ Update dependency gridstack to v14.1.0 (#384)
- _(ci)_ Support npm maintenance releases (#381)
- _(deps)_ Update dependency tslib to v2.9.1 (#378)
- _(declarative-form)_ Keep collection entries added in a form without initial values (#375)

## [2.0.0] - 2026-11-09

### Features

- _(dashboard)_ [**breaking**] Draw the MFP card frame and header from componentTemplate (#365)

## [1.13.1] - 2026-11-06

### Features

- Add pop-in support for table (#362)

## [1.12.0] - 2026-10-27

### Features

- Depends on feature (#356)

## [1.11.2] - 2026-10-26

### Bug Fixes

- _(deps)_ Resolve npm audit and Dependabot vulnerabilities (#355)

## [1.11.1] - 2026-10-23

### Bug Fixes

- _(deps)_ Resolve npm audit and Dependabot vulnerabilities (#353)

## [1.11.0] - 2026-10-21

### Features

- _(dashboard)_ Align z-flow with ResponsiveColumnLayout page and card sizes (#351)

## [1.10.0] - 2026-10-13

### Features

- Add d.ts for dashboard (#343)- Migrate zFlow to gridstack v14 list mode (#338)

## [1.9.1] - 2026-10-07

### Bug Fixes

- _(deps)_ Update Angular tooling to 22.2 and resolve vulnerabilities (#337)

## [1.9.0] - 2026-10-06

### Features

- Align modal headers (#331)- Add border and header for e2e cards (#326)- Add e2e tests (#324)

### Bug Fixes

- Fix flack test (#334)- _(deps)_ Update dependency gridstack to v14 (#322)

## [1.8.0] - 2026-09-28

### Features

- _(dashboard)_ Size-based z-flow cards on a 4/8/12/16 column grid (#323)

## [1.6.0] - 2026-09-22

### Features

- Add table error config (#313)- Add SectionConfig.cardsHeight and keep card content inside its tile (#310)- Add MfpCardTemplate UI5 control and refine dashboard edit mode (#309)

### Bug Fixes

- _(deps)_ Update dependency gridstack to v13.3.0 (#311)

## [1.5.0] - 2026-09-11

### Features

- Change pager pagination to match fiori guidline (#293)

## [1.4.2] - 2026-09-10

### Features

- Upgrade displayAs link (#290)

## [1.4.1] - 2026-09-10

### Features

- Upgrade displayAs link (#290)

## [1.3.0] - 2026-09-02

### Features

- Add password, hint, placeholder, and switch field types (#284)

## [1.2.0] - 2026-09-01

### Features

- Remove sizeToContent (#285)

## [1.1.0] - 2026-08-28

## [0.20.0] - 2026-08-28

### Features

- Add keyboard controls for drag and resize (#282)- _(dashboard)_ Show a busy indicator while the cards load (#277)- Address dashboard design changes (#273)- Empty state (#271)- Baseline accessibility (#266)- Theming support (#255)- Add Angular 22 support and reduce dev vulnerabilities (#252)

### Bug Fixes

- _(deps)_ Update dependency gridstack to v13.2.0 (#278)- _(table)_ Add loading, failure and retry states (#267)- @openmfp/ngx packaging (#265)- Cover web component boundary (#264)- Prevent prototype pollution in setPropertyByPath (#262)- _(deps)_ Update dependency gridstack to v13.1.2 (#261)

## [0.19.0] - 2026-08-12

### Features

- _(dashboard)_ [**breaking**] Move chrome translations into DashboardConfig.i18n (#246)

### Bug Fixes

- Release pipeline uses publisher app identity (#249)

### Chore

- [**breaking**] Manual release process (#242)

## [0.18.11] - 2026-08-10

- Baseline release. This is the last version published under the previous automated pipeline.
