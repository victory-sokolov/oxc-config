import { createHash } from 'node:crypto';

// Keep executable AST structure, but ignore source locations, comments and TS-only syntax.
const ignored = new Set([
    'parent',
    'range',
    'loc',
    'start',
    'end',
    'raw',
    'typeAnnotation',
    'returnType',
    'typeParameters',
    'typeArguments',
    'declare',
    'definite',
    'accessibility',
    'abstract',
    'readonly',
    'override',
]);
const transparentTypes = new Set([
    'TSAsExpression',
    'TSTypeAssertion',
    'TSNonNullExpression',
    'TSSatisfiesExpression',
    'TSInstantiationExpression',
]);

export function isFunction(node) {
    return (
        ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(
            node?.type,
        ) && Boolean(node.body)
    );
}

function collectBindings(scope, locals, external) {
    for (const variable of scope.variables) {
        if (variable.identifiers.length === 0) continue;
        const binding = Symbol(variable.name);
        for (const identifier of variable.identifiers) {
            locals.set(identifier.range[0], binding);
        }
        for (const { identifier } of variable.references) {
            locals.set(identifier.range[0], binding);
        }
    }

    for (const reference of scope.through) {
        const definition = reference.resolved?.defs[0];
        let origin = 'global';
        if (definition?.type === 'ImportBinding') {
            origin = [
                'import',
                definition.parent?.source?.value,
                definition.node?.imported?.name ?? definition.node?.type,
            ];
        } else if (definition) {
            origin = 'external-local';
        }
        external.set(reference.identifier.range[0], origin);
    }
    for (const child of scope.childScopes) {
        collectBindings(child, locals, external);
    }
}

function isPropertyName(parent, key) {
    return (
        (key === 'property' && parent?.type === 'MemberExpression' && !parent.computed) ||
        (key === 'key' && !parent?.computed) ||
        key === 'label'
    );
}

export function fingerprint(sourceCode, fn) {
    const locals = new Map();
    const external = new Map();
    collectBindings(sourceCode.getScope(fn), locals, external);
    const canonicalIds = new Map();
    let complexity = 0;

    function normalize(value, parent, key) {
        if (typeof value === 'bigint') return ['bigint', String(value)];
        if (value === null || typeof value !== 'object') return value;
        if (Array.isArray(value)) return value.map(item => normalize(item, parent, key));
        if (value instanceof RegExp) return [value.source, value.flags];

        if (transparentTypes.has(value.type)) {
            return normalize(value.expression, parent, key);
        }
        if (value.type) complexity += 1;

        if (value.type === 'Identifier') {
            if (isPropertyName(parent, key)) return ['property', value.name];
            const binding = locals.get(value.range[0]);
            if (binding) {
                if (!canonicalIds.has(binding))
                    canonicalIds.set(binding, canonicalIds.size);
                return ['local', canonicalIds.get(binding)];
            }
            return [
                'identifier',
                value.name,
                external.get(value.range[0]) ?? 'unresolved',
            ];
        }

        const result = {};
        for (const property of Object.keys(value).sort()) {
            if (
                ignored.has(property) ||
                value[property] === undefined ||
                value[property] === null
            )
                continue;
            result[property] = normalize(value[property], value, property);
        }
        return result;
    }

    // Equivalent block and expression return forms share a fingerprint. Keep async,
    // generators and arrow/function semantics separate; do not normalize free names.
    const body =
        fn.body.type === 'BlockStatement'
            ? fn.body
            : {
                  type: 'BlockStatement',
                  body: [{ type: 'ReturnStatement', argument: fn.body }],
              };
    const shape = [
        fn.type === 'ArrowFunctionExpression' ? 'arrow' : 'function',
        Boolean(fn.async),
        Boolean(fn.generator),
        normalize(fn.params, fn, 'params'),
        normalize(body, fn, 'body'),
    ];
    return {
        hash: createHash('sha256').update(JSON.stringify(shape)).digest('hex'),
        complexity,
    };
}
