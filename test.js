const path = require('path');
const Module = require('module');

const FILE_NAME = 'test.js';
const FULL_PATH = path.resolve(__filename);

const originalRequire = Module.prototype.require;

class MockPlugin {}

class MockNotice {
    constructor(message) {
        this.message = message;
        MockNotice.notices.push(message);
    }
}
MockNotice.notices = [];

Module.prototype.require = function (modPath) {
    if (modPath === 'obsidian') {
        return {
            Plugin: MockPlugin,
            Notice: MockNotice
        };
    }
    return originalRequire.apply(this, arguments);
};

const IdFromTitlePlugin = require('./main.js');
const { generateIdFromTitle, findExistingId } = IdFromTitlePlugin;

function assertEquals(actual, expected, testName, message = '') {
    const actualStr = JSON.stringify(actual);
    const expectedStr = JSON.stringify(expected);
    if (actualStr !== expectedStr) {
        const errorMsg = `Assertion failed in ${testName} [${FILE_NAME} | ${FULL_PATH}]: expected ${expectedStr}, got ${actualStr}. ${message}`;
        console.error(errorMsg);
        throw new Error(errorMsg);
    }
}

function testSpacesToCamelCase() {
    const fnName = 'testSpacesToCamelCase';
    assertEquals(generateIdFromTitle('Mein Titel'), 'meinTitel', fnName);
    assertEquals(generateIdFromTitle('hello world foo'), 'helloWorldFoo', fnName);
}

function testGermanUmlautsAndEszett() {
    const fnName = 'testGermanUmlautsAndEszett';
    assertEquals(
        generateIdFromTitle('Ärger mit großen Übungen und Öl'),
        'aergerMitGrossenUebungenUndOel',
        fnName
    );
    assertEquals(generateIdFromTitle('Straße'), 'strasse', fnName);
    assertEquals(generateIdFromTitle('ÜBER'), 'ueber', fnName);
}

function testDiacriticsAndExtendedLatin() {
    const fnName = 'testDiacriticsAndExtendedLatin';
    assertEquals(generateIdFromTitle('Café résumé naïve'), 'cafeResumeNaive', fnName);
    assertEquals(generateIdFromTitle('Łódź & Søren'), 'lodzSoren', fnName);
}

function testPunctuationAndUrlUnsafeChars() {
    const fnName = 'testPunctuationAndUrlUnsafeChars';
    assertEquals(generateIdFromTitle('API Guide (v2) - 100% / ?&#'), 'apiGuideV2100', fnName);
}

function testPreservesExistingCamelCase() {
    const fnName = 'testPreservesExistingCamelCase';
    assertEquals(generateIdFromTitle('myExistingCamelCase'), 'myExistingCamelCase', fnName);
}

function testEmptyAndSymbolsOnlyTitles() {
    const fnName = 'testEmptyAndSymbolsOnlyTitles';
    assertEquals(generateIdFromTitle('---!!!'), '', fnName);
    assertEquals(generateIdFromTitle(''), '', fnName);
}

function testFindExistingId() {
    const fnName = 'testFindExistingId';
    assertEquals(findExistingId(undefined), null, fnName, 'undefined');
    assertEquals(findExistingId(null), null, fnName, 'null');
    assertEquals(findExistingId({ title: 'Test' }), null, fnName, 'missing id');
    assertEquals(findExistingId({ id: null }), null, fnName, 'null id');
    assertEquals(findExistingId({ id: '   ' }), null, fnName, 'whitespace id');
    assertEquals(findExistingId({ id: 'abc' }), { key: 'id', value: 'abc' }, fnName, 'string id');
    assertEquals(findExistingId({ ID: 'ABC' }), { key: 'ID', value: 'ABC' }, fnName, 'uppercase ID');
    assertEquals(findExistingId({ id: 42 }), { key: 'id', value: 42 }, fnName, 'numeric id');
}

function createPluginHarness({ activeFile, cachedFrontmatter, fileFrontmatter }) {
    MockNotice.notices = [];
    let processFrontMatterCalls = 0;

    const plugin = new IdFromTitlePlugin();
    plugin.app = {
        workspace: {
            getActiveFile: () => activeFile
        },
        metadataCache: {
            getFileCache: () => (cachedFrontmatter ? { frontmatter: cachedFrontmatter } : null)
        },
        fileManager: {
            processFrontMatter: async (_file, updater) => {
                processFrontMatterCalls += 1;
                updater(fileFrontmatter);
            }
        }
    };

    return {
        plugin,
        getProcessCalls: () => processFrontMatterCalls
    };
}

async function testHandleGenerateId_NoActiveFile() {
    const fnName = 'testHandleGenerateId_NoActiveFile';
    const { plugin, getProcessCalls } = createPluginHarness({
        activeFile: null,
        cachedFrontmatter: null,
        fileFrontmatter: {}
    });

    await plugin.handleGenerateId();
    assertEquals(getProcessCalls(), 0, fnName);
    assertEquals(MockNotice.notices, ['id-from-title: No active note.'], fnName);
}

async function testHandleGenerateId_ExistingIdInCache() {
    const fnName = 'testHandleGenerateId_ExistingIdInCache';
    const { plugin, getProcessCalls } = createPluginHarness({
        activeFile: { basename: 'Mein Titel' },
        cachedFrontmatter: { id: 'existingId' },
        fileFrontmatter: { id: 'existingId' }
    });

    await plugin.handleGenerateId();
    assertEquals(getProcessCalls(), 0, fnName);
    assertEquals(MockNotice.notices, ['id-from-title: Note already has an id (existingId).'], fnName);
}

async function testHandleGenerateId_StaleCacheExistingIdInFile() {
    const fnName = 'testHandleGenerateId_StaleCacheExistingIdInFile';
    const fileFrontmatter = { id: 'realExistingId' };
    const { plugin, getProcessCalls } = createPluginHarness({
        activeFile: { basename: 'Mein Titel' },
        cachedFrontmatter: {},
        fileFrontmatter
    });

    await plugin.handleGenerateId();
    assertEquals(getProcessCalls(), 1, fnName);
    assertEquals(fileFrontmatter.id, 'realExistingId', fnName);
    assertEquals(MockNotice.notices, ['id-from-title: Note already has an id (realExistingId).'], fnName);
}

async function testHandleGenerateId_EmptyIdOverwritten() {
    const fnName = 'testHandleGenerateId_EmptyIdOverwritten';
    const fileFrontmatter = { id: '' };
    const { plugin, getProcessCalls } = createPluginHarness({
        activeFile: { basename: 'Mein Titel' },
        cachedFrontmatter: { id: '' },
        fileFrontmatter
    });

    await plugin.handleGenerateId();
    assertEquals(getProcessCalls(), 1, fnName);
    assertEquals(fileFrontmatter.id, 'meinTitel', fnName);
    assertEquals(MockNotice.notices, ['id-from-title: Set id to "meinTitel".'], fnName);
}

async function testHandleGenerateId_CleanNote() {
    const fnName = 'testHandleGenerateId_CleanNote';
    const fileFrontmatter = { tags: ['test'] };
    const { plugin, getProcessCalls } = createPluginHarness({
        activeFile: { basename: 'Straße nach München' },
        cachedFrontmatter: { tags: ['test'] },
        fileFrontmatter
    });

    await plugin.handleGenerateId();
    assertEquals(getProcessCalls(), 1, fnName);
    assertEquals(fileFrontmatter.id, 'strasseNachMuenchen', fnName);
    assertEquals(MockNotice.notices, ['id-from-title: Set id to "strasseNachMuenchen".'], fnName);
}

async function testHandleGenerateId_SymbolsOnlyTitle() {
    const fnName = 'testHandleGenerateId_SymbolsOnlyTitle';
    const { plugin, getProcessCalls } = createPluginHarness({
        activeFile: { basename: '---!!!' },
        cachedFrontmatter: {},
        fileFrontmatter: {}
    });

    await plugin.handleGenerateId();
    assertEquals(getProcessCalls(), 0, fnName);
    assertEquals(
        MockNotice.notices,
        ['id-from-title: Could not generate a valid id from note title.'],
        fnName
    );
}

async function runAllTests() {
    testSpacesToCamelCase();
    testGermanUmlautsAndEszett();
    testDiacriticsAndExtendedLatin();
    testPunctuationAndUrlUnsafeChars();
    testPreservesExistingCamelCase();
    testEmptyAndSymbolsOnlyTitles();
    testFindExistingId();
    await testHandleGenerateId_NoActiveFile();
    await testHandleGenerateId_ExistingIdInCache();
    await testHandleGenerateId_StaleCacheExistingIdInFile();
    await testHandleGenerateId_EmptyIdOverwritten();
    await testHandleGenerateId_CleanNote();
    await testHandleGenerateId_SymbolsOnlyTitle();
    console.log('All id-from-title tests passed!');
}

runAllTests().catch((err) => {
    console.error(err);
    process.exit(1);
});
