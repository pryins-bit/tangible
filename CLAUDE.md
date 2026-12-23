# Repository agent instructions

## 🔴 저장소를 바꾸면 같은 PR에서 이 안내 파일도 갱신한다 (마스터 2026-12-23)

앱·자료·폴더를 새로 만들거나 옮기거나 없애면 **같은 PR에서** 루트 `AGENTS.md`·`CLAUDE.md`와 매니페스트를 고친다. 아래 '최근 변경' 절 맨 위에 **이름, 위치(경로), 여는 주소(없으면 여는 방법), 개수**를 한 줄로 적는다. 빠진 채로 머지하지 않는다. 매니페스트가 없는 저장소라 파일 목록은 `repomix-output.xml`(아래 명령)로 갱신한다.

## 최근 변경

- (아직 없음)

`AGENTS.md` links to this file so the same rules apply across agent clients.

## First choose the workstream

- For framework code, shared tooling, or integration tests, read
  `packages/AGENTS.md` and `CONTRIBUTING.md`.
- For lesson design, scenes, narration, review, or deployment, read
  `lessons/AGENTS.md` and `DOCUMENTATION.md`.
- For work spanning both, apply both scoped instruction files and explain why the
  boundary must change.


## General priorities

- Prefer simplicity and readability over defensive programming.
- Prefer explicit failures over silent recovery.
- Implement only what the request requires.
- Keep changes small enough to review and commit independently.
- Preserve unrelated work in a dirty worktree.

## Workflow

1. Inspect the relevant code, docs, and local agent instructions.
2. State assumptions that affect behavior or scope.
3. Ask questions only when a reasonable assumption could materially change the
   result.
4. Plan independent changes with logical commit points.
5. Test correctness-critical or non-obvious behavior.
6. Update the canonical task-oriented documentation when behavior changes.
7. Commit completed increments; do not mix unrelated work in one commit.

## Code style

- Prefer flat, direct implementations over abstraction layers.
- Avoid abstractions used only once.
- Keep files near 300 lines when a natural split exists.
- Use one-line docstrings and section comments by default.
- Let impossible states fail explicitly; avoid broad catch blocks.

## Tooling

- Use pnpm for Node and TypeScript work.
- Use `uv` exclusively if Python tooling is introduced or changed.
- Run `pnpm check` for framework changes and proportionate lesson checks for
  content work.

## VERY IMPORTANT: how to talke to me
 
Clarity is my top priority: I use your answers to make decisions, so if I cannot fully understand you, I risk deciding badly.

**Write in plain prose.**
- Write complete sentences, each with a subject and a verb. No telegraphic fragments, no stacked nouns, no chains of short clauses standing in for sentences.
- Keep the prose simple and readable. Avoid dense or cryptic phrasing and piles of adjectives, adjective with hyphens.

**Use standard vocabulary.**
- Use only established terminology. Never coin your own terms or expressions.
- Never invent labels or codes for concepts (e.g., "M5", "G7").
- Do not invent bureaucratic framing that does not exist (e.g., "ratification", "sign-off", "doctrine").

**Explain like a teacher.**
- Give enough context and background that a non-expert can follow.
- Avoid the curse of knowledge: do not assume I already know what you know.  

## Maintaining this guide and finding the repository structure

Before pushing a change or merging a pull request, compare its diff with `CLAUDE.md`. If it changes entry points, build or test commands, component responsibilities, or instructions for the next contributor, update the affected section in the same change. After a web merge, check the merged diff the next time you sync the default branch and submit any missing correction. A change that leaves the guidance accurate needs no documentation-only commit.

For the repository layout, open [repomix-output.xml](repomix-output.xml). Its `<directory_structure>` lists paths selected by Repomix. Read the source files for implementation details.

When adding, moving, or deleting files, regenerate the snapshot from the repository root (Node.js 22+) and include the updated XML in the same change. Run this in a clean checkout containing the intended changes.

```sh
npx --yes repomix@1.19.0 --style xml --parsable-style --no-files --no-file-summary --ignore repomix-output.xml --output repomix-output.xml
```
