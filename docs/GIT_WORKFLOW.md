# One repository and four branches

The ZIP is a source snapshot. If your team already has a repository, unpack into a separate directory and review the differences before importing. For a new repository, run the following in the extracted project.

```sh
git init -b main
git add .
git commit -m "Import FieldFlow baseline with AI assistance"
git remote add origin YOUR_PRIVATE_REPOSITORY_URL
git push -u origin main
```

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

After the team approves the final revision, tag it once from main.

```sh
git tag -a v1.0-submission -m "DI-322 FieldFlow submission"
git push origin v1.0-submission
```
