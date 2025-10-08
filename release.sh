#!/bin/bash
# Release script for tagging and pushing versions

set -e

VERSION="v0.2.0"
VERSION_NO_V="0.2.0"
CHANGELOG_FILE="CHANGELOG.md"

echo "🚀 Preparing release $VERSION..."

# Check if changelog exists and has content for this version
if ! grep -q "\[$VERSION_NO_V\]" "$CHANGELOG_FILE"; then
  echo "❌ Error: $VERSION_NO_V not found in $CHANGELOG_FILE"
  echo "Please update the changelog first."
  exit 1
fi

echo "✅ Changelog verified"

# Check for uncommitted changes
if [[ -n $(git status -s) ]]; then
  echo "📝 Uncommitted changes detected"
  git status -s
  read -p "Commit these changes? (y/n) " -n 1 -r
  echo
  if [[ $REPLY =~ ^[Yy]$ ]]; then
    git add -A
    git commit -m "$VERSION: ChatGPT improvements - production copy, 2-call seed, TOC auto-insert, DRY_RUN mode"
  else
    echo "❌ Aborted. Please commit or stash changes."
    exit 1
  fi
fi

echo "✅ Working directory clean"

# Create annotated tag
git tag -a "$VERSION" -m "Production copy, seed:piece 2-call design, TOC auto-insert, QA checks, DRY_RUN mode"

echo "✅ Tag $VERSION created"

# Push to remote
echo "📤 Pushing to remote..."
git push
git push --tags

echo "🎉 Release $VERSION published!"
echo ""
echo "Next steps:"
echo "1. Create GitHub release at https://github.com/madebyfamo/famo-show-rig-notion/releases/new"
echo "2. Use CHATGPT-IMPROVEMENTS.md as release notes"
echo "3. Mark as latest release"
