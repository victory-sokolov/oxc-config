// Match only complete, simple implementations of verified @vsokolov/utils exports.
const typeGuards = {
    isBoolean: 'boolean',
    isFunction: 'function',
    isNumber: 'number',
    isString: 'string',
};

function isIdentifier(node, name) {
    return node?.type === 'Identifier' && node.name === name;
}

function isGlobal(context, node, name) {
    if (!isIdentifier(node, name)) {
        return false;
    }

    // Built-ins can be shadowed in any enclosing lexical scope.
    for (let scope = context.sourceCode.getScope(node); scope; scope = scope.upper) {
        const variable = scope.set.get(name);
        if (variable) {
            return variable.defs.length === 0;
        }
    }
    return true;
}

function returnedExpression(body) {
    if (!body || body.type !== 'BlockStatement') {
        return body;
    }

    const [statement] = body.body;
    return body.body.length === 1 && statement.type === 'ReturnStatement'
        ? statement.argument
        : null;
}

function isSetConstruction(context, node, parameter) {
    return (
        node?.type === 'NewExpression' &&
        isGlobal(context, node.callee, 'Set') &&
        node.arguments.length === 1 &&
        isIdentifier(node.arguments[0], parameter)
    );
}

function isUnique(context, expression, parameter) {
    if (expression.type === 'ArrayExpression' && expression.elements.length === 1) {
        const [element] = expression.elements;
        return (
            element?.type === 'SpreadElement' &&
            isSetConstruction(context, element.argument, parameter)
        );
    }

    return (
        expression.type === 'CallExpression' &&
        !expression.optional &&
        expression.callee.type === 'MemberExpression' &&
        !expression.callee.computed &&
        !expression.callee.optional &&
        isGlobal(context, expression.callee.object, 'Array') &&
        isIdentifier(expression.callee.property, 'from') &&
        expression.arguments.length === 1 &&
        isSetConstruction(context, expression.arguments[0], parameter)
    );
}

function executorCall(executor) {
    if (
        !['ArrowFunctionExpression', 'FunctionExpression'].includes(executor?.type) ||
        executor.async ||
        executor.generator ||
        executor.params.length !== 1 ||
        executor.params[0].type !== 'Identifier'
    ) {
        return null;
    }

    const body = executor.body;
    if (body.type !== 'BlockStatement') {
        return body;
    }

    const [statement] = body.body;
    return body.body.length === 1 && statement.type === 'ExpressionStatement'
        ? statement.expression
        : null;
}

function isWait(context, expression, parameter) {
    if (
        expression.type !== 'NewExpression' ||
        !isGlobal(context, expression.callee, 'Promise') ||
        expression.arguments.length !== 1
    ) {
        return false;
    }

    const [executor] = expression.arguments;
    const call = executorCall(executor);

    return (
        call?.type === 'CallExpression' &&
        !call.optional &&
        // A callback named like the outer parameter would shadow that parameter.
        executor.params[0].name !== parameter &&
        executor.id?.name !== parameter &&
        isGlobal(context, call.callee, 'setTimeout') &&
        call.arguments.length === 2 &&
        isIdentifier(call.arguments[0], executor.params[0].name) &&
        isIdentifier(call.arguments[1], parameter)
    );
}

function isTypeGuard(name, expression, parameter) {
    if (
        !Object.hasOwn(typeGuards, name) ||
        expression.type !== 'BinaryExpression' ||
        expression.operator !== '==='
    ) {
        return false;
    }

    return [
        [expression.left, expression.right],
        [expression.right, expression.left],
    ].some(
        ([operand, literal]) =>
            operand.type === 'UnaryExpression' &&
            operand.operator === 'typeof' &&
            isIdentifier(operand.argument, parameter) &&
            literal.type === 'Literal' &&
            literal.value === typeGuards[name],
    );
}

function findUtility(context, name, fn) {
    if (
        ![
            'FunctionDeclaration',
            'FunctionExpression',
            'ArrowFunctionExpression',
        ].includes(fn?.type) ||
        fn.async ||
        fn.generator ||
        fn.params.length !== 1 ||
        fn.params[0].type !== 'Identifier'
    ) {
        return null;
    }

    const expression = returnedExpression(fn.body);
    if (!expression) {
        return null;
    }

    const parameter = fn.params[0].name;
    if (isUnique(context, expression, parameter)) {
        return 'unique';
    }
    if (isWait(context, expression, parameter)) {
        return 'wait';
    }
    if (isTypeGuard(name, expression, parameter)) {
        return name;
    }
    return null;
}

export default {
    meta: {
        type: 'suggestion',
        docs: {
            description:
                'Prefer verified shared utilities over duplicate local implementations',
        },
        schema: [],
        messages: {
            preferShared:
                'Consider importing {{utility}} from @vsokolov/utils instead of maintaining this duplicate implementation.',
        },
    },

    create(context) {
        function check(identifier, fn) {
            if (identifier?.type !== 'Identifier') {
                return;
            }

            const utility = findUtility(context, identifier.name, fn);
            if (utility) {
                context.report({
                    node: identifier,
                    messageId: 'preferShared',
                    data: { utility },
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
