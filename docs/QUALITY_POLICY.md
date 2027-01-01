# Quality

Always retain the source. Safe is the default. JSON compaction is value preserving but the exact whitespace cannot be reconstructed from the output. Folded logs are display summaries. Eligible prefixes include INFO, [INFO], DEBUG and TRACE. Common error and warning keywords prevent folding, but keyword rules can miss diagnostics. Do not rely on line offsets, timestamps inferred from order, or raw counts after folding. Compare actual task outcomes before recommending a rule. All transformations fall back when the new token count is equal or higher.

Smart prompt conservatively recognizes layout keywords, ambiguous fences and exact block matches. This check cannot recognize all languages, source formats or user intent. Data equality cannot guarantee model equivalence. When in doubt use the original. Regression-test new modes on diverse tasks before enabling them for forwarding.
