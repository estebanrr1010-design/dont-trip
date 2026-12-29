import { useEffect, useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { getProceduralTextures } from '../../engine/proceduralTextures';
import type { AssetCategory } from '../../types';

interface ProceduralItemMeshProps {
  category: AssetCategory;
  label: string;
  castShadow?: boolean;
}

/**
 * 13 Apple-product-grade procedural 3D packing items with rounded bevels,
 * multi-part industrial detailing, and physically calibrated PBR materials.
 */
export function ProceduralItemMesh({
  category,
  label,
  castShadow = true,
}: ProceduralItemMeshProps) {
  const textures = useMemo(() => getProceduralTextures(), []);

  const hash = useMemo(() => {
    let h = 0;
    for (let i = 0; i < label.length; i++) {
      h = (h * 31 + label.charCodeAt(i)) | 0;
    }
    return Math.abs(h);
  }, [label]);

  const content = (() => {
    switch (category) {
      case 'passport':
        return <PassportMesh leatherBump={textures.leatherGrainBump} />;
      case 'headphones':
        return <HeadphonesMesh />;
      case 'laptop':
        return <LaptopMesh metalBump={textures.brushedMetalBump} />;
      case 'camera':
        return <CameraMesh leatherBump={textures.leatherGrainBump} />;
      case 'shoes':
        return <SneakerMesh twillBump={textures.twillFabricBump} />;
      case 'sunglasses':
        return <SunglassesMesh />;
      case 'apparel':
        return <FoldedApparelMesh twillBump={textures.twillFabricBump} seed={hash} />;
      case 'toiletries':
        return <DoppKitMesh leatherBump={textures.leatherGrainBump} />;
      case 'charger':
        return <ChargerMesh />;
      case 'bottle':
        return <WaterBottleMesh seed={hash} />;
      case 'book':
        return <JournalMesh leatherBump={textures.leatherGrainBump} seed={hash} />;
      case 'watch':
        return <WatchMesh />;
      case 'token':
      default:
        return <CeramicTagMesh seed={hash} />;
    }
  })();

  // Toggle castShadow dynamically across child meshes so floating items don't stamp sharp
  // grey cards on the empty floor, while dragged/packed items cast authentic depth shadows!
  return (
    <group
      ref={(group) => {
        if (!group) return;
        group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = castShadow;
          }
        });
      }}
    >
      {content}
    </group>
  );
}

/** 1. Navy grained leather passport with subtle gold foil emblem & crisp cream page edges */
function PassportMesh({ leatherBump }: { leatherBump: THREE.CanvasTexture }) {
  return (
    <group rotation={[0.08, -0.18, 0.04]}>
      {/* Cream paper pages block recessed inside covers */}
      <RoundedBox args={[0.25, 0.022, 0.34]} radius={0.004} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color="#F4EFE6" roughness={0.88} />
      </RoundedBox>
      {/* Top grained navy leather cover */}
      <RoundedBox
        args={[0.265, 0.009, 0.36]}
        radius={0.004}
        smoothness={3}
        position={[0, 0.013, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#1D2E49"
          roughness={0.62}
          metalness={0.06}
          bumpMap={leatherBump}
          bumpScale={0.004}
        />
      </RoundedBox>
      {/* Bottom cover */}
      <RoundedBox
        args={[0.265, 0.009, 0.36]}
        radius={0.004}
        smoothness={3}
        position={[0, -0.013, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#18263D" roughness={0.65} />
      </RoundedBox>
      {/* Subtle gold foil globe emblem & typography lines */}
      <mesh position={[0, 0.0185, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.036, 0.044, 24]} />
        <meshStandardMaterial color="#D4B574" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.0185, -0.02]}>
        <boxGeometry args={[0.072, 0.002, 0.006]} />
        <meshStandardMaterial color="#D4B574" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.0185, -0.105]}>
        <boxGeometry args={[0.13, 0.002, 0.012]} />
        <meshStandardMaterial color="#D4B574" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.0185, 0.095]}>
        <boxGeometry args={[0.052, 0.002, 0.016]} />
        <meshStandardMaterial color="#D4B574" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
}

/** 2. AirPods Max-inspired anodized aluminum over-ear headphones */
function HeadphonesMesh() {
  const bandCurve = useMemo(() => {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.145, 0.02, 0),
      new THREE.Vector3(-0.13, 0.17, 0),
      new THREE.Vector3(0, 0.225, 0),
      new THREE.Vector3(0.13, 0.17, 0),
      new THREE.Vector3(0.145, 0.02, 0),
    ]);
  }, []);

  const bandGeo = useMemo(() => new THREE.TubeGeometry(bandCurve, 28, 0.022, 12, false), [bandCurve]);

  useEffect(() => {
    return () => {
      bandGeo.dispose();
    };
  }, [bandGeo]);

  return (
    <group position={[0, -0.04, 0]} rotation={[0.52, 0.22, -0.08]}>
      {/* Sculpted stainless/mesh headband arch */}
      <mesh geometry={bandGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#D2D5DC" metalness={0.78} roughness={0.26} />
      </mesh>
      {/* Left & Right anodized aluminum ear cups + memory foam cushions */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.145, -0.01, 0]} rotation={[0, 0, side * 0.12]}>
          {/* Outer anodized aluminum shell */}
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[0.088, 0.082, 0.046, 24]} />
            <meshPhysicalMaterial
              color="#C8CCD4"
              metalness={0.82}
              roughness={0.24}
              clearcoat={0.2}
            />
          </mesh>
          {/* Soft warm charcoal knit acoustic cushion */}
          <mesh position={[-side * 0.032, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <torusGeometry args={[0.064, 0.025, 16, 26]} />
            <meshStandardMaterial color="#3B3E46" roughness={0.84} metalness={0.05} />
          </mesh>
          {/* Inner acoustic driver mesh */}
          <mesh position={[-side * 0.026, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.054, 0.054, 0.012, 20]} />
            <meshStandardMaterial color="#2D3038" roughness={0.9} />
          </mesh>
          {/* Machined telescoping swivel stem connecting headband cleanly into cup */}
          <mesh position={[side * 0.008, 0.066, 0]} castShadow>
            <cylinderGeometry args={[0.013, 0.015, 0.056, 14]} />
            <meshStandardMaterial color="#CFD3DA" metalness={0.86} roughness={0.22} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 3. Unibody Space-Silver slim laptop sleeve / MacBook */
function LaptopMesh({ metalBump }: { metalBump: THREE.CanvasTexture }) {
  return (
    <group rotation={[0.06, 0.14, 0]}>
      {/* Unibody aluminum enclosure */}
      <RoundedBox args={[0.46, 0.028, 0.32]} radius={0.012} smoothness={4} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#CFD3DA"
          metalness={0.86}
          roughness={0.24}
          bumpMap={metalBump}
          bumpScale={0.002}
          clearcoat={0.18}
        />
      </RoundedBox>
      {/* Subtle clamshell seam hairline */}
      <mesh position={[0, 0.002, 0]}>
        <boxGeometry args={[0.462, 0.003, 0.322]} />
        <meshStandardMaterial color="#8E929B" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Front thumb notch indent */}
      <mesh position={[0, 0.004, 0.158]}>
        <boxGeometry args={[0.085, 0.009, 0.01]} />
        <meshStandardMaterial color="#7C8089" metalness={0.7} roughness={0.35} />
      </mesh>
    </group>
  );
}

/** 4. Leica-inspired compact rangefinder camera with glass lens & brushed top plate */
function CameraMesh({ leatherBump }: { leatherBump: THREE.CanvasTexture }) {
  return (
    <group rotation={[0.14, -0.26, 0]}>
      {/* Leatherette body */}
      <RoundedBox args={[0.32, 0.18, 0.11]} radius={0.024} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial
          color="#232428"
          roughness={0.76}
          metalness={0.08}
          bumpMap={leatherBump}
          bumpScale={0.005}
        />
      </RoundedBox>
      {/* Brushed silver machined top plate */}
      <RoundedBox
        args={[0.316, 0.046, 0.108]}
        radius={0.014}
        smoothness={4}
        position={[0, 0.072, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#D6D9DF" metalness={0.88} roughness={0.2} />
      </RoundedBox>
      {/* Shutter dial & button */}
      <mesh position={[0.095, 0.108, 0]} castShadow>
        <cylinderGeometry args={[0.024, 0.026, 0.024, 18]} />
        <meshStandardMaterial color="#C8CBD2" metalness={0.9} roughness={0.22} />
      </mesh>
      {/* Viewfinder glass window */}
      <mesh position={[-0.085, 0.072, 0.055]}>
        <boxGeometry args={[0.045, 0.026, 0.006]} />
        <meshPhysicalMaterial color="#18202B" metalness={0.1} roughness={0.05} clearcoat={1} />
      </mesh>
      {/* Signature subtle red dot */}
      <mesh position={[0.09, 0.04, 0.056]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.004, 14]} />
        <meshStandardMaterial color="#C73832" roughness={0.35} />
      </mesh>
      {/* Machined lens barrel */}
      <group position={[-0.01, -0.008, 0.078]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.068, 0.072, 0.092, 24]} />
          <meshStandardMaterial color="#1E1F23" metalness={0.62} roughness={0.32} />
        </mesh>
        {/* Knurled brushed focus ring */}
        <mesh position={[0, 0.015, 0]} castShadow>
          <cylinderGeometry args={[0.071, 0.071, 0.024, 24]} />
          <meshStandardMaterial color="#C8CBD2" metalness={0.86} roughness={0.24} />
        </mesh>
        {/* Multi-coated optical lens glass */}
        <mesh position={[0, 0.044, 0]}>
          <cylinderGeometry args={[0.052, 0.052, 0.01, 24]} />
          <meshPhysicalMaterial
            color="#101A28"
            metalness={0.12}
            roughness={0.04}
            clearcoat={1}
            clearcoatRoughness={0.04}
            envMapIntensity={2.0}
          />
        </mesh>
      </group>
    </group>
  );
}

/** 5. Minimalist architectural leather low-top sneaker pair */
function SneakerMesh({ twillBump }: { twillBump: THREE.CanvasTexture }) {
  return (
    <group rotation={[0.06, 0.35, 0]} scale={0.92}>
      {[-0.095, 0.095].map((offsetZ, idx) => (
        <group
          key={idx}
          position={[idx === 0 ? -0.02 : 0.02, 0, offsetZ]}
          rotation={[0, idx === 0 ? 0.08 : Math.PI + 0.08, 0]}
        >
          {/* Warm natural gum/putty cupsole contrasting cleanly with bright studio */}
          <RoundedBox
            args={[0.36, 0.042, 0.135]}
            radius={0.018}
            smoothness={4}
            position={[0, -0.036, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#D5C6B0" roughness={0.76} metalness={0.02} />
          </RoundedBox>
          {/* Crisp alabaster midsole trim */}
          <RoundedBox
            args={[0.354, 0.016, 0.132]}
            radius={0.008}
            smoothness={3}
            position={[0, -0.012, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#F4F3EF" roughness={0.62} />
          </RoundedBox>
          {/* Clean minimalist matte leather upper */}
          <RoundedBox
            args={[0.32, 0.095, 0.122]}
            radius={0.038}
            smoothness={4}
            position={[-0.015, 0.026, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#E7E5DF"
              roughness={0.58}
              bumpMap={twillBump}
              bumpScale={0.002}
            />
          </RoundedBox>
          {/* Soft warm stone suede toe-cap overlay */}
          <RoundedBox
            args={[0.11, 0.055, 0.124]}
            radius={0.024}
            smoothness={3}
            position={[0.095, 0.012, 0]}
            castShadow
          >
            <meshStandardMaterial color="#C6C0B4" roughness={0.86} />
          </RoundedBox>
          {/* Sculpted ankle collar with realistic padded elliptical opening */}
          <RoundedBox
            args={[0.135, 0.062, 0.114]}
            radius={0.028}
            smoothness={4}
            position={[-0.088, 0.064, 0]}
            castShadow
          >
            <meshStandardMaterial color="#E2DFD8" roughness={0.64} />
          </RoundedBox>
          {/* Padded collar rim ring */}
          <mesh position={[-0.085, 0.095, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.25, 0.85, 1]}>
            <torusGeometry args={[0.04, 0.012, 12, 20]} />
            <meshStandardMaterial color="#EAE7E0" roughness={0.78} />
          </mesh>
          {/* Subtle recessed warm-taupe inner sock opening */}
          <mesh position={[-0.085, 0.093, 0]} scale={[1.2, 1, 0.8]}>
            <cylinderGeometry args={[0.036, 0.034, 0.008, 18]} />
            <meshStandardMaterial color="#6D6963" roughness={0.94} />
          </mesh>
          {/* Subtle suede heel tab accent */}
          <RoundedBox
            args={[0.035, 0.055, 0.09]}
            radius={0.01}
            smoothness={2}
            position={[-0.155, 0.055, 0]}
            castShadow
          >
            <meshStandardMaterial color="#46494E" roughness={0.86} />
          </RoundedBox>
          {/* Minimalist tonal laces */}
          {[-0.02, 0.02, 0.06].map((lx, lIdx) => (
            <mesh key={lIdx} position={[lx, 0.072, 0]} castShadow>
              <boxGeometry args={[0.014, 0.008, 0.074]} />
              <meshStandardMaterial color="#F8F8F6" roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** 6. Sculpted minimalist tortoise/matte-obsidian sunglasses */
function SunglassesMesh() {
  return (
    <group rotation={[0.28, -0.15, 0.05]}>
      {/* Left & Right rounded frames + dark polarized lenses */}
      {[-0.088, 0.088].map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0.05]}>
          <RoundedBox args={[0.135, 0.095, 0.018]} radius={0.028} smoothness={4} castShadow>
            <meshPhysicalMaterial
              color="#1E1F22"
              roughness={0.18}
              metalness={0.08}
              clearcoat={0.9}
              clearcoatRoughness={0.1}
            />
          </RoundedBox>
          <RoundedBox
            args={[0.112, 0.074, 0.021]}
            radius={0.022}
            smoothness={3}
            position={[0, 0, 0.001]}
          >
            <meshPhysicalMaterial
              color="#1B2229"
              roughness={0.06}
              metalness={0.28}
              clearcoat={1}
              envMapIntensity={1.8}
            />
          </RoundedBox>
        </group>
      ))}
      {/* Nose bridge */}
      <mesh position={[0, 0.018, 0.05]} castShadow>
        <boxGeometry args={[0.052, 0.018, 0.016]} />
        <meshStandardMaterial color="#1E1F22" roughness={0.22} />
      </mesh>
      {/* Folded temple arms */}
      {[-0.152, 0.152].map((ax, idx) => (
        <mesh
          key={idx}
          position={[ax * 0.92, 0.012, -0.065]}
          rotation={[0, idx === 0 ? 0.08 : -0.08, 0]}
          castShadow
        >
          <boxGeometry args={[0.014, 0.02, 0.24]} />
          <meshStandardMaterial color="#212226" roughness={0.22} />
        </mesh>
      ))}
    </group>
  );
}

/** 7. Neatly folded knit sweater / linen shirt stack with soft cloth fold creases */
function FoldedApparelMesh({
  twillBump,
  seed,
}: {
  twillBump: THREE.CanvasTexture;
  seed: number;
}) {
  const palette = ['#64778B', '#4F635B', '#7C6F62', '#3B4252', '#8B796D'];
  const primary = palette[seed % palette.length];
  const secondary = palette[(seed + 1) % palette.length];

  return (
    <group rotation={[0.05, 0.12, 0]}>
      {/* Lower neatly folded garment */}
      <RoundedBox
        args={[0.38, 0.064, 0.31]}
        radius={0.026}
        smoothness={4}
        position={[0, -0.026, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={primary}
          roughness={0.94}
          metalness={0.01}
          bumpMap={twillBump}
          bumpScale={0.008}
        />
      </RoundedBox>
      {/* Upper crisp collar/sleeve fold */}
      <RoundedBox
        args={[0.35, 0.05, 0.27]}
        radius={0.022}
        smoothness={4}
        position={[0.006, 0.03, 0.004]}
        rotation={[0, 0.05, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={secondary}
          roughness={0.94}
          metalness={0.01}
          bumpMap={twillBump}
          bumpScale={0.008}
        />
      </RoundedBox>
      {/* Crisp folded V-collar shirt lapels + pearlescent micro-buttons */}
      <group position={[0, 0.056, -0.075]}>
        <RoundedBox
          args={[0.082, 0.014, 0.056]}
          radius={0.006}
          smoothness={2}
          position={[-0.046, 0, 0.014]}
          rotation={[0, -0.34, 0]}
          castShadow
        >
          <meshStandardMaterial color={primary} roughness={0.92} bumpMap={twillBump} bumpScale={0.006} />
        </RoundedBox>
        <RoundedBox
          args={[0.082, 0.014, 0.056]}
          radius={0.006}
          smoothness={2}
          position={[0.046, 0, 0.014]}
          rotation={[0, 0.34, 0]}
          castShadow
        >
          <meshStandardMaterial color={primary} roughness={0.92} bumpMap={twillBump} bumpScale={0.006} />
        </RoundedBox>
        {/* Subtle vertical center placket + twin pearlescent buttons */}
        <mesh position={[0, -0.001, 0.095]}>
          <boxGeometry args={[0.028, 0.005, 0.16]} />
          <meshStandardMaterial color={primary} roughness={0.94} />
        </mesh>
        {[0.055, 0.115].map((bz, idx) => (
          <mesh key={idx} position={[0, 0.004, bz]}>
            <cylinderGeometry args={[0.009, 0.009, 0.004, 14]} />
            <meshStandardMaterial color="#F2EFE8" roughness={0.28} metalness={0.12} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** 8. Structured grained-leather Dopp Kit / Toiletry Pouch with brass zipper */
function DoppKitMesh({ leatherBump }: { leatherBump: THREE.CanvasTexture }) {
  return (
    <group rotation={[0.06, -0.14, 0]}>
      <RoundedBox args={[0.36, 0.16, 0.21]} radius={0.042} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial
          color="#A68D73"
          roughness={0.68}
          metalness={0.05}
          bumpMap={leatherBump}
          bumpScale={0.006}
        />
      </RoundedBox>
      {/* Top zipper track & brushed pull */}
      <mesh position={[0, 0.081, 0]} castShadow>
        <boxGeometry args={[0.31, 0.01, 0.028]} />
        <meshStandardMaterial color="#3A3530" roughness={0.86} />
      </mesh>
      <mesh position={[0.13, 0.088, 0]} castShadow>
        <boxGeometry args={[0.036, 0.012, 0.022]} />
        <meshStandardMaterial color="#D4BE98" metalness={0.88} roughness={0.22} />
      </mesh>
      {/* Side leather grab loop */}
      <mesh position={[-0.19, 0.01, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <torusGeometry args={[0.032, 0.009, 10, 18]} />
        <meshStandardMaterial color="#8F775F" roughness={0.72} />
      </mesh>
    </group>
  );
}

/** 9. Apple-style minimalist white matte USB-C power adapter + neatly coiled braided cable */
function ChargerMesh() {
  return (
    <group rotation={[0.12, 0.24, 0]}>
      {/* Glossy/satin white power brick */}
      <RoundedBox
        args={[0.145, 0.082, 0.145]}
        radius={0.022}
        smoothness={4}
        position={[-0.08, 0, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#F7F7F9"
          roughness={0.22}
          metalness={0.02}
          clearcoat={0.65}
          clearcoatRoughness={0.18}
        />
      </RoundedBox>
      {/* Brushed steel prongs */}
      {[-0.026, 0.026].map((pz, idx) => (
        <mesh key={idx} position={[-0.175, 0, pz]} castShadow>
          <boxGeometry args={[0.048, 0.008, 0.022]} />
          <meshStandardMaterial color="#D2D5DC" metalness={0.92} roughness={0.18} />
        </mesh>
      ))}
      {/* Neatly coiled woven white braided USB-C cable */}
      <group position={[0.095, -0.008, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh castShadow receiveShadow>
          <torusGeometry args={[0.088, 0.013, 12, 28]} />
          <meshStandardMaterial color="#E9EAEE" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0, -0.022]} castShadow receiveShadow>
          <torusGeometry args={[0.084, 0.013, 12, 28]} />
          <meshStandardMaterial color="#E3E4E9" roughness={0.72} />
        </mesh>
        {/* Minimalist silicone cable tie */}
        <mesh position={[0.086, 0, -0.011]} castShadow>
          <boxGeometry args={[0.032, 0.028, 0.046]} />
          <meshStandardMaterial color="#A8ADB8" roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
}

/** 10. Insulated matte powder-coated stainless travel bottle */
function WaterBottleMesh({ seed }: { seed: number }) {
  const colors = ['#536B64', '#373C44', '#C4BCB0', '#4A5B72'];
  const bodyColor = colors[seed % colors.length];
  return (
    <group rotation={[0.14, 0.25, Math.PI / 2 - 0.16]}>
      {/* Powder-coated cylindrical flask body */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.072, 0.072, 0.34, 24]} />
        <meshStandardMaterial color={bodyColor} roughness={0.52} metalness={0.16} />
      </mesh>
      {/* Tapered stainless shoulder */}
      <mesh position={[0, 0.195, 0]} castShadow>
        <cylinderGeometry args={[0.052, 0.072, 0.05, 24]} />
        <meshStandardMaterial color="#CFD3DA" metalness={0.88} roughness={0.22} />
      </mesh>
      {/* Matte black leakproof cap + steel carry loop */}
      <mesh position={[0, 0.238, 0]} castShadow>
        <cylinderGeometry args={[0.052, 0.052, 0.044, 20]} />
        <meshStandardMaterial color="#23252A" roughness={0.58} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.274, 0]} castShadow>
        <torusGeometry args={[0.032, 0.007, 10, 18, Math.PI]} />
        <meshStandardMaterial color="#2C2E34" roughness={0.55} />
      </mesh>
    </group>
  );
}

/** 11. Minimalist linen hardcover notebook / travel journal with elastic closure strap */
function JournalMesh({
  leatherBump,
  seed,
}: {
  leatherBump: THREE.CanvasTexture;
  seed: number;
}) {
  const colors = ['#C9BEAD', '#2E3138', '#6B776F', '#8E7363'];
  const cover = colors[seed % colors.length];
  return (
    <group rotation={[0.06, -0.14, 0]}>
      {/* Crisp ivory paper block */}
      <RoundedBox args={[0.25, 0.046, 0.34]} radius={0.006} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color="#F6F2EA" roughness={0.88} />
      </RoundedBox>
      {/* Linen hardcover */}
      <RoundedBox
        args={[0.264, 0.056, 0.356]}
        radius={0.01}
        smoothness={3}
        position={[-0.006, 0, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={cover}
          roughness={0.82}
          bumpMap={leatherBump}
          bumpScale={0.005}
        />
      </RoundedBox>
      {/* Signature elastic closure band */}
      <mesh position={[0.088, 0, 0]} castShadow>
        <boxGeometry args={[0.022, 0.061, 0.362]} />
        <meshStandardMaterial color="#2A2B2F" roughness={0.86} />
      </mesh>
    </group>
  );
}

/** 12. Minimalist brushed-titanium wristwatch resting on a compact suede cushion */
function WatchMesh() {
  return (
    <group rotation={[0.24, 0.25, 0]}>
      {/* Curved strap loop */}
      <mesh rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.095, 0.022, 12, 24]} />
        <meshStandardMaterial color="#3A3C42" roughness={0.68} metalness={0.1} />
      </mesh>
      {/* Machined titanium watch case */}
      <mesh position={[0, 0.095, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.068, 0.066, 0.028, 28]} />
        <meshStandardMaterial color="#D2D5DC" metalness={0.9} roughness={0.18} />
      </mesh>
      {/* Deep slate dial & sapphire crystal */}
      <mesh position={[0, 0.111, 0]}>
        <cylinderGeometry args={[0.056, 0.056, 0.004, 24]} />
        <meshPhysicalMaterial
          color="#1D222A"
          roughness={0.06}
          metalness={0.22}
          clearcoat={1}
          envMapIntensity={1.9}
        />
      </mesh>
      {/* Tiny brushed silver watch hands */}
      <mesh position={[0.012, 0.114, -0.006]} rotation={[0, 0.5, 0]}>
        <boxGeometry args={[0.036, 0.002, 0.004]} />
        <meshStandardMaterial color="#ECEEF2" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Knurled crown */}
      <mesh position={[0.072, 0.095, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.011, 0.011, 0.016, 14]} />
        <meshStandardMaterial color="#C8CBD2" metalness={0.92} roughness={0.2} />
      </mesh>
    </group>
  );
}

/** 13. Unmapped Item Fallback: Refined Apple-style Ceramic-Matte Packing Token / Luggage Tag */
function CeramicTagMesh({ seed }: { seed: number }) {
  const tints = ['#ECEEF2', '#E5E9F0', '#EEEAE3', '#E6ECE8', '#EBE7EF'];
  const accentColors = ['#0071E3', '#5E6AD2', '#3A7D6B', '#8E785D', '#4A4D55'];
  const baseColor = tints[seed % tints.length];
  const accent = accentColors[seed % accentColors.length];

  return (
    <group rotation={[0.14, 0.18, 0]}>
      {/* Smooth pebble-like ceramic pill body */}
      <RoundedBox args={[0.29, 0.066, 0.21]} radius={0.031} smoothness={5} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={baseColor}
          roughness={0.24}
          metalness={0.05}
          clearcoat={0.55}
          clearcoatRoughness={0.22}
          envMapIntensity={1.15}
        />
      </RoundedBox>
      {/* Subtle brushed-aluminum inset collar ring */}
      <mesh position={[-0.088, 0.034, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.022, 0.031, 20]} />
        <meshStandardMaterial color="#B8BCC6" metalness={0.88} roughness={0.22} />
      </mesh>
      {/* Minimalist accent indicator pill */}
      <RoundedBox
        args={[0.095, 0.012, 0.024]}
        radius={0.005}
        smoothness={2}
        position={[0.035, 0.033, 0]}
        castShadow
      >
        <meshStandardMaterial color={accent} roughness={0.35} metalness={0.12} />
      </RoundedBox>
    </group>
  );
}
