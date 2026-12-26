import SignalFlowPuzzle from './SignalFlowPuzzle';
import ConsoleSurfaceDiagram from './ConsoleSurfaceDiagram';
import VirtualPatchBay from './VirtualPatchBay';
import PatchflowExercise from './PatchflowExercise';
import RackViewer from './RackViewer';
import DanteSimulator from './DanteSimulator';
import ClickRoutingExercise from './ClickRoutingExercise';
import DoNotDoModule from './DoNotDoModule';
import SystemSetupExercise from './SystemSetupExercise';
import Vd716KeysExercise from './Vd716KeysExercise';
import TroubleshootingExercise from './TroubleshootingExercise';
import SoundPhysicsLab from './SoundPhysicsLab';
import EarTrainingLab from './EarTrainingLab';
import LiveMixLab from './LiveMixLab';
import MicAndSpeakerLab from './MicAndSpeakerLab';
import CableWiringLab from './CableWiringLab';
import MultitrackMixLab from './MultitrackMixLab';
import KidsZed10Lab from './KidsZed10Lab';
import EqHpfDynamicsLab from './EqHpfDynamicsLab';

const MAP = {
  signalFlow: SignalFlowPuzzle,
  surfaceMap: ConsoleSurfaceDiagram,
  patchBay: VirtualPatchBay,
  patchflow: PatchflowExercise,
  rackView: RackViewer,
  dante: DanteSimulator,
  clickRouting: ClickRoutingExercise,
  doNotDo: DoNotDoModule,
  systemSetup: SystemSetupExercise,
  vd716Keys: Vd716KeysExercise,
  troubleshoot: TroubleshootingExercise,
  soundPhysics: SoundPhysicsLab,
  earTraining: EarTrainingLab,
  liveMix: LiveMixLab,
  micSpeakerLab: MicAndSpeakerLab,
  cableWiring: CableWiringLab,
  multitrackMix: MultitrackMixLab,
  kidsZed10Lab: KidsZed10Lab,
  eqHpfDynamics: EqHpfDynamicsLab,
};

export default function ExerciseHost({ id }) {
  const C = MAP[id];
  return C ? <C /> : null;
}
