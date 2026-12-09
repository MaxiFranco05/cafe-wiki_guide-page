## MODIFIED Requirements

### Requirement: Interactive Category Filter Bar with Keyboard Accessibility
The home selector view SHALL provide a filter bar of interactive category chips allowing the user to filter the method grid by extraction category (`all`, `pour_over`, `immersion`, `hybrid`, `pressure`) with accessible toggle state (`aria-pressed`) and item counts.

#### Scenario: Filtering methods by extraction category
- **WHEN** the user activates a category filter chip (e.g., `Filtro` for `pour_over`, `Inmersión` for `immersion`, `Híbrido` for `hybrid`, or `Presión` for `pressure`)
- **THEN** the filter chip updates to `aria-pressed="true"`, all other chips update to `aria-pressed="false"`, and the grid immediately displays only the methods matching that `category` (`3` for `Filtro`, `1` for `Inmersión`, `1` for `Híbrido`, `1` for `Presión`)

#### Scenario: Resetting filter to show all methods
- **WHEN** the user activates the `Todos` (`all`) filter chip
- **THEN** all 6 brew methods from `METHODS_CATALOG` are rendered in the grid and `Todos` has `aria-pressed="true"`

#### Scenario: Keyboard navigation and touch target compliance on filter chips
- **WHEN** the user navigates across filter chips using `Tab` and activates a chip with `Enter` or `Space`
- **THEN** focus rings (`--shadow-focus`) are visible, each chip meets the minimum touch target height (`>= 44px` on mobile), and the filtered grid updates without page reload

#### Scenario: Single-row filter bar on narrow viewports
- **WHEN** the home is rendered at a viewport narrower than `640px`
- **THEN** the filter bar is no longer a single scrollable row: the 5 filter chips wrap onto as many rows as needed, every chip is fully visible without horizontal scrolling, and the page itself does not scroll horizontally
