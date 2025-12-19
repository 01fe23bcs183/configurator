import { useState, useRef, Suspense, useCallback, useMemo } from 'react'
import { Canvas, useThree, ThreeEvent } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera, Grid, Environment, Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import './App.css'


interface BuildingConfig {
  width: number
  length: number
  height: number
  roofHeight: number
  roofType: 'gable' | 'single-slope' | 'flat'
  wallColor: string
  roofColor: string
  trimColor: string
  showDimensions: boolean
  showStructure: boolean
  doors: Door[]
  windows: WindowType[]
  baySpacing: number
  hasLeanTo: boolean
  leanToSide: 'left' | 'right'
  leanToWidth: number
  leanToHeight: number
  insulationType: 'none' | 'standard' | 'premium'
  wallMaterial: 'metal' | 'sandwich-panel' | 'brick-lower'
}

interface Door {
  id: string
  wall: 'front' | 'back' | 'left' | 'right'
  position: number
  width: number
  height: number
  type: 'roll-up' | 'walk-in' | 'sliding' | 'sectional' | 'glass'
}

interface WindowType {
  id: string
  wall: 'front' | 'back' | 'left' | 'right'
  position: number
  heightPosition: number
  width: number
  height: number
  style: 'fixed' | 'sliding' | 'awning'
}

interface BuildingTemplate {
  name: string
  icon: string
  description: string
  config: Partial<BuildingConfig>
}

const TEMPLATES: BuildingTemplate[] = [
  { name: 'Warehouse', icon: '🏭', description: 'Large storage facility', config: { width: 20, length: 40, height: 8, roofHeight: 2, roofType: 'gable', baySpacing: 6, doors: [{ id: 'door-1', wall: 'front', position: 0.25, width: 5, height: 5, type: 'roll-up' }, { id: 'door-2', wall: 'front', position: 0.75, width: 5, height: 5, type: 'roll-up' }], windows: [] } },
  { name: 'Workshop', icon: '🔧', description: 'Manufacturing space', config: { width: 15, length: 25, height: 6, roofHeight: 1.5, roofType: 'single-slope', baySpacing: 5, doors: [{ id: 'door-1', wall: 'front', position: 0.5, width: 4, height: 4, type: 'roll-up' }], windows: [{ id: 'window-1', wall: 'left', position: 0.5, heightPosition: 1.5, width: 2, height: 1.2, style: 'fixed' }] } },
  { name: 'Aircraft Hangar', icon: '✈️', description: 'Large clear-span building', config: { width: 30, length: 40, height: 10, roofHeight: 3, roofType: 'gable', baySpacing: 8, doors: [{ id: 'door-1', wall: 'front', position: 0.5, width: 20, height: 8, type: 'sliding' }], windows: [] } },
  { name: 'Retail Store', icon: '🏪', description: 'Commercial retail space', config: { width: 12, length: 20, height: 5, roofHeight: 1, roofType: 'flat', baySpacing: 4, wallMaterial: 'brick-lower', doors: [{ id: 'door-1', wall: 'front', position: 0.3, width: 2, height: 2.5, type: 'glass' }], windows: [{ id: 'window-1', wall: 'front', position: 0.6, heightPosition: 0.5, width: 4, height: 2, style: 'fixed' }] } },
  { name: 'Agricultural', icon: '🌾', description: 'Farm building / barn', config: { width: 18, length: 30, height: 6, roofHeight: 3, roofType: 'gable', baySpacing: 5, hasLeanTo: true, leanToSide: 'left', leanToWidth: 6, leanToHeight: 4, doors: [{ id: 'door-1', wall: 'front', position: 0.5, width: 6, height: 5, type: 'sliding' }], windows: [] } },
  { name: 'Office Building', icon: '🏢', description: 'Commercial office space', config: { width: 15, length: 25, height: 4, roofHeight: 0.5, roofType: 'flat', baySpacing: 5, wallMaterial: 'sandwich-panel', insulationType: 'premium', doors: [{ id: 'door-1', wall: 'front', position: 0.2, width: 1.8, height: 2.4, type: 'glass' }], windows: [{ id: 'window-1', wall: 'front', position: 0.5, heightPosition: 1, width: 2, height: 1.5, style: 'fixed' }] } },
]

const CAMERA_PRESETS = [
  { name: '3D View', icon: '🎥', position: [25, 15, 25] as [number, number, number] },
  { name: 'Front', icon: '⬆️', position: [0, 5, 40] as [number, number, number] },
  { name: 'Back', icon: '⬇️', position: [0, 5, -40] as [number, number, number] },
  { name: 'Left', icon: '⬅️', position: [-40, 5, 0] as [number, number, number] },
  { name: 'Right', icon: '➡️', position: [40, 5, 0] as [number, number, number] },
  { name: 'Top', icon: '🔝', position: [0, 50, 0.1] as [number, number, number] },
  { name: 'Isometric', icon: '📐', position: [30, 30, 30] as [number, number, number] },
]

function StructuralFrame({ config }: { config: BuildingConfig }) {
  const { width, length, height, roofHeight, roofType, baySpacing } = config
  const frameColor = '#4a90d9'
  const purlinColor = '#6ba3e0'
  const numBays = Math.max(2, Math.ceil(length / baySpacing))
  const actualBaySpacing = length / numBays
  const frames: JSX.Element[] = []
  for (let i = 0; i <= numBays; i++) {
    const zPos = -length / 2 + i * actualBaySpacing
    frames.push(
      <group key={`frame-${i}`}>
        <mesh position={[-width / 2 + 0.1, height / 2, zPos]}><boxGeometry args={[0.15, height, 0.15]} /><meshStandardMaterial color={frameColor} metalness={0.6} roughness={0.4} /></mesh>
        <mesh position={[width / 2 - 0.1, height / 2, zPos]}><boxGeometry args={[0.15, height, 0.15]} /><meshStandardMaterial color={frameColor} metalness={0.6} roughness={0.4} /></mesh>
        <mesh position={[0, height - 0.075, zPos]}><boxGeometry args={[width - 0.2, 0.15, 0.12]} /><meshStandardMaterial color={frameColor} metalness={0.6} roughness={0.4} /></mesh>
        {roofType === 'gable' && (<><Line points={[[-width / 2, height, zPos], [0, height + roofHeight, zPos]]} color={frameColor} lineWidth={3} /><Line points={[[0, height + roofHeight, zPos], [width / 2, height, zPos]]} color={frameColor} lineWidth={3} /></>)}
        {roofType === 'single-slope' && (<Line points={[[-width / 2, height, zPos], [width / 2, height + roofHeight, zPos]]} color={frameColor} lineWidth={3} />)}
      </group>
    )
  }
  const numPurlins = Math.ceil(width / 1.5)
  for (let i = 0; i <= numPurlins; i++) {
    const xPos = -width / 2 + i * (width / numPurlins)
    let yPos = height
    if (roofType === 'gable') yPos = height + roofHeight * (1 - Math.abs(xPos) / (width / 2))
    else if (roofType === 'single-slope') yPos = height + roofHeight * ((xPos + width / 2) / width)
    frames.push(<mesh key={`purlin-${i}`} position={[xPos, yPos + 0.05, 0]}><boxGeometry args={[0.08, 0.08, length]} /><meshStandardMaterial color={purlinColor} /></mesh>)
  }
  return <group>{frames}</group>
}

function LeanTo({ config }: { config: BuildingConfig }) {
  const { width, height, leanToSide, leanToWidth, leanToHeight, wallColor, roofColor } = config
  const xOffset = leanToSide === 'left' ? -width / 2 - leanToWidth / 2 : width / 2 + leanToWidth / 2
  const roofSlope = (height - leanToHeight) / leanToWidth
  return (
    <group position={[xOffset, 0, 0]}>
      <mesh position={[0, -0.04, 0]} receiveShadow><boxGeometry args={[leanToWidth + 0.2, 0.08, config.length + 0.2]} /><meshStandardMaterial color="#707070" /></mesh>
      <mesh position={[leanToSide === 'left' ? -leanToWidth / 2 : leanToWidth / 2, leanToHeight / 2, 0]} castShadow><boxGeometry args={[0.1, leanToHeight, config.length]} /><meshStandardMaterial color={wallColor} /></mesh>
      <mesh position={[0, leanToHeight / 2, config.length / 2]} castShadow><boxGeometry args={[leanToWidth, leanToHeight, 0.1]} /><meshStandardMaterial color={wallColor} /></mesh>
      <mesh position={[0, leanToHeight / 2, -config.length / 2]} castShadow><boxGeometry args={[leanToWidth, leanToHeight, 0.1]} /><meshStandardMaterial color={wallColor} /></mesh>
      <mesh position={[0, (height + leanToHeight) / 2, 0]} rotation={[0, 0, leanToSide === 'left' ? Math.atan(roofSlope) : -Math.atan(roofSlope)]} castShadow><boxGeometry args={[Math.sqrt(leanToWidth * leanToWidth + (height - leanToHeight) * (height - leanToHeight)), 0.1, config.length + 0.2]} /><meshStandardMaterial color={roofColor} /></mesh>
    </group>
  )
}

// Draggable Door Component
interface DraggableDoorProps {
  door: Door
  config: BuildingConfig
  isSelected: boolean
  onSelect: (id: string) => void
  onDrag: (id: string, newPosition: number) => void
  editMode: boolean
}

function DraggableDoor({ door, config, isSelected, onSelect, onDrag, editMode }: DraggableDoorProps) {
  const { width, length, trimColor } = config
  const meshRef = useRef<THREE.Mesh>(null)
  const [isDragging, setIsDragging] = useState(false)
  const { camera, raycaster, pointer } = useThree()
  
  const wallWidth = door.wall === 'front' || door.wall === 'back' ? width : length
  const xPos = (door.position - 0.5) * wallWidth
  
  let position: [number, number, number] = [0, 0, 0]
  let rotation: [number, number, number] = [0, 0, 0]
  
  switch (door.wall) {
    case 'front':
      position = [xPos, door.height / 2, length / 2 + 0.06]
      break
    case 'back':
      position = [xPos, door.height / 2, -length / 2 - 0.06]
      rotation = [0, Math.PI, 0]
      break
    case 'left':
      position = [-width / 2 - 0.06, door.height / 2, xPos]
      rotation = [0, Math.PI / 2, 0]
      break
    case 'right':
      position = [width / 2 + 0.06, door.height / 2, xPos]
      rotation = [0, -Math.PI / 2, 0]
      break
  }
  
  // Create wall plane for raycasting during drag
  const wallPlane = useMemo(() => {
    const plane = new THREE.Plane()
    switch (door.wall) {
      case 'front':
        plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, length / 2))
        break
      case 'back':
        plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -length / 2))
        break
      case 'left':
        plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(-width / 2, 0, 0))
        break
      case 'right':
        plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(1, 0, 0), new THREE.Vector3(width / 2, 0, 0))
        break
    }
    return plane
  }, [door.wall, width, length])
  
  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!editMode) return
    e.stopPropagation()
    onSelect(door.id)
    setIsDragging(true)
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  
  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isDragging || !editMode) return
    e.stopPropagation()
    
    raycaster.setFromCamera(pointer, camera)
    const intersectPoint = new THREE.Vector3()
    raycaster.ray.intersectPlane(wallPlane, intersectPoint)
    
    if (intersectPoint) {
      let newPos: number
      if (door.wall === 'front' || door.wall === 'back') {
        newPos = (intersectPoint.x / wallWidth) + 0.5
      } else {
        newPos = (intersectPoint.z / wallWidth) + 0.5
      }
      // Clamp position to keep door within wall bounds
      const minPos = (door.width / 2) / wallWidth
      const maxPos = 1 - minPos
      newPos = Math.max(minPos, Math.min(maxPos, newPos))
      onDrag(door.id, newPos)
    }
  }
  
  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!editMode) return
    e.stopPropagation()
    setIsDragging(false)
    ;(e.target as HTMLElement).releasePointerCapture?.(e.pointerId)
  }
  
  return (
    <group position={position} rotation={rotation}>
      {/* Selection highlight */}
      {isSelected && (
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[door.width + 0.3, door.height + 0.2, 0.02]} />
          <meshBasicMaterial color="#ff9500" transparent opacity={0.5} />
        </mesh>
      )}
      {/* Door frame */}
      <mesh
        ref={meshRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <boxGeometry args={[door.width + 0.1, door.height + 0.05, 0.05]} />
        <meshStandardMaterial color={trimColor} />
      </mesh>
      {/* Door panel */}
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[door.width - 0.1, door.height - 0.1, 0.02]} />
        <meshStandardMaterial color={door.type === 'roll-up' ? '#4a4a4a' : '#8b4513'} />
      </mesh>
      {/* Roll-up door lines */}
      {door.type === 'roll-up' && (
        <>
          {[...Array(Math.floor(door.height / 0.3))].map((_, i) => (
            <mesh key={i} position={[0, -door.height / 2 + 0.15 + i * 0.3, 0.04]}>
              <boxGeometry args={[door.width - 0.15, 0.02, 0.01]} />
              <meshStandardMaterial color="#2a2a2a" />
            </mesh>
          ))}
        </>
      )}
      {/* Drag indicator when in edit mode */}
      {editMode && (
        <Html position={[0, door.height / 2 + 0.3, 0]} center>
          <div className={`px-2 py-1 rounded text-xs font-bold ${isSelected ? 'bg-orange-500 text-white' : 'bg-gray-800 text-gray-300'}`}>
            {isDragging ? '↔ Dragging...' : '↔ Drag to move'}
          </div>
        </Html>
      )}
    </group>
  )
}

// Draggable Window Component
interface DraggableWindowProps {
  window: WindowType
  config: BuildingConfig
  isSelected: boolean
  onSelect: (id: string) => void
  onDrag: (id: string, newPosition: number, newHeightPosition?: number) => void
  editMode: boolean
}

function DraggableWindow({ window, config, isSelected, onSelect, onDrag, editMode }: DraggableWindowProps) {
  const { width, length, height, trimColor } = config
  const meshRef = useRef<THREE.Mesh>(null)
  const [isDragging, setIsDragging] = useState(false)
  const { camera, raycaster, pointer } = useThree()
  
  const wallWidth = window.wall === 'front' || window.wall === 'back' ? width : length
  const xPos = (window.position - 0.5) * wallWidth
  
  let position: [number, number, number] = [0, 0, 0]
  let rotation: [number, number, number] = [0, 0, 0]
  
  switch (window.wall) {
    case 'front':
      position = [xPos, window.heightPosition + window.height / 2, length / 2 + 0.06]
      break
    case 'back':
      position = [xPos, window.heightPosition + window.height / 2, -length / 2 - 0.06]
      rotation = [0, Math.PI, 0]
      break
    case 'left':
      position = [-width / 2 - 0.06, window.heightPosition + window.height / 2, xPos]
      rotation = [0, Math.PI / 2, 0]
      break
    case 'right':
      position = [width / 2 + 0.06, window.heightPosition + window.height / 2, xPos]
      rotation = [0, -Math.PI / 2, 0]
      break
  }
  
  // Create wall plane for raycasting during drag
  const wallPlane = useMemo(() => {
    const plane = new THREE.Plane()
    switch (window.wall) {
      case 'front':
        plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, length / 2))
        break
      case 'back':
        plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -length / 2))
        break
      case 'left':
        plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(-width / 2, 0, 0))
        break
      case 'right':
        plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(1, 0, 0), new THREE.Vector3(width / 2, 0, 0))
        break
    }
    return plane
  }, [window.wall, width, length])
  
  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!editMode) return
    e.stopPropagation()
    onSelect(window.id)
    setIsDragging(true)
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  
  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isDragging || !editMode) return
    e.stopPropagation()
    
    raycaster.setFromCamera(pointer, camera)
    const intersectPoint = new THREE.Vector3()
    raycaster.ray.intersectPlane(wallPlane, intersectPoint)
    
    if (intersectPoint) {
      let newPos: number
      if (window.wall === 'front' || window.wall === 'back') {
        newPos = (intersectPoint.x / wallWidth) + 0.5
      } else {
        newPos = (intersectPoint.z / wallWidth) + 0.5
      }
      // Clamp horizontal position
      const minPos = (window.width / 2) / wallWidth
      const maxPos = 1 - minPos
      newPos = Math.max(minPos, Math.min(maxPos, newPos))
      
      // Also update height position for windows
      let newHeightPos = intersectPoint.y - window.height / 2
      newHeightPos = Math.max(0.5, Math.min(height - window.height - 0.5, newHeightPos))
      
      onDrag(window.id, newPos, newHeightPos)
    }
  }
  
  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!editMode) return
    e.stopPropagation()
    setIsDragging(false)
    ;(e.target as HTMLElement).releasePointerCapture?.(e.pointerId)
  }
  
  return (
    <group position={position} rotation={rotation}>
      {/* Selection highlight */}
      {isSelected && (
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[window.width + 0.3, window.height + 0.2, 0.02]} />
          <meshBasicMaterial color="#ff9500" transparent opacity={0.5} />
        </mesh>
      )}
      {/* Window frame */}
      <mesh
        ref={meshRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <boxGeometry args={[window.width + 0.1, window.height + 0.1, 0.05]} />
        <meshStandardMaterial color={trimColor} />
      </mesh>
      {/* Window glass */}
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[window.width - 0.05, window.height - 0.05, 0.02]} />
        <meshStandardMaterial color="#87ceeb" transparent opacity={0.5} />
      </mesh>
      {/* Window dividers */}
      <mesh position={[0, 0, 0.04]}>
        <boxGeometry args={[0.02, window.height - 0.05, 0.01]} />
        <meshStandardMaterial color={trimColor} />
      </mesh>
      <mesh position={[0, 0, 0.04]}>
        <boxGeometry args={[window.width - 0.05, 0.02, 0.01]} />
        <meshStandardMaterial color={trimColor} />
      </mesh>
      {/* Drag indicator when in edit mode */}
      {editMode && (
        <Html position={[0, window.height / 2 + 0.2, 0]} center>
          <div className={`px-2 py-1 rounded text-xs font-bold ${isSelected ? 'bg-orange-500 text-white' : 'bg-gray-800 text-gray-300'}`}>
            {isDragging ? '↔↕ Dragging...' : '↔↕ Drag to move'}
          </div>
        </Html>
      )}
    </group>
  )
}

// Wall Hotspot Component (for adding new openings)
interface WallHotspotProps {
  wall: 'front' | 'back' | 'left' | 'right'
  position: [number, number, number]
  onAddDoor: (wall: 'front' | 'back' | 'left' | 'right', position: number) => void
  onAddWindow: (wall: 'front' | 'back' | 'left' | 'right', position: number, heightPosition: number) => void
  config: BuildingConfig
}

function WallHotspot({ wall, position, onAddDoor, onAddWindow, config }: WallHotspotProps) {
  const [showMenu, setShowMenu] = useState(false)
  const { width, length } = config
  const wallWidth = wall === 'front' || wall === 'back' ? width : length
  
  // Calculate normalized position (0-1) based on world position
  let normalizedPos: number
  if (wall === 'front' || wall === 'back') {
    normalizedPos = (position[0] / wallWidth) + 0.5
  } else {
    normalizedPos = (position[2] / wallWidth) + 0.5
  }
  
  const handleAddDoor = () => {
    onAddDoor(wall, normalizedPos)
    setShowMenu(false)
  }
  
  const handleAddWindow = () => {
    onAddWindow(wall, normalizedPos, position[1])
    setShowMenu(false)
  }
  
  let rotation: [number, number, number] = [0, 0, 0]
  switch (wall) {
    case 'back': rotation = [0, Math.PI, 0]; break
    case 'left': rotation = [0, Math.PI / 2, 0]; break
    case 'right': rotation = [0, -Math.PI / 2, 0]; break
  }
  
  return (
    <group position={position} rotation={rotation}>
      <mesh onClick={() => setShowMenu(!showMenu)}>
        <circleGeometry args={[0.3, 32]} />
        <meshBasicMaterial color="#ff9500" transparent opacity={0.8} />
      </mesh>
      <Html center>
        <div 
          className="w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center cursor-pointer hover:bg-orange-400 transition-colors text-white font-bold text-lg shadow-lg"
          onClick={() => setShowMenu(!showMenu)}
        >
          +
        </div>
        {showMenu && (
          <div className="absolute top-8 left-1/2 -translate-x-1/2 bg-gray-900 rounded-lg shadow-xl p-2 z-50 min-w-32">
            <button 
              onClick={handleAddDoor}
              className="w-full px-3 py-2 text-left text-white hover:bg-gray-700 rounded text-sm flex items-center gap-2"
            >
              🚪 Add Door
            </button>
            <button 
              onClick={handleAddWindow}
              className="w-full px-3 py-2 text-left text-white hover:bg-gray-700 rounded text-sm flex items-center gap-2"
            >
              🪟 Add Window
            </button>
          </div>
        )}
      </Html>
    </group>
  )
}

// Generate hotspots for all walls
function WallHotspots({ config, onAddDoor, onAddWindow, visible }: { 
  config: BuildingConfig
  onAddDoor: (wall: 'front' | 'back' | 'left' | 'right', position: number) => void
  onAddWindow: (wall: 'front' | 'back' | 'left' | 'right', position: number, heightPosition: number) => void
  visible: boolean
}) {
  const { width, length, height, baySpacing } = config
  
  if (!visible) return null
  
  const hotspots: JSX.Element[] = []
  const hotspotHeight = height / 2
  
  // Front wall hotspots
  const numFrontBays = Math.ceil(width / baySpacing)
  for (let i = 0; i < numFrontBays; i++) {
    const x = -width / 2 + (i + 0.5) * (width / numFrontBays)
    hotspots.push(
      <WallHotspot 
        key={`front-${i}`}
        wall="front"
        position={[x, hotspotHeight, length / 2 + 0.1]}
        onAddDoor={onAddDoor}
        onAddWindow={onAddWindow}
        config={config}
      />
    )
  }
  
  // Back wall hotspots
  for (let i = 0; i < numFrontBays; i++) {
    const x = -width / 2 + (i + 0.5) * (width / numFrontBays)
    hotspots.push(
      <WallHotspot 
        key={`back-${i}`}
        wall="back"
        position={[x, hotspotHeight, -length / 2 - 0.1]}
        onAddDoor={onAddDoor}
        onAddWindow={onAddWindow}
        config={config}
      />
    )
  }
  
  // Left wall hotspots
  const numSideBays = Math.ceil(length / baySpacing)
  for (let i = 0; i < numSideBays; i++) {
    const z = -length / 2 + (i + 0.5) * (length / numSideBays)
    hotspots.push(
      <WallHotspot 
        key={`left-${i}`}
        wall="left"
        position={[-width / 2 - 0.1, hotspotHeight, z]}
        onAddDoor={onAddDoor}
        onAddWindow={onAddWindow}
        config={config}
      />
    )
  }
  
  // Right wall hotspots
  for (let i = 0; i < numSideBays; i++) {
    const z = -length / 2 + (i + 0.5) * (length / numSideBays)
    hotspots.push(
      <WallHotspot 
        key={`right-${i}`}
        wall="right"
        position={[width / 2 + 0.1, hotspotHeight, z]}
        onAddDoor={onAddDoor}
        onAddWindow={onAddWindow}
        config={config}
      />
    )
  }
  
  return <>{hotspots}</>
}

// Color palette
const COLORS = {
  walls: [
    { name: 'Arctic White', value: '#f5f5f5' },
    { name: 'Light Gray', value: '#d3d3d3' },
    { name: 'Charcoal', value: '#36454f' },
    { name: 'Navy Blue', value: '#000080' },
    { name: 'Forest Green', value: '#228b22' },
    { name: 'Barn Red', value: '#7c0a02' },
    { name: 'Tan', value: '#d2b48c' },
    { name: 'Clay', value: '#b66a50' },
  ],
  roof: [
    { name: 'Galvalume', value: '#a8a9ad' },
    { name: 'White', value: '#ffffff' },
    { name: 'Charcoal', value: '#36454f' },
    { name: 'Green', value: '#355e3b' },
    { name: 'Red', value: '#8b0000' },
    { name: 'Blue', value: '#00008b' },
  ],
}

// 3D Building Component
interface BuildingProps {
  config: BuildingConfig
  selectedId: string | null
  onSelectOpening: (id: string | null) => void
  onDragDoor: (id: string, newPosition: number) => void
  onDragWindow: (id: string, newPosition: number, newHeightPosition?: number) => void
  onAddDoor: (wall: 'front' | 'back' | 'left' | 'right', position: number) => void
  onAddWindow: (wall: 'front' | 'back' | 'left' | 'right', position: number, heightPosition: number) => void
  editMode: boolean
  showHotspots: boolean
}

function Building({ config, selectedId, onSelectOpening, onDragDoor, onDragWindow, onAddDoor, onAddWindow, editMode, showHotspots }: BuildingProps) {
  const groupRef = useRef<THREE.Group>(null)
  
  const { width, length, height, roofHeight, roofType, wallColor, roofColor, trimColor } = config
  
  // Create roof geometry based on type
  const createRoofGeometry = () => {
    if (roofType === 'flat') {
      return <boxGeometry args={[width + 0.2, 0.1, length + 0.2]} />
    } else if (roofType === 'single-slope') {
      const shape = new THREE.Shape()
      shape.moveTo(-width / 2, 0)
      shape.lineTo(width / 2, 0)
      shape.lineTo(width / 2, roofHeight)
      shape.lineTo(-width / 2, 0)
      
      const extrudeSettings = { depth: length, bevelEnabled: false }
      return <extrudeGeometry args={[shape, extrudeSettings]} />
    } else {
      // Gable roof
      const shape = new THREE.Shape()
      shape.moveTo(-width / 2 - 0.1, 0)
      shape.lineTo(0, roofHeight)
      shape.lineTo(width / 2 + 0.1, 0)
      shape.lineTo(-width / 2 - 0.1, 0)
      
      const extrudeSettings = { depth: length + 0.2, bevelEnabled: false }
      return <extrudeGeometry args={[shape, extrudeSettings]} />
    }
  }

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* Floor/Foundation */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[width + 0.4, 0.1, length + 0.4]} />
        <meshStandardMaterial color="#808080" />
      </mesh>
      
      {/* Front Wall */}
      <mesh position={[0, height / 2, length / 2]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.1]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>
      
      {/* Back Wall */}
      <mesh position={[0, height / 2, -length / 2]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.1]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>
      
      {/* Left Wall */}
      <mesh position={[-width / 2, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, height, length]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>
      
      {/* Right Wall */}
      <mesh position={[width / 2, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, height, length]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>
      
      {/* Gable ends for gable roof */}
      {roofType === 'gable' && (
        <>
          <mesh position={[0, height, length / 2 + 0.01]} castShadow>
            <shapeGeometry args={[(() => {
              const shape = new THREE.Shape()
              shape.moveTo(-width / 2, 0)
              shape.lineTo(0, roofHeight)
              shape.lineTo(width / 2, 0)
              shape.lineTo(-width / 2, 0)
              return shape
            })()]} />
            <meshStandardMaterial color={wallColor} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, height, -length / 2 - 0.01]} rotation={[0, Math.PI, 0]} castShadow>
            <shapeGeometry args={[(() => {
              const shape = new THREE.Shape()
              shape.moveTo(-width / 2, 0)
              shape.lineTo(0, roofHeight)
              shape.lineTo(width / 2, 0)
              shape.lineTo(-width / 2, 0)
              return shape
            })()]} />
            <meshStandardMaterial color={wallColor} side={THREE.DoubleSide} />
          </mesh>
        </>
      )}
      
      {/* Roof */}
      <group position={[0, height, -length / 2 - 0.1]}>
        <mesh castShadow receiveShadow>
          {createRoofGeometry()}
          <meshStandardMaterial color={roofColor} side={THREE.DoubleSide} />
        </mesh>
      </group>
      
      {/* Trim/Edges */}
      <lineSegments position={[0, height / 2, 0]}>
        <edgesGeometry args={[new THREE.BoxGeometry(width, height, length)]} />
        <lineBasicMaterial color={trimColor} linewidth={2} />
      </lineSegments>
      
      {/* Draggable Doors */}
      {config.doors.map(door => (
        <DraggableDoor
          key={door.id}
          door={door}
          config={config}
          isSelected={selectedId === door.id}
          onSelect={onSelectOpening}
          onDrag={onDragDoor}
          editMode={editMode}
        />
      ))}
      
      {/* Draggable Windows */}
      {config.windows.map(window => (
        <DraggableWindow
          key={window.id}
          window={window}
          config={config}
          isSelected={selectedId === window.id}
          onSelect={onSelectOpening}
          onDrag={onDragWindow}
          editMode={editMode}
        />
      ))}
      
      {/* Wall Hotspots for adding new openings */}
      <WallHotspots 
        config={config}
        onAddDoor={onAddDoor}
        onAddWindow={onAddWindow}
        visible={showHotspots && editMode}
      />
      
      {/* Structural Frame */}
      {config.showStructure && <StructuralFrame config={config} />}
      
      {/* Lean-To */}
      {config.hasLeanTo && <LeanTo config={config} />}
      
      {/* Dimensions */}
      {config.showDimensions && (
        <>
          <Html position={[0, -0.5, length / 2 + 1]} center>
            <div className="bg-black/80 text-white px-2 py-1 rounded text-sm whitespace-nowrap">
              Width: {width.toFixed(1)}m
            </div>
          </Html>
          <Html position={[width / 2 + 1, -0.5, 0]} center>
            <div className="bg-black/80 text-white px-2 py-1 rounded text-sm whitespace-nowrap">
              Length: {length.toFixed(1)}m
            </div>
          </Html>
          <Html position={[width / 2 + 1, height / 2, length / 2]} center>
            <div className="bg-black/80 text-white px-2 py-1 rounded text-sm whitespace-nowrap">
              Height: {height.toFixed(1)}m
            </div>
          </Html>
        </>
      )}
    </group>
  )
}

function CameraController({ targetPosition }: { targetPosition: [number, number, number] | null }) {
  const { camera } = useThree()
  if (targetPosition) { camera.position.set(...targetPosition); camera.lookAt(0, 0, 0) }
  return null
}

// Scene Component
interface SceneProps {
  config: BuildingConfig
  cameraPosition: [number, number, number] | null
  selectedId: string | null
  onSelectOpening: (id: string | null) => void
  onDragDoor: (id: string, newPosition: number) => void
  onDragWindow: (id: string, newPosition: number, newHeightPosition?: number) => void
  onAddDoor: (wall: 'front' | 'back' | 'left' | 'right', position: number) => void
  onAddWindow: (wall: 'front' | 'back' | 'left' | 'right', position: number, heightPosition: number) => void
  editMode: boolean
  showHotspots: boolean
}

function Scene({ config, cameraPosition, selectedId, onSelectOpening, onDragDoor, onDragWindow, onAddDoor, onAddWindow, editMode, showHotspots }: SceneProps) {
  const controlsRef = useRef<any>(null)
  
  return (
    <>
      <PerspectiveCamera makeDefault position={[25, 15, 25]} />
      <CameraController targetPosition={cameraPosition} />
      <OrbitControls 
        ref={controlsRef}
        enablePan={true}
        enableZoom={true}
        enableRotate={!editMode}
        minDistance={5}
        maxDistance={100}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
      
      <ambientLight intensity={0.4} />
      <directionalLight 
        position={[15, 25, 15]} 
        intensity={1.2} 
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <directionalLight position={[-10, 10, -10]} intensity={0.3} />
      
      <Building 
        config={config}
        selectedId={selectedId}
        onSelectOpening={onSelectOpening}
        onDragDoor={onDragDoor}
        onDragWindow={onDragWindow}
        onAddDoor={onAddDoor}
        onAddWindow={onAddWindow}
        editMode={editMode}
        showHotspots={showHotspots}
      />
      
      <Grid 
        args={[100, 100]} 
        position={[0, -0.11, 0]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#4a4a4a"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#6a6a6a"
        fadeDistance={80}
        fadeStrength={1}
      />
      
      <Environment preset="city" />
    </>
  )
}

// Configuration Panel Component
function ConfigPanel({ 
  config, 
  setConfig,
  activeTab,
  setActiveTab,
  onExport,
  onApplyTemplate
}: { 
  config: BuildingConfig
  setConfig: (config: BuildingConfig) => void
  activeTab: string
  setActiveTab: (tab: string) => void
  onExport: () => void
  onApplyTemplate: (template: BuildingTemplate) => void
}) {
  const tabs = [
    { id: 'templates', label: 'Templates', icon: '📋' },
    { id: 'building', label: 'Building', icon: '🏗️' },
    { id: 'colors', label: 'Colors', icon: '🎨' },
    { id: 'openings', label: 'Openings', icon: '🚪' },
    { id: 'options', label: 'Options', icon: '⚙️' },
  ]
  
  const addDoor = () => {
    const newDoor: Door = {
      id: `door-${Date.now()}`,
      wall: 'front',
      position: 0.5,
      width: 3,
      height: 3.5,
      type: 'roll-up'
    }
    setConfig({ ...config, doors: [...config.doors, newDoor] })
  }
  
  const addWindow = () => {
    const newWindow: WindowType = {
      id: `window-${Date.now()}`,
      wall: 'front',
      position: 0.3,
      heightPosition: 1.5,
      width: 1.2,
      height: 1,
      style: 'fixed'
    }
    setConfig({ ...config, windows: [...config.windows, newWindow] })
  }
  
  const removeDoor = (id: string) => {
    setConfig({ ...config, doors: config.doors.filter(d => d.id !== id) })
  }
  
  const removeWindow = (id: string) => {
    setConfig({ ...config, windows: config.windows.filter(w => w.id !== id) })
  }
  
  const updateDoor = (id: string, updates: Partial<Door>) => {
    setConfig({
      ...config,
      doors: config.doors.map(d => d.id === id ? { ...d, ...updates } : d)
    })
  }
  
  const updateWindow = (id: string, updates: Partial<WindowType>) => {
    setConfig({
      ...config,
      windows: config.windows.map(w => w.id === id ? { ...w, ...updates } : w)
    })
  }

  return (
    <div className="w-80 bg-gray-900 text-white h-full flex flex-col">
      {/* Logo */}
      <div className="p-4 border-b border-gray-700">
        <h1 className="text-xl font-bold text-orange-500">Building Configurator</h1>
        <p className="text-xs text-gray-400">3D Steel Building Designer</p>
      </div>
      
      {/* Tabs */}
      <div className="flex border-b border-gray-700">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-3 px-2 text-xs font-medium transition-colors ${
              activeTab === tab.id 
                ? 'bg-gray-800 text-orange-500 border-b-2 border-orange-500' 
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <span className="block text-lg mb-1">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>
      
      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'templates' && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Building Templates</h3>
            <p className="text-xs text-gray-500">Select a template to start with a pre-configured building</p>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.map(template => (
                <button key={template.name} onClick={() => onApplyTemplate(template)} className="p-3 bg-gray-800 rounded-lg hover:bg-gray-700 transition-all text-left border border-gray-700 hover:border-orange-500/50 group">
                  <span className="text-2xl block mb-1">{template.icon}</span>
                  <span className="text-sm font-medium text-white group-hover:text-orange-500">{template.name}</span>
                  <span className="text-xs text-gray-500 block mt-0.5">{template.description}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        
        {activeTab === 'building' && (
          <>
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 uppercase">Dimensions</h3>
              
              <div>
                <label className="block text-xs text-gray-400 mb-1">Width (m)</label>
                <input
                  type="range"
                  min="5"
                  max="30"
                  step="0.5"
                  value={config.width}
                  onChange={(e) => setConfig({ ...config, width: parseFloat(e.target.value) })}
                  className="w-full accent-orange-500"
                />
                <span className="text-sm text-orange-500">{config.width.toFixed(1)}m</span>
              </div>
              
              <div>
                <label className="block text-xs text-gray-400 mb-1">Length (m)</label>
                <input
                  type="range"
                  min="5"
                  max="50"
                  step="0.5"
                  value={config.length}
                  onChange={(e) => setConfig({ ...config, length: parseFloat(e.target.value) })}
                  className="w-full accent-orange-500"
                />
                <span className="text-sm text-orange-500">{config.length.toFixed(1)}m</span>
              </div>
              
              <div>
                <label className="block text-xs text-gray-400 mb-1">Eave Height (m)</label>
                <input
                  type="range"
                  min="3"
                  max="12"
                  step="0.5"
                  value={config.height}
                  onChange={(e) => setConfig({ ...config, height: parseFloat(e.target.value) })}
                  className="w-full accent-orange-500"
                />
                <span className="text-sm text-orange-500">{config.height.toFixed(1)}m</span>
              </div>
              
              <div>
                <label className="block text-xs text-gray-400 mb-1">Roof Height (m)</label>
                <input
                  type="range"
                  min="0.5"
                  max="5"
                  step="0.25"
                  value={config.roofHeight}
                  onChange={(e) => setConfig({ ...config, roofHeight: parseFloat(e.target.value) })}
                  className="w-full accent-orange-500"
                />
                <span className="text-sm text-orange-500">{config.roofHeight.toFixed(2)}m</span>
              </div>
            </div>
            
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 uppercase">Roof Type</h3>
              <div className="grid grid-cols-3 gap-2">
                {(['gable', 'single-slope', 'flat'] as const).map(type => (
                  <button
                    key={type}
                    onClick={() => setConfig({ ...config, roofType: type })}
                    className={`p-2 rounded text-xs font-medium transition-colors ${
                      config.roofType === type
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1).replace('-', ' ')}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        
        {activeTab === 'colors' && (
          <>
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 uppercase">Wall Color</h3>
              <div className="grid grid-cols-4 gap-2">
                {COLORS.walls.map(color => (
                  <button
                    key={color.value}
                    onClick={() => setConfig({ ...config, wallColor: color.value })}
                    className={`w-full aspect-square rounded border-2 transition-all ${
                      config.wallColor === color.value
                        ? 'border-orange-500 scale-110'
                        : 'border-gray-600 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>
            
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 uppercase">Roof Color</h3>
              <div className="grid grid-cols-4 gap-2">
                {COLORS.roof.map(color => (
                  <button
                    key={color.value}
                    onClick={() => setConfig({ ...config, roofColor: color.value })}
                    className={`w-full aspect-square rounded border-2 transition-all ${
                      config.roofColor === color.value
                        ? 'border-orange-500 scale-110'
                        : 'border-gray-600 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>
            
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 uppercase">Trim Color</h3>
              <div className="grid grid-cols-4 gap-2">
                {COLORS.walls.map(color => (
                  <button
                    key={color.value}
                    onClick={() => setConfig({ ...config, trimColor: color.value })}
                    className={`w-full aspect-square rounded border-2 transition-all ${
                      config.trimColor === color.value
                        ? 'border-orange-500 scale-110'
                        : 'border-gray-600 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>
          </>
        )}
        
        {activeTab === 'openings' && (
          <>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-semibold text-gray-300 uppercase">Doors</h3>
                <button
                  onClick={addDoor}
                  className="px-3 py-1 bg-orange-500 text-white text-xs rounded hover:bg-orange-600 transition-colors"
                >
                  + Add Door
                </button>
              </div>
              
              {config.doors.map((door, index) => (
                <div key={door.id} className="bg-gray-800 rounded p-3 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Door {index + 1}</span>
                    <button
                      onClick={() => removeDoor(door.id)}
                      className="text-red-400 hover:text-red-300 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Wall</label>
                      <select
                        value={door.wall}
                        onChange={(e) => updateDoor(door.id, { wall: e.target.value as Door['wall'] })}
                        className="w-full bg-gray-700 rounded px-2 py-1 text-xs"
                      >
                        <option value="front">Front</option>
                        <option value="back">Back</option>
                        <option value="left">Left</option>
                        <option value="right">Right</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Type</label>
                      <select
                        value={door.type}
                        onChange={(e) => updateDoor(door.id, { type: e.target.value as Door['type'] })}
                        className="w-full bg-gray-700 rounded px-2 py-1 text-xs"
                      >
                        <option value="roll-up">Roll-up</option>
                        <option value="walk-in">Walk-in</option>
                        <option value="sliding">Sliding</option>
                      </select>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Position: {(door.position * 100).toFixed(0)}%</label>
                    <input
                      type="range"
                      min="0.1"
                      max="0.9"
                      step="0.05"
                      value={door.position}
                      onChange={(e) => updateDoor(door.id, { position: parseFloat(e.target.value) })}
                      className="w-full accent-orange-500"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Width: {door.width.toFixed(1)}m</label>
                      <input
                        type="range"
                        min="1"
                        max="6"
                        step="0.5"
                        value={door.width}
                        onChange={(e) => updateDoor(door.id, { width: parseFloat(e.target.value) })}
                        className="w-full accent-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Height: {door.height.toFixed(1)}m</label>
                      <input
                        type="range"
                        min="2"
                        max="5"
                        step="0.5"
                        value={door.height}
                        onChange={(e) => updateDoor(door.id, { height: parseFloat(e.target.value) })}
                        className="w-full accent-orange-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
              
              {config.doors.length === 0 && (
                <p className="text-xs text-gray-500 text-center py-4">No doors added yet</p>
              )}
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-semibold text-gray-300 uppercase">Windows</h3>
                <button
                  onClick={addWindow}
                  className="px-3 py-1 bg-orange-500 text-white text-xs rounded hover:bg-orange-600 transition-colors"
                >
                  + Add Window
                </button>
              </div>
              
              {config.windows.map((window, index) => (
                <div key={window.id} className="bg-gray-800 rounded p-3 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Window {index + 1}</span>
                    <button
                      onClick={() => removeWindow(window.id)}
                      className="text-red-400 hover:text-red-300 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                  
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Wall</label>
                    <select
                      value={window.wall}
                      onChange={(e) => updateWindow(window.id, { wall: e.target.value as WindowType['wall'] })}
                      className="w-full bg-gray-700 rounded px-2 py-1 text-xs"
                    >
                      <option value="front">Front</option>
                      <option value="back">Back</option>
                      <option value="left">Left</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Horizontal Position: {(window.position * 100).toFixed(0)}%</label>
                    <input
                      type="range"
                      min="0.1"
                      max="0.9"
                      step="0.05"
                      value={window.position}
                      onChange={(e) => updateWindow(window.id, { position: parseFloat(e.target.value) })}
                      className="w-full accent-orange-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Height from ground: {window.heightPosition.toFixed(1)}m</label>
                    <input
                      type="range"
                      min="0.5"
                      max="4"
                      step="0.25"
                      value={window.heightPosition}
                      onChange={(e) => updateWindow(window.id, { heightPosition: parseFloat(e.target.value) })}
                      className="w-full accent-orange-500"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Width: {window.width.toFixed(1)}m</label>
                      <input
                        type="range"
                        min="0.5"
                        max="3"
                        step="0.1"
                        value={window.width}
                        onChange={(e) => updateWindow(window.id, { width: parseFloat(e.target.value) })}
                        className="w-full accent-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Height: {window.height.toFixed(1)}m</label>
                      <input
                        type="range"
                        min="0.5"
                        max="2"
                        step="0.1"
                        value={window.height}
                        onChange={(e) => updateWindow(window.id, { height: parseFloat(e.target.value) })}
                        className="w-full accent-orange-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
              
              {config.windows.length === 0 && (
                <p className="text-xs text-gray-500 text-center py-4">No windows added yet</p>
              )}
            </div>
          </>
        )}
        
        {activeTab === 'options' && (
          <>
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Display Options</h3>
              <label className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-gray-800">
                <input type="checkbox" checked={config.showDimensions} onChange={(e) => setConfig({ ...config, showDimensions: e.target.checked })} className="w-4 h-4 accent-orange-500 rounded" />
                <span className="text-sm">Show Dimensions</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-gray-800">
                <input type="checkbox" checked={config.showStructure} onChange={(e) => setConfig({ ...config, showStructure: e.target.checked })} className="w-4 h-4 accent-orange-500 rounded" />
                <span className="text-sm">Show Structural Frame</span>
              </label>
            </div>
            
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Lean-To Addition</h3>
              <label className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-gray-800">
                <input type="checkbox" checked={config.hasLeanTo} onChange={(e) => setConfig({ ...config, hasLeanTo: e.target.checked })} className="w-4 h-4 accent-orange-500 rounded" />
                <span className="text-sm">Add Lean-To</span>
              </label>
              {config.hasLeanTo && (
                <div className="space-y-2 pl-2 border-l-2 border-orange-500/30">
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setConfig({ ...config, leanToSide: 'left' })} className={`p-2 rounded text-xs ${config.leanToSide === 'left' ? 'bg-orange-500 text-white' : 'bg-gray-700 text-gray-300'}`}>Left Side</button>
                    <button onClick={() => setConfig({ ...config, leanToSide: 'right' })} className={`p-2 rounded text-xs ${config.leanToSide === 'right' ? 'bg-orange-500 text-white' : 'bg-gray-700 text-gray-300'}`}>Right Side</button>
                  </div>
                  <div><label className="block text-xs text-gray-400 mb-1">Width: {config.leanToWidth.toFixed(1)}m</label><input type="range" min="2" max="10" step="0.5" value={config.leanToWidth} onChange={(e) => setConfig({ ...config, leanToWidth: parseFloat(e.target.value) })} className="w-full accent-orange-500 h-1.5" /></div>
                  <div><label className="block text-xs text-gray-400 mb-1">Height: {config.leanToHeight.toFixed(1)}m</label><input type="range" min="2" max={config.height - 0.5} step="0.5" value={config.leanToHeight} onChange={(e) => setConfig({ ...config, leanToHeight: parseFloat(e.target.value) })} className="w-full accent-orange-500 h-1.5" /></div>
                </div>
              )}
            </div>
            
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Building Summary</h3>
              <div className="bg-gray-800 rounded-lg p-3 space-y-2 text-sm border border-gray-700">
                <div className="flex justify-between"><span className="text-gray-400">Floor Area:</span><span className="text-orange-500 font-medium">{(config.width * config.length).toFixed(1)} m²</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Wall Area:</span><span className="text-orange-500 font-medium">{(2 * (config.width + config.length) * config.height).toFixed(1)} m²</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Volume:</span><span className="text-orange-500 font-medium">{(config.width * config.length * config.height).toFixed(1)} m³</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Number of Bays:</span><span className="text-orange-500 font-medium">{Math.ceil(config.length / config.baySpacing)}</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Doors:</span><span className="text-orange-500 font-medium">{config.doors.length}</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Windows:</span><span className="text-orange-500 font-medium">{config.windows.length}</span></div>
                {config.hasLeanTo && <div className="flex justify-between"><span className="text-gray-400">Lean-To Area:</span><span className="text-orange-500 font-medium">{(config.leanToWidth * config.length).toFixed(1)} m²</span></div>}
              </div>
            </div>
            
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Export</h3>
              <button onClick={onExport} className="w-full py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-all shadow-lg">Export Configuration</button>
            </div>
          </>
        )}
      </div>
      
      {/* Footer */}
      <div className="p-4 border-t border-gray-700">
        <button className="w-full py-2 bg-orange-500 text-white font-medium rounded hover:bg-orange-600 transition-colors">
          Request Quote
        </button>
      </div>
    </div>
  )
}

// Main App Component
function App() {
  const [config, setConfig] = useState<BuildingConfig>({
    width: 15,
    length: 25,
    height: 6,
    roofHeight: 2,
    roofType: 'gable',
    wallColor: '#f5f5f5',
    roofColor: '#a8a9ad',
    trimColor: '#36454f',
    showDimensions: true,
    showStructure: false,
    doors: [
      { id: 'door-1', wall: 'front', position: 0.5, width: 4, height: 4, type: 'roll-up' }
    ],
    windows: [
      { id: 'window-1', wall: 'left', position: 0.3, heightPosition: 1.5, width: 1.2, height: 1, style: 'fixed' },
      { id: 'window-2', wall: 'left', position: 0.7, heightPosition: 1.5, width: 1.2, height: 1, style: 'fixed' },
    ],
    baySpacing: 5,
    hasLeanTo: false,
    leanToSide: 'left',
    leanToWidth: 5,
    leanToHeight: 4,
    insulationType: 'standard',
    wallMaterial: 'metal'
  })
  
  const [activeTab, setActiveTab] = useState('templates')
  const [cameraPosition, setCameraPosition] = useState<[number, number, number] | null>(null)
  
  // New state for drag/edit functionality
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editMode, setEditMode] = useState(false)
  const [showHotspots, setShowHotspots] = useState(true)
  
  
  const handleExport = useCallback(() => {
    const exportData = { ...config, exportDate: new Date().toISOString(), version: '1.0' }
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `building-config-${Date.now()}.json`; a.click()
    URL.revokeObjectURL(url)
  }, [config])
  
  const handleApplyTemplate = useCallback((template: BuildingTemplate) => {
    setConfig(prev => ({ ...prev, ...template.config, doors: template.config.doors || prev.doors, windows: template.config.windows || prev.windows }))
    setActiveTab('building')
  }, [])
  
  const handleCameraPreset = useCallback((position: [number, number, number]) => {
    setCameraPosition(position)
    setTimeout(() => setCameraPosition(null), 100)
  }, [])
  
  // Handlers for drag functionality
  const handleSelectOpening = useCallback((id: string | null) => {
    setSelectedId(id)
  }, [])
  
  const handleDragDoor = useCallback((id: string, newPosition: number) => {
    setConfig(prev => ({
      ...prev,
      doors: prev.doors.map(door => 
        door.id === id ? { ...door, position: newPosition } : door
      )
    }))
  }, [])
  
  const handleDragWindow = useCallback((id: string, newPosition: number, newHeightPosition?: number) => {
    setConfig(prev => ({
      ...prev,
      windows: prev.windows.map(window => 
        window.id === id ? { 
          ...window, 
          position: newPosition,
          ...(newHeightPosition !== undefined ? { heightPosition: newHeightPosition } : {})
        } : window
      )
    }))
  }, [])
  
  const handleAddDoorFromHotspot = useCallback((wall: 'front' | 'back' | 'left' | 'right', position: number) => {
    const newDoor: Door = {
      id: `door-${Date.now()}`,
      wall,
      position,
      width: 3,
      height: 3,
      type: 'roll-up'
    }
    setConfig(prev => ({ ...prev, doors: [...prev.doors, newDoor] }))
  }, [])
  
  const handleAddWindowFromHotspot = useCallback((wall: 'front' | 'back' | 'left' | 'right', position: number, heightPosition: number) => {
    const newWindow: WindowType = {
      id: `window-${Date.now()}`,
      wall,
      position,
      heightPosition: Math.max(1, heightPosition),
      width: 1.2,
      height: 1,
      style: 'fixed'
    }
    setConfig(prev => ({ ...prev, windows: [...prev.windows, newWindow] }))
  }, [])

  return (
    <div className="flex h-screen bg-gray-800">
      {/* Configuration Panel */}
      <ConfigPanel 
        config={config} 
        setConfig={setConfig}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onExport={handleExport}
        onApplyTemplate={handleApplyTemplate}
      />
      
      {/* 3D Viewport */}
      <div className="flex-1 relative">
        <Canvas shadows>
          <Suspense fallback={null}>
            <Scene 
              config={config} 
              cameraPosition={cameraPosition}
              selectedId={selectedId}
              onSelectOpening={handleSelectOpening}
              onDragDoor={handleDragDoor}
              onDragWindow={handleDragWindow}
              onAddDoor={handleAddDoorFromHotspot}
              onAddWindow={handleAddWindowFromHotspot}
              editMode={editMode}
              showHotspots={showHotspots}
            />
          </Suspense>
        </Canvas>
        
        {/* Camera Presets */}
        <div className="absolute top-4 left-4 flex flex-col gap-1">
          {CAMERA_PRESETS.map(preset => (
            <button key={preset.name} onClick={() => handleCameraPreset(preset.position)} className="bg-gray-900/80 hover:bg-gray-800 text-white px-3 py-1.5 rounded text-xs font-medium transition-all flex items-center gap-2 backdrop-blur-sm">
              <span>{preset.icon}</span><span>{preset.name}</span>
            </button>
          ))}
        </div>
        
        {/* Edit Mode Toggle */}
        <div className="absolute top-4 left-36 flex flex-col gap-2">
          <button 
            onClick={() => setEditMode(!editMode)}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
              editMode 
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' 
                : 'bg-gray-900/80 text-white hover:bg-gray-800'
            } backdrop-blur-sm`}
          >
            {editMode ? '✏️ Edit Mode ON' : '👁️ View Mode'}
          </button>
          {editMode && (
            <div className="bg-gray-900/90 backdrop-blur-sm rounded-lg p-2 text-xs text-white">
              <p className="text-orange-400 font-medium mb-1">Edit Mode Active:</p>
              <p>• Drag doors/windows to move</p>
              <p>• Click + buttons to add openings</p>
              <p>• Camera rotation disabled</p>
            </div>
          )}
        </div>
        
        {/* Right Sidebar - Visibility Toggles (like Kirby) */}
        <div className="absolute top-4 right-4 flex flex-col gap-2">
          <div className="bg-gray-900/90 backdrop-blur-sm rounded-lg p-3 text-white text-xs">
            <div className="text-orange-500 font-bold mb-2 text-sm">Visualization</div>
            <div className="space-y-1">
              <label className="flex items-center gap-2 cursor-pointer hover:bg-gray-800 p-1 rounded">
                <input type="checkbox" checked={config.showDimensions} onChange={(e) => setConfig({...config, showDimensions: e.target.checked})} className="accent-orange-500" />
                <span>Dimensions</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer hover:bg-gray-800 p-1 rounded">
                <input type="checkbox" checked={config.showStructure} onChange={(e) => setConfig({...config, showStructure: e.target.checked})} className="accent-orange-500" />
                <span>Frames</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer hover:bg-gray-800 p-1 rounded">
                <input type="checkbox" checked={showHotspots} onChange={(e) => setShowHotspots(e.target.checked)} className="accent-orange-500" />
                <span>Hotspots</span>
              </label>
            </div>
            
            <div className="border-t border-gray-700 my-2"></div>
            
            <div className="text-orange-500 font-bold mb-2 text-sm">Controls</div>
            <div className="text-gray-400 space-y-1">
              <p><span className="text-orange-400">Drag:</span> {editMode ? 'Move openings' : 'Rotate'}</p>
              <p><span className="text-orange-400">Scroll:</span> Zoom</p>
              <p><span className="text-orange-400">Right-click:</span> Pan</p>
            </div>
          </div>
        </div>
        
        {/* Quick Stats */}
        <div className="absolute bottom-4 left-4 bg-gray-900/80 backdrop-blur-sm rounded-lg px-4 py-2 text-xs text-white">
          <div className="flex gap-4">
            <span><span className="text-orange-500">{config.width}m</span> x <span className="text-orange-500">{config.length}m</span> x <span className="text-orange-500">{config.height}m</span></span>
            <span className="text-gray-500">|</span>
            <span><span className="text-orange-500">{(config.width * config.length).toFixed(0)}</span> m² floor</span>
            {selectedId && (
              <>
                <span className="text-gray-500">|</span>
                <span className="text-orange-400">Selected: {selectedId}</span>
              </>
            )}
          </div>
        </div>
        
        {/* Branding */}
        <div className="absolute bottom-4 right-4 bg-gray-900/80 backdrop-blur-sm rounded-lg px-4 py-2">
          <span className="text-orange-500 font-bold text-sm">3D Building Configurator Pro</span>
          <span className="text-gray-400 text-xs ml-2">Powered by Three.js</span>
        </div>
      </div>
    </div>
  )
}

export default App
