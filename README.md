# Fake Profile Themes for Valenced

A JS-only [Valenced](https://valenced.app) plugin that reads Vencord/YABDP4Nitro
3y3 colours from a bio and uses them as the profile theme on Discord mobile.

- Plugin ID: `fyrek1d.fake-profile-themes`
- Requires `valenced.api >=1.0.0 <2`
- Works with any Discord version your Valenced release supports
- Repository: <https://github.com/fyrek1d/valenced-fake-profile-themes>
- Plugin repository URL: <https://fyrek1d.github.io/valenced-fake-profile-themes>

## Install

### From the repository

In Valenced: **Settings > Valenced > Plugins** → settings gear → add
`https://fyrek1d.github.io/valenced-fake-profile-themes`, then install
**Fake Profile Themes** from **Browse Plugins**.

### Sideload

1. Download `fyrek1d.fake-profile-themes@1.0.2.zip` from
   [`pool/`](https://github.com/fyrek1d/valenced-fake-profile-themes/tree/gh-pages/pool).
2. Open **Settings > Valenced > Plugins**.
3. Settings gear → **Advanced → Install from file**, and pick the ZIP.
4. Enable the plugin.

If tapping **Install from file** and picking the ZIP shows no dialog at all, the
file never reached Valenced: the picker only accepts `application/zip` files.
Download the ZIP with your phone's browser and pick it from **Downloads** in
the system file picker, or use the repository URL above instead.

Sideloaded plugins do not receive repository updates.

## Use

1. Enable **Fake Profile Themes**.
2. Open its settings and choose the primary and accent colours.
3. Tap **Copy 3y3 bio code**.
4. Paste the invisible code at the end of **About Me** and save.

The code is the same `[#rrggbb,#rrggbb]` payload, hidden in Unicode tag
characters, that Vencord's FakeProfileThemes and YABDP4Nitro write. A code made in
either client is read here, and a code made here is read there. Decoding accepts
a bracketed pair, a single colour, or an unbracketed comma-separated pair, but
only exact six-digit hex colours.

The plugin changes what is displayed only. Discord still stores the normal bio;
other users need a compatible plugin to see the colours. Invisible code is
stripped from the bio preview so it does not appear as boxes.

**Prefer real Nitro colours** is on by default: profiles with real Nitro theme
colours keep them, and 3y3 colours are the fallback.

### How it hooks Discord

The plugin finds Discord's `DisplayProfile` structurally: its prototype must have
both `getPreviewThemeColors` and `getBannerURL`. It falls back to
`withName("DisplayProfile")`, then checks the same shape. It patches
`getPreviewThemeColors`, `hasThemeColors`, `primaryColor`,
`canUsePremiumProfileCustomization`, `canEditThemes`, and strips the code from
`getPreviewBio`.

If neither lookup finds the class, it logs the exact custom filter key and
`withName("DisplayProfile")` fallback in Debug Logs, reports an error in the
plugin UI, and applies **no** patches. It does not guess at unrelated modules.
On success it logs the patched module ID and whether the prototype or name lookup
matched.

## Build

Requirements: [Bun](https://bun.sh), plus `zip` and `jq` for packaging
(`pkg install zip jq` in Termux).

```sh
bun install
bun run lint:types
bun run lint
bun run test
bun run smoke
bun run package
```

`bun run package` writes installable ZIPs to `build/dist/`, copies them to
`pool/`, and regenerates `index.json` for the Pages URL above. The generated site
is committed/pushed to the `gh-pages` branch, which is what Pages serves.

For local repository testing:

```sh
bun run serve -- --dist pool --base-url http://127.0.0.1:8080
adb reverse tcp:8080 tcp:8080
```

Add `http://127.0.0.1:8080` as the repository.

## Layout

```text
plugins/fake-profile-themes/
  manifest.json
  js/index.ts              patching + lifecycle
  js/lib/codec.ts          3y3 encode/decode/strip
  js/lib/profile.ts        structural DisplayProfile finder
  js/lib/settings.ts       defaults
  js/settings.tsx          colour picker + copy UI
  tests/codec.test.ts
scripts/package.sh         build -> ZIPs -> pool/ + index.json
scripts/smoke.mjs          mock-runtime check of the built bundle
```

There is no native code.

## Verification notes

- `bun run build`, `bun run package`, and `bun run smoke` succeed in this
  checkout.
- Unit tests cover the codec, including Vencord/YABDP4Nitro wire format,
  single-colour input, exact `#rrggbb` validation and bio stripping.
- `tsc` type-checks the plugin, including the settings screen.
- On-device installation was **not** performed from the build environment (no
  Android device was attached to `adb`). After sideloading, Debug Logs should
  show `patched DisplayProfile (module <id>, matched by prototype)`.
