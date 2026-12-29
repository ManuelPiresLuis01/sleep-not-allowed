# Contributing to sleep-not-allowed

Thank you for your interest in contributing to `sleep-not-allowed`! Contributions
of all sizes are welcome, including bug reports, documentation improvements,
tests, and code changes.

## Before you start

1. Check the existing issues and pull requests to see whether the problem or
   proposal has already been discussed.
2. For a bug, open an issue with clear reproduction steps and the expected and
   actual behavior.
3. For a significant change, open an issue first to discuss the scope and
   approach. This helps avoid duplicated or incompatible work.
4. Do not include credentials, tokens, private URLs, or other sensitive data in
   issues, commits, tests, or pull requests.

## Development setup

1. Install a supported Node.js version and npm.
2. Fork the repository on GitHub, then clone your fork:

   ```bash
   git clone https://github.com/<your-github-username>/sleep-not-allowed.git
   cd sleep-not-allowed
   ```

3. Add the upstream repository and fetch its branches:

   ```bash
   git remote add upstream https://github.com/ManuelPiresLuis01/sleep-not-allowed.git
   git fetch upstream
   ```

4. Install the locked dependencies:

   ```bash
   npm ci
   ```

## Branching workflow: Gitflow

All contributions must follow Gitflow. Do not commit directly to `main` or
`dev`.

- `main` contains released, stable code.
- `dev` is the integration branch for the next release.
- `feature/<short-description>` branches start from `dev` and merge back into
  `dev`.
- `bugfix/<short-description>` branches start from `dev` and merge back into
  `dev` for fixes intended for the next release.
- `release/<version>` branches start from `dev`. Use them to prepare and
  stabilize a release; merge the finished release into both `main` and `dev`.
- `hotfix/<short-description>` branches start from `main`. Merge a completed
  hotfix into both `main` and `dev`.

For a typical feature or bug fix:

1. Update your local `dev` branch:

   ```bash
   git fetch upstream
   git switch dev
   git pull --ff-only upstream dev
   ```

2. Create a branch from `dev`:

   ```bash
   git switch -c feature/<short-description>
   ```

   Use `bugfix/<short-description>` instead for a fix to be included in the
   next release.

3. Make focused changes, add or update tests, and update documentation when
   behavior or usage changes.
4. Run the checks listed below. Review your changes and remove unrelated edits.
5. Commit your work with a clear, concise message describing the change.
6. Push your branch to your fork and open a pull request against upstream
   `dev`. Explain the motivation, summarize the changes, and list the checks
   you ran.
7. Address review feedback with additional commits on the same branch. Do not
   force-push unless a maintainer asks you to.

For release and hotfix branches, coordinate with a maintainer before opening
pull requests so that the required merges into both long-lived branches are
handled consistently.

## Checks before opening a pull request

Every addition must include at least one automated test case that covers the
new or changed behavior. A contribution without its corresponding automated
test is not complete.

Run these commands from the repository root:

```bash
npm run format:check
npm run build
npm test
node test/test-server.mjs
```

If formatting checks fail because of your changes, run `npm run format`, review
the resulting diff, and run the checks again.

## Code and pull request guidelines

- Keep changes focused and consistent with the existing TypeScript and project
  conventions.
- Include at least one automated test case with every addition, including new
  features and bug fixes. The test must cover the behavior introduced or
  changed.
- Preserve existing behavior unless the change intentionally updates it; call
  out intentional behavior changes in the pull request.
- Update the README or other relevant documentation when public behavior,
  configuration, or usage changes.
- Do not add dependencies unless they are needed; explain new dependencies in
  the pull request.
- Keep pull requests small enough to review, and link related issues.
- Be respectful and constructive in discussions and reviews.

## Reporting security issues

Do not publish details of a suspected vulnerability in a public issue. Contact
the repository owner privately through GitHub so it can be assessed and
addressed responsibly.

## Contributors

<table>
  <tr>
    <td align="center">
      <a href="https://www.manuelpiresluis.site">
        <img src="https://avatars.githubusercontent.com/u/166626626?v=4" width="120" height="120" alt="Manuel Pires Luís" style="border-radius: 50%; object-fit: cover;" />
        <br />
        <sub><b><a href="https://github.com/ManuelPiresLuis01/">Manuel Pires Luís</a></b></sub>
      </a>
      <br />
      Software Engineer &amp; QA
    </td>
  </tr>
</table>

## License

By contributing, you agree that your contributions will be distributed under
the project's MIT License.
