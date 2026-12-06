// Each .tsx file exports one React component. Smaller pieces of it may live in
// the same file, unexported. react/no-multi-comp would forbid those too.
//
// A component is a PascalCase function, or a PascalCase const holding a
// function or a call that returns a component. Type exports and other values
// don't count.

const PASCAL_CASE = /^[A-Z]/;

// Calls that return a component: `forwardRef(...)`, `React.memo(...)`,
// react-spring's `animated(...)`.
const COMPONENT_WRAPPERS = new Set(["forwardRef", "memo", "animated"]);

// TypeScript wrappers that leave the value inside unchanged.
const TYPE_WRAPPERS = new Set([
  "TSAsExpression",
  "TSSatisfiesExpression",
  "TSNonNullExpression",
]);

function calleeName(callee) {
  return callee.type === "MemberExpression"
    ? callee.property.name
    : callee.name;
}

/** Whether `value`, a declared or default-exported value, is a component. */
function isComponentValue(value) {
  while (value && TYPE_WRAPPERS.has(value.type)) value = value.expression;
  return (
    value?.type === "FunctionDeclaration" ||
    value?.type === "ArrowFunctionExpression" ||
    value?.type === "FunctionExpression" ||
    (value?.type === "CallExpression" &&
      COMPONENT_WRAPPERS.has(calleeName(value.callee)))
  );
}

/**
 * A binding is `{ node, name, value }`: a value the file declares or
 * default-exports, `name` being undefined for an anonymous default export.
 */
function isComponent({ name, value }) {
  return (
    (name === undefined || PASCAL_CASE.test(name)) && isComponentValue(value)
  );
}

/** The bindings a function or variable declaration makes. */
function bindingsOf(declaration) {
  if (declaration?.type === "FunctionDeclaration") {
    return [
      { node: declaration, name: declaration.id?.name, value: declaration },
    ];
  }
  if (declaration?.type === "VariableDeclaration") {
    return declaration.declarations
      .filter(({ id }) => id.type === "Identifier")
      .map((declarator) => ({
        node: declarator,
        name: declarator.id.name,
        value: declarator.init,
      }));
  }
  return [];
}

/** The file's exported components, in source order, each listed once. */
function exportedComponents(program) {
  const declared = new Map();
  // Each export is a binding, or `{ node, name }` naming a declared one.
  const exports = [];

  for (const statement of program.body) {
    const isExport =
      statement.type === "ExportNamedDeclaration" ||
      statement.type === "ExportDefaultDeclaration";
    const bindings = bindingsOf(isExport ? statement.declaration : statement);
    for (const binding of bindings) {
      if (binding.name) declared.set(binding.name, binding);
    }

    if (statement.type === "ExportNamedDeclaration") {
      exports.push(...bindings);
      if (!statement.source) {
        for (const specifier of statement.specifiers) {
          exports.push({ node: specifier, name: specifier.local.name });
        }
      }
    } else if (statement.type === "ExportDefaultDeclaration") {
      const { declaration } = statement;
      if (declaration.type === "Identifier") {
        exports.push({ node: statement, name: declaration.name });
      } else if (bindings.length > 0) {
        exports.push(...bindings);
      } else {
        exports.push({ node: statement, name: undefined, value: declaration });
      }
    }
  }

  // Reported where they're exported, each component once.
  const components = new Map();
  for (const exported of exports) {
    const binding =
      "value" in exported ? exported : declared.get(exported.name);
    if (binding && isComponent(binding) && !components.has(binding)) {
      components.set(binding, { node: exported.node, name: binding.name });
    }
  }
  return [...components.values()];
}

/** @type {import("eslint").Rule.RuleModule} */
const oneExportedComponent = {
  meta: {
    type: "suggestion",
    docs: { description: "Each .tsx file exports one React component." },
    schema: [],
    messages: {
      moreThanOne:
        "'{{name}}' is a second exported component. Export one component per file: move it to its own file, or stop exporting it.",
    },
  },
  create(context) {
    return {
      "Program:exit"(program) {
        for (const { node, name } of exportedComponents(program).slice(1)) {
          context.report({
            node,
            messageId: "moreThanOne",
            data: { name: name ?? "default" },
          });
        }
      },
    };
  },
};

export default oneExportedComponent;
