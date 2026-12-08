# Mushafly iOS

The native iPhone application: React Native, Expo SDK 58, Expo Router and
TypeScript. It is a port of the Mushafly web reader, not a WebView. All Quranic
content comes from the repository's pinned source files under `public/quran`;
nothing is retyped or regenerated.

The full audit and feature-by-feature mapping is in
[docs/feature-parity.md](docs/feature-parity.md). Known gaps (Hadithly, widgets,
on-device testing) are listed there explicitly.

## Requirements

- Node 24+, npm
- Xcode 27 with an iOS simulator, or an iPhone with a development or preview build
- An Expo account for EAS builds

## Install and run

```bash
cd apps/ios
npm install
npm run data          # regenerate the native data from ../../public/quran
npm run typecheck
npx expo prebuild --platform ios   # creates the native project (not committed)
npx expo run:ios                   # simulator or device
```

Expo Go (SDK 58) can open the project for UI work: `npx expo start`, adding
`--tunnel` if the phone and computer are on different networks. It cannot apply
this app's native configuration, so background and lock-screen audio, the custom
icon and splash screen, and installed-app behaviour require a development or
preview build.

```bash
npm start             # Metro for an existing development build
```

## Data pipeline

`npm run data` reads the web app's validated runtime copies and writes only to
`apps/ios`:

- `src/data/generated/surahs/NNN.json` — one record per surah with Arabic,
  English, Tajweed ranges and the audio filename for each row.
- `src/data/generated/surah-assets.ts` — the static require map Metro bundles.
- `src/data/generated/translations.json`, `reciters.json`, `surah-meta.json`,
  `search-index.json` — registries and the derived index.
- `assets/quran/translations/<dataset>.zip` — all 68 datasets, one flat ZIP per
  dataset, extracted to the app's document directory on first selection.

Arabic strings, translation strings, Tajweed ranges, verse order and audio
mappings are copied verbatim. The script fails if the row counts drift.

```bash
npm run verify:data
```

This release-blocking check compares every bundled row with the pinned web
source, re-runs the web and iOS Tajweed renderers over all 6,348 rows, and
verifies every translation archive against the source corpus. It currently
reports 6,348 rows, 424,272 translation rows, 68 archives and 71 reciters, all
identical.

## Checks

```bash
npm run typecheck                  # strict TypeScript
npm run verify:data                # source fidelity
npx expo export --platform ios     # Metro bundle, assets and modules resolve
```

## Building

```bash
npx eas-cli build --profile development --platform ios
npx eas-cli build --profile production --platform ios
npx eas-cli submit --platform ios
```

`eas.json` defines development (internal, device), preview (ad-hoc device) and
production profiles. `eas init` is required once to attach the project ID;
`eas submit` prompts for the Apple account and App Store Connect app ID.

Background playback is enabled through `UIBackgroundModes: audio` in `app.json`
plus the runtime audio session configured in `app/_layout.tsx`. The app does not
record audio and requests no microphone permission.

## Structure

```
app/
  _layout.tsx            fonts, providers, audio session, stack
  (tabs)/               Read, Search, Bookmarks, Settings + floating glass tab bar
  surah/[number].tsx    reader
src/
  components/           glass surface, verse, audio bar, pickers, tab bar
  data/                 surah access, Tajweed, translations, reciters, search
  hooks/                audio controller, translation loader
  lib/                  AsyncStorage persistence, haptics
  state/                settings and reading-state providers
  theme/                palettes, mushaf designs, Tajweed colours
  data/generated/       generated — do not edit
assets/
  fonts/                Amiri Quran, Noto Nastaliq Urdu (SIL OFL)
  images/               generated icon, dark icon and splash marks
  quran/translations/   generated translation archives
scripts/
  build-quran-data.mjs  data pipeline
  verify-quran-data.mjs source-fidelity check
  generate-assets.mjs   icon and splash generation from ../../assets/brand
```

Fonts are Amiri Quran (SIL OFL, aliftype/amiri) and Noto Nastaliq Urdu (SIL OFL,
Google). Licences follow the fonts in the repository's `public/fonts`.
