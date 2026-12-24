/**
 * The chart, booted for real against the canned match with everything else that writes
 * a log row taken out of it: contacts, residue, the canned events, being heard.
 *
 * For a test of one kind of row. Left in, the others would make every assertion a count
 * of somebody else's feed. No conn view, because none of them draws the world.
 */
import { Faction, ResolutionTier, SIM, type EchoSnapshot } from '@echoes/shared';
import { createHost, HeadlessApplication } from './headless.ts';
import { cannedMap, cannedNodes, cannedSnapshot, cannedTerrain } from './cannedMatch.ts';
import {
  EchoRenderer,
  type ContactLogEntry,
  type RendererCallbacks,
} from '../../src/game/EchoRenderer.ts';
import type { SelfAudioFrame } from '../../src/audio/selfMixer.ts';

const STEP_TICKS = SIM.TICK_HZ / SIM.ECHO_HZ;

export async function quietChart() {
  const app = new HeadlessApplication();
  const rows: ContactLogEntry[] = [];
  const heard: SelfAudioFrame[] = [];
  const callbacks = new Proxy(
    {},
    {
      get:
        (_target, property) =>
        (...args: unknown[]): void => {
          if (property === 'onContactEvent') rows.push(args[0] as ContactLogEntry);
          if (property === 'onSelfAudio') heard.push(args[0] as SelfAudioFrame);
        },
    }
  ) as RendererCallbacks;
  const chart = new EchoRenderer(callbacks, app.asApplication());
  await chart.init(createHost(1280, 720) as unknown as HTMLElement);
  chart.setTerrain(cannedTerrain());
  chart.setMap(cannedMap());
  chart.setNodes(cannedNodes());
  chart.setIdentity(0, Faction.Bathyarch);
  return {
    app,
    chart,
    /** Every row the log was handed, in order. */
    rows,
    /** Every frame the mix was handed about the player's own force. */
    heard,
    /** One Echo snapshot, `step` passes in, quiet but for what `over` puts in it. */
    send: (step: number, over: Partial<EchoSnapshot> = {}): void =>
      chart.applySnapshot({
        ...cannedSnapshot(step * STEP_TICKS),
        contacts: [],
        marks: [],
        hazards: [],
        selfEvents: [],
        exposure: { tier: ResolutionTier.Silent, trackedCount: 0 },
        ...over,
      }),
  };
}
