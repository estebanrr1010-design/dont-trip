import { useEffect, useState } from 'react';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import type { AppScreen, SuitcasePhase, SuitcaseSizeId } from '../../types';

interface StudioEnvironmentProps {
  screen: AppScreen;
  phase: SuitcasePhase;
  sizeId: SuitcaseSizeId;
  isDraggingItem: boolean;
}

/**
 * Commercial-grade Apple / Rimowa product-photography studio lighting rig:
 * - Pure white #FAFAFC backdrop kept visually serene while the HDRI reflection dome uses a
 *   sculpted dark charcoal cyclorama punctured by high-intensity softbox strips & specular
 *   kicker bars — giving brushed metals, anodized shells, glass screens, brass teeth, and
 *   pebbled leather dramatic dark-to-bright specular reflections instead of flat gray wash.
 * - Sculpted high-contrast key + cool back-rim lighting prevents pastel washout and gives
 *   every surface rich 3D form modeling and deep, true-to-life color saturation.
 */
export function StudioEnvironment({
  screen,
  phase,
  sizeId,
  isDraggingItem,
}: StudioEnvironmentProps) {
  const [transitionActive, setTransitionActive] = useState(true);

  useEffect(() => {
    setTransitionActive(true);
    const id = window.setTimeout(() => setTransitionActive(false), 650);
    return () => window.clearTimeout(id);
  }, [screen, phase, sizeId]);

  const isAnimating =
    transitionActive ||
    screen !== 'packing' ||
    phase === 'closing_lid' ||
    phase === 'zipping' ||
    phase === 'reopening' ||
    phase === 'completed' ||
    isDraggingItem;

  const isClosedHero =
    screen === 'setup_style' ||
    screen === 'setup_color' ||
    phase === 'completed' ||
    phase === 'zipping';

  return (
    <>
      <color attach="background" args={['#FAFAFC']} />
      <fog attach="fog" args={['#FAFAFC', 16, 32]} />

      {/* Restrained cool/warm studio ambient — preserves shadow depth & vivid pigment saturation */}
      <hemisphereLight args={['#F5F7FC', '#8C94A6', 0.28]} />

      {/* Primary sculpted overhead-right studio key light (crisp form shadows without washing out top decks!) */}
      <directionalLight
        position={[4.2, 6.4, 4.2]}
        intensity={1.98}
        color="#FFFDF8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={2}
        shadow-camera-far={16}
        shadow-camera-left={-3.0}
        shadow-camera-right={3.0}
        shadow-camera-top={3.0}
        shadow-camera-bottom={-3.0}
        shadow-bias={-0.00035}
        shadow-normalBias={0.03}
        shadow-radius={3.4}
      />

      {/* Crisp cool rear-left rim kicker — illuminates metallic edges, zipper teeth & item bevels */}
      <directionalLight position={[-4.8, 4.4, -3.6]} intensity={1.25} color="#DCEBFF" />

      {/* Subtle warm grazing side-front highlight for leather grain, fabric weave & front hardware */}
      <directionalLight position={[-3.4, 2.2, 4.8]} intensity={0.42} color="#FFF7EE" />

      {/* High-contrast dark-wall studio HDRI reflection map (256px PMREM: crisp softboxes, fast mobile startup!) */}
      <Environment resolution={256} frames={1}>
        {/* Deep architectural slate dome so metals, brass & clearcoat reflect rich dark-to-bright contrast */}
        <color attach="background" args={['#222733']} />

        {/* Overhead main cyclorama softbox (balanced intensity so top fabric/leather decks stay rich!) */}
        <Lightformer
          form="rect"
          intensity={3.15}
          color="#FFFFFF"
          position={[0.5, 6.6, 0.8]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10.5, 5.5, 1]}
        />

        {/* Razor-sharp front-horizon specular kicker bar (paints crisp glossy reflections on shells, lenses & teeth!) */}
        <Lightformer
          form="rect"
          intensity={5.6}
          color="#FFFFFF"
          position={[0, 3.5, 6.8]}
          rotation={[0.35, Math.PI, 0]}
          scale={[12, 1.25, 1]}
        />

        {/* Left cool vertical studio softbox strip */}
        <Lightformer
          form="rect"
          intensity={4.4}
          color="#EBF3FF"
          position={[-6.8, 3.4, 2.6]}
          rotation={[0, Math.PI / 2.2, 0]}
          scale={[5.2, 7.2, 1]}
        />

        {/* Right warm key reflector strip */}
        <Lightformer
          form="rect"
          intensity={3.8}
          color="#FFF7EC"
          position={[6.8, 3.2, 2.8]}
          rotation={[0, -Math.PI / 2.2, 0]}
          scale={[5.0, 6.2, 1]}
        />

        {/* Back-top rim accent lightformer for crisp upper bevel sheen */}
        <Lightformer
          form="rect"
          intensity={4.8}
          color="#EEF5FF"
          position={[0, 5.2, -6.2]}
          rotation={[Math.PI / 5, 0, 0]}
          scale={[12, 2.2, 1]}
        />

        {/* Deep negative-fill black studio flags for unmistakable metallic & glossy bevel separation */}
        <Lightformer
          form="rect"
          intensity={1}
          color="#090B10"
          position={[0, 0.4, -7.2]}
          rotation={[0, 0, 0]}
          scale={[16, 4.4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1}
          color="#0C0E14"
          position={[-7.4, 0.5, -1.6]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[9, 3.6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1}
          color="#0C0E14"
          position={[7.4, 0.5, -1.6]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[9, 3.6, 1]}
        />

        {/* Balanced mid-tone studio floor bounce so lower anodized bumpers keep rich metallic depth! */}
        <Lightformer
          form="rect"
          intensity={0.95}
          color="#9CA4B5"
          position={[0, -4.6, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[18, 18, 1]}
        />
      </Environment>

      {/* Grounded studio contact shadow (256px soft blur: smooth & 60fps on iOS Safari!) */}
      <ContactShadows
        position={[0, 0.002, 0]}
        opacity={isClosedHero ? 0.54 : 0.46}
        scale={7.6}
        blur={2.0}
        far={2.1}
        resolution={256}
        color="#12151E"
        frames={isAnimating ? Infinity : 2}
      />
    </>
  );
}
