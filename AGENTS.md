# Agent entry point — captains-bridge

`lib/` defines inventory, skills, and assignments. `scripts/` contains the capability-inventory test entry point. Read [README.md](README.md) for project scope.

## Verify locally

Use Node.js 18+ from a clean checkout. Run only the fixture commands below; report the exact revision, results and any skips.

```sh
npm test
node scripts/capability-inventory.test.mjs
```

## Boundaries

Use synthetic inventory with explicit scope. A matching skill or assignment is a planning result, not authorization, live tool access, or evidence that an action executed.
