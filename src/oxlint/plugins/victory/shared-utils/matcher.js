import { fingerprint } from './fingerprint.js';
import registry from './registry.json' with { type: 'json' };
import { findVariant } from './variants.js';

const byName = new Map();
const byHash = new Map();

function add(index, key, entry) {
    const entries = index.get(key) ?? [];
    if (!entries.includes(entry)) entries.push(entry);
    index.set(key, entries);
}

for (const entry of registry.entries) {
    add(byName, entry.name, entry);
    for (const { hash } of entry.fingerprints) add(byHash, hash, entry);
}

function unique(entries, name) {
    const exact = entries.filter(entry => entry.name === name);
    if (exact.length === 1) return exact[0];
    return entries.length === 1 ? entries[0] : null;
}

function arityMatches(fn, entry) {
    const params = fn.params;
    const min = params.reduce((count, param, index) => {
        if (
            param.type === 'RestElement' ||
            param.type === 'AssignmentPattern' ||
            param.optional
        )
            return count;
        return index + 1;
    }, 0);
    const max = params.some(param => param.type === 'RestElement') ? null : params.length;
    return entry.arities.some(([required, total]) => required === min && total === max);
}

export function matchUtility(context, name, fn, checkNames) {
    const named = byName.get(name) ?? [];
    const { hash, complexity } = fingerprint(context.sourceCode, fn);
    // Tiny expressions are often legitimate independent code (e.g. filter predicates).
    // Only recommend them by exact name or a verified alternative pattern.
    const candidates = (byHash.get(hash) ?? []).filter(
        entry => entry.name === name || complexity >= 12,
    );
    const exact = unique(candidates, name);
    if (exact) return { entry: exact, messageId: 'preferShared' };

    const variant = findVariant(context, name, fn);
    if (variant) {
        const entry = unique(byName.get(variant) ?? [], variant);
        if (entry) return { entry, messageId: 'preferShared' };
    }

    if (checkNames) {
        const entry = unique(
            named.filter(candidate => arityMatches(fn, candidate)),
            name,
        );
        if (entry) return { entry, messageId: 'reviewShared' };
    }
    return null;
}
