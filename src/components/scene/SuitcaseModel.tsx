import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import {
  SUITCASE_DIMS,
  SUITCASE_FINISHES,
  SUITCASE_SIZES,
  createRoundedRectPath,
  createRoundedRectShape,
} from '../../engine/suitcaseConfig';
import { getProceduralTextures } from '../../engine/proceduralTextures';
import { ZipperSystem } from './ZipperSystem';
import type { SuitcaseColorId, SuitcasePhase, SuitcaseSizeId } from '../../types';

interface SuitcaseModelProps {
  colorId: SuitcaseColorId;
  sizeId: SuitcaseSizeId;
  phase: SuitcasePhase;
  dropZoneActive: boolean;
  lidAngleRef: React.MutableRefObject<number>;
  zipProgressRef: React.MutableRefObject<number>;
}

/**
 * Photorealistic hard-shell polycarbonate / anodized aluminum clamshell suitcase.
 *
 * Industrial-design mechanical anatomy:
 * - Hollow beveled bottom tub & hinged top lid sharing exact rounded-rect math
 * - Sculpted architectural outer ribs (with a deliberate interrupted center rib island
 *   for the flush brushed top brand medallion — zero intersection!)
 * - Articulated recessed rear hinge knuckles aligned along [0, rimY, -halfD]
 * - Molded corner dual-spinner wheels with caster shroud & steel axle (-X)
 * - Flush-retracted ergonomic telescopic handle (+X) with zero protruding stilts
 * - Contoured RoundedBox front carry handle & recessed TSA combination lock (+Z)
 * - Solid woven twill fabric interior with fabric-wrapped floor rails, tucked compression
 *   straps, and a serene tonal zippered mesh flex-divider on the open lid
 */
export function SuitcaseModel({
  colorId,
  sizeId,
  phase,
  dropZoneActive,
  lidAngleRef,
  zipProgressRef,
}: SuitcaseModelProps) {
  const finish = SUITCASE_FINISHES[colorId];
  const sizeSpec = SUITCASE_SIZES[sizeId];
  const textures = useMemo(() => getProceduralTextures(), []);

  const rootRef = useRef<THREE.Group>(null);
  const lidPivotRef = useRef<THREE.Group>(null);
  const rimGlowMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const geometries = useMemo(() => {
    const {
      width: W,
      depth: D,
      cornerRadius: R,
      wallThickness: T,
      halfHeight: H,
      zipperBandHeight: ZH,
    } = SUITCASE_DIMS;

    // 1. Solid outer cap plate (bottom base & lid crown) with silky curved shoulder bevels
    const capShape = createRoundedRectShape(W - 0.056, D - 0.056, R - 0.028);
    const capGeo = new THREE.ExtrudeGeometry(capShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.026,
      bevelSegments: 6,
      curveSegments: 32,
    });
    capGeo.rotateX(-Math.PI / 2);

    // 2. Hollow outer shell rim wall with authentic wall thickness
    const wallOuter = createRoundedRectShape(W, D, R);
    wallOuter.holes.push(createRoundedRectPath(W - 2 * T, D - 2 * T, R - T));
    const wallGeo = new THREE.ExtrudeGeometry(wallOuter, {
      depth: H - 0.074,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.006,
      bevelSegments: 4,
      curveSegments: 32,
    });
    wallGeo.rotateX(-Math.PI / 2);

    // 2b. Subtle perimeter architectural molding rib encircling the shell side wall
    const sideRibOuter = createRoundedRectShape(W + 0.01, D + 0.01, R + 0.005);
    sideRibOuter.holes.push(createRoundedRectPath(W - 0.02, D - 0.02, R - 0.01));
    const sideRibGeo = new THREE.ExtrudeGeometry(sideRibOuter, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 3,
      curveSegments: 32,
    });
    sideRibGeo.rotateX(-Math.PI / 2);

    // 2c. Refined brushed-metal rim bezel separating shell from woven zipper tape
    const bezelOuter = createRoundedRectShape(W + 0.008, D + 0.008, R + 0.004);
    bezelOuter.holes.push(
      createRoundedRectPath(W - 2 * T + 0.012, D - 2 * T + 0.012, R - T + 0.006),
    );
    const rimBezelGeo = new THREE.ExtrudeGeometry(bezelOuter, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 32,
    });
    rimBezelGeo.rotateX(-Math.PI / 2);

    // 3. Ballistic-nylon zipper gusset band hugging the rim seam
    const zipOuter = createRoundedRectShape(W + 0.004, D + 0.004, R + 0.002);
    zipOuter.holes.push(
      createRoundedRectPath(W - 2 * T + 0.018, D - 2 * T + 0.018, R - T + 0.008),
    );
    const zipperBandGeo = new THREE.ExtrudeGeometry(zipOuter, {
      depth: ZH,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 32,
    });
    zipperBandGeo.rotateX(-Math.PI / 2);

    // 4. Solid recessed woven twill fabric interior floor & walls (micro-beveled for solid caps)
    const innerW = W - 2 * T - 0.012;
    const innerD = D - 2 * T - 0.012;
    const innerR = R - T - 0.006;

    const liningFloorShape = createRoundedRectShape(innerW, innerD, innerR);
    const liningFloorGeo = new THREE.ExtrudeGeometry(liningFloorShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
      curveSegments: 24,
    });
    liningFloorGeo.rotateX(-Math.PI / 2);

    const liningWallOuter = createRoundedRectShape(innerW + 0.004, innerD + 0.004, innerR + 0.002);
    liningWallOuter.holes.push(
      createRoundedRectPath(innerW - 0.022, innerD - 0.022, innerR - 0.011),
    );
    const liningWallGeo = new THREE.ExtrudeGeometry(liningWallOuter, {
      depth: H - 0.1,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
      curveSegments: 24,
    });
    liningWallGeo.rotateX(-Math.PI / 2);

    // 5. Fabric interior rim piping trim ring
    const trimOuter = createRoundedRectShape(innerW + 0.016, innerD + 0.016, innerR + 0.008);
    trimOuter.holes.push(createRoundedRectPath(innerW - 0.028, innerD - 0.028, innerR - 0.014));
    const trimRingGeo = new THREE.ExtrudeGeometry(trimOuter, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 24,
    });
    trimRingGeo.rotateX(-Math.PI / 2);

    // 6. Lid zippered flex-divider frame & knitted mesh window
    const divOuter = createRoundedRectShape(innerW - 0.032, innerD - 0.032, innerR - 0.016);
    divOuter.holes.push(
      createRoundedRectPath(innerW - 0.24, innerD - 0.24, Math.max(0.06, innerR - 0.08)),
    );
    const dividerFrameGeo = new THREE.ExtrudeGeometry(divOuter, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 24,
    });
    dividerFrameGeo.rotateX(-Math.PI / 2);

    const meshWindowShape = createRoundedRectShape(
      innerW - 0.22,
      innerD - 0.22,
      Math.max(0.06, innerR - 0.08),
    );
    const meshWindowGeo = new THREE.ShapeGeometry(meshWindowShape, 24);
    meshWindowGeo.rotateX(-Math.PI / 2);

    // 7. Tactile interior drop-zone halo ring
    const glowOuter = createRoundedRectShape(innerW + 0.044, innerD + 0.044, innerR + 0.02);
    glowOuter.holes.push(createRoundedRectPath(innerW - 0.036, innerD - 0.036, innerR - 0.016));
    const glowRingGeo = new THREE.ExtrudeGeometry(glowOuter, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
      curveSegments: 24,
    });
    glowRingGeo.rotateX(-Math.PI / 2);

    // 8a. Full architectural embossed rib strip
    const ribShape = createRoundedRectShape(0.068, D - 0.2, 0.03);
    const ribGeo = new THREE.ExtrudeGeometry(ribShape, {
      depth: 0.015,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 4,
      curveSegments: 12,
    });
    ribGeo.rotateX(-Math.PI / 2);

    // 8b. Shortened center rib stopping cleanly ahead of the flush top brand medallion island
    const centerRibShape = createRoundedRectShape(0.068, D - 0.62, 0.03);
    const centerRibGeo = new THREE.ExtrudeGeometry(centerRibShape, {
      depth: 0.015,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 4,
      curveSegments: 12,
    });
    centerRibGeo.rotateX(-Math.PI / 2);

    return {
      capGeo,
      wallGeo,
      sideRibGeo,
      rimBezelGeo,
      zipperBandGeo,
      liningFloorGeo,
      liningWallGeo,
      trimRingGeo,
      dividerFrameGeo,
      meshWindowGeo,
      glowRingGeo,
      ribGeo,
      centerRibGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const ribOffsetsX = useMemo(
    () => [-0.88, -0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66, 0.88],
    [],
  );

  const targetScale = useMemo(() => new THREE.Vector3(...sizeSpec.scale), [sizeSpec.scale]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (rootRef.current) {
      rootRef.current.scale.lerp(targetScale, Math.min(1, dt * 8));

      if (phase === 'completed') {
        const targetYaw = Math.sin(state.clock.elapsedTime * 0.42) * 0.12;
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          targetYaw,
          Math.min(1, dt * 2.5),
        );
      } else {
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          0,
          Math.min(1, dt * 4),
        );
      }
    }

    if (lidPivotRef.current) {
      lidPivotRef.current.rotation.x = lidAngleRef.current;
    }

    if (rimGlowMatRef.current) {
      const pulse = dropZoneActive
        ? 0.72 + Math.sin(state.clock.elapsedTime * 5.6) * 0.14
        : 0;
      rimGlowMatRef.current.opacity = THREE.MathUtils.lerp(
        rimGlowMatRef.current.opacity,
        pulse,
        Math.min(1, dt * 13),
      );
    }
  });

  // Flat cap material (uses fine satin micro-grain)
  const shellCapMaterialProps = useMemo(() => {
    const isMetallic = finish.finishType === 'metallic';
    return {
      color: finish.shellColor,
      metalness: finish.shellMetalness,
      roughness: finish.shellRoughness,
      clearcoat: finish.shellClearcoat,
      clearcoatRoughness: finish.shellClearcoatRoughness,
      envMapIntensity: finish.shellEnvIntensity,
      bumpMap: isMetallic ? textures.brushedMetalBump : textures.polycarbonateBump,
      bumpScale: isMetallic ? 0.0022 : 0.0024,
      roughnessMap: isMetallic ? textures.brushedMetalRoughness : undefined,
    };
  }, [finish, textures]);

  // Curved side wall material (pure smooth satin finish — zero UV aliasing on rounded corners!)
  const shellWallMaterialProps = useMemo(() => {
    return {
      color: finish.shellColor,
      metalness: finish.shellMetalness,
      roughness: finish.shellRoughness + 0.02,
      clearcoat: finish.shellClearcoat,
      clearcoatRoughness: finish.shellClearcoatRoughness,
      envMapIntensity: finish.shellEnvIntensity,
      bumpMap: textures.polycarbonateBump,
      bumpScale: 0.0018,
    };
  }, [finish, textures]);

  const hardwareMaterialProps = useMemo(
    () => ({
      color: finish.hardwareColor,
      metalness: finish.hardwareMetalness,
      roughness: finish.hardwareRoughness,
      envMapIntensity: 1.25,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.0015,
    }),
    [finish, textures],
  );

  // Subtle tonal interior divider zipper (stops fighting floating items visually!)
  const interiorZipColor = finish.id === 'obsidian' ? '#363942' : finish.interiorTrim;

  const { width: W, depth: D, halfHeight: H, rimY } = SUITCASE_DIMS;
  const halfW = W / 2;
  const halfD = D / 2;

  return (
    <group ref={rootRef} name="suitcase-root">
      {/* ================================================================
          BOTTOM SHELL (RESTING FLAT ON STUDIO FLOOR)
      ================================================================ */}
      <group name="suitcase-bottom-shell">
        {/* 4 Low-profile rubberized studio feet under back shell */}
        {[
          [-0.78, -0.54],
          [0.78, -0.54],
          [-0.78, 0.54],
          [0.78, 0.54],
        ].map(([fx, fz], idx) => (
          <mesh key={idx} position={[fx, 0.009, fz]} castShadow receiveShadow>
            <cylinderGeometry args={[0.045, 0.052, 0.018, 16]} />
            <meshStandardMaterial color="#2A2B2F" roughness={0.82} metalness={0.05} />
          </mesh>
        ))}

        {/* Bottom beveled base cap */}
        <mesh
          geometry={geometries.capGeo}
          position={[0, 0.038, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial {...shellCapMaterialProps} />
        </mesh>

        {/* Bottom outer ribs */}
        {ribOffsetsX.map((rx, idx) => (
          <mesh
            key={`b-rib-${idx}`}
            geometry={geometries.ribGeo}
            position={[rx, 0.012, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial {...shellCapMaterialProps} />
          </mesh>
        ))}

        {/* Hollow bottom shell walls */}
        <mesh
          geometry={geometries.wallGeo}
          position={[0, 0.068, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial {...shellWallMaterialProps} />
        </mesh>

        {/* Twin sculpted perimeter side ribs around bottom shell exterior */}
        {[0.142, 0.282].map((ry, idx) => (
          <mesh
            key={`b-siderib-${idx}`}
            geometry={geometries.sideRibGeo}
            position={[0, ry, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial {...shellWallMaterialProps} />
          </mesh>
        ))}

        {/* Brushed-metal rim bezel separating shell from woven zipper tape */}
        <mesh
          geometry={geometries.rimBezelGeo}
          position={[0, H - 0.014, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial {...hardwareMaterialProps} />
        </mesh>

        {/* Bottom ballistic-nylon zipper gusset band */}
        <mesh
          geometry={geometries.zipperBandGeo}
          position={[0, H - 0.002, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={finish.zipperTapeColor}
            roughness={0.88}
            metalness={0.04}
            bumpMap={textures.ballisticNylonBump}
            bumpScale={0.004}
          />
        </mesh>

        {/* --- BOTTOM CAVITY INTERIOR (SOLID WOVEN TWILL LINING) --- */}
        <group name="bottom-interior">
          <mesh
            geometry={geometries.liningFloorGeo}
            position={[0, 0.086, 0]}
            receiveShadow
          >
            <meshStandardMaterial
              color={finish.interiorLining}
              roughness={0.92}
              metalness={0.01}
              bumpMap={textures.twillFabricBump}
              bumpScale={0.007}
              roughnessMap={textures.twillFabricRoughness}
            />
          </mesh>

          {/* Subtle fabric-wrapped telescopic floor rail bumps */}
          {[-0.24, 0.24].map((rz, idx) => (
            <RoundedBox
              key={`rail-${idx}`}
              args={[1.72, 0.016, 0.086]}
              radius={0.007}
              smoothness={2}
              position={[0.12, 0.103, rz]}
              receiveShadow
            >
              <meshStandardMaterial
                color={finish.interiorLining}
                roughness={0.93}
                metalness={0.01}
                bumpMap={textures.twillFabricBump}
                bumpScale={0.007}
                roughnessMap={textures.twillFabricRoughness}
              />
            </RoundedBox>
          ))}

          {/* Fine center zipper service seam on interior fabric */}
          <mesh position={[0, 0.103, 0]} receiveShadow>
            <boxGeometry args={[1.86, 0.003, 0.011]} />
            <meshStandardMaterial color={finish.interiorTrim} roughness={0.9} />
          </mesh>

          {/* Twill inner side walls */}
          <mesh
            geometry={geometries.liningWallGeo}
            position={[0, 0.09, 0]}
            receiveShadow
          >
            <meshStandardMaterial
              color={finish.interiorLining}
              roughness={0.92}
              metalness={0.01}
              bumpMap={textures.twillFabricBump}
              bumpScale={0.006}
              roughnessMap={textures.twillFabricRoughness}
            />
          </mesh>

          {/* Crisp fabric perimeter rim piping */}
          <mesh
            geometry={geometries.trimRingGeo}
            position={[0, H - 0.016, 0]}
            receiveShadow
          >
            <meshStandardMaterial
              color={finish.interiorTrim}
              roughness={0.85}
              metalness={0.04}
            />
          </mesh>

          {/* Subtle side compression straps tucked neatly along left & right walls */}
          {[-0.95, 0.95].map((sx, idx) => (
            <group key={`strap-${idx}`} position={[sx, 0.114, 0]}>
              <RoundedBox args={[0.042, 0.01, 1.12]} radius={0.004} smoothness={2} receiveShadow>
                <meshStandardMaterial
                  color={finish.strapColor}
                  roughness={0.86}
                  bumpMap={textures.ballisticNylonBump}
                  bumpScale={0.005}
                />
              </RoundedBox>
              <RoundedBox
                args={[0.056, 0.013, 0.068]}
                radius={0.004}
                smoothness={2}
                position={[0, 0.007, 0]}
                castShadow
              >
                <meshStandardMaterial {...hardwareMaterialProps} />
              </RoundedBox>
            </group>
          ))}

          {/* Tactile drop-zone soft Apple Blue inner rim halo */}
          <mesh geometry={geometries.glowRingGeo} position={[0, H + 0.008, 0]}>
            <meshStandardMaterial
              ref={rimGlowMatRef}
              color="#0071E3"
              emissive="#0071E3"
              emissiveIntensity={0.85}
              transparent
              opacity={0}
              roughness={0.25}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* --- BOTTOM EXTERIOR HARDWARE (SCULPTED & MECHANICALLY CONNECTED) --- */}

        {/* Molded Dual-Spinner Caster Wheels tucked neatly at -X corners */}
        {[-0.5, 0.5].map((wz, idx) => (
          <SpinnerWheel
            key={`b-wheel-${idx}`}
            position={[-halfW + 0.012, 0.165, wz]}
            hardwareProps={hardwareMaterialProps}
          />
        ))}

        {/* Flush-Retracted Telescopic Handle Housing on +X end (zero protruding stilts!) */}
        <group name="telescopic-handle" position={[halfW + 0.004, 0.22, 0]}>
          {/* Beveled matte recess bezel plate */}
          <RoundedBox args={[0.026, 0.14, 0.72]} radius={0.01} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color="#1F2024" roughness={0.58} metalness={0.22} />
          </RoundedBox>
          {/* Flush chrome rail sleeve collars */}
          {[-0.24, 0.24].map((tz, idx) => (
            <mesh
              key={`tube-${idx}`}
              position={[0.018, 0, tz]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry args={[0.022, 0.024, 0.026, 16]} />
              <meshStandardMaterial {...hardwareMaterialProps} />
            </mesh>
          ))}
          {/* Ergonomic contoured grab bar seated flush against bezel */}
          <RoundedBox
            args={[0.044, 0.072, 0.58]}
            radius={0.02}
            smoothness={4}
            position={[0.036, 0, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#25262B" roughness={0.52} metalness={0.14} />
          </RoundedBox>
          {/* Brushed center telescoping release button */}
          <RoundedBox
            args={[0.01, 0.034, 0.15]}
            radius={0.004}
            smoothness={2}
            position={[0.056, 0, 0]}
          >
            <meshStandardMaterial {...hardwareMaterialProps} />
          </RoundedBox>
        </group>

        {/* Sculpted Ergonomic Front Carry Handle (+Z face) */}
        <group name="front-carry-handle" position={[-0.24, 0.22, halfD + 0.004]}>
          {/* Recessed dark mounting escutcheon backing clearing the side ribs cleanly */}
          <RoundedBox
            args={[0.64, 0.125, 0.022]}
            radius={0.01}
            smoothness={3}
            position={[0, 0, 0.004]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#212227" roughness={0.62} metalness={0.16} />
          </RoundedBox>
          {/* Brushed aluminum rounded end-caps */}
          {[-0.255, 0.255].map((hx, idx) => (
            <RoundedBox
              key={`hcap-${idx}`}
              args={[0.078, 0.088, 0.048]}
              radius={0.016}
              smoothness={3}
              position={[hx, 0, 0.026]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial {...hardwareMaterialProps} />
            </RoundedBox>
          ))}
          {/* Contoured beveled soft-touch carry strap */}
          <RoundedBox
            args={[0.5, 0.06, 0.036]}
            radius={0.016}
            smoothness={4}
            position={[0, 0, 0.048]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#25272C" roughness={0.54} metalness={0.12} />
          </RoundedBox>
        </group>

        {/* Recessed TSA Combination Lock (+Z face, where the twin zipper pulls dock!) */}
        <group name="tsa-lock" position={[0.48, 0.24, halfD + 0.008]}>
          <RoundedBox args={[0.33, 0.135, 0.032]} radius={0.012} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial {...hardwareMaterialProps} />
          </RoundedBox>
          <RoundedBox
            args={[0.275, 0.09, 0.014]}
            radius={0.006}
            smoothness={2}
            position={[0, 0, 0.012]}
          >
            <meshStandardMaterial color="#1C1D21" roughness={0.55} metalness={0.25} />
          </RoundedBox>
          {/* 3 Numeric combination dials */}
          {[-0.078, -0.026, 0.026].map((dx, idx) => (
            <mesh key={`dial-${idx}`} position={[dx, 0, 0.02]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, 0.024, 16]} />
              <meshStandardMaterial color="#BFC2CA" metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
          {/* Keyhole cylinder + signature tiny red TSA diamond */}
          <mesh position={[0.088, 0, 0.019]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.012, 16]} />
            <meshStandardMaterial color="#D6D9E0" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh position={[0.088, 0.034, 0.019]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.014, 0.014, 0.005]} />
            <meshStandardMaterial color="#C83E37" roughness={0.4} metalness={0.1} />
          </mesh>
        </group>

        {/* Rear Articulated Rounded Metallic Hinges aligned EXACTLY along (y = rimY, z = -halfD) */}
        {[-0.64, 0.64].map((hx, idx) => (
          <group key={`hinge-${idx}`} position={[hx, rimY, -halfD - 0.002]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.026, 0.026, 0.2, 18]} />
              <meshStandardMaterial {...hardwareMaterialProps} />
            </mesh>
            <RoundedBox
              args={[0.17, 0.072, 0.022]}
              radius={0.008}
              smoothness={2}
              position={[0, -0.044, 0.006]}
              castShadow
            >
              <meshStandardMaterial {...hardwareMaterialProps} />
            </RoundedBox>
          </group>
        ))}

        {/* Rear protective side-stand feet (-Z face) */}
        {[-0.92, 0.92].map((sx, idx) => (
          <RoundedBox
            key={`stand-${idx}`}
            args={[0.056, 0.11, 0.032]}
            radius={0.012}
            smoothness={2}
            position={[sx, 0.22, -halfD - 0.014]}
            castShadow
          >
            <meshStandardMaterial color="#26272B" roughness={0.75} metalness={0.08} />
          </RoundedBox>
        ))}
      </group>

      {/* ================================================================
          DUAL-PULL PERIMETER ZIPPER TRACK & INTERLOCKING TEETH
      ================================================================ */}
      <ZipperSystem
        finish={finish}
        zipProgressRef={zipProgressRef}
        lidAngleRef={lidAngleRef}
      />

      {/* ================================================================
          HINGED TOP LID (PIVOTS CLEANLY AROUND [0, rimY, -halfD])
      ================================================================ */}
      <group
        ref={lidPivotRef}
        name="suitcase-lid-pivot"
        position={[0, rimY, -halfD]}
        rotation={[SUITCASE_DIMS.lidOpenAngle, 0, 0]}
      >
        <group position={[0, 0, halfD]}>
          {/* Top zipper gusset band */}
          <mesh
            geometry={geometries.zipperBandGeo}
            position={[0, 0.003, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={finish.zipperTapeColor}
              roughness={0.88}
              metalness={0.04}
              bumpMap={textures.ballisticNylonBump}
              bumpScale={0.004}
            />
          </mesh>

          {/* Refined brushed-metal rim bezel along lid edge */}
          <mesh
            geometry={geometries.rimBezelGeo}
            position={[0, SUITCASE_DIMS.zipperBandHeight + 0.002, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial {...hardwareMaterialProps} />
          </mesh>

          {/* Hollow lid walls */}
          <mesh
            geometry={geometries.wallGeo}
            position={[0, SUITCASE_DIMS.zipperBandHeight + 0.004, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial {...shellWallMaterialProps} />
          </mesh>

          {/* Twin sculpted perimeter side ribs around lid exterior */}
          {[0.172, 0.312].map((ry, idx) => (
            <mesh
              key={`t-siderib-${idx}`}
              geometry={geometries.sideRibGeo}
              position={[0, ry, 0]}
              castShadow
              receiveShadow
            >
              <meshPhysicalMaterial {...shellWallMaterialProps} />
            </mesh>
          ))}

          {/* Top outer lid roof cap */}
          <mesh
            geometry={geometries.capGeo}
            position={[0, 0.402, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial {...shellCapMaterialProps} />
          </mesh>

          {/* 9 Signature sculpted ribs — center rib stops cleanly before the badge island (ZERO collision!) */}
          {ribOffsetsX.map((rx, idx) => {
            const isCenter = rx === 0;
            return (
              <mesh
                key={`t-rib-${idx}`}
                geometry={isCenter ? geometries.centerRibGeo : geometries.ribGeo}
                position={[rx, 0.436, isCenter ? -0.21 : 0]}
                castShadow
                receiveShadow
              >
                <meshPhysicalMaterial {...shellCapMaterialProps} />
              </mesh>
            );
          })}

          {/* Flush brushed-aluminum brand medallion seated cleanly in its dedicated island */}
          <group position={[0, 0.448, 0.56]}>
            <RoundedBox args={[0.31, 0.014, 0.11]} radius={0.006} smoothness={3} receiveShadow>
              <meshStandardMaterial {...hardwareMaterialProps} />
            </RoundedBox>
            <RoundedBox
              args={[0.25, 0.004, 0.064]}
              radius={0.002}
              smoothness={2}
              position={[0, 0.007, 0]}
            >
              <meshStandardMaterial
                color={finish.grooveShadowColor}
                metalness={0.48}
                roughness={0.34}
              />
            </RoundedBox>
          </group>

          {/* Lid's 2 Molded Dual-Spinner Caster Wheels on -X end */}
          {[-0.5, 0.5].map((wz, idx) => (
            <SpinnerWheel
              key={`t-wheel-${idx}`}
              position={[-halfW + 0.012, H - 0.135, wz]}
              hardwareProps={hardwareMaterialProps}
            />
          ))}

          {/* Upper rounded hinge mounting leaves */}
          {[-0.64, 0.64].map((hx, idx) => (
            <RoundedBox
              key={`u-hinge-${idx}`}
              args={[0.17, 0.072, 0.022]}
              radius={0.008}
              smoothness={2}
              position={[hx, 0.044, -halfD + 0.004]}
              castShadow
            >
              <meshStandardMaterial {...hardwareMaterialProps} />
            </RoundedBox>
          ))}

          {/* --- LID INTERIOR: FLEX DIVIDER & ZIPPERED MESH COMPARTMENT --- */}
          <group name="lid-interior">
            <mesh
              geometry={geometries.liningFloorGeo}
              position={[0, 0.356, 0]}
              receiveShadow
            >
              <meshStandardMaterial
                color={finish.interiorLining}
                roughness={0.92}
                metalness={0.01}
                bumpMap={textures.twillFabricBump}
                bumpScale={0.006}
                roughnessMap={textures.twillFabricRoughness}
              />
            </mesh>

            <mesh
              geometry={geometries.liningWallGeo}
              position={[0, 0.052, 0]}
              receiveShadow
            >
              <meshStandardMaterial
                color={finish.interiorLining}
                roughness={0.92}
                metalness={0.01}
                bumpMap={textures.twillFabricBump}
                bumpScale={0.006}
                roughnessMap={textures.twillFabricRoughness}
              />
            </mesh>

            <mesh
              geometry={geometries.trimRingGeo}
              position={[0, 0.042, 0]}
              receiveShadow
            >
              <meshStandardMaterial
                color={finish.interiorTrim}
                roughness={0.86}
                metalness={0.04}
              />
            </mesh>

            <mesh
              geometry={geometries.dividerFrameGeo}
              position={[0, 0.052, 0]}
              receiveShadow
            >
              <meshStandardMaterial
                color={finish.dividerMesh}
                roughness={0.89}
                metalness={0.02}
                bumpMap={textures.twillFabricBump}
                bumpScale={0.005}
              />
            </mesh>

            <mesh
              geometry={geometries.meshWindowGeo}
              position={[0, 0.058, 0]}
              rotation={[Math.PI, 0, 0]}
              receiveShadow
            >
              <meshStandardMaterial
                color={finish.dividerMesh}
                roughness={0.92}
                metalness={0.02}
                alphaMap={textures.meshDividerAlpha}
                transparent
                opacity={0.72}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* Serene tonal interior divider zipper track & miniature brushed pull */}
            <mesh position={[0, 0.05, -0.02]} receiveShadow>
              <boxGeometry args={[1.64, 0.006, 0.02]} />
              <meshStandardMaterial color={interiorZipColor} roughness={0.88} />
            </mesh>
            <mesh position={[0.48, 0.043, -0.02]}>
              <boxGeometry args={[0.038, 0.012, 0.02]} />
              <meshStandardMaterial {...hardwareMaterialProps} />
            </mesh>
            <mesh position={[0.528, 0.038, -0.02]} rotation={[0, 0, 0.24]}>
              <boxGeometry args={[0.058, 0.006, 0.016]} />
              <meshStandardMaterial {...hardwareMaterialProps} />
            </mesh>

            {/* Understated tonal debossed linen/leather brand tag */}
            <group position={[0, 0.046, 0.45]}>
              <RoundedBox args={[0.36, 0.009, 0.11]} radius={0.004} smoothness={2} receiveShadow>
                <meshStandardMaterial
                  color={finish.interiorTrim}
                  roughness={0.82}
                  metalness={0.04}
                  bumpMap={textures.leatherGrainBump}
                  bumpScale={0.003}
                />
              </RoundedBox>
              <mesh position={[0, -0.0055, 0]}>
                <boxGeometry args={[0.052, 0.0025, 0.042]} />
                <meshStandardMaterial {...hardwareMaterialProps} />
              </mesh>
              {[-0.135, 0.135].map((px, idx) => (
                <mesh key={`pin-${idx}`} position={[px, -0.0055, 0]}>
                  <cylinderGeometry args={[0.006, 0.006, 0.004, 12]} />
                  <meshStandardMaterial {...hardwareMaterialProps} />
                </mesh>
              ))}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

interface SpinnerWheelProps {
  position: [number, number, number];
  hardwareProps: {
    color: string;
    metalness: number;
    roughness: number;
    envMapIntensity: number;
  };
}

/**
 * Mechanically connected recessed 360-degree dual-spinner caster assembly:
 * molded corner wheel-well housing + swivel yoke + curved protective caster fork
 * + solid horizontal steel axle connecting twin matte-rubber tires & brushed hubcaps.
 */
function SpinnerWheel({ position, hardwareProps }: SpinnerWheelProps) {
  return (
    <group position={position}>
      {/* Molded recessed corner housing integrated into shell shoulder */}
      <RoundedBox args={[0.068, 0.115, 0.14]} radius={0.018} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial color="#23252A" roughness={0.6} metalness={0.16} />
      </RoundedBox>
      {/* Brushed swivel stem */}
      <mesh position={[-0.036, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.02, 0.026, 0.036, 14]} />
        <meshStandardMaterial {...hardwareProps} />
      </mesh>
      {/* Curved protective caster fork wrapping over axle */}
      <RoundedBox
        args={[0.056, 0.052, 0.044]}
        radius={0.014}
        smoothness={3}
        position={[-0.056, 0, 0]}
        castShadow
      >
        <meshStandardMaterial color="#282A30" roughness={0.52} metalness={0.25} />
      </RoundedBox>
      {/* Solid horizontal steel axle connecting both twin spinner tires */}
      <mesh position={[-0.066, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.014, 0.014, 0.105, 14]} />
        <meshStandardMaterial {...hardwareProps} />
      </mesh>
      {/* Twin matte-rubber spinner tires seated flush on axle */}
      {[-0.036, 0.036].map((tz, idx) => (
        <group key={idx} position={[-0.066, 0, tz]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.048, 0.048, 0.024, 22]} />
            <meshStandardMaterial color="#1D1F24" roughness={0.78} metalness={0.08} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.027, 16]} />
            <meshStandardMaterial {...hardwareProps} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
