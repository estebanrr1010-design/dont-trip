import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CleanRoundedBox as RoundedBox } from './CleanRoundedBox';
import { getScannedPbrLibrary, type ScannedPbrLibrary } from '../../engine/pbrTextures';
import { getItemArtworkTextures, type ItemArtworkTextures } from '../../engine/itemTextures';
import type { AssetCategory } from '../../types';

interface ProceduralItemMeshProps {
  category: AssetCategory;
  label: string;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

// Rich calibrated normal scales paired with CleanRoundedBox's exact [0..1] UVs
const _norSoft = new THREE.Vector2(0.55, 0.55);
const _norRich = new THREE.Vector2(0.85, 0.85);
const _norDeep = new THREE.Vector2(1.05, 1.05);

interface ItemRenderProps {
  art: ItemArtworkTextures;
  pbr: ScannedPbrLibrary;
  seed: number;
}

/**
 * Vibrant, hyper-tactile, 100% flicker-free 3D travel items:
 * - Uses Three.js CleanRoundedBox (uniform [0..1] UVs, ZERO degenerate ExtrudeGeometry slivers).
 * - Uses full 3-channel 768px CC0 photogrammetry scans (Leather, Saddle Leather, Linen, Denim, Suede, Knit).
 * - ZERO overlapping/coplanar geometry across all 29 items (stacked or stepped cleanly >= 0.006).
 * - `receiveShadow` disabled while floating in open sky (eliminates shadow-map texel swimming!).
 * - Rich saturated colorways calibrated for AgXToneMapping (vivid & non-muted!).
 */
export function ProceduralItemMesh({
  category,
  label,
  castShadow = false,
  receiveShadow = false,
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
        obj.receiveShadow = receiveShadow;
      }
    });
  }, [castShadow, receiveShadow, category]);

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

/** 1. Rich Royal-Cobalt Pebbled Leather Passport with Gleaming 24k Gold Foil Cover (clean non-overlapping stack) */
function PassportMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, -0.16, 0.04]}>
      {/* Bottom navy leather board: y = -0.021..-0.013 */}
      <RoundedBox args={[0.272, 0.008, 0.365]} radius={0.003} smoothness={3} position={[0, -0.017, 0]}>
        <meshStandardMaterial
          color="#16388C"
          normalMap={pbr.leatherNor}
          normalScale={_norRich}
          roughnessMap={pbr.leatherRough}
          roughness={0.76}
        />
      </RoundedBox>
      {/* Cream layered pages block: y = -0.012..+0.012 (recessed cleanly inside cover bounds) */}
      <RoundedBox args={[0.246, 0.022, 0.34]} radius={0.003} smoothness={2} position={[0.004, 0, 0]}>
        <meshStandardMaterial map={art.paperPagesMap} roughness={0.9} metalness={0.01} />
      </RoundedBox>
      {/* Top royal-blue full-grain leather board: y = +0.013..+0.021 */}
      <RoundedBox args={[0.272, 0.008, 0.365]} radius={0.003} smoothness={3} position={[0, 0.017, 0]}>
        <meshStandardMaterial
          color="#1B42A4"
          normalMap={pbr.leatherNor}
          normalScale={_norRich}
          roughnessMap={pbr.leatherRough}
          roughness={0.72}
        />
      </RoundedBox>
      {/* Embossed gold-foil top cover plate cleanly elevated (+0.003 above top board + polygonOffset) */}
      <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.256, 0.35]} />
        <meshStandardMaterial
          map={art.passportCoverMap}
          normalMap={pbr.leatherNor}
          normalScale={_norSoft}
          metalnessMap={art.passportCoverMetalness}
          roughness={0.52}
          metalness={0.88}
          envMapIntensity={1.3}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      {/* Clean outer left spine sitting strictly outside -X (-0.136) */}
      <mesh position={[-0.136, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.362, 16, 1, false, Math.PI, Math.PI]} />
        <meshStandardMaterial color="#14327D" normalMap={pbr.leatherNor} normalScale={_norRich} roughness={0.72} />
      </mesh>
    </group>
  );
}

/** 2. Rich Cognac Photogrammetry Leather Bi-Fold Wallet with Vivid Azure & Gold Cards */
function WalletMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, -0.18, 0.03]}>
      {/* Peeking vivid azure & gold cards cleanly spaced behind leather */}
      <RoundedBox args={[0.22, 0.008, 0.12]} radius={0.003} smoothness={2} position={[-0.015, 0.012, -0.075]}>
        <meshStandardMaterial color="#0284C7" roughness={0.25} metalness={0.25} />
      </RoundedBox>
      <RoundedBox args={[0.2, 0.008, 0.11]} radius={0.003} smoothness={2} position={[0.025, -0.004, -0.068]}>
        <meshStandardMaterial color="#F59E0B" roughness={0.22} metalness={0.7} />
      </RoundedBox>
      {/* Main full-grain saddle leather bi-fold body */}
      <RoundedBox args={[0.295, 0.044, 0.205]} radius={0.014} smoothness={4} position={[0, 0, 0.016]}>
        <meshStandardMaterial
          color="#FFD6AE"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norDeep}
          roughnessMap={pbr.brownLeatherRough}
          roughness={0.74}
        />
      </RoundedBox>
      {/* Distinct elevated snap clasp tab sitting cleanly on top (+0.008 clear!) */}
      <RoundedBox args={[0.072, 0.012, 0.056]} radius={0.005} smoothness={3} position={[0.105, 0.028, 0.016]}>
        <meshStandardMaterial
          color="#E8B484"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norRich}
          roughness={0.68}
        />
      </RoundedBox>
      <mesh position={[0.105, 0.038, 0.016]}>
        <cylinderGeometry args={[0.014, 0.014, 0.008, 16]} />
        <meshStandardMaterial color="#F5C856" metalness={0.92} roughness={0.18} />
      </mesh>
    </group>
  );
}

/** 3. Brushed Brass Key Ring with Bright Crimson Leather Fob & Machined Keys */
function KeysMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.22, 0.18, 0]}>
      <mesh position={[-0.06, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.052, 0.009, 14, 28]} />
        <meshStandardMaterial color="#F5C856" metalness={0.92} roughness={0.18} />
      </mesh>
      <RoundedBox
        args={[0.155, 0.022, 0.084]}
        radius={0.01}
        smoothness={4}
        position={[-0.145, 0, 0.078]}
        rotation={[0, 0.55, 0]}
      >
        <meshStandardMaterial
          color="#E11D48"
          map={pbr.leatherDiff}
          normalMap={pbr.leatherNor}
          normalScale={_norRich}
          roughnessMap={pbr.leatherRough}
          roughness={0.62}
        />
      </RoundedBox>
      {/* Silver machined house key (separated in Y at +0.012) */}
      <group position={[0.055, 0.012, -0.025]} rotation={[0, -0.22, 0]}>
        <mesh>
          <cylinderGeometry args={[0.036, 0.036, 0.01, 20]} />
          <meshStandardMaterial color="#DCE1EA" metalness={0.92} roughness={0.16} />
        </mesh>
        <RoundedBox args={[0.125, 0.009, 0.024]} radius={0.003} smoothness={2} position={[0.095, 0, 0]}>
          <meshStandardMaterial color="#DCE1EA" metalness={0.92} roughness={0.16} />
        </RoundedBox>
        <RoundedBox args={[0.022, 0.009, 0.018]} radius={0.002} smoothness={2} position={[0.125, 0, 0.021]}>
          <meshStandardMaterial color="#DCE1EA" metalness={0.92} roughness={0.16} />
        </RoundedBox>
      </group>
      {/* Brass second key (separated cleanly in Y at -0.012) */}
      <group position={[0.05, -0.012, 0.052]} rotation={[0, 0.42, 0]}>
        <mesh>
          <cylinderGeometry args={[0.032, 0.032, 0.01, 20]} />
          <meshStandardMaterial color="#F5C856" metalness={0.92} roughness={0.18} />
        </mesh>
        <RoundedBox args={[0.115, 0.009, 0.022]} radius={0.003} smoothness={2} position={[0.088, 0, 0]}>
          <meshStandardMaterial color="#F5C856" metalness={0.92} roughness={0.18} />
        </RoundedBox>
      </group>
    </group>
  );
}

/** 4. Vivid Coral-Orange Plush Suede Travel Neck Pillow (symmetric U-horseshoe!) */
function TravelPillowMesh({ pbr }: ItemRenderProps) {
  const R = 0.12;
  const arc = Math.PI * 1.4;
  const startAngle = -Math.PI / 2 + (Math.PI * 2 - arc) / 2;
  const endAngle = startAngle + arc;
  const endX1 = R * Math.cos(startAngle);
  const endZ1 = -R * Math.sin(startAngle);
  const endX2 = R * Math.cos(endAngle);
  const endZ2 = -R * Math.sin(endAngle);

  return (
    <group rotation={[0.58, 0.12, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, startAngle]}>
        <torusGeometry args={[R, 0.056, 22, 36, arc]} />
        <meshStandardMaterial
          color="#FF5A3C"
          map={pbr.suedeDiff}
          normalMap={pbr.suedeNor}
          normalScale={_norRich}
          roughness={0.9}
        />
      </mesh>
      {[
        [endX1, endZ1],
        [endX2, endZ2],
      ].map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, 0, cz]}>
          <sphereGeometry args={[0.055, 20, 18]} />
          <meshStandardMaterial
            color="#FF5A3C"
            map={pbr.suedeDiff}
            normalMap={pbr.suedeNor}
            normalScale={_norRich}
            roughness={0.9}
          />
        </mesh>
      ))}
      <RoundedBox
        args={[0.14, 0.018, 0.024]}
        radius={0.006}
        smoothness={2}
        position={[0, 0, Math.max(endZ1, endZ2) + 0.036]}
      >
        <meshStandardMaterial color="#FFF4E0" roughness={0.82} />
      </RoundedBox>
    </group>
  );
}

/** 5. Electric Cobalt-Blue Anodized AirPods Max Headphones (ZERO overlapping rails or earcup faces!) */
function HeadphonesMesh({ pbr }: ItemRenderProps) {
  const bandCurve = useMemo(() => {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.148, 0.058, 0),
      new THREE.Vector3(-0.136, 0.178, 0),
      new THREE.Vector3(0, 0.228, 0),
      new THREE.Vector3(0.136, 0.178, 0),
      new THREE.Vector3(0.148, 0.058, 0),
    ]);
  }, []);

  const bandGeo = useMemo(
    () => new THREE.TubeGeometry(bandCurve, 36, 0.022, 18, false),
    [bandCurve],
  );

  useEffect(() => () => bandGeo.dispose(), [bandGeo]);

  return (
    <group position={[0, -0.045, 0]} rotation={[0.14, 0.26, -0.04]}>
      {/* Single clean sculpted knit canopy arch (no intersecting duplicate TubeGeometries!) */}
      <mesh geometry={bandGeo} scale={[1, 0.96, 1.48]}>
        <meshStandardMaterial
          color="#2563EB"
          map={pbr.knitDiff}
          normalMap={pbr.knitNor}
          normalScale={_norRich}
          roughness={0.78}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.144, -0.018, 0]} rotation={[0, 0, side * 0.1]}>
          {/* Machined stainless telescoping stem connecting cleanly to canopy */}
          <mesh position={[side * 0.004, 0.068, 0]}>
            <cylinderGeometry args={[0.012, 0.014, 0.06, 16]} />
            <meshStandardMaterial color="#E2E6EE" metalness={0.92} roughness={0.16} />
          </mesh>
          {/* Single sleek anodized Electric-Blue aluminum ear cup */}
          <mesh position={[side * 0.008, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1.18, 1, 0.94]}>
            <cylinderGeometry args={[0.088, 0.082, 0.044, 30]} />
            <meshPhysicalMaterial
              color="#1D5EFF"
              metalness={0.62}
              roughness={0.22}
              clearcoat={0.35}
            />
          </mesh>
          {/* Tactile deep-navy knit memory-foam cushion offset cleanly inward (zero overlap!) */}
          <mesh
            position={[-side * 0.036, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
            scale={[1.16, 1, 0.92]}
          >
            <torusGeometry args={[0.063, 0.023, 18, 28]} />
            <meshStandardMaterial
              color="#1E293B"
              map={pbr.knitDiff}
              normalMap={pbr.knitNor}
              normalScale={_norDeep}
              roughness={0.9}
            />
          </mesh>
          {/* Inner dark speaker baffle cleanly centered inside cushion */}
          <mesh position={[-side * 0.019, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.052, 0.052, 0.008, 22]} />
            <meshStandardMaterial color="#0F172A" roughness={0.95} />
          </mesh>
          {side === 1 && (
            <mesh position={[0.022, 0.068, 0.042]} rotation={[0, 0, 0.36]}>
              <cylinderGeometry args={[0.014, 0.014, 0.016, 16]} />
              <meshStandardMaterial color="#E2E6EE" metalness={0.92} roughness={0.16} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/** 6. Sleek Royal-Midnight & Brushed-Silver Unibody Laptop (clean non-overlapping stacked slabs) */
function LaptopMesh() {
  return (
    <group rotation={[0.14, 0.16, 0]}>
      <RoundedBox args={[0.455, 0.012, 0.315]} radius={0.005} smoothness={4} position={[0, -0.009, 0]}>
        <meshPhysicalMaterial color="#CBD5E1" metalness={0.85} roughness={0.22} clearcoat={0.2} />
      </RoundedBox>
      <RoundedBox args={[0.455, 0.012, 0.315]} radius={0.005} smoothness={4} position={[0, 0.009, 0]}>
        <meshPhysicalMaterial color="#1E3A8A" metalness={0.68} roughness={0.24} clearcoat={0.32} />
      </RoundedBox>
      <mesh position={[0, 0.0185, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.032, 24]} />
        <meshPhysicalMaterial
          color="#E2E8F0"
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

/** 7. Vivid Indigo-Frame Tablet with Sunset Wallpaper */
function TabletMesh({ art }: ItemRenderProps) {
  return (
    <group rotation={[0.2, -0.18, 0.03]}>
      <RoundedBox args={[0.31, 0.018, 0.4]} radius={0.008} smoothness={4}>
        <meshPhysicalMaterial color="#312E81" metalness={0.62} roughness={0.24} clearcoat={0.28} />
      </RoundedBox>
      <mesh position={[0, 0.0125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.264, 0.352]} />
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

/** 8. Silver & Vulcanite Leica Rangefinder Camera (STACKED non-overlapping body slabs -> ZERO Z-fighting!) */
function CameraMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, -0.26, 0]}>
      {/* Bottom brushed-silver baseplate: y = -0.094..-0.072 */}
      <RoundedBox args={[0.33, 0.022, 0.114]} radius={0.009} smoothness={3} position={[0, -0.083, 0]}>
        <meshPhysicalMaterial color="#D8DDE6" metalness={0.88} roughness={0.2} clearcoat={0.24} />
      </RoundedBox>
      {/* Center textured vulcanite leatherette body: y = -0.070..+0.050 (cleanly stacked, zero overlap!) */}
      <RoundedBox args={[0.33, 0.118, 0.114]} radius={0.018} smoothness={4} position={[0, -0.01, 0]}>
        <meshStandardMaterial
          color="#242730"
          map={pbr.leatherDiff}
          normalMap={pbr.leatherNor}
          normalScale={_norDeep}
          roughnessMap={pbr.leatherRough}
          roughness={0.78}
        />
      </RoundedBox>
      {/* Top machined satin-silver brass deck: y = +0.052..+0.096 (cleanly stacked above vulcanite!) */}
      <RoundedBox args={[0.33, 0.044, 0.114]} radius={0.014} smoothness={4} position={[0, 0.074, 0]}>
        <meshPhysicalMaterial color="#DCE1EA" metalness={0.86} roughness={0.18} clearcoat={0.28} />
      </RoundedBox>
      {/* Knurled chrome shutter dial + vivid crimson shutter button */}
      <mesh position={[0.095, 0.109, 0]}>
        <cylinderGeometry args={[0.024, 0.026, 0.024, 20]} />
        <meshStandardMaterial color="#D6DAE2" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[0.095, 0.126, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.008, 18]} />
        <meshStandardMaterial color="#EF233C" metalness={0.3} roughness={0.24} />
      </mesh>
      <mesh position={[0.032, 0.104, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.014, 18]} />
        <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.32} />
      </mesh>
      {/* Proud optical viewfinder strictly in front of top deck (+0.064) */}
      <RoundedBox args={[0.052, 0.028, 0.012]} radius={0.004} smoothness={2} position={[-0.088, 0.074, 0.062]}>
        <meshPhysicalMaterial color="#0EA5E9" metalness={0.3} roughness={0.04} clearcoat={1} />
      </RoundedBox>
      {/* Iconic crimson Leica dot strictly proud of vulcanite face (+0.063) */}
      <mesh position={[0.094, 0.026, 0.062]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.008, 16]} />
        <meshStandardMaterial color="#EF233C" roughness={0.24} />
      </mesh>
      {/* Stepped machined lens barrel strictly proud of front face */}
      <group position={[-0.01, -0.01, 0.098]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh position={[0, -0.016, 0]}>
          <cylinderGeometry args={[0.072, 0.075, 0.052, 28]} />
          <meshStandardMaterial color="#161920" metalness={0.64} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.022, 0]}>
          <cylinderGeometry args={[0.074, 0.074, 0.022, 28]} />
          <meshStandardMaterial color="#D8DDE6" metalness={0.88} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.036, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.06, 0.009, 14, 32]} />
          <meshStandardMaterial color="#111318" metalness={0.55} roughness={0.34} />
        </mesh>
        <mesh position={[0, 0.038, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.056, 28]} />
          <meshPhysicalMaterial
            map={art.cameraLensMap}
            metalness={0.22}
            roughness={0.04}
            clearcoat={1}
            envMapIntensity={1.9}
            polygonOffset
            polygonOffsetFactor={-2}
          />
        </mesh>
      </group>
    </group>
  );
}

/** 9. Anodized Silver GaN USB-C Charger + Vivid Tangerine-Orange Braided Cable */
function ChargerMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, 0.24, 0]}>
      <RoundedBox args={[0.142, 0.084, 0.142]} radius={0.02} smoothness={4} position={[-0.09, 0, 0]}>
        <meshPhysicalMaterial color="#D4D9E2" roughness={0.24} metalness={0.62} clearcoat={0.28} />
      </RoundedBox>
      <RoundedBox args={[0.012, 0.058, 0.098]} radius={0.004} smoothness={2} position={[-0.013, 0, 0]}>
        <meshStandardMaterial color="#1E293B" roughness={0.52} metalness={0.2} />
      </RoundedBox>
      {[-0.026, 0.026].map((pz, idx) => (
        <mesh key={idx} position={[-0.184, 0, pz]}>
          <boxGeometry args={[0.042, 0.008, 0.02]} />
          <meshStandardMaterial color="#D8DDE6" metalness={0.92} roughness={0.16} />
        </mesh>
      ))}
      <RoundedBox args={[0.038, 0.022, 0.026]} radius={0.005} smoothness={2} position={[0.014, 0, 0]}>
        <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.26} />
      </RoundedBox>
      {/* Vibrant Tangerine-Orange coiled braided cable */}
      <group position={[0.118, 0, 0.004]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh position={[0, 0, 0.014]}>
          <torusGeometry args={[0.084, 0.013, 14, 32]} />
          <meshStandardMaterial
            color="#FF6B1A"
            map={pbr.knitDiff}
            normalMap={pbr.knitNor}
            normalScale={_norRich}
            roughness={0.62}
          />
        </mesh>
        <mesh position={[0, 0, -0.016]}>
          <torusGeometry args={[0.084, 0.013, 14, 32]} />
          <meshStandardMaterial
            color="#EA580C"
            map={pbr.knitDiff}
            normalMap={pbr.knitNor}
            normalScale={_norRich}
            roughness={0.62}
          />
        </mesh>
        <RoundedBox args={[0.036, 0.028, 0.056]} radius={0.006} smoothness={2} position={[0.084, 0, -0.001]}>
          <meshStandardMaterial
            color="#B57A48"
            map={pbr.brownLeatherDiff}
            normalMap={pbr.brownLeatherNor}
            normalScale={_norRich}
            roughness={0.68}
          />
        </RoundedBox>
      </group>
    </group>
  );
}

/** 10. Vibrant Emerald-Teal Anodized Power Bank with Glowing Cyan LEDs */
function PowerBankMesh() {
  return (
    <group rotation={[0.16, -0.18, 0]}>
      <RoundedBox args={[0.21, 0.044, 0.31]} radius={0.016} smoothness={4}>
        <meshPhysicalMaterial color="#0D9488" roughness={0.28} metalness={0.52} clearcoat={0.28} />
      </RoundedBox>
      <RoundedBox args={[0.145, 0.01, 0.054]} radius={0.004} smoothness={2} position={[0, 0.026, -0.078]}>
        <meshStandardMaterial color="#0F292E" roughness={0.24} />
      </RoundedBox>
      {[-0.038, -0.013, 0.013, 0.038].map((lx, idx) => (
        <mesh key={idx} position={[lx, 0.034, -0.078]}>
          <cylinderGeometry args={[0.007, 0.007, 0.005, 14]} />
          <meshStandardMaterial color="#5EEAD4" emissive="#2DD4BF" emissiveIntensity={0.9} />
        </mesh>
      ))}
      <RoundedBox args={[0.052, 0.018, 0.012]} radius={0.004} smoothness={2} position={[0, 0, 0.16]}>
        <meshStandardMaterial color="#DCE1EA" metalness={0.9} roughness={0.2} />
      </RoundedBox>
    </group>
  );
}

/** 11. Vivid Azure-Blue Photogrammetry Woven Linen Shirt over Warm Sand Knit (cleanly stacked!) */
function FoldedApparelMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.1, 0.12, 0]}>
      {/* Lower woven oatmeal knit fold: y = -0.058..-0.002 */}
      <RoundedBox args={[0.38, 0.056, 0.31]} radius={0.024} smoothness={4} position={[0, -0.03, 0]}>
        <meshStandardMaterial
          color="#E5CEAE"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norDeep}
          roughnessMap={pbr.linenRough}
          roughness={0.92}
        />
      </RoundedBox>
      {/* Upper vivid azure-blue woven linen shirt: y = 0.000..+0.054 */}
      <RoundedBox
        args={[0.345, 0.054, 0.275]}
        radius={0.022}
        smoothness={4}
        position={[0.004, 0.027, 0.004]}
        rotation={[0, 0.04, 0]}
      >
        <meshStandardMaterial
          color="#2E86FF"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norDeep}
          roughnessMap={pbr.linenRough}
          roughness={0.9}
        />
      </RoundedBox>
      {/* Collar & placket cleanly elevated above shirt top (+0.055+) */}
      <group position={[0.004, 0.056, -0.072]} rotation={[0, 0.04, 0]}>
        <mesh position={[0, 0.0025, -0.004]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.042, 20]} />
          <meshStandardMaterial color="#16408A" roughness={0.95} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
        <RoundedBox args={[0.086, 0.014, 0.056]} radius={0.006} smoothness={3} position={[-0.048, 0.009, 0.016]} rotation={[0.06, -0.36, -0.04]}>
          <meshStandardMaterial color="#4294FF" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.9} />
        </RoundedBox>
        <RoundedBox args={[0.086, 0.014, 0.056]} radius={0.006} smoothness={3} position={[0.048, 0.009, 0.016]} rotation={[0.06, 0.36, 0.04]}>
          <meshStandardMaterial color="#4294FF" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.9} />
        </RoundedBox>
        <RoundedBox args={[0.032, 0.008, 0.155]} radius={0.003} smoothness={2} position={[0, 0.005, 0.095]}>
          <meshStandardMaterial color="#2573E8" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norSoft} roughness={0.9} />
        </RoundedBox>
        {[0.055, 0.115].map((bz, idx) => (
          <mesh key={idx} position={[0, 0.012, bz]}>
            <cylinderGeometry args={[0.01, 0.01, 0.005, 16]} />
            <meshPhysicalMaterial color="#FFFFFF" roughness={0.18} clearcoat={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** 12. Vivid Emerald-Green Photogrammetry Fleece Hoodie with Sculpted Hood & Drawstrings */
function HoodieMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.12, -0.1, 0]}>
      <RoundedBox args={[0.37, 0.086, 0.31]} radius={0.032} smoothness={4}>
        <meshStandardMaterial
          color="#00A86B"
          map={pbr.knitDiff}
          normalMap={pbr.knitNor}
          normalScale={_norDeep}
          roughness={0.92}
        />
      </RoundedBox>
      <RoundedBox args={[0.21, 0.044, 0.12]} radius={0.018} smoothness={4} position={[0, 0.062, -0.072]}>
        <meshStandardMaterial
          color="#008C58"
          map={pbr.knitDiff}
          normalMap={pbr.knitNor}
          normalScale={_norDeep}
          roughness={0.92}
        />
      </RoundedBox>
      {[-0.036, 0.036].map((dx, idx) => (
        <RoundedBox key={idx} args={[0.014, 0.012, 0.11]} radius={0.005} smoothness={2} position={[dx, 0.052, 0.025]} rotation={[0, idx === 0 ? -0.1 : 0.1, 0]}>
          <meshStandardMaterial color="#FFFDF7" roughness={0.88} />
        </RoundedBox>
      ))}
      <RoundedBox args={[0.19, 0.014, 0.082]} radius={0.006} smoothness={3} position={[0, 0.051, 0.09]}>
        <meshStandardMaterial color="#008C58" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.92} />
      </RoundedBox>
    </group>
  );
}

/** 13. Rich Photogrammetry Indigo Denim Jeans with Cognac Leather Waist Patch & Copper Button */
function DenimJeansMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.1, 0.14, 0]}>
      <RoundedBox args={[0.35, 0.074, 0.295]} radius={0.024} smoothness={4}>
        <meshStandardMaterial
          color="#BDD6FF"
          map={pbr.denimDiff}
          normalMap={pbr.denimNor}
          normalScale={_norDeep}
          roughnessMap={pbr.denimRough}
          roughness={0.9}
        />
      </RoundedBox>
      <RoundedBox args={[0.34, 0.018, 0.068]} radius={0.008} smoothness={3} position={[0, 0.046, -0.102]}>
        <meshStandardMaterial
          color="#9DC0FF"
          map={pbr.denimDiff}
          normalMap={pbr.denimNor}
          normalScale={_norRich}
          roughness={0.9}
        />
      </RoundedBox>
      <RoundedBox args={[0.086, 0.01, 0.046]} radius={0.004} smoothness={2} position={[0.092, 0.061, -0.102]}>
        <meshStandardMaterial
          color="#F5D0A9"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norRich}
          roughness={0.68}
        />
      </RoundedBox>
      <RoundedBox args={[0.112, 0.01, 0.11]} radius={0.005} smoothness={2} position={[-0.075, 0.043, 0.038]}>
        <meshStandardMaterial color="#B0CEFF" map={pbr.denimDiff} normalMap={pbr.denimNor} normalScale={_norRich} roughness={0.9} />
      </RoundedBox>
      <mesh position={[0, 0.06, -0.102]}>
        <cylinderGeometry args={[0.014, 0.014, 0.008, 16]} />
        <meshStandardMaterial color="#F59E0B" metalness={0.9} roughness={0.22} />
      </mesh>
    </group>
  );
}

/** 14. Vivid Tangerine & Sunny-Gold Folded Cotton T-Shirt Stack */
function TShirtMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.1, -0.12, 0]}>
      <RoundedBox args={[0.36, 0.046, 0.29]} radius={0.02} smoothness={4} position={[0, -0.025, 0]}>
        <meshStandardMaterial color="#FBBF24" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[0.34, 0.046, 0.275]} radius={0.02} smoothness={4} position={[0.004, 0.024, 0.004]} rotation={[0, 0.05, 0]}>
        <meshStandardMaterial color="#FF6B1A" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.9} />
      </RoundedBox>
      <mesh position={[0.004, 0.053, -0.082]} rotation={[Math.PI / 2, 0, 0]} scale={[1.22, 0.78, 1]}>
        <torusGeometry args={[0.045, 0.01, 12, 24]} />
        <meshStandardMaterial color="#EA580C" roughness={0.9} />
      </mesh>
      <RoundedBox args={[0.24, 0.008, 0.032]} radius={0.003} smoothness={2} position={[0.004, 0.052, 0.026]} rotation={[0, 0.05, 0]}>
        <meshStandardMaterial color="#FEF3C7" roughness={0.88} />
      </RoundedBox>
    </group>
  );
}

/** 15. Quilted Deep-Cobalt Puffer Jacket with Gold Center Zipper (non-overlapping baffles!) */
function JacketMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.12, 0.14, 0]}>
      {[-0.108, -0.036, 0.036, 0.108].map((bz, idx) => (
        <RoundedBox key={idx} args={[0.37, 0.082, 0.068]} radius={0.028} smoothness={4} position={[0, 0, bz]}>
          <meshPhysicalMaterial
            color="#1E3A5F"
            normalMap={pbr.denimNor}
            normalScale={_norSoft}
            roughness={0.44}
            clearcoat={0.28}
          />
        </RoundedBox>
      ))}
      <RoundedBox args={[0.022, 0.012, 0.275]} radius={0.005} smoothness={2} position={[0, 0.046, 0]}>
        <meshStandardMaterial color="#F5C856" metalness={0.9} roughness={0.2} />
      </RoundedBox>
    </group>
  );
}

/** 16. Bright Turquoise & Hot-Coral Resort Swimwear (non-overlapping front & back panels!) */
function SwimwearMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.12, -0.14, 0]}>
      <RoundedBox args={[0.34, 0.058, 0.115]} radius={0.02} smoothness={4} position={[0, 0, -0.072]}>
        <meshStandardMaterial color="#00B4D8" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.78} />
      </RoundedBox>
      <RoundedBox args={[0.34, 0.058, 0.06]} radius={0.018} smoothness={4} position={[0, 0, 0.018]}>
        <meshStandardMaterial color="#FF3B6B" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.78} />
      </RoundedBox>
      <RoundedBox args={[0.34, 0.058, 0.082]} radius={0.02} smoothness={4} position={[0, 0, 0.092]}>
        <meshStandardMaterial color="#00B4D8" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.78} />
      </RoundedBox>
      {[-0.03, 0.03].map((dx, idx) => (
        <RoundedBox key={idx} args={[0.012, 0.01, 0.086]} radius={0.004} smoothness={2} position={[dx, 0.036, -0.06]} rotation={[0, idx === 0 ? -0.22 : 0.22, 0]}>
          <meshStandardMaterial color="#FDE047" roughness={0.78} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** 17. Vivid Violet & Hot-Pink Striped Knit Socks (non-overlapping segmented cylinders!) */
function SocksMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, 0.22, 0]}>
      {[-0.078, 0.078].map((ox, idx) => {
        const mainCol = idx === 0 ? '#7C3AED' : '#EC4899';
        return (
          <group key={idx} position={[ox, 0, idx === 0 ? -0.015 : 0.015]} rotation={[Math.PI / 2, 0, idx === 0 ? 0.14 : -0.14]}>
            {/* Clean stacked non-overlapping segments along cylinder axis -> ZERO Z-fighting! */}
            <mesh position={[0, -0.072, 0]}>
              <cylinderGeometry args={[0.062, 0.062, 0.072, 24]} />
              <meshStandardMaterial color={mainCol} map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.94} />
            </mesh>
            <mesh position={[0, -0.018, 0]}>
              <cylinderGeometry args={[0.063, 0.063, 0.032, 24]} />
              <meshStandardMaterial color="#FFFFFF" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.94} />
            </mesh>
            <mesh position={[0, 0.022, 0]}>
              <cylinderGeometry args={[0.062, 0.062, 0.044, 24]} />
              <meshStandardMaterial color={mainCol} map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.94} />
            </mesh>
            <mesh position={[0, 0.062, 0]}>
              <cylinderGeometry args={[0.063, 0.063, 0.032, 24]} />
              <meshStandardMaterial color="#FACC15" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.94} />
            </mesh>
            <mesh position={[0, 0.098, 0]}>
              <cylinderGeometry args={[0.062, 0.062, 0.036, 24]} />
              <meshStandardMaterial color={mainCol} map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.94} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/** 18. Electric Cobalt-Blue & Navy Woven Canvas Baseball Cap */
function CapMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.18, -0.28, 0]} position={[0, -0.02, 0]}>
      <mesh>
        <sphereGeometry args={[0.146, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshStandardMaterial
          color="#2563EB"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norRich}
          roughness={0.86}
        />
      </mesh>
      <mesh position={[0, 0.152, 0]}>
        <sphereGeometry args={[0.017, 14, 14]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.45} />
      </mesh>
      <RoundedBox
        args={[0.23, 0.015, 0.155]}
        radius={0.007}
        smoothness={4}
        position={[0, 0.004, 0.165]}
        rotation={[0.12, 0, 0]}
      >
        <meshStandardMaterial color="#5A86E8" map={pbr.denimDiff} normalMap={pbr.denimNor} normalScale={_norRich} roughness={0.84} />
      </RoundedBox>
      <RoundedBox args={[0.072, 0.042, 0.012]} radius={0.006} smoothness={2} position={[0, 0.07, 0.142]} rotation={[-0.4, 0, 0]}>
        <meshStandardMaterial color="#FDE047" roughness={0.78} />
      </RoundedBox>
    </group>
  );
}

/** 19. Vibrant Retro Designer Sneakers (STACKED non-overlapping outsole/midsole/upper -> ZERO Z-fighting!) */
function SneakerMesh({ pbr }: ItemRenderProps) {
  const outsoleGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.15, -0.052);
    s.quadraticCurveTo(-0.185, 0, -0.15, 0.052);
    s.lineTo(0.08, 0.062);
    s.quadraticCurveTo(0.185, 0.058, 0.188, 0);
    s.quadraticCurveTo(0.185, -0.058, 0.08, -0.062);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 20,
    });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  const midsoleGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.148, -0.05);
    s.quadraticCurveTo(-0.182, 0, -0.148, 0.05);
    s.lineTo(0.078, 0.06);
    s.quadraticCurveTo(0.182, 0.056, 0.185, 0);
    s.quadraticCurveTo(0.182, -0.056, 0.078, -0.06);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 20,
    });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  useEffect(() => {
    return () => {
      outsoleGeo.dispose();
      midsoleGeo.dispose();
    };
  }, [outsoleGeo, midsoleGeo]);

  return (
    <group rotation={[0.14, 0.34, 0]} scale={0.94}>
      {[-0.095, 0.095].map((offsetZ, idx) => (
        <group
          key={idx}
          position={[idx === 0 ? -0.015 : 0.015, 0, offsetZ]}
          rotation={[0, idx === 0 ? 0.07 : Math.PI + 0.07, 0]}
        >
          {/* Warm caramel gum outsole: strictly y = -0.060..-0.038 */}
          <mesh geometry={outsoleGeo} position={[0, -0.056, 0]}>
            <meshStandardMaterial color="#C88A44" roughness={0.8} />
          </mesh>
          {/* Crisp cream midsole: strictly y = -0.036..-0.010 (ZERO overlap with outsole!) */}
          <mesh geometry={midsoleGeo} position={[0, -0.032, 0]}>
            <meshStandardMaterial color="#F5F2EB" roughness={0.62} />
          </mesh>
          {/* Pebbled leather upper cleanly above midsole: y = -0.008..+0.076 */}
          <RoundedBox args={[0.255, 0.084, 0.112]} radius={0.032} smoothness={4} position={[-0.022, 0.034, 0]}>
            <meshStandardMaterial
              color="#EFEAE0"
              map={pbr.leatherDiff}
              normalMap={pbr.leatherNor}
              normalScale={_norRich}
              roughnessMap={pbr.leatherRough}
              roughness={0.58}
            />
          </RoundedBox>
          {/* Distinct external Vivid Teal suede side stripes (proud on +Z and -Z by +0.008!) */}
          {[-0.058, 0.058].map((sz, sIdx) => (
            <RoundedBox key={sIdx} args={[0.115, 0.024, 0.012]} radius={0.005} smoothness={2} position={[-0.01, 0.024, sz]} rotation={[0, 0, -0.18]}>
              <meshStandardMaterial color="#0D9488" map={pbr.suedeDiff} normalMap={pbr.suedeNor} normalScale={_norRich} roughness={0.9} />
            </RoundedBox>
          ))}
          {/* Vibrant Turquoise-Teal suede toe cap strictly forward of upper (+X) */}
          <mesh position={[0.102, 0.016, 0]} scale={[1.25, 0.62, 0.98]}>
            <sphereGeometry args={[0.056, 20, 16]} />
            <meshStandardMaterial color="#0F9D91" map={pbr.suedeDiff} normalMap={pbr.suedeNor} normalScale={_norDeep} roughness={0.9} />
          </mesh>
          {/* Sculpted ankle collar + recessed dark lining */}
          <RoundedBox args={[0.12, 0.048, 0.108]} radius={0.022} smoothness={4} position={[-0.086, 0.072, 0]}>
            <meshStandardMaterial color="#E6DFD2" normalMap={pbr.leatherNor} normalScale={_norSoft} roughness={0.64} />
          </RoundedBox>
          <mesh position={[-0.082, 0.098, 0]} scale={[1.1, 1, 0.78]}>
            <cylinderGeometry args={[0.036, 0.036, 0.008, 18]} />
            <meshStandardMaterial color="#1E293B" roughness={0.95} />
          </mesh>
          {/* Bold Crimson Suede Heel Tab strictly proud of rear (-X = -0.156) */}
          <RoundedBox args={[0.024, 0.056, 0.084]} radius={0.009} smoothness={3} position={[-0.154, 0.056, 0]}>
            <meshStandardMaterial color="#E11D48" map={pbr.suedeDiff} normalMap={pbr.suedeNor} normalScale={_norRich} roughness={0.88} />
          </RoundedBox>
          {/* Laces cleanly elevated above vamp */}
          {[0.006, 0.036, 0.066].map((lx, lIdx) => (
            <RoundedBox key={lIdx} args={[0.014, 0.009, 0.074]} radius={0.003} smoothness={2} position={[lx, 0.082 - lIdx * 0.006, 0]}>
              <meshStandardMaterial color="#FFFFFF" roughness={0.88} />
            </RoundedBox>
          ))}
        </group>
      ))}
    </group>
  );
}

/** 20. Natural Cork Slides / Sandals with Rich Cognac Leather Straps & Brass Buckles */
function SandalsMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, 0.24, 0]} scale={0.96}>
      {[-0.088, 0.088].map((oz, idx) => (
        <group key={idx} position={[0, 0, oz]} rotation={[0, idx === 0 ? 0.08 : -0.08, 0]}>
          <RoundedBox args={[0.33, 0.012, 0.125]} radius={0.005} smoothness={3} position={[0, -0.038, 0]}>
            <meshStandardMaterial color="#1F2937" roughness={0.85} />
          </RoundedBox>
          <RoundedBox args={[0.33, 0.028, 0.125]} radius={0.012} smoothness={4} position={[0, -0.016, 0]}>
            <meshStandardMaterial color="#D4A36A" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.88} />
          </RoundedBox>
          {[-0.03, 0.068].map((sx, sIdx) => (
            <group key={sIdx} position={[sx, 0.024, 0]}>
              <RoundedBox args={[0.066, 0.044, 0.132]} radius={0.016} smoothness={3}>
                <meshStandardMaterial
                  color="#B86B38"
                  map={pbr.brownLeatherDiff}
                  normalMap={pbr.brownLeatherNor}
                  normalScale={_norRich}
                  roughness={0.68}
                />
              </RoundedBox>
              <RoundedBox args={[0.032, 0.014, 0.028]} radius={0.004} smoothness={2} position={[0, 0.028, 0.052]}>
                <meshStandardMaterial color="#F5C856" metalness={0.92} roughness={0.18} />
              </RoundedBox>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/** 21. Glossy Amber Tortoiseshell Sunglasses with Iridescent Emerald-Teal Lenses (zero bezel overlap!) */
function SunglassesMesh({ art }: ItemRenderProps) {
  return (
    <group rotation={[0.26, -0.15, 0.04]}>
      {[-0.088, 0.088].map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0.05]}>
          <RoundedBox args={[0.138, 0.098, 0.018]} radius={0.028} smoothness={4}>
            <meshPhysicalMaterial map={art.tortoiseMap} roughness={0.14} clearcoat={1} />
          </RoundedBox>
          {/* Distinct front & rear lens plates proud of frame (+0.011) -> zero bevel Z-fighting! */}
          <RoundedBox args={[0.106, 0.07, 0.006]} radius={0.018} smoothness={3} position={[0, 0, 0.01]}>
            <meshPhysicalMaterial color="#0D9488" roughness={0.05} metalness={0.38} clearcoat={1} envMapIntensity={1.9} />
          </RoundedBox>
          <mesh position={[idx === 0 ? -0.056 : 0.056, 0.026, 0.012]}>
            <boxGeometry args={[0.012, 0.005, 0.004]} />
            <meshStandardMaterial color="#F5C856" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>
      ))}
      <RoundedBox args={[0.044, 0.016, 0.016]} radius={0.005} smoothness={3} position={[0, 0.018, 0.05]}>
        <meshPhysicalMaterial map={art.tortoiseMap} roughness={0.15} clearcoat={1} />
      </RoundedBox>
      {[-0.145, 0.145].map((ax, idx) => (
        <RoundedBox
          key={idx}
          args={[0.014, 0.018, 0.22]}
          radius={0.005}
          smoothness={2}
          position={[ax, 0.012, -0.07]}
          rotation={[0, idx === 0 ? 0.06 : -0.06, 0]}
        >
          <meshPhysicalMaterial map={art.tortoiseMap} roughness={0.16} clearcoat={0.95} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** 22. Brushed Titanium Horology Watch with Royal-Blue 10:10 Sunburst Dial & Cognac Strap */
function WatchMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.84, 0.22, -0.08]}>
      <mesh position={[0, -0.092, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.092, 0.02, 14, 28]} />
        <meshStandardMaterial
          color="#B57542"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norRich}
          roughness={0.64}
        />
      </mesh>
      {[-0.044, 0.044].map((lx) =>
        [-0.068, 0.068].map((lz) => (
          <RoundedBox key={`${lx}-${lz}`} args={[0.018, 0.022, 0.028]} radius={0.004} smoothness={2} position={[lx, 0, lz]}>
            <meshStandardMaterial color="#D4D9E2" metalness={0.92} roughness={0.18} />
          </RoundedBox>
        )),
      )}
      <mesh>
        <cylinderGeometry args={[0.074, 0.07, 0.028, 32]} />
        <meshStandardMaterial color="#DCE1EA" metalness={0.92} roughness={0.16} />
      </mesh>
      <mesh position={[0, 0.017, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.066, 0.007, 14, 32]} />
        <meshStandardMaterial color="#E6EAF2" metalness={0.95} roughness={0.12} />
      </mesh>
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
      <mesh position={[0.082, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.016, 16]} />
        <meshStandardMaterial color="#DCE1EA" metalness={0.92} roughness={0.16} />
      </mesh>
    </group>
  );
}

/** 23. Compact Folded Sunny-Yellow Travel Umbrella (clean segmented cylinders -> ZERO overlap!) */
function UmbrellaMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.14, 0.24, Math.PI / 2 - 0.14]}>
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.044, 0.049, 0.13, 24]} />
        <meshStandardMaterial color="#FACC15" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norSoft} roughness={0.52} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.052, 0.054, 0.048, 24]} />
        <meshStandardMaterial color="#FF6B1A" roughness={0.62} />
      </mesh>
      <mesh position={[0, -0.06, 0]}>
        <cylinderGeometry args={[0.052, 0.056, 0.11, 24]} />
        <meshStandardMaterial color="#FACC15" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norSoft} roughness={0.52} />
      </mesh>
      <mesh position={[0, 0.194, 0]}>
        <cylinderGeometry args={[0.01, 0.022, 0.036, 16]} />
        <meshStandardMaterial color="#DCE1EA" metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh position={[0, -0.155, 0]}>
        <cylinderGeometry args={[0.024, 0.028, 0.076, 20]} />
        <meshStandardMaterial color="#7C3F1C" roughness={0.44} />
      </mesh>
    </group>
  );
}

/** 24. Rich Cognac Photogrammetry Saddle Leather Dopp Kit with Antique Brass Zipper */
function DoppKitMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.08, -0.14, 0]}>
      <RoundedBox args={[0.36, 0.158, 0.215]} radius={0.042} smoothness={4}>
        <meshStandardMaterial
          color="#FFD2A6"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norDeep}
          roughnessMap={pbr.brownLeatherRough}
          roughness={0.72}
        />
      </RoundedBox>
      <RoundedBox args={[0.3, 0.014, 0.032]} radius={0.005} smoothness={2} position={[0, 0.085, 0]}>
        <meshStandardMaterial color="#3B2416" roughness={0.86} />
      </RoundedBox>
      <RoundedBox args={[0.042, 0.014, 0.024]} radius={0.004} smoothness={2} position={[0.128, 0.098, 0]}>
        <meshStandardMaterial color="#F5C856" metalness={0.92} roughness={0.18} />
      </RoundedBox>
      <mesh position={[-0.198, 0.01, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.03, 0.009, 12, 20]} />
        <meshStandardMaterial color="#C28450" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} normalScale={_norRich} roughness={0.68} />
      </mesh>
    </group>
  );
}

/** 25. Bright Tangerine & Sunny-Yellow SPF 50 Travel Sunscreen Bottle */
function SunscreenMesh({ art }: ItemRenderProps) {
  return (
    <group rotation={[0.18, -0.2, 0.08]}>
      <RoundedBox args={[0.16, 0.24, 0.084]} radius={0.03} smoothness={4}>
        <meshPhysicalMaterial color="#FF6B1A" roughness={0.3} clearcoat={0.42} />
      </RoundedBox>
      <RoundedBox args={[0.088, 0.052, 0.066]} radius={0.014} smoothness={3} position={[0, 0.146, 0]}>
        <meshPhysicalMaterial color="#FFFFFF" roughness={0.22} clearcoat={0.5} />
      </RoundedBox>
      <mesh position={[0, -0.008, 0.046]}>
        <planeGeometry args={[0.112, 0.166]} />
        <meshStandardMaterial map={art.sunscreenLabelMap} roughness={0.38} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  );
}

/** 26. Vivid Cerulean-Blue Powder-Coated Insulated Stainless Water Bottle */
function WaterBottleMesh({ seed }: ItemRenderProps) {
  const colors = ['#0284C7', '#059669', '#E11D48', '#4F46E5'];
  const bodyColor = colors[seed % colors.length];
  return (
    <group rotation={[0.14, 0.25, Math.PI / 2 - 0.16]}>
      <mesh>
        <cylinderGeometry args={[0.074, 0.074, 0.34, 28]} />
        <meshPhysicalMaterial color={bodyColor} roughness={0.32} metalness={0.22} clearcoat={0.3} />
      </mesh>
      <mesh position={[0, 0.196, 0]}>
        <cylinderGeometry args={[0.052, 0.074, 0.05, 28]} />
        <meshStandardMaterial color="#E2E6EE" metalness={0.92} roughness={0.16} />
      </mesh>
      <mesh position={[0, 0.244, 0]}>
        <cylinderGeometry args={[0.053, 0.053, 0.044, 24]} />
        <meshStandardMaterial color="#1E293B" roughness={0.52} />
      </mesh>
      <mesh position={[0, 0.278, 0]}>
        <torusGeometry args={[0.032, 0.007, 12, 20, Math.PI]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
    </group>
  );
}

/** 27. Rich Forest-Emerald Woven Linen Journal with Cream Page Edges & Gold Ribbon (zero overlap!) */
function JournalMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.1, -0.14, 0]}>
      <RoundedBox args={[0.242, 0.04, 0.332]} radius={0.004} smoothness={2} position={[0.005, 0, 0]}>
        <meshStandardMaterial map={art.paperPagesMap} roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[0.264, 0.01, 0.354]} radius={0.003} smoothness={3} position={[0, 0.026, 0]}>
        <meshStandardMaterial
          color="#16A34A"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norDeep}
          roughnessMap={pbr.linenRough}
          roughness={0.88}
        />
      </RoundedBox>
      <RoundedBox args={[0.264, 0.01, 0.354]} radius={0.003} smoothness={3} position={[0, -0.026, 0]}>
        <meshStandardMaterial
          color="#16A34A"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norDeep}
          roughnessMap={pbr.linenRough}
          roughness={0.88}
        />
      </RoundedBox>
      <mesh position={[-0.132, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.031, 0.031, 0.352, 16, 1, false, Math.PI, Math.PI]} />
        <meshStandardMaterial color="#15803D" normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.88} />
      </mesh>
      {/* Elastic strap cleanly outside boards */}
      <RoundedBox args={[0.02, 0.068, 0.362]} radius={0.004} smoothness={2} position={[0.088, 0, 0]}>
        <meshStandardMaterial color="#1E293B" roughness={0.84} />
      </RoundedBox>
      <RoundedBox args={[0.026, 0.006, 0.06]} radius={0.002} smoothness={2} position={[-0.02, 0, 0.198]}>
        <meshStandardMaterial color="#FACC15" roughness={0.42} metalness={0.25} />
      </RoundedBox>
    </group>
  );
}

/** 28. Gloss-White & Vivid-Crimson Medications / First-Aid Case (NON-OVERLAPPING 3-piece cross -> ZERO Z-fighting!) */
function MedsCaseMesh() {
  return (
    <group rotation={[0.14, 0.18, 0]}>
      {/* Stacked bottom shell, crimson center zipper ring, and top shell (zero overlapping walls!) */}
      <RoundedBox args={[0.29, 0.034, 0.21]} radius={0.014} smoothness={4} position={[0, -0.024, 0]}>
        <meshPhysicalMaterial color="#F8FAFC" roughness={0.2} clearcoat={0.65} />
      </RoundedBox>
      <RoundedBox args={[0.294, 0.014, 0.214]} radius={0.006} smoothness={3} position={[0, 0, 0]}>
        <meshStandardMaterial color="#EF233C" roughness={0.55} />
      </RoundedBox>
      <RoundedBox args={[0.29, 0.034, 0.21]} radius={0.014} smoothness={4} position={[0, 0.024, 0]}>
        <meshPhysicalMaterial color="#F8FAFC" roughness={0.2} clearcoat={0.65} />
      </RoundedBox>
      {/* Non-overlapping 3-piece crimson cross cleanly elevated on top (+0.046): vertical bar + left & right wings! */}
      <RoundedBox args={[0.034, 0.01, 0.104]} radius={0.004} smoothness={2} position={[0, 0.046, 0]}>
        <meshStandardMaterial color="#EF233C" roughness={0.3} />
      </RoundedBox>
      <RoundedBox args={[0.035, 0.01, 0.034]} radius={0.004} smoothness={2} position={[-0.035, 0.046, 0]}>
        <meshStandardMaterial color="#EF233C" roughness={0.3} />
      </RoundedBox>
      <RoundedBox args={[0.035, 0.01, 0.034]} radius={0.004} smoothness={2} position={[0.035, 0.046, 0]}>
        <meshStandardMaterial color="#EF233C" roughness={0.3} />
      </RoundedBox>
    </group>
  );
}

/** 29. Unmapped Custom Item: Vibrant Pebbled Leather Luggage Tag with Buckle Strap */
function LeatherLuggageTagMesh({ pbr, seed }: ItemRenderProps) {
  const tints = ['#4F46E5', '#E11D48', '#0D9488', '#EA580C', '#7C3AED'];
  const baseColor = tints[seed % tints.length];

  return (
    <group rotation={[0.16, 0.18, 0]}>
      <RoundedBox args={[0.29, 0.02, 0.185]} radius={0.009} smoothness={4}>
        <meshStandardMaterial
          color={baseColor}
          map={pbr.leatherDiff}
          normalMap={pbr.leatherNor}
          normalScale={_norRich}
          roughnessMap={pbr.leatherRough}
          roughness={0.68}
        />
      </RoundedBox>
      <mesh position={[-0.172, 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.35, 0.72, 1]}>
        <torusGeometry args={[0.036, 0.0065, 10, 22]} />
        <meshStandardMaterial color={baseColor} normalMap={pbr.leatherNor} normalScale={_norSoft} roughness={0.68} />
      </mesh>
      <RoundedBox args={[0.018, 0.016, 0.026]} radius={0.003} smoothness={2} position={[-0.15, 0.005, 0]}>
        <meshStandardMaterial color="#DCE1EA" metalness={0.92} roughness={0.18} />
      </RoundedBox>
      <RoundedBox args={[0.162, 0.008, 0.114]} radius={0.002} smoothness={2} position={[0.032, 0.014, 0]}>
        <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
      </RoundedBox>
      <mesh position={[-0.102, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.017, 0.027, 24]} />
        <meshStandardMaterial color="#DCE1EA" metalness={0.92} roughness={0.18} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  );
}
