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
import type { AppScreen, SuitcaseColorId, SuitcasePhase, SuitcaseSizeId } from '../../types';

interface SuitcaseModelProps {
  screen: AppScreen;
  colorId: SuitcaseColorId;
  sizeId: SuitcaseSizeId;
  phase: SuitcasePhase;
  dropZoneActive: boolean;
  /** Live [0 = open/hidden off-stage, 1 = seated closed flush] */
  lidClosedFactorRef: React.MutableRefObject<number>;
  /** Live [0 = unzipped at left front corner, 1 = physically zipped locked] */
  zipProgressRef: React.MutableRefObject<number>;
  /** Subtle horizontal slide impulse when swiping between styles/colors in setup */
  carouselOffsetRef: React.MutableRefObject<number>;
  /** Live 1:1 pointer swipe tracking offset while dragging Setup carousel */
  carouselDragRef: React.MutableRefObject<number>;
  onZipperBadgeUpdate: (pos: {
    pullX: number;
    pullY: number;
    endX: number;
    endY: number;
    visible: boolean;
  }) => void;
  onZipDraggingChange: (dragging: boolean) => void;
  onZipProgressReport: (progress: number) => void;
  onZipCompleted: () => void;
}

/**
 * Photorealistic hard-shell polycarbonate / anodized aluminum clamshell suitcase.
 *
 * Key UX behaviors:
 * - During `packing` (`open` / `settling`), the top lid is tucked cleanly out of sight so the
 *   open bottom tub sits cleanly at the bottom of the screen with pure, uncluttered white studio
 *   space above it for the floating 3D items (zero grey lid wall behind the items!).
 * - When all items land inside (`closing_lid`), the ribbed top lid glides smoothly down onto its
 *   rear hinges and closes flush onto the bottom tub, exposing the parted metallic zipper teeth
 *   and interactive brushed-metal zipper pull for the user to physically slide shut (`ready_to_zip`).
 * - During Setup carousel screens (`setup_style`, `setup_color`), the closed suitcase displays
 *   heroically with smooth horizontal slide-in transitions and subtle sculptural turntable motion.
 */
export function SuitcaseModel({
  screen,
  colorId,
  sizeId,
  phase,
  dropZoneActive,
  lidClosedFactorRef,
  zipProgressRef,
  carouselOffsetRef,
  carouselDragRef,
  onZipperBadgeUpdate,
  onZipDraggingChange,
  onZipProgressReport,
  onZipCompleted,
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
    const isSetupShowcase = screen === 'setup_style' || screen === 'setup_color';

    if (rootRef.current) {
      rootRef.current.scale.lerp(targetScale, Math.min(1, dt * 8));

      // Smooth carousel swipe spring + live 1:1 finger drag feedback during Setup!
      carouselOffsetRef.current = THREE.MathUtils.lerp(
        carouselOffsetRef.current,
        0,
        1 - Math.exp(-10 * dt),
      );
      const liveDrag = isSetupShowcase ? carouselDragRef.current : 0;
      rootRef.current.position.x = carouselOffsetRef.current + liveDrag;

      // Gentle serene hero yaw during Setup & Completed showcase; dead-straight during packing & zipping
      if (isSetupShowcase) {
        const targetYaw = Math.sin(state.clock.elapsedTime * 0.55) * 0.14 + liveDrag * 0.25;
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          targetYaw,
          Math.min(1, dt * 4),
        );
      } else if (phase === 'completed') {
        const targetYaw = Math.sin(state.clock.elapsedTime * 0.4) * 0.1;
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          targetYaw,
          Math.min(1, dt * 2.5),
        );
      } else {
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          0,
          Math.min(1, dt * 6),
        );
      }
    }

    // Two-stage seamless lid choreography:
    // - Completely off-stage while open packing (NO cover behind floating items!).
    // - Stage 1 (0.0 -> 0.34): descends cleanly from well ABOVE the top of the frustum directly
    //   onto exact rear hinge coordinates (y = rimY, z = -halfD) — zero mid-screen pop-in!
    // - Stage 2 (0.34 -> 1.0): physically coupled hinge swing (-1.28 rad -> 0) directly around
    //   the rear hinge pins until flush shut!
    if (lidPivotRef.current) {
      const closedFactor = isSetupShowcase ? 1 : lidClosedFactorRef.current;
      const shouldRenderLid = closedFactor > 0.004;
      lidPivotRef.current.visible = shouldRenderLid;

      if (shouldRenderLid) {
        if (closedFactor < 0.34) {
          const entryT = closedFactor / 0.34;
          const easeOut = 1 - Math.pow(1 - entryT, 3);
          const offstageY = (1 - easeOut) * 2.65;
          lidPivotRef.current.position.set(0, SUITCASE_DIMS.rimY + offstageY, -SUITCASE_DIMS.depth / 2);
          lidPivotRef.current.rotation.x = -1.28;
        } else {
          const swingT = (closedFactor - 0.34) / 0.66;
          const smoothSwing =
            swingT < 0.5
              ? 2 * swingT * swingT
              : 1 - Math.pow(-2 * swingT + 2, 2) / 2;
          lidPivotRef.current.position.set(0, SUITCASE_DIMS.rimY, -SUITCASE_DIMS.depth / 2);
          lidPivotRef.current.rotation.x = -1.28 * (1 - smoothSwing);
        }
      }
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

  const interiorZipColor = finish.id === 'obsidian' ? '#363942' : finish.interiorTrim;
  const { width: W, depth: D, halfHeight: H, rimY } = SUITCASE_DIMS;
  const halfW = W / 2;
  const halfD = D / 2;

  return (
    <group ref={rootRef} name="suitcase-root">
      {/* ================================================================
          BOTTOM SHELL (ANCHORED CLEANLY AT THE BOTTOM OF THE STUDIO STAGE)
      ================================================================ */}
      <group name="suitcase-bottom-shell">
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

        <mesh geometry={geometries.capGeo} position={[0, 0.038, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial {...shellCapMaterialProps} />
        </mesh>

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

        <mesh geometry={geometries.wallGeo} position={[0, 0.068, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial {...shellWallMaterialProps} />
        </mesh>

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

        <mesh geometry={geometries.rimBezelGeo} position={[0, H - 0.014, 0]} castShadow receiveShadow>
          <meshStandardMaterial {...hardwareMaterialProps} />
        </mesh>

        <mesh geometry={geometries.zipperBandGeo} position={[0, H - 0.002, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            color={finish.zipperTapeColor}
            roughness={0.88}
            metalness={0.04}
            bumpMap={textures.ballisticNylonBump}
            bumpScale={0.004}
          />
        </mesh>

        {/* --- BOTTOM CAVITY INTERIOR (WOVEN TWILL LINING) --- */}
        <group name="bottom-interior">
          <mesh geometry={geometries.liningFloorGeo} position={[0, 0.086, 0]} receiveShadow>
            <meshStandardMaterial
              color={finish.interiorLining}
              roughness={0.92}
              metalness={0.01}
              bumpMap={textures.twillFabricBump}
              bumpScale={0.007}
              roughnessMap={textures.twillFabricRoughness}
            />
          </mesh>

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

          <mesh position={[0, 0.103, 0]} receiveShadow>
            <boxGeometry args={[1.86, 0.003, 0.011]} />
            <meshStandardMaterial color={finish.interiorTrim} roughness={0.9} />
          </mesh>

          <mesh geometry={geometries.liningWallGeo} position={[0, 0.09, 0]} receiveShadow>
            <meshStandardMaterial
              color={finish.interiorLining}
              roughness={0.92}
              metalness={0.01}
              bumpMap={textures.twillFabricBump}
              bumpScale={0.006}
              roughnessMap={textures.twillFabricRoughness}
            />
          </mesh>

          <mesh geometry={geometries.trimRingGeo} position={[0, H - 0.016, 0]} receiveShadow>
            <meshStandardMaterial color={finish.interiorTrim} roughness={0.85} metalness={0.04} />
          </mesh>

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

          {/* Apple Blue tactile drop-zone rim halo */}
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

        {/* --- BOTTOM EXTERIOR HARDWARE (recessed sleek corner spinner casters) --- */}
        {[-0.48, 0.48].map((wz, idx) => (
          <SpinnerWheel
            key={`b-wheel-${idx}`}
            position={[-halfW + 0.044, 0.165, wz]}
            hardwareProps={hardwareMaterialProps}
          />
        ))}

        {/* Flush-retracted telescopic handle on +X */}
        <group name="telescopic-handle" position={[halfW + 0.004, 0.22, 0]}>
          <RoundedBox args={[0.026, 0.14, 0.72]} radius={0.01} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color="#1F2024" roughness={0.58} metalness={0.22} />
          </RoundedBox>
          {[-0.24, 0.24].map((tz, idx) => (
            <mesh key={`tube-${idx}`} position={[0.018, 0, tz]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.022, 0.024, 0.026, 16]} />
              <meshStandardMaterial {...hardwareMaterialProps} />
            </mesh>
          ))}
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
          <RoundedBox args={[0.01, 0.034, 0.15]} radius={0.004} smoothness={2} position={[0.056, 0, 0]}>
            <meshStandardMaterial {...hardwareMaterialProps} />
          </RoundedBox>
        </group>

        {/* Front ergonomic carry handle (+Z) */}
        <group name="front-carry-handle" position={[-0.24, 0.22, halfD + 0.004]}>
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

        {/* Recessed TSA Combination Lock (+Z, right side) */}
        <group name="tsa-lock" position={[0.56, 0.24, halfD + 0.008]}>
          <RoundedBox args={[0.33, 0.135, 0.032]} radius={0.012} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial {...hardwareMaterialProps} />
          </RoundedBox>
          <RoundedBox args={[0.275, 0.09, 0.014]} radius={0.006} smoothness={2} position={[0, 0, 0.012]}>
            <meshStandardMaterial color="#1C1D21" roughness={0.55} metalness={0.25} />
          </RoundedBox>
          {[-0.078, -0.026, 0.026].map((dx, idx) => (
            <mesh key={`dial-${idx}`} position={[dx, 0, 0.02]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, 0.024, 16]} />
              <meshStandardMaterial color="#BFC2CA" metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0.088, 0, 0.019]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.012, 16]} />
            <meshStandardMaterial color="#D6D9E0" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh position={[0.088, 0.034, 0.019]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.014, 0.014, 0.005]} />
            <meshStandardMaterial color="#C83E37" roughness={0.4} metalness={0.1} />
          </mesh>
        </group>

        {/* Rear rounded metallic hinges */}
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
          INTERACTIVE PHYSICAL ZIPPER SYSTEM
      ================================================================ */}
      <ZipperSystem
        finish={finish}
        sizeId={sizeId}
        phase={screen === 'packing' ? phase : 'completed'}
        zipProgressRef={zipProgressRef}
        lidClosedFactorRef={lidClosedFactorRef}
        onZipperBadgeUpdate={onZipperBadgeUpdate}
        onZipDraggingChange={onZipDraggingChange}
        onZipProgressReport={onZipProgressReport}
        onZipCompleted={onZipCompleted}
      />

      {/* ================================================================
          HINGED TOP LID (CLEANLY OFF-STAGE WHILE PACKING; GLIDES SHUT WHEN FULL)
      ================================================================ */}
      <group
        ref={lidPivotRef}
        name="suitcase-lid-pivot"
        position={[0, rimY, -halfD]}
        visible={screen !== 'packing'}
      >
        <group position={[0, 0, halfD]}>
          <mesh geometry={geometries.zipperBandGeo} position={[0, 0.003, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color={finish.zipperTapeColor}
              roughness={0.88}
              metalness={0.04}
              bumpMap={textures.ballisticNylonBump}
              bumpScale={0.004}
            />
          </mesh>

          <mesh
            geometry={geometries.rimBezelGeo}
            position={[0, SUITCASE_DIMS.zipperBandHeight + 0.002, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial {...hardwareMaterialProps} />
          </mesh>

          <mesh
            geometry={geometries.wallGeo}
            position={[0, SUITCASE_DIMS.zipperBandHeight + 0.004, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial {...shellWallMaterialProps} />
          </mesh>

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

          <mesh geometry={geometries.capGeo} position={[0, 0.402, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial {...shellCapMaterialProps} />
          </mesh>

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
              <meshStandardMaterial color={finish.grooveShadowColor} metalness={0.48} roughness={0.34} />
            </RoundedBox>
          </group>

          {[-0.48, 0.48].map((wz, idx) => (
            <SpinnerWheel
              key={`t-wheel-${idx}`}
              position={[-halfW + 0.044, H - 0.135, wz]}
              hardwareProps={hardwareMaterialProps}
            />
          ))}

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

          {/* Interior lining & mesh divider visible cleanly as lid closes */}
          <group name="lid-interior">
            <mesh geometry={geometries.liningFloorGeo} position={[0, 0.356, 0]} receiveShadow>
              <meshStandardMaterial
                color={finish.interiorLining}
                roughness={0.92}
                metalness={0.01}
                bumpMap={textures.twillFabricBump}
                bumpScale={0.006}
              />
            </mesh>
            <mesh geometry={geometries.dividerFrameGeo} position={[0, 0.052, 0]} receiveShadow>
              <meshStandardMaterial color={finish.dividerMesh} roughness={0.89} />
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
                alphaMap={textures.meshDividerAlpha}
                transparent
                opacity={0.72}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[0, 0.05, -0.02]} receiveShadow>
              <boxGeometry args={[1.64, 0.006, 0.02]} />
              <meshStandardMaterial color={interiorZipColor} roughness={0.88} />
            </mesh>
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

function SpinnerWheel({ position, hardwareProps }: SpinnerWheelProps) {
  return (
    <group position={position}>
      <RoundedBox args={[0.068, 0.11, 0.135]} radius={0.018} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial color="#23252A" roughness={0.6} metalness={0.16} />
      </RoundedBox>
      <mesh position={[-0.026, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.018, 0.024, 0.028, 14]} />
        <meshStandardMaterial {...hardwareProps} />
      </mesh>
      <RoundedBox
        args={[0.046, 0.048, 0.042]}
        radius={0.012}
        smoothness={3}
        position={[-0.042, 0, 0]}
        castShadow
      >
        <meshStandardMaterial color="#282A30" roughness={0.52} metalness={0.25} />
      </RoundedBox>
      <mesh position={[-0.05, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.013, 0.013, 0.098, 14]} />
        <meshStandardMaterial {...hardwareProps} />
      </mesh>
      {[-0.034, 0.034].map((tz, idx) => (
        <group key={idx} position={[-0.05, 0, tz]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.042, 0.042, 0.022, 22]} />
            <meshStandardMaterial color="#1D1F24" roughness={0.78} metalness={0.08} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.021, 0.021, 0.025, 16]} />
            <meshStandardMaterial {...hardwareProps} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
