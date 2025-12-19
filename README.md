# 3D Building Configurator Pro

A professional 3D Pre-Engineered Building (PEB) configurator built with React, TypeScript, and Three.js. Inspired by the [Kirby Building Configurator](https://configurator.kirbyinternational.com/peb/en/guest), this application allows users to design and customize steel buildings with an intuitive drag-and-drop interface.

## Live Demo

**[https://peb-configurator-app-rewsq7xm.devinapps.com](https://peb-configurator-app-rewsq7xm.devinapps.com)**

Anyone with the link can access the live demo.

## Features

### Building Configuration
- **6 Building Templates**: Warehouse, Workshop, Aircraft Hangar, Retail Store, Agricultural, Office Building
- **Customizable Dimensions**: Width (5-50m), Length (5-100m), Height (3-15m), Roof Height (0.5-5m)
- **3 Roof Types**: Gable, Single-slope, Flat
- **Bay Spacing**: Configurable structural bay spacing (3-12m)

### Interactive 3D Editing (Kirby-style)
- **Edit Mode**: Toggle between View Mode and Edit Mode
- **Draggable Openings**: Drag doors and windows to reposition them on walls using raycasting
- **Click-to-Add Hotspots**: Orange "+" buttons on walls to add new doors/windows
- **Selection Highlighting**: Selected openings show orange highlight
- **Constrained Movement**: Openings stay within wall bounds automatically

### Openings
- **Door Types**: Roll-up, Walk-in, Sliding, Sectional, Glass
- **Window Styles**: Fixed, Sliding, Awning
- **Per-Opening Configuration**: Wall placement, position, dimensions

### Visualization Options (Right Sidebar)
- **Dimensions**: Toggle measurement labels on/off
- **Structural Frame**: Show/hide columns, beams, purlins, girts
- **Hotspots**: Show/hide the "+" buttons for adding openings

### Camera Controls
- **7 Camera Presets**: 3D View, Front, Back, Left, Right, Top, Isometric
- **Orbit Controls**: Drag to rotate, scroll to zoom, right-click to pan
- **Edit Mode**: Camera rotation disabled during editing to prevent conflicts

### Additional Features
- **Lean-To Additions**: Add side structures with configurable width and height
- **Color Customization**: Walls, roof, and trim colors with preset palettes
- **Insulation Options**: None, Standard (R-19), Premium (R-30)
- **Wall Materials**: Metal, Sandwich-panel, Brick-lower
- **Export Configuration**: Download building config as JSON file
- **Building Summary**: Floor area, wall area, volume, bay count, door/window counts

## Tech Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Three.js** - 3D rendering
- **React Three Fiber** - React renderer for Three.js
- **@react-three/drei** - Useful helpers for R3F
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI components

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/01fe23bcs183/configurator.git
cd configurator

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

### Build for Production

```bash
# Build the app
npm run build

# Preview the build
npm run preview
```

The production build will be in the `dist/` directory.

## Usage Guide

### Basic Workflow

1. **Select a Template** (Templates tab): Choose from 6 pre-configured building types
2. **Adjust Dimensions** (Building tab): Modify width, length, height, roof type
3. **Customize Colors** (Colors tab): Select wall, roof, and trim colors
4. **Add Openings** (Openings tab): Add and configure doors and windows
5. **Fine-tune Options** (Options tab): Adjust display settings, add lean-to, export config

### Edit Mode (Kirby-style Interaction)

1. Click the **"View Mode"** button to toggle to **"Edit Mode ON"**
2. **Drag doors/windows** to reposition them along the wall
3. **Click orange "+" hotspots** on walls to add new openings
4. Camera rotation is disabled during edit mode to prevent conflicts
5. Click **"Edit Mode ON"** again to return to View Mode

### Camera Navigation

- **Drag**: Rotate view (disabled in Edit Mode)
- **Scroll**: Zoom in/out
- **Right-click + Drag**: Pan the view
- **Camera Presets**: Click buttons on the left for preset views

### Export Configuration

1. Go to the **Options** tab
2. Click **"Export Configuration"**
3. A JSON file will download with all building settings

## Project Structure

```
configurator/
├── src/
│   ├── App.tsx          # Main application (all components)
│   ├── App.css          # Global styles
│   ├── main.tsx         # Entry point
│   ├── index.css        # Tailwind imports
│   └── components/      # shadcn/ui components
├── public/              # Static assets
├── dist/                # Production build output
├── docs/                # Additional documentation
│   ├── ARCHITECTURE.md  # Technical architecture
│   ├── COMPONENTS.md    # Component documentation
│   └── DEPLOYMENT.md    # Deployment guide
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

## Key Components

| Component | Description |
|-----------|-------------|
| `App` | Main component with state management |
| `Scene` | Three.js scene setup with lighting and controls |
| `Building` | 3D building model with walls, roof, openings |
| `DraggableDoor` | Interactive door with drag functionality |
| `DraggableWindow` | Interactive window with drag functionality |
| `WallHotspots` | Orange "+" buttons for adding openings |
| `ConfigPanel` | Left sidebar with configuration tabs |
| `StructuralFrame` | Columns, beams, purlins visualization |
| `LeanTo` | Side structure addition |
| `CameraController` | Camera preset animations |

## Configuration Schema

The building configuration is stored as a `BuildingConfig` object:

```typescript
interface BuildingConfig {
  width: number           // Building width in meters
  length: number          // Building length in meters
  height: number          // Eave height in meters
  roofHeight: number      // Roof peak height above eave
  roofType: 'gable' | 'single-slope' | 'flat'
  wallColor: string       // Hex color
  roofColor: string       // Hex color
  trimColor: string       // Hex color
  showDimensions: boolean
  showStructure: boolean
  doors: Door[]
  windows: WindowType[]
  baySpacing: number      // Structural bay spacing
  hasLeanTo: boolean
  leanToSide: 'left' | 'right'
  leanToWidth: number
  leanToHeight: number
  insulationType: 'none' | 'standard' | 'premium'
  wallMaterial: 'metal' | 'sandwich-panel' | 'brick-lower'
}
```

## Deployment

### Static Hosting

The app builds to static files and can be hosted on any static hosting service:

1. Build the app: `npm run build`
2. Deploy the `dist/` directory to your hosting service

### Current Deployment

The app is currently deployed at:
- **URL**: https://peb-configurator-app-rewsq7xm.devinapps.com
- **Platform**: Devin Apps (static hosting)

## Browser Support

- Chrome (recommended)
- Firefox
- Safari
- Edge

WebGL support is required for 3D rendering.

## Known Limitations

- Camera rotation is disabled in Edit Mode (by design, to prevent conflicts with dragging)
- Openings are constrained to stay within wall bounds
- Large buildings may have performance impact on lower-end devices

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -am 'Add my feature'`
4. Push to branch: `git push origin feature/my-feature`
5. Submit a Pull Request

## License

MIT License - feel free to use this project for any purpose.

## Acknowledgments

- Inspired by [Kirby Building Configurator](https://configurator.kirbyinternational.com)
- Built with [Three.js](https://threejs.org/) and [React Three Fiber](https://docs.pmnd.rs/react-three-fiber)
- UI components from [shadcn/ui](https://ui.shadcn.com/)

## Contact

For questions or feedback, please open an issue on GitHub.
