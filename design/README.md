# Deltary Design System v1.0

Open Deltary-Design-System.html from the project root. The guide is standalone and contains sample data. Keep the guide separate from the customer navigation.

## Source of truth

Edit design/system.css for tokens, global controls and the panel theme. Use the --d- prefix. Define colour values on the palette and reference them by role. The CSS compiler in design/system.cjs embeds the mark from static/panel/icon.svg. The generated design/tokens.json lists default tokens. Use the CSS for responsive and dark overrides. Never edit generated static/panel/system.css or bundled HTML directly.

Run npm ci and npm run release from the project root with Node 22. The release command regenerates the panel, studio, website, guide and token inventory, and runs the tests. Use npm run design to regenerate just the guide from a current site build.

## Adapters

| Surface | Entry | Responsibility |
| --- | --- | --- |
| Website | web/site.css | Page grid, navigation, editorial scale and section rhythm |
| Tour | web/tour.css | Screen height, chapter controls and transition timing |
| Playground | studio/theme.css and web/demo.css | Local workspace structure and compact controls |
| Forge | static/panel/style.css | Host density, form layout and chart |
| Guide | design/reference.css | Specimen layouts only |

Set data-ds on the html element to web, studio, panel or guide. Load the shared stylesheet after the surface stylesheet. Keep styles scoped to the surface. Use .ds-button, .ds-outline, .ds-input, .ds-pass and .ds-fail in new components. Existing .accent and .primary selectors share core control styling. The generated kit includes the CSS compiler, mark and source stylesheet.

## Interaction conventions

Use links for navigation, buttons for actions and native details for optional content. Give buttons a verb and object. Use aria-current on selected destinations. Label form inputs and associate help and errors with aria-describedby. After invalid submission move focus to the first invalid field. Keep a disabled action's reason visible. Use status text with symbols in addition to colour. Announce results once per completed action. Keep test outcomes distinct from policy changes.

Prefer native dialogs with a visible heading, explicit close action and Escape support. Restore focus to the trigger. Keep code copyable as text. Label any sample report and identify whether its source is a local run. Use tabular figures for time and limits. Check overflow, long strings, screen reader names and reduced motion before shipping.

## Release policy

Add a working specimen and a regression test for each new shared component. Document any compact layout exception here. Changes that remove or rename public roles require a major version and a migration note. Additions use a minor version. Corrections use a patch version. The automated checks cover selected foreground and background pairs and sample interactions. They do not replace manual keyboard, zoom, screen reader or live Jira testing.
