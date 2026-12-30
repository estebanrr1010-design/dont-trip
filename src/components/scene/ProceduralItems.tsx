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

const _norMetal = new THREE.Vector2(0.14, 0.14);
const _norSoft = new THREE.Vector2(0.55, 0.55);
const _norRich = new THREE.Vector2(0.92, 0.92);
const _norDeep = new THREE.Vector2(1.15, 1.15);
const _norCloth = new THREE.Vector2(0.7, 0.7);

interface ItemRenderProps {
  art: ItemArtworkTextures;
  pbr: ScannedPbrLibrary;
  seed: number;
}

/**
 * Helper: Creates a realistic lofted cosmetic squeeze-tube BufferGeometry transitioning
 * smoothly from a flat heat-sealed crimped top edge -> contoured elliptical squeeze body ->
 * rounded circular shoulder! Properly computes vertex normals and clean cylindrical UVs.
 */
function createSqueezeTubeGeometry(): THREE.BufferGeometry {
  const rings = 24;
  const segs = 32;
  const totalH = 0.245;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const v = r / rings; // 0 = bottom cap shoulder, 1 = flat crimped top tail
    const y = (v - 0.5) * totalH;

    // Cross-section radii: circular shoulder at bottom -> oval mid-body -> flat pinched crimp at top
    let rx: number;
    let rz: number;
    if (v < 0.14) {
      // Smooth curved shoulder dome into neck
      const t = v / 0.14;
      const ease = Math.sin((t * Math.PI) / 2);
      rx = 0.025 + ease * 0.033;
      rz = 0.025 + ease * 0.024;
    } else {
      const t = (v - 0.14) / 0.86;
      rx = 0.058 + t * 0.022; // Widens gently toward pinched tail (0.058 -> 0.080)
      rz = 0.049 * Math.pow(1 - t, 1.15) + 0.0045; // Pinches cleanly flat to 9mm crimp at top!
    }

    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      // Wind clockwise from back (-Z) -> left (-X) -> front (+Z) -> right (+X) -> back (-Z)
      // so u = 0.25..0.75 maps LEFT-TO-RIGHT across the +Z front face (zero mirrored text!)
      const theta = (0.5 - u) * Math.PI * 2 + Math.PI / 2;
      const cx = Math.cos(theta);
      const cz = Math.sin(theta);
      const x = cx * rx;
      const z = cz * rz;
      positions.push(x, y, z);
      // Map front half of tube cleanly across [0..1] label UVs
      uvs.push(u * 2 - 0.5, v);
    }
  }

  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * (segs + 1) + s;
      const b = a + 1;
      const c = (r + 1) * (segs + 1) + s;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper: Creates an ergonomic contoured memory-foam travel neck pillow (thicker side cheek
 * bolsters, slimmer flattened rear neck support, tapered front tips — NOT a uniform pool float!).
 */
function createContouredNeckPillowGeometry(): THREE.BufferGeometry {
  const pathSteps = 44;
  const radialSteps = 20;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const arcSpan = Math.PI * 1.44;
  const startAngle = -Math.PI / 2 + (Math.PI * 2 - arcSpan) / 2;

  for (let i = 0; i <= pathSteps; i++) {
    const t = i / pathSteps; // 0 = right front tip, 0.5 = back of neck, 1 = left front tip
    const angle = startAngle + t * arcSpan;
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);

    // Subtle horseshoe path (slightly deeper front-to-back than wide)
    const R = 0.125;
    const cx = cosA * R * 1.02;
    const cz = -sinA * R * 1.08;

    // Ergonomic thickness profile:
    // - Tips (t=0, t=1): smoothly tapered rounded caps
    // - Side cheek bolsters (t ≈ 0.25 & 0.75): tall supportive memory-foam lobes!
    // - Back of neck (t ≈ 0.5): slimmer & slightly flattened so head rests back comfortably!
    const endTaper = Math.sin(Math.min(1, Math.min(t, 1 - t) / 0.12) * (Math.PI / 2));
    const cheekBoost =
      Math.exp(-Math.pow((t - 0.26) / 0.16, 2)) + Math.exp(-Math.pow((t - 0.74) / 0.16, 2));
    const backSlim = 1 - 0.26 * Math.exp(-Math.pow((t - 0.5) / 0.18, 2));

    const radH = (0.042 + cheekBoost * 0.018) * backSlim * Math.max(0.08, endTaper);
    const radW = (0.046 + cheekBoost * 0.008) * backSlim * Math.max(0.08, endTaper);

    // Outward radial vector in XZ plane
    const nx = cosA;
    const nz = -sinA;

    for (let j = 0; j <= radialSteps; j++) {
      const v = j / radialSteps;
      const phi = v * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      // Gently flatten underside slightly (ergonomic shoulder seat)
      const yOffset = sinP < 0 ? sinP * radH * 0.82 : sinP * radH * 1.12;
      const rOffset = cosP * radW;

      positions.push(cx + nx * rOffset, yOffset, cz + nz * rOffset);
      uvs.push(t * 2.5, v);
    }
  }

  for (let i = 0; i < pathSteps; i++) {
    for (let j = 0; j < radialSteps; j++) {
      const a = i * (radialSteps + 1) + j;
      const b = a + 1;
      const c = (i + 1) * (radialSteps + 1) + j;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper: Creates an authentically curved duckbill baseball cap visor brim!
 */
function createCurvedCapBrimGeometry(): THREE.BufferGeometry {
  const segX = 20;
  const segZ = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const vz = iz / segZ; // 0 = crown attachment, 1 = front visor tip
    const z = 0.085 + vz * 0.145;
    // Parabolic front tip rounding
    const halfW = 0.132 * Math.sqrt(Math.max(0.02, 1 - Math.pow(vz * 0.92, 2.2)));

    for (let ix = 0; ix <= segX; ix++) {
      const ux = (ix / segX) * 2 - 1; // -1..+1
      const x = ux * halfW;
      // Classic authentic downward arch across the visor + slight downward forward tilt
      const archY = -0.028 * ux * ux * (0.4 + vz * 0.85) - vz * 0.016;
      positions.push(x, archY, z);
      uvs.push(ix / segX, vz);
    }
  }

  // Top & underside extruded 4.5mm thickness
  const halfVerts = (segZ + 1) * (segX + 1);
  const thick = 0.0055;
  for (let k = 0; k < halfVerts; k++) {
    positions.push(positions[k * 3], positions[k * 3 + 1] - thick, positions[k * 3 + 2]);
    uvs.push(uvs[k * 2], uvs[k * 2 + 1]);
  }

  const row = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * row + ix;
      const b = a + 1;
      const c = (iz + 1) * row + ix;
      const d = c + 1;
      // Top surface
      indices.push(a, c, b);
      indices.push(b, c, d);
      // Bottom surface
      const ab = halfVerts + a;
      const bb = halfVerts + b;
      const cb = halfVerts + c;
      const db = halfVerts + d;
      indices.push(ab, bb, cb);
      indices.push(bb, db, cb);
    }
  }

  // Stitch outer rim edge cleanly
  for (let ix = 0; ix < segX; ix++) {
    const tA = segZ * row + ix;
    const tB = tA + 1;
    const bA = halfVerts + tA;
    const bB = halfVerts + tB;
    indices.push(tA, bA, tB);
    indices.push(tB, bA, bB);
  }
  for (let iz = 0; iz < segZ; iz++) {
    const lT1 = iz * row;
    const lT2 = (iz + 1) * row;
    indices.push(lT1, halfVerts + lT1, lT2);
    indices.push(lT2, halfVerts + lT1, halfVerts + lT2);

    const rT1 = iz * row + segX;
    const rT2 = (iz + 1) * row + segX;
    indices.push(rT1, rT2, halfVerts + rT1);
    indices.push(rT2, halfVerts + rT2, halfVerts + rT1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Photorealistic, true-to-life 3D travel items modeled to real-world proportions:
 * - Custom sculpted silhouettes (LatheGeometry, ExtrudeGeometry, TubeGeometry, lofted BufferGeometry).
 * - Slender real-world thicknesses, delicate authentic hardware, real stitching & cloth folds.
 * - Full 3-channel photogrammetry PBR textures + brushed anodized metal + optical curved glass.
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
        return <LaptopMesh {...props} />;
      case 'tablet':
        return <TabletMesh {...props} />;
      case 'camera':
        return <CameraMesh {...props} />;
      case 'charger':
        return <ChargerMesh {...props} />;
      case 'powerbank':
        return <PowerBankMesh {...props} />;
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
        return <MedsCaseMesh {...props} />;
      case 'token':
      default:
        return <LeatherLuggageTagMesh {...props} />;
    }
  })();

  return <group ref={groupRef}>{content}</group>;
}

/** 1. Authentic Slim 88×125mm Passport Booklet with Recessed Paper Edges & Fine 24k Foil Crest */
function PassportMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, -0.14, 0.04]}>
      {/* Thin back bookcloth cover board */}
      <RoundedBox args={[0.244, 0.0032, 0.346]} radius={0.0014} smoothness={2} position={[0, -0.006, 0]}>
        <meshPhysicalMaterial
          color="#081A46"
          map={pbr.leatherDiff}
          normalMap={pbr.leatherNor}
          normalScale={_norRich}
          roughnessMap={pbr.leatherRough}
          roughness={0.62}
          clearcoat={0.14}
        />
      </RoundedBox>
      {/* Inset crisp cream visa page stack (slightly recessed inside outer cover overhang!) */}
      <RoundedBox args={[0.23, 0.0082, 0.332]} radius={0.0015} smoothness={2} position={[0.004, 0, 0]}>
        <meshStandardMaterial map={art.paperPagesMap} roughness={0.88} metalness={0.01} />
      </RoundedBox>
      {/* Thin front cover board */}
      <RoundedBox args={[0.244, 0.0032, 0.346]} radius={0.0014} smoothness={2} position={[0, 0.006, 0]}>
        <meshPhysicalMaterial
          color="#0A1E50"
          map={pbr.leatherDiff}
          normalMap={pbr.leatherNor}
          normalScale={_norRich}
          roughnessMap={pbr.leatherRough}
          roughness={0.6}
          clearcoat={0.16}
        />
      </RoundedBox>
      {/* Crisp 768×1080 engraved serif & 24k gold foil front cover */}
      <mesh position={[0, 0.0084, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.238, 0.34]} />
        <meshPhysicalMaterial
          map={art.passportCoverMap}
          normalMap={pbr.leatherNor}
          normalScale={_norSoft}
          metalnessMap={art.passportCoverMetalness}
          roughness={0.56}
          metalness={0.96}
          clearcoat={0.1}
          envMapIntensity={1.65}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      {/* Slim wrapped left bookcloth spine */}
      <mesh position={[-0.122, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.344, 14, 1, false, Math.PI, Math.PI]} />
        <meshPhysicalMaterial color="#07163B" normalMap={pbr.leatherNor} normalScale={_norRich} roughness={0.64} />
      </mesh>
    </group>
  );
}

/** 2. Slim Folded Full-Grain Saddle-Leather Bi-Fold Wallet with Perimeter Saddle Stitching & EMV Cards */
function WalletMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, -0.16, 0.03]}>
      {/* Lower folded leather leaf */}
      <RoundedBox args={[0.272, 0.0075, 0.194]} radius={0.0035} smoothness={3} position={[0, -0.0075, 0]}>
        <meshPhysicalMaterial
          color="#C2844C"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norDeep}
          roughnessMap={pbr.brownLeatherRough}
          roughness={0.6}
          clearcoat={0.22}
          clearcoatRoughness={0.36}
        />
      </RoundedBox>
      {/* Two slim realistic payment cards tucked cleanly inside the inner fold slot */}
      <RoundedBox args={[0.185, 0.0022, 0.118]} radius={0.001} smoothness={2} position={[-0.022, 0.001, -0.068]} rotation={[0, 0.03, 0]}>
        <meshPhysicalMaterial map={art.creditCardMap} roughness={0.22} metalness={0.42} clearcoat={0.85} envMapIntensity={1.6} />
      </RoundedBox>
      <RoundedBox args={[0.175, 0.0022, 0.112]} radius={0.001} smoothness={2} position={[0.028, -0.0018, -0.056]} rotation={[0, -0.04, 0]}>
        <meshPhysicalMaterial color="#181A20" normalMap={pbr.brushedMetalNor} normalScale={_norMetal} roughness={0.24} metalness={0.88} clearcoat={0.5} envMapIntensity={1.8} />
      </RoundedBox>
      {/* Upper folded leather leaf */}
      <RoundedBox args={[0.272, 0.0075, 0.194]} radius={0.0035} smoothness={3} position={[0, 0.0075, 0]}>
        <meshPhysicalMaterial
          color="#CE9056"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norDeep}
          roughnessMap={pbr.brownLeatherRough}
          roughness={0.58}
          clearcoat={0.24}
          clearcoatRoughness={0.34}
        />
      </RoundedBox>
      {/* Perimeter saddle-stitched outer top surface overlay */}
      <mesh position={[0, 0.0118, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.264, 0.186]} />
        <meshPhysicalMaterial
          color="#8E562A"
          map={art.walletStitchMap}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norRich}
          roughnessMap={pbr.brownLeatherRough}
          roughness={0.62}
          clearcoat={0.2}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
      {/* Curved folded leather spine along front (+Z) edge */}
      <mesh position={[0, 0, 0.097]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.011, 0.011, 0.27, 14]} />
        <meshPhysicalMaterial
          color="#BA7C44"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norRich}
          roughness={0.62}
          clearcoat={0.22}
        />
      </mesh>
    </group>
  );
}

/** 3. Real Serrated Metal Keys + Modern Sculpted Matte-Obsidian Car Key Fob on Steel Split Ring */
function KeysMesh({ pbr }: ItemRenderProps) {
  const keyGeo = useMemo(() => {
    const s = new THREE.Shape();
    // Classic hexagonal/rounded key bow
    s.moveTo(-0.048, -0.022);
    s.lineTo(-0.048, 0.022);
    s.lineTo(-0.024, 0.036);
    s.lineTo(0.004, 0.022);
    // Narrow milled shaft with authentic serrated bitting teeth along upper edge!
    s.lineTo(0.004, 0.01);
    s.lineTo(0.036, 0.01);
    s.lineTo(0.044, 0.003);
    s.lineTo(0.056, 0.011);
    s.lineTo(0.068, 0.004);
    s.lineTo(0.08, 0.011);
    s.lineTo(0.094, 0.002);
    s.lineTo(0.112, 0.01);
    s.lineTo(0.124, 0.002);
    // Tapered tip & flat bottom blade edge
    s.lineTo(0.128, -0.008);
    s.lineTo(0.004, -0.009);
    s.lineTo(0.004, -0.022);
    s.lineTo(-0.024, -0.036);
    s.closePath();

    // Key ring hole punched cleanly through bow
    const hole = new THREE.Path();
    hole.absarc(-0.031, 0, 0.01, 0, Math.PI * 2, true);
    s.holes.push(hole);

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.0045,
      bevelEnabled: true,
      bevelThickness: 0.001,
      bevelSize: 0.001,
      bevelSegments: 2,
    });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  useEffect(() => () => keyGeo.dispose(), [keyGeo]);

  return (
    <group rotation={[0.22, 0.16, 0]}>
      {/* Machined stainless steel split key ring */}
      <mesh position={[-0.048, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.042, 0.0055, 14, 32]} />
        <meshPhysicalMaterial color="#E2E7F0" metalness={0.97} roughness={0.14} envMapIntensity={2.1} />
      </mesh>

      {/* Modern Sculpted Matte-Obsidian Car Key Fob with Brushed Chrome Side Rails */}
      <group position={[-0.148, 0, 0.068]} rotation={[0, 0.52, 0]}>
        <RoundedBox args={[0.142, 0.024, 0.068]} radius={0.011} smoothness={4}>
          <meshPhysicalMaterial color="#14161D" roughness={0.34} metalness={0.14} clearcoat={0.55} clearcoatRoughness={0.18} />
        </RoundedBox>
        {/* Brushed aluminum side accent bars */}
        {[-0.035, 0.035].map((sz, i) => (
          <RoundedBox key={i} args={[0.118, 0.014, 0.005]} radius={0.002} smoothness={2} position={[0, 0, sz]}>
            <meshPhysicalMaterial color="#DCE2EC" metalness={0.96} roughness={0.16} envMapIntensity={2.0} />
          </RoundedBox>
        ))}
        {/* Three subtle flush lock / unlock / trunk tactile buttons */}
        {[-0.03, 0.002, 0.032].map((bx, i) => (
          <RoundedBox key={i} args={[0.024, 0.004, 0.042]} radius={0.0015} smoothness={2} position={[bx, 0.013, 0]}>
            <meshPhysicalMaterial color="#1E222D" roughness={0.42} clearcoat={0.35} />
          </RoundedBox>
        ))}
        {/* Chrome key-loop eyelet */}
        <mesh position={[0.078, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.012, 0.0035, 10, 20]} />
          <meshPhysicalMaterial color="#E2E7F0" metalness={0.97} roughness={0.14} envMapIntensity={2.1} />
        </mesh>
      </group>

      {/* Real serrated nickel-silver house key */}
      <mesh geometry={keyGeo} position={[0.016, 0.007, -0.02]} rotation={[0, -0.24, 0]}>
        <meshPhysicalMaterial
          color="#DCE2EC"
          normalMap={pbr.brushedMetalNor}
          normalScale={_norMetal}
          roughnessMap={pbr.brushedMetalRough}
          metalness={0.96}
          roughness={0.18}
          envMapIntensity={2.05}
        />
      </mesh>

      {/* Real serrated solid brass deadbolt key */}
      <mesh geometry={keyGeo} position={[0.012, -0.007, 0.038]} rotation={[0, 0.36, 0]} scale={[0.92, 1, 0.92]}>
        <meshPhysicalMaterial
          color="#E4BA4E"
          normalMap={pbr.brushedMetalNor}
          normalScale={_norMetal}
          roughnessMap={pbr.brushedMetalRough}
          metalness={0.96}
          roughness={0.18}
          envMapIntensity={2.05}
        />
      </mesh>
    </group>
  );
}

/** 4. Ergonomic Contoured Memory-Foam Travel Neck Pillow (Raised Cheek Bolsters + Slim Back + Clasp) */
function TravelPillowMesh({ pbr }: ItemRenderProps) {
  const pillowGeo = useMemo(() => createContouredNeckPillowGeometry(), []);
  useEffect(() => () => pillowGeo.dispose(), [pillowGeo]);

  return (
    <group rotation={[0.52, 0.14, 0]}>
      <mesh geometry={pillowGeo}>
        <meshPhysicalMaterial
          color="#8C1D2C"
          map={pbr.suedeDiff}
          normalMap={pbr.suedeNor}
          normalScale={_norDeep}
          roughness={0.92}
          sheen={0.78}
          sheenRoughness={0.48}
          sheenColor="#D45063"
          envMapIntensity={0.85}
        />
      </mesh>
      {/* Slim matte nylon adjustable front snap strap & micro-buckle */}
      <RoundedBox args={[0.135, 0.008, 0.018]} radius={0.003} smoothness={2} position={[0, -0.004, 0.128]}>
        <meshStandardMaterial color="#181A22" normalMap={pbr.denimNor} normalScale={_norSoft} roughness={0.84} />
      </RoundedBox>
      <RoundedBox args={[0.028, 0.014, 0.024]} radius={0.004} smoothness={2} position={[0, -0.004, 0.128]}>
        <meshPhysicalMaterial color="#1E212B" roughness={0.36} clearcoat={0.35} />
      </RoundedBox>
    </group>
  );
}

/** 5. Precision Studio Over-Ear Headphones (Dual Stainless Arch Rods, Tension Canopy, Oval Machined Ear Shells) */
function HeadphonesMesh({ pbr }: ItemRenderProps) {
  const { leftRailGeo, rightRailGeo, canopyGeo, cupGeo } = useMemo(() => {
    const makeRail = (zOff: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.142, 0.072, zOff),
          new THREE.Vector3(-0.126, 0.188, zOff),
          new THREE.Vector3(0, 0.236, zOff),
          new THREE.Vector3(0.126, 0.188, zOff),
          new THREE.Vector3(0.142, 0.072, zOff),
        ]),
        36,
        0.0065,
        12,
        false,
      );

    // Sleek sculpted curved-dome ear cup profile via LatheGeometry (NOT a flat blocky cylinder!)
    const lathePts = [
      new THREE.Vector2(0.001, 0.022),
      new THREE.Vector2(0.042, 0.021),
      new THREE.Vector2(0.068, 0.015),
      new THREE.Vector2(0.078, 0.002),
      new THREE.Vector2(0.079, -0.016),
      new THREE.Vector2(0.073, -0.022),
      new THREE.Vector2(0.001, -0.022),
    ];
    const cGeo = new THREE.LatheGeometry(lathePts, 32);

    return {
      leftRailGeo: makeRail(-0.019),
      rightRailGeo: makeRail(0.019),
      canopyGeo: new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.132, 0.115, 0),
          new THREE.Vector3(-0.116, 0.19, 0),
          new THREE.Vector3(0, 0.234, 0),
          new THREE.Vector3(0.116, 0.19, 0),
          new THREE.Vector3(0.132, 0.115, 0),
        ]),
        32,
        0.016,
        14,
        false,
      ),
      cupGeo: cGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      leftRailGeo.dispose();
      rightRailGeo.dispose();
      canopyGeo.dispose();
      cupGeo.dispose();
    };
  }, [leftRailGeo, rightRailGeo, canopyGeo, cupGeo]);

  return (
    <group position={[0, -0.048, 0]} rotation={[0.14, 0.24, -0.04]}>
      {/* Dual slim mirror-polished stainless steel headband rails */}
      <mesh geometry={leftRailGeo}>
        <meshPhysicalMaterial color="#E6EBF4" metalness={0.97} roughness={0.1} envMapIntensity={2.2} />
      </mesh>
      <mesh geometry={rightRailGeo}>
        <meshPhysicalMaterial color="#E6EBF4" metalness={0.97} roughness={0.1} envMapIntensity={2.2} />
      </mesh>
      {/* Tensioned breathable knit headband canopy stretched between rails */}
      <mesh geometry={canopyGeo} scale={[1, 0.42, 1.32]}>
        <meshPhysicalMaterial
          color="#13254D"
          map={pbr.knitDiff}
          normalMap={pbr.knitNor}
          normalScale={_norDeep}
          roughness={0.86}
          sheen={0.35}
          sheenColor="#3B5EA8"
        />
      </mesh>

      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.138, -0.015, 0]} rotation={[0, 0, side * 0.09]}>
          {/* Slim stainless telescoping rod */}
          <mesh position={[side * 0.005, 0.068, 0]}>
            <cylinderGeometry args={[0.0075, 0.0085, 0.072, 16]} />
            <meshPhysicalMaterial color="#E6EBF4" metalness={0.97} roughness={0.1} envMapIntensity={2.2} />
          </mesh>
          {/* Pivot gimbal housing */}
          <mesh position={[side * 0.006, 0.036, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.016, 16]} />
            <meshPhysicalMaterial color="#D8DFE8" metalness={0.95} roughness={0.16} envMapIntensity={2.0} />
          </mesh>
          {/* Sculpted curved-dome oval anodized aluminum ear shell */}
          <mesh
            geometry={cupGeo}
            position={[side * 0.008, -0.008, 0]}
            rotation={[0, 0, side * -Math.PI / 2]}
            scale={[0.92, 1, 1.24]}
          >
            <meshPhysicalMaterial
              color="#14327A"
              normalMap={pbr.brushedMetalNor}
              normalScale={_norMetal}
              roughnessMap={pbr.brushedMetalRough}
              metalness={0.88}
              roughness={0.22}
              clearcoat={0.42}
              clearcoatRoughness={0.16}
              envMapIntensity={1.9}
            />
          </mesh>
          {/* Contoured oval memory-foam textile ear cushion */}
          <mesh
            position={[-side * 0.025, -0.008, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[0.9, 1.22, 1.05]}
          >
            <torusGeometry args={[0.056, 0.021, 18, 32]} />
            <meshPhysicalMaterial
              color="#141822"
              map={pbr.knitDiff}
              normalMap={pbr.knitNor}
              normalScale={_norDeep}
              roughness={0.9}
              sheen={0.35}
              sheenColor="#343E54"
            />
          </mesh>
          {/* Recessed inner acoustic mesh driver screen */}
          <mesh position={[-side * 0.014, -0.008, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1.2, 1, 0.88]}>
            <cylinderGeometry args={[0.048, 0.048, 0.006, 22]} />
            <meshStandardMaterial color="#0A0D14" roughness={0.96} />
          </mesh>
          {/* Delicate machined Digital Crown on right cup */}
          {side === 1 && (
            <mesh position={[0.019, 0.056, 0.036]} rotation={[0.45, 0, -0.3]}>
              <cylinderGeometry args={[0.009, 0.009, 0.012, 18]} />
              <meshPhysicalMaterial color="#E6EBF4" metalness={0.97} roughness={0.12} envMapIntensity={2.2} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/** 6. Razor-Thin CNC Space-Gray Anodized Aluminum MacBook Pro 14" (Black Hinge Clutch, Thumb Notch, Rubber Feet) */
function LaptopMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.38, 0.22, -0.04]}>
      {/* Slim precision CNC lower chassis */}
      <RoundedBox args={[0.455, 0.0085, 0.318]} radius={0.0038} smoothness={3} position={[0, -0.0046, 0]}>
        <meshPhysicalMaterial
          color="#4A5260"
          normalMap={pbr.brushedMetalNor}
          normalScale={_norMetal}
          roughnessMap={pbr.brushedMetalRough}
          metalness={0.9}
          roughness={0.26}
          clearcoat={0.2}
          envMapIntensity={1.75}
        />
      </RoundedBox>
      {/* Razor-thin recessed black lid parting gasket seam */}
      <RoundedBox args={[0.448, 0.0018, 0.31]} radius={0.0008} smoothness={2} position={[0, 0.0004, 0]}>
        <meshStandardMaterial color="#0D0F14" roughness={0.85} />
      </RoundedBox>
      {/* Razor-thin precision CNC upper display lid */}
      <RoundedBox args={[0.455, 0.0052, 0.318]} radius={0.0024} smoothness={3} position={[0, 0.0042, 0]}>
        <meshPhysicalMaterial
          color="#5F6878"
          normalMap={pbr.brushedMetalNor}
          normalScale={_norMetal}
          roughnessMap={pbr.brushedMetalRough}
          metalness={0.88}
          roughness={0.24}
          clearcoat={0.26}
          clearcoatRoughness={0.18}
          envMapIntensity={1.8}
        />
      </RoundedBox>
      {/* Authentic matte-black rear display hinge clutch bar */}
      <RoundedBox args={[0.31, 0.0065, 0.014]} radius={0.0025} smoothness={2} position={[0, 0.0008, -0.155]}>
        <meshStandardMaterial color="#0E1016" roughness={0.52} metalness={0.25} />
      </RoundedBox>
      {/* Precision front machined thumb-opening recess */}
      <RoundedBox args={[0.072, 0.0038, 0.006]} radius={0.0015} smoothness={2} position={[0, -0.002, 0.158]}>
        <meshStandardMaterial color="#1E232E" metalness={0.85} roughness={0.3} />
      </RoundedBox>
      {/* Four tiny low-profile rubberized underside feet */}
      {[-0.17, 0.17].map((fx) =>
        [-0.11, 0.11].map((fz) => (
          <mesh key={`${fx}-${fz}`} position={[fx, -0.0098, fz]}>
            <cylinderGeometry args={[0.014, 0.014, 0.0024, 14]} />
            <meshStandardMaterial color="#12141A" roughness={0.88} />
          </mesh>
        )),
      )}
      {/* Subtle, accurately proportioned dark-mirror anodized lid emblem */}
      <mesh position={[0, 0.0074, -0.004]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.88, 1.04, 1]}>
        <circleGeometry args={[0.02, 24]} />
        <meshPhysicalMaterial
          color="#1E222B"
          metalness={0.98}
          roughness={0.05}
          clearcoat={1}
          envMapIntensity={2.5}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
    </group>
  );
}

/** 7. Ultra-Thin 5.3mm iPad Pro (Brushed Graphite Aluminum + Side Buttons + Edge-to-Edge OLED Glass) */
function TabletMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.2, -0.16, 0.03]}>
      {/* Ultra-slim CNC graphite-aluminum unibody slab */}
      <RoundedBox args={[0.292, 0.0082, 0.402]} radius={0.0038} smoothness={3}>
        <meshPhysicalMaterial
          color="#232836"
          normalMap={pbr.brushedMetalNor}
          normalScale={_norMetal}
          roughnessMap={pbr.brushedMetalRough}
          metalness={0.92}
          roughness={0.22}
          clearcoat={0.34}
          envMapIntensity={1.9}
        />
      </RoundedBox>
      {/* Tiny flush machined aluminum volume & power buttons on upper-right edge */}
      {[-0.145, -0.115].map((bz, idx) => (
        <RoundedBox key={idx} args={[0.003, 0.0035, 0.022]} radius={0.001} smoothness={2} position={[0.147, 0, bz]}>
          <meshPhysicalMaterial color="#3A4254" metalness={0.94} roughness={0.2} />
        </RoundedBox>
      ))}
      <RoundedBox args={[0.024, 0.0035, 0.003]} radius={0.001} smoothness={2} position={[0.105, 0, -0.202]}>
        <meshPhysicalMaterial color="#3A4254" metalness={0.94} roughness={0.2} />
      </RoundedBox>
      {/* Edge-to-edge optical glass OLED lock screen */}
      <mesh position={[0, 0.0048, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.282, 0.392]} />
        <meshPhysicalMaterial
          map={art.tabletScreenMap}
          roughness={0.04}
          metalness={0.04}
          clearcoat={0.95}
          clearcoatRoughness={0.03}
          envMapIntensity={1.35}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
    </group>
  );
}

/** 8. Authentic Leica M11 / Fujifilm Rangefinder Mirrorless Camera (Capsule Body, Hot Shoe, Knurled Dials, Engraved Prime Lens & Domed Glass!) */
function CameraMesh({ art, pbr }: ItemRenderProps) {
  const { bodyGeo, topDeckGeo, basePlateGeo, lensOuterGeo } = useMemo(() => {
    const makeCapsule = (w: number, d: number, height: number, bevel = 0.004) => {
      const r = d / 2;
      const straight = w / 2 - r;
      const s = new THREE.Shape();
      s.absarc(-straight, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
      s.absarc(straight, 0, r, -Math.PI / 2, Math.PI / 2, false);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: height,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
        curveSegments: 24,
      });
      g.rotateX(-Math.PI / 2);
      return g;
    };

    // Stepped metal prime lens barrel via LatheGeometry
    const lPts = [
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.068, 0.016),
      new THREE.Vector2(0.062, 0.02),
      new THREE.Vector2(0.062, 0.056),
      new THREE.Vector2(0.058, 0.062),
      new THREE.Vector2(0.058, 0.082),
      new THREE.Vector2(0.051, 0.084),
      new THREE.Vector2(0.048, 0.072),
    ];

    return {
      bodyGeo: makeCapsule(0.31, 0.076, 0.104, 0.003),
      topDeckGeo: makeCapsule(0.312, 0.078, 0.032, 0.004),
      basePlateGeo: makeCapsule(0.312, 0.078, 0.014, 0.003),
      lensOuterGeo: new THREE.LatheGeometry(lPts, 36),
    };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      topDeckGeo.dispose();
      basePlateGeo.dispose();
      lensOuterGeo.dispose();
    };
  }, [bodyGeo, topDeckGeo, basePlateGeo, lensOuterGeo]);

  return (
    <group rotation={[0.14, -0.24, 0]}>
      {/* Machined satin-silver brass bottom baseplate */}
      <mesh geometry={basePlateGeo} position={[0, -0.078, 0]}>
        <meshPhysicalMaterial
          color="#D8DFE9"
          normalMap={pbr.brushedMetalNor}
          normalScale={_norMetal}
          roughnessMap={pbr.brushedMetalRough}
          metalness={0.95}
          roughness={0.18}
          envMapIntensity={2.0}
        />
      </mesh>
      {/* Pebbled black vulcanite leatherette capsule camera body */}
      <mesh geometry={bodyGeo} position={[0, -0.061, 0]}>
        <meshPhysicalMaterial
          color="#14161D"
          map={pbr.leatherDiff}
          normalMap={pbr.leatherNor}
          normalScale={_norDeep}
          roughnessMap={pbr.leatherRough}
          roughness={0.7}
          clearcoat={0.12}
        />
      </mesh>
      {/* Satin-silver CNC brass top deck */}
      <mesh geometry={topDeckGeo} position={[0, 0.046, 0]}>
        <meshPhysicalMaterial
          color="#DFE5EF"
          normalMap={pbr.brushedMetalNor}
          normalScale={_norMetal}
          roughnessMap={pbr.brushedMetalRough}
          metalness={0.95}
          roughness={0.18}
          clearcoat={0.25}
          envMapIntensity={2.05}
        />
      </mesh>

      {/* Center stainless accessory hot-shoe bracket */}
      <RoundedBox args={[0.044, 0.007, 0.042]} radius={0.002} smoothness={2} position={[-0.005, 0.084, -0.004]}>
        <meshPhysicalMaterial color="#CBD3DF" metalness={0.96} roughness={0.2} envMapIntensity={2.0} />
      </RoundedBox>
      <RoundedBox args={[0.032, 0.003, 0.03]} radius={0.001} smoothness={2} position={[-0.005, 0.087, -0.004]}>
        <meshStandardMaterial color="#181B22" roughness={0.6} />
      </RoundedBox>

      {/* Shutter speed dial + shutter release collar + subtle crimson threaded release button */}
      <mesh position={[0.095, 0.091, 0.002]}>
        <cylinderGeometry args={[0.022, 0.023, 0.018, 24]} />
        <meshPhysicalMaterial color="#181B23" metalness={0.85} roughness={0.28} envMapIntensity={1.6} />
      </mesh>
      <mesh position={[0.095, 0.105, 0.002]}>
        <cylinderGeometry args={[0.011, 0.012, 0.008, 18]} />
        <meshPhysicalMaterial color="#E2E7F0" metalness={0.97} roughness={0.14} envMapIntensity={2.1} />
      </mesh>
      <mesh position={[0.095, 0.111, 0.002]}>
        <cylinderGeometry args={[0.0075, 0.0075, 0.004, 16]} />
        <meshPhysicalMaterial color="#C8102E" metalness={0.4} roughness={0.2} clearcoat={0.8} />
      </mesh>
      {/* ISO dial on left shoulder */}
      <mesh position={[-0.095, 0.089, -0.002]}>
        <cylinderGeometry args={[0.018, 0.019, 0.014, 22]} />
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.95} roughness={0.2} envMapIntensity={2.0} />
      </mesh>

      {/* Optical rangefinder window + frameline illumination window on front top deck */}
      <RoundedBox args={[0.038, 0.022, 0.006]} radius={0.003} smoothness={2} position={[-0.092, 0.062, 0.041]}>
        <meshPhysicalMaterial color="#0A192F" metalness={0.35} roughness={0.02} clearcoat={1} envMapIntensity={2.6} />
      </RoundedBox>
      <RoundedBox args={[0.02, 0.018, 0.006]} radius={0.002} smoothness={2} position={[-0.045, 0.062, 0.041]}>
        <meshPhysicalMaterial color="#CBD5E1" metalness={0.25} roughness={0.06} clearcoat={1} envMapIntensity={2.0} />
      </RoundedBox>
      {/* Tiny refined red Leica emblem (authentic 7mm scale, NOT a huge cartoon sticker!) */}
      <mesh position={[0.088, 0.062, 0.041]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0085, 0.0085, 0.004, 16]} />
        <meshPhysicalMaterial color="#D90429" roughness={0.18} clearcoat={0.85} />
      </mesh>

      {/* Multi-element stepped 35mm f/1.4 Prime Lens with engraved barrel markings & domed optical glass! */}
      <group position={[0.006, -0.01, 0.042]} rotation={[Math.PI / 2, 0, 0]}>
        {/* Chrome bayonet lens mount flange */}
        <mesh position={[0, 0.004, 0]}>
          <cylinderGeometry args={[0.072, 0.073, 0.009, 32]} />
          <meshPhysicalMaterial color="#E2E7F0" metalness={0.97} roughness={0.14} envMapIntensity={2.15} />
        </mesh>
        {/* Stepped anodized black aluminum lens body */}
        <mesh geometry={lensOuterGeo}>
          <meshPhysicalMaterial color="#12141B" metalness={0.78} roughness={0.28} envMapIntensity={1.55} />
        </mesh>
        {/* Engraved focal/aperture ring with real white f-stop & knurled ribs */}
        <mesh position={[0, 0.042, 0]} rotation={[0, Math.PI, 0]}>
          <cylinderGeometry args={[0.063, 0.063, 0.036, 36, 1, true]} />
          <meshPhysicalMaterial map={art.lensBarrelMap} metalness={0.62} roughness={0.32} envMapIntensity={1.5} />
        </mesh>
        {/* Machined brushed-silver front filter ring */}
        <mesh position={[0, 0.081, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.054, 0.0045, 12, 32]} />
          <meshPhysicalMaterial color="#DCE2EC" metalness={0.97} roughness={0.14} envMapIntensity={2.1} />
        </mesh>
        {/* Inner optical lens element graphic */}
        <mesh position={[0, 0.074, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.049, 28]} />
          <meshPhysicalMaterial map={art.cameraLensMap} roughness={0.04} metalness={0.2} clearcoat={1} envMapIntensity={2.2} />
        </mesh>
        {/* Authentic curved convex glass front element catching real curved specular highlights! */}
        <mesh position={[0, 0.064, 0]} scale={[1, 0.32, 1]}>
          <sphereGeometry args={[0.048, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
          <meshPhysicalMaterial
            color="#0B192C"
            transparent
            opacity={0.34}
            roughness={0.01}
            metalness={0.1}
            clearcoat={1}
            clearcoatRoughness={0.01}
            envMapIntensity={3.0}
          />
        </mesh>
      </group>
    </group>
  );
}

/** 9. Compact Dual-Port GaN Wall Adapter + Multi-Turn Helical Braided USB-C Cable with Molded Plugs */
function ChargerMesh({ pbr }: ItemRenderProps) {
  const cableCoilGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const turns = 3;
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 2 * turns;
      const r = 0.074 + Math.sin(t * Math.PI) * 0.006;
      const x = Math.cos(a) * r;
      const y = (t - 0.5) * 0.036;
      const z = Math.sin(a) * r * 1.18;
      pts.push(new THREE.Vector3(x, y, z));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.0068, 12, false);
  }, []);

  useEffect(() => () => cableCoilGeo.dispose(), [cableCoilGeo]);

  return (
    <group rotation={[0.16, 0.22, 0]}>
      {/* Compact dual-port GaN wall adapter */}
      <group position={[-0.098, 0, 0]}>
        <RoundedBox args={[0.118, 0.072, 0.112]} radius={0.014} smoothness={4}>
          <meshPhysicalMaterial
            color="#242731"
            normalMap={pbr.brushedMetalNor}
            normalScale={_norMetal}
            roughness={0.32}
            metalness={0.45}
            clearcoat={0.28}
            envMapIntensity={1.55}
          />
        </RoundedBox>
        {/* Brushed silver USB-C faceplate */}
        <RoundedBox args={[0.006, 0.058, 0.096]} radius={0.003} smoothness={2} position={[0.058, 0, 0]}>
          <meshPhysicalMaterial color="#CBD2DE" metalness={0.92} roughness={0.22} envMapIntensity={1.9} />
        </RoundedBox>
        {/* Two recessed dark USB-C port slots */}
        {[-0.015, 0.015].map((py, idx) => (
          <RoundedBox key={idx} args={[0.005, 0.008, 0.024]} radius={0.002} smoothness={2} position={[0.061, py, 0]}>
            <meshStandardMaterial color="#090B10" roughness={0.85} />
          </RoundedBox>
        ))}
        {/* Folded brushed stainless AC prongs */}
        {[-0.022, 0.022].map((pz, idx) => (
          <mesh key={idx} position={[-0.078, 0, pz]}>
            <boxGeometry args={[0.04, 0.005, 0.016]} />
            <meshPhysicalMaterial color="#E2E7F0" metalness={0.97} roughness={0.14} envMapIntensity={2.1} />
          </mesh>
        ))}
      </group>

      {/* Realistic 3-turn helical braided dark-graphite / burnt-copper USB-C cable */}
      <group position={[0.098, 0, 0.004]}>
        <mesh geometry={cableCoilGeo}>
          <meshPhysicalMaterial
            color="#363C4A"
            map={pbr.knitDiff}
            normalMap={pbr.knitNor}
            normalScale={_norDeep}
            roughness={0.76}
            sheen={0.35}
            sheenColor="#64748B"
          />
        </mesh>
        {/* Molded anodized USB-C connector shell + silver USB-C metal tip */}
        <group position={[0.078, 0.016, 0.032]} rotation={[0, -0.35, 0]}>
          <RoundedBox args={[0.022, 0.013, 0.034]} radius={0.004} smoothness={2}>
            <meshPhysicalMaterial color="#181B22" metalness={0.6} roughness={0.28} />
          </RoundedBox>
          <RoundedBox args={[0.014, 0.006, 0.018]} radius={0.002} smoothness={2} position={[0, 0, 0.024]}>
            <meshPhysicalMaterial color="#E2E7F0" metalness={0.97} roughness={0.14} envMapIntensity={2.1} />
          </RoundedBox>
        </group>
        {/* Slim stitched cognac leather cable organizer keeper */}
        <RoundedBox args={[0.024, 0.048, 0.032]} radius={0.006} smoothness={3} position={[-0.074, 0, 0]}>
          <meshPhysicalMaterial
            color="#C88A52"
            map={pbr.brownLeatherDiff}
            normalMap={pbr.brownLeatherNor}
            normalScale={_norRich}
            roughnessMap={pbr.brownLeatherRough}
            roughness={0.62}
            clearcoat={0.22}
          />
        </RoundedBox>
      </group>
    </group>
  );
}

/** 10. Slim Precision Chamfered Anodized Aluminum Power Bank (Dual USB-C Slots + Micro LED Bar) */
function PowerBankMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.16, -0.18, 0]}>
      <RoundedBox args={[0.162, 0.024, 0.305]} radius={0.008} smoothness={4}>
        <meshPhysicalMaterial
          color="#084F3A"
          normalMap={pbr.brushedMetalNor}
          normalScale={_norMetal}
          roughnessMap={pbr.brushedMetalRough}
          roughness={0.24}
          metalness={0.88}
          clearcoat={0.34}
          clearcoatRoughness={0.16}
          envMapIntensity={1.85}
        />
      </RoundedBox>
      {/* Flush matte-black top port plate with two realistic recessed USB-C cutouts */}
      <RoundedBox args={[0.132, 0.016, 0.006]} radius={0.002} smoothness={2} position={[0, 0, 0.153]}>
        <meshStandardMaterial color="#101218" roughness={0.58} />
      </RoundedBox>
      {[-0.026, 0.026].map((px, i) => (
        <RoundedBox key={i} args={[0.022, 0.006, 0.004]} radius={0.0015} smoothness={2} position={[px, 0, 0.156]}>
          <meshPhysicalMaterial color="#CBD5E1" metalness={0.95} roughness={0.2} />
        </RoundedBox>
      ))}
      {/* Subtle dark-glass micro battery meter bar */}
      <RoundedBox args={[0.068, 0.003, 0.024]} radius={0.001} smoothness={2} position={[0, 0.0128, -0.092]}>
        <meshPhysicalMaterial color="#070A10" roughness={0.05} clearcoat={1} envMapIntensity={2.2} />
      </RoundedBox>
      {[-0.02, -0.007, 0.007, 0.02].map((lx, idx) => (
        <mesh key={idx} position={[lx, 0.0148, -0.092]}>
          <cylinderGeometry args={[0.0032, 0.0032, 0.002, 12]} />
          <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={1.6} />
        </mesh>
      ))}
    </group>
  );
}

/** 11. Retail-Folded Button-Down Woven Linen Shirt (Authentic Curved Collar Band, Fine Placket, 5mm Mother-of-Pearl Buttons!) */
function FoldedApparelMesh({ art, pbr }: ItemRenderProps) {
  const collarRingGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(-0.054, 0, 0.018),
      new THREE.Vector3(-0.062, 0.004, -0.028),
      new THREE.Vector3(0, 0.01, -0.056),
      new THREE.Vector3(0.062, 0.004, -0.028),
      new THREE.Vector3(0.054, 0, 0.018),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.009, 12, false);
  }, []);

  useEffect(() => () => collarRingGeo.dispose(), [collarRingGeo]);

  return (
    <group rotation={[0.14, 0.12, 0]}>
      {/* Tucked folded sleeves gently visible along rear flanks */}
      <RoundedBox args={[0.32, 0.014, 0.37]} radius={0.007} smoothness={3} position={[0, -0.012, 0.004]}>
        <meshPhysicalMaterial
          color="#0D348C"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norDeep}
          roughnessMap={pbr.linenRough}
          roughness={0.92}
        />
      </RoundedBox>
      {/* Main flat crisp retail-folded linen shirt torso (authentic rectangular garment proportion!) */}
      <RoundedBox args={[0.305, 0.024, 0.388]} radius={0.011} smoothness={4} position={[0, 0.006, 0]}>
        <meshPhysicalMaterial
          color="#1444AE"
          map={pbr.linenDiff}
          normalMap={art.clothFoldNor}
          normalScale={_norCloth}
          roughnessMap={pbr.linenRough}
          roughness={0.9}
          sheen={0.18}
          sheenRoughness={0.6}
          sheenColor="#3B6BE0"
        />
      </RoundedBox>
      {/* Tailored recessed inside-neck collar area */}
      <group position={[0, 0.019, -0.118]}>
        <mesh position={[0, 0.001, -0.006]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.048, 22]} />
          <meshStandardMaterial color="#081E52" roughness={0.96} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
        {/* Subtle crisp cream sewn neck label inside collar */}
        <mesh position={[0, 0.002, -0.026]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.036, 0.014]} />
          <meshStandardMaterial color="#EDE8DF" roughness={0.9} polygonOffset polygonOffsetFactor={-3} />
        </mesh>
        {/* Authentic standing curved shirt collar band */}
        <mesh geometry={collarRingGeo} position={[0, 0.008, 0]}>
          <meshPhysicalMaterial color="#184CC0" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.88} sheen={0.16} />
        </mesh>
        {/* Tailored folded pointed collar lapels */}
        <RoundedBox args={[0.072, 0.007, 0.042]} radius={0.003} smoothness={2} position={[-0.04, 0.012, 0.018]} rotation={[0.08, -0.46, -0.08]}>
          <meshPhysicalMaterial color="#1B52CC" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.88} sheen={0.16} />
        </RoundedBox>
        <RoundedBox args={[0.072, 0.007, 0.042]} radius={0.003} smoothness={2} position={[0.04, 0.012, 0.018]} rotation={[0.08, 0.46, 0.08]}>
          <meshPhysicalMaterial color="#1B52CC" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.88} sheen={0.16} />
        </RoundedBox>
      </group>
      {/* Full-length tailored front button placket */}
      <RoundedBox args={[0.026, 0.0045, 0.278]} radius={0.0018} smoothness={2} position={[0, 0.0195, 0.042]}>
        <meshPhysicalMaterial color="#103B9C" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norSoft} roughness={0.9} />
      </RoundedBox>
      {/* Four realistic, delicate 5.5mm iridescent mother-of-pearl buttons */}
      {[-0.068, -0.004, 0.06, 0.124].map((bz, idx) => (
        <mesh key={idx} position={[0, 0.023, bz]}>
          <cylinderGeometry args={[0.0058, 0.0058, 0.0028, 16]} />
          <meshPhysicalMaterial color="#F4F1EA" roughness={0.12} clearcoat={1} envMapIntensity={1.8} />
        </mesh>
      ))}
      {/* Subtle tailored left chest pocket */}
      <RoundedBox args={[0.072, 0.0035, 0.084]} radius={0.0015} smoothness={2} position={[0.074, 0.0192, -0.018]}>
        <meshPhysicalMaterial color="#1547B5" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norSoft} roughness={0.9} />
      </RoundedBox>
    </group>
  );
}

/** 12. Folded Heavyweight Fleece Hoodie (Draped Hood Cowl, Ribbed Hem, Real S-Curved Cotton Drawstrings with Metal Aglets!) */
function HoodieMesh({ art, pbr }: ItemRenderProps) {
  const { leftCordGeo, rightCordGeo } = useMemo(() => {
    const lPts = [
      new THREE.Vector3(-0.026, 0.036, -0.056),
      new THREE.Vector3(-0.036, 0.031, -0.005),
      new THREE.Vector3(-0.024, 0.029, 0.048),
      new THREE.Vector3(-0.032, 0.028, 0.095),
    ];
    const rPts = [
      new THREE.Vector3(0.026, 0.036, -0.056),
      new THREE.Vector3(0.038, 0.031, -0.002),
      new THREE.Vector3(0.028, 0.029, 0.052),
      new THREE.Vector3(0.038, 0.028, 0.092),
    ];
    return {
      leftCordGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lPts), 24, 0.0046, 10, false),
      rightCordGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rPts), 24, 0.0046, 10, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      leftCordGeo.dispose();
      rightCordGeo.dispose();
    };
  }, [leftCordGeo, rightCordGeo]);

  return (
    <group rotation={[0.14, -0.1, 0]}>
      {/* Main flat folded heavy fleece body */}
      <RoundedBox args={[0.335, 0.046, 0.375]} radius={0.019} smoothness={4}>
        <meshPhysicalMaterial
          color="#0A5435"
          map={pbr.knitDiff}
          normalMap={art.clothFoldNor}
          normalScale={_norCloth}
          roughness={0.93}
          sheen={0.38}
          sheenRoughness={0.55}
          sheenColor="#1E8A5B"
        />
      </RoundedBox>
      {/* Ribbed knit bottom waistband hem */}
      <RoundedBox args={[0.33, 0.042, 0.036]} radius={0.014} smoothness={3} position={[0, -0.001, 0.175]}>
        <meshPhysicalMaterial color="#08472C" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.94} />
      </RoundedBox>
      {/* Softly draped layered hood folded over top shoulders */}
      <RoundedBox args={[0.195, 0.026, 0.135]} radius={0.012} smoothness={4} position={[0, 0.032, -0.098]} rotation={[0.06, 0, 0]}>
        <meshPhysicalMaterial
          color="#08492D"
          map={pbr.knitDiff}
          normalMap={pbr.knitNor}
          normalScale={_norDeep}
          roughness={0.93}
          sheen={0.38}
          sheenColor="#1E8A5B"
        />
      </RoundedBox>
      {/* Real organic S-curved natural cotton drawstrings */}
      <mesh geometry={leftCordGeo}>
        <meshStandardMaterial color="#EFEADF" normalMap={pbr.knitNor} normalScale={_norSoft} roughness={0.88} />
      </mesh>
      <mesh geometry={rightCordGeo}>
        <meshStandardMaterial color="#EFEADF" normalMap={pbr.knitNor} normalScale={_norSoft} roughness={0.88} />
      </mesh>
      {/* Tiny brushed silver metal drawstring aglet tips */}
      <mesh position={[-0.032, 0.028, 0.102]} rotation={[Math.PI / 2, 0, 0.14]}>
        <cylinderGeometry args={[0.0052, 0.0052, 0.015, 12]} />
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.96} roughness={0.18} envMapIntensity={2.0} />
      </mesh>
      <mesh position={[0.038, 0.028, 0.099]} rotation={[Math.PI / 2, 0, -0.14]}>
        <cylinderGeometry args={[0.0052, 0.0052, 0.015, 12]} />
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.96} roughness={0.18} envMapIntensity={2.0} />
      </mesh>
    </group>
  );
}

/** 13. Folded Raw Selvedge Indigo Denim Jeans (Double-Folded Legs, 5 Belt Loops, Jacron Patch, Copper Shank Button) */
function DenimJeansMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.14, 0.14, 0]}>
      {/* Bottom folded trouser leg layer */}
      <RoundedBox args={[0.295, 0.022, 0.37]} radius={0.01} smoothness={4} position={[0, -0.012, 0.004]}>
        <meshPhysicalMaterial
          color="#648ED8"
          map={pbr.denimDiff}
          normalMap={pbr.denimNor}
          normalScale={_norDeep}
          roughnessMap={pbr.denimRough}
          roughness={0.9}
        />
      </RoundedBox>
      {/* Upper folded seat/waist layer */}
      <RoundedBox args={[0.298, 0.022, 0.365]} radius={0.01} smoothness={4} position={[0, 0.011, 0]}>
        <meshPhysicalMaterial
          color="#729CE4"
          map={pbr.denimDiff}
          normalMap={pbr.denimNor}
          normalScale={_norDeep}
          roughnessMap={pbr.denimRough}
          roughness={0.88}
          sheen={0.22}
          sheenColor="#5B85D6"
        />
      </RoundedBox>
      {/* Structured stitched denim waistband */}
      <RoundedBox args={[0.296, 0.01, 0.048]} radius={0.004} smoothness={3} position={[0, 0.025, -0.156]}>
        <meshPhysicalMaterial color="#5880C8" map={pbr.denimDiff} normalMap={pbr.denimNor} normalScale={_norRich} roughness={0.9} />
      </RoundedBox>
      {/* Five realistic slim denim belt loops */}
      {[-0.12, -0.055, 0.0, 0.055, 0.12].map((bx, i) => (
        <RoundedBox key={i} args={[0.014, 0.006, 0.052]} radius={0.002} smoothness={2} position={[bx, 0.03, -0.156]}>
          <meshStandardMaterial color="#5076BD" map={pbr.denimDiff} normalMap={pbr.denimNor} roughness={0.9} />
        </RoundedBox>
      ))}
      {/* Burnished saddle-leather jacron waistband patch */}
      <RoundedBox args={[0.074, 0.004, 0.042]} radius={0.0015} smoothness={2} position={[0.088, 0.031, -0.156]}>
        <meshPhysicalMaterial
          color="#C98D56"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norRich}
          roughness={0.64}
          clearcoat={0.18}
        />
      </RoundedBox>
      {/* Stitched rear patch pocket */}
      <RoundedBox args={[0.105, 0.004, 0.115]} radius={0.002} smoothness={2} position={[-0.07, 0.024, -0.022]}>
        <meshStandardMaterial color="#628AD4" map={pbr.denimDiff} normalMap={pbr.denimNor} normalScale={_norRich} roughness={0.9} />
      </RoundedBox>
      {/* Subtle oxidized copper denim shank button */}
      <mesh position={[0, 0.032, -0.156]}>
        <cylinderGeometry args={[0.009, 0.009, 0.004, 16]} />
        <meshPhysicalMaterial color="#D47E2C" metalness={0.94} roughness={0.22} envMapIntensity={1.9} />
      </mesh>
    </group>
  );
}

/** 14. Slim Retail-Folded Heavyweight Cotton Crewneck T-Shirt Stack */
function TShirtMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.14, -0.12, 0]}>
      <RoundedBox args={[0.315, 0.018, 0.375]} radius={0.009} smoothness={4} position={[0, -0.011, 0.005]}>
        <meshPhysicalMaterial color="#C87A08" map={pbr.linenDiff} normalMap={art.clothFoldNor} normalScale={_norCloth} roughnessMap={pbr.linenRough} roughness={0.9} sheen={0.18} />
      </RoundedBox>
      <RoundedBox args={[0.302, 0.018, 0.365]} radius={0.009} smoothness={4} position={[0.003, 0.01, 0]} rotation={[0, 0.03, 0]}>
        <meshPhysicalMaterial color="#C63A08" map={pbr.linenDiff} normalMap={art.clothFoldNor} normalScale={_norCloth} roughnessMap={pbr.linenRough} roughness={0.9} sheen={0.18} />
      </RoundedBox>
      {/* Recessed ribbed crewneck collar */}
      <mesh position={[0.003, 0.02, -0.128]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.25, 0.72, 1]}>
        <circleGeometry args={[0.044, 22]} />
        <meshStandardMaterial color="#7C2204" roughness={0.95} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <mesh position={[0.003, 0.021, -0.128]} rotation={[Math.PI / 2, 0, 0]} scale={[1.25, 0.72, 1]}>
        <torusGeometry args={[0.046, 0.007, 12, 26]} />
        <meshStandardMaterial color="#A82F05" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norRich} roughness={0.92} />
      </mesh>
    </group>
  );
}

/** 15. Folded Technical Ripstop Down Puffer Jacket (6 Sleek Micro-Baffles + Matte Waterproof Zipper) */
function JacketMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.14, 0.14, 0]}>
      {[-0.142, -0.085, -0.028, 0.029, 0.086, 0.143].map((bz, idx) => (
        <RoundedBox key={idx} args={[0.335, 0.056, 0.054]} radius={0.022} smoothness={4} position={[0, 0, bz]}>
          <meshPhysicalMaterial
            color="#0B224D"
            normalMap={pbr.denimNor}
            normalScale={_norSoft}
            roughness={0.34}
            metalness={0.12}
            clearcoat={0.48}
            clearcoatRoughness={0.22}
            envMapIntensity={1.3}
          />
        </RoundedBox>
      ))}
      {/* Subtle matte-black waterproof coil zipper seam + tiny anodized zipper pull */}
      <RoundedBox args={[0.011, 0.006, 0.34]} radius={0.002} smoothness={2} position={[0, 0.029, 0]}>
        <meshStandardMaterial color="#0D1017" roughness={0.62} />
      </RoundedBox>
      <RoundedBox args={[0.014, 0.006, 0.024]} radius={0.002} smoothness={2} position={[0, 0.034, -0.145]}>
        <meshPhysicalMaterial color="#CBD5E1" metalness={0.96} roughness={0.18} envMapIntensity={2.0} />
      </RoundedBox>
    </group>
  );
}

/** 16. Tailored Folded Nylon Resort Swim Shorts with Curved Woven Drawcord */
function SwimwearMesh({ art, pbr }: ItemRenderProps) {
  const drawcordGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(-0.022, 0.019, -0.105),
      new THREE.Vector3(-0.008, 0.021, -0.072),
      new THREE.Vector3(0.014, 0.019, -0.056),
      new THREE.Vector3(0.024, 0.018, -0.098),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.0038, 10, false);
  }, []);

  useEffect(() => () => drawcordGeo.dispose(), [drawcordGeo]);

  return (
    <group rotation={[0.14, -0.14, 0]}>
      <RoundedBox args={[0.295, 0.032, 0.32]} radius={0.014} smoothness={4}>
        <meshPhysicalMaterial
          color="#026E7D"
          map={pbr.linenDiff}
          normalMap={art.clothFoldNor}
          normalScale={_norCloth}
          roughnessMap={pbr.linenRough}
          roughness={0.78}
          sheen={0.22}
          sheenColor="#25A8BA"
        />
      </RoundedBox>
      {/* Elasticated ruched waistband */}
      <RoundedBox args={[0.294, 0.035, 0.044]} radius={0.012} smoothness={3} position={[0, 0.001, -0.138]}>
        <meshPhysicalMaterial color="#025E6B" map={pbr.knitDiff} normalMap={pbr.knitNor} normalScale={_norDeep} roughness={0.84} />
      </RoundedBox>
      {/* Contrast tailored crimson side stripe */}
      <RoundedBox args={[0.296, 0.004, 0.026]} radius={0.0015} smoothness={2} position={[0, 0.017, 0.118]}>
        <meshStandardMaterial color="#C81042" roughness={0.76} />
      </RoundedBox>
      <mesh geometry={drawcordGeo}>
        <meshStandardMaterial color="#F4EFE6" roughness={0.84} />
      </mesh>
    </group>
  );
}

/** 17. Softly Rolled Ribbed Merino Wool Crew Socks (Organic Pinched Lathe Silhouettes!) */
function SocksMesh({ pbr }: ItemRenderProps) {
  const sockGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.002, -0.105),
      new THREE.Vector2(0.036, -0.098),
      new THREE.Vector2(0.048, -0.068),
      new THREE.Vector2(0.052, 0.0),
      new THREE.Vector2(0.049, 0.068),
      new THREE.Vector2(0.038, 0.098),
      new THREE.Vector2(0.002, 0.104),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  useEffect(() => () => sockGeo.dispose(), [sockGeo]);

  return (
    <group rotation={[0.16, 0.2, 0]}>
      {[-0.062, 0.062].map((ox, idx) => (
        <group
          key={idx}
          position={[ox, 0, idx === 0 ? -0.01 : 0.014]}
          rotation={[Math.PI / 2, 0, idx === 0 ? 0.12 : -0.14]}
          scale={[1, 1, 0.84]}
        >
          <mesh geometry={sockGeo}>
            <meshPhysicalMaterial
              color={idx === 0 ? '#3730A3' : '#9F1239'}
              map={pbr.knitDiff}
              normalMap={pbr.knitNor}
              normalScale={_norDeep}
              roughness={0.94}
              sheen={0.35}
              sheenColor={idx === 0 ? '#6366F1' : '#E11D48'}
            />
          </mesh>
          {/* Tailored woven varsity cuff stripe rings */}
          {[-0.036, -0.014].map((sy, sIdx) => (
            <mesh key={sIdx} position={[0, sy, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.0495, 0.0045, 10, 26]} />
              <meshStandardMaterial color={sIdx === 0 ? '#F4F1EA' : '#D99B06'} roughness={0.92} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** 18. Structured 6-Panel Twill Baseball Cap with Authentically Arched Curved Visor Brim! */
function CapMesh({ pbr }: ItemRenderProps) {
  const brimGeo = useMemo(() => createCurvedCapBrimGeometry(), []);
  useEffect(() => () => brimGeo.dispose(), [brimGeo]);

  return (
    <group rotation={[0.32, -0.52, 0.04]} position={[0, -0.025, 0]}>
      {/* Contoured 6-panel twill dome crown (slightly elongated front-to-back like a real head!) */}
      <mesh scale={[0.96, 0.92, 1.08]}>
        <sphereGeometry args={[0.144, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshPhysicalMaterial
          color="#0F2D6B"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norDeep}
          roughnessMap={pbr.linenRough}
          roughness={0.86}
          sheen={0.22}
          sheenColor="#365CB0"
        />
      </mesh>
      {/* Subtle underside sweatband interior rim */}
      <mesh position={[0, 0.003, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.95, 1.07, 1]}>
        <torusGeometry args={[0.138, 0.008, 10, 28]} />
        <meshStandardMaterial color="#0A1A3D" roughness={0.92} />
      </mesh>
      {/* Top fabric-covered squatchee button */}
      <mesh position={[0, 0.134, 0]}>
        <sphereGeometry args={[0.011, 14, 12]} />
        <meshStandardMaterial color="#0B2252" roughness={0.85} />
      </mesh>
      {/* Authentically curved duckbill visor brim (custom curved arch geometry!) */}
      <mesh geometry={brimGeo} position={[0, 0.006, 0]}>
        <meshPhysicalMaterial
          color="#0B2152"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norRich}
          roughness={0.86}
          sheen={0.18}
        />
      </mesh>
      {/* Tiny refined stitched monogram crest on front crown */}
      <RoundedBox args={[0.044, 0.022, 0.004]} radius={0.002} smoothness={2} position={[0, 0.068, 0.145]} rotation={[-0.42, 0, 0]}>
        <meshStandardMaterial color="#DFD5C2" roughness={0.8} />
      </RoundedBox>
    </group>
  );
}

/** 19. Authentic Low-Top Leather Court Sneakers (Anatomical Mirrored Pair, Sculpted Side-Profile Upper, Suede T-Toe, Criss-Cross Laces!) */
function SneakerMesh({ pbr }: ItemRenderProps) {
  const { soleGeo, upperGeo, heelGeo } = useMemo(() => {
    // Sleek anatomical right-foot sole plan contour (narrow arch waist, rounded anatomical toe)
    const sole = new THREE.Shape();
    sole.moveTo(-0.155, -0.04);
    sole.quadraticCurveTo(-0.182, 0, -0.155, 0.042);
    sole.quadraticCurveTo(-0.06, 0.048, 0.01, 0.056);
    sole.quadraticCurveTo(0.14, 0.064, 0.188, 0.012);
    sole.quadraticCurveTo(0.194, -0.028, 0.142, -0.048);
    sole.quadraticCurveTo(0.04, -0.052, -0.04, -0.036);
    sole.quadraticCurveTo(-0.1, -0.038, -0.155, -0.04);
    sole.closePath();

    const sGeo = new THREE.ExtrudeGeometry(sole, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 24,
    });
    sGeo.rotateX(-Math.PI / 2);

    // Authentic low-top court trainer SIDE PROFILE silhouette (heel -> ankle dip -> tongue -> sleek sloped toe!)
    const prof = new THREE.Shape();
    prof.moveTo(-0.156, 0.0);
    prof.lineTo(-0.166, 0.072); // Sculpted tilted heel counter
    prof.quadraticCurveTo(-0.148, 0.094, -0.118, 0.088); // Padded Achilles collar crest
    prof.quadraticCurveTo(-0.082, 0.062, -0.044, 0.082); // Contoured ankle dip up to eyestay
    prof.lineTo(0.042, 0.052); // Sloped lacing vamp
    prof.quadraticCurveTo(0.135, 0.046, 0.174, 0.024); // Low sleek anatomical toebox
    prof.quadraticCurveTo(0.184, 0.008, 0.175, 0.0);
    prof.closePath();

    const uGeo = new THREE.ExtrudeGeometry(prof, {
      depth: 0.074,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 4,
      curveSegments: 22,
    });
    uGeo.translate(0, 0, -0.037);

    // Sculpted rear heel tab patch
    const hGeo = new THREE.BoxGeometry(0.014, 0.042, 0.058);

    return { soleGeo: sGeo, upperGeo: uGeo, heelGeo: hGeo };
  }, []);

  useEffect(() => {
    return () => {
      soleGeo.dispose();
      upperGeo.dispose();
      heelGeo.dispose();
    };
  }, [soleGeo, upperGeo, heelGeo]);

  return (
    <group rotation={[0.24, 0.44, 0]} scale={0.96}>
      {[-1, 1].map((footSide, idx) => (
        <group
          key={idx}
          position={[idx === 0 ? -0.022 : 0.024, -0.024, footSide * 0.088]}
          rotation={[0, idx === 0 ? 0.12 : Math.PI + 0.12, 0]}
          scale={[1, 1, footSide]} // True left & right mirrored sneaker lasts!
        >
          {/* Honey gum-rubber outsole tread */}
          <mesh geometry={soleGeo} position={[0, -0.012, 0]} scale={[1.008, 0.46, 1.008]}>
            <meshStandardMaterial color="#965618" roughness={0.76} />
          </mesh>
          {/* Stitched vintage cream rubber cupsole */}
          <mesh geometry={soleGeo} position={[0, -0.002, 0]}>
            <meshStandardMaterial color="#DFD8CB" roughness={0.56} />
          </mesh>
          {/* Sculpted side-profile full-grain tumbled vintage leather upper (crisp contrast against white studio!) */}
          <mesh geometry={upperGeo} position={[0, 0.018, 0]}>
            <meshPhysicalMaterial
              color="#D8D0C2"
              map={pbr.leatherDiff}
              normalMap={pbr.leatherNor}
              normalScale={_norRich}
              roughnessMap={pbr.leatherRough}
              roughness={0.54}
              clearcoat={0.18}
              clearcoatRoughness={0.34}
            />
          </mesh>
          {/* Sleek low suede T-toe cap overlay */}
          <mesh position={[0.118, 0.036, 0]} scale={[1.25, 0.46, 0.96]}>
            <sphereGeometry args={[0.052, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshPhysicalMaterial
              color="#065F54"
              map={pbr.suedeDiff}
              normalMap={pbr.suedeNor}
              normalScale={_norDeep}
              roughness={0.92}
              sheen={0.5}
              sheenColor="#1A9486"
            />
          </mesh>
          {/* Recessed dark breathable textile ankle collar opening + dark padded collar rim */}
          <mesh position={[-0.098, 0.094, 0]} rotation={[0, 0, -0.14]} scale={[1.3, 1, 0.76]}>
            <cylinderGeometry args={[0.035, 0.032, 0.018, 20]} />
            <meshStandardMaterial color="#141822" roughness={0.94} />
          </mesh>
          {/* Padded curved leather tongue */}
          <RoundedBox args={[0.072, 0.014, 0.056]} radius={0.006} smoothness={3} position={[-0.012, 0.084, 0]} rotation={[0, 0, -0.45]}>
            <meshPhysicalMaterial color="#CFC6B7" map={pbr.leatherDiff} normalMap={pbr.leatherNor} roughness={0.56} />
          </RoundedBox>
          {/* Five realistic flat criss-cross woven cotton laces */}
          {[-0.018, 0.004, 0.026, 0.048, 0.07].map((lx, lIdx) => (
            <group key={lIdx} position={[lx, 0.078 - lIdx * 0.0075, 0]} rotation={[0, 0, -0.34]}>
              <mesh rotation={[0, 0.28, 0]}>
                <boxGeometry args={[0.0085, 0.0045, 0.066]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
              </mesh>
              <mesh rotation={[0, -0.28, 0]}>
                <boxGeometry args={[0.0085, 0.0045, 0.066]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
              </mesh>
            </group>
          ))}
          {/* Classic heritage forest-teal suede side stripes */}
          {[-0.049, 0.049].map((sz, sIdx) => (
            <RoundedBox key={sIdx} args={[0.102, 0.016, 0.007]} radius={0.0025} smoothness={2} position={[-0.005, 0.046, sz]} rotation={[0, 0, -0.22]}>
              <meshPhysicalMaterial color="#065F54" map={pbr.suedeDiff} normalMap={pbr.suedeNor} roughness={0.92} sheen={0.5} />
            </RoundedBox>
          ))}
          {/* Tailored ruby-crimson suede heel tab */}
          <mesh geometry={heelGeo} position={[-0.166, 0.072, 0]} rotation={[0, 0, 0.16]}>
            <meshPhysicalMaterial color="#B80D28" map={pbr.suedeDiff} normalMap={pbr.suedeNor} roughness={0.9} sheen={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 20. Sculpted Cork-Footbed Two-Strap Leather Sandals (Anatomical Mirrored Footbeds + Arched Straps + Brass Buckles) */
function SandalsMesh({ pbr }: ItemRenderProps) {
  const { footbedGeo, strapGeo } = useMemo(() => {
    const fb = new THREE.Shape();
    fb.moveTo(-0.15, -0.042);
    fb.quadraticCurveTo(-0.175, 0, -0.15, 0.044);
    fb.quadraticCurveTo(-0.04, 0.052, 0.04, 0.062);
    fb.quadraticCurveTo(0.155, 0.066, 0.178, 0.008);
    fb.quadraticCurveTo(0.18, -0.038, 0.128, -0.052);
    fb.quadraticCurveTo(0.02, -0.054, -0.05, -0.038);
    fb.closePath();

    const fGeo = new THREE.ExtrudeGeometry(fb, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 3,
      curveSegments: 22,
    });
    fGeo.rotateX(-Math.PI / 2);

    // Arched saddle-leather strap curving naturally over the instep (NOT a flat block!)
    const arcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.0, -0.056),
      new THREE.Vector3(0, 0.038, -0.036),
      new THREE.Vector3(0, 0.048, 0),
      new THREE.Vector3(0, 0.038, 0.036),
      new THREE.Vector3(0, 0.0, 0.056),
    ]);
    const stGeo = new THREE.TubeGeometry(arcCurve, 22, 0.018, 10, false);
    stGeo.scale(1.55, 0.48, 1);

    return { footbedGeo: fGeo, strapGeo: stGeo };
  }, []);

  useEffect(() => {
    return () => {
      footbedGeo.dispose();
      strapGeo.dispose();
    };
  }, [footbedGeo, strapGeo]);

  return (
    <group rotation={[0.16, 0.22, 0]} scale={0.96}>
      {[-1, 1].map((side, idx) => (
        <group
          key={idx}
          position={[0, -0.01, side * 0.088]}
          rotation={[0, side * 0.06, 0]}
          scale={[1, 1, side]}
        >
          {/* Dark EVA outsole */}
          <mesh geometry={footbedGeo} position={[0, -0.01, 0]} scale={[1.005, 0.42, 1.005]}>
            <meshStandardMaterial color="#161820" roughness={0.84} />
          </mesh>
          {/* Natural cork contoured footbed */}
          <mesh geometry={footbedGeo} position={[0, 0, 0]}>
            <meshStandardMaterial color="#B58044" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norDeep} roughnessMap={pbr.linenRough} roughness={0.9} />
          </mesh>
          {/* Soft tan suede footbed liner */}
          <mesh geometry={footbedGeo} position={[0, 0.018, 0]} scale={[0.92, 0.12, 0.92]}>
            <meshPhysicalMaterial color="#A87846" map={pbr.suedeDiff} normalMap={pbr.suedeNor} roughness={0.94} sheen={0.35} />
          </mesh>
          {/* Twin curved burnished cognac leather straps + brushed brass buckles */}
          {[-0.025, 0.062].map((sx, sIdx) => (
            <group key={sIdx} position={[sx, 0.018, 0]}>
              <mesh geometry={strapGeo}>
                <meshPhysicalMaterial
                  color="#C88A52"
                  map={pbr.brownLeatherDiff}
                  normalMap={pbr.brownLeatherNor}
                  normalScale={_norDeep}
                  roughnessMap={pbr.brownLeatherRough}
                  roughness={0.6}
                  clearcoat={0.24}
                />
              </mesh>
              <RoundedBox args={[0.026, 0.008, 0.022]} radius={0.0025} smoothness={2} position={[0, 0.028, 0.034]} rotation={[0.45, 0, 0]}>
                <meshPhysicalMaterial color="#E6BD54" metalness={0.96} roughness={0.16} envMapIntensity={2.05} />
              </RoundedBox>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/** 21. Sculpted Havana Tortoiseshell Acetate Wayfarer Sunglasses (Extruded Keyhole Frame + Polarized Curved Lenses!) */
function SunglassesMesh({ art }: ItemRenderProps) {
  const frameGeo = useMemo(() => {
    const f = new THREE.Shape();
    // Classic Wayfarer sculpted browline & keyhole bridge
    f.moveTo(-0.148, 0.044);
    f.quadraticCurveTo(-0.08, 0.052, -0.018, 0.036);
    f.quadraticCurveTo(0, 0.03, 0.018, 0.036);
    f.quadraticCurveTo(0.08, 0.052, 0.148, 0.044);
    f.quadraticCurveTo(0.156, 0.036, 0.144, -0.014);
    f.quadraticCurveTo(0.132, -0.048, 0.08, -0.048);
    f.quadraticCurveTo(0.032, -0.046, 0.019, 0.002);
    f.quadraticCurveTo(0, 0.014, -0.019, 0.002);
    f.quadraticCurveTo(-0.032, -0.046, -0.08, -0.048);
    f.quadraticCurveTo(-0.132, -0.048, -0.144, -0.014);
    f.quadraticCurveTo(-0.156, 0.036, -0.148, 0.044);
    f.closePath();

    // Left & right lens cutouts
    for (const side of [-1, 1]) {
      const cx = side * 0.08;
      const hole = new THREE.Path();
      hole.moveTo(cx - 0.048, 0.028);
      hole.quadraticCurveTo(cx, 0.034, cx + 0.048, 0.028);
      hole.quadraticCurveTo(cx + 0.052, -0.032, cx, -0.036);
      hole.quadraticCurveTo(cx - 0.052, -0.032, cx - 0.048, 0.028);
      hole.closePath();
      f.holes.push(hole);
    }

    return new THREE.ExtrudeGeometry(f, {
      depth: 0.009,
      bevelEnabled: true,
      bevelThickness: 0.0028,
      bevelSize: 0.0025,
      bevelSegments: 3,
      curveSegments: 20,
    });
  }, []);

  useEffect(() => () => frameGeo.dispose(), [frameGeo]);

  return (
    <group rotation={[0.24, -0.16, 0.04]}>
      {/* Sculpted polished Havana tortoiseshell front frame */}
      <mesh geometry={frameGeo} position={[0, 0, 0.068]}>
        <meshPhysicalMaterial map={art.tortoiseMap} roughness={0.07} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.95} />
      </mesh>
      {/* Polarized dark emerald-smoke recessed optical lenses */}
      {[-0.08, 0.08].map((lx, idx) => (
        <mesh key={idx} position={[lx, -0.003, 0.073]} scale={[1.18, 0.88, 1]}>
          <circleGeometry args={[0.042, 24]} />
          <meshPhysicalMaterial color="#0A2E2B" roughness={0.02} metalness={0.55} clearcoat={1} clearcoatRoughness={0.01} envMapIntensity={2.7} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* Signature twin miniature gold rivet pins on brow corners */}
      {[-0.132, 0.132].map((rx, idx) => (
        <mesh key={idx} position={[rx, 0.03, 0.08]}>
          <boxGeometry args={[0.011, 0.0032, 0.002]} />
          <meshPhysicalMaterial color="#EBC14E" metalness={0.97} roughness={0.14} envMapIntensity={2.1} />
        </mesh>
      ))}
      {/* Slim tapered tortoiseshell temples folded realistically */}
      {[-1, 1].map((side, idx) => (
        <RoundedBox
          key={idx}
          args={[0.008, 0.013, 0.21]}
          radius={0.0035}
          smoothness={2}
          position={[side * 0.142, 0.022, -0.034]}
          rotation={[0.04, side * -0.08, 0]}
        >
          <meshPhysicalMaterial map={art.tortoiseMap} roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.9} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** 22. Mechanical Swiss Chronometer Watch (Tapered Lugs, Fluted Bezel, Crown Guards, Domed Sapphire, Curved Stitched Strap!) */
function WatchMesh({ art, pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.78, 0.22, -0.06]}>
      {/* Curved tapered saddle-leather watch strap */}
      <mesh position={[0, -0.082, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1.05, 0.92, 0.42]}>
        <torusGeometry args={[0.086, 0.024, 14, 32]} />
        <meshPhysicalMaterial
          color="#BA7E48"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norDeep}
          roughnessMap={pbr.brownLeatherRough}
          roughness={0.6}
          clearcoat={0.22}
        />
      </mesh>
      {/* Brushed stainless tang buckle at bottom of strap loop */}
      <RoundedBox args={[0.036, 0.008, 0.022]} radius={0.002} smoothness={2} position={[0, -0.165, 0]}>
        <meshPhysicalMaterial color="#E2E7F0" metalness={0.97} roughness={0.14} envMapIntensity={2.1} />
      </RoundedBox>
      {/* Four sculpted beveled stainless case lugs */}
      {[-0.034, 0.034].map((lx) =>
        [-0.064, 0.064].map((lz) => (
          <RoundedBox key={`${lx}-${lz}`} args={[0.013, 0.018, 0.032]} radius={0.003} smoothness={2} position={[lx, -0.002, lz]} rotation={[lz > 0 ? 0.14 : -0.14, 0, 0]}>
            <meshPhysicalMaterial color="#DCE2EC" normalMap={pbr.brushedMetalNor} normalScale={_norMetal} metalness={0.97} roughness={0.16} envMapIntensity={2.15} />
          </RoundedBox>
        )),
      )}
      {/* Machined stainless watch case */}
      <mesh>
        <cylinderGeometry args={[0.066, 0.063, 0.022, 36]} />
        <meshPhysicalMaterial color="#DCE2EC" normalMap={pbr.brushedMetalNor} normalScale={_norMetal} metalness={0.97} roughness={0.16} envMapIntensity={2.15} />
      </mesh>
      {/* Polished chamfered bezel */}
      <mesh position={[0, 0.013, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.06, 0.006, 14, 36]} />
        <meshPhysicalMaterial color="#F1F5F9" metalness={0.99} roughness={0.06} envMapIntensity={2.4} />
      </mesh>
      {/* Swiss Guilloché Sunburst Dial with Date Window */}
      <mesh position={[0, 0.0135, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.056, 36]} />
        <meshPhysicalMaterial map={art.watchDialMap} roughness={0.12} metalness={0.22} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {/* Domed anti-reflective sapphire crystal glass */}
      <mesh position={[0, 0.008, 0]} scale={[1, 0.22, 1]}>
        <sphereGeometry args={[0.057, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
        <meshPhysicalMaterial
          color="#FFFFFF"
          transparent
          opacity={0.18}
          roughness={0.01}
          metalness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.01}
          envMapIntensity={3.0}
        />
      </mesh>
      {/* Crown guards + knurled winding crown */}
      <RoundedBox args={[0.014, 0.014, 0.026]} radius={0.003} smoothness={2} position={[0.064, 0, 0]}>
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.96} roughness={0.18} />
      </RoundedBox>
      <mesh position={[0.075, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0095, 0.0095, 0.013, 18]} />
        <meshPhysicalMaterial color="#E6EBF4" metalness={0.98} roughness={0.12} envMapIntensity={2.2} />
      </mesh>
    </group>
  );
}

/** 23. Sleek Compact Folding Umbrella in Fitted Sleeve (Slender Proportions, Ergonomic Handle, Auto Button & Curved Lanyard!) */
function UmbrellaMesh({ pbr }: ItemRenderProps) {
  const lanyardGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(0, -0.186, 0),
      new THREE.Vector3(0.022, -0.224, 0.01),
      new THREE.Vector3(0.014, -0.252, -0.004),
      new THREE.Vector3(-0.014, -0.248, -0.008),
      new THREE.Vector3(-0.018, -0.218, 0.004),
      new THREE.Vector3(0, -0.186, 0),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.0032, 8, false);
  }, []);

  useEffect(() => () => lanyardGeo.dispose(), [lanyardGeo]);

  return (
    <group rotation={[0.14, 0.22, Math.PI / 2 - 0.14]}>
      {/* Slender tapered waterproof canopy sleeve (true slim 50mm real-world diameter!) */}
      <mesh position={[0, 0.055, 0]}>
        <cylinderGeometry args={[0.024, 0.029, 0.275, 24]} />
        <meshPhysicalMaterial
          color="#C97906"
          map={pbr.linenDiff}
          normalMap={pbr.linenNor}
          normalScale={_norRich}
          roughnessMap={pbr.linenRough}
          roughness={0.46}
          clearcoat={0.28}
          clearcoatRoughness={0.28}
          sheen={0.25}
          sheenColor="#F5A623"
        />
      </mesh>
      {/* Crisp stitched closure wrap band */}
      <mesh position={[0, -0.005, 0]}>
        <cylinderGeometry args={[0.029, 0.0295, 0.028, 24]} />
        <meshPhysicalMaterial color="#A81024" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norSoft} roughness={0.56} />
      </mesh>
      {/* Brushed steel finial tip cap */}
      <mesh position={[0, 0.204, 0]}>
        <cylinderGeometry args={[0.007, 0.019, 0.024, 18]} />
        <meshPhysicalMaterial color="#E2E7F0" metalness={0.97} roughness={0.14} envMapIntensity={2.15} />
      </mesh>
      {/* Metallic shaft collar */}
      <mesh position={[0, -0.095, 0]}>
        <cylinderGeometry args={[0.018, 0.016, 0.024, 18]} />
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.96} roughness={0.16} envMapIntensity={2.0} />
      </mesh>
      {/* Sculpted ergonomic matte-walnut / rubberized cylindrical handle with auto-open button */}
      <mesh position={[0, -0.148, 0]}>
        <cylinderGeometry args={[0.018, 0.02, 0.084, 22]} />
        <meshPhysicalMaterial color="#46200B" roughness={0.28} clearcoat={0.62} clearcoatRoughness={0.18} envMapIntensity={1.3} />
      </mesh>
      <mesh position={[0, -0.128, 0.019]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.005, 14]} />
        <meshPhysicalMaterial color="#E2E7F0" metalness={0.97} roughness={0.14} envMapIntensity={2.1} />
      </mesh>
      {/* Real curved braided wrist lanyard loop */}
      <mesh geometry={lanyardGeo}>
        <meshStandardMaterial color="#181A22" roughness={0.86} />
      </mesh>
    </group>
  );
}

/** 24. Structured Trapezoid Burnished Saddle-Leather Dopp Kit (Tapered Cross-Section + Recessed Brass Zipper + Side Grab Loop) */
function DoppKitMesh({ pbr }: ItemRenderProps) {
  const doppGeo = useMemo(() => {
    // Classic structured trapezoid toiletry bag end profile (wide flat base tapering toward top zip)
    const s = new THREE.Shape();
    s.moveTo(-0.092, -0.064);
    s.lineTo(0.092, -0.064);
    s.quadraticCurveTo(0.104, -0.062, 0.098, -0.04);
    s.lineTo(0.066, 0.056);
    s.quadraticCurveTo(0.06, 0.068, 0.044, 0.068);
    s.lineTo(-0.044, 0.068);
    s.quadraticCurveTo(-0.06, 0.068, -0.066, 0.056);
    s.lineTo(-0.098, -0.04);
    s.quadraticCurveTo(-0.104, -0.062, -0.092, -0.064);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.305,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 4,
      curveSegments: 16,
    });
    g.rotateY(Math.PI / 2);
    g.translate(-0.1525, 0, 0);
    return g;
  }, []);

  useEffect(() => () => doppGeo.dispose(), [doppGeo]);

  return (
    <group rotation={[0.1, -0.14, 0]}>
      <mesh geometry={doppGeo}>
        <meshPhysicalMaterial
          color="#C88B54"
          map={pbr.brownLeatherDiff}
          normalMap={pbr.brownLeatherNor}
          normalScale={_norDeep}
          roughnessMap={pbr.brownLeatherRough}
          roughness={0.58}
          clearcoat={0.26}
          clearcoatRoughness={0.34}
          envMapIntensity={1.25}
        />
      </mesh>
      {/* Dark espresso textile zipper track + solid brass zipper teeth strip */}
      <RoundedBox args={[0.295, 0.01, 0.026]} radius={0.004} smoothness={2} position={[0, 0.08, 0]}>
        <meshStandardMaterial color="#1E120A" normalMap={pbr.denimNor} normalScale={_norSoft} roughness={0.85} />
      </RoundedBox>
      <RoundedBox args={[0.285, 0.006, 0.008]} radius={0.002} smoothness={2} position={[0, 0.086, 0]}>
        <meshPhysicalMaterial color="#E6BE54" metalness={0.96} roughness={0.18} envMapIntensity={2.05} />
      </RoundedBox>
      {/* Brass slider + leather zipper pull tab */}
      <RoundedBox args={[0.024, 0.01, 0.016]} radius={0.003} smoothness={2} position={[0.128, 0.09, 0]}>
        <meshPhysicalMaterial color="#EBC14E" metalness={0.97} roughness={0.14} envMapIntensity={2.1} />
      </RoundedBox>
      <RoundedBox args={[0.044, 0.006, 0.014]} radius={0.0025} smoothness={2} position={[0.156, 0.086, 0]} rotation={[0, 0, -0.22]}>
        <meshPhysicalMaterial color="#BA7D48" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} roughness={0.62} />
      </RoundedBox>
      {/* Side stitched leather grab loop */}
      <mesh position={[-0.172, 0.006, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1.25, 0.72, 1]}>
        <torusGeometry args={[0.028, 0.0065, 12, 22]} />
        <meshPhysicalMaterial color="#BA7D48" map={pbr.brownLeatherDiff} normalMap={pbr.brownLeatherNor} roughness={0.62} clearcoat={0.2} />
      </mesh>
    </group>
  );
}

/** 25. Authentic Tapered Skincare Squeeze Tube (Crimped Heat-Sealed Tail + Lofted Body + Flip-Top Cap + Minimalist Label!) */
function SunscreenMesh({ art }: ItemRenderProps) {
  const tubeGeo = useMemo(() => createSqueezeTubeGeometry(), []);
  useEffect(() => () => tubeGeo.dispose(), [tubeGeo]);

  return (
    <group rotation={[0.18, -0.18, 0.08]} position={[0, 0.015, 0]}>
      {/* Lofted matte-satin skincare squeeze tube transitioning from flat crimped top to circular shoulder */}
      <mesh geometry={tubeGeo}>
        <meshPhysicalMaterial
          map={art.sunscreenLabelMap}
          roughness={0.34}
          clearcoat={0.42}
          clearcoatRoughness={0.22}
          envMapIntensity={1.3}
        />
      </mesh>
      {/* Crisp heat-sealed crimped tail bar at very top */}
      <RoundedBox args={[0.162, 0.014, 0.009]} radius={0.002} smoothness={2} position={[0, 0.125, 0]}>
        <meshPhysicalMaterial color="#F4F0E8" roughness={0.42} clearcoat={0.25} />
      </RoundedBox>
      {/* Realistic bottom flip-top dispenser cap (tubes stand on their flip-top cap!) */}
      <mesh position={[0, -0.146, 0]}>
        <cylinderGeometry args={[0.032, 0.033, 0.046, 26]} />
        <meshPhysicalMaterial color="#F8F7F4" roughness={0.18} clearcoat={0.8} clearcoatRoughness={0.1} envMapIntensity={1.45} />
      </mesh>
      {/* Flip-top thumb recess notch */}
      <RoundedBox args={[0.024, 0.008, 0.006]} radius={0.002} smoothness={2} position={[0, -0.162, 0.031]}>
        <meshStandardMaterial color="#D4D4D8" roughness={0.45} />
      </RoundedBox>
    </group>
  );
}

/** 26. Precision Lathe-Turned Insulated Stainless Water Flask (Curved Shoulder, Steel Neck, Matte Cap + Handle Bail!) */
function WaterBottleMesh({ pbr, seed }: ItemRenderProps) {
  const { bodyGeo, neckGeo } = useMemo(() => {
    const bPts = [
      new THREE.Vector2(0.002, -0.165),
      new THREE.Vector2(0.048, -0.165),
      new THREE.Vector2(0.056, -0.154),
      new THREE.Vector2(0.056, 0.088),
      new THREE.Vector2(0.051, 0.114),
      new THREE.Vector2(0.038, 0.138),
      new THREE.Vector2(0.035, 0.145),
    ];
    const nPts = [
      new THREE.Vector2(0.035, 0.144),
      new THREE.Vector2(0.035, 0.164),
      new THREE.Vector2(0.033, 0.168),
    ];
    return {
      bodyGeo: new THREE.LatheGeometry(bPts, 32),
      neckGeo: new THREE.LatheGeometry(nPts, 28),
    };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      neckGeo.dispose();
    };
  }, [bodyGeo, neckGeo]);

  const colors = ['#0A4B78', '#065A42', '#9A1026', '#1F2937'];
  const bodyColor = colors[seed % colors.length];

  return (
    <group rotation={[0.14, 0.24, Math.PI / 2 - 0.16]}>
      {/* Smooth curved-shoulder powder-coated stainless flask */}
      <mesh geometry={bodyGeo}>
        <meshPhysicalMaterial
          color={bodyColor}
          roughnessMap={pbr.polyMicroRough}
          roughness={0.32}
          metalness={0.28}
          clearcoat={0.44}
          clearcoatRoughness={0.2}
          envMapIntensity={1.45}
        />
      </mesh>
      {/* Brushed stainless bottom rim ring */}
      <mesh position={[0, -0.162, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.053, 0.004, 10, 28]} />
        <meshPhysicalMaterial color="#DCE2EC" metalness={0.96} roughness={0.18} envMapIntensity={2.0} />
      </mesh>
      {/* Brushed stainless neck collar */}
      <mesh geometry={neckGeo}>
        <meshPhysicalMaterial color="#E2E7F0" normalMap={pbr.brushedMetalNor} normalScale={_norMetal} metalness={0.97} roughness={0.16} envMapIntensity={2.1} />
      </mesh>
      {/* Textured matte-black insulated screw lid */}
      <mesh position={[0, 0.186, 0]}>
        <cylinderGeometry args={[0.037, 0.037, 0.038, 28]} />
        <meshPhysicalMaterial color="#14161D" roughness={0.48} clearcoat={0.16} />
      </mesh>
      {/* Pivoting flexible carry loop bail */}
      <mesh position={[0, 0.205, 0]} rotation={[0.28, 0, 0]}>
        <torusGeometry args={[0.032, 0.0055, 12, 24, Math.PI]} />
        <meshStandardMaterial color="#1D2028" roughness={0.56} />
      </mesh>
    </group>
  );
}

/** 27. Slim Hardcover Moleskine-Style Linen Journal (Recessed Cream Pages, Spine Groove, Elastic Band, Curved Silk Ribbon!) */
function JournalMesh({ art, pbr }: ItemRenderProps) {
  const ribbonGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(-0.015, 0, 0.158),
      new THREE.Vector3(-0.022, -0.004, 0.192),
      new THREE.Vector3(-0.008, -0.006, 0.222),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.004, 8, false);
  }, []);

  useEffect(() => () => ribbonGeo.dispose(), [ribbonGeo]);

  return (
    <group rotation={[0.12, -0.14, 0]}>
      {/* Recessed cream acid-free paper block */}
      <RoundedBox args={[0.206, 0.02, 0.318]} radius={0.002} smoothness={2} position={[0.004, 0, 0]}>
        <meshStandardMaterial map={art.paperPagesMap} roughness={0.88} />
      </RoundedBox>
      {/* Slim overhanging hardcover boards */}
      <RoundedBox args={[0.22, 0.0042, 0.332]} radius={0.002} smoothness={3} position={[0, 0.0124, 0]}>
        <meshPhysicalMaterial color="#0A542B" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norDeep} roughnessMap={pbr.linenRough} roughness={0.88} sheen={0.22} />
      </RoundedBox>
      <RoundedBox args={[0.22, 0.0042, 0.332]} radius={0.002} smoothness={3} position={[0, -0.0124, 0]}>
        <meshPhysicalMaterial color="#0A542B" map={pbr.linenDiff} normalMap={pbr.linenNor} normalScale={_norDeep} roughnessMap={pbr.linenRough} roughness={0.88} sheen={0.22} />
      </RoundedBox>
      {/* Rounded cloth spine */}
      <mesh position={[-0.11, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0145, 0.0145, 0.33, 16, 1, false, Math.PI, Math.PI]} />
        <meshPhysicalMaterial color="#074221" normalMap={pbr.linenNor} normalScale={_norRich} roughness={0.88} />
      </mesh>
      {/* Taut woven black elastic closure strap */}
      <RoundedBox args={[0.015, 0.031, 0.338]} radius={0.002} smoothness={2} position={[0.072, 0, 0]}>
        <meshStandardMaterial color="#12141C" normalMap={pbr.knitNor} normalScale={_norSoft} roughness={0.85} />
      </RoundedBox>
      {/* Soft curved silk bookmark ribbon */}
      <mesh geometry={ribbonGeo} scale={[1.6, 0.4, 1]}>
        <meshPhysicalMaterial color="#D9A320" roughness={0.32} metalness={0.35} sheen={0.5} />
      </mesh>
    </group>
  );
}

/** 28. Sleek Minimalist Matte-Ceramic & Brushed-Aluminum Travel Meds / First-Aid Tin */
function MedsCaseMesh({ pbr }: ItemRenderProps) {
  return (
    <group rotation={[0.14, 0.16, 0]}>
      {/* Lower brushed satin-aluminum tin base */}
      <RoundedBox args={[0.245, 0.022, 0.168]} radius={0.009} smoothness={4} position={[0, -0.012, 0]}>
        <meshPhysicalMaterial
          color="#D2D8E2"
          normalMap={pbr.brushedMetalNor}
          normalScale={_norMetal}
          roughnessMap={pbr.brushedMetalRough}
          metalness={0.92}
          roughness={0.24}
          envMapIntensity={1.85}
        />
      </RoundedBox>
      {/* Subtle thin anodized crimson gasket seam */}
      <RoundedBox args={[0.247, 0.0045, 0.17]} radius={0.002} smoothness={2} position={[0, 0, 0]}>
        <meshStandardMaterial color="#B80C24" roughness={0.45} />
      </RoundedBox>
      {/* Upper matte-ivory ceramic-coated lid */}
      <RoundedBox args={[0.245, 0.02, 0.168]} radius={0.009} smoothness={4} position={[0, 0.012, 0]}>
        <meshPhysicalMaterial color="#F3F2EE" roughness={0.2} clearcoat={0.72} clearcoatRoughness={0.12} envMapIntensity={1.35} />
      </RoundedBox>
      {/* Refined small flush crimson medical cross emblem (realistic minimalist scale!) */}
      <RoundedBox args={[0.016, 0.003, 0.052]} radius={0.001} smoothness={2} position={[0, 0.023, 0]}>
        <meshPhysicalMaterial color="#C80C24" roughness={0.22} clearcoat={0.65} />
      </RoundedBox>
      <RoundedBox args={[0.018, 0.003, 0.016]} radius={0.001} smoothness={2} position={[-0.017, 0.023, 0]}>
        <meshPhysicalMaterial color="#C80C24" roughness={0.22} clearcoat={0.65} />
      </RoundedBox>
      <RoundedBox args={[0.018, 0.003, 0.016]} radius={0.001} smoothness={2} position={[0.017, 0.023, 0]}>
        <meshPhysicalMaterial color="#C80C24" roughness={0.22} clearcoat={0.65} />
      </RoundedBox>
    </group>
  );
}

/** 29. Unmapped Custom Item: Authentic Tapered Full-Grain Leather Luggage Tag with Buckle Strap */
function LeatherLuggageTagMesh({ pbr, seed }: ItemRenderProps) {
  const tagGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.132, -0.044);
    s.lineTo(-0.088, -0.078);
    s.lineTo(0.118, -0.078);
    s.quadraticCurveTo(0.134, -0.078, 0.134, -0.062);
    s.lineTo(0.134, 0.062);
    s.quadraticCurveTo(0.134, 0.078, 0.118, 0.078);
    s.lineTo(-0.088, 0.078);
    s.lineTo(-0.132, 0.044);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.009,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0025,
      bevelSegments: 3,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -0.0045, 0);
    return g;
  }, []);

  useEffect(() => () => tagGeo.dispose(), [tagGeo]);

  const tints = ['#16327C', '#9E1226', '#065A52', '#A8480E', '#4C1D95'];
  const baseColor = tints[seed % tints.length];

  return (
    <group rotation={[0.16, 0.18, 0]}>
      <mesh geometry={tagGeo}>
        <meshPhysicalMaterial
          color={baseColor}
          map={pbr.leatherDiff}
          normalMap={pbr.leatherNor}
          normalScale={_norDeep}
          roughnessMap={pbr.leatherRough}
          roughness={0.58}
          clearcoat={0.24}
        />
      </mesh>
      {/* Slim curved leather buckle loop */}
      <mesh position={[-0.168, 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.4, 0.62, 1]}>
        <torusGeometry args={[0.036, 0.005, 10, 24]} />
        <meshPhysicalMaterial color={baseColor} normalMap={pbr.leatherNor} normalScale={_norRich} roughness={0.6} clearcoat={0.2} />
      </mesh>
      {/* Mini brass buckle & grommet */}
      <RoundedBox args={[0.015, 0.012, 0.02]} radius={0.0025} smoothness={2} position={[-0.145, 0.003, 0]}>
        <meshPhysicalMaterial color="#E6BE54" metalness={0.96} roughness={0.16} envMapIntensity={2.05} />
      </RoundedBox>
      <mesh position={[-0.095, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.011, 0.018, 22]} />
        <meshPhysicalMaterial color="#E6BE54" metalness={0.96} roughness={0.16} envMapIntensity={2.05} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {/* Recessed cream paper address card */}
      <RoundedBox args={[0.15, 0.003, 0.098]} radius={0.001} smoothness={2} position={[0.026, 0.007, 0]}>
        <meshStandardMaterial color="#F7F4EC" roughness={0.86} />
      </RoundedBox>
    </group>
  );
}
