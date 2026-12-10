# Browser-test targets for this module, sourced by the shared runner
# (~/Sites/0_ss-mods-maintenance/tools/browser/run.sh) and by .github/workflows/browser-tests.yml.
# Plain bash assignments only. CI tests only the targets with an empty SS<n>_SRC_REF (= this
# checkout).
# Ports are assigned in ~/Sites/0_ss-mods-maintenance/tools/browser/PORTS.md; take new ones there.

BROWSER_PACKAGE="restruct/silverstripe-shortcodable"

# This branch (v4, 4.x) requires framework ^4 || ^5 with simpler ~0.2. SS5 only: Silverstripe 4 is
# end of life and not installable with Composer's advisory blocking on (a standing rule), so it is
# not a target. main (5.x) tests its own SS5 and SS6 code with its own copy of these specs; this
# copy tests the 4.x code on SS5. Same package and target as main, so the same port.
BROWSER_TARGETS="ss5"

# Specs: main's dialog, endpoint, names and selection specs, as they are (the 4.x line has the same
# dialog, placeholder endpoint and the backported #11 and GHSA-c6p4-wpcv-vj6x fixes). Not copied,
# because they check 5.x behaviour this line does not have (both fail here, checked 2026-12-10):
# close-parent.spec.ts (shortcode_close_parent as rewritten in 5.2.0, #8 and #9) and editor.spec.ts
# (its first test needs client/dist/styles/editor.css, which only main ships).

SS5_RECIPE="^5"
SS5_PHP="8.3"
SS5_PORT="8897"
SS5_SRC_REF=""

# The fixture shortcodes are registered in fixtures/_config/shortcodable.yml (the module reads
# Shortcodable.shortcodable_classes from config only).
