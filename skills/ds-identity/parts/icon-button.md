<!-- recipes -->
| `iconButton` | `IconButton.tsx` | `stateLayer`, `icon` | `variant`, `size`, `shape`, `press`, `container` |

<!-- rules -->
- An icon button's variant needs a rule for `selection: "selected"`, or a
  toggle looks the same on and off, and for `container: "none"`, or
  `isContained={false}` changes nothing; a transparent one needs
  `isDisabled: true` too, or it turns grey when disabled. Nothing warns of
  these.
