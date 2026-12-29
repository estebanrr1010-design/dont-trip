import { useEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { getProceduralTextures } from '../../engine/proceduralTextures';
import { getItemSkinTextures, type ItemSkinTextures } from '../../engine/itemTextures';
import type { AssetCategory } from '../../types';

interface ProceduralItemMeshProps {
  category: AssetCategory;
  label: string;
  castShadow?: boolean;
}

/**
 * Photorealistic 3D travel items meshed with multi-channel procedural PBR skin textures
 * (albedo + bump + roughness + metalness): full-grain pebbled leather, gold-foil embossed passport,
 * macro-woven chambray apparel, tumbled calfskin & suede low-top sneakers, acoustic knit headphones,
 * vulcanite & multi-coated optical rangefinder camera, tortoiseshell acetate sunglasses,
 * graphite braided USB-C cable, sunburst titanium watch, and powder-coated stainless flask.
 */
export function ProceduralItemMesh({
  category,
  label,
  castShadow = true,
}: ProceduralItemMeshProps) {
  const baseTextures = useMemo(() => getProceduralTextures(), []);
  const skin = useMemo(() => getItemSkinTextures(), []);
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

  const content = (() => {
    switch (category) {
      case 'passport':
        return <PassportMesh skin={skin} />;
      case 'headphones':
        return <HeadphonesMesh skin={skin} />;
      case 'laptop':
        return <LaptopMesh metalBump={baseTextures.brushedMetalBump} />;
      case 'camera':
        return <CameraMesh skin={skin} metalBump={baseTextures.brushedMetalBump} />;
      case 'shoes':
        return <SneakerMesh skin={skin} />;
      case 'sunglasses':
        return <SunglassesMesh skin={skin} />;
      case 'apparel':
        return <FoldedApparelMesh skin={skin} seed={hash} />;
      case 'toiletries':
        return <DoppKitMesh skin={skin} />;
      case 'charger':
        return <ChargerMesh skin={skin} />;
      case 'bottle':
        return <WaterBottleMesh skin={skin} seed={hash} />;
      case 'book':
        return <JournalMesh skin={skin} seed={hash} />;
      case 'watch':
        return <WatchMesh skin={skin} />;
      case 'token':
      default:
        return <LeatherLuggageTagMesh skin={skin} seed={hash} />;
    }
  })();

  return <group ref={groupRef}>{content}</group>;
}

/** 1. Pebbled diplomatic-navy leather passport with crisp gold-foil top face & layered pages */
function PassportMesh({ skin }: { skin: ItemSkinTextures }) {
  return (
    <group rotation={[0.14, -0.16, 0.04]}>
      {/* Cream layered paper block recessed inside covers */}
      <RoundedBox args={[0.255, 0.022, 0.345]} radius={0.004} smoothness={2} receiveShadow>
        <meshStandardMaterial
          map={skin.paperPagesMap}
          roughness={0.92}
          metalness={0.01}
        />
      </RoundedBox>
      {/* Rounded pebbled diplomatic-navy leather top board */}
      <RoundedBox
        args={[0.272, 0.009, 0.365]}
        radius={0.003}
        smoothness={2}
        position={[0, 0.015, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#12203A"
          bumpMap={skin.pebbledLeatherBump}
          bumpScale={0.005}
          roughness={0.72}
          metalness={0.03}
        />
      </RoundedBox>
      {/* Top-face ONLY gold-foil embossed leather panel (dedicated metalnessMap so only gold gleams!) */}
      <mesh position={[0, 0.0201, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.264, 0.357]} />
        <meshStandardMaterial
          map={skin.passportCoverMap}
          bumpMap={skin.passportCoverBump}
          bumpScale={0.0065}
          roughnessMap={skin.passportCoverRoughness}
          metalnessMap={skin.passportCoverMetalness}
          roughness={0.72}
          metalness={0.86}
          envMapIntensity={1.25}
        />
      </mesh>
      {/* Rounded stitched spine */}
      <mesh position={[-0.135, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.019, 0.019, 0.365, 16, 1, false, Math.PI, Math.PI]} />
        <meshStandardMaterial
          color="#111E36"
          bumpMap={skin.pebbledLeatherBump}
          bumpScale={0.005}
          roughness={0.7}
        />
      </mesh>
      {/* Bottom leather board */}
      <RoundedBox
        args={[0.272, 0.008, 0.365]}
        radius={0.003}
        smoothness={2}
        position={[0, -0.015, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#111E36"
          bumpMap={skin.pebbledLeatherBump}
          bumpScale={0.005}
          roughness={0.74}
        />
      </RoundedBox>
    </group>
  );
}

/** 2. AirPods Max-inspired anodized Space-Titanium headphones with sculpted canopy & acoustic knit cups */
function HeadphonesMesh({ skin }: { skin: ItemSkinTextures }) {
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

  useEffect(() => {
    return () => {
      bandGeo.dispose();
    };
  }, [bandGeo]);

  return (
    <group position={[0, -0.045, 0]} rotation={[0.14, 0.26, -0.04]}>
      {/* Sculpted wide knitted headband canopy (flattened in Y, broadened in Z for authentic silhouette) */}
      <mesh geometry={bandGeo} scale={[1, 0.94, 1.55]} receiveShadow>
        <meshStandardMaterial
          color="#5F6572"
          map={skin.acousticMeshMap}
          roughness={0.76}
          metalness={0.14}
          bumpMap={skin.acousticMeshBump}
          bumpScale={0.007}
        />
      </mesh>
      {/* Brushed stainless dual headband frame rails */}
      {[-0.026, 0.026].map((rz, idx) => (
        <mesh key={idx} geometry={bandGeo} position={[0, 0, rz]} scale={[1.01, 0.95, 0.32]}>
          <meshStandardMaterial color="#BFC4CE" metalness={0.88} roughness={0.22} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.144, -0.018, 0]} rotation={[0, 0, side * 0.1]}>
          {/* Joined brushed-titanium telescoping yoke stem */}
          <mesh position={[side * 0.004, 0.056, 0]}>
            <cylinderGeometry args={[0.013, 0.015, 0.072, 16]} />
            <meshStandardMaterial color="#C8CDD6" metalness={0.9} roughness={0.18} />
          </mesh>
          {/* Pivot hinge collar */}
          <mesh position={[side * 0.006, 0.026, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.017, 0.017, 0.032, 16]} />
            <meshStandardMaterial color="#AEB4BF" metalness={0.88} roughness={0.22} />
          </mesh>
          {/* Enclosed bead-blasted Space-Titanium anodized aluminum ear cup */}
          <mesh rotation={[0, 0, Math.PI / 2]} scale={[1.18, 1, 0.94]} receiveShadow>
            <cylinderGeometry args={[0.088, 0.08, 0.048, 30]} />
            <meshPhysicalMaterial
              color="#767C88"
              metalness={0.82}
              roughness={0.25}
              clearcoat={0.22}
              bumpMap={skin.powderCoatBump}
              bumpScale={0.002}
            />
          </mesh>
          {/* Subtle chamfered outer earcup cap */}
          <mesh
            position={[side * 0.024, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
            scale={[1.12, 1, 0.88]}
          >
            <cylinderGeometry args={[0.072, 0.078, 0.008, 28]} />
            <meshPhysicalMaterial
              color="#868C98"
              metalness={0.84}
              roughness={0.22}
              clearcoat={0.26}
            />
          </mesh>
          {/* Textured dark acoustic-knit memory-foam ear cushion */}
          <mesh
            position={[-side * 0.03, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
            scale={[1.18, 1, 0.94]}
            receiveShadow
          >
            <torusGeometry args={[0.064, 0.025, 18, 28]} />
            <meshStandardMaterial
              map={skin.acousticMeshMap}
              color="#4C505C"
              roughness={0.92}
              metalness={0.02}
              bumpMap={skin.acousticMeshBump}
              bumpScale={0.01}
            />
          </mesh>
          {/* Inner dark acoustic baffle */}
          <mesh position={[-side * 0.026, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.058, 0.058, 0.014, 22]} />
            <meshStandardMaterial
              color="#22252C"
              roughness={0.95}
              bumpMap={skin.acousticMeshBump}
              bumpScale={0.006}
            />
          </mesh>
          {/* Digital Crown dial on right earcup */}
          {side === 1 && (
            <mesh position={[0.016, 0.064, 0.044]} rotation={[0, 0, 0.36]}>
              <cylinderGeometry args={[0.014, 0.014, 0.015, 16]} />
              <meshStandardMaterial color="#D6DAE2" metalness={0.92} roughness={0.16} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/** 3. Unibody bead-blasted aluminum MacBook with precision hinge & rubber foot pads */
function LaptopMesh({ metalBump }: { metalBump: THREE.CanvasTexture }) {
  return (
    <group rotation={[0.1, 0.14, 0]}>
      <RoundedBox args={[0.46, 0.026, 0.32]} radius={0.011} smoothness={4} receiveShadow>
        <meshPhysicalMaterial
          color="#D2D6DD"
          metalness={0.82}
          roughness={0.26}
          bumpMap={metalBump}
          bumpScale={0.0018}
          clearcoat={0.2}
        />
      </RoundedBox>
      {/* Clamshell lid seam hairline */}
      <mesh position={[0, 0.002, 0]}>
        <boxGeometry args={[0.462, 0.0025, 0.322]} />
        <meshStandardMaterial color="#8E929B" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Recessed glossy Apple-inspired minimalist mirror emblem */}
      <mesh position={[0, 0.0138, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.032, 24]} />
        <meshPhysicalMaterial color="#B5BAC4" metalness={0.95} roughness={0.08} clearcoat={1} />
      </mesh>
      {/* Front thumb scoop */}
      <mesh position={[0, 0.004, 0.158]}>
        <boxGeometry args={[0.082, 0.008, 0.009]} />
        <meshStandardMaterial color="#7C8089" metalness={0.7} roughness={0.35} />
      </mesh>
    </group>
  );
}

/** 4. Leica-inspired rangefinder camera with vulcanite leatherette & convex multi-coated optical lens */
function CameraMesh({
  skin,
  metalBump,
}: {
  skin: ItemSkinTextures;
  metalBump: THREE.CanvasTexture;
}) {
  return (
    <group rotation={[0.16, -0.26, 0]}>
      {/* Textured vulcanite pebbled leatherette body */}
      <RoundedBox args={[0.33, 0.185, 0.115]} radius={0.026} smoothness={5} receiveShadow>
        <meshStandardMaterial
          map={skin.vulcaniteMap}
          color="#FFFFFF"
          roughness={0.78}
          metalness={0.06}
          bumpMap={skin.vulcaniteBump}
          bumpScale={0.011}
        />
      </RoundedBox>
      {/* Brushed satin-silver brass top deck */}
      <RoundedBox
        args={[0.326, 0.048, 0.112]}
        radius={0.016}
        smoothness={4}
        position={[0, 0.072, 0]}
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#CFD3DC"
          metalness={0.86}
          roughness={0.22}
          bumpMap={metalBump}
          bumpScale={0.002}
          clearcoat={0.22}
        />
      </RoundedBox>
      {/* Bottom chrome baseplate */}
      <RoundedBox
        args={[0.324, 0.02, 0.11]}
        radius={0.008}
        smoothness={3}
        position={[0, -0.084, 0]}
      >
        <meshStandardMaterial color="#C6CAD2" metalness={0.88} roughness={0.24} />
      </RoundedBox>
      {/* Knurled shutter speed & ISO dials */}
      <mesh position={[0.095, 0.108, 0]}>
        <cylinderGeometry args={[0.025, 0.027, 0.024, 20]} />
        <meshStandardMaterial color="#C8CCD4" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0.032, 0.103, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.015, 18]} />
        <meshStandardMaterial color="#25272C" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* Optical viewfinder window */}
      <mesh position={[-0.088, 0.072, 0.056]}>
        <boxGeometry args={[0.048, 0.028, 0.006]} />
        <meshPhysicalMaterial color="#121C2A" metalness={0.15} roughness={0.04} clearcoat={1} />
      </mesh>
      {/* Signature subtle red dot */}
      <mesh position={[0.092, 0.038, 0.058]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.004, 16]} />
        <meshStandardMaterial color="#C83832" roughness={0.32} />
      </mesh>
      {/* Stepped machined lens barrel with recessed filter bezel & curved glass dome */}
      <group position={[-0.01, -0.008, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[0.072, 0.076, 0.085, 28]} />
          <meshStandardMaterial color="#1A1C21" metalness={0.64} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.018, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.026, 28]} />
          <meshStandardMaterial
            color="#C8CCD4"
            metalness={0.86}
            roughness={0.24}
            bumpMap={skin.braidedCableBump}
            bumpScale={0.0035}
          />
        </mesh>
        {/* Recessed matte-black anodized lens bezel ring */}
        <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.062, 0.009, 14, 32]} />
          <meshStandardMaterial color="#14161B" metalness={0.55} roughness={0.36} />
        </mesh>
        {/* Multi-coated optical iris element */}
        <mesh position={[0, 0.041, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.058, 28]} />
          <meshPhysicalMaterial
            map={skin.cameraLensMap}
            metalness={0.2}
            roughness={0.05}
            clearcoat={1}
            clearcoatRoughness={0.03}
            envMapIntensity={1.9}
          />
        </mesh>
        {/* Subtle convex glass dome catch-light */}
        <mesh position={[0, 0.038, 0]} scale={[1, 0.24, 1]}>
          <sphereGeometry args={[0.056, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
          <meshPhysicalMaterial
            color="#D6E8FF"
            transparent
            opacity={0.18}
            roughness={0.02}
            metalness={0.08}
            clearcoat={1}
            envMapIntensity={2.2}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

/** 5. Sculpted tumbled-calfskin & taupe-suede luxury low-top sneakers (rich contrast on white studio) */
function SneakerMesh({ skin }: { skin: ItemSkinTextures }) {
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

  useEffect(() => {
    return () => {
      soleGeo.dispose();
    };
  }, [soleGeo]);

  return (
    <group rotation={[0.14, 0.34, 0]} scale={0.94}>
      {[-0.092, 0.092].map((offsetZ, idx) => (
        <group
          key={idx}
          position={[idx === 0 ? -0.015 : 0.015, 0, offsetZ]}
          rotation={[0, idx === 0 ? 0.07 : Math.PI + 0.07, 0]}
        >
          {/* Rich natural caramel-gum rubber outsole */}
          <mesh geometry={soleGeo} position={[0, -0.056, 0]} receiveShadow>
            <meshStandardMaterial
              color="#A48258"
              roughness={0.84}
              bumpMap={skin.suedeBump}
              bumpScale={0.004}
            />
          </mesh>
          {/* Warm cream stitched cupsole midsole */}
          <mesh geometry={soleGeo} position={[0, -0.034, 0]} scale={[0.985, 0.72, 0.985]} receiveShadow>
            <meshStandardMaterial color="#E5E0D5" roughness={0.72} />
          </mesh>
          {/* Warm oat-stone tumbled calfskin upper (reads crisply against #FAFAFC studio!) */}
          <RoundedBox
            args={[0.27, 0.088, 0.114]}
            radius={0.038}
            smoothness={5}
            position={[-0.02, 0.024, 0]}
            receiveShadow
          >
            <meshStandardMaterial
              color="#D4CDC1"
              map={skin.tumbledLeatherMap}
              roughness={0.62}
              bumpMap={skin.tumbledLeatherBump}
              bumpScale={0.007}
            />
          </RoundedBox>
          {/* Contrasting warm taupe suede side overlay quarter */}
          <RoundedBox
            args={[0.155, 0.048, 0.118]}
            radius={0.02}
            smoothness={3}
            position={[-0.04, 0.012, 0]}
          >
            <meshStandardMaterial
              color="#B8AEA0"
              roughness={0.92}
              bumpMap={skin.suedeBump}
              bumpScale={0.008}
            />
          </RoundedBox>
          {/* Curved fuzzy taupe suede toe-box */}
          <mesh position={[0.105, 0.008, 0]} scale={[1.35, 0.68, 1.02]} receiveShadow>
            <sphereGeometry args={[0.056, 20, 16]} />
            <meshStandardMaterial
              color="#AEA292"
              roughness={0.94}
              bumpMap={skin.suedeBump}
              bumpScale={0.009}
            />
          </mesh>
          {/* Sculpted ankle collar */}
          <RoundedBox
            args={[0.132, 0.06, 0.11]}
            radius={0.028}
            smoothness={4}
            position={[-0.088, 0.062, 0]}
            receiveShadow
          >
            <meshStandardMaterial
              color="#CFC7BA"
              map={skin.tumbledLeatherMap}
              roughness={0.68}
              bumpMap={skin.tumbledLeatherBump}
              bumpScale={0.005}
            />
          </RoundedBox>
          {/* Padded collar rim + recessed dark interior lining */}
          <mesh position={[-0.082, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.22, 0.84, 1]}>
            <torusGeometry args={[0.038, 0.012, 12, 22]} />
            <meshStandardMaterial color="#DFD9CD" roughness={0.78} />
          </mesh>
          <mesh position={[-0.082, 0.088, 0]} scale={[1.18, 1, 0.8]}>
            <cylinderGeometry args={[0.034, 0.032, 0.008, 18]} />
            <meshStandardMaterial color="#57514B" roughness={0.95} />
          </mesh>
          {/* Rich espresso suede heel tab */}
          <RoundedBox
            args={[0.034, 0.054, 0.086]}
            radius={0.012}
            smoothness={3}
            position={[-0.148, 0.05, 0]}
          >
            <meshStandardMaterial
              color="#3C3631"
              roughness={0.92}
              bumpMap={skin.suedeBump}
              bumpScale={0.009}
            />
          </RoundedBox>
          {/* Raised padded tongue + crisp ivory cotton laces */}
          <RoundedBox
            args={[0.068, 0.024, 0.068]}
            radius={0.01}
            smoothness={3}
            position={[0.015, 0.074, 0]}
            rotation={[0, 0, -0.35]}
          >
            <meshStandardMaterial color="#C8C0B2" roughness={0.82} />
          </RoundedBox>
          {[0.005, 0.036, 0.066].map((lx, lIdx) => (
            <RoundedBox
              key={lIdx}
              args={[0.015, 0.008, 0.074]}
              radius={0.003}
              smoothness={2}
              position={[lx, 0.072 - lIdx * 0.007, 0]}
            >
              <meshStandardMaterial
                color="#F2EFE8"
                roughness={0.92}
                bumpMap={skin.fabricWeaveBump}
                bumpScale={0.006}
              />
            </RoundedBox>
          ))}
        </group>
      ))}
    </group>
  );
}

/** 6. Hand-polished tortoiseshell acetate sunglasses with gold rivets & polarized lenses */
function SunglassesMesh({ skin }: { skin: ItemSkinTextures }) {
  return (
    <group rotation={[0.26, -0.15, 0.04]}>
      {[-0.088, 0.088].map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0.05]}>
          <RoundedBox args={[0.138, 0.098, 0.019]} radius={0.03} smoothness={5} receiveShadow>
            <meshPhysicalMaterial
              map={skin.tortoiseMap}
              roughness={0.14}
              metalness={0.04}
              clearcoat={1}
              clearcoatRoughness={0.06}
            />
          </RoundedBox>
          {/* Gradient dark green-charcoal polarized lens */}
          <RoundedBox
            args={[0.114, 0.076, 0.022]}
            radius={0.024}
            smoothness={4}
            position={[0, 0, 0.001]}
          >
            <meshPhysicalMaterial
              color="#1A2420"
              roughness={0.05}
              metalness={0.26}
              clearcoat={1}
              envMapIntensity={1.85}
            />
          </RoundedBox>
          {/* Tiny gold hinge pin rivets */}
          <mesh position={[idx === 0 ? -0.058 : 0.058, 0.026, 0.01]}>
            <boxGeometry args={[0.011, 0.004, 0.003]} />
            <meshStandardMaterial color="#D8BC7E" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>
      ))}
      <RoundedBox args={[0.054, 0.018, 0.017]} radius={0.006} smoothness={3} position={[0, 0.018, 0.05]}>
        <meshPhysicalMaterial map={skin.tortoiseMap} roughness={0.15} clearcoat={1} />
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
          <meshPhysicalMaterial map={skin.tortoiseMap} roughness={0.16} clearcoat={0.95} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** 7. Soft woven chambray / cashmere folded garment stack with macro-readable warp-weft fabric skin */
function FoldedApparelMesh({ skin, seed }: { skin: ItemSkinTextures; seed: number }) {
  const palettes: [string, string, string][] = [
    ['#54708C', '#B8ADA0', '#384D63'], // Deep chambray over warm oatmeal cashmere
    ['#486157', '#C2B8AA', '#30433B'], // Deep sage linen over sand cotton
    ['#756051', '#8C99A8', '#4F4036'], // Espresso merino over slate chambray
    ['#3F4A5E', '#BCB2A4', '#293242'], // Navy knit over warm stone
  ];
  const [topColor, baseColor, shadowColor] = palettes[seed % palettes.length];

  return (
    <group rotation={[0.1, 0.12, 0]}>
      {/* Lower folded sweater/trouser with real macro woven yarn texture */}
      <RoundedBox
        args={[0.38, 0.064, 0.31]}
        radius={0.028}
        smoothness={5}
        position={[0, -0.028, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          color={baseColor}
          map={skin.fabricWeaveMap}
          bumpMap={skin.fabricWeaveBump}
          bumpScale={0.013}
          roughnessMap={skin.fabricWeaveRoughness}
          roughness={0.96}
          metalness={0.01}
        />
      </RoundedBox>
      {/* Upper folded collared chambray shirt */}
      <RoundedBox
        args={[0.345, 0.052, 0.275]}
        radius={0.024}
        smoothness={5}
        position={[0.005, 0.028, 0.004]}
        rotation={[0, 0.04, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          color={topColor}
          map={skin.fabricWeaveMap}
          bumpMap={skin.fabricWeaveBump}
          bumpScale={0.014}
          roughnessMap={skin.fabricWeaveRoughness}
          roughness={0.96}
          metalness={0.01}
        />
      </RoundedBox>
      {/* Tailored V-collar lapels + shadowed neck cavity + stitched placket + pearlescent buttons */}
      <group position={[0.005, 0.055, -0.072]} rotation={[0, 0.04, 0]}>
        {/* Dark shadow collar opening recess for crisp three-dimensional depth */}
        <mesh position={[0, -0.001, -0.006]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.046, 20]} />
          <meshStandardMaterial color={shadowColor} roughness={0.98} />
        </mesh>
        <RoundedBox
          args={[0.088, 0.016, 0.06]}
          radius={0.007}
          smoothness={3}
          position={[-0.048, 0.003, 0.016]}
          rotation={[0.08, -0.36, -0.06]}
        >
          <meshStandardMaterial
            color={topColor}
            map={skin.fabricWeaveMap}
            bumpMap={skin.fabricWeaveBump}
            bumpScale={0.011}
            roughness={0.95}
          />
        </RoundedBox>
        <RoundedBox
          args={[0.088, 0.016, 0.06]}
          radius={0.007}
          smoothness={3}
          position={[0.048, 0.003, 0.016]}
          rotation={[0.08, 0.36, 0.06]}
        >
          <meshStandardMaterial
            color={topColor}
            map={skin.fabricWeaveMap}
            bumpMap={skin.fabricWeaveBump}
            bumpScale={0.011}
            roughness={0.95}
          />
        </RoundedBox>
        {/* Center placket & subtle shadow seam + pearlescent buttons */}
        <RoundedBox args={[0.034, 0.007, 0.165]} radius={0.002} smoothness={2} position={[0, 0, 0.098]}>
          <meshStandardMaterial
            color={topColor}
            map={skin.fabricWeaveMap}
            bumpMap={skin.fabricWeaveBump}
            bumpScale={0.01}
            roughness={0.95}
          />
        </RoundedBox>
        {[0.055, 0.118].map((bz, idx) => (
          <mesh key={idx} position={[0, 0.0055, bz]}>
            <cylinderGeometry args={[0.0095, 0.0095, 0.0045, 16]} />
            <meshPhysicalMaterial
              color="#F5F2EB"
              roughness={0.22}
              metalness={0.14}
              clearcoat={0.75}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** 8. Full-grain saddle-tan pebbled leather Dopp Kit with antique brass zipper */
function DoppKitMesh({ skin }: { skin: ItemSkinTextures }) {
  return (
    <group rotation={[0.08, -0.14, 0]}>
      <RoundedBox args={[0.36, 0.162, 0.215]} radius={0.046} smoothness={5} receiveShadow>
        <meshStandardMaterial
          map={skin.pebbledLeatherMap}
          bumpMap={skin.pebbledLeatherBump}
          bumpScale={0.009}
          roughnessMap={skin.pebbledLeatherRoughness}
          roughness={0.74}
          metalness={0.04}
        />
      </RoundedBox>
      {/* Woven zipper gusset & brushed brass zipper pull */}
      <RoundedBox args={[0.31, 0.012, 0.03]} radius={0.004} smoothness={2} position={[0, 0.082, 0]}>
        <meshStandardMaterial color="#38302A" roughness={0.88} />
      </RoundedBox>
      <RoundedBox args={[0.038, 0.014, 0.024]} radius={0.004} smoothness={2} position={[0.13, 0.089, 0]}>
        <meshStandardMaterial color="#D6BE8E" metalness={0.88} roughness={0.22} />
      </RoundedBox>
      {/* Leather side grab loop */}
      <mesh position={[-0.19, 0.01, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.032, 0.009, 12, 20]} />
        <meshStandardMaterial
          map={skin.pebbledLeatherMap}
          bumpMap={skin.pebbledLeatherBump}
          bumpScale={0.006}
          roughness={0.72}
        />
      </mesh>
    </group>
  );
}

/** 9. Anodized silver-slate GaN USB-C adapter + connected graphite braided cable with machined USB-C plugs */
function ChargerMesh({ skin }: { skin: ItemSkinTextures }) {
  return (
    <group rotation={[0.16, 0.24, 0]}>
      {/* Bead-blasted Space-Silver anodized GaN charger brick (crisp contrast against white studio) */}
      <RoundedBox
        args={[0.145, 0.084, 0.145]}
        radius={0.022}
        smoothness={5}
        position={[-0.088, 0, 0]}
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#C2C7D1"
          roughness={0.28}
          metalness={0.62}
          clearcoat={0.28}
          bumpMap={skin.powderCoatBump}
          bumpScale={0.002}
        />
      </RoundedBox>
      {/* Dark matte front port faceplate + dual USB-C ports */}
      <RoundedBox
        args={[0.01, 0.062, 0.104]}
        radius={0.004}
        smoothness={2}
        position={[-0.015, 0, 0]}
      >
        <meshStandardMaterial color="#2A2D34" roughness={0.55} metalness={0.18} />
      </RoundedBox>
      {/* Fold-out metal prongs on left side */}
      {[-0.026, 0.026].map((pz, idx) => (
        <mesh key={idx} position={[-0.18, 0, pz]}>
          <boxGeometry args={[0.044, 0.008, 0.022]} />
          <meshStandardMaterial color="#D2D6DE" metalness={0.92} roughness={0.16} />
        </mesh>
      ))}
      {/* Plugged-in anodized USB-C head + connecting stem linking brick to coiled cable */}
      <RoundedBox args={[0.04, 0.022, 0.028]} radius={0.005} smoothness={2} position={[0.008, 0, 0]}>
        <meshStandardMaterial color="#585D68" metalness={0.78} roughness={0.26} />
      </RoundedBox>
      <mesh position={[0.036, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.01, 0.01, 0.03, 14]} />
        <meshStandardMaterial color="#383C45" roughness={0.82} />
      </mesh>
      {/* Neatly coiled dark-graphite braided USB-C cable */}
      <group position={[0.118, -0.004, 0.006]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh receiveShadow>
          <torusGeometry args={[0.086, 0.0135, 14, 32]} />
          <meshStandardMaterial
            color="#3D414B"
            roughness={0.86}
            bumpMap={skin.braidedCableBump}
            bumpScale={0.009}
          />
        </mesh>
        <mesh position={[0, 0, -0.022]} receiveShadow>
          <torusGeometry args={[0.082, 0.0135, 14, 32]} />
          <meshStandardMaterial
            color="#343841"
            roughness={0.86}
            bumpMap={skin.braidedCableBump}
            bumpScale={0.009}
          />
        </mesh>
        {/* Brushed-leather cable keeper strap */}
        <RoundedBox args={[0.034, 0.028, 0.048]} radius={0.006} smoothness={2} position={[0.084, 0, -0.011]}>
          <meshStandardMaterial color="#96836E" roughness={0.68} bumpMap={skin.pebbledLeatherBump} bumpScale={0.005} />
        </RoundedBox>
        {/* Free anodized USB-C connector head tucked into strap */}
        <RoundedBox args={[0.026, 0.042, 0.022]} radius={0.005} smoothness={2} position={[0.068, 0.056, 0.002]} rotation={[0, 0, -0.6]}>
          <meshStandardMaterial color="#B5BAC4" metalness={0.88} roughness={0.22} />
        </RoundedBox>
      </group>
    </group>
  );
}

/** 10. Powder-coated matte insulated stainless flask with brushed neck & leakproof loop cap */
function WaterBottleMesh({ skin, seed }: { skin: ItemSkinTextures; seed: number }) {
  const colors = ['#4F6A62', '#333842', '#BCAE9E', '#485B73'];
  const bodyColor = colors[seed % colors.length];
  return (
    <group rotation={[0.14, 0.25, Math.PI / 2 - 0.16]}>
      <mesh receiveShadow>
        <cylinderGeometry args={[0.072, 0.072, 0.34, 28]} />
        <meshStandardMaterial
          color={bodyColor}
          roughness={0.58}
          metalness={0.14}
          bumpMap={skin.powderCoatBump}
          bumpScale={0.004}
        />
      </mesh>
      <mesh position={[0, 0.195, 0]}>
        <cylinderGeometry args={[0.052, 0.072, 0.05, 28]} />
        <meshStandardMaterial color="#D4D8DF" metalness={0.88} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.238, 0]}>
        <cylinderGeometry args={[0.052, 0.052, 0.044, 24]} />
        <meshStandardMaterial
          color="#23252A"
          roughness={0.62}
          bumpMap={skin.vulcaniteBump}
          bumpScale={0.003}
        />
      </mesh>
      <mesh position={[0, 0.274, 0]}>
        <torusGeometry args={[0.032, 0.007, 12, 20, Math.PI]} />
        <meshStandardMaterial color="#2C2E34" roughness={0.52} />
      </mesh>
    </group>
  );
}

/** 11. Textured woven linen hardcover travel journal with visible layered cream paper edges & elastic strap */
function JournalMesh({ skin, seed }: { skin: ItemSkinTextures; seed: number }) {
  const colors = ['#B3A38E', '#2A2F38', '#526359', '#7B6151'];
  const cover = colors[seed % colors.length];
  return (
    <group rotation={[0.1, -0.14, 0]}>
      {/* Exposed cream layered page block nestled cleanly between separate top & bottom boards */}
      <RoundedBox args={[0.246, 0.042, 0.336]} radius={0.004} smoothness={2} position={[0.004, 0, 0]} receiveShadow>
        <meshStandardMaterial map={skin.paperPagesMap} roughness={0.92} />
      </RoundedBox>
      {/* Top woven linen board */}
      <RoundedBox
        args={[0.264, 0.01, 0.354]}
        radius={0.004}
        smoothness={3}
        position={[0, 0.026, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          color={cover}
          map={skin.fabricWeaveMap}
          bumpMap={skin.fabricWeaveBump}
          bumpScale={0.01}
          roughness={0.9}
        />
      </RoundedBox>
      {/* Bottom woven linen board */}
      <RoundedBox
        args={[0.264, 0.01, 0.354]}
        radius={0.004}
        smoothness={3}
        position={[0, -0.026, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          color={cover}
          map={skin.fabricWeaveMap}
          bumpMap={skin.fabricWeaveBump}
          bumpScale={0.01}
          roughness={0.9}
        />
      </RoundedBox>
      {/* Rounded bookcloth spine */}
      <mesh position={[-0.13, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.031, 0.031, 0.354, 16, 1, false, Math.PI, Math.PI]} />
        <meshStandardMaterial
          color={cover}
          map={skin.fabricWeaveMap}
          bumpMap={skin.fabricWeaveBump}
          bumpScale={0.009}
          roughness={0.9}
        />
      </mesh>
      {/* Moleskine-style elastic closure strap */}
      <mesh position={[0.088, 0, 0]}>
        <boxGeometry args={[0.02, 0.064, 0.358]} />
        <meshStandardMaterial color="#25272C" roughness={0.88} />
      </mesh>
    </group>
  );
}

/** 12. Brushed-titanium horology wristwatch angled toward camera with lugs, bezel & sunburst 10:10 dial */
function WatchMesh({ skin }: { skin: ItemSkinTextures }) {
  return (
    <group rotation={[0.84, 0.22, -0.08]}>
      {/* Curved full-grain espresso leather watch strap */}
      <mesh position={[0, -0.088, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <torusGeometry args={[0.095, 0.021, 14, 28]} />
        <meshStandardMaterial
          color="#3A3029"
          bumpMap={skin.pebbledLeatherBump}
          bumpScale={0.008}
          roughness={0.68}
          metalness={0.05}
        />
      </mesh>
      {/* Machined titanium watch lugs */}
      {[-0.044, 0.044].map((lx) =>
        [-0.068, 0.068].map((lz) => (
          <RoundedBox
            key={`${lx}-${lz}`}
            args={[0.018, 0.022, 0.032]}
            radius={0.004}
            smoothness={2}
            position={[lx, 0, lz]}
          >
            <meshStandardMaterial color="#C8CDD6" metalness={0.9} roughness={0.2} />
          </RoundedBox>
        )),
      )}
      {/* Brushed titanium watch case */}
      <mesh receiveShadow>
        <cylinderGeometry args={[0.074, 0.07, 0.028, 32]} />
        <meshStandardMaterial color="#CFD3DC" metalness={0.9} roughness={0.18} />
      </mesh>
      {/* Chamfered polished bezel ring framing sapphire glass */}
      <mesh position={[0, 0.014, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.066, 0.007, 14, 32]} />
        <meshStandardMaterial color="#DCE0E8" metalness={0.94} roughness={0.12} />
      </mesh>
      {/* Sunburst slate dial with applied baton indices & 10:10 hands */}
      <mesh position={[0, 0.0155, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.061, 32]} />
        <meshPhysicalMaterial
          map={skin.watchDialMap}
          roughness={0.06}
          metalness={0.16}
          clearcoat={1}
          clearcoatRoughness={0.03}
          envMapIntensity={1.9}
        />
      </mesh>
      {/* Fluted crown */}
      <mesh position={[0.078, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.016, 16]} />
        <meshStandardMaterial color="#CFD3DA" metalness={0.92} roughness={0.18} />
      </mesh>
    </group>
  );
}

/** 13. Unmapped Custom Item: Slim Pebbled Leather Luggage Tag with Buckle Strap & ID Card */
function LeatherLuggageTagMesh({ skin, seed }: { skin: ItemSkinTextures; seed: number }) {
  const tints = ['#BFA992', '#8D9BAA', '#8CA093', '#B49A87', '#9F97AA'];
  const baseColor = tints[seed % tints.length];

  return (
    <group rotation={[0.16, 0.18, 0]}>
      {/* Slim realistic leather body (~1.8cm scale equivalent) */}
      <RoundedBox args={[0.29, 0.018, 0.185]} radius={0.009} smoothness={4} receiveShadow>
        <meshStandardMaterial
          color={baseColor}
          bumpMap={skin.pebbledLeatherBump}
          bumpScale={0.008}
          roughnessMap={skin.pebbledLeatherRoughness}
          roughness={0.74}
          metalness={0.04}
        />
      </RoundedBox>
      {/* Looped leather attachment strap + brushed metal buckle */}
      <mesh position={[-0.17, 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.35, 0.72, 1]}>
        <torusGeometry args={[0.036, 0.0065, 10, 22]} />
        <meshStandardMaterial
          color={baseColor}
          bumpMap={skin.pebbledLeatherBump}
          bumpScale={0.006}
          roughness={0.74}
        />
      </mesh>
      <RoundedBox args={[0.018, 0.014, 0.026]} radius={0.003} smoothness={2} position={[-0.15, 0.004, 0]}>
        <meshStandardMaterial color="#C8CCD4" metalness={0.9} roughness={0.2} />
      </RoundedBox>
      {/* Recessed cream ID card insert with printed address lines */}
      <RoundedBox args={[0.162, 0.005, 0.114]} radius={0.002} smoothness={2} position={[0.032, 0.0095, 0]}>
        <meshStandardMaterial color="#F4F1EA" roughness={0.86} />
      </RoundedBox>
      {[-0.024, 0, 0.024].map((lz, i) => (
        <mesh key={i} position={[0.032, 0.0124, lz]}>
          <boxGeometry args={[0.115 - i * 0.018, 0.001, 0.006]} />
          <meshStandardMaterial color="#A3A09A" roughness={0.9} />
        </mesh>
      ))}
      {/* Brushed stainless eyelet ring */}
      <mesh position={[-0.102, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.017, 0.027, 24]} />
        <meshStandardMaterial color="#C8CCD4" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}
