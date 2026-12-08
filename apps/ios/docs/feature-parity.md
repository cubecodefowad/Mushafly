# Mushafly iOS — feature parity checklist

Audited from the repository at `main` before any native code was written. The
native app lives in `apps/ios`; the Next.js application is unchanged and remains
the source of the pinned data. Offline ayah audio is the only feature the brief
excludes, and nothing else was removed to make the port easier.

## 1. Repository audit

### Stack (web)

- Next.js 16 App Router, static export (`output: "export"`), React 19, TypeScript, Tailwind 4.
- No backend, no account system, no runtime Quran API. Surah pages are prerendered from committed JSON.
- Persistence: `localStorage` under `mushafly.*` keys, with a one-time migration from the old `ayah.*` keys.

### Screens

| Web route | Purpose | Native equivalent | Status |
|---|---|---|---|
| `/` | Continue reading, search entry, 114-surah directory | `app/(tabs)/index.tsx` | Ported |
| `/surah/[number]` | Reader: Arabic, translation, Tajweed, audio, bookmarks | `app/surah/[number].tsx` | Ported |
| `/search` | Arabic/English verse search with language filter | `app/(tabs)/search.tsx` | Ported |
| `/bookmarks` | Saved verses, labels, removal, open verse | `app/(tabs)/bookmarks.tsx` | Ported |
| `/settings` | Appearance, type, translation, reciter, mushaf design, data, attribution | `app/(tabs)/settings.tsx` | Ported |
| `/about`, `/accuracy`, `/privacy`, `/terms`, `/tajweed` | Reference and legal pages | Source/accuracy/legal summary in Settings, links to the canonical web pages; Tajweed key in reader and Settings | Summary + links (content not duplicated in-app) |
| `/hadithly/**` (5 routes) | Second library: 10 hadith collections, 36,110 narrations, 8 languages | — | **Not ported in this phase** (see gap 1) |
| `/social-preview`, `/og.png`, `/twitter.png`, `/sitemap.xml`, `/robots.txt` | Web-only discovery and sharing | Not applicable to a native app | Intentionally omitted |
| `404.html` | Static not-found page | `app/+not-found.tsx` | Ported |

### Components and behaviour

| Web component | Behaviour | Native implementation |
|---|---|---|
| `Reader` | Reading surface, last-read tracking, resume, autoscroll, translation fetch | `app/surah/[number].tsx` (FlatList, viewability last-read, autoscroll) |
| `Verse` | Ayah actions, Tajweed segments, translation, bookmark link | `src/components/VerseCard.tsx`, `TajweedText.tsx` |
| `SurahHeader`, `MushafFrame` | Surah identity and ornamental border | Reader header + `frameRule` palette token |
| `AudioBar`, `useSurahAudio` | Verse-by-verse streaming, play/pause, seek, next/prev, repeat, errors | `AudioBar.tsx`, `src/hooks/useSurahAudio.ts` (expo-audio) |
| `ReadingStateProvider` | Bookmarks, last read, validation of stored JSON | `src/state/reading.tsx`, `src/lib/storage.ts` (AsyncStorage) |
| `SettingsProvider`, `SettingsSheet` | Persisted reader preferences | `src/state/settings.tsx`, `SettingsScreen`, `ReaderSettingsModal` |
| `TranslationPicker` | 68 datasets, grouped and searchable, "off" option | `OptionSheet` + show-translation switch |
| `ReciterPicker` | 71 audited editions grouped by reading | `OptionSheet` |
| `MushafPicker` | 4 complete page palettes with previews | Settings grid using the real resolved palettes |
| `SearchClient` | Derived-index search, 3 modes, excerpts, lazy index | `app/(tabs)/search.tsx`, `src/data/search.ts` |
| `BookmarksClient` | Saved verse text in the selected translation, labels, delete | Bookmarks tab |
| `SurahDirectory`, `ContinueReading` | Directory filter and resume card | Home tab |
| `TajweedLegend`, `ReaderKey`, `TextMarks` | Rule key beside the reader | Reader key chips; mark reference carried as data in `tajweed-rules.ts` |
| `ThemeScript` | Pre-hydration theme choice | Not needed: React Native resolves appearance before first paint |
| `SiteAnalytics`, `BrandMark`, `Header`, `Footer` | Web chrome and analytics | Native tab/nav chrome and bundled brand marks; **no analytics** |

### Data structures

| Item | Source | Native handling |
|---|---|---|
| Arabic text | quranjson `7ca6f46…`, 114 surahs, 6,236 numbered + 112 Bismillah rows | Bundled per surah, byte-identical (verified) |
| English Itani translation | quranjson | Bundled per surah, byte-identical (verified) |
| 67 further translations | 3 quranjson + 65 Tanzil datasets, 29 languages | One ZIP per dataset, extracted to app storage on first selection |
| Tajweed ranges | 60,841 ranges, 18 rules, strict renderer | Ranges copied, renderer ported and cross-checked against the web renderer |
| Audio index | 6,348 per-ayah files, pinned URLs | Filenames bundled; URLs built at runtime; streamed only |
| Reciters | 70 everyayah editions + pinned Ghamadi | Registry copied from the audited manifest |
| Search index | 3.64 MiB derived, 6,236 entries | Bundled, lazily parsed on first search |
| Surah metadata | 114 records (name, Arabic name, place, type, count) | Bundled |

### Persistence and navigation

- Same settings keys (`mushafly.settings.v1`, `mushafly.bookmarks.v1`, `mushafly.lastRead.v1`) and the same validators, so the data model — including bookmark limits, label trimming and verse-reference bounds — is unchanged. Storage is AsyncStorage rather than localStorage.
- Navigation: home → surah → verse anchor; search result → verse; bookmark → verse; audio autoscroll. All preserved. Resume position is written from the most visible numbered ayah, as on the web.

## 2. Native mapping and iOS capabilities

| Capability | Implementation |
|---|---|
| Liquid Glass | `expo-glass-effect` `GlassView` (iOS 26+) for the floating tab bar, audio bar, pickers and verse action bar; `expo-blur` fallback on older iOS. Never behind Arabic text. |
| Native navigation | Expo Router stack + tabs, back gesture, sheet presentation, safe areas |
| Haptics | `expo-haptics` on bookmark, selection, tab change and data actions only |
| Background audio | `expo-audio` + `UIBackgroundModes: audio`; audio session set to `doNotMix`, playback in silent mode |
| Audio interruptions | System audio session; playback state surfaces paused/loading/error rather than failing silently |
| Share Sheet | `Share.share` from the verse action bar |
| Accessibility | VoiceOver labels/roles/states on controls, `lang="ar"` on Quranic text, RTL translation direction, 4.5:1 palette contrast, no colour-only Tajweed meaning (rule labels accompany colours) |
| Appearance | System/light/dark, four mushaf palettes each with both brightnesses |
| Dynamic Island / widgets / Live Activities | Not implemented in this phase (see gap 2) |
| App icon and launch | Opaque 1024 light + dark icons generated from the supplied brand mark; themed splash screen |

## 3. Explicit gaps and deviations

1. **Hadithly is not ported yet.** The web app carries a second library (10 collections, 36,110 narrations, 8 languages, 232 MB of source files and its own search index). Porting it needs a separate archive/streaming strategy and a second reading surface; it was not silently dropped. The native app does not link to a broken Hadithly destination. This is the one existing feature group missing from the iOS build and it must be completed before claiming full parity.
2. **Widgets, Live Activities and Dynamic Island are not implemented.** The brief marks them as optional/“consider”. Background audio works without them.
3. **Offline ayah recitation is intentionally absent** (explicit exclusion). All audio is streamed; reading, search, bookmarks, settings and all Quran text work offline. Translation datasets are extracted locally once selected, so they also work offline afterwards.
4. **Reference/legal pages are summarised and linked** rather than duplicated word-for-word. The source revision, attribution, Tajweed key and accuracy notice are in-app.
5. **No analytics**, matching the privacy requirement (the web app's Vercel analytics component is not carried over).
6. **Dynamic Type does not scale Arabic.** Arabic size is a deliberate reader preference (24–56 px) because system text scaling can break Uthmani line spacing; all chrome remains system-sized. This is a deliberate readability choice, not an oversight.

## 4. Verification evidence

Run from `apps/ios`:

```bash
npm run typecheck     # strict TypeScript, no errors
npm run verify:data   # source-by-source comparison
npx expo export --platform ios   # Metro bundle + all assets resolve
```

`npm run verify:data` compares the native bundle with the pinned runtime copies in `public/quran` and fails on any difference. Latest result:

```
rows verified: 6348 (6236 numbered + 112 Bismillah)
Tajweed rendered: 6138 exact, 147 flagged unavailable, 63 with no annotations
translations: 68 archives, 424,272 verse rows identical to source
reciters: 71
search entries: 6236
all checks passed
```

The 147 flagged verses are the repository's documented source anomalies (108
offset-basis verses + 39 overlapping ranges), not new defects. Every Arabic row,
English row, Tajweed range and audio mapping matches the source; the ported
renderer produced identical output to the web renderer for all 6,348 rows.

## 5. Acceptance status

- [x] React Native + Expo + TypeScript application.
- [x] Quran reader with exact Arabic text, all 114 surahs.
- [x] English plus 67 further translations present.
- [x] Tajweed rendering with the source's own limits.
- [x] Surah and ayah navigation, search, bookmarks, reading position.
- [x] Online verse-by-verse recitation with 71 reciters, background audio.
- [x] Light/dark/system appearance and four reading-page designs.
- [x] Native interactions, haptics, Share Sheet, safe areas, accessibility labels.
- [x] Existing settings preserved; data survives restarts.
- [x] Liquid Glass on supported iOS with a native blur fallback.
- [ ] Hadithly parity (not ported).
- [ ] Verified on a physical iPhone or simulator — **not possible in this environment** (Linux, no Xcode). Typecheck and iOS bundle only.
- [ ] EAS build and TestFlight — configuration is present; no Expo credentials were available, and no build was run.
- [ ] Widgets / Live Activities — optional, not implemented.
