# One repository and four branches

## Recover the supplied local history

The submission ZIP includes a Git bundle alongside README.md. Run these commands in the extracted folder to restore the local history in a separate directory.

```sh
git clone -b main FieldFlow.bundle ../FieldFlow-history
cd ../FieldFlow-history
git log --oneline --decorate
git tag --list
```

The bundle records the available AI-assisted revisions. It cannot reconstruct student work from before the source ZIP. If the team already has a repository, review and integrate the source changes there without replacing its history. Keep the existing remote and actual student commits. The bundle is an export and is excluded from its own contents.

## Team workflow

Use one short-lived branch per area. Each student uses their own Git identity, creates their branch from updated main, and commits only work they actually performed.

| Area | Branch |
| --- | --- |
| Authentication | module/1-auth |
| Customers and sites | module/2-customers |
| Jobs and scheduling | module/3-jobs |
| Field reporting | module/4-field |

Example for one contributor, replacing the branch and paths as appropriate.

```sh
git switch main
git pull --ff-only
git switch -c module/4-field
git status
git add frontend/fieldflow-angular/src/app/features/field
git diff --cached
git commit -m "Explain offline retry errors on the report screen"
git push -u origin module/4-field
```

Review one pull request per branch. Verify the API contracts and run the integration suite on a disposable database after merging. Retain individual authorship. Use `git shortlog -sn --all` and the actual diffs to complete the contribution statement. Do not manufacture past commits.

The delivered local snapshot already has the v1.0-submission tag. For an independent team repository, check existing tags first. If the tag is absent, tag the approved submission commit once from main.

```sh
git tag -a v1.0-submission -m "DI-322 FieldFlow submission"
git push origin v1.0-submission
```
