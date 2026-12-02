# C++ Query Patterns

These patterns target **tree-sitter/tree-sitter-cpp v0.23.4**, loaded as runtime
language `cpp`. The installed extensions include source files, headers, and
`.ipp`/`.tpp` template includes. `.h` is treated as C++, not as a separate C
language installation.

## Prefer ranges

```bash
codemark add --file src/auth/service.cpp --range 12-28 \
  --note "Validates authentication before dispatch" \
  --context "Module: auth | Namespace: app::auth" \
  --tag module:auth --tag namespace:app::auth --tag feature:auth \
  --collection auth-flow --created-by pi
```

Use your own agent slug when not running in Pi. Infer the module from the build
target or source directory and verify the namespace in source. Do not invent a
namespace for global code. Raw queries are a fallback for ambiguous ranges.

## Grammar vocabulary

| Construct | Node kind / naming |
|-----------|--------------------|
| Namespace | `namespace_definition`, `name: (namespace_identifier)` for a simple name |
| Class / struct / union | `class_specifier` / `struct_specifier` / `union_specifier` |
| Enum | `enum_specifier` |
| Function/method definition | `function_definition`, name under `declarator` |
| Function signature | `function_declarator`, name under `declarator` |
| Template | `template_declaration` |
| Type alias | `alias_declaration` or `type_definition` |
| Call | `call_expression` |
| Conditional | `if_statement` |

## Declarator chains matter

Do **not** write `(function_definition name: (identifier))`: this kind has no
`name` field. Typical paths are:

```text
free function: function_definition -> declarator: function_declarator
                                   -> declarator: identifier
inline method: function_definition -> declarator: function_declarator
                                   -> declarator: field_identifier
```

Pointer/reference return types, parentheses, and qualified out-of-class names
can add wrappers. The rebuilt generator preserves these hops automatically.
A `reference_declarator` may wrap its child positionally rather than through a
`declarator` field. Inspect the AST before hand-writing these cases.

## Simple free function

```scheme
(function_definition
  declarator: (function_declarator
    declarator: (identifier) @name)
  (#eq? @name "run")) @target
```

## Inline method

```scheme
(class_specifier
  name: (type_identifier) @class
  body: (field_declaration_list
    (function_definition
      declarator: (function_declarator
        declarator: (field_identifier) @name)
      (#eq? @name "greet")) @target)
  (#eq? @class "Welcome"))
```

These examples apply to ordinary signatures. Constructors, operators, destructors,
overloads, and qualified definitions may have different declarators and require
more constraints; a method name alone is not an overload discriminator.

## Dry-run a fallback query

From the Codemark checkout:

```bash
codemark add --file tests/fixtures/grammars/cpp/sample.cpp \
  --query '(class_specifier name: (type_identifier) @class body: (field_declaration_list (function_definition declarator: (function_declarator declarator: (field_identifier) @name) (#eq? @name "greet")) @target) (#eq? @class "Welcome"))' \
  --dry-run
```

Remove `--dry-run` and add notes, module/namespace tags, a collection, and
`--created-by pi` to create a bookmark. Check that a raw query selects exactly
the intended target before saving.

## Validate

```bash
codemark languages validate
codemark list --lang cpp --health active
```

Installed profile: `~/.cache/codemark/grammars/cpp/manifest.json` on this Linux
machine, unless `CODEMARK_GRAMMARS_DIR` overrides it. Curated profile labels map
class/struct/union kinds to `class`, aliases/templates to `type`, and declarations
to `variable`. Containers use standard labels, not field-name pairs.
