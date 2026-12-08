# Spec Delta

## ADDED Requirements

### Requirement: Optional Vessel Orientation in SVG Stage Directive
The system SHALL allow `SvgStageDirectiveSchema` to declare an optional `vesselOrientation` with the values `upright`, `inverted`, or `flipping`. When it is omitted, consumers SHALL treat the directive as `upright`, so every existing catalog and custom recipe stays valid without changes. The catalog recipe `aeropress-inverted` SHALL declare `inverted` on its pour phases and `flipping` on its flip-and-press phase.

#### Scenario: Existing directives remain valid without orientation
- **WHEN** any catalog recipe other than `aeropress-inverted`, or a custom recipe saved before this change, is parsed with the recipe schemas
- **THEN** parsing succeeds and the directive has no `vesselOrientation`, which consumers treat as `upright`

#### Scenario: Inverted AeroPress declares its orientation
- **WHEN** inspecting the phases of `aeropress-inverted`
- **THEN** `bloom_stir` and `fill_steep` declare `vesselOrientation: "inverted"` and `flip_plunge` declares `vesselOrientation: "flipping"`

#### Scenario: Unknown orientation values are rejected
- **WHEN** a directive declares `vesselOrientation: "sideways"`
- **THEN** `SvgStageDirectiveSchema.safeParse` fails with an issue on `vesselOrientation`
