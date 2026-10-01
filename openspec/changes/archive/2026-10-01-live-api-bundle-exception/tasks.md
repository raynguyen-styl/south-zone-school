# Tasks — live-api-bundle-exception

## 1. The specification

- [x] 1.1 `live-api`: *The browser reads its configuration from the API at runtime, and no credential is in it* names the assistant's six build-time settings as the one exception, and its scenarios cover either source

## 2. Verification

- [x] 2.1 `npx openspec validate live-api-bundle-exception --strict`
- [x] 2.2 After archive, `npx openspec validate --specs --strict` — every main spec passes
