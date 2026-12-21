# FieldFlow • DI-322 Web Technologies

## Run the application

1. Extract the entire folder. Install the prerequisites in [README.md](README.md). Start MySQL.
2. On a fresh demo database, run the three scripts in README section 1. **The schema script deletes existing FieldFlow tables.** Skip this step if your demo data is already set up.
3. On Windows, double-click **Start-FieldFlow.cmd**. On any supported platform, run `node start.mjs` in this folder. The first run downloads dependencies. The launcher checks the database connection and Angular proxy. It never resets your database.
4. When the terminal says FieldFlow is ready, open [the app](http://localhost:4200) and [Swagger](http://localhost:5080/swagger). Keep this terminal open. Stop both services with Ctrl+C.

Use separate browser profiles for the two roles. The administrator signs in with `admin@fieldflow.test` and `Admin@123`. Ayesha signs in with `ayesha.khan@fieldflow.test` and `Staff@123`. Job 2 is ready for her report. These are local demo accounts.

## Submission index

| Item | Location |
| --- | --- |
| Specification | [Printable overview](docs/FieldFlow_Specification.pdf), [full requirements](docs/PROJECT_SPECIFICATION.md), [19 screens](docs/WIREFRAMES.md) |
| Architecture picture | [Architecture](docs/diagrams/architecture.png), [ER diagram](docs/diagrams/er-diagram.png), [state diagram](docs/diagrams/job-state.png) |
| Git history | FieldFlow.bundle at the ZIP project root. Restore it using [Git instructions](docs/GIT_WORKFLOW.md). It contains only the available local commits. |
| Setup and troubleshooting | [README](README.md) |
| API | [Live Swagger](http://localhost:5080/swagger), [offline JSON](docs/swagger.json), [contracts](docs/API_CONTRACTS.md) |
| Team record | [Fillable form](docs/Contribution_Statement.pdf) or [Markdown template](docs/CONTRIBUTION_STATEMENT.md) |
| Demonstration | [Five-minute script](docs/DEMO_SCRIPT.md), [viva guide](docs/VIVA_GUIDE.md), [test evidence](docs/TEST_REPORT.md) |

## Before handing in

Fill in the contribution form with the actual team, roll numbers, percentages, work, commit IDs, signatures and repository link. Save your filled copy. Preserve your original student repository and history if one exists. Test the phone over trusted HTTPS before presenting. The source archive does not publish a repository or submit anything to the course portal.
