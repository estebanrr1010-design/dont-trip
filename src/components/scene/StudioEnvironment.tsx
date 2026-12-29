import { useEffect, useState } from 'react';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import type { AppScreen, SuitcasePhase, SuitcaseSizeId } from '../../types';

interface StudioEnvironmentProps {
  screen: AppScreen;
  phase: SuitcasePhase;
  sizeId: SuitcaseSizeId;
  isDraggingItem: boolean;
  isDraggingZipper: boolean;
}

/**
 * Pure/eggshell Apple keynote studio lighting rig with sculpted negative-fill flags
 * so anodized aluminum & Matte Obsidian maintain crisp physical edge contrast against #FAFAFC.
 * Keeps a single persistent <ContactShadows> render target (zero GPU realloc thrash)
 * and wakes cleanly for transitions, dragging, and hero yaw.
 */
export function StudioEnvironment({
  screen,
  phase,
  sizeId,
  isDraggingItem,
  isDraggingZipper,
}: StudioEnvironmentProps) {
  const [transitionActive, setTransitionActive] = useState(true);

  // Brief shadow refresh window whenever screen, phase, or suitcase size changes (no remount!)
  useEffect(() => {
    setTransitionActive(true);
    const id = window.setTimeout(() => setTransitionActive(false), 650);
    return () => window.clearTimeout(id);
  }, [screen, phase, sizeId]);

  const isAnimating =
    transitionActive ||
    screen !== 'packing' ||
    phase === 'closing_lid' ||
    phase === 'reopening' ||
    phase === 'settling' ||
    phase === 'completed' ||
    isDraggingItem ||
    isDraggingZipper;

  const isClosedHero =
    screen === 'setup_style' ||
    screen === 'setup_color' ||
    phase === 'completed' ||
    phase === 'ready_to_zip';

  return (
    <>
      <color attach="background" args={['#FAFAFC']} />
      <fog attach="fog" args={['#FAFAFC', 15, 30]} />

      <hemisphereLight args={['#FFFFFF', '#E6E8EE', 0.72]} />

      {/* Key studio softbox — crisp cavity & item depth shadows with generous normalBias (zero rib shadow-acne flicker!) */}
      <directionalLight
        position={[3.4, 6.8, 4.4]}
        intensity={1.52}
        color="#FFFDFB"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={2}
        shadow-camera-far={16}
        shadow-camera-left={-3.0}
        shadow-camera-right={3.0}
        shadow-camera-top={3.0}
        shadow-camera-bottom={-3.0}
        shadow-bias={-0.0004}
        shadow-normalBias={0.032}
        shadow-radius={4.0}
      />

      <directionalLight position={[-4.6, 4.2, -2.6]} intensity={0.54} color="#E9F0FF" />
      <directionalLight position={[-2.2, 2.8, 5.0]} intensity={0.44} color="#FFFBF6" />

      {/* Sculpted offline Apple studio HDRI with intentional negative-fill flags for rich metallic & matte edge definition */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#D8DCE4']} />
        {/* Overhead cyclorama softbox */}
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#FFFFFF"
          position={[0, 6.5, 0.8]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[13, 8.5, 1]}
        />
        {/* Left cool specular strip */}
        <Lightformer
          form="rect"
          intensity={1.85}
          color="#F5F8FF"
          position={[-6.5, 3.6, 2.2]}
          rotation={[0, Math.PI / 2.2, 0]}
          scale={[7, 6.5, 1]}
        />
        {/* Right warm key strip */}
        <Lightformer
          form="rect"
          intensity={1.55}
          color="#FFFBF5"
          position={[6.5, 3.4, 2.4]}
          rotation={[0, -Math.PI / 2.2, 0]}
          scale={[7, 5.5, 1]}
        />
        {/* Front fill softbox */}
        <Lightformer
          form="rect"
          intensity={1.15}
          color="#FFFFFF"
          position={[0, 2.8, 7.2]}
          rotation={[0, Math.PI, 0]}
          scale={[11, 4.5, 1]}
        />
        {/* Negative-fill studio flags (black cards) for crisp product bevel contrast & true Obsidian depth */}
        <Lightformer
          form="rect"
          intensity={1}
          color="#1D2028"
          position={[0, 0.3, -7]}
          rotation={[0, 0, 0]}
          scale={[16, 3.2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1}
          color="#23262F"
          position={[-7.2, 0.4, -1.5]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[8, 2.8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1}
          color="#23262F"
          position={[7.2, 0.4, -1.5]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[8, 2.8, 1]}
        />
        {/* Soft studio floor bounce */}
        <Lightformer
          form="rect"
          intensity={1.15}
          color="#ECEEF2"
          position={[0, -4.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[18, 18, 1]}
        />
      </Environment>

      {/* Single persistent soft studio ContactShadows (high-res 512px for zero flicker!) */}
      <ContactShadows
        position={[0, 0.002, 0]}
        opacity={isClosedHero ? 0.46 : 0.4}
        scale={7.6}
        blur={2.2}
        far={2.1}
        resolution={512}
        color="#15171F"
        frames={isAnimating ? Infinity : 2}
      />
    </>
  );
}
