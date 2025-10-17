# Contributing to Adobe-ASE

Thank you for your interest in contributing to Adobe-ASE! This document provides guidelines and instructions for contributing.

## Development Setup

### Prerequisites

- Node.js 18.x or higher
- npm 9.x or higher

### Getting Started

1. Clone the repository:
   ```bash
   git clone https://github.com/bvkimball/adobe-ase.git
   cd adobe-ase
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run tests to verify setup:
   ```bash
   npm test
   ```

## Development Workflow

### Project Structure

```
adobe-ase/
├── src/               # Source code
│   ├── index.ts       # Main exports
│   ├── types.ts       # TypeScript type definitions
│   ├── constants.ts   # ASE format constants
│   ├── read.ts        # Reading functionality
│   ├── write.ts       # Writing functionality
│   └── utils.ts       # Utility functions
├── test/              # Test files
│   ├── ase.test.ts    # Main test suite
│   └── fixtures/      # Test ASE files
├── dist/              # Built files (generated)
└── coverage/          # Coverage reports (generated)
```

### Available Commands

- `npm run dev` - Start Vite in development mode
- `npm run build` - Build the library for production
- `npm test` - Run tests in watch mode
- `npm run test:ui` - Run tests with UI
- `npm run test:coverage` - Generate coverage report
- `npm run typecheck` - Run TypeScript type checking

### Making Changes

1. Create a new branch for your changes:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Make your changes in the `src/` directory

3. Add or update tests in `test/` directory

4. Run tests to ensure everything passes:
   ```bash
   npm test
   ```

5. Run type checking:
   ```bash
   npm run typecheck
   ```

6. Build the project:
   ```bash
   npm run build
   ```

7. Commit your changes with a descriptive message:
   ```bash
   git commit -m "feat: add support for XYZ"
   ```

### Commit Message Guidelines

We follow conventional commit format:

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `test:` - Test changes
- `refactor:` - Code refactoring
- `chore:` - Build process or tooling changes
- `perf:` - Performance improvements

Examples:
```
feat: add support for LAB color space
fix: correct CMYK to RGB conversion
docs: update API documentation
test: add tests for group parsing
```

### Code Style

- Code is formatted with Prettier (configured in package.json)
- Follow TypeScript best practices
- Write descriptive comments for complex logic
- Use functional programming style (no classes)
- Export types from types.ts
- Keep functions small and focused

### Testing Guidelines

- Write tests for all new features
- Maintain or improve code coverage
- Test both success and error cases
- Use descriptive test names
- Group related tests with `describe` blocks

Example test structure:
```typescript
describe('Feature Name', () => {
  it('should handle normal case', () => {
    // Test implementation
  });

  it('should handle error case', () => {
    // Test implementation
  });
});
```

### Adding New Color Models

If you want to add support for a new color model:

1. Add the color type to `src/types.ts`
2. Add color model constant to `src/constants.ts`
3. Implement reading logic in `src/read.ts` (`readColor` function)
4. Implement writing logic in `src/write.ts` (`writeColor` function)
5. Add comprehensive tests
6. Update documentation

## Release Workflow

Releases are handled through GitHub releases and automated via GitHub Actions.

### Creating a Release

1. Ensure all tests pass and the build succeeds:
   ```bash
   npm test
   npm run build
   ```

2. Update version in `package.json`:
   ```bash
   npm version patch  # for bug fixes
   npm version minor  # for new features
   npm version major  # for breaking changes
   ```

3. Push the version commit and tags:
   ```bash
   git push origin main
   git push origin --tags
   ```

4. Create a GitHub release:
   - Go to https://github.com/bvkimball/adobe-ase/releases/new
   - Select the tag you just pushed
   - Add release notes describing the changes
   - Click "Publish release"

5. GitHub Actions will automatically:
   - Run tests
   - Build the package
   - Publish to npm
   - Publish to GitHub Packages
   - Upload build artifacts to the release

### Automated Publishing

The publish workflow (`.github/workflows/publish.yml`) handles:

- **npm**: Publishes to the public npm registry
  - Requires `NPM_TOKEN` secret in repository settings
  - Uses npm provenance for supply chain security

- **GitHub Packages**: Publishes to GitHub Package Registry
  - Uses automatic `GITHUB_TOKEN`
  - Package scoped to `@bvkimball/adobe-ase`

- **Release Assets**: Uploads tarball to GitHub release

### Setting Up npm Publishing

To enable npm publishing, add `NPM_TOKEN` to repository secrets:

1. Generate npm token:
   - Go to https://www.npmjs.com/settings/YOUR_USERNAME/tokens
   - Create new token with "Automation" type

2. Add to GitHub:
   - Go to repository Settings > Secrets and variables > Actions
   - Create new secret named `NPM_TOKEN`
   - Paste your npm token

## Pull Request Process

1. Ensure all tests pass
2. Update documentation if needed
3. Add a clear description of changes
4. Link any related issues
5. Request review from maintainers

### PR Checklist

- [ ] Tests pass locally
- [ ] Code follows style guidelines
- [ ] Tests added/updated for changes
- [ ] Documentation updated
- [ ] Commit messages follow convention
- [ ] TypeScript types are correct
- [ ] No console.log or debug code

## Reporting Issues

When reporting issues, please include:

- Node.js version
- npm version
- Operating system
- Minimal reproduction example
- Expected vs actual behavior
- Error messages or stack traces

## Questions?

Feel free to open an issue for:
- Questions about the codebase
- Suggestions for improvements
- Discussion about new features

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
