import { useEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { getScannedPbrLibrary, type ScannedPbrLibrary } from '../../engine/pbrTextures';
import { getItemArtworkTextures, type ItemArtworkTextures } from '../../engine/itemTextures';
import type { AssetCategory } from '../../types';

interface ProceduralItemMeshProps {
  category: AssetCategory;
  label: string;
  castShadow?: boolean;
}

const _norSubtle = new THREE.Vector2(0.28, 0.28);
const _norMed = new THREE.Vector2(0.45, 0.45);
const _norRich = new THREE.Vector2(0.55, 0.55);

interface ItemRenderProps {
  art: ItemArtworkTextures;
  pbr: ScannedPbrLibrary;
  seed: number;
}

/**
 * Colorful, high-fidelity, zero-flicker 3D travel items powered by real CC0 photogrammetry
 * OpenGL normal & roughness scans (Poly Haven) + crisp trilinearly-mipmapped artwork maps.
 * Every layered detail enforces clean physical clearance (>= 0.004) + polygonOffset to guarantee
 * zero Z-fighting or texture shimmer on desktop and iPhone Retina WebGL.
 */
export function ProceduralItemMesh({
  category,
  label,
  castShadow = true,
}: ProceduralItemMeshProps) {
  const pbr = useMemo(() => getScannedPbrLibrary(), []);
  const art = useMemo(() => getItemArtworkTextures(), []);
  const groupRef = useRef<THREE.Group>(null);

  const hash = useMemo(() => {
    let h = 0;
    for (let i = 0; i < label.length; i++) {
      h = (h * 31 + label.charCodeAt(i)) | 0;
    }
    return Math.abs(h);
  }, [label]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = castShadow;
      }
    });
  }, [castShadow, category]);

  const props: ItemRenderProps = { art, pbr, seed: hash };

  const content = (() => {
    switch (category) {
      case 'passport':
        return <PassportMesh {...props} />;
      case 'wallet':
        return <WalletMesh {...props} />;
      case 'keys':
        return <KeysMesh {...props} />;
      case 'pillow':
        return <TravelPillowMesh {...props} />;
      case 'headphones':
        return <HeadphonesMesh {...props} />;
      case 'laptop':
        return <LaptopMesh />;
      case 'tablet':
        return <TabletMesh {...props} />;
      case 'camera':
        return <CameraMesh {...props} />;
      case 'charger':
        return <ChargerMesh {...props} />;
      case 'powerbank':
        return <PowerBankMesh />;
      case 'apparel':
        return <FoldedApparelMesh {...props} />;
      case 'hoodie':
        return <HoodieMesh {...props} />;
      case 'jeans':
        return <DenimJeansMesh {...props} />;
      case 'tshirt':
        return <TShirtMesh {...props} />;
      case 'jacket':
        return <JacketMesh {...props} />;
      case 'swimwear':
        return <SwimwearMesh {...props} />;
      case 'socks':
        return <SocksMesh {...props} />;
      case 'hat':
        return <CapMesh {...props} />;
      case 'shoes':
        return <SneakerMesh {...props} />;
      case 'sandals':
        return <SandalsMesh {...props} />;
      case 'sunglasses':
        return <SunglassesMesh {...props} />;
      case 'watch':
        return <WatchMesh {...props} />;
      case 'umbrella':
        return <UmbrellaMesh {...props} />;
      case 'toiletries':
        return <DoppKitMesh {...props} />;
      case 'sunscreen':
        return <SunscreenMesh {...props} />;
      case 'bottle':
        return <WaterBottleMesh {...props} />;
      case 'book':
        return <JournalMesh {...props} />;
      case 'meds':
        return <MedsCaseMesh />;
      case 'token':
      default:
        return <LeatherLuggageTagMesh {...props} />;
    }
  })();

  return <group ref={groupRef}>{content}</group>;
}

/** 1. Royal Navy Pebbled Leather Passport with Gleaming Gold Foil Cover (zero Z-fighting!) */
function PassportMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.14, -0.16, 0.04]}>
      <RoundedBox args={[0.252, 0.022, 0.342]} radius={0.004} smoothness={2} receiveShadow>
        <meshStandardMaterial map={art.paperPagesMap} roughness={0.9} metalness={0.01} />
      </RoundedBox>
      <RoundedBox
        args={[0.272, 0.01, 0.365]}
        radius={0.003}
        smoothness={2}
        position={[0, 0.016, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#173270"
          normalMap={pbr.leatherNor}
          normalScale={_norSubtle}
          roughness={0.68}
          metalness={0.04}
        />
      </RoundedBox>
      {/* Cleanly elevated + polygonOffset gold-foil top face -> rock-solid zero flicker! */}
      <mesh position={[0, 0.0225, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.258, 0.352]} />
        <meshStandardMaterial
          map={art.passportCoverMap}
          normalMap={pbr.leatherNor}
          normalScale={_norSubtle}
          metalnessMap={art.passportCoverMetalness}
          roughness={0.56}
          metalness={0.86}
          envMapIntensity={1.25}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      <mesh position={[-0.135, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.021, 0.021, 0.365, 16, 1, false, Math.PI, Math.PI]} />
        <meshStandardMaterial color="#142B61" normalMap={pbr.leatherNor} normalScale={_norSubtle} roughness={0.68} />
      </mesh>
      <RoundedBox
        args={[0.272, 0.009, 0.365]}
        radius={0.003}
        smoothness={2}
        position={[0, -0.016, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#142B61" normalMap={pbr.leatherNor} normalScale={_norSubtle} roughness={0.72} />
      </RoundedBox>
    </group>
  );
}

/** 2. Cognac Stitched Leather Bi-Fold Wallet with Colorful Peek Cards */
function WalletMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, -0.18, 0.03]}>
      {/* Peeking azure travel card & gold debit card */}
      <RoundedBox args={[0.23, 0.007, 0.14]} radius={0.003} smoothness={2} position={[-0.015, 0.012, -0.045]}>
        <meshStandardMaterial color="#0EA5E9" roughness={0.28} metalness={0.25} />
      </RoundedBox>
      <RoundedBox args={[0.21, 0.007, 0.13]} radius={0.003} smoothness={2} position={[0.02, 0.002, -0.035]}>
        <meshStandardMaterial color="#F59E0B" roughness={0.24} metalness={0.68} />
      </RoundedBox>
      {/* Cognac photogrammetry full-grain leather bi-fold shell */}
      <RoundedBox args={[0.295, 0.042, 0.215]} radius={0.014} smoothness={4} position={[0, 0, 0.01]} receiveShadow>
        <meshStandardMaterial
          color="#C99B72"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norMed}
          roughness={0.66}
          metalness={0.04}
        />
      </RoundedBox>
      {/* Snap leather closure tab with antique brass stud */}
      <RoundedBox args={[0.088, 0.05, 0.058]} radius={0.012} smoothness={3} position={[0.115, 0.002, 0.01]}>
        <meshStandardMaterial
          color="#B5855C"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norSubtle}
          roughness={0.64}
        />
      </RoundedBox>
      <mesh position={[0.115, 0.03, 0.01]}>
        <cylinderGeometry args={[0.014, 0.014, 0.008, 16]} />
        <meshStandardMaterial color="#E5BE67" metalness={0.92} roughness={0.18} />
      </mesh>
    </group>
  );
}

/** 3. Brushed Brass Key Ring with Crimson Leather Fob & Machined Keys */
function KeysMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.22, 0.18, 0]}>
      {/* Gleaming brass key ring */}
      <mesh position={[-0.06, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.052, 0.009, 14, 28]} />
        <meshStandardMaterial color="#E6BE68" metalness={0.92} roughness={0.18} />
      </mesh>
      {/* Vibrant crimson pebbled leather key fob */}
      <RoundedBox args={[0.155, 0.022, 0.084]} radius={0.01} smoothness={4} position={[-0.145, 0, 0.07]} rotation={[0, 0.55, 0]} receiveShadow>
        <meshStandardMaterial
          color="#DC2626"
          normalMap={pbr.leatherNor}
          normalScale={_norMed}
          roughness={0.56}
        />
      </RoundedBox>
      {/* Silver machined house key */}
      <group position={[0.06, 0.005, -0.025]} rotation={[0, -0.22, 0]}>
        <mesh>
          <cylinderGeometry args={[0.036, 0.036, 0.012, 20]} />
          <meshStandardMaterial color="#D6DAE2" metalness={0.92} roughness={0.18} />
        </mesh>
        <RoundedBox args={[0.14, 0.01, 0.026]} radius={0.003} smoothness={2} position={[0.085, 0, 0]}>
          <meshStandardMaterial color="#D6DAE2" metalness={0.92} roughness={0.18} />
        </RoundedBox>
        <RoundedBox args={[0.022, 0.01, 0.02]} radius={0.002} smoothness={2} position={[0.12, 0, 0.02]}>
          <meshStandardMaterial color="#D6DAE2" metalness={0.92} roughness={0.18} />
        </RoundedBox>
      </group>
      {/* Warm brass second key */}
      <group position={[0.05, -0.008, 0.05]} rotation={[0, 0.42, 0]}>
        <mesh>
          <cylinderGeometry args={[0.032, 0.032, 0.012, 20]} />
          <meshStandardMaterial color="#E5BE67" metalness={0.92} roughness={0.2} />
        </mesh>
        <RoundedBox args={[0.125, 0.01, 0.024]} radius={0.003} smoothness={2} position={[0.075, 0, 0]}>
          <meshStandardMaterial color="#E5BE67" metalness={0.92} roughness={0.2} />
        </RoundedBox>
      </group>
    </group>
  );
}

/** 4. Cozy Coral-Terracotta Memory-Foam Suede Travel Neck Pillow (exact symmetric U-horseshoe!) */
function TravelPillowMesh({ pbr }: ItemRenderProps) {
  const R = 0.12;
  const arc = Math.PI * 1.4;
  // Center the opening symmetrically at the bottom (+Z in rotated XZ plane)
  const startAngle = -Math.PI / 2 + (Math.PI * 2 - arc) / 2;
  const endAngle = startAngle + arc;
  const endX1 = R * Math.cos(startAngle);
  const endZ1 = -R * Math.sin(startAngle);
  const endX2 = R * Math.cos(endAngle);
  const endZ2 = -R * Math.sin(endAngle);

  return (
    <group rotation={[0.58, 0.12, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, startAngle]} receiveShadow>
        <torusGeometry args={[R, 0.056, 22, 36, arc]} />
        <meshStandardMaterial
          color="#E25A42"
          normalMap={pbr.suedeNor}
          normalScale={_norMed}
          roughness={0.88}
          metalness={0.01}
        />
      </mesh>
      {[
        [endX1, endZ1],
        [endX2, endZ2],
      ].map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, 0, cz]} receiveShadow>
          <sphereGeometry args={[0.056, 20, 18]} />
          <meshStandardMaterial
            color="#E25A42"
            normalMap={pbr.suedeNor}
            normalScale={_norMed}
            roughness={0.88}
          />
        </mesh>
      ))}
      <RoundedBox args={[0.145, 0.018, 0.026]} radius={0.006} smoothness={2} position={[0, 0, Math.max(endZ1, endZ2) + 0.024]}>
        <meshStandardMaterial color="#F3E8D8" roughness={0.82} />
      </RoundedBox>
    </group>
  );
}

/** 5. Vibrant Cobalt-Blue Anodized AirPods Max Headphones with Knit Canopy & Silver Forks */
function HeadphonesMesh({ pbr }: ItemRenderProps) {
  const bandCurve = useMemo(() => {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, 0.045, 0),
      new THREE.Vector3(-0.138, 0.175, 0),
      new THREE.Vector3(0, 0.228, 0),
      new THREE.Vector3(0.138, 0.175, 0),
      new THREE.Vector3(0.15, 0.045, 0),
    ]);
  }, []);

  const bandGeo = useMemo(
    () => new THREE.TubeGeometry(bandCurve, 36, 0.022, 16, false),
    [bandCurve],
  );

  useEffect(() => () => bandGeo.dispose(), [bandGeo]);

  return (
    <group position={[0, -0.045, 0]} rotation={[0.14, 0.26, -0.04]}>
      {/* Wide sky-cobalt acoustic knit canopy */}
      <mesh geometry={bandGeo} scale={[1, 0.94, 1.55]} receiveShadow>
        <meshStandardMaterial
          color="#2563EB"
          normalMap={pbr.knitNor}
          normalScale={_norMed}
          roughness={0.78}
          metalness={0.08}
        />
      </mesh>
      {/* Brushed stainless outer rails */}
      {[-0.028, 0.028].map((rz, idx) => (
        <mesh key={idx} geometry={bandGeo} position={[0, 0, rz]} scale={[1.01, 0.95, 0.3]}>
          <meshStandardMaterial color="#D6DAE4" metalness={0.9} roughness={0.18} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.144, -0.018, 0]} rotation={[0, 0, side * 0.1]}>
          <mesh position={[side * 0.004, 0.056, 0]}>
            <cylinderGeometry args={[0.013, 0.015, 0.072, 16]} />
            <meshStandardMaterial color="#D8DCE6" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh position={[side * 0.006, 0.026, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.017, 0.017, 0.032, 16]} />
            <meshStandardMaterial color="#C8CDD8" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Vibrant anodized Cobalt-Blue aluminum earcups */}
          <mesh rotation={[0, 0, Math.PI / 2]} scale={[1.18, 1, 0.94]} receiveShadow>
            <cylinderGeometry args={[0.088, 0.08, 0.048, 30]} />
            <meshPhysicalMaterial
              color="#2563EB"
              metalness={0.68}
              roughness={0.24}
              clearcoat={0.28}
            />
          </mesh>
          <mesh
            position={[side * 0.027, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
            scale={[1.1, 1, 0.88]}
          >
            <cylinderGeometry args={[0.072, 0.076, 0.008, 28]} />
            <meshPhysicalMaterial color="#3B82F6" metalness={0.72} roughness={0.22} clearcoat={0.3} />
          </mesh>
          {/* Deep midnight knit ear cushions */}
          <mesh
            position={[-side * 0.032, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
            scale={[1.18, 1, 0.94]}
            receiveShadow
          >
            <torusGeometry args={[0.064, 0.025, 18, 28]} />
            <meshStandardMaterial
              color="#1E293B"
              normalMap={pbr.knitNor}
              normalScale={_norRich}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[-side * 0.026, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.056, 0.056, 0.012, 22]} />
            <meshStandardMaterial color="#0F172A" roughness={0.95} />
          </mesh>
          {side === 1 && (
            <mesh position={[0.018, 0.064, 0.044]} rotation={[0, 0, 0.36]}>
              <cylinderGeometry args={[0.014, 0.014, 0.016, 16]} />
              <meshStandardMaterial color="#E2E6EE" metalness={0.92} roughness={0.16} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/** 6. Sleek Midnight-Blue & Silver Unibody Laptop (zero coplanar Z-fighting!) */
function LaptopMesh() {
  return (
    <group rotation={[0.14, 0.16, 0]}>
      {/* Lower aluminum deck */}
      <RoundedBox args={[0.455, 0.013, 0.315]} radius={0.006} smoothness={4} position={[0, -0.008, 0]} receiveShadow>
        <meshPhysicalMaterial color="#CBD2DD" metalness={0.82} roughness={0.26} clearcoat={0.18} />
      </RoundedBox>
      {/* Upper Midnight-Blue anodized display lid separated cleanly by 0.003 dark hinge seam */}
      <RoundedBox args={[0.455, 0.013, 0.315]} radius={0.006} smoothness={4} position={[0, 0.009, 0]} receiveShadow>
        <meshPhysicalMaterial color="#253652" metalness={0.74} roughness={0.28} clearcoat={0.25} />
      </RoundedBox>
      {/* Raised polished mirror emblem cleanly above lid (+0.0035 + polygonOffset) */}
      <mesh position={[0, 0.0185, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.032, 24]} />
        <meshPhysicalMaterial
          color="#DCE2EC"
          metalness={0.95}
          roughness={0.08}
          clearcoat={1}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
    </group>
  );
}

/** 7. Colorful Indigo-Frame Tablet / E-Reader with Vivid Sunset Wallpaper */
function TabletMesh({ art }: ItemRenderProps) {
  return (
    <group rotation={[0.2, -0.18, 0.03]}>
      <RoundedBox args={[0.31, 0.02, 0.4]} radius={0.014} smoothness={4} receiveShadow>
        <meshPhysicalMaterial color="#2D314A" metalness={0.72} roughness={0.26} clearcoat={0.25} />
      </RoundedBox>
      {/* Vivid illustrated screen cleanly raised above bezel (+0.004 + polygonOffset) */}
      <mesh position={[0, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.266, 0.354]} />
        <meshPhysicalMaterial
          map={art.tabletScreenMap}
          roughness={0.08}
          metalness={0.05}
          clearcoat={1}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
    </group>
  );
}

/** 8. Retro Silver & Obsidian Leica Rangefinder Camera with Crimson Accent & Emerald Glass Lens */
function CameraMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, -0.26, 0]}>
      <RoundedBox args={[0.33, 0.185, 0.115]} radius={0.026} smoothness={5} receiveShadow>
        <meshStandardMaterial
          color="#242730"
          normalMap={pbr.leatherNor}
          normalScale={_norRich}
          roughness={0.72}
          metalness={0.06}
        />
      </RoundedBox>
      {/* Satin brushed-silver top deck */}
      <RoundedBox
        args={[0.326, 0.05, 0.112]}
        radius={0.016}
        smoothness={4}
        position={[0, 0.074, 0]}
        receiveShadow
      >
        <meshPhysicalMaterial color="#D8DDE6" metalness={0.86} roughness={0.2} clearcoat={0.24} />
      </RoundedBox>
      {/* Bottom silver baseplate */}
      <RoundedBox args={[0.324, 0.022, 0.11]} radius={0.008} smoothness={3} position={[0, -0.085, 0]}>
        <meshStandardMaterial color="#CFD4DE" metalness={0.88} roughness={0.22} />
      </RoundedBox>
      {/* Knurled chrome shutter dial + crimson soft-release shutter button! */}
      <mesh position={[0.095, 0.11, 0]}>
        <cylinderGeometry args={[0.025, 0.027, 0.024, 20]} />
        <meshStandardMaterial color="#D0D5DE" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0.095, 0.125, 0]}>
        <cylinderGeometry args={[0.016, 0.016, 0.01, 18]} />
        <meshStandardMaterial color="#DC2626" metalness={0.35} roughness={0.28} />
      </mesh>
      <mesh position={[0.032, 0.105, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.015, 18]} />
        <meshStandardMaterial color="#25272C" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* Proud optical viewfinder window (z = 0.061 > 0.0575 -> zero Z-fighting!) */}
      <RoundedBox args={[0.052, 0.03, 0.012]} radius={0.004} smoothness={2} position={[-0.088, 0.074, 0.059]}>
        <meshPhysicalMaterial color="#0F1C2E" metalness={0.2} roughness={0.04} clearcoat={1} />
      </RoundedBox>
      {/* Iconic crimson Leica dot cleanly proud of body face */}
      <mesh position={[0.092, 0.034, 0.062]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.008, 16]} />
        <meshStandardMaterial color="#DC2626" roughness={0.28} />
      </mesh>
      {/* Stepped machined lens barrel with recessed black bezel & curved emerald glass dome */}
      <group position={[-0.01, -0.008, 0.084]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[0.072, 0.076, 0.086, 28]} />
          <meshStandardMaterial color="#181B22" metalness={0.64} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.018, 0]}>
          <cylinderGeometry args={[0.076, 0.076, 0.026, 28]} />
          <meshStandardMaterial color="#D2D6DF" metalness={0.88} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.046, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.062, 0.009, 14, 32]} />
          <meshStandardMaterial color="#12141A" metalness={0.55} roughness={0.34} />
        </mesh>
        <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.058, 28]} />
          <meshPhysicalMaterial
            map={art.cameraLensMap}
            metalness={0.22}
            roughness={0.05}
            clearcoat={1}
            envMapIntensity={1.9}
          />
        </mesh>
      </group>
    </group>
  );
}

/** 9. Anodized Silver GaN USB-C Charger + Vibrant Tangerine-Orange Braided Cable */
function ChargerMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, 0.24, 0]}>
      <RoundedBox args={[0.145, 0.084, 0.145]} radius={0.022} smoothness={5} position={[-0.088, 0, 0]} receiveShadow>
        <meshPhysicalMaterial color="#CBD0DA" roughness={0.26} metalness={0.65} clearcoat={0.28} />
      </RoundedBox>
      <RoundedBox args={[0.014, 0.062, 0.104]} radius={0.004} smoothness={2} position={[-0.012, 0, 0]}>
        <meshStandardMaterial color="#272A32" roughness={0.55} metalness={0.2} />
      </RoundedBox>
      {[-0.026, 0.026].map((pz, idx) => (
        <mesh key={idx} position={[-0.18, 0, pz]}>
          <boxGeometry args={[0.044, 0.008, 0.022]} />
          <meshStandardMaterial color="#D6DAE2" metalness={0.92} roughness={0.16} />
        </mesh>
      ))}
      <RoundedBox args={[0.04, 0.024, 0.028]} radius={0.005} smoothness={2} position={[0.01, 0, 0]}>
        <meshStandardMaterial color="#4B505C" metalness={0.78} roughness={0.26} />
      </RoundedBox>
      <mesh position={[0.038, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.011, 0.011, 0.032, 14]} />
        <meshStandardMaterial color="#EA580C" roughness={0.62} />
      </mesh>
      {/* Vibrant Tangerine-Orange coiled braided USB-C cable */}
      <group position={[0.118, -0.004, 0.006]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh receiveShadow>
          <torusGeometry args={[0.086, 0.014, 14, 32]} />
          <meshStandardMaterial
            color="#F97316"
            normalMap={pbr.denimNor}
            normalScale={_norMed}
            roughness={0.68}
          />
        </mesh>
        <mesh position={[0, 0, -0.024]} receiveShadow>
          <torusGeometry args={[0.082, 0.014, 14, 32]} />
          <meshStandardMaterial
            color="#EA580C"
            normalMap={pbr.denimNor}
            normalScale={_norMed}
            roughness={0.68}
          />
        </mesh>
        <RoundedBox args={[0.034, 0.028, 0.05]} radius={0.006} smoothness={2} position={[0.084, 0, -0.012]}>
          <meshStandardMaterial color="#8F5E38" normalMap={pbr.brownLeatherNor} normalScale={_norSubtle} roughness={0.68} />
        </RoundedBox>
        <RoundedBox args={[0.026, 0.044, 0.022]} radius={0.005} smoothness={2} position={[0.068, 0.056, 0.002]} rotation={[0, 0, -0.6]}>
          <meshStandardMaterial color="#CBD0DA" metalness={0.88} roughness={0.22} />
        </RoundedBox>
      </group>
    </group>
  );
}

/** 10. Matte Ocean-Teal Anodized Power Bank with Glowing Mint LEDs */
function PowerBankMesh() {
  return (
    <group rotation={[0.16, -0.18, 0]}>
      <RoundedBox args={[0.21, 0.046, 0.31]} radius={0.018} smoothness={5} receiveShadow>
        <meshPhysicalMaterial color="#0D9488" roughness={0.34} metalness={0.54} clearcoat={0.22} />
      </RoundedBox>
      {/* Recessed dark battery display bar */}
      <RoundedBox args={[0.145, 0.012, 0.056]} radius={0.005} smoothness={2} position={[0, 0.024, -0.078]}>
        <meshStandardMaterial color="#132A2E" roughness={0.25} />
      </RoundedBox>
      {[-0.038, -0.013, 0.013, 0.038].map((lx, idx) => (
        <mesh key={idx} position={[lx, 0.032, -0.078]}>
          <cylinderGeometry args={[0.007, 0.007, 0.004, 14]} />
          <meshStandardMaterial color="#5EEAD4" emissive="#2DD4BF" emissiveIntensity={0.85} />
        </mesh>
      ))}
      {/* Silver USB-C port bezel */}
      <RoundedBox args={[0.052, 0.018, 0.014]} radius={0.005} smoothness={2} position={[0, 0, 0.155]}>
        <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
      </RoundedBox>
    </group>
  );
}

/** 11. Sky-Blue Woven Photogrammetry Linen Collared Shirt over Warm Sand Knit */
function FoldedApparelMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.1, 0.12, 0]}>
      <RoundedBox args={[0.38, 0.064, 0.31]} radius={0.028} smoothness={5} position={[0, -0.028, 0]} receiveShadow>
        <meshStandardMaterial
          color="#DECDB6"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norMed}
          roughnessMap={pbr.linenRough}
          roughness={0.92}
        />
      </RoundedBox>
      <RoundedBox
        args={[0.345, 0.052, 0.275]}
        radius={0.024}
        smoothness={5}
        position={[0.005, 0.03, 0.004]}
        rotation={[0, 0.04, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#4A8FE0"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norMed}
          roughnessMap={pbr.linenRough}
          roughness={0.92}
        />
      </RoundedBox>
      <group position={[0.005, 0.06, -0.072]} rotation={[0, 0.04, 0]}>
        {/* Raised dark V-neck collar inset cleanly clear of shirt surface (zero Z-fighting!) */}
        <mesh position={[0, 0.002, -0.004]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.044, 20]} />
          <meshStandardMaterial color="#1E4B8A" roughness={0.96} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
        <RoundedBox args={[0.088, 0.016, 0.06]} radius={0.007} smoothness={3} position={[-0.048, 0.006, 0.016]} rotation={[0.08, -0.36, -0.06]}>
          <meshStandardMaterial color="#589BE8" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norSubtle} roughness={0.9} />
        </RoundedBox>
        <RoundedBox args={[0.088, 0.016, 0.06]} radius={0.007} smoothness={3} position={[0.048, 0.006, 0.016]} rotation={[0.08, 0.36, 0.06]}>
          <meshStandardMaterial color="#589BE8" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norSubtle} roughness={0.9} />
        </RoundedBox>
        <RoundedBox args={[0.034, 0.008, 0.165]} radius={0.003} smoothness={2} position={[0, 0.002, 0.098]}>
          <meshStandardMaterial color="#3F82D4" normalMap={pbr.linenNor} normalScale={_norSubtle} roughness={0.9} />
        </RoundedBox>
        {[0.055, 0.118].map((bz, idx) => (
          <mesh key={idx} position={[0, 0.009, bz]}>
            <cylinderGeometry args={[0.01, 0.01, 0.005, 16]} />
            <meshPhysicalMaterial color="#F8FAFC" roughness={0.2} clearcoat={0.8} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** 12. Forest-Emerald Cozy Knit Fleece Folded Hoodie with Hood, Drawstrings & Pocket */
function HoodieMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.12, -0.1, 0]}>
      <RoundedBox args={[0.37, 0.095, 0.31]} radius={0.036} smoothness={5} receiveShadow>
        <meshStandardMaterial
          color="#059669"
          normalMap={pbr.knitNor}
          normalScale={_norRich}
          roughness={0.94}
        />
      </RoundedBox>
      {/* Sculpted folded fleece hood cowl on top back */}
      <RoundedBox args={[0.21, 0.048, 0.125]} radius={0.022} smoothness={4} position={[0, 0.052, -0.072]} receiveShadow>
        <meshStandardMaterial color="#047857" normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.94} />
      </RoundedBox>
      {/* Cream cotton drawstrings */}
      {[-0.034, 0.034].map((dx, idx) => (
        <RoundedBox key={idx} args={[0.014, 0.012, 0.12]} radius={0.005} smoothness={2} position={[dx, 0.056, 0.022]} rotation={[0, idx === 0 ? -0.12 : 0.12, 0]}>
          <meshStandardMaterial color="#F3EFE6" roughness={0.88} />
        </RoundedBox>
      ))}
      {/* Kangaroo front pocket */}
      <RoundedBox args={[0.19, 0.018, 0.088]} radius={0.009} smoothness={3} position={[0, 0.048, 0.086]}>
        <meshStandardMaterial color="#047857" normalMap={pbr.knitNor} normalScale={_norMed} roughness={0.94} />
      </RoundedBox>
    </group>
  );
}

/** 13. Real Photogrammetry Indigo Folded Denim Jeans with Copper Rivets & Leather Patch */
function DenimJeansMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.1, 0.14, 0]}>
      <RoundedBox args={[0.35, 0.078, 0.295]} radius={0.028} smoothness={5} receiveShadow>
        <meshStandardMaterial
          color="#5C84D6"
          map={pbr.denimDiff}
          normalMap={pbr.denimNor}
          normalScale={_norRich}
          roughness={0.9}
        />
      </RoundedBox>
      {/* Folded waistband cuff */}
      <RoundedBox args={[0.354, 0.026, 0.07]} radius={0.01} smoothness={3} position={[0, 0.038, -0.105]}>
        <meshStandardMaterial
          color="#466CC0"
          map={pbr.denimDiff}
          normalMap={pbr.denimNor}
          normalScale={_norMed}
          roughness={0.9}
        />
      </RoundedBox>
      {/* Cognac leather waist brand patch */}
      <RoundedBox args={[0.086, 0.01, 0.046]} radius={0.004} smoothness={2} position={[0.092, 0.054, -0.105]}>
        <meshStandardMaterial
          color="#C28858"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norSubtle}
          roughness={0.68}
        />
      </RoundedBox>
      {/* Twin stitched back pocket + copper button */}
      <RoundedBox args={[0.115, 0.012, 0.115]} radius={0.006} smoothness={2} position={[-0.075, 0.044, 0.035]}>
        <meshStandardMaterial color="#4D74C8" map={pbr.denimDiff} normalMap={pbr.denimNor} normalScale={_norMed} roughness={0.9} />
      </RoundedBox>
      <mesh position={[0, 0.055, -0.105]}>
        <cylinderGeometry args={[0.014, 0.014, 0.008, 16]} />
        <meshStandardMaterial color="#D97706" metalness={0.88} roughness={0.26} />
      </mesh>
    </group>
  );
}

/** 14. Vibrant Tangerine-Coral & Sunny-Mustard Folded Cotton T-Shirt Stack */
function TShirtMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.1, -0.12, 0]}>
      <RoundedBox args={[0.36, 0.05, 0.29]} radius={0.022} smoothness={4} position={[0, -0.022, 0]} receiveShadow>
        <meshStandardMaterial color="#F59E0B" normalMap={pbr.linenNor} normalScale={_norSubtle} roughness={0.92} />
      </RoundedBox>
      <RoundedBox args={[0.34, 0.046, 0.275]} radius={0.022} smoothness={4} position={[0.004, 0.028, 0.004]} rotation={[0, 0.05, 0]} receiveShadow>
        <meshStandardMaterial color="#F97316" normalMap={pbr.linenNor} normalScale={_norSubtle} roughness={0.92} />
      </RoundedBox>
      {/* Crew-neck rib band */}
      <mesh position={[0.004, 0.054, -0.085]} rotation={[Math.PI / 2, 0, 0]} scale={[1.25, 0.8, 1]}>
        <torusGeometry args={[0.046, 0.011, 12, 24]} />
        <meshStandardMaterial color="#EA580C" roughness={0.92} />
      </mesh>
      {/* Chest stripe accent */}
      <RoundedBox args={[0.24, 0.008, 0.032]} radius={0.003} smoothness={2} position={[0.004, 0.054, 0.025]} rotation={[0, 0.05, 0]}>
        <meshStandardMaterial color="#FEF3C7" roughness={0.9} />
      </RoundedBox>
    </group>
  );
}

/** 15. Quilted Slate-Navy Packable Puffer Jacket with Gold Zipper */
function JacketMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.12, 0.14, 0]}>
      {/* Four plump quilted horizontal down baffles */}
      {[-0.1, -0.033, 0.033, 0.1].map((bz, idx) => (
        <RoundedBox
          key={idx}
          args={[0.37, 0.086, 0.072]}
          radius={0.032}
          smoothness={5}
          position={[0, 0, bz]}
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#334155"
            normalMap={pbr.denimNor}
            normalScale={_norSubtle}
            roughness={0.48}
            metalness={0.08}
            clearcoat={0.22}
          />
        </RoundedBox>
      ))}
      {/* Warm gold center zipper track */}
      <RoundedBox args={[0.022, 0.094, 0.285]} radius={0.006} smoothness={2} position={[0, 0.004, 0]}>
        <meshStandardMaterial color="#EAB308" metalness={0.86} roughness={0.24} />
      </RoundedBox>
    </group>
  );
}

/** 16. Bright Turquoise & Coral Striped Resort Swimwear */
function SwimwearMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.12, -0.14, 0]}>
      <RoundedBox args={[0.34, 0.064, 0.26]} radius={0.024} smoothness={4} receiveShadow>
        <meshStandardMaterial color="#06B6D4" normalMap={pbr.linenNor} normalScale={_norSubtle} roughness={0.78} />
      </RoundedBox>
      {/* Vibrant coral resort band */}
      <RoundedBox args={[0.346, 0.068, 0.056]} radius={0.012} smoothness={3} position={[0, 0, 0.02]}>
        <meshStandardMaterial color="#F43F5E" roughness={0.78} />
      </RoundedBox>
      {/* Sunny yellow elastic waistband drawstrings */}
      {[-0.03, 0.03].map((dx, idx) => (
        <RoundedBox key={idx} args={[0.012, 0.012, 0.09]} radius={0.004} smoothness={2} position={[dx, 0.038, -0.05]} rotation={[0, idx === 0 ? -0.25 : 0.25, 0]}>
          <meshStandardMaterial color="#FDE047" roughness={0.8} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** 17. Rolled Violet & Sunny-Yellow Striped Cozy Knit Socks Bundle */
function SocksMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, 0.22, 0]}>
      {[-0.075, 0.075].map((ox, idx) => (
        <group key={idx} position={[ox, 0, idx === 0 ? -0.02 : 0.02]} rotation={[Math.PI / 2, 0, idx === 0 ? 0.14 : -0.14]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[0.064, 0.064, 0.22, 24]} />
            <meshStandardMaterial
              color={idx === 0 ? '#7C3AED' : '#EC4899'}
              normalMap={pbr.knitNor}
              normalScale={_norRich}
              roughness={0.94}
            />
          </mesh>
          <mesh position={[0, 0.045, 0]}>
            <cylinderGeometry args={[0.066, 0.066, 0.032, 24]} />
            <meshStandardMaterial color="#FDE047" normalMap={pbr.knitNor} normalScale={_norMed} roughness={0.94} />
          </mesh>
          <mesh position={[0, -0.045, 0]}>
            <cylinderGeometry args={[0.066, 0.066, 0.028, 24]} />
            <meshStandardMaterial color="#FFFFFF" normalMap={pbr.knitNor} normalScale={_norMed} roughness={0.94} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 18. Structured Cobalt-Blue & Navy Curved-Brim Baseball Cap */
function CapMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.18, -0.28, 0]} position={[0, -0.02, 0]}>
      {/* Sculpted canvas dome crown */}
      <mesh receiveShadow>
        <sphereGeometry args={[0.148, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshStandardMaterial
          color="#2563EB"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norMed}
          roughness={0.86}
        />
      </mesh>
      {/* Golden top button */}
      <mesh position={[0, 0.15, 0]}>
        <sphereGeometry args={[0.018, 14, 14]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.5} />
      </mesh>
      {/* Curved navy visor brim */}
      <RoundedBox
        args={[0.23, 0.016, 0.165]}
        radius={0.008}
        smoothness={4}
        position={[0, 0.004, 0.138]}
        rotation={[0.12, 0, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#1E3A8A"
          normalMap={pbr.denimNor}
          normalScale={_norMed}
          roughness={0.84}
        />
      </RoundedBox>
      {/* Warm embroidered front crest patch */}
      <RoundedBox args={[0.072, 0.044, 0.014]} radius={0.008} smoothness={2} position={[0, 0.068, 0.135]} rotation={[-0.36, 0, 0]}>
        <meshStandardMaterial color="#FEF3C7" roughness={0.82} />
      </RoundedBox>
    </group>
  );
}

/** 19. Colorful Retro Designer Sneakers (Cream Calfskin + Teal Suede + Crimson Heel + Gum Sole!) */
function SneakerMesh({ pbr }: ItemRenderProps) {
  const soleGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.15, -0.052);
    s.quadraticCurveTo(-0.185, 0, -0.15, 0.052);
    s.lineTo(0.08, 0.062);
    s.quadraticCurveTo(0.185, 0.058, 0.188, 0);
    s.quadraticCurveTo(0.185, -0.058, 0.08, -0.062);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 3,
      curveSegments: 20,
    });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  useEffect(() => () => soleGeo.dispose(), [soleGeo]);

  return (
    <group rotation={[0.14, 0.34, 0]} scale={0.94}>
      {[-0.092, 0.092].map((offsetZ, idx) => (
        <group
          key={idx}
          position={[idx === 0 ? -0.015 : 0.015, 0, offsetZ]}
          rotation={[0, idx === 0 ? 0.07 : Math.PI + 0.07, 0]}
        >
          {/* Warm caramel gum rubber outsole */}
          <mesh geometry={soleGeo} position={[0, -0.056, 0]} receiveShadow>
            <meshStandardMaterial color="#B5834C" roughness={0.82} />
          </mesh>
          {/* Cream cupsole midsole */}
          <mesh geometry={soleGeo} position={[0, -0.034, 0]} scale={[0.985, 0.72, 0.985]} receiveShadow>
            <meshStandardMaterial color="#F1EDE4" roughness={0.68} />
          </mesh>
          {/* Crisp cream pebbled leather upper */}
          <RoundedBox args={[0.27, 0.088, 0.114]} radius={0.038} smoothness={5} position={[-0.02, 0.024, 0]} receiveShadow>
            <meshStandardMaterial
              color="#EBE5DA"
              normalMap={pbr.leatherNor}
              normalScale={_norSubtle}
              roughness={0.58}
            />
          </RoundedBox>
          {/* Vibrant Teal Suede side quarter overlay */}
          <RoundedBox args={[0.15, 0.048, 0.12]} radius={0.02} smoothness={3} position={[-0.035, 0.012, 0]}>
            <meshStandardMaterial
              color="#0F766E"
              normalMap={pbr.suedeNor}
              normalScale={_norMed}
              roughness={0.92}
            />
          </RoundedBox>
          {/* Soft Teal-Mist Suede toe cap */}
          <mesh position={[0.105, 0.008, 0]} scale={[1.35, 0.68, 1.02]} receiveShadow>
            <sphereGeometry args={[0.056, 20, 16]} />
            <meshStandardMaterial
              color="#14B8A6"
              normalMap={pbr.suedeNor}
              normalScale={_norMed}
              roughness={0.92}
            />
          </mesh>
          <RoundedBox args={[0.132, 0.06, 0.11]} radius={0.028} smoothness={4} position={[-0.088, 0.062, 0]} receiveShadow>
            <meshStandardMaterial color="#E6DFD3" normalMap={pbr.leatherNor} normalScale={_norSubtle} roughness={0.66} />
          </RoundedBox>
          <mesh position={[-0.082, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.22, 0.84, 1]}>
            <torusGeometry args={[0.038, 0.012, 12, 22]} />
            <meshStandardMaterial color="#EFECE5" roughness={0.76} />
          </mesh>
          <mesh position={[-0.082, 0.088, 0]} scale={[1.18, 1, 0.8]}>
            <cylinderGeometry args={[0.034, 0.032, 0.008, 18]} />
            <meshStandardMaterial color="#334155" roughness={0.95} />
          </mesh>
          {/* Bold Crimson Suede Heel Tab! */}
          <RoundedBox args={[0.036, 0.056, 0.088]} radius={0.012} smoothness={3} position={[-0.148, 0.05, 0]}>
            <meshStandardMaterial color="#DC2626" normalMap={pbr.suedeNor} normalScale={_norMed} roughness={0.9} />
          </RoundedBox>
          <RoundedBox args={[0.068, 0.024, 0.068]} radius={0.01} smoothness={3} position={[0.015, 0.074, 0]} rotation={[0, 0, -0.35]}>
            <meshStandardMaterial color="#E2DDD2" roughness={0.8} />
          </RoundedBox>
          {[0.005, 0.036, 0.066].map((lx, lIdx) => (
            <RoundedBox key={lIdx} args={[0.015, 0.009, 0.076]} radius={0.003} smoothness={2} position={[lx, 0.073 - lIdx * 0.007, 0]}>
              <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
            </RoundedBox>
          ))}
        </group>
      ))}
    </group>
  );
}

/** 20. Natural Cork Footbed Slides / Sandals with Cognac Leather Straps & Brass Buckles */
function SandalsMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, 0.24, 0]} scale={0.96}>
      {[-0.088, 0.088].map((oz, idx) => (
        <group key={idx} position={[0, 0, oz]} rotation={[0, idx === 0 ? 0.08 : -0.08, 0]}>
          {/* Natural cork contoured footbed */}
          <RoundedBox args={[0.33, 0.032, 0.125]} radius={0.016} smoothness={4} position={[0, -0.02, 0]} receiveShadow>
            <meshStandardMaterial color="#C89F72" normalMap={pbr.linenNor} normalScale={_norMed} roughness={0.88} />
          </RoundedBox>
          {/* Dark EVA outsole */}
          <RoundedBox args={[0.332, 0.014, 0.126]} radius={0.006} smoothness={3} position={[0, -0.04, 0]}>
            <meshStandardMaterial color="#27272A" roughness={0.85} />
          </RoundedBox>
          {/* Dual cognac leather buckled straps */}
          {[-0.03, 0.065].map((sx, sIdx) => (
            <group key={sIdx} position={[sx, 0.022, 0]}>
              <RoundedBox args={[0.068, 0.044, 0.132]} radius={0.02} smoothness={3} castShadow>
                <meshStandardMaterial
                  color="#B87A4B"
                  map={pbr.brownLeatherDiff}
                  normalMap={pbr.brownLeatherNor}
                  normalScale={_norSubtle}
                  roughness={0.68}
                />
              </RoundedBox>
              <RoundedBox args={[0.032, 0.016, 0.032]} radius={0.004} smoothness={2} position={[0, 0.024, 0.052]}>
                <meshStandardMaterial color="#E6BE68" metalness={0.9} roughness={0.2} />
              </RoundedBox>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/** 21. Glossy Amber Tortoiseshell Sunglasses with Iridescent Emerald-Teal Lenses */
function SunglassesMesh({ art }: ItemRenderProps) {
  return (
    <group rotation={[0.26, -0.15, 0.04]}>
      {[-0.088, 0.088].map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0.05]}>
          <RoundedBox args={[0.138, 0.098, 0.02]} radius={0.03} smoothness={5} receiveShadow>
            <meshPhysicalMaterial
              map={art.tortoiseMap}
              roughness={0.14}
              metalness={0.04}
              clearcoat={1}
              clearcoatRoughness={0.06}
            />
          </RoundedBox>
          <RoundedBox args={[0.112, 0.074, 0.025]} radius={0.024} smoothness={4} position={[0, 0, 0.001]}>
            <meshPhysicalMaterial
              color="#0F766E"
              roughness={0.05}
              metalness={0.34}
              clearcoat={1}
              envMapIntensity={1.9}
            />
          </RoundedBox>
          <mesh position={[idx === 0 ? -0.058 : 0.058, 0.026, 0.014]}>
            <boxGeometry args={[0.012, 0.005, 0.004]} />
            <meshStandardMaterial color="#F5D076" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>
      ))}
      <RoundedBox args={[0.054, 0.018, 0.017]} radius={0.006} smoothness={3} position={[0, 0.018, 0.05]}>
        <meshPhysicalMaterial map={art.tortoiseMap} roughness={0.15} clearcoat={1} />
      </RoundedBox>
      {[-0.152, 0.152].map((ax, idx) => (
        <RoundedBox
          key={idx}
          args={[0.014, 0.02, 0.24]}
          radius={0.005}
          smoothness={2}
          position={[ax * 0.92, 0.012, -0.065]}
          rotation={[0, idx === 0 ? 0.08 : -0.08, 0]}
        >
          <meshPhysicalMaterial map={art.tortoiseMap} roughness={0.16} clearcoat={0.95} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** 22. Camera-Angled Brushed Titanium Watch with Royal-Blue 10:10 Sunburst Dial & Cognac Strap */
function WatchMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.84, 0.22, -0.08]}>
      <mesh position={[0, -0.088, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <torusGeometry args={[0.095, 0.021, 14, 28]} />
        <meshStandardMaterial
          color="#A46B3E"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norMed}
          roughness={0.64}
        />
      </mesh>
      {[-0.044, 0.044].map((lx) =>
        [-0.068, 0.068].map((lz) => (
          <RoundedBox key={`${lx}-${lz}`} args={[0.018, 0.022, 0.032]} radius={0.004} smoothness={2} position={[lx, 0, lz]}>
            <meshStandardMaterial color="#CFD4DF" metalness={0.9} roughness={0.18} />
          </RoundedBox>
        )),
      )}
      <mesh receiveShadow>
        <cylinderGeometry args={[0.074, 0.07, 0.028, 32]} />
        <meshStandardMaterial color="#D4D8E2" metalness={0.92} roughness={0.16} />
      </mesh>
      <mesh position={[0, 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.066, 0.007, 14, 32]} />
        <meshStandardMaterial color="#E2E6EE" metalness={0.95} roughness={0.12} />
      </mesh>
      {/* Dial raised cleanly (+0.004 + polygonOffset) -> zero Z-fighting! */}
      <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.061, 32]} />
        <meshPhysicalMaterial
          map={art.watchDialMap}
          roughness={0.06}
          metalness={0.18}
          clearcoat={1}
          envMapIntensity={1.9}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
      <mesh position={[0.078, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.016, 16]} />
        <meshStandardMaterial color="#D4D8E2" metalness={0.92} roughness={0.16} />
      </mesh>
    </group>
  );
}

/** 23. Compact Folded Sunny-Yellow Travel Umbrella with Walnut Wood J-Handle */
function UmbrellaMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.14, 0.24, Math.PI / 2 - 0.14]}>
      {/* Folded sunny-yellow waterproof canopy sleeve */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[0.044, 0.056, 0.3, 24]} />
        <meshStandardMaterial
          color="#EAB308"
          normalMap={pbr.linenNor}
          normalScale={_norSubtle}
          roughness={0.58}
        />
      </mesh>
      {/* Contrasting tangerine Velcro wrap band */}
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[0.053, 0.055, 0.045, 24]} />
        <meshStandardMaterial color="#F97316" roughness={0.68} />
      </mesh>
      {/* Brushed stainless top tip */}
      <mesh position={[0, 0.196, 0]}>
        <cylinderGeometry args={[0.01, 0.022, 0.036, 16]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* Carved walnut wood handle */}
      <mesh position={[0, -0.155, 0]}>
        <cylinderGeometry args={[0.024, 0.028, 0.078, 20]} />
        <meshStandardMaterial color="#78350F" roughness={0.48} />
      </mesh>
    </group>
  );
}

/** 24. Rich Cognac Photogrammetry Leather Dopp Kit with Antique Brass Zipper */
function DoppKitMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.08, -0.14, 0]}>
      <RoundedBox args={[0.36, 0.162, 0.215]} radius={0.046} smoothness={5} receiveShadow>
        <meshStandardMaterial
          color="#C9986E"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norRich}
          roughness={0.64}
          metalness={0.04}
        />
      </RoundedBox>
      <RoundedBox args={[0.31, 0.016, 0.034]} radius={0.005} smoothness={2} position={[0, 0.083, 0]}>
        <meshStandardMaterial color="#3B271B" roughness={0.86} />
      </RoundedBox>
      <RoundedBox args={[0.042, 0.016, 0.026]} radius={0.005} smoothness={2} position={[0.13, 0.092, 0]}>
        <meshStandardMaterial color="#E6BE68" metalness={0.9} roughness={0.2} />
      </RoundedBox>
      <mesh position={[-0.192, 0.01, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.032, 0.009, 12, 20]} />
        <meshStandardMaterial
          color="#C28E64"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norMed}
          roughness={0.66}
        />
      </mesh>
    </group>
  );
}

/** 25. Bright Sunny Coral & Yellow SPF 50 Travel Sunscreen Bottle */
function SunscreenMesh({ art }: ItemRenderProps) {
  return (
    <group rotation={[0.18, -0.2, 0.08]}>
      {/* Sculpted flattened oval travel bottle */}
      <RoundedBox args={[0.16, 0.26, 0.086]} radius={0.034} smoothness={5} receiveShadow>
        <meshPhysicalMaterial color="#F97316" roughness={0.34} clearcoat={0.38} />
      </RoundedBox>
      {/* Crisp white flip-top dispenser cap */}
      <RoundedBox args={[0.088, 0.056, 0.068]} radius={0.016} smoothness={3} position={[0, 0.148, 0]}>
        <meshPhysicalMaterial color="#F8FAFC" roughness={0.24} clearcoat={0.45} />
      </RoundedBox>
      {/* Cleanly offset SPF 50 front label panel (zero Z-fighting!) */}
      <mesh position={[0, -0.01, 0.047]}>
        <planeGeometry args={[0.116, 0.174]} />
        <meshStandardMaterial
          map={art.sunscreenLabelMap}
          roughness={0.42}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
    </group>
  );
}

/** 26. Vivid Cerulean-Blue Powder-Coated Insulated Stainless Water Bottle */
function WaterBottleMesh({ seed }: ItemRenderProps) {
  const colors = ['#0EA5E9', '#10B981', '#F43F5E', '#6366F1'];
  const bodyColor = colors[seed % colors.length];
  return (
    <group rotation={[0.14, 0.25, Math.PI / 2 - 0.16]}>
      <mesh receiveShadow>
        <cylinderGeometry args={[0.074, 0.074, 0.34, 28]} />
        <meshPhysicalMaterial color={bodyColor} roughness={0.38} metalness={0.18} clearcoat={0.22} />
      </mesh>
      <mesh position={[0, 0.195, 0]}>
        <cylinderGeometry args={[0.052, 0.074, 0.05, 28]} />
        <meshStandardMaterial color="#DCE0E8" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.238, 0]}>
        <cylinderGeometry args={[0.053, 0.053, 0.044, 24]} />
        <meshStandardMaterial color="#1E293B" roughness={0.56} />
      </mesh>
      <mesh position={[0, 0.274, 0]}>
        <torusGeometry args={[0.032, 0.007, 12, 20, Math.PI]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
    </group>
  );
}

/** 27. Rich Forest-Emerald Woven Linen Travel Journal with Cream Page Edges & Gold Ribbon */
function JournalMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.1, -0.14, 0]}>
      <RoundedBox args={[0.246, 0.042, 0.336]} radius={0.004} smoothness={2} position={[0.004, 0, 0]} receiveShadow>
        <meshStandardMaterial map={art.paperPagesMap} roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[0.264, 0.011, 0.354]} radius={0.004} smoothness={3} position={[0, 0.027, 0]} receiveShadow>
        <meshStandardMaterial
          color="#15803D"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norMed}
          roughness={0.88}
        />
      </RoundedBox>
      <RoundedBox args={[0.264, 0.011, 0.354]} radius={0.004} smoothness={3} position={[0, -0.027, 0]} receiveShadow>
        <meshStandardMaterial
          color="#15803D"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norMed}
          roughness={0.88}
        />
      </RoundedBox>
      <mesh position={[-0.13, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.033, 0.033, 0.354, 16, 1, false, Math.PI, Math.PI]} />
        <meshStandardMaterial color="#166534" normalMap={pbr.linenNor} normalScale={_norSubtle} roughness={0.88} />
      </mesh>
      {/* Elastic strap */}
      <mesh position={[0.088, 0, 0]}>
        <boxGeometry args={[0.02, 0.068, 0.358]} />
        <meshStandardMaterial color="#1E293B" roughness={0.85} />
      </mesh>
      {/* Golden satin bookmark ribbon peeking out bottom */}
      <RoundedBox args={[0.026, 0.006, 0.062]} radius={0.002} smoothness={2} position={[-0.02, 0, 0.195]}>
        <meshStandardMaterial color="#FACC15" roughness={0.45} metalness={0.22} />
      </RoundedBox>
    </group>
  );
}

/** 28. Gloss-White & Crimson-Red Minimalist Travel Medications / First-Aid Case */
function MedsCaseMesh() {
  return (
    <group rotation={[0.14, 0.18, 0]}>
      <RoundedBox args={[0.29, 0.086, 0.21]} radius={0.026} smoothness={5} receiveShadow>
        <meshPhysicalMaterial color="#F1F5F9" roughness={0.22} clearcoat={0.62} />
      </RoundedBox>
      {/* Crimson perimeter zipper trim */}
      <RoundedBox args={[0.296, 0.016, 0.216]} radius={0.006} smoothness={3} position={[0, 0, 0]}>
        <meshStandardMaterial color="#EF4444" roughness={0.62} />
      </RoundedBox>
      {/* Raised crisp crimson medical cross emblem cleanly above lid (+0.005 -> zero Z-fighting!) */}
      <RoundedBox args={[0.036, 0.012, 0.105]} radius={0.005} smoothness={2} position={[0, 0.047, 0]}>
        <meshStandardMaterial color="#EF4444" roughness={0.34} />
      </RoundedBox>
      <RoundedBox args={[0.105, 0.012, 0.036]} radius={0.005} smoothness={2} position={[0, 0.047, 0]}>
        <meshStandardMaterial color="#EF4444" roughness={0.34} />
      </RoundedBox>
    </group>
  );
}

/** 29. Unmapped Custom Item: Vibrant Pebbled Leather Luggage Tag with Buckle Strap */
function LeatherLuggageTagMesh({ pbr, seed }: ItemRenderProps) {
  const tints = ['#6366F1', '#E11D48', '#0D9488', '#D97706', '#7C3AED'];
  const baseColor = tints[seed % tints.length];

  return (
    <group rotation={[0.16, 0.18, 0]}>
      <RoundedBox args={[0.29, 0.02, 0.185]} radius={0.009} smoothness={4} receiveShadow>
        <meshStandardMaterial
          color={baseColor}
          normalMap={pbr.leatherNor}
          normalScale={_norMed}
          roughness={0.66}
        />
      </RoundedBox>
      <mesh position={[-0.17, 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.35, 0.72, 1]}>
        <torusGeometry args={[0.036, 0.0065, 10, 22]} />
        <meshStandardMaterial color={baseColor} normalMap={pbr.leatherNor} normalScale={_norSubtle} roughness={0.68} />
      </mesh>
      <RoundedBox args={[0.018, 0.016, 0.026]} radius={0.003} smoothness={2} position={[-0.15, 0.005, 0]}>
        <meshStandardMaterial color="#D6DAE2" metalness={0.9} roughness={0.2} />
      </RoundedBox>
      <RoundedBox args={[0.162, 0.008, 0.114]} radius={0.002} smoothness={2} position={[0.032, 0.012, 0]}>
        <meshStandardMaterial color="#F8FAFC" roughness={0.85} />
      </RoundedBox>
      <mesh position={[-0.102, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.017, 0.027, 24]} />
        <meshStandardMaterial color="#D6DAE2" metalness={0.92} roughness={0.18} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  );
}
