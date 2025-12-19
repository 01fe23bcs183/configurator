# Architecture Documentation

This document describes the technical architecture of the 3D Building Configurator.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        React Application                         │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────────────────────────────────┐ │
│  │  ConfigPanel │  │              3D Canvas                    │ │
│  │  (Left Side) │  │  ┌────────────────────────────────────┐  │ │
│  │              │  │  │            Scene                    │  │ │
│  │  - Templates │  │  │  ┌──────────────────────────────┐  │  │ │
│  │  - Building  │  │  │  │         Building              │  │  │ │
│  │  - Colors    │  │  │  │  - Walls, Roof, Floor         │  │  │ │
│  │  - Openings  │  │  │  │  - DraggableDoor(s)           │  │  │ │
│  │  - Options   │  │  │  │  - DraggableWindow(s)         │  │  │ │
│  │              │  │  │  │  - WallHotspots               │  │  │ │
│  │              │  │  │  │  - StructuralFrame            │  │  │ │
│  │              │  │  │  │  - LeanTo                     │  │  │ │
│  │              │  │  │  └──────────────────────────────┘  │  │ │
│  │              │  │  │  OrbitControls, Lights, Camera     │  │ │
│  │              │  │  └────────────────────────────────────┘  │ │
│  └──────────────┘  └──────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────┤
│                     State Management (useState)                  │
│  - config: BuildingConfig                                        │
│  - selectedId: string | null                                     │
│  - editMode: boolean                                             │
│  - showHotspots: boolean                                         │
│  - cameraPreset: string                                          │
└─────────────────────────────────────────────────────────────────┘
```

## Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| UI Framework | React 18 | Component-based UI |
| Language | TypeScript | Type safety |
| Build Tool | Vite | Fast dev server & bundling |
| 3D Rendering | Three.js | WebGL-based 3D graphics |
| React 3D | React Three Fiber | React renderer for Three.js |
| 3D Helpers | @react-three/drei | Useful R3F components |
| Styling | Tailwind CSS | Utility-first CSS |
| UI Components | shadcn/ui | Pre-built React components |

## State Model

### BuildingConfig (Primary State)

The main configuration object that drives the entire application:

```typescript
interface BuildingConfig {
  // Dimensions
  width: number           // 5-50 meters
  length: number          // 5-100 meters
  height: number          // 3-15 meters (eave height)
  roofHeight: number      // 0.5-5 meters (above eave)
  
  // Roof
  roofType: 'gable' | 'single-slope' | 'flat'
  
  // Colors
  wallColor: string       // Hex color
  roofColor: string       // Hex color
  trimColor: string       // Hex color
  
  // Display
  showDimensions: boolean
  showStructure: boolean
  
  // Openings
  doors: Door[]
  windows: WindowType[]
  
  // Structure
  baySpacing: number      // 3-12 meters
  
  // Lean-To
  hasLeanTo: boolean
  leanToSide: 'left' | 'right'
  leanToWidth: number
  leanToHeight: number
  
  // Materials
  insulationType: 'none' | 'standard' | 'premium'
  wallMaterial: 'metal' | 'sandwich-panel' | 'brick-lower'
}
```

### Door Interface

```typescript
interface Door {
  id: string
  wall: 'front' | 'back' | 'left' | 'right'
  position: number        // 0-1 (percentage along wall)
  width: number           // meters
  height: number          // meters
  type: 'roll-up' | 'walk-in' | 'sliding' | 'sectional' | 'glass'
}
```

### Window Interface

```typescript
interface WindowType {
  id: string
  wall: 'front' | 'back' | 'left' | 'right'
  position: number        // 0-1 (percentage along wall)
  heightPosition: number  // 0-1 (vertical position)
  width: number           // meters
  height: number          // meters
  style: 'fixed' | 'sliding' | 'awning'
}
```

### UI State

```typescript
// Selection state
const [selectedId, setSelectedId] = useState<string | null>(null)

// Edit mode (enables dragging, disables camera rotation)
const [editMode, setEditMode] = useState(false)

// Hotspot visibility
const [showHotspots, setShowHotspots] = useState(true)

// Camera preset
const [cameraPreset, setCameraPreset] = useState('3d')
```

## 3D Coordinate System

The application uses Three.js's right-handed coordinate system:

```
        Y (up)
        │
        │
        │
        └───────── X (right)
       /
      /
     Z (toward viewer)
```

### Building Orientation

- **Origin**: Center of the building floor
- **X-axis**: Building width (left-right)
- **Y-axis**: Building height (up-down)
- **Z-axis**: Building length (front-back)

### Wall Positions

| Wall | Position | Normal Direction |
|------|----------|------------------|
| Front | z = +length/2 | +Z |
| Back | z = -length/2 | -Z |
| Left | x = -width/2 | -X |
| Right | x = +width/2 | +X |

## Interaction Model

### View Mode (Default)

- **OrbitControls**: Enabled for camera rotation
- **Dragging**: Disabled
- **Hotspots**: Visible but non-interactive

### Edit Mode

- **OrbitControls**: Rotation disabled (zoom/pan still work)
- **Dragging**: Enabled for doors/windows
- **Hotspots**: Clickable to add new openings

### Drag Implementation

Dragging uses Three.js raycasting with a plane intersection:

1. On pointer down: Create a plane parallel to the wall
2. On pointer move: Raycast to plane, calculate new position
3. Constrain position to wall bounds (0.1 to 0.9)
4. Update state with new position
5. On pointer up: End drag operation

```typescript
// Simplified drag logic
const handlePointerMove = (event) => {
  if (!isDragging) return
  
  // Create ray from camera through mouse position
  raycaster.setFromCamera(mouse, camera)
  
  // Intersect with wall plane
  const intersects = raycaster.ray.intersectPlane(wallPlane, intersection)
  
  if (intersects) {
    // Calculate normalized position (0-1)
    const newPosition = calculatePosition(intersection, wallBounds)
    
    // Clamp to valid range
    const clampedPosition = Math.max(0.1, Math.min(0.9, newPosition))
    
    // Update state
    onDrag(id, clampedPosition)
  }
}
```

## Performance Considerations

### Rendering Optimization

1. **Memoization**: Components use `React.memo` and `useCallback` to prevent unnecessary re-renders
2. **Geometry Reuse**: Common geometries (boxes, planes) are reused across components
3. **Material Sharing**: Materials are created once and shared where possible

### State Updates

1. **Batched Updates**: React 18's automatic batching reduces render cycles
2. **Selective Updates**: Only affected components re-render on state change
3. **Callback Stability**: `useCallback` ensures stable function references

### 3D Scene

1. **Frustum Culling**: Three.js automatically culls objects outside camera view
2. **Level of Detail**: Not implemented (buildings are relatively simple)
3. **Shadow Maps**: Disabled for performance (can be enabled if needed)

## File Organization

```
src/
├── App.tsx              # All components (monolithic for simplicity)
├── App.css              # Global styles and Tailwind overrides
├── main.tsx             # React entry point
├── index.css            # Tailwind imports
├── lib/
│   └── utils.ts         # Utility functions (cn helper)
└── components/
    └── ui/              # shadcn/ui components
        ├── button.tsx
        ├── card.tsx
        ├── input.tsx
        ├── label.tsx
        ├── select.tsx
        ├── slider.tsx
        └── tabs.tsx
```

## Future Refactoring Suggestions

1. **Component Extraction**: Move 3D components to separate files
2. **State Management**: Consider Zustand for complex state
3. **Custom Hooks**: Extract drag logic into reusable hooks
4. **Code Splitting**: Lazy load configuration panel tabs
5. **Testing**: Add unit tests for state logic and integration tests for 3D interactions
