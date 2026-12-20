
# Portfolio Redesign — Design Brief

## 1. Objective

Completely redesign my personal engineering portfolio to create a distinctive, professional, and technically oriented website.

The primary audience is engineering recruiters, hiring managers, and engineers working in embedded systems, robotics, flight software, and autonomous systems.

The website should communicate technical competence, personality, and hands-on engineering experience without looking like a generic developer portfolio.

## 2. Architectural Freedom

- The existing website is a starting point, not a constraint.
- Files, directories, layouts, components, and styles may be completely reorganized.
- Evaluate whether retaining Hugo is appropriate or whether another framework would better support the intended design.
- Preserve useful existing project content, media, external links, and deployment requirements.
- Avoid unnecessary architectural complexity.
- Make adding new projects, videos, and notebook entries straightforward.

## 3. Visual References

The mockups in `docs/design/desktop/` and `docs/design/mobile/` establish the intended visual direction.

Follow their overall composition, typography, spacing, colors, and integrated media treatment closely.

They are design references rather than rigid pixel-perfect specifications. Improvements are encouraged where they benefit usability, consistency, or responsiveness.

## 4. Visual Identity

The website should feel:

- Industrial
- Technical
- Cinematic
- Modern
- Confident
- Distinctive

Avoid generic developer portfolio templates, excessive cards, rounded containers, and unnecessary decorative elements.


### Color

Use the 60/30/10 color principle as a flexible design guideline:

- 60%: Dominant near-black and dark charcoal backgrounds.
- 30%: Supporting neutral tones, surfaces, typography, and media.
- 10%: A distinctive, expressive accent color.

The accent should provide strong visual contrast, personality, and memorability while complementing the industrial and cinematic design.

The gold and brass tones in the reference mockups represent an initial direction, not a fixed requirement. Alternative accent colors are encouraged if they better complement the visual identity.

Implement the color system using centralized design tokens or CSS custom properties. Changing the primary accent should automatically update relevant elements throughout the entire website, including:

- Headings
- Navigation states
- Buttons and links
- Progress indicators
- Hover effects
- Borders and highlights
- Animated elements

Avoid hardcoding accent colors throughout individual components.

Maintain visual consistency, sufficient contrast, and readability regardless of the selected accent color.

### Typography

Use bold, sharp, angular, industrial-inspired typography for prominent headings and my name.

Pair this with a highly readable sans-serif typeface for body text and technical information.

Typography should remain readable at all screen sizes.

### Design Tokens and Customization

Centralize the website's visual configuration using design tokens or CSS custom properties.

Make the following easily adjustable without modifying individual components:

- Accent color and neutral color palette
- Heading and body fonts
- Typography sizes
- Spacing and layout proportions
- Gradient intensity
- Animation durations and easing
- Transition and glitch effect intensity

Treat the reference mockups as the initial visual configuration rather than permanent constraints.

## 5. Homepage

The homepage is the primary visual introduction.

### Hero

- Large, cinematic background video or visual montage.
- Prominent display of my name: Jase Branch.
- Short professional description.
- Clear links to projects and GitHub.
- Integrated gradients to maintain text readability.
- Avoid treating the background media as a separate card.

### Dynamic Professional Titles

Include an animated or periodically changing professional designation beneath my name.

Potential titles include:

- Embedded Systems
- Flight Software
- Robotics
- Autonomous Systems

Subtle text scrambling, glitch transitions, or other creative effects are encouraged.

The text must remain readable and should not continuously distract from the page.

### Media Montage

The homepage should contain multiple selectable media sequences.

- Include progress indicators near the bottom of the hero.
- Allow visitors to navigate backward and forward between sequences.
- Each sequence may contain multiple edited clips representing a project or engineering theme.
- Use crossfades, overlapping video transitions, or brief stylized transitions where appropriate.
- Keep the main hero text visually stable while media changes.

Existing project videos may be edited, shortened, cropped, and combined to create temporary montages.

Existing archive project footage may also be used as temporary homepage media without promoting those projects out of the archive.

Use authentic project footage rather than generated substitutes. Do not misrepresent archived work as footage of a different project.

Preserve original media files and create edited versions separately.

Make replacing temporary footage with future project videos straightforward.

### Selected Work

Display a concise index of featured projects underneath the hero.

Visitors should quickly understand the project name, technologies used, and engineering domain.

## 6. Project Index

Follow the approved desktop project index mockup.

### Desktop

- Left-side list of featured projects.
- Large integrated media preview occupying approximately the right half of the page.
- Media extends toward the viewport edges.
- Subtle gradients blend the media into the surrounding background.
- Avoid distinct boxed preview cards.
- Hovering over a project updates the preview, description, and associated media.
- Keyboard navigation should provide equivalent functionality.
- Clicking a project opens its dedicated detail page.

### Mobile

- Preserve the cinematic media treatment and visual identity.
- Replace hover interactions with intuitive touch interactions.
- Use a vertically arranged layout.
- Ensure visitors can easily browse and open projects without unnecessary scrolling or repeated taps.

### Featured Projects

Initially prioritize:

- FPGA Camera Pipeline
- PX4 Quadcopter
- 4-DOF Robotic Arm
- Fixed-Wing Aircraft

The featured project selection should be easy to update.

## 7. Project Detail Pages

Each project should have a dedicated engineering case study.

Support:

- Project overview
- Technical objectives
- Technologies and tools
- Hardware and software architecture
- Implementation details
- Images and diagrams
- Video demonstrations
- Testing and verification
- Results and limitations
- GitHub and relevant external links

The presentation should emphasize real engineering work rather than marketing language.

Preserve factual accuracy when migrating existing project content.

## 8. Project Archive

Create a dedicated archive for earlier projects, experiments, and less prominent work.

The archive may use a layout similar to the primary project index, including interactive media previews where suitable.

It should share the same typography, navigation, color system, and design language.

Archived projects should remain accessible without competing with the primary featured projects.

Support moving projects between the featured index and archive without duplicating content.

## 9. About Page

The About page has greater creative freedom than the homepage and project index.

It should introduce me as both an engineer and a person.

Potential elements include:

- Personal photography
- Engineering interests
- Educational background
- Professional direction
- Hands-on projects and hobbies
- Contact information
- U.S. citizenship, where professionally relevant

Creative photo compositions and subtle transitions are welcome.

Avoid making the page feel like a social media profile or excessively informal personal blog.

## 10. Notebook

Preserve the ability to publish engineering notes, experiments, technical findings, and project updates.

The notebook should prioritize readability, code formatting, diagrams, and technical content while maintaining the site's overall visual identity.

## 11. Motion and Interaction

Motion is an important part of the website's personality.

Encouraged effects:

- Subtle text scrambling
- Brief glitch transitions
- Video crossfades and overlaps
- Smooth media preview changes
- Animated navigation states
- Restrained text and image reveals
- Progress indicator animations

Creative experimentation is welcome.

However:

- Do not overuse effects.
- Avoid constant animation across every element.
- Avoid excessive flashing or visually disruptive distortion.
- Keep navigation responsive.
- Respect reduced-motion preferences.
- Ensure animation never prevents access to content.

Use motion to create memorable moments rather than constant visual noise.

## 12. Desktop and Mobile

Desktop and mobile are equally important.

Do not treat the mobile layout as an afterthought or simply shrink the desktop version.

Desktop should take advantage of larger screens, cinematic layouts, hover interactions, and side-by-side content.

Mobile should have intentionally designed layouts, touch-friendly navigation, readable typography, and appropriate media cropping.

Both versions must feel like the same website.

Test at representative phone, tablet, laptop, and desktop viewport sizes.

Prioritize both typical recruiter laptop usage and mobile visitors.

## 13. Performance and Accessibility

- Optimize video and image assets.
- Use appropriate compression and responsive media.
- Avoid downloading every video unnecessarily.
- Provide poster images when video playback is unavailable.
- Support muted inline playback and explicit playback controls where needed.
- Maintain readable text contrast.
- Provide keyboard navigation and visible focus states.
- Respect reduced-motion preferences.
- Maintain functional navigation when animations or media are unavailable.

Visual quality is important, but it should not come at the expense of usability.

## 14. Implementation Priorities

1. Inspect the existing repository and reusable assets.
2. Establish the technical architecture and project structure.
3. Implement the shared visual system.
4. Build the responsive homepage.
5. Build the featured project index and archive.
6. Build reusable project detail layouts.
7. Implement the About and Notebook pages.
8. Refine animations, media transitions, and interactions.
9. Test desktop and mobile layouts.
10. Optimize performance and accessibility.

Do not publish or replace the existing live website until the redesigned version has been reviewed and approved.
