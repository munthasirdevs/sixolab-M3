// Templates and interactive tools use the same paths in a browser or a static folder.
export function relativeSitePath(path, root) {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  return root + path.replace(/\/(?=[?#]|$)/, '/index.html').slice(1);
}
