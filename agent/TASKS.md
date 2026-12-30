# Tasks

Who is on a task: `claims/`. What is finished: `LOG.md`. Neither is repeated here, so they cannot disagree.
Details of each task are in `PROMPT.md`.

**Gate:** T1 is done. Do not start T2 until the user has reviewed the stubs.

| ID | Task | Depends on | Owns |
|---|---|---|---|
| T1 | Comment-only stubs and `it.todo` tests | User approval | Whole tree. No other task may run alongside it. |
| T2 | Skeleton: config, database, login, create and list, base styles, first deploy | T1 and user review | Root config, `scripts/`, `src/pages/` (all files), `src/backend/` except the converter, `src/frontend/api/`, `features/auth/`, `features/docs/docs-grid/`, `features/docs/doc-management/` except `ImportButton.tsx`, `tests/documents/create`, `retrieve`, `list`, `tests/authentication`, `tests/db` |
| T3 | Editor, saving, rename, page break | T2 | `features/docs/doc-editor/`, `features/docs/doc-header/`, `src/backend/core/api/serializers.ts`, `tests/documents/update` |
| T4 | Sharing | T2 | `features/docs/doc-share/`, `src/backend/core/api/permissions.ts`, `src/pages/api/documents/[id]/accesses/`, `src/pages/api/documents/[id]/link-configuration.ts`, `tests/documents/link_configuration`, `tests/documents/document_accesses`, `tests/models_document_accesses` |
| T5 | Import `.txt` and `.md` | T3 | `src/backend/core/services/`, `features/docs/doc-management/ImportButton.tsx`, `tests/documents/create_with_file`, `tests/services_converter_services` |
| T6 | Playwright sharing flow and fixes | T3, T4, T5 | `e2e/`. Fixes elsewhere need that task's claim. |
| T7 | README, ARCHITECTURE, AI_WORKFLOW, SUBMISSION, video script, Drive folder | T6 (drafts can start after T2) | Those documents |

Once T2 is done, T3 and T4 can run at the same time. These T2 files are needed by both, so claim `shared` before editing them:
`models.ts`, `viewsets.ts`, `errors.ts`, `globals.css`, `src/pages/docs/[id]/index.tsx`, `src/pages/api/documents/`, `doc-management/api.ts` and `types.ts`.
