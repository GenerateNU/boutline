import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Every if/else/for/while body gets braces, including one-liners.
      curly: ["error", "all"],
      "brace-style": ["error", "1tbs", { allowSingleLine: false }],
      // Pages name their props as `interface XProps extends PageProps<...> {}`.
      "@typescript-eslint/no-empty-object-type": [
        "error",
        { allowInterfaces: "with-single-extends" },
      ],
      "no-restricted-syntax": [
        "error",
        // An array rendered as JSX children is declared as a const first, not built inline:
        // [4, 2, 1], Array.from({ length }), Array(n), directly or one or two calls down a
        // `.map(...)` chain. Array.from(iterable) copies data that already exists, so it passes.
        ...[
          "",
          "CallExpression > MemberExpression.callee > ",
          "CallExpression > MemberExpression.callee > CallExpression.object > MemberExpression.callee > ",
        ].map((chain) => ({
          selector: `:matches(JSXElement, JSXFragment) > JSXExpressionContainer > ${chain}:matches(ArrayExpression, CallExpression[callee.object.name='Array'][arguments.0.type='ObjectExpression'], :matches(CallExpression, NewExpression)[callee.name='Array'])${chain && ".object"}`,
          message:
            "Declare this array as a const outside the return block and render from that const.",
        })),
        {
          selector:
            "JSXExpressionContainer > CallExpression[callee.property.name='map'] JSXExpressionContainer > CallExpression[callee.property.name='map']",
          message:
            "Render the inner list from a helper component in the same file instead of nesting maps.",
        },
        {
          // A map callback, or any function written in JSX, with its own statements before
          // returning JSX is a component written inline.
          selector:
            ":matches(CallExpression[callee.property.name='map'] > :function, JSXExpressionContainer :function) > BlockStatement > ReturnStatement:has(JSXElement, JSXFragment)",
          message:
            "Declare this item as a component at the top level of the file and render it from the map.",
        },
        {
          // Covers JSX attributes too, like an `items={tabs.map(...)}` that builds each item.
          selector:
            "JSXExpressionContainer :function > BlockStatement > :matches(VariableDeclaration, FunctionDeclaration)",
          message:
            "Don't declare variables or functions inside JSX. Compute the value in a top-level function or a const before the return block.",
        },
      ],
      // Components are declared at the top level of a file, never inside another component.
      // Render functions passed as props (wrapMenuButton) stay allowed.
      "react/no-unstable-nested-components": ["error", { allowAsProps: true }],
      "react/forbid-elements": [
        "error",
        {
          forbid: [
            {
              element: "button",
              message:
                "use the Button primitive (variant={null} size={null} leaves the styling to you)",
            },
            { element: "input", message: "use the Input primitive" },
            { element: "textarea", message: "use the Textarea primitive" },
            { element: "select", message: "use the Select or SelectField primitive" },
          ],
        },
      ],
    },
  },
  // The primitives are where the raw elements get wrapped.
  {
    files: ["src/components/primitives/**"],
    rules: {
      "react/forbid-elements": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Jest coverage output.
    "coverage/**",
  ]),
]);

export default eslintConfig;
