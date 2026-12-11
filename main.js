const { Plugin, Notice } = require('obsidian');

const TRANSLITERATION_MAP = {
    ä: 'ae',
    ö: 'oe',
    ü: 'ue',
    Ä: 'Ae',
    Ö: 'Oe',
    Ü: 'Ue',
    ß: 'ss',
    ẞ: 'Ss',
    æ: 'ae',
    Æ: 'Ae',
    œ: 'oe',
    Œ: 'Oe',
    ø: 'o',
    Ø: 'O',
    ł: 'l',
    Ł: 'L',
    đ: 'd',
    Đ: 'D'
};

const TRANSLITERATION_REGEX = new RegExp(`[${Object.keys(TRANSLITERATION_MAP).join('')}]`, 'g');

/**
 * Transliterates German umlauts, eszett, and extended Latin characters to ASCII.
 * @param {string} input
 * @returns {string}
 */
function transliterate(input) {
    return input
        .replace(TRANSLITERATION_REGEX, (ch) => TRANSLITERATION_MAP[ch])
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Generates a URL-friendly lowerCamelCase identifier from a note title.
 * @param {string} title
 * @returns {string}
 */
function generateIdFromTitle(title) {
    if (typeof title !== 'string') {
        return '';
    }

    const tokens = transliterate(title)
        .split(/[^A-Za-z0-9]+/)
        .filter(Boolean);

    if (tokens.length === 0) {
        return '';
    }

    return tokens
        .map((token, index) => {
            if (index === 0) {
                const restAfterDigraph = token.replace(/^(Ae|Oe|Ue|Ss)/, '');
                const isAllCaps = !/[a-z]/.test(restAfterDigraph);
                return isAllCaps
                    ? token.toLowerCase()
                    : token[0].toLowerCase() + token.slice(1);
            }
            return token[0].toUpperCase() + token.slice(1);
        })
        .join('');
}

/**
 * Finds a non-empty `id` property (case-insensitive) in a frontmatter object.
 * @param {Record<string, unknown> | undefined | null} frontmatter
 * @returns {{ key: string, value: unknown } | null}
 */
function findExistingId(frontmatter) {
    if (!frontmatter || typeof frontmatter !== 'object') {
        return null;
    }

    for (const key of Object.keys(frontmatter)) {
        if (key.toLowerCase() !== 'id') {
            continue;
        }
        const value = frontmatter[key];
        if (value !== undefined && value !== null && String(value).trim() !== '') {
            return { key, value };
        }
    }

    return null;
}

class IdFromTitlePlugin extends Plugin {
    async onload() {
        this.addCommand({
            id: 'generate-id-from-title',
            name: 'Generate id from title',
            callback: () => this.handleGenerateId()
        });
    }

    async handleGenerateId() {
        const file = this.app.workspace.getActiveFile();
        if (!file) {
            new Notice('id-from-title: No active note.');
            return;
        }

        const cachedFrontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter;
        const cachedExisting = findExistingId(cachedFrontmatter);
        if (cachedExisting) {
            new Notice(`id-from-title: Note already has an id (${cachedExisting.value}).`);
            return;
        }

        const newId = generateIdFromTitle(file.basename);
        if (!newId) {
            new Notice('id-from-title: Could not generate a valid id from note title.');
            return;
        }

        try {
            let existingInFile = null;
            await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
                const existing = findExistingId(frontmatter);
                if (existing) {
                    existingInFile = existing;
                    return;
                }
                frontmatter.id = newId;
            });

            if (existingInFile) {
                new Notice(`id-from-title: Note already has an id (${existingInFile.value}).`);
                return;
            }

            new Notice(`id-from-title: Set id to "${newId}".`);
        } catch (err) {
            console.error('id-from-title error:', err);
            const message = err instanceof Error ? err.message : String(err);
            new Notice(`id-from-title: Failed to set id (${message}).`);
        }
    }
}

IdFromTitlePlugin.transliterate = transliterate;
IdFromTitlePlugin.generateIdFromTitle = generateIdFromTitle;
IdFromTitlePlugin.findExistingId = findExistingId;

module.exports = IdFromTitlePlugin;
