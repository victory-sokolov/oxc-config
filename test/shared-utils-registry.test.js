import assert from 'node:assert/strict';
import { test } from 'node:test';

import registry from '../src/oxlint/plugins/victory/shared-utils/registry.json' with { type: 'json' };

test('contains unique callable exports from both package entry points', () => {
    assert.match(registry.version, /^\d+\.\d+\.\d+/);
    const identifiers = new Set(
        registry.entries.map(entry => entry.module + ':' + entry.name),
    );
    assert.equal(identifiers.size, registry.entries.length);
    for (const [name, module] of [
        ['chunk', '@vsokolov/utils'],
        ['debounce', '@vsokolov/utils'],
        ['tryCatch', '@vsokolov/utils'],
        ['readJsonFile', '@vsokolov/utils/node'],
        ['atomicWriteFile', '@vsokolov/utils/node'],
    ]) {
        assert.ok(identifiers.has(module + ':' + name));
    }
});

test('each generated entry contains a fingerprint and valid callable arities', () => {
    for (const entry of registry.entries) {
        assert.ok(entry.fingerprints.length, 'Missing fingerprint for ' + entry.name);
        for (const { hash, complexity } of entry.fingerprints) {
            assert.match(hash, /^[a-f0-9]{64}$/);
            assert.ok(Number.isInteger(complexity) && complexity > 0);
        }
        assert.ok(entry.arities.length);
        for (const [min, max] of entry.arities) {
            assert.ok(Number.isInteger(min) && min >= 0);
            assert.ok(max === null || (Number.isInteger(max) && max >= min));
        }
    }
});
