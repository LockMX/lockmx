// Source: 01-app/03-api-reference/03-file-conventions/parallel-routes.md
// (bundled Next.js docs), "Modals": every other page matches this empty page,
// so a link from the panel to any of them closes the panel. Named as the
// group's own catch-all (`[...rest]`): two catch-alls with different names on
// one level are ambiguous to the build.
export default function NoPanel() {
  return null;
}
