import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CleanRoundedBox as RoundedBox } from './CleanRoundedBox';
import {
  SUITCASE_DIMS,
  SUITCASE_FINISHES,
  SUITCASE_SIZES,
  createRoundedRectPath,
  createRoundedRectShape,
} from '../../engine/suitcaseConfig';
import { getScannedPbrLibrary } from '../../engine/pbrTextures';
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
  /** Live [0 = unzipped at left front corner, 1 = zipped locked] */
  zipProgressRef: React.MutableRefObject<number>;
  /** When rendered on the live 3D side-swipe Setup carousel rail */
  carouselRail?: {
    slotIndex: number;
    currentPosRef: React.MutableRefObject<number>;
  };
}

const _normalScaleSubtle = new THREE.Vector2(0.55, 0.55);
const _normalScaleLining = new THREE.Vector2(1.15, 1.15);
const _normalScaleMetal = new THREE.Vector2(0.12, 0.12);
const _normalScaleTrunkShell = new THREE.Vector2(0.92, 0.92);
const _normalScaleFabric = new THREE.Vector2(1.28, 1.28);
const _normalScaleLeather = new THREE.Vector2(1.22, 1.22);
const _targetScaleVec = new THREE.Vector3();

const CAROUSEL_SPACING = 6.1;

/**
 * Three genuinely distinct, flicker-free photogrammetry-textured 3D suitcase archetypes:
 * 1. `hardshell` ("Hard-Shell"): Architectural grooved clamshell with metallic corner bumpers,
 *    parallel ribs, emblem plaque, TSA dial lock, and recessed spinner wheels.
 * 2. `trunk` ("Vintage Trunk"): Heritage leather-cornered expedition trunk with cognac photogrammetry
 *    leather guards, antique brass rivets, twin buckled leather harness straps, and brass drawbolt clasps.
 * 3. `softshell` ("Soft Duffel"): Structured ballistic-weave travel pack using real woven fabric PBR
 *    scans, pillowed top crown, zippered exterior quick-access front pocket, contrast piping welt,
 *    and stitched leather-wrapped webbing handles.
 */
export function SuitcaseModel({
  screen,
  colorId,
  sizeId,
  phase,
  dropZoneActive,
  lidClosedFactorRef,
  zipProgressRef,
  carouselRail,
}: SuitcaseModelProps) {
  const finish = SUITCASE_FINISHES[colorId];
  const styleSpec = SUITCASE_SIZES[sizeId];
  const pbr = useMemo(() => getScannedPbrLibrary(), []);

  const rootRef = useRef<THREE.Group>(null);
  const lidPivotRef = useRef<THREE.Group>(null);
  const rimGlowMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const isHardShell = sizeId === 'hardshell';
  const isTrunk = sizeId === 'trunk';
  const isSoftShell = sizeId === 'softshell';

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

    const sideRibOuter = createRoundedRectShape(W + 0.012, D + 0.012, R + 0.006);
    sideRibOuter.holes.push(createRoundedRectPath(W - 0.014, D - 0.014, R - 0.007));
    const sideRibGeo = new THREE.ExtrudeGeometry(sideRibOuter, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 3,
      curveSegments: 32,
    });
    sideRibGeo.rotateX(-Math.PI / 2);

    // Contrast piping welt ring for Soft Duffel
    const pipingOuter = createRoundedRectShape(W + 0.02, D + 0.02, R + 0.01);
    pipingOuter.holes.push(createRoundedRectPath(W - 0.028, D - 0.028, R - 0.014));
    const pipingGeo = new THREE.ExtrudeGeometry(pipingOuter, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 4,
      curveSegments: 32,
    });
    pipingGeo.rotateX(-Math.PI / 2);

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

    const innerW = W - 2 * T - 0.018;
    const innerD = D - 2 * T - 0.018;
    const innerR = R - T - 0.009;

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

    const liningWallOuter = createRoundedRectShape(innerW, innerD, innerR);
    liningWallOuter.holes.push(
      createRoundedRectPath(innerW - 0.024, innerD - 0.024, innerR - 0.012),
    );
    const liningWallGeo = new THREE.ExtrudeGeometry(liningWallOuter, {
      depth: H - 0.105,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
      curveSegments: 24,
    });
    liningWallGeo.rotateX(-Math.PI / 2);

    const trimOuter = createRoundedRectShape(innerW + 0.012, innerD + 0.012, innerR + 0.006);
    trimOuter.holes.push(createRoundedRectPath(innerW - 0.03, innerD - 0.03, innerR - 0.015));
    const trimRingGeo = new THREE.ExtrudeGeometry(trimOuter, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 24,
    });
    trimRingGeo.rotateX(-Math.PI / 2);

    const divOuter = createRoundedRectShape(innerW - 0.034, innerD - 0.034, innerR - 0.017);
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
      innerW - 0.23,
      innerD - 0.23,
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

    const ribShape = createRoundedRectShape(0.068, D - 0.22, 0.03);
    const ribGeo = new THREE.ExtrudeGeometry(ribShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 4,
      curveSegments: 12,
    });
    ribGeo.rotateX(-Math.PI / 2);

    const centerRibShape = createRoundedRectShape(0.068, D - 0.64, 0.03);
    const centerRibGeo = new THREE.ExtrudeGeometry(centerRibShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 4,
      curveSegments: 12,
    });
    centerRibGeo.rotateX(-Math.PI / 2);

    // Pillowed soft top crown for Soft Duffel
    const softCrownShape = createRoundedRectShape(W - 0.14, D - 0.14, R - 0.04);
    const softCrownGeo = new THREE.ExtrudeGeometry(softCrownShape, {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.038,
      bevelSize: 0.042,
      bevelSegments: 6,
      curveSegments: 24,
    });
    softCrownGeo.rotateX(-Math.PI / 2);

    return {
      capGeo,
      wallGeo,
      sideRibGeo,
      pipingGeo,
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
      softCrownGeo,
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

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const isSetupShowcase =
      carouselRail !== undefined || screen === 'setup_style' || screen === 'setup_color';

    if (rootRef.current) {
      if (carouselRail) {
        // Continuous 3D side-swiping carousel rail: smoothly position every suitcase along X!
        const offset = carouselRail.slotIndex - carouselRail.currentPosRef.current;
        const absOff = Math.abs(offset);
        rootRef.current.visible = absOff < 1.85;
        rootRef.current.position.x = offset * CAROUSEL_SPACING;
        rootRef.current.position.z = -absOff * 0.65;

        const focusScale = THREE.MathUtils.clamp(1 - absOff * 0.14, 0.82, 1);
        _targetScaleVec.set(
          styleSpec.scale[0] * focusScale,
          styleSpec.scale[1] * focusScale,
          styleSpec.scale[2] * focusScale,
        );
        rootRef.current.scale.lerp(_targetScaleVec, Math.min(1, dt * 12));

        const gentleYaw =
          Math.sin(state.clock.elapsedTime * 0.52 + carouselRail.slotIndex * 0.7) * 0.12 -
          offset * 0.22;
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          gentleYaw,
          Math.min(1, dt * 8),
        );
      } else {
        _targetScaleVec.set(...styleSpec.scale);
        rootRef.current.scale.lerp(_targetScaleVec, Math.min(1, dt * 8));
        rootRef.current.position.x = THREE.MathUtils.lerp(
          rootRef.current.position.x,
          0,
          1 - Math.exp(-10 * dt),
        );
        rootRef.current.position.z = THREE.MathUtils.lerp(
          rootRef.current.position.z,
          0,
          1 - Math.exp(-10 * dt),
        );

        if (phase === 'completed') {
          const targetYaw = Math.sin(state.clock.elapsedTime * 0.36) * 0.09;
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
    }

    // Two-stage seamless lid choreography:
    // - Off-stage while open packing (zero cover behind items).
    // - Stage 1 (0 -> 0.34): descends straight down from above viewport onto exact rear hinges.
    // - Stage 2 (0.34 -> 1.0): physically coupled hinge swing (-1.28 rad -> 0) until flush shut.
    if (lidPivotRef.current) {
      const closedFactor = isSetupShowcase ? 1 : lidClosedFactorRef.current;
      const shouldRenderLid = closedFactor > 0.004;
      lidPivotRef.current.visible = shouldRenderLid;

      if (shouldRenderLid) {
        if (closedFactor < 0.34) {
          const entryT = closedFactor / 0.34;
          const easeOut = 1 - Math.pow(1 - entryT, 3);
          const offstageY = (1 - easeOut) * 2.65;
          lidPivotRef.current.position.set(
            0,
            SUITCASE_DIMS.rimY + offstageY,
            -SUITCASE_DIMS.depth / 2,
          );
          lidPivotRef.current.rotation.x = -1.28;
        } else {
          const swingT = (closedFactor - 0.34) / 0.66;
          const smoothSwing =
            swingT < 0.5 ? 2 * swingT * swingT : 1 - Math.pow(-2 * swingT + 2, 2) / 2;
          lidPivotRef.current.position.set(0, SUITCASE_DIMS.rimY, -SUITCASE_DIMS.depth / 2);
          lidPivotRef.current.rotation.x = -1.28 * (1 - smoothSwing);
        }
      }
    }

    if (rimGlowMatRef.current) {
      const pulse = dropZoneActive ? 0.72 + Math.sin(state.clock.elapsedTime * 5.6) * 0.14 : 0;
      rimGlowMatRef.current.opacity = THREE.MathUtils.lerp(
        rimGlowMatRef.current.opacity,
        pulse,
        Math.min(1, dt * 13),
      );
    }
  });

  // Hyper-realistic PBR outer shell materials calibrated distinctly per suitcase archetype!
  const shellMaterialProps = useMemo(() => {
    if (isSoftShell) {
      // Subtle deep-toned Cordura ballistic nylon sheen (keeps top crown rich & dark, zero milky washout!)
      const sheenCol = new THREE.Color(finish.shellColor).offsetHSL(0, 0.08, 0.05);
      return {
        color: finish.shellColor,
        map: pbr.ballisticDiff,
        normalMap: pbr.ballisticNor,
        normalScale: _normalScaleFabric,
        roughnessMap: pbr.ballisticRough,
        roughness: 0.86,
        metalness: 0.03,
        sheen: 0.18,
        sheenRoughness: 0.55,
        sheenColor: sheenCol,
        clearcoat: 0.0,
        clearcoatRoughness: 0.8,
        envMapIntensity: 0.65,
      };
    }
    if (isTrunk) {
      return {
        color: finish.shellColor,
        map: pbr.leatherDiff,
        normalMap: pbr.leatherNor,
        normalScale: _normalScaleTrunkShell,
        roughnessMap: pbr.leatherRough,
        roughness: 0.44,
        metalness: 0.08,
        clearcoat: 0.34,
        clearcoatRoughness: 0.24,
        envMapIntensity: 1.25,
      };
    }
    // Hard-Shell: Aerospace lacquered polycarbonate / anodized metallic sheen with fine micro-roughness!
    return {
      color: finish.shellColor,
      roughnessMap: pbr.polyMicroRough,
      metalness: finish.shellMetalness,
      roughness: finish.shellRoughness,
      clearcoat: finish.shellClearcoat,
      clearcoatRoughness: finish.shellClearcoatRoughness,
      envMapIntensity: finish.shellEnvIntensity,
    };
  }, [finish, isSoftShell, isTrunk, pbr]);

  // Silky brushed anodized titanium-silver (Hard-Shell/Duffel) OR solid brushed antique brass (Vintage Trunk)
  const hardwareMaterialProps = useMemo(
    () => ({
      color: isTrunk ? '#E4BD5C' : finish.hardwareColor,
      normalMap: pbr.brushedMetalNor,
      normalScale: _normalScaleMetal,
      roughnessMap: pbr.brushedMetalRough,
      metalness: isTrunk ? 0.96 : 0.92,
      roughness: isTrunk ? 0.24 : 0.3,
      envMapIntensity: isTrunk ? 1.75 : 1.5,
    }),
    [finish, isTrunk, pbr],
  );

  // Burnished full-grain cognac saddle leather with rich pore normal & waxed sheen
  const leatherStrapMaterialProps = useMemo(
    () => ({
      color: '#D89E68',
      map: pbr.brownLeatherDiff,
      normalMap: pbr.brownLeatherNor,
      normalScale: _normalScaleLeather,
      roughnessMap: pbr.brownLeatherRough,
      roughness: 0.62,
      metalness: 0.05,
      envMapIntensity: 1.05,
    }),
    [pbr],
  );

  // Tactile woven interior cavity fabric lining (crisp visible herringbone/linen texture!)
  const interiorLiningProps = useMemo(
    () => ({
      color: finish.interiorLining,
      map: pbr.liningDiff,
      normalMap: pbr.liningNor,
      normalScale: _normalScaleLining,
      roughnessMap: pbr.liningRough,
      roughness: 0.9,
      metalness: 0.01,
      sheen: 0.14,
      sheenRoughness: 0.72,
      sheenColor: '#EDEAE4',
      envMapIntensity: 0.55,
    }),
    [finish.interiorLining, pbr],
  );

  const interiorZipColor = finish.id === 'black' ? '#363942' : finish.interiorTrim;
  const { width: W, depth: D, halfHeight: H, rimY } = SUITCASE_DIMS;
  const halfW = W / 2;
  const halfD = D / 2;
  const isInteractiveCase = carouselRail === undefined;

  return (
    <group ref={rootRef} name={`suitcase-root-${sizeId}-${colorId}`}>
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
            <meshStandardMaterial color="#25272C" roughness={0.82} metalness={0.05} />
          </mesh>
        ))}

        {/* Bottom Shell Cap & Outer Wall */}
        <mesh geometry={geometries.capGeo} position={[0, 0.038, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial {...shellMaterialProps} />
        </mesh>

        <mesh geometry={geometries.wallGeo} position={[0, 0.068, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial {...shellMaterialProps} />
        </mesh>

        {/* ARCHETYPE 1 (Hard-Shell): Grooved Architectural Side Ribs & Metallic Corner Bumpers */}
        {isHardShell && (
          <>
            {[0.148, 0.286].map((ry, idx) => (
              <mesh
                key={`b-siderib-${idx}`}
                geometry={geometries.sideRibGeo}
                position={[0, ry, 0]}
                castShadow
                receiveShadow
              >
                <meshPhysicalMaterial {...shellMaterialProps} />
              </mesh>
            ))}
            {[-1, 1].map((sx) =>
              [-1, 1].map((sz) => (
                <group
                  key={`hs-bcorner-${sx}-${sz}`}
                  position={[sx * (halfW - 0.12), 0.11, sz * (halfD - 0.12)]}
                >
                  {/* Exterior-only corner shield blades — NEVER penetrate the interior lining cavity! */}
                  <RoundedBox
                    args={[0.24, 0.13, 0.036]}
                    radius={0.015}
                    smoothness={3}
                    position={[0, 0, sz * 0.122]}
                    castShadow
                  >
                    <meshStandardMaterial {...hardwareMaterialProps} />
                  </RoundedBox>
                  <RoundedBox
                    args={[0.036, 0.13, 0.24]}
                    radius={0.015}
                    smoothness={3}
                    position={[sx * 0.122, 0, 0]}
                    castShadow
                  >
                    <meshStandardMaterial {...hardwareMaterialProps} />
                  </RoundedBox>
                  <mesh position={[sx * 0.06, 0, sz * 0.06]} castShadow>
                    <cylinderGeometry args={[0.095, 0.095, 0.13, 18]} />
                    <meshStandardMaterial {...hardwareMaterialProps} />
                  </mesh>
                </group>
              )),
            )}
          </>
        )}

        {/* ARCHETYPE 2 (Vintage Trunk): Exterior-Only Cognac Leather Corner Guards (zero interior bleed!) */}
        {isTrunk && (
          <>
            {[-1, 1].map((sx) =>
              [-1, 1].map((sz) => (
                <group
                  key={`tr-bcorner-${sx}-${sz}`}
                  position={[sx * (halfW - 0.12), 0.135, sz * (halfD - 0.12)]}
                >
                  <RoundedBox
                    args={[0.25, 0.2, 0.036]}
                    radius={0.016}
                    smoothness={3}
                    position={[0, 0, sz * 0.132]}
                    castShadow
                  >
                    <meshStandardMaterial {...leatherStrapMaterialProps} />
                  </RoundedBox>
                  <RoundedBox
                    args={[0.036, 0.2, 0.25]}
                    radius={0.016}
                    smoothness={3}
                    position={[sx * 0.132, 0, 0]}
                    castShadow
                  >
                    <meshStandardMaterial {...leatherStrapMaterialProps} />
                  </RoundedBox>
                  <mesh position={[sx * 0.082, 0, sz * 0.082]} castShadow>
                    <cylinderGeometry args={[0.078, 0.078, 0.2, 18]} />
                    <meshStandardMaterial {...leatherStrapMaterialProps} />
                  </mesh>
                  {/* Gleaming antique brass corner studs */}
                  <mesh position={[sx * 0.05, 0.04, sz * 0.15]}>
                    <sphereGeometry args={[0.015, 12, 12]} />
                    <meshStandardMaterial {...hardwareMaterialProps} />
                  </mesh>
                  <mesh position={[sx * 0.15, 0.04, sz * 0.05]}>
                    <sphereGeometry args={[0.015, 12, 12]} />
                    <meshStandardMaterial {...hardwareMaterialProps} />
                  </mesh>
                </group>
              )),
            )}
            {/* Twin front/rear lower vertical leather harness strap sections */}
            {[-0.66, 0.66].map((tx, idx) => (
              <group key={`tr-bstrap-${idx}`}>
                <RoundedBox
                  args={[0.108, 0.34, 0.026]}
                  radius={0.008}
                  smoothness={3}
                  position={[tx, 0.23, halfD + 0.012]}
                  castShadow
                >
                  <meshStandardMaterial {...leatherStrapMaterialProps} />
                </RoundedBox>
                <RoundedBox
                  args={[0.108, 0.34, 0.026]}
                  radius={0.008}
                  smoothness={3}
                  position={[tx, 0.23, -halfD - 0.012]}
                  castShadow
                >
                  <meshStandardMaterial {...leatherStrapMaterialProps} />
                </RoundedBox>
                {/* Brass strap keeper loop on front face */}
                <RoundedBox
                  args={[0.126, 0.042, 0.036]}
                  radius={0.008}
                  smoothness={2}
                  position={[tx, 0.26, halfD + 0.018]}
                  castShadow
                >
                  <meshStandardMaterial {...hardwareMaterialProps} />
                </RoundedBox>
              </group>
            ))}
          </>
        )}

        {/* ARCHETYPE 3 (Soft Duffel): Contrast Piping Welt & Rubberized Corner Skids */}
        {isSoftShell && (
          <>
            <mesh geometry={geometries.pipingGeo} position={[0, 0.064, 0]} castShadow>
              <meshStandardMaterial color={finish.pipingColor} roughness={0.62} metalness={0.08} />
            </mesh>
            <mesh geometry={geometries.pipingGeo} position={[0, H - 0.032, 0]} castShadow>
              <meshStandardMaterial color={finish.pipingColor} roughness={0.62} metalness={0.08} />
            </mesh>
            {/* Molded rubber protective side skids */}
            {[-0.52, 0.52].map((sz, idx) => (
              <RoundedBox
                key={`sd-skid-${idx}`}
                args={[0.042, 0.22, 0.16]}
                radius={0.016}
                smoothness={3}
                position={[-halfW - 0.004, 0.21, sz]}
                castShadow
              >
                <meshStandardMaterial color="#1E2026" roughness={0.78} metalness={0.05} />
              </RoundedBox>
            ))}
          </>
        )}

        {/* Rim Bezel & Ballistic Zipper Band */}
        <mesh geometry={geometries.rimBezelGeo} position={[0, H - 0.014, 0]} castShadow receiveShadow>
          <meshStandardMaterial {...hardwareMaterialProps} />
        </mesh>

        <mesh geometry={geometries.zipperBandGeo} position={[0, H - 0.001, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            color={finish.zipperTapeColor}
            roughness={0.86}
            metalness={0.04}
            normalMap={pbr.denimNor}
            normalScale={_normalScaleSubtle}
          />
        </mesh>

        {/* --- BOTTOM CAVITY INTERIOR (WOVEN PHOTOGRAMMETRY LINING & NYLON WEBBING STRAPS) --- */}
        <group name="bottom-interior">
          <mesh geometry={geometries.liningFloorGeo} position={[0, 0.084, 0]} receiveShadow>
            <meshPhysicalMaterial {...interiorLiningProps} />
          </mesh>

          {[-0.24, 0.24].map((rz, idx) => (
            <RoundedBox
              key={`rail-${idx}`}
              args={[1.72, 0.016, 0.086]}
              radius={0.007}
              smoothness={2}
              position={[0.12, 0.106, rz]}
              receiveShadow
            >
              <meshPhysicalMaterial {...interiorLiningProps} />
            </RoundedBox>
          ))}

          {/* Cleanly elevated center seam stitch (y = 0.108, well clear of floor top 0.100!) */}
          <mesh position={[0, 0.105, 0]} receiveShadow>
            <boxGeometry args={[1.86, 0.005, 0.012]} />
            <meshStandardMaterial color={finish.interiorTrim} roughness={0.9} />
          </mesh>

          <mesh geometry={geometries.liningWallGeo} position={[0, 0.092, 0]} receiveShadow>
            <meshPhysicalMaterial {...interiorLiningProps} />
          </mesh>

          <mesh geometry={geometries.trimRingGeo} position={[0, H - 0.018, 0]} receiveShadow>
            <meshStandardMaterial
              color={finish.interiorTrim}
              normalMap={pbr.liningNor}
              normalScale={_normalScaleSubtle}
              roughness={0.84}
              metalness={0.04}
            />
          </mesh>

          {[-0.95, 0.95].map((sx, idx) => (
            <group key={`strap-${idx}`} position={[sx, 0.118, 0]}>
              <RoundedBox args={[0.044, 0.012, 1.12]} radius={0.004} smoothness={2} receiveShadow>
                <meshStandardMaterial
                  color={isTrunk ? '#8C5B36' : finish.strapColor}
                  map={pbr.knitDiff}
                  normalMap={pbr.denimNor}
                  normalScale={_normalScaleLining}
                  roughnessMap={pbr.denimRough}
                  roughness={0.82}
                />
              </RoundedBox>
              <RoundedBox
                args={[0.058, 0.016, 0.07]}
                radius={0.004}
                smoothness={2}
                position={[0, 0.009, 0]}
                castShadow
              >
                <meshStandardMaterial {...hardwareMaterialProps} />
              </RoundedBox>
            </group>
          ))}

          {/* Apple Blue tactile drop-zone rim halo */}
          <mesh geometry={geometries.glowRingGeo} position={[0, H + 0.01, 0]}>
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

        {/* --- BOTTOM EXTERIOR HARDWARE --- */}
        {!isSoftShell &&
          [-0.48, 0.48].map((wz, idx) => (
            <SpinnerWheel
              key={`b-wheel-${idx}`}
              position={[-halfW + 0.044, 0.165, wz]}
              hardwareProps={hardwareMaterialProps}
            />
          ))}

        {/* Flush-retracted telescopic handle on +X */}
        <group name="telescopic-handle" position={[halfW + 0.006, 0.22, 0]}>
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
            <meshStandardMaterial
              {...(isTrunk
                ? leatherStrapMaterialProps
                : { color: '#25262B', roughness: 0.52, metalness: 0.14 })}
            />
          </RoundedBox>
          <RoundedBox args={[0.012, 0.034, 0.15]} radius={0.004} smoothness={2} position={[0.058, 0, 0]}>
            <meshStandardMaterial {...hardwareMaterialProps} />
          </RoundedBox>
        </group>

        {/* Front ergonomic carry handle (+Z) — uniquely styled per archetype! */}
        <group
          name="front-carry-handle"
          position={[isTrunk ? 0 : -0.24, 0.22, halfD + 0.006]}
        >
          {!isSoftShell && (
            <RoundedBox
              args={[0.64, 0.125, 0.022]}
              radius={0.01}
              smoothness={3}
              position={[0, 0, 0.004]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                color={isTrunk ? '#4A3120' : '#212227'}
                roughness={0.62}
                metalness={0.16}
              />
            </RoundedBox>
          )}
          {[-0.255, 0.255].map((hx, idx) => (
            <RoundedBox
              key={`hcap-${idx}`}
              args={[0.078, 0.088, 0.05]}
              radius={0.016}
              smoothness={3}
              position={[hx, 0, 0.028]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial {...hardwareMaterialProps} />
            </RoundedBox>
          ))}
          <RoundedBox
            args={[0.5, 0.062, 0.038]}
            radius={0.017}
            smoothness={4}
            position={[0, 0, 0.052]}
            castShadow
            receiveShadow
          >
            {isTrunk || isSoftShell ? (
              <meshStandardMaterial {...leatherStrapMaterialProps} />
            ) : (
              <meshStandardMaterial color="#25272C" roughness={0.54} metalness={0.12} />
            )}
          </RoundedBox>
        </group>

        {/* Front TSA Lock (Hard-Shell & Soft Duffel) OR Twin Vintage Brass Clasps (Trunk) */}
        {!isTrunk ? (
          <group name="tsa-lock" position={[0.56, 0.24, halfD + 0.01]}>
            <RoundedBox args={[0.33, 0.135, 0.032]} radius={0.012} smoothness={3} castShadow receiveShadow>
              <meshStandardMaterial {...hardwareMaterialProps} />
            </RoundedBox>
            <RoundedBox args={[0.275, 0.09, 0.018]} radius={0.006} smoothness={2} position={[0, 0, 0.014]}>
              <meshStandardMaterial color="#1C1D21" roughness={0.55} metalness={0.25} />
            </RoundedBox>
            {[-0.078, -0.026, 0.026].map((dx, idx) => (
              <mesh key={`dial-${idx}`} position={[dx, 0, 0.024]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.022, 0.022, 0.024, 16]} />
                <meshStandardMaterial color="#BFC2CA" metalness={0.85} roughness={0.3} />
              </mesh>
            ))}
            <mesh position={[0.088, 0, 0.024]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.012, 16]} />
              <meshStandardMaterial color="#D6D9E0" metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh position={[0.088, 0.034, 0.025]} rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[0.014, 0.014, 0.006]} />
              <meshStandardMaterial color="#D93B34" roughness={0.4} metalness={0.1} />
            </mesh>
          </group>
        ) : (
          // Twin Heritage Antique-Brass Trunk Drawbolt Clasps
          [-0.4, 0.4].map((cx, idx) => (
            <group key={`tr-clasp-${idx}`} position={[cx, 0.34, halfD + 0.018]}>
              <RoundedBox args={[0.11, 0.14, 0.032]} radius={0.01} smoothness={3} castShadow>
                <meshStandardMaterial {...hardwareMaterialProps} />
              </RoundedBox>
              <mesh position={[0, -0.015, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.016, 0.016, 0.01, 16]} />
                <meshStandardMaterial color="#2C241B" roughness={0.5} metalness={0.6} />
              </mesh>
            </group>
          ))
        )}

        {/* Rear rounded metallic hinges */}
        {[-0.64, 0.64].map((hx, idx) => (
          <group key={`hinge-${idx}`} position={[hx, rimY, -halfD - 0.004]}>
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
            position={[sx, 0.22, -halfD - 0.016]}
            castShadow
          >
            <meshStandardMaterial color="#26272B" roughness={0.75} metalness={0.08} />
          </RoundedBox>
        ))}
      </group>

      {/* ================================================================
          CHOREOGRAPHED MACRO METALLIC ZIPPER SYSTEM
      ================================================================ */}
      <ZipperSystem
        finish={finish}
        sizeId={sizeId}
        phase={isInteractiveCase && screen === 'packing' ? phase : 'completed'}
        zipProgressRef={zipProgressRef}
        lidClosedFactorRef={lidClosedFactorRef}
      />

      {/* ================================================================
          HINGED TOP LID (CLEANLY OFF-STAGE WHILE PACKING; GLIDES SHUT WHEN FULL)
      ================================================================ */}
      <group
        ref={lidPivotRef}
        name="suitcase-lid-pivot"
        position={[0, rimY, -halfD]}
        visible={!isInteractiveCase || screen !== 'packing'}
      >
        <group position={[0, 0, halfD]}>
          <mesh geometry={geometries.zipperBandGeo} position={[0, 0.004, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color={finish.zipperTapeColor}
              roughness={0.86}
              metalness={0.04}
              normalMap={pbr.denimNor}
              normalScale={_normalScaleSubtle}
            />
          </mesh>

          <mesh
            geometry={geometries.rimBezelGeo}
            position={[0, SUITCASE_DIMS.zipperBandHeight + 0.004, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial {...hardwareMaterialProps} />
          </mesh>

          <mesh
            geometry={geometries.wallGeo}
            position={[0, SUITCASE_DIMS.zipperBandHeight + 0.006, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial {...shellMaterialProps} />
          </mesh>

          <mesh geometry={geometries.capGeo} position={[0, 0.402, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial {...shellMaterialProps} />
          </mesh>

          {/* --- ARCHETYPE 1 (Hard-Shell): Architectural Vertical Top Ribs & Corner Bumpers --- */}
          {isHardShell && (
            <>
              {[0.174, 0.314].map((ry, idx) => (
                <mesh
                  key={`t-siderib-${idx}`}
                  geometry={geometries.sideRibGeo}
                  position={[0, ry, 0]}
                  castShadow
                  receiveShadow
                >
                  <meshPhysicalMaterial {...shellMaterialProps} />
                </mesh>
              ))}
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
                    <meshPhysicalMaterial {...shellMaterialProps} />
                  </mesh>
                );
              })}
              {[-1, 1].map((sx) =>
                [-1, 1].map((sz) => (
                  <group
                    key={`hs-tcorner-${sx}-${sz}`}
                    position={[sx * (halfW - 0.12), 0.375, sz * (halfD - 0.12)]}
                  >
                    <RoundedBox
                      args={[0.24, 0.13, 0.036]}
                      radius={0.015}
                      smoothness={3}
                      position={[0, 0, sz * 0.122]}
                      castShadow
                    >
                      <meshStandardMaterial {...hardwareMaterialProps} />
                    </RoundedBox>
                    <RoundedBox
                      args={[0.036, 0.13, 0.24]}
                      radius={0.015}
                      smoothness={3}
                      position={[sx * 0.122, 0, 0]}
                      castShadow
                    >
                      <meshStandardMaterial {...hardwareMaterialProps} />
                    </RoundedBox>
                    <mesh position={[sx * 0.06, 0, sz * 0.06]} castShadow>
                      <cylinderGeometry args={[0.095, 0.095, 0.13, 18]} />
                      <meshStandardMaterial {...hardwareMaterialProps} />
                    </mesh>
                    {/* Crisp rounded top cap on top corner shield */}
                    <RoundedBox
                      args={[0.21, 0.028, 0.21]}
                      radius={0.012}
                      smoothness={3}
                      position={[sx * 0.02, 0.066, sz * 0.02]}
                      castShadow
                    >
                      <meshStandardMaterial {...hardwareMaterialProps} />
                    </RoundedBox>
                  </group>
                )),
              )}
              <group position={[0, 0.452, 0.56]}>
                <RoundedBox args={[0.31, 0.014, 0.11]} radius={0.006} smoothness={3} receiveShadow>
                  <meshStandardMaterial {...hardwareMaterialProps} />
                </RoundedBox>
                <RoundedBox
                  args={[0.25, 0.008, 0.064]}
                  radius={0.003}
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
            </>
          )}

          {/* --- ARCHETYPE 2 (Vintage Trunk): Cognac Leather Top Corners, Brass Rivets & Belted Harness Straps --- */}
          {isTrunk && (
            <>
              {[-1, 1].map((sx) =>
                [-1, 1].map((sz) => (
                  <group
                    key={`tr-tcorner-${sx}-${sz}`}
                    position={[sx * (halfW - 0.095), 0.36, sz * (halfD - 0.095)]}
                  >
                    <RoundedBox args={[0.26, 0.21, 0.26]} radius={0.065} smoothness={4} castShadow>
                      <meshStandardMaterial {...leatherStrapMaterialProps} />
                    </RoundedBox>
                    <mesh position={[sx * 0.075, 0.105, sz * 0.075]}>
                      <sphereGeometry args={[0.016, 12, 12]} />
                      <meshStandardMaterial {...hardwareMaterialProps} />
                    </mesh>
                    <mesh position={[sx * 0.08, -0.02, sz * 0.125]}>
                      <sphereGeometry args={[0.015, 12, 12]} />
                      <meshStandardMaterial {...hardwareMaterialProps} />
                    </mesh>
                  </group>
                )),
              )}
              {/* Twin full-length leather harness belts across the entire top lid + brass buckles */}
              {[-0.66, 0.66].map((tx, idx) => (
                <group key={`tr-tstrap-${idx}`}>
                  {/* Top deck leather belt */}
                  <RoundedBox
                    args={[0.112, 0.026, D + 0.02]}
                    radius={0.009}
                    smoothness={3}
                    position={[tx, 0.448, 0]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial {...leatherStrapMaterialProps} />
                  </RoundedBox>
                  {/* Upper front vertical belt wrap */}
                  <RoundedBox
                    args={[0.108, 0.38, 0.026]}
                    radius={0.008}
                    smoothness={3}
                    position={[tx, 0.24, halfD + 0.012]}
                    castShadow
                  >
                    <meshStandardMaterial {...leatherStrapMaterialProps} />
                  </RoundedBox>
                  {/* Upper rear vertical belt wrap */}
                  <RoundedBox
                    args={[0.108, 0.38, 0.026]}
                    radius={0.008}
                    smoothness={3}
                    position={[tx, 0.24, -halfD - 0.012]}
                    castShadow
                  >
                    <meshStandardMaterial {...leatherStrapMaterialProps} />
                  </RoundedBox>
                  {/* Gleaming antique-brass belt buckle frame + tongue on top lid */}
                  <RoundedBox
                    args={[0.142, 0.036, 0.115]}
                    radius={0.01}
                    smoothness={3}
                    position={[tx, 0.456, 0.32]}
                    castShadow
                  >
                    <meshStandardMaterial {...hardwareMaterialProps} />
                  </RoundedBox>
                  <RoundedBox
                    args={[0.088, 0.04, 0.068]}
                    radius={0.006}
                    smoothness={2}
                    position={[tx, 0.458, 0.32]}
                  >
                    <meshStandardMaterial {...leatherStrapMaterialProps} />
                  </RoundedBox>
                  <RoundedBox
                    args={[0.016, 0.042, 0.085]}
                    radius={0.004}
                    smoothness={2}
                    position={[tx, 0.462, 0.32]}
                  >
                    <meshStandardMaterial {...hardwareMaterialProps} />
                  </RoundedBox>
                </group>
              ))}
              {/* Center brass monogram plate on trunk lid */}
              <RoundedBox
                args={[0.32, 0.018, 0.16]}
                radius={0.008}
                smoothness={3}
                position={[0, 0.45, 0]}
                castShadow
              >
                <meshStandardMaterial {...leatherStrapMaterialProps} />
              </RoundedBox>
              <RoundedBox
                args={[0.24, 0.01, 0.09]}
                radius={0.004}
                smoothness={2}
                position={[0, 0.458, 0]}
              >
                <meshStandardMaterial {...hardwareMaterialProps} />
              </RoundedBox>
            </>
          )}

          {/* --- ARCHETYPE 3 (Soft Duffel): Pillowed Woven Crown, Zippered Front Pocket & Piping Welt --- */}
          {isSoftShell && (
            <>
              <mesh geometry={geometries.pipingGeo} position={[0, 0.058, 0]} castShadow>
                <meshStandardMaterial color={finish.pipingColor} roughness={0.62} metalness={0.08} />
              </mesh>
              <mesh geometry={geometries.pipingGeo} position={[0, 0.415, 0]} castShadow>
                <meshStandardMaterial color={finish.pipingColor} roughness={0.62} metalness={0.08} />
              </mesh>
              {/* Softly pillowed woven fabric top crown */}
              <mesh geometry={geometries.softCrownGeo} position={[0, 0.418, 0]} castShadow receiveShadow>
                <meshPhysicalMaterial {...shellMaterialProps} />
              </mesh>
              {/* Sculpted zippered quick-access exterior pocket panel */}
              <RoundedBox
                args={[1.76, 0.036, 0.72]}
                radius={0.024}
                smoothness={4}
                position={[0, 0.478, 0.24]}
                castShadow
                receiveShadow
              >
                <meshPhysicalMaterial {...shellMaterialProps} />
              </RoundedBox>
              {/* Pocket zipper seam track & cognac leather pull tab */}
              <RoundedBox
                args={[1.56, 0.016, 0.032]}
                radius={0.006}
                smoothness={2}
                position={[0, 0.494, -0.07]}
              >
                <meshStandardMaterial color={finish.zipperTapeColor} roughness={0.85} />
              </RoundedBox>
              <RoundedBox
                args={[0.14, 0.014, 0.044]}
                radius={0.006}
                smoothness={2}
                position={[0.56, 0.502, -0.07]}
                castShadow
              >
                <meshStandardMaterial {...leatherStrapMaterialProps} />
              </RoundedBox>
              {/* Woven contrast webbing grab straps running across upper lid + stitched leather patch */}
              {[-0.58, 0.58].map((wx, idx) => (
                <RoundedBox
                  key={`sd-web-${idx}`}
                  args={[0.076, 0.016, 0.42]}
                  radius={0.006}
                  smoothness={2}
                  position={[wx, 0.486, -0.34]}
                  castShadow
                >
                  <meshStandardMaterial
                    color={finish.pipingColor}
                    roughness={0.85}
                    normalMap={pbr.denimNor}
                    normalScale={_normalScaleSubtle}
                  />
                </RoundedBox>
              ))}
              <RoundedBox
                args={[0.26, 0.014, 0.12]}
                radius={0.008}
                smoothness={3}
                position={[0, 0.492, -0.38]}
                castShadow
              >
                <meshStandardMaterial {...leatherStrapMaterialProps} />
              </RoundedBox>
            </>
          )}

          {!isSoftShell &&
            [-0.48, 0.48].map((wz, idx) => (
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
            <mesh geometry={geometries.liningFloorGeo} position={[0, 0.354, 0]} receiveShadow>
              <meshPhysicalMaterial {...interiorLiningProps} />
            </mesh>
            <mesh geometry={geometries.dividerFrameGeo} position={[0, 0.052, 0]} receiveShadow>
              <meshStandardMaterial color={finish.dividerMesh} roughness={0.89} />
            </mesh>
            <mesh
              geometry={geometries.meshWindowGeo}
              position={[0, 0.068, 0]}
              rotation={[Math.PI, 0, 0]}
              receiveShadow
            >
              <meshStandardMaterial
                color={finish.dividerMesh}
                roughness={0.92}
                alphaMap={pbr.meshDividerAlpha}
                transparent
                opacity={0.72}
                side={THREE.DoubleSide}
                polygonOffset
                polygonOffsetFactor={-1}
              />
            </mesh>
            <mesh position={[0, 0.046, -0.02]} receiveShadow>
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
    normalMap?: THREE.Texture;
    normalScale?: THREE.Vector2;
    roughnessMap?: THREE.Texture;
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
            <cylinderGeometry args={[0.021, 0.021, 0.027, 16]} />
            <meshStandardMaterial {...hardwareProps} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
