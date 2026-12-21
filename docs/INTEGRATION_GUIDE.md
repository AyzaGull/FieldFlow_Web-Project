# Integration and submission

1. Extract into a clean directory. Follow the root README in order. Verify health and the company date.
2. Start with a new database for each mutating test. Run tests/smoke.py, then reset before tests/browser.py. See TEST_REPORT for exact commands.
3. Compare live Swagger with API_CONTRACTS. Confirm that Planner cannot access Staff and that FieldStaff cannot read another worker’s files.
4. Verify that the office and field browser profiles are separate. Test GPS and HTTPS on the intended device. Rehearse DEMO_SCRIPT with fresh data.
5. Submit the source, database scripts, specification and diagrams, README, Swagger/contract reference, working demo and completed contribution statement. Follow the university’s submission channel and required format.
6. Check for untracked secrets, personal reports and build outputs. Keep the two sample files in storage/seed. Use GIT_WORKFLOW for the final tag.
