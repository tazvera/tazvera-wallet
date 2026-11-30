# OpenSSF Best Practices (CII) answers, passing level

Answers for the bestpractices.dev form, to copy in. Written from the repo as it is on `main`.

How to read this file:
- **Met**: the repo shows it. The evidence is listed.
- **Partly**: something exists but not all of it. The gap is written down.
- **Not met**: it does not exist yet. Answer "No" or "Unmet" on the form.
- **N/A**: does not apply, with the reason.
- **To verify**: depends on GitHub or live data that was not checked here. The maintainer must check before answering.

The criterion IDs are the ones on the passing-level criteria page (67 items). The form wording may differ slightly, so check each ID against the form.

## Basics

| ID | Answer | Evidence / note |
|---|---|---|
| description_good | Met | README.md opens with what the wallet does. |
| interact | Met | README.md links the app and website; CONTRIBUTING.md explains how to contribute and give feedback. |
| contribution | Met | CONTRIBUTING.md, "Start in 5 steps". |
| contribution_requirements | Partly | CONTRIBUTING.md says key, signing and send code gets extra review, and that contributors test on test networks only. It does not yet list a coding standard for acceptable contributions. |
| floss_license | Met | MIT License in LICENSE. |
| floss_license_osi | Met | MIT is OSI-approved. |
| license_location | Met | LICENSE at the repository root. |
| documentation_basics | Met | README.md, CONTRIBUTING.md, SECURITY.md, CHANGELOG.md. |
| documentation_interface | Partly | The dApp provider (EIP-1193 and WalletConnect methods) is described in code comments only. There is no reference page for it in docs/. |
| sites_https | Met | app.tazvera.com and tazvera.com are served over HTTPS by Vercel. To verify: check the live certificate once before answering. |
| discussion | Met | GitHub Issues is enabled and searchable without proprietary software. A Telegram group also exists, but it is not the only channel. |
| english | Met | Repository docs, bug template and SECURITY.md are in English. The app is in Hindi and English. |
| maintained | Met | The last commit is from 2026-11-30 (333 commits in total). |

## Change control

| ID | Answer | Evidence / note |
|---|---|---|
| repo_public | Met | github.com/tazvera/tazvera-wallet is public. |
| repo_track | Met | Git history, with author and date on every commit. |
| repo_interim | Met | Interim commits are on main between releases. |
| repo_distributed | Met | Git. |
| version_unique | Partly | The app and CHANGELOG use version numbers (for example 9.5), but git has only one tag, v6.95. The numbers do not match. |
| version_semver | Not met | The numbers (9.5, 6.95) are neither SemVer nor CalVer. |
| version_tags | Not met | Only one git tag exists (v6.95). Each release needs its own tag. |
| release_notes | Met | CHANGELOG.md has a section for each version. |
| release_notes_vulns | Not met | CHANGELOG.md does not list the publicly known vulnerabilities each release fixes. |

## Reporting

| ID | Answer | Evidence / note |
|---|---|---|
| report_process | Met | .github/ISSUE_TEMPLATE/bug_report.md, and SECURITY.md for security problems. |
| report_tracker | Met | GitHub Issues (6 open at the time of writing). |
| report_responses | To verify | Count the bug reports from the last 2 to 12 months and how many got a reply. |
| enhancement_responses | To verify | Same count, for enhancement requests. |
| report_archive | Met | GitHub Issues is publicly searchable. |
| vulnerability_report_process | Partly | SECURITY.md on GitHub describes the process. The project site publishes security.txt. The full process is not on the site itself. |
| vulnerability_report_private | Met | SECURITY.md asks for reports by email to contact@tazvera.com, not as public issues. |
| vulnerability_report_response | To verify | SECURITY.md promises a reply within 7 days. Check the last 6 months of reports before answering. |

## Quality

| ID | Answer | Evidence / note |
|---|---|---|
| build | Met | The Android APK is built from source by Gradle in CI (android.yml). The web app has no build step; it is plain files. |
| build_common_tools | Met | Gradle for the APK; npm for the WalletKit bundle (walletkit-build). |
| build_floss_tools | Met | Gradle, Node.js, npm: all FLOSS. |
| test | Partly | About 174 automated tests exist in test/ on main and run in CI. CONTRIBUTING.md and README.md do not yet say how to run them. |
| test_invocation | Met | `node --test test/*.test.cjs`, the standard Node test runner. |
| test_most | Partly | Parsers, signing, pairing and the wallet's locked-state checks are covered. Most of the UI is not, and coverage is not measured. |
| test_continuous_integration | Met | tests.yml runs on every push and pull request. |
| test_policy | Not met | No written rule says new functionality needs tests. |
| tests_are_added | Met | Recent pull requests (#136 to #144) add tests for their changes. |
| tests_documented_added | Not met | The test expectation is not written in the contribution instructions. |
| warnings | Not met | No linter or strict-mode configuration exists for the JavaScript. |
| warnings_fixed | Not met | Follows from warnings: no linter runs. |
| warnings_strict | Not met | No warning level is set. |

## Security

| ID | Answer | Evidence / note |
|---|---|---|
| know_secure_design | To verify | Maintainer to answer. The repo cannot show this. |
| know_common_errors | To verify | Maintainer to answer. The repo cannot show this. |
| crypto_published | Met | Cryptography comes from ethers v6.17.0 (secp256k1, keccak-256, scrypt keystore). |
| crypto_call | Met | The app calls ethers and WalletConnect; it does not write its own cryptography. |
| crypto_floss | Met | ethers and WalletConnect are FLOSS. |
| crypto_keylength | Met | secp256k1 keys, and the keystore uses ethers' default scrypt settings. |
| crypto_working | Met | The default mechanisms are the standard Ethereum keystore (scrypt with AES-128-CTR). No broken algorithm is used by default. |
| crypto_weaknesses | Met | Same as above. |
| crypto_pfs | N/A | The wallet does not do its own key agreement. WalletConnect v2 does its key exchange in the library. |
| crypto_password_storage | Met | The PIN protects the key through the ethers keystore, which uses a salt and scrypt key stretching. |
| crypto_random | Met | ethers.Wallet.createRandom() uses a cryptographically secure source. |
| delivery_mitm | Partly | The web app is delivered over HTTPS. The APK has no signed release yet, so a download has no signature check. |
| delivery_unsigned | Not met | The APK is not yet signed with a permanent key, and no release hash is published. Planned in item 9. |
| vulnerabilities_fixed_60_days | To verify | Check Dependabot and CodeQL alerts open for more than 60 days. |
| vulnerabilities_critical_fixed | To verify | Check how quickly critical alerts were closed. |
| no_leaked_credentials | Met | A pattern scan of tracked files (private key and AWS key formats) found none. This is a scan, not a full audit. |

## Analysis

| ID | Answer | Evidence / note |
|---|---|---|
| static_analysis | Met | CodeQL (codeql.yml), Slither for the contracts (slither.yml), and OpenSSF Scorecard (scorecard.yml). |
| static_analysis_common_vulnerabilities | Met | CodeQL's security queries include common vulnerability rules. |
| static_analysis_fixed | To verify | Check the open CodeQL and Slither alerts of medium severity or higher. |
| static_analysis_often | Partly | CodeQL and Slither run on push to main and on a schedule, not on every commit. |
| dynamic_analysis | Partly | Random-input tests (test/fuzz-inputs.test.cjs, PR #144) run in CI. No dynamic analysis tool is run before releases. |
| dynamic_analysis_unsafe | N/A | The code is JavaScript and Java: memory-safe languages. |
| dynamic_analysis_enable_assertions | Not met | No dynamic analysis run with extra assertions enabled. |
| dynamic_analysis_fixed | N/A | No dynamic analysis findings exist, because no dynamic tool is run. |

## Open gaps (not answered "Met" above)

1. Tag every release, and use one version scheme (SemVer or CalVer) that matches CHANGELOG.
2. Write how to run the tests in README.md or CONTRIBUTING.md.
3. Add a test policy and a coding standard to CONTRIBUTING.md.
4. Add a linter or strict warnings for the JavaScript.
5. Sign the APK with a permanent key and publish its hash (item 9).
6. Check the "To verify" rows above.

Note on CONTRIBUTING.md: it says every pull request gets feedback before it is merged. The repository currently has one maintainer and no second reviewer. The code-review criterion (Code-Review on the scorecard, 0 today) stays unmet until a second reviewer exists. CONTRIBUTING.md should be corrected to match.
