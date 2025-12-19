# Component Documentation

This document provides detailed documentation for all components in the 3D Building Configurator.

## Component Hierarchy

```
App
├── ConfigPanel (Left Sidebar)
│   ├── Templates Tab
│   ├── Building Tab
│   ├── Colors Tab
│   ├── Openings Tab
│   └── Options Tab
├── Canvas (3D View)
│   └── Scene
│       ├── CameraController
│       ├── OrbitControls
│       ├── Lights (ambient, directional)
│       ├── Ground
│       └── Building
│           ├── Floor
│           ├── Walls (4x)
│           ├── Roof
│           ├── DraggableDoor (multiple)
│           ├── DraggableWindow (multiple)
│           ├── WallHotspots
│           ├── StructuralFrame
│           ├── LeanTo
│           └── DimensionLabels
├── Right Sidebar (Visibility Toggles)
├── Camera Presets (Left Buttons)
└── Quick Stats (Bottom Left)
```

## Core Components

### App

**Location**: `src/App.tsx` (lines 1370-1592)

**Purpose**: Main application component that manages all state and renders the UI.

**Key State**:
```typescript
const [config, setConfig] = useState<BuildingConfig>({...})
const [selectedId, setSelectedId] = useState<string | null>(null)
const [editMode, setEditMode] = useState(false)
const [showHotspots, setShowHotspots] = useState(true)
const [cameraPreset, setCameraPreset] = useState('3d')
```

**Key Handlers**:
- `handleSelectOpening(id)` - Select a door/window
- `handleDragDoor(id, position)` - Update door position
- `handleDragWindow(id, position, heightPosition)` - Update window position
- `handleAddOpening(wall, position, type)` - Add new door/window from hotspot

---

### Scene

**Location**: `src/App.tsx` (lines 791-846)

**Purpose**: Sets up the Three.js scene with camera, lights, and controls.

**Props**:
```typescript
interface SceneProps {
  config: BuildingConfig
  editMode: boolean
  showHotspots: boolean
  selectedId: string | null
  onSelectOpening: (id: string | null) => void
  onDragDoor: (id: string, position: number) => void
  onDragWindow: (id: string, position: number, heightPosition?: number) => void
  onAddOpening: (wall: string, position: number, type: 'door' | 'window') => void
  cameraPreset: string
  onCameraPresetComplete: () => void
}
```

**Features**:
- Ambient and directional lighting
- OrbitControls with conditional rotation (disabled in edit mode)
- Ground plane with grid
- Camera preset animations

---

### Building

**Location**: `src/App.tsx` (lines 602-769)

**Purpose**: Renders the 3D building model including walls, roof, floor, and all openings.

**Props**: Same as Scene (passed through)

**Renders**:
- Floor mesh
- 4 wall meshes (front, back, left, right)
- Roof mesh (gable, single-slope, or flat)
- All doors via DraggableDoor
- All windows via DraggableWindow
- WallHotspots (when enabled)
- StructuralFrame (when showStructure is true)
- LeanTo (when hasLeanTo is true)
- DimensionLabels (when showDimensions is true)

---

### DraggableDoor

**Location**: `src/App.tsx` (lines 130-264)

**Purpose**: Interactive door component with drag-and-drop functionality.

**Props**:
```typescript
interface DraggableDoorProps {
  door: Door
  buildingWidth: number
  buildingLength: number
  buildingHeight: number
  editMode: boolean
  isSelected: boolean
  onSelect: (id: string) => void
  onDrag: (id: string, newPosition: number) => void
}
```

**Features**:
- Raycasting-based drag on wall plane
- Position constrained to 0.1-0.9 range
- Orange highlight when selected
- Different visual styles per door type
- Cursor changes on hover (grab/grabbing)

**Key Implementation**:
```typescript
// Create plane parallel to wall for raycasting
const plane = new THREE.Plane()
plane.setFromNormalAndCoplanarPoint(wallNormal, doorPosition)

// On drag, intersect ray with plane
raycaster.ray.intersectPlane(plane, intersection)

// Calculate new position as percentage
const newPosition = (intersection.x + wallWidth/2) / wallWidth
```

---

### DraggableWindow

**Location**: `src/App.tsx` (lines 276-413)

**Purpose**: Interactive window component with horizontal and vertical drag.

**Props**:
```typescript
interface DraggableWindowProps {
  window: WindowType
  buildingWidth: number
  buildingLength: number
  buildingHeight: number
  editMode: boolean
  isSelected: boolean
  onSelect: (id: string) => void
  onDrag: (id: string, newPosition: number, newHeightPosition?: number) => void
}
```

**Features**:
- Horizontal drag (position along wall)
- Vertical drag (height position)
- Orange highlight when selected
- Glass material with transparency
- Frame geometry

---

### WallHotspot

**Location**: `src/App.tsx` (lines 424-486)

**Purpose**: Individual "+" button for adding openings.

**Props**:
```typescript
interface WallHotspotProps {
  position: [number, number, number]
  rotation: [number, number, number]
  wall: string
  normalizedPosition: number
  onAdd: (wall: string, position: number, type: 'door' | 'window') => void
}
```

**Features**:
- Orange circle with "+" text
- Click to add door or window
- Hover effect (scale up)
- Billboard behavior (always faces camera)

---

### WallHotspots

**Location**: `src/App.tsx` (lines 489-565)

**Purpose**: Generates hotspots for all walls based on bay spacing.

**Props**:
```typescript
interface WallHotspotsProps {
  config: BuildingConfig
  onAdd: (wall: string, position: number, type: 'door' | 'window') => void
}
```

**Logic**:
- Calculates hotspot positions based on bay spacing
- Places hotspots at mid-height of each wall
- Skips positions where openings already exist (within threshold)

---

### StructuralFrame

**Location**: `src/App.tsx` (lines 567-600)

**Purpose**: Renders the steel frame structure (columns, beams, purlins).

**Props**:
```typescript
interface StructuralFrameProps {
  config: BuildingConfig
}
```

**Renders**:
- Corner columns
- Intermediate columns at bay spacing
- Ridge beam
- Eave beams
- Purlins (roof members)
- Girts (wall members)

---

### LeanTo

**Location**: `src/App.tsx` (lines ~770-790)

**Purpose**: Renders a lean-to addition on the side of the building.

**Props**:
```typescript
interface LeanToProps {
  config: BuildingConfig
}
```

**Features**:
- Attaches to left or right side
- Configurable width and height
- Single-slope roof
- Matches main building colors

---

### ConfigPanel

**Location**: `src/App.tsx` (lines 849-1367)

**Purpose**: Left sidebar with all configuration controls.

**Tabs**:

1. **Templates**: Pre-configured building types
2. **Building**: Dimensions, roof type, bay spacing
3. **Colors**: Wall, roof, trim colors with presets
4. **Openings**: Door and window management
5. **Options**: Display toggles, lean-to, export

**Features**:
- Tabbed interface using shadcn/ui Tabs
- Sliders for numeric values
- Select dropdowns for options
- Color swatches for quick selection
- Add/remove buttons for openings
- Building summary statistics

---

### CameraController

**Location**: `src/App.tsx` (lines ~775-790)

**Purpose**: Animates camera to preset positions.

**Props**:
```typescript
interface CameraControllerProps {
  preset: string
  onComplete: () => void
}
```

**Presets**:
| Preset | Position | Target |
|--------|----------|--------|
| 3d | (30, 20, 30) | (0, 0, 0) |
| front | (0, 10, 40) | (0, 5, 0) |
| back | (0, 10, -40) | (0, 5, 0) |
| left | (-40, 10, 0) | (0, 5, 0) |
| right | (40, 10, 0) | (0, 5, 0) |
| top | (0, 50, 0) | (0, 0, 0) |
| iso | (30, 30, 30) | (0, 0, 0) |

---

## UI Components (shadcn/ui)

These are pre-built components from shadcn/ui, located in `src/components/ui/`:

| Component | File | Usage |
|-----------|------|-------|
| Button | button.tsx | All buttons |
| Card | card.tsx | Panel containers |
| Input | input.tsx | Text/number inputs |
| Label | label.tsx | Form labels |
| Select | select.tsx | Dropdown menus |
| Slider | slider.tsx | Numeric sliders |
| Tabs | tabs.tsx | ConfigPanel tabs |

---

## Component Communication

### State Flow

```
App (state owner)
│
├── ConfigPanel
│   └── Updates config via setConfig
│
└── Canvas/Scene/Building
    ├── Reads config for rendering
    ├── DraggableDoor/Window
    │   └── Calls onDrag to update positions
    └── WallHotspots
        └── Calls onAdd to create openings
```

### Event Handlers

| Handler | Source | Action |
|---------|--------|--------|
| setConfig | ConfigPanel | Update building configuration |
| handleSelectOpening | DraggableDoor/Window | Set selected opening |
| handleDragDoor | DraggableDoor | Update door position |
| handleDragWindow | DraggableWindow | Update window position |
| handleAddOpening | WallHotspot | Add new door/window |
| setEditMode | Edit Mode button | Toggle edit mode |
| setCameraPreset | Camera buttons | Animate to preset view |
