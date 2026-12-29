import {
    fingerprint,
    isFunction,
} from '../src/oxlint/plugins/victory/shared-utils/fingerprint.js';

function exportedNames(identifier, declaration) {
    if (
        declaration?.type === 'ExportNamedDeclaration' &&
        declaration.parent?.type === 'Program'
    ) {
        return [identifier.name];
    }
    if (declaration?.type !== 'Program') return [];

    // Accommodate source modules that declare first and export later, including aliases.
    return declaration.body.flatMap(statement =>
        statement.type === 'ExportNamedDeclaration' && !statement.source
            ? statement.specifiers
                  .filter(specifier => specifier.local?.name === identifier.name)
                  .map(specifier => specifier.exported.name ?? specifier.exported.value)
            : [],
    );
}

export default {
    meta: { name: 'registry-collector' },
    rules: {
        collect: {
            create(context) {
                function report(identifier, fn, declaration) {
                    if (identifier?.type !== 'Identifier' || !isFunction(fn)) return;
                    const names = exportedNames(identifier, declaration);
                    if (!names.length) return;
                    const signature = fingerprint(context.sourceCode, fn);
                    for (const name of names) {
                        context.report({
                            node: identifier,
                            message: JSON.stringify({ name, ...signature }),
                        });
                    }
                }

                return {
                    FunctionDeclaration(node) {
                        report(node.id, node, node.parent);
                    },
                    VariableDeclarator(node) {
                        report(node.id, node.init, node.parent.parent);
                    },
                };
            },
        },
    },
};
