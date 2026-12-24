#!/bin/sh
set -eu
cd "$(git rev-parse --show-toplevel)"
git fetch origin gh-pages
previous=$(git rev-parse FETCH_HEAD)
npm run verify:pages
test -f dist/.nojekyll
test -f dist/index.html

# A separate index keeps the source branch and any staged changes intact.
state=$(mktemp -d)
trap 'rm -f "$state/index"; rmdir "$state"' EXIT
export GIT_INDEX_FILE="$state/index"
git read-tree --empty
git add -f dist
tree=$(git write-tree --prefix=dist/)
if [ "$tree" = "$(git rev-parse "$previous^{tree}")" ]; then
  echo 'GitHub Pages already has this build.'
  exit 0
fi
commit=$(git commit-tree "$tree" -p "$previous" -m "Publish GiggleKnit from $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
