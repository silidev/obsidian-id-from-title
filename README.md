# idFromTitle

Generate a clean, URL-friendly `id` property in a note's YAML frontmatter directly from its title, without manual typing or accidentally overwriting existing IDs.

## Usage

1. Open the target note in Obsidian.
2. Open the Command Palette (`Ctrl+P` / `Cmd+P`) and run **`idFromTitle: Generate id from title`**.
3. If the note does not yet have a non-empty `id` in its frontmatter, `idFromTitle` writes a lowerCamelCase ASCII `id` derived from the note filename (for example, `Straße nach München` → `strasseNachMuenchen`).
4. If an `id` already exists, an error notice is shown and the note is left untouched.
