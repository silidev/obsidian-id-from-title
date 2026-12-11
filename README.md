# id-from-title

## Motivation

When publishing notes or linking to them via stable URLs, note titles often contain spaces, umlauts, punctuation, or other characters that look ugly or break in URLs. Manually typing a clean `id` into YAML frontmatter for every note is tedious and error-prone. I built `id-from-title` so I can generate a clean, URL-friendly `id` in one command without ever risking overwriting an existing `id`.

## Usage

1. Open the note you want to assign an `id` to.
2. Open the Command Palette (`Ctrl+P` / `Cmd+P`) and run **`id-from-title: Generate id from title`**.
3. If the note does not yet have a non-empty `id` in its YAML frontmatter, the plugin writes a lowerCamelCase ASCII `id` derived from the note filename:
   - Spaces and separators become camelCase (`Mein Titel` → `meinTitel`)
   - German umlauts and eszett are transliterated (`ä` → `ae`, `ö` → `oe`, `ü` → `ue`, `ß` → `ss`, e.g. `Straße nach München` → `strasseNachMuenchen`)
   - Accents and diacritics are stripped (`Café résumé` → `cafeResume`)
   - Non-alphanumeric characters are removed (`API Guide (v2)` → `apiGuideV2`)
4. If the note already has an `id`, an error notice is shown and the note is left untouched.

## Installation

Install from Obsidian Community Plugins (once published) or via [BRAT](https://github.com/TfTHacker/obsidian42-brat) using `silidev/obsidian-id-from-title`.

## Tested Environment

- Tested on Windows 11 with Obsidian 1.15.1.
