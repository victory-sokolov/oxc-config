import { isFunction } from '../shared-utils/fingerprint.js';
import { matchUtility } from '../shared-utils/matcher.js';

export default {
    meta: {
        type: 'suggestion',
        docs: {
            description:
                'Prefer verified shared utilities over duplicate local implementations',
        },
        schema: [
            {
                type: 'object',
                properties: { checkNames: { type: 'boolean' } },
                additionalProperties: false,
            },
        ],
        messages: {
            preferShared:
                'Consider importing {{utility}} from {{module}} instead of maintaining this duplicate implementation.',
            reviewShared:
                'Shared utility {{utility}} from {{module}} has the same name and argument count; review whether it can replace this implementation.',
        },
    },

    create(context) {
        const checkNames = context.options[0]?.checkNames ?? false;
        function check(identifier, fn) {
            if (identifier?.type !== 'Identifier' || !isFunction(fn)) return;

            const match = matchUtility(context, identifier.name, fn, checkNames);
            if (match) {
                context.report({
                    node: identifier,
                    messageId: match.messageId,
                    data: { utility: match.entry.name, module: match.entry.module },
                });
            }
        }

        return {
            FunctionDeclaration(node) {
                check(node.id, node);
            },
            VariableDeclarator(node) {
                check(node.id, node.init);
            },
        };
    },
};
