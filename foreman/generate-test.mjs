#!/usr/bin/env node
// Replaced by foreman/new-test.mjs, which writes the test header without calling any AI service.
// This file stays so that branches cut before the change still pass Foreman Verify's integrity
// check: their copy of the workflow restores foreman/ from main over their own files.
console.error("foreman/generate-test.mjs was replaced. Use: node foreman/new-test.mjs \"<criterion text>\"");
process.exit(1);
