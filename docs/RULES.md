# Rules

`packages/rules-data/rules.json` documents the 24 rules the engine runs. `sdk-3.4.8-executed.json` lists all 245 rule ids found in SDK 3.4.8 with
`flag` (error or warning), `context`, `gates` (when the rule applies), `failsWhen` (the guard the SDK executes) and `assertTest` (what the report prints).
When the two differ, `failsWhen` is what runs.
