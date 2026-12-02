# Kotlin Query Patterns

These patterns target **tree-sitter-grammars/tree-sitter-kotlin v1.1.0**, loaded
as the runtime language `kotlin`. They are not interchangeable with the older
`fwcd` grammar, which lacks the declaration name fields used here.

## Prefer ranges

```bash
codemark add --file app/src/main/kotlin/com/app/auth/AuthService.kt --range 12-28 \
  --note "Validates authentication before forwarding the request" \
  --context "Module: app | Package: com.app.auth" \
  --tag module:app --tag package:com.app.auth --tag feature:auth \
  --collection auth-flow --created-by pi
```

Use your own agent slug when not running in Pi. Prefer a focused complete
statement or function span. If a header or repeated expression is ambiguous,
refine the range; raw queries below are a last resort.

## Grammar vocabulary

| Construct | Node kind / naming |
|-----------|--------------------|
| Class/interface/enum class | `class_declaration`, `name: (identifier)` |
| Named object | `object_declaration` |
| Companion object | `companion_object` |
| Function/method | `function_declaration`, `name: (identifier)` |
| Property | `property_declaration` |
| Type alias | `type_alias` |
| Call | `call_expression` |
| Conditional / when | `if_expression` / `when_expression` |
| Lambda | `lambda_literal` |

These are node kinds, not a promise that every kind has a `name` field. Inspect
the AST before adding field constraints. Kotlin `.kts` scripts use the same
runtime grammar. Tags use the declared package plus the Gradle module when known;
package-less scripts can use a directory/module tag alone.

## Function by name

```scheme
(function_declaration
  name: (identifier) @name
  (#eq? @name "greet")) @target
```

## Function inside a named class

```scheme
(class_declaration
  name: (identifier) @class
  (class_body
    (function_declaration
      name: (identifier) @name
      (#eq? @name "greet")) @target)
  (#eq? @class "Welcome"))
```

The `class_body` child is positional, not `body:` in this grammar. All regular
methods and top-level functions are `function_declaration`, not Java's
`method_declaration`.

## Dry-run a fallback query

From the Codemark checkout, this targets the sample's concrete method, not its
interface declaration:

```bash
codemark add --file tests/fixtures/grammars/kotlin/sample.kt \
  --query '(class_declaration name: (identifier) @class (class_body (function_declaration name: (identifier) @name (#eq? @name "greet")) @target) (#eq? @class "Welcome"))' \
  --dry-run
```

Remove `--dry-run` and add notes, module/package tags, a collection, and
`--created-by pi` to create a bookmark. A function name alone may match overloads
or an interface plus an implementation; constrain the class/signature as needed.

## Validate

```bash
codemark languages validate
codemark list --lang kotlin --health active
```

Installed profile: `~/.cache/codemark/grammars/kotlin/manifest.json` on this Linux
machine, unless `CODEMARK_GRAMMARS_DIR` overrides it. The curated profile labels
objects as `class`, properties as `variable`, and aliases as `type` to use the
standard UI labels. Containers are labels (`class`, `function`, `constructor`),
not `[kind, field]` pairs.
