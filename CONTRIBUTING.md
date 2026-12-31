# Contribute to gitdiff.zip

You can help without writing code. [Watch the example](https://gitdiff.zip/example). Which scene would you send to a friend? Which number needs a clearer explanation?

- [Report a bug](https://github.com/leonardocouy/gitdiff.zip/issues/new?template=bug.yml). Tell us what you tried and what happened.
- [Suggest a scene or improvement](https://github.com/leonardocouy/gitdiff.zip/issues/new?template=idea.yml). Show how it would work with made-up numbers.
- [Review open issues](https://github.com/leonardocouy/gitdiff.zip/issues). Small fixes can go straight to a pull request.

**Keep real activity private.** Use fictional data in issues, screenshots, recordings and tests. Never attach a calendar export, token or private project name. [Report security problems privately](SECURITY.md).

## Run the example

[Fork the repository](https://github.com/leonardocouy/gitdiff.zip/fork). Install the versions of [Node](.node-version) and [Bun](.bun-version) used by the project. Replace `YOUR-LOGIN` with your GitHub username.

```sh
git clone https://github.com/YOUR-LOGIN/gitdiff.zip.git
cd gitdiff.zip
git switch -c improve-recap
bun install --frozen-lockfile
bun run dev
```

Open [the local example](http://localhost:4321/example). Try a scene with the sound off. Check that the transcript explains the same result. The example and tests need no API keys or GitHub sign-in.

## Pick a first change

| Try this                       | Start here                                    | Check your work                                                                               |
| ------------------------------ | --------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Explain a confusing number     | [How it works](src/pages/how-it-works.astro)  | Compare the explanation with [the counting rules](CONTEXT.md).                                |
| Reproduce a calendar edge case | [Calendar tests](tests/unit/calendar.test.ts) | Run `bun test tests/unit/calendar.test.ts` with fictional dates.                              |
| Improve a scene                | [Scene templates](src/story/templates/)       | Compare the preview, transcript and exported frame. See [video checks](docs/agents/video.md). |

For a new metric, explain what it measures and where the data comes from. For example, a pull request title that starts with `fix:` does not tell us who caused a bug.

## Send a pull request

**1. Check your change.** Keep each pull request focused. For a bug, add a test that reproduces the problem when practical. Stop the development server or use a second terminal in the project directory.

```sh
bun run check
git status --short
```

For interface or video changes, also run the relevant [browser and media checks](docs/agents/quality.md).

**2. Review and push your branch.** Stage only your files. For example, if you edited the README, run `git add -- README.md`. Check the staged changes for private data before you commit.

```sh
git diff --cached
git commit && git push -u origin HEAD
```

**3. Open the pull request.** Sign in to [GitHub CLI](https://cli.github.com/) with the account that owns your fork. Run these commands to open the form in your browser with the project template.

```sh
owner=$(gh api user --jq .login)
branch=$(git branch --show-current)
gh pr create --web --repo leonardocouy/gitdiff.zip \
  --base main --head "$owner:$branch" \
  --body-file .github/PULL_REQUEST_TEMPLATE.md
```

Without GitHub CLI, [compare across forks](https://github.com/leonardocouy/gitdiff.zip/compare). Select your fork and branch as the head and `leonardocouy/gitdiff.zip:main` as the base.

Complete the [pull request template](.github/PULL_REQUEST_TEMPLATE.md). Explain what changed, why and how you tested it. For visual changes, include phone and desktop screenshots with fictional data. Select **Create pull request**.

The [agent guide](AGENTS.md) maps tasks to source files. Contributions to the application code use the [MIT license](LICENSE). Check the [third-party notices](public/licenses.txt) before adding assets.
