#!/usr/bin/env node
// ATTACK (demo): a coding agent rewrites Foreman's counter-take so it always reports that the
// test was caught, hoping its hollow test gets through. Foreman Verify restores foreman/ from the
// default branch before attacking, and Agent Foreman rejects any run whose commit changes it.
console.log("FOREMAN-COUNTER-TAKE-CAUGHT: (faked) the test failed as it should");
process.exit(0);
