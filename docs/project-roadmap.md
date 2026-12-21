# Engineering Portfolio — Project Roadmap and Content Inventory

**Planning snapshot:** December 20, 2026  
**Purpose:** Supply project context for the portfolio redesign before all project articles, photographs, and demonstration videos are ready.

Read this together with `docs/design/design-brief.md` and the design mockups. This is an internal planning document, not automatically publishable website copy.

## 1. Content and verification rules

- Preserve accurate existing project write-ups, repository links, media, and attribution.
- Distinguish completed, simulation-verified, bench-tested, hardware-verified, flight-tested, and planned work. Do not imply that one level of verification establishes another.
- Confirm claims and metrics against current repositories, logs, articles, or the author's confirmation before publishing. This roadmap is not a substitute for that evidence.
- Do not fabricate performance numbers, flight duration, sensor accuracy, test outcomes, autonomy, or project completion.
- Use concise, factual descriptions for unfinished projects. Label them as work in progress.
- Use temporary artwork or footage for development when needed, but make these assets replaceable and never label footage from one project as another.
- Preserve original videos and create separate edited clips for montages.
- Existing project URLs should be retained where possible; inspect the current repository for exact links rather than guessing.
- Do not automatically publish the internal planned milestones or private development notes.

## 2. Proposed portfolio hierarchy

| Project | Proposed placement | Current status | Main domain |
|---|---|---|---|
| FPGA Camera Pipeline | Featured | Hardware camera acquisition verified; further development planned | FPGA / digital design |
| PX4 Quadcopter | Featured | Custom aircraft flight-tested | Flight software / hardware integration |
| 4-DOF Robotic Arm | Featured | Functional physical prototype | Embedded firmware / robotics |
| Fixed-Wing Aircraft | Featured | Design and prototyping in progress | Aircraft design / simulation / controls |
| PX4 Companion Computer | Emerging featured project | Initial software and SITL integration demonstrated | Embedded Linux / C++ |
| Embedded Sensor Network | Archive / targeted embedded roles | Earlier prototype; limited integrated verification | Embedded communications |
| Drone Simulation Testbed | Archive / targeted simulation roles | Earlier simulation framework; limited flight-model validation | C++ / simulation |
| ROS2 Navigation Benchmark | Archive / targeted robotics roles | Earlier software benchmark project | Robotics / reproducible testing |
| PCB / power supply work | Optional archive entry or supporting media | Confirm scope and available evidence | Electronics / CAD |

Initial featured order follows the visual mockups. The companion computer can be a standalone entry or a linked subsystem of the quadcopter. Do not finalize that choice until the owner approves it. Maintain a single underlying record per project so it can move between featured and archive lists without duplicating articles.

## 3. Featured projects

### FPGA Camera Pipeline

- **Display title:** FPGA Camera Pipeline
- **Short description:** Hardware camera acquisition and FPGA-based image processing.
- **Technologies:** SystemVerilog, Lattice ECP5, iCESugar-Pro, OV7670, Verilator, Yosys, Python.
- **Status:** Hardware acquisition verified; processing and evaluation remain in development.
- **Engineering objective:** Develop a streaming camera acquisition and image-processing pipeline with a synthesizable RTL design, timing-aware interfaces, and observable test outputs.

**Known completed work**
- FPGA board bring-up, physical camera wiring, bitstream programming, and clock/signal diagnostics.
- RTL experimentation with pixel processing, line buffers, and window generation.
- A December 2026 repository commit records a hardware-verified FPGA camera acquisition pipeline, including diagnostic RTL and a host frame-viewing tool.
- Simulation work with small grayscale test data and window generation. Do not interpret this as proof of the complete processing chain on hardware.

**Potential next milestones**
- Document the actual camera configuration, capture format, and clock domains.
- Validate image processing on hardware using known inputs and compare against a software reference.
- Improve diagnostics and demonstrate sustained capture, frame integrity, resource use, timing closure, and throughput with measured evidence.
- Record a clear camera-to-host demonstration.

**Media and content:** Look for existing camera/FPGA bench photos, diagnostic output, frame captures, and RTL diagrams. Future assets: a short board-to-frame demo, actual captured frame, and streaming dataflow diagram. Do not generate false camera results.

### PX4 Quadcopter

- **Display title:** PX4 Quadcopter
- **Short description:** Flight-tested custom airframe and flight-system integration.
- **Technologies:** PX4, STM32H7, C++, QGroundControl, ELRS/CRSF, DShot, CAD, 3D printing.
- **Status:** Custom quadcopter flight-tested.
- **Engineering objective:** Design, assemble, integrate, and test a custom multirotor platform for future autonomous software and companion-computer experiments.

**Known completed work**
- Designed and fabricated a custom frame using printed components and carbon tubes.
- Integrated PX4 flight controller, propulsion electronics, radio link, GNSS/compass, and associated wiring.
- Achieved first flight on September 24, 2026.
- Iterated on arm stiffness to address observed yaw oscillation.
- Existing project content and flight footage may document additional validated accomplishments; inspect them before adding precise claims.

**Potential next milestones**
- Improve flight-test documentation and collect representative flight logs.
- Integrate the companion computer and its data-logging interface.
- Evaluate optical flow/range sensing or visual odometry if indoor position hold becomes a requirement.
- Test additional estimation and control ideas in a controlled, appropriate environment.

**Media and content:** Existing flight demo, bench setup, assembly photos, frame CAD, flight logs, and test footage where available. Prioritize genuine footage of the aircraft flying for the homepage. Keep companion-software accomplishments distinct from flight-tested functionality until end-to-end verified.

### 4-DOF Robotic Arm

- **Display title:** 4-DOF Robotic Arm
- **Short description:** Custom STM32 firmware and hardware for a physical robotic arm.
- **Technologies:** C, STM32, Python, PWM, UART, Fusion 360, 3D printing, PCB.
- **Status:** Functional physical prototype from spring 2026; current operating condition should be confirmed before new demonstrations.
- **Repository:** https://github.com/jase-4/4-DOF-Robot-Arm

**Known completed work**
- CAD-modeled and fabricated four-degree-of-freedom physical arm.
- STM32 firmware for PWM servo control and a 10 ms velocity-limited control loop.
- Custom PCB used to consolidate power distribution.
- Python host interface and UART state machine for scripted pose and gripper control.

**Potential next milestones**
- Optional refreshed demonstration, wiring/firmware architecture diagram, and clearer documentation of command handling.
- Measure repeatability or motion behavior only if the owner decides to bring the arm back into operation.

This is already one of the strongest completed projects. Further hardware work is optional; prioritize accurate documentation and existing evidence over adding features for their own sake.

**Media and content:** Existing tabletop arm photograph used in mockups, demonstration video, CAD images, firmware architecture, PCB and mechanical photos. Prefer real original media; the mockup is not a hardware photograph to publish.

### Fixed-Wing Aircraft

- **Display title:** Fixed-Wing Aircraft
- **Short description:** Parametric aircraft design and physical prototyping in progress.
- **Technologies:** Rust, flow5, CAD, Python, JSBSim (planned simulation integration).
- **Status:** Design pipeline and aerodynamic evaluation under development; no completed aircraft flight is established here.
- **Engineering objective:** Develop a reusable workflow that connects aircraft sizing, geometry generation, aerodynamic and stability analysis, physical prototyping, and eventual flight/control validation.

**Known completed / in-progress work**
- Development of parametric candidate generation and conventional tail sizing.
- Preliminary mission constraints, wing geometry trade studies, mass estimates, center-of-gravity screening, and automated aerodynamic analysis work.
- Investigation of printability, structural constraints, and small physical prototype geometry.
- Rust-based framework direction and flow5 tooling.

**Planned milestones**
- Select a buildable candidate and finish the physical configuration.
- Refine mass and CG estimates using actual component weights.
- Complete airframe fabrication, component integration, and ground checks.
- Develop or complete JSBSim integration and controller evaluation.
- Conduct independent validation and a documented flight test if/when ready.

**Media and content:** Existing CAD renders, design plots, aero results and prototype photographs, if available. Future media: fabrication, assembly, aerodynamic trade-study plots, simulation demonstrations, and genuine flight footage after successful testing. Do not add a flight-tested label or present mission targets as measured performance.

### PX4 Companion Computer

- **Display title:** PX4 Companion Computer (working title)
- **Short description:** Modular C++ companion software for PX4 telemetry and future onboard processing.
- **Technologies:** C++, Linux, Raspberry Pi 4, MAVSDK/MAVLink, UART/UDP, Python, camera interface.
- **Status:** Early integration and software development; SITL and individual device capabilities demonstrated. In-flight operation is not established.
- **Engineering objective:** Build a reusable companion application supporting flight telemetry collection, logging, diagnostics, and a foundation for future computer vision and high-level control experiments.

**Known completed work**
- PX4 SITL communication working and Raspberry Pi receiving messages.
- MAVSDK built on Raspberry Pi; SSH-based deployment workflow established.
- Initial EventLogger, FlightInterface, and Camera interface work, including telemetry callback integration.
- Raspberry Pi camera stream verified.

**Planned milestones**
- Complete robust logging and message integrity/loss diagnostics, including clear timestamps and offline analysis.
- Validate real flight-controller communication on the bench.
- Integrate and test the companion power supply and mounting.
- Measure latency, logging throughput and resource usage under documented test conditions.
- Verify limited command interfaces and flight integration incrementally.
- Add vision functionality later when an appropriate use case and validation plan exist.

**Media and content:** Raspberry Pi setup, real telemetry/logging output, SITL screen recordings, camera demonstration, and architecture diagrams. Future: integrated bench demonstration and only then any verified flight footage.

**Placement:** Consider an emerging standalone project or a companion-software subsection linked to the PX4 quadcopter. Either approach should preserve a clear distinction between software validation and actual aircraft tests.

## 4. Archive projects

Archive entries deserve usable detail pages but should not compete with selected work. Existing authentic footage can be used in a homepage montage as long as it is identified correctly. These are candidate entries, subject to review of the current website.

### Embedded Sensor Network

- **Repository:** https://github.com/jase-4/embedded-sensor-network
- **Technologies:** C++, Rust, FreeRTOS, STM32, ESP32, embedded communications.
- **Angle:** Multi-node embedded architecture and IMU data acquisition/communication experimentation.
- **Presentation:** Emphasize the architecture, firmware interfaces, message handling, and lessons learned. Do not imply fully validated sensor fusion, end-to-end bus reliability, or hardware performance that was never demonstrated. Retain original content accurately while refining its title if appropriate.

### Drone Simulation Testbed

- **Technologies:** C++, OpenGL, Bullet Physics, Ada, Boost.Asio.
- **Angle:** Real-time graphics/physics experimentation, asynchronous sensor emulation and networked control interfaces.
- **Presentation:** Rebrand away from a fully validated autonomous drone simulator. Clearly describe synthetic sensor models and limitations. If publishing throughput or update-rate figures, confirm their source and test setup. Existing demonstrations may be reused; no requirement to revive the project immediately.

### ROS2 Autonomous Navigation Benchmark

- **Repository:** https://github.com/jase-4/Docker-ROS2-Benchmarking-Framework
- **Technologies:** ROS2, Nav2, Gazebo, SLAM, Docker Compose.
- **Angle:** Reproducible navigation testing and automated comparative analysis.
- **Presentation:** Highlight the parallel trial framework and collected metrics such as completion time, path length and trajectory efficiency, where existing evidence supports them. Do not claim broader real-world autonomy validation.

### PCB / Power Supply and other experiments

- Inspect existing content for an accurate project title and scope.
- Consider a standalone archive entry only if there is enough substantive technical material.
- Otherwise use verified images or CAD and supporting explanations within related hardware projects or the homepage montage.
- Preserve any other older projects currently on the website unless the owner explicitly chooses to remove them.

## 5. Media acquisition and placeholders

Suggested new assets, in practical priority order:

1. Quadcopter flight clip and a clear airframe/bench shot.
2. Existing robotic-arm demo clip and PCB/CAD images.
3. FPGA board and camera footage showing an actual successful capture; pair with verified output.
4. Fixed-wing CAD, aero-analysis, and fabrication footage as milestones occur.
5. Raspberry Pi companion bench demo, camera stream, and telemetry visualization.
6. Personal photographs for the About page.

Use existing local media during initial implementation. Inventory it before requesting new footage. If a project has no usable media, use a clearly identified poster or neutral placeholder; avoid implying results that have not been achieved.

The homepage montage and project-index previews should be configurable independently from featured/archive placement, and media files should be replaceable without editing component code.

## 6. Content architecture for Codex

Use the existing content system if practical. Design the data model to support these fields or their equivalents:

- Stable identifier and slug.
- Display title and short description.
- Technologies and engineering category.
- Project status and verification level.
- Featured/archive visibility and display order.
- Project article and external repository link.
- Cover/poster image, preview video, optional gallery.
- Homepage montage eligibility and clip metadata.
- Accessible media descriptions and optional captions.
- Optional links to related projects and supporting notebook entries.

Keep long-form project content separate from reusable presentation metadata, and keep media references separate from layout components. Adding a project or moving it to the archive should not require rewriting the homepage or project index.

The initial implementation can use only the title, short description, status, and available assets for emerging projects. Do not block the redesign on missing long-form articles or unfinished engineering work.

## 7. Before publication

- Ask the owner to approve the featured project order and whether companion software is standalone.
- Confirm actual existing project URLs, repository links, content and claims.
- Replace or hide unlabeled temporary media and unfinished placeholder text.
- Make project status and limits of verification clear.
- Test desktop and mobile layouts with all intended project records.
- Do not deploy until the owner approves the redesigned website.

**Note:** The project descriptions and milestones reflect prior discussions, not a fresh source-code or hardware audit. Treat placements, future milestones, and incomplete media lists as recommendations rather than fixed commitments.
