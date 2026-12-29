import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import type { SuitcasePhase, SuitcaseSizeId } from '../../types';

interface StudioEnvironmentProps {
  phase: SuitcasePhase;
  sizeId: SuitcaseSizeId;
  isDraggingItem: boolean;
}

/**
 * Pure/eggshell Apple studio lighting rig & luminous procedural HDRI environment.
 * - Uses an enveloping #E9ECF1 studio dome inside <Environment> so metallic anodized
 *   aluminum reflects soft studio light instead of pitch-black voids.
 * - Throttles <ContactShadows> to sleep at 0 GPU cost when idle (mobile battery friendly)
 *   and re-renders smoothly during animations or drag interactions.
 */
export function StudioEnvironment({
  phase,
  sizeId,
  isDraggingItem,
}: StudioEnvironmentProps) {
  const isAnimating =
    phase === 'closing_lid' ||
    phase === 'zipping' ||
    phase === 'reopening' ||
    phase === 'settling' ||
    isDraggingItem;

  return (
    <>
      <color attach="background" args={['#FAFAFC']} />
      <fog attach="fog" args={['#FAFAFC', 15, 30]} />

      {/* Crisp pure studio sky + soft eggshell floor bounce */}
      <hemisphereLight args={['#FFFFFF', '#F0F1F5', 0.82]} />

      {/* Key overhead-front studio softbox casting soft shadows into the cavity */}
      <directionalLight
        position={[3.4, 6.8, 4.4]}
        intensity={1.48}
        color="#FFFDFB"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-camera-left={-3.6}
        shadow-camera-right={3.6}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-3.6}
        shadow-bias={-0.00022}
        shadow-normalBias={0.016}
        shadow-radius={4.5}
      />

      {/* Cool sculpted rim light from back-left to separate light shell contours from studio white */}
      <directionalLight
        position={[-4.6, 4.2, -2.6]}
        intensity={0.62}
        color="#EDF2FF"
      />

      {/* Balanced front-left fill card illuminating twill interior & hardware cleanly */}
      <directionalLight
        position={[-2.2, 3.0, 5.0]}
        intensity={0.56}
        color="#FFFBF6"
      />

      {/* Luminous offline studio HDRI: zero pitch-black voids between softboxes! */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#E7E9EF']} />

        {/* Overhead cyclorama canopy */}
        <Lightformer
          form="rect"
          intensity={2.1}
          color="#FFFFFF"
          position={[0, 6.5, 0.8]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[14, 9, 1]}
        />
        {/* Broad left softbox carving smooth continuous sheen along curved corners & ribs */}
        <Lightformer
          form="rect"
          intensity={1.85}
          color="#F7F9FF"
          position={[-6.5, 3.2, 2.2]}
          rotation={[0, Math.PI / 2.2, 0]}
          scale={[8, 7.5, 1]}
        />
        {/* Broad right warm fill reflector */}
        <Lightformer
          form="rect"
          intensity={1.55}
          color="#FFFBF5"
          position={[6.5, 3.0, 2.4]}
          rotation={[0, -Math.PI / 2.2, 0]}
          scale={[8, 6.5, 1]}
        />
        {/* Gentle front studio diffuser keeping top & bottom shell faces tonally unified */}
        <Lightformer
          form="rect"
          intensity={1.35}
          color="#FFFFFF"
          position={[0, 2.6, 7.2]}
          rotation={[0, Math.PI, 0]}
          scale={[12, 5.5, 1]}
        />
        {/* Subtle horizon contrast card for authentic brushed-aluminum depth without dark streaks */}
        <Lightformer
          form="rect"
          intensity={0.55}
          color="#9DA2AE"
          position={[0, 0.4, -7]}
          rotation={[0, 0, 0]}
          scale={[14, 2.0, 1]}
        />
        {/* Pure studio floor reflection bounce */}
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#F5F5F8"
          position={[0, -4.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[18, 18, 1]}
        />
      </Environment>

      {/* Subtle directional shadow catcher behind ContactShadows */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.004, 0]}
        receiveShadow
      >
        <planeGeometry args={[36, 36]} />
        <shadowMaterial transparent opacity={0.07} color="#1B1D24" />
      </mesh>

      {/* Grounded studio contact shadow: re-bakes on state/size transitions, sleeps when idle */}
      <ContactShadows
        key={`${phase}-${sizeId}`}
        position={[0, 0.002, 0]}
        opacity={phase === 'completed' ? 0.46 : 0.36}
        scale={6.4}
        blur={phase === 'completed' ? 1.85 : 2.15}
        far={1.9}
        resolution={256}
        color="#171921"
        frames={isAnimating ? Infinity : 2}
      />
    </>
  );
}
